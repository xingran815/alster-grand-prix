"""The songs and places of Rome.

    python3 tools/audio/cities_rome.py [name ...]
"""
from south import *
from ambience import SOFTER
from cities import run


def new(name, *a, **k):
    return Band('rome-' + name, *a, **k)


def saltarello():
    """Along the Tiber: a saltarello, the leaping dance of the country around Rome, for mandolin, squeezebox and tambourine."""
    s = new('saltarello', 192, 32, 3, hall={'sec': 1.1, 'bright': 8000})
    k = 'D E F# G A B C#'
    a = line('''D5:1 F#5:.5 A5:1 F#5:.5 | E5:.5 F#5 E5 D5:1 A4:.5 | B4:1 D5:.5 G5:1 D5:.5 | F#5:.5 E5 D5 C#5:1 A4:.5 |
                D5:1 F#5:.5 A5:1 B5:.5 | A5:.5 F#5 D5 F#5:1 D5:.5 | G5:.5 F#5 E5 C#5 D5 E5 | D5:1 A4:.5 D5:1 r:.5''', 3, vel=98)
    b = line('''F#5:1.5 F#5:.5 G5 F#5 | E5:.5 F#5 E5 C#5:1 A#4:.5 | B4:.5 C#5 D5 E5 F#5 G5 | F#5:3 |
                B5:1 A5:.5 G5:1 D5:.5 | A5:1 G5:.5 F#5:1 D5:.5 | E5:.5 G5 F#5 E5 D5 C#5 | D5:2.5 A4:.5''', 3, 24, vel=98)
    ch = chords('D | D | G | A7 | D | Bm | Em A7 | D | Bm | F#7 | Bm | F#7 | G | D | Em A7 | D |' * 2, 3)
    a2, b2 = shift(a, 48), shift(b, 48)
    s.pluck('strumstick', tremolo(a + b + shift(a2, 0, 0, 0.8) + b2, 0.125, 2.0), 0.95, -0.12, 0.12, chain=MANDOLIN)
    s.pluck('strumstick', tremolo(along(a2 + b2, k, -2), 0.125, 2.0), 0.55, -0.5, 0.15, chain=MANDOLIN)
    s.sf(21, shift(b, 0, -12, 0.7) + a2 + b2, 0.55, 0.35, 0.14)
    s.sf(21, comp(ch, [(1, 0.25, 0.9), (2.5, 0.25, 0.8)], 62, 78, 3, bar=3), 0.26, 0.4, 0.12)
    s.sing('clarinet', along(b2, k, 2, 0.8) + between(along(a2, k, -4), 60, 72), 0.34, 0.15, 0.2)
    s.real('nylon', strum(ch, [(0.5, 0.4, 0.6, 'u'), (1, 0.45, 1, 'd'), (2, 0.4, 0.6, 'u'), (2.5, 0.45, 0.95, 'd')], 55, 76, 88, 4, bar=3), 0.55, 0.3, 0.12)
    s.pluck('bouzouki', comp(ch, [(1, 0.3, 0.9), (2.5, 0.3, 0.8)], 57, 84, 3, bar=3), 0.32, -0.45, 0.12)
    s.real('celliPizz', bassline(ch, [(0, 1, 0, 1), (1.5, 1, 7, 0.85)], 36, bar=3), 0.6, 0, 0.08)
    s.real('basses', bassline(ch, [(0, 0.9, 0, 0.9), (1.5, 0.7, 7, 0.7)], 28, bar=3), 0.22, 0.05, 0.08, lead=0.05)
    s.drums({'tamb': 'X...x.x...x.X...x.x.x.x.', 'shake': ('..o...o...o...o...o...o.', 0.5)}, 0.3, wet=0.12)
    s.drums({'frame': 'X.....x...o.X.....x.....'}, 0.34, wet=0.15)
    s.drums({'claps': '.' * 288 + '......x...........x...x.' * 4}, 0.16, wet=0.2)
    s.drums({'kick': 'X.....X.....', 'claps': ('......x.....', 0.8), 'tamb': ('x.o.x.x.o.x.', 0.5), 'fieldsnare': ('x.xox.x.xoxx', 0.35)}, 0.65, 'hot')
    s.real('fiddleShort', arp(ch, 0.5, 74, 88, 92, 'updown'), 0.5, -0.3, 0.2, 'hot')
    s.real('brassShort', comp(ch, [(0, 0.3, 1), (1, 0.25, 0.75), (1.5, 0.3, 0.9)], 62, 96, 3, bar=3), 0.4, 0.15, 0.18, 'hot')
    return s


