"""The racing kart: frame, bodywork, seat, engine, running gear, Christmas trim; wheels and steering wheel."""
from lib import *
ALU = dict(col=0xc9ced3, rough=.28, metal=1, layer='brushed', scale=9)
STEEL = dict(col=0x8f969c, rough=.34, metal=1, layer='brushed', scale=9)
CHROME = dict(col=0xe6eaee, rough=.08, metal=1)
FRAME = dict(col=0x2b2f35, rough=.32, metal=.55, layer='grime', scale=2.5, coat=.35)
PLAST = dict(col=0x17181b, rough=.55, layer='plastic', scale=7)
RUB = dict(col=0x141517, rough=.82, layer='rubber', scale=5)
CAST = dict(col=0x7d8388, rough=.5, metal=.9, layer='concrete', scale=7)
BODY = dict(col=0xffffff, rough=.3, tint=1, coat=1, ang=55); TRIM = dict(col=0xffffff, rough=.32, tint=2, coat=.85, ang=55)
BLACKP = dict(col=0x101114, rough=.28, coat=.6, ang=55)
CARBON = dict(col=0x232529, rough=.4, coat=.6, layer='nylon', scale=34, ang=55)

def kart():
    m = Model('kart'); R = .0185
    # ---- frame: main rails, cross members, bumper loops
    rail = bend([(.17, .135, -1.02), (.2, .135, -.72), (.33, .13, -.52), (.35, .13, .2), (.3, .135, .5), (.3, .135, 1.0)], .16, 7)
    m.both(tube(rail, R, 12), **FRAME)
    for z, x, y in ((-.98, .18, .135), (-.6, .29, .13), (-.18, .35, .125), (.24, .345, .125), (.96, .3, .135)): m.add(tube([(-x, y, z), (x, y, z)], R * .92, 10), **FRAME)
    m.both(tube(bend([(.2, .135, -.74), (.42, .15, -.78), (.545, .19, -.78)], .08, 5), R * 1.05, 10), **FRAME)
    m.both(tube(bend([(.35, .13, -.36), (.68, .15, -.36), (.7, .15, .3), (.35, .13, .3)], .09, 6), R * .72, 8), **{**STEEL, 'lod': 1})
    m.add(tube(bend([(-.18, .16, -1.0), (-.24, .17, -1.2), (.24, .17, -1.2), (.18, .16, -1.0)], .08, 6), R * .72, 8), **{**STEEL, 'lod': 1})
    for x in (-.35, .35):
        for z in (-.36, .3): m.add(cyl(.028, .05, 14, .003, 'x').at(x - .025, .13, z), **{**ALU, 'lod': 0})
    # floor tray with drain slots, foot well
    m.add(box(.6, .006, .84, .002, 1).at(0, .108, -.56), col=0x9aa1a7, rough=.42, metal=1, layer='brushed', scale=4)
    m.add(box(.5, .02, .012, .003, 1).at(0, .112, -.97), **ALU)
    # ---- side pods: sculpted loft with an undercut groove, intake and stripe
    def groove(p):
        x, y, z = p.T; w = np.clip((z + .52) / .16, 0, 1) * np.clip((.46 - z) / .16, 0, 1); out = np.clip((x - .64) / .06, 0, 1); yy = .205 + .05 * (z + .1); p[:, 0] = x - .038 * w * out * np.exp(-((y - yy) / .034) ** 2); p[:, 1] += .02 * np.clip(z / .4, 0, 1) ** 2 * (y > .2); return p
    pod = Surf([(-.53, .66, .205, .13, .07, 2.6), (-.49, .665, .215, .235, .15, 3), (-.36, .665, .23, .28, .22, 3.4), (-.1, .66, .235, .285, .245, 3.4), (.2, .655, .24, .285, .25, 3.3), (.36, .645, .245, .255, .225, 3), (.44, .635, .25, .16, .14, 2.6), (.465, .63, .25, .08, .07, 2.4)], 34, 5, groove)
    m.both(pod.mesh(), **BODY)
    m.both(pod.patch(.1, .93, .45, .95, .002, 26, 7, .1), **TRIM); m.both(pod.patch(.12, .88, 1.05, 1.13, .002, 26, 3, .1), **{**TRIM, 'lod': 1})
    m.both(pod.patch(.2, .85, -.28, .02, .0015, 24, 5), **BLACKP)
    for i in range(4): m.both(box(.006, .05, .03, .003, 1).at(.79, .215, -.33 + i * .05, 0, 0, .25), **{**PLAST, 'lod': 0})
    m.both(tube([(.56, .115, -.5), (.75, .115, -.44), (.78, .115, .3), (.6, .12, .42)], .012, 8), **PLAST)
    # ---- nose fairing: low, wide spoiler with a raised centre
    def noseshape(p):
        x, y, z = p.T; a = np.abs(x) / .68; p[:, 2] = z + .3 * a ** 2.4 * 1.0; c = np.exp(-(x / .24) ** 2); p[:, 1] = y + c * .075 * np.clip((y - .1) / .1, 0, 1) - .012 * a ** 4; p[:, 2] -= .05 * c; g = np.exp(-((np.abs(x) - .3) / .05) ** 2) * np.clip((y - .2) / .05, 0, 1); p[:, 1] -= .022 * g; return p
    nose = Surf([(-.68, -1.19, .17, .07, .09, 2.6), (-.655, -1.19, .175, .16, .15, 3), (-.5, -1.19, .18, .235, .17, 3, 5), (-.25, -1.19, .185, .27, .185, 2.8, 5), (0, -1.19, .19, .28, .2, 2.7, 5), (.25, -1.19, .185, .27, .185, 2.8, 5), (.5, -1.19, .18, .235, .17, 3, 5), (.655, -1.19, .175, .16, .15, 3), (.68, -1.19, .17, .07, .09, 2.6)], 30, 5, noseshape, 'x')
    m.add(nose.mesh(), **BODY)
    for a, b in ((.06, .26), (.74, .94)): m.add(nose.patch(a, b, 1.75, 2.35, .002, 18, 7), **TRIM)
    m.add(nose.patch(.05, .95, 2.75, 3.35, .002, 60, 6), **BLACKP)
    m.add(tube([(-.66, .092, -.98), (-.42, .092, -1.22), (-.15, .09, -1.35), (.15, .09, -1.35), (.42, .092, -1.22), (.66, .092, -.98)], .016, 8), **PLAST)
    for s in (-1, 1):  # headlamps sunk into the nose
        o = (s * .33, .255, -1.235); m.add(lathe([(.05, 0), (.062, .012), (.066, .05), (.05, .1), (0, .11)], 24, 'z').t(np.diag([1, 1, 1, 1.])).at(*o, .1, s * -.12), **{**BLACKP}); m.add(lathe([(0, -.004), (.03, -.002), (.045, .004), (.052, .014)][::1], 22, 'z').at(o[0], o[1] + .001, o[2] - .003, .1, s * -.12), col=0xfff1d6, rough=.05, glow=5, coat=1); m.add(ring(.054, .006, 24, 6, 'z').at(*o, .1, s * -.12), **CHROME)
    # ---- front panel in front of the wheel with race number plate
    def nas(p):
        x, y, z = p.T; t = np.clip((y - .24) / .42, 0, 1); p[:, 2] = z + .16 * t + 1.1 * x * x + .05 * t * t; p[:, 0] = x * (1 - .28 * t ** 2 + .1 * np.sin(t * 3.14)); return p
    ps = []; H = np.linspace(0, 1, 13)
    for t in H: w = .34 + .02 * math.sin(t * 3); ps.append([(q[0], .24 + .42 * t, -.80 + q[1]) for q in superring(w * (1 if .06 < t < .94 else .93), .032 if .03 < t < .97 else .016, 6, 20)])
    m.add(outward(loft(ps)).map(nas), **BODY)
    m.parts[-1]['keep'] = True
    def plate(x0, x1, y0, y1, off, n=9): X, Y = np.meshgrid(np.linspace(x0, x1, n), np.linspace(y0, y1, n), indexing='ij'); g = G(np.stack([X.ravel(), Y.ravel(), np.full(X.size, -.8165 - off)], -1), np.array(quads(n, n))[:, ::-1]); return g.map(nas)
    m.add(plate(-.105, .105, .37, .56, .003), col=0xf6f6f2, rough=.35, coat=.7, keep=True); m.add(plate(-.15, .15, .275, .335, .003), **{**TRIM, 'keep': True}); m.add(plate(-.13, .13, .59, .625, .003), **{**TRIM, 'keep': True})
    for x in (-.12, .12):
        for y in (.355, .575): m.add(bolt(.005, .004).at(0, 0, 0, -math.pi / 2).at(x, y, -.8165).map(nas), **{**ALU, 'lod': 0})
    m.add(tube([(0, .62, -.62), (0, .38, -.66), (0, .15, -.72)], .012, 8), **STEEL)
    # ---- steering column, pedals, track rods, spindles
    m.add(tube([(0, .6, -.1), (0, .165, -.70)], .0115, 10), **STEEL); m.add(cyl(.02, .05, 14, .003).at(0, .36, -.46, .94), **ALU)
    m.both(tube([(.02, .165, -.72), (.44, .185, -.7)], .0075, 8), **CHROME); m.both(ball(.014, 10).at(.45, .185, -.7), **{**ALU, 'lod': 1})
    m.both(box(.05, .14, .075, .012, 2, True).at(.535, .2, -.78), **ALU); m.both(cyl(.016, .17, 14, .003).at(.535, .115, -.78), **STEEL); m.both(cyl(.024, .012, 6, .002).at(.535, .285, -.78), **{**CHROME, 'lod': 0}); m.both(box(.07, .012, .1, .003, 1).at(.49, .18, -.735), **ALU)
    for s in (-1, 1):
        m.add(tube(bend([(s * .19, .125, -.60), (s * .19, .2, -.61), (s * .15, .27, -.62), (s * .235, .27, -.62)], .03, 4), .008, 8), **ALU); m.add(box(.085, .05, .008, .003, 1, True).at(s * .19, .27, -.625, .35), **{**(CAST if s < 0 else TRIM)})
        m.add(tube([(s * .19, .16, -.6), (s * .26, .12, -.7), (s * .3, .13, -.2), (s * .28, .15, .15)], .0045, 6), **{**RUB, 'lod': 1})
    # ---- fuel tank and battery
    tank = shell([(-.56, 0, .195, .1, .08, 4), (-.54, 0, .2, .2, .15, 4), (-.35, 0, .205, .22, .17, 4), (-.27, 0, .2, .2, .15, 4), (-.25, 0, .195, .1, .08, 4)], n=28, res=3); m.add(tank, col=0xe9e6da, rough=.4, layer='plastic', scale=6, coat=.3); m.add(cyl(.032, .025, 20, .004).at(.04, .285, -.45), col=0xc02a20, rough=.4, layer='plastic', scale=20); m.add(tube(bend([(.04, .3, -.38), (.12, .33, -.2), (.3, .16, .05), (.4, .2, .32)], .07, 5), .006, 6), col=0xd8c060, rough=.2, coat=.6, lod=1)
    # ---- seat: bucket shell with wings, padded insert
    def seat(off, wing, top, bot=.0, n=20, m_=26):
        P = []
        prof = spline([(-.16, .155), (-.02, .125), (.19, .125), (.335, .15), (.43, .25), (.48, .42), (.505, .56), (.515, .625)], 5); t = np.linspace(0, 1, len(prof))
        for (z, y), q in zip(prof, t):
            hw = np.interp(q, [0, .25, .5, .72, .9, 1], [.17, .205, .225, .22, .175, .1]) * wing; ed = np.interp(q, [0, .2, .45, .75, 1], [.05, .11, .15, .10, .02]) * wing; nx, ny = (0, 1) if q < .3 else ((-.9, .3) if q > .6 else (-.55, .8)); L_ = math.hypot(nx, ny); row = []
            for a in np.linspace(-1, 1, n): c = abs(a) ** 3.2; row.append((a * hw * (1 - .04 * c), y + ny / L_ * (c * ed + off), z + nx / L_ * (c * ed * .95 + off)))
            P.append(row)
        P = np.array(P); return P
    A, B = seat(0, 1, 1), seat(-.007, 1.03, 1); nu, nv = A.shape[:2]; q = np.array(quads(nu, nv)); sh = G(A.reshape(-1, 3), q[:, ::-1]) + G(B.reshape(-1, 3), q); m.add(sh, **CARBON)
    rim = [*A[0], *A[1:, -1], *A[-1][::-1][1:], *A[1:-1, 0][::-1]]; m.add(tube(np.array(rim), .0075, 6, closed=True), **{**TRIM, 'coat': .5})
    C_ = seat(.02, .8, 1)[3:-4]; mu = C_.shape[0]; w = np.abs(np.sin(np.linspace(0, math.pi * 8, mu)))[:, None, None]; edge = np.clip((1 - np.abs(np.linspace(-1, 1, 20))) * 8, 0, 1)[None, :, None]; C_ = seat(.004, .8, 1)[3:-4] * (1 - edge) + C_ * edge; C_[:, :, 1] += .004 * w[..., 0]; m.add(G(C_.reshape(-1, 3), np.array(quads(mu, 20))[:, ::-1]), col=0x24262b, rough=.85, layer='nylon', scale=22)
    for s in (-1, 1):
        m.add(tube([(s * .19, .3, .39), (s * .3, .135, .62)], .009, 8), **STEEL); m.add(cyl(.016, .012, 14, .002, 'x').at(s * .195, .31, .38), **{**ALU, 'lod': 0})
    # ---- rear axle, bearings, disc, caliper, sprocket, chain
    m.add(cyl(.021, 1.12, 18, .003, 'x').at(-.56, .24, .74), **CHROME)
    for x in (-.3, .3): m.add(box(.03, .13, .1, .012, 2, True).at(x, .215, .74), **ALU); m.add(cyl(.036, .042, 20, .004, 'x').at(x - .021, .24, .74), **STEEL)
    def disc(r0, r1, t, holes, seg=32):
        o = [(r1 * math.cos(a), r1 * math.sin(a)) for a in np.linspace(0, TAU, seg, endpoint=False)]; g = lathe([(r0, -t / 2), (r1, -t / 2), (r1, t / 2), (r0, t / 2), (r0, -t / 2)], seg, 'x'); return g
    m.add(disc(.045, .1, .008, 0).at(-.19, .24, .74), col=0xb9bec2, rough=.25, metal=1, layer='brushed', scale=14, ang=30, keep=True)
    for i in range(16): a = i / 16 * TAU; m.add(cyl(.0065, .0095, 6, 0, 'x').at(-.19475, .24 + math.cos(a) * (.065 + .02 * (i % 2)), .74 + math.sin(a) * (.065 + .02 * (i % 2))), col=0x0a0a0b, rough=.9, lod=0, keep=True)
    m.add(box(.05, .07, .05, .008, 2, True).at(-.19, .325, .70, .3), col=0xc02a20, rough=.35, metal=.4, coat=.6); m.add(tube(bend([(-.19, .35, .69), (-.22, .3, .5), (-.3, .16, .2), (-.2, .16, -.5)], .08, 5), .005, 6), **{**RUB, 'lod': 1})
    teeth = 30; sp = []; 
    for i in range(teeth * 2): a = i / (teeth * 2) * TAU; r = .098 if i % 2 else .09; sp.append((r * math.cos(a), r * math.sin(a)))
    m.add(prism(sp, .005, 0).at(0, 0, 0, 0, math.pi / 2).at(.235, .24, .74), col=0xd8b15a, rough=.3, metal=1, keep=True); 
    c0, c1, r0, r1 = np.array([.24, .74]), np.array([.245, .43]), .094, .035; ch = [(.235, c0[0] + math.cos(a) * r0, c0[1] + math.sin(a) * r0) for a in np.linspace(0, math.pi, 10)] + [(.235, c1[0] - math.cos(a) * r1, c1[1] - math.sin(a) * r1) for a in np.linspace(0, math.pi, 6)]; m.add(tube(np.array(ch), .0075, 6, closed=True), col=0x4a4d50, rough=.4, metal=1)
    gd = [(c0[0] + math.cos(a) * .118, c0[1] + math.sin(a) * .118) for a in np.linspace(-.35, math.pi * .9, 14)] + [(c1[0] + .055, c1[1] - .02), (c1[0] + .035, c1[1] - .06)]; P = []
    for (y, z) in spline(gd, 3): P.append([(.235 - .016, y - .0, z), (.235 + .016, y, z), (.235 + .016, y + .004, z), (.235 - .016, y + .004, z)])
    m.add(outward(loft(P)), **{**TRIM, 'coat': .4})
    # ---- engine: two-stroke with water jacket, head, carburettor and airbox (right side)
    E = (.385, 0, .42); e = lambda g, **k: m.add(g.at(*E), **k)
    e(box(.17, .15, .2, .03, 3).at(0, .13, 0), **CAST); e(cyl(.075, .175, 28, .012, 'x').at(-.0875, .215, 0), **CAST); e(cyl(.055, .02, 24, .004, 'x').at(.085, .215, 0), **{**BLACKP}); 
    for i in range(6): a = i / 6 * TAU; e(bolt(.0055, .006).at(0, 0, 0, 0, 0, -math.pi / 2).at(.088, .215 + .064 * math.cos(a), .064 * math.sin(a)), **{**ALU, 'lod': 0})
    e(box(.13, .13, .13, .022, 3).at(0, .275, -.005), **{**CAST, 'col': 0xa8adb2}); 
    for i in range(5): e(box(.142 - .004 * (i % 2), .007, .142, .003, 1).at(0, .295 + i * .021, -.005), **{**CAST, 'col': 0xb4b9bd, 'lod': 1})
    e(cyl(.062, .035, 28, .009).at(0, .405, -.005), **{**ALU, 'col': 0xc02a20, 'rough': .35, 'coat': .4}); e(cyl(.013, .035, 6, .001).at(0, .44, -.005), col=0xf0ede4, rough=.3); e(cyl(.014, .045, 12, .004).at(0, .455, -.005, .5), **RUB); e(tube(bend([(0, .49, .02), (.0, .53, .06), (-.03, .42, .13), (-.02, .24, .14)], .05, 5), .0055, 6), **{**RUB, 'col': 0xb02218, 'lod': 1})
    for i in range(6): a = i / 6 * TAU + .5; e(bolt(.006, .007).at(.047 * math.cos(a), .44, -.005 + .047 * math.sin(a)), **{**CHROME, 'lod': 0})
    e(cyl(.032, .07, 20, .006, 'z').at(0, .33, -.135), **ALU); e(cyl(.026, .06, 18, .006).at(0, .285, -.115), **ALU); e(shell([(-.4, 0, .36, .1, .07, 3), (-.38, 0, .36, .16, .11, 3.4), (-.2, 0, .355, .16, .12, 3.4), (-.17, 0, .35, .1, .08, 3)], n=28, res=3), **{**PLAST, 'rough': .4}); 
    for s in (-1, 1): e(tube([(s * .035, .4, -.33), (s * .035, .46, -.36), (s * .035, .47, -.4)], .024, 14), **PLAST); e(ring(.024, .004, 16, 6, 'z').at(s * .035, .47, -.4), **{**TRIM, 'lod': 1})
    # exhaust: header, expansion chamber across the back, silencer
    ex = spline([(.385, .33, .49), (.385, .34, .58), (.32, .37, .66), (.17, .395, .69), (0, .4, .695), (-.16, .4, .695), (-.24, .4, .70)], 8); k = np.linspace(0, 1, len(ex)); m.add(tube(ex, np.interp(k, [0, .1, .3, .5, .7, .86, 1], [.024, .024, .034, .056, .056, .03, .024]), 20), col=0xb79a78, rough=.3, metal=1, layer='brushed', scale=6, vcol=lambda P, N: np.where(((P[:, 0:1]) > .2), [[1, .82, .72]], [[1.05, 1.12, 1.25]]) * (1 + .12 * np.sin(P[:, :1] * 90)))
    for x in (.12, -.02): m.add(ring(.0575, .0035, 24, 6, 'x').at(x, .397, .693), **{**STEEL, 'lod': 1})
    sil = spline([(-.24, .4, .70), (-.33, .4, .73), (-.36, .4, .84)], 6); m.add(tube(sil, .024, 14), **STEEL)
    m.add(tube([(-.36, .4, .83), (-.36, .4, 1.06)], .052, 26), **{**ALU, 'rough': .22}); m.add(cyl(.054, .018, 26, .004, 'z').at(-.36, .4, .83), **BLACKP); m.add(cyl(.054, .018, 26, .004, 'z').at(-.36, .4, 1.045), **BLACKP); m.add(lathe([(.019, 0), (.027, .0), (.028, .055), (.022, .056), (.019, .0)], 20, 'z').at(-.36, .4, 1.06), **{**CHROME, 'col': 0xb79a88}); m.add(cyl(.02, .004, 16, 0, 'z').at(-.36, .4, 1.066), col=0x050505, rough=1)
    m.add(box(.012, .09, .05, .004, 1).at(-.36, .27, .95), **{**STEEL, 'lod': 1})
    for x in (.3, .06): m.add(tube([(x, .37 if x < .2 else .35, .69), (x, .15, .66)], .006, 6), **{**STEEL, 'lod': 0})
    # ---- radiator on the left with hoses
    Rr = lambda g: g.at(0, 0, 0, -.35, 0, 0).at(-.37, .31, .27); m.add(Rr(box(.19, .3, .05, .006, 1, True)), col=0x1a1b1d, rough=.7, metal=.4)
    for i in range(22): m.add(Rr(box(.186, .003, .056, 0, 1, True).at(0, -.135 + i * .0129, 0)), **{**ALU, 'lod': 1 if i % 2 else 0, 'col': 0xaab0b5})
    for s in (-1, 1): m.add(Rr(box(.024, .32, .066, .01, 2, True).at(s * .104, 0, 0)), **ALU)
    m.add(Rr(cyl(.02, .02, 16, .003).at(.06, .16, 0)), **CHROME); m.add(tube(bend([(-.27, .43, .22), (-.24, .5, .3), (-.1, .19, .50), (.2, .2, .50), (.36, .4, .47)], .08, 6), .013, 10), **{**RUB, 'col': 0x1d2126}); m.add(tube(bend([(-.27, .2, .33), (-.22, .15, .45), (.25, .16, .52), (.36, .25, .5)], .08, 6), .013, 10), **{**RUB, 'col': 0x1d2126, 'lod': 1})
    # ---- rear bumper with lights
    def rb(p):
        x, y, z = p.T; a = np.abs(x) / .7; p[:, 2] = z - .10 * a ** 3 + .02 * np.exp(-(x / .2) ** 2); p[:, 1] = y + .025 * a ** 2; g = np.exp(-((y - .235) / .02) ** 2) * np.clip((.56 - np.abs(x)) / .06, 0, 1); p[:, 2] -= .02 * g; return p
    rear = Surf([(-.70, 1.12, .23, .05, .08, 2.6), (-.68, 1.12, .23, .1, .15, 3), (-.5, 1.12, .23, .115, .19, 3.6), (0, 1.12, .23, .12, .2, 3.8), (.5, 1.12, .23, .115, .19, 3.6), (.68, 1.12, .23, .1, .15, 3), (.70, 1.12, .23, .05, .08, 2.6)], 28, 6, rb, 'x')
    m.add(rear.mesh(), **BODY); m.add(rear.patch(.07, .93, 5.35, 5.62, .002, 60, 4), **TRIM); m.add(rear.patch(.13, .87, 6.08, 6.42, .0012, 50, 6), **BLACKP)
    for s in (-1, 1):
        b0 = (s * .39, .235, 1.158); m.add(box(.23, .05, .02, .009, 3, True).at(*b0, 0, s * .14), col=0x2a0604, rough=.12, coat=1)
        m.add(box(.20, .024, .004, 0, 1, True).at(b0[0], b0[1], b0[2] + .0075, 0, s * .14), 0xff2412, .2, glow=3.4, keep=True, noao=True)
        for i in range(8): m.add(box(.021, .026, .006, .003, 1, True).at(b0[0] + (i - 3.5) * .026 , b0[1], b0[2] + .0095 - s * (i - 3.5) * .026 * .14, 0, s * .14), col=0xff2412 if (i if s > 0 else 7 - i) < 6 else 0xff8a12, glow=3.4, rough=.2)
        m.add(tube(bend([(s * .3, .135, .96), (s * .3, .15, 1.05), (s * .3, .22, 1.1)], .04, 4), .012, 8), **STEEL)
        m.add(tube([(s * .6, .3, 1.02), (s * .64, .4, .95), (s * .64, .42, .72)], .008, 8), **{**STEEL, 'lod': 1})
    m.add(box(.17, .055, .008, .003, 1, True).at(0, .235, 1.169), col=0xf4f4ef, rough=.4, coat=.5); m.add(text('HH·26', .044, .003, res=2).at(0, .235, 1.1745), col=0x101114, rough=.5, lod=0); m.add(box(.012, .036, .002, 0, 1, True).at(-.075, .235, 1.1738), col=0x1d3fa0, rough=.4, lod=0)
    # ---- hoop behind the seat carrying the fairy lights; fir garland, wreath
    hoop = bend([(.29, .135, .62), (.27, .44, .60), (.215, .70, .60), (-.215, .70, .60), (-.27, .44, .60), (-.29, .135, .62)], .12, 7); m.add(tube(hoop, .0155, 12), **{**CHROME, 'rough': .16})
    path = spline([(.262, .47, .605), (.245, .58, .61), (.19, .695, .615), (.09, .69, .63), (0, .68, .635), (-.09, .69, .63), (-.19, .695, .615), (-.245, .58, .61), (-.262, .47, .605)], 14); greens(m, path, .04, 620, 3)
    for i, q in enumerate(path[4:-3:7]):
        a = i * 2.4; o = q + np.array([math.cos(a) * .012, .018 + .012 * math.sin(a), .036]); bulb(m, o, [0xffc870, 0xff5038, 0x58d070, 0xffc870, 0x5a9cff][i % 5])
    a = np.linspace(0, TAU, 40, endpoint=False); wr = np.stack([np.cos(a) * .088, .235 * 0 + np.sin(a) * .088, 0 * a], -1)
    for c, n, sg in (((0, .505, .675), 850, 1), ((0, .205, -1.375), 560, -1)):
        greens(m, wr + c, .034, n, 5, True)
        for i in range(9): q = i / 9 * TAU + .2; bl = ball(.0135, 8).at(c[0] + math.cos(q) * .088, c[1] + math.sin(q) * .088, c[2] + sg * .03); m.add(bl, col=[0xb01a14, 0xd8a33a, 0xb01a14][i % 3], rough=.12, metal=.35, coat=.8, lod=1)
        bow(m, (c[0], c[1] - .09, c[2] + sg * .04), .055, sg)
    # ---- small things
    for x, z in ((.35, -.3), (.35, .05), (-.35, -.3), (-.35, .05), (.2, -.9), (-.2, -.9)): m.add(bolt(.006, .006).at(x, .15, z), **{**ALU, 'lod': 0})
    m.add(tube(bend([(-.2, .4, -.45), (-.05, .5, -.36), (.03, .52, -.25)], .04, 4), .004, 6), **{**RUB, 'lod': 0})
    m.add(box(.12, .1, .16, .01, 2).at(-.12, .13, -.08 + .0), **{**PLAST, 'lod': 1})
    # snow left lying where the wind does not reach
    n = lambda x, y, z: fbm(np.array([[x, 0, z]]), 9, 3, 4)[0]
    s = snowcap([pod.mesh(), pod.mesh().mirror()], .012, .02, .72, clip=lambda x, y, z: y > .3 and n(x, y, z) + (.25 if z > .15 or z < -.36 else -.1) > .12, seed=2)
    if s: m.add(s, **{**SNOW, 'scale': 4, 'lod': 1})
    s = snowcap([rear.mesh()], .011, .018, .7, clip=lambda x, y, z: y > .27 and n(x * 1.3, y, z) > .02, seed=7)
    if s: m.add(s, **{**SNOW, 'scale': 4, 'lod': 1})
    s = snowcap([nose.mesh()], .013, .02, .6, clip=lambda x, y, z: n(x, y, z + 3) > .05 and z > -1.25, seed=3)
    if s: m.add(s, **{**SNOW, 'scale': 4, 'lod': 1})
    wheels(m); steering(m); m.dump(dist=.35, ground=0.0, rays=64); print('tris', m.tris())

