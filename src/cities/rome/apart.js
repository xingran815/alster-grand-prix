// Less to draw: things in a batch of their own, which is not cut into so many squares, and things that stay hidden while the player is far.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch } from '../../gfx.js';
import { nearest } from './land.js';

/** Runs fn; all it puts into c.b and c.g becomes one group. show(s): whether one could see it from metre s of the stretch */
export function apart(c, fn, show) {
  const b = c.b, all = c.g, g = c.g = new THREE.Group(); c.b = new Batch(); c.b.ctx = c; fn(); c.b.build(g); c.b = b; c.g = all; all.add(g); if (show) c.anims.push((t, dt, s) => { g.visible = show(s); });
}
const FLAT = ['dust', 'paving', 'hoardings', 'skids'];
/** steps: [[a, s0]]. What stands beside the road beyond metre a (squares of the batch without their lights, covers of the road, boards, monuments but not those in keep) stays hidden until the player reaches metre s0, which may lie before the start. Later steps count more. */
export function veil(c, steps, keep = []) {
  let far; const V = new THREE.Vector3(), near = nearest(c), at = (o) => { if (!o.isMesh) return V.setFromMatrixPosition(o.matrix); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return V.copy(o.geometry.boundingSphere.center); };
  const find = () => c.g.children.filter((o) => (o.isMesh ? (o.userData.cell && o.name !== 'glow') || FLAT.includes(o.name) : c.landmarks.includes(o.children[0]) && !keep.includes(o.children[0]))).map((o) => { const m = near(at(o).x, V.z)[1], q = steps.findLast(([a]) => m > a); return { o, s0: q && q[1] }; }).filter((q) => q.s0 !== undefined);
  c.anims.push((t, dt, s) => { far ??= find(); for (const { o, s0 } of far) if (o.isMesh) o.layers.mask = s > s0 ? 1 : 0; else o.visible = s > s0; });
}
