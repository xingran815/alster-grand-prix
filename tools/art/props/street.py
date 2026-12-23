"""Street furniture, trees, market stalls, cars, trucks, items. Origins and facings follow src/props.js."""
import sys; sys.path.insert(0, '/home/user/pw/py')
from lib import *
from kart import bend, ALU, STEEL, CHROME, PLAST, RUB, bow, strip
CR = json.load(open('/home/user/pw/cards.json')) if os.path.exists('/home/user/pw/cards.json') else {}
IRON = dict(col=0x1b2a26, rough=.45, metal=.35, layer='grime', scale=1.5, coat=.25); GALV = dict(col=0xa9b0b5, rough=.42, metal=.9, layer='grime', scale=2)
WARM = 0xffc470; FAIRY = [0xffd28a, 0xffb050, 0xffe2b0]; MIXED = [0xff4030, 0xffd060, 0x40c060, 0x4080ff, 0xffd060]
def snow(m, gs, res=.05, thick=.07, lod=2, **k):
    s = snowcap(gs, res, thick, **k)
    if s: m.add(s, **SNOW, group='snow', lod=lod)
def card(name, w, h, flipu=False):
    """textured rectangle in the xy plane facing +z, centred; uv shifted by -.5 like the shader expects"""
    a, b, c, d = CR[name]; u = [c, a] if flipu else [a, c]; return G([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2), (0, 2, 3)], np.array([(u[0], d), (u[1], d), (u[1], b), (u[0], b)]) - .5)
CARD = dict(col=0xffffff, rough=.75, tint=7)
def two(g): return g  # the prop material is double sided
def spray(L_, w, i=0, droop=.25, seg=2, nm=None):
    """a fir spray growing along +x from the origin, lightly bent; root at x=0"""
    a, b, c, d = CR[nm or 'fir%d' % (i % 3)]; V, U = [], []
    for k in range(seg + 1):
        t = k / seg
        for s in (-1, 1): V.append((t * L_, -droop * L_ * t * t + (abs(s) * -.0), s * w / 2)); U.append((c + (a - c) * t, b if s < 0 else d))
    f = []; [f.extend([(2 * k, 2 * k + 1, 2 * k + 3), (2 * k, 2 * k + 3, 2 * k + 2)]) for k in range(seg)]; return G(V, f, np.array(U) - .5)
def fir_garland(m, path, size, n, seed=1, group='body', lod=1, closed=False, col=0x9fb0a4, face=None):
    """dense fir sprays along a path; face: preferred outward direction"""
    rng = np.random.default_rng(seed); path = np.asarray(path, float); t, nn, b = frames(path, closed); gs = []; k = len(path) - (0 if closed else 1)
    for j in range(n):
        q = (j + rng.random()) / n * k; i = int(q) % len(path); a = rng.random() * TAU; d = nn[i] * math.cos(a) + b[i] * math.sin(a); d = d * .55 + t[i] * rng.choice((-1, 1)) * .75
        if face is not None: d = d + np.asarray(face, float) * .45
        d /= np.linalg.norm(d); z = np.cross(d, rng.normal(size=3)); z /= np.linalg.norm(z); y = np.cross(z, d); M_ = np.eye(4); M_[:3, 0], M_[:3, 1], M_[:3, 2] = d, y, z; M_[:3, 3] = path[i] + (path[(i + 1) % len(path)] - path[i]) * (q % 1) - d * size * .25; gs.append(spray(size * rng.uniform(.8, 1.2), size * .55, j, rng.uniform(-.2, .3), 1).t(M_))
    m.add(two(join(gs)), **{**CARD, 'col': col}, group=group, lod=lod, keep=True, ang=5, noao=True)
def wreath(m, c, r, ry=0, lod=1, lights=9, size=None):
    a = np.linspace(0, TAU, 26, endpoint=False); R = mat4(rot=(0, ry, 0))[:3, :3]; p = np.stack([np.cos(a) * r, np.sin(a) * r, 0 * a], -1) @ R.T + c; f = R @ [0, 0, 1.]; m.add(tube(p, r * .17, 7, closed=True), 0x1f3f28, .9, lod=lod, layer='fur', scale=6); fir_garland(m, p, size or r * .62, 64, 3, lod=lod, closed=True, face=f)
    for i in range(7): q = i / 7 * TAU + .5; m.add(ball(r * .085, 10).at(*(c + R @ [math.cos(q) * r, math.sin(q) * r, r * .3])), [0xb01a14, 0xd8a33a][i % 2], .12, .4, coat=.8, lod=0)
    g = Model('t'); bow(g, (0, 0, 0), r * .42); 
    for q in g.parts: m.add(q['g'].t(mat4((c + R @ [0, -r, r * .3]), (0, ry, 0))), 0xb01818, .4, layer='nylon', scale=9, lod=1, ang=60)
    for i in range(lights): q = i / lights * TAU; e = c + R @ [math.cos(q) * r, math.sin(q) * r, r * .32]; m.add(ball(r * .032, 6).at(*e), 0xffd28a, glow=6, lod=0); m.light(*e, .13, 0xffe0a0, 1.2)