def banda():
    """The city band marches along with the runners and the legions, in its best uniform and slightly too proud."""
    s = new('banda', 132, 16, hall={'sec': 1.5, 'bright': 7500}, lufs=-15.8, hot=-18.5)
    k = 'Bb C D Eb F G A'
    a = line('''F5:.75 F5:.25 F5:.5 D5 F5:1 Bb5 | A5:.5 G5 F5 E5 F5:2 | Eb5:.75 Eb5:.25 Eb5:.5 C5 Eb5:1 G5 | F5:.5 Eb5 D5 C5 D5:1 r |
                D5:.75 D5:.25 D5:.5 Bb4 D5:1 F5 | G5:.5 F5 D5 Bb4 G4:2 | E5:.5 G5 Bb5 G5 E5:1 C5 | F5:1 Eb5:.5 D5 C5:1 A4''', vel=98)
    b = line('''G5:1.5 F5:.5 Eb5:1 G5 | F5:1.5 D5:.5 Bb4:2 | A4:.5 C5 Eb5 F5 A5:1 G5 | F5:3 D5:.5 Eb5 |
                G5:1.5 Bb5:.5 G5:1 Eb5 | F5:1 D5 B4 D5 | Eb5:.5 D5 C5 G5 F5 Eb5 C5 A4 | Bb4:1 F5:.5 F5 Bb5:1 r''', at=32, vel=98)
    ch = chords('Bb | Bb | Cm | F7 | Bb | Gm | C7 | F7 | Eb | Bb | F7 | Bb | Eb | Bb/D G7 | Cm F7 | Bb')
    s.blow('trumpet', 'trumpetShort', a + b, 0.72, 0.12, 0.18)
    s.blow('clarinet', 'clarinetShort', shift(a, 0, 0, 0.9) + along(b, k, 2), 0.42, -0.35, 0.18)
    s.real('trumpet', [q for q in along(a, k, -2) if q[1] >= 1] + along(b, k, -2, 0.75), 0.3, 0.3, 0.2, tied=False, lead=0.06)
    s.real('horn', tune('D4:2 F4 | F4:3 D4:1 | Eb4:2 G4 | A4:2 F4 | F4 Bb4 | G4:3 F4:1 | E4:2 G4 | A4:1 Bb4 C5 A4 | Bb4:4 | D5:2 Bb4 | C5:3 Eb5:1 | D5:2 Bb4:1 C5 | Bb4:4 | Bb4:2 G4 | G4 A4 | Bb4:3 r:1', 0, 90, -12), 0.55, -0.15, 0.3, tied=True)
    s.real('tromboneShort', comp(ch, [(i + 0.5, 0.3, (0.85, 0.75, 0.9, 0.8)[i]) for i in range(4)], 56, 92, 3), 0.45, 0.4, 0.15)
    s.real('tubaShort', bassline(ch, [(0, 0.5, 0, 1), (1, 0.5, 0, 0.7), (2, 0.5, 7, 0.95), (3, 0.5, 0, 0.75)], 31), 0.6, 0.05, 0.1)
    s.real('tuba', bassline(ch, [(0, 0.9, 0, 0.9), (2, 0.9, 7, 0.8)], 31), 0.3, 0.05, 0.12, tied=False)
    trills = [(b0 + i * 0.125, 0.12, 77 + (2 if i % 2 else 0), 60 + 2 * i) for b0 in (6, 46) for i in range(12)]
    s.real('flute', trills + shift(b, 0, 12, 0.85) + tune('r:2 F6:.25 G6 F6 E6 F6:1 | r:4 | r:2 D6:.25 Eb6 D6 C6 D6:1 | r:4 | r:2 G6:.25 F6 D6 Bb5 G5:1', 0, 74), 0.32, -0.1, 0.25, lead=0.05)
    s.drums({'fieldsnare': 'X..xx.x.X..xx.xx' * 3 + 'X..xx.x.X.xoxxxX'}, 0.4, wet=0.15)
    s.drums({'bassdrum': 'X...o...X...o...'}, 0.42, wet=0.18)
    s.drums({'clash': '....x.......x...' * 7 + '....x.......X...', 'triangle': ('.' * 128 + 'x.x.x.x.x.x.x.x.' * 8, 0.25)}, 0.2, wet=0.2)
    s.sf(9, shift(b, 0, 12, 0.7), 0.13, 0.4, 0.3)
    s.drums({'kick': 'X.....x.X...x.x.', 'snare': ('....X..o....X.xx', 0.9), 'crash': ('X' + '.' * 63, 0.6), 'claps': ('....x.......x...', 0.5), 'hat': ('x.x.x.x.x.x.x.x.', 0.35)}, 0.75, 'hot', 0.12)
    s.real('brassShort', comp(ch, [(0, 0.35, 1), (1.5, 0.3, 0.85), (2, 0.35, 0.95), (3.5, 0.3, 0.9)], 66, 112, 3), 0.6, 0, 0.2, 'hot')
    s.real('flute', arp(ch, 0.25, 77, 94, 88, 'updown'), 0.3, -0.3, 0.25, 'hot', lead=0.04)
    return s


