# Renders the pictures behind the windows with Cycles: 16 flats and offices, 8 shops, 8 window dressings.
# Each room is seen from a point D metres outside the glass, so the shader can look into it from any angle.
# usage: bv/bin/python rooms.py <out png folder> room|shop|front [first] [last]
import bpy, sys, math, random
OUT, KIND = sys.argv[1], sys.argv[2]; A = int(sys.argv[3]) if len(sys.argv) > 3 else 0; B = int(sys.argv[4]) if len(sys.argv) > 4 else 99
R = random.Random(1)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 56; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.threads_mode = 'FIXED'; s.render.threads = 3
    s.view_settings.view_transform = 'Standard'; s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1); global _m, _me; _m = {}; _me = {}; return s
def lin(h): return [(((h >> k) & 255) / 255) ** 2.2 for k in (16, 8, 0)] + [1]
def mat(col, rough=.7, metal=0, emit=0, noise=0, alpha=1):
    k = (col, rough, metal, emit, noise, alpha)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = lin(col); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Alpha'].default_value = alpha
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    if noise:
        nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = noise; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = c; mx.inputs[7].default_value = [x * .45 for x in c[:3]] + [1]; nt.links.new(t.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    _m[k] = m; return m
def obj(me, m, loc, sc=(1, 1, 1), rot=(0, 0, 0)):
    o = bpy.data.objects.new('o', me); o.location = loc; o.scale = sc; o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); o.data = me.copy() if me.materials and me.materials[0] != m else me
    if not o.data.materials: o.data.materials.append(m)
    o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = m; return o
def mesh(kind):
    if kind in _me: return _me[kind]
    if kind == 'box': bpy.ops.mesh.primitive_cube_add(size=1)
    elif kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=1, vertices=24)
    elif kind == 'cone': bpy.ops.mesh.primitive_cone_add(radius1=.5, depth=1, vertices=20)
    elif kind == 'ball': bpy.ops.mesh.primitive_ico_sphere_add(radius=.5, subdivisions=3)
    elif kind == 'tor': bpy.ops.mesh.primitive_torus_add(major_radius=.5, minor_radius=.06)
    o = bpy.context.active_object; me = o.data; me.materials.append(mat(0x808080))
    if kind != 'box':
        for p in me.polygons: p.use_smooth = kind != 'cyl' or abs(p.normal.z) < .5
    bpy.data.objects.remove(o); _me[kind] = me; return me
# x right, y depth from the glass, z up from the floor
def box(x, y, z, w, d, h, m, rz=0, rx=0, ry=0): return obj(mesh('box'), m, (x, y, z + h / 2), (w, d, h), (rx, ry, rz))
def cyl(x, y, z, r, h, m, rx=0, ry=0): return obj(mesh('cyl'), m, (x, y, z + h / 2), (2 * r, 2 * r, h), (rx, ry, 0))
def cone(x, y, z, r, h, m, rx=0, ry=0, rz=0): return obj(mesh('cone'), m, (x, y, z + h / 2), (2 * r, 2 * r, h), (rx, ry, rz))
def ball(x, y, z, r, m, sy=1): return obj(mesh('ball'), m, (x, y, z), (2 * r, 2 * r, 2 * r * sy))
def lamp(x, y, z, col, e, r=.12):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = lin(col)[:3]; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = (x, y, z); bpy.context.scene.collection.objects.link(o)
def area(x, y, z, w, d, col, e, rx=0):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.color = lin(col)[:3]; l.shape = 'RECTANGLE'; l.size = w; l.size_y = d; o = bpy.data.objects.new('a', l); o.location = (x, y, z); o.rotation_euler = (rx, 0, 0); bpy.context.scene.collection.objects.link(o)
def shell(W, H, D, wall, floor, ceil=0xf2eee6, back=None):
    box(0, D + .05, 0, W + .2, .1, H, mat(back or wall, .9, noise=0)); box(-W / 2 - .05, D / 2, 0, .1, D, H, mat(wall, .9)); box(W / 2 + .05, D / 2, 0, .1, D, H, mat(wall, .9)); box(0, D / 2, -.1, W, D, .1, mat(floor, .35, noise=3)); box(0, D / 2, H, W, D, .1, mat(ceil, .95)); 
    for x in (-W / 2 + .01, W / 2 - .01): box(x, D / 2, 0, .03, D, .12, mat(0xf4f1ea, .5))
    box(0, D - .01, 0, W, .03, .12, mat(0xf4f1ea, .5)); box(0, D - .03, H - .12, W, .08, .12, mat(0xf4f1ea, .7))
