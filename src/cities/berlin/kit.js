// What several months of Berlin share.
import * as THREE from '../../../vendor/three.module.min.js';
export * from '../../buildings.js';
export { watchers, tree } from '../paris/kit.js';
const orn = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048]; // pieces of the relief atlas, as in buildings.js
export const SCROLL_ = orn(0, 129.5, 2048, 125), KEY_ = orn(513, 1793, 254, 254), WREATH_ = orn(1026, 1794, 252, 252);
/** Runs fn in the frame of the wall from a to b (x, z), seen from outside: x runs from 0 to its length. */
export const along = (g, a, b, fn) => { const dx = b[0] - a[0], dz = b[1] - a[1]; g.at(a[0], 0, a[1], Math.atan2(-dz, dx), () => fn(Math.hypot(dx, dz))); };
const lit = (b, c, y, k, r) => { const e = b.local(0, y, 0).elements; c.lampList.push({ p: new THREE.Vector3(e[12], e[13], e[14]), color: new THREE.Color(0xffb264).multiplyScalar(k), r }); };
/** Leaves small things out of the wet road's mirror and out of the shadows: cells of these materials cost their draw calls only once. */
export const thrift = (c, dull = ['metal', 'gloss', 'two', 'walk', 'lawn', 'snow', 'stone'], flat = ['two', 'metal', 'gloss', 'walk', 'lawn']) => { let done = false; c.anims.push(() => { if (done || !c.cells) return; done = true; for (const q of c.cells) { if (dull.includes(q.name)) c.unmirrored.push(q); if (flat.includes(q.name)) q.castShadow = false; } }); };
/** The green gas lantern of Berlin's pavements: a fluted post, a rung for the ladder, a lantern with eight sides. For c.lamps(…, { make }). on: how brightly it burns, 0 by day. */
export const gaslamp = (c, on = 1, h = 4.4) => (b) => { const G = 0x21483a; b.cyl('metal', 0, 0, 0, 0.26, 0.2, 0.35, G, 8); b.cyl('metal', 0, 0.35, 0, 0.17, 0.11, 0.75, G, 8); b.cyl('metal', 0, 1.1, 0, 0.15, 0.15, 0.09, G, 8); b.cyl('metal', 0, 1.19, 0, 0.085, 0.06, h - 1.35, G, 8); b.box('metal', 0, h - 0.75, 0, 0.9, 0.05, 0.05, G);
  b.cyl('metal', 0, h - 0.2, 0, 0.07, 0.2, 0.2, G, 8); b.cyl('glow', 0, h, 0, 0.19, 0.31, 0.6, on ? 0xffdc9c : 0xf4efe0, 8, on ? 2 * on : 0.75); for (let i = 0; i < 4; i++) b.box('metal', 0, h, 0, 0.64, 0.6, 0.025, G, i * Math.PI / 4 + 0.39); b.cyl('metal', 0, h + 0.6, 0, 0.38, 0.13, 0.26, G, 8); b.cyl('metal', 0, h + 0.86, 0, 0.13, 0.1, 0.14, G, 8); b.cone('metal', 0, h + 1.0, 0, 0.12, 0.2, G, 8); if (on) { b.light(0, h + 0.3, 0, 2.6, 0xffc070, 0.8 * on); lit(b, c, h, 1.7 * on, 8); } };
/** The tall lamp of the wide avenues: a slim mast with two arms and a bowl of milky glass on each. */
export const mast = (c, on = 1, h = 8.4) => (b) => { const G = 0x59625f; b.cyl('metal', 0, 0, 0, 0.3, 0.24, 0.9, G, 10); b.cyl('metal', 0, 0.9, 0, 0.14, 0.08, h - 0.9, G, 8); b.ball('metal', 0, h + 0.05, 0, 0.14, 0xc8a048, 1, 1, 8);
  for (const e of [-1, 1]) { b.box('metal', e * 0.62, h - 0.42, 0, 1.3, 0.07, 0.07, G, 0, 1, 0, e * 0.34); b.box('metal', e * 0.4, h - 0.85, 0, 0.9, 0.05, 0.05, G, 0, 1, 0, e * 0.9); b.cyl('metal', e * 1.22, h - 0.3, 0, 0.3, 0.2, 0.16, G, 10); b.ball(on ? 'glow' : 'gloss', e * 1.22, h - 0.62, 0, 0.36, on ? 0xffe4b8 : 0xf8f6ee, on ? 1.9 * on : 1, 1.05, 12); if (on) b.light(e * 1.22, h - 0.62, 0, 3, 0xffc880, 0.7 * on); } if (on) lit(b, c, h - 1.5, 2 * on, 11); };