def vespa():
    """Ten thousand scooters on a summer morning: a twist of about 1962 for vibraphone, guitar, saxophone and organ."""
    s = new('vespa', 160, 20, hall={'sec': 1.0, 'bright': 8000}, swing=0.6)
    a = line('''E5:.5 G5 r A5:1 G5:.5 E5:1 | C#5:.5 E5 r G5:1 E5:.5 C#5:1 | D5:.5 F5 r A5:1 F5:.5 D5:1 | B4:.5 D5 F5 E5 D5:1 r |
                E5:.5 G5 r A5:1 G5:.5 C6:1 | Bb5:.5 A5 r G5:1 E5:.5 C#5:1 | D5:.5 F5 A5 C6 B5 A5 G5 F5 | E5:.5 C5 r C5:2.5''', vel=96)
    b = line('''A5:2 G5:.5 A5 C6:1 | G#5:3 F5:1 | G5:2 F#5:.5 G5 B5:1 | G5:1.5 E5:.5 C#5:2 |
                F5:1 A5 C6 A5 | B5:1.5 A5:.5 G5:1 F5 | E5:.5 G5 B5 G5 C#5 E5 G5 E5 | F5:.5 E5 D5 C5 B4:2''', at=32, vel=94)
    c = line('''E5:.5 C5 E5 G5 A5 G5 E5 C5 | C#5:.5 E5 G5 Bb5 A5 G5 E5 C#5 | D5:.5 F5 A5 F5 B4 D5 G5 F5 | E5:.5 G5 C6:1 B4:.5 D5 F5 A5''', at=64, vel=92)
    ch = chords('C6 | A7 | Dm7 | G7 | C6 | A7 | Dm7 G7 | C6 | Fmaj7 | Fm6 | Em7 | A7 | Dm7 | G7 | Em7 A7 | Dm7 G7 | C6 | A7 | Dm7 G7 | C6 G7')
    s.real('vibraphone', a + c + shift(b, 0, 0, 0.45), 0.85, -0.12, 0.18)
    s.sf(26, shift(a, 0, -12, 0.9) + shift(c, 0, -12, 0.6), 0.45, 0.3, 0.1)
    s.sing('sax', b, 0.7, 0.15, 0.22, vib=0.24)
    s.sf(26, comp(ch, [(1, 0.2, 0.9), (2.5, 0.25, 0.7), (3, 0.2, 0.95)], 60, 84, 4), 0.34, 0.45, 0.08)
    s.sf(17, comp(ch, [(0, 1.3, 0.8), (1.5, 0.3, 0.9), (3.5, 0.4, 0.9)], 65, 74, 3), 0.3, -0.45, 0.15)
    walk = []
    for at, d, q in ch:
        r, third, five = q.low(33), 3 if 3 in q.iv else 4, 7
        walk += [(at + i, 0.92, r + up, 100 - 7 * (i % 2)) for i, up in enumerate((0, third, five, five + 2)[:int(d)])]
    s.sf(32, walk, 0.8, 0, 0.04)
    s.drums({'ride': 'x...x.x.x...x.x.', 'snare': ('....x..o....x...' * 3 + '....x..o....x.xx', 0.55), 'kick': ('x.....x.x.......', 0.6), 'hat': ('....x.......x...', 0.35)}, 0.42, wet=0.1)
    s.drums({'tamb': '....x.......x...'}, 0.1, wet=0.12)
    s.real('strings', pads(between(ch, 32, 64), 67, 60, 3), 0.24, 0, 0.35)
    s.drums({'kick': 'X...x...X...x.x.', 'snare': ('..x.X.x...x.X.xx', 0.9), 'claps': ('....x.x.....x...', 0.6), 'crash': ('X' + '.' * 79, 0.5), 'tomhi': ('.' * 56 + 'xx......', 0.7)}, 0.72, 'hot', 0.1)
    s.real('brassShort', comp(ch, [(0.5, 0.25, 0.9), (1.5, 0.35, 1), (3, 0.25, 0.9)], 66, 104, 4), 0.55, 0.1, 0.18, 'hot')
    s.sf(17, arp(ch, 0.5, 72, 91, 88, 'updown'), 0.4, -0.35, 0.15, 'hot')
    return s


WAH = (pb.PeakFilter(1500, 11, 2.2), pb.HighpassFilter(420), pb.LowpassFilter(4200))


