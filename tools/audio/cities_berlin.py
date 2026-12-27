"""Berlin's songs and places.

    python3 tools/audio/cities_berlin.py [name ...]
"""
from music import *
from cities import run

ODE = tune('''F#4:1 F#4 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 | F#4:1.5 E4:.5 E4:2 |
              F#4:1 F#4 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 | E4:1.5 D4:.5 D4:2 |
              E4:1 E4 F#4 D4 | E4 F#4:.5 G4 F#4:1 D4 | E4 F#4:.5 G4 F#4:1 E4 | D4 E4 A3 F#4:2 |
              F#4:1 G4 A4 | A4 G4 F#4 E4 | D4 D4 E4 F#4 | E4:1.5 D4:.5 D4:2''')
CH_ODE = 'D | A7 | D | A | D | A7 | D | A7 D | A D | A D | A F#7/A# | Bm E7 A7 D | D | A7 | D | A7 D'
between = lambda notes, a, b: [q for q in notes if a <= q[0] < b]


def new(name, *a, **k):
    return Song('berlin-' + name, *a, **k)


def kino():
    """The red carpet at Potsdamer Platz: a dance band of the 1920s."""
    s = new('kino', 184, 24, hall={'sec': 1.3, 'bright': 7000}, swing=0.75)
    a = tune('''A4:.5 C5 F5:1.5 E5:.5 D5:1 | F#5:1.5 A5:.5 F#5:1 D5 | B4:.5 D5 G5:1.5 F5:.5 D5:1 | E5:3 C5:1 |
                A4:.5 C5 F5:1.5 E5:.5 D5:1 | F#5:1 A5 D6:2 | D6:.5 B5 G5:1 E5:.5 G5 C5:1 | F5:3 r:1 |''')
    b = a[:16] + tune('C6:1.5 A5:.5 F5:1 A5 | C6:1 A5 F#5:2 | G5:.5 A5 B5 G5 E5:1 C5 | F5:3 r:1', 16)
    c = tune('''D5:1 F5 Bb5:2 | Db5:1 F5 Bb5:2 | A5:1.5 F5:.5 C5:1 F5 | F#5:1 A5 C6:2 |
                B5:1.5 G5:.5 D5:1 F5 | G5:1 B5 D6:2 | C6:1 Bb5 G5 E5 | C5:.5 D5 E5 F5 G5 A5 Bb5 B5''', 64)
    v = 'F | D7 | G7 | C7 | F | D7 | G7 C7 | F |'
    ch = chords(v + v + 'Bb | Bbm | F | D7 | G7 | G7 | C7 | C7')
    b = shift([q for q in b if q[0] < 32], 32)
    s.real('clarinet', a + shift(c, 0, 0, 0.8), 0.7, -0.25, 0.22, tied=True)
    s.real('violins', shift(a, 0, 0, 0.8) + b, 0.55, -0.4, 0.25, lead=0.06)
    s.real('trumpet', shift(b, 0, -12, 0.85) + shift(c, 0, 0, 1.05), 0.7, 0.2, 0.2, tied=True)
    s.real('clarinet', arp(between(ch, 32, 64), 0.5, 65, 88, 74, 'updown'), 0.32, 0.4, 0.25)
    s.real('trombone', tune('C4:4 | C4 | B3 | Bb3 | A3 | A3 | B3:2 Bb3 | A3:4 |' * 2 + 'D4:4 | Db4 | C4 | C4 | B3 | D4 | C4 | Bb3', 0, 84), 0.42, 0.35, 0.25, tied=True)
    s.sf(105, comp(ch, [(i, 0.35, (1, 0.8, 0.95, 0.8)[i]) for i in range(4)], 62, 92), 0.4, 0.45, 0.08)
    s.real('piano', OCT(comp(ch, [(0, 0.4, 1), (1.5, 0.5, 0.9), (3, 0.3, 0.6)], 60, 88)), 0.42, -0.1, 0.12)
    s.real('tuba', bassline(ch, [(0, 0.85, 0, 1), (2, 0.85, 7, 0.9)], 31), 0.55, 0, 0.1)
    s.real('celliPizz', bassline(ch, [(0, 0.9, 0, 1), (1, 0.6, 0, 0.6), (2, 0.9, 7, 0.9), (3, 0.6, 7, 0.6)], 36), 0.4, 0.1, 0.08)
    s.drums({'kick': 'x.......x.......', 'snare': ('o.oxo.oxo.oxoxox', 0.5), 'hat': ('....x.......x...', 0.5)}, 0.42, wet=0.12)
    s.drums({'crash': 'x' + '.' * 63}, 0.16, wet=0.2)
    s.drums({'ride': 'x.x.x.xxx.x.x.xx', 'snare': ('....X..x....X.xx', 0.8), 'tomhi': ('.' * 58 + 'xx....', 0.8), 'tomlow': ('.' * 60 + 'xxxx', 0.8), 'crash': ('X' + '.' * 31, 0.6)}, 0.75, 'hot')
    s.real('trumpet', OCT(comp(ch, [(0, 0.35, 1), (1.5, 0.6, 0.95)], 67, 114, 3), 0), 0.6, 0.2, 0.2, 'hot')
    s.real('trombone', comp(ch, [(0, 0.35, 1), (1.5, 0.6, 0.95)], 55, 110, 3), 0.5, -0.2, 0.2, 'hot')
    return s


