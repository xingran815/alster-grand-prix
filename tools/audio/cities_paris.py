"""The songs and places of Paris.

    python3 tools/audio/cities_paris.py [name ...]
"""
from music import *
from cities import run

between = lambda notes, a, b: [q for q in notes if a <= q[0] < b]


def new(name, *a, **k):
    return Song('paris-' + name, *a, **k)


def gym():
    """The Seine over its banks, later the sun as a crescent: Gymnopédie No. 1 (Satie, 1888)."""
    s = new('gym', 92, 18, 3, hall={'sec': 3.4, 'bright': 5500}, lufs=-19)
    one = 'r:1 F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4:3 | '
    mel = tune('r:3 | r | ' + one + 'F#4:6 | ' + one + 'C#5:3 | F#5 | E4:6 | r:6')
    ch = chords('Gmaj7 | Dmaj7 | ' * 6 + 'F#m | Bm7 | Em9 | Em9 | D | A7', 3)
    s.real('piano', [q for q in mel if q[0] < 24], 0.8, 0.05, 0.35)
    s.real('flute', [q for q in mel if q[0] >= 24], 0.6, 0.15, 0.45, tied=True)
    s.real('piano', [q for q in mel if q[0] >= 24], 0.35, 0.05, 0.35)
    s.real('piano', bassline(ch, [(0, 2.9, 0, 0.8)], 38, 74, bar=3), 0.42, -0.1, 0.3)
    s.real('piano', comp(ch, [(1, 1.9, 0.62)], 61, 80, 3, bar=3), 0.45, -0.1, 0.3)
    s.real('strings', pads(ch, 62, 46, 3), 0.36, 0, 0.5)
    s.real('harp', [(b + 1, 2, m + 12, 46) for b, d, m, v in arp(ch, 3, 66, 78, 60)], 0.22, 0.4, 0.5)
    s.real('celli', tune('G3:3 | F#3 | ' * 6 + 'A3 | F#3 | G3:6 | F#3:3 | E3', 0, 62), 0.3, 0.3, 0.45, tied=True)
    return s


def quarry():
    """Old quarries under the city: a waltz for bones."""
    s = new('quarry', 184, 32, 3, hall={'sec': 3.0, 'bright': 5000})
    a = '''D5:1 F5 A5 | G#5:2 A5:1 | F5 E5 D5 | C#5:3 | E5:1 G5 Bb5 | A5:2 G#5:1 | G5 F5 E5 | D5:3 |
           A5:1 Bb5 A5 | F5:3 | G5:1 A5 G5 | E5:3 | F5:1 G5 F5 | D5 E5 F5 | E5 C#5 A4 | E5:2 '''
    m1, m2 = tune(a + 'r:1', tr=5), tune(a + 'C#5:1', 48, tr=5)
    v = 'Dm | Dm | Bb | A | A7 | A7 | Gm | Dm | F | Bb | C7 | C7 | Dm | Bb | A7 | A7 |'
    ch = move(chords(v * 2, 3), 5)
    s.sf(13, m1 + shift(m2, 0, 0, 0.8), 0.7, -0.2, 0.25)
    s.real('violins', m2, 0.7, -0.3, 0.35, tied=False, lead=0.05)
    s.real('clarinet', shift(m1, 0, -12, 0.8), 0.35, 0.2, 0.35, tied=False)
    s.real('bassoon', shift(m2, 0, -24, 0.9), 0.42, 0.25, 0.3, tied=False)
    s.real('celliPizz', bassline(ch, [(0, 0.8, 0, 1)], 36, bar=3), 0.6, 0.1, 0.2)
    s.real('plucked', comp(ch, [(1, 0.35, 0.95), (2, 0.35, 0.75)], 64, 88, 3, bar=3), 0.5, 0.25, 0.3)
    s.real('harp', [(b, 2.5, 74, 84) for b in range(0, 96, 6)], 0.2, -0.4, 0.5)
    s.real('basses', bassline(between(ch, 48, 96), [(0, 2.6, 0, 0.9)], 28, bar=3), 0.4, 0.3, 0.25)
    s.real('horn', tune('F4:3 | F4 | D4 | C#4 | E4 | E4 | D4 | D4 | C4 | D4 | E4 | E4 | F4 | F4 | E4 | C#4', 48, 74, 5 - 12), 0.4, 0.1, 0.45, tied=True)
    s.real('glockenspiel', shift(m1, 0, 12, 0.6), 0.1, 0.45, 0.5)
    s.kit(0, {76: 'x.......x...', 77: '....x.....o.', 75: '.' * 42 + 'x.x.x.'}, 0.35, wet=0.35)
    s.drums({'bassdrum': 'x.......................'}, 0.3, wet=0.4)
    s.drums({'snare': 'X...xx..x.xx', 'bassdrum': ('X.......x...', 1)}, 0.45, 'hot', wet=0.3)
    s.real('strings', comp(ch, [(0, 0.3, 1), (1, 0.3, 0.8), (1.5, 0.3, 0.7), (2, 0.3, 0.85)], 67, 106, 3, bar=3), 0.6, 0, 0.25, 'hot')
    s.real('brass', comp(ch, [(0, 0.6, 1)], 60, 108, 3, bar=3), 0.45, 0, 0.35, 'hot')
    s.sf(13, arp(ch, 0.5, 74, 93, 92, 'updown'), 0.4, 0.3, 0.3, 'hot')
    return s


