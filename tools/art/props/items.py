"""Items, road obstacles, Christmas pyramid, sleigh and reindeer. Sizes and origins follow Things in src/fx.js."""
import sys; sys.path.insert(0, '/home/user/pw/py')
from vehicles import *
GOLD = dict(col=0xf0b23a, rough=.24, metal=1., ang=45); WOOD = dict(col=0x9a6a3c, rough=.75, layer='wood', scale=1.4)
def grid(fn, nu, nv): return G(np.array([[fn(i / (nu - 1), j / (nv - 1)) for j in range(nv)] for i in range(nu)]).reshape(-1, 3), quads(nu, nv))
def box_():
    m = Model('box'); R = dict(col=0xffffff, tint=1, rough=.22, coat=.8, ang=30); m.add(box(1, .92, 1, .02, 2).at(0, -.5, 0), **R); m.add(box(1.09, .17, 1.09, .02, 2).at(0, .42, 0), **R); S5 = [(math.sin(j / 10 * TAU) * (1 if j % 2 == 0 else .42), math.cos(j / 10 * TAU) * (1 if j % 2 == 0 else .42)) for j in range(10)]
    rng = np.random.default_rng(3); st = []
    for f in range(4):
        for (u, v, k) in ((-.33, -.30, .09), (-.27, .12, .07), (.30, -.12, .10), (.34, .22, .06), (.22, -.38, .06), (-.38, -.07, .045)): v_ = np.array([[0, 0, 0]] + [(x * k, y * k, 0) for x, y in S5]); st.append(G(v_, [(0, (j + 1) % 10 + 1, j + 1) for j in range(10)]).at(u, v, .5035, 0, 0, rng.uniform(0, 1)).at(0, 0, 0, 0, f * math.pi / 2))
    m.add(join(st), **{**GOLD, 'noao': True, 'lod': 1, 'ang': 5}); RB = dict(col=0xf6c64a, rough=.3, metal=.55, coat=.5, ang=40, layer='nylon', scale=4)
    for r in (0, math.pi / 2): m.add(box(.17, .925, 1.012, .004, 1).at(0, -.5, 0, 0, r), **RB); m.add(box(.17, .18, 1.102, .004, 1).at(0, .416, 0, 0, r), **RB)
    # bow: wide loops with a fold, tails and a knot
    for i in range(6):
        a = i / 6 * TAU + .2; l = .36 if i % 2 else .30; q = spline([(0, .60, 0), (l * .55, .74 + .05 * (i % 2), 0), (l, .76, 0), (l * 1.02, .665, 0), (l * .5, .615, 0), (0, .605, 0)], 5); t = np.linspace(0, 1, len(q)); w = .035 + .055 * np.sin(np.pi * t); m.add(grid(lambda u, v: q[int(round(u * (len(q) - 1)))] + np.array([0, .012 * abs(v * 2 - 1), (v * 2 - 1) * w[int(round(u * (len(q) - 1)))]]), len(q), 3).at(0, 0, 0, 0, a), **{**RB, 'ang': 60})
    for a in (.7, 2.3, 4.6): m.add(grid(lambda u, v: np.array([.05 + u * .40, .612 + .02 * math.sin(u * 9) , (v - .5) * .11 * (1 if u < .99 else 1) + (.03 * math.sin(u * 5))]) + np.array([(.05 * abs(v * 2 - 1) - .02) * (u > .99), 0, 0]), 9, 3).at(0, 0, 0, 0, a), **{**RB, 'ang': 60})
    m.add(ball(.062, 14, .8).at(0, .635, 0), **RB); m.dump(ground=-.5, dist=.4)
def coin():
    m = Model('coin'); g = lathe([(0, -.022), (.36, -.022), (.375, -.028), (.385, -.045), (.40, -.05), (.44, -.05), (.455, -.042), (.46, -.03), (.46, .03), (.455, .042), (.44, .05), (.40, .05), (.385, .045), (.375, .028), (.36, .022), (0, .022)], 40, 'z'); m.add(g, **GOLD, lod=2)
    # castle with three towers in low relief
    T = [(-.25, -.21), (.25, -.21), (.25, .10), (.215, .10), (.215, .065), (.19, .065), (.19, .10), (.155, .10), (.155, -.01), (.075, -.01), (.075, .16), (.0, .235), (-.075, .16), (-.075, -.01), (-.155, -.01), (-.155, .10), (-.19, .10), (-.19, .065), (-.215, .065), (-.215, .10), (-.25, .10)]
    for s in (0, math.pi):
        m.add(prism(T, .028, .006).at(0, 0, .03).at(0, 0, 0, 0, s), **{**GOLD, 'col': 0xffd060, 'rough': .18, 'lod': 1}); m.add(prism([(math.cos(a) * .055, -.21 + max(0, math.sin(a)) * .055 + .06 * (0 < i < 8)) for i, a in enumerate(np.linspace(0, math.pi, 9))], .004, 0).at(0, 0, .046).at(0, 0, 0, 0, s), 0x9a6a14, .4, .9, lod=0)
        for x, y in ((-.2, .17), (.2, .17), (0, .295)): p = [(math.sin(j / 10 * TAU) * (.045 if j % 2 == 0 else .019), math.cos(j / 10 * TAU) * (.045 if j % 2 == 0 else .019)) for j in range(10)]; m.add(prism(p, .02, .003).at(x, y, .028).at(0, 0, 0, 0, s), **{**GOLD, 'col': 0xffd060, 'lod': 0})
    e = []; [e.append(box(.012, .016, .085, .002, 1, True).at(0, .458, 0).at(0, 0, 0, 0, 0, i / 48 * TAU)) for i in range(48)]; m.add(join(e), **{**GOLD, 'lod': 0}); m.dump(dist=.15, floor=.45)
