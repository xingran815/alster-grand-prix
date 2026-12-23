"""The soundtrack. One main theme runs through the year in a different style each month,
next to old public-domain tunes that belong to the place or the season.

    python3 tools/audio/music.py [name ...]
"""
import json, sys
from functools import partial
from multiprocessing import Pool
import pedalboard as pb
from score import *

# The main theme, in D
THEME_A = '''D5:1.5 A4:.5 D5:1 E5 | F#5:1.5 E5:.5 D5:2 | G5:1.5 F#5:.5 E5:1 D5 | E5:3 A4:1 |
             D5:1.5 A4:.5 D5:1 E5 | F#5:1.5 G5:.5 A5:2 | B5:1.5 A5:.5 G5:1 E5 | D5:4'''
THEME_B = '''B5:2 A5:1 G5 | A5:1.5 F#5:.5 D5:2 | G5:1 F#5 E5 D5 | C#5 D5 E5:2 |
             B5:2 C#6:1 D6 | A5:1.5 F#5:.5 D5:2 | G5:1 F#5 E5:1.5 D5:.5 | D5:4'''
CH_A = 'D | Bm | G | A | D | Bm | G A | D'
CH_B = 'G | D/F# | Em | A | G | Bm | Em A | D'
# The same shape in A minor
THEME_M = '''A4:1.5 E4:.5 A4:1 B4 | C5:1.5 B4:.5 A4:2 | E5:1.5 D5:.5 C5:1 B4 | D5:3 B4:1 |
             A4:1.5 E4:.5 A4:1 B4 | C5:1.5 D5:.5 E5:2 | F5:1.5 E5:.5 D5:1 C5 | B4:2 G#4:1 B4'''
CH_M = 'Am | F | C | G | Am | C | Dm | E'

OCT = lambda notes, up=12, g=0.8: notes + shift(notes, 0, up, g)
move = lambda prog, tr: [(b, d, _moved(c, tr)) for b, d, c in prog]
later = lambda prog, beats: [(b + beats, d, c) for b, d, c in prog]


def _moved(c, tr):
    m = Chord('C')
    m.root, m.bass, m.iv = (c.root + tr) % 12, (c.bass + tr) % 12, c.iv
    return m



# Synth voices used in several songs
PLUCK = lambda m, s: supersaw(m, min(s, 0.12), 5, 0.1, 0.002, 0.12, 0.2, 0.18, (500, 7000), 0.09)
STAB = lambda m, s: supersaw(m, s, 7, 0.16, 0.004, 0.25, 0.5, 0.2, (700, 7500), 0.16)
PAD = lambda m, s: supersaw(m, s, 7, 0.12, 0.35, 1, 0.85, 0.8, (1100, 1900), 1.2)
BASS = bass
RUB = lambda m, s: bass(m, s, (140, 700), 0.09, 1.3, 1.0, 1.0)
EP = lambda m, s: fm(m, s, 1.0, 1.6, 1.4, 0.3, 0.5)


def menu():
    s = Song('menu', 88, 16, hall={'sec': 3.2}, lufs=-18)
    a, b = tune(THEME_A), shift(tune(THEME_B), 32)
    ch = chords('Dadd9 | Bm7 | G6 | Asus4 A | Dadd9 | Bm7 | G6 A | D') + later(chords(CH_B), 32)
    s.sf(10, a + shift(b, 0, 0, 0.7), 0.75, 0.15, 0.4)
    s.sf(8, shift(a, 0, 12, 0.8), 0.3, -0.25, 0.5)
    s.sf(0, arp(ch, 0.5, 50, 74, 62, 'updown', 3), 0.5, -0.1, 0.35, bank=8)
    s.sf(46, arp(ch, 0.5, 57, 81, 60, 'up', 2), 0.35, 0.35, 0.4)
    s.sf(49, pads(ch, 59, 66), 0.5, 0, 0.45)
    s.sf(43, bassline(ch, [(0, 3.8, 0, 0.8)], 28), 0.35, 0, 0.2)
    s.sf(48, OCT(b, -12), 0.6, 0.1, 0.4)
    s.sf(60, shift(tune('F#4:4 | F#4 | B4 | C#5 | D5 | D5 | B4:2 A4 | F#4:4'), 32), 0.35, -0.3, 0.45)
    s.sf(52, pads(later(chords(CH_B), 32), 66, 60), 0.35, 0, 0.6)
    s.hit([sleigh(key=i) for i in range(4)], 'x.o.x.o.', 0.13, 0.3, 0.3, step=0.5)
    s.sf(9, [(b_, 1, m, 70) for b_, _, m, _ in tune('A6:4 | F#6 | D6 | E6 | A6 | F#6 | G6 | D6')], 0.18, 0.4, 0.6)
    return s


def jan():
    """Storm Elli: the Carol of the Bells (Leontovych, 1916) racing through a blizzard."""
    s = Song('jan', 188, 40, 3, hall={'sec': 2.4})
    low = 'Dm | C | Bb | A |' * 2
    ch = chords(low + 'Dm | Dm/C | Gm/Bb | A7 |' * 2 + 'Gm | Gm | Dm | Dm | Gm | Gm | A | A7 |' + low + 'Dm | Dm/C | Bb | A7 | Dm | C | Bb | A7', 3)
    ost = tune(''.join('E5:1 D5:.5 E5 C#5:1 |' if c.root == 9 else 'F5:1 E5:.5 F5 D5:1 |' for _, _, c in ch))
    s.sf(48, ost, 0.6, -0.2, 0.25, bank=20)
    s.sf(9, ost[:32] + ost[96:], 0.25, 0.3, 0.4)
    s.sf(14, [(b, 3, m, 95) for b, _, m, _ in tune('D5:6 | A4 | F5 | E5 |' * 5)], 0.3, 0.35, 0.5)
    s.sf(48, comp(ch, [(0, 0.45, 1), (0.5, 0.45, 0.7), (1, 0.45, 0.85), (1.5, 0.45, 0.7), (2, 0.45, 0.85), (2.5, 0.45, 0.7)], 55, 80, bar=3), 0.55, 0.2, 0.2, bank=40)
    s.play(BASS, bassline(ch, [(0, 0.9, 0, 1), (1, 0.45, 0, 0.8), (1.5, 0.45, 12, 0.7), (2, 0.9, 0, 0.9)], 28, bar=3), 0.6, wet=0.03)
    horn = tune('A4:3 | G4 | F4:2 G4:1 | E4:3 | A4:3 | C5 | D5:2 C5:1 | C#5:3', 24) + tune('D5:2 E5:1 | D5:3 | F5:2 E5:1 | D5:3 | D5:2 E5:1 | F5:2 G5:1 | A5:3 | C#5:3', 48)
    s.sf(60, OCT(horn, -12, 0.9), 0.75, 0.15, 0.35)
    s.sf(61, horn, 0.4, -0.2, 0.25)
    run = 'A5:.5 G5 F5 E5 D5 E5 | F5 G5 A5 G5 F5 E5 | D5 E5 F5 E5 D5 C5 | Bb4 C5 D5 E5 F5 G5 |'
    s.sf(48, tune(run * 2, 72, 88), 0.5, -0.3, 0.3)
    s.sf(52, pads(ch[-16:], 68, 74), 0.4, 0, 0.5)
    K, S, H = kick(50, 180, 0.24), [snare(200, 0.15, key=i) for i in range(3)], [hat(0.03, i) for i in range(4)]
    s.hit(K, 'x.....x.....x.x....x....', 0.52, kick=True)
    s.hit(S, '........x...........x..o', 0.4, wet=0.12)
    s.hit(H, 'x.o.x.o.x.o.', 0.12, 0.3)
    s.hit(crash(1.4), 'X' + '.' * 95, 0.35, 0.2, 0.2)
    s.hit([sleigh(0.12, i) for i in range(5)], 'x...x...x...', 0.2, -0.3)
    s.hit([drum(62, 0.5, i) for i in range(3)], 'X.....X.x...X...x.x.x.x.', 0.5, 0.1, 0.25, 'hot')
    s.sf(61, comp(ch, [(0, 0.6, 1), (1.5, 0.4, 0.9)], 62, 110, bar=3), 0.6, 0.1, 0.25, 'hot')
    s.sf(48, shift(ost, 0, 12), 0.5, -0.3, 0.3, 'hot')
    s.hit([hat(0.02, i, 1.1) for i in range(5)], 'xoxoxoxoxoxo', 0.12, -0.3, 0.05, 'hot')
    return s