def notte():
    """The rally at the floodlit Colosseum: a chase the way Rome's film orchestras of the seventies played it."""
    s = new('notte', 118, 16, hall={'sec': 1.5, 'bright': 7500}, swing=0.08)
    ch = chords('Em7 | Em7 | A9 | A9 | Em7 | Em7 | Cmaj7 | B7 | Am9 | D9 | Gmaj7 | Cmaj7 | F#m7b5 | B7 | Em7 | B7')
    a = line('''B4:1.5 E5:.5 G5:2 | F#5:1 E5:.5 D5 E5:2 | C#5:1.5 E5:.5 A5:2 | G5:1 F#5:.5 E5 C#5:2 |
                B4:1.5 E5:.5 B5:2 | A5:1 G5:.5 F#5 G5:2 | C6:1.5 B5:.5 G5:2 | F#5:1 A5 D#5:2''', vel=94)
    b = line('''E5:.5 C5 B4 A4 C5:1 E5 | F#5:.5 D5 C5 A4 D5:1 F#5 | G5:.5 D5 B4 D5 G5:1 B5 | B5:1.5 A5:.5 G5:2 |
                A5:1 G5:.5 F#5 E5:1 C5 | D#5:1 F#5 A5 B5 | B5:3 G5:1 | F#5:2 D#5:1 B4''', at=32, vel=98)
    riff, low = [(0, 0.45, 0), (0.5, 0.2, 0), (1, 0.2, 3), (1.5, 0.2, 5), (1.75, 0.2, 6), (2, 0.45, 7), (2.75, 0.2, 10), (3.25, 0.2, 12), (3.5, 0.2, 10), (3.75, 0.2, 7)], []
    for at, d, q in ch:  # the riff on the two resting chords, a plainer line where the harmony moves
        r = q.low(28)
        low += [(at + b0, ln, r + up, 104 if b0 in (0, 2) else 86) for b0, ln, up in (riff if at < 24 else [(0, 0.45, 0), (0.75, 0.2, 0), (1.5, 0.45, 7), (2, 0.2, 12), (2.5, 0.2, 12), (3, 0.3, 7), (3.5, 0.3, 10 if 11 not in q.iv else 11)])]
    s.sf(33, low, 0.85, 0, 0.02)
    s.sing('flute', a, 0.55, 0.12, 0.28, vib=0.25, air=0.10)
    s.real('violins', shift(a, 0, 0, 0.6)[-12:] + b, 0.62, -0.35, 0.3, lead=0.07)
    s.real('violas', shift(b, 0, -12, 0.9), 0.34, 0.25, 0.3, lead=0.07)
    s.sf(6, arp(ch, 0.25, 64, 84, 78, 'skip'), 0.3, 0.45, 0.14)  # harpsichord
    s.sf(4, comp(ch, [(0, 0.6, 0.9), (1.75, 0.3, 0.8), (2.5, 0.9, 0.85)], 62, 80, 4), 0.42, -0.3, 0.12)
    s.sf(27, comp(ch, [(i * 0.25, 0.07, (0.5, 0.3, 0.9, 0.4, 0.35, 0.8, 0.3, 0.95, 0.5, 0.3, 0.9, 0.4, 0.35, 0.7, 0.9, 0.4)[i]) for i in range(16)], 67, 92, 3), 0.34, 0.5, 0.06, chain=WAH, width=0.2)
    s.real('horn', tune('r:4 | r:2 B3:2 | C#4:3 E4:1 | r:4 | r | r:2 D4 | E4:4 | D#4 | C4 | D4 | B3 | E4 | C4:2 E4 | D#4:4 | G4 | F#4', 0, 84), 0.36, -0.15, 0.4, tied=True)
    s.drums({'kick': 'X..x..x...x.....X..x..x...x..x..', 'snare': '....X..o.o..X..o....X..o.o..X.ox', 'hat': ('x.xxx.xxx.xxx.xx', 0.45)}, 0.68, wet=0.1)
    s.kit(0, {63: '..x...x....x..x.', 64: 'x..x....x.x.....', 62: '......o......o..'}, 0.3, wet=0.12)
    s.drums({'cymbal': 'X' + '.' * 127, 'shake': ('..x...x...x...x.', 0.4)}, 0.18, wet=0.25)
    s.drums({'crash': 'X' + '.' * 63, 'rim': ('....X.......X..x', 0.9), 'open': ('..x...x...x...x.', 0.45), 'tomhi': ('.' * 56 + 'xx......', 0.8), 'tommid': ('.' * 58 + 'xx....', 0.8), 'tomlow': ('.' * 60 + 'xxxx', 0.8), 'kick': ('X..x..x.X.x..x..', 0.9)}, 0.78, 'hot', 0.12)
    s.real('brassShort', comp(ch, [(0, 0.3, 1), (0.75, 0.2, 0.85), (1.75, 0.35, 1), (3.5, 0.2, 0.9)], 66, 112, 4), 0.65, 0, 0.2, 'hot')
    s.real('violins', arp(ch, 0.25, 76, 90, 90, 'updown'), 0.36, -0.3, 0.3, 'hot', lead=0.04)
    return s