def kirsche():
    """Under the cherry trees: the main theme, slowly, on a piano with strings."""
    s = new('kirsche', 92, 12, hall={'sec': 2.8}, lufs=-18.5)
    a = tune(THEME_A, tr=5)
    end = tune('B5:2 A5:1 F#5 | A5:1.5 F#5:.5 C#5:2 | G5:1 F#5 E5 B4 | D5:2 C#5', 32, tr=5)
    ch = move(chords('Dadd9 | Bm7 | Gmaj7 | Asus4 A | Dadd9 | F#m7 | G6 A | D | Gmaj7 | F#m7 | Em7 | Asus4 A'), 5)
    s.real('piano', a + shift(end, 0, -12, 0.8), 0.8, 0, 0.3)
    s.real('piano', arp(ch, 0.5, 50, 72, 52, 'updown'), 0.42, -0.15, 0.3)
    s.real('flute', end, 0.45, 0.25, 0.4, tied=True)
    s.real('celli', tune('F#3:4 | D4 | B3 | D4:2 C#4 | A3:4 | C#4 | B3:2 C#4 | D4:4 | B3 | C#4 | B3 | E4:2 C#4', 0, 78, 5), 0.42, 0.3, 0.4, tied=True)
    s.real('strings', pads(ch, 66, 52, 3), 0.4, -0.1, 0.45)
    s.real('harp', arp(ch, 1, 64, 88, 58, 'up'), 0.32, 0.4, 0.45)
    s.real('basses', bassline(ch, [(0, 3.8, 0, 0.7)], 28), 0.28, 0, 0.25)
    s.real('glockenspiel', [(b, 1, m, 48) for b, _, m, _ in tune('A6:4 | F#6 | D6 | E6 | A6 | F#6 | B6 | D6 | B6 | C#6 | G6 | A6', tr=5)], 0.09, 0.45, 0.6)
    return s


