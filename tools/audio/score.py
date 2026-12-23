"""Writing music as text: notes, chords, patterns, sampled parts, loops with two layers.

A song is one seamless loop in two layers of equal length. `base` always plays. `hot` is added
by the game for boosts, stunts and close racing.
"""
import hashlib, os, re, subprocess
import numpy as np
import mido
import pedalboard as pb
from dsp import *
from real import CACHE, STRUCK, fit, note, player, spoken, stroke

FONT = os.environ.get('SOUNDFONT', '/usr/share/sounds/sf2/MuseScore_General_Full.sf2')
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
# Except add9, chords with a major seventh or ninth leave the root to the bass, which keeps close voicings clean.
QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'maj7': (4, 7, 11), 'm7': (0, 3, 7, 10), 'sus4': (0, 5, 7),
        '6': (0, 4, 7, 9), '9': (4, 7, 10, 14), 'm9': (3, 7, 10, 14), 'maj9': (4, 7, 11, 14), 'add9': (0, 4, 7, 14),
        '5': (0, 7, 12)}
ROLL = 0.3  # seconds a part may start before its beat, for instruments that speak slowly
RECORDED = {(48, 0): 'strings', (49, 0): 'strings', (48, 20): 'strings', (48, 25): 'strings', (48, 40): 'strings', (60, 0): 'horn', (61, 0): 'brass', (56, 0): 'trumpet', (57, 0): 'trombone',
            (58, 0): 'tuba', (42, 0): 'celli', (43, 0): 'basses', (45, 0): 'plucked', (73, 0): 'flute', (72, 0): 'flute', (71, 0): 'clarinet', (68, 0): 'oboe', (46, 0): 'harp',
            (9, 0): 'glockenspiel', (12, 0): 'marimba', (0, 0): 'piano', (0, 8): 'piano', (1, 0): 'piano', (47, 0): 'timpani'}  # sound font programs we have real recordings for
DRUM = {36: 'kick', 38: 'snare', 37: 'stick', 42: 'hat', 46: 'open', 44: 'hat', 49: 'crash', 57: 'crash', 51: 'ride', 50: 'tomhi', 47: 'tommid', 45: 'tomlow', 81: 'triangle'}


def pitch(s):
    m = re.fullmatch(r'([A-G])([#b]*)(-?\d)', s)
    return PC[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)


def tune(text, at=0.0, vel=92, tr=0, unit=1.0):
    """'D5:1.5 A4:.5 r:1 | C5+E5' to (beat, length, midi, velocity). '!' accents; length repeats if left out."""
    out, d = [], 1.0
    for w in text.replace('|', ' ').split():
        acc = w.endswith('!')
        name, _, ln = w.rstrip('!').partition(':')
        d = float(ln) if ln else d
        if name != 'r':
            out += [(at, d * unit, pitch(p) + tr, vel + 14 * acc) for p in name.split('+')]
        at += d * unit
    return out


def shift(notes, beats=0.0, tr=0, g=1.0):
    return [(b + beats, d, m + tr, min(127, v * g)) for b, d, m, v in notes]


class Chord:
    def __init__(self, s):
        m = re.fullmatch(r'([A-G][#b]?)([^/]*)(?:/([A-G][#b]?))?', s)
        pc = lambda n: (PC[n[0]] + n.count('#') - n.count('b')) % 12
        self.root, self.iv = pc(m[1]), QUAL[m[2]]
        self.bass = pc(m[3]) if m[3] else self.root

    def low(self, lo=28):
        return lo + (self.bass - lo) % 12

    def tones(self, lo, hi):
        pcs = {(self.root + i) % 12 for i in self.iv}
        return [m for m in range(lo, hi + 1) if m % 12 in pcs]

    def voicing(self, center=62, prev=None, size=None):
        """Close position near `center`, moving as little as possible from `prev`."""
        pcs = [(self.root + i) % 12 for i in self.iv][:size]
        best = None
        for inv in range(len(pcs)):
            for o in (-24, -12, 0, 12):
                v, m = [], center + o
                for p in pcs[inv:] + pcs[:inv]:
                    m += (p - m) % 12 or (12 if v else 0)
                    v.append(m)
                c = abs(np.mean(v) - center) + (sum(min(abs(a - b) for b in prev) for a in v) * 0.6 if prev else 0)
                if best is None or c < best[0]:
                    best = (c, v)
        return best[1]