def neve():
    """White flakes on a warm August night: strings, a piano and a mandolin that holds its breath."""
    s = new('neve', 80, 12, hall={'sec': 2.9, 'bright': 6000}, lufs=-18.5)
    s.breath, s.phrase = 0.07, 16
    a = line('''C5:1 F5:.5 G5 A5:2 | G5:1 F5:.5 E5 F5:2 | D5:1 F5:.5 A5 C6:1.5 Bb5:.5 | A5:1 G5 G5:2 |
                A5:1 C6:.5 Bb5 A5:2 | F5:1 A5:.5 G5 F5:2 | D5:1 Bb5:.5 A5 G5:1 F5 | E5:2 r:.5 C5 D5 E5 |
                F5:1.5 A5:.5 D6:2 | C6:1 A5:.5 G5 F#5:1 A5 | Bb5:1 G5:.5 F5 E5:1 G5 | F5:3 r:1''', vel=86, deep=0.2)
    ch = chords('Fadd9 | Dm9 | Bbmaj7 | Csus4 C | F/A | Dm7 | Gm9 | Csus4 C7 | Bbmaj7 | Am7 D7 | Gm9 C7 | Fadd9')
    s.sing('fiddle', between(a, 0, 16), 0.72, -0.2, 0.42, vib=0.12)
    s.real('violins', shift(between(a, 14, 48), 0, 0, 0.9), 0.95, -0.35, 0.42, tied=True)
    s.real('piano', shift(between(a, 0, 32), 0, 12, 0.6), 0.32, 0.1, 0.4)
    s.pluck('strumstick', tremolo(shift(between(a, 32, 48), 0, 0, 0.8) + tune('C5:2 A4 | A4:2 D5 | D5:3 F5:1 | E5:2 C5', 16, 66), 0.125, 0.9, 0.3), 0.4, 0.35, 0.35, chain=MANDOLIN)
    s.real('piano', arp(ch, 0.5, 50, 72, 52, 'updown'), 0.34, 0.05, 0.32)
    s.real('celli', tune('A3:2 C4 | A3:4 | F3:2 A3 | G3 E3 | C4:4 | A3:2 F3 | Bb3:3 D4:1 | C4:2 Bb3 | D4:4 | C4:2 A3:1 F#3 | G3:2 Bb3 | A3:4', 0, 76), 0.42, 0.3, 0.4, tied=True)
    s.real('strings', pads(ch, 63, 54, 3), 0.32, 0, 0.45)
    s.real('basses', bassline(ch, [(0, 3.8, 0, 0.75)], 28), 0.28, 0.2, 0.25)
    s.real('harp', roll(ch, 0.09, 57, 88, 62, 7), 0.3, -0.4, 0.45)
    s.real('handchimes', [(b, 2, m, 46 + 8 * (i % 3 == 0)) for i, (b, m) in enumerate(zip((1.5, 3, 5.5, 7.25, 10.5, 13, 15.5, 18, 19.5, 22.25, 25, 27.5, 30, 33.5, 35.25, 38, 41.5, 43, 45, 46.5), (84, 81, 86, 81, 89, 82, 84, 88, 84, 81, 86, 89, 84, 86, 89, 81, 86, 82, 84, 81)))], 0.16, 0.45, 0.6)  # flakes
    s.real('horn', tune('r:4 | r | r | r | C4 | D4 | D4 | C4 | F4 | E4:2 F#4 | G4 E4 | F4:4', 0, 62), 0.24, -0.3, 0.5, tied=True)
    return s


def temporale():
    """Hail and cloudburst: trembling strings, kettledrums and low brass."""
    s = new('temporale', 150, 20, hall={'sec': 2.8, 'bright': 5800}, lufs=-16)
    ch = chords('Dm | Dm | Bb | A7 | Dm | F | Gm | A7 | Gm | Dm | Eb | A7 | Bb | Gm | Em7b5 | A7 | Dm | Bb | Eb | A7')
    a = line('''D4:3 F4:1 | A4:2 G4:1 F4 | Bb4:3 A4:1 | C#4:4 | D4:2 F4 | C5:3 A4:1 | Bb4:2 G4:1 Bb4 | A4:4 |
                D5:3 Bb4:1 | A4:2 F4 | G4:2 Bb4:1 Eb5 | C#5:4 | D5:2 F5 | D5:1 Bb4 G4:2 | E4:1 G4 Bb4 D5 | C#5:2 E5 |
                D5:4 | F5:2 D5 | Eb5:2 G4 | A4:2 C#5''', vel=100)
    s.real('horn', shift(a, 0, -12), 0.8, -0.15, 0.35, tied=True)
    s.real('trombone', shift(a, 0, -12, 0.9), 0.5, 0.25, 0.3, tied=True)
    s.real('violins', shift(between(a, 32, 80), 0, 12, 0.9), 0.62, -0.4, 0.35, tied=True)
    s.real('tremble', pads(ch, 66, 84, 3), 0.55, -0.1, 0.3, tied=False)
    s.real('spiccato', comp(ch, [(i * 0.25, 0.15, 1 if i % 8 in (0, 3, 6) else 0.6) for i in range(16)], 52, 98, 2), 0.6, 0.3, 0.18, human=0.005)
    s.real('violinsShort', arp(ch, 0.25, 74, 91, 76, 'updown'), 0.34, -0.45, 0.25)
    hail = [(b0 + float(o), 0.2, int(m), int(v)) for b0 in range(0, 80, 2) for o, m, v in zip(np.sort(s.g.choice(8, 4, replace=False)) * 0.25, s.g.choice([86, 89, 93, 81, 85], 4), s.g.integers(40, 78, 4))]
    s.real('plucked', hail, 0.16, 0.5, 0.35)
    s.real('basses', bassline(ch, [(0, 2.4, 0, 1), (2.5, 1.4, 0, 0.9)], 28), 0.5, 0.35, 0.2, lead=0.06)
    s.real('tuba', bassline(ch, [(0, 1.8, 0, 1), (2.5, 0.9, 0, 0.85)], 29), 0.42, 0.2, 0.2, tied=False)
    s.real('timpani', bassline(ch, [(0, 1.2, 0, 1), (1.5, 0.5, 0, 0.7), (2.5, 0.5, 0, 0.8), (3, 0.9, 0, 0.75)], 40) + [(b0 + i * 0.125, 0.3, 45, 40 + 3 * i) for b0 in (14, 46, 78) for i in range(16)], 0.5, 0, 0.32)
    s.drums({'bassdrum': 'X.....x...x.....', 'tomlow': ('X.....x...x...x.', 0.5)}, 0.55, wet=0.3)
    s.drums({'cymbal': 'X' + '.' * 63}, 0.26, wet=0.3)
    s.sf(14, [(0, 6, 62, 92), (32, 6, 67, 92), (64, 6, 62, 96)], 0.16, 0.3, 0.6)
    s.drums({'kick': 'X..x..x.X..x..x.', 'rim': ('....X.......X..x', 0.8), 'tommid': ('..x..x....x..x..', 0.7), 'crash': ('X' + '.' * 31, 0.55), 'bassdrum': ('X..x..x.X..x..xx', 0.8)}, 0.75, 'hot', 0.2)
    s.real('brassShort', comp(ch, [(0, 0.35, 1), (0.75, 0.25, 0.85), (1.5, 0.35, 1), (3, 0.4, 0.95)], 60, 114, 3), 0.65, 0, 0.28, 'hot')
    s.real('violins', arp(ch, 0.25, 74, 88, 94, 'updown'), 0.4, -0.3, 0.3, 'hot', lead=0.04)
    return s


