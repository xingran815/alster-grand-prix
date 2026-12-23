"""The eight drivers. Heads come from Microsoft Rocketbox (MIT); clothes are built here and draped with Blender's cloth solver.
Space: origin at the hips, seated, facing -z. Bones: 0 hips 1 torso 2 head 3/4 upper arm L/R 5/6 forearm L/R 7/8 hand L/R 9 scarf."""
import sys; sys.path.insert(0, '/home/user/pw/py')
from lib import *
from scipy.spatial import cKDTree
RB = '/home/user/cc0/Microsoft-Rocketbox/Assets/Avatars/'; CACHE = '/home/user/pw/cloth/'; os.makedirs(CACHE, exist_ok=True)
SH = np.array([.18, .385, .055]); WHEEL = np.array([0, .345, -.38]); WR = .155; TILT = -.86; HEAD = np.array([0, .53, .03]); UA, FA = .265, .235; HS = 1.13
wrot = mat4(rot=(TILT, 0, 0))[:3, :3]
GRIP = {s: WHEEL + wrot @ np.array([s * WR, .012, 0]) for s in (-1, 1)}
def frame_hand(s):
    """x: along the rim (up), y: from the rim towards the forearm (back of the hand), z: outwards"""
    t = wrot @ np.array([0, 1., 0]); back = wrot @ np.array([s * .35, 0, .94]); back -= t * back.dot(t); back /= np.linalg.norm(back); return np.stack([t, back, np.cross(t, back)], 1)
def wrist(s): return GRIP[s] + frame_hand(s) @ np.array([-.012, .085, 0])
def elbow(s):
    a, c = SH * [s, 1, 1], wrist(s); d = c - a; L_ = np.linalg.norm(d); d /= L_; L_ = min(L_, UA + FA - .004); k = (UA * UA - FA * FA + L_ * L_) / (2 * L_); h = math.sqrt(max(UA * UA - k * k, 0)); p = np.array([s * .75, -1, .15]); p -= d * p.dot(d); p /= np.linalg.norm(p); return a + d * k + p * h
J = {'rest': {'sh': SH.tolist(), 'ua': UA, 'fa': FA, 'head': HEAD.tolist(), 'el': [elbow(s).tolist() for s in (-1, 1)], 'wr': [wrist(s).tolist() for s in (-1, 1)], 'grip': [GRIP[s].tolist() for s in (-1, 1)], 'hand': [frame_hand(s).T.ravel().tolist() for s in (-1, 1)]}}

def seg(p, a, b):
    d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return t, np.linalg.norm(p - a - t[:, None] * d, axis=1)
def sst(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def body_weights(P):
    """torso, upper arm, forearm"""
    n = len(P); I = np.zeros((n, 4)); W = np.zeros((n, 4)); I[:, 0] = 1; W[:, 0] = 1
    for i, s in enumerate((-1, 1)):
        a, e, w = SH * [s, 1, 1], elbow(s), wrist(s); m = P[:, 0] * s > .02; d = (e - a) / UA; q = (P - a) @ d; tu, du = seg(P, a, e); tf, df = seg(P, e, w); near = sst(.16, .10, np.minimum(du, df)); ar = np.maximum(sst(-.045, .075, q), sst(.0, .06, (P - e) @ ((w - e) / FA))) * near * sst(.12, .19, np.abs(P[:, 0]))
        fo = sst(-.05, .05, (P - e) @ ((d + (w - e) / FA) / np.linalg.norm(d + (w - e) / FA))); I[m, 1] = 3 + i; I[m, 2] = 5 + i; W[m, 0] = (1 - ar)[m]; W[m, 1] = (ar * (1 - fo))[m]; W[m, 2] = (ar * fo)[m]
    # hips stay with the seat
    h = sst(.10, -.03, P[:, 1]) * W[:, 0]; I[:, 3] = 0; W[:, 3] = h; W[:, 0] -= h; return I, W
def rigid(b): return lambda P: (np.tile([b, 0, 0, 0], (len(P), 1)), np.tile([1., 0, 0, 0], (len(P), 1)))
def headw(P): w = sst(.0, .055, P[:, 1] - HEAD[1] + .005); I = np.tile([2, 1, 0, 0], (len(P), 1)); return I, np.stack([w, 1 - w, 0 * w, 0 * w], 1)

# ---- cloth ---------------------------------------------------------------------
def to_obj(name, g):
    me = bpy.data.meshes.new(name); me.from_pydata(g.v.tolist(), [], g.f.tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def from_obj(o):
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); f = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', f); e.to_mesh_clear(); return G(v.reshape(-1, 3), f.reshape(-1, 3))
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def remesh(gs, vox=.007, smooth=8, dec=None):
    reset(); o = to_obj('r', join([G(g.v, g.f) for g in gs])); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5
    if dec: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = dec
    return from_obj(o)
def base_shape(fat, collar=.58, hem=-.09, arm=1., hood=False, neck=.078, cape=0):
    T = [(-.09, 0, .02, .36, .27, 2.6), (.02, 0, .005, .355, .265, 2.6), (.12, 0, .005, .335, .245, 2.4), (.24, 0, .02, .365, .255, 2.5), (.33, 0, .04, .375, .24, 2.6), (.39, 0, .055, .34, .2, 2.4), (.43, 0, .058, .25, .175, 2.2), (.47, 0, .055, neck * 2.1, neck * 2.1, 2), (.52, 0, .045, neck * 2, neck * 2.05, 2), (collar, 0, .035, neck * 2.05, neck * 2.15, 2)]
    T[0] = (hem,) + T[0][1:]; R = []
    for y, cx, cz, w, d, e in spline(T, 4): q = superring(w + 2 * fat, d + 2 * fat, e, 40); R.append(np.stack([q[:, 0] + cx, np.full(40, y), q[:, 1] + cz], -1))
    gs = [outward(loft(R))]
    if hood: gs.append(shell([(.395, 0, .13, .10, .06, 2), (.42, 0, .15, .23, .13, 2.2), (.47, 0, .145, .27, .17, 2.3), (.52, 0, .12, .24, .16, 2.2), (.545, 0, .10, .16, .10, 2)], n=30, res=3).t(np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]])))
    for s in (-1, 1):
        a, e, w = SH * [s, 1, 1], elbow(s), wrist(s); inn = a + np.array([-s * .09, .012, .0]); p = np.vstack([[inn], bend([a, e, w], .10, 9)]); L_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); L_ /= L_[-1]; gs.append(tube(p, (np.interp(L_, [0, .2, .55, .8, 1], [.078, .076, .056, .05, .043]) + fat) * arm, 18))
    return gs
