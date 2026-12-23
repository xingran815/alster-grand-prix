"""Parked cars, police car, taxi, fire engine, snow plough and the parade truck. Long axis z, front at -z, wheels on y = 0."""
import sys; sys.path.insert(0, '/home/user/pw/py')
from street import *
PAINT = dict(col=0xffffff, tint=1, rough=.3, coat=1, ang=32); GLASS = dict(col=0x0c1115, rough=.06, coat=1, ang=50, noao=True, keep=False); GAP = dict(col=0x08090a, rough=.7, noao=True); BLK = dict(col=0x15171a, rough=.5, layer='plastic', scale=4)

def boolean(g, cuts):
    """g minus the cutters, exact solver"""
    def ob(q, n): q = weld(q); me = bpy.data.meshes.new(n); me.from_pydata(q.v.tolist(), [], q.f.tolist()); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); return o
    a = ob(g, 'a'); os_ = [a]
    for c in cuts: o = ob(c, 'c'); os_.append(o); md = a.modifiers.new('b', 'BOOLEAN'); md.object = o; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'
    me = a.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); r = G([v.co[:] for v in me.vertices], [t.vertices[:] for t in me.loop_triangles])
    for o in os_: bpy.data.objects.remove(o)
    return r
class Skin:
    """projects flat outlines on a body along an axis, so glass, gaps and lamps hug the panels"""
    def __init__(s, g): s.t = BVHTree.FromPolygons(g.v.tolist(), g.f.tolist())
    def hit(s, a, b, ax):
        o, d = {'r': ((3, b, a), (-1, 0, 0)), 'l': ((-3, b, a), (1, 0, 0)), 'f': ((a, b, -9), (0, 0, 1)), 'b': ((a, b, 9), (0, 0, -1)), 't': ((a, 9, b), (0, -1, 0))}[ax]; h = s.t.ray_cast(Vector(o), Vector(d)); return (np.array(h[0]), np.array(h[1])) if h[0] is not None else (None, None)
    def pt(s, a, b, ax, off):
        off = off + .004 if off else 0; p, n = s.hit(a, b, ax); n = n if n @ {'r': [1, 0, 0], 'l': [-1, 0, 0], 'f': [0, 0, -1], 'b': [0, 0, 1], 't': [0, 1, 0]}[ax] > 0 else -n; return p + n * off
    def quad(s, c, ax, off=.003, nu=8, nv=5, r=.0):
        """c: four corners (a, b) in order; bilinear grid with optionally rounded corners"""
        c = np.asarray(c, float); P = []
        for i in range(nu):
            for j in range(nv):
                u, v = i / (nu - 1), j / (nv - 1)
                if r: e = lambda k: k; uu, vv = u * 2 - 1, v * 2 - 1; m = (abs(uu) ** 7 + abs(vv) ** 7) ** (1 / 7) if max(abs(uu), abs(vv)) > 0 else 1; m2 = max(abs(uu), abs(vv)); k_ = m2 / m if m else 1; u, v = (uu * k_ + 1) / 2, (vv * k_ + 1) / 2
                q = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[3] * (1 - u) + c[2] * u) * v
                try: P.append(s.pt(q[0], q[1], ax, off))
                except Exception: P.append(np.array([np.nan] * 3))
        P = np.array(P); f = np.array(quads(nu, nv)); f = f[~np.isnan(P[f]).any((1, 2))]; P = np.nan_to_num(P); g = G(P, f); e = P[f]; n = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]).sum(0); w = {'r': [1, 0, 0], 'l': [-1, 0, 0], 'f': [0, 0, -1], 'b': [0, 0, 1], 't': [0, 1, 0]}[ax]; return g if n @ w > 0 else G(P, f[:, ::-1])
    def line(s, pts, ax, w=.006, off=.0012, n=6):
        """thin ribbon along a polyline"""
        q = np.asarray(pts, float); o = [];
        for a, b in zip(q, q[1:]):
            d = b - a; L_ = np.linalg.norm(d); k = np.array([-d[1], d[0]]) / L_ * w / 2; o.append(s.quad([a - k, b - k, b + k, a + k], ax, off, max(2, int(L_ / .12) + 1), 2))
        return join(o)
    def wrap(s, g, ax, off=.004):
        """lays flat letters (xy plane, facing +z, already placed in a, b) on the body"""
        return G(np.array([s.pt(p[0], p[1], ax, off) for p in g.v]), g.f)
def wheel(m, x, z, r=.33, w=.21, spokes=5, col=0xb9bec4, lod=2, truck=False):
    s = 1 if x > 0 else -1; T = lambda g: (g if s > 0 else g.t(np.diag([-1., 1, 1, 1]))).at(x, r, z)
    m.add(T(lathe([(r * .66, -w / 2), (r * .93, -w / 2), (r, -w * .36), (r, w * .36), (r * .95, w * .48), (r * .8, w / 2), (r * .68, w * .47), (r * .66, w * .38)][::1], 32, 'x').map(lambda p: p * [1, 1, 1])), **{**RUB, 'lod': lod}); m.add(T(cyl(r * .66, .02, 24, .001, 'x').at(w * .1)), 0x1b1d20, .6, .3, lod=lod)
    if truck: m.add(T(lathe([(r * .66, w * .4), (r * .6, w * .32), (r * .56, 0), (r * .3, .02), (r * .26, w * .3), (r * .2, w * .42), (0, w * .44)][::-1], 24, 'x')), col, .5, .4, lod=lod); [m.add(T(cyl(.018, .03, 6, .002, 'x').at(w * .02, math.cos(a) * r * .42, math.sin(a) * r * .42)), 0x8a8e92, .4, .8, lod=0) for a in np.arange(10) / 10 * TAU]; return
    m.add(T(lathe([(r * .67, w * .46), (r * .64, w * .47), (r * .60, w * .3), (r * .60, w * .1)][::-1], 28, 'x')), col, .3, .85, coat=.4, lod=lod); m.add(T(cyl(r * .17, .05, 14, .01, 'x').at(w * .24)), col, .3, .85, lod=1)
    for i in range(spokes):
        a = i / spokes * TAU
        for k in (-.16, .16): m.add(T(tube([(w * .32, math.cos(a) * r * .1, math.sin(a) * r * .1), (w * .36, math.cos(a + k * .6) * r * .4, math.sin(a + k * .6) * r * .4), (w * .40, math.cos(a + k) * r * .64, math.sin(a + k) * r * .64)], [.026, .018, .017], 5)), col, .3, .85, coat=.4, lod=1)
