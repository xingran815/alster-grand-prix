"""Small modelling kit for the karts and props. Everything is authored in game space
(+x right, +y up, -z ahead, metres). A Model collects parts; each part carries its own
colour, roughness, metalness, detail layer, tint and effect; ambient occlusion is baked
per vertex. Models are dumped raw and packed for the web by pack.mjs."""
import os, sys, json, math, random
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = os.environ.get('PROPS_RAW', '/home/user/pw/raw')
TAU = math.pi * 2
# detail layers of the shared texture array, see textures.py
L = {n: i for i, n in enumerate(['flat', 'plastic', 'brushed', 'rubber', 'knit', 'nylon', 'wool', 'leather', 'planks', 'wood', 'bark', 'shingle', 'concrete', 'snow', 'fur', 'grime'])}

def mat4(at=(0, 0, 0), rot=(0, 0, 0), s=(1, 1, 1)):
    """three.js order YXZ: yaw, then pitch, then roll"""
    x, y, z = rot; cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    m = np.eye(4); s = (s, s, s) if np.isscalar(s) else s; m[:3, :3] = Y @ X @ Z @ np.diag(s); m[:3, 3] = at; return m

class G:
    """triangle soup with shared vertices: v (n,3), f (m,3), optional uv per vertex"""
    def __init__(s, v, f, uv=None): s.v = np.asarray(v, float).reshape(-1, 3); s.f = np.asarray(f, int).reshape(-1, 3); s.uv = None if uv is None else np.asarray(uv, float).reshape(-1, 2)
    def t(s, m):
        v = s.v @ m[:3, :3].T + m[:3, 3]; f = s.f if np.linalg.det(m[:3, :3]) > 0 else s.f[:, ::-1]; return G(v, f, s.uv)
    def at(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, k=1): return s.t(mat4((x, y, z), (rx, ry, rz), k))
    def mirror(s): return s.t(np.diag([-1., 1, 1, 1]))
    def map(s, fn): return G(fn(s.v.copy()), s.f, s.uv)
    def __add__(s, o):
        uv = None
        if s.uv is not None and o.uv is not None: uv = np.vstack([s.uv, o.uv])
        return G(np.vstack([s.v, o.v]), np.vstack([s.f, o.f + len(s.v)]), uv)

def join(gs):
    r = gs[0]
    for g in gs[1:]: r = r + g
    return r

def quads(nu, nv, wrap_u=False, wrap_v=False):
    i = np.arange(nu * nv).reshape(nu, nv); f = []
    a = i; 
    ui = range(nu if wrap_u else nu - 1); vi = range(nv if wrap_v else nv - 1)
    for u in ui:
        for v in vi:
            p, q, r, t = i[u, v], i[(u + 1) % nu, v], i[(u + 1) % nu, (v + 1) % nv], i[u, (v + 1) % nv]; f += [(p, q, r), (p, r, t)]
    return f

def box(w, h, d, b=0.004, seg=2, center=False):
    """rounded box, standing on y=0 unless centred"""
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * d))
    b = min(b, 0.49 * min(w, h, d))
    if b > 0: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=seg, profile=0.5, affect='EDGES')
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.index_update()
    g = G([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); bm.free()
    if not center: g.v[:, 1] += h / 2
    return g

def lathe(prof, seg=24, axis='y', arc=TAU, uvm=True):
    """profile (r, h) from bottom to top, outside to the right"""
    p = np.asarray(prof, float); n = len(p); full = abs(arc - TAU) < 1e-6; m = seg + 1; a = np.linspace(0, arc, m)
    v = np.stack([np.outer(np.sin(a), p[:, 0]), np.broadcast_to(p[:, 1], (m, n)), np.outer(np.cos(a), p[:, 0])], -1).reshape(-1, 3)
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); R = max(p[:, 0].max(), 1e-4)
    uv = np.stack([np.repeat(a * R, n), np.tile(d, m)], -1); f = np.array(quads(m, n)); 
    e = v[f]; ok = np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1) > 1e-12; g = G(v, f[ok], uv)
    if axis == 'x': g.v = g.v[:, [1, 0, 2]] * [1, -1, 1]
    if axis == 'z': g.v = g.v[:, [0, 2, 1]] * [1, -1, 1]; 
    return weld(g, True)