def star():
    m = Model('star'); V, F = [(0, 0, .30), (0, 0, -.30)], []
    for i in range(10): a = i / 10 * TAU; r = .95 if i % 2 == 0 else .44; V += [(math.sin(a) * r, math.cos(a) * r, 0)]
    for i in range(10): a, b = 2 + i, 2 + (i + 1) % 10; F += [(0, b, a), (1, a, b)]
    me = bpy.data.meshes.new('s'); me.from_pydata(V, [], F); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); md = o.modifiers.new('b', 'BEVEL'); md.width = .05; md.segments = 3; md.limit_method = 'ANGLE'; md.angle_limit = .2; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); g = outward(G([v.co[:] for v in e.vertices], [t.vertices[:] for t in e.loop_triangles])); bpy.data.objects.remove(o)
    m.add(g, 0xffc030, .12, .3, glow=1.7, coat=1, ang=50); m.dump(dist=.3)
def snowball():
    m = Model('snowball'); g = weld(ball(1, 40)); g.v = g.v * (.53 + .022 * fbm(g.v, 2.2, 3, 2) + .012 * vnoise(g.v, 9, 3))[:, None]; m.add(g, **{**SNOW, 'snow': False, 'scale': 3}); rng = np.random.default_rng(1)
    for i in range(18): d = rng.normal(size=3); d /= np.linalg.norm(d); q = weld(ball(rng.uniform(.04, .09), 10)); q.v += .015 * vnoise(q.v, 20, i)[:, None]; m.add(q.at(*(d * .515)), **{**SNOW, 'snow': False, 'scale': 3, 'lod': 1})
    m.meta['pivot'] = {'body': [0, .55, 0]}; m.dump(dist=.2)
def fisch():
    m = Model('fisch'); rng = np.random.default_rng(5)
    def bun(y0, h, up): g = weld(ball(1, 44)); g = g.map(lambda p: np.stack([np.sign(p[:, 0]) * np.abs(p[:, 0]) ** .9 * .60, np.where(p[:, 1] * up > 0, p[:, 1] * h, p[:, 1] * h * .22), np.sign(p[:, 2]) * np.abs(p[:, 2]) ** .9 * .43], -1)); g.v[:, 1] += .012 * fbm(g.v, 7, 3, 3); return g.at(0, y0, 0)
    lo, hi = bun(.17, .17, -1), bun(.46, .25, 1); crust = lambda P, N: np.where((np.abs(N[:, 1]) > .8)[:, None] & (np.abs(P[:, 1:2] - .30) < .16), [1.25, 1.35, 1.5], np.array([1., 1, 1])) * (1 + .16 * fbm(P, 5, 3, 2) - .10 * (P[:, 1] > .5) * fbm(P, 14, 2, 5))[:, None]
    for g in (lo, hi): m.add(g, 0xc0803a, .6, layer='concrete', scale=1.4, vcol=crust, coat=.12)
    a = np.linspace(-.42, .42, 14); 
    for z in (-.10, .10): m.add(grid(lambda u, v: np.array([(u - .5) * .74, 0, z + (v - .5) * .05]), 12, 3).map(lambda p: np.stack([p[:, 0], .46 + .25 * np.sqrt(np.clip(1 - (np.abs(p[:, 0]) / .6) ** 2.1 - (np.abs(p[:, 2]) / .43) ** 2.1, 0, 1)) + .004, p[:, 2]], -1)), 0xe8c48a, .8, noao=True, lod=1)
    # lettuce frill
    n = 90; m.add(grid(lambda u, v: np.array([math.sin(u * TAU) * (.30 + v * .37), .245 + v * v * (.045 * math.sin(u * TAU * 13) + .03 * math.sin(u * TAU * 7 + 1)) + .01 * v, math.cos(u * TAU) * (.18 + v * .315)]), n, 5), 0x6fae3c, .45, coat=.35, layer='leather', scale=5, vcol=lambda P, N: (.85 + .45 * np.clip(np.hypot(P[:, 0] / .67, P[:, 2] / .5), 0, 1) ** 3)[:, None] * [1, 1, 1.], ang=70)
    # herring fillets, silver skin above, tail sticking out
    for z, y, s in ((-.17, .335, 1), (.17, .335, -1)):
        f = shell([(-.80, 0, .0, .03, .018, 2), (-.62, 0, 0, .15, .05, 2), (-.3, 0, .012, .27, .085, 2), (.1, 0, .012, .28, .09, 2), (.45, 0, 0, .20, .07, 2), (.66, 0, -.02, .085, .035, 2), (.76, 0, -.03, .06, .02, 2)], n=24, res=4).t(mat4(rot=(0, math.pi / 2 * s, 0))).at(0, y, z, .12 * s); m.add(f, 0xb9c6d0, .16, .55, coat=1, layer='leather', scale=9, vcol=lambda P, N: np.where(N[:, 1:2] > .1, np.array([.62, .74, .86]) + .5 * np.clip(1 - np.abs(P[:, 2:3] - z) / .06, 0, 1), [.95, .72, .66]))
        T = np.array([(0, .012), (.16, .10), (.13, 0), (.16, -.10), (0, -.012)]); m.add(prism([(x, q) for x, q in T], .014, .003).at(0, 0, 0, -math.pi / 2).at(0, 0, 0, 0, 0 if s > 0 else math.pi).at(.74 * s, y - .03, z), 0x7d8f9e, .25, .5, coat=.8)
    for i, (x, z) in enumerate(((-.42, .20), (-.2, -.22), (0, .24), (.22, -.18), (.42, .16), (.05, -.05), (-.36, -.12))): m.add(ring(.10 + .02 * (i % 3), .016, 22, 6).at(x, .415 + .008 * (i % 3), z, rng.uniform(-.25, .25), 0, rng.uniform(-.25, .25)), 0xf0e2ee, .2, coat=.8, lod=1); m.add(ring(.125 + .02 * (i % 3), .006, 22, 4).at(x, .415 + .008 * (i % 3), z, 0, 0, 0), 0xb078a8, .3, lod=0)
    for i in range(5): m.add(cyl(.075, .02, 16, .006).at(-.44 + i * .22, .385, (.31, -.31)[i % 2], .5 * (1, -1)[i % 2]), 0x8a9a3a, .3, coat=.6, lod=1)
    m.dump(ground=0, dist=.2, floor=.35)