def fondo():
    """At the bottom of the Tiber, where green light falls on two thousand years of lost things."""
    s = new('fondo', 80, 10, hall={'sec': 4.4, 'bright': 4200}, lufs=-19)
    s.breath, s.phrase, s.melt = 0.06, 20, 0.0022
    ch = chords('Dm9 | Bbmaj7 | Gm9 | Asus4 A | Dm9 | Fmaj7 | Gm9 | Bbmaj7 | Ebmaj7 | Asus4 A7')
    a = line('''A4:1.5 C5:.5 E5:2 | D5:3 A4:1 | Bb4:1.5 D5:.5 F5:2 | E5:3 r:1 | A5:1.5 G5:.5 E5:2 | C5:3 E5:1 |
                D5:1.5 F5:.5 Bb5:2 | A5:3 F5:1 | G5:1.5 F5:.5 D5:2 | D5:2 C#5''', vel=74, deep=0.2)
    s.real('vibraphone', a, 0.75, 0.1, 0.5)
    s.real('celli', tune('r:4 | F3:4 | D3:2 F3 | E3:4 | r | A3 | Bb3 | F3:3 A3:1 | G3:4 | E3', 0, 72), 0.45, -0.25, 0.5, tied=True)
    s.real('strings', pads(ch, 57, 50, 3), 0.5, 0, 0.55)
    s.real('piano', roll(ch, 0.25, 45, 76, 50, 8, 3), 0.42, -0.2, 0.5)
    s.real('handchimes', [(b, 3, m, 50) for b, m in ((2.5, 81), (6, 77), (11, 82), (14.5, 76), (18, 84), (23, 79), (27.5, 77), (31, 81), (34, 82), (38.5, 73))], 0.2, 0.45, 0.7)
    s.real('harp', arp(ch, 0.5, 57, 81, 42, 'skip'), 0.24, 0.4, 0.5)
    s.real('basses', bassline(ch, [(0, 3.9, 0, 0.7)], 28), 0.36, 0, 0.3)
    s.drums({'bassdrum': 'o.....o.........' * 2}, 0.12, wet=0.5)  # a slow heart
    return s


def storni():
    """The starlings draw in the evening sky: a piano that never stops turning, and wide strings over it."""
    s = new('storni', 96, 12, hall={'sec': 3.2, 'bright': 6500}, lufs=-18)
    s.breath, s.phrase = 0.035, 16
    ch = chords('Eadd9 | B/D# | C#m7 | Amaj7 | E/G# | Amaj7 | F#m7 B7 | E | C#m7 | G#m7 | Amaj7 | Bsus4 B')
    a = line('''B4:3 E5:1 | D#5:3 F#5:1 | E5:1.5 G#5:.5 B5:2 | A5:1 G#5 E5:2 | B5:3 E6:1 | C#6:3 B5:1 | A5:1 B5:.5 C#6 B5:1 F#5 | G#5:4 |
                C#6:1.5 B5:.5 G#5:2 | B5:1.5 A5:.5 F#5:1 D#5 | E5:1 G#5 C#6 E6 | F#5:2 B4''', vel=88, deep=0.24, phrase=8)
    turn = [(at + i * 0.25, 0.4, m, 50 + 16 * (i % 8 == 0) + 7 * (i % 3 == 0) + 8 * np.sin(2 * np.pi * (at + i * 0.25) / 16)) for at, d, q in ch for ts in [q.tones(59, 88)] for i, m in enumerate([ts[(0, 2, 4, 3, 5, 4, 2, 1)[j % 8] % len(ts)] for j in range(int(d * 4))])]
    s.real('piano', turn, 0.48, 0.1, 0.32)
    s.real('piano', bassline(ch, [(0, 3.5, 0, 0.8), (2, 1.8, 12, 0.6)], 35), 0.36, -0.1, 0.3)
    s.real('violins', a, 1.05, -0.3, 0.42, tied=True)
    s.real('violas', along(a, 'E F# G# A B C# D#', -5, 0.8), 0.26, 0.2, 0.42, tied=True)
    s.real('celli', tune('G#3:4 | F#3 | E3:2 G#3 | A3:4 | G#3:3 B3:1 | C#4:4 | A3:2 D#4 | E4:4 | E4 | D#4 | C#4:2 E4 | E4 D#4', 0, 82), 0.5, 0.35, 0.4, tied=True)
    s.real('strings', pads(ch, 62, 50, 3), 0.26, 0, 0.5)
    s.real('basses', bassline(ch, [(0, 3.9, 0, 0.8)], 28), 0.34, 0.2, 0.25)
    flock = lambda at, top, n, v: [(at + i * 0.125, 0.14, m, v + 14 * np.sin(np.pi * i / n)) for i, m in enumerate([m for m in range(60, 100) if m % 12 in (4, 6, 8, 11, 1) and m <= top][-n:])]
    s.real('flute', flock(2, 88, 10, 50) + flock(11, 92, 12, 52) + flock(18.5, 90, 10, 54) + flock(26, 95, 12, 58) + flock(34.5, 92, 10, 54) + flock(42, 95, 12, 58), 0.24, 0.45, 0.45, lead=0.05)
    s.real('clarinet', flock(6, 80, 10, 50) + flock(14.5, 83, 10, 52) + flock(22.5, 80, 12, 52) + flock(30.5, 83, 12, 56) + flock(38, 80, 12, 54), 0.2, -0.45, 0.45, lead=0.05)
    s.real('horn', tune('r:4 | r | r | r | E4 | E4 | C#4:2 B3 | B3:4 | E4 | D#4 | C#4 | B3', 0, 72), 0.34, -0.15, 0.5, tied=True)
    s.real('harp', roll(ch, 0.08, 56, 92, 60, 8), 0.24, -0.4, 0.45)
    return s