def chords(text, bar=4):
    """'D | Bm G | A' to [(beat, length, Chord)]; chords in a bar share it equally."""
    out, at = [], 0.0
    for b in text.strip().strip('|').split('|'):
        ws = b.split()
        for w in ws:
            out.append((at, bar / len(ws), Chord(w)))
            at += bar / len(ws)
    return out


def pads(prog, center=62, vel=70, size=None, legato=1.0):
    out, prev = [], None
    for at, d, c in prog:
        prev = c.voicing(center, prev, size)
        out += [(at, d * legato, m, vel) for m in prev]
    return out


def comp(prog, hits, center=62, vel=88, size=None, bar=4):
    """Chord stabs: hits = [(beat in bar, length, velocity scale)]."""
    out, prev, last = [], None, None
    for at, d, c in prog:
        if c is not last:
            prev, last = c.voicing(center, prev, size), c
        for k in range(int(np.floor(at / bar)), int(np.ceil((at + d) / bar))):
            for h, ln, g in hits:
                if at <= k * bar + h < at + d - 1e-6:
                    out += [(k * bar + h, ln, m, vel * g) for m in prev]
    return out


def arp(prog, step=0.5, lo=60, hi=79, vel=78, order='up', length=1.0):
    out = []
    for at, d, c in prog:
        ts = c.tones(lo, hi)
        seq = {'up': ts, 'down': ts[::-1], 'updown': ts + ts[-2:0:-1], 'skip': ts[::2] + ts[1::2]}[order]
        for k in range(int(round(d / step))):
            out.append((at + k * step, step * length, seq[k % len(seq)], vel * (1.12 if k % 4 == 0 else 0.92)))
    return out


def bassline(prog, hits, lo=28, vel=96, bar=4):
    """hits = [(beat in bar, length, semitones above the root, velocity scale)]."""
    out = []
    for at, d, c in prog:
        for k in range(int(np.floor(at / bar)), int(np.ceil((at + d) / bar))):
            for h, ln, up, g in hits:
                if at <= k * bar + h < at + d - 1e-6:
                    out.append((k * bar + h, ln, c.low(lo) + up, vel * g))
    return out


def steps(pattern, step=0.25):
    """'x..o' to [(beat, velocity 0..1)]: X loud, x normal, o soft."""
    lv = {'X': 1.0, 'x': 0.8, 'o': 0.45}
    return [(i * step, lv[c]) for i, c in enumerate(pattern) if c in lv]


LAGS = {}


def level(x):
    """Gain that brings a part to a common loudness, so mix numbers mean the same for every instrument."""
    return db(-20 - loudness(x))