def may():
    """Carnival of Cultures: brass and a street full of drums."""
    s = new('may', 132, 16, hall={'sec': 1.2, 'bright': 8500})
    m = tune('''F#5:.5 F#5 r F#5 r E5 D5 E5 | F#5:1.5 D5:.5 A4:2 | G5:.5 G5 r G5 r F#5 E5 F#5 | E5:1.5 C#5:.5 A4:2 |
                D5:.5 D5 r F#5 r E5 D5 F#5 | B5:1.5 G5:.5 D5:2 | G5:.5 F#5 E5 G5 r F#5 E5 C#5 | D5:3 r:1''', tr=2)
    n = tune('''B5:1 B5:.5 A5 G5:1 D5 | A5:1 A5:.5 G5 E5:1 C#5 | A5:.5 F#5 r C#5 r F#5 A5 F#5 | B5:2 F#5 |
                B5:1 B5:.5 A5 G5:1 B5 | C#6:1 A5:.5 G5 E5:2 | F#5:.5 A5 r D6 r A5 F#5 A5 | E5:3 r:1''', 32, tr=2)
    ch = move(chords('D | D | G | A7 | Bm | G | Em A7 | D | G | A7 | F#m | Bm | G | A7 | D | A7'), 2)
    s.real('trumpet', m + n, 0.75, 0.15, 0.16, tied=False)
    s.real('trombone', shift(m, 0, -12) + shift(n, 0, -12, 0.9), 0.5, -0.25, 0.16, tied=False)
    s.real('flute', shift(n, 0, 12, 0.9), 0.35, 0.35, 0.2)
    s.real('marimba', arp(ch, 0.5, 64, 83, 84, 'skip'), 0.4, -0.4, 0.15)
    s.sf(24, comp(ch, [(0, 0.3, 0.9), (0.75, 0.25, 0.7), (1.5, 0.4, 1), (2.5, 0.3, 0.8), (3.25, 0.4, 0.95)], 62, 88), 0.5, 0.35, 0.1)
    s.sf(33, bassline(ch, [(0, 0.8, 0, 1), (1.5, 0.4, 7, 0.85), (2, 0.8, 7, 1), (3.5, 0.4, 0, 0.85)], 28), 0.65, 0, 0.03)
    s.drums({'tomlow': 'o.......X.....x.', 'bassdrum': ('x.......X.......', 0.9)}, 0.6, wet=0.15)  # the big drums answer each other
    s.drums({'snare': 'xooxooxoxooxoxoo'}, 0.3, wet=0.12)
    s.drums({'tomhi': '..x...x.x..x..x.'}, 0.2, wet=0.12)
    s.kit(0, {54: 'xoXoxoXoxoXoxoXo', 67: 'x..x..x...x.x...', 68: '..x...x.x..x....', 70: 'xoxoxoxoxoxoxoxo', 62: '..x..x....x..x..', 64: 'x.....x.x.......'}, 0.45, wet=0.12)
    s.real('trumpet', OCT(comp(ch, [(0.5, 0.25, 0.9), (1.5, 0.25, 1), (3, 0.5, 1)], 70, 112, 3), 0), 0.5, 0.3, 0.18, 'hot')
    s.drums({'kick': 'x...x...x...x...', 'snare': ('x.xx.xx.x.xx.xXX', 0.8), 'crash': ('X' + '.' * 63, 0.6), 'tommid': ('..x..x....x.x...', 0.8)}, 0.7, 'hot')
    s.kit(0, {63: 'x.xx.xx.x.xx.xx.', 65: '..x..x.x..x..x.x', 72: 'x..x..x.........' + '.' * 48}, 0.45, 'hot', wet=0.12)
    return s


def acid(m, sec):
    """A bass line machine: one saw through a filter that sings."""
    e = env(sec, 0.003, 0.2, 0.55, 0.05)
    t = np.arange(len(e)) / SR
    x = svf(saw(hz(m), len(e) / SR), 260 + 2300 * np.exp(-t / 0.09), 5.5)
    return np.tanh(x * 1.5) * e * 0.5


