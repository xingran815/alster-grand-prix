# Step 5: movements, atlas of the photographed parts, and all geometry into assets/people/.
import sys, os, glob, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, '/home/user/tools/pylib_people'); from cast import *
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial.transform import Rotation as Ro
A = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../../assets/people'); os.makedirs(A, exist_ok=True); B = {n: i for i, n in enumerate(BONES)}; NB = len(BONES); unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
AW, AH = 4096, 2048
# name: per sex (file, from, to, blend frames at the seam), arms held off the coat
CL = dict(idle=[('idle_neutral_01', 12, 132, 10)] * 2, idle2=[('idle_look_around_01', 0, 70, 0), ('idle_look_around_01', 0, 67, 0)], talk=[('gestic_talk_neutral_01', 20, 160, 10), ('gestic_talk_neutral_01', 70, 190, 10)], listen=[('gestic_listen_accept_01', 0, 56, 0), ('gestic_listen_accept_01', 0, 30, 0)],
  clap=[('claphands_01', 14, 68, 6), ('claphands_01', 24, 114, 6)], clap2=[('claphands_02', 20, 110, 6), ('claphands_02', 18, 108, 6)], cheer=[('cheer_01', 120, 250, 10), ('cheer_01', 20, 66, 6)], fist=[('cheer_05', 38, 94, 6), ('cheer_05', 16, 70, 6)], wave=[('cheer_03', 0, 63, 0), ('cheer_02', 128, 270, 10)],
  dance=[('dancing_neutral', 30, 170, 10), ('dancing_neutral', 40, 180, 10)], dance2=[('dancing_silly', 46, 158, 10), ('dancing_silly', 100, 240, 10)], sign=[('umbrella_idle_01', 20, 120, 10)] * 2, mug=[('drink_idle', 20, 130, 10)] * 2, drink=[('drink_drinking', 60, 130, 10), ('drink_drinking', 12, 176, 10)],
  walk=[('walk_neutral', 0, 0, 0)] * 2, stroll=[('walk_stroll_01', 0, 0, 0)] * 2, run=[('run_neutral', 0, 0, 0)] * 2, runf=[('run_fast_01', 0, 0, 0)] * 2)
def stiff_arm(d):   # an arm straight out and raised can be read as a salute: no movement may contain it
    bad = np.zeros(len(d), bool)
    for k in 'LR': S, E, H = (d[:, B[k + x], :3] for x in (' UpperArm', ' Forearm', ' Hand')); v = H - S; L = np.linalg.norm(v, axis=1); el = np.degrees(np.arcsin(v[:, 1] / L)); bad |= (L / (np.linalg.norm(E - S, axis=1) + np.linalg.norm(H - E, axis=1)) > .80) & (el > -8) & (el < 66)
    return bad.any()
def clip(sex, spec, name):
    f, a, b, n = spec; src = sex
    if f[1] == ':': src, f = f.split(':')
    d = np.load(f'{WORK}/an/{src}_{f}.npz')['fr'].copy(); d[..., 1] += 0 if src == sex else .02; fps = 15; v = 0
    if name in ('walk', 'stroll', 'run', 'runf'):   # one step pair on the spot; the way covered is kept as a number
        fps = 30; T = len(d) - 1; dz = d[-1, 0, 2] - d[0, 0, 2]; dx = d[-1, 0, 0] - d[0, 0, 0]; t = np.arange(len(d))[:, None]; d[:, :, 2] -= t / T * dz; d[:, :, 0] -= t / T * dx; d = d[:-1]; v = dz / T * fps; return d, fps, v
    s = d[a:b].copy(); assert not stiff_arm(s), (sex, f)
    if n:
        pre = d[a - n:a]; e = s[-n:]; w = ((np.arange(n) + 1) / (n + 1))[:, None, None]; w = w * w * (3 - 2 * w); q = pre.copy(); sg = np.sign((q[..., 3:] * e[..., 3:]).sum(-1, keepdims=True)); q[..., 3:] *= np.where(sg == 0, 1, sg); m = e * (1 - w) + q * w; m[..., 3:] = unit(m[..., 3:]); s[-n:] = m
    assert not stiff_arm(s), (sex, f)
    return s, fps, v
