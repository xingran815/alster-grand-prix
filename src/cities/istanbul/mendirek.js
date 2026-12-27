// The breakwater that shelters the fishing harbour: a quay on the inside, blocks and four-legged stones of concrete against the waves outside, and its small lighthouse.
import * as THREE from '../../../vendor/three.module.min.js';
import { parts, scatter } from '../../kit.js';
import { TAU } from '../../util.js';
import { stick } from './kit.js';

const PI = Math.PI, ROCK = new THREE.IcosahedronGeometry(1, 1);
{ const p = ROCK.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + 0.2 * Math.sin(x * 5 + y * 3.1) * Math.sin(z * 4.3 + 1); p.setXYZ(i, x * k, y * k * 0.8, z * k); } ROCK.computeVertexNormals(); }
// Four legs from one middle, 2.6 m high
const tetrapod = (b) => { for (const [x, y, z] of [[0, 1, 0], [0.943, -0.333, 0], [-0.471, -0.333, 0.816], [-0.471, -0.333, -0.816]]) stick(b, 'stone', [0, 0, 0], [x * 1.5, y * 1.5, z * 1.5], 0.56, 0xffffff, 0.36, 8); };

/** a..b: metres of the road on it. The sea lies on the right, Y is its height. low: [from, to] where the road leans into a bend and its inner side lies below the water, behind a wall */
export function mole(c, a, b, Y, low) {
  const r = c.r, W = 3.4, at = (s, x, y, k) => new THREE.Matrix4().compose(new THREE.Vector3().setFromMatrixPosition(c.mat(s, x, y)), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU)), new THREE.Vector3(k, k, k));
  c.kerb(a, b, 0, W); for (const [u, v] of [[a, low[0]], [low[1], b]]) c.strip('stone', u, v, -1, [[W - 0.1, 0.24], [W + 0.45, 0.24], [W + 0.5, Y - 4]], 0xb8b0a0, { step: 3 }); c.strip('stone', ...low, -1, [[W - 0.12, 0], [W - 0.1, Y + 1.4], [W + 0.45, Y + 1.4], [W + 0.5, Y - 4]], 0xb8b0a0, { step: 3, abs: true, absFrom: 1 }); c.strip('stone', a, b, 1, [[W - 0.2, 0.05], [W - 0.15, 0.82], [W + 0.6, 0.82], [W + 0.9, -0.6], [W + 11, Y - 3.4]], 0xc0b8a8, { step: 3 });
  for (let s = a + 5; s < b; s += 11) { const m = c.at(s, -(c.hw(s) + W - 0.5), 0.2); m.cyl('plain', 0, 0, 0, 0.2, 0.26, 0.5, 0x1c1e22, 10); m.torus('plain', 0, 0.12, 0, 0.32, 0.05, 0xd0b888, 1, 0, PI / 2, 12); } // bollards with rope
  const rocks = [], legs = []; for (let s = a; s < b; s += 1.7) for (const o of [1.6, 3.8, 6.2, 8.6]) { const x = c.hw(s) + W + o + r.range(-0.7, 0.7), k = r.range(0.9, 1.7); if (o > 5 && s > a + 40 && s < b - 40) continue; rocks.push([at(s, x, 0.3 - o * 0.36, k), r.pick([0xb8b0a4, 0xa09888, 0x8a8478, 0xc8c0b0])]); }
  for (let s = a + 42; s < b - 42; s += 2.7) for (const [o, y] of [[5.6, -0.7], [8.2, -1.7], [10.6, -2.8]]) legs.push([at(s + r(), c.hw(s) + W + o + r.range(-0.5, 0.5), y + r() * 0.3, r.range(0.95, 1.2)), r.pick([0xd0c8bc, 0xbcb4a8, 0xc8bcac])]);
  scatter(c, parts(c, (q) => q.geom('stone', ROCK, q.local(0, 0, 0), 0xffffff)), rocks, false); scatter(c, parts(c, tetrapod), legs, false);
}
/** Lighthouse of a harbour, 11 m: white with a red belt, a gallery, a lantern that shines red */
export function fener(b) {
  b.cyl('stone', 0, -6, 0, 7.4, 6.2, 6.3, 0xb8b0a0, 14).cyl('stone', 0, 0.3, 0, 4.2, 4, 0.5, 0xd0c8b8, 14); b.cyl('plain', 0, 0.8, 0, 2.1, 1.35, 7.6, 0xf6f2e8, 20).cyl('plain', 0, 3.4, 0, 1.87, 1.62, 1.9, 0xd02a20, 20); b.box('plain', 0, 0.8, 1.86, 1.0, 2.0, 0.5, 0x1f4a5a, 0, 1, -0.1); for (const y of [4.1, 6.5]) for (let k = 0; k < 4; k++) { const a = k * PI / 2; b.box('plain', Math.sin(a) * (2.08 - y * 0.1), y, Math.cos(a) * (2.08 - y * 0.1), 0.42, 0.8, 0.1, 0x2a3640, a); }
  b.cyl('plain', 0, 8.3, 0, 1.4, 2.1, 0.45, 0xf6f2e8, 20).cyl('plain', 0, 8.75, 0, 2.15, 2.15, 0.1, 0xd02a20, 20); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.cyl('plain', Math.cos(a) * 2, 8.85, Math.sin(a) * 2, 0.03, 0.03, 0.95, 0xd02a20, 4); } for (const y of [9.3, 9.8]) b.torus('plain', 0, y, 0, 2, 0.03, 0xd02a20, 1, 0, PI / 2, 24);
  b.cyl('plain', 0, 8.85, 0, 0.95, 0.95, 0.5, 0xd02a20, 12).cyl('glow', 0, 9.35, 0, 0.78, 0.78, 1.3, 0xff6a40, 12, 1.5); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.box('plain', Math.cos(a) * 0.88, 9.35, Math.sin(a) * 0.88, 0.07, 1.3, 0.07, 0xf6f2e8, -a); } b.cone('plain', 0, 10.65, 0, 1.2, 1.0, 0xd02a20, 14).ball('plain', 0, 11.75, 0, 0.16, 0xd8a840, 1, 1, 8); b.light(0, 10, 0, 7, 0xff5a38, 1.3);
}