def feb():
    """The frozen Alster: Stille Nacht (Gruber, 1818). First a piano on its own ice, then the orchestra."""
    s = Song('feb', 132, 26, 6, hall={'sec': 3.4, 'bright': 5000}, lufs=-18.5, hot=-22, rubato=0.11, phrase=2)
    mel = tune('''G4:1.5 A4:.5 G4:1 E4:3 | G4:1.5 A4:.5 G4:1 E4:3 | D5:2 D5:1 B4:3 | C5:2 C5:1 G4:3 |
                  A4:2 A4:1 C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 E4:3 | A4:2 A4:1 C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 E4:3 |
                  D5:2! D5:1 F5:1.5! D5:.5 B4:1 | C5:3! E5:3! | C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 | C4:6''', tr=2, vel=70)
    verse = 'C | C | G | C | F | C | F | C/E | G7 | Am C/E | C/G G7 | C'
    ch = move(chords(verse + '| F/C | C |' + verse, 6), 2)
    one, two = [c for c in ch if c[0] < 84], [c for c in ch if c[0] >= 84]
    third = lambda c: 3 if 3 in c.iv else 4
    rock = lambda prog, v: [(at + h, d - h, c.low(38) + k, v * g) for at, d, c in prog for h, k, g in
                            ((0, 0, 1), (1, 7, .7), (2, 12, .75), (3, 12 + third(c), .85), (4, 19, .7), (5, 12, .65)) if h < d and c.bass == c.root] + \
                           [(at + h, d - h, m, v * g) for at, d, c in prog if c.bass != c.root
                            for (h, g), m in zip(((0, 1), (1, .7), (2, .75), (3, .85), (4, .7), (5, .65)), [c.low(38)] + c.tones(c.low(38) + 5, 70)) if h < d]
    s.real('piano', mel + rock(one, 50) + tune('A5:2 F#5:1 D5:3', 78, 44, 0), 0.95, 0, 0.3, human=0.006)
    s.real('piano', rock(two, 46), 0.45, 0, 0.35)
    late = shift(mel, 84)
    soft = pads(ch[2:], 60, 58, 3)
    s.real('violas', soft, 0.42, 0.15, 0.45)
    s.real('celli', bassline(ch[2:], [(0, 5.9, 0, 0.62)], 38, bar=6), 0.42, 0.3, 0.4)
    s.real('basses', bassline(ch[4:], [(0, 5.9, 0, 0.6)], 28, bar=6), 0.3, 0.4, 0.35)
    s.real('violins', late, 0.75, -0.35, 0.45, tied=True)
    s.real('celli', shift(late, 0, -12, 0.8), 0.4, 0.3, 0.45, tied=True)
    s.real('horn', tune('r:12 | B3:3 D4 | E4 C4 | C4:6 | E4:3 C4 | C4 F4 | E4:6 | D4:3 F4 | E4 G4 | E4 D4 | E4:6', 84, 62, -10), 0.4, -0.25, 0.5, tied=True)
    s.real('oboe', tune('A5:3 F5:2 A5:1 | G5:6', 72, 56, 2), 0.32, -0.1, 0.5, tied=True)
    s.real('flute', tune('r:3 E6:1 D6 C6 | r:3 G5:1 C6 E6 | r:3 D6:1.5 C6:.5 B5:1 | r:3 E6:1.5 D6:.5 C6:1 | r:6 | r:3 C6:1 D6 E6 | r:6 | r:3 E6:1 D6 C6 | B5:3 D6 | C6:6', 84, 52, 2), 0.3, 0.12, 0.55, tied=True)
    s.real('clarinet', tune('F4:6 | E4 | F4 | G4 | F4 | E4:3 G4 | G4 F4 | E4:6', 24, 46, 2) + tune('D5:3 F5 | E5 G5', 132, 50, 2), 0.24, 0.2, 0.5, tied=True)
    roll = lambda prog, v: [(at + i * 0.09, 5, m, v + i * 2) for at, _, c in prog for i, m in enumerate(c.tones(50, 74))]
    s.real('harp', roll([c for c in ch if c[0] % 12 == 0], 58) + arp(two, 1, 62, 84, 50, 'updown', 3), 0.36, -0.45, 0.45)
    s.real('glockenspiel', tune('A6:6 | r:6 | D7 | r | F#6 | r | A6 | r | D7', 90, 34), 0.1, 0.35, 0.7)
    s.sf(14, [(b, 6, 62, 60) for b in (0, 84)], 0.12, 0.5, 0.8)
    s.real('violins', shift(mel, 0, 0, 1.3) + shift(late, 0, 0, 1.3), 0.6, -0.3, 0.45, 'hot', tied=True)
    s.real('flute', shift(mel, 0, 12, 1.1) + shift(late, 0, 12, 1.1), 0.35, 0.1, 0.5, 'hot', tied=True)
    s.real('horn', pads(ch, 52, 80, 3), 0.5, -0.2, 0.45, 'hot')
    s.real('trombone', pads(ch, 50, 66, 3), 0.35, 0.3, 0.45, 'hot')
    s.real('harp', arp(ch, 0.5, 62, 93, 66, 'updown', 3), 0.4, -0.4, 0.4, 'hot')
    return s


def mar():
    """88 mph on the Reeperbahn: synthwave."""
    s = Song('mar', 120, 16, hall={'sec': 1.8, 'bright': 9000})
    s.depth = 0.45
    a, ca = tune(THEME_M), chords(CH_M)
    b = tune('A5:2 G5:1 F5 | G5:1.5 D5:.5 B4:2 | E5:1 G5 B5:2 | C6:2 B5:1 A5 | A5:2 G5:1 F5 | D5:1 G5 B5:2 | A5:3 C6:.5 B5 | G#5:2 E5', 32)
    ch = ca + later(chords('F | G | Em | Am | F | G | Am | E7'), 32)
    s.play(partial(lead, cut=3600), OCT(a, 12, 0.5) + b, 0.8, 0, 0.3, glide=True)
    s.play(PLUCK, arp(ch, 0.25, 64, 88, 84, 'updown'), 0.38, 0.35, 0.3, duck=True)
    s.play(PAD, pads(ch, 60, 80), 0.55, 0, 0.3, duck=True)
    s.play(BASS, bassline(ch, [(i * 0.5, 0.42, 12 if i % 4 == 3 else 0, 1 if i % 2 == 0 else 0.8) for i in range(8)], 28), 0.75, 0, 0.02, duck=True)
    s.play(STAB, comp(ch, [(0, 0.3, 1), (0.75, 0.25, 0.8), (1.5, 0.4, 0.9)], 66), 0.35, -0.2, 0.25, duck=True)
    big = snare(170, 0.2)
    gate = reverb(np.concatenate([big, np.zeros(n_(0.3))]), room(1.2, 8000))[:n_(0.3)]
    big = fade(gate * 0.35 + pan(np.pad(big, (0, max(0, len(gate) - len(big))))[:len(gate)]), 0, 0.03)
    s.hit(kick(48, 190, 0.26), 'x...x...x...x...', 0.58, kick=True)
    s.hit(big, '....x.......x...', 0.5, wet=0)
    s.hit([hat(0.03, i) for i in range(4)], 'x.x.x.x.x.x.x.x.', 0.1, 0.3)
    s.hit(crash(), 'X' + '.' * 127, 0.32, -0.2, 0.2)
    for i, f in enumerate((150, 125, 100, 82)):
        s.add(drum(f, 0.35, i, 0.8), 30 + i * 0.5, 0.5, 0.6 - i * 0.4, 0.3)
        s.add(drum(f, 0.35, i, 0.8), 62.5 + i * 0.375, 0.5, 0.6 - i * 0.4, 0.3)
    s.add(sweep(4), 56, 0.25)
    s.play(partial(lead, wave=0.3, cut=6000), arp(ch, 0.25, 69, 93, 90, 'skip'), 0.5, -0.3, 0.3, 'hot')
    s.hit([hat(0.18, i) for i in range(3)], '..x...x...x...x.', 0.22, 0.25, stem='hot')
    s.hit([clap(i) for i in range(3)], '....x.......x..o', 0.4, wet=0.2, stem='hot')
    s.play(STAB, OCT(pads(ch, 64, 90)), 0.5, 0, 0.2, 'hot')
    return s


