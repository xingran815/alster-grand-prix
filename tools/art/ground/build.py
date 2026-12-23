"""Makes assets/ground from CC0 photo scans: python3 build.py <folder with the zuujis-cc0 clones>. Sources in assets/ground/CREDITS.md."""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hdr
SRC, OUT, S = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/ground'), 1024
ph = lambda repo, n: [f'{SRC}/{repo}/{n}/1k/{n}_{k}_1k.jpg' for k in ('diff', 'nor_gl', 'rough', 'disp')]
ac = lambda n: [f'{SRC}/ambientcg-materials-snow/{n}/1K-JPG/{n}_1K-JPG_{k}.jpg' for k in ('Color', 'NormalGL', 'Roughness', 'Displacement')]
# file set, saturation kept, brightness
LAYERS = [(ph('polyhaven-textures-asphalt-and-bitumen', 'asphalt_02'), .35, 1.0), (ph('polyhaven-textures-brick-and-block', 'cobblestone_03'), .6, 1.0),
          (ph('polyhaven-textures-stone-2', 'large_grey_tiles'), .35, .95), (ac('Snow011'), .55, 1.18), (ac('Snow014'), .5, 1.3)]
load = lambda p, m: np.asarray(Image.open(p).convert(m).resize((S, S), Image.LANCZOS), np.float32)
col, nrm = [], []
for f, sat, k in LAYERS:
    c = load(f[0], 'RGB'); g = c @ np.array([.3, .59, .11], np.float32); c = (g[..., None] + (c - g[..., None]) * sat) * k
    n = load(f[1], 'RGB'); h = load(f[3], 'L'); lo, hi = np.percentile(h, [1, 99]); h = np.clip((h - lo) / max(hi - lo, 1) * 255, 0, 255)
    col.append(np.clip(c, 0, 255).astype(np.uint8)); nrm.append(np.dstack([n[..., 0], n[..., 1], h]).astype(np.uint8))
    print(f[0].split('/')[-1], c.mean((0, 1)))
Image.fromarray(np.vstack(col)).save(f'{OUT}/ground_c.webp', quality=82, method=6)
Image.fromarray(np.vstack(nrm)).save(f'{OUT}/ground_n.webp', quality=88, method=6)
def env(src, dst, top):
    a = hdr.read(f'{SRC}/{src}'); a = np.minimum(a, top); h, w, _ = a.shape; a = a.reshape(h // 2, 2, w // 2, 2, 3).mean((1, 3)); a /= np.mean(a); hdr.write(f'{OUT}/{dst}', a)
env('polyhaven-hdris-streets-and-town/cobblestone_street_night/cobblestone_street_night_1k.hdr', 'night.hdr', 60)
env('polyhaven-hdris-streets-and-town/dresden_square/dresden_square_1k.hdr', 'day.hdr', 20)