def gull():
    m = Model('gull'); g = remesh_([shell([(-.52, 0, .20, .16, .17, 2), (-.36, 0, .13, .25, .26, 2), (-.12, 0, .02, .37, .36, 2), (.12, 0, 0, .39, .37, 2), (.42, 0, .02, .26, .22, 2), (.66, 0, .05, .10, .08, 2)], n=30, res=4), ball(.145, 24).map(lambda p: p * [.92, 1, 1.15]).at(0, .25, -.50)]); back = lambda P, N: np.where(((N[:, 1] > .25) & (P[:, 2] > -.18) & (P[:, 2] < .48))[:, None], [.62, .68, .74], [1., 1, 1]); m.add(g, 0xf4f6f7, .85, layer='fur', scale=6, vcol=back, ang=80)
    b = shell([(-.30, 0, -.055, .012, .014, 2), (-.27, 0, -.035, .034, .06, 2), (-.18, 0, .0, .045, .07, 2), (-.06, 0, .0, .062, .085, 2), (0, 0, 0, .075, .10, 2)], n=16, res=3).at(0, .235, -.60); m.add(b, 0xf0b52c, .35, coat=.6); m.add(ball(.016, 8).at(0, .185, -.80), 0xd02a18, .4, lod=0)
    for s in (-1, 1): m.add(ball(.026, 12).at(s * .108, .285, -.575), 0xf0d060, .1, coat=1, lod=1); m.add(ball(.016, 10).at(s * .121, .287, -.583), 0x050505, .05, coat=1, lod=1); m.add(ring(.027, .005, 14, 5, 'x').at(s * .113, .285, -.577), 0xd06020, .4, lod=0); m.add(tube([(s * .08, -.14, .25), (s * .08, -.12, .62)], .017, 7), 0xe59a7a, .6, lod=1); m.add(outward(loft([[(s * .08 + x * w, -.12 + .008 * k, .60 + z) for x, k, z in ((-1, 0, 0), (1, 0, 0), (1, 1, 0), (-1, 1, 0))] for w, z in ((.015, 0), (.06, .13))], True)).at(0, 0, 0), 0xe59a7a, .6, lod=0)
    f = [(k, .035 - .02 * abs(k)) for k in range(-3, 4)]; [m.add(shell([(0, 0, 0, .05, .012, 2), (.2, 0, 0, .10, .008, 2), (.30, 0, 0, .07, .006, 2)], n=8, res=2).at(k * .012, .05 + .002 * k, .56, 0, k * .13), 0xf6f7f8, .85, lod=1) for k, _ in f]
    # wings: arched, white below, grey above, black tips with white windows; each long feather separate
    for s, nm in ((-1, 'wingL'), (1, 'wingR')):
        arch = lambda x: .16 * math.sin(min(x / 1.8, 1) * 2.4) - .02 * x; lead = lambda x: float(np.interp(x, [0, .35, .75, 1.2, 1.8], [-.20, -.27, -.33, -.20, .12])); cho = lambda x: float(np.interp(x, [0, .35, .75, 1.2, 1.55, 1.8], [.44, .42, .36, .30, .20, .05]))
        def W(u, v): x = u * 1.62; c = cho(x) * .75; q = v * 2; top = q <= 1; t = q if top else 2 - q; z = lead(x) + c * t; th = .045 * (1 - u * .7) * math.sqrt(max(t, 0)) * (1 - t) * 2.6; return np.array([s * x, arch(x) + (th if top else -th * .35) - .03 * t, z])
        g = outward(grid(W, 18, 17)); col = lambda P, N: np.where(N[:, 1:2] > 0, np.where(np.abs(P[:, 0:1]) > 1.25, [.12, .13, .15], [.63, .69, .75]), [.95, .96, .97]); m.add(g, 0xffffff, .85, layer='fur', scale=5, group=nm, vcol=col, ang=70)
        n = 24
        for i in range(n):
            t = i / (n - 1); x = .06 + 1.60 * t ** .92; ang = float(np.interp(t, [0, .45, .7, 1], [0, .12, .45, 1.32])); L_ = float(np.interp(t, [0, .4, .7, .9, 1], [.27, .27, .36, .42, .34])); w = .085 if t < .55 else .07; z0 = lead(x) + cho(x) * .52
            tip = t > .56; F = grid(lambda u, v: np.array([(v - .5) * w * (1 if u < .8 else math.sqrt(max(0, 1 - ((u - .8) / .2) ** 2)) + .05), -.010 * abs(v * 2 - 1) - .02 * u * u, u * L_]), 6, 3); F = F + G(F.v - [0, .003, 0], F.f[:, ::-1])
            vc = (lambda P, N, L_=L_, x=x, z0=z0: np.where((np.hypot(np.abs(P[:, 0:1]) - x, P[:, 2:3] - z0) > L_ * .45), np.where(np.hypot(np.abs(P[:, 0:1]) - x, P[:, 2:3] - z0) > L_ * .90, [.95, .95, .95], [.10, .11, .13]), [.60, .66, .72])) if tip else (lambda P, N, z0=z0, L_=L_: np.where(P[:, 2:3] - z0 > L_ * .82, [.97, .97, .98], np.where(N[:, 1:2] > 0, [.63, .69, .75], [.93, .94, .95])))
            m.add(F.at(0, 0, 0, 0, s * ang).at(s * x, arch(x) - .012 + .0015 * i, z0), 0xffffff, .8, group=nm, vcol=vc, ang=60, lod=1 if i % 2 else 2)
    m.meta['pivot'] = {'wingL': [-.14, .1, 0], 'wingR': [.14, .1, 0]}; m.dump(dist=.2, floor=.4)
