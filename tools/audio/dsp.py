"""Sound building blocks: oscillators, filters, drums, room, mastering, MP3 export."""
import json, os, subprocess, sys, zlib
from multiprocessing import Pool
import numpy as np
from numba import njit
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
import pedalboard as pb

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'audio')
PAD = 0.15  # seconds of loop repeated on both sides of the file, so any decoder delay stays inside the music


def rng(*key):
    return np.random.default_rng(zlib.crc32(repr(key).encode()))


def n_(sec):
    return max(1, int(round(sec * SR)))


def t_(sec):
    return np.arange(n_(sec)) / SR


def db(x):
    return 10 ** (x / 20)


def hz(m):
    return 440 * 2 ** ((np.asarray(m, float) - 69) / 12)


def noise(sec, key=0):
    return rng('noise', key).standard_normal(n_(sec))


def filt(x, kind, f, order=2):
    """kind: 'low', 'high' or 'band' (f is then a pair). Works on mono or (n, 2)."""
    return sosfilt(butter(order, np.clip(f, 10, SR * 0.49), kind, fs=SR, output='sos'), x, axis=0)


def fade(x, a=0.002, r=0.01):
    x = x.copy()
    na, nr = min(len(x), n_(a)), min(len(x), n_(r))
    ramp = lambda n: np.linspace(0, 1, n) if x.ndim == 1 else np.linspace(0, 1, n)[:, None]
    x[:na] *= ramp(na)
    x[len(x) - nr:] *= ramp(nr)[::-1]
    return x


def pan(x, p=0.0):
    """Equal-power pan, -1 left to 1 right. Stereo input is only balanced."""
    a = (p + 1) * np.pi / 4
    g = np.array([np.cos(a), np.sin(a)]) * np.sqrt(2)
    return (x[:, None] if x.ndim == 1 else x) * g


def norm(x, peak=0.9):
    return x * (peak / (np.abs(x).max() + 1e-9))


def put(buf, x, at, g=1.0):
    """Mix x into buf at sample `at`, clipped to the buffer."""
    i = int(at)
    if i < 0:
        x, i = x[-i:], 0
    k = min(len(x), len(buf) - i)
    if k > 0:
        buf[i:i + k] += (x[:k, None] if buf.ndim == 2 and x.ndim == 1 else x[:k]) * g


def fx(x, *plugins):
    y = pb.Pedalboard(list(plugins))(np.atleast_2d(x.T).astype(np.float32), SR)
    return y.T.astype(float) if x.ndim == 2 else y[0].astype(float)


@njit(cache=True)
def _svf(x, fc, q, mode):
    """State-variable filter with a cutoff per sample. mode 0 low, 1 band, 2 high."""
    y = np.empty_like(x)
    a = b = 0.0
    k = 1 / q
    for i in range(len(x)):
        g = np.tan(np.pi * min(fc[i], 20000.0) / 44100.0)
        a1 = 1 / (1 + g * (g + k))
        v3 = x[i] - b
        v1 = a1 * a + g * a1 * v3
        v2 = b + g * v1
        a, b = 2 * v1 - a, 2 * v2 - b
        y[i] = v2 if mode == 0 else v1 if mode == 1 else x[i] - k * v1 - v2
    return y


def svf(x, fc, q=0.8, mode='low'):
    fc = np.broadcast_to(np.asarray(fc, float), x.shape).copy()
    return _svf(x.astype(float), fc, q, {'low': 0, 'band': 1, 'high': 2}[mode])


@njit(cache=True)
def _saw(f, ph, width):
    """Band-limited saw (width < 0) or pulse of the given width; f is Hz per sample."""
    y = np.empty_like(f)

    def blep(t, dt):
        if t < dt:
            t /= dt
            return t + t - t * t - 1
        if t > 1 - dt:
            t = (t - 1) / dt
            return t * t + t + t + 1
        return 0.0
    for i in range(len(f)):
        dt = f[i] / 44100.0
        ph += dt
        ph -= np.floor(ph)
        s = 2 * ph - 1 - blep(ph, dt)
        if width >= 0:
            p2 = (ph + width) % 1.0
            s -= 2 * p2 - 1 - blep(p2, dt)
        y[i] = s
    return y


