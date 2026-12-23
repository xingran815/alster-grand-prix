# Step 4: the cloth atlas. Red and green = normal, blue = light and dark of the weave and folds (0.5 is plain).
import sys, os, glob, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, '/home/user/tools/pylib_people'); from cast import *
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, gaussian_filter1d as g1, map_coordinates
S = 2048; ATL = np.zeros((S, S, 3), np.float32); ATL[:] = (.5, .5, .5); rng = np.random.default_rng(11)
import re; src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wear.py')).read(); PANEL = {}; exec('\n'.join(l for l in src.split('\n') if l.startswith(('PANEL', 'for r, k'))))
CC = '/home/user/cc0/'; unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(w, h, sx, sy): n = rng.normal(size=(h, w)); f = np.fft.rfft2(n); f *= np.exp(-2 * np.pi ** 2 * ((np.fft.fftfreq(h)[:, None] * sy) ** 2 + (np.fft.rfftfreq(w)[None] * sx) ** 2)); n = np.fft.irfft2(f, (h, w)); return n / n.std()
def tile(name, w, h, rep, grey=True):   # a photographed fabric, evened out, around 1
    f = glob.glob(f'{CC}/polyhaven-textures-textiles-and-leather*/{name}/1k/{name}_diff_1k.jpg')[0]; im = np.asarray(Image.open(f).convert('L').resize((512, 512), 3), float); im = im / gf(im, 40, mode='wrap'); s = int(512 / rep); im = np.asarray(Image.fromarray(im.astype('f4')).resize((s, s), 3)); return np.tile(im, (h // s + 1, w // s + 1))[:h, :w]
def tilt(H, wm, hm):   # slopes of a height field in metres
    h, w = H.shape; return np.stack([-(np.roll(H, -1, 1) - np.roll(H, 1, 1)) / (2 * wm / w), -np.gradient(H, axis=0) / (hm / h), np.ones_like(H)], -1)
def put(k, N, L):
    x, y, w, h = [int(v * S) for v in PANEL[k]]; assert L.shape == (h, w), (k, L.shape, h, w); N = unit(N); a = np.stack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, np.clip(L * .5, 0, 1)], -1); ATL[S - y - h:S - y] [:, x:x + w] = a[::-1]
