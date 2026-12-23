# Step 3 (Blender): dress everybody. Coats, sleeves, collars, hoods, hats and scarves are lofted over each scanned
# body by casting rays at it, so they fit; what they hide is removed; three levels of detail are written.
import bpy, sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, '/home/user/tools/pylib_people'); from cast import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from scipy.ndimage import gaussian_filter1d as g1
from scipy.spatial import cKDTree, ConvexHull
B = {n: i for i, n in enumerate(BONES)}; NB = len(BONES); os.makedirs(WORK + '/wear', exist_ok=True)
SKIN, COAT, HAT, SCARF, CLOTH, HAIR, GLOVE, EYE, FIX, SHIRT = range(10)   # what the shader does with a vertex
# Cloth atlas, in shares of its size: x, y (from the bottom), width, height. The coat rows are filled by cloth.py.
PANEL = {}
for r, k in enumerate(['puffer', 'wool', 'parka']): PANEL[k + '_body'] = (0, .75 - r * .25, .5, .25); PANEL[k + '_sleeve'] = (.5, .75 - r * .25, .25, .25)
PANEL.update(knit=(.75, .75, .25, .25), rib=(.75, .5, .25, .25), scarf=(.75, .25, .25, .25), fur=(0, 0, .25, .25), felt=(.25, 0, .25, .25), leather=(.5, 0, .125, .125), jersey=(.5, .125, .125, .125), bib=(.625, 0, .125, .25), jersey_body=(.75, 0, .25, .25))
def puv(k, u, v, pad=.004): x, y, w, h = PANEL[k]; return np.stack([x + pad + np.clip(u, 0, 1) * (w - 2 * pad), y + pad + np.clip(v, 0, 1) * (h - 2 * pad)], -1)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
RELIEF = {}
def relief(k):
    if k not in RELIEF:
        f = f'{WORK}/drape/{k}.npz'; d = np.load(f) if os.path.exists(f) else None
        if d is None: RELIEF[k] = np.zeros((8, 8))
        else: G = d['G']; c = G.mean(1, keepdims=True); n = unit((G - c) * [1, 1, 0]); h = ((d['P'] - G) * n).sum(-1); h -= g1(g1(h, h.shape[1] * .3, axis=1, mode='wrap'), h.shape[0] * .3, axis=0); RELIEF[k] = g1(g1(h, 3, axis=1, mode='wrap'), 2, axis=0)
        if 'puffer' in k:   # round tubes: seams in, middle out
            h = RELIEF[k]; l = 1.0 if 'body' in k else .62; p = np.sin(np.pi * (((np.arange(len(h)) / (len(h) - 1) * l - .046) / .092) % 1)); RELIEF[k] = (h - h.mean(1, keepdims=True)) * .5 + (p[:, None] ** .6 - .6) * .016
    return RELIEF[k]
def rel_at(k, u, v): h = relief(k); return h[np.clip((v * (h.shape[0] - 1)).round().astype(int), 0, h.shape[0] - 1), (u * h.shape[1]).round().astype(int) % h.shape[1]]

class Body:
    def __init__(s, name):
        d = np.load(f'{WORK}/av/{name}.npz'); s.P, s.W, s.T, s.UV, s.N, s.M, s.rest = (d[k] for k in ('P', 'W', 'T', 'UV', 'N', 'M', 'rest')); s.mats = [str(m) for m in d['mats']]; s.kind = [m.split('_', 1)[1] for m in s.mats]; s.dom = s.W.argmax(1); s.J = {b: s.rest[i, :3] for b, i in B.items()}; s.H = s.P[:, 1].max(); s.tk = np.array([s.kind.index(s.kind[m]) for m in s.M]); s.tkind = np.array(s.kind)[s.M]
    def sel(s, f): return s.T[f(s.P[s.T].mean(1), s.dom[s.T], s.tkind)]
def bvh(P, T): return BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(i) for i in t) for t in T])
def cast(tree, C, D, far=.7):   # outermost hit seen from outside
    r = np.full(len(D), np.nan)
    for i, (c, d) in enumerate(zip(np.broadcast_to(C, D.shape), D)):
        h = tree.ray_cast(Vector(c + d * far), Vector(-d), far)
        if h[0] is not None: r[i] = far - h[3]
    return r
def fillnan(r):   # along the last, closed axis
    r = r.copy()
    for row in r.reshape(-1, r.shape[-1]):
        ok = ~np.isnan(row)
        if ok.sum() == 0: row[:] = 0
        elif not ok.all(): x = np.arange(len(row)); n = len(row); xs = x[ok]; row[~ok] = np.interp(x[~ok], np.concatenate([xs - n, xs, xs + n]), np.tile(row[ok], 3))
    return r
def hullr(r, th):
    p = np.stack([r * np.sin(th), r * np.cos(th)], -1); h = p[ConvexHull(p + 1e-6 * np.random.default_rng(1).normal(size=p.shape)).vertices]; q = np.roll(h, -1, 0); e = q - h; out = np.zeros(len(th))
    for i, t in enumerate(th): d = np.array([np.sin(t), np.cos(t)]); den = d[0] * e[:, 1] - d[1] * e[:, 0]; k = np.where(abs(den) > 1e-12, (h[:, 0] * e[:, 1] - h[:, 1] * e[:, 0]) / np.where(abs(den) > 1e-12, den, 1), -1); w = np.where(abs(den) > 1e-12, (h[:, 0] * d[1] - h[:, 1] * d[0]) / np.where(abs(den) > 1e-12, den, 1), -1); ok = (k > 0) & (w >= -1e-6) & (w <= 1 + 1e-6); out[i] = k[ok].max() if ok.any() else r[i]
    return out