def nacht():
    """Down in the station and out into the long night: techno, the way the city's clubs like it."""
    s = new('nacht', 130, 16, hall={'sec': 2.4, 'bright': 5200})
    s.depth = 0.62
    ch = chords('Am9 | Am9 | Fmaj7 | G6 | Am9 | Am9 | Dm9 | Em7 |' * 2)
    line = tune('A2:.25 A2 A3 A2 C3 A2 G2 A2 A2 E3 A2 D3 A2 A2 C3 G2 |' * 16, vel=96)
    line = [(b, d, m, v if i % 16 in (0, 2, 4, 9, 11, 14) else 58) for i, (b, d, m, v) in enumerate(line)]
    s.play(acid, line, 0.42, -0.1, 0.08, duck=True)
    s.play(RUB, [(b + o, 0.22, 33, g) for b in range(64) for o, g in ((0.25, 60), (0.5, 100), (0.75, 72))], 0.72, 0, 0.02, duck=True)  # the rumble after each kick
    dub = lambda m, sec: supersaw(m, 0.09, 5, 0.12, 0.002, 0.16, 0.12, 0.25, (350, 2600), 0.1, 1.1)
    s.play(dub, comp(ch, [(0.75, 0.2, 1), (2.5, 0.2, 0.75), (3.75, 0.2, 0.6)], 64), 0.45, 0.15, 0.6, duck=True)
    s.play(SAWS, pads(ch, 60, 74), 0.34, 0, 0.45, duck=True)
    s.real('strings', pads(between(ch, 32, 64), 69, 62), 0.3, 0, 0.5, duck=True)
    mel = [(b, d, 67 if m == 68 else m, v) for b, d, m, v in tune(THEME_M, 32)]
    s.play(PLUCK, mel + shift(mel, 0.75, 0, 0.55) + shift(mel, 1.5, 0, 0.3), 0.4, 0.25, 0.4, duck=True)
    s.hit(kick(44, 175, 0.34, 0.5, 2.6), 'x...x...x...x...', 0.72, kick=True)
    s.hit([hat(0.11, i) for i in range(4)], '..x...x...x...x.', 0.24, 0.1)
    s.hit([hat(0.025, i) for i in range(5)], 'o.oxo.oxo.oxo.ox', 0.12, -0.3)
    s.hit([clap(i) for i in range(4)], '....x.......x...', 0.34, 0, 0.3)
    s.hit([shaker(0.04, i) for i in range(5)], 'oxoxoxoxoxoxoxox', 0.1, 0.4)
    s.add(sweep(4 * 60 / 130 * 2), 24, 0.18)
    s.add(sweep(4 * 60 / 130 * 2), 56, 0.24)
    s.add(crash(1.8), 0, 0.26, -0.2, 0.3)
    s.add(crash(1.8, 1), 32, 0.26, 0.2, 0.3)
    s.play(acid, shift(line, 0, 12), 0.45, 0.35, 0.15, 'hot')
    s.hit([hat(0.2, i) for i in range(3)], '..X...X...X...X.', 0.28, 0, stem='hot')
    s.hit([snare(200, 0.14, key=i) for i in range(3)], '....x..o....x.oo', 0.35, wet=0.15, stem='hot')
    s.play(STAB, OCT(comp(ch, [(0, 0.3, 1), (0.75, 0.2, 0.9), (1.5, 0.3, 1), (3, 0.3, 0.9)], 66)), 0.5, 0, 0.3, 'hot')
    return s


def jul():
    """Classic Open Air on the Gendarmenmarkt: the Ode to Joy (Beethoven, 1824), growing from the low strings to the whole orchestra."""
    s = new('jul', 132, 16, hall={'sec': 2.6, 'bright': 6500}, lufs=-15.8, hot=-18.5)
    ch = chords(CH_ODE)
    part = lambda a, b: between(ODE, a, b)
    late, full = between(ch, 16, 64), between(ch, 47, 64)
    s.real('celli', shift(part(0, 32), 0, -12, 0.95), 0.62, 0.3, 0.35, tied=False, lead=0.08)
    s.real('violas', shift(part(0, 47), 0, 0, 0.8), 0.42, 0.1, 0.35, lead=0.08)
    s.real('violins', shift(part(16, 47), 0, 12, 0.85) + shift(part(47, 64), 0, 12, 1.05), 0.8, -0.35, 0.32, lead=0.08)
    s.real('trumpet', shift(part(32, 47), 0, 0, 0.75) + shift(part(47, 64), 0, 12, 1.0), 0.6, 0.2, 0.32, tied=False)
    s.real('horn', tune('r:4 | r | r | r | A4:4 | G4 | F#4:2 A4 | G4 F#4 | A4:4 | A4 | A4:2 A#4 | B4:1 G#4 G4 A4 | A4:4 | G4 | F#4:2 A4 | G4 F#4', 0, 88, -12), 0.55, -0.25, 0.4, tied=True)
    s.real('trombone', pads(full, 54, 96, 3, 0.9) + pads(between(ch, 32, 47), 54, 70, 3, 0.9), 0.42, 0.3, 0.3)
    s.real('tuba', bassline(late, [(0, 1.6, 0, 0.9), (2, 1.6, 0, 0.8)], 33), 0.35, 0.3, 0.2)
    s.real('basses', bassline(ch, [(0, 0.9, 0, 1), (1, 0.9, 0, 0.7), (2, 0.9, 0, 0.9), (3, 0.9, 0, 0.7)], 28), 0.45, 0.4, 0.2, lead=0.06)
    s.real('spiccato', comp(late, [(i * 0.5, 0.2, 1 if i % 2 == 0 else 0.7) for i in range(8)], 57, 88, 3), 0.42, 0.25, 0.2, human=0.005)
    s.real('bassoon', tune('D3:1 F#3 E3 D3 | C#3 E3 G3 A3 | B3 A3 G3 F#3 | A3:2 A2 |' * 2, 0, 78), 0.28, 0.15, 0.3)
    s.real('flute', shift(part(16, 32), 0, 24, 0.75) + shift(part(47, 64), 0, 24, 0.9), 0.34, 0.1, 0.35)
    s.real('oboe', shift(part(32, 47), 0, 12, 0.9), 0.32, -0.05, 0.35, tied=False)
    s.real('clarinet', arp(late, 0.5, 60, 79, 66, 'updown'), 0.22, 0.2, 0.3)
    s.real('harp', arp(between(ch, 16, 32), 0.5, 57, 86, 62, 'updown'), 0.26, -0.4, 0.4)
    s.real('timpani', bassline(full, [(0, 1.4, 0, 1), (2, 0.5, 0, 0.7), (3, 0.9, 0, 0.85)], 40) + [(44 + i * 0.125, 0.3, 45, 46 + 2.4 * i) for i in range(24)], 0.42, 0, 0.35)
    s.drums({'cymbal': '.' * 188 + 'X' + '.' * 67, 'bassdrum': ('.' * 188 + 'X...x.......x...x.......x...x.......x...x.......x...x.......x.......', 0.7)}, 0.4, wet=0.3)
    s.real('timpani', bassline(ch, [(0, 0.9, 0, 1), (1.5, 0.4, 0, 0.8), (2, 0.9, 0, 0.9), (3.5, 0.4, 0, 0.8)], 40), 0.5, 0, 0.3, 'hot')
    s.drums({'snare': 'x..xx.x.x..xxxxx', 'crash': ('X' + '.' * 63, 0.7), 'bassdrum': ('X.......x...x...', 0.9)}, 0.5, 'hot', wet=0.25)
    s.real('trumpet', comp(ch, [(0, 0.4, 1), (1.5, 0.3, 0.8), (2, 0.6, 0.95)], 69, 112, 3), 0.5, 0.15, 0.3, 'hot')
    s.real('violins', arp(ch, 0.25, 74, 88, 88, 'updown'), 0.4, -0.3, 0.3, 'hot', lead=0.04)
    return s