def cancan():
    """The party for the champions: the galop from Orphée aux enfers (Offenbach, 1858) around the main theme."""
    s = new('cancan', 160, 20, hall={'sec': 1.6, 'bright': 8000}, lufs=-15.8, hot=-18.5)
    g = 'C5:2 D5:.5 F5 E5 D5 | G5:1 G5 G5:.5 A5 E5 F5 | D5:1 D5 D5:.5 F5 E5 D5 | C5 C6 B5 A5 G5 F5 E5 D5 |'
    one = tune(g, tr=2)
    ch = move(chords(('C G7 | C C | G7 G7 | C G7 |') * 2), 2) + later(chords('G | D/F# | Em | A | G | D/F# | Em A | D A7'), 32) + later(move(chords('C G7 | C C | G7 G7 | C G7'), 2), 64)
    top = one + shift(one, 16) + shift(one, 64)
    mid = shift(tune('B5:1 B5:.5 A5 G5:1 B5 | A5:1 A5:.5 F#5 D5:2 | G5:1 F#5 E5 D5 | C#5 D5 E5:2 | B5:1 B5:.5 C#6 D6:1 B5 | A5:1 A5:.5 F#5 D5:2 | G5:1 F#5:.5 G5 E5:1 A5 | D6:2 r:2'), 32)
    s.real('violins', top + shift(mid, 0, 0, 0.8), 0.85, -0.35, 0.22, tied=False, lead=0.05)
    s.real('flute', shift(one, 16, 12, 0.9) + shift(one, 64, 12) + arp(between(ch, 32, 64), 0.5, 74, 93, 66, 'updown'), 0.42, 0.25, 0.28, lead=0.05)
    s.real('trumpet', mid + shift(one, 64, 0, 0.95), 0.62, 0.2, 0.22, tied=False)
    s.real('clarinet', shift(top, 0, 0, 0.8), 0.32, 0.15, 0.25, tied=False)
    s.real('trombone', comp(ch, [(i + 0.5, 0.3, 0.9) for i in range(4)], 57, 86, 3), 0.45, 0.35, 0.18)
    s.real('spiccato', comp(ch, [(i * 0.5, 0.2, 0.7 + 0.3 * (i % 2)) for i in range(8)], 60, 92, 3), 0.4, 0.3, 0.15, human=0.005)
    s.real('tuba', bassline(ch, [(0, 0.45, 0, 1), (1, 0.45, 7, 0.85), (2, 0.45, 0, 0.95), (3, 0.45, 7, 0.85)], 31), 0.5, 0.1, 0.12)
    s.real('basses', bassline(ch, [(i, 0.7, 0, 1 - 0.2 * (i % 2)) for i in range(4)], 28), 0.35, 0.3, 0.12, lead=0.05)
    s.real('glockenspiel', shift(one, 64, 24, 0.8), 0.16, 0.4, 0.3)
    s.drums({'kick': 'x...x...x...x...', 'snare': ('..x...x...x...xo', 0.75)}, 0.42, wet=0.14)
    s.drums({'cymbal': 'X' + '.' * 127 + 'X' + '.' * 127 + 'X' + '.' * 63, 'crash': ('........x.......', 0.25)}, 0.25, wet=0.25)
    s.drums({'triangle': 'x.x.x.x.x.x.x.x.'}, 0.05, wet=0.2)
    s.kit(0, {54: '..x...x...x...x.'}, 0.22, wet=0.12)
    s.drums({'kick': 'X...X...X...X.x.', 'snare': ('..X.x.X...X.xxXX', 0.9), 'crash': ('X' + '.' * 31, 0.6), 'hat': ('x.x.x.x.x.x.x.x.', 0.4)}, 0.75, 'hot')
    s.real('trumpet', comp(ch, [(0, 0.35, 1), (1.5, 0.3, 0.85), (2, 0.35, 0.95), (3.5, 0.3, 0.9)], 71, 114, 3), 0.55, 0.15, 0.2, 'hot')
    s.real('trombone', comp(ch, [(0, 0.35, 1), (1.5, 0.3, 0.85), (2, 0.35, 0.95), (3.5, 0.3, 0.9)], 57, 110, 3), 0.45, -0.2, 0.2, 'hot')
    return s


