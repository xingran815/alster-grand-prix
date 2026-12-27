// The bottom of the Tiber at its island: what two thousand years have dropped into it, and Ponte Cestio, whose middle arch the karts pass under water.
import * as THREE from '../../../vendor/three.module.min.js';
import * as K from '../../buildings.js';
import { buffers } from '../../gfx.js';
import { TAU, clamp, lerp, smooth } from '../../util.js';
import { TRAV, n3, noise, old, weather } from './masonry.js';
import { vault } from './tiber.js';
import * as I from './kit.js';

const { LAND, TUFF, ASHLAR } = K, PI = Math.PI, STONE = [TRAV[0], 0xf2e4cc], MARBLE = [0xc8ccb0, 0xb4bc9c, 0xd4d4bc, 0xa8b090], SLIME = 0x6a7c48;

// Ponte Cestio: a wide low arch between two small ones, 72 m long. x runs along the bridge, y = 0 is the sea; the street lies at 8 m in the middle
LAND.cestio = { lod: [140, 300], make: (g) => {
  const z = 4, W = [TUFF, 0xd8b896], top = (x) => 8 - 1.5 * smooth((Math.abs(x) - 8) / 26), X = 37, D = -10, n = n3(g, 24, 16, 10); vault(g, 0, 11.8, -7.4, 14, z, top, W, STONE, 0.95); for (const s of [-1, 1]) vault(g, s * 23.2, 3.1, -0.9, 3.4, z, top, W, STONE, 0.7);
  for (const s of [1, -1]) { const face = (x0, x1, y0, q) => { const l = [[x0, y0], [x1, y0], [x1, q ?? top(x1)], [x0, q ?? top(x0)]].map(([x, y]) => [x, y, s * z]); g.poly(s > 0 ? l : l.reverse()); }; g.mat(...W); for (const [a, b] of [[11.8, 20.1], [26.3, X]]) for (const e of [-1, 1]) face(e > 0 ? a : -b, e > 0 ? b : -a, D); }
  g.mat(...W); for (const [x, f] of [[11.8, -1], [20.1, 1], [26.3, -1]]) for (const e of [-1, 1]) { const l = [[e * x, D, z], [e * x, D, -z], [e * x, 0.6, -z], [e * x, 0.6, z]]; g.poly(e * f > 0 ? l : l.reverse()); } // the sides of the piers below the arches
  for (const x of [-16, 16]) for (const s of [-1, 1]) { g.mat(...STONE); g.lathe(x, D, s * z, [[4.4, 0], [4.4, D * -1 + 1.6], [3.2, D * -1 + 2.4], [0.5, D * -1 + 3.2]], n3(g, 12, 8, 6), true, 0, s > 0 ? -PI / 2 : PI / 2, s > 0 ? PI / 2 : PI * 1.5); }
  for (let i = 0; i < n; i++) { const x0 = lerp(-X, X, i / n), x1 = lerp(-X, X, (i + 1) / n), y0 = top(x0), y1 = top(x1); g.mat(ASHLAR, 0xa89c90); g.poly([[x0, y0, z], [x1, y1, z], [x1, y1, -z], [x0, y0, -z]]); for (const s of [-1, 1]) for (const [h0, h1, d, m] of [[-0.4, 0, 0.34, STONE], [0, 0.95, 0.18, W], [0.95, 1.18, 0.32, STONE]]) { g.mat(...m); const f = s * (z - 0.1) + d, b = s * (z - 0.1) - d; g.poly([[x0, y0 + h0, f], [x1, y1 + h0, f], [x1, y1 + h1, f], [x0, y0 + h1, f]]); g.poly([[x1, y1 + h0, b], [x0, y0 + h0, b], [x0, y0 + h1, b], [x1, y1 + h1, b]]); g.poly([[x0, y0 + h1, f], [x1, y1 + h1, f], [x1, y1 + h1, b], [x0, y0 + h1, b]]); } } weather(g, old(0.4));
} };

