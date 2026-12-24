"""Puts the film together from the shots, the game's sounds and its music, as cut.json says.

  python3 tools/film/edit.py sound   <sounds folder> <out.wav>
  python3 tools/film/edit.py picture <shots folder> <titles folder> <work folder>
  python3 tools/film/edit.py join    <work folder> <sound.wav> <out.mp4> [crf] [width]
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).parent
CUT = json.loads((HERE / 'cut.json').read_text())
RATE, FPS, LEAD, PAD = 48000, 60, 0.8, 0.15  # LEAD: sound before a shot begins; PAD: lead-in of the game's songs
MUSIC = HERE / '../../audio/music'


def bars():
    """Start and end of every shot and song in seconds. Both lists run over the same bars."""
    edges = [0.0]
    for s in CUT['songs']:
        s['at'] = edges[-1]
        edges.append(s['at'] + s['bars'] * s['bar'])
    starts, n = [], 0.0
    for s in CUT['shots'] + [{'bars': 0}]:
        left, song = n, 0
        while song < len(CUT['songs']) - 1 and left > CUT['songs'][song]['bars'] - 1e-6:
            left -= CUT['songs'][song]['bars']; song += 1
        starts.append(CUT['songs'][song]['at'] + left * CUT['songs'][song]['bar'])
        n += s['bars']
    return starts


def run(*a, **k):
    return subprocess.run([str(x) for x in a], check=True, capture_output=True, **k)


def sound(folder, out):
    import numpy as np
    starts = bars()
    total = round((starts[-1] + 0.05) * RATE)
    mix = np.zeros((total, 2), np.float32)

    def ramp(n, points):  # a volume curve through (seconds, level) points
        t, v = zip(*points)
        return np.interp(np.arange(n) / RATE, t, v).astype(np.float32)[:, None]

    def lay(clip, at):  # add a clip that starts at this second
        i = round(at * RATE)
        a, b = max(0, i), min(total, i + len(clip))
        mix[a:b] += clip[a - i:b - i]

    def tuned(tempo, tune):  # faster, and moved by semitones
        return ['-af', f'rubberband=tempo={tempo}:pitch={2 ** (tune / 12)}:pitchq=quality:channels=together'] if tempo != 1 or tune else []

    def song(name, tempo=1, tune=0):
        raw = run('ffmpeg', '-v', 'error', '-i', MUSIC / f'{name}.mp3', '-ar', RATE, '-ac', 2, *tuned(tempo, tune), '-f', 'f32le', '-').stdout
        return np.frombuffer(raw, np.float32).reshape(-1, 2)

    def dips(n, which, at=0):  # at a hit the music steps back (which 2) and the sound comes forward (which 3)
        g = np.ones((n, 1), np.float32)
        for s, t in zip(CUT['shots'], starts):
            if 'hit' in s:
                b, hold, v = t + s['hit'][0] - at, s['hit'][1], s['hit'][which]
                g *= ramp(n, [(b - 0.04, 1), (b - 0.005, v), (b + hold, v), (b + hold + 0.35, 1)])
        return g

    X = 0.03  # songs change over across the bar line
    for k, s in enumerate(CUT['songs']):
        length, start = s['bars'] * s['bar'], PAD / s.get('tempo', 1) + s['from'] * s['bar']
        last = k == len(CUT['songs']) - 1
        i, n = round((start - X) * RATE), round((length + 2 * X) * RATE)
        cut = lambda name: song(name, s.get('tempo', 1), s.get('tune', 0))[i:i + n].copy()
        clip = cut(s['song'])
        if s.get('hot'):
            hot = cut(s['song'] + '-hot')
            points = [(-1, 0)]
            for a, b in s['hot']:
                points += [(a * s['bar'] + X - 0.04, 0), (a * s['bar'] + X + 0.02, 1), (b * s['bar'] + X - 0.04, 1), (b * s['bar'] + X + 0.02, 0)]
            clip += hot * ramp(len(hot), points)
        if 'under' in s:  # under water the music goes dull
            f = np.fft.rfft(clip, axis=0)
            hz = np.fft.rfftfreq(len(clip), 1 / RATE)[:, None]
            dull = np.fft.irfft(f / np.sqrt(1 + (hz / 600) ** 4), len(clip), axis=0).astype(np.float32) * 1.15
            a, b = [q * s['bar'] + X for q in s['under']]
            w = ramp(len(clip), [(a, 0), (a + 0.12, 1), (b - 0.12, 1), (b, 0)])
            clip = clip * (1 - w) + dull * w
        end = len(clip) / RATE
        clip *= ramp(len(clip), [(0, 0), (X - 0.012, 1), (end - (0.6 if last else X + 0.045), 1), (end - (0 if last else X + 0.01), 0)]) * s.get('gain', 1)
        lay(clip, s['at'] - X)

    mix *= dips(total, 2)
    shots = CUT['shots']
    for k, s in enumerate(shots):
        if s['shot'] == 'end':  # the finish rings on
            continue
        tail = shots[k + 1]['shot'] == 'end'
        length = (starts[-1] if tail else starts[k + 1]) - starts[k]
        clip = np.fromfile(Path(folder) / f"{s['shot']}.f32", np.float32).reshape(-1, 2)
        if s.get('tune'):
            clip = np.frombuffer(run('ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', '-', *tuned(1, s['tune']), '-f', 'f32le', '-', input=clip.tobytes()).stdout, np.float32).reshape(-1, 2)
        clip = clip[round(s.get('skip', 0) / FPS * RATE):]
        clip = clip[:round((LEAD + length + (0 if tail else 0.3)) * RATE)]
        clip = clip * ramp(len(clip), [(LEAD - 0.1, 0), (LEAD + 0.02, 1), (LEAD + length - (1.0 if tail else 0.02), 1), (LEAD + length + (0 if tail else 0.28), 0)])
        lay(clip * CUT.get('sounds', 0.8) * s.get('sound', 1) * dips(len(clip), 3, starts[k] - LEAD), starts[k] - LEAD)
        print(f"{s['shot']:9s} {starts[k]:6.2f} s  sounds {20 * np.log10(np.sqrt((clip ** 2).mean()) + 1e-9):6.1f} dB")

    raw = ['-f', 'f32le', '-ar', RATE, '-ac', 2, '-i', '-']
    def loud(chain):
        log = run('ffmpeg', *raw, '-af', f'{chain}ebur128=peak=true', '-f', 'null', '-', input=mix.tobytes()).stderr.decode()
        return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', log)[-1])
    gain, limit = 0.0, 'alimiter=limit=0.78:attack=4:release=80:level=0,'
    for _ in range(3):
        gain += -14 - loud(f'volume={gain}dB,{limit}')[0]
    print('loudness, peak:', loud(f'volume={gain}dB,{limit}'), 'gain', round(gain, 1))
    run('ffmpeg', '-y', *raw, '-af', f'volume={gain}dB,{limit[:-1]}', '-c:a', 'pcm_s24le', out, input=mix.tobytes())


def pictures(folder, titles, work):
    """Each shot with its words, nearly without loss."""
    starts = bars()
    titles, work = Path(titles), Path(work)
    work.mkdir(parents=True, exist_ok=True)
    at = json.loads((titles / 'at.json').read_text())
    shots = CUT['shots']
    frame = [round(t * FPS) + s.get('late', 0) for t, s in zip(starts, shots + [{}])]

    def one(k):
        s = shots[k]
        n = frame[k + 1] - frame[k]
        long = n / FPS
        words = []  # name, seconds until it shows, slides in from, stays past the cut
        t = s.get('text')
        if isinstance(t, list):
            goes_on = lambda j: 0 <= j < len(shots) and isinstance(shots[j].get('text'), list) and shots[j]['text'][0] == t[0]  # the month stays, only the event changes
            words.append((f"c-{s['shot']}", 0.08, None if goes_on(k - 1) else 'side', goes_on(k + 1)))
        elif t == 'end':
            words += [('end1', 0.15, 'up', True), ('end2', 0.95, 'up', True), ('end3', 1.6, None, True)]
        elif t:
            words.append((t, 0.05 if k else 0, None if not k or shots[k - 1].get('text') == t else 'up', k + 1 < len(shots) and shots[k + 1].get('text') == t))
        if 'month' in s:
            words.append((f"y-{s['month']}", 0, None, True))
        first_year = next(i for i, x in enumerate(shots) if 'month' in x)
        inputs, chain, last = [], [f"[0:v]trim=start_frame={s.get('skip', 0)}:end_frame={s.get('skip', 0) + n},setpts=N/{FPS}/TB,scale=flags=lanczos,format=yuv444p[v0]"], 'v0'
        if 'light' in s:
            chain.append(f"[{last}]eq=gamma={s['light']}[light]")
            last = 'light'
        if t == 'end':  # calmer behind the words
            chain.append(f"[{last}]eq=brightness='-0.09*min(1,t/0.5)':saturation='1-0.15*min(1,t/0.5)':eval=frame[dim]")
            last = 'dim'
        for i, (name, wait, way, stays) in enumerate(words, 1):
            x, y = at[name]
            inputs += ['-loop', 1, '-framerate', FPS, '-t', f'{long:.4f}', '-i', titles / f'{name}.png']
            fades = [] if (way is None and name != 'end3' and not (name[0] == 'y' and k == first_year)) else [f'fade=in:st={wait}:d=0.22:alpha=1']
            if not stays:
                fades.append(f'fade=out:st={long - 0.18:.3f}:d=0.16:alpha=1')
            chain.append(f"[{i}:v]{','.join(['format=yuva444p', *fades])}[w{i}]")
            ease = f'pow(1-min(1,max(0,(t-{wait})/0.4)),3)'
            px = f"{x}-70*{ease}" if way == 'side' else x
            py = f"{y}+45*{ease}" if way == 'up' else y
            chain.append(f"[{last}][w{i}]overlay=x='{px}':y='{py}':format=yuv444[v{i}]")
            last = f'v{i}'
        run('ffmpeg', '-y', '-v', 'error', '-framerate', FPS, '-i', Path(folder) / f"{s['shot']}.h264", *inputs, '-filter_complex', ';'.join(chain), '-map', f'[{last}]', '-frames:v', n,
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', 8, '-pix_fmt', 'yuv444p', '-r', FPS, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', work / f'{k:02d}.mp4')
        print(s['shot'], n, flush=True)

    only = os.environ.get('ONLY')  # shots by name, to redo a few
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(one, [k for k, s in enumerate(shots) if not only or s['shot'] in only.split(',')]))
    (work / 'list.txt').write_text(''.join(f"file '{k:02d}.mp4'\n" for k in range(len(shots))))


def join(work, wav, out, crf='17', width=None):
    small = ['-vf', f'fps=30,scale={width}:-2:flags=lanczos,format=yuv420p'] if width else ['-pix_fmt', 'yuv420p']  # for chats: half the pictures, a small file
    run('ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-i', Path(work) / 'list.txt', '-i', wav, *small, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-profile:v', 'high',
        '-maxrate', '3M' if width else '24M', '-bufsize', '6M' if width else '36M', '-g', 30 if width else FPS, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
        '-c:a', 'aac', '-b:a', '128k' if width else '256k', '-movflags', '+faststart', '-shortest', '-metadata', 'title=Alster Grand Prix: Hamburg 2026', out)


if __name__ == '__main__':
    {'sound': sound, 'picture': pictures, 'join': join}[sys.argv[1]](*sys.argv[2:])