def aqua():
    """The cave on the old bridge: water, glass and echo."""
    s = new('aqua', 96, 12, hall={'sec': 4.2, 'bright': 6500}, lufs=-19)
    mel = tune('''E5:2 F5:.5 E5 D5:1 | C5:3 B4:1 | D5:2 E5:.5 D5 C5:1 | B4:4 | E5:2 F5:.5 G5 A5:1 | G5:3 E5:1 |
                  F5:2 E5:1 D5 | E5:4 | A5:2 G5:1 E5 | F5:3 D5:1 | E5:1 D5 C5 A4 | B4:4''')
    ch = chords('Am9 | Fmaj7 | Dm9 | E7 | Am | C | Dm7 | E7 | Fmaj7 | Dm7 | Am/E | E7')
    s.real('flute', shift(mel, 0, 12, 0.85), 0.55, 0.1, 0.5, tied=True)
    s.real('violins', mel, 0.42, -0.3, 0.5, tied=True)
    s.real('harp', arp(ch, 0.25, 57, 88, 60, 'updown'), 0.5, 0.35, 0.4)
    s.real('piano', arp(ch, 0.5, 72, 96, 46, 'down'), 0.32, -0.35, 0.5)
    s.real('glockenspiel', arp(ch, 1, 81, 100, 44, 'skip'), 0.13, 0.2, 0.7)
    s.sf(8, arp(ch, 0.5, 72, 91, 58, 'skip'), 0.28, -0.15, 0.5)
    s.real('violas', pads(ch, 60, 52, 3), 0.36, 0.2, 0.5)
    s.real('celli', bassline(ch, [(0, 3.9, 0, 0.7)], 36), 0.36, 0.2, 0.4)
    return s


