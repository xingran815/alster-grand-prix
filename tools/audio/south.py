"""Instruments and ways of playing for the cities in the south: Rome and Istanbul.

More recorded instruments for `Song.real` and `Song.drums`, fetched and checked on first use, and `Band`: a Song that
also strums, trembles, slides from note to note and breathes.
"""
import hashlib, os, re, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache, partial
import numpy as np
from numba import njit
import pedalboard as pb
import real
from music import *
from real import CACHE, RELEASE, SPAN, SPLIT, STRUCK, _cubic, _midi, recording

RAW = 'https://raw.githubusercontent.com/'
VCSL = RAW + 'sgossner/VCSL/7f9e4b50cf48d03092cbcb8091c77bc67cd81409/'  # CC0
VSCO = RAW + 'sgossner/VSCO-2-CE/SFZ/'  # CC0
GUITAR = RAW + 'freepats/spanish-classical-guitar/master/samples/'  # CC0
SOUNDS = 'https://cdn.freesound.org/previews/'
A, E = 'Aerophones/', 'Idiophones/Struck Idiophones/'
D = 'Membranophones/Struck Membranophones/'

# Notes: name: folder, file name, {layer in the file name: loudness 0..1}, note names as in the file names (one octave below what sounds)
NOTES = {
    'vibraphone': (VCSL + E + 'Vibraphone/', '{l}_{n}_v2_rr1_Main.wav', {'Soft Mallets/Vibes_soft': 0.55, 'Hard Mallets/Vibes_hard': 0.95}, 'F2 A2 C3 E3 G3 B3 D4 F4 A4 C5 E5'),
    'chimes': (VCSL + E + 'Tubular Bells 1/', 'chimes_{n}.wav', {'': 0.8}, 'C3_f_rr1 D3_ff_rr1 E3_ff_rr2 F#3_fff_rr1 G#3_ff_rr1 A#3_ff_rr1 C4_ff_rr2 D4_ff_rr2 E4_ff_rr2'),
    'handchimes': (VCSL + E + 'Hand Chimes/', 'sus_{n}_r01_main.wav', {'': 0.8}, 'C3 D3 E3 F#3 G#3 A#3 C4 D4 E4 F#4 G#4 A4 C5 D5 E5 F#5 G#5 A#5 C6'),
    'ney': (VCSL + A + 'Edge-blown Aerophones/Baroque Tenor Recorder/SusVib/', 'TenRecorder_SusVib_{n}_rr1_Main.wav', {'': 0.8}, 'C3 D3 E3 F#3 G3 A3 B3 C4 D4 E4 F#4 G4 A4 B4'),
    'sax': (VCSL + A + 'Reed Aerophones/Tenor Saxophone/Vibrato/', 'BrettTenor_Vib_Main_{n}.wav', {'': 0.8}, 'A#1_var2 C2_var4 D2_var2 E2_var2 F#2_var3 A#2_var4 C3_var1 D3_var1 E3_var3 F#3_var2 A#3_var3 C4_var2 D4_var1 E4_var4 G4_var3 A#4_var2 C5_var2 D5_var3'),
    'strumstick': (VCSL + 'Chordophones/Composite Chordophones/Strumstick/Finger/', 'Strumstick_Finger_{n}_{l}_rr1.wav', {'vl2': 0.6, 'vl3': 0.95},
                   'Str1_Main_D2 Str1_Main_E2 Str1_Main_G2 Str2_Main_A2 Str2_Main_B2 Str2_Main_C#3 Str3_Main_E3 Str3_Main_F#3 Str3_Main_G3 Str3_Main_A3 Str3_Main_B3 Str3_Main_C#4 Str3_Main_D4 Str3_Main_E4 Str3_Main_F#4 Str3_Main_A4'),
    'nylon': (GUITAR, '{n}.flac', {'': 0.8}, 'E2 F2 G2 B3 C3 C4 C#4 D3 D#4 D4 E3 E4 F#3 F#4 F3 F4 G#3 G3 G4 B4 C5 C#5 D5 D#5 E5 F5 F#5 G5 G#5 B5 C6'),
}
SOUNDING = {'nylon'}  # named by the octave that sounds
# Notes with a list of their own
LISTS = {'fiddle': 'SViolinVib', 'fiddleShort': 'SViolinSpic', 'trumpetShort': 'TrumpetStac', 'tromboneShort': 'TromboneStac', 'tubaShort': 'TubaStac', 'clarinetShort': 'ClarinetStac',
         'violinsShort': 'ViolinEnsSpic', 'violinsTrem': 'ViolinEnsTrem', 'violasTrem': 'ViolaEnsTrem', 'cellosTrem': 'CelloEnsTrem'}