def smooth(z, v, x): from scipy.interpolate import PchipInterpolator; return PchipInterpolator(z, v)(x)
CARS = dict(
 hatch=dict(L=4.1, W=.89, top=[(-2.05, .70), (-1.92, .78), (-1.6, .87), (-1.02, .97), (-.18, 1.42), (.35, 1.465), (1.2, 1.42), (1.72, 1.31), (1.93, 1.02), (2.05, .86)], wz=(-1.26, 1.24), ws=(-.98, -.2), rs=(1.70, 1.96), win=[[(-.80, .985), (.10, .99), (.10, 1.33), (-.27, 1.33)], [(.17, .99), (.98, 1.01), (.98, 1.31), (.17, 1.33)], [(1.05, 1.03), (1.46, 1.10), (1.38, 1.27), (1.05, 1.305)]], doors=(-.88, .135, 1.02)),
 sedan=dict(L=4.5, W=.91, top=[(-2.25, .68), (-2.12, .76), (-1.75, .85), (-1.05, .95), (-.22, 1.38), (.3, 1.425), (.85, 1.38), (1.58, 1.06), (2.1, 1.02), (2.25, .92)], wz=(-1.40, 1.36), ws=(-1.0, -.24), rs=(.93, 1.52), win=[[(-.82, .965), (.14, .97), (.14, 1.30), (-.28, 1.30)], [(.21, .97), (.95, .985), (.86, 1.24), (.21, 1.30)]], doors=(-.92, .175, 1.06)),
 estate=dict(L=4.55, W=.92, top=[(-2.27, .74), (-2.14, .82), (-1.8, .92), (-1.12, 1.01), (-.32, 1.47), (.3, 1.52), (1.5, 1.475), (1.98, 1.35), (2.17, 1.05), (2.27, .9)], wz=(-1.40, 1.36), ws=(-1.08, -.34), rs=(1.97, 2.2), win=[[(-.92, 1.02), (.08, 1.025), (.08, 1.385), (-.38, 1.385)], [(.15, 1.025), (.98, 1.035), (.98, 1.375), (.15, 1.385)], [(1.05, 1.04), (1.78, 1.09), (1.66, 1.31), (1.05, 1.37)]], doors=(-1.0, .115, 1.05)))
def carbody(c):
    L_, W0 = c['L'], c['W']; h = L_ / 2; tz, ty = np.array(c['top']).T; roof = ty.max(); e = 1 - np.cos(np.linspace(0, math.pi / 2, 9)); zs = np.concatenate([-h + .30 * e[:-1], np.linspace(-h + .30, h - .22, 58), h - .22 * e[:-1][::-1]]); R = []
    for z in zs:
        T = float(smooth(tz, ty, z)); q = 1 - max(0, (abs(z) - (h - (.30 if z < 0 else .22))) / (.30 if z < 0 else .22)) ** 2; q = math.sqrt(max(q, 0)); W = W0 * (1 - .10 * (abs(z) / h) ** (3 if z < 0 else 5)) * (.80 + .20 * q); b = .19 + .10 * (1 - q) + .06 * max(0, z / h) ** 4; T = T - .05 * (1 - q); bt = .90 + .035 * z; B = min(bt, T - .045); g = np.clip((T - bt) / (roof - bt), 0, 1); g = g ** .8
        k = [(0, b), (W * .80, b), (W * .955, b + .03), (W * .972, b + .13), (W * .985, .44), (W, .60), (W * .992, (.60 + B) / 2 + .02), (W * .965, B - .012), (W * (.945 - .012 * g), B + .012), (W * (.90 - .055 * g), B + (T - B) * (.42 if g > .1 else .5)), (W * (.83 - .09 * g), T - .022 - .042 * g), (W * (.72 - .06 * g), T - .010 - .010 * g), (W * .40, T - .002), (0, T)]
        P = spline([(x, y, 0) for x, y in k], 4)[:, :2]; P = np.vstack([P, (P * [-1, 1])[::-1][1:-1]]); R.append(np.stack([P[:, 0], P[:, 1], np.full(len(P), z)], -1))
    body = loft(R, True); r = .385; cut = []
    for z in c['wz']:
        for s in (-1, 1): cut.append(cyl(r, .34, 40, 0, 'x').at(s * W0 - .17 * 1 + (-.02 if s > 0 else .02), .335, z)); 
    return boolean(body, cut), body