class Out:
    def __init__(s): s.parts = []
    def add(s, P, N, UV, W, T, part, photo=-1, mask=1.0): n = len(P); s.parts.append(dict(P=np.asarray(P, float), N=unit(np.asarray(N, float)), UV=np.asarray(UV, float), W=np.asarray(W, float), T=np.asarray(T, int), part=np.broadcast_to(part, n).astype(int), photo=np.broadcast_to(photo, n).astype(int), mask=np.broadcast_to(mask, n).astype(float)))
    # rows x columns of points, closed around when wrap; the last column repeats the first
    def grid(s, G, UV, W, part, wrap=True, flip=False, mask=1.0, two=False):
        nv, nu, _ = G.shape
        if wrap: du = np.roll(G[:, :-1], -1, 1) - np.roll(G[:, :-1], 1, 1); du = np.concatenate([du, du[:, :1]], 1)
        else: du = np.gradient(G, axis=1)
        dv = np.gradient(G, axis=0); N = np.cross(du, dv); bad = np.linalg.norm(N, axis=-1) < 1e-9
        if bad.any(): N[bad] = (G - G.mean((0, 1)))[bad]
        if flip in ('ring', 'tube'): ref = G - G[:, :-1].mean(1, keepdims=True) if flip == 'ring' else G - G.mean(0, keepdims=True); flip = (unit(N) * unit(ref)).sum(-1).mean() < 0
        if flip: N = -N
        i, j = np.meshgrid(np.arange(nv - 1), np.arange(nu - 1), indexing='ij'); a = (i * nu + j).ravel(); q = np.stack([a, a + 1, a + nu + 1, a, a + nu + 1, a + nu], -1).reshape(-1, 3)
        if flip: q = q[:, ::-1]
        ar = np.linalg.norm(np.cross(G.reshape(-1, 3)[q[:, 1]] - G.reshape(-1, 3)[q[:, 0]], G.reshape(-1, 3)[q[:, 2]] - G.reshape(-1, 3)[q[:, 0]]), axis=1); q = q[ar > 1e-8]
        s.add(G.reshape(-1, 3), N.reshape(-1, 3), UV.reshape(-1, 2), W.reshape(-1, NB), q, part, mask=np.broadcast_to(mask, (nv, nu)).reshape(-1) if np.ndim(mask) else mask)
def W1(shape, **k): w = np.zeros((*shape, NB)); [w.__setitem__((..., B[a.replace('_', ' ')]), v) for a, v in k.items()]; return w
cols = lambda n: np.linspace(0, 1, n + 1)

