"""One 2048 x 1024 picture with everything flat: fir twigs, linden twigs, cookies, gingerbread, posters, stall signs, plates."""
import sys; sys.path.insert(0, '/home/user/pw/py')
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, json, math, random
from scipy import ndimage as nd
C = '/home/user/cc0/ambientcg-atlases/'; W, H = 2048, 1024; A = np.zeros((H, W, 4)); A[..., :3] = (40, 60, 40); R = {}
def solid(rgb, al, s=8): w = (al > 90) * 1.; b = nd.gaussian_filter(rgb * w[..., None], (s, s, 0)) / np.maximum(nd.gaussian_filter(w, (s, s))[..., None], 1e-3); return np.where((al > 90)[..., None], rgb, b)
def put(name, im, x, y, w, h):
    im = im.convert('RGBA').resize((w, h), Image.LANCZOS); a = np.asarray(im).astype(float); A[y:y + h, x:x + w, :3] = solid(a[..., :3], a[..., 3]) if (a[..., 3] < 250).any() else a[..., :3]; A[y:y + h, x:x + w, 3] = a[..., 3]; p = 1.5; R[name] = [(x + p) / W, (y + p) / H, (x + w - p) / W, (y + h - p) / H]
def acg(n): c = Image.open(f'{C}{n}/1K-JPG/{n}_1K-JPG_Color.jpg').convert('RGB'); o = Image.open(f'{C}{n}/1K-JPG/{n}_1K-JPG_Opacity.jpg').convert('L'); c.putalpha(o); return c
def comps(im, k=9): a = np.asarray(im)[..., 3] > 100; a = nd.binary_dilation(a, iterations=6); l, n = nd.label(a); o = nd.find_objects(l); o = sorted(o, key=lambda s: -(s[0].stop - s[0].start) * (s[1].stop - s[1].start))[:k]; return [im.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)) for s in o]
def firtwig(seed, w=1536, h=600, snow=False):
    """a Nordmann fir spray: shoots with dense flat needles, tip to the left, stem end at the right edge"""
    r = random.Random(seed); im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); N = []
    def shoot(x, y, a, l, dep):
        n = int(l / 7); pts = []
        for i in range(n):
            a += r.uniform(-.012, .012); x += math.cos(a) * 7; y += math.sin(a) * 7; pts.append((x, y, a)); t = i / n
            if dep < 2 and i % (18 if dep == 0 else 15) == 7 and t < .9 and l > 110:
                for s in (-1, 1): shoot(x, y, a + s * r.uniform(.72, .98), l * (.30 if dep == 0 else .42) * (1 - t * .6) * r.uniform(.8, 1.1), dep + 1)
        N.append((dep, pts))
    shoot(w - 4, h / 2, math.pi, w * .93, 0); N.sort(key=lambda q: -q[0])
    for dep, pts in N:
        d.line([(p[0], p[1]) for p in pts], fill=(98, 74, 48, 255), width=9 - dep * 2) if len(pts) > 1 else 0
        for i, (x, y, a) in enumerate(pts):
            t = i / max(1, len(pts)); tip = t > .93
            for s in (-1, 1):
                for k in range(2):
                    L = r.uniform(20, 31) * (1 - .35 * max(0, t - .7) / .3); q = a + s * r.uniform(.35, 1.25); g = r.uniform(.6, 1.15); c = (int(46 * g + 40 * tip), int(84 * g + 42 * tip), int(52 * g + 10 * tip), 255); ox, oy = x + r.uniform(-4, 4), y + r.uniform(-4, 4); x2, y2 = ox + math.cos(q) * L, oy + math.sin(q) * L; d.line((ox, oy, x2, y2), fill=c, width=4); d.line((ox + 1, oy - 1, x2, y2), fill=(min(255, c[0] + 26), min(255, c[1] + 30), min(255, c[2] + 26), 255), width=1)
    if not snow: return im
    # loose snow lying along the shoots, broken up; everything else is cut away
    S_ = Image.new('L', (w, h), 0); e = ImageDraw.Draw(S_)
    for dep, pts in N:
        for i, (x, y, a) in enumerate(pts):
            if math.sin(i * .33 + dep * 2 + pts[0][0] * .05) + r.uniform(-.5, .5) < -.75: continue
            z = r.uniform(13, 27) * (1.1 - .2 * dep); e.ellipse((x - z * 1.2, y - z * .8, x + z * 1.2, y + z * .8), fill=255)
    m = np.asarray(S_.filter(ImageFilter.GaussianBlur(2))).astype(float); q = nd.gaussian_filter(np.random.default_rng(seed).normal(size=(h, w)), 5); q /= q.std(); sh = nd.gaussian_filter(m, 9) - nd.gaussian_filter(np.roll(m, 8, 0), 9); c = np.clip(np.array([226, 233, 243.])[None, None] + (q * 5 + sh * .22)[..., None], 0, 255); return Image.fromarray(np.dstack([c, m]).astype(np.uint8), 'RGBA')