def car(name, kind, paint=None, snowy=True, extra=None, out=True):
    c = CARS[kind]; m = Model(name); W0, h = c['W'], c['L'] / 2; P_ = dict(PAINT) if paint is None else {**PAINT, 'tint': 0, 'col': paint}; body, full = carbody(c); K = Skin(full); m.add(body, **P_); H = lambda a, b, ax: K.pt(a, b, ax, 0)
    for z in c['wz']:
        for s in (-1, 1): wheel(m, s * (W0 - .115), z, spokes={'hatch': 5, 'sedan': 7, 'estate': 6}[kind]); a = np.linspace(-1.85, 1.85, 22); m.add(tube([K.pt(z + math.sin(q) * .388, .335 + math.cos(q) * .388, 'r' if s > 0 else 'l', 0) for q in a], .008, 5), **{**(BLK if kind == 'estate' else P_), 'lod': 0})
        m.add(box(W0 * 1.6, .36, .74, .02, 1).at(0, .2, z), 0x060607, .9)
    for ax, s in (('r', 1), ('l', -1)):
        for i, w in enumerate(c['win']):
            q = np.array(w); cc = q.mean(0); m.add(K.quad(cc + (q - cc) * [1.05, 1.12] , ax, .002, 9, 5, 1), 0x0a0b0c, .35, coat=.6, noao=True, lod=2 if i < 2 else 1); m.add(K.quad(q, ax, .0045, 9, 5, 1), **GLASS)
        wl = c['win']; x0, x1 = wl[0][0][0] - .02, wl[-1][1][0]; m.add(K.line([(x0, wl[0][0][1] - .03), (x1, wl[-1][1][1] - .03)], ax, .012, .006), **{**CHROME, 'lod': 1})
        d0, d1, d2 = c['doors']; yb = .30; top = wl[0][0][1]
        for g in ([(d0, top - .05), (d0 + .03, .60), (d0 + .02, yb), (d1, yb), (d1, top - .03)], [(d1, yb), (d2 - .16, yb), (d2 - .06, .5), (d2 + .03, .68), (d2 - .01, top)], [(-h + .62, .74), (d0 - .02, .87)]): m.add(K.line(g, ax, .007), **{**GAP, 'lod': 1})
        m.add(K.line([(c['wz'][0] + .42, .245), (c['wz'][1] - .42, .245)], ax, .07, .006), **{**BLK, 'lod': 1}); m.add(K.line([(d0 + .1, .47), (d2 - .1, .50)], ax, .02, .005), **{**P_, 'lod': 0})
        for d in (d1 - .16, d2 - .10): p = K.pt(d, top - .13, ax, .012); m.add(box(.022, .026, .17, .010, 2, True).at(*p), **{**P_, 'lod': 1}); m.add(K.quad([(d - .06, top - .155), (d + .06, top - .155), (d + .06, top - .105), (d - .06, top - .105)], ax, .0015, 5, 3, 1), **{**GAP, 'lod': 0})
        p = K.pt(wl[0][0][0] + .10, top + .03, ax, .10); m.add(shell([(-.07, 0, 0, .10, .07, 2.4), (-.03, 0, 0, .21, .13, 2.8), (.03, 0, 0, .23, .145, 3.2), (.05, 0, 0, .22, .135, 3.2)], n=20, res=2).at(*(p + [s * .02, .04, 0])), **{**P_, 'lod': 1}); m.add(box(.19, .11, .004, .001, 1, True).at(*(p + [s * .02, .04, .052])), 0x8fa0ac, .03, 1, lod=0); m.add(tube([p + [-s * .10, -.03, 0], p + [0, .01, 0]], .02, 6), **{**BLK, 'lod': 0})
        # lamps wrap round the corners
        for z0, z1, y0, y1, col, gl, b_ in ((-h + .10, -h + .42, .62, .735, 0xe9f1f8, 1.6, 0), (h - .33, h - .09, .72, .88, 0xc01410, 1.8, 1)):
            if kind != 'sedan' and b_: y1 += .10
            q = [(z0, y0), (z1, y0 + .035), (z1 - .02, y1 + .015), (z0, y1)] if not b_ else [(z0, y0 + .03), (z1, y0), (z1, y1), (z0 + .03, y1)]; m.add(K.quad(q, ax, .009, 6, 4, 1), col, .1, glow=gl if b_ else 0, coat=1, noao=True, lod=1, keep=True)
    # front: lamps, grille, plate; rear: lamps, plate, screen
    for s in (-1, 1):
        x0, x1 = s * .42, s * W0 * .86; m.add(K.quad([(x0, .655), (x1, .635), (x1, .735), (x0, .715)], 'f', .005, 8, 4, 1), 0x20262b, .1, coat=1, noao=True); 
        for i in range(2): xx = s * (.52 + i * .13); m.add(ball(.038, 12).map(lambda p: p * [1, 1, .4]).at(*(K.pt(xx, .682, 'f', .004))), 0xfff4e0, .08, glow=2.5, lod=0, coat=1)
        m.add(K.quad([(x0, .715), (x1, .735), (x1, .745), (x0, .725)], 'f', .007, 8, 2), 0xffffff, .1, glow=3.5, lod=1); m.add(K.quad([(s * .60, .30), (s * W0 * .84, .32), (s * W0 * .84, .42), (s * .62, .40)], 'f', .004, 5, 4, 1), 0x0c0d0e, .6, noao=True, lod=1); m.light(*K.pt(s * .60, .682, 'f', .05), .22, 0xfff0d8, .0)
        yy = .80 if kind == 'sedan' else .86; m.add(K.quad([(s * .46, yy - .06), (s * W0 * .88, yy - .10), (s * W0 * .88, yy + .06), (s * .46, yy + .03)], 'b', .010, 7, 4, 1), 0xb01210, .12, glow=1.3, coat=1, noao=True, lod=1, keep=True)
    m.add(K.quad([(-.40, .655), (.40, .655), (.40, .715), (-.40, .715)], 'f', .004, 9, 3), 0x0b0c0d, .35, noao=True, coat=.5); [m.add(K.line([(-.38, y), (.38, y)], 'f', .008, .009), **{**CHROME, 'lod': 0}) for y in (.67, .70)]
    m.add(K.quad([(-.52, .27), (.52, .27), (.56, .43), (-.56, .43)], 'f', .004, 9, 4, 1), 0x0c0d0e, .6, noao=True); [m.add(K.line([(-.5, y), (.5, y)], 'f', .012, .010), **{**BLK, 'lod': 0}) for y in (.31, .35, .39)]
    pl = card('plate', .52, .115); a, b, c1, d = CR['plate']; 
    p = K.pt(0, .50, 'f', .018); m.add(pl.at(0, 0, 0, 0, math.pi).at(*p), **{**CARD, 'rough': .4, 'keep': True, 'lod': 1, 'noao': True}); m.add(box(.54, .13, .014, .003, 1, True).at(*(p + [0, 0, .009])), **{**BLK, 'lod': 1}); p = K.pt(0, .74 if kind == 'sedan' else .70, 'b', .016); m.add(pl.at(0, 0, 0, -.04).at(*p), **{**CARD, 'rough': .4, 'keep': True, 'lod': 1, 'noao': True}); m.add(box(.54, .13, .012, .003, 1, True).at(*(p - [0, 0, .009])), **{**BLK, 'lod': 1})
    m.add(K.quad([(-.62, .27), (.62, .27), (.66, .42), (-.66, .42)], 'b', .004, 9, 4, 1), **{**BLK, 'noao': True}); [m.add(tube([(s * .5, .29, h - .10), (s * .5, .285, h + .01)], .03, 10), **{**CHROME, 'lod': 0}) for s in (1,)]
    # screens, projected from above (raked) or behind
    a0, a1 = c['ws']; e0, e1 = W0 * .80, W0 * .635; q = np.array([(-e0, a0), (e0, a0), (e1, a1), (-e1, a1)]); m.add(K.quad(q + [[-.03, -.03], [.03, -.03], [.03, .03], [-.03, .03]], 't', .002, 12, 8), 0x090a0b, .4, noao=True, coat=.5); m.add(K.quad(q, 't', .005, 12, 8), **GLASS)
    for x0, x1 in ((-.55, .02), (.02, .58)): m.add(tube([K.pt(x0 + (x1 - x0) * t, a0 + .03 + .10 * t, 't', .016) for t in np.linspace(0, 1, 7)], .006, 4), **{**BLK, 'lod': 0})
    r0, r1 = c['rs']; f0, f1 = W0 * .63, W0 * .72
    if kind == 'sedan': q = [(-f0, r0), (f0, r0), (f1, r1), (-f1, r1)]; m.add(K.quad(q, 't', .004, 12, 7), **GLASS); m.add(K.line([(-.62, 1.60), (-.64, 2.12), (.64, 2.12), (.62, 1.60)], 't', .007), **{**GAP, 'lod': 1})
    else:
        y0, y1 = (1.02, 1.30) if kind == 'hatch' else (1.07, 1.35); q = [(-f1, y0), (f1, y0), (f0, y1), (-f0, y1)]; m.add(K.quad(q, 'b', .004, 12, 6, 1), **GLASS); m.add(K.line([(-.70, y1), (-.72, .62), (-.62, .56), (.62, .56), (.72, .62), (.70, y1)], 'b', .007), **{**GAP, 'lod': 1}); m.add(tube([K.pt(-.02, y0 + .02, 'b', .012), K.pt(.36, y0 + .04, 'b', .014)], .006, 4), **{**BLK, 'lod': 0})
        if kind == 'estate':
            for s in (-1, 1): zz = np.linspace(-.2, 1.6, 10); m.add(tube([K.pt(s * .60, z, 't', .035 if 0 < i < 9 else 0) for i, z in enumerate(zz)], .014, 6), **{**ALU, 'lod': 1})
    m.add(K.line([(-.60, -h + .32), (-.70, a0 - .12), (.70, a0 - .12), (.60, -h + .32)], 't', .007), **{**GAP, 'lod': 1}); m.add(tube([H(0, r0 - .45, 't'), H(0, r0 - .45, 't') + [0, .05, .06]], .006, 5), **{**BLK, 'lod': 0})
    if extra: extra(m, K, c)
    if snowy: snow(m, [full], .075, .10, up=.5, gap=.3, edge=.26, lod=2, lump=.8, clip=lambda x, y, z: (abs(x) < .60 and (y > 1.28 and a1 + .06 < z < r0 - .08)) or (z < a0 - .06 and abs(x) < .74 and z > -h + .24 and vnoise(np.array([[x, 0, z]]), 2.2, 4)[0] > -.35) or (kind == 'sedan' and r1 + .05 < z < h - .1 and abs(x) < .72))
    m.meta['size'] = [W0 * 2, c['L']]
    if out: m.dump(ground=0, dist=.5)
    return m
