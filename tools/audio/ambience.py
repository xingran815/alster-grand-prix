"""What each place and event sounds like: seamless stereo beds in audio/place/.

    python3 tools/audio/ambience.py [name ...]
"""
import json, sys
from multiprocessing import Pool
from sfx import *
from voice import applause, variant

SEC = 16
FAR = room(3.0, 4000, key='far')
PA = (pb.HighpassFilter(380), pb.Distortion(9), pb.LowpassFilter(3400), pb.PeakFilter(1500, 5, 1.2), pb.Gain(-8))
CHAT = ('Das glaube ich dir nicht, wo wart ihr denn gestern Abend?', 'Guck mal da drüben, ist das nicht schön!', 'Wir treffen uns gleich vorne an der Ecke, ja?',
        'Moin moin! Na, alles klar bei euch?', 'Zwei Becher bitte, und einmal mit Sahne.', 'Hast du das gesehen? Unglaublich!', 'Nein, die Bahn kommt erst in zehn Minuten.', 'Komm, wir gehen noch ein Stück weiter.')


class Bed:
    """A loop you place sounds into; whatever rings past the end wraps to the start."""

    def __init__(self, sec=SEC):
        self.sec, self.n = sec, n_(sec)
        self.x = np.zeros((self.n, 2))

    def put(self, x, at, g=1.0, p=0.0, far=0.0):
        x = pan(x, p)
        if far:
            x = np.concatenate([x * (1 - far), np.zeros((n_(2), 2))]) + reverb(x, FAR)[:len(x) + n_(2)] * far * 0.6
        idx = (int(at * SR) + np.arange(len(x))) % self.n
        np.add.at(self.x, idx, x * g)
        return self

    def noise(self, bands, g, mod=None, key=0):
        self.x += noise_loop(self.sec, bands, key, mod) * g
        return self

    def scatter(self, make, count, g, key, far=0.3, gap=None, spread=0.9):
        """Drop `count` different takes at irregular, never clumped, moments."""
        r = rng('scatter', key)
        for i in range(count):
            self.put(make(i), (i + r.uniform(0.1, 0.9)) * self.sec / count, g * r.uniform(0.6, 1), r.uniform(-spread, spread), far)
        return self


_murmur = {}


def murmur(sec=SEC, people=36, key=0):
    """Real words, too many at once to follow."""
    if (sec, people, key) not in _murmur:
        g = rng('murmur', key)
        src = [say(t) for t in CHAT]
        pool = [variant(src[i % len(src)], g.uniform(-9, 3), g.uniform(0.9, 1.1)) for i in range(16)]
        b = Bed(sec)
        for i in range(people):
            v = filt(pool[i % 16], 'low', g.uniform(900, 5000))
            for _ in range(max(1, int(sec / 5))):
                b.put(v, g.random() * sec, g.uniform(0.2, 1), g.uniform(-0.95, 0.95))
        _murmur[sec, people, key] = norm(b.x, 0.5)
    return _murmur[sec, people, key]


def chant(text, voices=50, key=0, semis=(-9, 1)):
    return crowdify(say(text), voices, semis, 0.04, 1.2, key or text)


def whistle(key=0):
    """Pea whistle, as heard at every march in Germany."""
    g = rng('whistle', key)
    out = []
    for d in g.choice([0.12, 0.16, 0.5], int(g.integers(2, 5))):
        t = t_(d)
        f = g.uniform(2700, 3300) + 160 * np.sign(np.sin(2 * np.pi * 38 * t))
        out += [fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.7 + 0.3 * np.sin(2 * np.pi * 38 * t)) + 0.2 * filt(noise(d, key), 'band', (2000, 5000)), 0.008, 0.02), np.zeros(n_(0.07))]
    return np.concatenate(out) * 0.4


def horn(f, sec, key=0):
    """A ship answering across the harbour."""
    return filt(foghorn(f, sec), 'low', 900)


def cowbell(key=0):
    g = rng('cow', key)
    f, out = g.uniform(520, 820), np.zeros(n_(1.2))
    for i in range(int(g.integers(5, 9))):
        t = t_(0.2)
        put(out, sum(np.sin(2 * np.pi * f * r * t) * a for r, a in ((1, 1), (1.48, 0.7), (2.7, 0.4), (4.1, 0.25))) * np.exp(-t / 0.05), n_(i * 0.12), g.uniform(0.6, 1))
    return out * 0.4