y = 0
for i in range(3): put(f'fir{i}', firtwig(i + 3), 0, y, 512, 200); y += 204
put('firs', firtwig(4, snow=True), 0, 872, 384, 150)
ck = comps(acg('CookieSet003'), 4); cb = comps(acg('CookieSet002'), 4)
for i, t in enumerate(ck[:2] + cb[:2]): put(f'cookie{i}', t, i * 128, 616, 124, 124)
F = '/usr/share/fonts/truetype/'; import glob; fnt = lambda k, s: ImageFont.truetype([f for f in glob.glob(F + '**/*.ttf', recursive=True) if k in f][0], s)
SER, SAN = 'Caladea-BoldItalic', 'DejaVuSans-Bold.'
def txt(d, box, s, font, col):
    x0, y0, x1, y1 = box; z = int((y1 - y0) * 1.0)
    while True:
        f = fnt(font, z); b = d.textbbox((0, 0), s, font=f)
        if (b[2] - b[0] <= x1 - x0 and b[3] - b[1] <= y1 - y0) or z < 7: break
        z -= 1
    d.text(((x0 + x1) / 2 - (b[0] + b[2]) / 2, (y0 + y1) / 2 - (b[1] + b[3]) / 2), s, font=f, fill=col)
def wood(w, h, col, seed=1): r = np.random.default_rng(seed); n = nd.gaussian_filter(r.normal(size=(h, w)), (1, 30)); n /= n.std(); n2 = nd.gaussian_filter(r.normal(size=(h, w)), (6, 60)); n2 /= n2.std(); a = np.array(col)[None, None] * (1 + .07 * n + .08 * n2)[..., None]; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
signs = [('Glühwein', (92, 24, 20)), ('Gebrannte Mandeln', (36, 62, 40)), ('Lebkuchen', (110, 60, 26)), ('Kunsthandwerk', (34, 48, 82)), ('Schmalzkuchen', (120, 40, 30)), ('Fischbrötchen', (24, 62, 92))]
for i, (s, c) in enumerate(signs):
    im = wood(500, 96, c, i); d = ImageDraw.Draw(im); d.rounded_rectangle((5, 5, 494, 90), 12, outline=(232, 196, 110), width=3); txt(d, (30, 14, 470, 80), s, SER, (250, 226, 160)); put('sign%d' % i, im, 516, i * 100, 500, 96)
# gingerbread hearts
for i, s in enumerate(['Moin!', 'Mien Schatz', 'Hamburg', 'Frohes Fest']):
    n = 4 * 124; im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im); P = []
    for t in np.linspace(0, 6.283, 90): P.append((n / 2 + 16 * math.sin(t) ** 3 * n / 36, n * .46 - (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * n / 36))
    d.polygon(P, fill=(112, 58, 26)); Q = [(n / 2 + (x - n / 2) * .86, n * .46 + (y - n * .46) * .86) for x, y in P]
    for k, (x, y) in enumerate(Q): c = [(250, 250, 250), (226, 60, 80), (250, 250, 250), (80, 160, 90)][k % 4]; d.ellipse((x - 11, y - 11, x + 11, y + 11), fill=c)
    txt(d, (n * .17, n * .3, n * .83, n * .56), s, SER, (255, 255, 255)); put('heart%d' % i, im, i * 128, 744, 124, 124)
# posters for the advertising column (invented events)
def poster(w, h, bg, art, l): im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); art(d, w, h); [txt(d, (w * .07, h * a, w * .93, h * b), s, f, c) for s, a, b, f, c in l]; return im
def ships(d, w, h):
    for i in range(9): d.line((0, h * (.62 + i * .035), w, h * (.60 + i * .037)), fill=(240 - i * 9, 226 - i * 6, 200), width=4)
    d.polygon([(w * .15, h * .6), (w * .85, h * .6), (w * .74, h * .69), (w * .26, h * .69)], fill=(160, 32, 28)); [d.polygon([(w * x, h * .57), (w * x, h * .25), (w * (x + .2), h * .57)], fill=(250, 246, 236)) for x in (.28, .5)]
def stars(d, w, h):
    r = random.Random(3)
    for _ in range(160): x, y, s = r.random() * w, r.random() * h, r.random() * 2.4 + .6; d.ellipse((x - s, y - s, x + s, y + s), fill=(255, 250, 235))
    for i, s in enumerate((.30, .24, .17)): y = h * (.70 - i * .13); d.polygon([(w / 2, y - h * .2), (w / 2 - w * s, y), (w / 2 + w * s, y)], fill=(30, 104 + i * 12, 62))