def apr():
    """Marathon: running pace, brass band and cheering claps."""
    s = Song('apr', 172, 24, hall={'sec': 1.5})
    a, b = tune(THEME_A, tr=-2), shift(tune(THEME_B, tr=-2), 32)
    ch = move(chords(CH_A) + later(chords(CH_B), 32), -2) + later(chords('C | G/B | Am | F | C | G/B | F | G'), 64)
    riff = tune('G5:.5 C6 E6 C6 G5 C6 E6 C6 | G5 B5 D6 B5 G5 B5 D6 B5 | A5 C6 E6 C6 A5 C6 E6 C6 | F5 A5 C6 A5 F5 A5 C6 A5 |' * 2, 64, 84)
    s.sf(61, a + b, 0.8, 0.1, 0.18)
    s.sf(56, b, 0.45, -0.25, 0.2)
    s.sf(78, shift(a, 0, 12), 0.3, 0.3, 0.25)
    s.sf(9, riff + shift(a, 0, 12, 0.6), 0.32, -0.3, 0.3)
    s.sf(12, riff, 0.45, 0.25, 0.2)
    s.sf(25, comp(ch, [(i * 0.5, 0.4, (1, .55, .8, .7, .9, .55, .85, .7)[i]) for i in range(8)], 60, 88), 0.45, -0.45, 0.1)
    s.sf(27, comp(ch, [(0.5, 0.2, 0.8), (1.5, 0.2, 0.8), (2.5, 0.2, 0.8), (3.5, 0.2, 0.9)], 67, 88), 0.3, 0.45, 0.1)
    s.sf(34, bassline(ch, [(0, 0.45, 0, 1), (0.5, 0.45, 0, 0.8), (1, 0.45, 0, 0.9), (1.5, 0.45, 0, 0.8), (2, 0.45, 7, 1), (2.5, 0.45, 7, 0.8), (3, 0.45, 12, 1), (3.5, 0.45, 7, 0.8)], 28), 0.75, 0, 0.03)
    s.sf(48, pads(ch, 67, 74), 0.4, 0, 0.3)
    s.sf(57, tune('G4:2 E4:1 G4 | D4:2 G4 | A4:2 E4:1 A4 | C5:4 | G4:2 C5:1 E5 | D5:2 B4 | A4:2 C5 | D5:3 B4:1', 64), 0.6, 0, 0.2)
    s.kit(16, {36: 'x...x...x...x...', 38: '....X..o.o..X..o', 42: 'x.x.x.x.x.x.x.x.'}, 0.85)
    s.hit(kick(52, 150, 0.2), 'x...x...x...x...', 0.38, kick=True)
    s.hit([clap(i) for i in range(4)], '....x.......x.x.', 0.3, 0.1, 0.2, bars=range(16, 24))
    s.hit(crash(), 'X' + '.' * 127, 0.3, 0.2, 0.2)
    s.sf(61, comp(ch, [(0, 0.3, 1), (1.5, 0.3, 0.9), (3, 0.3, 0.95)], 67, 115), 0.6, -0.1, 0.2, 'hot')
    s.kit(56, {38: 'xoxoXoxoxoxoXoxo'}, 0.5, 'hot')
    s.kit(16, {54: 'x.x.X.x.x.x.X.x.', 45: '............x.x.', 47: '..........x.....'}, 0.5, 'hot')
    s.sf(48, arp(ch, 0.5, 72, 91, 90, 'updown'), 0.5, 0.3, 0.3, 'hot')
    return s


def may():
    """Harbour birthday: De Hamborger Veermaster, sung to The Banks of Sacramento."""
    s = Song('may', 140, 20, hall={'sec': 1.6}, swing=0.35)
    mel = tune('''G4:1 G4 G4 G4 | A4 G4 E4 C4:.5 D4 | E4:1 D4:2 C4:.5 D4 | E4:1 D4:3 | G4:1 G4 G4 G4 | A4 G4 E4:2 | E4:1 D4 E4 D4 | C4:4 |
                  C4:2 E4:1 G4 | C5:3 B4:1 | A4:1.5 B4:.5 C5:1 A4 | G4:3 G4:1 | A4:1 A4:.5 A4 A4:1 A4 | A4 G4 E4 C4:.5 D4 | E4:1.5 D4:.5 E4:1.5 D4:.5 | D4:1 C4:3''', tr=14)
    tail = tune('G4:1 E4 C5 G4 | A4 F4 C5 A4 | B4 G4 D5 B4 | C5 G4 E4 D4', 64, tr=14)
    ch = move(chords('C | C | C G | G | C | C | C G | C | C | Am | F | C | F | C | C G | G C C C | C | F | G | C G'), 2)
    s.sf(21, mel + shift(mel, 0, -12, 0.7) + tail, 0.85, 0.1, 0.12, bank=8)
    s.sf(21, comp(ch, [(1, 0.3, 0.9), (3, 0.3, 1)], 62, 80), 0.4, -0.3, 0.1)
    s.sf(110, mel[32:] + tail, 0.5, -0.35, 0.2)
    s.sf(78, shift(mel, 0, 12), 0.28, 0.35, 0.3)
    s.sf(105, arp(ch, 0.5, 62, 83, 80, 'skip'), 0.4, 0.45, 0.08)
    s.sf(24, comp(ch, [(1, 0.4, 0.9), (1.5, 0.3, 0.6), (3, 0.4, 1), (3.5, 0.3, 0.6)], 60, 84), 0.35, -0.45, 0.1)
    s.sf(58, bassline(ch, [(0, 0.9, 0, 1), (2, 0.9, 7, 0.9)], 31), 0.55, 0, 0.08)
    s.sf(32, bassline(ch, [(0, 0.9, 0, 1), (2, 0.9, 7, 0.9), (3.5, 0.4, 12, 0.6)], 28), 0.55, 0, 0.05)
    s.hit(kick(55, 120, 0.22, 0.6), 'x.......x.......', 0.55, kick=True)
    s.hit([drum(95, 0.18, i, 1.4) for i in range(3)], 'X.......X.......', 0.35, 0.15, 0.2)  # boots on the deck
    s.hit([clap(i) for i in range(4)], '....x.......x...', 0.33, -0.1, 0.2)
    s.kit(0, {54: '..x.X.x...x.X.x.', 38: '....x..o....x.o.'}, 0.45)
    s.sf(53, [(b, d, m - 12, v) for b, d, m, v in mel if b >= 32], 0.4, 0, 0.35)
    s.hit(crash(), 'X' + '.' * 127, 0.28, 0.2, 0.2)
    s.sf(61, comp(ch, [(0, 0.5, 1), (1, 0.3, 0.8), (2.5, 0.3, 0.9), (3, 0.6, 1)], 66, 112), 0.6, 0.1, 0.2, 'hot')
    s.hit([drum(68, 0.4, i) for i in range(3)], 'X..x..x.X.x.x.x.', 0.45, 0, 0.2, 'hot')
    s.kit(16, {38: 'x.xxx.xxx.xxX.x.', 42: 'x.x.x.x.x.x.x.x.'}, 0.5, 'hot')
    s.sf(110, arp(ch, 0.25, 74, 90, 96, 'updown'), 0.45, -0.3, 0.2, 'hot')
    return s