def solve(fr, rest, coat, sex, hold=1):   # joint turns on this skeleton -> turn and shift of every skin point
    n = len(fr); Q = fr[..., 3:].copy(); pos = np.zeros((n, NB, 3)); Rr = Ro.from_quat(rest[:, 3:])
    if coat:
        for k, sg in (('L', 1), ('R', -1)):
            u = B[k + ' UpperArm']; a = Ro.from_quat(Q[:, u]); ax = (Ro.from_quat(rest[u, 3:]).inv().apply(unit(rest[B[k + ' Forearm'], :3] - rest[u, :3]))); d = a.apply(ax); sd = np.sign(rest[u, 0]); w = np.clip(-d[:, 1] * 1.6 - .6, 0, 1) * np.radians(9.0 if sex == 'm' else 8) * hold; r = Ro.from_rotvec(np.stack([0 * w, 0 * w, w * sd], -1)); Q[:, u] = (r * a).as_quat(); fo = B[k + ' Forearm']; r2 = Ro.from_rotvec(np.stack([0 * w, 0 * w, w * sd * .55], -1)); Q[:, fo] = (r2 * Ro.from_quat(Q[:, fo])).as_quat()
    pos[:, 0] = fr[:, 0, :3]; out = np.zeros((n, NB, 7))
    for j in range(NB):
        p = PARENT[j]
        if p >= 0: loc = Rr[p].inv().apply(rest[j, :3] - rest[p, :3]); pos[:, j] = pos[:, p] + Ro.from_quat(Q[:, p]).apply(loc)
        S = Ro.from_quat(Q[:, j]) * Rr[j].inv(); out[:, j, :4] = S.as_quat(); out[:, j, 4:] = pos[:, j] - S.apply(rest[j, :3])
    for i in range(1, n): f = (out[i, :, :4] * out[i - 1, :, :4]).sum(-1) < 0; out[i, f, :4] *= -1
    return out
def anims():
    fr = []; meta = {}; mean = {}
    for coat in (1, 0):
        for si, sex in enumerate('mf'):
            rest = np.load(f"{WORK}/av/{'Male_Adult_03' if sex == 'm' else 'Female_Adult_01'}.npz")['rest']; key = sex + ('' if coat else 'r'); meta[key] = {}
            for n, sp in CL.items():
                if not coat and n not in ('idle', 'run', 'runf', 'clap', 'cheer'): continue
                d, fps, v = clip(sex, sp[si], n); o = solve(d, rest, coat, sex, .0 if n in ('clap', 'clap2') else 1); meta[key][n] = [sum(map(len, fr)), len(o), fps, round(float(v), 3)]; fr.append(o); mean[key, n] = o.mean(0)
    F = np.concatenate(fr); q = np.zeros((len(F), NB, 2, 4), np.int16); q[:, :, 0] = np.round(F[..., :4] * 32767); q[:, :, 1, :3] = np.round(np.clip(F[..., 4:], -3.99, 3.99) * 8191); print('frames', len(F), 'shift', np.abs(F[..., 4:]).max()); return q, meta, mean
