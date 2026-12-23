# Step 2 (Blender): real cloth simulation of coat bodies and sleeves on simple forms. The folds are kept as
# relief in the coat's own (round, up) coordinates, so every coat of the crowd can use them.
import bpy, sys, os, numpy as np, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from cast import *
OUT = WORK + '/drape'; os.makedirs(OUT, exist_ok=True)
# name: circumference, length, columns, rows, slack in the cloth, pressure, seam spacing, frames, stiffness, bend, gravity
J = {
 'puffer_body':   dict(c=1.24, l=1.0, nu=320, nv=256, slack=0.15, press=9, seam=.092, fr=34, ten=12, bend=.08, g=.4),
 'puffer_sleeve': dict(c=.54, l=.62, nu=192, nv=224, slack=0.15, press=10, seam=.092, fr=34, ten=12, bend=.05, g=.3, arm=1),
 'wool_body':     dict(c=1.16, l=1.0, nu=288, nv=250, slack=0.035, press=0, seam=0, fr=46, ten=18, bend=1.6, g=1),
 'wool_sleeve':   dict(c=.50, l=.62, nu=176, nv=220, slack=0.075, press=0, seam=0, fr=46, ten=18, bend=.9, g=.6, arm=1),
 'parka_body':    dict(c=1.22, l=1.0, nu=320, nv=280, slack=0.055, press=.5, seam=0, fr=46, ten=14, bend=.25, g=1, waist=.55),
 'parka_sleeve':  dict(c=.54, l=.62, nu=192, nv=224, slack=0.11, press=.5, seam=0, fr=46, ten=14, bend=.16, g=.6, arm=1),
 'jersey_leg':    dict(c=.46, l=.95, nu=160, nv=320, slack=0.05, press=0, seam=0, fr=40, ten=14, bend=.3, g=.8, arm=1),
}
def grid(nu, nv, c, l, arm, bulge=0):
    th = np.arange(nu) / nu * 2 * np.pi; t = np.linspace(0, 1, nv); T, H = np.meshgrid(t, th, indexing='ij'); asp = 1 if arm else .74
    a = c / np.pi / (1 + asp); x = np.sin(H) * a; y = -np.cos(H) * a * asp; z = T * l
    if arm: b = .06 * np.sin(np.pi * np.clip(T, 0, 1)) ** 2; y = y + b
    return np.stack([x, y, z], -1)
def run(k, o):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; nu, nv = o['nu'], o['nv']; arm = o.get('arm'); G = grid(nu, nv, o['c'], o['l'], arm); rng = np.random.default_rng(5)
    F = [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu)]
    me = bpy.data.meshes.new(k); me.from_pydata(G.reshape(-1, 3).tolist(), [], F); ob = bpy.data.objects.new(k, me); sc.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    # soft noise breaks the symmetry
    n = rng.normal(size=(nv, nu)); f = np.fft.rfft2(n); ky = np.fft.fftfreq(nv)[:, None] * nv / o['l']; kx = np.fft.rfftfreq(nu)[None] * nu / o['c']; f *= np.exp(-(kx ** 2 + ky ** 2) / (2 * 9 ** 2)); n = np.fft.irfft2(f, (nv, nu)); n /= n.std()
    S = G.copy(); d = G - G.mean(1, keepdims=True); d /= np.linalg.norm(d, axis=-1, keepdims=True); S += d * n[..., None] * .0035
    ob.shape_key_add(name='Basis'); st = ob.shape_key_add(name='start'); st.data.foreach_set('co', S.reshape(-1)); st.value = 1
    
    pin = ob.vertex_groups.new(name='pin'); t = np.linspace(0, o['l'], nv); pins = np.zeros(nv); pins[:2] = 1; pins[-2:] = 1
    if o['seam']:
        s0 = o['seam'] * .5
        for s in np.arange(s0, o['l'], o['seam']): pins[np.argmin(abs(t - s))] = 1
    if o.get('waist'): pins[np.argmin(abs(t - o['waist']))] = .6
    if not arm and not o['seam']: pins[:2] = .12
    for j in np.nonzero(pins)[0]: pin.add([int(j * nu + i) for i in range(nu)], float(pins[j]), 'REPLACE')
    # the wearer
    C = grid(48, 40, o['c'] - (.05 if arm else .10), o['l'], arm); C = C.copy(); 
    cm = bpy.data.meshes.new('c'); cm.from_pydata(C.reshape(-1, 3).tolist(), [], [(j * 48 + i, j * 48 + (i + 1) % 48, (j + 1) * 48 + (i + 1) % 48, (j + 1) * 48 + i) for j in range(39) for i in range(48)]); co = bpy.data.objects.new('c', cm); sc.collection.objects.link(co); co.modifiers.new('col', 'COLLISION'); co.collision.thickness_outer = .003; co.collision.cloth_friction = 12
    m = ob.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 7; s.mass = .25; s.tension_stiffness = s.compression_stiffness = o['ten']; s.shear_stiffness = o['ten'] * .5; s.bending_stiffness = o['bend']; s.tension_damping = 8; s.compression_damping = 8; s.shear_damping = 6; s.bending_damping = .8; s.air_damping = 3; s.vertex_group_mass = 'pin'; s.pin_stiffness = 50; s.shrink_min = s.shrink_max = -o['slack']
    if o['press']: s.use_pressure = True; s.uniform_pressure_force = o['press']
    s.effector_weights.gravity = o['g']; m.collision_settings.use_collision = True; m.collision_settings.distance_min = .003; m.collision_settings.collision_quality = 2; m.point_cache.frame_end = o['fr'] + 1
    t0 = time.time()
    for f in range(1, o['fr'] + 1): sc.frame_set(f)
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = np.zeros(nu * nv * 3); e.data.vertices.foreach_get('co', q); q = q.reshape(nv, nu, 3); np.savez_compressed(f'{OUT}/{k}.npz', P=q, G=G); print('DRAPE', k, round(time.time() - t0), 's', 'move', np.abs(q - G).max().round(3), np.linalg.norm(q - G, axis=-1).mean().round(4), flush=True)
for k in (sys.argv[1:] or J): run(k, J[k])