def jun():
    """39.1 degrees: steel pans and a slow tropical beat."""
    s = Song('jun', 108, 16, hall={'sec': 1.5, 'bright': 8000}, swing=0.1)
    s.depth = 0.35
    a, b = tune(THEME_A, tr=3), shift(tune(THEME_B, tr=-9), 32)
    ch = move(chords('Dadd9 | Bm7 | G6 | A | Dadd9 | Bm7 | G6 A | D') + later(chords(CH_B), 32), 3)
    s.sf(114, a + shift(b, 0, 12), 0.8, 0.1, 0.22)
    s.sf(12, arp(ch, 0.5, 60, 79, 82, 'skip'), 0.45, -0.35, 0.15)
    s.sf(24, comp(ch, [(0.75, 0.25, 0.8), (1.5, 0.25, 1), (2.75, 0.25, 0.8), (3.5, 0.3, 1)], 64, 84), 0.42, 0.4, 0.12)
    s.play(PLUCK, comp(ch, [(0, 0.2, 1), (0.75, 0.2, 0.8), (1.5, 0.2, 1), (2.5, 0.2, 0.9), (3.25, 0.2, 0.8)], 67), 0.4, 0, 0.3, duck=True)
    s.play(RUB, bassline(ch, [(0, 0.7, 0, 1), (0.75, 0.6, 0, 0.8), (1.5, 0.9, 7, 0.9), (2.5, 0.4, 12, 0.8), (3, 0.9, 7, 0.9)], 29), 0.75, 0, 0.02)
    s.play(PAD, pads(ch, 60, 70), 0.3, 0, 0.3, duck=True)
    s.sf(75, shift(b, 0, 12), 0.4, -0.2, 0.4)
    s.hit(kick(50, 130, 0.3), 'x...x...x...x...', 0.55, kick=True)
    s.hit([snare(260, 0.09, 0.7, i) for i in range(2)], '...x..x....x..x.', 0.28, 0.1, 0.2)
    s.hit([shaker(0.04, i) for i in range(5)], 'xoxoxoxoxoxoxoxo', 0.2, 0.35)
    s.kit(0, {64: 'x..x....x..x....', 63: '......x.......xx', 75: 'x..x..x...x.x...', 70: 'x.o.x.o.x.o.x.o.'}, 0.4, wet=0.15)
    s.hit(crash(1.1), 'X' + '.' * 127, 0.22, 0.2, 0.3)
    s.sf(61, comp(ch, [(0, 0.25, 1), (0.75, 0.25, 0.9), (1.5, 0.5, 1)], 66, 110), 0.55, -0.1, 0.2, 'hot')
    s.kit(0, {65: '..x...x.x..x..x.', 66: 'x..x......x.....', 45: '............x.xx'}, 0.6, 'hot')
    s.hit([clap(i) for i in range(3)], '....x.......x...', 0.35, 0, 0.2, 'hot')
    s.hit([hat(0.12, i) for i in range(3)], '..x...x...x...x.', 0.2, 0.3, 0.05, 'hot')
    return s


def jul():
    """Schlagermove: Jingle Bells (Pierpont, 1857) as a party truck anthem, with the obligatory key change."""
    s = Song('jul', 138, 20, hall={'sec': 1.4, 'bright': 8000})
    s.depth = 0.4
    m1 = '''E5:1 E5 E5:2 | E5:1 E5 E5:2 | E5:1 G5 C5:1.5 D5:.5 | E5:4 | F5:1 F5 F5:1.5 F5:.5 | F5:1 E5 E5 E5:.5 E5 |'''
    mel = tune(m1 + 'E5:1 D5 D5 E5 | D5:2 G5') + tune(m1 + 'G5:1 G5 F5 D5 | C5:4', 32, tr=2)
    party = tune('G5:.5 A5 B5 D6:1 B5:.5 A5 G5 | E5 F#5 G5 B5:1 G5:.5 F#5 E5 | C5 D5 E5 G5:1 E5:.5 D5 C5 | D5:1 F5 G5 B4', 64)
    ch = chords('C | C | C | C | F | C | D7 | G7') + later(move(chords('C | C | Am | C | F | C | G7 | C'), 2), 32) + later(chords('G | Em | C | G7'), 64)
    s.play(partial(lead, cut=4600), OCT(mel, 12, 0.5) + party, 0.7, 0, 0.25, glide=True)
    s.sf(21, mel + party, 0.5, 0.25, 0.15, bank=8)
    s.sf(62, comp(ch, [(0, 0.3, 1), (1.5, 0.3, 0.9), (2.5, 0.3, 0.8)], 64, 100), 0.45, -0.25, 0.2)
    s.play(STAB, comp(ch, [(i + 0.5, 0.3, 0.9) for i in range(4)], 67), 0.45, 0, 0.2, duck=True)
    s.play(BASS, bassline(ch, [(i * 0.5, 0.4, 12 * (i % 2), 1 - 0.15 * (i % 2)) for i in range(8)], 31), 0.75, 0, 0.02)
    s.sf(48, pads(ch, 72, 76), 0.35, 0, 0.35)
    s.sf(53, [(b, d, m - 12, v) for b, d, m, v in mel[25:]], 0.4, 0, 0.4)
    s.hit(kick(50, 180, 0.24), 'x...x...x...x...', 0.6, kick=True)
    s.hit([clap(i) for i in range(4)], '....x.......x...', 0.45, 0, 0.15)
    s.hit([snare(210, 0.13, key=i) for i in range(2)], '....x.......x...', 0.25)
    s.hit([hat(0.13, i) for i in range(3)], '..x...x...x...x.', 0.2, 0.2)
    s.hit([sleigh(0.1, i) for i in range(4)], 'x.o.x.o.x.o.x.o.', 0.18, -0.35)
    s.hit(crash(), 'X' + '.' * 127, 0.3, 0.2, 0.2)
    for i in range(8):
        s.add(snare(220, 0.12, key=i), 30 + i * 0.25, 0.12 + i * 0.04)
    s.sf(61, OCT([(b, d, m - 12, 110) for b, d, m, v in mel]), 0.6, 0.1, 0.2, 'hot')
    s.hit([clap(i + 5) for i in range(4)], 'x.x.x.x.x.x.xxxx', 0.32, 0, 0.2, 'hot')
    s.play(PLUCK, arp(ch, 0.25, 72, 91, 90, 'updown'), 0.45, 0.3, 0.3, 'hot')
    s.kit(0, {54: 'xoXoxoXoxoXoxoXo', 45: '..............xx'}, 0.4, 'hot')
    return s


def aug():
    """Pride on the rainbow: piano house."""
    s = Song('aug', 126, 16, hall={'sec': 2.2, 'bright': 9000}, swing=0.12)
    s.depth = 0.5
    a, b = tune(THEME_A, tr=1), shift(tune(THEME_B, tr=1), 32)
    ch = move(chords('Gmaj9 | Bm7 | Em7 | A | Gmaj9 | F#m7 | Em7 A7 | Bm7') + later(chords('Gmaj9 | D/F# | Em7 | A9 | Gmaj9 | F#m7 | Em7 A7 | D'), 32), 1)
    s.sf(1, OCT(comp(ch, [(0, 0.45, 1), (0.75, 0.4, 0.9), (1.5, 0.45, 1), (2.25, 0.3, 0.8), (2.5, 0.4, 0.9), (3.25, 0.5, 0.95)], 62, 96), -12, 0.7), 0.7, 0, 0.18, duck=True)
    s.play(partial(lead, cut=5000), b, 0.55, 0, 0.3, glide=True)
    s.sf(52, a + shift(a, 0, -12), 0.6, 0, 0.45)
    s.sf(61, a, 0.45, 0.2, 0.25)
    s.sf(48, pads(ch, 74, 80), 0.45, 0, 0.35, duck=True)
    s.sf(48, tune('F#6:.5 E6 D6 B5 A5 B5 D6 E6 | F#6:2 r:2 |' * 4, 32, 84, 1), 0.3, -0.35, 0.35)
    s.sf(17, comp(ch, [(0.5, 0.25, 0.8), (1.5, 0.25, 0.8), (2.5, 0.25, 0.8), (3.5, 0.25, 0.8)], 69, 80), 0.3, 0.4, 0.15)
    s.play(RUB, bassline(ch, [(0.5, 0.35, 0, 1), (1.25, 0.2, 12, 0.7), (1.5, 0.35, 0, 1), (2.5, 0.35, 0, 1), (3.25, 0.2, 12, 0.7), (3.5, 0.35, 7, 0.9)], 28), 0.8, 0, 0.02, duck=True)
    s.play(PAD, pads(ch, 60, 80), 0.4, 0, 0.3, duck=True)
    s.hit(kick(49, 190, 0.28), 'x...x...x...x...', 0.62, kick=True)
    s.hit([clap(i) for i in range(4)], '....x.......x...', 0.45, 0, 0.18)
    s.hit([hat(0.15, i) for i in range(3)], '..x...x...x...x.', 0.22, 0.15)
    s.hit([shaker(0.035, i) for i in range(5)], 'oxxoxxoxxoxxoxxo', 0.16, -0.35)
    s.hit(crash(1.6), 'X' + '.' * 127, 0.32, 0.2, 0.3)
    s.add(sweep(4 * 60 / 126 * 2), 24, 0.25)
    s.play(STAB, OCT(comp(ch, [(0, 0.5, 1), (0.75, 0.4, 0.9), (1.5, 0.6, 1), (2.5, 0.5, 0.9), (3.25, 0.5, 1)], 66)), 0.65, 0, 0.25, 'hot', duck=True)
    s.kit(0, {54: '..x...x...x...x.', 64: 'x..x..x.x..x..x.', 63: '..x..x....x..x..'}, 0.5, 'hot')
    s.sf(61, comp(ch, [(3, 0.25, 1), (3.5, 0.4, 1)], 68, 115), 0.5, -0.2, 0.25, 'hot')
    return s