def ratchet(key=0):
    out = np.zeros(n_(1.0))
    for i in range(26):
        c = filt(noise(0.02, (key, i)), 'band', (900, 4500)) * np.exp(-t_(0.02) / 0.003)
        put(out, c, n_(0.036 * i + 0.002 * (i % 3)))
    return out * 0.7


def firework(key=0):
    g = rng('fw', key)
    whine = np.sin(2 * np.pi * np.cumsum(np.geomspace(700, 2100, n_(0.8))) / SR) * np.linspace(0, 0.12, n_(0.8))
    boom = np.stack([svf(noise(1.4, ('fwb', key, c)), 1800 * np.exp(-t_(1.4) / 0.12) + 90, 0.8) for c in (0, 1)], 1) * np.exp(-t_(1.4) / 0.3)[:, None]
    crackle = grains(1.2, 130, (2500, 11000), 0.004, ('fwc', key)) * np.linspace(1, 0, n_(1.2))[:, None] ** 1.5
    return mix(3.2, (whine, 0, 0.8), (boom, 0.85, 1.3), (thump(45, 0.9, 0.3), 0.85, 0.9), (crackle, 1.1, 1.0 if g.random() > 0.4 else 0.2))


def splash(key=0):
    t = t_(1.6)
    x = np.stack([filt(noise(1.6, ('spl', key, c)), 'band', (180, 5000)) for c in (0, 1)], 1)
    return x * (np.minimum(1, t / 0.25) * np.exp(-np.maximum(0, t - 0.25) / 0.35))[:, None] * 0.6


def bird(key=0, lo=2200, hi=5200):
    g = rng('bird', key)
    out = []
    base = g.uniform(lo, hi)
    for _ in range(int(g.integers(3, 8))):
        d = g.uniform(0.04, 0.16)
        f = np.linspace(base * g.uniform(0.8, 1.3), base * g.uniform(0.8, 1.3), n_(d)) * (1 + 0.03 * np.sin(2 * np.pi * g.uniform(15, 40) * t_(d)))
        out += [fade(np.sin(2 * np.pi * np.cumsum(f) / SR), d * 0.3, d * 0.3), np.zeros(n_(g.uniform(0.03, 0.09)))]
    return np.concatenate(out) * 0.35


def church(m=50, sec=4.0):
    """Large swinging church bell with its minor-third hum."""
    t = t_(sec)
    f = hz(m)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in ((0.5, 0.6, 3), (1, 1, 2.2), (1.19, 0.8, 1.6), (1.5, 0.5, 1.2), (2, 0.9, 1.1), (2.52, 0.4, 0.7), (3.01, 0.35, 0.5), (4.1, 0.25, 0.3)))
    return fade(x * 0.3, 0.002, 0.8)


def announce(text):
    """Station loudspeaker: three-tone gong, then the voice."""
    gong = bells(['A5', 'F#5', 'D5'], 0.42, 0.7, 0.8)
    v = fx(say(text), *PA)
    return mix(2.0 + len(v) / SR, (gong, 0, 0.5), (v, 1.7, 0.8))


def siren(sec=6.0):
    """German two-tone emergency horn, a few streets away."""
    t = t_(sec)
    f = np.where((t % 1.5) < 0.75, 435, 580)
    return filt(saw(f.astype(float), sec, 0, 0.4), 'low', 1700) * np.sin(np.pi * t / sec) * 0.4


# --- the beds
def menu():
    return (Bed().noise([(200, 700, 1)], 0.35, [(1, 0.4)], 'mw').scatter(lambda i: church(50), 4, 0.25, 'mb', 0.8)
            .scatter(lambda i: sleigh(0.3, i), 5, 0.3, 'ms', 0.7).noise([(3000, 9000, 1)], 0.06, [(2, 0.4)], 'mh'))


def jan():
    b = Bed(20).noise([(180, 800, 1)], 1.0, [(1, 0.35), (3, 0.3), (7, 0.15)], 'jw').noise([(1200, 5000, 1)], 0.3, [(2, 0.5), (5, 0.3)], 'jh')
    for i, (at, f) in enumerate(((2, 560), (9, 640), (15, 500))):  # wind in the station roof
        t = t_(4)
        b.put(svf(noise(4, ('jan', i)), f * (1 + 0.3 * np.sin(2 * np.pi * 0.3 * t + i)), 14, 'band') * np.sin(np.pi * t / 4), at, 0.5, (-1) ** i * 0.6, 0.4)
    b.put(announce('Achtung an Gleis elf. Wegen Sturmtief Elli fällt der Zug heute aus. Wir bitten um Entschuldigung.'), 0.4, 0.9, 0.35, 0.45)
    return b.put(murmur(5, 20), 12, 0.15, 0, 0.4)


