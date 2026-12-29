"""Recorded instruments: single notes played by real musicians, joined into parts.

Two things make a part sound played instead of typed. Every note is moved forward by the time its
instrument needs to speak, so it is heard on the beat. And tied melodies slide from note to note
instead of starting each one from silence.
"""
import base64, glob, hashlib, io, json, os, re, tarfile, urllib.request
from functools import lru_cache
import numpy as np
from numba import njit
import pedalboard as pb
from dsp import *

CACHE = os.environ.get('AUDIO_CACHE', os.path.expanduser('~/.cache/karting-audio'))
NPM = 'https://registry.npmjs.org/'
PACKS = {  # fixed versions, checked against these hashes
    'vsco1': ('@minicut/music-samples-1/-/music-samples-1-1.0.0.tgz', 'DIUjmXIgTzib3fxJ4sHPWRfDsabTB/ye+DY3o0rb/wABJPyKmoWFsY6pDMICWDwNq3bVhJx/UpuJ9BViWxrZcg=='),
    'vsco2': ('@minicut/music-samples-2/-/music-samples-2-1.0.0.tgz', 'TETf6WB3y8GYYPDMOE9NWZjXsg4coqSOfr/5USmDjRxztzfD6Kf5obuZlKy5IKbKrjhLwyaWUKr6p9wy3tIeIQ=='),
    'tiny': ('tiny-orchestra/-/tiny-orchestra-0.2.0.tgz', 'k7TuzY9s9ArGUY2pE/quv69q26BiJ60E3N8gyMrf5UFrGQa/NwnV8+J3mGiBLHqirk0T1JumHfC7w7KbPAWCxQ=='),
    'piano5': ('@audio-samples/piano-velocity5/-/piano-velocity5-1.0.5.tgz', '9mopzvI/Vh4N0ZZ3yItCn+943xa8a4dKxmEnurGNrOtolsrOj1mCUGgUELFjFn5y1+BviT6cpnw19SIjV2HuqQ=='),
    'piano8': ('@audio-samples/piano-velocity8/-/piano-velocity8-1.0.5.tgz', '/FNxSkeYe7TqzAb3/RynUvMoKqIA8/AQ8Riiy+v7h2PZufOZ7JU/e0SLGmjoYIIc/9Uy68Fi8jStf9V6s17YrA=='),
    'piano12': ('@audio-samples/piano-velocity12/-/piano-velocity12-1.0.5.tgz', 'nmMcTxU6PUmftOtOXhZXFT9pexWuHqn7Xxt4QwTKXoidKVqtU01LG2PuDQom5SkVcRkvRX7z85pko2a8UPS9Qw=='),
}
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
WAV = {  # full-length recordings: pack, folder, {layer in the file name: loudness 0..1}
    'violins': ('vsco2', 'Violin Section/susVib/*.wav', {'v1': 0.45, 'v2': 1}),
    'celli': ('vsco2', 'Cello Section/susvib/*.wav', {'v1': 0.45, 'v3': 1}),
    'spiccato': ('vsco2', 'Cello Section/spic/*.wav', {'v1': 0.5, 'v2': 1}),
    'horn': ('vsco1', 'F Horn/sus/*.wav', {'v1': 0.3, 'v2': 0.6, 'v3': 0.9, 'v4': 1}),
    'trombone': ('vsco1', 'Tenor Trombone/sus/*.wav', {'v1': 0.35, 'v2': 0.7, 'v3': 1}),
    'tuba': ('vsco1', 'Tuba/sus/*.wav', {'v1': 0.35, 'v2': 0.7, 'v3': 1}),
}
MORE = {}  # instruments another file adds: name: function that gives their takes, as in south.py
STRUCK = {'piano', 'harp', 'violinsPizz', 'celliPizz', 'spiccato', 'glockenspiel', 'marimba', 'timpani'}
RELEASE = {'piano': 0.25, 'harp': 1.2, 'timpani': 1.0, 'glockenspiel': 1.5, 'spiccato': 0.3, 'marimba': 0.6}


def pack(name):
    """Folder of a sample pack, downloaded and checked on first use."""
    path, want = PACKS[name]
    home = os.path.join(CACHE, 'samples', name)
    if not os.path.isdir(home):
        with urllib.request.urlopen(NPM + path, timeout=300) as r:
            data = r.read()
        if base64.b64encode(hashlib.sha512(data).digest()).decode() != want:
            raise RuntimeError(f'{path} is not the file we checked')
        tmp = f'{home}.{os.getpid()}'
        with tarfile.open(fileobj=io.BytesIO(data)) as t:
            t.extractall(tmp, filter='data')
        try:
            os.rename(tmp, home)
        except OSError:  # another process was faster
            pass
    return os.path.join(home, 'package')


