# Packs 16 tiling PBR materials into two 4x4 sheets: colour, and normal.x / normal.y / roughness.
# usage: python3 tiles.py <cc0 folder> <out folder>
import sys, os, glob
import numpy as np
from PIL import Image
CC, OUT = sys.argv[1], sys.argv[2]; N = 512
def find(p):
    g = glob.glob(os.path.join(CC, '*', '*', '*', p)); assert g, p; return g[0]
def img(p, mode='RGB'): return np.asarray(Image.open(find(p)).convert(mode), np.float32) / 255
def fit(a, rep=1):
    s = N // rep; im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((s, s), Image.LANCZOS); a = np.asarray(im, np.float32) / 255
    return np.tile(a, (rep, rep) + (1,) * (a.ndim - 2))
def acg(n, rep=1):
    c = img(n + '_1K-JPG_Color.jpg'); nm = img(n + '_1K-JPG_NormalGL.jpg'); r = img(n + '_1K-JPG_Roughness.jpg', 'L')
    try: ao = img(n + '_1K-JPG_AmbientOcclusion.jpg', 'L')
    except AssertionError: ao = np.ones_like(r)
    return [fit(c * (0.45 + 0.55 * ao[..., None]), rep), fit(nm, rep), fit(r, rep)]
def ph(n, rep=1):
    c = img(n + '_diff_1k.jpg'); nm = img(n + '_nor_gl_1k.jpg'); arm = img(n + '_arm_1k.jpg')
    return [fit(c * (0.45 + 0.55 * arm[..., :1]), rep), fit(nm, rep), fit(arm[..., 1], rep)]
def neutral(t, mean=0.80, sat=0.25, con=1.0):
    c = t[0]; g = c.mean(2, keepdims=True); c = g + (c - g) * sat; m = c.mean((0, 1)); c = (c / m - 1) * con + 1; t[0] = np.clip(c * mean, 0, 1); return t
def gain(t, k): t[0] = np.clip(t[0] * np.array(k, np.float32), 0, 1); return t
def noise(seed, oct=5, base=4):
    r = np.random.default_rng(seed); o = np.zeros((N, N), np.float32); a = 1
    for i in range(oct):
        k = base * 2 ** i; g = r.random((k, k)).astype(np.float32); g = np.pad(g, 2, mode='wrap'); s = N // k
        im = np.asarray(Image.fromarray(g).resize(((k + 4) * s, (k + 4) * s), Image.BICUBIC)); o += a * im[2 * s:2 * s + N, 2 * s:2 * s + N]; a *= .5
    o -= o.min(); return o / o.max()