AMP = (pb.HighpassFilter(90), pb.Distortion(16), pb.LowpassFilter(5200), pb.PeakFilter(900, 2, 0.8), pb.Gain(-12))


def sep():
    """Reeperbahn Festival: a loud guitar band in a small club."""
    s = Song('sep', 152, 24, hall={'sec': 0.9, 'bright': 7000}, hot=-19)
    rh = [(0, 0.45, 1), (0.5, 0.2, 0.8), (1, 0.2, 0.8), (1.5, 0.45, 1), (2, 0.2, 0.8), (2.5, 0.45, 1), (3, 0.2, 0.8), (3.5, 0.45, 0.95)]
    v = chords('E5 | E5 | G5 | A5 | E5 | E5 | C5 | D5')
    ref = move(chords('D5 | B5 | G5 | A5 | D5 | B5 | G5 A5 | D5'), 5)
    brg = move(chords('G5 | D5 | E5 | A5 | G5 | B5 | E5 A5 | D5'), 5)
    ch = v + later(ref, 32) + later(brg, 64)
    a, b = shift(tune(THEME_A, tr=5), 32), shift(tune(THEME_B, tr=-7), 64)
    riff = tune('E4:.5 G4 A4 B4:1 A4:.5 G4 E4 | E4 G4 A4 Bb4 A4 G4 E4:1 | G4:.5 B4 D5 G4:1 D5:.5 B4 G4 | A4 C5 E5 D5:1 C5:.5 A4 G4 |' * 2, vel=100)
    riff[-8:] = tune('F#4:.5 A4 D5 F#5:1 D5:.5 A4 F#4', 28, 100)
    for side in (-0.75, 0.75):  # double-tracked rhythm guitars
        s.sf(29 if side > 0 else 30, comp(ch, rh, 48, 104), 0.55, side, 0.08, chain=AMP, width=0, human=0.009)
    s.sf(29, riff, 0.7, 0.15, 0.15, chain=AMP, width=0)
    s.sf(30, a, 0.75, -0.1, 0.2, chain=AMP, width=0)
    s.sf(18, a + shift(b, 0, 12, 0.7), 0.35, 0.3, 0.15)
    s.sf(30, b, 0.8, 0.1, 0.2, chain=AMP, width=0)
    s.sf(27, arp(ch, 0.5, 64, 86, 84, 'updown'), 0.3, 0.5, 0.2)
    s.sf(34, bassline(ch, [(i * 0.5, 0.45, 0, 1 if i in (0, 3, 5) else 0.8) for i in range(8)], 28), 0.8, 0, 0.02, chain=(pb.Distortion(8), pb.LowpassFilter(3000)))
    s.kit(16, {36: 'x.....x.x.x.....', 38: '....X..o....X..o', 42: 'x.x.x.x.x.x.x.x.'}, 1.1, bars=range(0, 8))
    s.kit(16, {36: 'x...x.x.x...x.x.', 38: '....X.......X..o', 51: 'x.x.X.x.x.x.X.x.'}, 1.1, bars=range(8, 24))
    s.kit(16, {49: 'X' + '.' * 63}, 0.4)
    for k in (28, 60, 92):
        for i, f in enumerate((170, 170, 130, 130, 95, 95)):
            s.add(drum(f, 0.22, i, 1), k + 2.5 + i * 0.25, 0.4, 0.5 - i * 0.2, 0.15)
    s.sf(30, OCT(comp(ch, [(0, 1.9, 1), (2, 1.9, 1)], 60, 110)), 0.6, 0, 0.12, 'hot', chain=AMP)
    s.kit(16, {57: 'X...x...X...x...', 38: '....x.......x.xx', 47: '............xx..'}, 0.7, 'hot')
    s.sf(18, pads(ch, 66, 90), 0.4, 0.2, 0.2, 'hot')
    return s


def oct_():
    """Storm surge, half past three in the morning: taikos, low brass, choir."""
    s = Song('oct', 144, 20, hall={'sec': 3.4, 'bright': 5500})
    ch = move(chords(CH_M + '| F | G | Am | Am | F | Dm | E | E |' + 'Am | F | Dm | E'), 3)
    a = tune(THEME_M, tr=3)
    b = tune('A4:3 C5:1 | B4:3 D5:1 | E5:4 | E5:2 D5:1 C5 | A4:3 C5:1 | D5:2 F5 | E5:4 | G#4', 32, tr=3)
    s.sf(48, comp(ch, [(i * 0.25, 0.22, 1 if i % 4 == 0 else 0.62 + 0.12 * (i % 3 == 0)) for i in range(16)], 55, 100, 2), 0.6, 0.25, 0.2, bank=40)
    s.sf(48, arp(ch, 0.25, 67, 82, 80, 'updown'), 0.38, -0.35, 0.3, bank=20)
    s.sf(60, OCT(a + b, -12, 0.9), 0.85, 0.1, 0.4)
    s.sf(57, shift(a + b, 0, -12), 0.5, -0.2, 0.3)
    s.sf(52, pads(ch, 65, 84), 0.55, 0, 0.6)
    s.sf(58, bassline(ch, [(0, 1.6, 0, 1), (2.5, 0.4, 0, 0.9), (3, 0.9, 0, 0.9)], 29), 0.55, 0, 0.2)
    s.play(lambda m, d: bass(m, d, (90, 900), 0.5, 2.6, 0.9), bassline(ch, [(0, 3.6, 0, 1)], 29), 0.55, 0, 0.1)
    s.sf(56, tune('E5:4 | C5:4 | F5:2 D5 | E5:2 G#5', 64, 104, 3), 0.5, 0.2, 0.4)
    T = [drum(56, 0.75, i, 0.7) for i in range(4)]
    s.hit(T, 'X.....x...x.....' 'X.....x...x.x.x.', 0.75, 0, 0.35)
    s.hit([drum(88, 0.4, i, 1) for i in range(3)], '..x.x...x..x..x.', 0.32, -0.4, 0.3)
    s.hit([snare(170, 0.22, key=i) for i in range(2)], '........X.......', 0.5, 0, 0.35)
    s.hit(kick(44, 150, 0.4), 'x.....x.........', 0.45, kick=True)
    s.hit(crash(2), 'X' + '.' * 63, 0.32, 0.2, 0.4)
    s.sf(14, [(b_, 4, m, 100) for b_, _, m, _ in tune('A4:16 | A4 | F4 | A4 | A4', tr=3)], 0.3, 0.3, 0.6)
    s.hit(T, 'X..x..x.X..x..xx', 0.55, 0.1, 0.3, 'hot')
    s.sf(61, comp(ch, [(0, 0.4, 1), (0.75, 0.3, 0.9), (1.5, 0.4, 1), (3, 0.6, 1)], 60, 118), 0.7, 0, 0.3, 'hot')
    s.hit([hat(0.03, i) for i in range(5)], 'xoxoxoxoxoxoxoxo', 0.13, 0.3, 0.1, 'hot')
    s.sf(48, OCT(arp(ch, 0.25, 72, 87, 100, 'updown'), -12), 0.5, -0.2, 0.3, 'hot')
    return s