def linden():
    """Unter den Linden in lights: a waltz of our own, as an operetta orchestra of 1900 would play it."""
    s = new('linden', 168, 32, 3, hall={'sec': 2.2, 'bright': 7000})
    a = tune('''F#5:2 E5:1 | D5:2 A4:1 | B4:1 D5 F#5 | A5:3 | G5:2 F#5:1 | E5:2 B4:1 | C#5:1 E5 G5 | B5:3 |
                A5:2 G#5:1 | A5:2 F#5:1 | D5:1 F#5 A5 | D6:3 | C#6:1 B5 A5 | G5 F#5 E5 | D5:3 | r:3''', tr=5)
    b = tune('''B5:3 | A5:1 G5 D5 | G5:3 | F#5:1 E5 D5 | E5:2 D#5:1 | E5:1 G5 B5 | A5:3 | A5:3 |
                B5:3 | C6:1 B5 G5 | A5:2 F#5:1 | D5:3 | G5:1 F#5 E5 | C#5 D5 E5 | F#5:3 | E5:1 F5 E5''', 48, tr=-7)
    ch = move(chords('''D | D | Bm | D | Em | Em | A7 | A7 | D | D | D | Bm | A7 | A7 | D | D |
                        G | G | Em | D | E7 | E7 | A7 | A7 | G | C | D | Bm | Em | A7 | D | A7''', 3), 5)
    one, two = between(ch, 0, 48), between(ch, 48, 96)
    s.real('violins', a + shift(b, 0, 12, 0.95), 0.85, -0.3, 0.32, tied=True, lead=0.08)
    s.real('clarinet', shift(a, 0, -12, 0.85), 0.42, 0.2, 0.3, tied=True)
    s.real('horn', shift(b, 0, -12), 0.55, 0.15, 0.4, tied=True)
    s.real('trumpet', b, 0.35, 0.25, 0.35, tied=True)
    s.real('flute', tune('r:3 | r | r | D6:1 E6 F#6 | r:3 | r | r | G6:1 F#6 E6 | r:3 | r | r | F#6:1 E6 D6 | r:3 | r | F#5:1 A5 D6 | F#6:3', 0, 78, 5) + arp(two, 0.5, 74, 91, 60, 'updown'), 0.3, 0.35, 0.35)
    s.real('glockenspiel', shift(a, 0, 12, 0.8), 0.14, 0.4, 0.4)
    s.real('plucked', comp(ch, [(1, 0.5, 0.95), (2, 0.5, 0.8)], 64, 88, 3, bar=3), 0.5, 0.1, 0.25)
    s.real('violas', comp(ch, [(1, 0.5, 0.8), (2, 0.5, 0.7)], 60, 74, 3, bar=3), 0.32, 0.3, 0.25, lead=0.05)
    s.real('harp', arp(ch, 0.5, 50, 81, 58, 'up'), 0.26, -0.4, 0.35)
    s.real('celliPizz', bassline(ch, [(0, 0.9, 0, 1)], 36, bar=3), 0.45, 0.2, 0.15)
    s.real('basses', bassline(ch, [(0, 1.6, 0, 0.9)], 28, bar=3), 0.35, 0.3, 0.15, lead=0.05)
    s.real('strings', pads(two, 62, 60, 3), 0.3, 0, 0.4)
    s.drums({'triangle': '....x...o...'}, 0.05, wet=0.3)
    s.drums({'bassdrum': 'x...........', 'snare': ('....o...o...', 0.4)}, 0.16, wet=0.2)
    s.drums({'cymbal': 'X' + '.' * 191}, 0.22, wet=0.3)
    return s