# A bouzouki by JustMog, CC0 on Freesound: number: (note, loudness)
BOUZOUKI = {553591: ('G2', 0.6), 553585: ('G2', 0.5), 553567: ('G2', 0.85), 553560: ('G2', 0.95), 553592: ('D3', 0.45), 553593: ('D3', 0.8), 553570: ('G3', 0.5), 553566: ('G3', 0.6), 553572: ('G3', 0.85), 553571: ('G3', 0.95),
            553581: ('A3', 0.5), 553577: ('A3', 0.6), 553574: ('A3', 0.85), 553575: ('A3', 0.95), 553584: ('D4', 0.6), 553578: ('D4', 0.85), 553579: ('D4', 0.95), 553569: ('E4', 0.6), 553597: ('E5', 0.6), 553594: ('E5', 0.85), 553595: ('E5', 0.95)}
# A kanun by barisbozkurt, CC0 on Freesound: one recording from the highest string down; where each note starts
KANUN = ('211133_2549676', '''E6:5.76 D#6:8.20 D6:9.75 C#6:11.92 C6:13.97 B5:16.02 A#5:17.99 A5:20.29 G#5:22.42 G5:24.69 F#5:26.87 F5:29.48 E5:31.83 D#5:34.67 D5:36.86 C#5:38.91 C5:41.27 B4:43.72 A#4:46.85 A4:49.99
         G#4:54.18 G4:56.32 F#4:59.86 F4:63.73 E4:66.51 D#4:71.35 D4:75.93 C#4:81.06 C4:87.15 B3:90.85 A#3:95.52 A3:100.38 G#3:105.31 G3:109.41 F#3:114.20 F3:119.26''')
