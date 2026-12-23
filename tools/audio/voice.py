"""Human crowds: spoken German (SVOX Pico) multiplied into chants and chatter, and synthesised cheers."""
import os, subprocess, tempfile
import numpy as np
import pedalboard as pb
from scipy.signal import resample_poly
from dsp import *


def say(text, lang='de-DE'):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'v.wav')
        subprocess.run(['pico2wave', '-l', lang, '-w', p, text], check=True)
        x = np.frombuffer(open(p, 'rb').read()[44:], '<i2') / 32768
    x = resample_poly(x, 441, 160)
    a = np.nonzero(np.abs(x) > 0.02)[0]
    return norm(x[max(0, a[0] - 400):a[-1] + 2000])


def variant(x, semis, speed=1.0):
    """The same words from another throat."""
    y = pb.time_stretch(x[None].astype(np.float32), SR, stretch_factor=speed, pitch_shift_in_semitones=float(semis), preserve_formants=False)
    return np.asarray(y, float)[0]


def crowdify(x, voices=40, semis=(-9, 2), spread=0.045, shout=1.0, key=0, throats=10):
    """Many people saying the same thing, not quite together."""
    g = rng('crowd', key, voices)
    pool = [variant(x, g.uniform(*semis), g.uniform(0.985, 1.02)) for _ in range(min(voices, throats))]
    out = np.zeros((max(map(len, pool)) + n_(spread * 6 + 0.05), 2))
    for i in range(voices):
        v = pool[i % len(pool)]
        d = g.random()  # 0 near, 1 far
        v = filt(v, 'low', 9000 - 6500 * d)
        put(out, pan(v, g.uniform(-0.9, 0.9)), n_(abs(g.normal(0, spread))) if spread else 0, 1 - 0.6 * d)
    out = out / np.sqrt(voices)
    if shout:  # push the voice band, as raised voices do
        out = out + shout * filt(out, 'band', (900, 3200))
        out = np.tanh(out * 1.5)
    return norm(out)


def vowel(f, sec, form, key=0):
    """A sung or shouted vowel: glottal buzz through formants."""
    n = n_(sec)
    f = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(f)), f) * (1 + 0.012 * np.interp(np.linspace(0, 1, n), np.linspace(0, 1, 40), rng('v', key).standard_normal(40)))
    x = saw(f, sec) + 0.25 * noise(sec, ('vw', key))
    return sum(svf(x, fc, q, 'band') * a for fc, q, a in form)


AH = ((820, 7, 1), (1250, 8, 0.7), (2700, 9, 0.35), (3600, 9, 0.2))
OO = ((370, 7, 1), (900, 8, 0.45), (2400, 9, 0.15))
EH = ((560, 7, 1), (1850, 9, 0.6), (2600, 9, 0.35))


def cheer(sec, voices=30, key=0, claps=False):
    """Woo, yeah and hey from many throats, with clapping if wanted."""
    g = rng('cheer', key)
    out = np.zeros((n_(sec), 2))
    for i in range(voices):
        d = g.uniform(0.5, min(1.6, sec * 0.9))
        f = g.choice([190, 230, 330, 420, 500]) * g.uniform(0.9, 1.15)
        form = (AH, OO, EH)[g.integers(3)]
        if form is OO:
            curve = [f, f * 1.7, f * 1.9, f * 1.2]
        else:
            curve = [f * 0.9, f * 1.35, f * 1.25, f * 0.8]
        v = vowel(curve, d, form, (key, i))
        v = v * np.sin(np.pi * np.linspace(0, 1, len(v)) ** 0.8).clip(0) ** 0.7
        put(out, pan(fade(filt(v, 'low', g.uniform(2500, 8000)), 0.03, 0.12), g.uniform(-0.95, 0.95)), int(g.random() ** 1.5 * max(1, len(out) - len(v))), g.uniform(0.3, 1))
    out = norm(out)
    if claps:
        out = out * 0.8 + applause(sec, 45, key)
    e = np.minimum(1, t_(sec) / 0.05) * np.minimum(1, (sec - t_(sec)) / (sec * 0.35))
    return norm(np.tanh(out * 1.6)) * e[:, None]


def applause(sec, people=40, key=0):
    g = rng('app', key)
    out = np.zeros((n_(sec), 2))
    for i in range(people):
        fc, p, amp = g.uniform(700, 2400), g.uniform(-1, 1), g.uniform(0.2, 1)
        c = filt(noise(0.05, ('ap', key, i)), 'band', (fc * 0.7, fc * 1.6)) * np.exp(-t_(0.05) / g.uniform(0.004, 0.010))
        at, step = g.random() * 0.3, g.uniform(0.19, 0.3)
        while at < sec - 0.05:
            put(out, pan(c, p), n_(at), amp * g.uniform(0.7, 1))
            at += step * g.uniform(0.9, 1.1)
    return norm(out)