def jul():
    """The tower, the drones and the fireworks: the main theme in its grandest dress."""
    s = new('jul', 126, 16, hall={'sec': 2.8, 'bright': 7000}, lufs=-15.5, hot=-18)
    a, b = tune(THEME_A, tr=3), shift(tune(THEME_B, tr=3), 32)
    ch = move(chords(CH_A) + later(chords(CH_B), 32), 3)
    two = between(ch, 32, 64)
    s.real('horn', shift(a, 0, -12), 0.8, -0.15, 0.38, tied=True)
    s.real('trumpet', shift(b, 0, -12, 1.05) + tune('r:2 F4:.75 F4:.25 A4:1 | r:4 | r:2 D5:.75 D5:.25 F5:1 | r:4 | r:2 F4:.75 F4:.25 A4:1 | r:4 | r:2 G5:.75 F5:.25 E5:1 | r:4', 0, 84), 0.62, 0.2, 0.32, tied=False)
    s.real('violins', shift(a, 0, 0, 0.7) + b, 0.75, -0.35, 0.34, tied=True, lead=0.09)
    s.real('trombone', pads(ch, 54, 84, 3, 0.95), 0.45, 0.3, 0.32)
    s.real('tuba', bassline(ch, [(0, 1.8, 0, 1), (2, 1.8, 0, 0.85)], 31), 0.4, 0.3, 0.2)
    s.real('spiccato', comp(ch, [(i * 0.25, 0.15, 1 if i % 4 == 0 else 0.62 + 0.14 * (i % 2 == 0)) for i in range(16)], 57, 96, 2), 0.55, 0.3, 0.2, human=0.005)
    s.real('basses', bassline(ch, [(0, 1.8, 0, 1), (2, 1.8, 0, 0.9)], 28), 0.42, 0.35, 0.18)
    s.real('celli', bassline(ch, [(0, 0.9, 0, 1), (1, 0.9, 7, 0.8), (2, 0.9, 12, 0.9), (3, 0.9, 7, 0.8)], 36), 0.36, 0.35, 0.22, lead=0.06)
    s.real('harp', arp(ch, 0.25, 62, 98, 62, 'updown'), 0.36, -0.4, 0.4)
    s.real('flute', shift(b, 0, 12, 0.85), 0.32, 0.1, 0.35, tied=True)
    s.real('glockenspiel', arp(ch, 0.5, 81, 103, 60, 'updown'), 0.13, 0.4, 0.45)  # sparks
    s.sf(14, tune('F5:4 | D5 | Bb4 | C5 | F5 | D5 | Bb4 | F5 | Bb4 | A4 | G5 | C5 | Bb4 | D5 | G5 | F5', 0, 92), 0.18, 0.45, 0.6)
    s.real('timpani', bassline(ch, [(0, 1.4, 0, 1), (1.5, 0.4, 0, 0.6), (2, 1.4, 0, 0.8)], 40) + [(28 + i * 0.125, 0.3, 48, 44 + 2 * i) for i in range(32)], 0.42, 0, 0.35)
    s.drums({'bassdrum': 'X.......x...x...', 'snare': ('x..xx.x.x..xx.xx', 0.55)}, 0.4, wet=0.3)
    s.drums({'cymbal': 'X' + '.' * 127}, 0.36, wet=0.35)
    s.play(SAWS, pads(two, 65, 70), 0.16, 0, 0.45)  # the hum of the drones
    s.drums({'kick': 'X..x..x.X..x..x.', 'rim': ('....X.......X..x', 0.9), 'crash': ('X' + '.' * 31, 0.6), 'tomhi': ('.' * 56 + 'xx......', 0.8), 'tomlow': ('.' * 58 + 'xxxxxx', 0.9)}, 0.8, 'hot', 0.15)
    s.real('brass', comp(ch, [(0, 0.6, 1), (1.5, 0.3, 0.85), (2, 0.6, 0.95), (3.5, 0.3, 0.9)], 66, 114, 3), 0.65, 0, 0.3, 'hot')
    s.real('violins', arp(ch, 0.25, 77, 89, 92, 'updown'), 0.45, -0.3, 0.3, 'hot', lead=0.04)
    return s