def pendant(x, y, H, z, r, col=0xffc987, e=60, shade=0x2a2a2a, kind='cone'):
    cyl(x, y, z, .008, H - z, mat(0x222222)); 
    if kind == 'cone': cone(x, y, z - .02, r, r * .9, mat(shade, .4)); cyl(x, y, z - .035, r * .8, .012, mat(col, emit=12))
    else: ball(x, y, z, r, mat(col, emit=5))
    lamp(x, y, z - .12 - (r if kind != 'cone' else 0), col, e)
BOOK = [0x8a2f24, 0x24406a, 0xd8c9a0, 0x2f5a44, 0x1d1d22, 0xb8842a, 0xe8e2d4, 0x6a2f4a, 0x3a6a8a, 0xc8642a, 0x707a50]
def books(x0, x1, y, z, h=.26, d=.18):
    x = x0
    while x < x1 - .05:
        w = R.uniform(.02, .055); hh = h * R.uniform(.7, 1); box(x + w / 2, y, z, w * .92, d, hh, mat(R.choice(BOOK), .6), ry=0 if R.random() < .93 else .12); x += w
        if R.random() < .05: x += R.uniform(.04, .2)
def shelf(x, y, W, H, n, col=0x6a4a30, d=.3, fill=1, rows=None):
    m = mat(col, .5, noise=6); box(x, y + d / 2, 0, W, .02, H, m)
    for i in range(n + 1): box(x, y, i * H / n * .985, W, d, .03, m)
    for s in (-1, 1): box(x + s * W / 2, y, 0, .03, d, H, m)
    if W > 1.3: box(x, y, 0, .03, d, H, m)
    for i in range(n):
        z = i * H / n + .04
        if R.random() < fill: books(x - W / 2 + .03, x + W / 2 - .03, y - .02, z, H / n * .78)
        else:
            for k in range(3): cyl(x + (k - 1) * W * .3, y, z, R.uniform(.04, .1), R.uniform(.1, H / n * .6), mat(R.choice(BOOK), .3))
def sofa(x, y, w, col, rz=0):
    m = mat(col, .95, noise=14); box(x, y, .12, w, .85, .32, m, rz); box(x, y + .36, .3, w, .2, .5, m, rz)
    for s in (-1, 1): box(x + s * (w / 2 - .08), y, .15, .18, .85, .45, m, rz)
    for k in range(3): ball(x + (k - 1) * w * .28, y + .15, .58, .19, mat(R.choice([0xc89a3a, 0xa03a30, 0x3a5a6a, 0xe8e0d0]), .95), .8)
def picture(x, y, z, w, h, side=0, col=None):
    if side == 0: box(x, y, z, w, .03, h, mat(0x2a221c, .4)); box(x, y - .02, z + .04, w - .08, .02, h - .08, mat(0xf0ece2)); box(x, y - .032, z + .1, w - .2, .012, h - .2, mat(col or R.choice(BOOK), noise=4))
    else: box(x, y, z, .03, w, h, mat(0x2a221c, .4)); box(x - side * .02, y, z + .05, .02, w - .1, h - .1, mat(col or R.choice(BOOK), noise=4))
def tree(x, y, h, lights=60, z=0):
    cyl(x, y, z, .04, h * .2, mat(0x4a3424)); g = [mat(0x173f26, .9), mat(0x1f4e2f, .9), mat(0x10301d, .9)]
    for i in range(420):
        t = R.random() ** .8; a = R.random() * 6.28; r = h * .3 * (1 - t) + .03; zz = z + h * (.12 + .84 * t); q = R.uniform(.55, 1) * r; o = cone(x + math.cos(a) * q, y + math.sin(a) * q, zz, .035 + .05 * (1 - t), .1 + r * .45, R.choice(g)); o.rotation_euler = (0, 1.9, a)
    for i in range(lights): t = R.random(); a = R.random() * 6.28; r = h * .3 * (1 - t) + .06; ball(x + math.cos(a) * r, y + math.sin(a) * r, z + h * (.13 + .82 * t), .017, mat(0xffc470, emit=40))
    for i in range(26): t = R.random() * .85; a = R.random() * 6.28; r = h * .3 * (1 - t) + .05; ball(x + math.cos(a) * r, y + math.sin(a) * r, z + h * (.12 + .82 * t), .045, mat(R.choice([0xb8281e, 0xd8a83a, 0xd8d8e0]), .12, .8))
    cone(x, y, z + h, .07, .16, mat(0xffd070, emit=6)); lamp(x, y - h * .3, z + h * .5, 0xffb868, 6)