def needle_twig(rng, L_, n, nl, w=.0011):
    """a twig along +y with needles; three thin triangles per needle pair keep it cheap"""
    V, F = [], []
    for i in range(n):
        t = (i + rng.random()) / n; a = rng.random() * TAU; up = .55 + .3 * rng.random(); l = nl * (1 - .45 * t) * (.8 + .4 * rng.random()); d = np.array([math.cos(a) * math.sqrt(1 - up * up), up, math.sin(a) * math.sqrt(1 - up * up)]); s = np.cross(d, [0, 1, 0]); s /= np.linalg.norm(s) + 1e-9; b = np.array([0, t * L_, 0]); k = len(V); V += [b - s * w, b + s * w, b + d * l]; F.append((k, k + 1, k + 2))
    return np.array(V), np.array(F)
def greens(m, path, r, n, seed, closed=False):
    """needles standing off a path: a real garland, not a green tube"""
    rng = np.random.default_rng(seed); t, nn, b = frames(np.asarray(path), closed); k = len(path); V = np.zeros((n * 3, 3)); i = rng.integers(0, k - (0 if closed else 1), n); fr = rng.random(n)[:, None]; p = path[i] * (1 - fr) + path[(i + 1) % k] * fr; a = rng.random(n) * TAU
    rad = np.cos(a)[:, None] * nn[i] + np.sin(a)[:, None] * b[i]; d = rad * (.75 + .4 * rng.random((n, 1))) + t[i] * (.75 * np.where(rng.random((n, 1)) < .75, 1, -1)) + rng.normal(0, .15, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(d, rng.normal(0, 1, (n, 3))); s /= np.linalg.norm(s, axis=1, keepdims=True); l = r * (.75 + .5 * rng.random((n, 1))); w = .0028
    b0 = p + rad * r * .15; V[0::3] = b0 - s * w; V[1::3] = b0 + s * w; V[2::3] = b0 + d * l; f = np.arange(n * 3).reshape(-1, 3); f = np.vstack([f, f[:, ::-1]]); c = np.repeat(.6 + .6 * rng.random((n, 1)), 3, 0) * np.tile([[.65], [.65], [1.25]], (n, 1)) * [1, 1, 1.]
    m.add(G(V, f), col=0x2c5a32, rough=.6, vcol=c, ang=5, lod=0, keep=True)
    m.add(tube(np.asarray(path), r * .3, 6, closed=closed), col=0x1d3a22, rough=.9, layer='fur', scale=20)
def bulb(m, p, c, r=.0095): m.add(ball(r, 6, 1.35).at(*p), col=c, glow=6, rough=.3, keep=True); m.add(cyl(r * .7, r * 1.2, 5, 0).at(p[0], p[1] + r * .9, p[2]), col=0x1a3a22, rough=.6, lod=0)
def bow(m, c, k, sg=1, col=0xb8191a):
    M_ = dict(col=col, rough=.35, layer='nylon', scale=25, ang=60); g = []
    for s in (-1, 1):
        lp = spline([(0, 0, 0), (s * k * .7, k * .5, k * .1), (s * k * 1.25, k * .3, k * .25), (s * k * 1.2, -k * .2, k * .25), (s * k * .6, -k * .2, k * .1), (0, 0, 0)], 5); g.append(strip(lp, k * .5)); tl = spline([(0, 0, 0), (s * k * .35, -k * .8, k * .15), (s * k * .75, -k * 1.7, k * .05)], 6); g.append(strip(tl, k * .42, (.3, 0, 1)))
    g.append(ball(k * .24, 10).at(0, 0, k * .1)); 
    for q in g: m.add(q.at(0, 0, 0, 0, 0 if sg > 0 else math.pi).at(*c), **M_)
def strip(p, w, side=(0, 0, 1), th=.0016):
    p = np.asarray(p, float); s = np.asarray(side, float); s = s / np.linalg.norm(s); t = np.gradient(p, axis=0); n = np.cross(t, s); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); a, b, c, d = p - s * w / 2 + n * th, p + s * w / 2 + n * th, p + s * w / 2 - n * th, p - s * w / 2 - n * th; return outward(loft(np.stack([a, b, c, d], 1)))