def beacon(m, x, y, z, r=.07, col=0x2050ff, g=5): m.add(cyl(r * 1.15, .03, 14, .004).at(x, y, z), **BLK); m.add(lathe([(r, 0), (r * .98, r * 1.2), (r * .8, r * 1.6), (0, r * 1.75)], 16).at(x, y + .03, z), col, .1, glow=g, coat=1); m.light(x, y + .1, z, .6, col, 1.)
def police():
    def ex(m, K, c):
        B = dict(col=0x0a3f9a, rough=.25, coat=1, noao=True, lod=1, keep=True)
        for ax, s in (('r', 1), ('l', -1)): m.add(K.quad([(-c['L'] / 2 + .5, .52), (1.0, .56), (1.0, .80), (-c['L'] / 2 + .5, .74)], ax, .009, 26, 4), **B); m.add(K.quad([(1.0, .56), (2.0, .60), (2.02, .72), (1.0, .80)], ax, .009, 10, 4), **B); t = text('POLIZEI', .17, 0, res=2).at(0, 0, 0, 0, 0); t = t.map(lambda p: p * [-s * 1.1, 1, 1] + [.06, .67, 0]); m.add(t if False else K.wrap(t, ax, .013), 0xf2f4f6, .3, coat=.8, noao=True, lod=1, keep=True, ang=80)
        m.add(K.quad([(-.66, -1.95), (.66, -1.95), (.70, -1.25), (-.70, -1.25)], 't', .003, 10, 6), **B); y = 1.56; m.add(box(1.16, .035, .24, .012, 2).at(0, y - .03, .05), **BLK)
        for s in (-1, 1): m.add(box(.40, .085, .22, .03, 2).at(s * .36, y, .05), 0x1a48ff, .1, glow=4.5, coat=1); m.light(s * .4, y + .08, .05, .75, 0x2858ff, 1.1)
        m.add(box(.30, .075, .20, .015, 2).at(0, y, .05), 0xd8dce0, .3); g = text('POLIZEI', .06, 0, res=1); m.add(g.at(0, 0, 0, 0, math.pi).at(0, y + .04, -.052), 0x101218, .4, noao=True, lod=0)
    car('police', 'estate', 0xb9bec4, True, ex)
def taxi():
    def ex(m, K, c):
        y = 1.44; m.add(box(.42, .02, .12, .006, 1).at(0, y - .02, .1), **BLK); m.add(prism([(-.20, 0), (.20, 0), (.17, .13), (-.17, .13)], .10, .012).at(0, y, .1), 0xffd040, .3, glow=1.4, coat=.6)
        for s in (-1, 1): m.add(card('taxi', .33, .10).at(0, 0, 0, 0, 0 if s > 0 else math.pi).at(0, y + .065, .1 + s * .0525), **{**CARD, 'glow': 2.2, 'keep': True, 'noao': True})
        m.light(0, y + .07, .1, .5, 0xffc040, .7)
        for ax, s in (('r', 1), ('l', -1)): t = text('TAXI', .12, 0, res=1).map(lambda p: p * [-s, 1, 1] + [-.35, .72, 0]); m.add(K.wrap(t, ax, .004), 0x17181a, .4, noao=True, lod=0, ang=80)
    car('taxi', 'sedan', 0xe6d3a3, True, ex)