def nov():
    """The bridge on 9 November: the Ode to Joy again, only a piano, a cello and a horn."""
    s = new('nov', 104, 16, hall={'sec': 3.2, 'bright': 5500}, lufs=-19)
    ode, ch = shift(ODE, 0, -2), move(chords('Dadd9 | A7/C# | Bm7 | Asus4 A | Dadd9 | A7/C# | Bm7 | G6 A | Asus4 D | A7 D | A7 F#7/A# | Bm E7 A7 D | Dadd9 | A7/C# | Bm7 | G6 A'), -2)
    s.real('piano', shift(between(ode, 0, 32), 0, 12) + shift(between(ode, 47, 64), 0, 12, 0.85), 0.75, 0, 0.35)
    s.real('piano', arp(ch, 0.5, 45, 67, 48, 'updown'), 0.4, -0.1, 0.35)
    s.real('celli', shift(between(ode, 32, 47), 0, 0, 0.95), 0.6, 0.2, 0.45, tied=False)
    s.real('horn', shift(between(ode, 47, 64), 0, 0, 0.6), 0.35, -0.25, 0.5, tied=False)
    s.real('strings', pads(ch, 60, 50, 3), 0.42, 0, 0.5)
    s.real('basses', bassline(ch, [(0, 3.8, 0, 0.7)], 28), 0.25, 0.2, 0.25)
    s.real('harp', [(b, 2, m, 50) for b, _, m, _ in tune('D6:4 | C#6 | B5 | A5 |' * 4, tr=-2)], 0.2, 0.4, 0.6)
    return s


