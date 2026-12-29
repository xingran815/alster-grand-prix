# French signs for Paris, from tools/art/buildings/signs.py. Sign atlas: 2 x 16 cells of 1024 x 128, the last two rows on the right hold 8 squares (clocks, posters).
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
shop = [('Boulangerie du Canal', SERIF, (250, 226, 170), (112, 52, 26), 'Pain · Croissants · Tartes'), ('FOURNIL DES LILAS', SANS, (92, 50, 96), (246, 232, 206), 'cuit sur place'),
        ('Café du Coin', SLAB, W_, (150, 30, 32), 'Petit noir · Chocolat · Tartines'), ('CAFÉ DES MOINEAUX', SERIF, G, (30, 52, 44), None),
        ('Librairie du Vieux Pont', SERIF, (244, 230, 196), (22, 50, 84), 'Livres · Cartes · Albums'), ('LA PAGE TOURNÉE', SANS, (28, 40, 74), (240, 226, 190), 'Livres & Papier'),
        ('Le Cheval à Bascule', ROUND, (255, 226, 90), (30, 104, 150), 'Jouets en bois · Trains · Cerfs-volants'), ('JOUETS', SANS, W_, (204, 58, 40), None),
        ('Fleurs', SERIF, (250, 240, 226), (52, 108, 70), 'Bouquets · Pivoines · Lavande'), ('LA PIVOINE BLEUE', ROUND, (42, 74, 150), (244, 232, 236), None),
        ('Cave du Matou', SLAB, G, (78, 20, 34), 'Fromages · Limonades · Vins'), ('LE GRENADINE', SANS, (255, 214, 190), (150, 24, 58), None),
        ('PRESSE', SANS, (255, 255, 255), (24, 78, 140), 'Journaux · Cartes postales'), ('Papeterie Violette', ROUND, W_, (104, 62, 138), None),
        ('Fil & Aiguille', SERIF, (120, 32, 54), (246, 228, 222), 'Robes · Chapeaux · Rubans'), ('GALERIE DU PONT', SANS, W_, (44, 56, 60), None)]
for i, (t, f, fg, bg, sub) in enumerate(shop): A.paste(text(t, f, fg, bg, sub=sub), ((i % 2) * 1024, (i // 2) * 128))
neon = [('BAL MUSETTE', (255, 60, 120)), ('SALUT SALUT', (255, 180, 40)), ('CINÉMA', (60, 170, 255)), ('GLACES', (255, 90, 90)), ('GUINGUETTE', (190, 100, 255)), ('CRÊPES', (90, 255, 150)), ('VARIÉTÉS', (255, 110, 40)), ('HÔTEL', (255, 214, 130))]
for i, (t, c) in enumerate(neon): A.paste(text(t, [SANS, SERIF, ROUND][i % 3], c, (6, 6, 10), neon=True, track=6), ((i % 2) * 1024, 1024 + (i // 2) * 128))
big = [('GARE', SANS, W_, (40, 70, 62)), ('THÉÂTRE DU BOULEVARD', SERIF, G, (96, 22, 30)), ('OPÉRETTE', SANS, (255, 240, 210), K), ('CE SOIR · GRAND SPECTACLE', SANS, (255, 200, 90), (60, 12, 40)), ('HALLE AUX FLEURS', SERIF, (240, 226, 190), (40, 84, 62)), ('MAIRIE', SANS, W_, (24, 60, 120))]
for i, (t, f, fg, bg) in enumerate(big[:4]): A.paste(text(t, f, fg, bg, track=4), ((i % 2) * 1024, 1536 + (i // 2) * 128))
A.paste(text(big[4][0], SERIF, big[4][2], big[4][3], track=4), (0, 1792)); A.paste(text('MAIRIE', SANS, W_, (24, 60, 120), track=10), (0, 1920))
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
sq += [poster((176, 34, 40), [('GRAND', SANS, 92, 120, (255, 236, 200)), ('BAL', SANS, 190, 270, (255, 206, 70)), ('sous les lampions', ROUND, 54, 420, (255, 255, 255))]), poster((34, 84, 130), [('Concert', SERIF, 96, 150, (255, 240, 200)), ('au kiosque', SERIF, 78, 260, (255, 240, 200)), ('entrée libre', ROUND, 64, 410, (255, 255, 255))]), poster((250, 206, 90), [('GLACES', SANS, 100, 170, (150, 30, 60)), ('2 €', SANS, 140, 320, (30, 90, 110))]),
       poster((40, 20, 60), [('LE CHAT', SANS, 84, 120, (255, 220, 120)), ('QUI', SANS, 84, 230, (255, 220, 120)), ('CHANTE', SANS, 100, 350, (255, 130, 110))]), poster((26, 62, 50), [('Ardoise', SERIF, 84, 90, (250, 240, 210)), ('Soupe', ROUND, 62, 200, (255, 255, 255)), ('Quiche', ROUND, 62, 290, (255, 255, 255)), ('Tarte Tatin', ROUND, 62, 380, (255, 255, 255))])]
# clocks and posters right of the last signs; small posters beside POLIZEI
B = Image.new('RGB', (1024, 256))
for i, s in enumerate([sq[0], sq[1], sq[2], sq[3]]): B.paste(s, (i * 256, 0))
A.paste(B, (1024, 1792))
P = Image.new('RGB', (1024, 128), (24, 60, 120)); P.paste(text('MAIRIE', SANS, W_, (24, 60, 120), W=512, track=8), (0, 0)); [P.paste(s.resize((128, 128), Image.LANCZOS), (512 + i * 128, 0)) for i, s in enumerate(sq[4:8])]; A.paste(P, (0, 1920))
A.save(f'{OUT}/signs.webp', quality=86, method=6)
def sheet(kind, n, cols, cw, ch, name, q):
    rows = n // cols; S = Image.new('RGB', (cols * cw, rows * ch)); 
    for i in range(n):
        f = f'{REN}/{kind}{i:02d}.png'
        if os.path.exists(f): S.paste(Image.open(f).convert('RGB').resize((cw, ch), Image.LANCZOS), ((i % cols) * cw, (i // cols) * ch))
        else: print('missing', f)
    S.save(f'{OUT}/{name}.webp', quality=q, method=6)
sheet('shop', 8, 2, 1024, 512, 'shops', 80)