def drape(name, fat=.012, kind='puffer', quilt=.062, frames_=28, **bs):
    """kind puffer: seams held, chambers blown up; coat: extra cloth between collar, belt and cuffs crumples"""
    f = f'{CACHE}{name}.npz'; key = repr((fat, kind, quilt, frames_, sorted(bs.items())))
    if os.path.exists(f):
        z = np.load(f, allow_pickle=True)
        if str(z['key']) == key: return G(z['v'], z['f']), z['seam']
    g = remesh(base_shape(fat, **bs), .0085, 6); P = g.v
    cp, tq = [], []
    a_ = np.zeros(len(P)); arm = np.zeros(len(P), bool); best = np.full(len(P), 9.); cuff = np.zeros(len(P), bool)
    for s in (-1, 1):
        a, e, w = SH * [s, 1, 1], elbow(s), wrist(s); t1, d1 = seg(P, a, e); t2, d2 = seg(P, e, w); d = np.minimum(d1, d2); L_ = np.where(d1 < d2, t1 * UA, UA + t2 * FA); q = (P - a) @ ((e - a) / UA); m = (P[:, 0] * s > .13) & (d < .125) & ((q > .02) | (d2 < d1)); a_[m] = L_[m]; arm |= m; cuff |= m & (L_ > UA + FA - .035)
    u = np.where(arm, a_, P[:, 1] + .02 * 0); ph = (u / quilt) % 1; seam = np.exp(-(np.minimum(ph, 1 - ph) * quilt / .0065) ** 2); seam = np.maximum(seam, cuff * 1.); col = P[:, 1] > bs.get('collar', .58) - .03; hem = P[:, 1] < bs.get('hem', -.09) + .02
    zipl = (np.abs(P[:, 0]) < .008) & (P[:, 2] < 0) & ~arm
    if kind == 'puffer': pin = np.clip(np.maximum.reduce([seam, col * 1., hem * 1., zipl * 1.]), 0, 1)
    else:
        belt = np.exp(-((P[:, 1] - .10) / .02) ** 2) * ~arm; so = np.exp(-((P[:, 1] - .41) / .05) ** 2) * ~arm; pin = np.clip(np.maximum.reduce([cuff * 1., col * 1., hem * 1., zipl * .8, belt * .8, so * .7]), 0, 1); seam = belt * 0
    inner = remesh(base_shape(fat - (.016 if kind == 'puffer' else .012), **bs), .012, 8); reset(); sc = bpy.context.scene; o = to_obj('c', g); vg = o.vertex_groups.new(name='pin')
    for i, w in enumerate(pin):
        if w > .15: vg.add([i], float(w), 'REPLACE')
    c = to_obj('b', inner); cm = c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = .003; c.collision.cloth_friction = 12
    m = o.modifiers.new('c', 'CLOTH'); st = m.settings; st.quality = 7; st.mass = .25; st.vertex_group_mass = 'pin'; st.pin_stiffness = 30 if kind == 'puffer' else 6
    st.tension_stiffness = st.compression_stiffness = 18; st.shear_stiffness = 6; st.bending_stiffness = 1.2 if kind == 'puffer' else .6; st.tension_damping = st.compression_damping = 8; st.air_damping = 4
    st.shrink_min = -.06 if kind == 'puffer' else -.12
    if kind == 'puffer': st.use_pressure = True; st.uniform_pressure_force = 9
    st.effector_weights.gravity = .15 if kind == 'puffer' else .7; m.collision_settings.distance_min = .003; m.collision_settings.collision_quality = 3; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames_
    for k in range(1, frames_ + 1): sc.frame_set(k)
    r = from_obj(o); d = np.linalg.norm(r.v - g.v, axis=1); print(name, 'cloth', len(g.v), 'max move', d.max().round(3)); 
    if not np.isfinite(d).all() or d.max() > .12: print('  !! unstable, clamped'); k = np.minimum(1, .05 / np.maximum(d, 1e-9)); r = G(g.v + (r.v - g.v) * np.nan_to_num(k)[:, None], g.f)
    if kind == 'puffer':
        n = normals(r, 180); N = np.zeros_like(r.v); np.add.at(N, r.f.ravel(), n.reshape(-1, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; puff = np.sqrt(np.abs(np.sin(ph * math.pi))) * (1 - cuff) * ~col; ang = np.arctan2(P[:, 0], P[:, 2]) * np.where(arm, 0, 1) + a_ * 0; wr = np.sin(fbm(P * np.array([3, .6, 3]) if False else P, 26, 2, 5) * 6 + ang * 14) * np.exp(-(np.minimum(ph, 1 - ph) * quilt / .016) ** 2); r.v = r.v + N * (.013 * puff + .0022 * wr * (1 - seam))[:, None]
    np.savez_compressed(f, v=r.v, f=r.f, seam=seam, key=key); return r, seam

def decimate(g, tris, attr=None):
    if len(g.f) <= tris: return (g, attr) if attr is not None else g
    reset(); o = to_obj('d', G(g.v, g.f)); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(g.f); r = from_obj(o)
    if attr is None: return r
    return r, attr[cKDTree(g.v).query(r.v)[1]]

# ---- gloves, boots, trousers -----------------------------------------------------
def glove(s, big=1.):
    """a hand closed round the wheel rim, built in the hand frame and fused"""
    r = .0245 * big; gs = []
    for i in range(4):
        x = .036 - i * .0235; a = np.linspace(-.5, 4.0 - .15 * i, 12); rr = r * (1.0 - .04 * abs(i - 1.2)); gs.append(tube([(x, .006 + math.cos(q) * rr * (1.05 if q < 1 else 1), math.sin(q) * rr) for q in a], np.linspace(.0135, .0105, 12) * big, 8))
    pa = shell([(-.047, .034, .002, .022, .03, 2.4), (-.036, .036, .0, .034, .046, 2.6), (.0, .042, -.002, .036, .055, 2.8), (.036, .036, 0, .034, .046, 2.6), (.05, .032, .004, .02, .03, 2.4)], n=20, res=3)  # along the rim
    pa = G(pa.v[:, [2, 0, 1]], pa.f); gs.append(outward(pa)); gs.append(tube([(.0, .04, 0), (-.012, .088, .0)], [.028, .034], 14)); th = [(-.01, .045, -.022), (.03, .018, -.034), (.052, -.008, -.026), (.062, -.022, -.012)]; gs.append(tube(spline(th, 5), .0125 * big, 8))
    g = remesh(gs, .0045, 5); F = frame_hand(s); v = g.v * [1, 1, 1]; v[:, 2] *= -s; f = g.f if -s * np.linalg.det(F) > 0 else g.f[:, ::-1]; return G(v @ F.T + GRIP[s], f)
def legs(fat=.0):
    gs = []
    for s in (-1, 1):
        hip, knee, ank = np.array([s * .085, -.0, .0]), np.array([s * .175, .145, -.375]), np.array([s * .185, -.035, -.72]); p = bend([hip, knee, ank], .12, 9); k = np.linspace(0, 1, len(p)); gs.append(tube(p, np.interp(k, [0, .45, .6, 1], [.096, .07, .066, .052]) + fat, 16))
    return gs
def trousers():
    g = remesh(legs(.004), .011, 5); n = normals(g, 180); N = np.zeros_like(g.v); np.add.at(N, g.f.ravel(), n.reshape(-1, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; q = np.zeros(len(g.v)); kn = 0
    for s in (-1, 1):
        k = np.array([s * .175, .145, -.375]); d = np.linalg.norm(g.v - k, axis=1); a = np.arctan2(g.v[:, 1] + .1, g.v[:, 2] + .37); q += np.exp(-(d / .12) ** 2) * np.sin(a * 16 + fbm(g.v, 9, 2, 3) * 3) * .006 * (g.v[:, 1] < .15)
    g.v += N * (q + .006 * fbm(g.v * [1, .5, .5], 14, 3, 5))[:, None]; return g
def boot(s):
    a = np.array([s * .185, -.035, -.72]); gs = [tube([(0, .10, .035), (0, .02, .01), (0, -.05, .0)], [.058, .056, .052], 14), shell([(-.17, 0, -.072, .07, .035, 2.4), (-.155, 0, -.066, .092, .055, 2.6), (-.09, 0, -.055, .1, .08, 2.6), (-.02, 0, -.042, .09, .105, 2.6), (.045, 0, -.045, .085, .095, 2.6), (.062, 0, -.06, .06, .05, 2.4)], n=20, res=4)]
    m = mat4(a, (.62, -s * .12, 0)); return remesh(gs, .008, 4).t(m), shell([(-.172, 0, -.098, .07, .022, 3), (-.15, 0, -.1, .1, .024, 4), (-.02, 0, -.1, .096, .024, 4), (.055, 0, -.1, .086, .026, 4), (.066, 0, -.1, .06, .02, 3)], n=16, res=3).t(m)

# ---- heads -------------------------------------------------------------------------
HEADS = dict(Fiete=('Adults/Male_Adult_03', 'm004', 0), Greta=('Adults/Female_Adult_01', 'f001', 1), Hummel=('Professions/Business_Male_04', 'm015', 0), Jonna=('Adults/Female_Adult_07', 'f007', 1), Kalle=('Professions/Delivery_Male_01', 'm112', 0), Merle=('Adults/Female_Adult_15', 'f018', 1), Ole=('Adults/Male_Adult_05', 'm009', 1))
CELL = {n: i for i, n in enumerate(HEADS)}; CARDS = {'Greta': 0, 'Jonna': 1, 'Merle': 2, 'Ole': 3}; AW, AH = 2048, 1536
def head(name, brim=None):
    """head mesh in driver space; uv points into heads.webp. brim: hair above this height is pulled in under the hat"""
    d, c, _ = HEADS[name]; reset(); bpy.ops.wm.fbx_import(filepath=RB + d + '/Export/' + d.split('/')[1] + '.fbx'); o = [q for q in bpy.data.objects if q.type == 'MESH' and len(q.data.vertices) > 1500][0]; me = o.data; mw = np.array(o.matrix_world); P = np.array([v.co[:] for v in me.vertices]) @ mw[:3, :3].T + mw[:3, 3]
    vg = {g.index: g.name for g in o.vertex_groups}; grp = {}
    for v in me.vertices:
        for e in v.groups: grp.setdefault(vg[e.group], []).append((v.index, e.weight))
    def push(n, dx, dy, dz):
        for i, w in grp.get('Bip01 ' + n, []): P[i] += np.array([dx, dy, dz]) * w
    for sd, sx in (('L', 1), ('R', -1)): push(sd + 'MouthCorner', sx * .0045, .001, .0065); push(sd + 'Cheek', sx * .001, -.002, .004); push(sd + 'EyeBlinkBottom', 0, 0, .0012); push(sd + 'Caninus', sx * .001, 0, .002); push(sd + 'OuterEyebrow', 0, 0, .002)
    me.calc_loop_triangles(); uvl = me.uv_layers[0].data; names = [m.name for m in me.materials]; F, UV = [], []
    hb = np.array([o2.matrix_world @ o2.data.bones['Bip01 Head'].head_local for o2 in bpy.data.objects if o2.type == 'ARMATURE'][0]); V = np.stack([-P[:, 0], P[:, 2] - hb[2], P[:, 1] - hb[1]], -1) * HS + HEAD; cx, cy = divmod(CELL[name], 4)[::-1]
    out = [];
    for t in me.loop_triangles:
        n = names[t.material_index]
        if n.endswith('body') or n.endswith('helmet'): continue
        if n.endswith('opacity') and name not in CARDS: continue
        q = [V[i] for i in t.vertices]
        if max(p[1] for p in q) < HEAD[1] - .075: continue
        uv = np.array([uvl[l].uv[:] for l in t.loops]); uv = np.clip(uv, .002, .998)
        if n.endswith('opacity'): uv = [((CARDS[name] + a) * 512 / AW, (1024 + (1 - b) * 512) / AH) for a, b in uv]
        else: uv = [((cx + a) * 512 / AW, ((cy + 1 - b) * 512) / AH) for a, b in uv]
        F.append(q); UV.append(uv)
    v = np.array(F).reshape(-1, 3); g = G(v, np.arange(len(v)).reshape(-1, 3), np.array(UV).reshape(-1, 2) - .5)
    if g.f.size and np.einsum('ij,ij->i', (v[::3] - HEAD - [0, .1, 0]), np.cross(v[1::3] - v[::3], v[2::3] - v[::3])).sum() < 0: g.f = g.f[:, ::-1]
    if brim is not None: # tuck under the hat
        c0 = HEAD + [0, .115 * 1, .012]; r = np.array([.083, .125, .102]); d = g.v - c0; k = np.linalg.norm(d / r, axis=1); m = sst(brim - .01, brim + .015, g.v[:, 1] - .35 * (g.v[:, 2] - HEAD[2]) * 0) ; tgt = np.where(k > 1, 1 / np.maximum(k, 1e-6), 1); g.v = c0 + d * (1 + (tgt - 1) * m)[:, None]
    return g
C0 = HEAD + [0, .128, .015]  # middle of the skull

def knit_hat(m, col, col2, pom, tint=0, tint2=0, y0=.035, white=0xffffff):
    """bobble hat: ribbed cuff and slouchy crown, real needlework comes from the knit layer"""
    n = 40; R = []; 
    for t in np.linspace(0, 1, 13): a = t * math.pi / 2; R.append((.103 * math.cos(a) ** .8 * (1 + .05 * math.sin(t * 9)), y0 + .03 + .115 * math.sin(a)))
    R[-1] = (.001, R[-1][1]); g = lathe(R, n); fold = lambda p: p * np.array([1, 1, 1.14]) + np.stack([p[:, 0] * 0, 0 * p[:, 0], .012 * np.clip(p[:, 1] - y0, 0, 1) / .1], -1); bump = lambda p: p * (1 + .012 * vnoise(p, 28, 3))[:, None]; tr = lambda q: q.map(bump).map(fold).at(*C0, -.12)
    m.add(tr(g), col, .9, 0, 'knit', 7, tint, group='d', ang=80, weights=headw); 
    cu = lathe([(.098, y0 - .012), (.108, y0 - .008), (.1115, y0 + .012), (.1115, y0 + .034), (.106, y0 + .046), (.099, y0 + .044)], 60); a = np.arctan2(cu.v[:, 0], cu.v[:, 2]); rr = 1 + .012 * np.sign(np.sin(a * 30)); cu.v[:, 0] *= rr; cu.v[:, 2] *= rr; m.add(tr(cu), col2, .92, 0, 'knit', 7, tint2, group='d', ang=30, weights=headw)
    if pom: fluff(m, C0 + [0, y0 + .165, .038], .04, pom, 520)
def fluff(m, c, r, col, n, w=.004, tint=0):
    rng = np.random.default_rng(5); d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(d, rng.normal(size=(n, 3))); s /= np.linalg.norm(s, axis=1, keepdims=True); V = np.zeros((n * 3, 3)); b = c + d * r * .35; V[0::3] = b - s * w; V[1::3] = b + s * w; V[2::3] = c + d * r * (.85 + .35 * rng.random((n, 1))); f = np.arange(n * 3).reshape(-1, 3); k = np.tile([[.72], [.72], [1.05]], (n, 1)) * np.ones(3)
    m.add(G(V, np.vstack([f, f[:, ::-1]])), col, .95, 0, 'flat', 1, tint, group='d', vcol=k, ang=5, lod=0, weights=headw, noao=True, keep=True); m.add(ball(r * .86, 12).at(*c), col, .95, 0, 'fur', 14, tint, group='d', weights=headw)
def fur_ring(m, path, r, col, n=700, closed=True, w=headw):
    rng = np.random.default_rng(8); path = np.asarray(path); t, nn, b = frames(path, closed); k = len(path); i = rng.integers(0, k - (not closed), n); a = rng.random(n) * TAU; d = np.cos(a)[:, None] * nn[i] + np.sin(a)[:, None] * b[i] + rng.normal(0, .35, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); fr = rng.random((n, 1)); p = path[i] * (1 - fr) + path[(i + 1) % k] * fr; s = np.cross(d, rng.normal(size=(n, 3))); s /= np.linalg.norm(s, axis=1, keepdims=True); V = np.zeros((n * 3, 3)); V[0::3] = p + d * r * .4 - s * .0045; V[1::3] = p + d * r * .4 + s * .0045; V[2::3] = p + d * r * (1.15 + .5 * rng.random((n, 1))); f = np.arange(n * 3).reshape(-1, 3)
    m.add(G(V, np.vstack([f, f[:, ::-1]])), col, .95, 0, 'flat', 1, group='d', vcol=np.tile([[.75], [.75], [1.05]], (n, 1)) * np.ones(3), ang=5, lod=0, weights=w, noao=True, keep=True); m.add(tube(path, r, 9, closed=closed), col, .95, 0, 'fur', 12, group='d', weights=w)
def scarf(m, col, tail=True, col2=None, r=.03, y=.0):
    a = np.linspace(0, TAU, 26, endpoint=False); p = np.stack([np.sin(a) * .088, .495 + y + .018 * np.cos(a * 2 + 1) - .018 * np.cos(a), .042 + np.cos(a) * .092], -1)
    for k, (dy, rr) in enumerate(((0, r), (.032, r * .86))): q = p + [0, dy, 0]; g = tube(q, rr, 12, closed=True); g.v = g.v + np.array([0, 1, 0]) * (.006 * vnoise(g.v, 22, k))[:, None]; m.add(g, col, .95, 0, 'knit', 7, group='d', weights=rigid(1), ang=80, vcol=stripes(col, col2) if col2 else None)
    if tail:
        pts = spline([(-.05, .50, .13), (-.075, .485, .175), (-.09, .41, .205), (-.10, .32, .215), (-.095, .24, .235)], 7); W = np.linspace(.075, .1, len(pts)); s = np.array([1, .1, .15]); g = []
        for j, x in enumerate(np.linspace(-.5, .5, 7)): g.append(pts + s * (x * W)[:, None] + np.array([0, 0, 1]) * (.008 * math.sin(j * 2.1) + .006 * np.sin(np.linspace(0, 9, len(pts)) + j))[:, None])
        A = np.array(g).transpose(1, 0, 2); q = np.array(quads(len(pts), 7)); th = np.array([0, 0, .007]); top = G((A + th).reshape(-1, 3), q); bot = G((A - th).reshape(-1, 3), q[:, ::-1]); w = lambda P: (np.tile([9, 1, 0, 0], (len(P), 1)), np.stack([sst(.50, .40, P[:, 1]), 1 - sst(.50, .40, P[:, 1]), 0 * P[:, 0], 0 * P[:, 0]], 1)); sg = top + bot; sg = sg if normals(top)[:, 0, 2].mean() > 0 else G(sg.v, sg.f[:, ::-1]); m.add(sg, col, .95, 0, 'knit', 7, group='d', weights=w, ang=70, vcol=stripes(col, col2, .035) if col2 else None)
        for i in range(12): b = A[-1, 0] + (A[-1, -1] - A[-1, 0]) * (i + .5) / 12; m.add(tube([b, b + [0, -.03, .004]], .0035, 4), col, .95, group='d', weights=rigid(9), lod=0)
def stripes(c, c2, w=.03): r = hexc(c2) / np.maximum(hexc(c), .02); return lambda P, N: np.where((((P[:, 0] * .3 + P[:, 1] + P[:, 2] * .4) / w) % 2 < 1)[:, None], 1, r)

def person(name, coat, trousers_col=0x23262d, glove_col=0x1c1c1f, glove_layer='leather', boot_col=0x231d1a):
    """common parts; coat = dict(kind, fat, layer, scale, rough, colour function)"""
    m = Model('d_' + name); c = dict(coat); P0 = c.pop('vcol', None); look = c.pop('look'); g, seam = drape(name, **c); g, seam = decimate(g, look.pop('tris', 6500), seam); P = g.v; vc = np.ones((len(P), 3)) * (1 - .22 * seam[:, None])
    if P0: vc = vc * P0(P)
    uv = np.stack([np.arctan2(P[:, 0], P[:, 2] - .03) * .17, P[:, 1]], -1); I, W = body_weights(P); bands = look.pop('bands', []); N = normals(g, 75); cen = P[g.f].mean(1); left = np.ones(len(g.f), bool)
    for fn, over in bands:
        k = fn(cen) & left; left &= ~k
        if k.any(): m.add(G(P, g.f[k]), weights=(I, W), vcol=vc, group='d', nrm=N[k], **{**look, **over})
    m.add(G(P, g.f[left]), weights=(I, W), vcol=vc, group='d', nrm=N[left], **look)
    t = decimate(trousers(), 1500); m.add(t, trousers_col, .85, 0, 'nylon', 9, group='d', weights=rigid(0), ang=75)
    for i, s in enumerate((-1, 1)):
        gl = decimate(glove(s), 1100); m.add(gl, glove_col, .7 if glove_layer == 'leather' else .92, 0, glove_layer, 12, group='d', weights=rigid(7 + i), ang=75); w = wrist(s); d = frame_hand(s) @ np.array([-.14, .99, 0]); m.add(tube([w - d * .012, w + d * .02], [.040, .043], 16), glove_col, .9, 0, 'knit', 9, group='d', weights=rigid(7 + i))
        b, so = boot(s); m.add(decimate(b, 420), boot_col, .6, 0, 'leather', 9, group='d', weights=rigid(0), ang=70); m.add(so, 0x111113, .8, 0, 'rubber', 5, group='d', weights=rigid(0))
    return m
def add_head(m, name, brim, col=0xffffff): m.add(head(name, brim), col, .62, 0, 'flat', 1, 7, group='d', weights=headw, ang=180, noao=False)
def zip_(m, col=0xb9bec2, z=-.0): 
    pass
NUM = dict(Fiete='17', Greta='4', Hummel='8', Jonna='23', Kalle='42', Merle='55', Ole='24', Möwe='7')
def nas(p):  # same bend as the front panel in kart.py
    x, y, z = p.T; t = np.clip((y - .24) / .42, 0, 1); p[:, 2] = z + .16 * t + 1.1 * x * x + .05 * t * t; p[:, 0] = x * (1 - .28 * t ** 2 + .1 * np.sin(t * 3.14)); return p
def number(m):
    n = NUM[m.name[2:]]; g = text(n, .19, 0, res=4); u = np.unique(g.v.round(5), axis=0); w = np.ptp(g.v[:, 0]); g = g.map(lambda p: p * [min(1, .175 / w), 1, 1]).at(0, 0, 0, 0, math.pi).at(0, .465, -.8165 - .0055).map(nas); m.add(G(g.v - [0, .255, .28], g.f), 0x14161a, .4, coat=.6, group='d', weights=rigid(0), noao=True, keep=True, lod=1, ang=80)
def finish(m):
    number(m)
    # weights given as functions are evaluated on the part's own points
    for p in m.parts:
        if callable(p['weights']): p['weights'] = p['weights'](p['g'].v)
    m.meta['rest'] = J['rest']; m.dump(dist=.16, rays=48, floor=.3)
TN = dict(tint=3, col=0xffffff)
def fan(n): return None
def band(lo, hi, w=.19, back=False): return lambda C: (C[:, 1] > lo) & (C[:, 1] < hi) & (np.abs(C[:, 0]) < w)
def armband(l0, l1):
    def f(C):
        r = np.zeros(len(C), bool)
        for s in (-1, 1):
            a, e, w = SH * [s, 1, 1], elbow(s), wrist(s); t1, d1 = seg(C, a, e); t2, d2 = seg(C, e, w); L_ = np.where(d1 < d2, t1 * UA, UA + t2 * FA); r |= (np.minimum(d1, d2) < .12) & (L_ > l0) & (L_ < l1) & (C[:, 0] * s > .15)
        return r
    return f
K = lambda **k: dict(group='d', weights=headw, **k)
GOLD = dict(rough=.25, metal=1)
def hat_captain(m):
    T = lambda g: g.at(*(C0 + [0, .012, 0]), .05); y = .034
    m.add(T(lathe([(.1, y), (.106, y + .002), (.108, y + .022), (.107, y + .045)], 40)).map(lambda p: p), 0x11141b, .85, 0, 'wool', 5, **K()); cr = lathe([(.106, y + .04), (.112, y + .048), (.140, y + .073), (.146, y + .082), (.143, y + .09), (.12, y + .1), (.06, y + .106), (0, y + .104)], 44)
    m.add(T(cr.map(lambda p: p * [1, 1, 1.04] + np.stack([0 * p[:, 0], .16 * np.clip(-p[:, 2], -.05, 1) * (p[:, 1] > y + .06) + .004 * vnoise(p, 30, 3) * (p[:, 1] > y + .06), -.012 * (p[:, 1] > y + .06)], -1))), 0xf3f2ec, .8, 0, 'wool', 6, ang=50, **K())
    m.add(T(ring(.1455, .0046, 44, 6).map(lambda p: p * [1, 1, 1.04] + np.stack([0 * p[:, 0], y + .081 + .16 * np.clip(-p[:, 2], -.05, 1), 0 * p[:, 0] - .012], -1))), 0x15233a, .7, **K())
    A = np.linspace(-1.12, 1.12, 22); R = [[(math.sin(a) * r_, y + .004 - (r_ - .104) * (.40 + .0 * a) - .012 * (1 - math.cos(a)) + h, -math.cos(a) * r_) for a in A] for r_, h in ((.104, 0), (.104 + .034, .001), (.104 + .062 , -.004), (.104 + .064, -.008), (.104 + .034, -.004), (.104, -.004))]; V = np.array(R)
    for i, a in enumerate(A): V[1:5, i] = V[0, i] + (V[1:5, i] - V[0, i]) * (.35 + .65 * math.cos(a / 1.12 * 1.35))
    V[..., 2] = V[..., 2] * 1.12 - .004; V[..., 1] += .004; m.add(outward(G(V.reshape(-1, 3), quads(6, 22))).at(*(C0 + [0, .012, 0]), .05), 0x0b0c0f, .12, coat=1, **K())
    m.add(T(tube([(math.sin(a) * .11, y + .012, -math.cos(a) * .112) for a in np.linspace(-1.25, 1.25, 20)], .0035, 6)), 0xd9a83c, layer='knit', scale=30, **GOLD, **K())
    m.add(T(ball(.017, 12, 1.1).at(0, y + .05, -.113)), 0xd9a83c, **GOLD, **K()); m.add(T(ring(.02, .003, 18, 6, 'z').at(0, y + .05, -.118)), 0x1c2c48, .6, **K())
    for s in (-1, 1): m.add(T(ball(.006, 8).at(s * .106, y + .012, -.03)), 0xd9a83c, lod=0, **GOLD, **K())
def hat_rain(m):
    p = [(.0, .150), (.05, .145), (.085, .12), (.103, .08), (.107, .045), (.112, .036), (.145, .015), (.19, -.012), (.192, -.016), (.145, .008), (.11, .028)][::-1]; g = lathe(p, 48); 
    def f(q): b = np.clip((np.hypot(q[:, 0], q[:, 2]) - .108) / .08, 0, 1); bk = np.clip(q[:, 2] / .19, -1, 1); q = q.copy(); q[:, 2] += b * np.where(bk > 0, .07 * bk, .02 * bk * -1); q[:, 1] -= b * (np.where(bk > 0, .055 * bk, -.035 * -bk)); q[:, 1] += .004 * np.sin(np.arctan2(q[:, 0], q[:, 2]) * 7) * b; return q * [1, 1, 1.08]
    m.add(outward(g).map(f).at(*C0, -.08), 0xffffff, .26, tint=3, coat=.75, ang=50, **K())
    for a in range(6): b = a / 6 * TAU; pts = [np.array([math.sin(b) * r_, h, math.cos(b) * r_]) for r_, h in ((.02, .1505), (.055, .1455), (.0875, .1205), (.1055, .08), (.109, .046))]; m.add(tube(spline(pts, 4), .0018, 5).map(f).at(*C0, -.08), 0xd89a10, .4, lod=0, **K())
    m.add(outward(tube([C0 + [-.103, .02, 0], C0 + [-.09, -.08, -.03], C0 + [0, -.135, -.075], C0 + [.09, -.08, -.03], C0 + [.103, .02, 0]], .004, 6)), 0x23262c, .7, lod=0, **K())
def hat_top(m):
    p = [(.104, .035), (.106, .04), (.102, .1), (.104, .19), (.112, .235), (.110, .241), (.06, .243), (0, .243)]; f = lambda q: q * [1, 1, 1.1] + (.0035 * vnoise(q, 20, 9))[:, None]; T = lambda g: g.map(f).at(*C0, -.1)
    m.add(T(lathe(p, 44)), 0x191a1f, .6, 0, 'wool', 6, ang=60, **K()); br = lathe([(.1, .028), (.13, .024), (.165, .032), (.174, .042), (.170, .047), (.160, .039), (.13, .033), (.1, .037)], 48); m.add(outward(br).map(lambda q: q + np.stack([0 * q[:, 0], .035 * (q[:, 0] / .17) ** 2 - .01 * (q[:, 2] / .17) ** 2, 0 * q[:, 0]], -1)).map(f).at(*C0, -.1), 0x191a1f, .6, 0, 'wool', 6, ang=60, **K())
    m.add(T(lathe([(.1055, .04), (.108, .042), (.106, .075), (.104, .077)], 44)), 0x9c1a18, .45, 0, 'nylon', 20, **K())
    c = C0 + [.108, .075, .04]
    for a in (.4, 1.6, 2.9): V = spline([(0, 0, 0), (.012, .02, .006), (0, .05, .0)], 4); lf = [(0, 0), (.012, .012), (.007, .02), (.014, .03), (.006, .04), (0, .055), (-.006, .04), (-.014, .03), (-.007, .02), (-.012, .012)]; m.add(prism(lf, .0015, 0).at(0, 0, 0, .3, math.pi / 2, 0).at(0, 0, 0, a - 1.6).at(*c), 0x1f5a2c, .3, coat=.6, **K(lod=0))
    for q in ((0, 0, 0), (.004, .01, .012), (.003, .012, -.006)): m.add(ball(.0075, 8).at(*(c + np.array(q) + [.006, 0, 0])), 0xc01a16, .2, coat=.8, **K(lod=0))
    s = snowcap([T(lathe(p, 30))], .009, .02, .7, seed=5); s and m.add(s, **{**SNOW, 'scale': 6}, **K(lod=1))
def hat_helmet(m):
    f = lambda q: q * [1, 1, 1.12]; T = lambda g: g.map(f).at(*C0, -.06); p = [(.121, .03), (.124, .034), (.122, .07), (.108, .115), (.075, .148), (.035, .162), (0, .165)]; m.add(T(lathe(p, 40)), 0xf0b81a, .28, coat=.6, **K())
    for x in (-.03, 0, .03): a = np.linspace(-1.15, 1.15, 16); m.add(T(tube([(x, .058 + .111 * math.cos(q) - abs(x) * .25, .112 * math.sin(q)) for q in a], .0075 if x == 0 else .005, 7)), 0xf0b81a, .28, coat=.6, **K())
    m.add(outward(lathe([(.118, .027), (.137, .024), (.139, .028), (.124, .036)], 40)).map(lambda q: q + np.stack([0 * q[:, 0], -.02 * np.clip(-q[:, 2] / .13, 0, 1), -.035 * np.clip(-q[:, 2] / .13, 0, 1) ** 2], -1)).map(f).at(*C0, -.06), 0xf0b81a, .28, coat=.6, **K())
    m.add(T(box(.052, .036, .03, .008, 2, True).at(0, .083, -.125, .15)), 0x1a1c20, .5, layer='plastic', scale=9, **K()); m.add(T(lathe([(0, 0), (.016, -.001), (.017, .003), (0, .004)], 18, 'z').at(0, .083, -.143, .15)), 0xffffff, .1, glow=8, **K()); m.add(T(ring(.0175, .0035, 18, 6, 'z').at(0, .083, -.142, .15)), 0xb0b5ba, .2, 1, **K()); m.add(T(ring(.1235, .0065, 40, 6).at(0, .066, 0)), 0x1c1e22, .8, layer='nylon', scale=20, **K())
    for s in (-1, 1): m.add(T(cyl(.036, .04, 24, .01, 'x').at(s * .122 - .02, -.022, .012)), 0xb8231c, .35, coat=.5, **K()); m.add(T(cyl(.034, .024, 20, .009, 'x').at(s * .104 - .012, -.022, .012)), 0x16171a, .9, layer='leather', scale=20, **K()); m.add(T(tube([(s * .13, -.02, .012), (s * .135, .02, .01), (s * .126, .05, .0)], .005, 6)), 0x9aa0a5, .3, 1, **K())
    m.add(tube(spline([C0 + [-.112, .0, -.02], C0 + [-.1, -.09, -.045], C0 + [0, -.148, -.08], C0 + [.1, -.09, -.045], C0 + [.112, 0, -.02]], 4), .0045, 6), 0x1c1e22, .8, lod=0, **K())
def hat_santa(m):
    path = spline([(0, .02, .0), (0, .075, .008), (.014, .118, .036), (.05, .128, .080), (.092, .088, .115), (.118, .015, .125)], 7); n = len(path); r = np.interp(np.linspace(0, 1, n), [0, .15, .4, .7, 1], [.108, .108, .082, .045, .016]); g = tube(path, r, 30); g.v = g.v + (.007 * np.sin(g.v[:, 1] * 95 + 3 * vnoise(g.v, 18, 2)) * np.clip((g.v[:, 1] - .05) / .05, 0, 1))[:, None] * np.array([.6, .3, 1]); m.add(g.at(*C0, -.06), 0xb3161a, .9, 0, 'wool', 5, ang=80, **K())
    a = np.linspace(0, TAU, 30, endpoint=False); fur_ring(m, C0 + np.stack([np.sin(a) * .106, .034 + .010 * np.cos(a), .004 + np.cos(a) * .118], -1), .025, 0xf6f4ef, 1000); e = path[-1] + C0 + [0, -.02, .012]; fluff(m, e, .036, 0xf6f4ef, 420)
def buttons(m, xs, ys, col=0xd9a83c, r=.0085, off=.012):
    P = [p['g'].v for p in m.parts[:3]]; P = np.vstack(P)
    for x in xs:
        for y in ys: k = P[(np.abs(P[:, 0] - x) < .02) & (np.abs(P[:, 1] - y) < .02)]; 
            # nearest front point
        # placed below
def front(m, x, y): P = np.vstack([p['g'].v for p in m.parts[:4]]); k = P[(np.abs(P[:, 0] - x) < .018) & (np.abs(P[:, 1] - y) < .018)]; return k[:, 2].min()
def studs(m, xs, ys, col, r=.009, **k):
    for x in xs:
        for y in ys: m.add(lathe([(0, r * .5), (r * .8, r * .4), (r, 0), (r * .9, -r * .3)][::-1], 12, 'z').t(np.diag([1, 1, -1, 1.])).at(x, y, front(m, x, y) - .001), col, group='d', weights=rigid(1), lod=0, **k)
def placket(m, col, w=.012, ys=(.0, .52), **k):
    y = np.linspace(*ys, 24); m.add(tube([(0, q, front(m, 0, q) - .002) for q in y], w, 6, sect=[(.35, 1), (.35, -1), (-.35, -1), (-.35, 1)]), col, group='d', weights=lambda P: body_weights(P), **k)
def collar(m, col, h=.075, r=.098, layer='wool', open_=.55, **k):
    a = np.linspace(open_, TAU - open_, 34); R = []
    for rr, y in ((r * .9, 0), (r * .98, h * .5), (r * 1.1, h), (r * 1.16, h * .97), (r * 1.1, h * .5), (r * 1.02, 0)): R.append(np.stack([-np.sin(a) * rr, .475 + y + .012 * np.cos(a) - .015 * (np.cos(a) > .4) * 0, .045 - np.cos(a) * rr * 1.02], -1))
    g = G(np.array(R).reshape(-1, 3), quads(6, 34)); m.add(outward(g), col, group='d', layer=layer, scale=5, weights=rigid(1), ang=60, **k)
def cuffs(m, col, l0, w=.008, r=.056, n=1, **k):
    for i, s in enumerate((-1, 1)):
        e, w_ = elbow(s), wrist(s); d = (w_ - e) / np.linalg.norm(w_ - e)
        for j in range(n): c = e + d * (l0 + j * .02); m.add(tube([c - d * w / 2, c + d * w / 2], r, 20), col, group='d', weights=rigid(5 + i), **k)

def fiete():
    m = person('Fiete', dict(kind='coat', fat=.013, collar=.53, look=dict(rough=.92, layer='wool', scale=5, tint=3, col=0xffffff)), 0x1c2029, 0x4a2d1a, boot_col=0x15110f); add_head(m, 'Fiete', HEAD[1] + .15); collar(m, 0xffffff, .085, .1, tint=3, rough=.92); studs(m, (-.065, .065), (.02, .10, .18, .26, .34), 0xd9a83c, **GOLD); cuffs(m, 0xd9a83c, FA - .075, .009, .0575, 3, **GOLD, layer='knit', scale=30); hat_captain(m)
    a = np.linspace(0, TAU, 26, endpoint=False)
    for y, r in ((.5, .03), (.53, .028)): m.add(tube(np.stack([np.sin(a) * .072, y - .012 * np.cos(a), .035 + np.cos(a) * .078], -1), r, 10, closed=True), 0xe6dfcf, .95, 0, 'knit', 7, group='d', weights=rigid(1))
    b = np.stack([np.linspace(-.12, .12, 14), np.full(14, .1), np.interp(np.abs(np.linspace(-.12, .12, 14)), [0, .12], [.152, .132])], -1); m.add(tube(b, .022, 8, sect=[(1, .22), (1, -.22), (-1, -.22), (-1, .22)]), 0xffffff, .92, 0, 'wool', 5, 3, group='d', weights=rigid(1)); finish(m)
def greta():
    m = person('Greta', dict(kind='coat', fat=.018, hood=True, collar=.55, look=dict(rough=.3, layer='flat', coat=.7, tint=3, col=0xffffff)), 0x2b3a52, 0x7a4a22, boot_col=0xd8a016); add_head(m, 'Greta', HEAD[1] + .14); placket(m, 0xe0a012, .016, rough=.3, coat=.7); studs(m, (0,), (.03, .13, .23, .33), 0xd8dadd, rough=.2, metal=1); hat_rain(m); scarf(m, 0x1d2f52, True, 0xf0eee6); finish(m)
def hummel():
    m = person('Hummel', dict(kind='coat', fat=.016, collar=.53, look=dict(rough=.95, layer='wool', scale=4.5, tint=3, col=0xffffff)), 0x2a2723, 0x2a211b, boot_col=0x120f0d); add_head(m, 'Hummel', HEAD[1] + .165)
    # shoulder cape
    a = np.linspace(.35, TAU - .35, 60); R = []
    for t in np.linspace(0, 1, 12):
        w, d, y = np.interp(t, [0, .35, .7, 1], [.105, .235, .285, .30]), np.interp(t, [0, .35, .7, 1], [.1, .15, .175, .185]), np.interp(t, [0, .3, .7, 1], [.505, .435, .33, .245]); fo = .016 * t * t * np.sin(a * 13 + 2 * np.sin(a * 2)); R.append(np.stack([-np.sin(a) * (w + fo), np.full(60, y) + .01 * np.sin(a * 5) * t, .05 - np.cos(a) * (d + fo)], -1))
    R = np.array(R); q = np.array(quads(12, 60)); I = lambda P: (np.tile([1, 3, 4, 0], (len(P), 1)), np.stack([1 - .75 * sst(.13, .25, np.abs(P[:, 0])), .75 * sst(.13, .25, -P[:, 0]), .75 * sst(.13, .25, P[:, 0]), 0 * P[:, 0]], 1)); g = G(R.reshape(-1, 3), q); g = g if (normals(g)[:, 0] * (g.v[g.f[:, 0]] - [0, .3, .05])).sum() > 0 else G(g.v, g.f[:, ::-1]); m.add(g + G(g.v - normals_v(g) * .006, g.f[:, ::-1]), 0xe8dcd0, .95, 0, 'wool', 4.5, 3, group='d', weights=I, ang=80)
    m.add(tube(R[-1], .005, 6), 0xffffff, .95, 0, 'wool', 5, 3, group='d', weights=I); collar(m, 0x6a5a4a, .07, .102, rough=.95); studs(m, (0,), (.02, .1, .18), 0x3a2a1a, rough=.4); scarf(m, 0x2f6a3e, True, 0xd8c9a0); hat_top(m)
    fluffy(m, 0xb9b2a8); finish(m)
def fluffy(m, col): # side whiskers
    rng = np.random.default_rng(2)
    for s in (-1, 1):
        n = 260; b = HEAD + np.stack([s * (.080 + .006 * rng.random(n)), .125 - .105 * rng.random(n), -.012 - .035 * rng.random(n)], -1); d = np.stack([s * (.4 + .5 * rng.random(n)), -1 + .3 * rng.random(n), -.3 + .5 * rng.random(n)], -1); d /= np.linalg.norm(d, axis=1, keepdims=True); V = np.zeros((n * 3, 3)); V[0::3] = b - [0, 0, .003]; V[1::3] = b + [0, 0, .003]; V[2::3] = b + d * .034; f = np.arange(n * 3).reshape(-1, 3); m.add(G(V, np.vstack([f, f[:, ::-1]])), col, .8, group='d', weights=headw, lod=0, keep=True, noao=True, ang=5)
def normals_v(g): n = normals(g, 180); N = np.zeros_like(g.v); np.add.at(N, g.f.ravel(), n.reshape(-1, 3)); return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
def jonna():
    m = person('Jonna', dict(kind='puffer', fat=.012, quilt=.066, collar=.585, look=dict(rough=.42, layer='nylon', scale=9, bands=[(band(.264, .33), dict(tint=2))], **TN)), 0x2a3140, 0xe8e6e0, 'knit', boot_col=0x6b4a30); add_head(m, 'Jonna', HEAD[1] + .15); knit_hat(m, 0xffffff, 0xffffff, 0xf5f5f2, 3, 2); scarf(m, 0xc22a24); placket(m, 0xc9ced3, .005, rough=.3, metal=1); finish(m)
def kalle():
    rf = dict(tint=0, col=0xd4d9dc, rough=.22, metal=.6, layer='nylon'); m = person('Kalle', dict(kind='puffer', fat=.012, quilt=.11, collar=.56, look=dict(rough=.7, layer='nylon', scale=9, bands=[(band(.05, .10), rf), (band(.19, .24), rf), (armband(.10, .15), rf), (armband(.33, .38), rf)], **TN)), 0x26334a, 0xb98a3a, 'leather', boot_col=0x8a5a2a); add_head(m, 'Kalle', None); collar(m, 0x20262e, .07, .1, 'fur', rough=.95); placket(m, 0x1c1e22, .008, rough=.4); hat_helmet(m); scarf(m, 0x26406e, False); finish(m)
def merle():
    m = person('Merle', dict(kind='puffer', fat=.012, quilt=.05, hood=True, collar=.56, look=dict(rough=.3, layer='nylon', scale=9, coat=.3, **TN)), 0x35506e, 0xffd15a, 'knit', boot_col=0xc8a070); add_head(m, 'Merle', HEAD[1] + .15); knit_hat(m, 0xffffff, 0xffffff, 0xffe9a8, 2, 3); a = np.linspace(-1.9, 1.9, 30); fur_ring(m, np.stack([np.sin(a) * .135, .515 - .04 * np.cos(a), .10 + np.cos(a) * .125], -1), .022, 0xd9c6a8, 900, False, rigid(1)); placket(m, 0xe8c24a, .005, rough=.3, metal=1); scarf(m, 0xf0c33c, False); finish(m)
def ole():
    m = person('Ole', dict(kind='coat', fat=.022, hood=True, collar=.55, look=dict(rough=.75, layer='nylon', scale=7, tint=3, col=0xffffff)), 0x4a3a28, 0x5a3a1e, boot_col=0x3a2616); add_head(m, 'Ole', HEAD[1] + .15); a = np.linspace(-2.1, 2.1, 34); fur_ring(m, np.stack([np.sin(a) * .15, .515 - .045 * np.cos(a), .09 + np.cos(a) * .135], -1), .03, 0xe8dcc4, 1300, False, rigid(1)); placket(m, 0x24552c, .018, rough=.75, layer='nylon', scale=7); studs(m, (-.03,), (.05, .15, .25, .35), 0x8a5a2a, rough=.5); scarf(m, 0xb3201c, False, 0xefe9dd); hat_santa(m); beard(m, 0xd8d4cc); finish(m)
def beard(m, col, n=900):
    rng = np.random.default_rng(4); a = rng.uniform(-1.25, 1.25, n); h = rng.random(n); b = HEAD + np.stack([np.sin(a) * .074, .062 - .062 * h - .02 * np.cos(a), -.035 - np.cos(a) * (.078 - .02 * h)], -1); d = np.stack([np.sin(a) * .35, -1 + 0 * a, -np.cos(a) * .45], -1) + rng.normal(0, .18, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(d, np.stack([np.sin(a), 0 * a, -np.cos(a)], -1)); s /= np.linalg.norm(s, axis=1, keepdims=True); V = np.zeros((n * 3, 3)); l = .03 + .03 * np.cos(a)[:, None] * h[:, None]; V[0::3] = b - s * .0045; V[1::3] = b + s * .0045; V[2::3] = b + d * l; f = np.arange(n * 3).reshape(-1, 3); m.add(G(V, np.vstack([f, f[:, ::-1]])), col, .85, group='d', weights=headw, lod=0, keep=True, noao=True, ang=5, vcol=np.repeat(.7 + .4 * rng.random((n, 1)), 3, 0) * np.ones(3))

def feather(L_, W, curl=.12, n=5):
    t = np.linspace(0, 1, n + 1); w = W * np.interp(t, [0, .25, .7, .92, 1], [.3, .85, 1, .62, .1]); P = []
    for a, b in zip(t, w): z = -curl * L_ * a * a; P += [(-b / 2, a * L_, z - .06 * W), (0, a * L_, z + .06 * W), (b / 2, a * L_, z - .06 * W)]
    return G(P, quads(n + 1, 3)[:0] + [tuple(q) for q in np.array(quads(n + 1, 3))[:, ::-1]])
def gull():
    m = Model('d_Möwe'); reset
    hd = HEAD + [0, .075, -.005]; body = [shell([(-.09, 0, .01, .22, .2, 2), (-.03, 0, .01, .36, .31, 2.1), (.1, 0, -.01, .41, .37, 2.1), (.24, 0, .0, .39, .34, 2.1), (.36, 0, .035, .29, .26, 2), (.46, 0, .035, .2, .2, 2), (.56, 0, .015, .175, .185, 2), (.62, 0, .01, .15, .17, 2)], n=36, res=4).t(np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]])), ball(.108, 24, 1.0).map(lambda p: p * [.92, 1, 1.12]).at(*hd)]
    g = remesh(body, .009, 10); g.v += (normals_v(g) * (.005 * np.abs(np.sin(g.v[:, 1] * 70 + 4 * vnoise(g.v, 16, 2))) + .004 * fbm(g.v, 30, 2))[:, None]) * (g.v[:, 1:2] < .5); g = decimate(g, 3800); I = lambda P: (np.tile([1, 2, 0, 0], (len(P), 1)), np.stack([1 - sst(.42, .56, P[:, 1]) - sst(.05, -.05, P[:, 1]), sst(.42, .56, P[:, 1]), sst(.05, -.05, P[:, 1]), 0 * P[:, 0]], 1)); m.add(g, 0xf4f6f7, .85, 0, 'fur', 9, group='d', weights=I, ang=80)
    hw = rigid(2); up = lambda t: G(t.v, t.f)
    bk = [(-.0, 0, 0, .062, .066, 2.2), (-.05, 0, .001, .05, .056, 2.2), (-.10, 0, .0, .04, .05, 2.2), (-.145, 0, -.004, .03, .042, 2), (-.17, 0, -.016, .018, .03, 2), (-.18, 0, -.034, .008, .012, 2)][::-1]; b0 = hd + [0, -.012, -.09]; m.add(shell(bk, n=18, res=4).at(*b0), 0xf0b020, .3, coat=.5, group='d', weights=hw); m.add(ball(.013, 10).map(lambda p: p * [1.5, 1, 1.4]).at(*(b0 + [0, -.026, -.13])), 0xc8281c, .35, group='d', weights=hw); 
    for s in (-1, 1): m.add(tube([b0 + [s * .031, -.012, 0], b0 + [s * .026, -.012, -.06], b0 + [s * .018, -.014, -.12]], .0016, 5), 0x7a4a10, .5, group='d', weights=hw, lod=0); m.add(ball(.0045, 8).map(lambda p: p * [.5, .6, 2]).at(*(b0 + [s * .022, .008, -.075])), 0x5a3408, .6, group='d', weights=hw, lod=0)
    for s in (-1, 1):
        c = hd + [s * .078, .024, -.062]; n = np.array([s * .86, .12, -.5]); n /= np.linalg.norm(n)
        for r, o, col, ro in ((.021, -.004, 0xd84a20, .5), (.0185, .000, 0xf0d870, .08), (.0095, .012, 0x050505, .05)): m.add(ball(r, 14).at(*(c + n * o)), col, ro, coat=1 if ro < .1 else 0, group='d', weights=hw)
        br = hd + [s * .078, .05, -.062]; m.add(tube([br + [s * .012, -.004, .03], br + [s * .014, .0, 0], br + [s * .002, -.012, -.03]], .009, 8), 0xf4f6f7, .85, 0, 'fur', 9, group='d', weights=hw)
    # wings as arms: a padded core with three rows of feathers and dark primaries closing on the rim
    rng = np.random.default_rng(1)
    for i, s in enumerate((-1, 1)):
        a, e, w = SH * [s, 1, 1] + [0, -.01, 0], elbow(s) + np.array([s * .03, -.01, 0]), GRIP[s] + frame_hand(s) @ np.array([0, .03, 0]); p = np.vstack([[a + [-s * .07, .0, .0]], bend([a, e, w], .1, 9)]); L_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); L_ /= L_[-1]; core = tube(p, np.interp(L_, [0, .2, .6, 1], [.09, .085, .06, .028]), 16); m.add(core, 0xaab4bd, .85, 0, 'fur', 9, group='d', weights=body_weights, ang=80)
        t, nn, bb = frames(p); out = np.array([s * 1., .25, .2]); 
        for row, (off, fl, fw, n, col) in enumerate(((.7, .11, .045, 11, 0xa9b3bc), (.35, .15, .05, 11, 0x9fabb5), (0., .20, .052, 11, 0x97a3ad))):
            for k in range(n):
                q = .12 + .80 * k / (n - 1); c = np.array([np.interp(q, L_, p[:, j]) for j in range(3)]); d = np.array([np.interp(q, L_, t[:, j]) for j in range(3)]); d /= np.linalg.norm(d); o = out - d * out.dot(d); o /= np.linalg.norm(o); dn = np.array([0, -1, .35]) - d * np.array([0, -1, .35]).dot(d); dn /= np.linalg.norm(dn); r = np.interp(q, [0, .6, 1], [.088, .062, .03]); y = dn * .95 + d * (.35 + .5 * q); y /= np.linalg.norm(y); z = o - y * o.dot(y); z /= np.linalg.norm(z); x = np.cross(y, z); tip = q > .68 and row == 2; cc = 0x23262b if tip else col; f = feather(fl * (1.1 if tip else 1) * (.9 + .2 * rng.random()), fw); f = f + G(f.v - [0, 0, .002], f.f[:, ::-1]); M_ = np.eye(4); M_[:3, 0], M_[:3, 1], M_[:3, 2] = x, y, z; M_[:3, 3] = c + o * (r * (1.0 - .1 * row)) - dn * r * (off - .15); b = (3 + i) if q < .5 else 5 + i; m.add(f.t(M_), cc, .8, group='d', weights=rigid(b), ang=50, vcol=lambda P, N: .85 + .15 * np.ones((len(P), 1)))
        # finger feathers round the rim
        F = frame_hand(s)
        for j in range(4): x = .036 - j * .024; aa = np.linspace(-.6, 3.6, 9); m.add(tube([GRIP[s] + F @ np.array([x + .004 * k, .004 + math.cos(q) * .024, s * -math.sin(q) * -.024]) for k, q in enumerate(aa)], np.linspace(.012, .006, 9), 7), 0x2a2d32 if j != 3 else 0xf2f4f5, .75, 0, 'fur', 9, group='d', weights=rigid(7 + i))
        ank = np.array([s * .185, -.035, -.70]); lg = spline([(s * .1, .0, -.08), (s * .16, .08, -.33), ank], 6); m.add(tube(lg, np.linspace(.03, .017, len(lg)), 10), 0xe58a5a, .55, 0, 'leather', 14, group='d', weights=rigid(0)); m.add(tube(lg[:5], np.linspace(.1, .045, 5), 14), 0xf4f6f7, .85, 0, 'fur', 9, group='d', weights=rigid(0))
        ft = []
        for x in (-.55, 0, .55): d = np.array([math.sin(x), 0, -math.cos(x)]); ft.append(tube([(0, 0, 0), d * .07 + [0, .008, 0], d * .135], [.016, .012, .007], 8))
        A = [np.array([math.sin(x), 0, -math.cos(x)]) * (.125 if abs(x) in (.55, 0) else .105) for x in np.linspace(-.55, .55, 9)]; web = outward(loft([[np.array([0, .004, .0]) + q * k for q in A] for k in (.05, .5, 1)], False)); T = lambda g: g.at(0, 0, 0, .95, -s * .1).at(*ank); m.add(T(join(ft)), 0xe58a5a, .5, 0, 'leather', 14, group='d', weights=rigid(0)); V = np.array([[0, .003, 0]] + A); fw = [(0, k, k + 1) for k in range(1, 9)]; m.add(T(G(V, fw + [q[::-1] for q in fw])), 0xe0855a, .5, 0, 'leather', 14, group='d', weights=rigid(0))
    # tail
    for k in range(5): f = feather(.17, .06); f = f + G(f.v - [0, 0, .003], f.f[:, ::-1]); m.add(f.at(0, 0, 0, -math.pi / 2 - .5, math.pi, (k - 2) * .16).at(0, .03, .12), 0xf0f2f4, .85, group='d', weights=rigid(0))
    scarf(m, 0xe0701c, True, 0xf6efe2, r=.026, y=-.05); finish(m)
if __name__ == '__main__':
    for n in sys.argv[1:] or ['fiete', 'greta', 'hummel', 'jonna', 'kalle', 'merle', 'ole', 'gull']: globals()[n]()