class Dress:
    def __init__(s, b, o): s.b, s.o = b, o; s.shell = None
    # ---- body of the coat. Finely sampled once; each level of detail reads from it.
    def coat(s):
        b, o = s.b, s.o; J = b.J; th = np.linspace(0, 2 * np.pi, 97)[:-1]; kind = o['coat']; thick = dict(puffer=.016, wool=.007, parka=.011)[kind]; s.th = th
        sh = J['L UpperArm']; arm = np.stack([unit(J[k + ' Forearm'] - J[k + ' UpperArm']) for k in 'LR']); tors = [B[k] for k in ('Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'L Clavicle', 'R Clavicle', 'L Thigh', 'R Thigh', 'L Calf', 'R Calf')]
        def f(c, dom, kd):
            ok = np.isin(dom, tors).sum(1) >= 2
            for i, k in enumerate('LR'): ok |= (np.isin(dom, [B[k + ' UpperArm']]).any(1) & (((c - J[k + ' UpperArm']) @ arm[i]) < .05))
            return ok & (kd == 'body')
        tree = bvh(b.P, b.sel(f)); s.tors = tree
        def fn(c, dom, kd): return np.isin(dom, [B['Neck'], B['Spine2'], B['Head']]).any(1) & (kd != 'opacity') & (np.hypot(c[:, 0], c[:, 2] - J['Neck'][2]) < .11)
        yN = J['Neck'][1] + .035; zN = J['Neck'][2] + .012; D = np.stack([np.sin(th), 0 * th, np.cos(th)], -1); ntree = bvh(b.P, b.sel(fn)); nr = np.clip(fillnan(cast(ntree, np.array([0, yN + .015, zN]), D, .25)[None])[0], .055, .078); nr = g1(nr, 6, mode='wrap') + .012 + thick * .3; s.neck = (yN, zN, nr)
        yA = sh[1] - .10; hem = o['hem'] * b.H; ys = np.arange(yA, hem - .001, -.012); L = []; Z = []
        for y in ys:
            r0 = fillnan(cast(tree, np.array([0, y, 0]), D)[None])[0]; z = r0 * np.cos(th); Z.append((z.max() + z.min()) / 2)
        Z = g1(np.array(Z), 8, mode='nearest')
        for y, z in zip(ys, Z): r = fillnan(cast(tree, np.array([0, y, z]), D)[None])[0]; L.append(hullr(np.maximum(r, .06), th) * .7 + r * .3 if y > hem + .4 else hullr(np.maximum(r, .06), th))
        L = np.array(L); L = g1(L, 2.5, axis=1, mode='wrap')
        # cloth hangs: from chest to hip it does not follow the waist
        loose = dict(puffer=.6, wool=.35, parka=.6)[kind] * (.6 if o['sex'] == 'f' else 1); n = len(ys); run = np.array([np.interp(np.arange(n), *(lambda h: (h[:, 0], h[:, 1]))(np.array(s.upper(np.stack([np.arange(n), L[:, i]], -1))))) for i in range(len(th))]).T; L = L + (run - L) * loose
        fl = np.maximum(0, (J['Pelvis'][1] - .02) - ys)[:, None]; L = np.maximum(L, np.maximum.accumulate(L, 0) * .985) if kind != 'wool' or o['sex'] == 'm' else L; L = L + fl * (.10 if kind == 'wool' else .045); L = g1(L, 3, axis=0, mode='nearest') + thick
        C = np.array([0, yA, Z[0]]); NP = np.stack([nr * np.sin(th), 0 * th + yN, zN + nr * np.cos(th)], -1); eN = np.arctan2(NP[:, 1] - yA, np.hypot(NP[:, 0], NP[:, 2] - C[2])); rows = 22; R = []
        for i in range(rows): t = i / (rows - 1); e = eN * t; R.append(cast(tree, C, np.stack([np.cos(e) * np.sin(th), np.sin(e), np.cos(e) * np.cos(th)], -1)))
        R = fillnan(np.array(R)); pad = R[:].copy(); R = g1(np.maximum(R, g1(R, 4, axis=1, mode='wrap')), 1.6, axis=1, mode='wrap'); R = g1(R, 1.2, axis=0, mode='nearest') + thick; R[0] = L[0]; R[1] = R[1] * .5 + L[0] * .5; R[-1] = np.linalg.norm(NP - C, axis=1); R[-2] = (R[-3] + R[-1]) / 2
        dome = [];
        for i in range(rows): e = eN * i / (rows - 1); dome.append(C + R[i][:, None] * np.stack([np.cos(e) * np.sin(th), np.sin(e), np.cos(e) * np.cos(th)], -1))
        low = [np.stack([L[i] * np.sin(th), 0 * th + y, Z[i] + L[i] * np.cos(th)], -1) for i, y in enumerate(ys)]
        G = np.array(dome[::-1] + low[1:]); d = np.linalg.norm(np.diff(G, axis=0), axis=-1); fb = np.r_[0:10, 87:96, 40:57]; s.dist = np.concatenate([[0], np.cumsum(d[:, fb].mean(1))]); s.G = G; s.ys = ys
        # weights from the nearest skin, smoothed over the cloth; the skirt swings with both legs
        tv = np.unique(b.sel(f)); kd = cKDTree(b.P[tv]); _, ix = kd.query(G.reshape(-1, 3), 6); w = b.W[tv][ix].mean(1).reshape(*G.shape[:2], NB); lg = [B[k] for k in ('L Thigh', 'R Thigh', 'L Calf', 'R Calf')]; w[..., B['Pelvis']] += w[..., lg].sum(-1); w[..., lg] = 0
        q = .80 * ss(J['L Thigh'][1] + .02, J['L Calf'][1] + .02, G[..., 1]); side = ss(-.11, .11, G[..., 0]); sg = 1 if J['L Thigh'][0] > 0 else -1; side = side if sg > 0 else 1 - side; w *= (1 - q)[..., None]; w[..., B['L Thigh']] += q * side; w[..., B['R Thigh']] += q * (1 - side); s.W = g1(g1(w, 3, axis=1, mode='wrap'), 3, axis=0, mode='nearest')
        s.sleeve_fit(thick)
    @staticmethod
    def upper(p):
        h = []
        for q in p:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (q[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (q[0] - h[-2][0]) >= 0: h.pop()
            h.append(q)
        return h
    def at(s, F, d, u):   # sample the fine shell at distances d from the neck and angles u (0..1, front in the middle)
        i = np.interp(d, s.dist, np.arange(len(s.dist))); i0 = np.clip(i.astype(int), 0, len(s.dist) - 2); fi = (i - i0).reshape(-1, *[1] * (F.ndim - 1)); a = (((u - .5) % 1) * F.shape[1]); a0 = a.astype(int) % F.shape[1]; fa = (a - a.astype(int)).reshape(1, -1, *[1] * (F.ndim - 2)); g = lambda r: F[r][:, a0] * (1 - fa) + F[r][:, (a0 + 1) % F.shape[1]] * fa; return g(i0) * (1 - fi) + g(i0 + 1) * fi
    def sleeve_fit(s, thick):
        b = s.b; J = b.J; s.sl = {}
        for k in 'LR':
            ids = [B[k + q] for q in (' UpperArm', ' Forearm', ' Hand')]; tree = bvh(b.P, b.sel(lambda c, dom, kd: np.isin(dom, ids).sum(1) >= 2)); S, E, H = (J[k + q] for q in (' UpperArm', ' Forearm', ' Hand')); a = unit(E - S); S0 = S - a * .045; H1 = H + unit(H - E) * .012; l1 = np.linalg.norm(E - S0); l2 = np.linalg.norm(H1 - E); t = np.linspace(0, l1 + l2, 40); ph = np.linspace(0, 2 * np.pi, 49)[:-1]; R = []; F = []
            for q in t:
                w = unit(unit(E - S0) * (1 - ss(l1 - .05, l1 + .05, q)) + unit(H1 - E) * ss(l1 - .05, l1 + .05, q)); c = S0 + unit(E - S0) * min(q, l1) + unit(H1 - E) * max(0, q - l1); f = np.array([0, 0, 1.]); f = unit(f - w * (f @ w)); g = np.cross(w, f); D = f * np.cos(ph)[:, None] + g * np.sin(ph)[:, None]; R.append(cast(tree, c, D, .2)); F.append((c, f, g))
            R = fillnan(np.array(R)); R = np.where(R < .02, np.nan, R); R = np.where(np.isnan(R), np.nan_to_num(np.array([np.nanmedian(r) if (~np.isnan(r)).any() else .06 for r in R]))[:, None], R); m = R.mean(1, keepdims=True); R = R * .55 + m * .45; kd = s.o['coat']; lo = np.interp(t, [0, .10, .3, .55, .6], dict(puffer=[.056, .056, .049, .043, .040], wool=[.054, .054, .046, .042, .042], parka=[.057, .057, .050, .044, .041])[kd]) * (.88 if s.o['sex'] == 'f' else 1); R = np.minimum(R, .072); R = np.maximum(R, lo[:, None]); R = g1(g1(R, 2, axis=1, mode='wrap'), 2, axis=0, mode='nearest') + thick * .7 * ss(-.02, .08, t)[:, None]; R *= (.50 + .50 * ss(-.03, .085, t) ** .8)[:, None]; s.sl[k] = (t, R, F, l1)
    def emit_coat(s, out, lod):
        o = s.o; kind = o['coat']; nu = [22, 14, 8][lod]; end = s.dist[-1]; u = cols(nu); part = COAT; seam = .092
        if kind == 'puffer': st = [seam / 2, seam, seam * 2][lod]; d = np.arange(0, end, st); d = np.append(d[:-1], end) if len(d) > 1 else d
        else: d = np.unique(np.r_[np.linspace(0, .22, [6, 4, 2][lod]), np.linspace(.22, end, [8, 5, 3][lod])])
        G = s.at(s.G, d, u); W = s.at(s.W, d, u); U, V = np.meshgrid(u, d); n = G - np.stack([0 * V, G[..., 1], np.interp(d, s.dist, s.G[:, :, 2].mean(1))[:, None] + 0 * U], -1); n[..., 1] = np.where(d < .2, .1, 0)[:, None]; n = unit(n); amp = dict(puffer=1.15, wool=.35, parka=.6)[kind] * [1, .8, .4][lod]
        G = G + n * (np.clip(rel_at(kind + '_body', U % 1, 1 - V), -.010, .018) * amp * (1 if kind == 'puffer' else ss(end, end - .15, V)))[..., None]; uv = puv(kind + '_body', U, 1 - V)
        # the hem turns in
        e = G[-1:].copy(); c = e[:, :-1].mean(1, keepdims=True); inn = c + (e - c) * .93; inn[..., 1] += .012; inn2 = c + (e - c) * .80; inn2[..., 1] += .07; G = np.concatenate([G, e * [1, 1, 1] + [0, -.004, 0], inn, inn2] if lod < 2 else [G, inn]); k = 3 if lod < 2 else 1; W = np.concatenate([W] + [W[-1:]] * k); uv = np.concatenate([uv] + [uv[-1:]] * k); mk = np.ones(G.shape[:2]); mk[-(k - 1 or 1):] = .25; out.grid(G, uv, W, part, flip='ring', mask=mk)
        for k in 'LR':
            t, R, F, l1 = s.sl[k]; nr = [13, 7, 4][lod]; ns = [12, 8, 5][lod]; tt = np.linspace(0, t[-1], nr)
            if kind == 'puffer' and lod < 2: tt = np.arange(0, t[-1], [seam / 2, seam][lod]); tt[-1] = t[-1]
            uu = cols(ns); rr = []
            for q in tt:
                i = min(np.searchsorted(t, q), len(t) - 1); c, f, g = F[i]; r = np.interp(uu * 48, np.arange(49), np.append(R[i], R[i][0])); r = r + np.clip(rel_at(kind + '_sleeve', uu % 1, np.full(len(uu), 1 - q / .62).clip(0, 1)), -.012, .02) * [1, .8, .4][lod]; rr.append(c + (f * np.cos(uu * 2 * np.pi)[:, None] + g * np.sin(uu * 2 * np.pi)[:, None]) * r[:, None])
            G = np.array(rr); c0 = F[-1][0]; G = np.concatenate([G, c0 + (G[-1:] - c0) * .80, c0 + (G[-1:] - c0) * .72 - unit(s.b.J[k + ' Hand'] - s.b.J[k + ' Forearm']) * .03]); tt = np.r_[tt, tt[-1], tt[-1]]; U, V = np.meshgrid(uu, tt); W = W1(G.shape[:2]); el = ss(l1 - .06, l1 + .06, V); cl = .35 * ss(.05, 0, V); W[..., B[k + ' Forearm']] = el; W[..., B[k + ' UpperArm']] = (1 - el) * (1 - cl); W[..., B[k + ' Clavicle']] = (1 - el) * cl; mk = np.ones(G.shape[:2]); mk[-1] = .2; out.grid(G, puv(kind + '_sleeve', U, 1 - V / .62), W, part, flip='ring', mask=mk)
        # collar
        yN, zN, nr = s.neck; r = np.append(nr, nr[0]); th = np.linspace(0, 2 * np.pi, len(r)); a = (cols(nu if lod < 2 else 6) * 2 * np.pi + np.pi) % (2 * np.pi); r = np.interp(a, th, r); fr = np.cos(a)
        prof = dict(puffer=[(-.012, 0), (.012, .018), (.024, .040), (.018, .062), (.002, .070), (-.010, .060), (-.012, .02)], wool=[(-.006, 0), (.008, .02), (.010, .048), (.022, .058), (.030, .046), (.044, .005), (.052, -.028)], parka=[(-.01, 0), (.010, .02), (.012, .055), (.004, .064), (-.008, .055), (-.01, .02)])[kind]
        if lod: prof = prof[::2] + ([prof[-1]] if len(prof) % 2 == 0 else [])
        if lod < 2 or kind == 'puffer':
            G = np.array([np.stack([(r + x) * np.sin(a), yN + y * (1 - .18 * np.maximum(fr, 0)) - (.02 * np.maximum(fr, 0) ** 4 if y < 0 else 0), zN + (r + x) * np.cos(a)], -1) for x, y in prof]); W = W1(G.shape[:2], Neck=.45, Spine2=.55); v = np.linspace(0, 1, len(prof)); U, V = np.meshgrid(cols(G.shape[1] - 1), v); out.grid(G, puv(kind + '_sleeve', (U * 2) % 1.0001, .185 + V * .13), W, part, flip=False, mask=.95)
        if o.get('hood') == 'down': s.hood(out, lod)
    def hood(s, out, lod):   # hood lying on the back, with a fur edge
        yN, zN, nr = s.neck; m, n = [(17, 9), (9, 6), (6, 4)][lod]; t = np.linspace(0, 1, m); a = np.pi + (t - .5) * 2 * 2.25; w = np.sin(np.pi * t) ** .7; q = np.linspace(0, 2 * np.pi, n); r0 = np.interp(a % (2 * np.pi), np.linspace(0, 2 * np.pi, 97), np.append(nr, nr[0])); back = np.maximum(0, -np.cos(a)); G = []
        for f in q: x = np.cos(f); y = np.sin(f); rr = r0 + .018 + .034 * w * (1 + x) * .5 * 2 + .012; yy = yN + .012 + .032 * w * y + .018 * w * back - np.where(y < 0, 1, 0) * (-y) * back ** 2 * .10 * w; G.append(np.stack([rr * np.sin(a), yy, zN + rr * np.cos(a)], -1))
        G = np.array(G); U, V = np.meshgrid(t, np.linspace(0, 1, n)); W = W1(G.shape[:2], Neck=.25, Spine2=.75); out.grid(G, puv('parka_sleeve', U, .2 + V * .3), W, COAT, flip='tube', wrap=False)
        n2 = [6, 5, 4][lod]; rng = np.random.default_rng(3); G2 = []
        for f in np.linspace(0, 2 * np.pi, n2): rad = .017 * (.5 + .5 * w); rr = r0 + .022 + .030 * w + np.cos(f) * rad; yy = yN + .030 + .034 * w + .018 * w * back + np.sin(f) * rad; G2.append(np.stack([rr * np.sin(a), yy, zN + rr * np.cos(a)], -1))
        G2 = np.array(G2); G2[1:-1] += rng.normal(size=G2[1:-1].shape) * .003; U, V = np.meshgrid(t, np.linspace(0, 1, n2)); out.grid(G2, puv('fur', U, V * .3), W1(G2.shape[:2], Neck=.3, Spine2=.7), FIX, flip='tube', wrap=False)
    # ---- hats
    def head_fit(s):
        b = s.b; J = b.J; eye = next((b.P[np.unique(b.T[(b.UV[:, :, 0].mean(1) > .19) & (b.UV[:, :, 0].mean(1) < .33) & (b.UV[:, :, 1].mean(1) < .15) & (b.tkind == 'head')])]).mean(0) for _ in [0]); eye = eye if abs(eye[0]) < .02 else np.array([0, 1.684, .104]); s.eye = eye; s.C = np.array([0, eye[1] + .030, J['Head'][2] + .022]); th = np.linspace(0, 2 * np.pi, 49)[:-1]; el = np.linspace(-.6, np.pi / 2, 24); tr = b.sel(lambda c, dom, kd: (dom == B['Head']).any(1) & (kd == 'head')); tree = bvh(b.P, tr); R = np.array([cast(tree, s.C, np.stack([np.cos(e) * np.sin(th), np.full(len(th), np.sin(e)), np.cos(e) * np.cos(th)], -1), .3) for e in el]); R = fillnan(R); D = np.array([np.stack([np.cos(e) * np.sin(th), np.full(len(th), np.sin(e)), np.cos(e) * np.cos(th)], -1) for e in el]); sk = 1 / np.sqrt((D[..., 0] / .0800) ** 2 + (D[..., 1] / .115) ** 2 + (D[..., 2] / .104) ** 2); s.hR = g1(g1(np.clip(R, sk * .96, sk * 1.10), 1.5, axis=1, mode='wrap'), 1, axis=0, mode='nearest'); s.hel = el; s.hth = th
    def hr(s, el, th): i = np.interp(el, s.hel, np.arange(len(s.hel))); j = (np.asarray(th) % (2 * np.pi)) / (2 * np.pi) * 48; i0 = np.clip(i.astype(int), 0, len(s.hel) - 2); j0 = j.astype(int) % 48; a = i - i0; c = j - j.astype(int); g = lambda p, q: s.hR[p, q % 48]; return (g(i0, j0) * (1 - c) + g(i0, j0 + 1) * c) * (1 - a) + (g(i0 + 1, j0) * (1 - c) + g(i0 + 1, j0 + 1) * c) * a
    def brim(s, th):   # elevation of the hat's edge: low on the neck, above the brows, over the ears
        f = np.cos(th); lo = dict(cap=(.30, .02), headband=(.18, -.22)).get(s.o['hat'], (.24, -.34)); return lo[1] + (lo[0] - lo[1]) * ss(-.75, .95, f)
    def emit_hat(s, out, lod):
        h = s.o.get('hat')
        if not h: return
        nu = [20, 12, 7][lod]; u = cols(nu); th = u * 2 * np.pi; e0 = s.brim(th); pos = lambda e, r: s.C + np.stack([np.cos(e) * np.sin(th), np.sin(e), np.cos(e) * np.cos(th)], -1) * r[:, None]; G = []; V = []; rng = np.random.default_rng(len(s.b.mats) + 3)
        band = .056 / .1
        if h == 'headband':
            for de, dr in [(0, .001), (.03, .008), (.25, .010), (.50, .010), (.68, .007), (.72, .000)][::1 if not lod else 2]: e = e0 + de * (1 - .25 * np.cos(th) * 0); G.append(pos(e, s.hr(e, th) + dr)); V.append(de / .72)
            G = np.array(G); U, VV = np.meshgrid(u, V); out.grid(G, puv('rib', U, VV * .45), W1(G.shape[:2], Head=1), HAT, flip='ring'); return
        if h in ('bobble', 'beanie'):
            top = .028 if h == 'beanie' else .016; pr = [(0, .000, 0), (.012, .013, .01), (.25, .016, .16), (.49, .016, .33), (.53, .012, .36), (.53, .0055, .37)]; pr = pr[::1] if lod == 0 else [pr[0], pr[1], pr[4]] if lod == 1 else [pr[0], pr[4]]
            for de, dr, v in pr: e = e0 + de; G.append(pos(e, s.hr(e, th) + dr)); V.append(v)
            for t in np.linspace(.12, 1, [7, 4, 2][lod]): e = (e0 + .53) + (np.pi / 2 - e0 - .53) * t; sl = top * ss(.1, .9, t); p = pos(e, s.hr(e, th) + .0075 + sl); p[:, 2] -= sl * .9 * (h == 'beanie'); G.append(p); V.append(.37 + .63 * t)
            G = np.array(G); U, VV = np.meshgrid(u, V); out.grid(G, puv('knit', U, VV), W1(G.shape[:2], Head=1), HAT, flip='ring')
            if h == 'bobble':
                n, m = [(10, 7), (7, 5), (5, 4)][lod]; c = G[-1].mean(0) + [0, .030, -.004]; a = cols(n) * 2 * np.pi; f = np.linspace(-np.pi / 2, np.pi / 2, m); r = .040 * (1 + .10 * rng.normal(size=(m, n + 1))); r[:, -1] = r[:, 0]; r[0] = r[0, 0]; r[-1] = r[-1, 0]; P = c + np.stack([np.cos(f)[:, None] * np.sin(a), np.sin(f)[:, None] + 0 * a, np.cos(f)[:, None] * np.cos(a)], -1) * r[..., None]; U, VV = np.meshgrid(cols(n), np.linspace(0, 1, m)); out.grid(P, puv('fur', U, .35 + VV * .6), W1(P.shape[:2], Head=1), SCARF if rng.random() < .5 else HAT, mask=.9, flip='ring')
        if h == 'cap':   # the peaked wool cap of the harbour
            pr = [(.0, .001, 0), (.0, .009, .02), (.20, .011, .2), (.36, .011, .34), (.40, .026, .42), (.52, .034, .5), (.66, .030, .58)]; pr = pr if lod == 0 else pr[1::2] + [pr[-1]]
            for de, dr, v in pr: e = e0 + de; p = pos(e, s.hr(e, th) + dr); G.append(p); V.append(v)
            for t in np.linspace(.3, 1, [4, 3, 2][lod]): e = (e0 + .66) + (np.pi / 2 - e0 - .66) * t; p = pos(e, s.hr(e, th) + .026 * (1 - t) + .006); G.append(p); V.append(.58 + .4 * t)
            G = np.array(G); U, VV = np.meshgrid(u, V); out.grid(G, puv('felt', U, VV), W1(G.shape[:2], Head=1), HAT, flip='ring')
            m = [9, 6, 4][lod]; a = np.linspace(-1.0, 1.0, m); e = s.brim(a); r = s.hr(e, a) + .008; f = np.cos(a / 1.0 * np.pi / 2) ** .6; ring = lambda dr, dy: s.C + np.stack([(np.cos(e) * r + dr * f) * np.sin(a), np.sin(e) * r + .004 + dy * f, (np.cos(e) * r + dr * f) * np.cos(a)], -1); P = np.array([ring(0, 0), ring(.026, -.007), ring(.046, -.020), ring(.045, -.024), ring(0, -.006)]); U, VV = np.meshgrid(np.linspace(0, 1, m), np.linspace(0, 1, 5)); out.grid(P, puv('leather', U, VV), W1(P.shape[:2], Head=1), FIX, wrap=False, flip=True, mask=.25)
    # ---- scarf: two soft turns and one hanging end
    def emit_scarf(s, out, lod):
        if not s.o.get('scarf'): return
        b = s.b; full = s.shell_tree(); yN, zN = b.J['Neck'][1] + .035, b.J['Neck'][2] + .012; n, m = [(18, 7), (11, 5), (7, 4)][lod]; rng = np.random.default_rng(int(b.H * 1e4) + b.P.shape[0])
        for ti, (dy, dr, hh, tk, tilt, ph) in enumerate([(.004, .026, .040, .024, .034, .3), (.034, .012, .033, .020, .026, 2.4)][: 2 if lod < 2 else 1]):
            a = cols(n) * 2 * np.pi; q = np.linspace(0, 2 * np.pi, m); wob = .006 * np.sin(a * 2 + ph) + .004 * np.sin(a * 3 + ph * 2); rb = np.interp(a, np.linspace(0, 2 * np.pi, 97), np.append(s.neck[2], s.neck[2][0])) if s.shell is not None else .085 + 0 * a; rb = rb + dr; G = []
            for f in q: x = np.cos(f); y = np.sin(f); G.append(np.stack([(rb + tk * x + wob) * np.sin(a), yN + dy + hh * y * (1 + .12 * np.sin(a * 2 + ph)) - tilt * np.cos(a) + wob, zN + (rb + tk * x + wob) * np.cos(a) + .012 * np.maximum(np.cos(a), 0)], -1))
            G = np.array(G); U, V = np.meshgrid(cols(n) * 1.0, np.linspace(0, 1, m)); out.grid(G, puv('scarf', V, U), W1(G.shape[:2], Neck=.55, Spine2=.45), SCARF, flip='tube')
        L = .34 + .10 * rng.random(); w = .115; x0 = .05 * (1 if rng.random() < .5 else -1); n, m = [(8, 5), (4, 3), (3, 2)][lod]; F = []; 
        for side in (0, 1) if lod == 0 else (0,):
            G = []
            for i in np.linspace(0, 1, n):
                y = yN + .02 - i * L; row = []
                for j in np.linspace(-.5, .5, m):
                    x = x0 * (1 + .5 * i) + j * w * (.62 + .38 * min(1, i * 2.2)); h = full.ray_cast(Vector((x, y, .6)), Vector((0, 0, -1)), 1); z = h[0][2] if h[0] else zN + .1; row.append((x, y, max(z, zN + .075 if i < .2 else -1) + (.034 if side == 0 else .016) + .005 * np.cos(j * 9 + i * 2)))
                G.append(row)
            G = np.array(G); G[..., 2] = g1(G[..., 2], 1, axis=0, mode='nearest'); U, V = np.meshgrid(np.linspace(0, 1, m), np.linspace(0, 1, n)); W = W1(G.shape[:2], Spine2=1); W[..., B['Spine1']] = ss(.3, 1, V) * .6; W[..., B['Spine2']] -= W[..., B['Spine1']]; out.grid(G, puv('scarf', .1 + U * .8, 1 - V), W, SCARF, wrap=False, flip=side == 0, mask=1 if side == 0 else .5)
    def shell_tree(s):
        if s.shell is None: return bvh(s.b.P, s.b.T[s.b.tkind == 'body'])
        n = 96; P = s.G.reshape(-1, 3); r = len(s.G); return bvh(P, [q for i in range(r - 1) for j in range(n) for q in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + j), (i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))])

def decimate(P, T, UV, target, keep=None):
    me = bpy.data.meshes.new('d'); us, inv = np.unique(T, return_inverse=True); me.from_pydata(P[us].tolist(), [], inv.reshape(-1, 3).tolist()); 
    if len(me.polygons) != len(T): me.validate()
    ul = me.uv_layers.new(name='uv'); ul.data.foreach_set('uv', UV.reshape(-1)); ob = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ratio = min(1, target / len(T))
    if ratio < .995:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True
        if keep is not None:
            vg = ob.vertex_groups.new(name='k')
            for i, w in enumerate(keep[us]): vg.add([i], float(w), 'REPLACE')
            m.vertex_group = 'k'; m.vertex_group_factor = 1.0; m.invert_vertex_group = True
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.calc_loop_triangles(); t = me.loop_triangles; n = len(t); vi = np.zeros(n * 3, int); t.foreach_get('vertices', vi); li = np.zeros(n * 3, int); t.foreach_get('loops', li); co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); uv = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); bpy.data.objects.remove(ob); return co.reshape(-1, 3), vi.reshape(-1, 3), uv.reshape(-1, 2)[li].reshape(-1, 3, 2)