def wheels(m):
    for grp, R, W, rr in (('wf', .215, .19, .125), ('wr', .24, .28, .135)):
        h = W / 2; t = .0085
        prof = [(rr - .004, -h * .80), (rr + .012, -h * .92), (rr + .035, -h * .99), (R * .5 + rr * .5 + .012, -h * 1.02), (R - .03, -h * .97), (R - .012, -h * .9), (R - t, -h * .74), (R - t, h * .74), (R - .012, h * .9), (R - .03, h * .97), (R * .5 + rr * .5 + .012, h * 1.02), (rr + .035, h * .99), (rr + .012, h * .92), (rr - .004, h * .80)]
        m.add(lathe(prof, 40, 'x'), **{**RUB, 'group': grp, 'ang': 50}); D = dict(RUB, group=grp)
        for s in (-1, 1):
            for r_, w in ((rr + .022, .0022), (R - .036, .0018)): m.add(ring(r_, w, 36, 3, 'x').at(s * h * .985, 0, 0), **{**D, 'lod': 0})
        # tread: winter blocks, two shoulder rows and chevrons
        nb = 26 if grp == 'wf' else 30; rows = [(-.86, -.46), (-.40, -.04), (.04, .40), (.46, .86)]
        V, F = [], []
        for ri, (x0, x1) in enumerate(rows):
            for i in range(nb):
                a0 = (i + (.5 if ri % 2 else 0)) / nb * TAU; da = TAU / nb * .74; sk = (.55 if ri in (1, 2) else .16) * (1 if ri < 2 else -1) * TAU / nb; k = len(V)
                for (rad, ins) in ((R - t - .004, 0), (R, .0016)):
                    for (x, sx) in ((x0 * h + ins, 0), (x1 * h - ins, 1)):
                        for q in (0, .5, 1): a = a0 + da * q + sk * sx; r2 = rad - (.006 if abs(x) > .8 * h else 0); V.append((x, r2 * math.cos(a), r2 * math.sin(a)))
                b = k + 6
                for j in (0, 1): F += [(b + j, b + j + 1, b + 3 + j), (b + j + 1, b + 4 + j, b + 3 + j), (k + j, b + j, k + j + 1), (b + j, b + j + 1, k + j + 1), (k + 3 + j, k + 4 + j, b + 3 + j), (k + 4 + j, b + 4 + j, b + 3 + j)]
                F += [(k, k + 3, b), (k + 3, b + 3, b), (k + 2, b + 2, k + 5), (k + 5, b + 2, b + 5)]
        g = G(V, F); c = g.v[g.f]; n = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); 
        cen = np.repeat(np.array(V).reshape(-1, 12, 3).mean(1), len(F) // (len(V) // 12), 0); ce = cen * [1, .97, .97]; flip = np.einsum('ij,ij->i', n, c.mean(1) - ce) < 0; g.f[flip] = g.f[flip][:, ::-1]
        m.add(g, **{**RUB, 'col': 0x1b1c1f, 'group': grp, 'lod': 1})
        # raised lettering on the outer wall
        for word, a0 in (('ALSTER GRIP', 0), ('WINTER 26', math.pi)):
            tg = text(word, .026, .002, res=1); 
            if len(tg.v):
                x, y, z = tg.v.T; rad = (R - .036 + rr + .022) / 2 + y; a = a0 + x / ((R + rr) / 2); bul = .003; tg = outward(G(np.stack([np.full(len(x), h * 1.012) + z + bul - ((rad - (R + rr) / 2) / .06) ** 2 * .008, rad * np.cos(a), -rad * np.sin(a)], -1), tg.f)); m.add(tg, col=0xe8e6dc, rough=.7, layer='rubber', scale=5, group=grp, lod=0)
        # rim: deep dish, five spokes, hub
        rim = dict(col=0xd7dbdf, rough=.2, metal=1, layer='brushed', scale=6, coat=.5, group=grp)
        m.add(outward(lathe([(rr - .012, -h * .8), (rr + .006, -h * .84), (rr + .008, -h * .78), (rr - .012, -h * .7), (rr - .02, 0), (rr - .012, h * .7), (rr + .008, h * .8), (rr + .008, h * .87), (rr - .004, h * .85), (rr - .012, h * .74), (rr - .03, h * .12), (rr - .03, -h * .5), (rr - .012, -h * .8)], 36, 'x')), **rim)
        for i in range(5):
            a = i / 5 * TAU; sp = shell([(0.025, 0, 0, .05, .034, 3), (.06, 0, .012, .036, .024, 3), (rr - .045, 0, .02, .034, .02, 3), (rr - .022, 0, .022, .06, .02, 3)], n=14, res=3); M_ = np.eye(4); M_[:3, :3] = np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0]]).astype(float); m.add(sp.t(M_).at(h * .18, 0, 0, a), **{**TRIM, 'group': grp, 'coat': .8, 'metal': .3})
            m.add(bolt(.006, .008).at(0, 0, 0, 0, 0, -math.pi / 2).at(h * .18 + .025, .036 * math.cos(a + .6), .036 * math.sin(a + .6)), **{**CHROME, 'group': grp, 'lod': 0})
        m.add(cyl(.046, h * .5, 26, .006, 'x').at(-h * .1, 0, 0), **{**ALU, 'group': grp}); m.add(cyl(.02, .03, 6, .003, 'x').at(h * .4, 0, 0), col=0xb8191a, rough=.25, metal=.7, coat=.6, group=grp); m.add(cyl(rr - .024, .004, 30, 0, 'x').at(-h * .5, 0, 0), col=0x0c0d0f, rough=.8, group=grp)
        # packed snow in the tread
        rng = np.random.default_rng(3)