def nov():
    """Winterdom: a fairground organ waltz across the canals."""
    s = Song('nov', 176, 32, 3, hall={'sec': 2.6})
    ch = move(chords('D | D | Bm | Bm | G | G | A7 | A7 | D | D | F#m | Bm | Em | A7 | D | D |'
                     'G | G | D/F# | D/F# | E7 | E7 | A | A7 | G | Gm | D/F# | B7 | Em | A7 | D | D', 3), 3)
    mel = tune('''D5:2 A4:1 | D5 E5 F#5 | F#5:2 E5:1 | D5:3 | G5:2 F#5:1 | E5 D5 B4 | E5:3 | E5:1 F5 E5 |
                  D5:2 A4:1 | D5 E5 F#5 | A5:2 F#5:1 | D5:3 | G5:1 F#5 E5 | C#5 D5 E5 | D5:3 | D5:1 D#5 E5 |
                  B5:3 | A5:2 G5:1 | A5:3 | F#5:2 D5:1 | G#5:2 F#5:1 | E5 F#5 G#5 | A5:3 | G5:3 |
                  B5:3 | Bb5:2 G5:1 | A5:2 F#5:1 | D#5:3 | G5:1 F#5 E5 | C#5 D5 E5 | D5:3 | D5''', tr=3)
    s.sf(82, mel, 0.55, 0.1, 0.25)
    s.sf(20, mel + shift(mel, 0, -12, 0.8), 0.6, -0.15, 0.25)
    s.sf(9, shift(mel, 0, 12), 0.35, 0.35, 0.4)
    s.sf(20, comp(ch, [(1, 0.5, 0.9), (2, 0.5, 0.8)], 64, 84, bar=3), 0.45, 0.3, 0.2)
    s.sf(45, comp(ch, [(1, 0.4, 0.9), (2, 0.4, 0.8)], 67, 92, bar=3), 0.4, -0.35, 0.3)
    s.sf(58, bassline(ch, [(0, 0.9, 0, 1)], 31, bar=3), 0.55, 0, 0.12)
    s.sf(43, bassline(ch, [(0, 2.6, 0, 0.9)], 28, bar=3), 0.35, 0, 0.2)
    s.sf(49, pads(ch, 62, 64), 0.4, 0, 0.45)
    s.sf(71, arp(ch, 0.5, 74, 91, 70, 'updown')[96:], 0.28, 0.45, 0.35)
    s.kit(48, {36: 'x...........', 42: '....x...x...', 81: 'x...........'}, 0.5, wet=0.15)
    s.hit([sleigh(0.14, i) for i in range(4)], 'x...o...o...', 0.15, -0.3, 0.3)
    s.kit(48, {38: 'X.xxx.x.xxxx', 49: 'X' + '.' * 47}, 0.55, 'hot')
    s.sf(61, comp(ch, [(0, 0.8, 1), (2, 0.4, 0.8)], 64, 108, bar=3), 0.6, 0, 0.25, 'hot')
    s.sf(72, arp(ch, 0.5, 79, 96, 86, 'updown'), 0.4, 0.3, 0.35, 'hot')
    return s


def wunder():
    """Two centimetres tall in the model rainforest: small wooden things and birdsong flutes."""
    s = Song('wunder', 116, 16, hall={'sec': 2.0, 'bright': 8000}, swing=0.1, lufs=-17)
    a, b = tune(THEME_A, tr=5), shift(tune(THEME_B, tr=5), 32)
    ch = move(chords('D6 | Bm7 | G6 | A | D6 | Bm7 | G6 A | D6') + later(chords(CH_B), 32), 5)
    s.sf(12, a + shift(a, 0, -12, 0.7), 0.75, 0, 0.2)
    s.sf(108, arp(ch, 0.25, 67, 86, 78, 'skip'), 0.5, -0.4, 0.2)
    s.sf(45, comp(ch, [(0, 0.2, 0.9), (0.75, 0.2, 0.7), (1.5, 0.2, 0.9), (2.5, 0.2, 0.7), (3, 0.2, 0.8), (3.5, 0.2, 0.6)], 65, 90), 0.5, 0.35, 0.25)
    s.sf(73, b + tune('r:2 A5:.25 D6 F#6:1.5 | r:4 | r:2 B5:.25 D6 G6:1.5 | r:4 |' * 2, 0, 78, 5), 0.55, 0.2, 0.35)
    s.sf(75, shift(b, 0, -12), 0.35, -0.25, 0.4)
    s.sf(13, shift(b, 0, 0, 0.8), 0.25, 0.4, 0.25)
    s.sf(32, bassline(ch, [(0, 0.8, 0, 1), (1.5, 0.4, 7, 0.8), (2, 0.8, 0, 0.9), (3.5, 0.4, 12, 0.7)], 28), 0.65, 0, 0.05)
    s.sf(89, pads(ch, 60, 66), 0.35, 0, 0.35)
    s.sf(10, arp(ch, 1, 79, 98, 70, 'down'), 0.22, 0.45, 0.4)
    s.kit(0, {36: 'x.......x.......', 76: 'x..x..x...x.x...', 77: '..x..x..x.....x.', 70: 'x.xox.xox.xox.xo', 64: '......x.......xx'}, 0.55, wet=0.15)
    s.hit([shaker(0.05, i) for i in range(4)], 'x.o.x.o.x.o.x.o.', 0.15, 0.35)
    s.hit([drum(110, 0.25, i, 0.8) for i in range(3)], 'x..x..x.x.x..x.x', 0.42, 0, 0.15, 'hot')
    s.sf(114, arp(ch, 0.5, 72, 90, 90, 'updown'), 0.5, 0.2, 0.25, 'hot')
    s.sf(48, OCT(pads(ch, 67, 86)), 0.5, 0, 0.35, 'hot')
    s.kit(0, {54: '..x...x...x...x.', 36: 'x...x...x...x...', 65: 'x..x..x.x..x..x.'}, 0.5, 'hot')
    return s


def demo():
    """12 December: Die Gedanken sind frei, carried by many people."""
    s = Song('demo', 112, 20, 3, hall={'sec': 2.8}, lufs=-17.5)
    mel = tune('''C4:1.5 D4:.5 E4 C4 | G3:2 E3:1 | G3 F3 D3 | F3 E3 G3 | C4:1.5 D4:.5 E4 C4 | G3:2 E3:1 | G3 F3 D3 | D3 C3 C4 |
                  B3:1 D4:1.5 B3:.5 | C4:1 E4 C4 | B3 D4:1.5 B3:.5 | C4:1 E4 C4 | A3:1.5 B3:.5 C4 A3 | G3:1 C4 E4:.5 G4 | F4:1 D4 B3 | C4:3''', tr=19)
    end = tune('C4:1 E4 G4 | F4:2 E4:1 | D4:3 | r:2 G3:1', 48, tr=19)
    ch = move(chords('C | C | G7 | G7 C C | C | C | G7 | G7 C C | G | C | G | Am | F | C | Dm G | C | C/E | F | Gsus4 | G', 3), 7)
    hi = [q for q in mel + end if q[0] >= 24]
    s.sf(60, mel + end, 0.7, -0.15, 0.35)
    s.sf(42, shift(mel + end, 0, -12), 0.55, 0.2, 0.3)
    s.sf(52, mel + end, 0.6, 0, 0.55)
    s.sf(52, pads(ch, 60, 74), 0.45, 0, 0.55)
    s.sf(49, pads(ch, 64, 70), 0.5, 0, 0.4)
    s.sf(48, shift(hi, 0, 12), 0.45, -0.2, 0.4)
    s.sf(0, comp(ch, [(0, 0.9, 1), (1, 0.9, 0.7), (2, 0.9, 0.75)], 60, 74, bar=3), 0.45, 0.1, 0.25, bank=8)
    s.sf(43, bassline(ch, [(0, 2.8, 0, 0.9)], 28, bar=3), 0.45, 0, 0.15)
    s.sf(14, tune('G5:3 | r | r | E5 | G5 | r | r | C5 | D5 | r | r | E5 | F5 | r | r | C5', 0, 74, 7), 0.22, 0.4, 0.6)
    s.kit(56, {38: 'x...o.o.x.x.' + 'x...o.o.x...'}, 0.3, bars=range(8, 20), wet=0.25)
    s.hit([drum(64, 0.55, i, 0.5) for i in range(3)], 'X.......x...', 0.45, 0, 0.3)
    s.hit([sleigh(0.16, i) for i in range(4)], 'x...o...o...', 0.08, 0.3, 0.4)
    s.sf(61, OCT(mel + end, -12), 0.6, 0, 0.35, 'hot')
    s.hit([drum(60, 0.6, i, 0.6) for i in range(3)], 'X...x...x.x.', 0.5, 0, 0.3, 'hot')
    s.kit(56, {38: 'x.xxx.xxx.xx'}, 0.4, 'hot', wet=0.25)
    return s


