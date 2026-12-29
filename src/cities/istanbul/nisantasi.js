// The shopping streets of Nişantaşı before New Year: curtains of light over the road, trees wound with lamps, tall lit firs, presents, shop windows.
import * as THREE from '../../../vendor/three.module.min.js';
import { bare, fir } from '../../props.js';
import { TAU } from '../../util.js';
import { stick } from './kit.js';

const WARM = [0xffd890, 0xffc870, 0xffe6b8], GOLD = 0xe0a838, RED = 0xc01c24, V = new THREE.Vector3();
/** What stands in for the next stretch while one looks at it from the bridge: [x, z] in the world lies on its ground. c: the stretch before or itself, s: where it begins */
export function quarter(c, s) { const e = [...c.mat(s, 0).elements], d = c.dir(Math.min(s, c.len - 1)); return (x, z) => { const f = (x - e[12]) * d.x + (z - e[14]) * d.z, q = (z - e[14]) * d.x - (x - e[12]) * d.z; return f > 0 && f < 560 && q > -140 && q < 290; }; }
/** Lamps that hang down in strands like a curtain, low at the sides and high in the middle. b stands on the road, w: half the width, y: height of the wire */
export function curtain(b, r, w, y, kind) {
  const n = 25, top = (x) => y - 1.1 * (1 - (x / w) ** 2); let was; for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * w, h = top(x), l = 0.7 + 3.1 * Math.abs(x / w) ** 1.6 + 0.5 * Math.sin(i * 1.9), m = Math.max(2, Math.round(l / 0.34)); if (was) stick(b, 'plain', was, [x, h, 0], 0.014, 0x14161c, 0.014, 3); was = [x, h, 0]; for (let k = 0; k < m; k++) b.light(x, h - 0.1 - k * 0.34, 0, 0.42, WARM[(i + k) % 3], 2.1, r()); }
  if (kind) { const R = 1.25, cy = y - 3.1; stick(b, 'plain', [0, y - 1.1, 0], [0, cy + R, 0], 0.02, 0x14161c, 0.02, 3); for (let i = 0; i < 46; i++) { const u = 1 - 2 * (i + 0.5) / 46, a = i * 2.39996, q = Math.sqrt(1 - u * u) * R; b.light(Math.cos(a) * q, cy + u * R, Math.sin(a) * q, 0.44, kind > 1 ? 0xff5a40 : 0xfff0d0, 2.2, r()); } } // a ball of light in the middle
  else for (const x of [-w * 0.42, w * 0.42]) for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, R = i % 3 ? 0.42 : 0.95; b.light(x + Math.sin(a) * R, y - 3.4 + Math.cos(a) * R, 0, 0.42, 0xf4f8ff, 2.1, r()); } // snow crystals
}
/** Tree wound with lamps from the trunk to the twigs, h metres high */
export function wound(b, r, h) { const m = b.m.clone(); bare(b, h, r); b.at(m); for (let y = 0.5; y < h * 0.4; y += 0.24) { const a = y * 7; b.light(Math.cos(a) * 0.24, y, Math.sin(a) * 0.24, 0.3, WARM[Math.round(y * 9) % 3], 1.8, r()); } for (let i = 0; i < h * 9; i++) { const a = r() * TAU, R = h * 0.36 * Math.sqrt(r()); b.light(Math.cos(a) * R, h * (0.68 + (r() - 0.42) * 0.55), Math.sin(a) * R, 0.36, WARM[i % 3], 1.9, r()); } }
/** Parcel with a ribbon; its lid stands over a little */
export function present(b, x, z, w, h, col, tie = GOLD, ry = 0) { const m = b.m.clone(); b.at(b.local(x, 0, z, 0, ry, 0).clone()); b.box('gloss', 0, 0, 0, w, h * 0.82, w, col).box('gloss', 0, h * 0.8, 0, w * 1.08, h * 0.2, w * 1.08, col, 0, 1.15); for (const q of [0, 1]) b.box('gloss', 0, 0.01, 0, q ? w * 0.16 : w * 1.1, h + 0.02, q ? w * 1.1 : w * 0.16, tie); for (const e of [-1, 1]) b.torus('gloss', e * w * 0.17, h + w * 0.12, 0, w * 0.16, w * 0.05, tie, 1, 0, e * 0.5, 12); b.at(m); }
/** The great tree of the square: balls, ribbons of lamps, a star of light on top, presents below */
export function tree(c, b, r, h) {
  const m = b.m.clone(); fir(b, h, true, r); b.at(m); for (let i = 0; i < h * 9; i++) { const t = 1 - Math.sqrt(r()), a = r() * TAU, R = h * 0.34 * (1 - t) + 0.1, y = h * (0.12 + t * 0.8); b.ball('gloss', Math.cos(a) * R, y, Math.sin(a) * R, r.range(0.16, 0.3), r.pick([RED, GOLD, 0xf4f0e8, RED]), 1, 1, 9); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, R = i % 2 ? 0.4 : 1; b.light(Math.sin(a) * R, h + 0.6 + Math.cos(a) * R, 0, 0.6, 0xfff0c0, 2.2); } b.light(0, h + 0.6, 0, 3, 0xffe0a0, 0.8); b.cyl('plain', 0, 0, 0, h * 0.2, h * 0.2, 0.5, 0x7a1a1e, 24);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r.range(-0.1, 0.1), d = h * 0.27 + r() * 0.6, w = r.range(0.7, 1.5); present(b, Math.cos(a) * d, Math.sin(a) * d, w, w * r.range(0.7, 1.1), r.pick([RED, 0xf0ece0, 0x1c5a3c, GOLD, 0x2a3a7a]), i % 2 ? GOLD : 0xf4f0e8, r() * 2); } const e = m.elements; c.lampList.push({ p: V.set(e[12], e[13] + 5, e[14]).clone(), color: new THREE.Color(0xffc070).multiplyScalar(2.4), r: h * 1.5 });
}
/** Little firs in pots, wound with lamps, on both sides of a shop door */
export function pots(b, r) { for (const x of [-1.3, 1.3]) { b.box('gloss', x, 0, 0, 0.55, 0.5, 0.55, RED); b.cone('plain', x, 0.45, 0, 0.5, 1.5, 0x1c4a2c, 9); b.cone('plain', x, 0.95, 0, 0.36, 1.15, 0x22562f, 9); for (let i = 0; i < 16; i++) { const t = r(), a = r() * TAU, R = 0.5 * (1 - t) + 0.05; b.light(x + Math.cos(a) * R, 0.55 + t * 1.45, Math.sin(a) * R, 0.14, WARM[i % 3], 1.8, r()); } } }