# ---- lamp, barrier, small furniture ----------------------------------------------
def lamp():
    m = Model('lamp'); h = 6.5
    m.add(lathe([(.0, 0), (.24, 0), (.245, .05), (.2, .08), (.2, .5), (.215, .53), (.19, .58), (.15, .66), (.13, .8), (.135, .84), (.115, .88), (.09, 1.0), (.078, 1.9), (.09, 1.93), (.09, 1.97), (.075, 2.0), (.058, 4.6), (.075, 4.64), (.075, 4.7), (.055, 4.74), (.045, 6.3), (.07, 6.34), (.075, 6.42), (.04, 6.5), (.02, 6.62), (0, 6.66)], 18), **IRON)
    for i in range(8): a = i / 8 * TAU; m.add(tube([(math.sin(a) * .198, .1, math.cos(a) * .198), (math.sin(a) * .198, .48, math.cos(a) * .198)], .016, 5), **{**IRON, 'lod': 0})
    m.add(box(.16, .34, .02, .006, 1).at(0, .12, .19), **{**IRON, 'col': 0x24362f, 'lod': 0})
    arm = spline([(0, 5.6, 0), (-.25, 5.75, 0), (-.5, 6.25, 0), (-.95, 6.5, 0), (-1.33, 6.42, 0), (-1.4, 6.28, 0)], 7); m.add(tube(arm, np.linspace(.036, .026, len(arm)), 9), **IRON)
    a = np.linspace(0, 4.4 * math.pi / 2, 24); r = np.linspace(.26, .05, 24); m.add(tube(np.stack([-.46 - np.cos(a) * r, 5.92 - np.sin(a) * r * -1, 0 * a], -1), .016, 7), **{**IRON, 'lod': 1}); m.add(tube([(-.04, 6.42, 0), (-.5, 6.36, 0)], .014, 6), **{**IRON, 'lod': 1})
    x = -1.4; m.add(lathe([(0, .0), (.03, 0), (.045, -.04), (.10, -.07), (.24, -.17), (.27, -.21), (.27, -.24), (.23, -.24)][::-1], 20).at(x, 6.3, 0), **IRON); m.add(lathe([(0, -.62), (.08, -.60), (.15, -.52), (.19, -.38), (.215, -.24)], 20).at(x, 6.3, 0), 0xffe0ac, .1, glow=4.2, coat=.6)
    for i in range(6): a = i / 6 * TAU; m.add(tube([(x + math.sin(a) * r_, 6.3 + y, math.cos(a) * r_) for r_, y in ((.222, -.23), (.197, -.38), (.157, -.525), (.05, -.63))], .008, 5), **{**IRON, 'lod': 0})
    m.add(lathe([(0, -.70), (.018, -.68), (.022, -.65), (.05, -.62), (.05, -.6)], 10).at(x, 6.3, 0), **{**IRON, 'lod': 0}); m.light(x, 5.98, 0, 2.6, WARM, .75)
    c = np.array([0, 4.03, .1]); wreath(m, c, .42, 0); wreath_back = 0; m.add(tube([(0, 4.45, .1), (0, 4.62, .05)], .008, 5), **{**IRON, 'lod': 0})
    gp = [(math.sin(a) * .1, y, math.cos(a) * .1) for a, y in zip(np.linspace(0, 14, 40), np.linspace(1.1, 3.4, 40))]; fir_garland(m, gp, .2, 80, 5, lod=1)
    for i in range(3, 40, 4): m.light(gp[i][0] * 1.5, gp[i][1], gp[i][2] * 1.5, .1, 0xffd896, 1.1)
    snow(m, [lathe([(0, 0), (.24, -.17), (.27, -.21)][::-1], 18).at(x, 6.31, 0)], .035, .06); snow(m, [tube(arm[10:34], .03, 8)], .02, .03, lod=1); m.dump(ground=0, dist=.6)
def barrier():
    m = Model('barrier'); T = dict(GALV); loop = bend([(0, .2, -1.16), (0, 1.08, -1.16), (0, 1.08, 1.16), (0, .2, 1.16)], .16, 6); m.add(tube(loop, .021, 8), **T); m.add(tube([(0, .24, -1.16), (0, .24, 1.16)], .018, 8), **T)
    for i in range(17): z = -1.04 + i * .13; m.add(tube([(0, .24, z), (0, 1.07, z)], .0085, 5), **{**T, 'lod': 1 if i % 2 else 2})
    for z in (-.85, .85): m.add(tube(bend([(-.3, .015, z), (0, .16, z), (.3, .015, z)], .12, 4), .017, 7), **T); m.add(tube([(0, .15, z), (0, .24, z)], .017, 7), **T)
    for z in (-1.2, 1.2): m.add(tube([(0, .8, z), (0, .92, z)], .012, 6), **{**T, 'lod': 0})
    snow(m, [tube([(0, 1.08, -1.05), (0, 1.08, 1.05)], .022, 8)], .016, .025, lod=0, gap=.05); m.dump(ground=0)
def bench():
    m = Model('bench'); W = dict(col=0x7a4e2c, rough=.6, layer='wood', scale=1.6)
    for x in (-.8, 0, .8):
        m.add(tube(spline([(x, 0, .28), (x, .2, .22), (x, .40, .24), (x, .43, 0), (x, .4, -.2), (x, .2, -.2), (x, 0, -.27)], 5), .02, 7), **IRON); m.add(tube(spline([(x, .40, .2), (x, .62, .27), (x, .92, .36)], 5), .02, 7), **IRON)
        if x: m.add(tube(spline([(x, .42, -.2), (x, .62, -.22), (x, .66, -.1), (x, .65, .12), (x, .64, .27)], 5), .017, 7), **IRON)
    sl = [(.44, -.19 + i * .092, 0) for i in range(5)] + [(.55 + i * .115, .232 + i * .036, -1.27) for i in range(4)]; bs = []
    for y, z, r in sl: g = box(1.8, .028, .075, .008, 2, True).at(0, y, z, r); bs.append(g); m.add(g, **W)
    snow(m, bs, .04, .10, gap=.07); m.dump(ground=0)
def bin_():
    m = Model('bin'); R_ = dict(col=0xc01c18, rough=.42, coat=.35, layer='grime', scale=1.5); m.add(tube([(0, 0, .2), (0, 1.32, .2)], .03, 10), **GALV); m.add(shell([(.42, 0, 0, .30, .26, 5), (.45, 0, 0, .36, .30, 5), (1.0, 0, 0, .42, .34, 5), (1.04, 0, 0, .42, .34, 5)], n=28, res=2, smooth=False).t(np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]])), **R_)
    lid = shell([(1.14, 0, 0, .44, .36, 5), (1.2, 0, 0, .43, .35, 5), (1.25, 0, .01, .36, .28, 4), (1.27, 0, .01, .2, .16, 3)], n=28, res=2).t(np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, 1, 0, 0], [0, 0, 0, 1.]])); m.add(lid, **R_); m.add(box(.36, .12, .28, .01, 1).at(0, 1.03, 0), 0x0a0a0b, .9); m.add(card('bin', .36, .075).at(0, 0, 0, 0, math.pi).at(0, .8, -.172, -.04), **{**CARD, 'rough': .4, 'keep': True}); snow(m, [lid], .035, .08); m.dump(ground=0)