def weld(g, keepuv=False):
    if keepuv: return g
    k = np.round(g.v, 6); u, idx, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1)[g.f]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); return G(g.v[idx], f[ok])

def cyl(r, h, seg=20, b=0.002, axis='y', r1=None, bs=2):
    r1 = r if r1 is None else r1; b = min(b, h * .45, r * .45, max(r1, 1e-4) * .45); p = [(0, 0)]
    for i in range(bs + 1): a = i / bs * math.pi / 2; p.append((r - b + b * math.sin(a), b - b * math.cos(a)))
    for i in range(bs + 1): a = i / bs * math.pi / 2; p.append((r1 - b + b * math.cos(a), h - b + b * math.sin(a)))
    p.append((0, h)); return lathe(p, seg, axis)

def ring(R, r, seg=32, s2=8, axis='y'):
    p = [(R + r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, TAU, s2 + 1)][::1]; return lathe(p, seg, axis)

def ball(r, seg=16, sy=1, half=False):
    n = max(6, seg // 2); a = np.linspace(0 if half else -math.pi / 2, math.pi / 2, n + 1); return lathe([(max(0, r * math.cos(q)) if abs(q) < math.pi / 2 - 1e-6 else 0, r * sy * math.sin(q)) for q in a], seg)

def spline(pts, res=8, closed=False):
    p = np.asarray(pts, float); n = len(p); out = []
    if n < 3 and not closed: return p
    for i in range(n if closed else n - 1):
        g = (lambda j: p[j % n]) if closed else (lambda j: p[min(max(j, 0), n - 1)])
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.arange(res) / res: out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1])
    return np.array(out)

def bend(pts, r=0.05, res=5):
    """polyline with rounded corners"""
    p = [np.asarray(q, float) for q in pts]; o = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, w = a - b, c - b; k = min(r, np.linalg.norm(u) * .45, np.linalg.norm(w) * .45); u = u / np.linalg.norm(u) * k; w = w / np.linalg.norm(w) * k
        for t in np.linspace(0, 1, res): o.append((1 - t) ** 2 * (b + u) + 2 * t * (1 - t) * b + t * t * (b + w))
    o.append(p[-1]); return np.array(o)

def frames(p, closed=False):
    t = np.gradient(p, axis=0) if not closed else np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    n = np.zeros_like(p); a = np.array([0, 1, 0.]) if abs(t[0][1]) < .9 else np.array([1., 0, 0]); n[0] = a - t[0] * a.dot(t[0]); n[0] /= np.linalg.norm(n[0])
    for i in range(1, len(p)): q = n[i - 1] - t[i] * n[i - 1].dot(t[i]); n[i] = q / max(np.linalg.norm(q), 1e-9)
    return t, n, np.cross(t, n)

def tube(pts, r, seg=10, caps=True, closed=False, sect=None):
    """r: number or list along the path. sect: list of (a, b) unit cross section instead of a circle"""
    p = np.asarray(pts, float); t, n, b = frames(p, closed); m = len(p); r = np.broadcast_to(np.asarray(r, float), (m,))
    s = np.array([(math.cos(a), math.sin(a)) for a in np.linspace(0, TAU, seg, endpoint=False)]) if sect is None else np.asarray(sect, float); k = len(s)
    s1 = np.vstack([s, s[:1]]); v = p[:, None] + r[:, None, None] * (s1[None, :, :1] * n[:, None] + s1[None, :, 1:] * b[:, None])
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); c = np.linspace(0, 1, k + 1) * TAU * r.mean()
    uv = np.stack([np.repeat(d, k + 1), np.tile(c, m)], -1); g = G(v.reshape(-1, 3), quads(m, k + 1), uv)
    if closed: g = g + G(np.vstack([v[-1], v[0]]), quads(2, k + 1), np.vstack([uv[-k - 1:], uv[-k - 1:] + [np.linalg.norm(p[0] - p[-1]), 0]]))
    elif caps:
        for i, sg in ((0, 1), (m - 1, -1)):
            f = [(0, j + 1, j + 2)[::sg] for j in range(k)]; g = g + G(np.vstack([p[i][None], v[i]]), f, np.zeros((k + 2, 2)))
    return outward(g)

