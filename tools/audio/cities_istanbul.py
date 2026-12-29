"""The songs and places of Istanbul.

    python3 tools/audio/cities_istanbul.py [name ...]
"""
from south import *
from cities import run


def new(name, *a, **k):
    return Band('istanbul-' + name, *a, **k)


def runs(scale, spec, step=0.25, vel=66):
    """Answers of the kanun between two phrases: spec = [(beat, first note, how many steps of the scale up or down)]."""
    out = []
    for at, first, n in spec:
        q = (at, step, pitch(first), vel)
        for i in range(abs(n) + 1):
            out.append((at + i * step, step * 1.4, q[2], vel * (0.8 + 0.3 * np.sin(np.pi * (i + 1) / (abs(n) + 2)))))
            q = along([q], scale, 1 if n > 0 else -1, 1)[0]
    return out


ELEKTRO = (pb.HighpassFilter(170), pb.Distortion(16), pb.LowpassFilter(4800), pb.PeakFilter(1300, 3, 0.8), pb.Phaser(0.35, 0.35, 900, 0.1, 0.25))  # the electric saz of the seventies


def carsi():
    """Through the covered bazaar: a karşılama in nine, two and two and two and three, for clarinet, kanun and darbuka."""
    s = new('carsi', 132, 16, 4.5, hall={'sec': 1.1, 'bright': 8000})
    k = 'D Eb F# G A Bb C'
    a = line('''A4:1 Bb4:.5 A4 G4:1 F#4:1 G4:.5 | A4:1 D5 C5:.5 Bb4 A4:1.5 | Bb4:.5 C5 Bb4 A4 G4:1 F#4:.5 G4 A4 | G4:.5 F#4 Eb4 F#4 D4:2.5 |
                A4:1 Bb4:.5 A4 D5:1 Eb5:.5 D5 C5 | D5:1 C5:.5 Bb4 C5:1 Bb4:.5 A4 G4 | Bb4:.5 A4 G4 A4 Bb4 G4 F#4 G4 Eb4 | F#4:1 Eb4:.5 F#4 D4:2.5''', 4.5, vel=96)
    b = line('''D5:1 D5:.5 Eb5 F#5:1 G5:.5 F#5 Eb5 | F#5:1 Eb5:.5 D5 C5:1 D5:1.5 | G5:1 F5:.5 Eb5 D5:1 C5:.5 Bb4 C5 | D5:3 r:.5 A4 Bb4 |
                C5:1 D5:.5 Eb5 D5:1 C5:.5 Bb4 A4 | Bb4:1 C5:.5 D5 C5:1 Bb4:.5 A4 G4 | A4:.5 Bb4 A4 G4 F#4 G4 A4 Bb4 C5 | A4:1 F#4:.5 Eb4 D4:2.5''', 4.5, 36, vel=98)
    ch = chords('D | D | Gm | D | D | Gm | Cm | D | D | D | Gm | D | Cm | Gm | D | D', 4.5)
    s.sing('clarinet', graces(a, k, 0.9, 2) + graces(b, k, 0.9, 3), 0.8, 0.1, 0.2, vib=0.22, slide=0.07)
    s.pluck('kanun', tremolo(shift(a[len(between(a, 0, 18)):] + b, 0, 0, 0.9), 0.25, 1.4), 0.6, -0.35, 0.16, detune=4)
    s.pluck('kanun', roll(between(ch, 0, 18), 0.05, 51, 75, 78, 6) + runs(k, [(16, 'D5', 7), (52, 'A5', -5), (70, 'F#4', 7)]), 0.42, -0.4, 0.18, detune=4)
    s.real('violins', shift(b, 0, 0, 0.9), 0.5, -0.2, 0.25, lead=0.06)
    s.real('celli', shift(b, 0, -12, 0.85), 0.34, 0.3, 0.22, lead=0.06)
    s.pluck('bouzouki', comp(ch, [(0, 0.45, 1), (0.5, 0.2, 0.6), (1, 0.45, 0.8), (2, 0.45, 0.95), (2.5, 0.2, 0.6), (3, 0.45, 0.85), (3.5, 0.2, 0.6), (4, 0.4, 0.75)], 57, 84, 2, bar=4.5), 0.4, 0.45, 0.1)
    s.real('celliPizz', bassline(ch, [(0, 1, 0, 1), (2, 0.9, 7, 0.85), (3, 0.9, 0, 0.8), (4, 0.4, 7, 0.7)], 36, bar=4.5), 0.6, 0, 0.08)
    s.sf(32, bassline(ch, [(0, 1.6, 0, 1), (2, 0.9, 7, 0.85), (3, 1.2, 0, 0.9)], 28, bar=4.5), 0.5, 0, 0.04)
    s.drums({'dum': 'X.......x.........X.....x.x.........', 'tek': '....X.......X...x.....X.....X...x.x.', 'ka': ('..o..oo...oo..o..o..o..oo..o..oo...o', 0.55)}, 0.62, wet=0.12)
    s.drums({'shake': ('o.x.o.x.o.x.o.x.x.', 0.7), 'zil': ('X...........o.....', 0.3)}, 0.16, wet=0.16)
    s.drums({'frame': 'X.......x.........'}, 0.3, wet=0.15)
    s.drums({'kick': 'X.......X.........', 'claps': ('....X.......X...x.', 0.9), 'tek': ('x.xxX.xxx.xxX.xxX.', 0.5), 'tamb': ('x.x.x.x.x.x.x.x.x.', 0.35)}, 0.7, 'hot', 0.12)
    s.real('fiddleShort', arp(ch, 0.5, 74, 87, 92, 'updown'), 0.42, -0.3, 0.2, 'hot')
    s.pluck('bouzouki', arp(ch, 0.25, 57, 74, 88, 'skip'), 0.5, 0.3, 0.12, 'hot')
    return s