def rays(d, w, h): [d.pieslice((-w, -h * .2, w * 2, h * 1.3), a, a + 7, fill=(244, 190, 60)) for a in range(0, 360, 14)]; d.ellipse((w * .3, h * .3, w * .7, h * .3 + w * .4), fill=(180, 30, 50))
def waves(d, w, h): [d.arc((x * w / 6 - 30, h * .5 + y * 26, x * w / 6 + w / 6, h * .5 + y * 26 + 40), 0, 180, fill=(120, 200, 220), width=6) for x in range(7) for y in range(9)]
ps = [((24, 44, 78), stars, [('Weihnachtsmarkt', .05, .16, SER, (255, 236, 190)), ('am Rathaus', .16, .23, SER, (255, 236, 190)), ('täglich 11–21 Uhr', .84, .92, SAN, (255, 255, 255))]), ((206, 224, 226), ships, [('HAFENKONZERT', .05, .14, SAN, (24, 44, 70)), ('Shantys an der Elbe', .15, .21, SER, (24, 44, 70)), ('Eintritt frei', .88, .95, SAN, (24, 44, 70))]), ((226, 92, 40), rays, [('WINTERDOM', .05, .19, SAN, (60, 16, 30)), ('Heiligengeistfeld', .84, .92, SAN, (60, 16, 30))]), ((14, 62, 84), waves, [('Eisbaden', .08, .22, SER, (240, 250, 252)), ('für Mutige', .22, .31, SER, (240, 250, 252)), ('Sonntag 8 Uhr', .42, .48, SAN, (255, 214, 90))]), ((240, 236, 226), lambda d, w, h: d.rectangle((w * .1, h * .36, w * .9, h * .78), fill=(196, 40, 36)), [('Theater', .06, .18, SER, (30, 30, 34)), ('Der Fischer', .42, .54, SER, (255, 255, 255)), ('un sien Fru', .56, .68, SER, (255, 255, 255)), ('op Platt', .84, .93, SAN, (30, 30, 34))])]
for i, (bg, art, l) in enumerate(ps): put('poster%d' % i, poster(300, 424, bg, art, l), 1020 + (i % 3) * 304, (i // 3) * 428, 300, 424)
g = Image.new('RGB', (300, 212), (242, 242, 236)); d = ImageDraw.Draw(g); d.rounded_rectangle((3, 3, 296, 208), 14, outline=(20, 20, 22), width=5); txt(d, (20, 60, 280, 150), 'HH·K 26', SAN, (18, 18, 20)); put('plate', g, 1020 + 608, 428, 200, 90)
g = Image.new('RGB', (400, 90), (250, 204, 40)); txt(ImageDraw.Draw(g), (20, 10, 380, 80), 'TAXI', SAN, (20, 20, 20)); put('taxi', g, 1020 + 608, 522, 200, 60)
g = Image.new('RGB', (600, 120), (190, 26, 24)); txt(ImageDraw.Draw(g), (20, 14, 580, 106), 'Moin! Rin damit.', SAN, (255, 255, 255)); put('bin', g, 1020 + 608, 586, 300, 60)
def show(d, w, h):
    for i in range(12): d.pieslice((-w * .3, -h, w * 1.3, h * 2), i * 30, i * 30 + 15, fill=(255, 120, 190))
g = Image.new('RGB', (900, 170), (240, 60, 150)); d = ImageDraw.Draw(g); show(d, 900, 170); txt(d, (30, 16, 870, 154), 'SCHLAGER MOVE', SAN, (255, 244, 120)); put('schlager', g, 1020, 860, 512, 96)
# linden twigs, drawn
r = random.Random(7); im = Image.new('RGBA', (1000, 600), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
def tw_(x, y, a, l, w, dep):
    n = 6
    for i in range(n): a += r.uniform(-.16, .16); x2, y2 = x + math.cos(a) * l / n, y + math.sin(a) * l / n; d.line((x, y, x2, y2), fill=(66, 54, 46, 255), width=max(3, int(w))); d.line((x, y - w * .45, x2, y2 - w * .45), fill=(238, 242, 248, 255), width=max(2, int(w * .5))) if dep < 3 and r.random() < .8 else 0; x, y = x2, y2; dep < 3 and i > 0 and tw_(x, y, a + r.choice((-1, 1)) * r.uniform(.45, .85), l * r.uniform(.35, .55), w * .62, dep + 1); w *= .88
    d.ellipse((x - 5, y - 4, x + 5, y + 4), fill=(92, 52, 40, 255))
tw_(0, 300, 0, 900, 12, 0); put('twig', im, 516, 604, 500, 300)
A[..., 3] = np.clip(A[..., 3] * 1.25, 0, 255); im = Image.fromarray(A.clip(0, 255).astype(np.uint8)); im.save('/home/user/wt-props/assets/props/cards.webp', quality=82, method=6, alpha_quality=75); json.dump(R, open('/home/user/pw/cards.json', 'w')); bg = Image.new('RGBA', im.size, (90, 120, 170, 255)); bg.alpha_composite(im); bg.convert('RGB').save('/home/user/pw/cards.jpg'); import os; print(os.path.getsize('/home/user/wt-props/assets/props/cards.webp'))