def snowcar():
    """a car that has slept outside: only the shape shows, with one cleared side window"""
    c = CARS['hatch']; m = car('carsnow', 'hatch', 0x39424c, False, None, False); _, full = carbody(c); s = snowcap([full.map(lambda p: p * [1.03, 1, 1.02])], .065, .30, up=.16, gap=.6, edge=.42, lump=.35, clip=lambda x, y, z: y > .62); m.add(s, **SNOW, lod=2); a = np.linspace(0, TAU, 60, endpoint=False); p = superring(2.1, 4.4, 4, 60); m.add(loft([[(q[0] * k, y, q[1] * (1 + (k - 1) * .5)) for q in p] for k, y in ((1.22, -.02), (1.08, .10), (.96, .15), (.80, .12))], False).map(lambda q: q + np.stack([0 * q[:, 0], .06 * vnoise(q, 3, 2) * (q[:, 1] > 0), 0 * q[:, 0]], -1)), **SNOW, lod=2); m.dump(ground=0)

# ---- trucks --------------------------------------------------------------------
def cab(m, z0, z1, w, y0, y1, paint, rake=.10, r=.09):
    """cab-over cabin, front at z0"""
    n = 9; R = []
    for t in np.linspace(0, 1, n): y = y0 + (y1 - y0) * t; f = z0 + rake * max(0, (t - .42) / .58) ** 1.3 + (.06 if t > .97 else 0); ww = w * (1 - .05 * max(0, t - .5) * 2 - (.06 if t > .97 else 0)); zc, d = (f + z1) / 2, z1 - f; R.append([(q[0], y, zc + q[1]) for q in superring(ww, d, 9, 40)])
    g = loft(R); m.add(g, **paint); return Skin(g)
def windows(m, K, w, z0, z1, y0, y1, doors=True):
    m.add(K.quad([(-w * .44, y0), (w * .44, y0), (w * .42, y1), (-w * .42, y1)], 'f', .004, 12, 6, 1), 0x090a0b, .4, noao=True); m.add(K.quad([(-w * .42, y0 + .04), (w * .42, y0 + .04), (w * .40, y1 - .04), (-w * .40, y1 - .04)], 'f', .008, 12, 6, 1), **GLASS)
    for i in (-1, 1): m.add(tube([K.pt(i * .1, y0 + .03, 'f', .02), K.pt(i * .1 + .5, y0 + .13, 'f', .022)], .009, 4), **{**BLK, 'lod': 0})
    for ax, s in (('r', 1), ('l', -1)):
        q = np.array([(z0 + .28, y0), (z1 - .25, y0), (z1 - .25, y1 - .05), (z0 + .36, y1 - .05)]); m.add(K.quad(q + [[-.03, -.03], [.03, -.03], [.03, .03], [-.03, .03]], ax, .004, 7, 5, 1), 0x090a0b, .4, noao=True, lod=1); m.add(K.quad(q, ax, .008, 7, 5, 1), **GLASS)
        m.add(K.line([(z0 + .22, y1), (z0 + .2, y0 - .3), (z0 + .3, y0 - 1.0), (z1 - .18, y0 - 1.0), (z1 - .16, y1)], ax, .01), **{**GAP, 'lod': 1}); m.add(box(.025, .03, .2, .01, 1, True).at(*K.pt(z1 - .32, y0 - .14, ax, .015)), **{**BLK, 'lod': 0})
        x = s * (w / 2 + .17); m.add(box(.10, .46, .20, .03, 2, True).at(x, y0 + .35, z0 + .02), **{**BLK, 'lod': 1}); m.add(box(.012, .40, .16, .002, 1, True).at(x, y0 + .35, z0 + .125, 0, math.pi / 2), 0x90a0ac, .04, 1, lod=0); [m.add(tube([(s * w * .49, y0 + d, z0 + .2), (x, y0 + d, z0 + .04)], .012, 5), **{**BLK, 'lod': 1}) for d in (.12, .55)]
def lamps(m, K, w, y, col=0xfff2dc):
    for s in (-1, 1):
        m.add(K.quad([(s * w * .30, y - .09), (s * w * .45, y - .09), (s * w * .45, y + .09), (s * w * .30, y + .09)], 'f', .006, 6, 4, 1), 0x20252a, .1, coat=1, noao=True); p = K.pt(s * w * .375, y, 'f', .02); m.add(ball(.07, 14).map(lambda q: q * [1, 1, .3]).at(*p), col, .1, glow=4, coat=1); m.light(p[0], p[1], p[2] - .05, .5, col, .6); m.add(K.quad([(s * w * .455, y - .08), (s * w * .485, y - .08), (s * w * .485, y + .08), (s * w * .455, y + .08)], 'f', .004, 3, 3), 0xff8a1a, .2, glow=1.5, noao=True, lod=1)