def superring(w, h, e=2.6, n=32, e2=None):
    """rounded rectangle section, w,h full size"""
    a = np.linspace(0, TAU, n, endpoint=False); c, s = np.cos(a), np.sin(a); ex = np.where(s >= 0, e, e2 or e); return np.stack([np.sign(c) * np.abs(c) ** (2 / ex) * w / 2, np.sign(s) * np.abs(s) ** (2 / ex) * h / 2], -1)

def loft(rings, caps=True, uv=True):
    r = np.asarray(rings, float); m, k = r.shape[:2]; v = np.concatenate([r, r[:, :1]], 1)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(r.mean(1), axis=0), axis=1))]); c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(v, axis=1), axis=2).mean(0))])
    uv = np.stack([np.repeat(d, k + 1), np.tile(c, m)], -1); g = G(v.reshape(-1, 3), quads(m, k + 1), uv)
    if caps:
        for i, sg in ((0, 1), (m - 1, -1)): g = g + G(np.vstack([r[i].mean(0)[None], v[i]]), [(0, j + 1, j + 2)[::sg] for j in range(k)], np.zeros((k + 2, 2)))
    return outward(g)

def shell(secs, axis='z', n=36, res=5, caps=True, smooth=True):
    """secs: rows (pos, cx, cy, w, h, exponent[, lower exponent]); smooth loft along z or x"""
    q = [list(s) + [s[5]] * (7 - len(s)) for s in secs]; q = spline(q, res) if smooth else np.array(q, float); R = []
    for p, cx, cy, w, h, e, e2 in q:
        s = superring(max(w, 1e-4), max(h, 1e-4), max(e, 1), n, max(e2, 1)); z = np.full(len(s), p)
        R.append(np.stack([s[:, 0] + cx, s[:, 1] + cy, z], -1) if axis == 'z' else np.stack([z, s[:, 1] + cy, -s[:, 0] + cx], -1))
    return outward(loft(R, caps))

def outward(g):
    a, b, c = g.v[g.f[:, 0]], g.v[g.f[:, 1]], g.v[g.f[:, 2]]; o = g.v.mean(0); vol = np.einsum('ij,ij->i', a - o, np.cross(b - o, c - o)).sum(); return g if vol > 0 else G(g.v, g.f[:, ::-1], g.uv)

