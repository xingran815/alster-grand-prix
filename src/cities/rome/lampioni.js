// The tall street lamps of kit.js in great number: full shape close by, a plain post with two arms farther off, and their light on the ground.
import * as THREE from '../../../vendor/three.module.min.js';
import { M, Q } from '../../gfx.js';
import { Field } from '../../lean.js';
import * as I from './kit.js';

const IRON = 0x2c3a34, V = new THREE.Vector3();
const plain = (b) => { b.box('plain', 0, 0, 0, 1, 0.7, 1, 0xcabb9e); b.cyl('plain', 0, 0.7, 0, 0.16, 0.07, 8, IRON, 5); for (const s of [-1, 1]) { I.stick(b, 'plain', [0, 7.7, 0], [s * 0.8, 8.5, 0], 0.045, IRON, 0.045, 3); I.stick(b, 'plain', [s * 0.8, 8.5, 0], [s * 1.43, 8.1, 0], 0.045, IRON, 0.045, 3); b.cyl('plain', s * 1.43, 7.75, 0, 0.34, 0.12, 0.2, IRON, 6); b.ball('gloss', s * 1.43, 7.66, 0, 0.25, 0xf6f2e4, 1, 0.9, 5); } };
/** list: matrices of the feet. o: { k: how much light they throw, r: how far, lit: false in the daytime } */
export function lampioni(c, list, { k = 1, r = 14, lit = true } = {}) {
  const hi = I.shape(I.lamp), lo = I.shape(plain), all = new Field(c.g, hi.map(([g, m, n]) => { const w = lo.find((q) => q[2] === n)[0]; g.userData.low = { g: w, sh: true }; return [g, m, w]; }), list.map((m) => [m, 0xffffff]), true, [16, 30, 60][Q.level ?? 2]); c.fields.push(all); for (const { me } of all.sets) for (const m of me) if (m.material === M.gloss) m.castShadow = false; // the globes are too small for a shadow
  if (lit) for (const m of list) { c.b.at(m); for (const x of [-1.43, 1.43]) c.b.light(x, 7.9, 0, 2.5, 0xffcc88, 1.4); c.lampList.push({ p: V.setFromMatrixPosition(m).clone().setY(m.elements[13] + 4), color: new THREE.Color(0xffc070).multiplyScalar(k), r }); }
}