def sep():
    """Techno Parade from Bastille to Nation: French house, an old disco band caught in a slowly opening filter."""
    s = new('sep', 124, 16, hall={'sec': 1.3, 'bright': 8500}, swing=0.1)
    s.depth = 0.55
    ch = chords('Am9 | D9 | Gmaj7 | Em7 |' * 4)
    hook = tune('''r:.5 B5 D6 B5 r A5 G5 A5 | r F#5 A5 F#5 E5:2 | r:.5 B5 D6 B5 r E6 D6 B5 | A5:1.5 G5:.5 E5:2 |''')
    # The disco band, all of it behind the filter
    s.real('strings', comp(ch, [(0, 0.4, 1), (0.75, 0.25, 0.8), (1.5, 0.9, 1), (2.75, 0.25, 0.8), (3.25, 0.5, 0.9)], 74, 104, 3), 0.62, -0.1, 0.12, duck=True)
    s.real('piano', comp(ch, [(0, 0.4, 0.95), (0.75, 0.25, 0.8), (1.5, 0.6, 1), (2.5, 0.25, 0.8), (3.25, 0.4, 0.9)], 62, 98), 0.55, 0.1, 0.08, duck=True)
    s.sf(27, comp(ch, [(i * 0.25, 0.08, 1 if i in (2, 5, 10, 13) else 0.45) for i in range(16)], 69, 92, 3), 0.42, 0.45, 0.06, duck=True, width=0.3)
    s.real('trumpet', shift(hook, 0, -12) + shift(hook, 32, -12), 0.42, 0.2, 0.15, duck=True, tied=False)
    s.play(SAWS, pads(ch, 64, 72), 0.3, 0, 0.2, duck=True)
    t = np.arange(len(s.buf['base.duck']))
    fc = 700 * 18 ** (0.5 - 0.5 * np.cos(2 * np.pi * 2 * t / s.n - 0.6))  # opens and closes twice in a loop
    for c in (0, 1):
        s.buf['base.duck'][:, c] = svf(s.buf['base.duck'][:, c], np.clip(fc, 500, 16000), 1.3)
    s.sf(33, bassline(ch, [(0, 0.4, 0, 1), (0.75, 0.2, 12, 0.8), (1.5, 0.4, 0, 0.95), (2, 0.2, 7, 0.75), (2.5, 0.35, 10, 0.85), (3, 0.2, 12, 0.9), (3.5, 0.4, 7, 0.9)], 28), 0.75, 0, 0.02)
    s.hit(kick(50, 185, 0.27), 'x...x...x...x...', 0.66, kick=True)
    s.hit([clap(i) for i in range(4)], '....x.......x...', 0.4, 0, 0.14)
    s.hit([hat(0.13, i) for i in range(3)], '..x...x...x...x.', 0.22, 0.15)
    s.kit(0, {70: 'xoxoxoxoxoxoxoxo', 54: '..o.x...o...x.o.'}, 0.24, wet=0.1)
    s.add(crash(1.6), 0, 0.28, 0.2, 0.25)
    s.add(crash(1.6, 1), 32, 0.24, -0.2, 0.25)
    s.add(sweep(4 * 60 / 124 * 2), 24, 0.18)
    s.play(partial(lead, cut=4200, wave=0.4), hook + shift(hook, 16) + shift(hook, 32) + shift(hook, 48), 0.5, -0.1, 0.25, 'hot', glide=True)
    s.play(STAB, OCT(comp(ch, [(0, 0.4, 1), (0.75, 0.3, 0.85), (1.5, 0.6, 1), (3.25, 0.4, 0.9)], 66)), 0.5, 0, 0.22, 'hot', duck=True)
    s.hit([snare(205, 0.13, key=i) for i in range(3)], '....x..o....x.xx', 0.3, wet=0.12, stem='hot')
    s.kit(0, {63: 'x..x..x.x..x..xx', 64: '..x..x...x..x...'}, 0.4, 'hot')
    return s