class Song:
    def __init__(self, name, bpm, bars, bar=4, hall=None, swing=0.0, lufs=-16.0, hot=-19.0):
        self.name, self.bpm, self.bars, self.bar, self.swing = name, bpm, bars, bar, swing
        self.beats = bars * bar
        self.n = int(round(self.beats * 60 / bpm * SR))
        self.ir = room(**{'sec': 2.0, **(hall or {})})
        self.buf = {k: np.zeros((self.n + 8 * SR, 2)) for k in ('base', 'hot', 'base.wet', 'hot.wet', 'base.duck', 'hot.duck')}
        self.kicks, self.lufs, self.hot, self.depth, self.g = [], lufs, hot, 0.0, rng(name)
        self.melt = 0.0  # seconds the pitch sways, like a warped tape

    def at(self, beat):
        """Beat to sample, with swing on the off eighths."""
        f = beat % 1
        if self.swing and 0.01 < f < 0.99:
            m = 0.5 + self.swing * 0.17
            beat = np.floor(beat) + (f / 0.5 * m if f < 0.5 else m + (f - 0.5) / 0.5 * (1 - m))
        return beat * 60 / self.bpm * SR

    def add(self, x, beat, g=1.0, p=0.0, wet=0.15, stem='base', duck=False):
        self._mix(x, self.at(beat % self.beats), g, p, wet, stem, duck)

    def _mix(self, x, i, g, p, wet, stem, duck):
        x, i = pan(x, p) * g, i + n_(ROLL)
        put(self.buf[stem + ('.duck' if duck else '')], x, i)
        if wet:
            put(self.buf[stem + '.wet'], x, i, wet)

    def sf(self, prog, notes, g=1.0, p=0.0, wet=0.2, stem='base', bank=0, duck=False, human=0.006, chain=(), width=None):
        """Play notes on a General MIDI instrument: a recorded one if we have it, else the sound font's."""
        if (prog, bank) in RECORDED and not chain:
            return self.real(RECORDED[prog, bank], notes, g, p, wet, stem, duck=duck)
        x = self.sampled(prog, notes, bank, human)
        if width is not None:
            mid = x.mean(1, keepdims=True)
            x = mid + (x - mid) * width
        if chain:
            x = fx(x, *chain)
        self._mix(x * level(x), -n_(ROLL), g, p, wet, stem, duck)

    def real(self, inst, notes, g=1.0, p=0.0, wet=0.3, stem='base', tied=None, human=0.007, lead=None, chain=(), duck=False):
        """Play notes on a recorded instrument. tied: a melody whose touching notes join up."""
        part = np.zeros((self.n + 10 * SR, 2))
        end, drift, octave = {}, 0.0, fit(inst, [q[2] for q in notes])
        order = sorted(notes, key=lambda q: q[0])
        if tied is None:  # a single line of notes that touch is sung in one breath
            tied = len({round(q[0], 3) for q in order}) == len(order) and inst not in STRUCK | {'strings', 'plucked'}
        if lead is None:  # quick notes need a quick bow
            lead = float(np.clip(0.4 * np.median([q[1] for q in order]) * 60 / self.bpm, 0.05, 0.18))
        for i, (b, d, m, v) in enumerate(order):
            who, m = player(inst, int(m) + octave)
            drift = 0.7 * drift + self.g.normal(0, human * 0.7)  # players lean early or late together, not note by note
            s = self.at(b % self.beats) / SR + drift
            sec = max(0.05, self.at(b % self.beats + d) / SR - self.at(b % self.beats) / SR)
            join = tied and abs(b - end.get(who, -9)) < 0.02
            x, pre = note(who, m, sec + 0.03 * tied, float(np.clip(v / 127 + self.g.normal(0, 0.025), 0.12, 1)), i, join, lead)
            put(part, x, (s + ROLL) * SR - pre)
            end[who] = b + d
        x = fx(part, *chain) if chain else part
        self._mix(x * level(x), -n_(ROLL), g, p, wet, stem, duck)

    def drums(self, lines, g=1.0, stem='base', wet=0.12, bars=None, step=0.25, human=0.004):
        """Recorded drums. lines = {drum: pattern}, mixed as one kit so a fill keeps its balance."""
        part, drift = np.zeros((self.n + 10 * SR, 2)), {}
        for name, pat in lines.items():
            loud = 1.0
            if isinstance(pat, tuple):
                pat, loud = pat
            span = len(pat) * step
            for k in range(int(np.ceil(self.beats / span - 1e-6))):
                for b, v in steps(pat, step):
                    at = k * span + b
                    if at < self.beats and (bars is None or int(at // self.bar) in bars):
                        drift.setdefault(at, self.g.normal(0, human))
                        x, pre = stroke(name, np.clip(v + self.g.normal(0, 0.05), 0.1, 1), self.g)
                        put(part, x, self.at(at) + (drift[at] + self.g.normal(0, 0.0015) + ROLL) * SR - pre, loud)
        self._mix(part * level(part), -n_(ROLL), g, 0, wet, stem, False)

    def lag(self, prog, bank, m):
        """Seconds until a sound font instrument is heard, measured on a test note."""
        if bank == 128:
            return 0.0
        key = (prog, bank, int(np.clip(round(m / 12) * 12, 36, 84)))
        if key not in LAGS:
            x = np.abs(self._font([(0, 1, key[2], 96), (0.6, 0, key[2], 0)], prog, bank)).max(1)
            LAGS[key] = min(0.16, spoken(np.convolve(x, np.ones(441) / 441, 'same')) / SR)
        return LAGS[key]

    def sampled(self, prog, notes, bank, human):
        ev = []
        for b, d, m, v in notes:
            s = self.at(b % self.beats) / SR + self.g.normal(0, human) + ROLL - self.lag(prog, bank, m)
            e = s + max(0.03, d * 60 / self.bpm - 0.012)
            v = int(np.clip(v + self.g.normal(0, 4), 1, 127))
            ev += [(s, 1, int(m), v), (e, 0, int(m), 0)]
        return self._font(ev, prog, bank)

    def _font(self, ev, prog, bank):
        """Render (seconds, on, midi, velocity) events with the sound font."""
        ev, tick = sorted(ev, key=lambda q: (q[0], q[1])), 960
        mid = mido.MidiFile(ticks_per_beat=tick)
        tr = mido.MidiTrack()
        mid.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=500000))
        ch = 9 if bank == 128 else 0
        tr.append(mido.Message('program_change', channel=ch, program=prog))
        now = 0
        for s, on, m, v in ev:
            k = int(round(s * 2 * tick))
            tr.append(mido.Message('note_on', channel=ch, note=m, velocity=v if on else 0, time=k - now))
            now = k
        tr.append(mido.Message('control_change', channel=ch, control=20, value=0, time=5 * 2 * tick))
        os.makedirs(CACHE, exist_ok=True)
        key = hashlib.md5(repr([(q.type, q.time, getattr(q, 'note', prog), getattr(q, 'velocity', 0)) for q in tr] + [bank]).encode()).hexdigest()
        path = os.path.join(CACHE, key + '.f32')
        tmp = f'{path}.{os.getpid()}'  # songs are made in parallel and may need the same part
        if not os.path.exists(path):
            mid.save(tmp + '.mid')
            subprocess.run(['fluidsynth', '-niq', '-R0', '-C0', '-g0.6', f'-r{SR}', '-o', 'synth.polyphony=512', '-O', 'float', '-T', 'raw', '-F', tmp, FONT, tmp + '.mid'],
                           check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            os.remove(tmp + '.mid')
            os.replace(tmp, path)
        return np.fromfile(path, '<f4').reshape(-1, 2).astype(float)

    def play(self, voice, notes, g=1.0, p=0.0, wet=0.15, stem='base', duck=False, glide=False):
        """Play notes on a synthesised voice: voice(midi, seconds[, previous midi])."""
        prev, memo, part = None, {}, np.zeros((self.n + 8 * SR, 2))
        for b, d, m, v in sorted(notes):
            k = (m, round(d, 3), prev if glide else 0)
            if k not in memo:
                memo[k] = voice(m, d * 60 / self.bpm, prev) if glide else voice(m, d * 60 / self.bpm)
            put(part, pan(memo[k]), self.at(b % self.beats), (v / 100) ** 1.4)
            prev = m
        self.add(part * level(part), 0, g, p, wet, stem, duck)

    def hit(self, sounds, pattern, g=1.0, p=0.0, wet=0.06, stem='base', step=0.25, bars=None, kick=False):
        """Repeat a drum pattern through the loop. sounds: one sound or takes to rotate."""
        sounds = sounds if isinstance(sounds, list) else [sounds]
        pat = steps(pattern, step)
        span = len(pattern) * step
        i = 0
        for k in range(int(np.ceil(self.beats / span - 1e-6))):
            for b, v in pat:
                at = k * span + b
                if at < self.beats and (bars is None or int(at // self.bar) in bars):
                    self.add(sounds[i % len(sounds)], at, g * v * self.g.uniform(0.9, 1.05), p, wet, stem)
                    i += 1
                    if kick and v > 0.5:
                        self.kicks.append(at)

    def kit(self, prog, lines, g=1.0, stem='base', bars=None, wet=0.08):
        """Drums by General MIDI key: {key: pattern}. The kit is recorded, hand percussion comes from the sound font."""
        real = {DRUM[k]: v for k, v in lines.items() if k in DRUM}
        if real:
            self.drums(real, g, stem, max(wet, 0.1), bars)
        notes = []
        for key, pat in lines.items():
            if key in DRUM:
                continue
            span = len(pat) / 4
            for k in range(int(np.ceil(self.beats / span - 1e-6))):
                notes += [(k * span + b, 0.2, key, 118 * v) for b, v in steps(pat)
                          if k * span + b < self.beats and (bars is None or int((k * span + b) // self.bar) in bars)]
        if notes:
            self.sf(prog, sorted(notes), g * (0.6 if real else 1), 0, wet, stem, bank=128, human=0.003)

    def wrap(self, x):
        """Fold everything ringing past the end back onto the start."""
        y = x[:self.n].copy()
        for i in range(self.n, len(x), self.n):
            t = x[i:i + self.n]
            y[:len(t)] += t
        return np.roll(y, -n_(ROLL), 0)

    def pump(self):
        """Gain curve that dips on each kick."""
        e = np.ones(self.n)
        d = 1 - self.depth * np.exp(-t_(0.45) / 0.11) * np.minimum(1, t_(0.45) / 0.004)
        for b in self.kicks:
            i = int(self.at(b % self.beats))
            idx = (np.arange(len(d)) + i) % self.n
            e[idx] = np.minimum(e[idx], d)
        return e[:, None]

    def finish(self):
        """Mix, master and write both layers."""
        out = {}
        pump = self.pump()
        for stem, target in (('base', self.lufs), ('hot', self.hot)):
            wet = reverb(self.buf[stem + '.wet'], self.ir)
            x = self.wrap(self.buf[stem]) + self.wrap(self.buf[stem + '.duck']) * pump + self.wrap(wet) * (0.4 + 0.6 * pump)
            if np.abs(x).max() < 1e-6:
                continue
            if self.melt:
                t = np.arange(self.n)
                sway = self.melt * SR * np.sin(2 * np.pi * round(self.n / SR * 0.6) * t / self.n)
                x = np.stack([np.interp(t + sway, t, c, period=self.n) for c in x.T], 1)
            x = np.concatenate([x[-3 * SR:], x])  # let filters and compressors settle before the loop starts
            x = x * db(-18 - loudness(x))
            x = fx(x, pb.HighpassFilter(34), pb.PeakFilter(320, -1.5, 0.8), pb.HighShelfFilter(7000, 2.0),
                   pb.Compressor(threshold_db=-18, ratio=2.0, attack_ms=25, release_ms=160))
            side = x - x.mean(1, keepdims=True)
            x = x - filt(side, 'low', 140)  # keep the bass in the middle
            x = x * db(target - loudness(x))
            x = limit(x, -1.5 if stem == 'base' else -3)[3 * SR:]
            out[stem] = x[:self.n]
        for stem, x in out.items():
            save_loop(f'music/{self.name}' + ('' if stem == 'base' else '-hot'), x, q=5 if stem == 'base' else 6)
        return {'len': self.n / SR, 'hot': 'hot' in out, 'bar': self.bar * 60 / self.bpm}