def fire():
    m = Model('fire'); RED = dict(col=0xc4120e, rough=.28, coat=1, ang=35); WHT = dict(col=0xeef0ee, rough=.35, coat=.7, noao=True); w = 2.5; K = cab(m, -4.0, -1.7, w, .55, 3.0, RED); windows(m, K, w, -4., -1.9, 1.75, 2.75); lamps(m, K, w, .98); m.add(K.quad([(-.7, 1.2), (.7, 1.2), (.7, 1.6), (-.7, 1.6)], 'f', .006, 6, 4, 1), 0x101112, .5, noao=True); [m.add(K.line([(-.66, y), (.66, y)], 'f', .02, .014), **{**CHROME, 'lod': 0}) for y in (1.28, 1.40, 1.52)]
    m.add(shell([(-.24, 0, 0, w * .98, .30, 5), (.1, 0, 0, w, .34, 6), (.3, 0, 0, w, .3, 6)], n=32, res=2).at(0, .62, -3.95), **WHT); p = K.pt(0, .70, 'f', .19); m.add(card('plate', .52, .115).at(0, 0, 0, 0, math.pi).at(0, .62, -4.20), **{**CARD, 'keep': True, 'lod': 1, 'noao': True})
    b = box(w, 2.35, 5.35, .05, 3).at(0, .62, 1.32); m.add(b, **RED); B = Skin(b); y0, y1 = 1.0, 2.6
    for ax, s in (('r', 1), ('l', -1)):
        for i, (a, e) in enumerate(((-1.15, .05), (.20, 1.0), (2.05, 3.0), (3.08, 3.92))[:4]):
            m.add(B.quad([(a, y0), (e, y0), (e, y1), (a, y1)], ax, .004, 2, 2), 0x9fa6ab, .35, .8, layer='brushed', scale=1, noao=True); [m.add(B.line([(a + .02, y), (e - .02, y)], ax, .012, .010), 0x5c6368, .5, .6, noao=True, lod=0) for y in np.arange(y0 + .1, y1, .1)]; m.add(box(.03, .04, e - a - .1, .01, 1, True).at(s * (w / 2 + .02), y0 + .06, (a + e) / 2), **{**CHROME, 'lod': 1})
        for S_, a, e in ((K, -3.85, -1.85), (B, -1.3, 3.95)): m.add(S_.quad([(a, .80), (e, .80), (e, .93), (a, .93)], ax, .006, 8, 2), **WHT)
        t = text('FEUERWEHR', .26, 0, res=2).map(lambda q: q * [-s, 1, 1] + [1.35, 2.78, 0]); m.add(B.wrap(t, ax, .006), 0xf4f4f0, .3, noao=True, lod=1, keep=True, ang=80); t = text('112', .34, 0, res=2).map(lambda q: q * [-s, 1, 1] + [-2.75, 1.22, 0]); m.add(K.wrap(t, ax, .006), 0xf4f4f0, .3, noao=True, lod=1, keep=True, ang=80)
        for z in (-2.85, 1.52): wheel(m, s * (w / 2 - .11), z, .5, .30, truck=True, col=0xc8ccd0); a_ = np.linspace(-1.7, 1.7, 16); m.add(tube([(s * w / 2, .52 + math.cos(q) * .60, z + math.sin(q) * .60) for q in a_], .035, 6), **{**BLK, 'lod': 1}); m.add(cyl(.59, .04, 30, .002, 'x').at(s * (w / 2 + .002) - (.04 if s > 0 else 0), .52, z), 0x050506, .95)
        for z in (-1.2, 3.85): m.add(box(.02, .09, .06, .01, 1, True).at(s * w / 2, .72, z), 0xff8a1a, .2, glow=2, lod=1)
        m.add(B.quad([(3.55, 0), (3.6, 0), (3.6, 0), (3.55, 0)], ax, 0, 2, 2), **BLK) if False else None
    m.add(box(1.0, .25, 7.4, .02, 1).at(0, .45, 0), 0x17181a, .7)
    # ladder on the roof
    y = 3.18; T = dict(col=0xc2c7cb, rough=.35, metal=.85, layer='brushed', scale=2)
    for q, l0, l1, yy in ((.34, -3.3, 3.9, y + .02), (.26, -3.7, 3.7, y + .16)):
        for s in (-1, 1): m.add(box(.045, .11, l1 - l0, .008, 1).at(s * q, yy, (l0 + l1) / 2), **T)
        for z in np.arange(l0 + .15, l1, .30): m.add(tube([(-q, yy + .05, z), (q, yy + .05, z)], .014, 5), **{**T, 'lod': 1})
    m.add(cyl(.42, .22, 24, .02).at(0, 2.96, 3.0), **T); [m.add(box(.12, .12, .3, .01, 1).at(s * .3, 3.05, -1.0), **BLK) for s in (-1, 1)]
    for s in (-1, 1): beacon(m, s * .95, 2.97, -3.2, .10); beacon(m, s * 1.05, 2.97, 3.75, .08)
    m.add(box(1.5, .12, .28, .03, 2).at(0, 2.98, -3.25), 0x1a48ff, .1, glow=4, coat=1); m.add(B.quad([(-.95, .9), (.95, .9), (.95, 2.6), (-.95, 2.6)], 'b', .005, 2, 2), 0x9fa6ab, .35, .8, layer='brushed', scale=1, noao=True); [m.add(B.line([(-.93, q), (.93, q)], 'b', .012, .01), 0x5c6368, .5, .6, noao=True, lod=0) for q in np.arange(1.0, 2.6, .1)]
    for s in (-1, 1): m.add(box(.12, .34, .04, .015, 2, True).at(s * 1.1, .95, 4.0), 0xc01410, .2, glow=2.4, coat=1); [m.add(B.quad([(s * (.98 + .0), .7 + i * .3), (s * 1.2, .8 + i * .3), (s * 1.2, .95 + i * .3), (s * .98, .85 + i * .3)], 'b', .004, 2, 2), 0xf5e040, .4, noao=True, lod=1) for i in range(1, 7)]
    m.add(tube(bend([(-.9, .45, 4.05), (.9, .45, 4.05)], .1), .05, 8), **BLK); snow(m, [b, box(2.1, .05, 1.7, .02, 1).at(0, 2.97, -2.75)], .12, .10, edge=.3, clip=lambda x, y, z: abs(x) > .45 or z < -3.75 or True and abs(x) > .42); m.dump(ground=0, dist=.8)