def drape(k, w, h, sm=.10):
    if k == 'puffer_body' and not os.path.exists(f'{WORK}/drape/{k}.npz'): N, H, c = drape('puffer_sleeve', w // 2, h); return tuple(np.concatenate([x, np.roll(x, 37, 1)], 1) for x in (N, H, c))
    d = np.load(f'{WORK}/drape/{k}.npz'); P, G = d['P'], d['G']; nv, nu, _ = P.shape
    def nor(X): du = np.roll(X, -1, 1) - np.roll(X, 1, 1); dv = np.gradient(X, axis=0); return unit(np.cross(du, dv)), unit(du)
    D = P - G; P = G + D if 'wool' not in k else G + g1(g1(D, 2.2, axis=1, mode='wrap'), 2.2, axis=0); n = nor(P)[0]; b, t = nor(G + g1(g1(D, sm * nu, axis=1, mode='wrap'), sm * nv, axis=0, mode='nearest')); bt = np.cross(b, t); N = np.stack([(n * q).sum(-1) for q in (t, bt, b)], -1); hh = (D * b).sum(-1)
    yy, xx = np.meshgrid(np.linspace(0 if 'puffer' in k else (nv - 1) * .07, nv - 1, h), np.linspace(0, nu, w, endpoint=False), indexing='ij'); f = lambda A: map_coordinates(np.concatenate([A, A[:, :4]], 1), [yy, xx], order=1); N = np.stack([f(N[..., i]) for i in range(3)], -1); hh = f(hh); N[..., 2] = np.maximum(N[..., 2], .12); cav = hh - gf(hh, h * .02, mode=('nearest', 'wrap'))
    if 'puffer' in k:   # down hangs a little in every tube: put the bulge back in the middle
        l = 1.0 if 'body' in k else .62; ph = ((np.arange(h) / (h - 1) * l - .046) / .092) % 1; ny = N[..., 1].mean(1); b = np.array([ny[abs((ph - q + .5) % 1 - .5) < .05].mean() for q in np.linspace(0, 1, 21)]); sy = (b - b[::-1]) / 2; N[..., 1] += (np.interp(ph, np.linspace(0, 1, 21), sy * 1.0) - ny)[:, None]; N[..., 2] = np.sqrt(np.maximum(.03, 1 - N[..., 0] ** 2 - N[..., 1] ** 2))
    N = unit(N); N[..., :2] *= {'wool_body': .15, 'wool_sleeve': .75, 'parka_body': .5, 'parka_sleeve': .85}.get(k, 1); return unit(N), hh, np.clip(1 + cav * {'wool_body': 18, 'wool_sleeve': 45, 'parka_body': 40, 'parka_sleeve': 60}.get(k, 80), .45, 1.15)
def add(N, H, wm, hm): t = tilt(H, wm, hm); return unit(np.stack([N[..., 0] / N[..., 2] + t[..., 0], N[..., 1] / N[..., 2] + t[..., 1], np.ones(H.shape)], -1))
def xy(w, h, wm, hm): X, Y = np.meshgrid((np.arange(w) + .5) / w * wm - wm / 2, hm - (np.arange(h) + .5) / h * hm); return X, Y   # metres from the front line, metres down from the neck
def bump(d, r): return np.clip(1 - (d / r) ** 2, 0, 1) ** .5
for kind in ('puffer', 'wool', 'parka'):
    w, h = 1024, 512; W, HH = 1.2, 1.0; N, hh, cav = drape(kind + '_body', w, h); X, Y = xy(w, h, W, HH); H = np.zeros((h, w)); L = cav.copy(); ax = abs(X)
    if kind == 'puffer':
        dq = abs((Y - (1 - .092 * .5)) / .092 % 1); dq = np.minimum(dq, 1 - dq) * .092; L *= .72 + .28 * ss(0, .007, dq); H -= .002 * np.exp(-(dq / .003) ** 2)
        z = np.exp(-(ax / .010) ** 4); H += .004 * z; L *= 1 - .62 * np.exp(-(ax / .0045) ** 2); H += .0015 * (np.sin(Y * 2 * np.pi / .010) > 0) * (ax < .004)
        for sg in (-1, 1): d = abs((X - sg * (.17 + (Y - .50) * .35))); m = np.exp(-(d / .006) ** 2) * ss(.40, .41, Y) * ss(.585, .575, Y); H -= .003 * m; L *= 1 - .6 * m
        L *= 1 + .03 * noise(w, h, 2, 2)
    if kind == 'wool':
        fab = tile('caban', w, h, 6); L *= fab ** .9; H += .0004 * noise(w, h, 1.2, 1.2)
        H += .0035 * ss(.052, .048, X) * ss(-.3, -.28, X); L *= 1 - .45 * np.exp(-((X - .053) / .004) ** 2)
        for sg in (-1, 1):
            e = sg * X - (.115 - Y * .30); la = ss(.004, -.004, e) * ss(.33, .325, Y) * (sg * X > -.01); H += .003 * la; L *= 1 - .4 * np.exp(-(e / .005) ** 2) * ss(.33, .325, Y) * (sg * X > 0)
            px, py = sg * X - .175, Y - .53; m = ss(.085, .082, abs(px)) * ss(.03, .027, abs(py)); H += .003 * m; L *= 1 - .4 * np.exp(-((py - .032) / .005) ** 2) * (abs(px) < .085)
        for y in np.arange(.30, .75, .115): d = np.hypot(X, Y - y); H += .004 * bump(d, .013) - .003 * (d < .003); L = np.where(d < .0125, .42 + .2 * (d > .009), L); L *= 1 - .3 * np.exp(-((d - .0145) / .003) ** 2)
        L *= 1 - .4 * np.exp(-((W / 2 - ax) / .004) ** 2) * (Y > .45)
    if kind == 'parka':
        L *= tile('poly_wool_herringbone', w, h, 10) ** .35; fl = ss(.036, .032, ax); H += .004 * fl; L *= 1 - .5 * np.exp(-((ax - .036) / .004) ** 2); st = np.exp(-((ax - .028) / .0012) ** 2) * (np.sin(Y * 2 * np.pi / .007) > -.2); L *= 1 + .12 * st
        for y in np.arange(.06, .85, .13): d = np.hypot(X, Y - y); H += .003 * bump(d, .008); L = np.where(d < .0075, .5, L)
        m = np.exp(-((Y - .45) / .010) ** 2); H += .003 * m; L *= 1 - .25 * np.exp(-((Y - .464) / .004) ** 2)
        for sg in (-1, 1):
            for cx, cy, a, b in ((.19, .62, .095, .10), (.16, .26, .065, .07)):
                px, py = sg * X - cx, Y - cy; m = ss(a, a - .004, abs(px)) * ss(b, b - .004, abs(py)); H += .005 * m; L *= 1 - .4 * np.exp(-((np.maximum(abs(px) - a, abs(py) - b)) / .004) ** 2); f = m * ss(-b + .058, -b + .054, py); H += .003 * f; L *= 1 - .45 * np.exp(-((py + b - .058) / .004) ** 2) * m
    put(kind + '_body', add(N, H, W, HH), L)
    w, h = 512, 512; W, HH = .52, .62; N, hh, cav = drape(kind + '_sleeve', w, h); X, Y = xy(w, h, W, HH); H = np.zeros((h, w)); L = cav.copy()
    if kind == 'puffer': dq = abs((Y - (.62 - .046)) / .092 % 1); dq = np.minimum(dq, 1 - dq) * .092; L *= .72 + .28 * ss(0, .007, dq); H -= .002 * np.exp(-(dq / .003) ** 2)
    if kind == 'wool': L *= tile('caban', w, h, 4) ** .9; H += .003 * ss(.535, .54, Y); L *= 1 - .4 * np.exp(-((Y - .535) / .004) ** 2)
    if kind == 'parka': L *= tile('poly_wool_herringbone', w, h, 6) ** .35; H += .003 * ss(.545, .55, Y); L *= 1 - .4 * np.exp(-((Y - .545) / .004) ** 2)
    L *= ss(.632, .60, Y) * .25 + .75; put(kind + '_sleeve', add(N, H, W, HH), L)
def knit(w, h, WW, HH, cw, ch):   # rows of little V shapes
    X = (np.arange(w) + .5) / w * WW; Y = (np.arange(h) + .5) / h * HH; X, Y = np.meshgrid(X, Y); u = X / cw % 1; a = abs(u - .5) * 2; v = (Y / ch + a * .9) % 1; b = np.clip(np.sin(np.pi * a), 0, 1) ** .6 * (.45 + .55 * np.sin(np.pi * v) ** .7); return X, Y, b
w, h = 512, 512; X, Y, b = knit(w, h, .56, .28, .56 / 64, .28 / 44); rib = .5 + .5 * np.cos(X * 2 * np.pi / (.56 / 32)); band = Y < .28 * .37; H = np.where(band, .0030 * rib ** .7 + .0014 * b, .0026 * b + .0012 * noise(w, h, 30, 30) * 1); L = np.where(band, .55 + .45 * rib ** .6, .60) * (.62 + .5 * b); L = L / L.mean() * .97; L *= 1 - .45 * np.exp(-((Y - .28 * .372) / .004) ** 2); L *= 1 + .05 * noise(w, h, 1.5, 1.5); put('knit', tilt(H, .56, .28), L)
rib = .5 + .5 * np.cos(X * 2 * np.pi / .014); H = .003 * rib ** .7 + .0012 * b; L = (.55 + .5 * rib ** .6) * (.7 + .4 * b); put('rib', tilt(H, .56, .28), L / L.mean())
WW, HH = .24, .55; X, Y, b = knit(w, h, WW, HH, WW / 30, HH / 80); f = noise(w, h, 18, 170) * .6 + noise(w, h, 8, 70) * .3 + noise(w, h, 40, 40) * .3; f = np.sign(f) * abs(f) ** .8; H = .0065 * f + .0016 * b; L = (.68 + .42 * b) * np.clip(1 + .16 * f, .5, 1.25); fr = Y < .06; L = np.where(fr, L * (.45 + .75 * (np.sin(X * 2 * np.pi / .010 + noise(w, h, 3, 40) * .5) > 0)), L); put('scarf', tilt(H, WW, HH), L / L.mean())
n = noise(w, h, 2.2, 9) * .6 + noise(w, h, 1.2, 4) * .5; cl = noise(w, h, 14, 20); H = .0016 * n + .004 * cl; L = np.clip(1 + .26 * n + .16 * cl, .2, 1.9); put('fur', tilt(H, .3, .3), L)
L = tile('caban', w, h, 4); H = .0012 * noise(w, h, 40, 40) + .0003 * noise(w, h, 1, 1); V = (np.arange(h) / h)[:, None] * np.ones(w); L = L * (1 - .5 * np.exp(-((V - .36) / .008) ** 2)); cord = np.exp(-((V - .30) / .02) ** 2); H += .003 * cord; L *= 1 - .3 * cord; put('felt', tilt(H, .56, .3), L)
w, h = 256, 256; put('leather', tilt(.0005 * noise(w, h, 3, 3), .2, .08), 1 + .1 * noise(w, h, 3, 3)); put('jersey', tilt(.0003 * noise(w, h, 1, 1), .2, .2), 1 + .05 * noise(w, h, 1, 1))
# race number: white sheet, painted by the shader; here only its creases
w, h = 256, 512; put('bib', tilt(.0012 * noise(w, h, 40, 60), .2, .4), 1 + .04 * noise(w, h, 40, 60)); w, h = 512, 512; put('jersey_body', tilt(.0018 * noise(w, h, 14, 60), .5, .5), 1 + .06 * noise(w, h, 14, 60))
os.makedirs(f'{WORK}/out', exist_ok=True); Image.fromarray((ATL * 255 + .5).astype('u1')).save(f'{WORK}/out/cloth.png'); print('cloth', ATL.mean((0, 1)))