# Strokes: name: folder, {file: loudness}
HITS = {
    'dum': (VCSL + D + 'Darbuka/', {f'Darbuka_1_hit_vl{v}_rr{r}.wav': 0.35 + 0.3 * v for v in (1, 2) for r in (1, 2)}),
    'tek': (VCSL + D + 'Darbuka/', {f'Darbuka_2_hit_vl{v}_rr{r}.wav': 0.35 + 0.3 * v for v in (1, 2) for r in (1, 2)}),
    'ka': (VCSL + D + 'Darbuka/', {f'Darbuka_{k}_hit_vl{v}_rr{r}.wav': 0.35 + 0.3 * v for k in (3, 4) for v in (1, 2) for r in (1, 2)}),
    'frame': (VCSL + D + 'Frame Drum/', {f'HDrumL_Hit_v{v}_rr{r}_Sum.wav': 0.3 * v for v in (2, 3) for r in (1, 2)}),
    'frameRim': (VCSL + D + 'Frame Drum/', {f'HDrumS_HitMuted_v3_rr{r}_Sum.wav': 0.9 for r in (1, 2)}),
    'zil': (VCSL + E + 'Finger Cymbals/', {'Fing_Cymb.wav': 0.8}),
    'tamb': (VCSL + E, {'Tambourine 1/Tamb1_Hit_v1_rr1_Mid.wav': 0.5, 'Tambourine 2/Tamb2_Hit_v1_rr1_Mid.wav': 0.5, 'Tambourine 1/Tamb1_Hit_v2_rr1_Mid.wav': 0.95, 'Tambourine 2/Tamb2_Hit_v2_rr2_Mid.wav': 0.95}),
    'shake': (VCSL + E, {'Tambourine 1/Tamb1_Shake_rr1_Mid.wav': 0.7, 'Tambourine 1/Tamb1_Shake_rr2_Mid.wav': 0.7, 'Tambourine 2/Tamb2_Shake_rr3_Mid.wav': 0.7}),
    'claps': (VCSL + E + 'Claps/', {f'Clap_rr{r}.wav': 0.8 for r in range(1, 7)}),
    'clash': (VCSL + E + 'Clash Cymbals 1/', {'cymbal_crash1_mf1.wav': 0.5, 'cymbal_crash1_mf2.wav': 0.5, 'cymbal_crash1_ff2.wav': 0.95, 'cymbal_crash1_ff3.wav': 0.95}),
    'fieldsnare': (VCSL + D + 'Snare Drum, Rope Tension/Hi/', {f'RopeSnare_hi_sn_Main_vl{v}_rr{r}.wav': 0.22 * v + 0.1 for v, r in ((1, 1), (1, 2), (2, 1), (2, 2), (3, 1), (3, 3), (4, 1), (4, 2))}),
}
SEEN = {  # name: sha256 of all its files together
    'vibraphone': 'cdaca01f3f40d1097706f4a5c8176bbf65ba23c54e58869bc0dfd476c07d154b',
    'chimes': '1160dec9d8f1b9e6241b261d2013974eeed0fd4c6d7e64d42c4ec9bbbfa2a145',
    'handchimes': 'f038791687eaddf24e82a4443366622e9cd072cdd4e4c5cf86337fc65dace988',
    'ney': '221222cd2d9b3c76b6ff099246f043f30d8930926ce43e55d8399f4d0060cb51',
    'sax': 'f1825c141ee071b476d7329eada5719bfbcbb488ced875297d53edb24b72b47f',
    'strumstick': 'efb3e598507d42a3b2ece4f14d98949d1b2ec812681b15d062cbe9b02416b7ea',
    'nylon': '33f1e63464edddf99e37321b63a3470619f054a3751c57de1c5621ff84357b86',
    'fiddle-list': 'a2ca3611463547ac9371aa9d13a693af9cd10804f9232d2c602d65937387a992',
    'fiddle': 'ac6e03f0124ec1231b14b5f4e1665f1c409e3e41072cb9fad7b719df881f4457',
    'fiddleShort-list': 'd427568b0998f193be2145182d732ccf8507a75d8f933c1a47393e41107cd9c1',
    'fiddleShort': '34587766349f4312a84401c2abc20fed1c866e262a39635a562aadb8593f31c7',
    'trumpetShort-list': '089cc0a6e26a8ed2ce7967d585858cb9fa8922d0815a80ea7ca3c5f15fb56153',
    'trumpetShort': '357be5b1a21ba62f587e5fee9297cd9363f82e95e14d5ae3d8253c5f6494af0c',
    'tromboneShort-list': 'b3f0eb29f4106524f670dd6cf6109d633388e6cc8f613112296c7b814038a6db',
    'tromboneShort': 'ec95415c14824f8e0c583c921d8e7e4c5cbeaf26ad96fd0daf5c76f366be44dd',
    'tubaShort-list': '47ae62ea5064424535164dea68210b5ff5f60fb461b172f34f746608c64eeac4',
    'tubaShort': 'e7862addc5b7e7ee1b45d408cbf7991b9ecc6fd2425908497fccfd31943a9d55',
    'clarinetShort-list': 'e3657824a241cfc55b9bac03e359da24068498955597cf8dbc2684330b3ddfed',
    'clarinetShort': '7f90cc3d9dc573dab75628da444673ba906a15a7da4b982db697fc54ad446612',
    'violinsShort-list': '3616554873bf3e0b6c6af0a4a593d519219d0774ab03af323daf9e70a098a847',
    'violinsShort': 'd4531a140be858a256cba99830d376904a8ea43941c89d6841d1f6ffcadd8c0f',
    'violinsTrem-list': 'e41e15d50f77bd44375c0954bec5a8abd9507aaf58955829381a65cb94db571c',
    'violinsTrem': 'b91456994d5493c28c960c6fc3c691c63daca07ea356cbd30a1801eafcc3b828',
    'violasTrem-list': '97a1c8b2d5fcffe70c678334a2154e4b40bb44e2a294e7b1c993a8111fc8e69e',
    'violasTrem': '4c2b307102b9518836326fd45087a413307349d94d82a09d168d0b99e12621a4',
    'cellosTrem-list': '88a6ba63a3ecf3c6daa16e0599e4516ae45a7f1bbe8f9ea9799cdea7a88f8f0a',
    'cellosTrem': 'aaa4acef9f79cd11eaf700fb6cb0d22d6fe1f13defcb0da53e99ce1a324225a8',
    'dum': '8001541001204edbdd59771fd4dbbedbcc5ea8f43c515d56af48088a7421cc5c',
    'tek': 'c3f097078c1f817fcb351db30f5bec37ebcd47542812cffe4d5dffb2407b8d81',
    'ka': 'ce96bb9dc130167ecbd286987a3ab5501361ed0d98a8d1213617e449567c56e5',
    'frame': 'f79ad0d166696ef5d6720969f00f10d069890bb3c4ef4be6ca7eaa12310e6d40',
    'frameRim': 'fe141b5a6ef441ad93f7fbd0db9b2e71e64ba96d4cd41baf7d5d03200212368f',
    'zil': '6d39abaeff2a09fc8dcd366664ebad47f570c95b0e0440fde1bb6b7dbd33be32',
    'tamb': '172c3a5255f6cbd321d503e130ce7fbb4b4afcb02e04f621478fd85901af5c2b',
    'shake': 'ded988d690d60ebbcf75a450eaf9e5c68ab021502748fcfa2c7a078efa745367',
    'claps': 'a6a76b93d8692708dfd5bc5d9f3a95adef4ecc113f2cdbb02fc645a008708f5c',
    'clash': '23b5d3fbe22ceeae56fa6921301736a3ccb2375bbd09e827c368b0b8c5331d20',
    'fieldsnare': 'a8ac528cbcc13d84f07aba12b2357e7087f41590b5d9e9b102ebd2e3d29038f4',
    'bouzouki': 'ced5d0ad9da786533407e50cf6c492192ff42fdde67aec5f03a0de8e939f5bad',
    'kanun': 'd24accff4699a6038077aaadf59b917ff2255d213ca69b0c070e259f3a20fed6',
}