def saw(f, sec, phase=0.0, width=-1.0):
    return _saw(np.broadcast_to(np.asarray(f, float), (n_(sec),)).copy(), phase, width)


def env(sec, a, d, s, r):
    """ADSR where sec is the held time; the release follows it."""
    t = t_(sec + r)
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    k = n_(sec)
    if k < len(e):
        e[k:] = e[k - 1] * np.exp(-(t[k:] - t[k]) / (r / 5 + 1e-4))
    return fade(e, 0, 0.004)


def supersaw(m, sec, voices=7, detune=0.14, a=0.01, d=0.4, s=0.7, r=0.25, cut=(900, 6000), fd=0.4, q=0.8, key=0):
    """Stereo detuned saws through a decaying low-pass. cut = (resting, opened) in Hz."""
    e = env(sec, a, d, s, r)
    L = len(e) / SR
    g = rng('ss', m, key)
    t = np.arange(len(e)) / SR
    out = np.zeros((len(e), 2))
    for i in range(voices):
        u = 0 if voices == 1 else 2 * i / (voices - 1) - 1
        out += pan(saw(hz(m + u * detune), L, g.random())[:len(e)], u * 0.8) / np.sqrt(voices)
    fc = cut[0] + (cut[1] - cut[0]) * np.exp(-t / fd)
    return np.stack([svf(out[:, c], fc, q) for c in (0, 1)], 1) * e[:, None] * 0.35


def lead(m, sec, prev=None, wave=-1.0, cut=4200, vib=0.12, a=0.012, r=0.12):
    """Solo voice with glide from the previous pitch and delayed vibrato."""
    e = env(sec, a, 0.5, 0.8, r)
    t = np.arange(len(e)) / SR
    p = m + (0 if prev is None else (prev - m) * np.exp(-t / 0.022))
    p = p + vib * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.18) / 0.25, 0, 1)
    x = saw(hz(p), len(e) / SR, 0, wave) + 0.7 * saw(hz(p + 0.09), len(e) / SR, 0.4, wave) + 0.4 * saw(hz(p - 12), len(e) / SR, 0.2, 0.5)
    return svf(np.tanh(x * 0.6), cut * (0.7 + 0.5 * np.exp(-t / 0.15)), 1.1) * e * 0.5


def bass(m, sec, cut=(180, 1400), fd=0.12, drive=1.6, sub=0.8, q=1.4, r=0.05, s=0.75):
    e = env(sec, 0.004, 0.25, s, r)
    t = np.arange(len(e)) / SR
    f = hz(m)
    x = saw(f, len(e) / SR) + 0.6 * saw(f * 1.004, len(e) / SR, 0.3, 0.5)
    x = svf(x * 0.5, cut[0] + (cut[1] - cut[0]) * np.exp(-t / fd), q)
    return np.tanh((x + sub * np.sin(2 * np.pi * f * t)) * drive) / drive * e


def fm(m, sec, ratio=3.5, index=2.5, decay=0.6, r=0.4, bright=0.15):
    """Bell or electric-piano tone."""
    t = t_(sec + r)
    f = hz(m)
    mod = np.sin(2 * np.pi * f * ratio * t) * index * np.exp(-t / bright)
    x = np.sin(2 * np.pi * f * t + mod) + 0.25 * np.sin(2 * np.pi * f * 2.001 * t) * np.exp(-t / (decay * 0.5))
    return fade(x * np.exp(-t / decay), 0.001, 0.02) * 0.6


# --- drums
def kick(f0=46, punch=170, dec=0.32, click=0.35, drive=1.8, key=0):
    t = t_(dec * 2)
    ph = 2 * np.pi * np.cumsum(f0 + punch * np.exp(-t / 0.028) + 420 * np.exp(-t / 0.005)) / SR
    x = np.sin(ph) * np.exp(-t / dec * 1.6)
    c = filt(noise(0.02, key), 'high', 2500) * np.exp(-t_(0.02) / 0.004) * click
    x[:len(c)] += c
    return fade(np.tanh(x * drive) / np.tanh(drive), 0.0005, 0.03) * 0.62


