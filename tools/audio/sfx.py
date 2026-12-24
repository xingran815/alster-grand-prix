"""One-shot effects and vehicle loops, packed into one file: audio/sfx.mp3.

    python3 tools/audio/sfx.py

Tonal effects are written in D. The game shifts them to the key of the music that is playing.
"""
import json
import pedalboard as pb
from score import *
from field import cut
from real import note, player

HALL, SMALL, PLATE = room(2.4, 7000, key='sfx-hall'), room(0.7, 8000, key='sfx-small'), room(1.3, 10000, key='sfx-plate', low=400)


def inst(prog, notes, bank=0):
    """Sampled instrument with notes given in seconds: (start, length, 'A5' or midi, velocity)."""
    s = Song('inst', 60, max(1, int(np.ceil(max(n[0] + n[1] for n in notes)))), 1)
    x = s.sampled(prog, [(b, d, pitch(m) if isinstance(m, str) else m, v) for b, d, m, v in notes], bank, 0)
    return x[n_(ROLL):n_(ROLL + s.beats + 3)]


def played(who, notes, vel=0.8):
    """Recorded musicians, notes given in seconds: (start, length, 'D5')."""
    out = np.zeros((n_(max(b + d for b, d, _ in notes) + 1.8), 2))
    for i, (b, d, m) in enumerate(notes):
        x, pre = note(*player(who, pitch(m)), d, vel, i)
        put(out, x, n_(0.3 + b) - pre)
    return norm(out[n_(0.3):])


def many(name, start, sec, n, spread, key=0):
    """One shout becomes a crowd: many throats, each at its own pitch, moment and distance."""
    g, x = rng('many', name, key), cut(name, start, sec).mean(1)
    out = np.zeros((n_(sec * 1.3 + spread + 0.1), 2))
    for _ in range(n):
        r = g.uniform(0.82, 1.22)
        put(out, pan(np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x), g.uniform(-0.9, 0.9)), n_(abs(g.normal(0, spread / 2.5)) % spread), g.uniform(0.3, 1))
    return norm(out)


def mix(sec, *parts):
    """parts = (sound, start in seconds, gain[, pan])."""
    out = np.zeros((n_(sec), 2))
    for x, at, g, *p in parts:
        put(out, pan(x, p[0] if p else 0), n_(at) if at else 0, g)
    return fade(out, 0, min(0.25, sec * 0.2))


def wet(x, ir, g=0.3, tail=None):
    y = reverb(x, ir) * g
    y[:len(x)] += pan(x)
    return y if tail is None else y[:n_(len(x) / SR + tail)]


def trim(x, floor=-54, r=0.05):
    """Cut the inaudible end."""
    a = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    k = np.nonzero(a > a.max() * db(floor))[0][-1]
    return fade(x[:k + 1], 0.0005, r)


def bells(names, gap=0.07, g=1.0, dec=0.7, prog=None):
    x = np.zeros((n_(len(names) * gap + 2.2), 2))
    for i, nm in enumerate(names):
        put(x, pan(fm(pitch(nm), 0.05, 3.5, 1.6, dec, 2.0, 0.09), (-1) ** i * 0.25), n_(i * gap), g * 0.5)
    return x + mix(len(x) / SR, (inst(prog or 9, [(i * gap, 0.6, nm, 100) for i, nm in enumerate(names)]), 0, 0.9))


def whoosh(sec, f0, f1, peak=0.4, q=1.0, key=0):
    t = np.linspace(0, 1, n_(sec))
    e = np.where(t < peak, (t / peak) ** 2, ((1 - t) / (1 - peak)) ** 1.6)
    fc = f0 * (f1 / f0) ** (np.where(t < peak, t / peak, 1 - (t - peak) / (1 - peak) * 0.7))
    return np.stack([svf(noise(sec, ('wh', key, c)), fc, q, 'band') for c in (0, 1)], 1) * e[:, None]


def shatter(n=40, sec=0.6, lo=2500, hi=9500, key=0):
    g = rng('shatter', key)
    out = np.zeros((n_(sec + 0.6), 2))
    for _ in range(n):
        d = g.uniform(0.02, 0.14)
        t = t_(d * 5)
        f = g.uniform(lo, hi)
        put(out, pan(fade(np.sin(2 * np.pi * f * t) * np.exp(-t / d), 0.0004), g.uniform(-0.8, 0.8)), n_(sec * g.random() ** 2.2), g.uniform(0.1, 0.4))
    b = filt(noise(0.12, ('shb', key)), 'high', 3000) * np.exp(-t_(0.12) / 0.02)
    put(out, b, 0, 0.6)
    return out


def snow(sec=0.4, key=0, f=(300, 3500), dec=0.09):
    """Packed snow bursting: filtered noise broken into grains."""
    g = rng('snow', key)
    t = t_(sec)
    x = filt(noise(sec, ('snw', key)), 'band', f) * np.exp(-t / dec)
    x *= 0.5 + np.interp(t, np.arange(0, sec + 0.01, 0.006), g.random(len(np.arange(0, sec + 0.01, 0.006))) ** 2 * 1.6)
    return fade(x + 0.8 * np.sin(2 * np.pi * np.cumsum(60 + 90 * np.exp(-t / 0.03)) / SR) * np.exp(-t / 0.08), 0.001, 0.05)


def thump(f=55, sec=0.5, dec=0.14, punch=120):
    t = t_(sec)
    return fade(np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f + punch * np.exp(-t / 0.025)) / SR) * np.exp(-t / dec)), 0.0008, 0.05)


def metal(key=0, sec=0.5, base=420, n=14, dec=0.12):
    g = rng('metal', key)
    t = t_(sec)
    x = sum(np.sin(2 * np.pi * base * r * t + g.random() * 6) * np.exp(-t / (dec * g.uniform(0.4, 1.4))) / (1 + i * 0.12)
            for i, r in enumerate(np.sort(g.uniform(1, 11, n))))
    return fade(x / 4, 0.0004, 0.05)