// ---- Things on the ground ---------------------------------------------------------------------
// Fluted drum or a whole shaft of a column, h long, standing on y = 0; cut: how much of its top is broken off
const SHAFT = {}; const shaft = (h, cut) => (SHAFT[h + '_' + cut] ??= (() => { const n = 40, m = Math.max(2, Math.round(h / 0.7)), p = [], ix = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, t = j / m, R = lerp(1, 0.88, t) * (i % 2 ? 0.9 : 1) * (1 - 0.05 * noise(i * 0.7, j * 1.3 + h)), y = h * t - (j === m ? cut * (0.5 + 0.5 * Math.sin(a * 2 + 1) + 0.6 * noise(i * 0.4, 7)) : 0); p.push(Math.cos(a) * R, y, Math.sin(a) * R); if (j && i < n) { const k = j * (n + 1) + i; ix.push(k - n - 1, k, k - n, k, k + 1, k - n); } } const o = p.length / 3; p.push(0, h - cut * 0.6, 0); for (let i = 0; i < n; i++) ix.push(o - n - 1 + i, o, o - n + i); const g = buffers({ position: p }, ix); g.computeVertexNormals(); return g.toNonIndexed(); })());
const AMPHORA = (() => { const g = new THREE.LatheGeometry([[0.02, 0], [0.07, 0.03], [0.16, 0.3], [0.21, 0.62], [0.2, 0.8], [0.1, 0.94], [0.065, 1.02], [0.065, 1.2], [0.1, 1.24], [0.1, 1.3], [0.06, 1.3]].map(([x, y]) => new THREE.Vector2(x, y)), 14); return g.toNonIndexed(); })();
/** Amphora with two handles, its foot at the origin */
const amphora = (b, m, col) => { b.at(m); b.geom('plain', AMPHORA, b.local(0, 0, 0), col); for (const s of [-1, 1]) { const p = (t) => [s * (0.08 + 0.15 * Math.sin(t * PI)), lerp(0.88, 1.2, t), 0]; for (let i = 0; i < 4; i++) I.stick(b, 'plain', p(i / 4), p((i + 1) / 4), 0.025, col, 0.025, 5, 0.9); } };
// Head of a giant statue, about 2 m high, worked from a ball: brow, eyes, nose, mouth, chin and a cap of curls. It looks along +z
const HEAD = (() => {
  const g = new THREE.SphereGeometry(1, 56, 44), p = g.attributes.position, c = [], bump = (x, y, a, b, w, h) => Math.exp(-(((x - a) / w) ** 2) - ((y - b) / h) ** 2); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = smooth((z + 0.05) / 0.5), X = Math.abs(x); let d = 0;
    const jaw = smooth((-y - 0.1) / 0.8); x *= 0.74 - 0.2 * jaw; z *= 0.9 - 0.06 * jaw; y *= 1.02; const hair = smooth((y - 0.42 + X * 0.1 + (z < 0 ? 0.75 : 0) * smooth(-z * 3)) * 6), curl = 0.5 + 0.5 * Math.sin(p.getX(i) * 13 + Math.sin(y * 11) * 1.6) * Math.cos(y * 15 + p.getZ(i) * 5);
    d += f * (0.3 * bump(x, y, 0, -0.12, 0.09, 0.17) + 0.12 * bump(x, y, 0, 0.1, 0.075, 0.2) + 0.1 * bump(X, y, 0.24, 0.24, 0.2, 0.06) - 0.15 * bump(X, y, 0.25, 0.1, 0.13, 0.085) + 0.07 * bump(X, y, 0.25, 0.1, 0.085, 0.045) + 0.07 * bump(X, y, 0.34, -0.14, 0.15, 0.14) + 0.11 * bump(x, y, 0, -0.42, 0.17, 0.035) - 0.05 * bump(x, y, 0, -0.475, 0.18, 0.018) + 0.1 * bump(x, y, 0, -0.535, 0.14, 0.04) + 0.15 * bump(x, y, 0, -0.78, 0.2, 0.13)) * (1 - hair); z += d; const k = 1 + hair * (0.05 + 0.09 * curl); p.setXYZ(i, x * k + Math.sign(x) * 0.1 * bump(z, y, -0.06, 0, 0.09, 0.17), y * k, z * k); const q = clamp((hair ? 0.72 + 0.34 * curl : 1) - f * 0.35 * bump(X, y, 0.25, 0.1, 0.12, 0.07) - f * 0.3 * bump(x, y, 0, -0.475, 0.16, 0.02)); c.push(q, q, q); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g.toNonIndexed();
})();
const NECK = new THREE.CylinderGeometry(0.42, 0.52, 0.8, 24, 3).toNonIndexed();
const colossus = (b, m, col) => { b.at(m); b.geom('plain', HEAD, b.local(0, 0, 0), col); b.geom('plain', NECK, b.local(0, -1.12, -0.12, 0.12), col, 0.92); };
/** Block with a carved frame and a row of leaves */
const block = (b, r, l, h, col) => { b.box('plain', 0, 0, 0, l, h, h * 0.9, col, 0, 0.9); b.box('plain', 0, h * 0.86, 0, l + 0.16, h * 0.16, h * 0.9 + 0.16, col); for (let i = 0; i < l / 0.34; i++) b.ball('plain', -l / 2 + 0.17 + i * 0.34, h * 0.7, h * 0.45, 0.12, col, 0.8 + r() * 0.2, 1.2, 6); };
/** Everything along the sunken road. a, b: from, to in metres of the month. */
export function relics(c, a, b) {
  const r = c.r, B = c.b, col = () => r.pick(MARBLE), W = (s, sd, d) => sd * (c.hw(s) + d), tilt = (s, x, y, rx, ry, rz) => c.mat(s, x, y).clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  c.both('lawn', a - 36, b + 26, [[0.02, 0], [3, 0.17], [9, 0.05], [15.5, 0.45]], 0x8a8060, { bump: 0.3, step: 3 }); // mud with some grass over the bare ground of dive()
  // a colonnade that has sunk: some shafts still stand, others lie where they fell
  for (let i = 0, s = a; s < b; s += 8.5, i++) for (const sd of [-1, 1]) { if (r() < 0.16) continue; const d = 4.2 + r() * 0.8, k = r(), R = 0.62, h = k < 0.35 ? 5.2 : k < 0.7 ? 3.2 : 1.5, m = tilt(s, W(s, sd, d), -0.2, r.range(-0.07, 0.07), r() * 6, r.range(-0.07, 0.07)); B.at(m); B.box('plain', 0, 0, 0, 1.9, 0.4, 1.9, col(), 0, 0.8); B.cyl('plain', 0, 0.4, 0, 0.86, 0.72, 0.34, col(), 20, 0.9); B.geom('plain', shaft(h, 0.7), B.local(0, 0.7, 0, 0, 0, 0, R, 1, R), col()); if (k < 0.12) { B.cyl('plain', 0, 5.7, 0, 0.5, 0.95, 0.9, col(), 12); B.box('plain', 0, 6.5, 0, 1.9, 0.3, 1.9, col()); } B.ball('moss', 0.3, 0.4, 0.3, 0.9, SLIME, 1, 0.35, 8);
    if (r() < 0.55) { const l = r() < 0.5 ? 3.2 : 1.5, e = r() * 3; B.at(tilt(s + 4, W(s, sd, r.range(1.9, 3) + (l > 2 ? 2.6 : 0)), 0.5, PI / 2 - 0.05, 0, e)); B.geom('plain', shaft(l, 0.4), B.local(0, 0, 0, 0, 0, 0, R, 1, R), col()); } if (r() < 0.4) block(c.at(s + 3, W(s, sd, 9 + r() * 3), 0, r() * 3), r, r.range(1.6, 3.4), r.range(0.7, 1.1), col()); }
  colossus(B, tilt(a + 34, W(a + 34, 1, 3.2), 1.35, -0.42, -0.75, 0.3).scale(new THREE.Vector3(1.55, 1.55, 1.55)), 0xd8d8c0); colossus(B, tilt(a + 104, W(a + 104, -1, 3.6), 0.8, -0.2, 0.9, -0.9), 0xc8ccb4);
  // a load of amphorae spilled over the ground
  for (const [s, sd, n] of [[a + 28, -1, 16], [a + 96, 1, 22], [a + 120, -1, 14]]) for (let i = 0; i < n; i++) { const lie = r() < 0.75, q = r.range(1.1, 1.5), t = s + r.range(-5, 5); amphora(B, tilt(t, W(t, sd, 1.2 + r() * 3.6), lie ? 0.25 : -0.1, lie ? PI / 2 - 0.12 : r.range(-0.2, 0.2), r() * TAU, lie ? r() * TAU : 0).scale(new THREE.Vector3(q, q, q)), r.pick([0xb8744c, 0xa8663c, 0xc08458, 0x9a7050])); }
  for (let i = 0; i < 170; i++) { const s = r.range(a - 10, b + 8), sd = r() < 0.5 ? -1 : 1, q = r.range(0.12, 0.6); c.at(s, W(s, sd, 0.6 + r() * 13), 0, r() * 6).ball(r() < 0.35 ? 'moss' : 'plain', 0, 0, 0, q, r() < 0.35 ? SLIME : r.pick([0x7a7c64, 0x8c8a70, 0x64684e]), r.range(1, 1.6), r.range(0.5, 0.9), 6); }
}