def fetch(name, urls):
    """The files of an instrument, in order, downloaded and checked on first use."""
    home = os.path.join(CACHE, 'south', name)
    paths = [os.path.join(home, f'{i:03}-' + urllib.parse.unquote(u.rsplit('/', 1)[1])) for i, u in enumerate(urls)]
    if not all(map(os.path.exists, paths)):
        def get(u):
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'KartingAudioTool/1.0'}), timeout=300) as r:
                return r.read()
        with ThreadPoolExecutor(6) as pool:
            data = list(pool.map(get, urls))
        have = hashlib.sha256(b''.join(data)).hexdigest()
        if have != SEEN.get(name):
            raise RuntimeError(f'{name} is not what we checked: {have}')
        os.makedirs(home, exist_ok=True)
        for p, d in zip(paths, data):
            with open(f'{p}.{os.getpid()}', 'wb') as f:
                f.write(d)
            os.replace(f.name, p)
    return paths


link = lambda base, file: base[:8] + urllib.parse.quote(base[8:] + file)


def tuned(midi, path):
    """How many cents a recording is above its note, or 0 where two moments of it disagree."""
    x, on, _ = recording(path)
    lag, both = SR / hz(midi), []
    many = min(8, max(1, int(0.03 * SR / lag)))  # several periods at once measure finer than one
    for t0, t1 in ((0.04, 0.24), (0.14, 0.4)):
        y = x[on + n_(t0):on + n_(t1)].mean(1)
        y = y * np.hanning(len(y))
        ac = np.fft.irfft(np.abs(np.fft.rfft(y, 2 * len(y))) ** 2)[:len(y)] / np.arange(len(y), 0, -1)
        lo = int(many * lag * 2 ** (-0.7 / 12))
        k = lo + int(np.argmax(ac[lo:int(many * lag * 2 ** (0.7 / 12)) + 2]))
        p, q, r = ac[k - 1:k + 2]
        both.append(1200 * np.log2(many * lag / (k + 0.5 * (p - r) / (p - 2 * q + r + 1e-12))))
    return float(np.mean(both)) if abs(both[0] - both[1]) < 9 and abs(np.mean(both)) < 60 else 0.0