def bollard():
    m = Model('bollard')
    m.add(lathe([(0, 0), (.10, 0), (.10, .05), (.075, .09), (.07, .7), (.085, .73), (.085, .77), (.06, .8), (.075, .86), (.06, .93), (0, .95)], 16), **IRON); m.add(ring(.075, .011, 16, 5).at(0, .56, 0), 0xe8e8e4, .5)
    n = 25
    for i in range(n): t = (i + .5) / n; y = .72 - .26 * 4 * t * (1 - t); sl = -.26 * 4 * (1 - 2 * t) / 1.9; m.add(ring(.03, .0085, 9, 4, 'y').map(lambda p: p * [.7, 1, 1.35]).at(0, 0, 0, 0, 0, 0 if i % 2 else math.pi / 2).at(0, 0, 0, -math.atan(sl)).at(0, y, -.08 - t * 1.84), **{**IRON, 'lod': 1 if i % 2 else 2})
    snow(m, [lathe([(.075, .86), (.06, .93), (0, .95)], 14)], .015, .05); m.dump(ground=0)
def litfass():
    m = Model('litfass'); m.add(lathe([(0, 0), (.84, 0), (.84, .22), (.80, .27), (.77, .3), (.75, .34)], 40), 0x8a857a, .85, layer='concrete', scale=1); m.add(lathe([(.75, .34), (.75, 2.86)], 40), 0xcfc8b8, .85, layer='concrete', scale=1); m.add(lathe([(.75, 2.84), (.80, 2.86), (.80, 2.92), (.9, 3.0), (.93, 3.06), (.92, 3.1), (.7, 3.25), (.4, 3.42), (.14, 3.5), (.12, 3.58), (.16, 3.64), (.1, 3.74), (0, 3.78)], 40), 0x23543f, .4, .3, coat=.3)
    for i in range(20): a = i / 20 * TAU; m.add(box(.03, .07, .03, .008, 1, True).at(math.sin(a) * .83, 2.9, math.cos(a) * .83, 0, a), 0xb8923c, .4, .8, lod=0)
    for k, (y0, n) in enumerate(((.5, 5), (1.68, 5))):
        for i in range(n):
            nm = 'poster%d' % ((i * 2 + k * 3) % 5); a, b, c, d = CR[nm]; w = .82 / .752; th = np.linspace(-w / 2, w / 2, 8); V, U = [], []; a0 = i / n * TAU + k * .4
            for t in th: V += [(math.sin(t + a0) * .753, y0, math.cos(t + a0) * .753), (math.sin(t + a0) * .753, y0 + 1.12, math.cos(t + a0) * .753)]; u = a + (c - a) * (t / w + .5); U += [(u, d), (u, b)]
            f = []; [f.extend([(2 * j, 2 * j + 2, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 1)]) for j in range(7)]; m.add(G(V, f, np.array(U) - .5), **{**CARD, 'rough': .6, 'keep': True, 'ang': 60, 'col': 0xe8e4dc})
    snow(m, [lathe([(.92, 3.1), (.7, 3.25), (.4, 3.42), (.14, 3.5), (.1, 3.6), (0, 3.62)], 36)], .06, .13); m.dump(ground=0, dist=.8)
def signal():
    m = Model('signal'); P_ = dict(col=0x5d666b, rough=.5, metal=.4, layer='grime', scale=1); B_ = dict(col=0x1d2320, rough=.45, layer='plastic', scale=3, coat=.2); m.add(tube([(0, 0, 0), (0, 3.6, 0)], .055, 12), **P_); m.add(lathe([(0, 0), (.13, 0), (.13, .04), (.07, .1)], 14), **P_)
    def head(x, y, n, cols, s=.1):
        h = s * 2.75 * n; m.add(box(s * 2.7, h, s * 1.9, .025, 2).at(x, y, .0), **B_)
        for i, (c, on) in enumerate(cols): yy = y + h - (i + .5) * h / n; m.add(lathe([(0, .012), (s * .7, .006), (s, 0)][::-1], 18, 'z').at(x, yy, s * .95), c, .15, glow=4.5 if on else 0, coat=.6); a = np.linspace(-2.0, 2.0, 12); v = []; [v.extend([(x + math.sin(q) * s * 1.08, yy + math.cos(q) * s * 1.08, s * .95), (x + math.sin(q) * s * 1.05, yy + math.cos(q) * s * 1.05 - .01, s * (.95 + 1.5 * (.55 + .45 * math.cos(q * .75))))]) for q in a]; f = []; [f.extend([(2 * j, 2 * j + 1, 2 * j + 3), (2 * j, 2 * j + 3, 2 * j + 2)]) for j in range(11)]; m.add(two(G(v, f)), **{**B_, 'lod': 0})
    head(0, 2.75, 3, [(0xff2a18, 1), (0x3a2a08, 0), (0x08301a, 0)]); head(.0, 2.05, 2, [(0xff2a18, 1), (0x08301a, 0)], .075); m.add(box(.1, .16, .07, .015, 2).at(0, 1.0, .07), 0xe8c020, .5); m.light(0, 3.44, .2, .35, 0xff3020, 1.2); snow(m, [box(.27, .82, .19, .02, 1).at(0, 2.75, 0)], .02, .06); m.dump(ground=0)