def snare(tone=190, dec=0.17, snap=1.0, key=0):
    t = t_(0.42)
    b = (np.sin(2 * np.pi * np.cumsum(tone * (1 + 0.8 * np.exp(-t / 0.012))) / SR) * np.exp(-t / 0.075)
         + 0.5 * np.sin(2 * np.pi * tone * 1.62 * t) * np.exp(-t / 0.05))
    n = filt(noise(0.42, ('sn', key)), 'band', (900, 11000))
    n = n * (np.exp(-t / dec) * 0.55 + np.exp(-t / 0.012) * 0.6) * snap
    return fade(np.tanh((b * 0.8 + n * 0.55) * 1.5), 0.0005, 0.05)


def clap(key=0):
    t = t_(0.4)
    e = sum(np.where(t > d, np.exp(-(t - d) / 0.007), 0) for d in (0, 0.011, 0.021)) * 0.6 + np.where(t > 0.03, np.exp(-(t - 0.03) / 0.085), 0)
    n = np.stack([filt(noise(0.4, ('cl', key, c)), 'band', (750, 7000)) for c in (0, 1)], 1)
    return fade(n * e[:, None] * 0.6, 0.0005, 0.05)


def hat(dec=0.04, key=0, tone=1.0):
    t = t_(max(0.06, dec * 5))
    x = sum(np.sign(np.sin(2 * np.pi * f * tone * t + i)) for i, f in enumerate((3170, 4230, 5410, 6790, 8230, 9410)))
    x = filt(x * 0.16 + noise(len(t) / SR, ('hh', key))[:len(t)] * 0.6, 'high', 7200, 3)
    return fade(x * np.exp(-t / dec), 0.0005, 0.01) * 0.8


def crash(dec=1.3, key=0):
    t = t_(dec * 3)
    out = []
    for c in (0, 1):
        g = rng('cr', key, c)
        x = sum(np.sin(2 * np.pi * f * t + g.random() * 6) for f in g.uniform(2400, 12500, 40)) * 0.09
        x = filt(x + noise(len(t) / SR, ('cr', key, c))[:len(t)] * 0.7, 'high', 3200)
        out.append(x * (np.exp(-t / dec) * 0.7 + np.exp(-t / 0.05) * 0.5))
    return fade(np.stack(out, 1), 0.0008, 0.3) * 0.5


def drum(f=70, dec=0.6, key=0, slap=0.5):
    """Large skin drum, from tom to taiko."""
    t = t_(dec * 3)
    x = sum(a * np.sin(2 * np.pi * np.cumsum(f * r * (1 + 0.35 * np.exp(-t / 0.03))) / SR) * np.exp(-t / (dec * d))
            for r, a, d in ((1, 1, 1), (1.59, 0.5, 0.55), (2.14, 0.3, 0.4), (2.65, 0.2, 0.3)))
    x += filt(noise(len(t) / SR, ('dr', key))[:len(t)], 'band', (300, 4000)) * np.exp(-t / 0.018) * slap * 1.5
    return fade(np.tanh(x * 1.2), 0.001, 0.1) * 0.42


def shaker(dec=0.05, key=0):
    t = t_(0.12)
    return fade(filt(noise(0.12, ('sh', key)), 'band', (5000, 12000)) * np.minimum(t / 0.018, np.exp(-(t - 0.018) / dec)), 0.001, 0.02) * 0.5


def sleigh(dec=0.22, key=0):
    """A shake of sleigh bells: dozens of tiny detuned bells rattling."""
    g = rng('sleigh', key)
    out = np.zeros((n_(dec * 5), 2))
    for _ in range(26):
        d = g.uniform(0.04, 0.16)
        t = t_(d * 5)
        f = g.choice([3150, 3520, 4180, 4700, 5600, 6650, 7900]) * g.uniform(0.985, 1.015)
        b = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.51 * t)) * np.exp(-t / d)
        put(out, pan(fade(b, 0.0008, 0.01), g.uniform(-0.7, 0.7)), n_(abs(g.normal(0, dec * 0.35))), g.uniform(0.4, 1))
    return out * 0.13