@lru_cache(None)
def takes(name):
    """[(midi, loudness, file, None, cents)], as real.takes."""
    if name in HITS:
        base, files = HITS[name]
        return [(60, v, p, None, 0) for v, p in zip(files.values(), fetch(name, [link(base, f) for f in files]))]
    if name == 'kanun':
        file, starts = KANUN
        src = fetch(name, [f'{SOUNDS}{int(file.split("_")[0]) // 1000}/{file}-hq.mp3'])[0]
        at = [(_midi(w.split(':')[0]), float(w.split(':')[1])) for w in starts.split()]
        out, whole = [], None
        for (m, s), (_, e) in zip(at, at[1:] + [(0, 120.9)]):
            path = src[:-4] + f'-{m}.wav'
            if not os.path.exists(path):
                if whole is None:
                    with pb.io.AudioFile(src).resampled_to(SR) as f:
                        whole = f.read(f.frames).T
                x = fade(whole[n_(s - 0.03):n_(min(s + 4.5, e - 0.06))].astype(float), 0.004, 0.25)
                with pb.io.AudioFile(path + f'.{os.getpid()}.wav', 'w', SR, x.shape[1], bit_depth=24) as f:
                    f.write(x.T.astype('f4'))
                os.replace(path + f'.{os.getpid()}.wav', path)
            out.append((m, 0.8, path, None, 0))
    elif name == 'bouzouki':
        files = fetch(name, [f'{SOUNDS}{n // 1000}/{n}_12375519-hq.mp3' for n in BOUZOUKI])
        out = [(_midi(m), v, p, None, 0) for (m, v), p in zip(BOUZOUKI.values(), files)]
    elif name in LISTS:
        text = open(fetch(name + '-list', [link(VSCO, LISTS[name] + '.sfz')])[0]).read()
        folder = re.search(r'default_path=(.*)', text)[1].strip().replace('\\', '/')
        rows = [dict(re.findall(r'(\w+)=([^\r\n]*)', r)) for r in text.split('<region>')[1:]]
        files = fetch(name, [link(VSCO, folder + r['sample'].strip().replace('\\', '/')) for r in rows])
        out = [(int(r['pitch_keycenter']), (int(r.get('lovel', 0)) + int(r.get('hivel', 127))) / 254, p, None, 0) for r, p in zip(rows, files)]
    else:
        base, pattern, layers, names = NOTES[name]
        want = [(n, l, v) for n in names.split() for l, v in layers.items()]
        files = fetch(name, [link(base, pattern.format(n=n, l=l)) for n, l, v in want])
        out = [(_midi(re.search(r'(?:^|_)([A-G]#?\d)', n)[1]) + (0 if name in SOUNDING else 12), v, p, None, 0) for (n, l, v), p in zip(want, files)]
    return [(m, v, p, l, 0 if name == 'chimes' else tuned(m, p)) for m, v, p, l, _ in out]  # the strike tone of a tubular bell can't be measured