def prism(poly, d, b=0.003):
    """2D outline (x, y) extruded along z, centred, with small bevel"""
    import bmesh
    bm = bmesh.new(); vs = [bm.verts.new((x, y, -d / 2)) for x, y in poly]; f = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, d), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if b: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .5], offset=b, segments=2, profile=.5, affect='EDGES', clamp_overlap=True)
    bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update(); g = G([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); bm.free(); return g

def bolt(r=.006, h=.005): return cyl(r * 1.7, h * .35, 12, .0004) + lathe([(0, h * .35), (r, h * .35), (r, h), (r * .85, h * 1.15), (0, h * 1.15)], 6)

def vnoise(p, f=1.0, seed=0):
    """smooth value noise in 3D, -1..1"""
    q = np.asarray(p, float) * f + seed * 17.13; i = np.floor(q).astype(np.int64); u = q - i; u = u * u * (3 - 2 * u); r = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); n = i + o; h = (n[:, 0] * 374761393 + n[:, 1] * 668265263 + n[:, 2] * 2147483647 + seed * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; h = (h ^ (h >> 16)) / 0xffffffff
        r = r + h * np.prod(np.where(o, u, 1 - u), axis=1)
    return r * 2 - 1
def fbm(p, f=1.0, o=4, seed=0): return sum(vnoise(p, f * 2 ** k, seed + k) * .5 ** k for k in range(o)) / 1.9

def normals(g, ang=38):
    """area-weighted corner normals with a smoothing angle; also joins seams by position"""
    v, f = g.v, g.f; e = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); ln = np.linalg.norm(e, axis=1, keepdims=True); fn = e / np.maximum(ln, 1e-12)
    _, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); c = inv[f]; order = np.argsort(c.ravel(), kind='stable'); vals = c.ravel()[order]; cut = np.flatnonzero(np.diff(vals)) + 1; out = np.zeros((len(f), 3, 3)); lim = math.cos(math.radians(ang)); w = e
    for grp in np.split(order, cut):
        fi = grp // 3; N = fn[fi]; m = (N @ N.T) > lim; s = m @ w[fi]; out[fi, grp % 3] = s
    n = np.linalg.norm(out, axis=2, keepdims=True); out = np.where(n > .02 * ln[:, None], out, fn[:, None] + 0 * out); fz = np.linalg.norm(out, axis=2, keepdims=True); return np.where(fz > 1e-9, out / np.maximum(fz, 1e-12), [0, 1, 0])

def hexc(c):
    if isinstance(c, int): return np.array([c >> 16 & 255, c >> 8 & 255, c & 255], float) / 255
    return np.asarray(c, float)