def musette():
    """Grape harvest in Montmartre, and later a busker in the metro: a waltz of our own for accordion."""
    s = new('musette', 190, 32, 3, hall={'sec': 1.1, 'bright': 7500}, lufs=-16.5)
    a = tune('''E5:1 D#5 E5 | A5:2 E5:1 | C5 B4 C5 | E5:2 C5:1 | D5 C#5 D5 | F5:2 D5:1 | B4 C5 D5 | E5:3 |
                E5:1 D#5 E5 | A5:2 E5:1 | C6 B5 A5 | G#5:2 E5:1 | F5 E5 D5 | C5 B4 A4 | B4 G#4 B4 | A4:3''')
    b = tune('''C#5:1 E5 A5 | C#6:3 | B5:1 A5 G#5 | F#5:3 | D5:1 F#5 B5 | D6:3 | C#6:1 B5 A5 | E5:3 |
                F#5:1 G#5 A5 | B5:2 A5:1 | G#5 F#5 E5 | C#5:3 | D5:1 E5 F#5 | E5 D5 B4 | A4:3 | A4:1 B4 D5''', 48)
    ch = chords('''Am | Am | Am | Am | Dm | Dm | E7 | E7 | Am | Am | F | E7 | Dm | Am | E7 | Am |
                   A | A | E7 | Bm | Bm | Bm | A | A | D | E7 | E7 | A | Bm | E7 | A | E7''', 3)
    s.sf(21, a + b + shift(b, 0, -12, 0.75), 0.9, 0.05, 0.14)
    s.real('clarinet', shift(b, 0, 0, 0.8) + shift(a, 0, -12, 0.6), 0.35, -0.3, 0.2, tied=True)
    s.sf(24, comp(ch, [(1, 0.45, 1), (2, 0.4, 0.8)], 62, 90, bar=3), 0.55, 0.35, 0.08)
    s.sf(25, comp(ch, [(1, 0.35, 0.9), (2, 0.35, 0.75)], 67, 84, 3, bar=3), 0.32, -0.4, 0.08)
    s.real('celliPizz', bassline(ch, [(0, 1.2, 0, 1)], 36, bar=3), 0.62, 0, 0.06)
    s.real('basses', bassline(ch, [(0, 0.8, 0, 0.8)], 28, bar=3), 0.2, 0, 0.06, lead=0.04)
    s.sf(21, comp(ch, [(1, 0.25, 0.8), (2, 0.25, 0.7)], 57, 72, 3, bar=3), 0.28, 0.1, 0.1)
    s.real('piano', comp(ch, [(1, 0.3, 0.8), (2, 0.3, 0.7)], 64, 66, 3, bar=3), 0.2, -0.15, 0.12)
    s.drums({'hat': '....x...o...'}, 0.1, wet=0.1)
    return s