def natale():
    """Home at Christmas: a pastorale as the shepherds' pipers brought it to Rome in Advent, with mandolins, and then with all the bells."""
    s = new('natale', 168, 28, 3, hall={'sec': 2.3, 'bright': 7200}, lufs=-15.5, hot=-18)
    k = 'D E F# G A B C#'
    a = line('''A5:1 G5:.5 F#5:1 A5:.5 | B5:1 A5:.5 F#5:1.5 | G5:1 A5:.5 B5:1 D6:.5 | C#6:1 B5:.5 A5:1.5 |
                D6:1 C#6:.5 B5:1 A5:.5 | F#5:.5 G5 A5 B5:1 F#5:.5 | G5:1 F#5:.5 E5:1 C#5:.5 | D5:2.5 A5:.5''', 3, vel=94)
    b = line('''B5:1.5 D6:1 B5:.5 | A5:1.5 F#5 | G5:1 F#5:.5 E5:1 G5:.5 | F#5:1 E5:.5 E5:1.5 |
                B5:1 C#6:.5 D6:1 E6:.5 | F#6:1 D6:.5 A5:1.5 | G5:.5 A5 B5 C#6 D6 E6 | C#6:1.5 A5''', 3, 24, vel=98)
    end = line('D6:1.5 F#6:1 D6:.5 | B5:1.5 D6:1 B5:.5 | A5:.5 F#5 A5 D6 A5 F#5 | E5:1 F#5:.5 G5:1 E5:.5', 3, 72, vel=100)
    va = 'D | D | G | A | D | Bm | Em A7 | D |'
    ch = chords(va + 'G | D | Em | A7 | G | D/F# | Em A7 | A7 |' + va + 'D | G | D | A7', 3)
    a2, big = shift(a, 48), between(ch, 24, 84)
    s.sing('oboe', a, 0.62, 0.1, 0.32, vib=0.1)
    s.real('oboe', along(a, k, -2, 0.7), 0.3, 0.3, 0.32, tied=True)
    s.real('celli', [(i * 3, 3, m, 74) for i in range(8) for m in (50, 57)], 0.36, 0.2, 0.3, tied=False)  # the drone
    s.real('bassoon', [(i * 3, 3, m, 66) for i in range(8) for m in (38, 45)], 0.24, 0.25, 0.3, tied=False)
    s.pluck('strumstick', shift(a, 0, -12, 0.75) + tremolo(shift(b + a2 + end, 0, -12), 0.125, 1.5), 0.62, -0.3, 0.2, chain=MANDOLIN)
    s.pluck('strumstick', arp(ch, 0.5, 57, 76, 76, 'updown'), 0.36, 0.45, 0.2, chain=MANDOLIN)
    s.real('nylon', strum(ch, [(1, 0.45, 0.8, 'u'), (1.5, 0.45, 1, 'd'), (2.5, 0.45, 0.8, 'u')], 50, 74, 82, 5, bar=3), 0.36, 0.3, 0.18)
    s.real('violins', b + a2 + end, 0.85, -0.35, 0.3, lead=0.07)
    s.real('trumpet', shift(a2, 0, -12, 0.95) + shift(end, 0, -12), 0.5, 0.2, 0.3, tied=False)
    s.real('horn', tune('B3:3 | A3 | G3:1.5 B3 | C#4:3 | D4 | D4 | B3:1.5 E4 | C#4:3 | F#4 | F#4 | G4 | E4 | F#4 | D4 | B3:1.5 C#4 | D4:3 | F#4 | G4 | F#4 | E4', 24, 88), 0.55, -0.2, 0.38, tied=True)
    s.real('trombone', pads(big, 55, 76, 3, 0.95), 0.34, 0.35, 0.3)
    s.real('tuba', bassline(big, [(0, 1.3, 0, 1), (1.5, 1, 7, 0.8)], 31, bar=3), 0.38, 0.3, 0.2)
    s.real('basses', bassline(ch, [(0, 1.4, 0, 1), (1.5, 1.2, 0, 0.75)], 28, bar=3), 0.36, 0.3, 0.18, lead=0.06)
    s.real('spiccato', comp(big, [(i * 0.5, 0.2, 1 if i % 3 == 0 else 0.65) for i in range(6)], 57, 90, 3, bar=3), 0.42, 0.3, 0.2, human=0.005)
    s.real('flute', arp(big, 0.5, 78, 95, 66, 'updown'), 0.24, 0.1, 0.35, lead=0.05)
    s.real('glockenspiel', shift(a2 + end, 0, 12, 0.75), 0.15, 0.4, 0.4)
    s.real('chimes', tune('D5:3 | A4 | G4 | A4 | D5 | B4 | G4:1.5 A4 | D5:3 | D5 | G4 | A4 | E5', 48, 96), 0.3, 0.4, 0.5)
    s.real('handchimes', arp(between(ch, 0, 24), 1.5, 74, 88, 56, 'up'), 0.18, 0.45, 0.5)
    s.real('timpani', bassline(between(ch, 48, 84), [(0, 1.2, 0, 1), (1.5, 0.8, 0, 0.75)], 40, bar=3) + [(45 + i * 0.125, 0.3, 45, 44 + 2.4 * i) for i in range(24)], 0.4, 0, 0.32)
    s.drums({'tamb': 'x...o.x...o.', 'triangle': ('x.....x.....', 0.4)}, 0.14, wet=0.25)
    s.drums({'frame': 'x.....o.....'}, 0.2, wet=0.2)
    s.drums({'cymbal': '.' * 96 + 'X' + '.' * 95 + 'X' + '.' * 143}, 0.3, wet=0.3)
    s.kit(48, {83: 'x...o.x...o.'}, 0.12, wet=0.25)
    s.drums({'kick': 'X.....X.....', 'snare': ('......X...xx', 0.85), 'hat': ('x.o.o.x.o.o.', 0.35), 'crash': ('X' + '.' * 47, 0.6), 'tamb': ('x.o.x.x.o.x.', 0.4)}, 0.68, 'hot', 0.12)
    s.real('brassShort', comp(ch, [(0, 0.4, 1), (1, 0.3, 0.8), (1.5, 0.4, 0.95), (2.5, 0.3, 0.85)], 64, 110, 3, bar=3), 0.6, 0, 0.28, 'hot')
    s.real('violins', arp(ch, 0.25, 78, 90, 90, 'updown'), 0.36, -0.3, 0.3, 'hot', lead=0.04)
    return s