def steering(m):
    k = dict(group='sw'); a = np.linspace(0, TAU, 40, endpoint=False); r = .155
    p = np.stack([np.sin(a) * r, np.maximum(np.cos(a) * r, -r * .8) , 0 * a], -1); grip = .0135 + .0025 * np.clip(np.abs(np.sin(a)) * 2 - .8, 0, 1); m.add(tube(np.vstack([p]), .0145, 9, closed=True), col=0x191a1d, rough=.75, layer='leather', scale=16, **k)
    m.add(prism([(-.14, .028), (-.05, .035), (.05, .035), (.14, .028), (.14, -.002), (.045, -.03), (.02, -.115), (-.02, -.115), (-.045, -.03), (-.14, -.002)], .007, .002), **{**ALU, **k})
    m.add(box(.1, .068, .02, .009, 3, True).at(0, .004, .014), **{**BLACKP, **k}); m.add(box(.076, .036, .002, .001, 1, True).at(0, .009, .0245), col=0x9fd8c8, rough=.2, glow=1.1, **k); m.add(text('48', .03, .001, res=2).at(-.012, .009, .0262), col=0x10201c, rough=.4, lod=0, **k)
    for s in (-1, 1): m.add(cyl(.008, .008, 12, .002, 'z').at(s * .034, -.02, .022), col=0xc02a20 if s < 0 else 0x2f9a48, rough=.4, lod=0, **k)
    m.add(cyl(.024, .06, 16, .004, 'z').at(0, 0, -.06), **{**ALU, **k}); m.add(cyl(.0115, .2, 10, .001, 'z').at(0, 0, -.24), **{**STEEL, **k})
if __name__ == '__main__': kart()