def jet(sec=1.0, key=0):
    """Boost ignition: a thump, a roar and a rising tone."""
    t = t_(sec)
    e = np.minimum(1, t / 0.02) * np.exp(-t / (sec * 0.32))
    roar = np.stack([svf(noise(sec, ('jet', key, c)), 500 + 3800 * np.exp(-t / 0.25), 0.8) for c in (0, 1)], 1)
    crack = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 47 * t)) * np.exp(-t / 0.3)
    tone = svf(saw(120 + 260 * (1 - np.exp(-t / 0.22)), sec), 1800, 1.2) * np.exp(-t / 0.3)
    return fade(np.tanh(roar * (e * crack)[:, None] * 1.4 + pan(tone * 0.35)) + pan(thump(48, sec, 0.16) * 0.9), 0.001, 0.08)


def foghorn(f=73.4, sec=1.9):
    t = t_(sec)
    e = np.minimum(1, t / 0.07) * np.minimum(1, (sec - t) / 0.25)
    bend = 1 - 0.05 * np.exp(-t / 0.05)
    x = sum(saw(f * r * bend, sec, i * 0.3) * a for i, (r, a) in enumerate(((1, 1), (1.004, 0.8), (1.4983, 0.7), (2.003, 0.4), (0.5, 0.6))))
    x = svf(np.tanh(x * 0.8), 850 * e + 90, 1.0) * e + filt(noise(sec, 'fh'), 'band', (200, 1500)) * e * 0.06
    return wet(np.tanh(x * 1.3), HALL, 0.45, 1.8)


def thunder(key=0):
    g = rng('th', key)
    sec = 5.0
    t = t_(sec)
    out = np.zeros((len(t), 2))
    for c in (0, 1):
        n = noise(sec, ('th', key, c))
        roll = sum(np.exp(-np.maximum(0, t - a) / g.uniform(0.3, 0.9)) * (t > a) * g.uniform(0.3, 1) for a in np.r_[0.12, g.uniform(0.1, 2.2, 7)])
        out[:, c] = svf(n, 90 + 900 * np.exp(-t / 0.5), 0.7) * roll * 1.6 + filt(n, 'band', (900, 8000)) * np.exp(-t / 0.09) * 1.1 + filt(n, 'low', 70) * roll * 5
    return fade(np.tanh(out * 1.1), 0.002, 1.2)


def ice_rise(sec=0.9, up=True):
    n = 26
    parts = []
    for i in range(n):
        u = i / n
        m = 74 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 5) * 0.8
        parts.append((fm(m, 0.03, 2.76, 1.2, 0.18, 0.4, 0.05), (u if up else 1 - u) ** 1.3 * sec, 0.16, np.sin(i * 2.1) * 0.7))
    return mix(sec + 0.8, *parts, (sweep(sec, 1500, 12000, up), 0, 0.35))


# --- vehicle loops: each is a whole number of cycles, so it repeats without a seam
def engine(f, sec=1.2, rough=0.05, bright=1.0, key=0):
    """Single-cylinder kart engine at f firings per second: pressure pulses through a tuned exhaust."""
    n = int(round(sec * f))
    L = n_(n / f)
    x = np.zeros(L * 3)
    t = t_(0.05)
    for k in range(n * 3):
        i = k % n
        a = 1 + rough * _loop(key, i, 0) * 3 + (0.12 if i % 2 else 0)
        at = int((k + rough * 0.25 * _loop(key, i, 1)) / f * SR)
        p = np.exp(-t / 0.0022) - np.exp(-t / 0.0005) - 0.35 * np.exp(-((t - 0.0052) / 0.0016) ** 2)
        put(x, p * a, max(0, at))
        put(x, rng('en', key, i).standard_normal(len(t)) * np.exp(-t / 0.004) * 0.10 * bright * a, max(0, at))
    pipes = ((310, 5, 0.9), (640, 6, 0.8), (1150, 5, 0.6 * bright), (2300, 4, 0.4 * bright), (4100, 3, 0.2 * bright))
    y = filt(x, 'low', 420) * 0.7 + sum(svf(x, fc, q, 'band') * a for fc, q, a in pipes)
    y = np.tanh(y / np.abs(y).max() * 2.4)
    y = filt(y, 'high', 45)
    return y[L:2 * L] * 0.6


def _loop(*key):
    return rng('l', *key).standard_normal()


def noise_loop(sec, bands, key=0, mod=None):
    """Seamless filtered noise. bands = [(low, high, gain)], mod = [(cycles per loop, depth)]."""
    n = n_(sec)
    out = np.zeros((n, 2))
    f = np.fft.rfftfreq(n, 1 / SR)
    for c in (0, 1):
        g = rng('nl', key, c)
        shape = sum(a * np.exp(-0.5 * (np.log2(np.maximum(f, 1) / np.sqrt(lo * hi)) / (np.log2(hi / lo) / 2)) ** 2) / np.sqrt(hi - lo) for lo, hi, a in bands)
        out[:, c] = np.fft.irfft(shape * np.exp(2j * np.pi * g.random(len(f))), n)
    u = np.arange(n) / n
    for i, (k, d) in enumerate(mod or []):
        out *= (1 + d * np.sin(2 * np.pi * k * u + i * 1.7))[:, None]
    return out / np.sqrt((out ** 2).mean()) * 0.16


def grains(sec, rate, f, dec, key=0):
    """Seamless crackle: gravel, sparks, packed snow."""
    g = rng('gr', key)
    L = n_(sec)
    x = np.zeros((L + SR, 2))
    for _ in range(int(sec * rate)):
        d = g.uniform(0.3, 1.2) * dec
        b = g.standard_normal(n_(d * 5)) * np.exp(-t_(d * 5) / d)
        put(x, pan(b, g.uniform(-0.6, 0.6)), int(g.random() * L), g.random() ** 2)
    x[:SR] += x[L:]
    return filt(np.concatenate([x[:L]] * 3), 'band', f)[L:2 * L] * 0.5