def plant(x, y, z, s=1, pot=0xb06a48):
    cyl(x, y, z, .11 * s, .2 * s, mat(pot, .6))
    for i in range(26): a = R.random() * 6.28; o = cone(x, y, z + .15 * s, .03 * s, R.uniform(.35, .7) * s, mat(R.choice([0x2f6a34, 0x44803c, 0x24552c]), .5)); t = R.uniform(.2, 1.1); o.rotation_euler = (0, t, a); L = o.scale[2] / 2; o.location = (x + math.sin(t) * math.cos(a) * L, y + math.sin(t) * math.sin(a) * L, z + .2 * s + math.cos(t) * L)
def table(x, y, w, d, h=.74, col=0x8a6240, legs=True):
    m = mat(col, .35, noise=7); box(x, y, h - .04, w, d, .04, m)
    for sx in (-1, 1):
        for sy in (-1, 1): box(x + sx * (w / 2 - .05), y + sy * (d / 2 - .05), 0, .05, .05, h, m)
def chair(x, y, col=0x4a3424, back=1): m = mat(col, .5); box(x, y, .43, .42, .42, .04, m); box(x, y + back * .2, .45, .4, .03, .48, m); [box(x + a * .18, y + b * .18, 0, .035, .035, .43, m) for a in (-1, 1) for b in (-1, 1)]
def floorlamp(x, y, h=1.6, col=0xffc080, e=45): cyl(x, y, 0, .15, .03, mat(0x2a2a2a)); cyl(x, y, 0, .012, h, mat(0x2a2a2a)); cyl(x, y, h - .05, .19, .28, mat(col, emit=2.4)); lamp(x, y - .3, h + .1, col, e * .6); lamp(x, y - .3, h - .2, col, e * .5)
def person(x, y, col, hair=0x3a2a20, h=1.72):
    k = h / 1.72; ball(x, y, 1.6 * k, .11, mat(0xc89478, .6), 1.25); ball(x, y + .02, 1.65 * k, .118, mat(hair, .9), 1.1); cyl(x, y, 1.42 * k, .055, .12, mat(0xc89478)); o = ball(x, y, 1.12 * k, .22, mat(col, .9), 1.55); o.scale[1] *= .65; cyl(x, y, .1, .15, .85 * k, mat(0x2a2e38, .9)); [ball(x + s * .24, y - .03, 1.12 * k, .065, mat(col, .9), 4) for s in (-1, 1)]