def feb():
    b = Bed().noise([(200, 900, 1)], 0.35, [(1, 0.5), (3, 0.2)], 'fw')

    def ping(i):  # lake ice singing: a fast downward chirp with a long echo
        t = t_(0.9)
        return np.sin(2 * np.pi * np.cumsum(180 + 2600 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.16)
    b.scatter(ping, 5, 0.35, 'fp', 0.8).scatter(lambda i: bird(('f', i), 2600, 4200), 5, 0.12, 'fb', 0.6)
    return b.put(church(55), 3, 0.18, -0.5, 0.85).put(church(55), 6.4, 0.18, -0.5, 0.85).put(church(55), 9.8, 0.15, -0.5, 0.85)


def mar():
    b = Bed().noise([(80, 400, 1)], 0.3, [(2, 0.2)], 'mc')
    b.x += murmur() * 0.5
    for i in range(32):  # the theatre clock
        b.put(metal(('tick', i % 2), 0.06, 1500 + 500 * (i % 2), 6, 0.012), i * 0.5, 0.25, 0.5 - i % 2, 0.2)
    t = t_(1.2)
    zap = lambda i: np.sign(np.sin(2 * np.pi * 50 * t)) * filt(noise(1.2, ('zap', i)), 'band', (1500, 9000)) * (np.sin(2 * np.pi * 7 * t + i) > 0.4) * 0.3
    return b.scatter(zap, 4, 0.3, 'mz', 0.2).put(cheer(3, 40, 'mch', True), 10, 0.35, 0, 0.4).put(church(60, 3), 4, 0.25, 0.4, 0.6)


def apr():
    b = Bed()
    b.x += applause(SEC, 60, 'apr') * 0.35 + murmur() * 0.2
    b.scatter(lambda i: cheer(1.8, 22, ('apr', i)), 9, 0.4, 'ac', 0.15).scatter(cowbell, 7, 0.35, 'aw', 0.15).scatter(ratchet, 5, 0.3, 'ar', 0.15)
    for at in (1.0, 9.0):  # the Hamburg greeting: one side calls, the other answers
        b.put(chant('Hummel, Hummel!', 30, 'hu'), at, 0.7, -0.7, 0.15).put(chant('Mors, Mors!', 40, 'mo'), at + 1.3, 0.8, 0.7, 0.15)
    for i in range(int(SEC * 5.6)):  # runners
        b.put(thump(130, 0.08, 0.018, 60), i / 5.6 + rng('run', i).uniform(-0.03, 0.03), 0.13, rng('runp', i).uniform(-0.5, 0.5))
    return b


def _stadium(words, key, mood):
    b = Bed()
    b.x += murmur() * 0.35 + cheer(SEC, 40, (key, 'bed')) * 0.12 * mood
    step = 60 / 104
    for k, w in enumerate(words):
        c = chant(w, 70, (key, k))
        for r in range(2):
            b.put(c, (k * SEC / len(words) + r * SEC / len(words) / 2) % SEC, 0.8, 0, 0.35)
    if mood > 0.5:
        for i in range(int(SEC / step)):
            if i % 8 in (4, 5, 6):
                b.put(applause(0.09, 50, i % 3), i * step, 0.5, 0, 0.3)
    for i in range(int(SEC / step)):
        b.put(drum(72, 0.35, i % 3), i * step, 0.5 if i % 2 == 0 else 0.25, 0.3, 0.4)
    return b


def may():
    b = _stadium(['Nur der HSV!', 'Hamburg! Hamburg!', 'Nur der HSV!', 'Wir bleiben drin!'], 'hsv', 1)
    return b.scatter(whistle, 3, 0.25, 'mayw', 0.4)


def harbour():
    b = Bed(20).noise([(150, 900, 1)], 0.45, [(4, 0.35), (7, 0.25)], 'hw')
    b.x += murmur(20, 30) * 0.3
    b.put(horn(65.4, 2.6), 0.5, 0.7, -0.6, 0.6).put(horn(87.3, 2.0), 4.2, 0.55, 0.6, 0.6).put(horn(110, 1.4), 7.4, 0.45, 0.1, 0.6).put(horn(73.4, 2.2), 13, 0.55, -0.3, 0.7)
    b.scatter(firework, 7, 0.75, 'hf', 0.4).scatter(gull, 5, 0.2, 'hg', 0.4)
    return b.scatter(lambda i: cheer(2.2, 30, ('hafen', i)), 4, 0.35, 'hc', 0.3)


def pauli():
    return _stadium(['Wir kommen wieder!', 'Sankt Pauli!', 'Wir kommen wieder!', 'Sankt Pauli!'], 'fcsp', 0.3)


def vote():
    b = Bed()
    b.x += murmur() * 0.6
    n = b.n
    u = np.arange(n) / n
    for i, f in enumerate((174, 181, 188, 349)):  # a thousand drones
        b.x += pan(np.tanh(np.sin(2 * np.pi * round(f * SEC) * u + 3 * np.sin(2 * np.pi * (2 + i) * u)) * 2) * 0.03, np.sin(i * 2) * 0.8)
    return b.noise([(100, 500, 1)], 0.25, [(2, 0.3)], 'vw').scatter(lambda i: horn((65.4, 98)[i], 2), 2, 0.3, 'vh', 0.8)


def jun():
    b = Bed()
    n, t = b.n, np.arange(b.n) / SR
    for i, f in enumerate((4300, 4750, 5200)):  # crickets
        gate = (np.sin(2 * np.pi * round((21 + i * 2) * SEC) / SEC * t) > 0) * (np.sin(2 * np.pi * (round((0.55 + 0.11 * i) * SEC) / SEC) * t + i) > -0.3)
        b.x += pan(filt(np.sin(2 * np.pi * f * t) * gate, 'band', (3500, 6500)) * 0.05, (-0.7, 0.1, 0.8)[i])
    b.noise([(200, 700, 1)], 0.2, [(1, 0.4)], 'jnw').scatter(lambda i: bird(('jn', i)), 9, 0.3, 'jb', 0.2)
    b.put(bells(['D6', 'F#6', 'A6', 'F#6', 'D6', 'E6', 'D6'], 0.2, 0.6, 0.5), 3, 0.4, 0.7, 0.4)  # ice-cream van
    b.x += murmur(SEC, 16) * 0.2
    return b.scatter(splash, 3, 0.25, 'jsp', 0.2)


def tunnel():
    b = Bed(12).noise([(45, 160, 1), (300, 700, 0.3)], 0.8, [(1, 0.2), (3, 0.15)], 'tw')
    drip = lambda i: np.sin(2 * np.pi * np.cumsum(np.linspace(900, 1900 + 200 * (i % 3), n_(0.06))) / SR) * np.exp(-t_(0.06) / 0.015)
    return b.scatter(drip, 11, 0.4, 'td', 0.85).scatter(lambda i: metal(('tm', i), 0.7, 180, 10, 0.25), 2, 0.25, 'tm', 0.8)


def jul():
    b = Bed().noise([(1800, 9000, 1), (500, 1500, 0.4)], 0.5, [(3, 0.08)], 'jr')
    b.x += grains(SEC, 90, (1200, 8000), 0.004, 'drops') * 0.5 + murmur() * 0.3
    for at in (0.8, 1.7, 2.6, 8.8, 9.7, 10.6):
        b.put(chant('Hossa!', 50, 'hossa'), at, 0.75, 0, 0.25)
    b.scatter(lambda i: cheer(2, 30, ('jul', i)), 6, 0.4, 'jc', 0.2).scatter(whistle, 5, 0.25, 'jwh', 0.3)
    return b.scatter(lambda i: mix(0.6, (fm(62, 0.4, 1, 3, 0.4, 0.1, 0.6), 0, 0.5), (saw(290, 0.45), 0, 0.12), (saw(365, 0.45), 0, 0.12)), 2, 0.4, 'jho', 0.4)


def aug():
    b = Bed()
    b.x += murmur() * 0.3 + applause(SEC, 40, 'aug') * 0.2
    b.scatter(lambda i: cheer(2.4, 36, ('aug', i)), 9, 0.55, 'gc', 0.2).scatter(whistle, 8, 0.3, 'gw', 0.25)
    b.put(chant('Happy Pride!', 50, 'pride', (-7, 4)), 1.5, 0.9, -0.3, 0.2).put(chant('Liebe ist Liebe!', 60, 'liebe', (-7, 4)), 5.2, 0.9, 0.3, 0.2)
    b.put(chant('Wir sind bunt!', 60, 'bunt', (-7, 4)), 9.6, 0.9, -0.2, 0.2).put(chant('Happy Pride!', 60, 'pride2', (-7, 4)), 13, 0.9, 0.3, 0.2)
    for i in range(32):  # a samba group further back
        b.put(drum((82, 150, 120, 150)[i % 4], 0.25, i % 4, 1), i * 0.5, (0.5, 0.2, 0.35, 0.25)[i % 4], 0.6, 0.5)
        b.put(shaker(0.04, i % 5), i * 0.5 + 0.25, 0.25, 0.6, 0.3)
    return b


def sep():
    b = Bed()
    b.x += murmur() * 0.8
    for i in range(int(SEC * 2)):  # a club behind closed doors
        b.put(filt(kick(52, 90, 0.3), 'low', 170), i * 0.5, 0.45, -0.6, 0.3)
        b.put(filt(bass((40, 40, 43, 45)[i // 8 % 4], 0.2), 'low', 260), i * 0.5 + 0.25, 0.4, -0.6, 0.3)
    b.scatter(lambda i: cheer(2.0, 26, ('sep', i)), 5, 0.4, 'sc', 0.3)
    b.scatter(lambda i: fx(inst(30, [(0, 0.9, ('E3', 'A3', 'G3')[i], 100), (0, 0.9, ('B3', 'E4', 'D4')[i], 100)])[:n_(1.6)], pb.LowpassFilter(2500)), 3, 0.25, 'sg', 0.6)
    beep = lambda i: (saw(415, 0.22) + saw(520, 0.22)) * 0.15
    return b.scatter(beep, 3, 0.4, 'st', 0.4)


def oct_():
    b = Bed(20).noise([(120, 700, 1)], 1.1, [(1, 0.35), (3, 0.3), (8, 0.15)], 'ow').noise([(1800, 8000, 1)], 0.45, [(2, 0.4), (5, 0.2)], 'or')
    b.scatter(splash, 9, 0.9, 'os', 0.2).scatter(lambda i: thunder(20 + i), 2, 0.5, 'ot', 0.3)
    b.scatter(lambda i: metal(('oct', i), 0.6, 210, 14, 0.15), 6, 0.3, 'om', 0.4)  # shutters and barrels
    return b.put(siren(8), 4, 0.35, 0.7, 0.7).put(horn(61.7, 2.8), 14.5, 0.6, -0.6, 0.7)


def nov():
    b = Bed()
    b.x += murmur() * 0.4
    b.noise([(200, 1200, 1)], 0.2, [(5, 0.3)], 'nw')
    for at in (2, 10):  # roller coaster: chain, drop, screams
        t = t_(4.5)
        b.put(filt(noise(4.5, at), 'band', (90, 900)) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t)) * np.sin(np.pi * t / 4.5) ** 2, at, 0.6, 0.5, 0.4)
        b.put(cheer(2.6, 26, ('scream', at)), at + 1.6, 0.5, 0.4, 0.45)
    klaxon = saw(np.repeat([330.0, 415.0, 330.0, 415.0], n_(0.18)), 0.72, 0, 0.3) * 0.25
    b.put(klaxon, 7.4, 0.5, -0.5, 0.5).put(bells(['A6', 'A6', 'A6', 'A6'], 0.09, 0.5, 0.3), 8.5, 0.4, 0.2, 0.4)
    return b.put(fx(say('Und noch eine Runde! Wer will noch mal, wer hat noch nicht?'), *PA), 13, 0.4, -0.6, 0.55)


def wunder():
    b = Bed().noise([(2500, 7000, 1)], 0.12, [(3, 0.3)], 'ww')
    b.scatter(lambda i: bird(('w', i), 1400, 5200), 18, 0.35, 'wb', 0.25)
    frog = lambda i: mix(0.5, *[(np.sin(2 * np.pi * (420 + 60 * (i % 3)) * t_(0.05)) * np.exp(-t_(0.05) / 0.015), 0.07 * k, 0.5) for k in range(6)])
    b.scatter(frog, 7, 0.35, 'wf', 0.3)
    for i in range(24):  # the model railway
        b.put(metal(('rail', i % 2), 0.07, 900, 6, 0.015), i * 0.62 + (0.14 if i % 2 else 0), 0.25, np.sin(i / 24 * 6.28) * 0.8, 0.15)
    n, t = b.n, np.arange(b.n) / SR
    b.x += pan(filt(np.sin(2 * np.pi * 6200 * t) * (np.sin(2 * np.pi * 30 * t) > 0), 'band', (5000, 8000)) * 0.03, 0.5)
    return b.scatter(lambda i: whistle_train(), 1, 0.35, 'wt', 0.4)


def whistle_train():
    t = t_(0.9)
    return sum(np.sin(2 * np.pi * f * t) for f in (1320, 1660, 1980)) * np.minimum(1, t / 0.04) * np.minimum(1, (0.9 - t) / 0.1) * 0.2


def demo():
    """The march of 12 December. Slogans from the banners in the street, whistles, drums, one megaphone."""
    b = Bed(24)
    b.x += murmur(24, 44) * 0.5
    mega = lambda s: fx(say(s), *PA)
    b.put(mega('Wir sind viele!'), 0.6, 0.7, -0.5, 0.35).put(chant('Wir sind viele!', 90, 'viele'), 2.2, 1.0, 0, 0.3)
    b.put(chant('Alle zusammen, gegen den Faschismus!', 90, 'azgf'), 5.2, 1.0, 0.1, 0.3).put(chant('Alle zusammen, gegen den Faschismus!', 90, 'azgf2'), 8.6, 1.0, -0.1, 0.3)
    b.put(mega('Nie wieder!'), 12.8, 0.7, -0.5, 0.35).put(chant('Ist jetzt!', 90, 'nwij'), 14.0, 1.0, 0, 0.3).put(mega('Nie wieder!'), 15.8, 0.7, -0.5, 0.35).put(chant('Ist jetzt!', 90, 'nwij'), 17.0, 1.0, 0, 0.3)
    b.put(cheer(4, 60, 'demo', True), 18.8, 0.7, 0, 0.3)
    b.scatter(whistle, 7, 0.25, 'dw', 0.4)
    for i in range(48):
        b.put(drum(78, 0.35, i % 3, 0.8), i * 0.5, (0.55, 0.2, 0.35, 0.35)[i % 4], 0.5, 0.45)
    return b


def market():
    b = Bed(20)
    b.x += murmur(20, 40) * 0.6
    b.scatter(lambda i: sleigh(0.25, i), 8, 0.35, 'xs', 0.3).put(church(50), 1, 0.35, 0.6, 0.8).put(church(53), 2.6, 0.3, 0.6, 0.8).put(church(50), 4.2, 0.3, 0.6, 0.8).put(church(53), 5.8, 0.25, 0.6, 0.8)
    b.put(crowdify(say('Ho! Ho! Ho! Frohe Weihnachten!'), 1, (-6, -6), 0, 0.3), 8.5, 0.6, -0.2, 0.5)  # Santa overhead
    carousel = [(i * 0.28, 0.24, m, 84) for i, m in enumerate((74, 78, 81, 86, 81, 78, 76, 79, 83, 88, 83, 79, 74, 78, 81, 86, 90, 86))]
    b.put(inst(20, carousel), 12.5, 0.25, -0.8, 0.5)
    b.scatter(lambda i: metal(('mug', i), 0.2, 2100, 7, 0.05), 9, 0.2, 'xm', 0.1).scatter(lambda i: cheer(1.4, 10, ('kids', i)), 4, 0.3, 'xk', 0.3)
    return b.noise([(3000, 9000, 1)], 0.05, [(5, 0.4)], 'xf')


BEDS = {f.__name__.strip('_'): f for f in (menu, jan, feb, mar, apr, may, harbour, pauli, vote, jun, tunnel, jul, aug, sep, oct_, nov, wunder, demo, market)}
QUIET = {'menu': -28, 'feb': -27, 'wunder': -25, 'tunnel': -24, 'vote': -24, 'jun': -25, 'market': -22, 'jan': -22}


def make(name):
    b = BEDS[name]()
    x = fx(np.concatenate([b.x[-SR:], b.x]), pb.HighpassFilter(40), pb.Compressor(-22, 2.2, 8, 180))[SR:]
    x = limit(x * db(QUIET.get(name, -21) - loudness(x)), -3)
    k = n_(PAD)
    save('place/' + name, np.concatenate([x[-k:], x, x[:k]]), q=6)
    return name, b.n / SR


if __name__ == '__main__':
    path = os.path.join(OUT, 'place.json')
    info = json.load(open(path)) if os.path.exists(path) else {}
    with Pool(4) as pool:
        for name, sec in pool.imap_unordered(make, sys.argv[1:] or list(BEDS)):
            info[name] = sec
            print(name, sec, flush=True)
    json.dump({k: info[k] for k in BEDS if k in info}, open(path, 'w'), separators=(',', ':'))