# ---- photographed parts
class Atlas:
    def __init__(s): s.rects = []; s.c = Image.new('RGBA', (AW, AH), (0, 0, 0, 0)); s.n = np.full((AH // 2, AW // 2, 3), 128, 'u1')
    def pack(s, k):
        P = 4; it = sorted(range(len(s.rects)), key=lambda i: -s.rects[i]['h'] * s.rects[i]['s']); x = y = sh = 0
        for i in it:
            r = s.rects[i]; w = int(np.ceil(r['w'] * r['s'] * k)) + 2 * P; h = int(np.ceil(r['h'] * r['s'] * k)) + 2 * P; w += w & 1; h += h & 1
            if x + w > AW: x = 0; y += sh; sh = 0
            r['at'] = (x, y, w, h); x += w; sh = max(sh, h)
        return y + sh <= AH
def tga(a, k): f = glob.glob(f'{RB}/Assets/Avatars/*/{a}/Textures/*{k}.tga'); return Image.open(f[0]) if f else None
def main():
    q, ameta, mean = anims(); at = Atlas(); per = {}
    for a, o in CAST:
        d = dict(np.load(f'{WORK}/wear/{a}.npz')); names = [str(n).split('_', 1)[1] for n in d['names']]; ph, T, uv, part = d['photo0'], d['T0'], d['UV0'], d['part0']; n = len(ph)
        _, lab = connected_components(coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (n, n)), False)
        key = np.unique(np.concatenate([ph[:, None], (uv * 4096).round()], 1), axis=0, return_inverse=True)[1].ravel(); _, lab = connected_components(coo_matrix((np.ones(len(T) * 2), (np.r_[key[T[:, 0]], key[T[:, 1]]], np.r_[key[T[:, 1]], key[T[:, 2]]])), (n, n)), False); lab = lab[key]; isl = {}
        for l in np.unique(lab[ph >= 0]):
            m = (lab == l) & (ph >= 0); mt = names[ph[m][0]]; u0 = np.clip(uv[m], 0, 1); lo, hi = u0.min(0), u0.max(0); p = part[m][0]; s = dict(head=.27, opacity=.15, glasses=.1).get(mt, .20 if o.get('run') or not o.get('coat') else .165)
            if p == 5 and mt == 'body': s = .12
            if mt == 'body' and (d['W0'][m].argmax(1) >= B['L Hand']).all() and (d['W0'][m].argmax(1) < B['L Thigh']).all(): s = .15 if not o.get('gloves') else .10
            isl[l] = len(at.rects); at.rects.append(dict(a=a, mt=mt, lo=lo, hi=hi, w=(hi[0] - lo[0]) * 2048 + 2, h=(hi[1] - lo[1]) * 2048 + 2, s=s))
        per[a] = (d, names, lab, isl)
    k = 1.6
    while not at.pack(k): k *= .985
    print('atlas scale', round(k, 3), len(at.rects)); cache = {}
    def tex(a, mt, kind):
        key = (a, mt, kind)
        if key not in cache:
            for x in [x for x in cache if x[0] != a]: del cache[x]
            im = tga(a, f'{mt}_{kind}') or (tga(a, f'{mt}_opacity_{kind}') if kind == 'color' else None)
            if kind == 'color' and im is not None and im.mode == 'RGBA': v = np.asarray(im, float) / 255; al = v[..., 3:]; pm = Image.fromarray((np.concatenate([v[..., :3] * al, al], -1) * 255).astype('u1'), 'RGBA').reduce(16); lw = gf(np.asarray(pm, float), (1.5, 1.5, 0)) / 255; b = lw[..., :3] / np.maximum(lw[..., 3:], 1e-3); b = np.asarray(Image.fromarray((np.clip(b, 0, 1) * 255).astype('u1')).resize(im.size), float) / 255; w = np.clip(al * 3, 0, 1); v[..., :3] = v[..., :3] * w + np.clip(b, 0, 1) * (1 - w); im = Image.fromarray((v * 255).astype('u1'), 'RGBA')
            cache[key] = im
        return cache[key]
    sig = repr([(r['a'], r['mt'], r['at'], r['lo'].round(4).tolist(), r['hi'].round(4).tolist()) for r in at.rects]); sf = f'{WORK}/out/layout.txt'; same = os.path.exists(sf) and open(sf).read() == sig and os.path.exists(f'{A}/photo.webp')
    for r in at.rects:
        x, y, w, h = r['at']; im = None if same else tex(r['a'], r['mt'], 'color'); W, H = im.size if im else ((512, 256) if r['mt'] == 'glasses' else (2048, 2048)); P = 4; sx = W / 2048; inner = (w - 2 * P, h - 2 * P); X0 = r['lo'][0] * W; X1 = r['hi'][0] * W; Y0 = (1 - r['hi'][1]) * H; Y1 = (1 - r['lo'][1]) * H; px = (X1 - X0) / inner[0] * P; py = (Y1 - Y0) / inner[1] * P; box = (X0 - px, Y0 - py, X1 + px, Y1 + py); r['map'] = (box, W, H)
        if same: continue
        def crop(im, sz): bx = [int(np.floor(box[0])), int(np.floor(box[1])), int(np.ceil(box[2])) + 1, int(np.ceil(box[3])) + 1]; ar = np.asarray(im); yy = np.clip(np.arange(bx[1], bx[3]), 0, H - 1); xx = np.clip(np.arange(bx[0], bx[2]), 0, W - 1); c = Image.fromarray(ar[yy][:, xx]); return c.resize(sz, Image.LANCZOS, box=(box[0] - bx[0], box[1] - bx[1], box[2] - bx[0], box[3] - bx[1]))
        c = crop(im.convert('RGBA'), (w, h)); at.c.paste(c, (x, y)); nm, sp = tex(r['a'], r['mt'], 'normal'), tex(r['a'], r['mt'], 'specular')
        if nm is not None and nm.size == im.size and r['mt'] != 'opacity':
            c = np.asarray(crop(nm.convert('RGB'), (w // 2, h // 2))).copy(); c[..., 2] = np.asarray(crop(sp.convert('L'), (w // 2, h // 2))) if sp is not None and sp.size == im.size else 60; at.n[y // 2:y // 2 + h // 2, x // 2:x // 2 + w // 2] = c
    if not same: at.c.save(f'{A}/photo.webp', quality=84, method=6, alpha_quality=80); Image.fromarray(at.n).save(f'{A}/photo_n.jpg', quality=86, subsampling=0); open(sf, 'w').write(sig)
    cl = Image.open(f'{WORK}/out/cloth.png'); cl.save(f'{A}/cloth.jpg', quality=88, subsampling=0)
    VB = []; IB = []; nv = ni = 0; meta = dict(bones=NB, anims=ameta, cast=[], props={}, scale=[1 / 12000, 1 / 32767, 1 / 8191])
    def emit(P, N, UV, W, T, part, ao, mask):
        nonlocal nv, ni; n = len(P); ix = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, ix, 1); w[w < .02] = 0; w /= w.sum(1, keepdims=True); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); v = np.zeros(n, dtype=[('p', '<i2', 4), ('n', 'i1', 4), ('t', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4), ('m', 'u1', 4)]); v['p'][:, :3] = np.round(P * 12000); v['n'][:, :3] = np.round(unit(N) * 127); v['t'] = np.round(np.clip(UV, 0, 1) * 65535); v['j'] = ix; v['w'] = wi; v['m'][:, 0] = np.round(np.clip(ao, 0, 1) * 255); v['m'][:, 1] = np.round(np.clip(mask, 0, 1) * 255); v['m'][:, 2] = part; VB.append(v.tobytes()); IB.append(T.astype('<u2').tobytes()); r = [nv, n, ni, T.size]; nv += n; ni += T.size; return r
    for a, o in CAST:
        d, names, lab, isl = per[a]; L = []; ph0 = d['photo0']; k0 = np.nonzero(ph0 >= 0)[0]
        for l in range(3):
            uv = d[f'UV{l}'].copy(); ph = d[f'photo{l}']; id = np.nonzero(ph >= 0)[0]
            if l == 0: li = lab[id]
            else: t = cKDTree(np.concatenate([d['UV0'][k0], ph0[k0, None] * 10.], 1)); li = lab[k0[t.query(np.concatenate([uv[id], ph[id, None] * 10.], 1))[1]]]
            for g in np.unique(li):
                r = at.rects[isl[g]]; m = id[li == g]; x, y, w, h = r['at']; box, W, H = r['map']; u = np.clip(uv[m, 0] * W, box[0], box[2]); v = np.clip((1 - uv[m, 1]) * H, box[1], box[3]); uv[m] = np.stack([(x + (u - box[0]) / (box[2] - box[0]) * w) / AW, 1 - (y + (v - box[1]) / (box[3] - box[1]) * h) / AH], -1)
            L.append(emit(d[f'P{l}'], d[f'N{l}'], uv, d[f'W{l}'], d[f'T{l}'], d[f'part{l}'], d[f'ao{l}'], d[f'mask{l}']))
        meta['cast'].append(dict(id=a, sex=o['sex'], run=o.get('run', 0), hat=o.get('hat') or '', scarf=o.get('scarf', 0), coat=o.get('coat') or '', lod=L)); print(a, [x[3] // 3 for x in L])
    # things in the hand: modelled upright in the pose that holds them, then taken back to the resting hand
    def held(key, clipn, hand, build):
        m = mean[key, clipn]; j = B[hand + ' Hand']; f1, f2, th = (B[hand + s] for s in (' Finger2', ' Finger21', ' Finger0')); rest = np.load(f"{WORK}/av/{'Male_Adult_03' if key == 'm' else 'Female_Adult_01'}.npz")['rest']; pose = lambda b: Ro.from_quat(unit(m[b, :4])).apply(rest[b, :3]) + m[b, 4:]; R = Ro.from_quat(unit(m[j, :4])); hp, a, b, t = pose(j), pose(f1), pose(f2), pose(th)
        palm = unit(np.cross(a - hp, [0, 1, 0])); grip = (a * .42 + b * .33 + t * .25); res = {}
        for n, g in build(grip, a, b, t, hp).items():
            P, N, UV, T, part, mask = g; W = np.zeros((len(P), NB)); W[:, j] = 1; P = R.inv().apply(P - m[j, 4:]); N = R.inv().apply(N); res[n] = emit(P, N, UV, W, T, part, np.ones(len(P)), mask)
        return res
    def merge(gs):
        k = 0; o = [[], [], [], [], [], []]
        for g in gs:
            for i in range(6): o[i].append(g[i] + k if i == 3 else g[i])
            k += len(g[0])
        return [np.concatenate(x) for x in o]
    def tube(c0, c1, r, n, part, uv=(.02, .02), mask=1., r1=None):
        c0, c1 = np.array(c0, float), np.array(c1, float); w = unit(c1 - c0); u = unit(np.cross(w, [.3, .1, 1.])); v = np.cross(w, u); a = np.arange(n + 1) / n * 2 * np.pi; ring = u * np.cos(a)[:, None] + v * np.sin(a)[:, None]; r1 = r if r1 is None else r1; P = np.concatenate([c0 + ring * r, c1 + ring * r1, [c1]]); N = np.concatenate([ring, ring, [w]]); T = [q for i in range(n) for q in ((i, i + 1, n + 1 + i), (i + 1, n + 2 + i, n + 1 + i), (n + 1 + i, n + 2 + i, 2 * n + 2))]; L = np.linalg.norm(c1 - c0); UV = np.concatenate([np.stack([a / 2 / np.pi, 0 * a], -1), np.stack([a / 2 / np.pi, 0 * a + 1], -1), [[.5, .5]]]); return P, N, UV, np.array(T), np.full(len(P), part), np.full(len(P), mask)
    WOOD, BOARD, CER, WAX, LAMP, FOAM = 10, 11, 12, 13, 14, 15
    def signs(g, a, b, t, hp):
        up = unit(np.array([.03, 1, .05])); top = g + up * 1.32; st = tube(g - up * .30, top, .0115, 6, WOOD); w, h = 1.0, .72; m = 7; x = np.linspace(-.5, .5, m); G = []; 
        for sd in (0, 1):
            for yy in (-.5, .5): G.append(np.stack([x * w, np.full(m, yy * h), .055 * (4 * x * x) - .03 + (0.054 if not sd else 0.048) + .012 * yy], -1))
        P = np.concatenate(G); bend = P[:, 2]; c = top - up * h * .40; f = unit(np.array([0, -up[2], 1.])); P = c + np.stack([P[:, 0], P[:, 1] * up[1], P[:, 1] * up[2] + bend], -1); N = np.zeros_like(P); N[:, 0] = -np.tile(x, 4) * .4; N[:, 2] = 1; N[2 * m:] *= -1; T = []
        for i in range(m - 1): T += [(i, i + 1, m + i + 1), (i, m + i + 1, m + i), (2 * m + i, 3 * m + i + 1, 2 * m + i + 1), (2 * m + i, 3 * m + i, 3 * m + i + 1)]
        UV = np.concatenate([np.stack([x + .5, 0 * x], -1), np.stack([x + .5, 0 * x + 1], -1)] * 2); bd = (P, unit(N), UV, np.array(T), np.full(len(P), BOARD), np.r_[np.ones(2 * m), np.zeros(2 * m)]); return dict(sign=merge([st, bd]))
    def lantern(g, a, b, t, hp):
        d = unit(np.array([0, .80, .60])); tip = g + d * .85; st = tube(g - d * .12, tip, .007, 5, WOOD); parts = [st, tube(tip, tip - [0, .10, 0], .0015, 3, WOOD)]; c = tip - [0, .24, 0]; n = 10; f = np.linspace(-np.pi / 2, np.pi / 2, 7); aa = np.linspace(0, 2 * np.pi, n + 1); rr = np.cos(f) ** .8 * .115 + .035; P = np.stack([rr[:, None] * np.sin(aa), .13 * np.sin(f)[:, None] + 0 * aa, rr[:, None] * np.cos(aa)], -1); N = unit(P); ii = [(i * (n + 1) + j) for i in range(6) for j in range(n)]; T = np.array([q for i in ii for q in ((i, i + 1, i + n + 2), (i, i + n + 2, i + n + 1))]); U, V = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 1, 7)); parts.append((P.reshape(-1, 3) + c, N.reshape(-1, 3), np.stack([U, V], -1).reshape(-1, 2), T, np.full(P.size // 3, LAMP), np.ones(P.size // 3))); return dict(lantern=merge(parts))
    def mug(g, a, b, t, hp):
        c = g + [0, -.035, 0]; body = tube(c, c + [0, .092, 0], .036, 12, CER, r1=.040); inn = tube(c + [0, .086, 0], c + [0, .0925, 0], .039, 12, WAX, r1=.034); aw = unit((g - hp) * [1, 0, 1]); hd = []
        for i in range(6): p0, p1 = (-1.25 + 2.5 * i / 6, -1.25 + 2.5 * (i + 1) / 6); q = lambda p: c + np.array([0, .046, 0]) + aw * (.034 + .028 * np.cos(p)) + np.array([0, .030 * np.sin(p), 0]); hd.append(tube(q(p0), q(p1), .0055, 5, CER))
        return dict(mug=merge([body, inn] + hd))
    for key in 'mf':
        for cn, hand, fn in (('sign', 'L', signs), ('sign', 'L', lantern), ('mug', 'R', mug)):
            for n, r in held(key, cn, hand, fn).items(): meta['props'][n + '_' + key] = r
    vb, ib, ab = b''.join(VB), b''.join(IB), q.tobytes(); ib += b'\0' * (-len(ib) % 4); meta['bin'] = dict(verts=nv, stride=28, index=len(vb), nindex=ni, anim=len(vb) + len(ib), frames=len(q)); open(f'{A}/people.bin', 'wb').write(vb + ib + ab); json.dump(meta, open(f'{A}/people.json', 'w'), separators=(',', ':'))
    print('verts', nv, 'index', ni, 'bytes', {f: os.path.getsize(f'{A}/{f}') // 1024 for f in os.listdir(A)})
main()