def aksam():
    """A calm evening over the Bosphorus: a reed flute, a kanun that answers it, and warm strings."""
    s = new('aksam', 72, 10, hall={'sec': 2.8, 'bright': 6000}, lufs=-18.5)
    s.breath, s.phrase = 0.07, 20
    k = 'G A Bb C D Eb F'
    ch = chords('Gm9 | Ebmaj7 | Cm9 | D7 | Gm9 | Bbmaj7 | Cm9 F7 | Bbmaj7 | Am7b5 | Dsus4 D7')
    a = line('''D5:1.5 Eb5:.5 D5 C5 Bb4:1 | G4:1.5 A4:.5 Bb4:2 | C5:1 D5:.5 Eb5 G5:1.5 F5:.5 | Eb5:.5 D5 C5 Eb5 D5:2 |
                D5:1 G5:1.5 F5:.5 Eb5 D5 | F5:1 D5:.5 C5 Bb4:2 | Eb5:1 D5:.5 C5 A4:1 C5 | D5:3 Bb4:1 | C5:1.5 Bb4:.5 A4:1 Eb5 | D5:1 C5:.5 Bb4 A4:1 F#4''', vel=84, deep=0.2)
    s.sing('ney', graces(a, k, 1.4, 2, 0.12), 1.05, 0.12, 0.42, vib=0.22, slide=0.09, air=0.10)
    s.pluck('kanun', roll(ch, 0.1, 53, 80, 60, 7) + runs(k, [(6.5, 'Bb5', -5), (22.5, 'Bb4', 5), (30, 'D6', -7)], vel=62) + runs('G A Bb C D Eb F#', [(14.25, 'D5', 5), (38, 'A5', -4)], vel=62), 0.42, -0.35, 0.35, detune=4)
    s.real('nylon', arp(ch, 0.5, 50, 72, 58, 'updown'), 0.34, 0.35, 0.25)
    s.real('strings', pads(ch, 62, 56, 3), 0.36, 0, 0.45)
    s.real('violins', shift(between(a, 16, 40), 0, 0, 0.7), 0.34, -0.3, 0.45, tied=True)
    s.real('celli', tune('Bb3:4 | G3 | Eb3:3 G3:1 | F#3:4 | Bb3 | A3:2 F3 | Eb3 F3 | F3:4 | G3:2 Eb3 | G3 F#3', 0, 74), 0.42, 0.3, 0.42, tied=True)
    s.real('piano', bassline(ch, [(0, 3.8, 0, 0.8), (2.5, 1.4, 7, 0.5)], 38), 0.32, 0.05, 0.35)
    s.real('basses', bassline(ch, [(0, 3.8, 0, 0.75)], 28), 0.34, 0.15, 0.25)
    s.drums({'frame': 'x.....o...o.....', 'shake': ('....o.......o.o.', 0.35)}, 0.18, wet=0.35)
    return s