SONGS = {f.__name__: f for f in (saltarello, banda, vespa, notte, neve, temporale, fondo, storni, natale)}
TAPES = {
    'trevi': ('813170_15413567', '1ab4bdb7ea6f9fc9a28bc087eb9da1e81f41ef46ea6afc23e834fb623c913905'),
    'square': ('861594_15636277', 'c17b181ab930652a74799822b19c616949af2a6dcbaafc4d3f58e4fb4a9d5df8'),
    'river': ('733783_7796757', '45ef4d90b636804005b103a7717f1f112e9b264e0da26bff65e055a97dbc7459'),
    'park': ('402701_6995752', '867c3aab16c9e9c306d1fe6d24d03d8858bd4b3d2923f4be396303a65edc025a'),
    'wet-street': ('592542_13268463', '55255348dfe9f1d53232de8fb9090532799e0a263edddbff8e3479d58d184e65'),
    'thunder': ('209325_3688782', '4b30808ba8c8164f3a190f68c4d834e369196a997adab276cbc9dce1519f8258'),
    'starlings': ('796247_11519060', '194174b80cdbe2f88b8290c64a13c08e3e86b2e5214b38461f5a22f1422fe982'),
    'roost': ('717445_97550', '4c944dfe2f8b04b4930151a05cf2a115c2b0378cb9b2931dcc6bec8c2946a410'),
    'vendors': ('159614_804763', '645e7a4ce63bcb1f0cdf911a36df65b212a0b931fe0abd53e8bf502bbf646917'),
}
BEDS = {  # as in ambience.py
    'fontana': (24, -23, ('trevi', 3, 0, 0.6), ('square', 8, -2, 0.6)),
    'tevere': (24, -24, ('river', 30, 0, 0.6), ('park', 12, -8, 0.8)),
    'acquazzone': (24, -21, ('wet-street', 40, 0, 0.6), ('thunder', 12, 0, 0.35), ('storm', 60, -3, 0.5)),
    'stormo': (24, -25, ('starlings', 70, 0, 0.6), ('roost', 205, -5, 0.6)),
    'mercato': (24, -23, ('square', 4, 0, 0.6), ('vendors', 86, -3, 0.8), ('trevi', 3, -8, 0.6)),
}
SOFTER['rome-stormo'] = -7

if __name__ == '__main__':
    run('rome', SONGS, BEDS, TAPES)