def squeal(sec=1.6, key=0):
    """Tyres at the limit: a few unstable squeaks over a scrub."""
    n = n_(sec)
    u = np.arange(n) / n
    out = np.zeros((n, 2))
    for i, f in enumerate((780, 985, 1240, 1630)):
        c = round(f * sec)
        ph = 2 * np.pi * c * u + 5 * np.sin(2 * np.pi * (3 + i) * u + i) + 1.4 * np.sin(2 * np.pi * (31 + 4 * i) * u)
        a = 0.6 + 0.4 * np.sin(2 * np.pi * (2 + i) * u + i * 2)
        out += pan((np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * a / (1 + i * 0.4), np.sin(i * 2) * 0.4)
    return np.tanh(out * 0.6) * 0.3 + noise_loop(sec, [(500, 2600, 1)], key) * 0.4


LOOPS = {
    'engine-low': lambda: engine(38, 1.6, 0.09, 0.7, 1), 'engine-mid': lambda: engine(84, 1.5, 0.05, 1.0, 2), 'engine-high': lambda: engine(152, 1.4, 0.035, 1.25, 3),
    'tyre': squeal,
    'slide': lambda: noise_loop(2, [(700, 5000, 1), (120, 400, 0.6)], 'slide', [(3, 0.2), (7, 0.15)]) + grains(2, 160, (900, 6000), 0.008, 'slide') * 0.8,
    'road': lambda: noise_loop(2, [(60, 320, 1), (500, 1600, 0.35)], 'road', [(5, 0.1)]),
    'snow': lambda: noise_loop(2, [(200, 1400, 1), (2500, 6000, 0.3)], 'snow', [(4, 0.12)]) * 0.8 + grains(2, 240, (400, 5000), 0.007, 'snowroll') * 0.7,
    'wet': lambda: noise_loop(2, [(1500, 9000, 1), (200, 800, 0.5)], 'wet', [(3, 0.14), (8, 0.08)]),
    'flood': lambda: noise_loop(2.4, [(250, 2500, 1), (90, 250, 0.8), (3000, 9000, 0.3)], 'flood', [(5, 0.25), (11, 0.15)]),
    'wood': lambda: sum(np.roll(np.pad(pan(thump(105, 0.12, 0.03, 60)), ((0, n_(1.0) - n_(0.12)), (0, 0))), int(n_(1.0) * i / 8), 0) * (0.5 if i % 2 else 0.35) for i in range(8)),
    'wind': lambda: noise_loop(4, [(250, 900, 1), (900, 3500, 0.35)], 'wind', [(2, 0.2), (5, 0.12)]),
    'jet': lambda: np.tanh(noise_loop(1.5, [(90, 500, 1), (700, 4000, 0.5)], 'jetl', [(70, 0.35)]) * 2.2) * 0.4,
    'sparks': lambda: grains(1.5, 130, (3000, 13000), 0.005, 'sparks') + noise_loop(1.5, [(3500, 9000, 1)], 'spk', [(45, 0.6)]) * 0.35,
    'sleighbells': lambda: _bell_loop(),
    'shimmer': lambda: _shimmer(),
}


def _bell_loop():
    L = n_(1.6)
    x = np.zeros((L * 2 + SR, 2))
    for i in range(16):
        put(x, sleigh(0.1, i % 8), i * L // 8, 1.0 if i % 2 == 0 else 0.55)
    return x[L:2 * L] * 1.2


def _shimmer():
    n = n_(2)
    u = np.arange(n) / n
    out = np.zeros((n, 2))
    for i, m in enumerate((86, 90, 93, 98, 102)):
        c = round(hz(m) * 2)
        out += pan(np.sin(2 * np.pi * c * u) * (0.5 + 0.5 * np.sin(2 * np.pi * (5 + 2 * i) * u + i)), np.sin(i * 2.4) * 0.8)
    return out * 0.06


def goal(sec):
    """A stadium jumping up."""
    return fade(norm(cut('stadium', 2.1, sec)), 0.02, 0.6)


def band():
    """The main theme in six seconds, by everybody."""
    q = 0.375  # seconds per beat
    line, at = [], 0
    for m, d in zip('D5 A4 D5 E5 F#5 G5 A5 B5 A5 G5 E5 D5'.split(), (1.5, 0.5, 1, 1, 1.5, 0.5, 2, 1.5, 0.5, 1, 1, 3)):
        line.append((at * q, d * q * 0.95, m))
        at += d
    chord = lambda names, b: [(b * q, 3.7 * q, m) for m in names.split()]
    low = lambda ms: [(b * q, 0.9 * q, m) for b, m in ms]
    x = mix(8, (played('trumpet', line, 1), 0, 0.8, 0.1), (played('violins', line), 0, 0.7, -0.4), (played('glockenspiel', [(b, d, m[:-1] + str(int(m[-1]) + 1)) for b, d, m in line]), 0, 0.2, 0.4),
            (played('horn', chord('D4 F#4 A3', 0) + chord('D4 F#4 B3', 4) + chord('D4 E4 G3', 8) + chord('D4 F#4 A3', 12)), 0, 0.5, -0.2),
            (played('tuba', low([(0, 'D2'), (2, 'A2'), (4, 'B1'), (6, 'F#2'), (8, 'G2'), (10, 'A2'), (12, 'D2')])), 0, 0.6), (played('timpani', low([(0, 'D3'), (10, 'A2'), (11, 'A2'), (12, 'D3')]), 1), 0, 0.5),
            *[(snare(190, 0.12, 0.8, i), b * q, 0.22) for i, b in enumerate((1, 3, 5, 7, 9, 10.5, 11, 11.5))], (crash(1.2), 0, 0.2), (crash(1.4), 12 * q, 0.3), *[(sleigh(0.12, i), i * q / 2, 0.12) for i in range(24)])
    return wet(x, HALL, 0.25, 1)


def swell(name, start, sec=3.0):
    """A crowd that rises as you come past and settles behind you."""
    return norm(cut(name, start, sec)) * np.interp(t_(sec), (0, 0.5, 1.4, sec), (0, 1, 0.8, 0))[:, None]


def bit(name, start, sec):
    return fade(norm(cut(name, start, sec)), 0.002, 0.05)


def finds():
    """Heard once or twice in a race. Each has its own file, so that it takes no memory until it is played."""
    m, k = [fade(norm(cut(n, at, sec)), 0.005, 0.05) for n, at, sec in (('moin-m', 0.45, 0.72), ('moin-k', 0.1, 0.56))]
    crowd = lambda n, spread, key: norm(mix(1.8, (many('moin-m', 0.45, 0.72, n, spread, key), 0, 1.0), (many('moin-k', 0.1, 0.56, n, spread, key), 0.08, 0.8)))
    return {
        # the word in these files stays under CC BY-SA 4.0, see audio/CREDITS.md
        'moin-1': m, 'moin-2': k, 'moin-3': fx(m, pb.PitchShift(-3)), 'moin-crowd': wet(crowd(7, 0.35, 1), SMALL, 0.3), 'moin-all': wet(crowd(45, 0.22, 2), HALL, 0.35),
        'melody': band(),
        'swan': mix(2.4, (filt(bit('swan', 0, 2.1), 'band', (140, 1400)), 0, 1.0), *[(whoosh(0.2, 400, 900, 0.5, 2.5, 50 + i), 0.1 + i * 0.36, 0.5) for i in range(5)]),
        'mors': wet(mix(1.6, (many('hey', 0.02, 0.5, 40, 0.07), 0, 1.0), (many('hey', 0.02, 0.5, 40, 0.07, 1), 0.52, 1.0)), SMALL, 0.3),
        'trumpet': wet(filt(played('trumpet', [(t, d, m) for t, d, m in zip(np.cumsum([0] + [0.52] * 7), [0.5] * 7 + [1.3], ('D5', 'C#5', 'B4', 'C#5', 'A4', 'B4', 'C#5', 'D5'))], 0.6), 'low', 3200), HALL, 0.7),
        'rat': mix(1.1, (filt(bit('rats', 0.0, 0.6), 'high', 1500), 0, 1.0), *[(grains(0.03, 200, (1500, 5000), 0.004, 60 + i), 0.1 + i * 0.07, 0.35) for i in range(8)]),
        'gulls': wet(mix(3.0, (bit('gull', 0.44, 2.3), 0, 1.0, -0.5), (bit('gull', 1.75, 1.15), 0.5, 0.7, 0.6), (bit('gull', 3.55, 1.0), 1.2, 0.8, 0.1), (bit('gull', 0.44, 0.5), 2.1, 0.5, -0.8)), SMALL, 0.3),
        'bananas': wet(mix(2.6, (bit('boxes', 0.98, 0.9), 0, 0.7), (many('hey', 0.02, 0.5, 1, 0.01), 0.3, 0.7), (many('hey', 0.02, 0.5, 24, 0.12, 2), 0.95, 0.9), (swell('cheers', 73, 1.8), 0.8, 0.5)), SMALL, 0.2),
        'button': mix(3.0, (bit('boxes', 2.24, 0.12), 0, 0.4), (norm(cut('toyheli', 5, 2.8)) * np.interp(t_(2.8), (0, 0.5, 1.8, 2.8), (0, 0.8, 1, 0))[:, None], 0.12, 1.0)),
        'porpoise': mix(1.6, (filt(bit('blow', 0.35, 1.1), 'band', (500, 6000)) * np.exp(-t_(1.1) / 0.16)[:, None], 0, 1.0), (bit('splash', 0.52, 1.2) * np.exp(-t_(1.2) / 0.3)[:, None], 0.35, 0.35)),
        'late': wet(mix(3.0, (filt(inst(14, [(0, 0.6, 'A4', 100), (0.42, 0.6, 'F#4', 100), (0.84, 1.2, 'D4', 100)]), 'band', (350, 3200)), 0, 1.0), (norm(cut('grumble', 5.0, 1.3)), 1.5, 0.35)), HALL, 0.4, 0.7),
        'hossa': wet(mix(2.6, (many('hey', 0.02, 0.5, 40, 0.06, 3), 0, 0.8), (played('brass', [(0, 0.14, 'A4'), (0, 0.14, 'D5'), (0.2, 0.7, 'D5'), (0.2, 0.7, 'F#5'), (0.2, 0.7, 'A4')], 1), 0, 0.6), *[(fm(86 + (i * 7) % 24, 0.02, 2.8, 1.2, 0.2, 0.4), 0.3 + i * 0.07, 0.14, np.sin(i * 1.7)) for i in range(26)]), HALL, 0.25),
        'grumble': norm(cut('grumble', 0.4, 1.7)) * np.interp(t_(1.7), (0, 0.05, 1.5, 1.7), (0, 1, 1, 0))[:, None],
    }


def shots():
    ho = fade(norm(cut('santa', 0, 2.6)), 0.01, 0.2)
    slip = lambda sec, a, b: svf(saw(np.geomspace(a, b, n_(sec)), sec, 0, 0.3), 2600, 2) * np.sin(np.linspace(0, np.pi, n_(sec))) ** 0.5
    pop = lambda f, d=0.05: np.sin(2 * np.pi * np.cumsum(np.linspace(f, f * 2.2, n_(d))) / SR) * np.exp(-t_(d) / (d * 0.4))
    out = {
        # menus and start
        'ui-move': mix(0.2, (fm(81, 0.01, 2, 0.8, 0.05, 0.1), 0, 0.5)),
        'ui-select': bells(['A5', 'D6'], 0.06, 0.9, 0.35), 'ui-back': bells(['D6', 'A5'], 0.06, 0.8, 0.3),
        'count': wet(mix(0.7, (inst(14, [(0, 0.5, 'D5', 110)]), 0, 0.9), (fm(74, 0.12, 1, 1, 0.25, 0.3), 0, 0.5), (thump(65, 0.4), 0, 0.5)), PLATE, 0.2),
        'go': wet(mix(1.6, (inst(61, [(0, 0.9, m, 120) for m in ('D5', 'F#5', 'A5', 'D6')]), 0, 1.0), (inst(14, [(0, 1, 'D6', 110)]), 0, 0.7), (crash(0.9), 0, 0.4), (thump(50, 0.6), 0, 0.8), (goal(1.6), 0.05, 0.5)), PLATE, 0.2),
        # driving
        'hop': mix(0.22, (pop(180, 0.09), 0, 0.5), (whoosh(0.16, 500, 1600, 0.3), 0, 0.35)),
        'skid': fade(mix(0.4, (squeal(1.6)[:n_(0.4)], 0, 1.3)) * np.linspace(1, 0, n_(0.4))[:, None], 0.01, 0.05),
        **{f'drift-{i}': wet(mix(0.7, (bells(ns, 0.04, 0.7, 0.35), 0, 0.8), (grains(0.4, 300, (3000, 12000), 0.005, i) * np.linspace(1, 0, n_(0.4))[:, None], 0, 0.8), (jet(0.4, i), 0, 0.15 * i)), SMALL, 0.2)
           for i, ns in ((1, ['D5', 'A5']), (2, ['F#5', 'D6']), (3, ['A5', 'D6', 'A6']))},
        'boost': jet(1.1), 'boost-big': mix(1.7, (jet(1.6, 1), 0, 1.0), (whoosh(1.2, 400, 6000, 0.25, key=2), 0, 0.5), (supersaw(62, 0.5, 7, 0.2, 0.01, 0.4, 0.5, 0.7, (400, 5000), 0.3), 0.02, 0.35)),
        'jump': mix(0.8, (whoosh(0.7, 350, 2600, 0.35, key=3), 0, 0.8), (pop(130, 0.14), 0, 0.5)),
        'leap': wet(mix(3.0, (whoosh(2.6, 180, 3000, 0.22, key=4), 0, 1.0), (thump(45, 0.8, 0.25), 0, 0.9), (inst(52, [(0, 2.2, m, 100) for m in ('D4', 'A4', 'D5', 'F#5', 'A5')]), 0, 0.8), (inst(46, [(i * 0.03, 1.2, 62 + d, 88) for i, d in enumerate((0, 4, 7, 12, 16, 19, 24, 28, 31, 36))]), 0.1, 0.6)), HALL, 0.35, 1.0),
        **{f'trick-{i}': wet(mix(0.7 + 0.2 * i, (whoosh(0.3 + 0.1 * i, 900, 4500 + 700 * i, 0.4, key=5 + 30 * i), 0, 0.7), (played('harp', [(j * 0.05, 0.4, m) for j, m in enumerate(run)]), 0.03, 0.9), (bells(run[-2:], 0.05, 0.5, 0.4), 0.05 * len(run), 0.5)), PLATE, 0.2)
           for i, run in ((1, ['D5', 'E5', 'A5']), (2, ['D5', 'F#5', 'A5', 'D6', 'E6']), (3, ['D5', 'F#5', 'A5', 'B5', 'D6', 'F#6', 'A6', 'D7']))},
        # style: a soft note for every nice move, climbing; then the full gauge, the surge it pays for, and what ends it
        'swing': mix(0.7, (played('marimba', [(0, 0.5, 'D4')], 0.45), 0, 0.9), (played('harp', [(0, 0.5, 'D4')], 0.4), 0, 0.4)),
        'swing-full': wet(mix(1.6, (played('harp', [(i * 0.04, 0.6, m) for i, m in enumerate(('D4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6'))]), 0, 0.9), (played('glockenspiel', [(0.48, 0.8, 'D6'), (0.48, 0.8, 'A6')]), 0, 0.35)), PLATE, 0.25),
        'fahrt': wet(mix(2.2, (whoosh(1.6, 250, 5000, 0.3, key=40), 0, 0.8), (jet(1.3, 6), 0.02, 0.6), (played('brass', [(0, 0.16, 'A4'), (0.17, 0.9, 'D5'), (0.17, 0.9, 'F#5'), (0.17, 0.9, 'D4')], 1), 0, 0.6), (thump(48, 0.7, 0.2), 0.17, 0.6)), HALL, 0.2, 0.7),
        'fahrt-end': mix(0.9, (whoosh(0.8, 2600, 350, 0.15, key=41), 0, 0.6)),
        'sloppy': mix(0.8, (squeal(1.6)[:n_(0.45)] * np.linspace(1, 0, n_(0.45))[:, None], 0, 0.5), (bit('boxes', 2.24, 0.3), 0.02, 0.4), *[(pop(150 - 14 * i, 0.09), 0.06 + 0.12 * i, 0.5 - 0.1 * i, (-1) ** i * 0.4) for i in range(4)]),
        'near': mix(0.6, (whoosh(0.5, 500, 3200, 0.35, 0.8, 42), 0, 1.0), (engine(105, 0.4) * np.sin(np.linspace(0, np.pi, n_(0.4))) ** 2, 0.02, 0.35)),
        'smash-snowman': mix(1.0, (bit('snowball', 0.19, 0.25), 0, 1.0), (snow(0.7, 12, (200, 4000), 0.2), 0, 1.0), (thump(70, 0.3, 0.08), 0, 0.8), *[(snow(0.15, 13 + i), 0.25 + 0.11 * i, 0.35, (-1) ** i * 0.5) for i in range(3)]),
        'smash-parcel': mix(1.6, (bit('boxes', 0.98, 1.2), 0, 1.0), (bit('boxes', 11.18, 0.8), 0.18, 0.7, 0.5), (bit('boxes', 17.18, 0.6), 0.36, 0.6, -0.5)),
        'smash-cone': mix(0.6, (drum(190, 0.25, 9, 0.9), 0, 0.8), (pop(420, 0.05), 0, 0.5), (drum(230, 0.2, 10, 0.9), 0.17, 0.4, 0.4), (drum(250, 0.15, 11, 0.9), 0.3, 0.25, 0.6)),
        'smash-ball': mix(0.9, (bit('ball', 0.075, 0.3), 0, 1.0), (thump(75, 0.3, 0.07), 0, 0.5), (bit('ball', 0.075, 0.3), 0.38, 0.35, 0.4), (bit('ball', 0.075, 0.3), 0.62, 0.2, 0.6)),
        'deck': wet(mix(1.2, *[(drum(62 + 7 * (i % 3), 0.5, i, 0.7), 0.02 + 0.13 * i, 0.8 - 0.1 * i, (-1) ** i * 0.25) for i in range(6)], (bit('boxes', 0.98, 0.5), 0, 0.5)), SMALL, 0.4),
        'land': mix(0.5, (thump(70, 0.35, 0.09), 0, 0.9), (snow(0.35, 1), 0, 0.45), (metal(1, 0.25, 500, 10, 0.05), 0.01, 0.12)),
        'land-big': wet(mix(1.6, (thump(38, 1.2, 0.35, 160), 0, 1.0), (snow(0.9, 2, (150, 4000), 0.25), 0, 0.8), (metal(2, 0.6, 320, 16, 0.14), 0.01, 0.35), (crash(0.8), 0, 0.35), (drum(50, 0.7), 0, 0.9)), HALL, 0.25, 0.8),
        'wall': mix(0.6, (thump(85, 0.3, 0.07), 0, 0.8), (metal(3, 0.5, 380), 0, 0.5), (filt(noise(0.2, 'w'), 'band', (400, 5000)) * np.exp(-t_(0.2) / 0.04), 0, 0.5), (grains(0.35, 200, (2500, 11000), 0.005, 'wg') * np.linspace(1, 0, n_(0.35))[:, None], 0.02, 0.8)),
        'bump': mix(0.3, (thump(120, 0.2, 0.05), 0, 0.7), (metal(4, 0.2, 620, 8, 0.04), 0, 0.3), (pop(300, 0.06), 0, 0.3)),
        'rescue': wet(mix(1.0, (ice_rise(0.7), 0, 0.9), (whoosh(0.8, 400, 3000, 0.6, key=6), 0, 0.4)), PLATE, 0.3),
        # collecting
        'coin': mix(0.7, (bells(['A5', 'E6'], 0.055, 0.8, 0.4), 0, 0.8), (metal(5, 0.12, 2600, 6, 0.03), 0, 0.15)),
        'coin-max': mix(0.9, (bells(['A5', 'E6', 'A6'], 0.055, 0.8, 0.5), 0, 0.8)),
        'memory': wet(mix(2.2, (bells(['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D7'], 0.075, 0.8, 0.8), 0, 0.8), (inst(52, [(0, 1.4, m, 90) for m in ('D5', 'F#5', 'A5')]), 0.15, 0.5), (inst(61, [(0.5, 0.7, m, 105) for m in ('D5', 'A5', 'D6')]), 0, 0.5)), HALL, 0.3, 1.0),
        'box': mix(0.9, (shatter(34, 0.4, key=1), 0, 0.7), (filt(noise(0.3, 'paper'), 'band', (900, 7000)) * np.exp(-t_(0.3) / 0.07) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 31 * t_(0.3)))), 0, 0.5), (bells(['D6', 'A6'], 0.05, 0.5, 0.4), 0.02, 0.6), (thump(110, 0.2, 0.05), 0, 0.5)),
        'roll': mix(0.09, (fm(86, 0.005, 2, 0.6, 0.025, 0.06), 0, 0.5)),
        'ready': wet(mix(0.9, (bells(['A5', 'D6', 'F#6', 'A6'], 0.055), 0, 0.8)), PLATE, 0.2),
        # tools
        'use-franz': mix(1.2, (filt(noise(0.16, 'cr'), 'band', (1200, 9000)) * np.exp(-t_(0.16) / 0.03) * (rng('cr').random(n_(0.16)) > 0.6), 0, 0.9), (jet(1.1, 3), 0.05, 0.9)),
        'use-punsch': mix(1.2, *[(pop(260 + 70 * i, 0.07), i * 0.085, 0.6) for i in range(3)], (jet(0.9, 4), 0.22, 0.85)),
        'use-snowball': mix(0.6, (snow(0.15, 5), 0, 0.4), (whoosh(0.45, 700, 3800, 0.25, 1.6, 7), 0, 1.0)),
        'use-fisch': mix(0.6, (slip(0.13, 700, 190), 0, 0.5), (filt(noise(0.2, 'sq'), 'band', (250, 1600)) * np.exp(-t_(0.2) / 0.05), 0.09, 0.8), (pop(140, 0.08), 0.1, 0.6)),
        'use-globe': wet(mix(1.2, (ice_rise(0.45), 0, 0.8), (bells(['D6', 'A6', 'D7'], 0.09, 0.7, 0.9), 0.15, 0.6)), PLATE, 0.35),
        'use-horn': mix(3.4, (foghorn(), 0, 1.0), (thump(36, 0.9, 0.3), 0, 0.7)),
        'use-gull': wet(bit('gull', 0.44, 2.3), SMALL, 0.2),
        'use-star': wet(mix(1.6, (bells(['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D7', 'F#7'], 0.045, 0.9, 0.5), 0, 0.8), (inst(61, [(0.36, 0.7, m, 115) for m in ('D5', 'F#5', 'A5', 'D6')]), 0, 0.7), (crash(0.8), 0.36, 0.35)), HALL, 0.25, 0.7),
        'use-ice': wet(mix(1.8, (ice_rise(1.0, False), 0, 1.0), (whoosh(1.4, 600, 9000, 0.3, 1.8, 8), 0, 0.7), (shatter(50, 0.9, 3000, 11000, 2), 0.3, 0.5)), HALL, 0.35, 0.8),
        'use-santa': wet(mix(2.8, (sleigh(0.3, 1), 0, 0.9), (sleigh(0.3, 2), 0.35, 0.9), (sleigh(0.3, 3), 0.7, 0.9), (ho, 0.15, 1.1), (whoosh(1.6, 300, 4000, 0.5, key=9), 0, 0.6)), HALL, 0.25, 0.8),
        # trouble
        'hit': mix(1.2, (thump(80, 0.3, 0.08), 0, 0.9), (metal(6, 0.4, 340), 0, 0.4), (slip(0.8, 950, 260), 0.05, 0.28), (squeal(1.6)[:n_(0.8)] * np.linspace(1, 0, n_(0.8))[:, None], 0.05, 0.9)),
        'frozen': wet(mix(1.0, (ice_rise(0.35), 0, 0.7), (shatter(30, 0.25, 3000, 10000, 3), 0.25, 0.6), (thump(90, 0.2), 0.25, 0.5)), PLATE, 0.3),
        'shield-pop': wet(mix(0.9, (shatter(60, 0.35, 2000, 9000, 4), 0, 1.0), (bells(['A6', 'D6'], 0.06, 0.6, 0.4), 0.02, 0.5)), PLATE, 0.3),
        'blocked': mix(0.4, (metal(7, 0.35, 1400, 9, 0.09), 0, 0.5), (fm(86, 0.02, 2.4, 1.2, 0.12, 0.2), 0, 0.3)),
        'splat': mix(0.6, (snow(0.5, 6, (250, 5000), 0.11), 0, 1.1), (thump(95, 0.2, 0.05), 0, 0.5)),
        'gull-near': bit('gull', 1.75, 1.15), 'smash': mix(0.8, (snow(0.4, 8, (200, 5000)), 0, 0.5), (metal(8, 0.6, 260, 16, 0.16), 0, 0.6), (thump(60, 0.4, 0.12), 0, 0.9), (grains(0.5, 160, (700, 6000), 0.012, 'sm') * np.linspace(1, 0, n_(0.5))[:, None], 0, 1.0)),
        'cheer': goal(1.8), 'applause': fade(norm(cut('marathon', 1.2, 6)), 0.03, 1.5),
        # heat and ice
        'cool': mix(1.5, (bit('boil', 0.155, 1.4) * np.exp(-t_(1.4) / 0.5)[:, None], 0, 1.0), (bit('steam', 3, 1.4) * np.exp(-t_(1.4) / 0.35)[:, None], 0.02, 0.6)),
        'overheat': mix(2.0, (bit('steam', 6, 1.9) * np.interp(t_(1.9), (0, 0.12, 0.8, 1.9), (0.1, 1, 0.5, 0))[:, None], 0, 1.0), (bit('boil', 0.6, 1.9), 0, 0.7), (metal(9, 0.5, 700, 10, 0.12), 0, 0.3)),
        'ice-1': fade(norm(cut('ice', 40.005, 2.4)), 0.002, 1.2), 'ice-2': fade(norm(cut('ice', 52.495, 2.2)), 0.002, 1.2),
        # below the water: a dive goes dull within a moment, coming up opens and drips
        'dive': mix(2.6, (bit('splash', 0.52, 1.4) * np.exp(-t_(1.4) / 0.35)[:, None], 0, 1.0), (thump(42, 1.0, 0.3), 0.02, 0.9), (filt(bit('scuba', 9.0, 2.2), 'low', 1800) * np.interp(t_(2.2), (0, 0.4, 2.2), (0, 1, 0))[:, None], 0.15, 0.8)),
        'surface': mix(2.4, (whoosh(0.5, 300, 5000, 0.8, key=12), 0, 0.5), (bit('splash', 0.52, 2.0), 0.08, 1.0), *[(pop(700 + 190 * (i * 5 % 7), 0.03), 0.7 + i * 0.11 + 0.03 * (i % 3), 0.12) for i in range(12)]),
        'shoal': mix(1.6, *[(whoosh(0.22, 500 + 90 * i, 1500 + 120 * i, 0.4, key=20 + i), i * 0.06, 0.45, 0.9 - 0.15 * i) for i in range(13)], (bit('scuba', 1.0, 1.3), 0.1, 0.5)),
        # people who play along
        **{f'five-{i}': mix(0.35, (bit('highfive', at, 0.25), 0, 1.0), (thump(150, 0.1, 0.03), 0, 0.25)) for i, at in ((1, 0.505), (2, 1.355), (3, 3.055))},
        'kick': mix(0.5, (bit('ball', 0.075, 0.3), 0, 1.0), (thump(75, 0.3, 0.07), 0, 0.6)), 'goal': fade(norm(cut('goal', 23.2, 5.1)), 0.02, 2.5),
        'confetti': mix(1.6, (bit('popper', 0, 0.33), 0, 1.0), (bit('popper', 0, 0.33), 0.09, 0.6), (grains(1.4, 90, (3500, 12000), 0.012, 'paper') * np.linspace(1, 0, n_(1.4))[:, None], 0.15, 0.35)),
        'cup': mix(0.7, (filt(noise(0.4, 'cup'), 'band', (700, 7000)) * np.exp(-t_(0.4) / 0.06), 0, 0.8), *[(pop(500 + 170 * (i * 5 % 7), 0.04), 0.06 + i * 0.045, 0.3) for i in range(8)]),
        'sandbag': mix(0.7, (thump(65, 0.35, 0.09), 0, 1.0), (grains(0.5, 500, (1500, 8000), 0.004, 'sand') * np.exp(-t_(0.5) / 0.15)[:, None], 0.02, 0.6)),
        'flag': mix(1.6, (bit('flag', 1.38, 0.35), 0, 1.0), (bit('flag', 2.4, 0.45), 0.4, 0.8), (whoosh(1.4, 200, 1400, 0.4, key=11), 0, 0.6)),
        'snow-hit': mix(0.4, (bit('snowball', 0.19, 0.25), 0, 1.0), (snow(0.25, 11), 0, 0.5)),
        'wave-stadium': swell('stadium', 34), 'wave-run': swell('marathon', 8), 'wave-party-1': swell('cheers', 73), 'wave-party-2': swell('cheers', 124), 'wave-quiet': swell('millerntor', 112),
        # the keys in the snow; the game tunes them to eight notes that always agree
        **{f'note-{i}': wet(mix(1.0, (played('marimba', [(0, 0.6, m)]), 0, 0.8), (played('glockenspiel', [(0, 0.7, m)]), 0, 0.35), (played('harp', [(0, 0.7, m)]), 0, 0.5)), SMALL, 0.2) for i, m in enumerate(('D5', 'B5'))},
        'egg': wet(mix(1.7, (played('glockenspiel', [(0, 0.3, 'D6'), (0.14, 0.3, 'A5'), (0.28, 0.3, 'D6'), (0.42, 0.9, 'F#6')]), 0, 0.5), (played('harp', [(0, 0.5, 'D5'), (0.14, 0.5, 'A4'), (0.28, 0.5, 'D5'), (0.42, 0.9, 'F#5'), (0.42, 0.9, 'D4')]), 0, 0.9)), PLATE, 0.3),
        'thunder-1': thunder(1), 'thunder-2': thunder(2),
        'shrink': wet(mix(1.5, (svf(saw(np.geomspace(300, 2400, n_(1.0)), 1.0) * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * t_(1.0))), 3000, 1.5), 0, 0.3), (ice_rise(1.0), 0, 0.8)), PLATE, 0.35),
        'grow': wet(mix(1.5, (svf(saw(np.geomspace(2000, 180, n_(1.0)), 1.0) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t_(1.0))), 2500, 1.5), 0, 0.3), (thump(45, 0.8, 0.25), 0.9, 0.8)), PLATE, 0.35),
    }
    return out


