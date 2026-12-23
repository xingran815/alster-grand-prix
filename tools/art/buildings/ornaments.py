# Relief atlas: friezes, railings, cartouches, capitals, drawn as height fields. R,G = normal, B = occlusion (0 = cut out).
# usage: python3 ornaments.py <out folder>
import sys, math
import numpy as np
from PIL import Image
OUT = sys.argv[1]; S = 2; A = 2048
class Cell:
    def __init__(s, w, h, base=0.0, wrap=False): s.w, s.h, s.wrap = w, h, wrap; s.H = np.full((h * S, w * S), base, np.float32); s.y, s.x = np.mgrid[0:h * S, 0:w * S].astype(np.float32) / S; s.y = h - s.y  # y up
    def put(s, h, m): s.H = np.where(m, np.maximum(s.H, h), s.H)
    def seg(s, a, b, r0, r1=None, z=0, flat=0, k=1.0):
        r1 = r0 if r1 is None else r1; ax, ay = a; bx, by = b; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy + 1e-9; R = max(r0, r1) + 1
        for ox in ((-s.w, 0, s.w) if s.wrap else (0,)):
            x0, x1 = min(ax, bx) + ox - R, max(ax, bx) + ox + R; y0, y1 = min(ay, by) - R, max(ay, by) + R
            if x1 < 0 or x0 > s.w: continue
            i0, i1 = max(0, int((s.h - y1) * S)), max(0, min(s.h * S, int((s.h - y0) * S) + 1)); j0, j1 = max(0, int(x0 * S)), max(0, min(s.w * S, int(x1 * S) + 1))
            if i1 <= i0 or j1 <= j0: continue
            X = s.x[i0:i1, j0:j1] - ox; Y = s.y[i0:i1, j0:j1]; t = np.clip(((X - ax) * dx + (Y - ay) * dy) / L, 0, 1); d = np.hypot(X - ax - t * dx, Y - ay - t * dy); r = r0 + (r1 - r0) * t; q = np.sqrt(np.maximum(0, r * r - d * d)) * k
            if flat: q = np.minimum(q, flat)
            sub = s.H[i0:i1, j0:j1]; np.copyto(sub, np.maximum(sub, np.where(d < r, z + q, -99)))
    def line(s, p, r0, r1=None, z=0, flat=0, k=1.0):
        r1 = r0 if r1 is None else r1; n = len(p) - 1
        for i in range(n): s.seg(p[i], p[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n, z, flat, k)
    def ball(s, x, y, r, z=0, k=1.0): s.seg((x, y), (x + .01, y), r, r, z, 0, k)
    def leaf(s, x, y, a, L, W, z=0, bend=.5, lobes=5):  # acanthus leaf: lobes along a curving rib
        p = [(x, y)]; n = 14
        for i in range(n): a2 = a + bend * (i / n); p.append((p[-1][0] + math.cos(a2) * L / n, p[-1][1] + math.sin(a2) * L / n))
        for i in range(1, lobes + 1):
            t = i / (lobes + 1); q = p[int(t * n)]; an = a + bend * t; l = W * math.sin(math.pi * (t * .8 + .15))
            for sd in (-1, 1): s.seg(q, (q[0] + math.cos(an + sd * .85) * l, q[1] + math.sin(an + sd * .85) * l), W * .24, W * .10, z, k=.8)
        s.line(p, W * .16, W * .05, z + W * .14)
    def spiral(s, x, y, r, a0, turns, w, z=0, d=1, out=None):
        p = []; n = int(40 * turns)
        for i in range(n + 1): t = i / n; rr = r * (1 - t) ** .8 + .02 * r; a = a0 + d * t * turns * 2 * math.pi; p.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
        if out: p.insert(0, out)
        s.line(p, w, w * .55, z); s.ball(x, y, w * 1.5, z); return p
    def box(s, x0, y0, x1, y1, z, bev=2):
        d = np.minimum(np.minimum(s.x - x0, x1 - s.x), np.minimum(s.y - y0, y1 - s.y)); s.put(z + np.minimum(d, bev) - bev, d > 0)
    def ell(s, x, y, a, b, z, k): q = 1 - ((s.x - x) / a) ** 2 - ((s.y - y) / b) ** 2; s.put(z + np.sqrt(np.maximum(q, 0)) * k, q > 0)
    def ring(s, x, y, r, w, z=0, k=1): d = np.abs(np.hypot(s.x - x, s.y - y) - r); s.put(z + np.sqrt(np.maximum(0, w * w - d * d)) * k, d < w)
    def rosette(s, x, y, r, n=8, z=0):
        for i in range(n): a = i / n * 6.2832; s.seg((x + math.cos(a) * r * .3, y + math.sin(a) * r * .3), (x + math.cos(a) * r * .7, y + math.sin(a) * r * .7), r * .16, r * .27, z)
        s.ball(x, y, r * .24, z + r * .12)
def blur(a, r):
    k = max(1, int(r)); p = np.pad(a, k + 1, mode='edge')
    for ax in (0, 1): c = np.cumsum(p, ax); p = (np.roll(c, -k, ax) - np.roll(c, k + 1, ax)) / (2 * k + 1); p[tuple([slice(0, k + 1) if q == ax else slice(None) for q in (0, 1)])] = p.take([k + 1], ax); 
    m = k + 1; return p[m:-m, m:-m]
def bake(c, cut=False, k=1.0):
    H = c.H.copy(); solid = H > (-.5 if not cut else 0.01); B = np.where(solid, H, 0) * k
    ao = np.ones_like(B)
    for r in (3, 8, 20): b = blur(blur(B, r * S), r * S / 2); ao -= np.clip((b - B) / (r * .75), 0, .34)
    dx = (np.roll(B, -1, 1) - np.roll(B, 1, 1)) * S / 2; dy = (np.roll(B, -1, 0) - np.roll(B, 1, 0)) * S / 2; n = np.stack([-dx, dy, np.ones_like(B)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
    if cut: ao = np.where(solid, np.clip(ao, .35, 1), 0)
    else: ao = np.clip(ao, .3, 1)
    o = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, ao], 2); 
    if cut: o[..., :2] = np.where(solid[..., None], o[..., :2], .5)
    h, w = B.shape; return o.reshape(h // S, S, w // S, S, 3).mean((1, 3))
img = np.zeros((A, A, 3), np.float32); img[..., :2] = .5; img[..., 2] = 1
def place(x, y, c, cut=False, k=1.0): img[y:y + c.h, x:x + c.w] = bake(c, cut, k)
P = math.pi
# --- friezes, 2048 x 128, wrap
c = Cell(2048, 128, wrap=True); c.box(-9, 104, 2060, 128, 16, 6); c.box(-9, 0, 2060, 12, 10, 4)
for i in range(32):
    x = i * 64 + 32; c.ell(x, 76, 19, 25, 0, 17); c.ring(x, 78, 26, 4, 2); c.seg((x + 32, 100), (x + 32, 54), 4, 1, 3)
    for q in (0, 1): c.box(x - 27 + q * 32, 14, x - 5 + q * 32, 44, 16, 3)
place(0, 0, c)
c = Cell(2048, 128, wrap=True); c.box(-9, 118, 2060, 128, 8, 4); c.box(-9, 0, 2060, 10, 8, 4)
for i in range(8):  # running acanthus scroll
    x = i * 256 + 128; d = 1 if i % 2 == 0 else -1; c.spiral(x, 64, 42, P if d > 0 else P, 1.6, 6, 2, -d, out=(x - 128, 64 + d * 40)); 
    for k in range(7): a = k / 7 * 2 * P; c.leaf(x + math.cos(a) * 44, 64 + math.sin(a) * 40, a - d * 1.1, 34, 13, 1, -d * .9, 3)
    c.rosette(x, 64, 17, 8, 4); c.leaf(x + 128, 64 - d * 40, d * .9, 46, 15, 1, d, 4)
place(0, 128, c, k=1.1)
c = Cell(2048, 128, wrap=True); c.box(-9, 118, 2060, 128, 8, 4); c.box(-9, 0, 2060, 7, 8, 4)
for i in range(8):  # festoons
    x = i * 256
    for t in np.linspace(0, 1, 34): 
        px = x + t * 256; py = 100 - 66 * 4 * t * (1 - t) * .95; r = 8 + 9 * math.sin(P * t)
        for q in range(3): c.ball(px + math.sin(t * 90 + q * 2.1) * r * .5, py + math.cos(t * 77 + q * 2.1) * r * .5, r * .52, r * .35)
    c.rosette(x, 98, 20, 7, 6); c.line([(x - 5, 90), (x - 12, 50), (x - 3, 20)], 5, 8, 0); c.line([(x + 5, 90), (x + 12, 50), (x + 5, 20)], 5, 8, 0); c.rosette(x + 128, 92, 15, 6)
place(0, 256, c)
c = Cell(2048, 128, wrap=True); c.box(-9, 112, 2060, 128, 9, 4); c.box(-9, 0, 2060, 16, 9, 4)
for i in range(16): x = i * 128 + 64; c.ring(x, 64, 38, 8, 0); c.ring(x + 64, 64, 38, 8, 2); c.rosette(x, 64, 20, 8); c.ball(x + 64, 64, 9)
place(0, 384, c)
c = Cell(2048, 128, wrap=True); c.box(-9, 98, 2060, 128, 22, 3)  # round-arch corbel table in brick
yy = c.y; xx = c.x
for i in range(16):
    x = i * 128 + 64; inside = (np.abs(xx - x) < 40) & (yy < 60) | (np.hypot(xx - x, yy - 60) < 40); c.H = np.where((np.abs(xx - x) <= 64) & (yy >= 26) & (yy < 98) & ~inside, 20, c.H); c.seg((x + 64, 34), (x + 64, 12), 20, 6, 4); c.ring(x, 60, 46, 5, 17, .8)
c.H = np.where(yy > 104, 26 + 8 * (np.abs(((xx / 32) % 1) - .5) * 2), c.H); place(0, 512, c)
c = Cell(2048, 128, wrap=True); c.box(-9, 100, 2060, 128, 8, 6); c.box(-9, 0, 2060, 28, 8, 6)  # laurel torus
c.put(np.sqrt(np.maximum(0, 40 ** 2 - (c.y - 64) ** 2)) * .8, np.abs(c.y - 64) < 40)
for i in range(64):
    x = i * 32
    for q, y in ((0, 86), (16, 64), (0, 42)): c.ell(x + q, y, 17, 8, 20 + (8 if y == 64 else 0), 9)
place(0, 640, c)
# --- railings, 512 x 256, cut out
def rail(kind):
    c = Cell(512, 256, -99, wrap=True); c.box(-5, 232, 520, 250, 14, 5); c.box(-5, 6, 520, 18, 12, 4)
    if kind == 0:  # cast scrollwork
        c.box(-5, 200, 520, 208, 8, 3); [c.ring(i * 32 + 16, 220, 9, 3, 3) for i in range(16)]
        for i in range(4):
            x = i * 128; c.seg((x, 12), (x, 235), 6, 6, 4)
            for d in (-1, 1): X = x + 64 + d * 26; c.spiral(X, 150, 25, P / 2 + (P / 2 - d * P / 2), 1.5, 4, 3, d, out=(x + 64, 190)); c.spiral(X, 68, 27, -P / 2 + (P / 2 - d * P / 2) * 0, 1.5, 4, 3, -d, out=(x + 64, 24)); c.line([(X, 125), (x + 64 + d * 50, 108), (X, 94)], 4, 4, 2)
            c.rosette(x + 64, 110, 18, 8, 6); c.leaf(x + 64, 128, P / 2, 60, 18, 4, 0, 4); c.leaf(x + 64, 92, -P / 2, 60, 18, 4, 0, 4)
    elif kind == 1:  # art nouveau whips
        for i in range(8): x = i * 64; c.seg((x, 12), (x, 235), 4, 4, 3); p = [(x + 32 + math.sin(t * 5.5) * 24 * (1 - t * .4), 18 + t * 215) for t in np.linspace(0, 1, 30)]; c.line(p, 4, 2.5, 2); c.leaf(x + 32, 170, P / 2, 44, 16, 3, .3, 3); c.ball(x + 32, 100, 9, 4)
    elif kind == 2:  # plain bars with ring band
        c.box(-5, 186, 520, 194, 8, 3); [c.seg((i * 28.44 + 14, 12), (i * 28.44 + 14, 190), 4.2, 4.2, 3) for i in range(18)]; [c.ring(i * 42.66 + 21, 212, 15, 4, 3) for i in range(12)]
    else:  # straight bars of the fifties
        [c.seg((i * 32 + 16, 12), (i * 32 + 16, 238), 4, 4, 3) for i in range(16)]
    return c
for k in range(4): place(k * 512, 768, rail(k), True)
c = Cell(512, 256, -99, wrap=True); c.box(-5, 222, 520, 256, 26, 8); c.box(-5, 0, 520, 30, 26, 8)  # stone balusters
for i in range(8):
    x = i * 64 + 32
    for y in np.linspace(30, 222, 110):
        t = (y - 30) / 192; r = 9 + 15 * math.exp(-((t - .33) / .2) ** 2) + (9 if t < .06 or t > .93 else 0) + (5 if .72 < t < .77 else 0); c.seg((x - .01, y), (x, y), r, r, 0)
place(0, 1024, c, True)
c = Cell(512, 256, -99, wrap=True); c.box(-5, 226, 520, 256, 12, 4); c.box(-5, 0, 520, 30, 12, 4)  # riveted lattice girder
for i in range(4): x = i * 128; c.seg((x, 20), (x + 128, 236), 9, 9, 0, 5); c.seg((x, 236), (x + 128, 20), 9, 9, 2, 5); c.ball(x + 64, 128, 14, 4, .5); c.seg((x, 20), (x, 236), 8, 8, 3, 5); [c.ball(x + q, y, 4, 11) for q in range(8, 128, 16) for y in (241, 15)]
place(512, 1024, c, True)
c = Cell(512, 256, -99, wrap=True); c.box(-5, 228, 520, 256, 22, 6); c.box(-5, 0, 520, 24, 22, 6)  # quatrefoil parapet
for i in range(4):
    x = i * 128 + 64; c.seg((x + 64, 10), (x + 64, 240), 11, 11, 4); c.ring(x, 126, 56, 9, 4)
    for a in range(4): c.ring(x + math.cos(a * P / 2 + P / 4) * 27, 126 + math.sin(a * P / 2 + P / 4) * 27, 25, 6, 0)
    d = np.hypot(c.x - x, c.y - 126); c.H = np.where((d > 56) & (np.abs(c.x - x) < 60) & (c.y > 20) & (c.y < 232), np.maximum(c.H, 3), c.H)
place(1024, 1024, c, True)
c = Cell(512, 256, -99, wrap=True); c.box(-5, 200, 520, 212, 9, 3); c.box(-5, 30, 520, 42, 9, 3)  # spear fence
for i in range(12): x = i * 42.66 + 21; c.seg((x, 4), (x, 222), 5, 5, 3); c.seg((x, 218), (x, 252), 11, 1, 3); c.spiral(x + 21, 180, 14, P / 2, 1.2, 3, 2); c.ring(x + 21, 60, 13, 3.5, 2)
place(1536, 1024, c, True)
# --- panels, 512 x 512
c = Cell(512, 512, -99)  # cartouche with crown of leaves
for d in (-1, 1):
    c.spiral(256 + d * 150, 330, 62, P / 2 + (0 if d > 0 else 0), 1.5, 17, 6, -d, out=(256 + d * 60, 430)); c.spiral(256 + d * 118, 130, 50, -P / 2, 1.5, 15, 6, d, out=(256 + d * 30, 60))
    [c.leaf(256 + d * (90 + k * 30), 210 + k * 6, (P / 2 - d * (P / 2 - .3 + k * .25)), 120, 40, 2, d * .6, 6) for k in range(3)]; c.leaf(256 + d * 30, 420, P / 2 - d * .5, 86, 32, 4, d * .7, 5); c.line([(256 + d * 170, 270), (256 + d * 200, 190), (256 + d * 160, 90)], 16, 8, 4)
c.leaf(256, 415, P / 2, 95, 44, 8, 0, 6); c.leaf(256, 90, -P / 2, 80, 36, 4, 0, 5); c.ell(256, 256, 112, 158, 12, 34); c.ell(256, 256, 92, 136, 30, 26); q = 1 - ((c.x - 256) / 92) ** 2 - ((c.y - 256) / 136) ** 2; c.H = np.where(q > 0, 26 + np.sqrt(np.maximum(q, 0)) * 26, c.H)
for a in range(3): c.box(222 + a * 26, 232, 238 + a * 26, 300 + (a == 1) * 26, 58, 4)
c.box(214, 206, 298, 236, 58, 4); place(0, 1280, c, True)
c = Cell(512, 512)  # shell lunette
for i in range(15): a = P * (i + .5) / 15; c.seg((256 + math.cos(a) * 40, 60 + math.sin(a) * 40), (256 + math.cos(a) * 205, 60 + math.sin(a) * 205), 6, 26, 0); c.ball(256 + math.cos(a) * 212, 60 + math.sin(a) * 212, 24, 4)
c.ring(256, 60, 246, 9, 8); c.ball(256, 66, 44, 6); c.box(0, 0, 512, 40, 20, 6)
for d in (-1, 1): c.spiral(256 + d * 190, 420, 42, P, 1.4, 10, 0, d); c.leaf(256 + d * 170, 360, P / 2 + d * .9, 90, 34, 0, d * .5, 5)
c.rosette(256, 430, 48, 8); place(512, 1280, c)
c = Cell(512, 512)  # arabesque for pilasters and panels
c.box(0, 0, 512, 512, 0, 1); d = np.minimum(np.minimum(c.x, 512 - c.x), np.minimum(c.y, 512 - c.y)); c.H = np.where(d < 26, 14, np.where(d < 38, 14 - (d - 26), c.H * 0)); c.leaf(256, 60, P / 2, 150, 60, 0, 0, 7); c.seg((256, 60), (256, 440), 7, 4, 0)
for y, s in ((150, 1), (300, .8), (410, .55)):
    for e in (-1, 1): c.spiral(256 + e * 105 * s, y + 20, 58 * s, P if e > 0 else 0, 1.5, 9 * s, 0, -e, out=(256, y - 50 * s)); c.leaf(256 + e * 60 * s, y - 20, P / 2 - e * .9, 90 * s, 36 * s, 0, -e * .8, 5); c.rosette(256 + e * 105 * s, y + 20, 26 * s)
c.rosette(256, 235, 40, 8, 6); c.leaf(256, 400, P / 2, 80, 34, 3, 0, 5); place(1024, 1280, c)
c = Cell(512, 512, -99)  # window crown: festoon hanging from ribbons, mask-like shell
for t in np.linspace(0, 1, 40):
    px = 60 + t * 392; py = 330 - 200 * 4 * t * (1 - t) * .8; r = 16 + 26 * math.sin(P * t)
    for q in range(4): c.ball(px + math.sin(t * 90 + q * 1.7) * r * .6, py + math.cos(t * 71 + q * 1.7) * r * .6, r * .5, r * .3)
for e in (60, 452): c.rosette(e, 340, 46, 8, 8); c.line([(e - 8, 320), (e - 26, 200), (e - 6, 90)], 10, 18, 0); c.line([(e + 8, 320), (e + 24, 220), (e + 10, 130)], 10, 16, 0); c.leaf(e, 350, P / 2, 100, 36, 0, 0, 5)
c.leaf(256, 210, P / 2, 230, 80, 0, 0, 7); [c.leaf(256, 230, P / 2 + d * .8, 170, 56, 0, d * .4, 6) for d in (-1, 1)]; c.ball(256, 235, 46, 8); place(1536, 1280, c, True)
# --- small pieces, 256 x 256
c = Cell(256, 256, -99); c.box(10, 222, 246, 256, 34, 8)  # corinthian capital
[c.leaf(38 + i * 60, 8, P / 2, 120, 46, 6 + (i % 2) * 5, 0, 6) for i in range(4)]; [c.leaf(68 + i * 60, 60, P / 2, 110, 42, 2, 0, 5) for i in range(3)]
for d in (-1, 1): c.spiral(128 + d * 88, 190, 32, P / 2, 1.6, 10, 16, -d, out=(128 + d * 30, 130)); c.spiral(128 + d * 26, 192, 20, P / 2, 1.4, 6, 12, d, out=(128 + d * 14, 140))
c.box(34, 0, 222, 222, 4, 3); c.rosette(128, 236, 20, 6, 32); place(0, 1792, c, True)
c = Cell(256, 256, -99); c.box(6, 200, 250, 240, 34, 8); c.box(40, 0, 216, 60, 10, 6); c.box(20, 120, 236, 200, 18, 8)  # ionic
[c.spiral(128 + d * 86, 120, 52, P / 2, 2, 11, 20, d) for d in (-1, 1)]; [c.ell(80 + i * 32, 158, 13, 22, 16, 18) for i in range(4)]; [c.ball(48 + i * 20, 72, 9, 10) for i in range(9)]; place(256, 1792, c, True)
c = Cell(256, 256, -99); c.H = np.where((np.abs(c.x - 128) < 60 + c.y * .22) & (c.y > 4) & (c.y < 250), 12 + np.minimum(20, (60 + c.y * .22 - np.abs(c.x - 128))), c.H)  # keystone
c.leaf(128, 210, -P / 2, 180, 66, 34, 0, 6); [c.spiral(128 + d * 52, 208, 30, P / 2, 1.6, 9, 32, d) for d in (-1, 1)]; c.box(20, 232, 236, 254, 42, 6); place(512, 1792, c, True)
c = Cell(256, 256, -99); c.box(150, 0, 256, 256, 10, 4); c.line([(180, 20), (120, 60), (80, 120), (60, 180), (90, 230), (200, 236)], 20, 40, 4)  # console, side view
c.spiral(100, 178, 62, P / 2, 1.8, 13, 26, 1); c.spiral(170, 48, 34, -P / 2, 1.6, 9, 20, 1); c.leaf(150, 70, 2.1, 110, 40, 24, -.4, 5); c.box(20, 232, 256, 256, 44, 6); place(768, 1792, c, True)
c = Cell(256, 256); [c.ring(128, 128, r, w, 0) for r, w in ((116, 9), (98, 4))]; c.rosette(128, 128, 88, 8, 2); [c.leaf(128 + math.cos(a) * 44, 128 + math.sin(a) * 44, a, 52, 20, 0, 0, 3) for a in np.arange(8) * P / 4 + P / 8]; place(1024, 1792, c)
c = Cell(256, 256)  # lion mask roundel
c.ring(128, 128, 118, 8, 0)
for r, n, z in ((92, 18, 0), (70, 15, 6)): [c.leaf(128 + math.cos(a) * r * .5, 128 + math.sin(a) * r * .5, a, r * .62, 24, z, .5, 3) for a in np.arange(n) / n * 2 * P]
c.ell(128, 132, 48, 54, 16, 30); c.ell(128, 104, 26, 24, 34, 22); [c.ball(128 + d * 22, 146, 9, 38) for d in (-1, 1)]; [c.seg((128 + d * 10, 160), (128 + d * 36, 158), 6, 4, 40) for d in (-1, 1)]; c.ell(128, 116, 11, 8, 54, 9); c.seg((114, 92), (142, 92), 3, 3, 42); c.ring(128, 78, 14, 4, 34); place(1280, 1792, c)
c = Cell(256, 256); c.H += 26  # quatrefoil opening
d = np.min([np.hypot(c.x - 128 - math.cos(a) * 46, c.y - 128 - math.sin(a) * 46) for a in np.arange(4) * P / 2], 0); c.H = np.where(d < 46, 0, np.minimum(26, (d - 46) * 1.2)); c.ring(128, 128, 112, 8, 22); place(1536, 1792, c)
c = Cell(256, 256); d = np.maximum(np.abs(c.x - 128), np.abs(c.y - 128)); c.H = np.where(d > 112, 30, np.where(d > 100, 24, np.where(d > 84, 14, 0))).astype(np.float32); c.rosette(128, 128, 64, 8); place(1792, 1792, c)
im = Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)); im.save(f'{OUT}/ornaments.webp', quality=88, method=6); im.save('/tmp/b/orn.png')
# grey preview, lit from the upper left
n = img[..., :2] * 2 - 1; l = np.clip(-n[..., 0] * .5 + n[..., 1] * .55 + .66 * np.sqrt(np.clip(1 - (n ** 2).sum(2), 0, 1)), 0, 1) * img[..., 2]; Image.fromarray((np.clip(l * 1.2, 0, 1) ** .6 * 255).astype(np.uint8)).save('/tmp/b/orn_prev.jpg')
