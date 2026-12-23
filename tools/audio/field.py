"""Recordings made in the real places, all CC0 from Freesound. Each page: https://freesound.org/s/<id>/"""
import hashlib, os, urllib.request
from real import CACHE
from dsp import *

CDN = 'https://cdn.freesound.org/previews/'
TAPES = {  # name: (file on the server, recordist, title, sha256)
    'millerntor': ('829/829456_3625328-hq.mp3', 'itmightgetloud', 'Millerntor Stadium Crowd Reaction Mood Waves', '41b928d988ea51bfdc75376eae09ea5d98eeeead5b8fae82bf0beda2af870ca4'),
    'bochum': ('492/492984_6422521-hq.mp3', 'ralphloop', 'Soccer Stadium game FCSP vs. Bochum', '495e6da9b575da712294fb931fba9d6a9256276f15fcc1cbae90d91b3e6a9a00'),
    'hafengeburtstag': ('353/353436_185417-hq.mp3', 'ckater', 'Hamburg Port Anniversary 2013 mixed', '1b637d9461c6daf1534fbb37959a284fd6e57addd6bab84c0e548e1f4fe839b7'),
    'landungsbruecken': ('342/342878_627541-hq.mp3', 'Pfannkuchn', 'Distant harbour noise in a windy night, Hamburg Landungsbrücken', '3c82b46def085268d4b0652b17053f85fef15722817c2dddbb6833cbd4df785e'),
    'weihnachtsmarkt': ('457/457618_627541-hq.mp3', 'Pfannkuchn', 'Christmas Market Hamburg - People passing and talking', 'e2acd5e52e3e528699c53a1f2e8e4076350d26bd5f1d4cfb488ea9930959eb82'),
}


def tape(name, start, sec, blend=2.5, even=0.6):
    """A seamless stereo loop from a recording. `even` 0..1 holds back its loudest moments."""
    path, _, _, want = TAPES[name]
    home = os.path.join(CACHE, 'field', path.replace('/', '-'))
    if not os.path.exists(home):
        os.makedirs(os.path.dirname(home), exist_ok=True)
        with urllib.request.urlopen(CDN + path, timeout=300) as r:
            data = r.read()
        if hashlib.sha256(data).hexdigest() != want:
            raise RuntimeError(f'{path} is not the recording we checked')
        with open(f'{home}.{os.getpid()}', 'wb') as f:
            f.write(data)
        os.replace(f.name, home)
    with pb.io.AudioFile(home).resampled_to(SR) as f:
        f.seek(n_(start))
        x = f.read(n_(sec + blend)).T.astype(float)
    x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
    e = np.sqrt(uniform_filter1d((x ** 2).mean(1), n_(1.5))) + 1e-6
    x = x * ((np.median(e) / e) ** even)[:, None]
    n, k = n_(sec), n_(blend)
    w = np.sin(np.linspace(0, np.pi / 2, k))[:, None]
    x[:k] = x[:k] * w + x[n:n + k] * w[::-1]
    return x[:n] * db(-24 - loudness(x[:n]))