# Loudness in LUFS over the loudest 0.4 s; anything not listed gets -17
LOUD = {'moin-1': -16, 'moin-2': -18, 'moin-3': -18, 'moin-crowd': -18, 'moin-all': -13, 'swing': -26, 'swing-full': -19, 'fahrt': -14, 'fahrt-end': -23, 'sloppy': -21, 'near': -20, 'deck': -17, 'melody': -13, 'egg': -18, 'grumble': -20, 'mors': -14, 'late': -18, 'rat': -23, 'swan': -20, 'trumpet': -18,
        'note-0': -18, 'note-1': -18, 'ui-move': -26, 'ui-back': -22, 'ui-select': -20, 'roll': -28, 'hop': -23, 'skid': -23, 'bump': -20, 'coin': -20, 'coin-max': -19, 'blocked': -22, 'land': -18, 'land-big': -12,
        'leap': -14, 'use-horn': -12, 'boost-big': -14, 'thunder-1': -14, 'thunder-2': -16, 'memory': -15, 'use-star': -14, 'go': -14, 'applause': -19, 'cheer': -20, 'hit': -15,
        'goal': -13, 'dive': -13, 'surface': -14, 'shoal': -19, 'ice-1': -15, 'ice-2': -15, 'wave-stadium': -16, 'wave-quiet': -20, 'five-1': -18, 'five-2': -18, 'five-3': -18, 'flag': -20, 'snow-hit': -20}