def person(name, o):
    b = Body(name); D = Dress(b, o); J = b.J; P0 = b.P.copy(); coat = o.get('coat'); run = o.get('run')
    if coat: D.coat(); D.shell = 1
    else: D.neck = (J['Neck'][1] + .035, J['Neck'][2] + .012, np.full(96, .078))
    D.head_fit(); P = b.P.copy(); c = b.P[b.T].mean(1); dom = b.dom[b.T]; uv = b.UV.mean(1); K = b.tkind; keep = np.ones(len(b.T), bool)
    keep &= ~((K == 'head') & (uv[:, 0] < .175) & (uv[:, 1] < .39))                                   # inside of the mouth
    # eyelashes: tiny loose cards before the eyes
    if (K == 'opacity').any(): keep &= ~((K == 'opacity') & (abs(c[:, 1] - D.eye[1]) < .022) & (c[:, 2] > D.eye[2] - .012) & (abs(c[:, 0]) < .058))
    d = b.P - D.C; r = np.linalg.norm(d, axis=1); el = np.arcsin(np.clip(d[:, 1] / np.maximum(r, 1e-6), -1, 1)); th = np.arctan2(d[:, 0], d[:, 2]); hd = b.W[:, B['Head']] > .5
    if o.get('hat'):
        e0 = D.brim(th); lim = D.hr(el, th); above = el - e0; hb = o['hat'] == 'headband'; t = ss(-.30, .06, above) * (1 - ss(.62, .85, above) if hb else 1); rmax = lim * (1.35 - .35 * t) - .003 * t; cut = hd & (r > rmax) & (el > -.9) & (b.P[:, 1] > D.eye[1] - .05) & (t > 0); face = (np.cos(th) > .72) & (el < e0); cut &= ~face; P[cut] = D.C + d[cut] * (rmax / r)[cut][:, None]
        if not hb: a3 = (above[b.T].min(1) > .10) & hd[b.T].all(1); keep &= ~a3
    if coat:
        hem = o['hem'] * b.H; tor = np.isin(dom, [B[k] for k in ('Pelvis', 'Spine', 'Spine1', 'Spine2', 'L Clavicle', 'R Clavicle', 'L UpperArm', 'R UpperArm', 'L Forearm', 'R Forearm')]); leg = np.isin(dom, [B[k] for k in ('L Thigh', 'R Thigh', 'L Calf', 'R Calf')])
        keep &= ~((K == 'body') & (tor | leg).all(1) & (c[:, 1] > hem + .06))
        for k in 'LR':   # trousers narrow under the coat, so that a step does not push them through it
            m = (b.dom == B[k + ' Thigh']) | (b.dom == B[k + ' Calf']); m &= b.W[:, [B[k + ' Hand'], B['Pelvis']]].sum(1) < .6; a, e = J[k + ' Thigh'], J[k + ' Calf']; f = np.clip((a[1] - P[:, 1]) / (a[1] - e[1]), -.3, 1)[:, None]; cen = a + (e - a) * f; q = (.34 * ss(hem - .05, hem + .03, P[:, 1]))[:, None]; q[~m] = 0; P[:, [0, 2]] += ((cen - P) * q)[:, [0, 2]]; hy = J['Neck'][1] + .01; keep &= ~((K == 'head') & (c[:, 1] < hy) & (~np.isin(dom, [B['Head']])).any(1))
        wr = np.isin(dom, [B[k + q] for k in 'LR' for q in (' Hand', ' Finger0', ' Finger2', ' Finger21')]).any(1); fo = np.isin(dom, [B['L Forearm'], B['R Forearm']]).all(1); keep &= ~((K == 'body') & fo & ~wr)
        sk = (K == 'body') & (c[:, 1] < hem) & (c[:, 1] > .1)
    if o.get('scarf') and not coat: keep &= ~((K == 'head') & (c[:, 1] < J['Neck'][1] + .005) & (~np.isin(dom, [B['Head']])).any(1))
    # close the lips, so that simplifying cannot tear the mouth open
    t = b.T[keep & (K == 'head')]; e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); q, n = np.unique(e, axis=0, return_counts=True); q = q[n == 1]; mp = np.array([0, D.eye[1] - .063]); q = q[(np.linalg.norm(b.P[q].mean(1)[:, :2] - mp, axis=1) < .04) & (b.P[q].mean(1)[:, 2] > D.C[2] + .03)]
    if len(q) > 5:
        uvof = {}
        for tr, tu in zip(t, b.UV[keep & (K == 'head')]):
            for i in range(3): uvof.setdefault(int(tr[i]), tu[i])
        cen = b.P[np.unique(q)].mean(0) - [0, 0, .002]; ci = len(b.P); b.P = np.vstack([b.P, cen]); P = np.vstack([P, cen]); P0 = np.vstack([P0, cen]); b.W = np.vstack([b.W, b.W[q[0, 0]]]); cu = np.mean([uvof[int(i)] for i in np.unique(q)], 0); T3 = []; U3 = []
        for i, j in q:
            i, j = int(i), int(j); nz = np.cross(b.P[j] - b.P[i], cen - b.P[i])[2]; i, j = (i, j) if nz > 0 else (j, i); T3.append((i, j, ci)); U3.append((uvof[i], uvof[j], cu))
        m = b.kind.index('head'); k = len(T3); b.T = np.vstack([b.T, T3]); b.UV = np.concatenate([b.UV, np.array(U3)]); b.N = np.concatenate([b.N, np.tile([0, 0, 1.], (k, 3, 1))]); b.M = np.r_[b.M, [m] * k]; keep = np.r_[keep, np.ones(k, bool)]; K = b.tkind = np.array(b.kind)[b.M]; b.dom = b.W.argmax(1); dom = b.dom[b.T]; c = b.P[b.T].mean(1)
    hand = np.isin(dom, [B[k + q] for k in 'LR' for q in (' Hand', ' Finger0', ' Finger2', ' Finger21')]).all(1) & (K == 'body')
    groups = {'head': keep & (K == 'head'), 'hair': keep & ((K == 'opacity') | (K == 'glasses')), 'hand': keep & hand, 'body': keep & (K == 'body') & ~hand}
    kdt = cKDTree(P0); lods = []
    for lod in range(3):
        out = Out(); tg = dict(head=[860, 290, 90], hair=[170, 60, 0], hand=[280, 70, 20], body=[440 if coat else 1300, 160 if coat else 520, 76 if coat else 210])
        for g, sel in groups.items():
            t = b.T[sel]; n = tg[g][lod]
            if g == 'hair' and len(t) and lod < 2: n = min(n, max(60, int(len(t) * [.8, .3][lod])))
            if not len(t) or not n: continue
            wk = None
            if g == 'head': f = np.exp(-(((P[:, 0]) / .055) ** 2 + ((P[:, 1] - D.eye[1] + .03) / .075) ** 2)) * (P[:, 2] > D.C[2] + .03); wk = .15 + .85 * f; ey = np.unique(b.T[(b.UV[:, :, 0].mean(1) > .19) & (b.UV[:, :, 0].mean(1) < .33) & (b.UV[:, :, 1].mean(1) < .15) & (K == 'head')]); wk[ey] = .25
            Q, T, uv = decimate(P, t, b.UV[sel], n, wk); mt = b.M[sel]
            # split by texture corner, then read skin weights and normals back from the scan
            key = np.concatenate([Q[T].reshape(-1, 3), uv.reshape(-1, 2)], 1).round(5); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); pv = Q[T].reshape(-1, 3)[ix]; pu = uv.reshape(-1, 2)[ix]; T2 = inv.reshape(-1, 3)
            tv = np.unique(t); kk = cKDTree(P[tv]); _, nn = kk.query(pv, 1); src = tv[nn]; W = b.W[src]; nb = np.zeros_like(P); np.add.at(nb, b.T.ravel(), b.N.reshape(-1, 3)); nb = unit(nb); N = nb[src]
            cc = pv[T2].mean(1); tk = cKDTree(P[t].mean(1)); _, tn = tk.query(cc, 1); vm = np.zeros(len(pv), int); vm[T2.ravel()] = np.repeat(mt[tn], 3)
            part = {'head': SKIN, 'hair': HAIR, 'hand': GLOVE if o.get('gloves') else SKIN, 'body': CLOTH}[g]; part = np.full(len(pv), part)
            if g == 'head' and name != 'Male_Adult_17': part[(pu[:, 0] > .19) & (pu[:, 0] < .33) & (pu[:, 1] < .15)] = EYE
            if g == 'hand' and o.get('gloves'): pv = pv + N * .0022
            if g == 'hair': cv = np.cross(pv[T2[:, 1]] - pv[T2[:, 0]], pv[T2[:, 2]] - pv[T2[:, 0]])
            mk = np.ones(len(pv))
            if run and g == 'body':   # long-sleeved running top over tights; the shoes stay as photographed
                dm = W.argmax(1); foot = np.isin(dm, [B[q] for q in ('L Foot', 'R Foot', 'L Toe0', 'R Toe0')]) & (pv[:, 1] < .13); arm = np.isin(dm, [B[k + q] for k in 'LR' for q in (' UpperArm', ' Forearm', ' Clavicle')]); part[~foot] = SHIRT; mk = np.where(arm, 1, np.clip((pv[:, 1] - (J['L Thigh'][1] - .035)) / .10 + .5, 0, 1)); ft = foot[T2].any(1) & ~foot[T2].all(1)
                add = T2[ft]; new = len(pv) + np.arange(add.size); pv = np.vstack([pv, pv[add.ravel()]]); N = np.vstack([N, N[add.ravel()]]); pu = np.vstack([pu, pu[add.ravel()]]); W = np.vstack([W, W[add.ravel()]]); vm = np.r_[vm, vm[add.ravel()]]; mk = np.r_[mk, np.zeros(add.size)]; part = np.r_[part, np.full(add.size, SHIRT)]; T2 = T2.copy(); T2[ft] = new.reshape(-1, 3)
            out.add(pv, N, pu, W, T2, part, photo=vm, mask=mk)
        if coat: D.emit_coat(out, lod)
        D.emit_hat(out, lod); D.emit_scarf(out, lod); lods.append(out)
    # soft shade where cloth and body come close, from rays over the finest mesh
    A = lods[0].parts; off = np.cumsum([0] + [len(p['P']) for p in A]); Pa = np.concatenate([p['P'] for p in A]); Ta = np.concatenate([p['T'] + k for p, k in zip(A, off)]); tree = bvh(Pa, Ta); rng = np.random.default_rng(2); rays = unit(rng.normal(size=(40, 3))); res = dict(names=b.mats, eye=D.eye, H=b.H); tris = []
    for l, out in enumerate(lods):
        ps = out.parts; off = np.cumsum([0] + [len(p['P']) for p in ps]); cat = lambda k: np.concatenate([p[k] for p in ps]); P1, N1 = cat('P'), cat('N')
        if l == 0:
            ao = np.zeros(len(P1))
            for i, (p, n) in enumerate(zip(P1, N1)):
                h = 0; w = 0
                for q in rays:
                    k = q @ n
                    if k <= .08: continue
                    w += k; hit = tree.ray_cast(Vector(p + n * .004), Vector(q), .35)
                    if hit[0] is not None: h += k * (1 - hit[3] / .35) ** .5
                ao[i] = 1 - h / max(w, 1e-6)
            up = (cat('part') == COAT) & (P1[:, 1] > J['L UpperArm'][1] - .12) & (abs(P1[:, 0]) > .09); ao[up] = np.maximum(ao[up], .8); kd = cKDTree(P1); ao0 = ao
        else: ao = ao0[kd.query(P1, 3)[1]].mean(1)
        T = np.concatenate([p['T'] + k for p, k in zip(ps, off)]); tris.append(len(T))
        for k, v in dict(P=P1, N=N1, UV=cat('UV'), W=cat('W'), T=T, part=cat('part'), photo=cat('photo'), mask=cat('mask'), ao=ao).items(): res[f'{k}{l}'] = v
    np.savez_compressed(f'{WORK}/wear/{name}.npz', **res); print('WEAR', name, 'tris', tris, 'verts', [len(res[f'P{l}']) for l in range(3)], 'eye', D.eye.round(3), flush=True)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); want = sys.argv[1:]
    for a, o in CAST:
        if not want or a in want: person(a, dict(hat=None, **o) if 'hat' not in o else o)