def lale():
    """Tulips and spring sun: a light dance in ten, three and two and two and three."""
    s = new('lale', 150, 15, 5, hall={'sec': 1.3, 'bright': 8000})
    k = 'F G A Bb C D E'
    a = line('''C5:1 D5:.5 C5:1 A4 F4 A4:.5 | Bb4:1 C5:.5 D5:1 C5 Bb4:.5 A4 G4 | A4:1 Bb4:.5 C5:1 D5:.5 E5 F5:1.5 | E5:.5 D5 C5 D5:1 C5:2.5 |
                F5:1 E5:.5 D5:1 C5 D5 C5:.5 | Bb4:1 A4:.5 Bb4:1 D5 C5:.5 Bb4 A4 | G4:1 A4:.5 Bb4:1 C5 A4:.5 G4 E4 | F4:1.5 C5:.5 A4 F4:2.5''', 5, vel=94)
    b = line('''A5:1.5 G5:.5 F5 E5:1 F5:1.5 | G5:1 F5:.5 E5:1 D5 C5:1.5 | D5:1 E5:.5 F5:1 G5:.5 F5 D5 C5 Bb4 | C5:1.5 E5:.5 G5 C5:2.5 |
                A5:1 Bb5:.5 A5:1 G5:.5 F5 G5:1 F5:.5 | Eb5:1 D5:.5 C5:1 Bb4 A4:.5 Bb4 G4 | A4:1 G4:.5 E5:1 D5 C5:.5 Bb4 G4''', 5, 40, vel=94)
    ch = chords('F | Bb | F | C7 | Dm | Gm | C7 | F | Dm | Am | Bb | C | F | Eb | C7', 5)
    s.pluck('kanun', tremolo(a, 0.25, 1.4) + tremolo(shift(b, 0, 0, 0.7), 0.25, 1.4), 0.8, -0.15, 0.2, detune=4)
    s.real('flute', shift(between(a, 20, 40), 0, 12, 0.7), 0.3, 0.3, 0.28, lead=0.05)
    s.sing('clarinet', graces(b, k, 0.9, 3), 0.66, 0.2, 0.24, vib=0.16)
    s.real('violins', along(b, k, -2, 0.8), 0.36, -0.35, 0.28, lead=0.06)
    s.real('violinsPizz', arp(ch, 0.5, 60, 79, 74, 'updown'), 0.36, -0.45, 0.2)
    s.real('nylon', strum(ch, [(0, 0.5, 1, 'd'), (1, 0.4, 0.6, 'u'), (1.5, 0.5, 0.85, 'd'), (2.5, 0.5, 0.8, 'd'), (3.5, 0.5, 0.95, 'd'), (4.5, 0.4, 0.6, 'u')], 52, 74, 82, 4, bar=5), 0.46, 0.42, 0.14)
    s.real('celliPizz', bassline(ch, [(0, 1.4, 0, 1), (1.5, 0.9, 7, 0.8), (2.5, 0.9, 0, 0.75), (3.5, 1.3, 7, 0.85)], 36, bar=5), 0.62, 0.05, 0.1)
    s.real('basses', bassline(ch, [(0, 1.3, 0, 0.9), (3.5, 1.2, 0, 0.7)], 28, bar=5), 0.24, 0.05, 0.1, lead=0.05)
    s.real('horn', tune('r:5 | r | r | r | A3 | Bb3 | Bb3 | A3 | F4 | E4 | D4 | E4 | F4 | Eb4 | E4', 0, 70), 0.24, -0.2, 0.35, tied=True)
    s.drums({'dum': 'X.........x.....x...', 'tek': '......x.......x...o.', 'ka': ('..o.o...o...o...o..o', 0.5)}, 0.42, wet=0.16)
    s.drums({'shake': 'x.o.o.x.o.x.o.x.o.o.', 'triangle': ('x.............o.....', 0.5)}, 0.17, wet=0.2)
    return s


def kupa():
    """Cup night at the stadium: everybody sings, the brass answers, and thirty thousand hands keep time."""
    s = new('kupa', 132, 16, hall={'sec': 1.9, 'bright': 7500}, lufs=-15.8, hot=-18.5)
    k = 'C D Eb F G Ab Bb'
    a = line('''Eb5:1 C5 G4 C5 | D5:1.5 C5:.5 Bb4:2 | C5:1 Ab4 F5 Eb5 | D5:2 B4 | Eb5:1 C5 G4 C5 | D5:1.5 Eb5:.5 G5:2 | Ab5:1 G5:.5 F5 Eb5:1 D5 | C5:3 r:1''', vel=98)
    b = line('''Bb4:1 Eb5:1.5 F5:.5 G5:1 | F5:1 Eb5 Bb4:2 | C5:1 F5:1.5 G5:.5 Ab5:1 | G5:1 F5 D5:2 | Eb5:1 G5 Bb5:1.5 Ab5:.5 | G5:1 F5:.5 Eb5 C5:2 | D5:1 F5:.5 D5 G5:1 F5 | G5:1 F5:.5 D5 B4:1 G4''', at=32, vel=100)
    ch = chords('Cm | Gm | Fm | G | Cm | Gm | Fm G7 | Cm | Eb | Eb | Fm7 | Bb | Eb | Cm | Bb G7 | G7')
    s.real('horn', shift(a, 0, -12) + shift(b, 0, -12), 0.95, -0.2, 0.3, tied=False)
    s.real('trombone', shift(a, 0, -12, 0.9) + along(shift(b[:-9], 0, -12), k, -2) + shift(b[-9:], 0, -12), 0.6, 0.25, 0.26, tied=False)
    s.blow('trumpet', 'trumpetShort', between(a, 16, 32) + b, 0.8, 0.1, 0.22)
    s.blow('trumpet', 'trumpetShort', tune('r:4 | r:2 D5:.5 G5 Bb5:1 | r:4 | r:2 D5:.5 G5 B5:1', 0, 90) + along(b[:-9], k, -2, 0.75), 0.32, 0.35, 0.24)
    s.real('clarinet', shift(b, 0, 12, 0.8), 0.24, -0.35, 0.26, lead=0.05)
    s.real('tubaShort', bassline(ch, [(0, 0.5, 0, 1), (1.5, 0.5, 0, 0.8), (2, 0.5, 7, 0.95), (3, 0.5, 0, 0.8)], 31), 0.55, 0.05, 0.12)
    s.sf(33, bassline(ch, [(0, 1.3, 0, 1), (1.5, 0.4, 0, 0.8), (2, 0.9, 7, 0.95), (3, 0.4, 0, 0.8), (3.5, 0.4, 12, 0.7)], 28), 0.6, 0, 0.04)
    s.real('strings', pads(ch, 65, 66, 3), 0.24, 0, 0.35)
    s.drums({'bassdrum': 'X.....x.X...o...', 'frame': ('X.....x.X...o...', 0.6), 'fieldsnare': ('....x..o....x.xo' * 3 + '....x..o..x.xxxx', 0.6)}, 0.56, wet=0.2)
    s.drums({'claps': 'x...x...x.x.x...' + 'x.x.x.x.....x...'}, 0.3, wet=0.3)
    s.drums({'tamb': '..x...x...x...x.', 'clash': ('X' + '.' * 63, 0.6)}, 0.15, wet=0.25)
    s.drums({'kick': 'X...x...X...x.x.', 'snare': ('....X.......X..x', 0.95), 'claps': ('....x...x...x...', 0.6), 'open': ('..x...x...x...x.', 0.4), 'crash': ('X' + '.' * 63, 0.5), 'tomlow': ('.' * 56 + 'xx.xxxxx', 0.7)}, 0.78, 'hot', 0.16)
    s.real('brassShort', comp(ch, [(0, 0.4, 1), (0.75, 0.25, 0.85), (1.5, 0.3, 0.95), (3, 0.3, 0.9)], 65, 112, 3), 0.6, 0, 0.24, 'hot')
    s.real('violins', arp(ch, 0.25, 75, 90, 90, 'updown'), 0.36, -0.3, 0.3, 'hot', lead=0.04)
    return s