def plough():
    """municipal gritter with a snow blade: body 2.4 wide, 4 long, blade 3.6 wide at z -2.4"""
    m = Model('plough'); OR = dict(col=0xf07a10, rough=.32, coat=.9, ang=35); w = 2.3; K = cab(m, -1.95, -.45, w, .75, 2.75, OR, .12); windows(m, K, w, -1.95, -.5, 1.65, 2.55); lamps(m, K, w, 1.2); m.add(K.quad([(-.55, 1.0), (.55, 1.0), (.55, 1.45), (-.55, 1.45)], 'f', .006, 5, 4, 1), 0x101112, .5, noao=True); [m.add(K.line([(-.5, y), (.5, y)], 'f', .03, .014), **{**BLK, 'lod': 0}) for y in (1.1, 1.22, 1.34)]
    m.add(box(1.0, .28, 3.9, .03, 1).at(0, .5, .1), 0x1a1c1e, .7, .2); hop = loft([[(q[0], y, .85 + q[1]) for q in superring(a, b, 8, 36)] for a, b, y in ((1.1, 1.5, .95), (2.2, 2.3, 1.75), (2.3, 2.4, 2.35), (2.36, 2.46, 2.40), (2.36, 2.46, 2.47), (2.22, 2.32, 2.47), (2.1, 2.2, 2.2))], True); m.add(hop, **OR); H_ = Skin(hop)
    salt = shell([(1.9 - 2.0, 0, 0, .1, .1, 2)], n=6, res=1) if False else ball(1.0, 24, .35, True).map(lambda p: p * [1.02, 1, 1.05]).at(0, 2.2, .85); m.add(salt, 0xe6ebf0, .9, layer='snow', scale=2)
    for ax, s in (('r', 1), ('l', -1)):
        t = text('WINTERDIENST', .25, 0, res=2).map(lambda q: q * [-s, 1, 1] + [.85, 2.06, 0]); m.add(H_.wrap(t, ax, .006), 0xf4f4f0, .4, noao=True, lod=1, keep=True, ang=80)
        for z in np.linspace(-.05, 1.75, 5): m.add(tube([H_.pt(z, y, ax, .02) for y in (1.3, 1.75, 2.0 if z in (-.05, 1.75) else 1.8, )], .03, 5), **{**OR, 'lod': 1})
        for z in (-1.15, 1.15): wheel(m, s * (w / 2 - .10), z, .46, .30, truck=True, col=0xe0e2e2); a_ = np.linspace(-1.6, 1.6, 14); m.add(tube([(s * (w / 2 - .06), .48 + math.cos(q) * .56, z + math.sin(q) * .56) for q in a_], .08, 6, sect=[(1, 1), (.6, 1), (.6, -2.2), (1, -2.2)]), **{**BLK, 'lod': 1})
        for i in range(7): m.add(box(.012, .12, .10, .002, 1, True).at(s * .52, .64, -1.6 + i * .5), [0xd01c18, 0xf4f4f0][i % 2], .4, lod=1)
    # blade: curved mouldboard with stripes and rubber edge
    a = np.linspace(-1.25, 1.15, 14); X = np.linspace(-1.8, 1.8, 25); f = lambda off: np.array([[(x, .64 + math.sin(q) * (.56 + off) * 1.0 + 0, -2.02 - math.cos(q) * (.42 + off) + .30 * 0 - .10 * abs(x) / 1.8 * .0) for q in a] for x in X]); A_, B_ = f(0), f(-.03); ring_ = np.concatenate([A_, B_[:, ::-1]], 1); m.add(loft(ring_, True).map(lambda p: p * [1, 1, 1] + [0, 0, 0]), **{**OR, 'ang': 40})
    for i in range(9): x0 = -1.8 + i * .4; m.add(G(np.array([[(x + (.12 if q > .9 else 0) * 0, .64 + math.sin(q) * .565, -2.02 - math.cos(q) * .425) for q in np.linspace(.62, 1.13, 5)] for x in np.linspace(x0, x0 + .4, 3)]).reshape(-1, 3), quads(3, 5)), [0xd01c18, 0xf4f4f0][i % 2], .4, coat=.5, noao=True)
    m.add(box(3.6, .13, .03, .004, 1).at(0, .02, -2.13), **RUB); [m.add(tube([(x, .55, -1.68), (x, .62, -2.0)], .05, 6), 0x1c1e20, .6, .4, lod=1) for x in (-1.2, -.5, .5, 1.2)]; m.add(box(2.7, .1, .1, .01, 1).at(0, .52, -1.65), 0x1c1e20, .6, .4); [m.add(tube([(s * .35, .62, -1.3), (s * .6, .60, -2.0)], .06, 8), 0x1c1e20, .6, .4) for s in (-1, 1)]; [m.add(tube([(s * 1.75, 1.1, -2.15), (s * 1.75, 1.75, -2.15)], .014, 5), 0xff5a10, .5, glow=.8, lod=1) for s in (-1, 1)]
    m.add(cyl(.34, .07, 24, .01).at(0, .40, 2.15), **ALU); m.add(tube([(0, 1.0, 1.9), (0, .5, 2.15)], .12, 10), **BLK); [m.add(box(.13, .28, .05, .015, 2, True).at(s * .95, .95, 2.02), 0xc01410, .2, glow=2.4, coat=1) for s in (-1, 1)]; m.add(box(2.1, .12, .08, .01, 1).at(0, .72, 1.98), **BLK)
    for s in (-1, 1): beacon(m, s * .8, 2.76, -1.35, .09, 0xff9010, 6)
    snow(m, [A_ and None] if False else [box(1.9, .05, 1.1, .02, 1).at(0, 2.74, -1.1)], .09, .10, edge=.25); g = box(3.5, .5, .9, .2, 3).at(0, -.05, -2.55); m.add(g.map(lambda p: p + np.stack([0 * p[:, 0], (.22 * vnoise(p, 2.3, 3) + .12 * vnoise(p, 6, 4)) * (p[:, 1] > .1), .25 * vnoise(p, 2, 6)], -1)) if False else outward(loft([[(x, max(0, y), z) for x, y, z in [(X_, .02 + (.34 + .16 * float(vnoise(np.array([[X_ * 1.7, k, 0]]), 1.5, 3)[0])) * math.sin(k) * (1 - (abs(X_) / 2.05) ** 6), -2.42 - math.cos(k) * .52 * (1 + .25 * float(vnoise(np.array([[X_, 0, k]]), 2, 5)[0]))) for k in np.linspace(0, math.pi, 12)]] for X_ in np.linspace(-2.0, 2.0, 30)], True)), **SNOW); m.dump(ground=0, dist=.8)