def peak_loudness(x):
    n = n_(0.4)
    x = pan(x) if x.ndim == 1 else x
    x = np.concatenate([x, np.zeros((n, 2))])
    return max(loudness(x[i:i + n]) for i in range(0, max(1, len(x) - n), n // 4))


def levelled(name, x):
    x = trim(x)
    return limit(x * db(LOUD.get(name, -17) - peak_loudness(x)), -1.5)


def main():
    """Lay everything end to end. A click at 0.1 s lets the game measure the decoder's own delay."""
    gap, out, index = np.zeros((n_(0.06), 2)), [np.zeros((n_(0.4), 2))], {}
    out[0][n_(0.1)] = 0.9
    at = len(out[0])
    for name, x in shots().items():
        x = levelled(name, x)
        index[name] = [round(at / SR, 5), round(len(x) / SR, 5)]
        out += [x, gap]
        at += len(x) + len(gap)
    k = n_(0.08)
    for name, f in LOOPS.items():
        x = f()
        x = pan(x) if x.ndim == 1 else x
        x = x * min(db(-20 - loudness(np.tile(x, (4, 1)))), 0.85 / np.abs(x).max())
        reps = np.concatenate([x[-k:], x, x[:k]])
        index[name] = [round((at + k) / SR, 5), round(len(x) / SR, 5), 1]
        out += [reps, gap]
        at += len(reps) + len(gap)
    x = np.concatenate(out)
    save('sfx', x, q=4)
    for name, y in finds().items():
        y = levelled(name, y)
        save('find/' + name, y, q=5)
        index[name] = [round(len(y) / SR, 5)]
    json.dump(index, open(os.path.join(OUT, 'sfx.json'), 'w'), separators=(',', ':'))
    print(len(index), 'sounds', round(len(x) / SR, 1), 's')


if __name__ == '__main__':
    main()