def market():
    """The Rathaus Christmas market and the finish line: a full orchestra. Middle part: Joy to the World (Mason, 1839)."""
    s = Song('market', 144, 24, hall={'sec': 2.3, 'bright': 7000}, lufs=-15.5, hot=-18)
    a, b = tune(THEME_A), shift(tune(THEME_B), 64)
    j = '''D5:1! C#5:.75 B4:.25 A4:1.5! G4:.5 | F#4:1 E4 D4:1.5! A4:.5 | B4:1.5! B4:.5 C#5:1.5! C#5:.5 | D5:3! A4:1 |'''
    joy = tune(j, 32, 100) + tune('D5:1! C#5:.75 B4:.25 A4:1.5! G4:.5 | F#4:1 E4 D4:1.5 D5:.5 | E5:1.5 E5:.5 F#5:1.5 G5:.5 | A5:4!', 48, 100)
    ca, cj, cb = chords(CH_A), later(chords('D | D | G A | D | D | D | Em A | A7'), 32), later(chords(CH_B), 64)
    ch = ca + cj + cb
    # Tune: strings, then brass, then everyone
    s.real('violins', OCT(a, -12, 0.8) + shift(joy, 0, 0, 0.85) + OCT(b, -12, 0.85), 0.85, -0.35, 0.3, lead=0.09)
    s.real('trumpet', shift(joy, 0, 0, 1.1) + b, 0.62, 0.2, 0.3, tied=True)
    s.real('trumpet', tune('r:3 A4:.5 A4 | D5:2 r:2 | r:3 A4:.5 A4 | C#5:3 r:1 | r:2 A4:.5 D5 F#5 A5 | r:4 | r:2 G5:.5 F#5 E5 G5 | F#5:2 D5:.5 E5 F#5 G5', 0, 88), 0.4, 0.3, 0.35)
    # Horns answer the tune
    s.real('horn', tune('F#4:4 | D4:2 F#4:1 A4 | B4:3 A4:1 | C#5:2 A4 | F#4:4 | B4:2 A4 | G4:2 C#5 | D5:3 A4:1 |' + 'F#4:4 | A4 | G4:2 A4 | F#4:4 | F#4 | A4 | G4:2 A4 | C#5:4 |' + 'D5:4! | A4 | B4:2 G4 | A4:4 | D5! | F#4 | G4:2 A4 | F#4:4', 0, 92, -12), 0.62, -0.25, 0.4, tied=True)
    s.real('trombone', shift(pads(ch, 54, 88, 3, 0.9), 0, 0), 0.42, 0.3, 0.3)
    s.real('tuba', bassline(ch, [(0, 1.4, 0, 1), (2, 0.9, 7, 0.85), (3, 0.9, 0, 0.8)], 31), 0.42, 0.35, 0.22)
    # Engine room: short bows, plucks and basses
    s.real('spiccato', comp(ch, [(i * 0.5, 0.2, 1 if i % 4 == 0 else 0.72 + 0.1 * (i % 2)) for i in range(8)], 55, 100, 3), 0.62, 0.3, 0.2, human=0.005)
    s.real('celli', bassline(ch, [(0, 0.8, 0, 1), (1, 0.45, 0, 0.75), (1.5, 0.45, 7, 0.75), (2, 0.8, 12, 0.9), (3, 0.45, 7, 0.75), (3.5, 0.45, 0, 0.8)], 36), 0.45, 0.35, 0.2, lead=0.06)
    s.real('basses', bassline(ch, [(0, 0.9, 0, 1), (1, 0.9, 0, 0.8), (2, 0.9, 0, 0.9), (3, 0.9, 0, 0.8)], 28), 0.42, 0.4, 0.15, lead=0.05)
    s.real('violas', comp(cb, [(0, 1.9, 0.9), (2, 1.9, 0.8)], 64, 84, 3), 0.35, 0.15, 0.3)
    # Woodwinds run up into every new line
    run = lambda at, top, v=78: [(at + i * 0.25, 0.3, m, v + 3 * i) for i, m in enumerate([m for m in range(60, 100) if m % 12 in (1, 2, 4, 6, 7, 9, 11) and m < top][-8:])]
    runs = sum((run(k, t) for k, t in ((14, 86), (30, 91), (46, 86), (62, 95), (78, 90), (94, 86))), [])
    s.real('flute', runs + shift(a, 0, 12, 0.7)[:20] + b, 0.32, 0.1, 0.35, lead=0.06)
    s.real('clarinet', shift(runs, 0, -12) + arp(ca, 0.5, 62, 81, 66, 'updown'), 0.26, 0.15, 0.3, lead=0.06)
    s.real('oboe', a, 0.2, -0.1, 0.35, tied=True)
    s.real('bassoon', bassline(ca, [(0, 0.5, 0, 1), (1, 0.4, 12, 0.8), (2, 0.5, 7, 0.9), (3, 0.4, 12, 0.8)], 36), 0.22, 0.2, 0.25, lead=0.05)
    # Bells and percussion
    s.real('glockenspiel', shift(a, 0, 12, 0.8) + arp(cj, 1, 81, 98, 70, 'updown') + shift(b, 0, 12, 0.8), 0.22, 0.4, 0.35)
    s.sf(14, tune('D5:4 | F#5 | B4 | A4 | D5 | F#5 | G4 | D5 |' + 'A4 | D5 | G4 | D5 | A4 | D5 | E5 | C#5 |' + 'G4 | A4 | B4 | E5 | G4 | F#5 | E5 | D5', 0, 96), 0.22, 0.45, 0.5)
    s.real('timpani', bassline(ch, [(0, 1.5, 0, 1), (2.5, 0.5, 0, 0.6), (3, 1, 0, 0.8)], 40), 0.42, 0.05, 0.35)
    s.real('timpani', [(k + i * 0.125, 0.3, 45, 50 + 3.5 * i) for k in (30, 62, 94) for i in range(16)], 0.35, 0.05, 0.35)
    s.drums({'snare': ('x..ox.o.x..ox.oo' * 3 + 'x..ox.o.xoxoxxxX', 0.8), 'kick': ('X.......x.......', 0.9)}, 0.36, wet=0.2)
    s.drums({'cymbal': 'X' + '.' * 127, 'bassdrum': ('X.......x.......', 0.8)}, 0.4, wet=0.3)
    s.drums({'triangle': '..x...x...x...x.'}, 0.07, wet=0.3)
    s.kit(48, {83: 'x.o.x.o.x.o.x.o.'}, 0.16, wet=0.25)
    # Boosts and stunts: a drummer, high brass and high strings
    s.drums({'kick': 'X..x..x.x..x..x.', 'rim': ('....X.......X...' * 3 + '....X..x.xX.XXXX', 0.9), 'hat': ('x.o.x.o.x.o.x.o.', 0.35),
             'crash': ('X' + '.' * 63, 0.6), 'tomhi': ('.' * 56 + 'xx......', 0.8), 'tommid': ('.' * 58 + 'xx....', 0.8), 'tomlow': ('.' * 60 + 'xxxx', 0.9)}, 0.8, 'hot', 0.1)
    s.real('trumpet', comp(ch, [(0, 0.4, 1), (1.5, 0.3, 0.85), (2, 0.4, 0.95), (3.5, 0.3, 0.9)], 71, 116, 3), 0.55, 0.15, 0.3, 'hot')
    s.real('trombone', comp(ch, [(0, 0.4, 1), (1.5, 0.3, 0.85), (2, 0.4, 0.95), (3.5, 0.3, 0.9)], 57, 112, 3), 0.5, -0.2, 0.3, 'hot')
    s.real('violins', arp(ch, 0.25, 74, 88, 90, 'updown'), 0.4, -0.3, 0.3, 'hot', lead=0.04)
    return s


