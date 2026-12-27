// The street lamps of the evening stretches, drawn as many copies of one lamp, with the light they throw.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { Field } from '../../lean.js';
import * as I from './kit.js';

const low = (b) => { b.cyl('plain', 0, 0, 0, 0.55, 0.4, 0.85, 0xb8ac98, 4); b.cyl('plain', 0, 0.8, 0, 0.13, 0.08, 7.4, 0x2c3834, 5); b.box('plain', 0, 8.1, 0, 2.8, 0.1, 0.08, 0x2c3834); for (const x of [-1.43, 1.43]) b.ball('gloss', x, 7.95, 0, 0.27, 0xf6f2e4, 1, 0.9, 5); };
/** list: matrices of the lamps' feet, k: strength of the light on the ground, r: how far it reaches */
export function lampioni(c, list, k, r = 11) {
  const hi = I.shape(I.lamp), lo = I.shape(low), col = new THREE.Color(0xffb868).multiplyScalar(k); c.fields.push(new Field(c.g, hi.map(([g, m, n]) => [g, m, lo.find((q) => q[2] === n)[0]]), list.map((m) => [m, 0xffffff]), Q.level > 0, [14, 26, 45][Q.level ?? 2]));
  for (const m of list) { const e = m.elements; for (const x of [-1.43, 1.43]) c.b.at(m).light(x, 7.95, 0, 2.3, 0xffc880, 1.45); c.lampList.push({ p: new THREE.Vector3(e[12], e[13] + 5, e[14]), color: col, r }); }
}