def schlager():
    """parade truck: cab at z -4.6, trailer deck 2.8 wide, 9.2 long, centred on z 1, canopy at 5.3 m"""
    m = Model('schlager'); PK = dict(col=0xf0408a, rough=.3, coat=.9, ang=35); w = 2.5; K = cab(m, -5.7, -3.9, w, .65, 3.0, PK, .14); windows(m, K, w, -5.7, -4.0, 1.75, 2.75); lamps(m, K, w, 1.05); m.add(K.quad([(-.7, 1.2), (.7, 1.2), (.7, 1.6), (-.7, 1.6)], 'f', .006, 6, 4, 1), 0x101112, .5, noao=True); m.add(shell([(-.2, 0, 0, w * .98, .30, 5), (.3, 0, 0, w, .3, 6)], n=32, res=2, smooth=False).at(0, .70, -5.65), 0xf4f0e8, .35, coat=.6)
    m.add(box(1.0, .25, 11, .02, 1).at(0, .6, -.2), 0x1a1c1e, .7, .2); m.add(box(2.8, .22, 9.2, .03, 2).at(0, 1.18, 1), 0x2a2c30, .6); m.add(box(2.7, .02, 9.1, 0, 1).at(0, 1.405, 1), 0x6a4a30, .7, layer='planks', scale=.5)
    PAL = [0xff4fa0, 0xffd23c, 0x38c8e8, 0x7ae04a, 0xff7a2c, 0xb060f0]
    for s in (-1, 1):
        for z in (-4.75, 2.6, 3.9): wheel(m, s * 1.08, z, .48, .32, truck=True, col=0xd8dadc)
        sk = box(.05, .72, 9.2, .012, 1).at(s * 1.42, .62, 1); m.add(sk, 0xffffff, .5, coat=.4)
        for i in range(3): m.add(card('schlager', 2.95, .62).at(0, 0, 0, 0, s * math.pi / 2).at(s * 1.449, .98, -2.05 + i * 3.05), **{**CARD, 'rough': .35, 'coat': .5, 'keep': True, 'noao': True})
        for y, c_ in ((1.36, 0), (5.02, 3)):
            for i in range(31): z = -3.5 + i * .3; m.add(ball(.045, 8).at(s * 1.46, y, z), PAL[(i + c_) % 6], glow=5, lod=1); m.light(s * 1.48, y, z, .24, PAL[(i + c_) % 6], 1)
        # railing, columns and canopy
        for z in np.linspace(-3.5, 5.5, 5): m.add(tube([(s * 1.33, 1.4, z), (s * 1.33, 5.05, z)], .045, 8), 0xd8dce0, .3, .8)
        for y in (1.95, 2.45): m.add(tube([(s * 1.33, y, -3.5), (s * 1.33, y, 5.5)], .025, 6), 0xd8dce0, .3, .8)
        n = 24
        for i in range(n): # scalloped valance
            z0 = -3.6 + i * 9.2 / n; a = np.linspace(0, math.pi, 6); V = [(s * 1.45, 5.05, z0 + 4.6 / n)] + [(s * 1.45, 5.02 - math.sin(q) * .24, z0 + 4.6 / n - math.cos(q) * 4.6 / n) for q in a]; m.add(G(V, [(0, j + 1, j + 2) for j in range(5)]), PAL[i % 6], .6, layer='nylon', scale=6, lod=2, noao=True)
        for z in (-3.0, 5.0): # loudspeakers
            m.add(box(.62, 1.3, .55, .02, 1).at(s * .92, 1.42, z), 0x131416, .7, layer='plastic', scale=3)
            for y in (1.78, 2.35): m.add(lathe([(.21, 0), (.20, .02), (.10, -.05), (.06, -.05), (.05, -.02), (0, -.01)][::-1], 20, 'x').t(np.diag([s, 1, 1, 1.])).at(s * 1.235, y, z), 0x2a2c2f, .5, lod=1); m.add(ring(.215, .012, 20, 5, 'x').at(s * 1.24, y, z), **{**CHROME, 'lod': 1})
    m.add(box(2.95, .14, 9.3, .04, 2).at(0, 5.1, 1), 0xffe45c, .5, coat=.4)
    # disco ball, flowers, balloons, stage lights
    v = ball(.42, 20); m.add(G(v.v, v.f), 0xdfe6ee, .06, 1, ang=1, coat=1).light(0, 4.4, 1, .9, 0xffffff, .5); m.parts[-1]['g'] = m.parts[-1]['g'].at(0, 4.45, 1); m.add(tube([(0, 4.8, 1), (0, 5.1, 1)], .01, 4), 0x222222, lod=0)
    rng = np.random.default_rng(8)
    for i in range(9):
        s = -1 if i % 2 else 1; z = -3.6 + i * 1.15; c = np.array([s * 1.47, 1.72 + .0 * i, z]); 
        for k in range(6): q = k / 6 * TAU; m.add(ball(.115, 8).map(lambda p: p * [.35, 1, 1]).at(*(c + [0, math.cos(q) * .16, math.sin(q) * .16])), PAL[i % 6], .5, lod=1)
        m.add(ball(.10, 10).map(lambda p: p * [.6, 1, 1]).at(*(c + [s * .02, 0, 0])), 0xffe040, .5, lod=1)
    for cz, s in ((-3.5, 1), (-3.5, -1), (5.5, 1), (5.5, -1)):
        for k in range(9): p = np.array([s * 1.30, 5.35, cz]) + rng.normal(0, 1, 3) * [.18, .22, .22]; m.add(lathe([(0, -.19), (.05, -.16), (.13, -.03), (.145, .06), (.11, .14), (.05, .175), (0, .18)], 12).at(*p, rng.uniform(-.4, .4), 0, rng.uniform(-.4, .4)), PAL[k % 6], .15, coat=1, lod=1 if k % 2 else 2)
    for i in range(6): z = -2.6 + i * 1.45; m.add(cyl(.09, .2, 12, .01).at(0, 4.82, z, .5 * (-1) ** i), **{**BLK, 'lod': 1}); m.add(cyl(.075, .01, 12, 0).at(0, 4.81, z, .5 * (-1) ** i), PAL[i], glow=6, lod=1); m.light(0, 4.8, z, .7, PAL[i], .9)
    m.add(box(1.5, 1.0, .6, .03, 1).at(0, 1.42, -.6), 0x30206a, .4, coat=.6); [m.add(cyl(.16, .02, 20, .002).at(x, 2.43, -.6), 0x101114, .3, lod=1) for x in (-.4, .4)]; m.dump(ground=0, dist=.9)
if __name__ == '__main__':
    J_ = dict(car0=lambda: car('car0', 'hatch'), car1=lambda: car('car1', 'sedan'), car2=lambda: car('car2', 'estate'), carsnow=snowcar, police=police, taxi=taxi, fire=fire, plough=plough, schlager=schlager)
    for n in sys.argv[1:] or J_: J_[n]()