def bicycle():
    m = Model('bicycle'); F_ = dict(col=0xffffff, tint=1, rough=.3, coat=.7); R_ = .34
    for z in (-.52, .52):
        m.add(ring(R_, .021, 36, 7, 'x').at(0, R_ + .02, z), **RUB); m.add(ring(R_ - .025, .011, 36, 5, 'x').at(0, R_ + .02, z), **{**ALU, 'lod': 1}); m.add(cyl(.02, .09, 8, .003, 'x').at(-.045, R_ + .02, z), **ALU)
        for i in range(18): a = i / 18 * TAU; m.add(tube([(.018 * (-1) ** i, R_ + .02 + math.cos(a + .3) * .018, z + math.sin(a + .3) * .018), (0, R_ + .02 + math.cos(a) * (R_ - .025), z + math.sin(a) * (R_ - .025))], .0016, 3), **{**ALU, 'lod': 0})
        a = np.linspace(-1.9, 1.0, 14) * (1 if z > 0 else -1) ; m.add(tube([(0, R_ + .02 + math.cos(q) * .385, z + math.sin(q) * .385 * (1 if z > 0 else 1)) for q in a], .022, 6, sect=[(1.0, .2), (1.0, -.2), (-1, -.2), (-1, .2)]), **{**F_, 'lod': 1})
    b, s, hd, ht = (0, .29, .06), (0, .78, .22), (0, .86, -.34), (0, .72, -.37)
    for p, q, r in ((b, s, .016), (b, ht, .018), (s, hd, .015), (b, (.05, .36, .52), .009), (b, (-.05, .36, .52), .009), (s, (.05, .36, .52), .008), (s, (-.05, .36, .52), .008), (hd, ht, .02), (ht, (.05, .36, -.52), .012), (ht, (-.05, .36, -.52), .012)): m.add(tube([p, q], r, 7), **F_)
    m.add(tube([s, (0, .93, .27)], .013, 7), **ALU); sad = shell([(-.13, 0, 0, .03, .03, 2), (-.05, 0, .005, .06, .05, 2.4), (.07, 0, .01, .16, .06, 2.6), (.12, 0, .01, .12, .05, 2.4)], n=16, res=3).at(0, .95, .27); m.add(sad, 0x3a2416, .6, layer='leather', scale=8); m.add(tube([hd, (0, 1.0, -.31)], .012, 7), **ALU); m.add(tube(spline([(-.3, 1.0, -.12), (-.27, 1.03, -.25), (0, 1.0, -.33), (.27, 1.03, -.25), (.3, 1.0, -.12)], 5), .011, 7), **CHROME)
    for x in (-1, 1): m.add(tube([(x * .3, 1.0, -.14), (x * .3, .995, -.03)], .016, 7), 0x3a2416, .7, lod=1)
    m.add(ring(.09, .006, 20, 4, 'x').at(.05, .29, .06), **ALU); m.add(tube([(.05, .38, .06), (.05, .41, .52)], .006, 4), **{**STEEL, 'lod': 1}); m.add(tube([(.05, .20, .06), (.05, .31, .52)], .006, 4), **{**STEEL, 'lod': 1})
    for x, d in ((1, 1), (-1, -1)): m.add(tube([(x * .05, .29, .06), (x * .07, .29 - d * .12, .02)], .008, 5), **ALU); m.add(box(.08, .02, .06, .005, 1, True).at(x * .11, .29 - d * .12, .02), **PLAST)
    bk = []; 
    for y, k in ((.72, .8), (.82, .9), (.94, 1)): p = superring(.36 * k, .28 * k, 5, 20); bk.append(tube([(q[0], y, -.62 + q[1]) for q in p], .008, 5, closed=True))
    for q in superring(.34, .26, 5, 20): bk.append(tube([(q[0] * .8, .72, -.62 + q[1] * .8), (q[0], .94, -.62 + q[1])], .005, 4))
    m.add(join(bk), 0xa87a48, .8, lod=1); m.add(lathe([(0, 0), (.03, 0), (.036, .03), (.02, .06)], 12, 'z').at(0, .86, -.5, 0, math.pi), **CHROME); snow(m, [sad], .02, .05, lod=1); m.dump(ground=0)

# ---- trees ------------------------------------------------------------------------
def linden(k):
    """leafless street linden, 9 m: tall oval crown, trunk clear to 2.4 m"""
    m = Model('linden%d' % k); rng = np.random.default_rng(40 + k); H = 9.; B = dict(col=0x51483f, rough=.92, layer='bark', ang=80); seg = {0: [], 1: [], 2: []}; tips = []; sn = []; tw = []
    def grow(p, d, l, r, dep):
        n = [7, 5, 4, 3, 2][dep]; pts = [p]; dd = d.copy()
        for i in range(n): dd = dd + rng.normal(0, [.04, .10, .13, .16, .2][dep], 3) + np.array([0, [.0, .08, .06, .03, -.02][dep], 0]); dd /= np.linalg.norm(dd); pts.append(pts[-1] + dd * l / n)
        pts = np.array(pts); rr = np.linspace(r, r * [.55, .42, .36, .35, .3][dep], n + 1)
        if dep == 0: rr[0] *= 1.5; rr[1] *= 1.05
        sg = [12, 7, 4, 3, 3][dep]; g = tube(pts, rr, sg, caps=False); g.uv = g.uv * [1.0, 1.0]; seg[0].append((g, 2 if dep < 2 else 1 if dep < 4 else 0)); 
        if 0 < dep < 4 and abs(d[1]) < .92: sn.append((pts, rr, dep))
        if dep >= 3: tips.append(pts[-1])
        if dep >= 2:
            for i in range([0, 0, 2, 2, 2][dep]): q = rng.uniform(.35, 1) * n; i0 = min(int(q), n - 1); c = pts[i0] + (pts[i0 + 1] - pts[i0]) * (q - i0); a = pts[i0 + 1] - pts[i0]; a /= np.linalg.norm(a); a = a + rng.normal(0, .55, 3); tw.append((c, a / np.linalg.norm(a), rng.uniform(.65, 1.15) * (1.1 if dep < 4 else .95)))
        if dep == 4: return
        nc = [9, 6, 5, 3][dep]
        for i in range(nc):
            t = [.30 + .70 * (i + .5) / nc, .28 + .72 * (i + .6) / nc, .25 + .75 * (i + .6) / nc, .3 + .7 * (i + .7) / nc][dep]; q = min(t * n, n - 1e-3); i0 = int(q); c = pts[i0] + (pts[i0 + 1] - pts[i0]) * (q - i0); ax = pts[i0 + 1] - pts[i0]; ax /= np.linalg.norm(ax); a = i * 2.4 + rng.uniform(-.4, .4); u = np.cross(ax, [.3, .1, .9]); u /= np.linalg.norm(u); w = np.cross(ax, u); sp = [1.0 - .5 * t, .8, .85, .9][dep]; nd = ax + (u * math.cos(a) + w * math.sin(a)) * sp * 1.1; nd /= np.linalg.norm(nd)
            grow(c, nd, l * [.42 * (1.15 - .55 * abs(t - .5)), .52 * (1.2 - .6 * t), .5 * (1.2 - .5 * t), .5][dep] * rng.uniform(.85, 1.15), np.interp(q, range(n + 1), rr) * [.42, .5, .55, .6][dep], dep + 1)
    grow(np.array([0, -.05, 0.]), np.array([0, 1., 0]), 7.2, .155, 0)
    for lv in (0, 1, 2):
        g = [x for x, l in seg[0] if l == lv]; m.add(join(g), **{**B, 'scale': 1.1}, lod=lv, noao=lv < 2)
    a, b, c, d = CR['twig']; V, F, U = [], [], []
    for i, (p, x, l) in enumerate(tw):
        if i % 1: continue
        z = np.cross(x, [0, 1, 0]); z /= np.linalg.norm(z) + 1e-6; y = np.cross(z, x) if i % 2 else z; h = l * .6; k0 = len(V); V += [p - y * h / 2, p + x * l - y * h / 2, p + x * l + y * h / 2, p + y * h / 2]; U += [(a, d), (c, d), (c, b), (a, b)]; F += [(k0, k0 + 1, k0 + 2), (k0, k0 + 2, k0 + 3)]
    print('twigs', len(tw)); lod2 = len(F) // 3 // 2 * 2; cg = lambda f: G(V, f, np.array(U) - .5); m.add(two(cg(F[:lod2])), **CARD, lod=2, noao=True, keep=True, ang=5); m.add(two(cg(F[lod2:])), **CARD, lod=1, noao=True, keep=True, ang=5)
    st = {1: [], 0: []}
    for pts, rr, dep in sn:
        if dep > 3: continue
        q = pts.copy(); q[:, 1] += rr * .75; st[1 if dep < 3 else 0].append(tube(q, np.maximum(rr * .85, .014), 5 if dep < 3 else 3, caps=dep < 3))
    for l, g in st.items(): g and m.add(join(g), **SNOW, group='snow', lod=l, noao=True)
    m.meta['tips'] = [[round(float(c), 2) for c in t] for t in tips[::4]]; m.dump(ground=0, dist=.8)