def yunus():
    """Dolphins in the strait, above the water and below: harp, kanun and flute in a long easy swell."""
    s = new('yunus', 96, 16, 3, hall={'sec': 3.6, 'bright': 5400}, lufs=-18.5)
    s.breath, s.phrase = 0.05, 12
    ch = chords('Dmaj7 | E/D | Dmaj7 | E/D | Bm9 | F#m7 | Gmaj7 | A | Dmaj7 | E/D | F#m7 | Bm7 | Gmaj7 | F#m7 | Em9 | Asus4 A', 3)
    a = line('''A5:1.5 F#5:1 E5:.5 | G#5:1.5 E5:1 B4:.5 | F#5:1 G#5:.5 A5:1 C#6:.5 | B5:3 | D6:1.5 C#6:1 B5:.5 | A5:1.5 C#5:1 E5:.5 | D5:1 F#5:.5 B5:1 A5:.5 | E5:2.5 r:.5''', 3, vel=82, deep=0.2)
    b = line('''F#5:1.5 A5:1 D6:.5 | E6:1.5 B5:1 G#5:.5 | A5:1 B5:.5 C#6:1 A5:.5 | F#5:2.5 E5:.5 | D5:1 G5:.5 B5:1 D6:.5 | C#6:1.5 A5:1 F#5:.5 | E5:1 F#5:.5 G5:1 B5:.5 | D5:1.5 C#5''', 3, 24, vel=84, deep=0.2)
    s.sing('flute', a, 0.8, 0.12, 0.45, vib=0.16)
    s.real('violins', b, 0.9, -0.3, 0.45, tied=True)
    s.real('clarinet', shift(b, 0, -12, 0.8), 0.24, 0.25, 0.42, tied=True)
    s.real('harp', arp(ch, 0.25, 50, 84, 60, 'updown'), 0.42, -0.3, 0.38)
    s.pluck('kanun', [q for q in arp(ch, 0.5, 74, 90, 54, 'skip') if s.g.uniform() < 0.7], 0.3, 0.45, 0.4, detune=4)
    s.real('strings', pads(ch, 61, 54, 3), 0.34, 0, 0.5)
    s.real('celli', tune('F#3:3 | G#3 | A3 | B3 | D4 | C#4 | B3 | C#4 | A3 | B3 | C#4 | D4 | B3 | A3 | G3 | A3:1.5 G3', 0, 74), 0.4, 0.3, 0.45, tied=True)
    s.real('basses', bassline(ch, [(0, 2.9, 0, 0.8)], 28, bar=3), 0.36, 0.15, 0.28)
    s.real('handchimes', [(b0, 2.5, m, 50) for b0, m in ((2.5, 81), (6, 80), (11, 83), (14, 78), (19.5, 81), (23, 85), (27, 83), (32, 81), (36.5, 86), (41, 83), (45.5, 81))], 0.17, 0.4, 0.6)
    s.real('horn', tune('r:3 | r | r | r | F#4 | E4 | D4 | E4 | F#4 | G#4 | A4 | F#4 | G4 | F#4 | G4 | E4', 0, 66), 0.26, -0.2, 0.5, tied=True)
    s.drums({'shake': 'o.....o...o.'}, 0.07, wet=0.4)
    return s