def sweep(sec, f0=300, f1=9000, up=True, q=1.3, key=0):
    t = np.linspace(0, 1, n_(sec))
    u = t if up else 1 - t
    fc = f0 * (f1 / f0) ** u
    x = np.stack([svf(noise(sec, ('sw', key, c)), fc, q, 'band') for c in (0, 1)], 1)
    return fade(x * (u ** 1.6)[:, None], 0.005, 0.02) * 0.5


# --- space and loudness
def room(sec=2.2, bright=6500, pre=0.018, key='hall', low=160):
    """Stereo impulse response: sparse early reflections, then a tail that loses its treble first."""
    t = t_(sec * 1.4)
    g = rng('ir', key)
    out = np.zeros((len(t), 2))
    for c in (0, 1):
        for lo, hi, dec in ((low, 700, 1.1), (700, 2500, 1.0), (2500, bright, 0.55)):
            out[:, c] += filt(g.standard_normal(len(t)), 'band', (lo, hi)) * np.exp(-6.9 * t / (sec * dec))
        out[:, c] *= 1 - np.exp(-t / 0.02)
        for _ in range(14):
            i = n_(g.uniform(0.004, 0.07))
            out[i, c] += g.choice([-1, 1]) * g.uniform(1.5, 4) * np.exp(-i / SR / 0.05)
    out = np.concatenate([np.zeros((n_(pre), 2)), out])
    return out / np.sqrt((out ** 2).sum(0))


def reverb(x, ir):
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    return np.stack([fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1)


def loudness(x):
    """Integrated loudness in LUFS (ITU-R BS.1770, with gating)."""
    y = x if x.ndim == 2 else np.stack([x, x], 1) / np.sqrt(2)
    y = lfilter([1.5308412300, -2.6509799952, 1.1690790799], [1, -1.6636551133, 0.7125954281], y, axis=0)
    y = lfilter([1, -2, 1], [1, -1.9891696736, 0.9891990357], y, axis=0)
    w, h = n_(0.4), n_(0.1)
    p = np.array([(y[i:i + w] ** 2).mean(0).sum() for i in range(0, max(1, len(y) - w + 1), h)]) + 1e-12
    p = p[p > 10 ** ((-70 + 0.691) / 10)]
    if not len(p):
        return -70.0
    p = p[p > p.mean() * 0.1]
    return -0.691 + 10 * np.log10(p.mean())


def limit(x, ceil=-1.0, look=0.004, release=0.08):
    """Look-ahead peak limiter: turns down before a peak arrives, recovers smoothly."""
    pk = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    need = np.minimum(1, db(ceil) / (pk + 1e-9))
    k = n_(look)
    g = _release(minimum_filter1d(need, 2 * k + 1), 1 - np.exp(-1 / (release * SR)))
    g = uniform_filter1d(g, k)
    return x * (g[:, None] if x.ndim == 2 else g)


@njit(cache=True)
def _release(need, a):
    g, y = 1.0, np.empty_like(need)
    for i in range(len(need)):
        g = min(need[i], g + (1 - g) * a)
        y[i] = g
    return y


def save(name, x, q):
    """Write audio/<name>.mp3."""
    path = os.path.join(OUT, name + '.mp3')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    ch = 1 if x.ndim == 1 else 2
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-',
           '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', str(q), path]
    subprocess.run(cmd, input=x.astype('<f4').tobytes(), check=True)
    return path


def save_loop(name, x, q):
    k = n_(PAD)
    save(name, np.concatenate([x[-k:], x, x[:k]]), q)


def build(kind, table, make):
    """Make the entries named on the command line, or all of them, and keep the index audio/<kind>.json."""
    path = os.path.join(OUT, kind + '.json')
    info = json.load(open(path)) if os.path.exists(path) else {}
    with Pool(4) as pool:
        for name, entry in pool.imap_unordered(make, sys.argv[1:] or list(table)):
            info[name] = entry
            print(name, entry, flush=True)
    json.dump({k: info[k] for k in table if k in info}, open(path, 'w'), separators=(',', ':'))
