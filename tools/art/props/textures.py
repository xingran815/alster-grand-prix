"""Shared detail texture array: 16 tileable layers of 512 px. Each layer holds brightness, normal x, normal y.
Written as one grey WebP, 4x4 layers per plane, three planes on top of each other."""
import sys; sys.path.insert(0, '/home/user/pw/py')
import numpy as np
from PIL import Image
from scipy import ndimage as nd
C = '/home/user/cc0/'; S = 512; A = '/home/user/wt-props/assets/props/'
rng = np.random.default_rng(4)
def blur(a, s): return nd.gaussian_filter(a, s, mode='wrap')
def noise(s): a = blur(rng.normal(size=(S, S)), s); return a / a.std()
def fromh(h, k=1.):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.sqrt(gx * gx + gy * gy + 1); return -gx / n, gy / n
def photo(col, nor, con=1., ns=1., rot=False, crop=None, lo=60):
    i = Image.open(C + col).convert('RGB'); n = Image.open(C + nor).convert('RGB')
    if crop: i = i.crop(crop); n = n.crop(crop)
    i = np.asarray(i.resize((S, S), Image.LANCZOS), float) / 255; n = np.asarray(n.resize((S, S), Image.LANCZOS), float) / 127.5 - 1; l = (i ** 2.2) @ [.3, .55, .15]; l = l / np.maximum(blur(l, lo), 1e-3); l = l / l.mean(); l = 1 + (l - 1) * con; nx, ny = n[..., 0] * ns, n[..., 1] * ns
    if rot: l = np.rot90(l); nx, ny = -np.rot90(ny), np.rot90(nx)
    return l, nx, ny
y, x = np.mgrid[0:S, 0:S] / S
def knit():
    n = 16; m = 20; u = x * n % 1; v = (y * m + np.abs(u - .5) * 1.5) % 1; h = np.sqrt(np.clip(1 - ((np.abs(u - .5) - .25) / .25) ** 2, 0, 1)) * .8 + .5 * np.sqrt(np.clip(1 - ((v - .5) / .5) ** 2, 0, 1)); f = np.sin((v * 3 + u * 2) * 6.28 * 2) * .05; h = blur(h + f + noise(.7) * .04, .8); a = fromh(h, 4.); l = .45 + .75 * h / h.max() + noise(1) * .05; return l / l.mean(), *a
def nylon():
    n = 64; h = np.sin(x * n * 6.283) * np.sin(y * n * 6.283) * .3; r = (np.minimum(x * 8 % 1, 1 - x * 8 % 1) < .05) | (np.minimum(y * 8 % 1, 1 - y * 8 % 1) < .05); w = blur(rng.normal(size=(S, S)), 14); w = w / w.std(); h2 = h * .3 + blur(r.astype(float), 1) * .25; a = fromh(h2 + w * .45, 1.5); l = 1 + .06 * h + noise(6) * .02 - .04 * r; return l, *a
def plastic(): h = noise(1.6); a = fromh(h, .10); return 1 + noise(30) * .03 + h * .01, *a
def rubber(): h = noise(1.1) + noise(4); a = fromh(h, .12); g = noise(24) * .10 + noise(3) * .06; return 1 + g, *a
def grime(): g = noise(2) * .05 + np.minimum(noise(9), 0) * .10 + np.minimum(noise(28), 0) * .10; a = fromh(noise(3) * .3, .2); return 1 + g, *a
def brushed():
    h = nd.gaussian_filter(rng.normal(size=(S, S)), (.6, 60), mode='wrap'); h /= h.std(); a = fromh(h, .10); return 1 + h * .07, *a
def snow(): h = noise(1) * .25 + noise(5) * 1.2 + noise(18) * 3; a = fromh(h, .35); return 1 + noise(2) * .025 + noise(14) * .02, *a
def leather():
    # fine pebbled grain: distance to the nearest of many scattered points
    from scipy.spatial import cKDTree
    q = rng.random((2600, 2)); q = np.vstack([q + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)]); d, _ = cKDTree(q).query(np.stack([y.ravel(), x.ravel()], 1), k=2); h = np.clip((d[:, 1] - d[:, 0]) * 90, 0, 1).reshape(S, S); h = blur(h, .9) + noise(6) * .12; a = fromh(h, .9); return .93 + .1 * h + noise(20) * .03, *a
B = 'ambientcg-materials-'
layers = [
 (np.ones((S, S)), np.zeros((S, S)), np.zeros((S, S))), plastic(), brushed(), rubber(), knit(), nylon(),
 photo('polyhaven-textures-textiles-and-leather/caban/1k/caban_diff_1k.jpg', 'polyhaven-textures-textiles-and-leather/caban/1k/caban_nor_gl_1k.jpg', 1., 1.3),
 leather(),
 photo(B + 'planks/Planks012/1K-JPG/Planks012_1K-JPG_Color.jpg', B + 'planks/Planks012/1K-JPG/Planks012_1K-JPG_NormalGL.jpg', .62),
 photo(B + 'wood/Wood026/1K-JPG/Wood026_1K-JPG_Color.jpg', B + 'wood/Wood026/1K-JPG/Wood026_1K-JPG_NormalGL.jpg', 1.2),
 photo(B + 'bark/Bark004/1K-JPG/Bark004_1K-JPG_Color.jpg', B + 'bark/Bark004/1K-JPG/Bark004_1K-JPG_NormalGL.jpg', .8),
 photo(B + 'roofing-tiles/RoofingTiles003/1K-JPG/RoofingTiles003_1K-JPG_Color.jpg', B + 'roofing-tiles/RoofingTiles003/1K-JPG/RoofingTiles003_1K-JPG_NormalGL.jpg', .7),
 photo(B + 'concrete/Concrete012/1K-JPG/Concrete012_1K-JPG_Color.jpg', B + 'concrete/Concrete012/1K-JPG/Concrete012_1K-JPG_NormalGL.jpg'), snow(),
 photo('polyhaven-textures-textiles-and-leather/curly_teddy_natural/1k/curly_teddy_natural_diff_1k.jpg', 'polyhaven-textures-textiles-and-leather/curly_teddy_natural/1k/curly_teddy_natural_nor_gl_1k.jpg', 1.3, 1.2), grime()]
P = np.zeros((3 * 4 * S, 4 * S), np.uint8)
for i, (l, nx, ny) in enumerate(layers):
    r, c = divmod(i, 4)
    for k, q in enumerate((np.clip(l * .5, 0, 1), np.clip(nx * .5 + .5, 0, 1), np.clip(ny * .5 + .5, 0, 1))): P[(k * 4 + r) * S:(k * 4 + r + 1) * S, c * S:(c + 1) * S] = np.round(q * 255)
im = Image.fromarray(P).convert('RGB'); im.save(A + 'detail.webp', quality=52, method=6); im.resize((1024, 3072), Image.LANCZOS).save('/home/user/pw/detail.jpg')
import os; print(os.path.getsize(A + 'detail.webp'))