def nrm(h, k):  # height in pixels -> GL normal
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
    n = np.stack([-dx, dy, np.ones_like(h)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); return n * .5 + .5
def addn(a, b): x = a * 2 - 1; y = b * 2 - 1; o = np.stack([x[..., 0] + y[..., 0], x[..., 1] + y[..., 1], x[..., 2]], 2); o /= np.linalg.norm(o, axis=2, keepdims=True); return o * .5 + .5
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
L = []
stucco = neutral(ph('white_plaster_02'), .84, .3, .55); L.append(stucco)                     # 0 stucco 3 m
L.append(gain(acg('Bricks101'), [.80, .74, .72]))                                             # 1 red brick 1.9 m
L.append(gain(ph('red_brick_03', 2), [1.0, .98, 1.0]))                                        # 2 clinker 2.2 m
L.append(neutral(acg('Bricks064'), .78, .55, 1.0))                                            # 3 ashlar 3.8 m
L.append(neutral(acg('Bricks084'), .78, .5, 1.0))                                             # 4 tuff 4 m
sl = acg('RoofingTiles003'); sl[0] = np.clip(sl[0] * 1.9 * np.array([.95, 1, 1.12]), 0, 1); sl[2] = sl[2] * .7; L.append(sl)  # 5 slate 3 m
L.append(gain(acg('RoofingTiles012B'), [.86, .8, .8]))                                        # 6 clay pantiles 3 m
# 7 copper: patina over standing seams, brown where the rain does not reach
m = acg('Metal014'); g = m[0].mean(2); g = (g - g.min()) / (g.max() - g.min()); n1 = noise(3); st = np.repeat(noise(5, 6, 8).mean(0)[None], N, 0); st = (st - st.min()) / (st.max() - st.min())
pat = smooth(.25, .8, g * .45 + n1 * .35 + st * .35)[..., None]; c = np.array([.20, .30, .27]) * (1 - pat) + np.array([.50, .72, .63]) * pat; c *= (.86 + .28 * noise(9)[..., None])
q = np.abs(((xx / N * 5) % 1) - .5) * N / 5; seam = smooth(4.5, 2, q); hz = smooth(1.6, .4, np.abs(((yy / N * 2 + np.floor(xx / N * 5 + .5) * .37) % 1) - .5) * N / 2); h = seam * 7 - hz * 1.2
c = c * (1 - .35 * smooth(7, 4, q) * (1 - seam))[..., None]; L.append([c.astype(np.float32), addn(m[1], nrm(h, .8)), np.clip(.55 + .25 * n1, 0, 1)])  # 7 copper 3 m
n = noise(21, 6, 8); L.append([np.repeat((.92 + .08 * n)[..., None], 3, 2), nrm(n * 1.2, 1), .42 + .2 * n])  # 8 paint 1.5 m
L.append(neutral(ph('plaster_grey_04'), .72, .5, 1.0))                                        # 9 concrete 3 m
sn = acg('Snow010A'); sn[0] = np.clip(sn[0] * .3 + .68 * np.array([.97, .985, 1.0]), 0, 1); sn[2] = sn[2] * 0 + .62 + .2 * noise(8); L.append(sn)  # 10 snow 2 m
# 11 wood boards
w = np.repeat(noise(31, 6, 8)[:1], N, 0) * .5 + noise(32) * .5; b = np.floor(xx / N * 10); pr = np.random.default_rng(4).random(10)[b.astype(int)]; e = np.abs(((xx / N * 10) % 1) - .5) * 2
gr = noise(33, 6, 16); gr = np.asarray(Image.fromarray(gr).resize((N, N * 6), Image.BICUBIC))[:N]; c = (.62 + .22 * pr + .22 * (gr - .5)) * (1 - .6 * smooth(.93, .99, e)); L.append([np.repeat(c[..., None], 3, 2) * np.array([1, .93, .86]), nrm(gr * 2 - smooth(.9, 1, e) * 4, .6), .55 + .25 * gr])
L.append(gain(ph('church_bricks_03'), [.95, .92, .92]))                                       # 12 old brick 2.4 m
# 13 expressionist brickwork: courses with a projecting zigzag
s = [a.copy() for a in ph('red_brick_03', 2)]; u = xx / N * 4; v = yy / N * 4; z = np.abs(((u + v) % 2) - 1); z2 = np.abs(((u - v) % 2) - 1); h = smooth(.42, .5, np.maximum(z, z2) % .5 * 2 - .25)
h = smooth(.78, .82, np.maximum(z, z2)); sh = np.clip(np.roll(h, 6, 0) - h, 0, 1); s[0] = np.clip(s[0] * (.78 + .5 * h - .35 * sh)[..., None], 0, 1); s[1] = addn(s[1], nrm(h * 9, .7)); L.append(s)
# 14 rusticated stucco: deep horizontal joints with staggered butt joints, 2.4 m square, 6 courses
f = (yy / N * 6) % 1; row = np.floor(yy / N * 6); d = np.minimum(f, 1 - f) * N / 6; jx = np.abs(((xx / N * 2.5 * 2 + (row % 2) * .5) % 1) - .5) * N / 5; jx = np.minimum(np.abs(((xx / N * 3 + (row % 2) * .5) % 1)), 1 - ((xx / N * 3 + (row % 2) * .5) % 1)) * N / 3
g = np.minimum(d, jx + 3); h = smooth(0, 7, g) * 10; s = [a.copy() for a in stucco]; s[0] = s[0] * (.50 + .50 * smooth(1, 8, g))[..., None]; s[1] = addn(s[1], nrm(h, .8)); L.append(s)
# 15 glazed white brick / tiles for shop plinths and the fifties
f = (yy / N * 8) % 1; row = np.floor(yy / N * 8); d = np.minimum(f, 1 - f) * N / 8; u = (xx / N * 4 + (row % 2) * .5) % 1; g = np.minimum(d, np.minimum(u, 1 - u) * N / 4); k = smooth(.5, 2.5, g); rr = np.random.default_rng(6).random((8, 4))[row.astype(int), np.floor((xx / N * 4 + (row % 2) * .5) % 4).astype(int)]
L.append([np.repeat((.45 + k * (.38 + .1 * rr))[..., None], 3, 2), nrm(k * 4 + noise(12) * 1.5, .6), .9 - k * .72])
C = Image.new('RGB', (N * 4, N * 4)); R = Image.new('RGB', (N * 4, N * 4))
for i, (c, nn, r) in enumerate(L):
    p = ((i % 4) * N, (i // 4) * N); t8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    C.paste(t8(c), p); R.paste(t8(np.stack([nn[..., 0], nn[..., 1], r], 2)), p)
C.save(f'{OUT}/tiles_c.webp', quality=84, method=6); R.save(f'{OUT}/tiles_n.webp', quality=86, method=6)
C.save('/tmp/b/tiles_c.png'); R.save('/tmp/b/tiles_n.png')
