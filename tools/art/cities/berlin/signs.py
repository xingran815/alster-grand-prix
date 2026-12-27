# Sign atlas: 2 x 16 cells of 1024 x 128, the last two rows on the right hold 8 squares (clocks, posters).
# Then packs the Cycles pictures: rooms.webp (4x4), shops.webp (2x4), fronts.webp (4x2 colour above 4x2 mask).
# usage: python3 signs.py <render folder> <out folder>
import sys, math, glob, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
REN, OUT = sys.argv[1], sys.argv[2]
def font(name, s):
    import subprocess; p = subprocess.run(['fc-match', '-f', '%{file}', name], capture_output=True, text=True).stdout; return ImageFont.truetype(p, s)
SERIF, SANS, SLAB, ROUND = 'Caladea:bold', 'Inter Display:weight=210', 'Bitstream Charter:bold', 'Carlito:bold'
A = Image.new('RGB', (2048, 2048)); 
def text(t, f, fg, bg, italic=False, neon=False, W=1024, H=128, sub=None, track=0):
    S = 2; im = Image.new('RGB', (W * S, H * S), bg); d = ImageDraw.Draw(im); s = int(H * S * (.66 if not sub else .5))
    while True:
        fo = font(f, s); w = d.textlength(t, font=fo) + track * S * len(t)
        if w < W * S * .9: break
        s -= 4
    x = (W * S - w) / 2; y = H * S * (.5 if not sub else .40)
    def draw(dd, col, sw=0):
        q = x
        if track:
            for ch in t: dd.text((q, y), ch, font=fo, fill=col, anchor='lm', stroke_width=sw, stroke_fill=col); q += dd.textlength(ch, font=fo) + track * S
        else: dd.text((x, y), t, font=fo, fill=col, anchor='lm', stroke_width=sw, stroke_fill=col)
    if neon:
        m = Image.new('L', im.size); dm = ImageDraw.Draw(m); draw(dm, 255, 7); m2 = Image.new('L', im.size); draw(ImageDraw.Draw(m2), 255, 0); inner = Image.composite(Image.new('L', im.size), m, m2) # tube outline
        glow = inner.filter(ImageFilter.GaussianBlur(14)).point(lambda v: min(255, int(v * 1.1))); im.paste(Image.new('RGB', im.size, fg), (0, 0), glow.point(lambda v: v // 2)); im.paste(Image.new('RGB', im.size, fg), (0, 0), inner); core = inner.filter(ImageFilter.MinFilter(7)); im.paste(Image.new('RGB', im.size, tuple(min(255, c + 120) for c in fg)), (0, 0), core)
    else:
        sh = Image.new('L', im.size); draw(ImageDraw.Draw(sh), 110); im.paste(Image.new('RGB', im.size, (0, 0, 0)), (4, 5), sh); draw(d, fg)
        if sub: d.text((W * S / 2, H * S * .80), sub, font=font(ROUND, int(H * S * .2)), fill=fg, anchor='mm')
        d.rectangle((6, 6, W * S - 7, H * S - 7), outline=tuple(int(c * .55 + b * .45) for c, b in zip(fg, bg)), width=3)
    return im.resize((W, H), Image.LANCZOS)
K, W_, G = (18, 18, 20), (250, 246, 236), (222, 178, 88)
shop = [('Bäckerei am Eck', SERIF, (250, 226, 170), (92, 46, 22), 'Schrippen · Brot · Pfannkuchen'), ('BACKSTUBE', SANS, (70, 36, 18), (244, 226, 190), 'morgens warm'),
 ('Rösterei Spreeufer', SLAB, W_, (30, 44, 40), 'Kaffee · Kuchen · Zeitung'), ('KAFFEEHAUS', SERIF, G, (40, 24, 18), None),
 ('Buchhandlung', SERIF, (244, 230, 196), (24, 58, 48), 'Bücher · Karten · Noten'), ('LESEZEICHEN', SANS, (28, 40, 74), (236, 230, 214), 'Buch & Papier'),
 ('Spielzeugkiste', ROUND, (255, 220, 60), (188, 34, 28), 'Holzspielzeug · Eisenbahn · Teddys'), ('SPIELWAREN', SANS, W_, (28, 92, 158), None),
 ('Blumen', SERIF, (244, 240, 226), (38, 84, 54), 'Sträuße · Töpfe · Kräuter'), ('BLÜTENREICH', ROUND, (128, 32, 74), (246, 232, 232), None),
 ('Zur alten Linde', SLAB, G, (22, 26, 44), 'Bier · Bulette · Billard'), ('ECKKNEIPE', SANS, (255, 120, 60), K, None),
 ('KIOSK', SANS, (255, 226, 40), (200, 30, 26), 'Zeitungen · Getränke · Eis'), ('Späti', ROUND, W_, (26, 70, 130), 'lange offen'),
 ('Tuch & Faden', SERIF, (40, 36, 34), (228, 218, 200), 'Mode · Wolle · Knöpfe'), ('GALERIE IM HOF', SANS, W_, (44, 44, 48), None)]
for i, (t, f, fg, bg, sub) in enumerate(shop): A.paste(text(t, f, fg, bg, sub=sub), ((i % 2) * 1024, (i // 2) * 128))
neon = [('TANZCAFÉ', (255, 50, 130)), ('KIEZKÖNIG', (255, 170, 30)), ('SPREEBAR', (40, 180, 255)), ('ALLET JUT', (255, 60, 40)), ('LIVE MUSIK', (190, 80, 255)), ('CURRYWURST', (60, 255, 140)), ('NACHTEULE', (255, 100, 30)), ('HOTEL', (255, 210, 120))]
for i, (t, c) in enumerate(neon): A.paste(text(t, [SANS, SERIF, ROUND][i % 3], c, (6, 6, 10), neon=True, track=6), ((i % 2) * 1024, 1024 + (i // 2) * 128))
big = [('MARKTHALLE', SANS, W_, (52, 34, 28)), ('MUSEUM AM FLUSS', SERIF, G, (58, 48, 38)), ('LICHTSPIELHAUS', SANS, (255, 240, 210), K), ('HEUTE: EIN JAHR IN FÜNF MINUTEN', SANS, (255, 150, 40), (8, 12, 40)), ('KONZERTSAAL', SERIF, (240, 222, 180), (92, 44, 34)), ('POLIZEI', SANS, W_, (14, 58, 132)), ]
for i, (t, f, fg, bg) in enumerate(big[:4]): A.paste(text(t, f, fg, bg, track=4), ((i % 2) * 1024, 1536 + (i // 2) * 128))
A.paste(text(big[4][0], SERIF, big[4][2], big[4][3], track=4), (0, 1792)); A.paste(text('POLIZEI', SANS, W_, (14, 58, 132), track=10), (0, 1920))
def clock(face, ink, rim, hands, roman=False):
    S = 4; n = 256 * S; im = Image.new('RGB', (n, n), rim); d = ImageDraw.Draw(im); c = n / 2; d.ellipse((8, 8, n - 8, n - 8), fill=tuple(int(v * .6) for v in rim)); d.ellipse((50, 50, n - 50, n - 50), fill=face)
    for k in range(60):
        a = k / 60 * 2 * math.pi; r0 = .37 if k % 5 == 0 and not roman else .41; d.line([(c + math.sin(a) * n * r0, c - math.cos(a) * n * r0), (c + math.sin(a) * n * .44, c - math.cos(a) * n * .44)], fill=ink, width=26 if k % 5 == 0 else 6)
    if roman:
        fo = font(SERIF, 104)
        for k, t in enumerate(['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']):
            q = Image.new('L', (240, 160)); ImageDraw.Draw(q).text((120, 80), t, font=fo, fill=255, anchor='mm'); q = q.rotate(-k * 30, expand=True, resample=Image.BICUBIC); a = k / 12 * 2 * math.pi; im.paste(Image.new('RGB', q.size, ink), (int(c + math.sin(a) * n * .335 - q.width / 2), int(c - math.cos(a) * n * .335 - q.height / 2)), q)
    for a, l, w in ((math.radians(-50), .24, 34), (math.radians(60), .36, 22)): d.line([(c - math.sin(a) * n * .06, c + math.cos(a) * n * .06), (c + math.sin(a) * n * l, c - math.cos(a) * n * l)], fill=hands, width=w)
    d.ellipse((c - 34, c - 34, c + 34, c + 34), fill=hands); return im.resize((256, 256), Image.LANCZOS)
sq = [clock((250, 240, 214), (24, 20, 18), (70, 58, 40), (18, 16, 16)), clock((20, 26, 30), (232, 186, 84), (196, 150, 60), (240, 200, 100), True), clock((244, 236, 216), (30, 26, 24), (150, 120, 60), (20, 20, 22), True)]
def poster(bg, items):
    im = Image.new('RGB', (512, 512), bg); d = ImageDraw.Draw(im)
    for t, f, s, y, c in items: d.text((256, y), t, font=font(f, s), fill=c, anchor='mm')
    d.rectangle((8, 8, 503, 503), outline=(240, 240, 235), width=8); return im.resize((256, 256), Image.LANCZOS)
Y=(255,200,40)
sq += [poster((22, 32, 74), [('FLOH', SANS, 120, 130, (255,255,255)), ('MARKT', SANS, 120, 260, Y), ('am Park', ROUND, 64, 410, (255,255,255))]),
 poster((170, 30, 26), [('Wochen-', SERIF, 92, 150, (255, 236, 190)), ('markt', SERIF, 110, 260, (255, 236, 190)), ('gleich hier', ROUND, 60, 400, (255,255,255))]),
 poster((240, 200, 40), [('KAFFEE', SANS, 96, 170, (30,24,20)), ('2,50 €', SANS, 110, 330, (180, 30, 24))]),
 poster((10, 12, 40), [('HEUTE', SANS, 100, 120, (90, 200, 255)), ('TANZ', SANS, 150, 260, (255, 120, 30)), ('20 UHR', SANS, 84, 410, (90, 200, 255))]),
 poster((24, 60, 52), [('Speisekarte', SERIF, 74, 90, (250, 240, 210)), ('Bulette', ROUND, 62, 200, (255, 255, 255)), ('Kartoffelsuppe', ROUND, 62, 300, (255, 255, 255)), ('Quark mit Öl', ROUND, 62, 400, (255, 255, 255))])]
# clocks and posters right of the last signs; small posters beside POLIZEI
B = Image.new('RGB', (1024, 256))
for i, s in enumerate([sq[0], sq[1], sq[2], sq[3]]): B.paste(s, (i * 256, 0))
A.paste(B, (1024, 1792))
P = Image.new('RGB', (1024, 128), (14, 58, 132)); P.paste(text('POLIZEI', SANS, W_, (14, 58, 132), W=512, track=8), (0, 0)); [P.paste(s.resize((128, 128), Image.LANCZOS), (512 + i * 128, 0)) for i, s in enumerate(sq[4:8])]; A.paste(P, (0, 1920))
A.save(f'{OUT}/signs.webp', quality=88, method=6)