SPAN.update(vibraphone=(53, 89), chimes=(58, 78), handchimes=(58, 87), ney=(58, 85), sax=(46, 74), strumstick=(49, 84), nylon=(40, 87), bouzouki=(41, 81), kanun=(51, 91), fiddle=(55, 93), fiddleShort=(55, 93),
            trumpetShort=(52, 86), tromboneShort=(33, 67), tubaShort=(28, 64), clarinetShort=(50, 91), violinsShort=(55, 93), violinsTrem=(55, 90), violasTrem=(48, 80), cellosTrem=(36, 72))
SPLIT.update(tremble=((67, 'violinsTrem'), (54, 'violasTrem'), (0, 'cellosTrem')), brassShort=((58, 'trumpetShort'), (0, 'tromboneShort')))
RELEASE.update(vibraphone=0.5, chimes=3.0, handchimes=1.4, strumstick=0.3, nylon=0.3, bouzouki=0.35, kanun=0.6, fiddleShort=0.4, trumpetShort=0.35, tromboneShort=0.35, tubaShort=0.35, clarinetShort=0.3, violinsShort=0.4)
STRUCK.update({'vibraphone', 'chimes', 'handchimes', 'strumstick', 'nylon', 'bouzouki', 'kanun', *(n for n in LISTS if n.endswith('Short'))})
real.MORE.update({n: takes for n in (*NOTES, *LISTS, *HITS, 'bouzouki', 'kanun')})


# --- writing for these instruments
QUAL.update({'dim': (0, 3, 6), 'm6': (0, 3, 7, 9), 'm7b5': (0, 3, 6, 10), '7b9': (4, 7, 10, 13), 'madd9': (0, 3, 7, 14)})
MANDOLIN = (pb.PeakFilter(320, 3, 0.8), pb.PeakFilter(2400, -6, 0.8), pb.HighShelfFilter(5000, -3))  # brings the strumstick near a round-backed mandolin of 1900
between = lambda notes, a, b: [q for q in notes if a <= q[0] < b]


def line(text, bar=4, at=0.0, vel=92, tr=0, phrase=4, deep=0.12):
    """A tune, checked bar by bar, and played with sense: the first beat leans, off-beats give way, a phrase rises and falls."""
    for i, q in enumerate(text.strip().strip('|').split('|')):
        w, d, n = q.split(), 1.0, 0.0
        for a in w:
            d = float(a.rstrip('!').partition(':')[2] or d)
            n += d
        if abs(n - bar) > 1e-6 and w[0] != '=':
            raise ValueError(f'bar {i + 1} has {n} beats: {q}')
    out, long = [], bar * phrase
    for b, d, m, v in tune(text, 0, vel, tr):
        lean = 0.05 if b % bar < 0.01 else -0.05 if b % 1 > 0.01 and d < 1 else 0
        out.append((b + at, d, m, min(127, v * (1 - deep / 2 + deep * np.sin(np.pi * ((b % long) / long) ** 0.8) + lean))))
    return out


def along(notes, scale, steps, g=0.85):
    """A second voice so many steps of the scale (note names) away."""
    pcs, out = {pitch(w + '4') % 12 for w in scale.split()}, []
    for b, d, m, v in notes:
        for _ in range(abs(steps)):
            m += 1 if steps > 0 else -1
            while m % 12 not in pcs:
                m += 1 if steps > 0 else -1
        out.append((b, d, m, v * g))
    return out


def strum(prog, hits, lo=52, hi=76, vel=84, size=5, spread=0.028, bar=4):
    """Guitar chords: hits = [(beat in bar, length, velocity scale, 'd' down or 'u' up)]. The strings sound one after the other."""
    out = []
    for at, d, c in prog:
        ts = c.tones(lo, hi)[:size]
        for k in range(int(np.floor(at / bar)), int(np.ceil((at + d) / bar))):
            for h, ln, g, way in hits:
                if at <= k * bar + h < at + d - 1e-6:
                    row = ts if way == 'd' else ts[::-1][:max(3, size - 2)]
                    out += [(k * bar + h + i * spread, ln, m, vel * g * (1 - 0.05 * i)) for i, m in enumerate(row)]
    return out