def jetler():
    """Up with the display team over the strait: running strings, field drums, and a tune with wide wings."""
    s = new('jetler', 126, 16, hall={'sec': 2.1, 'bright': 7200}, lufs=-15.8)
    ch = chords('Am | G | F | C | Dm | C | Em | E7 | C | F | Dm | C/G | F | Am | E7 | Am E7')
    a = line('''A4:2 E5 | D5:1.5 C5:.5 B4:1 C5 | A4:3 B4:1 | C5:1 D5 E5:2 | F5:2 C5:1 D5 | E5:1.5 D5:.5 C5:1 D5 | B4:3 C5:1 | B4:1 G#4 E4 B4''', vel=98)
    b = line('''E5:2 G5 | A5:1.5 G5:.5 F5:1 E5 | D5:2 F5:1 A5 | G5:3 E5:1 | F5:1.5 E5:.5 D5:1 C5 | E5:2 A5 | B5:1.5 A5:.5 G#5:1 B5 | C6:1 A5 G#5 B4''', at=32, vel=100)
    s.real('horn', shift(a + b, 0, -12), 1.0, -0.2, 0.34, tied=True)
    s.real('trombone', shift(a, 0, -12, 0.85), 0.32, 0.3, 0.3, tied=True)
    s.real('violins', shift(between(a, 16, 32), 0, 12, 0.8) + b, 0.95, -0.35, 0.32, tied=True)
    s.real('trumpet', shift(b, 0, 0, 0.85), 0.5, 0.15, 0.3, tied=False)
    s.real('spiccato', comp(ch, [(i * 0.25, 0.15, 1 if i in (0, 3, 6, 8, 11, 14) else 0.6) for i in range(16)], 55, 94, 2), 0.5, 0.3, 0.18, human=0.005)
    s.real('violinsShort', arp(ch, 0.25, 67, 84, 74, 'updown'), 0.36, -0.45, 0.22)
    s.pluck('kanun', arp(ch, 0.25, 69, 88, 70, 'skip'), 0.24, 0.5, 0.22, detune=4)
    s.real('strings', pads(ch, 62, 64, 3), 0.28, 0, 0.38)
    s.sf(33, bassline(ch, [(0, 1.4, 0, 1), (1.5, 0.45, 0, 0.8), (2, 1.4, 0, 0.9), (3.5, 0.45, 7, 0.8)], 28), 0.62, 0, 0.04)
    s.real('basses', bassline(ch, [(0, 1.9, 0, 1), (2, 1.9, 0, 0.85)], 28), 0.34, 0.15, 0.15)
    s.drums({'fieldsnare': 'X..xx.x.X..xx.xxX..xx.x.X.xxxoxx'}, 0.34, wet=0.2)
    s.drums({'bassdrum': 'X.....x.X.......', 'cymbal': ('X' + '.' * 127, 0.8)}, 0.4, wet=0.22)
    s.real('timpani', bassline(ch, [(0, 1, 0, 1), (3, 0.5, 0, 0.7), (3.5, 0.5, 0, 0.8)], 40), 0.34, 0, 0.3)
    s.drums({'kick': 'X..x..x.X..x..x.', 'snare': ('....X.......X..x', 1), 'hat': ('x.x.x.x.x.x.x.x.', 0.35), 'crash': ('X' + '.' * 31, 0.5), 'tomhi': ('.' * 56 + 'xx......', 0.8), 'tommid': ('.' * 58 + 'xx....', 0.8), 'tomlow': ('.' * 60 + 'xxxx', 0.8)}, 0.76, 'hot', 0.14)
    s.real('brassShort', comp(ch, [(0, 0.35, 1), (0.75, 0.25, 0.85), (1.5, 0.35, 1), (3, 0.3, 0.9)], 62, 112, 3), 0.6, 0, 0.24, 'hot')
    s.real('violins', arp(ch, 0.25, 76, 90, 92, 'updown'), 0.36, -0.3, 0.3, 'hot', lead=0.04)
    return s