def room(i):
    W, H, D = 3.6, 3.1, 4.0; R.seed(100 + i); walls = [0xe9dfca, 0xd8cbb0, 0x9fb0a4, 0xf0ebe0, 0xb7694a, 0x5d7486, 0xe6d6b4, 0xcfd6d2, 0xf2efe8, 0xdcc7a0, 0x7a8a72, 0xe8ddd0, 0xf1efea, 0xd9b8a0, 0xcbb890, 0xe4e4e0]
    shell(W, H, D, walls[i], [0x9a6c42, 0x7c5230, 0xb08a5c, 0x8a5c38][i % 4]); warm = [0xffc182, 0xffb56e, 0xffcf98][i % 3]
    if i in (0, 4, 9): shelf(-.7, D - .2, 1.7, 2.3, 6); floorlamp(1.25, D - .6, e=70, col=warm); sofa(.8, D - 1.5, 1.7, [0x5a6a5a, 0x3a4a5e, 0x8a4a34][i % 3]); picture(W / 2 - .03, 1.6, 1.4, .8, 1.0, 1); plant(-1.4, 1.0, 0, 1.7)
    elif i in (1, 7, 13): tree(-.75 if i != 7 else .8, D - 1.0, 2.35); sofa(.9 if i != 7 else -.8, D - .7, 1.6, 0x7a3a34); picture(.8, D - .02, 1.5, .9, .7); pendant(0, 2.0, H, 2.25, .22, warm, 60, kind='ball'); [box(-.7 + k * .28, D - 1.6, 0, .22, .22, .16 + .05 * k, mat([0xb8281e, 0x2f6a44, 0xd8b040][k % 3], .3)) for k in range(4)]
    elif i in (2, 10):
        m = mat(0xe8e6e0 if i == 2 else 0x34504a, .35); box(0, D - .3, 0, W, .6, .88, m); box(0, D - .3, .88, W, .62, .04, mat(0x6a4a30, .3)); box(-.6, D - .18, 1.5, 2.2, .36, .8, m); box(1.3, D - .35, 0, .7, .65, 2.1, mat(0xd8dadc, .25, .6)); table(.2, 1.7, 1.3, .8); chair(-.3, 1.2, back=-1); chair(.6, 1.2, back=-1); pendant(.2, 1.7, H, 1.75, .24, warm, 75, 0xb8442a if i == 2 else 0xd8a83a); [cyl(-1.4 + k * .2, D - .3, .92, .05, R.uniform(.12, .3), mat(R.choice(BOOK), .25)) for k in range(9)]; area(-.6, D - .35, 1.48, 2, .1, 0xffe0b0, 10)
    elif i == 3: shell(W, H, D, 0xf2efe8, 0xc8a070); box(0, D - 1.1, .1, 1.7, 2.0, .35, mat(0xd8d4cc, .9)); box(0, D - 1.1, .42, 1.66, 1.9, .12, mat(0x8aa0b4, .95, noise=5)); box(0, D - .08, .3, 1.8, .08, .9, mat(0x6a4a30, noise=6)); [ (cyl(s * 1.25, D - .3, 0, .22, .5, mat(0x6a4a30)), cyl(s * 1.25, D - .3, .62, .13, .2, mat(warm, emit=4)), lamp(s * 1.25, D - .55, .9, warm, 32)) for s in (-1, 1)]; picture(0, D - .02, 1.7, 1.2, .8)
    elif i in (5, 14): # office
        for k in range(3): box(0, .8 + k * 1.2, H - .05, 1.3, .3, .04, mat(0xf4f8ff, emit=7))
        area(0, 2, H - .1, 2, 3, 0xf0f4ff, 90); [ (table(s * .95, 2.2, 1.4, .8, col=0xd8d4cc), box(s * .95, 2.35, .85, .6, .04, .36, mat(0x15181c, .2)), box(s * .95, 2.32, .87, .56, .02, .32, mat(0x7ab0e8, emit=1.2)), chair(s * .95, 1.6, 0x22262c, -1)) for s in (-1, 1)]; shelf(0, D - .2, 2.6, 2.0, 5, 0xb8b4ac, fill=.8); plant(-1.5, 3.3, 0, 1.8)
    elif i == 6: # stairwell
        [box(-.8 + 0, .8 + k * .3, k * .18, 1.4, .3, .18, mat(0xb0a898, .5)) for k in range(12)]; [cyl(-.05, .8 + k * .3, k * .18, .015, 1.0, mat(0x1a1a1c)) for k in range(12)]; ball(.8, 2, H - .3, .16, mat(0xfff0d0, emit=9)); lamp(.8, 2, H - .55, 0xffe4b8, 90); box(1.0, D - .03, 0, .95, .06, 2.1, mat(0x5a3a26, .4)); box(1.0, D - .07, 1.2, .5, .02, .7, mat(0xc8b890, .3))
    elif i in (8, 11): # dining, people
        table(0, 2.3, 1.7, .9); [person(x, 2.95, c, h) for x, c, h in ((-.55, 0x8a2f24, 0x2a1a14), (.5, 0x2f5a7a, 0x8a6a40))]; pendant(0, 2.3, H, 1.85, .28, warm, 85, 0xe8e0d0); picture(-.9, D - .02, 1.5, .6, .8); picture(.9, D - .02, 1.5, .6, .8); [cyl(-.5 + k * .33, 2.3, .74, .05, .16, mat([0xf0f0ee, 0x5a1a22, 0xc89a3a][k % 3], .2)) for k in range(4)]; shelf(1.5, 1.4, .5, 1.9, 5, d=.25)
    elif i == 12: # child's room
        [box(0, D - .008, .5 + k * .35, W, .01, .12, mat([0xe8b0a0, 0x9ac0d8][k % 2], .9)) for k in range(6)]; box(-.9, D - .6, .1, 1.5, .85, .4, mat(0xf4f0e8)); box(-.9, D - .6, .5, 1.45, .8, .1, mat(0xd8604a, .95)); shelf(1.1, D - .2, 1.1, 1.3, 3, 0xe8e4da, fill=.5); [ball(R.uniform(-1, 1.4), R.uniform(1.4, 2.6), .12, .12, mat(c, .4)) for c in (0xd83a2a, 0x2a6ad8, 0xe8c030)]; pendant(.1, 2.2, H, 2.2, .24, 0xffe0a8, 75, kind='ball'); [ball(-1.3 + k * .28, D - .05, 2.35 - .15 * math.sin(k / 9 * 3.14), .03, mat([0xff6040, 0xffd060, 0x60c0ff][k % 3], emit=12)) for k in range(10)]
    elif i == 15: # studio with easel wall of pictures
        [picture(-1.2 + (k % 4) * .8, D - .02, .9 + (k // 4) * .85, R.uniform(.45, .65), R.uniform(.5, .7)) for k in range(8)]; table(.6, 2.2, 1.3, .7); plant(-1.2, 1.4, 0, 2); floorlamp(-1.3, 3.2, e=70); pendant(.6, 2.2, H, 1.8, .2, 0xffd8a0, 60, 0x1a1a1a)
def shop(i):
    W, H, D = 4.6, 2.9, 3.6; R.seed(300 + i); warm = 0xffca8a; bg = [(0xe8d8b8, 0x9a6c42), (0x5a4030, 0x6a4a30), (0x3a5a4e, 0x9a6c42), (0xf4e6c8, 0xb08a5c), (0xdfe6da, 0x8a8a84), (0x2a1a22, 0x2a1c16), (0xe8e8e4, 0xb8b4ac), (0xd8d0c4, 0xa88458)][i]
    shell(W, H, D, bg[0], bg[1], back=bg[0]); [ (cyl(x, y, H - .08, .06, .06, mat(0xfff0d8, emit=16)), lamp(x, y, H - .25, 0xffe0b4, 20)) for x in (-1.7, -.55, .55, 1.7) for y in (.5, 1.9)]
    box(0, .45, 0, W, .75, .55, mat([0xb08a5c, 0x4a3424, 0x2f4a40, 0xc8402f, 0xe8e8e0, 0x3a2028, 0x3a6aa0, 0xe8e0d4][i], .4, noise=5))
    if i == 0: # bakery
        shelf(0, D - .25, 4.0, 2.2, 4, 0xa87848, fill=0); [ball(-1.85 + k % 10 * .41, D - .3, .15 + (k // 10) * .55, .13, mat(R.choice([0xb8743a, 0xc88a4a, 0x9a5a2a]), .7), .62) for k in range(40)]; box(0, 2.3, 0, 3.4, .6, 1.0, mat(0x7a5232, .3, noise=6)); box(0, 2.25, 1.0, 3.4, .5, .3, mat(0xfff0d0, emit=.7)); person(.8, 2.85, 0xf0ece4)
        for k in range(26): x = -2.1 + k * .168; ball(x, .35 + (k % 3) * .16, .64, .09, mat(R.choice([0xc07a38, 0xa8602c, 0xd89a54]), .5), .6)
        [cone(-1.5 + k * 1.0, .62, .55, .16, .34, mat(0xf0e2c4)) for k in range(4)]; [box(-1.9 + k * .95, .2, .55, .34, .14, .11, mat(0x7a4a26, .6)) for k in range(5)]
    elif i == 1: # coffee
        box(-.4, 2.6, 0, 3.2, .6, 1.1, mat(0x2f3a36, .4)); box(-.4, 2.6, 1.1, 3.3, .7, .05, mat(0x9a6c42, .3, noise=6)); box(-1.2, 2.6, 1.15, .7, .45, .5, mat(0xc8ccd0, .15, .9)); person(.2, 3.0, 0x1a1a1c); [pendant(x, 2.4, H, 1.95, .16, 0xffb868, 45, 0xb87838) for x in (-1.4, -.4, .6)]; box(0, D - .02, 1.4, 2.6, .03, 1.1, mat(0x14181a, .8)); [box(-1 + k * .65, D - .05, 2.2 - j * .16, .42, .01, .03, mat(0xe8e4d8, emit=.6)) for k in range(4) for j in range(5)]
        for x in (-1.5, 0, 1.5): table(x, .95, .7, .5, .95, 0x9a6c42); person(x + .15, 1.35, R.choice(BOOK), h=1.45); cyl(x - .1, .85, .95, .045, .1, mat(0xf4f4f0, .2))
    elif i == 2: # books
        [shelf(x, D - .2, 1.45, 2.5, 7, 0x6a4a30) for x in (-1.5, 0, 1.5)]; table(0, 2.0, 2.2, .9, .8); [box(R.uniform(-1, 1), R.uniform(1.7, 2.3), .8 + .0, .2, .28, R.uniform(.04, .16), mat(R.choice(BOOK), .4), R.uniform(-.3, .3)) for k in range(16)]
        for k in range(17): x = -2.1 + k * .26; box(x, .3 + (k % 3) * .15, .56 + (k % 3) * .05, .19, .035, .28, mat(R.choice(BOOK), .35), 0, -.25); box(x, .28 + (k % 3) * .15, .66 + (k % 3) * .05, .13, .035, .06, mat(0xf0e8d0), 0, -.25)
        person(-1.2, 2.7, 0x4a5a6a)
    elif i == 3: # toys
        shelf(0, D - .25, 4.2, 2.3, 5, 0xe8d8b0, fill=0); [ (ball(-2 + k % 12 * .36, D - .32, .16 + (k // 12) * .46, .1, mat(c, .4)), box(-1.85 + k % 12 * .36, D - .35, .05 + (k // 12) * .46, .12, .12, .16, mat(R.choice([0xd83a2a, 0x2a6ad8, 0xe8c030, 0x3aa050]), .4))) for k in range(60) for c in [R.choice([0xd83a2a, 0x2a6ad8, 0xe8c030, 0x3aa050, 0xe880a0])]]
        for x, s in ((-1.4, 1), (.2, 1.25), (1.6, .9)): m = mat(0xa8743c, .95, noise=20); ball(x, .5, .55 + .2 * s, .2 * s, m, 1.1); ball(x, .47, .55 + .52 * s, .14 * s, m); [ball(x + q * .11 * s, .48, .55 + .64 * s, .05 * s, m) for q in (-1, 1)]; [ball(x + q * .17 * s, .36, .55 + .1 * s, .075 * s, m, 1.4) for q in (-1, 1)]; ball(x, .47 - .13 * s, .55 + .49 * s, .055 * s, mat(0xe0c090))
        for k in range(5): box(-.95 + k * .24, .25, .56, .2, .13, .12, mat([0xd83a2a, 0x2a6ad8, 0xe8c030, 0x3aa050, 0xd83a2a][k], .3)); [cyl(-.95 + k * .24 + q * .06, .18, .56, .035, .03, mat(0x111111), 1.57) for q in (-1, 1)]
        tree(2.0, 1.3, 1.9, 50); [box(.9 + k * .2, .35, .55, .17, .17, .17 + .05 * (k % 2), mat([0xb8281e, 0xd8b040, 0x2f6a44][k % 3], .3)) for k in range(3)]
    elif i == 4: # flowers
        for k in range(34): x = -2.1 + (k % 12) * .38; y = .25 + (k // 12) * .75; z = .55 + (k // 12) * .05 if k < 12 else .3 * (k // 12); cyl(x, y, z, .1, .2, mat(R.choice([0x5a6468, 0x8a9a94, 0xb06a48]), .4)); c = R.choice([0xc8202a, 0xe86a9a, 0xf4f0e8, 0xe8b030, 0xd85a28, 0x8a4ab0]); [ball(x + R.uniform(-.13, .13), y + R.uniform(-.1, .1), z + R.uniform(.28, .5), .04, mat(c, .7)) for _ in range(11)]; [ball(x + R.uniform(-.12, .12), y + R.uniform(-.1, .1), z + R.uniform(.2, .34), .05, mat(0x2f6a34, .7)) for _ in range(6)]
        [obj(mesh('tor'), mat(0x1f4a2a, .9, noise=20), (x, D - .1, 1.9), (.7, .7, 1.2), (1.57, 0, 0)) for x in (-1.4, 0, 1.4)]; [tree(x, 2.9, 1.5, 24) for x in (-1.9, 1.9)]; plant(-.8, 2.6, 0, 1.8); plant(.8, 2.6, 0, 1.8); person(.1, 2.8, 0x3a6a4a)
    elif i == 5: # bar
        box(0, 2.5, 0, 3.8, .5, 1.1, mat(0x3a2018, .25, noise=6)); box(0, 2.45, 1.1, 3.9, .65, .05, mat(0x6a3a20, .2)); [box(0, D - .15, .9 + j * .5, 3.6, .2, .03, mat(0x2a1a14, .3)) for j in range(3)]; [cyl(-1.7 + k % 22 * .16, D - .17, .93 + (k // 22) * .5, .036, R.uniform(.24, .33), mat(R.choice([0x4a7a3a, 0xc88a2a, 0x8a2a1a, 0xd8d8d0, 0x2a4a6a]), .08)) for k in range(66)]; [box(0, D - .04, .9 + j * .5, 3.6, .01, .04, mat([0xff5aa0, 0x50b8ff, 0xffa040][j], emit=9)) for j in range(3)]
        [ (cyl(x, 2.0, 0, .02, .72, mat(0x888888, .3, 1)), cyl(x, 2.0, .72, .18, .07, mat(0x8a1a1a, .4))) for x in (-1.5, -.75, 0, .75, 1.5)]; person(-.75, 1.9, 0x24406a, h=1.6); person(.75, 1.9, 0x6a2a3a, h=1.65); person(0, 2.95, 0x18181a); [pendant(x, 2.3, H, 1.9, .14, 0xff9a50, 26, 0x18181a) for x in (-1.2, 0, 1.2)]
    elif i == 6: # kiosk
        [shelf(x, D - .25, 1.45, 2.3, 5, 0xd8d8d4, fill=0) for x in (-1.5, 0, 1.5)]; [box(-2.1 + k % 21 * .2, D - .33, .06 + (k // 21) * .46, .15, .15, R.uniform(.14, .3), mat(R.choice([0xd83a2a, 0x2a6ad8, 0xe8c030, 0x3aa050, 0xf0f0ec, 0x8a2a6a]), .35)) for k in range(105)]; box(1.6, 1.8, 0, .8, .7, 1.95, mat(0xd0d8e0, .2)); box(1.6, 1.44, .2, .7, .02, 1.6, mat(0xe8f4ff, emit=2.5)); [cyl(1.3 + k % 6 * .11, 1.41, .25 + (k // 6) * .38, .035, .24, mat(R.choice([0x3a7a2a, 0xb8281e, 0xc88a2a]), .2)) for k in range(24)]
        for k in range(16): x = -2.1 + k * .24; box(x, .3, .57, .2, .03, .28, mat(R.choice(BOOK), .3), 0, -.3); box(x, .27, .74, .17, .03, .05, mat(R.choice([0xf8f4e8, 0xe8c030, 0xd83a2a])), 0, -.3)
    else: # fashion and gifts
        for x, c in ((-1.5, 0x8a2f24), (-.5, 0x24406a), (.6, 0xc8b48a), (1.6, 0x2f4a3a)): cyl(x, .5, .55, .13, .02, mat(0xc8c8c8, .2, 1)); cyl(x, .5, .55, .012, .8, mat(0xc8c8c8, .2, 1)); o = ball(x, .5, 1.65, .22, mat(c, .9, noise=20), 1.7); o.scale[1] *= .6; cone(x, .5, .95, .27, .75, mat(c, .9, noise=20)); ball(x, .5, 2.15, .09, mat(0xe8e0d4, .4), 1.3)
        [cyl(x, 2.6, 1.55, .02, 0.02, mat(0x888888)) for x in (0,)]; [box(-1.8 + k * .11, 2.6, .75, .05, .4, .95, mat(R.choice(BOOK), .9)) for k in range(33)]; box(0, 2.6, 1.72, 3.8, .03, .03, mat(0x999999, .2, 1)); tree(1.9, 1.7, 1.9, 60); box(-1.7, D - .3, 0, .9, .5, 1.0, mat(0xb08a5c, .3))
def front(i): # things that hang in or stand behind the pane; 1.2 x 2 m, transparent background, lit from the room
    W, H = 1.2, 2.0; R.seed(500 + i); bpy.context.scene.render.film_transparent = True; area(0, 1.6, 1.4, 1.4, 1.8, 0xffcf98, 60, -1.57); area(0, -1.5, 1.2, 2, 2, 0xc8d8f0, 22, 1.57)
    def drape(x0, x1, z0, z1, col, folds, alpha=1, tie=0):
        me = bpy.data.meshes.new('d'); n, k = 90, 24; v = []; f = []
        for j in range(k + 1):
            t = j / k; q = 1 - tie * math.exp(-((t - .38) / .22) ** 2)
            for a in range(n + 1): u = a / n; v.append((x0 + (x1 - x0) * u * q, .06 + .028 * math.sin(u * folds * 6.283 + math.sin(t * 3) * .4), z0 + (z1 - z0) * t))
        for j in range(k):
            for a in range(n): p = j * (n + 1) + a; f.append((p, p + 1, p + n + 2, p + n + 1))
        me.from_pydata(v, [], f); m = mat(col, .95, alpha=alpha); m2 = m
        if not m.node_tree.nodes.get('tr'): nt = m.node_tree; b = nt.nodes['Principled BSDF']; tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); tr.name = 'tr'; tr.inputs[0].default_value = lin(col); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .5; nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); out = nt.nodes['Material Output']; tp = nt.nodes.new('ShaderNodeBsdfTransparent'); m3 = nt.nodes.new('ShaderNodeMixShader'); m3.inputs[0].default_value = alpha; nt.links.new(tp.outputs[0], m3.inputs[1]); nt.links.new(mx.outputs[0], m3.inputs[2]); nt.links.new(m3.outputs[0], out.inputs[0])
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new('d', me); me.materials.append(m2); bpy.context.scene.collection.objects.link(o)
    def sides(col, w=.3, tie=.45): drape(-W / 2, -W / 2 + w, 0, H, col, 5, tie=tie); drape(W / 2, W / 2 - w, 0, H, col, 5, tie=tie)
    def star(x, z, r, col=0xffe2a8, e=1.0):
        for k in range(25): u = R.random() * 2 - 1; g = k * 2.39996; u = 1 - 2 * (k + .5) / 25; s = math.sqrt(1 - u * u); d = (s * math.cos(g), s * math.sin(g), u); o = cone(x + d[0] * r * .62, .06 + d[1] * r * .62, z + d[2] * r * .62, r * .2, r * .8, mat([0xffe2a8, 0xf8a848, 0xffc870][k % 3], emit=e)); o.location = (x + d[0] * r * .62, .06 + d[1] * r * .62, z + d[2] * r * .62); o.rotation_euler = (math.acos(d[2]), 0, math.atan2(d[1], d[0]) + 1.5708); 
        ball(x, .06, z, r * .32, mat(col, emit=e)); cyl(x, .06, z + r, .004, H - z - r, mat(0x222222))
    def arch(x, z, r, n=7): # Schwibbogen
        wd = mat(0xb07a44, .6); bs = 28
        for k in range(bs): a = math.pi * k / (bs - 1); box(x + math.cos(a) * r, .02, z + math.sin(a) * r * .8 - .012, .05, .03, .025, wd, ry=0)
        box(x, .02, z - .02, 2 * r + .1, .1, .025, wd)
        for k in range(n): a = math.pi * (k + .5) / n; px = x + math.cos(a) * r; pz = z + math.sin(a) * r * .8; cyl(px, .02, pz, .012, .07, mat(0xf4eee0)); ball(px, .02, pz + .095, .02, mat(0xffc060, emit=30), 1.7)
        for q in (-.55, -.2, .15, .5): cone(x + q * r, .02, z, .045, .12 + .05 * abs(q), wd)
        ball(x, .02, z + .12, .04, wd); cone(x, .02, z, .05, .1, wd)
    if i == 0: sides(0xf2ece0, .34)
    elif i == 1: sides(0xe8dcc8, .24); arch(0, .04, .42)
    elif i == 2: star(0, 1.28, .3); [cyl(-.3 + k * .3, .03, 0, .05, .14, mat(0xb06a48)) for k in range(3)]; [plant(-.3 + k * .3, .05, 0, .5) for k in range(3)]
    elif i == 3: drape(-W / 2, W / 2, 0, 1.05, 0xf8f4ec, 13, .8); [cyl(-.36 + k * .24, .0, 0.02, .022, .2 + .05 * (k % 2), mat(0xf4e8d0, .4)) for k in range(4)]; [ball(-.36 + k * .24, .0, .26 + .05 * (k % 2), .018, mat(0xffc060, emit=30), 1.9) for k in range(4)]
    elif i == 4: box(0, .05, 1.05, W, .02, .95, mat(0xe0cba4, .9, emit=.12)); box(0, .04, 1.02, W, .03, .04, mat(0xd8ccb8)); plant(.3, .05, 0, .8)
    elif i == 5: drape(-W / 2, .01, 0, H, 0xc8a070, 9); drape(W / 2, -.01, 0, H, 0xc8a070, 9)
    elif i == 6:
        sides(0xb8442f, .22, .3); n = 46
        for k in range(n): t = k / n * (2 * (W + H)); x, z = (t - W / 2, .05) if t < W else (W / 2 - .05, t - W) if t < W + H else (W / 2 - (t - W - H), H - .06) if t < 2 * W + H else (-W / 2 + .05, H - (t - 2 * W - H)); ball(x, .02 + R.uniform(0, .02), z + R.uniform(-.02, .02), .014, mat([0xffb450, 0xffd890][k % 2], emit=26))
    else: sides(0x8a9a90, .2, .2); plant(-.25, .05, 0, .9); plant(.28, .05, 0, .65, 0xe8e4da); [box(.0 + k * .035, .05, 0, .03, .12, .2, mat(R.choice(BOOK))) for k in range(4)]
SP = {'room': (3.6, 3.1, 16, room, 580, 500), 'shop': (4.6, 2.9, 8, shop, 1010, 636), 'front': (1.2, 2.0, 8, front, 360, 600)}
W, H, n, fn, rx, ry = SP[KIND]; DC = W if KIND != 'front' else 4
for i in range(A, min(B + 1, n)):
    s = reset(); fn(i); c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = (0, -DC, H / 2); o.rotation_euler = (math.pi / 2, 0, 0); c.sensor_fit = 'HORIZONTAL'; c.angle = 2 * math.atan(W / 2 / DC); c.clip_start = DC - (.001 if KIND != 'front' else .3)
    s.render.resolution_x = rx; s.render.resolution_y = ry; s.render.filepath = f'{OUT}/{KIND}{i:02d}.png'; s.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True); print('done', KIND, i, flush=True)
