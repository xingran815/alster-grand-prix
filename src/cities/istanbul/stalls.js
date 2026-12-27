// What is sold in the street from spring to late summer: corn from the grill, meatballs in bread, melons, ice cream that a man in a waistcoat keeps out of reach.
// The front (+z) looks at the road; the seller stands behind at z = -1.
import * as THREE from '../../../vendor/three.module.min.js';
import { stick } from './kit.js';
import { TAU } from '../../util.js';

const PI = Math.PI, BRASS = 0xd8a840, STRIPES = [0xf4f0e6, 0xb81c1c];
// Striped roof on four posts with a scalloped edge
const roof = (b, w, d, h, cols) => { for (const s of [-1, 1]) for (const z of [-d / 2, d / 2]) b.box('plain', s * w / 2, 0, z, 0.06, h, 0.06, 0x4a3a2c); const n = Math.round(w / 0.35), q = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * q, col = cols[i % cols.length]; b.box('two', x, h + 0.1, 0.08, q, 0.04, d + 0.5, col, 0, 1, 0.12); b.box('two', x, h - 0.24, d / 2 + 0.33, q, 0.26, 0.02, col); } };
// Corn cobs on the coals, a pot of boiled ones, a red cart
export function corn(b) {
  b.box('gloss', 0, 0.5, 0, 1.9, 0.5, 0.95, 0xb01c1c); b.box('metal', 0, 1.0, 0, 2.0, 0.06, 1.05, BRASS); for (const s of [-1, 1]) for (const z of [-0.4, 0.4]) b.torus('gloss', s * 1.0, 0.36, z, 0.33, 0.05, 0x1a1c20, 1, PI / 2, 0, 14);
  b.box('metal', -0.35, 1.06, 0, 1.1, 0.14, 0.75, 0x2c2a28); b.box('glow', -0.35, 1.2, 0, 1.0, 0.02, 0.65, 0xff5a18, 0, 0.9); for (let i = 0; i < 9; i++) for (const z of [-0.17, 0.17]) { b.cyl('gloss', -0.8 + i * 0.115, 1.27, z - 0.14, 0.045, 0.028, 0.3, (i * 3 + (z > 0 ? 1 : 0)) % 4 ? 0xe8b428 : 0x8a5a1c, 7, 1, PI / 2); if (i % 3 === 0) b.cyl('plain', -0.8 + i * 0.115, 1.27, z + 0.16, 0.03, 0.05, 0.14, 0x9aa84a, 5, 1, PI / 2); }
  b.cyl('metal', 0.6, 1.06, 0, 0.34, 0.36, 0.42, 0xb8bcc0, 16); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.08 + i * 0.03; b.cyl('gloss', 0.6 + Math.cos(a) * r, 1.4, Math.sin(a) * r, 0.05, 0.03, 0.26, 0xf0c840, 6, 1, 0.3 * Math.sin(a), 0.3 * Math.cos(a)); } roof(b, 2.0, 1.1, 2.25, STRIPES); b.light(-0.35, 1.3, 0.1, 2.2, 0xff7a28, 0.7);
}
// Meatballs: a long charcoal grill, bread, tomatoes and peppers behind glass, stools in front
export function grill(b) {
  b.box('plain', 0, 0, 0, 3.6, 0.95, 0.9, 0x6a3a22); for (let i = 0; i < 6; i++) b.box('plain', -1.5 + i * 0.6, 0.12, 0.46, 0.5, 0.7, 0.03, 0xa85a2c); b.box('metal', 0, 0.95, 0, 3.7, 0.06, 1.0, 0xc8ccd0); b.box('metal', -0.75, 1.0, 0, 1.9, 0.16, 0.7, 0x2c2a28); b.box('glow', -0.75, 1.16, 0, 1.8, 0.02, 0.6, 0xff5a18, 0, 0.8);
  for (let i = 0; i < 26; i++) b.ball('gloss', -1.55 + (i % 13) * 0.133, 1.21, i > 12 ? 0.14 : -0.12, 0.055, i % 5 ? 0x6a3418 : 0x9a5a30, 1, 0.62, 6); for (let i = 0; i < 5; i++) b.cyl('gloss', -1.5 + i * 0.36, 1.2, 0.3, 0.04, 0.02, 0.2, i % 2 ? 0x4a8a2a : 0xc83020, 6, 1, 0, PI / 2);
  for (let i = 0; i < 8; i++) b.ball('gloss', 0.5 + (i % 4) * 0.3, 1.08 + (i > 3 ? 0.13 : 0), i % 2 ? 0.1 : -0.12, 0.15, 0xc88a44, 1, 0.55, 8); b.box('glass', 1.0, 1.02, 0.4, 1.5, 0.5, 0.03, 0xb8d0e0); for (let i = 0; i < 9; i++) b.ball('gloss', 0.45 + i * 0.13, 1.06, 0.28, 0.07, i % 3 ? 0xd83a20 : 0x5a9a34, 1, 0.9, 6); roof(b, 3.7, 1.7, 2.4, [0xf4f0e6, 0x1f6a4a]);
  b.box('glow', 0, 2.28, -0.5, 3.2, 0.05, 0.12, 0xffe0b0, 0, 1.6); b.light(0.6, 2.1, 0.5, 2.6, 0xffcf90, 0.8); b.light(-0.75, 1.3, 0.1, 2.4, 0xff7a28, 0.7); for (let i = 0; i < 4; i++) { const x = -1.6 + i * 1.05; b.cyl('gloss', x, 0, 1.7, 0.17, 0.2, 0.36, [0xc83a2a, 0x2a6ab0, 0xe0a030, 0x3a8a4a][i], 9); }
}
const MELON = (() => { const g = new THREE.SphereGeometry(1, 20, 8).toNonIndexed(), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i) + p.getX(i + 1) + p.getX(i + 2), z = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), dark = Math.floor((Math.atan2(z, x) / TAU + 1) * 20) % 2; for (let k = 0; k < 3; k++) c.push(...(dark ? [0.012, 0.07, 0.016] : [0.05, 0.19, 0.035])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; })();
// Pile of water melons with an opened one, a balance and a chalk board
export function melons(b, r) {
  b.box('plain', 0, 0, 0, 3.4, 0.4, 1.5, 0x8a6a3c); const stripe = (x, y, z, q) => b.geom('gloss', MELON, b.local(x, y, z, r() * 0.6, r() * 3, 0, q, q * 0.92, q), 0xffffff); let y = 0.62; for (let l = 0; l < 3; l++, y += 0.36) for (let i = 0; i < 6 - l; i++) for (let k = 0; k < 3 - l; k++) stripe(-1.3 + l * 0.22 + i * 0.48, y, -0.45 + l * 0.2 + k * 0.45, 0.24 + r() * 0.03);
  for (const [x, z, a] of [[1.35, 0.35, 0.3], [1.45, -0.15, -0.4]]) { const m = b.local(x, 0.42, z, 0, a, 0).clone(), o = b.m.clone(); b.at(m); b.ball('gloss', 0, 0.2, 0, 0.27, 0x2f6a2c, 1, 0.9, 12); b.cyl('gloss', 0, 0.2, 0.0, 0.25, 0.25, 0.05, 0xf4f0d8, 16, 1, 0.9); b.cyl('gloss', 0, 0.21, 0.02, 0.22, 0.22, 0.05, 0xe8323a, 16, 1, 0.9); b.at(o); } b.box('plain', -1.9, 0, 0.5, 0.05, 1.2, 0.7, 0x24302a, 0, 1, -0.2);
}
// Ice cream: a counter with copper churns, a brass rail with bells; the long paddle belongs in the seller's hand (see jul.js)
export function ices(b) {
  b.box('gloss', 0, 0, 0, 2.8, 1.0, 0.95, 0x8a1c24); b.box('metal', 0, 1.0, 0, 2.95, 0.07, 1.1, BRASS); for (let i = 0; i < 7; i++) b.box('metal', -1.2 + i * 0.4, 0.15, 0.49, 0.06, 0.7, 0.03, BRASS); for (let i = 0; i < 5; i++) { const x = -1.1 + i * 0.55; b.cyl('metal', x, 0.95, -0.1, 0.22, 0.22, 0.2, 0xb87040, 16); b.ball('gloss', x, 1.13, -0.1, 0.2, [0xfaf4e4, 0xf0b8c8, 0x7a4a2c, 0xb8d890, 0xf8d060][i], 1, 0.7, 12); }
  for (const s of [-1, 1]) stick(b, 'metal', [s * 1.4, 1.05, -0.4], [s * 1.4, 2.7, -0.4], 0.035, BRASS); stick(b, 'metal', [-1.4, 2.05, 0.35], [1.4, 2.05, 0.35], 0.025, BRASS); for (const s of [-1, 1]) stick(b, 'metal', [s * 1.4, 2.05, 0.35], [s * 1.4, 2.05, -0.4], 0.025, BRASS); for (let i = 0; i < 6; i++) { const x = -1.1 + i * 0.44; b.cone('metal', x, 1.82, 0.35, 0.1, 0.2, 0xf0c050, 10); b.ball('metal', x, 1.82, 0.35, 0.03, BRASS, 1, 1, 6); }
  roof(b, 3.0, 1.2, 2.7, [0x8a1c24, 0xf6e8c8]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.cone('two', 1.0 + Math.cos(a) * 0.05, 1.1 + (i % 4) * 0.12, 0.3 + Math.sin(a) * 0.05, 0.05, -0.16, 0xd8a058, 7); }
}