def palamut():
    """The bonito are running: a harbour dance in seven with a Black Sea fiddle, and a song for the whole quay."""
    s = new('palamut', 168, 24, 3.5, hall={'sec': 1.1, 'bright': 8000})
    k = 'A B C D E F# G'
    a = line('''A4:.5 B4 C5 B4 A4 G4 A4 | C5:.5 D5 C5 B4 A4:1 G4:.5 | A4:.5 B4 C5 D5 E5 D5 C5 | B4:.5 C5 B4 G4 A4:1.5 |
                E5:.5 E5 D5 C5 D5 C5 B4 | C5:.5 C5 B4 A4 B4 A4 G4 | A4:.5 C5 B4 D5 C5 B4 G4 | A4:1 G4:.5 B4 A4:1.5''', 3.5, vel=98)
    b = line('''E5:2 D5:1.5 | C5:1 D5 E5:1.5 | G5:2 F5:1 E5:.5 | D5:3.5 | F5:2 E5:1.5 | D5:1 C5 B4:1.5 | C5:1 D5 B4:1.5 | A4:3.5''', 3.5, 28, vel=94)
    c = shift(a, 56)
    dance = 'Am | Am | C | G | C | F | G | Am |'
    ch = chords(dance + 'C | Am | C | G | F | G | Em | Am |' + dance, 3.5)
    s.blow('fiddle', 'fiddleShort', a + c, 0.85, -0.12, 0.16, cut=0.9)
    s.blow('fiddle', 'fiddleShort', along(a + c, k, -3, 0.8), 0.5, -0.2, 0.16, cut=0.9)  # the second string moves along a fourth below
    s.sf(21, b + shift(b, 0, 12, 0.7), 0.62, 0.25, 0.18)
    s.sf(21, comp(ch, [(1, 0.25, 0.8), (2, 0.25, 0.9), (3, 0.25, 0.7)], 64, 72, 3, bar=3.5), 0.22, 0.4, 0.12)
    s.sing('clarinet', along(b, 'C D E F G A B', -2, 0.8) + c, 0.42, 0.2, 0.2)
    s.real('celli', shift(b, 0, -12, 0.85), 0.38, 0.3, 0.26, tied=True)
    s.pluck('bouzouki', comp(ch, [(0, 0.45, 1), (0.5, 0.2, 0.55), (1, 0.45, 0.85), (1.5, 0.2, 0.55), (2, 0.45, 0.95), (2.5, 0.2, 0.6), (3, 0.4, 0.75)], 59, 84, 3, bar=3.5), 0.46, -0.45, 0.1)
    s.sf(33, bassline(ch, [(0, 0.9, 0, 1), (1, 0.8, 7, 0.8), (2, 0.9, 0, 0.95), (3, 0.4, 7, 0.75)], 28, bar=3.5), 0.72, 0, 0.04)
    s.drums({'bassdrum': 'X.......x.....' + 'X.......x...o.', 'dum': ('X.......X.....', 0.8), 'tek': ('....x.......x.' + '....x.o.....x.', 0.8), 'ka': ('..o..oo..oo..o', 0.5)}, 0.52, wet=0.13)
    s.drums({'shake': 'x.o.x.o.x.o.o.', 'tamb': ('....x.......x.', 0.5)}, 0.17, wet=0.15)
    s.drums({'kick': 'X...x...X.....', 'snare': ('....X.......X.' * 3 + '....X...x.xxXx', 0.9), 'claps': ('....x.......x.', 0.7), 'hat': ('x.x.x.x.x.x.x.', 0.35), 'crash': ('X' + '.' * 111, 0.5)}, 0.72, 'hot', 0.12)
    s.real('fiddleShort', arp(ch, 0.25, 69, 86, 90, 'updown'), 0.5, 0.3, 0.18, 'hot')
    s.real('brassShort', comp(ch, [(0, 0.35, 1), (1, 0.3, 0.8), (2, 0.35, 0.95)], 62, 104, 3, bar=3.5), 0.4, 0, 0.18, 'hot')
    return s