def tanne():
    """Christmas market and finish: O Tannenbaum (traditional, in Zarnack's school songs of 1820), first as a wind band, then everyone."""
    s = new('tanne', 132, 24, 3, hall={'sec': 2.3, 'bright': 7000}, lufs=-15.5, hot=-18)
    a = 'D4:1 | G4:.75 G4:.25 G4:1 A4 | B4:.75 B4:.25 B4:1.5 G4:.5 | A4:.5 B4 C5:1 F#4 | A4 G4 '
    mel = tune(a + 'r:.5 B4:.5 | D5 B4 E5:1.5 D5:.5 | D5:.75 C5:.25 C5:1.5 C5:.5 | C5 A4 D5:1.5 C5:.5 | C5:.75 B4:.25 B4:1 ' + a + 'r:1', -1)
    two = shift(mel, 36)
    ch = chords('G | Em | Am D7 | G | G C | Am | D7 | G | G | Em | Am D7 | G |' * 2, 3)
    ones, twos = between(ch, 0, 36), between(ch, 36, 72)
    s.real('horn', mel, 0.62, -0.2, 0.35, tied=False)
    s.real('clarinet', shift(mel, 0, 12, 0.8), 0.4, 0.2, 0.3, tied=False)
    s.real('violins', shift(two, 0, 12), 0.85, -0.35, 0.3, lead=0.08)
    s.real('trumpet', shift(two, 0, 12, 0.95), 0.55, 0.2, 0.3, tied=False)
    s.real('trombone', pads(ones, 55, 66, 3, 0.95) + pads(twos, 55, 86, 3, 0.9), 0.42, 0.3, 0.3)
    s.real('tuba', bassline(ch, [(0, 1.4, 0, 1), (2, 0.8, 7, 0.75)], 31, bar=3), 0.42, 0.3, 0.2)
    s.real('spiccato', comp(twos, [(i * 0.5, 0.2, 1 if i % 2 == 0 else 0.7) for i in range(6)], 57, 92, 3, bar=3), 0.45, 0.3, 0.2, human=0.005)
    s.real('plucked', comp(ones, [(1, 0.4, 0.95), (2, 0.4, 0.8)], 64, 86, 3, bar=3), 0.4, 0.1, 0.3)
    s.real('basses', bassline(ch, [(0, 1.8, 0, 1), (2, 0.8, 0, 0.7)], 28, bar=3), 0.4, 0.35, 0.18, lead=0.06)
    s.real('flute', tune('r:3 | B5:.5 C6 D6 E6 F#6 G6 | r:3 | G6:.5 F#6 E6 D6 C6 B5 | r:3 | A5:.5 B5 C6 D6 E6 F#6 | r:3 | D6:.5 E6 F#6 G6 A6 B6 | r:3 | B5:.5 C6 D6 E6 F#6 G6 | r:3 | B5:.5 D6 G6 D6 B5 D6', 36, 78) + arp(ones, 1, 79, 95, 50, 'updown'), 0.3, 0.1, 0.35)
    s.real('glockenspiel', shift(mel, 0, 24, 0.7) + shift(two, 0, 24, 0.85), 0.18, 0.4, 0.4)
    s.sf(14, tune('G4:6 | D5 | G4 | A4 | G4 | D5', 36, 96), 0.2, 0.45, 0.5)
    s.real('timpani', bassline(twos, [(0, 1.4, 0, 1), (2, 0.8, 0, 0.7)], 40, bar=3) + [(33 + i * 0.125, 0.3, 50, 48 + 2.4 * i) for i in range(24)], 0.4, 0.05, 0.35)
    s.drums({'cymbal': '.' * 144 + 'X' + '.' * 143, 'bassdrum': ('.' * 144 + 'X.......x...' * 12, 0.7)}, 0.35, wet=0.3)
    s.drums({'triangle': 'x.......x...'}, 0.05, wet=0.3)
    s.kit(48, {83: 'x...o.o.x.o.'}, 0.16, wet=0.25)
    s.drums({'snare': 'X..xx.x.xxxx', 'kick': ('X.....x.x...', 0.9), 'crash': ('X' + '.' * 47, 0.7), 'hat': ('x.o.x.o.x.o.', 0.35)}, 0.65, 'hot', wet=0.15)
    s.real('brass', comp(ch, [(0, 0.5, 1), (1.5, 0.3, 0.85), (2, 0.6, 0.95)], 64, 112, 3, bar=3), 0.6, 0, 0.3, 'hot')
    s.real('violins', arp(ch, 0.25, 74, 90, 88, 'updown'), 0.4, -0.3, 0.3, 'hot', lead=0.04)
    return s


SONGS = {f.__name__: f for f in (kino, kirsche, may, nacht, jul, linden, nov, tanne)}
TAPES = {
    'alex': ('543817_6667441', '6b5973691405e72f8633bd85c4d28aa47d5b21fa4619ccbaf4828a62109a148a'),
    'u7': ('658655_4640877', 'fd74de5b8ba73e057d1b9c107804a659069e6e4816da8e460e15cce949bea1d5'),
    'tuning': ('202786_3739892', 'b1bf72da5b1f6082a75c75522b1e07d6a653693273d1b5166d1b88167ba00cb3'),
    'meadow': ('639459_2061858', '487d80453e75619c5ec34fc450f92ef167f4fd1803a0b50729d69e055c77949a'),
}
BEDS = {  # as in ambience.py
    'tram': (24, -23, ('alex', 48, 0, 0.6)),
    'ubahn': (24, -22, ('u7', 22, 0, 0.6)),
    'klassik': (24, -26, ('foyer', 14, 0, 0.8), ('tuning', 24, -5, 0.8)),
    'feld': (24, -25, ('meadow', 92, 0, 0.6)),
}

if __name__ == '__main__':
    run('berlin', SONGS, BEDS, TAPES)