def fir(k, h=7.):
    """Nordmann fir: whorls of drooping boughs made of many needle sprays around a real trunk"""
    m = Model('fir%d' % k); rng = np.random.default_rng(70 + k); m.add(tube([(0, -.05, 0), (.02, h * .4, 0), (0, h * .97, 0)], [h * .02, h * .013, h * .002], 9), 0x5a4a3c, .92, layer='bark', scale=1.6, lod=2); G0 = {0: [], 1: [], 2: []}; NS = []; SP = {}; limb = []; pts_l = []
    n = 15; y = .055 * h; lev = 0; sh = [1., .9, 1.08][k]
    while y < h * .965:
        t = (y - .05 * h) / (.95 * h); R = h * .32 * sh * (1 - t) ** .95 + .05; nb = max(5, int(11 - 6 * t)); a0 = rng.random() * TAU
        for i in range(nb):
            a = a0 + (i + rng.uniform(-.2, .2)) / nb * TAU; r = R * rng.uniform(.82, 1.1); up = -.30 + .75 * t + rng.uniform(-.08, .08); d = np.array([math.sin(a), up, math.cos(a)]); d /= np.linalg.norm(d); o = np.array([0, y, 0]); limb.append(tube([o, o + d * r * .55, o + d * r * .8 + [0, .03, 0]], [.018 * (1.3 - t), .009, .003], 3, caps=False)); side = np.cross(d, [0, 1, 0]); side /= np.linalg.norm(side)
            L_ = r * .62; items = [(d, .46, 1.0, 0)]
            for q, sp in ((.20, .95), (.55, .8)): items += [(d + side * s * sp, q, .80 * (1.15 - q * .6), 1 if q > .3 else 0) for s in (-1, 1)]
            items += [(d + np.array([0, .5, 0]) + side * rng.uniform(-.4, .4), .3, .75, 1), (d * .8 - np.array([0, .55, 0]) + side * rng.uniform(-.5, .5), .42, .7, 1)]
            for j, (x, q, k2, lv) in enumerate(items):
                x = x + rng.normal(0, .08, 3); x /= np.linalg.norm(x); p = o + d * r * q; z = np.cross(x, [0, 1, 0]) + np.array([0, rng.uniform(-.55, .55), 0]); z -= x * z.dot(x); z /= np.linalg.norm(z); yv = np.cross(z, x); M_ = np.eye(4); M_[:3, 0], M_[:3, 1], M_[:3, 2] = x, yv, z; M_[:3, 3] = p; l = max(L_ * k2, .15); dr = rng.uniform(.1, .3); g = spray(l, l * .52, int(rng.integers(3)), dr, 2 if lv == 0 else 1).t(M_); LV = 2 if (k2 == 1.0) else 1 if lv == 0 else 0; G0[LV].append(g)
                if j != 6 and (j == 0 or rng.random() < .62): NS.append((LV, spray(l * .97, l * .5, 0, dr, 2 if lv == 0 else 1, 'firs').t(M_).at(0, .012 + .012 * l, 0)))
            pts_l.append(o + d * r * rng.uniform(.75, 1.0) + [0, .05, 0])
        y += h * (.050 - .022 * t); lev += 1
    core = lathe([(.02, h * .93)] + [(h * .32 * sh * (1 - t) ** .95 * (.26 if i % 2 else .36), (.05 + .95 * t) * h) for i, t in enumerate(np.linspace(.9, .03, 15))] + [(.05, h * .09)], 9); m.add(core.map(lambda q: q + np.stack([vnoise(q, 3, 1), 0 * q[:, 0], vnoise(q, 3, 2)], -1) * .12), 0x14261a, .95, lod=2, noao=True, layer='fur', scale=2)
    for i in range(4): a = i / 4 * TAU; x = np.array([math.sin(a) * .13, 1, math.cos(a) * .13]); x /= np.linalg.norm(x); z = np.cross(x, [math.cos(a), 0, -math.sin(a)]); M_ = np.eye(4); z = np.array([math.cos(a), 0, -math.sin(a)]); M_[:3, 0], M_[:3, 1], M_[:3, 2] = x, np.cross(z, x), z; M_[:3, 3] = (0, h * .90, 0); G0[2].append(spray(h * .11, h * .028, i, 0, 1).t(M_))
    m.add(join(limb), 0x4a3c30, .9, lod=0, noao=True)
    def shade(P, N): r = np.hypot(P[:, 0], P[:, 2]); t = np.clip(P[:, 1] / h, 0, 1); R = h * .32 * sh * (1 - t) ** .95 + .05; return (.60 + 1.15 * np.clip(r / R, 0, 1) ** 1.3)[:, None] * [1, 1, 1.]
    def soft(g): c = g.v[g.f]; n0 = c - np.stack([0 * c[..., 0], c[..., 1] * .92 + .0, 0 * c[..., 0]], -1); n0 = n0 / np.maximum(np.linalg.norm(n0, axis=2, keepdims=True), 1e-6) + [0, .55, 0]; return n0 / np.linalg.norm(n0, axis=2, keepdims=True)
    for lv in (2, 1, 0): g = join(G0[lv]); g = two(g); m.add(g, **{**CARD, 'rough': .7}, lod=lv, keep=True, noao=True, nrm=soft(g), vcol=shade)
    for lv in (2, 1, 0):
        g = [q for l, q in NS if l == lv]
        if g: g = join(g); m.add(g, **{**CARD, 'rough': .8, 'col': 0xf2f6fc}, group='snow', lod=lv, keep=True, noao=True, nrm=soft(g))
    for i, p in enumerate(pts_l): 
        if i % 1 == 0: m.light(*(p * [1.02, 1, 1.02]), .12, FAIRY[i % 3], 1.3)
    m.meta['h'] = h; print('fir lights', len(pts_l), {k: sum(len(g.f) for g in v) for k, v in G0.items()}); m.dump(ground=None)

