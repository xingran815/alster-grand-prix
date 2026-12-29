# Windows of flats without Christmas things, for all months of Paris. usage: python3 paris_fronts.py <repo> <out folder>
import sys; from PIL import Image, ImageOps, ImageChops
repo, out = sys.argv[1:3]; A = f'{repo}/assets/buildings/'; F = Image.open(A + 'fronts.webp').convert('RGB'); R = Image.open(A + 'rooms.webp').convert('RGB'); n = 512
cell = lambda im, i: im.crop(((i % 4) * n, (i // 4) * n, (i % 4) * n + n, (i // 4) * n + n)); put = lambda im, i, q: im.paste(q, ((i % 4) * n, (i // 4) * n)); tint = lambda q, c: ImageChops.multiply(q, Image.new('RGB', q.size, c))
src = {i: (cell(F, i), cell(F, i + 8)) for i in range(8)}
def both(i, a, m): put(F, i, a); put(F, i + 8, m)
both(1, tint(ImageOps.mirror(src[0][0]), (190, 214, 255)), ImageOps.mirror(src[0][1])) # pale blue curtains instead of the candle arch
a, m = (q.copy() for q in src[2]); [q.paste((0, 0, 0), (0, 0, n, 385)) for q in (a, m)]; both(2, a, m) # the plants stay, the star goes
a, m = (q.copy() for q in src[3]); top = a.crop((0, 270, n, 400)); mt = m.crop((0, 270, n, 400)); [(a.paste(top.crop((0, 0, n, min(130, n - y))), (0, y)), m.paste(mt.crop((0, 0, n, min(130, n - y))), (0, y))) for y in (400,)]; both(3, a, m) # half curtain without candles
both(6, tint(ImageOps.mirror(src[7][0]), (255, 170, 140)), ImageOps.mirror(src[7][1]))
F.save(f'{out}/fronts.webp', quality=82, method=6)
r = {i: cell(R, i) for i in range(16)}; put(R, 1, ImageOps.mirror(r[9])); put(R, 7, ImageOps.mirror(r[15])); put(R, 13, tint(ImageOps.mirror(r[0]), (255, 214, 196)))
R.save(f'{out}/rooms.webp', quality=80, method=6)
