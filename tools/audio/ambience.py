"""What each place and event sounds like: seamless stereo beds in audio/place/, cut from recordings of real places.

    python3 tools/audio/ambience.py [name ...]
"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
import pedalboard as pb
from dsp import *
from field import tape
from score import PAD

BEDS = {  # name: seconds, loudness, then layers of (recording, start second, level in dB, how much to hold back its loud moments)
    'menu': (40, -28, ('landungsbruecken', 225, 0, 0.6)),
    'jan': (30, -21, ('hauptbahnhof', 4, 0, 0.6), ('storm', 45, 1, 0.3)),
    'feb': (30, -26, ('skaters', 2, 0, 0.8), ('landungsbruecken', 60, -10, 0.6)),
    'mar': (30, -24, ('foyer', 18, 0, 0.6)),
    'apr': (30, -21, ('marathon', 3, 0, 0.6)),
    'may': (30, -20, ('stadium', 33, 0, 0.4)),
    'harbour': (30, -21, ('hafengeburtstag', 1, 0, 0.6)),
    'pauli': (30, -20, ('millerntor', 109, 0, 0.4)),
    'vote': (30, -23, ('fireworks', 11, 0, 0.6), ('foyer', 5, -7, 0.6)),
    'jun': (30, -25, ('beach', 46, 0, 0.6)),
    'tunnel': (30, -26, ('tunnel', 3, 0, 0.8)),
    'jul': (30, -21, ('fans', 96, 0, 0.6)),
    'aug': (30, -21, ('pride', 980, 0, 0.6), ('marathon', 8, -5, 0.6)),
    'sep': (30, -22, ('bar', 42, 0, 0.6)),
    'oct': (30, -20, ('harbour-storm', 5, 0, 0.6), ('storm', 90, -2, 0.4)),
    'nov': (30, -22, ('funfair', 87, 0, 0.6)),
    'wunder': (30, -26, ('rainforest', 40, 0, 0.6)),
    'demo': (40, -20, ('demo', 54, 0, 0.6)),
    'market': (40, -22, ('weihnachtsmarkt', 20, 0, 0.6)),
}
SOFTER = {'wunder': -12}  # dB of treble; the cicadas are piercing


def make(name):
    sec, loud, *layers = BEDS[name]
    x = sum(tape(what, start, sec, even=even) * db(gain) for what, start, gain, even in layers)
    x = fx(np.concatenate([x[-SR:], x]), pb.HighpassFilter(60), pb.HighShelfFilter(4500, SOFTER.get(name, 0)), pb.Compressor(-22, 2.2, 8, 180))[SR:]
    x = limit(x * db(loud - loudness(x)), -3)
    k = n_(PAD)
    save('place/' + name, np.concatenate([x[-k:], x, x[:k]]), q=8)
    return name, sec


if __name__ == '__main__':
    path = os.path.join(OUT, 'place.json')
    info = json.load(open(path)) if os.path.exists(path) else {}
    with Pool(4) as pool:
        for name, sec in pool.imap_unordered(make, sys.argv[1:] or list(BEDS)):
            info[name] = sec
            print(name, sec, flush=True)
    json.dump({k: info[k] for k in BEDS if k in info}, open(path, 'w'), separators=(',', ':'))