# ---- market stall, opening towards -x ----------------------------------------------
def stall(k):
    m = Model('stall%d' % k); rng = np.random.default_rng(20 + k); w, d, h = 5., 2.6, 2.5; WD = [dict(col=0x8a5a34, rough=.8, layer='planks', scale=.55), dict(col=0x7a4c2a, rough=.8, layer='planks', scale=.55), dict(col=0x94683e, rough=.8, layer='planks', scale=.55)][k]; BM = dict(col=[0x5d3a20, 0x4f3018, 0x6b4526][k], rough=.75, layer='wood', scale=1.2)
    def pb(g, **q): g.uv = None; m.add(g, **{**WD, **q})
    pb(box(.07, 1.0, w, .006, 1).at(-d / 2, 0, 0)); pb(box(.06, h, w, .005, 1).at(d / 2, 0, 0)); pb(box(d, .06, w, .004, 1).at(0, .0, 0))
    for s in (-1, 1): pb(box(d, h, .06, .005, 1).at(0, 0, s * w / 2))
    for z in (-w / 2, -w / 6 * 1.02, w / 6 * 1.02, w / 2):
        m.add(box(.1, h, .1, .012, 1).at(-d / 2, 0, z), **BM); m.add(tube([(-d / 2, h - .5, z), (-d / 2 - .55, h + .02, z)], .035, 4), **{**BM, 'lod': 1})
        for q in ((-1, 1) if abs(z) < w / 2 - .1 else (1 if z < 0 else -1,)): m.add(tube([(-d / 2, h - .32, z), (-d / 2, h - .02, z + q * .3)], .03, 4), **{**BM, 'lod': 0})
    for y in (.05, .52, .95): m.add(box(.05, .09, w, .008, 1).at(-d / 2 - .045, y, 0), **BM)
    for z in np.linspace(-w / 2, w / 2, 6)[:-1]: m.add(tube([(-d / 2 - .05, .12, z + .06), (-d / 2 - .05, .95, z + .94)], .028, 4), **{**BM, 'lod': 1})
    m.add(box(.62, .055, w + .1, .012, 2).at(-d / 2 - .02, 1.0, 0), **{**BM, 'col': 0x9a6a3c}); m.add(box(.08, .12, w + .1, .012, 1).at(-d / 2, h - .06, 0), **BM)
    # roof: two slopes with thickness, barge boards
    hw, rh = (d + 1.5) / 2, 1.15; sl = math.atan2(rh, hw); ln = math.hypot(hw, rh); RF = [dict(col=0x6b5444, rough=.85, layer='shingle', scale=.8), dict(col=0xffffff, rough=.7, layer='wool', scale=1.5), dict(col=0x3f5a48, rough=.85, layer='shingle', scale=.8)][k]; roofs = []
    for s in (-1, 1):
        g = box(ln + .06, .07, w + .7, .008, 1, True); 
        if k == 1: # striped canvas
            g = None; n = 14
            for i in range(n):
                z0 = -(w + .7) / 2 + (i + .5) * (w + .7) / n; q = box(ln + .06, .03, (w + .7) / n, 0, 1, True).at(0, 0, z0).at(0, 0, 0, 0, 0, -s * sl).at(s * hw / 2, h + rh / 2 + .02, 0); roofs.append(q); m.add(q, **{**RF, 'col': 0xb3201c if i % 2 else 0xf0ebe0}); a = np.linspace(0, math.pi, 7); v = [(s * (hw + .03), h - .02, z0 - (w + .7) / n / 2 * -math.cos(q2) * -1) for q2 in a]; V = [(s * (hw + .02), h + .0, z0)] + [(s * (hw + .02), h - .02 - math.sin(q2) * .14, z0 + math.cos(q2) * (w + .7) / n / 2) for q2 in a]; f = [(0, j + 1, j + 2) for j in range(6)]; m.add(two(G(V, f)), **{**RF, 'col': 0xb3201c if i % 2 else 0xf0ebe0}, lod=1)
        else: q = g.at(0, 0, 0, 0, 0, -s * sl).at(s * hw / 2, h + rh / 2 + .02, 0); q.uv = None; roofs.append(q); v = q.v; t = (s * hw - v[:, 0]) / (s * hw); q.uv = np.stack([v[:, 2], t * ln], -1); m.add(q, **RF)
        for z in (-1, 1): m.add(box(ln + .1, .15, .04, .008, 1, True).at(0, 0, 0, 0, 0, -s * sl).at(s * hw / 2, h + rh / 2, z * (w / 2 + .36)), **BM)
    m.add(box(.1, .1, w + .74, .02, 1, True).at(0, h + rh + .05, 0), **{**BM, 'lod': 1})
    for z in (-1, 1): g = prism([(-d / 2 - .1, 0), (d / 2 + .1, 0), (0, rh * .93)], .05, 0).at(0, h, z * w / 2); pb(g)
    snow(m, roofs, .1, .16, up=.3, gap=.3, edge=.2, lod=2)
    # inside: lit back wall, shelves, lamps
    m.add(box(.02, 1.45, w - .16, 0, 1).at(d / 2 - .06, 1.0, 0), 0xb07a48, .8, glow=.55, layer='planks', scale=.55, lod=2, noao=True)
    for s in (-1, 1): m.add(box(d - .16, 1.45, .012, 0, 1).at(0, 1.0, s * (w / 2 - .04)), 0xa06c40, .8, glow=.42, layer='planks', scale=.55, lod=1, noao=True)
    m.add(box(d - .16, .012, w - .16, 0, 1).at(0, .985, 0), 0x7a4c2a, .8, glow=.3, lod=1, noao=True)
    for y in (1.3, 1.72, 2.12): m.add(box(.3, .03, w - .2, .004, 1).at(d / 2 - .22, y, 0), **{**BM, 'col': 0x9a6a3c, 'lod': 1})
    for z in (-1.6, 0, 1.6): m.add(lathe([(0, .0), (.02, 0), (.035, .02), (.16, -.09), (.165, -.10)][::-1], 16).at(-.35, 2.32, z), 0x9c1a18, .4, coat=.5, lod=1); m.add(ball(.05, 10).at(-.35, 2.2, z), 0xffd9a0, glow=8, lod=1); m.add(tube([(-.35, 2.32, z), (-.35, 2.95, z)], .006, 4), 0x111111, .6, lod=0); m.light(-.35, 2.18, z, .55, 0xffc070, .8)
    front = -d / 2 - .24
    def spread(x, y, n, fn, z0=-w / 2 + .3, z1=w / 2 - .3):
        for i in range(n): fn(x, y, z0 + (z1 - z0) * (i + .5) / n, i)
    REDS = [0xb3201c, 0xd8a33a, 0x2f6a3e, 0x1f4a86, 0xe8e4da]
    if k == 0: # mulled wine
        def mug(x, y, z, i): c = [0x8c1a18, 0x1f3f78, 0x8c1a18, 0x2a5a38][i % 4]; m.add(lathe([(0, 0), (.036, 0), (.041, .01), (.043, .09), (.038, .09), (.036, .02), (0, .02)], 14).at(x, y, z), c, .18, coat=.8, lod=1); m.add(tube([(x, y + .075, z + .04), (x, y + .07, z + .072), (x, y + .03, z + .07), (x, y + .02, z + .042)], .007, 5), c, .18, coat=.8, lod=0); m.add(cyl(.036, .002, 12, 0).at(x, y + .078, z), 0x3a0610, .1, lod=0)
        for r in range(3): spread(d / 2 - .22, (1.33, 1.75, 2.15)[r], 22, mug)
        spread(front, 1.055, 9, mug, -2.2, -.2)
        for z in (.55, 1.15): m.add(lathe([(0, 0), (.2, 0), (.22, .03), (.22, .34), (.235, .36), (.235, .385), (.17, .42), (.03, .44), (.03, .47), (0, .48)], 28).at(-d / 2 + .1, 1.055, z), 0xc77a45, .22, 1, layer='brushed', scale=3); m.add(cyl(.018, .07, 10, .003, 'x').at(-d / 2 - .19, 1.12, z), **{**CHROME, 'lod': 0}); m.light(-d / 2, 1.6, z, .3, 0xffc890, .3)
        for i in range(7): z = 1.75 + (i % 4) * .13; m.add(ball(.042, 12).at(front + (i % 2) * .1 - .02, 1.10 + (.06 if i > 3 else 0), z + (i > 3) * .06), 0xe07a18, .5, layer='leather', scale=20, lod=1)
        sg = 0
    if k == 1: # gingerbread, roasted almonds
        for i in range(15): z = -2.2 + i * .315; s_ = .30 if i % 3 else .36; m.add(two(card('heart%d' % (i % 4), s_, s_)).at(0, 0, 0, 0, -math.pi / 2 + rng.uniform(-.25, .25), rng.uniform(-.1, .1)).at(-d / 2 - .06, 2.0 - .04 * (i % 2), z), **{**CARD, 'rough': .6, 'keep': True, 'lod': 1, 'ang': 5}); m.add(tube([(-d / 2 - .06, 2.12, z), (-d / 2, 2.42, z)], .003, 3), 0xc02a20, .7, lod=0)
        def jar(x, y, z, i): c = [0x8a4a22, 0xd8b070, 0xa83020, 0xf0e2c0, 0x5a2a16][i % 5]; m.add(cyl(.07, .15, 14, .012).at(x, y, z), c, .5, layer='concrete', scale=9, coat=.7, lod=1); m.add(cyl(.066, .03, 14, .006).at(x, y + .15, z), 0xb0221c, .4, coat=.5, lod=0)
        for r in range(3): spread(d / 2 - .22, (1.33, 1.75, 2.15)[r], 17, jar)
        for j in range(5):
            z = -1.9 + j * .55; m.add(box(.4, .05, .48, .01, 1).at(front + .08, 1.055, z), **{**BM, 'col': 0xb88a55, 'lod': 1})
            for i in range(6): m.add(card('cookie%d' % ((i + j) % 4), .15, .15).at(0, 0, 0, -math.pi / 2, i * 1.1).at(front - .04 + (i % 2) * .16 + .04, 1.112 + i * .002, z - .15 + (i // 2) * .15), **{**CARD, 'keep': True, 'lod': 0})
        cone = lathe([(0, 0), (.055, .17), (.05, .17), (0, .02)], 10)
        for i in range(8): m.add(cone.at(front + .02 + (i % 2) * .14, 1.07, 1.1 + i * .13), 0xf0ebe0 if i % 2 else 0xb3201c, .6, lod=1); m.add(ball(.05, 8, .6).at(front + .02 + (i % 2) * .14, 1.24, 1.1 + i * .13), 0x6b3418, .4, layer='concrete', scale=20, coat=.5, lod=1)
        sg = 1
    if k == 2: # wood craft and glass balls
        def bauble(x, y, z, i): c = [0xb3201c, 0xd8a33a, 0x1f5a86, 0x2f7a4a, 0xc9ced3][(i * 3) % 5]; m.add(ball(.055, 14).at(x, y + .055, z), c, .08, .5, coat=1, lod=1); m.add(cyl(.012, .02, 8, .002).at(x, y + .108, z), 0xe0c060, .3, 1, lod=0)
        for r in range(3): spread(d / 2 - .22, (1.33, 1.75, 2.15)[r], 24, bauble)
        def star(x, y, z, i): p = [(math.sin(j / 10 * TAU) * (.13 if j % 2 == 0 else .055), math.cos(j / 10 * TAU) * (.13 if j % 2 == 0 else .055)) for j in range(10)]; m.add(prism(p, .012, .002).at(0, 0, 0, 0, math.pi / 2).at(x, y, z), 0xe8c890, .7, layer='wood', scale=3, lod=1)
        spread(-d / 2 - .05, 2.02, 11, star)
        def nut(x, y, z, i): c = [0xb3201c, 0x1f4a86, 0x2f6a3e][i % 3]; m.add(lathe([(0, 0), (.045, 0), (.045, .03), (.03, .04), (.032, .13), (.045, .14), (.045, .24), (.03, .25), (.036, .27), (.038, .33), (.03, .345)], 12).at(x, y, z), c, .4, coat=.4, lod=1, vcol=lambda P, N: np.where((P[:, 1:2] > y + .25) & (P[:, 1:2] < y + .335), [[1.6, 7, 6]] if i % 3 == 0 else [[6, 2.4, 1.2]], 1.)); m.add(cyl(.04, .07, 12, .004).at(x, y + .34, z), 0x15161a, .4, lod=1)
        spread(front + .06, 1.055, 14, nut, -2.2, 1.2); m.add(lathe([(0, 0), (.16, 0), (.16, .02), (.02, .03), (.015, .5), (0, .5)], 16).at(front + .06, 1.055, 1.8), **{**BM, 'lod': 1})
        for i in range(8): a = i / 8 * TAU; m.add(box(.15, .003, .05, 0, 1, True).at(.1, 0, 0, .5).at(0, 0, 0, 0, a).at(front + .06, 1.55, 1.8), 0xe8c890, .6, lod=0)
        for a in range(4): b = a / 4 * TAU; m.add(cyl(.012, .07, 8, .002).at(front + .06 + math.sin(b) * .13, 1.08, 1.8 + math.cos(b) * .13), 0xf4efe2, .6, lod=0); m.light(front + .06 + math.sin(b) * .13, 1.17, 1.8 + math.cos(b) * .13, .1, 0xffc060, 1.4)
        sg = 3
    m.add(box(.03, .46, 2.36, .008, 1, True).at(-d / 2 - .74, h + .42, 0, 0, 0, .25), **BM); m.add(card('sign%d' % sg, 2.28, .42).at(0, 0, 0, 0, -math.pi / 2).at(-.018, 0, 0).at(-d / 2 - .74, h + .42, 0, 0, 0, .25), **{**CARD, 'keep': True, 'glow': .5})
    # fir garland with lights along the eaves, wreaths
    n = 40; z = np.linspace(-w / 2 - .32, w / 2 + .32, n); g = np.stack([np.full(n, -hw - .02), h + .0 - .09 * np.abs(np.sin((z + w / 2) / w * math.pi * 4)), z], -1); fir_garland(m, g, .30, 150, 6 + k, lod=1, face=(-1, -.2, 0)); m.add(tube(g, .035, 5), 0x1f3f28, .9, lod=2, layer='fur', scale=4)
    for i in range(1, n, 2): e = g[i] + [-.07, -.05, 0]; m.add(ball(.017, 6).at(*e), 0xffd28a, glow=7, lod=0); m.light(*e, .16, FAIRY[i % 3], 1.5)
    for i in range(6): e = g[3 + i * 7] + [-.05, -.1, 0]; m.add(ball(.05, 10).at(*e), [0xb3201c, 0xd8a33a][i % 2], .1, .4, coat=1, lod=0)
    for s in (-1, 1): wreath(m, np.array([-d / 2 - .1, 1.75, s * (w / 2 - .02)]) * [1, 1, 1], .22, -math.pi / 2, lod=0, lights=6)
    m.meta['size'] = [d + 1.5, h + rh, w + .7]
    for p in m.parts:  # the lamps inside light the goods, the counter and the lining; painted in as a faint own light
        if p['group'] == 'body' and not p['glow'] and p['metal'] < .5:
            c = p['g'].v.mean(0); e = np.ptp(p['g'].v, axis=0)
            if c[0] > -d / 2 - .45 and .98 < c[1] < 2.45 and e[1] < 1.2 and abs(c[2]) < w / 2 + .05: p['glow'] = .6 if c[0] > 0 else .42; p['coat'] = 0
    m.dump(ground=0, dist=.9, rays=40)

def sleep_(): pass
if __name__ == '__main__':
    J_ = {'lamp': lamp, 'barrier': barrier, 'bench': bench, 'bin': bin_, 'bollard': bollard, 'litfass': litfass, 'signal': signal, 'bicycle': bicycle, **{f'linden{i}': (lambda i=i: linden(i)) for i in range(3)}, **{f'fir{i}': (lambda i=i: fir(i, [7., 7., 7.][i])) for i in range(3)}, **{f'stall{i}': (lambda i=i: stall(i)) for i in range(3)}}
    for n in sys.argv[1:] or J_: J_[n]()