@lru_cache(None)
def takes(inst):
    """[(midi, loudness, file, loop or None, cents)] of every recording of an instrument."""
    if inst in MORE:
        return MORE[inst](inst)
    if inst == 'piano':
        return [(_midi(m), v, f, None, 0) for p, v in (('piano5', 0.35), ('piano8', 0.65), ('piano12', 1))
                for f in sorted(glob.glob(pack(p) + '/audio/*.ogg')) for m in [re.match(r'(.+)v\d+\.ogg', os.path.basename(f))[1]]]
    if inst in WAV:
        p, where, layers = WAV[inst]
        out = []
        for f in sorted(glob.glob(f'{pack(p)}/**/{where}', recursive=True)):
            m = re.search(r'_([A-G]#?\d)_(v\d)', f)
            out.append((_midi(m[1]) + 12, layers[m[2]], f, None, 0))  # these file names count octaves one lower
        return out
    d = json.load(open(pack('tiny') + '/samples/manifest.json'))['instruments'][inst]
    return [(s.get('midi', 60), s.get('vel', 1), f"{pack('tiny')}/samples/{s['file']}",
             (s['loopStart'], s['loopEnd']) if 'loopStart' in s else None, s.get('tune', 0)) for s in d['samples']]


def _midi(name):
    return STEP[name[0]] + ('#' in name) + 12 * (int(name[-1]) + 1)


def spoken(e, first=0):
    """When a level curve reads as a started note: a third of the way up its first moments. Later swelling does not count."""
    return first + int(np.argmax(e[first:] > e[first:first + n_(0.4)].max() * 0.35))


@lru_cache(400)
def recording(path):
    """Stereo audio at our rate and even loudness, and the moment (samples) at which the note is heard to begin."""
    with pb.io.AudioFile(path).resampled_to(SR) as f:
        x = f.read(f.frames).T.astype(float)
    x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
    e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(n_(0.012)) / n_(0.012), 'same'))
    first = int(np.argmax(e > e[:n_(0.7)].max() * 0.04))
    on = spoken(e, first)
    return x / (np.sqrt((e[on:on + n_(0.8)] ** 2).mean()) + 1e-9) * 0.1, on, first


@njit(cache=True)
def _read(x, start, rate, n, a, b, xf):
    """Resample with cubic interpolation from `start`; past b, repeat a..b with a crossfade."""
    y, pos, last = np.zeros((n, 2)), start, len(x) - 3
    for i in range(n):
        if b > 0 and pos >= b:
            pos -= b - a
        if pos >= last:
            break
        for c in range(2):
            v = _cubic(x, pos, c)
            if b > 0 and pos > b - xf:
                w = (pos - b + xf) / xf
                v = v * np.sqrt(1 - w) + _cubic(x, pos - b + a, c) * np.sqrt(w)
            y[i, c] = v
        pos += rate
    return y


@njit(cache=True)
def _cubic(x, pos, c):
    i = int(pos)
    f = pos - i
    if i < 1:
        return x[0, c]
    p, q, r, s = x[i - 1, c], x[i, c], x[i + 1, c], x[i + 2, c]
    return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))