def kule():
    """Up the tower at night: Anatolian rock in nine, with an electric saz, a driven bass and an organ."""
    s = new('kule', 144, 16, 4.5, hall={'sec': 1.3, 'bright': 7500})
    k = 'E F G A B C D'
    a = line('''E5:1 E5:.5 F5 E5 D5 C5 D5 B4 | C5:1 B4:.5 A4 B4:1 G4:.5 A4 B4 | A4:.5 B4 C5 B4 A4 G4 F4:1.5 | G4:.5 A4 F4 G4 E4:2.5 |
                E5:1 G5:.5 F5 E5:1 F5:.5 E5 D5 | C5:.5 D5 E5 D5 C5 B4 A4 B4 C5 | B4:1 A4:.5 G4 A4:1 G4:.5 F4 D4 | F4:1 G4:.5 F4 E4:2.5''', 4.5, vel=98)
    b = line('''A4:1 C5 E5 A5:1.5 | G5:1 F5 E5 D5:1.5 | F5:1 E5:.5 D5 C5:1 D5:1.5 | E5:4.5 | C5:1 E5 G5 C6:1.5 | B5:1 A5 G5 F5:1.5 | A5:1 G5:.5 F5 E5:1 F5:1.5 | E5:3 r:1.5''', 4.5, 36, vel=96)
    ch = chords('Em | Em | F | Em | Em | Am | G | Em | Am | G | F | C | C | G | F | E', 4.5)
    s.pluck('bouzouki', shift(a, 0, -12) + shift(b, 0, -12, 0.8), 0.8, -0.15, 0.12, chain=ELEKTRO)
    s.pluck('bouzouki', a, 0.5, 0.25, 0.12)
    s.sf(18, b, 0.4, 0.3, 0.2)
    s.real('violins', shift(b, 0, 0, 0.95), 0.62, -0.35, 0.28, lead=0.07)
    s.real('celli', shift(b, 0, -12, 0.9), 0.36, 0.35, 0.26, lead=0.07)
    s.sf(18, pads(ch, 62, 66, 3), 0.2, 0.35, 0.2)
    s.sf(27, comp(ch, [(i * 0.5, 0.12, (1, 0.5, 0.8, 0.5, 0.95, 0.5, 0.85, 0.5, 0.7)[i]) for i in range(9)], 59, 88, 3, bar=4.5), 0.3, 0.5, 0.06, width=0.2)
    s.sf(34, bassline(ch, [(0, 0.45, 0, 1), (0.5, 0.4, 0, 0.7), (1, 0.45, 7, 0.85), (1.5, 0.4, 0, 0.7), (2, 0.45, 0, 0.95), (2.5, 0.4, 0, 0.7), (3, 0.45, 12, 0.9), (3.5, 0.4, 7, 0.75), (4, 0.4, 0, 0.8)], 28, bar=4.5), 0.85, 0, 0.02)
    s.drums({'kick': 'X.....x.X.......x.', 'snare': ('....X.......X..o.o', 0.95), 'hat': ('x.x.x.x.x.x.x.x.x.', 0.45)}, 0.66, wet=0.1)
    s.drums({'dum': 'X.......x.........', 'tek': ('....x.......x...x.', 0.8), 'ka': ('..o..oo...oo..o..o', 0.6)}, 0.3, wet=0.12)
    s.drums({'tamb': '..x...x...x...x.x.'}, 0.12, wet=0.15)
    s.drums({'crash': 'X' + '.' * 71, 'kick': ('X.x...x.X.x...x.x.', 0.9), 'rim': ('....X.......X...x.', 0.9), 'open': ('..x...x...x...x...', 0.45), 'tomhi': ('.' * 66 + 'xx....', 0.8), 'tomlow': ('.' * 68 + 'xxxx', 0.8)}, 0.76, 'hot', 0.12)
    s.pluck('bouzouki', comp(ch, [(0, 0.9, 1), (2, 0.9, 0.9), (3, 0.4, 0.85), (4, 0.4, 0.8)], 52, 104, 3, bar=4.5), 0.5, -0.25, 0.1, 'hot', chain=ELEKTRO)
    s.real('violins', arp(ch, 0.25, 76, 90, 92, 'updown'), 0.42, 0.3, 0.26, 'hot', lead=0.04)
    return s