def noel():
    """Christmas village and finish: Les anges dans nos campagnes (first printed with its tune in 1842), with its long Gloria."""
    s = new('noel', 164, 24, hall={'sec': 2.4, 'bright': 7000}, lufs=-15.5, hot=-18)
    v = 'A4:1 A4 A4 C5 | C5:1.5 Bb4:.5 A4:2 | A4:1 G4 A4 C5 | A4:1.5 G4:.5 F4:2 |'
    glo = 'C5:2 D5:.5 C5 Bb4 A4 | Bb4:2 C5:.5 Bb4 A4 G4 | A4:2 Bb4:.5 A4 G4 F4 | G4:1.5 C4:.5 C4:2 | F4:1 G4 A4 Bb4 |'
    mel = tune(v + v + glo + 'A4:2 G4 |' + glo + 'A4:2 G4 | F4:4 | r:4 | r:4')
    end = tune('C5:.5 F5 A5 C6:1.5 A5:.5 F5 | D5 F5 Bb5 D6 C6 Bb5 A5 G5 | C6:1.5 Bb5:.5 A5:1 G5', 84)
    ch = chords('F | C7 F | F | C7 F |' * 2 + 'F D7 | Gm C7 | F Bb | C | F C F Bb | F/C C7 |' * 2 + 'F | F Bb | F Gm C7 C7')
    one, two = [q for q in mel if q[0] < 32], [q for q in mel if q[0] >= 32]
    s.real('horn', shift(one, 0, -12) + shift([q for q in two if q[0] >= 56], 0, -12, 0.9), 0.6, -0.2, 0.35, tied=False)
    s.real('oboe', shift(one, 0, 12, 0.8), 0.35, 0.2, 0.32, tied=False)
    s.real('violins', shift(two, 0, 12) + end, 0.85, -0.35, 0.3, tied=False, lead=0.06)
    s.real('trumpet', shift([q for q in two if q[0] >= 56], 0, 12, 0.95) + end, 0.6, 0.2, 0.3, tied=False)
    s.real('flute', shift(two, 0, 24, 0.8) + arp(between(ch, 0, 32), 0.5, 77, 93, 50, 'updown'), 0.3, 0.1, 0.35, lead=0.06)
    s.real('trombone', pads(between(ch, 32, 96), 55, 84, 3, 0.9), 0.42, 0.3, 0.3)
    s.real('tuba', bassline(between(ch, 32, 96), [(0, 0.9, 0, 1), (2, 0.9, 0, 0.85)], 31), 0.4, 0.3, 0.2)
    s.real('plucked', comp(between(ch, 0, 32), [(1, 0.4, 0.8), (2, 0.4, 0.9), (3, 0.4, 0.8)], 62, 84, 3), 0.4, 0.1, 0.3)
    s.real('spiccato', comp(between(ch, 32, 96), [(i * 0.5, 0.2, 1 if i % 4 == 0 else 0.7) for i in range(8)], 57, 92, 3), 0.5, 0.3, 0.2, human=0.005)
    s.real('basses', bassline(ch, [(0, 0.9, 0, 1), (1, 0.9, 0, 0.7), (2, 0.9, 0, 0.9), (3, 0.9, 0, 0.7)], 28), 0.4, 0.4, 0.15, lead=0.05)
    s.real('glockenspiel', shift(mel, 0, 24, 0.75), 0.18, 0.4, 0.4)
    s.sf(14, tune('F5:4 | A5 | F5 | A5 |' * 2 + 'F5 | G5 | A5 | C5 | F5 | C5 |' * 2 + 'F5 | Bb4 | C5', 0, 88), 0.18, 0.45, 0.55)
    s.real('timpani', bassline(between(ch, 32, 96), [(0, 1.4, 0, 1), (2, 0.6, 0, 0.7)], 40) + [(28 + i * 0.125, 0.3, 48, 44 + 2 * i) for i in range(32)], 0.4, 0, 0.35)
    s.drums({'cymbal': '.' * 128 + 'X' + '.' * 95 + 'X' + '.' * 159, 'bassdrum': ('.' * 128 + 'X.......x.......' * 16, 0.7)}, 0.36, wet=0.3)
    s.drums({'triangle': '..x...x...x...x.'}, 0.05, wet=0.3)
    s.kit(48, {83: 'x.o.x.o.x.o.x.o.'}, 0.15, wet=0.25)
    s.drums({'kick': 'X...x..xX...x...', 'snare': ('....X.......X.xx', 0.9), 'crash': ('X' + '.' * 63, 0.7), 'hat': ('x.o.x.o.x.o.x.o.', 0.35)}, 0.7, 'hot', 0.12)
    s.real('brass', comp(ch, [(0, 0.4, 1), (1.5, 0.3, 0.85), (2, 0.4, 0.95), (3, 0.3, 0.8)], 65, 112, 3), 0.6, 0, 0.28, 'hot')
    s.real('violins', arp(ch, 0.25, 77, 89, 90, 'updown'), 0.4, -0.3, 0.3, 'hot', lead=0.04)
    return s


SONGS = {f.__name__: f for f in (gym, quarry, cancan, aqua, jul, sep, musette, noel)}
TAPES = {
    'seine': ('733783_7796757', '45ef4d90b636804005b103a7717f1f112e9b264e0da26bff65e055a97dbc7459'),
    'bells': ('501115_1661766', '3c8862006ceff8f69f707bc47d28187c47b87a9d7c5e1f59c9ad6dabfe96511b'),
    'montmartre': ('707975_2190378', 'ce15079bffd89cbff9ca5a9beb1036ff8ebb3b76104bfdbe8e1928f7efeabc6b'),
    'metro': ('656616_10443988', '57946e002b5e4425f478521e4e9cff9afd1102488ff3f6d78c98f636364c080c'),
    'terrace': ('148852_1897650', 'b4842f2b5fa253c180cadb147146580018e567b4575e70844e46df5a3fc1231f'),
}
BEDS = {  # as in ambience.py
    'butte': (24, -25, ('montmartre', 4, 0, 0.6), ('bells', 200, -8, 0.4)),
    'seine': (24, -23, ('seine', 2, 0, 0.6)),
    'metro': (24, -21, ('metro', 1, 0, 0.5)),
    'terrasse': (24, -22, ('terrace', 100, 0, 0.6), ('foyer', 10, -6, 0.6)),
}

if __name__ == '__main__':
    run('paris', SONGS, BEDS, TAPES)