def tremolo(notes, step=0.125, longer=0.9, swell=0.35):
    """Long notes of a mandolin or kanun, kept alive by quick strokes that swell and fall; short ones stay as they are."""
    out = []
    for b, d, m, v in notes:
        k = int(round(d / step))
        if d < longer:
            out.append((b, d, m, v))
        else:
            out += [(b + i * step, step, m, v * (1 if i == 0 else 0.66 + swell * np.sin(np.pi * i / k) - 0.06 * (i % 2))) for i in range(k - 1)]
    return out


def graces(notes, scale, longer=0.7, every=2, ln=0.09, vel=0.7, below=False):
    """A quick neighbour of the scale (note names) before every so many of the longer notes."""
    pcs, out, n = {pitch(w + '4') % 12 for w in scale.split()}, [], 0
    for b, d, m, v in notes:
        if d >= longer:
            n += 1
            if n % every == 0:
                q = m + (-1 if below else 1)
                while q % 12 not in pcs:
                    q += -1 if below else 1
                out.append((b, ln, q, v * vel))
                b, d = b + ln, d - ln
        out.append((b, d, m, v))
    return out


def roll(prog, step=0.06, lo=55, hi=84, vel=64, size=6, ln=2.0):
    """Every chord spread upwards, as on a harp or kanun."""
    return [(at + i * step, min(ln, d), m, vel * (0.85 + 0.03 * i)) for at, d, c in prog for i, m in enumerate(c.tones(lo, hi)[:size])]


@njit(cache=True)
def _ride(x, start, rate, a, b, xf):
    """As real._read, with a speed for every sample."""
    n, last = len(rate), len(x) - 3
    y, pos = np.zeros((n, 2)), start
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
        pos += rate[i]
    return y