def star():
    """Christmas star: seven seconds of being untouchable."""
    s = Song('star', 176, 8, hall={'sec': 1.4, 'bright': 9000}, lufs=-15.5)
    s.depth = 0.4
    ch = chords('D | E | D | E | F | G | A | A')
    s.play(PLUCK, arp(ch, 0.25, 74, 98, 96, 'up'), 0.7, 0, 0.25, duck=True)
    s.sf(9, arp(ch, 0.5, 81, 100, 90, 'updown'), 0.4, 0.3, 0.35)
    s.play(STAB, OCT(comp(ch, [(0, 0.4, 1), (0.75, 0.3, 0.9), (1.5, 0.4, 1), (2.5, 0.3, 0.9), (3, 0.4, 1)], 66)), 0.7, 0, 0.2, duck=True)
    s.play(partial(lead, cut=5500), tune('A5:.5 D6:1 A5:.5 F#6:1.5 E6:.5 | B5 E6:1 B5:.5 G#6:1.5 F#6:.5 |' * 2 + 'A5:.5 C6:1 F6:.5 A6:2 | B5:.5 D6:1 G6:.5 B6:2 | C#6:.5 E6:1 A6:.5 C#7:2 | A6:4'), 0.6, 0, 0.3, glide=True)
    s.play(BASS, bassline(ch, [(i * 0.5, 0.4, 12 * (i % 2), 1) for i in range(8)], 28), 0.75, 0, 0.02)
    s.hit(kick(52, 180, 0.22), 'x...x...x...x...', 0.6, kick=True)
    s.hit([clap(i) for i in range(3)], '....x.......x..x', 0.45, 0, 0.15)
    s.hit([hat(0.1, i) for i in range(3)], '..x...x...x...x.', 0.2, 0.2)
    s.hit([sleigh(0.1, i) for i in range(4)], 'x.x.x.x.x.x.x.x.', 0.25, -0.3)
    return s


def santa():
    """Hitched to the sleigh: Deck the Halls (16th century) at full gallop."""
    s = Song('santa', 168, 8, hall={'sec': 2.0}, lufs=-15.5)
    v = 'G5:1.5 F5:.5 E5:1 D5 | C5 D5 E5 C5 | D5:.5 E5 F5 D5 E5:1.5 D5:.5 | C5:1 B4 C5:2 |'
    mel = tune(v + 'D5:1.5 E5:.5 F5:1 D5 | E5:1.5 F5:.5 G5:1 D5 | E5:.5 F#5 G5:1 A5:.5 B5 C6:1 | B5 A5 G5:2', tr=2)
    ch = move(chords('C | C | G C | G C | G | C G | C D7 | G G7'), 2)
    s.sf(61, OCT(mel, -12), 0.8, 0, 0.2)
    s.sf(48, OCT(mel), 0.6, -0.2, 0.3)
    s.sf(9, shift(mel, 0, 12), 0.45, 0.3, 0.35)
    s.sf(48, comp(ch, [(i * 0.5, 0.3, 1 - 0.3 * (i % 2)) for i in range(8)], 60, 92), 0.5, 0.25, 0.2)
    s.sf(58, bassline(ch, [(0, 0.8, 0, 1), (2, 0.8, 7, 0.9)], 31), 0.55, 0, 0.1)
    s.sf(43, bassline(ch, [(0, 0.8, 0, 1), (1, 0.8, 0, 0.8), (2, 0.8, 7, 0.9), (3, 0.8, 0, 0.8)], 28), 0.4, 0, 0.1)
    s.hit([sleigh(0.12, i) for i in range(6)], 'X.x.X.x.X.x.X.x.', 0.5, 0.1, 0.15)
    s.kit(48, {38: 'x.xxx.xxx.xxx.xx', 36: 'x...x...x...x...', 49: 'X' + '.' * 63}, 0.6, wet=0.15)
    s.kit(0, {76: 'x..xx..xx..xx..x', 77: '..x...x...x...x.'}, 0.35)  # hooves
    return s


def results():
    s = Song('results', 104, 16, hall={'sec': 1.8}, swing=0.7, lufs=-18)
    a, b = tune(THEME_A, tr=-2), shift(tune(THEME_B, tr=-2), 32)
    ch = move(chords('Dmaj9 | Bm7 | G6 | A9 | Dmaj9 | Bm9 | G6 A7 | D6') + later(chords('Gmaj9 | F#m7 | Em9 | A9 | Gmaj9 | Bm7 | Em7 A7 | D6'), 32), -2)
    s.sf(11, a, 0.75, 0.1, 0.25)
    s.sf(26, b, 0.75, -0.1, 0.2)
    s.play(EP, comp(ch, [(0, 1.3, 0.9), (1.5, 0.4, 0.7), (2.5, 1.2, 0.8)], 62), 0.5, 0.2, 0.25)
    s.sf(32, bassline(ch, [(0, 0.9, 0, 1), (1, 0.9, 7, 0.8), (2, 0.9, 12, 0.85), (3, 0.9, 7, 0.8)], 28), 0.65, 0, 0.05)
    s.sf(49, pads(ch, 66, 58), 0.3, 0, 0.45)
    s.kit(40, {38: '....x..o....x...', 36: 'x.........x.....', 51: 'x...x.x.x...x.x.', 44: '....x.......x...'}, 0.5, wet=0.15)
    s.hit([sleigh(0.18, i) for i in range(4)], '....x.......x...', 0.12, 0.3, 0.3)
    s.sf(9, shift(b, 0, 12), 0.2, 0.4, 0.5)
    return s


def win():
    """Fanfare for a podium place. Played once."""
    s = Song('win', 144, 8, hall={'sec': 2.6}, lufs=-14)
    m = tune('A4:.5 A4 D5:1.5 A4:.5 D5 E5 | F#5:1.5 E5:.5 D5:1 F#5 | G5:1 F#5:.5 G5 A5:1 C#6 | D6:4')
    ch = chords('D | Bm | G A | D')
    s.sf(61, m, 0.9)
    s.sf(56, m, 0.5, 0.2)
    s.sf(48, OCT(m), 0.6, -0.2, 0.3)
    s.sf(52, pads(ch, 66, 90), 0.5, 0, 0.5)
    s.sf(9, OCT(m), 0.4, 0.3, 0.4)
    s.sf(47, bassline(ch, [(0, 0.5, 12, 1), (2, 0.5, 12, 0.9), (3, 0.5, 12, 1)], 28), 0.6, 0, 0.3)
    s.sf(43, bassline(ch, [(0, 1.9, 0, 1), (2, 1.9, 0, 1)], 28), 0.5)
    s.sf(14, tune('D5:4 | F#5 | G4 | D5'), 0.4, 0.3, 0.5)
    s.hit(sleigh(0.14), 'x.x.x.x.x.x.x.x.', 0.3, bars=range(4))
    s.kit(48, {38: 'x..xx.x.x.xxxxxx', 49: 'X...............'}, 0.6, bars=range(4), wet=0.2)
    return s


def lose():
    """A kind ending for everyone else. Played once."""
    s = Song('lose', 100, 7, hall={'sec': 2.6}, lufs=-17)
    m = tune('A4:.5 D5 F#5:1.5 E5:.5 D5:1 | B4:1 D5 C#5:1.5 A4:.5 | D5:4')
    ch = chords('D | G A | D')
    s.sf(10, shift(m, 0, 12), 0.7, 0.1, 0.4)
    s.sf(0, m + pads(ch, 58, 60), 0.6, 0, 0.3, bank=8)
    s.sf(49, pads(ch, 62, 66), 0.6, 0, 0.4)
    s.sf(60, m, 0.4, -0.2, 0.4)
    return s


SONGS = {f.__name__.strip('_'): f for f in (menu, jan, feb, mar, apr, may, jun, jul, aug, sep, oct_, nov, wunder, demo, market, star, santa, results, win, lose)}


def make(name):
    return name, SONGS[name]().finish()


if __name__ == '__main__':
    names = sys.argv[1:] or list(SONGS)
    path = os.path.join(OUT, 'music.json')
    info = json.load(open(path)) if os.path.exists(path) else {}
    with Pool(4) as pool:
        for name, d in pool.imap_unordered(make, names):
            info[name] = d
            print(name, d, flush=True)
    json.dump({k: info[k] for k in SONGS if k in info}, open(path, 'w'), separators=(',', ':'))