def vals():
    """Snow over the city, and the last mile home: a winter waltz that begins with a clarinet and ends with everyone."""
    s = new('vals', 180, 32, 3, hall={'sec': 2.3, 'bright': 6800}, lufs=-16, hot=-18.5)
    k = 'D E F G A Bb C'
    a = line('''A4:1 D5 E5 | F5:2 E5:1 | D5:1 C5 D5 | A4:3 | Bb4:1 D5 F5 | A5:2 G5:1 | F5:1 E5 D5 | E5:3 |
                A4:1 E5 F5 | G5:2 F5:1 | E5:1 D5 C#5 | F5:3 | G5:1 Bb5 A5 | G5:1 F5 E5 | D5:1 F5 C#5 | D5:3''', 3, vel=92)
    b = line('''C6:2 A5:1 | F5:1 G5 A5 | Bb5:2 G5:1 | E5:3 | F5:1 G5 A5 | D6:2 C6:1 | Bb5:1 A5 G5 | A5:3 |
                Bb5:2 G5:1 | D5:1 Eb5 G5 | A5:2 F5:1 | D5:3 | Bb4:1 D5 G5 | F5:1 E5 D5 | E5:1 C#5 E5 | A4:3''', 3, 48, vel=98)
    ch = chords('''Dm | Dm | Bb | Dm | Bb | F | Dm | A7 | A7 | C7 | A7 | Dm | Gm | C | Bb A7 | Dm |
                   F | F | C7 | C7 | F | Bb | C7 | F | Gm | Eb | F | Dm | Gm | Dm | A7 | A7''', 3)
    s.sing('clarinet', graces(between(a, 0, 24), k, 1.5, 2) + shift(between(a, 24, 48), 0, 0, 0.9), 0.62, 0.1, 0.32, vib=0.14)
    s.real('violins', between(a, 24, 48) + b, 0.82, -0.3, 0.34, tied=True)
    s.real('violas', along(between(b, 48, 75) + between(b, 78, 90), k, -2, 0.85), 0.36, 0.1, 0.34, tied=True)
    s.pluck('kanun', arp(between(ch, 0, 48), 0.5, 62, 86, 70, 'updown') + tremolo(shift(b, 0, 0, 0.75), 0.25, 1.8), 0.42, -0.42, 0.26, detune=4)
    s.real('piano', comp(ch, [(1, 0.6, 0.9), (2, 0.6, 0.75)], 62, 72, 3, bar=3) + bassline(ch, [(0, 1.5, 0, 0.9)], 38, bar=3), 0.46, 0.15, 0.25)
    s.real('celli', tune('F3:3 | A3 | F3 | F3 | D4 | C4 | A3 | C#4 | C#4 | Bb3 | A3 | A3 | Bb3 | C4 | Bb3:1.5 A3 | F3:3 | A3 | C4 | C4 | Bb3 | A3 | D4 | E4 | C4 | D4 | Eb4 | C4 | A3 | Bb3 | A3 | G3 | C#4', 0, 82), 0.46, 0.32, 0.34, tied=True)
    s.real('strings', pads(ch, 64, 58, 3), 0.34, 0, 0.42)
    s.real('horn', tune('F4:3 | F4 | E4 | G4 | A4 | F4 | E4 | F4 | G4 | G4 | F4 | F4 | D4 | F4 | E4 | G4', 48, 86), 0.44, -0.2, 0.42, tied=True)
    s.real('trumpet', shift(between(b, 24, 96), 0, 0, 0.8), 0.34, 0.25, 0.34, tied=False)
    s.real('basses', bassline(ch, [(0, 1.8, 0, 1)], 28, bar=3), 0.4, 0.2, 0.18, lead=0.06)
    s.real('celliPizz', bassline(ch, [(0, 1.2, 0, 1)], 36, bar=3), 0.4, 0, 0.14)
    s.real('glockenspiel', [q for q in arp(ch, 1, 79, 96, 56, 'skip') if s.g.uniform() < 0.55], 0.13, 0.4, 0.45)
    s.real('handchimes', shift([q for q in b if q[1] >= 2], 0, 0, 0.6), 0.15, 0.45, 0.5)
    s.drums({'frame': 'X...........', 'tek': ('....o...o...', 0.4), 'shake': ('....x...o...', 0.4)}, 0.24, wet=0.22)
    s.drums({'cymbal': '.' * 192 + 'X' + '.' * 191, 'triangle': ('X.......................', 0.4)}, 0.24, wet=0.3)
    s.drums({'kick': 'X...........', 'snare': ('....x...x...' * 3 + '....x...x.xx', 0.8), 'bassdrum': ('X...........', 0.8), 'crash': ('X' + '.' * 95, 0.5), 'tamb': ('x.o.x.o.x.o.', 0.4), 'hat': ('....x...x...', 0.35)}, 0.66, 'hot', 0.16)
    s.real('brassShort', comp(ch, [(0, 0.5, 1), (1, 0.3, 0.75), (2, 0.3, 0.8)], 64, 108, 3, bar=3), 0.6, 0, 0.28, 'hot')
    s.real('violins', arp(ch, 0.5, 77, 90, 92, 'updown'), 0.38, -0.3, 0.32, 'hot', lead=0.05)
    return s


SONGS = {f.__name__: f for f in (carsi, aksam, lale, kupa, yunus, jetler, palamut, kule, vals)}
TAPES = {
    'karakoy': ('505544_778707', '328902875ec06db24d48098ffe20f01d4e86faac356958028a6cf4a4fa861083'),
    'old-tram': ('734198_13128763', 'ff8d35ce2376be2a0fff69a493ea0b43ab659fd7373ffe2b812ae08a9736b1db'),
    'boat': ('250508_489021', '171f1379d3415d60f676fa7613694c47682859a1a114f28ead0858498b52c9c9'),
    'gulls': ('829207_11519060', 'bdc2c46f2a137003a247c6675b7e6c8cf42a0a4d45a87e13e58562b3c82d52bb'),
    'bazaar': ('424837_8428882', 'c9b918e92bfab69c7e6db905fa0121a516c6f66dd758634b74f6d9047162bd23'),
    'market-hall': ('698089_1121623', '3ee867a3c7fe2f017611f78c83f4dba94a55925512e9a635648f8b1f442afb27'),
    'marmaray': ('700501_3877322', 'dc0a3f2f540cc1b92840678d34b6c9208c59b07cf2289db837df248c25a765cb'),
    'foghorn': ('570906_11519060', 'd190bf49f0b2f787d49a2f14b9cdea10fe189b5750d96f60096e3db3a70be7cd'),
}
BEDS = {  # as in ambience.py
    'sokak': (24, -23, ('karakoy', 20, 0, 0.6), ('old-tram', 6, -4, 0.8)),
    'vapur': (24, -23, ('boat', 195, 0, 0.6), ('gulls', 11, -1, 0.6)),
    'pazar': (24, -22, ('bazaar', 8, 0, 0.6), ('market-hall', 128, -3, 0.6)),
    'marmaray': (24, -23, ('marmaray', 300, 0, 0.6)),
    'liman': (24, -23, ('gulls', 12, 0, 0.6), ('foghorn', 9, -5, 0.8), ('karakoy', 60, -4, 0.6)),
}

if __name__ == '__main__':
    run('istanbul', SONGS, BEDS, TAPES)