class Band(Song):
    """A song whose beat may breathe (breath: seconds it leans, over phrases of so many beats), for solo lines and plucked courses."""
    breath, phrase = 0.0, 16

    def at(self, beat):
        return super().at(beat) + self.breath * SR * np.sin(2 * np.pi * beat / self.phrase)

    def sing(self, inst, notes, g=1.0, p=0.0, wet=0.3, stem='base', vib=0.18, slide=0.05, human=0.008, chain=(), air=0.0):
        """A solo line in one breath: it slides from note to note, and long notes swell and begin to shake after a while."""
        part, drift, was, end = np.zeros((self.n + 10 * SR, 2)), 0.0, None, -9.0
        notes = sorted(notes, key=lambda q: q[0])
        octave = fit(inst, [q[2] for q in notes])
        for i, (b, d, m, v) in enumerate(notes):
            who, m = player(inst, m + octave)
            drift = 0.7 * drift + self.g.normal(0, human * 0.7)
            s, sec = self.at(b) / SR + drift, max(0.05, (self.at(b + d) - self.at(b)) / SR)
            join, on = abs(b - end) < 0.02, i + 1 < len(notes) and abs(notes[i + 1][0] - b - d) < 0.02
            vel = float(np.clip(v / 127 + self.g.normal(0, 0.02), 0.12, 1))
            ts = real.takes(who)
            near = min(abs(t[0] - m) for t in ts)
            ts = [t for t in ts if abs(t[0] - m) <= near + 0.5]
            ts = [t for t in ts if abs(t[1] - vel) <= min(abs(q[1] - vel) for q in ts) + 1e-6]
            home, _, path, loop, cents = ts[i % len(ts)]
            x, first_heard, first = recording(path)
            pre = min(first_heard - first, n_(0.04 if join or sec < 0.2 else 0.12))
            rel = 0.07 if on else 0.3
            n = pre + n_(sec) + n_(rel * 2.5)
            t = np.arange(n) / SR - pre / SR
            bend = np.zeros(n)
            if join and slide:
                w = min(slide, sec * 0.5)
                bend += np.clip(was - m, -4, 4) * 0.5 * (1 - np.tanh((t - 0.1 * w) / (w * 0.4)))
            elif sec > 0.3:
                bend -= 0.35 * np.exp(-np.maximum(t, 0) / 0.05)  # speaks a little low, then is there
            if sec > 0.45:
                rate = 5.3 + self.g.normal(0, 0.25)
                bend += vib * np.sin(2 * np.pi * rate * t + self.g.uniform(0, 1)) * np.clip((t - 0.28) / 0.35, 0, 1)
            if loop:
                a, e = loop[0] * SR, loop[1] * SR
            else:
                e = len(x) - n_(0.9)
                a = max(first_heard + n_(0.6), e - n_(4))
                a, e = (a, e) if e - a > n_(0.8) else (0, 0)
            y = _ride(x, float(first_heard - pre), 2 ** ((m + bend - home - cents / 100) / 12), float(a), float(e), float(n_(0.3)))
            loud = np.ones(n)
            k = n_(0.045 if join else 0.03)
            loud[:k] = np.sin(np.linspace(0, np.pi / 2, k)) ** 2
            if sec > 0.6:
                loud *= 0.88 + 0.22 * np.sin(np.pi * np.clip(t / sec, 0, 1)) ** 0.8
            if air:  # breath beside the tone
                hiss = svf(self.g.standard_normal(n), hz(m) * 2, 1.2, 'band')[:, None]
                y = y + hiss * air * np.sqrt(uniform_filter1d((y ** 2).mean(1), n_(0.02)))[:, None]
            h = pre + n_(sec)
            loud[h:] *= np.exp(-np.arange(n - h) / (rel * SR / 2.5)) * np.linspace(1, 0, n - h) ** 0.3
            y *= loud[:, None] * vel ** 1.3
            if vel < 0.8:
                y = fx(y, pb.LowpassFilter(3500 + 15000 * vel ** 1.5))
            put(part, y, (s + ROLL) * SR - pre)
            was, end = m, b + d
        x = fx(part, *chain) if chain else part
        self._mix(x * level(x), -n_(ROLL), g, p, wet, stem, False)

    def blow(self, long, short, notes, g=1.0, p=0.0, wet=0.2, stem='base', cut=0.6):
        """A wind part with short notes tongued and long ones held, from two sets of recordings."""
        for inst, part in ((long, [q for q in notes if q[1] > cut]), (short, [q for q in notes if q[1] <= cut])):
            if part:
                self.real(inst, part, g, p, wet, stem, tied=False, lead=0.06)

    def pluck(self, inst, notes, g=1.0, p=0.0, wet=0.2, stem='base', strings=2, detune=5.0, ring=0.0, human=0.007, chain=(), duck=False):
        """Plucked notes on double strings, never quite in tune with each other. ring: beats a note sounds on at least."""
        part, drift = np.zeros((self.n + 10 * SR, 2)), 0.0
        octave = fit(inst, [q[2] for q in notes])
        for i, (b, d, m, v) in enumerate(sorted(notes, key=lambda q: q[0])):
            who, m = player(inst, int(m) + octave)
            drift = 0.7 * drift + self.g.normal(0, human * 0.7)
            sec = max(0.06, (self.at(b + max(d, ring)) - self.at(b)) / SR)
            for k in range(strings):
                off = 0 if strings == 1 else (2 * k / (strings - 1) - 1) * detune / 2 + self.g.normal(0, 1)
                x, pre = note(who, m + off / 100, sec, float(np.clip(v / 127 + self.g.normal(0, 0.04), 0.12, 1)), i + k)
                put(part, x, (self.at(b) / SR + drift + k * self.g.uniform(0.002, 0.009) + ROLL) * SR - pre, 1 / np.sqrt(strings))
        x = fx(part, *chain) if chain else part
        self._mix(x * level(x), -n_(ROLL), g, p, wet, stem, duck)