class Model:
    def __init__(s, name): s.name = name; s.parts = []; s.lights = []; s.meta = {}
    def add(s, g, col=0x808080, rough=.5, metal=0., layer='flat', scale=1., tint=0, coat=0., glow=0., ang=38, group='body', lod=9, noao=False, vcol=None, snow=False, weights=None, keep=False, nrm=None):
        """layer: detail texture, scale: repeats per metre; coat 0..1 clear lacquer with flakes; glow: emissive strength 0..8; lod: last level that still has it"""
        s.parts.append(dict(g=g, col=hexc(col), rough=rough, metal=metal, layer=L[layer], scale=scale, tint=tint, coat=coat, glow=glow, ang=ang, group=group, lod=lod, noao=noao, vcol=vcol, snow=snow, weights=weights, keep=keep, nrm=nrm)); return s
    def both(s, g, *a, **k): s.add(g, *a, **k); return s.add(g.mirror(), *a, **k)
    def light(s, x, y, z, size, col, k=1.): c = hexc(col); s.lights.append([round(float(q), 3) for q in (x, y, z, size, *c, k)]); return s
    def tris(s): return sum(len(p['g'].f) for p in s.parts)

    def dump(s, ao=True, rays=48, dist=.5, ground=None, extra=None, floor=.25):
        """writes raw arrays per group"""
        os.makedirs(OUT, exist_ok=True); V, F, o = [], [], 0
        for p in s.parts:
            if p['noao']: continue
            V.append(p['g'].v); F.append(p['g'].f + o); o += len(p['g'].v)
        if ground is not None: V.append(np.array([[-9, ground, -9], [9, ground, -9], [9, ground, 9], [-9, ground, 9.]])); F.append(np.array([[0, 2, 1], [0, 3, 2]]) + o)
        V = np.vstack(V); F = np.vstack(F); tree = BVHTree.FromPolygons(V.tolist(), F.tolist()) if ao else None
        groups = {}
        for pi, p in enumerate(s.parts):
            g = p['g']; N = p['nrm'] if p['nrm'] is not None else normals(g, p['ang']); P = g.v[g.f]; n = len(g.f) * 3; P = P.reshape(-1, 3); N = N.reshape(-1, 3)
            if g.uv is not None: UV = g.uv[g.f].reshape(-1, 2)
            else:
                fn = np.repeat(np.abs(np.cross(P[1::3] - P[::3], P[2::3] - P[::3])), 3, 0); ax = fn.argmax(1); UV = np.where((ax == 0)[:, None], P[:, [2, 1]], np.where((ax == 1)[:, None], P[:, [0, 2]], P[:, [0, 1]]))
            C = np.broadcast_to(p['col'], (n, 3)).copy()
            if p['vcol'] is not None: C = C * (p['vcol'](P, N) if callable(p['vcol']) else np.asarray(p['vcol'])[g.f].reshape(-1, np.asarray(p['vcol']).shape[-1]))
            W = None if p['weights'] is None else (p['weights'][0][g.f].reshape(-1, 4), p['weights'][1][g.f].reshape(-1, 4))
            groups.setdefault(p['group'], []).append(dict(P=P, N=N, UV=UV * p['scale'], C=np.clip(C, 0, 1), rough=p['rough'], metal=p['metal'], layer=p['layer'], tint=p['tint'], coat=p['coat'], glow=p['glow'], lod=min(p['lod'], 15) + 64 * p['keep'] + 128 * p['snow'], snow=p['snow'], noao=p['noao'], W=W))
        idx = {'name': s.name, 'groups': {}, 'lights': s.lights, 'meta': s.meta, **(extra or {})}
        dirs = fib(rays)
        for k, ps in groups.items():
            P = np.vstack([p['P'] for p in ps]); N = np.vstack([p['N'] for p in ps]); UV = np.vstack([p['UV'] for p in ps]); C = np.vstack([p['C'] for p in ps]); n = len(P)
            A = np.ones(n)
            if ao:
                mask = np.concatenate([np.full(len(p['P']), not p['noao']) for p in ps]); key = np.round(np.hstack([P, N * 20]), 3); u, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); A = aobake(tree, P[ix], N[ix], dirs, dist)[inv.reshape(-1)]; A = np.where(mask, floor + (1 - floor) * A, 1)
            M = np.zeros((n, 4)); Ld = np.zeros(n, np.uint8); SN = np.zeros(n, np.uint8); o = 0
            for p in ps:
                e = o + len(p['P']); fx = 128 + min(127, p['glow'] / 8 * 127) if p['glow'] else p['coat'] * 100; M[o:e] = [p['rough'] * 255, p['metal'] * 255, p['layer'] + 32 * p['tint'], fx]; Ld[o:e] = p['lod']; SN[o:e] = p['snow']; o = e
            f = f'{s.name}.{k}'; q = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8)
            np.concatenate([P, N, UV], 1).astype(np.float32).tofile(f'{OUT}/{f}.geo'); np.concatenate([q(C * 255), q(A[:, None] * 255), q(M)], 1).tofile(f'{OUT}/{f}.mat'); Ld.tofile(f'{OUT}/{f}.lod')
            if any(p['W'] is not None for p in ps):
                J = np.vstack([p['W'][0] if p['W'] is not None else np.zeros((len(p['P']), 4)) for p in ps]); W = np.vstack([p['W'][1] if p['W'] is not None else np.tile([1, 0, 0, 0], (len(p['P']), 1)) for p in ps]); W = W / np.maximum(W.sum(1, keepdims=True), 1e-9); np.concatenate([q(J), q(W * 255)], 1).tofile(f'{OUT}/{f}.skin')
            idx['groups'][k] = {'tris': n // 3}
        json.dump(idx, open(f'{OUT}/{s.name}.json', 'w'))
        if os.environ.get('TOP'):
            import traceback
            for p in sorted(s.parts, key=lambda p: -len(p['g'].f))[:int(os.environ['TOP'])]: print(len(p['g'].f), p['group'], p['layer'], p['g'].v.min(0).round(2), p['g'].v.max(0).round(2))
        print(s.name, {k: v['tris'] for k, v in idx['groups'].items()}, flush=True)

def fib(n):
    i = np.arange(n) + .5; y = 1 - 2 * i / n; r = np.sqrt(1 - y * y); a = i * 2.39996323; return np.stack([np.cos(a) * r, y, np.sin(a) * r], -1)

def _ao(args):
    tree, P, N, dirs, dist = args; out = np.ones(len(P)); rc = tree.ray_cast; D = [Vector(d) for d in dirs]
    for i in range(len(P)):
        n = N[i]; c = dirs @ n; o = Vector(P[i] + n * .0025); s = t = 0.
        for j in np.flatnonzero(c > .08):
            w = c[j]; t += w; h = rc(o, D[j], dist)[3]
            if h is not None: s += w * (1 - h / dist) ** .6
        out[i] = 1 - s / max(t, 1e-6)
    return out

_J = None
def _run(k): return _ao((_J[0], _J[1][k::4], _J[2][k::4], _J[3], _J[4]))
def aobake(tree, P, N, dirs, dist):
    global _J; import multiprocessing as mp
    if len(P) < 1500: return _ao((tree, P, N, dirs, dist))
    _J = (tree, P, N, dirs, dist); out = np.ones(len(P))
    with mp.get_context('fork').Pool(4) as pool:
        for k, r in enumerate(pool.map(_run, range(4))): out[k::4] = r
    return out

def snowcap(gs, res=.04, thick=.06, up=.45, gap=None, edge=None, seed=1, clip=None, minarea=6, lump=.35):
    """Lays snow on whatever the sky can see: height field from above, rounded at the edges."""
    g = join([G(q.v, q.f) for q in gs]); tree = BVHTree.FromPolygons(g.v.tolist(), g.f.tolist()); lo, hi = g.v.min(0), g.v.max(0); gap = gap or res * 1.6; edge = edge or thick * 1.6
    xs = np.arange(lo[0] - res * 1.5, hi[0] + res * 2, res); zs = np.arange(lo[2] - res * 1.5, hi[2] + res * 2, res); H = np.full((len(xs), len(zs)), np.nan)
    for i, x in enumerate(xs):
        for j, z in enumerate(zs):
            h = tree.ray_cast(Vector((x, hi[1] + 1, z)), Vector((0, -1, 0)))
            if h[0] is not None and abs(h[1].y) > up and (clip is None or clip(x, h[0].y, z)): H[i, j] = h[0].y
    ok = ~np.isnan(H); D = np.where(ok, 1e3, 0.)
    if not ok.any(): return None
    # steps in height are edges too
    for ax in (0, 1):
        d = np.abs(np.diff(np.nan_to_num(H, nan=1e6), axis=ax)); st = d > gap; a = [slice(None)] * 2; b = [slice(None)] * 2; a[ax] = slice(0, -1); b[ax] = slice(1, None); up_ = np.diff(np.nan_to_num(H, nan=-1e6), axis=ax) < 0
        D[tuple(a)] = np.where(st & ok[tuple(a)] & up_, np.minimum(D[tuple(a)], res * .5), D[tuple(a)]); D[tuple(b)] = np.where(st & ok[tuple(b)] & ~up_, np.minimum(D[tuple(b)], res * .5), D[tuple(b)])
    for _ in range(int(edge / res) + 3):
        for ax in (0, 1):
            for sh in (1, -1): D = np.minimum(D, np.roll(D, sh, ax) + res)
    T = np.sqrt(np.clip(1 - (1 - np.clip(D / edge, 0, 1)) ** 2, 0, 1)) * thick; X, Z = np.meshgrid(xs, zs, indexing='ij'); pn = np.stack([X.ravel(), np.zeros(X.size), Z.ravel()], -1); T *= 1 + lump * fbm(pn, .35 / max(thick, .03), 3, seed).reshape(X.shape); T *= ok
    B = np.nan_to_num(H, nan=0.); Tp = B + T; idx = -np.ones(ok.shape, int); idx[ok] = np.arange(ok.sum()); jt = vnoise(pn, 1 / res * .7, seed + 5).reshape(X.shape) * res * .25
    V = np.stack([X[ok] + jt[ok], Tp[ok], Z[ok] + jt[ok]], -1); f = []; rim = []
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; k = [c for c in q if ok[c]]
            if len(k) < 3 or max(B[c] for c in k) - min(B[c] for c in k) > gap: continue
            a = [idx[c] for c in k]; f.append(a[:3])
            if len(a) == 4: f.append([a[0], a[2], a[3]])
    if len(f) < minarea: return None
    f = np.array(f); used = np.unique(f); re = -np.ones(len(V), int); re[used] = np.arange(len(used)); V = V[used]; f = re[f]
    # turn the rim under so that the edge looks thick
    e = {}; 
    for t in f:
        for a, b in ((0, 1), (1, 2), (2, 0)): e[(t[a], t[b])] = e.get((t[a], t[b]), 0) + 1
    rim = [(a, b) for a, b in e if (b, a) not in e]; rs = {}; ex = []; cen = V.mean(0)
    for a, b in rim:
        for q in (a, b):
            if q not in rs: rs[q] = len(V) + len(ex); ex.append(V[q] - [0, thick * .55, 0])
    if ex: f = np.vstack([f, [(b, a, rs[a]) for a, b in rim], [(b, rs[a], rs[b]) for a, b in rim]]); V = np.vstack([V, ex])
    return G(V, f)
SNOW = dict(col=0xf4f7fc, rough=.75, layer='snow', scale=1.6, ang=70, snow=True)

def text(s, size=.1, depth=.002, bend_r=None, res=3):
    """flat letters in the xy plane facing +z, centred"""
    import bpy
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.extrude = depth / 2; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = res
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',):
        if os.path.exists(p): c.font = bpy.data.fonts.load(p, check_existing=True)
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
    g = G([v.co[:] for v in me.vertices], [t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(o)
    return g

class Surf:
    """a smooth closed loft that can be sampled, so stripes and badges follow the panel exactly"""
    def __init__(s, secs, n=44, res=6, fn=None, axis='z'): s.secs = [list(q) + [q[5]] * (7 - len(q)) for q in secs]; s.n = n; s.res = res; s.fn = fn; s.axis = axis
    def pts(s, us, a, off=0.):
        q = spline(s.secs, 24); k = np.linspace(0, len(q) - 1, 1000); q = np.stack([np.interp(k, np.arange(len(q)), q[:, i]) for i in range(7)], 1); z = q[:, 0]; R = []
        for u in us:
            j = min(999, int(round(u * 999))); p, cx, cy, w, h, e, e2 = q[j]; c, d = np.cos(a), np.sin(a); ex = np.where(d >= 0, max(e, 1), max(e2, 1)); x = np.sign(c) * np.abs(c) ** (2 / ex) * (w / 2 + off) + cx; y = np.sign(d) * np.abs(d) ** (2 / ex) * (h / 2 + off) + cy
            R.append(np.stack([x, y, np.full(len(a), p)], -1) if s.axis == 'z' else np.stack([np.full(len(a), p), y, cx - (x - cx)], -1))
        R = np.array(R); 
        if s.fn: R = s.fn(R.reshape(-1, 3)).reshape(R.shape)
        return R
    def mesh(s, off=0.): return outward(loft(s.pts(np.linspace(0, 1, (len(s.secs) - 1) * s.res + 1), np.linspace(0, TAU, s.n, endpoint=False), off)))
    def patch(s, u0, u1, a0, a1, off=.0015, nu=16, na=8, skew=0.):
        """ribbon on the surface; skew shifts u along the angle, giving slanted ends"""
        a = np.linspace(a0, a1, na); P = np.array([s.pts([min(max(u + skew * (q / (na - 1) - .5), 0), 1) for q in range(na)], a, off)[np.arange(na), np.arange(na)] for u in np.linspace(u0, u1, nu)]); g = G(P.reshape(-1, 3), quads(nu, na)); e = g.v[g.f]; n = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]).mean(0); c = s.pts([.5], np.linspace(0, TAU, 16)).reshape(-1, 3).mean(0)
        return g if n @ (g.v.mean(0) - c) > 0 else G(g.v, g.f[:, ::-1])