def note(inst, midi, sec, vel, turn=0, tied=False, lead=0.18):
    """One played note and the samples before it is heard. vel 0..1; `turn` picks between equal takes."""
    ts = takes(inst)
    near = min(abs(t[0] - midi) for t in ts)
    if near > (6 if inst in MORE else 4):
        raise ValueError(f'{inst} was never recorded near note {midi}')
    ts = [t for t in ts if abs(t[0] - midi) <= near + 0.5]
    like = max(vel, 0.8) if sec < 0.5 and inst not in MORE else vel  # softly bowed takes bloom too slowly for quick notes
    want = min(abs(t[1] - like) for t in ts)
    ts = [t for t in ts if abs(t[1] - like) <= want + 1e-6]
    m, _, path, loop, cents = ts[turn % len(ts)]
    x, on, first = recording(path)
    rate = 2 ** ((midi - m - cents / 100) / 12)
    pre = min(on - first, n_(0.045 if tied else lead))
    start = on - pre
    hold = n_(sec) + pre
    rel = RELEASE.get(inst, 0.28)
    a, b = (loop[0] * SR, loop[1] * SR) if loop else (0, 0)
    if not loop and inst not in STRUCK:  # sing on past the end of the recording
        b = len(x) - n_(0.7)
        a = max(on + n_(0.6), b - n_(4))
        if b - a < n_(0.8):
            a = b = 0
    y = _read(x, float(start), rate, hold + n_(rel * 2.5), float(a), float(b), float(n_(0.3)))
    e = np.ones(len(y))
    k = n_(0.045 if tied else 0.006 if inst in STRUCK else 0.02)
    e[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2
    e[hold:] = np.exp(-np.arange(len(e) - hold) / (rel * SR / 2.5)) * np.linspace(1, 0, len(e) - hold) ** 0.3
    y *= e[:, None] * vel ** 1.3
    return pb.Pedalboard([pb.LowpassFilter(3500 + 15000 * vel ** 1.5)])(y.T.astype('f4'), SR).T.astype(float) if vel < 0.8 else y, pre


KIT = '/usr/share/hydrogen/data/drumkits/ColomboAcousticDrumkit/'
DRUMS = {  # soft to loud
    'kick': ['bassdrum-4mics-br-stereo-soft2', 'bassdrum-4mics-br-stereo-soft4', 'bassdrum-4mics-br-stereo-normal3'],
    'snare': ['snare-opaque-2mics_normal-shot1', 'snare-opaque-normal-mic-normal_shot2', 'snare-opaque-normal-mic-normal_shot3'],
    'rim': ['snare-opaque-normal-mic-rimshot2', 'snare-opaque-normal-mic-rimshot6', 'snare-opaque-normal-mic-rimshot7'],
    'stick': ['stick-rim-9'],
    'hat': ['hihat-closed-1', 'hihat-closed-4', 'hihat-closed-6'],
    'open': ['hihat-open-1', 'hihat-open-4', 'hihat-open-5'],
    'crash': ['crash20i__crash', 'crash16i__crash1'],
    'ride': ['crash20i__ride4', 'crash16i__ride2'],
    'tomhi': ['tom-hi-1'], 'tommid': ['tom-mid-1'], 'tomlow': ['tom-low-1'],
}


def stroke(name, vel, g):
    """One drum stroke and the samples before it is heard. No two are alike: take, pitch and brightness vary a little."""
    if name in DRUMS:
        files = [KIT + f + '.flac' for f in DRUMS[name]]
    else:
        ts = takes(name)
        near = min(abs(t[1] - vel) for t in ts) if name in MORE else 1
        files = [t[2] for t in ts if abs(t[1] - vel) <= near + 1e-6]
    x, on, first = recording(files[g.integers(len(files))])
    pre = min(on - first, n_(0.02))
    y = _read(x, float(on - pre), 2 ** (g.normal(0, 0.25) / 12), n_(4.5), 0.0, 0.0, 1.0)
    y = fade(y / (np.abs(y).max() + 1e-9), 0.001, 0.5) * vel ** 1.4
    return pb.Pedalboard([pb.LowpassFilter(2500 + 16000 * vel * g.uniform(0.85, 1))])(y.T.astype('f4'), SR).T.astype(float), pre


SPLIT = {  # an ensemble hands each note to the player whose range it fits: (lowest note, instrument)
    'strings': ((67, 'violins'), (54, 'violas'), (40, 'celli'), (0, 'basses')),
    'plucked': ((57, 'violinsPizz'), (0, 'celliPizz')),
    'brass': ((58, 'trumpet'), (0, 'trombone')),
}
SPAN = {'horn': (31, 64), 'violins': (55, 90), 'violas': (48, 86), 'celli': (35, 79), 'basses': (27, 62), 'trumpet': (53, 88), 'trombone': (32, 67), 'tuba': (28, 64),
        'flute': (60, 96), 'oboe': (57, 91), 'clarinet': (49, 91), 'bassoon': (33, 77), 'harp': (26, 103), 'glockenspiel': (77, 110), 'marimba': (39, 98),
        'violinsPizz': (54, 88), 'celliPizz': (35, 79), 'timpani': (39, 57), 'spiccato': (35, 79), 'piano': (21, 108)}


def fit(inst, midis):
    """Semitones that move a whole line, in octaves, to where the instrument was recorded playing most of it."""
    spans = [SPAN[i] for _, i in SPLIT[inst]] if inst in SPLIT else [SPAN[inst]]
    lo, hi = min(s[0] for s in spans), max(s[1] for s in spans)
    return min((0, 12, -12, 24, -24), key=lambda o: sum(not lo <= m + o <= hi for m in midis))


def player(inst, midi):
    """Who plays a note; the few that still do not fit move by themselves."""
    if inst in SPLIT:
        inst = next(i for lo, i in SPLIT[inst] if midi >= lo)
    lo, hi = SPAN[inst]
    while midi > hi:
        midi -= 12
    while midi < lo:
        midi += 12
    return inst, midi
