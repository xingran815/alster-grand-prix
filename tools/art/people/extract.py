# Step 1 (Blender): people and movements out of the FBX files into plain arrays. y up, facing +z, metres.
import bpy, sys, os, glob, numpy as np
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from cast import *
Z2Y = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
def load(f): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f); return next(o for o in bpy.data.objects if o.type == 'ARMATURE')
def rigid(m): l, q, s = m.decompose(); return [*l, q.x, q.y, q.z, q.w]
what = sys.argv[1]
if what == 'av':
    for a, _ in CAST:
        if os.path.exists(f'{WORK}/av/{a}.npz') and '-f' not in sys.argv: continue
        arm = load(glob.glob(f'{RB}/Assets/Avatars/*/{a}/Export/{a}.fbx')[0]); W = Z2Y @ arm.matrix_world
        rest = np.array([rigid(W @ arm.data.bones['Bip01 ' + b].matrix_local) for b in BONES]); out = dict(rest=rest); P = []; N = []; UV = []; VI = []; MI = []; WT = []; mats = []; base = 0
        for o in [o for o in bpy.data.objects if o.type == 'MESH']:
            me = o.data; me.calc_loop_triangles(); M = Z2Y @ o.matrix_world; R = np.array(M.to_3x3()); nv = len(me.vertices)
            co = np.zeros(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ R.T + np.array(M.translation); P.append(co)
            # every bone folds into the nearest one that is kept
            mp = {}
            for g in o.vertex_groups:
                b = arm.data.bones.get(g.name)
                while b and b.name.replace('Bip01 ', '') not in BONES: b = b.parent
                mp[g.index] = BONES.index(b.name.replace('Bip01 ', '')) if b else 0
                n = g.name.replace('Bip01 ', '')
                if n[2:8] == 'Finger' and n[8:] and n not in BONES: s = n[:2]; mp[g.index] = BONES.index(s + 'Finger0') if n[8] == '0' else BONES.index(s + ('Finger2' if len(n) == 9 else 'Finger21'))
            w = np.zeros((nv, len(BONES)))
            for v in me.vertices:
                for g in v.groups: w[v.index, mp[g.group]] += g.weight
            WT.append(w / np.maximum(w.sum(1, keepdims=True), 1e-6))
            t = me.loop_triangles; nt = len(t); vi = np.zeros(nt * 3, int); t.foreach_get('vertices', vi); li = np.zeros(nt * 3, int); t.foreach_get('loops', li); mi = np.zeros(nt, int); t.foreach_get('material_index', mi)
            uv = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
            cn = np.zeros(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3) @ np.linalg.inv(R); cn /= np.linalg.norm(cn, axis=1, keepdims=True)
            VI.append(vi.reshape(-1, 3) + base); base += nv; UV.append(uv[li].reshape(-1, 3, 2)); N.append(cn[li].reshape(-1, 3, 3)); MI.append(mi + len(mats)); mats += [m.name for m in me.materials]
        P = np.concatenate(P); np.savez_compressed(f'{WORK}/av/{a}.npz', P=P, W=np.concatenate(WT), T=np.concatenate(VI), UV=np.concatenate(UV), N=np.concatenate(N), M=np.concatenate(MI), mats=mats, **out); print('AV', a, P.min(0).round(2), P.max(0).round(2), mats, len(np.concatenate(VI)))
else:
    for s in 'mf':
        for c in CLIPS:
            if len(sys.argv) > 2 and not c.startswith(sys.argv[2]): continue
            f = glob.glob(f'{RB}/Assets/Animations/*/{s}_{c}.max.fbx')
            if not f: print('MISSING', s, c); continue
            arm = load(f[0]); sc = bpy.context.scene; act = arm.animation_data.action; a, b = act.frame_range; fps = sc.render.fps / sc.render.fps_base; R = 30 if c[:4] in ('walk', 'run_') else 15; n = int(round((b - a) / fps * R)); fr = []; W = Z2Y @ arm.matrix_world
            for i in range(n + 1):
                t = a + i * fps / R; sc.frame_set(int(t), subframe=t % 1); W = Z2Y @ arm.matrix_world; fr.append([rigid(W @ arm.pose.bones['Bip01 ' + q].matrix) for q in BONES])
            fr = np.array(fr); rest = np.array([rigid(W @ arm.data.bones['Bip01 ' + q].matrix_local) for q in BONES]); np.savez_compressed(f'{WORK}/an/{s}_{c}.npz', fr=fr, rest=rest)
            d = np.abs((fr[0, :, 3:] * fr[-1, :, 3:]).sum(1)).min(); print('AN', s, c, 'fps', fps, 'sec', round(n / 15, 1), 'pel', fr[0, 0, :3].round(2), fr[-1, 0, :3].round(2), 'loop', round(float(np.degrees(2 * np.arccos(min(1, d)))), 1), flush=True)