def remesh_(gs, vox=.02, it=3):
    g = join([weld(q) for q in gs]); me = bpy.data.meshes.new('r'); me.from_pydata(g.v.tolist(), [], g.f.tolist()); o = bpy.data.objects.new('r', me); bpy.context.collection.objects.link(o); md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = vox; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = it * 3; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); r = G([v.co[:] for v in e.vertices], [t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(o); return r
def barrel():
    m = Model('barrel'); n = 20; H = np.linspace(0, 1, 13); r = lambda t: .47 + .085 * math.sin(math.pi * t); A = np.linspace(0, TAU, n * 6 + 1); V = np.array([[(math.sin(a) * (r(t) - .012 * (i % 6 == 0)), -.35 + 1.2 * t, math.cos(a) * (r(t) - .012 * (i % 6 == 0))) for t in H] for i, a in enumerate(A)]); uv = np.array([[(t * 1.2, a * .5 + (i // 6) * .37) for t in H] for i, a in enumerate(A)]); g = outward(G(V.reshape(-1, 3), quads(len(A), 13), uv.reshape(-1, 2))); rng = np.random.default_rng(2); sh = rng.uniform(.8, 1.15, n + 1); m.add(g, 0x8a5630, .7, layer='wood', scale=1.2, vcol=lambda P, N: sh[(((np.arctan2(P[:, 0], P[:, 2]) % TAU) / TAU * n).astype(int)) % n][:, None] * [1, 1, 1.], ang=25)
    for y, up in ((.80, 1), (-.31, -1)): m.add(cyl(.475, .02, 36, 0).at(0, y - (.02 if up < 0 else 0), 0), 0x7a4a28, .8, layer='planks', scale=.9)
    for t in (.035, .17, .33, .67, .83, .965): a = r(t) + .006; y = -.35 + 1.2 * t; m.add(lathe([(a, -.032), (a + .010, -.030), (a + .010, .030), (a, .032)], 40).map(lambda p: p * [1, 1, 1]).at(0, y, 0), 0x4a4e52, .45, .85, layer='grime', scale=2); [m.add(ball(.011, 6).at(math.sin(q) * (a + .01), y + d, math.cos(q) * (a + .01)), 0x5a5e62, .4, .9, lod=0) for q in (.3,) for d in (-.014, .014)]
    m.add(cyl(.04, .03, 12, .006, 'z').at(0, .25, .555), 0x5a3a20, .8, lod=1); t = text('HAFEN', .17, 0, res=2); m.add(t.map(lambda p: np.stack([np.sin(p[:, 0] / .54 + math.pi) * .5585, p[:, 1] + .25, np.cos(p[:, 0] / .54 + math.pi) * .5585], -1)), 0x2a1a10, .9, noao=True, lod=1, keep=True, ang=80); snow(m, [cyl(.45, .02, 30, 0).at(0, .79, 0)], .05, .07, edge=.15); m.dump(dist=.4)
def crate():
    m = Model('crate'); rng = np.random.default_rng(4); W, H, D = 1.7, 1.2, 1.4; y0 = -.4
    for f in range(4):
        w = W if f % 2 == 0 else D; d = (D if f % 2 == 0 else W) / 2; T = lambda g: g.at(0, 0, d).at(0, y0, 0, 0, f * math.pi / 2); n = 6
        for i in range(n): c = rng.uniform(.82, 1.12); m.add(T(box(w - .05, H / n - .014, .03, .005, 1).at(rng.uniform(-.004, .004), i * H / n + .007, -.045)), **{**WOOD, 'col': np.clip(np.array([.72, .52, .31]) * c, 0, 1)})
        for x in (-1, 1): m.add(T(box(.13, H, .035, .006, 1).at(x * (w / 2 - .065), 0, -.018)), **{**WOOD, 'col': 0x8f6236}); [m.add(T(cyl(.012, .006, 8, .002, 'z').at(x * (w / 2 - .065), q, .0)), 0x6a6e72, .4, .8, lod=0) for q in (.06, .3, .6, .9, 1.14)]
        for y in (0, H - .13): m.add(T(box(w - .26, .13, .035, .006, 1).at(0, y, -.018)), **{**WOOD, 'col': 0x9a6b3c})
        L_ = math.hypot(w - .3, H - .26); m.add(T(box(L_, .12, .03, .005, 1, True).at(0, 0, 0, 0, 0, math.atan2(H - .26, w - .3) * (1 if f < 2 else -1)).at(0, H / 2, -.022)), **{**WOOD, 'col': 0x8f6236})
    m.add(box(W - .1, H - .06, D - .1, 0, 1).at(0, y0 + .02, 0), 0x1a120b, .95)
    for i in range(8): m.add(box(.19, .03, D, .005, 1).at(-W / 2 + .11 + i * .211, y0 + H - .03, 0), **{**WOOD, 'col': np.clip(np.array([.70, .50, .30]) * rng.uniform(.85, 1.1), 0, 1)})
    for x in (-1, 1): m.add(tube(bend([(x * .87, .28, -.16), (x * .93, .22, -.16), (x * .93, .22, .16), (x * .87, .28, .16)], .05), .016, 6), 0xb09a70, .9, layer='knit', scale=12, lod=1)
    snow(m, [box(W, .02, D, 0, 1).at(0, y0 + H - .015, 0)], .07, .11, edge=.22); m.dump(dist=.4)

# ---- Christmas pyramid ------------------------------------------------------------
def pyramid():
    """Erzgebirge pyramid as on the big markets: 7 m, three turning floors, candles, blades on top. Group spin turns about y."""
    m = Model('pyramid'); W = dict(col=0xb98550, rough=.6, layer='wood', scale=.9, coat=.15); DK = {**W, 'col': 0x7a4a26}; RD = dict(col=0xa81c18, rough=.4, coat=.5); GR = dict(col=0x1f5a38, rough=.5, coat=.3); tiers = [(.95, 1.95, 1.55), (2.75, 1.50, 1.30), (4.30, 1.05, 1.10)]; oct_ = lambda r, y, o=0: [(math.sin((i + .5) / 8 * TAU) * r, y, math.cos((i + .5) / 8 * TAU) * r) for i in range(8)]
    pr = lambda r0, r1, y0, y1: loft([oct_(r0, y0), oct_(r1, y1)])
    m.add(pr(2.35, 2.35, 0, .12), 0x6a665e, .9, layer='concrete'); m.add(pr(2.15, 2.10, .12, .80), **{**W, 'layer': 'planks', 'scale': .6, 'ang': 20}); m.add(pr(2.25, 2.25, .78, .90), **{**DK, 'ang': 20})
    for i in range(8):
        a = i / 8 * TAU; T = lambda g: g.at(0, 0, 0, 0, a); m.add(T(box(1.35, .44, .03, .02, 1).at(0, .24, 1.955)), **RD); m.add(T(prism([(math.sin(j / 12 * TAU) * (.15 if j % 2 == 0 else .07), math.cos(j / 12 * TAU) * (.15 if j % 2 == 0 else .07)) for j in range(12)], .02, .003).at(0, .46, 1.985)), **{**GOLD, 'lod': 1})
    for k, (y, r, h) in enumerate(tiers):
        r2 = tiers[k + 1][1] if k < 2 else .72; top = y + h
        for i in range(8):
            a = (i + .5) / 8 * TAU; s, c = math.sin(a), math.cos(a); m.add(lathe([(.045, 0), (.06, .02), (.06, .10), (.035, .14), (.05, .3), (.055, h * .5), (.05, h * .75), (.033, h - .14), (.06, h - .10), (.06, h)], 10).at(s * r, y, c * r), **DK)
            a2 = (i + 1.5) / 8 * TAU; s2, c2 = math.sin(a2), math.cos(a2); P0, P1 = np.array([s * r, 0, c * r]), np.array([s2 * r, 0, c2 * r])
            for yy in (.10, .30): m.add(tube([P0 + [0, y + yy, 0], P1 + [0, y + yy, 0]], .022, 6), **{**DK, 'lod': 1})
            for j in range(1, 7): q = P0 + (P1 - P0) * j / 7; m.add(tube([q + [0, y + .1, 0], q + [0, y + .3, 0]], .014, 5), **{**W, 'lod': 0})
            # arched fretwork under the floor above
            ar = np.linspace(0, math.pi, 9); L_ = np.linalg.norm(P1 - P0) / 2 - .05; poly = [(-L_, 0), (-L_, .001)] + [(-math.cos(q) * L_ * .92, -.26 + math.sin(q) * .20) for q in ar] + [(L_, .001)]; poly = [(-L_, .04), (-L_, -.28)] + [(-math.cos(q) * L_ * .92, -.28 + math.sin(q) * .20) for q in ar] + [(L_, -.28), (L_, .04)]; m.add(prism(poly, .03, 0).at(0, 0, 0, 0, (a + a2) / 2).at(*((P0 + P1) / 2 + [0, top - .04, 0])), **{**W, 'lod': 1})
            # candle on the rim
            R_ = r + .20; m.add(lathe([(0, 0), (.09, 0), (.10, .03), (.05, .05), (.055, .08)], 12).at(s * R_, y, c * R_), **{**GOLD, 'lod': 1}); m.add(cyl(.045, .28, 10, .006).at(s * R_, y + .07, c * R_), 0xf4ecd8, .5, lod=1); m.add(lathe([(0, 0), (.02, .02), (.024, .05), (.012, .10), (0, .13)], 8).at(s * R_, y + .36, c * R_), 0xffc060, glow=8, lod=1); m.light(s * R_, y + .43, c * R_, .55, 0xffb050, 1.0)
        m.add(pr(r + .32, r + .32, top - .03, top + .05) if k < 2 else pr(r + .28, r + .28, top - .03, top + .05), **{**DK, 'ang': 20}); m.add(pr(r + .30, r2 + .30, top + .05, top + .22), **{**GR, 'ang': 20})
        fir_garland(m, [(math.sin(q) * (r + .33), top - .02 - .05 * abs(math.sin(q * 4)), math.cos(q) * (r + .33)) for q in np.linspace(0, TAU, 40, endpoint=False)], .24, 110 - 20 * k, k, lod=1, closed=True)
        [m.light(math.sin(q) * (r + .36), top - .02, math.cos(q) * (r + .36), .12, 0xffe0a0, 1.2) for q in np.linspace(0, TAU, 24 - 5 * k, endpoint=False)]
        # turning floor with figures
        S_ = dict(group='spin'); m.add(cyl(r - .12, .06, 40, .01).at(0, y + .02, 0), **{**W, 'layer': 'planks', 'scale': .6}, **S_); n = [10, 8, 6][k]
        for i in range(n):
            a = i / n * TAU; q = r - .42; T = lambda g: g.at(0, 0, 0, 0, a).at(math.sin(a) * q, y + .08, math.cos(a) * q); s = [1.15, 1.0, .85][k]; kind = (i + k) % 3 if k < 2 else 3
            c = [0xa81c18, 0x1f4a86, 0x2f6a3e, 0xd8a33a, 0xf0ead8][(i * 2 + k) % 5]
            if i % 5 == 4 or (k == 0 and i % 5 == 1): # turned wood tree
                for j in range(4): m.add(lathe([(.02, .16 + j * .15), (.20 - j * .04, .16 + j * .15), (.02, .36 + j * .15)], 14).map(lambda p: p * s).t(mat4(T(G([(0, 0, 0)], [], None)).v[0])), 0x2a6a3c, .6, layer='wood', scale=2, lod=1, **S_)
                m.add(T(cyl(.03, .2, 8, 0)), 0x6a4426, lod=1, **S_); continue
            P_ = [(0, 0), (.12, 0), (.125, .03), (.095, .06), (.085, .30), (.11, .38), (.10, .46), (.045, .50), (.04, .52)] if kind != 3 else [(0, 0), (.15, 0), (.155, .02), (.07, .34), (.075, .42), (.04, .47), (.035, .5)]
            m.add(T(lathe(P_, 16).map(lambda p: p * s)), c if kind != 3 else 0xf4efe2, .35, coat=.6, lod=2, **S_); m.add(T(ball(.066 * s, 14).at(0, .565 * s, 0)), 0xeebf94, .4, coat=.5, lod=2, **S_)
            if kind == 0: m.add(T(lathe([(.075, .60), (.08, .61), (.07, .75), (.072, .76), (0, .765)], 14).map(lambda p: p * s)), 0x15161a, .3, coat=.6, lod=1, **S_)
            elif kind == 1: m.add(T(lathe([(.076, .595), (.07, .63), (.04, .70), (.012, .78), (0, .785)], 14).map(lambda p: p * s)), c, .5, lod=1, **S_)
            elif kind == 2: m.add(T(lathe([(.12, .60), (.11, .612), (.06, .62), (.05, .66), (0, .67)], 14).map(lambda p: p * s)), 0x5a3a20, .5, lod=1, **S_)
            else:
                m.add(T(ring(.055 * s, .009 * s, 16, 5).at(0, .66 * s, 0)), **{**GOLD, 'lod': 1}, **S_); [m.add(T(prism([(0, 0), (sg * .20, .13), (sg * .22, .03), (sg * .13, -.12)], .012, .002).map(lambda p: p * s).at(0, .38 * s, -.07 * s)), **{**GOLD, 'lod': 1}, **S_) for sg in (-1, 1)]
            for sg in (-1, 1): m.add(T(tube([(sg * .10 * s, .43 * s, 0), (sg * .145 * s, .32 * s, .03), (sg * .07 * s, .27 * s, .11 * s)], .024 * s, 6)), c if kind != 3 else 0xf4efe2, .35, coat=.6, lod=1, **S_)
            m.add(T(ball(.010, 6).at(.022, .575 * s, .062 * s) + ball(.010, 6).at(-.022, .575 * s, .062 * s)), 0x101010, lod=0, **S_)
    y = 5.62; m.add(lathe([(.9, 5.45), (.62, 5.62), (.40, 5.85), (.22, 5.98), (.12, 6.05), (.06, 6.1)], 8), **{**GR, 'ang': 20}); m.add(tube([(0, 0.9, 0), (0, 6.9, 0)], .045, 8), **DK, group='spin'); m.add(lathe([(0, 0), (.16, 0), (.2, .06), (.2, .16), (.12, .22), (.06, .30), (.09, .38), (.05, .47), (0, .50)], 16).at(0, 6.42, 0), **{**RD, 'group': 'spin'})
    for i in range(14): a = i / 14 * TAU; m.add(tube([(0, 0, .15), (0, 0, .8)], .022, 6).at(0, 6.54, 0, 0, a), **DK, group='spin'); m.add(prism([(-.10, .70), (.10, .70), (.24, 2.15), (.12, 2.30), (-.12, 2.30), (-.24, 2.15)], .02, .004).at(0, 0, 0, math.pi / 2).at(0, 0, 0, 0, 0, .55).at(0, 6.54, 0, 0, a), **{**W, 'group': 'spin', 'col': 0xd8a868 if i % 2 else 0xc08a4c})
    snow(m, [pr(2.25, 2.25, .78, .905)], .09, .07, edge=.12, clip=lambda x, y, z: math.hypot(x, z) > 2.02 or math.hypot(x, z) < 0); m.meta['spin'] = True; m.dump(ground=0, dist=.6)

# ---- sleigh and reindeer -------------------------------------------------------------
DEER = '/home/user/cc0/Microsoft-Rocketbox/Assets/Animals/Deer_Roe_Tabby_01/'
def deer(m, grp, pose):
    """Rocketbox roe deer (MIT), posed in flight, scaled to a reindeer, coloured from its picture; antlers and harness added. Hooves near y=0, facing -z."""
    from PIL import Image
    from mathutils import Matrix
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=DEER + 'Export/Deer_Roe_Tabby_01.fbx'); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); ob = next(o for o in bpy.data.objects if o.type == 'MESH'); arm.animation_data_clear(); bpy.context.view_layer.update()
    head = arm.matrix_world @ arm.pose.bones['roe_deer Head'].head; pel = arm.matrix_world @ arm.pose.bones['roe_deer Pelvis'].head; fy = 1 if head.y > pel.y else -1
    for b, d in pose.items():
        for n in ([b] if ' ' in b or b in ('Neck', 'Head', 'Neck1') else [b]):
            pb = arm.pose.bones['roe_deer ' + n]; M0 = arm.matrix_world @ pb.matrix; h = M0.translation.copy(); pb.matrix = arm.matrix_world.inverted() @ (Matrix.Translation(h) @ Matrix.Rotation(math.radians(d) * fy, 4, 'X') @ Matrix.Translation(-h) @ M0); bpy.context.view_layer.update()
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); me.calc_loop_triangles(); mw = np.array(ob.matrix_world); v = np.array([x.co[:] for x in me.vertices]) @ mw[:3, :3].T + mw[:3, 3]; f = np.array([t.vertices[:] for t in me.loop_triangles]); uvl = me.uv_layers.active.data; uv = np.zeros((len(v), 2)); 
    for t in me.loop_triangles:
        for l, i in zip(t.loops, t.vertices): uv[i] = uvl[l].uv[:]
    im = np.asarray(Image.open(DEER + 'Textures/roe_deer_tabby_color.tga').convert('RGB').resize((256, 256), Image.LANCZOS), float) / 255; c = im[(((1 - uv[:, 1]) % 1) * 255).astype(int), ((uv[:, 0] % 1) * 255).astype(int)]
    B = {b.name[9:]: np.array(arm.matrix_world @ b.head) for b in arm.pose.bones}; cv = lambda p: np.stack([p[..., 0] * fy, p[..., 2], -p[..., 1] * fy], -1); k = 1.32; v = cv(v); lo = cv(B['Pelvis'][None])[0]; o = np.array([0, lo[1] - .95 / k, (cv(B['Pelvis'][None])[0][2] + cv(B['Neck'][None])[0][2]) / 2]); Tn = lambda p: (p - o) * k; v = Tn(v); B = {n: Tn(cv(p[None])[0]) for n, p in B.items()}; e = v[f]
    if np.linalg.det(np.array([[fy, 0, 0], [0, 0, 1], [0, -fy, 0]])) < 0: f = f[:, ::-1]
    g = G(v, f); L_ = (c @ [.3, .59, .11])[:, None]; c = np.clip((c * .55 + L_ * [.62, .50, .40]) * 1.35, 0, 1); ch = np.clip((v[:, 2] - B['Neck'][2]) * -4 + 1, 0, 1) * np.clip((B['Neck2'][1] + .05 - v[:, 1]) * 5, 0, 1) * (v[:, 1] > .7); c = c * (1 - .55 * ch[:, None]) + np.array([.80, .74, .66]) * .55 * ch[:, None]
    bpy.ops.wm.read_factory_settings(use_empty=True); m.add(g, 0xffffff, .85, layer='fur', scale=5, group=grp, vcol=c, ang=80); H = B['Head']; el, er = B['Ear L'], B['Ear R']; mid = (el + er) / 2; up = mid - H; up /= np.linalg.norm(up)
    for s in (-1, 1):
        b0 = mid + [s * .045, .03, -.03]; main = spline([b0, b0 + [s * .10, .16, .10], b0 + [s * .24, .34, .16], b0 + [s * .27, .54, .08], b0 + [s * .20, .70, -.04]], 5); A = dict(col=0xb8a184, rough=.7, layer='bark', scale=3, group=grp); m.add(tube(main, np.linspace(.024, .008, len(main)), 7), **A)
        for t, d in ((3, (s * .02, .10, -.20)), (9, (s * .12, .12, -.10)), (13, (s * .04, .16, .14)), (16, (-s * .05, .15, -.10))): p = main[t]; m.add(tube(spline([p, p + np.array(d) * .55 + [0, .01, 0], p + np.array(d) + [0, .05, 0]], 4), np.linspace(.015, .005, 9), 5), **{**A, 'lod': 1})
        m.add(ball(.020, 10).at(*(H + (np.array([s * .072, .035, -.10])))), 0x0a0706, .05, coat=1, group=grp, lod=0) if False else None
    tr = BVHTree.FromPolygons(v.tolist(), f.tolist())
    def hug(c, n, off=.012, k=28, R=.7):
        """closed strap round the body in the plane through c with normal n"""
        n = np.asarray(n, float); n /= np.linalg.norm(n); u = np.array([1., 0, 0]); w = np.cross(n, u); P = []
        for a in np.linspace(0, TAU, k, endpoint=False):
            d = u * math.cos(a) + w * math.sin(a); h = tr.ray_cast(Vector(c), Vector(d), R); q = np.array(h[0]) if h[0] is not None else c + d * .12; P.append(q + d * off)
        return np.array(P)
    ST = dict(col=0xa81a16, rough=.45, layer='leather', scale=8, coat=.3, group=grp); sec = [(.35, 1), (.35, -1), (-.35, -1), (-.35, 1)]; nk = B['Neck1'] * .5 + B['Neck'] * .5; nd = B['Neck2'] - B['Neck']; col = hug(nk, nd); m.add(tube(col, .032, 4, closed=True, sect=sec), **ST); ch = hug(B['Spine2'] * .55 + B['Spine1'] * .45 + [0, -.05, 0], [0, 0, 1]); m.add(tube(ch, .034, 4, closed=True, sect=sec), **ST)
    for i in range(0, 28, 3): m.add(ball(.024, 10).at(*(col[i] + (col[i] - nk) * .12)), **{**GOLD, 'group': grp, 'lod': 1})
    B['nose'] = v[np.argmin(v[:, 2] + 9 * (v[:, 1] < H[1] - .25))]; B['back'] = ch[np.argmax(ch[:, 1])]; B['side'] = ch[np.argmax(ch[:, 0])]; return B
FLY = {'L UpperArm': 62, 'R UpperArm': 48, 'L Forearm': -18, 'R Forearm': -52, 'L Hand': -20, 'R Hand': -40, 'L Thigh': -42, 'R Thigh': -30, 'L Calf': -14, 'R Calf': -22, 'Neck': 8, 'Head': 6}
TUCK = {'L UpperArm': 30, 'R UpperArm': 44, 'L Forearm': -70, 'R Forearm': -58, 'L Hand': -50, 'R Hand': -44, 'L Thigh': 6, 'R Thigh': -14, 'L Calf': -34, 'R Calf': -26, 'Neck': 14, 'Head': 0}
def team(m, zs, y=.72):
    A, B = deer(m, 'deerA', FLY), deer(m, 'deerB', TUCK); m.meta['at'] = {'deerA': [[-.6, y, zs[1]], [.6, y, zs[0]]], 'deerB': [[.6, y, zs[1]], [-.6, y, zs[0]]]}; n = A['nose'] + [-.6, y, zs[1]]; m.add(ball(.05, 14).at(*n), 0xff2010, .1, glow=6, coat=1); m.light(*n, .8, 0xff3020, 1.4)
    for x in (-.6, .6):
        for s in (-1, 1): m.add(tube([(x + s * .24, y + .85, zs[1] + .1), (x + s * .26, y + .78, zs[0] - .4), (x + s * .24, y + .85, zs[0] + .1), (x * .8 + s * .2, y + .45, -1.9)], .012, 5), 0x5a2a16, .6, layer='leather', scale=8, lod=1)
    return A
def runners():
    """what a kart wears while the reindeer pull it: golden runners, harness and four reindeer"""
    m = Model('runners')
    for s in (-1, 1):
        p = spline([(s * .85, .10, 1.75), (s * .85, .06, 1.2), (s * .85, .06, -1.2), (s * .85, .16, -1.75), (s * .85, .48, -2.05), (s * .85, .72, -1.88), (s * .85, .66, -1.70), (s * .85, .58, -1.76)], 6); m.add(tube(p, np.linspace(.055, .035, len(p)), 9), **GOLD)
        for z in (-1.0, 0, 1.0): m.add(tube(spline([(s * .85, .08, z), (s * .80, .24, z), (s * .66, .30, z)], 5), .026, 7), **GOLD)
        for i in range(9): z = -1.2 + i * .33; m.light(s * .92, .14, z, .14, 0xffd890, 1.2); m.add(ball(.02, 6).at(s * .9, .13, z), 0xffd890, glow=6, lod=0)
    team(m, (-3.2, -5.3)); m.dump(ao=True, dist=.3)
def sleigh():
    """Santa's sleigh; the driver is added in models.js. Seat at y .78, z .45."""
    m = Model('sleigh'); RED = dict(col=0x9c1210, rough=.25, coat=1, ang=45)
    for s in (-1, 1):
        p = spline([(s * .62, .10, 1.5), (s * .62, .04, 1.0), (s * .62, .04, -1.0), (s * .62, .20, -1.55), (s * .62, .62, -1.85), (s * .62, .98, -1.62), (s * .62, .90, -1.36), (s * .62, .78, -1.45)], 7); m.add(tube(p, np.linspace(.05, .028, len(p)), 9), **GOLD)
        for z in (-.75, .0, .8): m.add(tube(spline([(s * .62, .06, z), (s * .70, .24, z), (s * .54, .42, z + .05)], 5), .024, 7), **GOLD)
        prof = [(-1.15, 1.02), (-1.02, .80), (-.75, .66), (-.2, .62), (.15, .80), (.45, 1.12), (.80, 1.32), (1.15, 1.36), (1.22, 1.22), (1.12, .8), (1.0, .42), (-.8, .38), (-1.05, .55)]; q = spline([(z, y, 0) for z, y in prof], 4, True); g = prism([(-z, y) for z, y, _ in q], .05, .012).at(0, 0, 0, 0, math.pi / 2); g.v[:, 0] += s * .60 + s * .10 * np.clip(g.v[:, 1] - .4, 0, 1); m.add(g, **RED)
        tr = np.array([(s * (.63 + .10 * max(0, y - .4)), y, z) for z, y, _ in q]); m.add(tube(tr, .024, 7, closed=True), **GOLD)
        for c, r, d in (((.70, .86), .17, 1), ((-.35, .50), .07, -1), ((.15, .56), .10, 1)): a = np.linspace(0, 9, 30); k = np.linspace(1, .12, 30) * r; m.add(tube([(s * (.632 + .10 * max(0, c[1] - .4)), c[1] + math.sin(t) * w, c[0] + d * math.cos(t) * w) for t, w in zip(a, k)], .012, 5), **{**GOLD, 'lod': 1})
        fir_garland(m, [(s * (.66 + .1 * max(0, y - .4)), y + .02, z) for z, y in ((-1.1, 1.0), (-.75, .70), (-.2, .66), (.15, .84), (.45, 1.15), (.8, 1.35))], .22, 40, 3 + s, lod=1); [m.light(s * .74, y + .05, z, .16, 0xffe0a0, 1.3) for z, y in ((-1.1, 1.0), (-.75, .70), (-.4, .64), (-.05, .70), (.25, .92), (.45, 1.15), (.8, 1.35))]
    m.add(box(1.18, .05, 2.1, .01, 1).at(0, .38, 0), 0x3a2214, .8, layer='planks', scale=.8); m.add(grid(lambda u, v: np.array([(v - .5) * 1.2, .40 + .62 * u ** 1.5, -.80 - .32 * math.sin(u * 1.5)]), 8, 3).at(0, 0, 0), **RED); fr = grid(lambda u, v: np.array([(v - .5) * 1.36, .42 + .95 * u, 1.02 + .18 * u]), 6, 3); m.add(fr + G(fr.v + [0, 0, .04], fr.f[:, ::-1]), **RED)
    m.add(shell([(-.62, 0, 0, .10, .46, 3), (-.5, 0, 0, .20, .5, 3), (.5, 0, 0, .20, .5, 3), (.62, 0, 0, .10, .46, 3)], axis='x', n=20, res=2).at(0, .62, .45) if False else box(1.16, .24, .55, .08, 4).at(0, .44, .40), 0x5a1414, .6, layer='leather', scale=5); 
    # sack and presents behind the seat
    sk = weld(ball(1, 30)); sk = sk.map(lambda p: np.stack([p[:, 0] * .42, p[:, 1] * .55 * (1 - .35 * (p[:, 1] > 0) * p[:, 1]), p[:, 2] * .30], -1) * (1 + .10 * vnoise(p, 2.4, 3) + .03 * vnoise(p, 7, 4))[:, None]); m.add(sk.at(.12, .98, .88), 0x7a4a24, .95, layer='wool', scale=3); m.add(ring(.13, .028, 18, 6).at(.12, 1.44, .88), **{**GOLD, 'layer': 'knit', 'scale': 12}); m.add(lathe([(.10, 0), (.17, .10), (.20, .16)], 14).map(lambda p: p + .02 * np.stack([vnoise(p, 12, 1)] * 3, -1)).at(.12, 1.45, .88), 0x7a4a24, .95, layer='wool', scale=3)
    for i, (x, y, z, s, c) in enumerate(((-.42, .42, .86, .34, 0x1f5a38), (-.38, .76, .90, .26, 0xd8a33a), (.46, .42, .72, .22, 0x1f4a86), (-.12, 1.30, .86, .22, 0xe8e4da))): m.add(box(s, s, s, .01, 1).at(x, y, z, 0, .3 * i), c, .25, coat=.7, lod=1); m.add(box(s * .16, s * 1.01, s * 1.02, .002, 1).at(x, y, z, 0, .3 * i), 0xb3201c if i != 0 else 0xf0d060, .3, coat=.5, lod=0); m.add(box(s * 1.02, s * 1.01, s * .16, .002, 1).at(x, y, z, 0, .3 * i), 0xb3201c if i != 0 else 0xf0d060, .3, coat=.5, lod=0)
    for s in (-1, 1): m.add(lathe([(.05, 0), (.06, .02), (.05, .15), (.02, .19)], 10).at(s * .66, 1.03, -1.12), 0xffd890, .1, glow=6, coat=.6); m.add(ring(.06, .008, 12, 5).at(s * .66, 1.03, -1.12), **GOLD); m.light(s * .66, 1.12, -1.12, .7, 0xffc870, 1.)
    team(m, (-3.4, -5.5), .5); m.meta['santa'] = [0, .86, .36]; m.dump(dist=.4)
if __name__ == '__main__':
    J_ = dict(box=box_, coin=coin, star=star, snowball=snowball, fisch=fisch, gull=gull, barrel=barrel, crate=crate, pyramid=pyramid, runners=runners, sleigh=sleigh)
    for n in sys.argv[1:] or J_: J_[n]()
