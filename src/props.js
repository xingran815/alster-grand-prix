// Reusable things to put beside the road. In local space: +x is right of travel, +y up, -z ahead.
import * as THREE from '../vendor/three.module.min.js';
import { M, U, Q, Batch } from './gfx.js';
import { rng, TAU, lerp } from './util.js';
const V = new THREE.Vector3();

const WARM = 0xffc470, COPPER = 0x5fa08c;
export const FAIRY = [0xffd28a, 0xffb050, 0xffe2b0], MIXED = [0xff4030, 0xffd060, 0x40c060, 0x4080ff, 0xffd060];

export function lamp(b, h = 6.5, arm = 1.4, dir = -1) {
  b.cyl('metal', 0, 0, 0, 0.13, 0.07, h, 0x20262b, 8); b.cyl('metal', 0, 0, 0, 0.24, 0.16, 0.8, 0x20262b, 8);
  b.box('metal', dir * arm * 0.5, h - 0.05, 0, arm, 0.07, 0.07, 0x20262b);
  b.cyl('glow', dir * arm, h - 0.62, 0, 0.17, 0.24, 0.5, 0xffc982, 8, 2.6); b.cone('metal', dir * arm, h - 0.12, 0, 0.34, 0.25, 0x20262b, 8); b.ball('snow', dir * arm, h + 0.12, 0, 0.2, 0xffffff, 1, 0.5, 8);
  b.light(dir * arm, h - 0.35, 0, 2.6, WARM, 0.75); b.torus('plain', 0, h * 0.62, 0, 0.42, 0.1, 0x1e5a34, 1, 0, 0, 14); b.box('plain', 0, h * 0.62 - 0.55, 0.1, 0.22, 0.22, 0.08, 0xc22a22);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; b.light(Math.cos(a) * 0.42, h * 0.62 + Math.sin(a) * 0.42, 0.1, 0.14, 0xffe0a0, 1.4, Math.random()); }
}
export function garland(b, x0, x1, y, r, motif = 'star') { // street-spanning lights
  const n = 26; b.string([x0, y + 1.2, 0], [x1, y + 1.2, 0], n, 1.3, FAIRY, 0.24, 1.8); b.string([x0, y, 0], [x1, y, 0], n, 1.8, FAIRY, 0.2, 1.4);
  const cx = (x0 + x1) / 2, cy = y - 1.3, k = 12;
  for (let i = 0; i < k; i++) { const a = (i / k) * TAU, R = motif === 'star' ? (i % 2 ? 0.55 : 1.35) : 1; b.light(cx + Math.sin(a) * R, cy + Math.cos(a) * R, 0, 0.42, motif === 'star' ? 0xfff0c8 : 0xff6040, 2, r()); }
}
export function fir(b, h = 7, lights = true, r = Math.random) {
  b.cyl('plain', 0, 0, 0, h * 0.035, h * 0.025, h * 0.3, 0x3a2a1e, 6);
  const T = 6; for (let i = 0; i < T; i++) { const t = i / T, R = h * 0.27 * (1 - t) + 0.12, y = h * (0.12 + t * 0.76), hh = h * 0.27 * (1 - t * 0.35); b.geom('two', branchCone(), b.local(0, y, 0, 0, r() * 6, 0, R, hh, R), 0x1c4630, 0.85 + r() * 0.3); b.geom('snow', branchCone(), b.local(0, y + hh * 0.13, 0, 0, r() * 6, 0, R * 0.86, hh * 0.9, R * 0.86), 0xffffff); }
  if (lights) { for (let i = 0; i < h * 9; i++) { const t = r(), a = r() * TAU + t * 20, R = h * 0.27 * (1 - t) + 0.05; b.light(Math.cos(a) * R, h * (0.14 + t * 0.82), Math.sin(a) * R, 0.17, FAIRY[i % 3], 1.6, r()); } }
}
let _bc; function branchCone() { // jagged cone so firs do not look like party hats
  if (_bc) return _bc; const n = 18, p = []; const pt = (i) => { const a = (i / n) * TAU, R = i % 2 ? 0.74 : 1.05, y = i % 2 ? 0.1 : -0.06; return [Math.cos(a) * R, y, Math.sin(a) * R]; };
  for (let i = 0; i < n; i++) p.push(...pt(i + 1), ...pt(i), 0, 1, 0); _bc = new THREE.BufferGeometry(); _bc.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); _bc.computeVertexNormals(); return _bc;
}
const bareCache = [];
export function bare(b, h = 9, r = Math.random, o = {}) { // leafless street tree, snow on top of the limbs
  const k = Math.floor(r() * 4), key = k + (o.leaf ? 10 : 0);
  if (!bareCache[key]) {
    const q = rng(100 + k), B = new Batch(), tips = [], up = new THREE.Vector3(0, 1, 0), quat = new THREE.Quaternion();
    const grow = (p, d, l, rad, dep) => {
      const m = new THREE.Matrix4().compose(p, quat.setFromUnitVectors(up, d), new THREE.Vector3(1, 1, 1)); B.at(m); B.cyl('plain', 0, 0, 0, rad, rad * 0.66, l, 0x3a302a, dep > 2 ? 3 : 6);
      const e = p.clone().addScaledVector(d, l); if (dep > 0 && Math.abs(d.y) < 0.93) { B.at(new THREE.Matrix4()); const c = p.clone().lerp(e, 0.5); m.setPosition(c.x, c.y, c.z); B.at(new THREE.Matrix4().compose(p.clone().add(new THREE.Vector3(0, rad * 0.8, 0)), quat.setFromUnitVectors(up, d), new THREE.Vector3(1, 1, 1))); B.cyl('snow', 0, 0, 0, rad * 0.8, rad * 0.5, l, 0xffffff, 3); }
      if (dep >= 4) { tips.push(e); return; } const n = dep === 0 ? 4 : dep < 3 ? 3 : 2;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + q() * 1.5, sp = 0.45 + q() * 0.35; const nd = d.clone().add(new THREE.Vector3(Math.cos(a) * sp, 0.12 + q() * 0.2, Math.sin(a) * sp)).normalize(); grow(e, nd, l * (0.66 + q() * 0.14), rad * 0.6, dep + 1); }
    };
    grow(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 0.3, 0.024, 0); bareCache[key] = { b: B.b, tips };
  }
  const t = bareCache[key], mx = b.local(0, 0, 0, 0, r() * 6, 0, h, h, h).clone();
  for (const mat in t.b) { const g = t.b[mat].g || (t.b[mat].g = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.b[mat].p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.b[mat].n, 3)); return g; })()); if (!(o.leaf && mat === 'snow')) b.geom(mat, g, mx, mat === 'snow' ? 0xffffff : 0x3b322c); }
  const sv = b.m.clone(), v = new THREE.Vector3(); 
  if (o.leaf) t.tips.forEach((p, i) => { if (i % 3) return; b.at(mx); b.ball('plain', p.x, p.y, p.z, 0.085, [0x3f7a34, 0x4d8c3b, 0x5d9a44][i % 3], 1, 0.8, 6); });
  else if (o.lights) { b.at(mx); t.tips.forEach((p, i) => { if (i % 2 === 0) { b.light(p.x, p.y, p.z, 0.2, o.lights === true ? 0xffdca0 : o.lights, 1.5, r()); } }); }
  b.at(sv);
}
export function car(b, col, snow = 1, o = {}) { // parked car, half buried. Long axis along z.
  const van = o.van, L = van ? 5 : 4.3, H = van ? 1.9 : 0.72; b.box('gloss', 0, 0.35, 0, 1.75, 0.62, L, col); b.box('gloss', 0, 0.55, 0, 1.8, 0.2, L * 0.98, col);
  if (van) { b.box('gloss', 0, 0.9, 0.35, 1.74, 1.25, L * 0.78, col); b.box('glass', 0, 1.0, -L * 0.36, 1.6, 0.75, 0.5, 0xffffff); } else { b.box('glass', 0, 0.95, 0.15, 1.5, 0.5, 2.2, 0xffffff); b.box('gloss', 0, 1.42, 0.2, 1.42, 0.06, 1.8, col); }
  for (const [x, z] of [[-0.8, -L * 0.31], [0.8, -L * 0.31], [-0.8, L * 0.31], [0.8, L * 0.31]]) b.cyl('plain', x - 0.12, 0.34, z, 0.34, 0.34, 0.24, 0x0d0d0f, 12, 1, 0, -Math.PI / 2);
  if (snow) { b.ball('snow', 0, van ? 2.12 : 1.42, 0.15, 0.95, 0xffffff, 1, 0.32 * snow, 10); b.geom('snow', new THREE.SphereGeometry(1, 10, 6).toNonIndexed(), b.local(0, 0.98, -L * 0.33, 0, 0, 0, 0.88, 0.16 * snow, 0.7), 0xffffff); }
  if (o.lights) { b.ball('glow', -0.62, 0.72, -L / 2, 0.13, 0xfff2d8, 5, 1, 6); b.ball('glow', 0.62, 0.72, -L / 2, 0.13, 0xfff2d8, 5, 1, 6); b.box('glow', 0, 0.75, L / 2, 1.5, 0.08, 0.04, 0xff1a10, 0, 2); }
}
export function stall(b, w = 5, col = 0x7a2f22, r = Math.random, o = {}) { // market hut that opens towards -x
  const d = 2.6, h = 2.5; b.box('plain', 0, 0, 0, d, 1.02, w, 0x6b4426); b.box('plain', d / 2 - 0.06, 0, 0, 0.12, h, w, 0x54341d); for (const z of [-w / 2, w / 2]) b.box('plain', 0, 0, z, d, h, 0.12, 0x5d3a20);
  b.box('plain', -d / 2, 1.02, 0, 0.5, 0.08, w + 0.1, 0x8a5b34); b.box('glow', d / 2 - 0.2, 1.1, 0, 0.04, 1.25, w - 0.3, 0xffa54a, 0, 0.85);
  for (let i = 0; i < 16; i++) { const z = (i / 15 - 0.5) * (w - 0.6), c = r.pick ? r.pick([0xc8322a, 0xe8b23a, 0x2f7a44, 0xf2ead8, 0x8a4a24, 0xb8752e]) : 0xc8322a; b.box('plain', -d / 2 + 0.25 + (i % 2) * 0.5, 1.1, z, 0.22, 0.14 + (i % 3) * 0.11, 0.24, c, i); if (i % 2) b.ball('gloss', d / 2 - 0.45, 1.5 + (i % 3) * 0.3, z, 0.12, c, 1, 1, 6); }
  const m = b.m.clone(); b.at(b.local(0, 0, 0, 0, 0, 0).clone()); b.roof('plain', 0, h, 0, d + 1.5, 1.15, w + 0.7, col); b.roof('snow', 0, h + 0.17, 0, d + 1.42, 1.17, w + 0.8, 0xffffff); b.at(m);
  b.string([-d / 2 - 0.72, h + 0.02, -w / 2 - 0.3], [-d / 2 - 0.72, h + 0.02, w / 2 + 0.3], 16, 0.12, o.mixed ? MIXED : FAIRY, 0.2, 1.7); b.light(-d / 2 + 0.2, 2.1, 0, 2.3, 0xffa850, 0.55);
  if (o.star !== false) { b.torus('plain', -d / 2 - 0.6, h + 0.75, 0, 0.32, 0.07, 0x1f5a34, 1, Math.PI / 2, 0, 12); }
}
export function litfass(b, tex) { b.cyl('plain', 0, 0, 0, 0.75, 0.75, 3, 0xb8b2a4, 16); b.cyl('metal', 0, 3, 0, 0.9, 0.85, 0.18, 0x23543f, 16); b.ball('snow', 0, 3.15, 0, 0.86, 0xffffff, 1, 0.42, 12); }
export function snowman(b, s = 1) { b.ball('snow', 0, 0.55 * s, 0, 0.62 * s, 0xffffff); b.ball('snow', 0, 1.35 * s, 0, 0.45 * s, 0xffffff); b.ball('snow', 0, 1.98 * s, 0, 0.3 * s, 0xffffff); b.cyl('plain', 0, 2.2 * s, 0, 0.24 * s, 0.22 * s, 0.35 * s, 0x15171c, 10); b.cyl('plain', 0, 2.18 * s, 0, 0.38 * s, 0.38 * s, 0.05 * s, 0x15171c, 10); b.cone('plain', -0.3 * s, 1.95 * s, 0, 0.06 * s, 0.1, 0xff7a20, 6); b.torus('plain', 0, 1.7 * s, 0, 0.32 * s, 0.09 * s, 0xc0281e, 1, 0, Math.PI / 2, 12); }

// ---- Landmarks -------------------------------------------------------------
const spire = (b, x, y, z, r, h, col = COPPER, seg = 8) => { b.cone('plain', x, y, z, r, h, col, seg); b.ball('metal', x, y + h, z, r * 0.12, 0xd8a83a, 1, 1, 6); b.cyl('metal', x, y + h, z, 0.05, 0.03, h * 0.12, 0xd8a83a, 4); };
export function clock(b, x, y, z, r, ry = 0) { const m = b.m.clone(); b.at(b.local(x, y, z, 0, ry, 0).clone()); b.cyl('glow', 0, 0, 0, r, r, 0.12, 0xfff0cc, 24, 1.5, Math.PI / 2); b.torus('metal', 0, 0, 0.1, r, r * 0.09, 0xc9a24a, 1, 0, 0, 24); for (let i = 0; i < 12; i++) b.box('plain', Math.sin(i * TAU / 12) * r * 0.8, Math.cos(i * TAU / 12) * r * 0.8 - r * 0.06, 0.14, r * 0.06, r * 0.13, 0.04, 0x14100c); b.box('plain', 0, 0, 0.16, r * 0.08, r * 0.68, 0.04, 0x14100c, 0, 1, 0, 0.3); b.box('plain', 0, 0, 0.17, r * 0.1, r * 0.46, 0.04, 0x14100c, 0, 1, 0, -1.9); b.at(m); }

export function rathaus(b) { // front faces +z in local space, 100 m wide, tower 96 m
  const S = 0xcdb594, W = 100; b.building('old', 0, 0, 0, W, 21, 26, S, 0, { noroof: true, tw: 11, th: 15 });
  b.box('plain', 0, 0, 0, W + 1.6, 1.6, 27.4, 0xa9967c); b.box('plain', 0, 20.4, 0, W + 1.2, 0.9, 27.2, 0xe0d0b4);
  b.roof('plain', 0, 21.2, 0, 28, 14, W, COPPER, Math.PI / 2); b.roof('snow', 0, 24.4, 0, 21.5, 11.2, W - 1, 0xffffff, Math.PI / 2);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const x = sx * (13 + i * 11.2); b.building('old', x, 21, 11.4, 6.4, 6, 4, S, 0, { noroof: true, tw: 9, th: 9 }); b.cone('plain', x, 27, 11.4, 4.6, 7, COPPER, 4); b.cone('snow', x, 27.6, 11.2, 4.1, 6.6, 0xffffff, 4); b.ball('metal', x, 34.4, 11.4, 0.3, 0xd8a83a); for (const q of [-3.6, 3.6]) b.cyl('plain', x + q, 0, 13.4, 0.5, 0.5, 22, 0xb7a282, 8); }
  for (const sx of [-1, 1]) { b.building('old', sx * 46.5, 0, 0, 11, 28, 29, S, 0, { noroof: true, tw: 11, th: 15 }); b.cone('plain', sx * 46.5, 28, 0, 10, 15, COPPER, 4); b.cone('snow', sx * 46.5, 28.6, 0, 8.4, 14, 0xffffff, 4); for (const z of [-13, 13]) for (const q of [-5, 5]) { b.cyl('plain', sx * 46.5 + q, 20, z, 1, 1, 10, S, 8); spire(b, sx * 46.5 + q, 30, z, 1.3, 6); } }
  // tower
  b.building('old', 0, 0, 4, 15, 46, 15, S, 0, { noroof: true, tw: 11, th: 15 }); for (const [x, z] of [[-7.5, -3.5], [7.5, -3.5], [-7.5, 11.5], [7.5, 11.5]]) { b.cyl('plain', x, 0, z, 1.3, 1.1, 48, 0xb7a282, 8); spire(b, x, 48, z, 1.7, 9); }
  b.box('plain', 0, 45.5, 4, 17, 1.4, 17, 0xe0d0b4); b.building('old', 0, 47, 4, 11.5, 13, 11.5, S, 0, { noroof: true, tw: 9, th: 11 }); for (const q of [0, 1, 2, 3]) { const a = (q * Math.PI) / 2; clock(b, Math.sin(a) * 5.9, 54, 4 + Math.cos(a) * 5.9, 2.5, a); }
  b.box('plain', 0, 60, 4, 13, 1, 13, 0xe0d0b4); b.cyl('plain', 0, 61, 4, 5, 4.4, 6, S, 8); b.cone('plain', 0, 66, 4, 6, 12, COPPER, 8); b.cyl('plain', 0, 74, 4, 2, 1.8, 6, COPPER, 8); spire(b, 0, 79, 4, 2.6, 17);
  // portal, balcony, warm uplights
  b.box('plain', 0, 0, 12.6, 9, 11, 3, 0xb7a282); b.box('glow', 0, 0, 14.15, 4.6, 7.4, 0.05, 0xffb765, 0, 0.9); b.cyl('glow', 0, 7.4, 14.12, 2.3, 2.3, 0.06, 0xffb765, 16, 0.9, Math.PI / 2); b.box('plain', 0, 10.6, 13.4, 11, 0.5, 4, 0xe0d0b4);
  for (let i = -8; i <= 8; i++) b.light(i * 5.6, 1.2, 15.5, 7, 0xffb566, 0.32); for (let i = -48; i <= 48; i += 2) b.light(i, 21.6, 13.9, 0.3, 0xffdf9e, 1.3, Math.random()); for (let i = 0; i < 5; i++) b.light(0, 47 + i * 7, 13, 12, 0xffbe74, 0.13);
}
export function michel(b, k = 1) { // St. Michaelis
  const m = b.m.clone(); b.at(b.local(0, 0, 0, 0, 0, 0, k, k, k).clone());
  b.building('brick', 0, 0, -20, 34, 22, 40, 0xc08a78, 0, { noroof: true }); b.roof('plain', 0, 22, -20, 36, 13, 42, COPPER); b.roof('snow', 0, 23.4, -20, 30, 11.5, 42.4, 0xffffff);
  b.building('brick', 0, 0, 4, 15, 40, 14, 0xc08a78, 0, { noroof: true }); b.box('plain', 0, 40, 4, 17, 1.6, 16, 0xd9cbb0); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2; clock(b, Math.sin(a) * 7.7, 47, 4 + Math.cos(a) * 7.2, 3.6, a); }
  b.box('plain', 0, 41.5, 4, 14, 11, 13, 0x4f8a78); b.cyl('plain', 0, 52, 4, 7.4, 7, 1.6, COPPER, 16); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.cyl('plain', Math.cos(a) * 5.4, 53.4, 4 + Math.sin(a) * 5.4, 0.6, 0.6, 12, 0x74b09c, 8); b.light(Math.cos(a) * 4, 58, 4 + Math.sin(a) * 4, 2, 0xffcf8a, 0.6); }
  b.cyl('plain', 0, 53.4, 4, 3.4, 3.4, 12, 0x3f7364, 12); b.cyl('plain', 0, 65, 4, 7, 6.6, 1.4, COPPER, 16); b.ball('plain', 0, 66, 4, 6.2, COPPER, 1, 1.05, 16); b.ball('snow', 0, 67.4, 4, 5.5, 0xffffff, 1, 1.0, 16); b.cyl('plain', 0, 71, 4, 1.9, 1.7, 6, 0x74b09c, 8); spire(b, 0, 77, 4, 2.4, 13); b.at(m);
}
export function elphi(b) { // Elbphilharmonie: brick store below, glass wave above. 108 x 60 m footprint
  b.building('kontor', 0, 0, 0, 84, 34, 40, 0xb08a80, 0, { noroof: true, para: false }); b.box('glow', 0, 34, 0, 82, 2.6, 38, 0xffc27a, 0, 0.8); b.box('plain', 0, 36.6, 0, 84, 0.8, 40, 0xe8edf0);
  const g = new THREE.BufferGeometry(), p = [], uv = [], N = 56, top = (t, z) => 78 + 26 * Math.pow(Math.abs(t * 2 - 1), 1.3) * (t < 0.5 ? 1.15 : 0.55) - 9 * Math.abs(Math.sin(t * Math.PI * 3.5)) + z * 3, X = (t) => (t - 0.5) * 84; const quad = (a, c, d, e) => { p.push(...a, ...c, ...d, ...a, ...d, ...e); };
  for (const z of [1, -1]) for (let i = 0; i < N; i++) { const a = i / N, c = (i + 1) / N, x0 = X(a), x1 = X(c), Z = z * 20, y0 = top(a, z), y1 = top(c, z); const f = [[x0, 37, Z], [x1, 37, Z], [x1, y1, Z], [x0, y0, Z]]; z > 0 ? quad(...f) : quad(f[1], f[0], f[3], f[2]); const U0 = a * 6, U1 = c * 6, v = (y) => (y - 37) / 14; const u = z > 0 ? [U0, v(37), U1, v(37), U1, v(y1), U0, v(37), U1, v(y1), U0, v(y0)] : [U1, v(37), U0, v(37), U0, v(y0), U1, v(37), U0, v(y0), U1, v(y1)]; uv.push(...u); }
  for (const e of [0, 1]) { const x = X(e), y1 = top(e, 1), y2 = top(e, -1); const f = [[x, 37, 20], [x, 37, -20], [x, y2, -20], [x, y1, 20]]; e ? quad(...f) : quad(f[1], f[0], f[3], f[2]); for (let i = 0; i < 6; i++) uv.push([0, 2.8, 2.8, 0, 2.8, 0][i], [0, 0, 3.6, 0, 3.6, 3.6][i]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); b.geom('f_glass', g, b.local(0, 0, 0), 0xaed2e6, 1.15);
  const r = new THREE.BufferGeometry(), q = []; for (let i = 0; i < N; i++) { const a = i / N, c = (i + 1) / N; q.push(X(a), top(a, 1), 20, X(c), top(c, 1), 20, X(c), top(c, -1), -20, X(a), top(a, 1), 20, X(c), top(c, -1), -20, X(a), top(a, -1), -20); } r.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); r.computeVertexNormals(); b.geom('snow', r, b.local(0, 0.2, 0), 0xffffff);
  for (let i = 0; i <= N; i++) b.light(X(i / N), top(i / N, 1) + 0.5, 20.4, 0.8, 0xffffff, 1);
}
export function landungsbruecken(b, len = 130) { // long sandstone pier hall with copper domes; faces +z
  b.building('old', 0, 0, 0, len, 9, 14, 0xc9b38c, 0, { noroof: true, tw: 12, th: 10 }); b.roof('plain', 0, 9, 0, 16, 5, len, COPPER, Math.PI / 2); b.roof('snow', 0, 10, 0, 13.4, 4.4, len, 0xffffff, Math.PI / 2);
  for (const x of [-len * 0.34, 0, len * 0.22]) { b.building('old', x, 0, 1, 12, 15, 14, 0xc9b38c, 0, { noroof: true, tw: 9, th: 11 }); b.cyl('plain', x, 15, 1, 5.6, 5.2, 3, 0xb39d78, 12); b.ball('plain', x, 18, 1, 5.3, COPPER, 1, 0.9, 16); b.ball('snow', x, 18.9, 1, 4.7, 0xffffff, 1, 0.9, 16); spire(b, x, 22, 1, 1.3, 5); }
  const x = len * 0.42; b.building('old', x, 0, 1, 8, 24, 8, 0xc9b38c, 0, { noroof: true, tw: 9, th: 11 }); clock(b, x, 20, 5.2, 2.1); clock(b, x + 4.1, 20, 1, 2.1, Math.PI / 2); clock(b, x - 4.1, 20, 1, 2.1, -Math.PI / 2); b.cone('plain', x, 24, 1, 6.4, 8, COPPER, 4); spire(b, x, 30, 1, 1.4, 6); b.string([-len / 2, 9.4, 7.2], [len / 2, 9.4, 7.2], 90, 0, FAIRY, 0.3, 1.5);
}
export function hauptbahnhof(b) { // long side faces +z
  const L = 120, R = 27; for (let i = 0; i <= 10; i++) { const x = (i / 10 - 0.5) * L; b.geom('metal', arcGeo(), b.local(x, 8, -R * 0.4, 0, Math.PI / 2, 0, R, R * 0.82, 1.4), 0x39464c); }
  const n = 20; for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI, am = (a0 + a1) / 2, z = Math.cos(am) * R - R * 0.4, y = 8 + Math.sin(am) * R * 0.82, w = R * Math.PI / n * 0.98; const snow = Math.sin(am) > 0.72; b.box(snow ? 'snow' : 'glass', 0, y, z, L, 0.25, w, snow ? 0xffffff : 0xffc890, 0, 1, Math.PI / 2 - am - Math.PI / 2 + (Math.PI / 2 - am) * 0); }
  b.building('kontor', 0, 0, R * 0.62, L, 12, 12, 0xc7a58d, 0, { tw: 14, th: 12 }); b.box('glow', 0, 0.4, R * 0.62 + 6.1, L * 0.7, 4.6, 0.06, 0xffb868, 0, 0.6); for (let i = 0; i <= 28; i++) b.box('plain', (i / 28 - 0.5) * L * 0.7, 0, R * 0.62 + 6.25, i % 4 ? 0.14 : 0.7, 5.2, i % 4 ? 0.12 : 0.6, 0x4a3a34); b.box('plain', 0, 3.4, R * 0.62 + 6.25, L * 0.7, 0.18, 0.16, 0x2a2220); b.box('plain', 0, 5, R * 0.62 + 7.2, L * 0.72, 0.3, 2.6, 0x3a3f44); b.box('snow', 0, 5.3, R * 0.62 + 7.2, L * 0.72, 0.3, 2.7);
  for (const s of [-1, 1]) { const x = s * L * 0.36; b.building('kontor', x, 0, R * 0.62, 11, 34, 11, 0xc7a58d, 0, { noroof: true }); clock(b, x, 28, R * 0.62 + 5.7, 2.9); clock(b, x + 5.7, 28, R * 0.62, 2.9, Math.PI / 2); clock(b, x - 5.7, 28, R * 0.62, 2.9, -Math.PI / 2); b.cone('plain', x, 34, R * 0.62, 8.8, 9, COPPER, 4); b.cone('snow', x, 34.6, R * 0.62, 7.6, 8.5, 0xffffff, 4); spire(b, x, 42, R * 0.62, 1.2, 5); }
}
let _arc; function arcGeo() { return _arc || (_arc = new THREE.TorusGeometry(1, 0.022, 6, 24, Math.PI).toNonIndexed()); }
export function tvTower(b) { b.cyl('plain', 0, 0, 0, 7, 3.4, 128, 0xb9c0c6, 16); b.cyl('plain', 0, 124, 0, 6, 19, 5, 0xc8ced4, 24); b.cyl('glass', 0, 129, 0, 19, 18, 4, 0xffffff, 24); b.cyl('plain', 0, 133, 0, 20, 8, 3, 0xc8ced4, 24); b.cyl('plain', 0, 142, 0, 5, 13, 3, 0xc8ced4, 24); b.cyl('plain', 0, 145, 0, 13, 6, 2, 0xc8ced4, 24); b.cyl('metal', 0, 145, 0, 2.4, 0.8, 74, 0xc23a30, 8); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; b.light(Math.cos(a) * 19, 131, Math.sin(a) * 19, 1.6, 0xffe0b0, 1); } b.light(0, 219, 0, 5, 0xff2a20, 1.4, 0.4); }
export function dancingTowers(b) { // Tanzende Türme: two leaning glass towers that bend at the hip
  for (const s of [-1, 1]) { let x = s * 13, y = 0; for (let i = 0; i < 11; i++) { const lean = (i < 5 ? 1 : -1.25) * s * -1.15; b.building('glass', x + lean * 0.5, y, s * 3, 19, 7.3, 19, s > 0 ? 0xa8c4d8 : 0x9ab6d0, 0, { noroof: i < 10, off: (i * 3 % 4) / 4 }); x += lean; y += 7.3; } }
}
export function speicher(b, len, h, r, o = {}) { // Speicherstadt block, front faces +z, stands in the canal
  b.building('brick', 0, -5, 0, len, h + 5, 22, 0xffffff, 0, { noroof: true }); b.box('plain', 0, h, 0, len + 0.8, 1, 23, 0x8d4a38); b.roof('plain', 0, h + 0.8, 0, 23, 9, len, COPPER, Math.PI / 2); b.roof('snow', 0, h + 2.3, 0, 19.5, 7.8, len, 0xffffff, Math.PI / 2);
  const n = Math.max(1, Math.round(len / 22)); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * len; b.building('brick', x, h - 1, 9, 9, 9, 6, 0xffffff, 0, { noroof: true, tw: 10, th: 11 }); b.roof('plain', x, h + 8, 9, 9.8, 6, 6.6, COPPER); b.roof('snow', x, h + 8.6, 9, 8.6, 5.6, 6.8, 0xffffff); b.box('plain', x, h + 6.4, 12.8, 0.5, 0.5, 3.2, 0x2f4a42); b.box('glow', x, 2, 11.2, 3, 3.6, 0.1, 0xffb060, 0, 0.7); b.light(x, 1, 12.4, 8, 0xffa24a, 0.42); b.light(x, h - 2, 12, 6, 0xffa24a, 0.2); }
  if (o.tower) { const x = len / 2; b.cyl('plain', x, -5, 9, 5, 5, h + 14, 0x8a4434, 12); b.cone('plain', x, h + 9, 9, 6.4, 13, COPPER, 12); b.cone('snow', x, h + 9.7, 9, 5.4, 12.4, 0xffffff, 12); spire(b, x, h + 21, 9, 0.8, 4); }
}
export function wheel(group, r = 26) { // Dom fair wheel; returns the spinning part
  const B = new Batch(), n = 18; B.at(new THREE.Matrix4()); for (const z of [-1.6, 1.6]) { B.torus('metal', 0, 0, z, r, 0.3, 0xdfe6ea, 1, 0, 0, 48); B.torus('metal', 0, 0, z, r * 0.6, 0.18, 0xdfe6ea, 1, 0, 0, 36); for (let i = 0; i < n; i++) B.box('metal', 0, 0, z, 0.18, r, 0.18, 0xdfe6ea, 0, 1, 0, (i / n) * TAU); }
  for (let i = 0; i < n; i++) for (let k = 1; k < 13; k++) { const a = (i / n) * TAU, q = (k / 13) * r; B.light(Math.sin(a) * q, Math.cos(a) * q, 1.9, 0.75, [0xff3050, 0xffc040, 0x40a0ff][(i + (k >> 2)) % 3], 1.5, Math.random()); } for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; B.light(Math.sin(a) * r, Math.cos(a) * r, 1.9, 0.9, i % 2 ? 0xffe0a0 : 0xffffff, 1.6, i / 90); }
  const spin = new THREE.Group(); B.build(spin, { shadow: false }); group.add(spin); const cab = new THREE.Group(); spin.add(cab); const cabs = []; for (let i = 0; i < n; i++) { const c = new Batch(); c.at(new THREE.Matrix4()); c.cyl('gloss', 0, -2.4, 0, 1.2, 1.35, 1.1, [0xc8322a, 0xe8b23a, 0x2a62b8][i % 3], 10); c.cone('snow', 0, -0.7, 0, 1.6, 0.7, 0xffffff, 10); const g = new THREE.Group(); c.build(g, { shadow: false }); const a = (i / n) * TAU; g.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); cab.add(g); cabs.push(g); }
  const S = new Batch(); S.at(new THREE.Matrix4()); for (const x of [-1, 1]) for (const z of [-3, 3]) S.box('metal', x * r * 0.24, -r - 4, z, 0.8, r + 5.5, 0.8, 0xc8322a, 0, 1, 0, x * 0.235); S.build(group);
  return (t) => { spin.rotation.z = t * 0.12; for (const c of cabs) c.rotation.z = -t * 0.12; };
}

// ---- Ships and port ---------------------------------------------------------
export function hull(b, L, W, H, col, low = 0x7a241e, bowUp = 0.25) { // bow towards -z
  const g = new THREE.BufferGeometry(), p = [], n = 14, ring = (t) => { const z = L / 2 - t * L, w = W / 2 * Math.min(1, Math.pow(Math.max(0, 1 - Math.max(0, t - 0.62) / 0.38), 0.55)) * (t < 0.08 ? 0.82 + t * 2.2 : 1), y = H * (1 + bowUp * Math.pow(Math.max(0, t - 0.6) / 0.4, 2)); return [[-w, y, z], [-w * 0.86, -1, z - (t > 0.6 ? -2 * t : 0)], [w * 0.86, -1, z], [w, y, z]]; };
  for (let i = 0; i < n; i++) { const a = ring(i / n), c = ring((i + 1) / n); for (let k = 0; k < 3; k++) { p.push(...a[k], ...a[k + 1], ...c[k + 1], ...a[k], ...c[k + 1], ...c[k]); } p.push(...a[0], ...c[0], ...c[3], ...a[0], ...c[3], ...a[3]); } const s = ring(0); p.push(...s[0], ...s[2], ...s[1], ...s[0], ...s[3], ...s[2]);
  for (let i = 0; i < p.length; i += 9) for (let c = 0; c < 3; c++) { const q = p[i + 3 + c]; p[i + 3 + c] = p[i + 6 + c]; p[i + 6 + c] = q; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); b.geom('two', g, b.local(0, 0, 0), col); b.box('plain', 0, -1, L * 0.02, W * 0.88, 1.6, L * 0.78, low);
}
export function capSanDiego(b) { hull(b, 118, 16, 9, 0xe9ecee, 0x9a2f26, 0.3); b.box('snow', 0, 9, 12, 14, 0.3, 84); b.building('old', 0, 9, 4, 13, 10, 20, 0xffffff, 0, { tw: 9, th: 11 }); b.box('plain', 0, 19, 0, 14, 2.6, 9, 0xf4f6f7); b.box('glass', 0, 19.7, -4.6, 13, 1.3, 0.3); b.cyl('plain', 0, 19, 8, 2.4, 2.1, 7, 0xe8e8e8, 14); b.cyl('plain', 0, 22, 8, 2.35, 2.2, 2.2, 0xb8332a, 14); for (const z of [-38, -20, 26, 44]) { b.cyl('metal', 0, 9, z, 0.5, 0.3, 20, 0xe0c890, 8); b.box('metal', 0, 14, z + 5, 0.35, 0.35, 13, 0xe0c890, 0, 1, -0.6); } for (let i = 0; i < 40; i++) { const t = i / 39; b.light(0, 29 - Math.abs(t - 0.5) * 6 - Math.sin(t * Math.PI * 5) ** 2 * 3, 50 - t * 100, 0.6, 0xffe0a8, 1.6, i / 40); } for (let i = 0; i < 26; i++) for (const s of [-1, 1]) b.light(s * 8.1, 6, 42 - i * 3.2, 0.5, 0xffd890, 0.9); }
export function rickmer(b) { hull(b, 86, 12, 7, 0x1f5a44, 0x8a2f28, 0.35); b.box('plain', 0, 7, 4, 10.5, 0.4, 66, 0x7a5534); b.box('plain', 0, 7, 24, 8, 3, 12, 0xe8e2d2); for (const [z, h] of [[22, 34], [2, 42], [-19, 38]]) { b.cyl('plain', 0, 7, z, 0.55, 0.25, h, 0xd8b878, 8); for (let i = 1; i < 6; i++) { const w = 23 - i * 3.2; b.box('plain', 0, 7 + h * (0.22 + i * 0.13), z, w, 0.3, 0.3, 0xd8b878); b.cyl('snow', -w / 2, 7 + h * (0.22 + i * 0.13) - 0.32, z, 0.42, 0.42, w, 0xffffff, 6, 1, 0, -Math.PI / 2); } b.string([0, 7 + h, z], [0, 9, z + 18], 24, 0, FAIRY, 0.42, 1.6); b.string([0, 7 + h, z], [0, 9, z - 18], 24, 0, FAIRY, 0.42, 1.6); } b.cyl('plain', 0, 9, -43, 0.4, 0.2, 18, 0xd8b878, 6, 1, -1.25); }
export function cruise(b, L = 190) { hull(b, L, 26, 14, 0xf1f4f6, 0x1c3d66, 0.2); for (let i = 0; i < 5; i++) b.building('old', 0, 14 + i * 5, 6 + i * 2, 25 - i * 0.8, 5, L * (0.8 - i * 0.06), 0xffffff, 0, { noroof: i < 4, tw: 9, th: 14, voff: i * 0.25 }); b.cyl('plain', 0, 38, L * 0.22, 5, 3.4, 11, 0x1c3d66, 12); for (let i = 0; i < 90; i++) for (const s of [-1, 1]) b.light(s * 13.2, 12.5, L * 0.42 - i * L * 0.0095, 0.6, 0xffe2b0, 1); b.string([0, 44, -L * 0.36], [0, 52, L * 0.2], 40, 4, FAIRY, 0.8, 1.6); }
export function tug(b, col = 0xb8332a) { hull(b, 24, 8, 3.4, 0x1b2733, 0x7a241e, 0.5); b.box('plain', 0, 3.4, 0, 5.4, 3, 8, 0xf0efe8); b.box('plain', 0, 6.4, -1, 4.4, 2.4, 4.6, 0xf0efe8); b.box('glass', 0, 7, -3.4, 4, 1.4, 0.2); b.cyl('plain', 0, 6, 4, 1, 0.9, 4.4, col, 10); b.light(0, 10, -1, 1.6, 0xffffff, 1); }
export function containerShip(b, r, L = 200) { hull(b, L, 30, 16, 0x1f3550, 0x8a2a22, 0.15); const cs = [0xb8402f, 0x2a5f9e, 0xd9a13a, 0x3f7a55, 0xd8d8d4, 0x7a3a6a, 0xd06a2a]; for (let z = -L * 0.34; z < L * 0.3; z += 13.5) for (let x = -2; x <= 2; x++) { const n = 2 + (r() * 4 | 0); for (let y = 0; y < n; y++) b.box('plain', x * 5.6, 16 + y * 2.75, z, 5.3, 2.6, 12.6, r.pick(cs)); b.box('snow', x * 5.6, 16 + n * 2.75, z, 5.3, 0.3, 12.6); } b.building('old', 0, 16, L * 0.38, 28, 24, 12, 0xffffff, 0, { tw: 9, th: 11 }); }
export function portCrane(b, col = 0x2a66a8) { const h = 46; for (const x of [-9, 9]) for (const z of [-11, 11]) b.box('metal', x, 0, z, 1.5, h, 1.5, col); for (const y of [12, h]) for (const z of [-11, 11]) b.box('metal', 0, y, z, 20, 1.4, 1.4, col); b.box('metal', -16, h + 3, 0, 86, 2.4, 3.4, col); b.box('snow', -16, h + 5.4, 0, 86, 0.3, 3.4); b.box('metal', 4, h, 0, 1.6, 24, 1.6, col); b.box('metal', -20, h + 14, 0, 53, 0.5, 0.5, col, 0, 1, 0, 0.42); b.box('metal', 16, h + 13, 0, 29, 0.5, 0.5, col, 0, 1, 0, -0.75); b.box('plain', 9, h + 5, 0, 10, 5, 6, 0xe8e8e8); for (let i = 0; i < 12; i++) b.light(-56 + i * 7, h + 2.6, 0, 1.5, i % 3 ? 0xfff0d0 : 0xff3a28, 1, i % 3 ? -1 : 0.3); }
export function containers(b, r, n = 6) { const cs = [0xb8402f, 0x2a5f9e, 0xd9a13a, 0x3f7a55, 0xd0d0cc]; for (let i = 0; i < n; i++) { const h = 1 + (r() * 4 | 0); for (let y = 0; y < h; y++) b.box('plain', (i % 2) * 2.7, y * 2.6, -(i >> 1) * 12.4, 2.5, 2.5, 12.1, r.pick(cs)); b.box('snow', (i % 2) * 2.7, h * 2.6, -(i >> 1) * 12.4, 2.5, 0.25, 12.1); } }

// ---- Crowds ----------------------------------------------------------------
// People are one instanced mesh per month. Colours, bounce and raised arms are done on the GPU.
const _pg = []; function personGeo(lod) {
  if (_pg[lod]) return _pg[lod]; const B = new Batch(); B.at(new THREE.Matrix4()); const parts = [], near = lod === 0, seg = near ? 9 : 5; const add = (part, fn) => { const s = (B.b.plain ? B.b.plain.p.length : 0) / 3; fn(); const e = B.b.plain.p.length / 3; for (let i = s; i < e; i++) parts.push(part); };
  if (near) {
    add(0, () => { for (const x of [-0.1, 0.1]) { B.cyl('plain', x, 0.05, 0, 0.075, 0.105, 0.72, 0xffffff, 6); B.box('plain', x, 0, 0.05, 0.12, 0.09, 0.27); } });
    add(1, () => { B.cyl('plain', 0, 0.62, 0, 0.275, 0.235, 0.42, 0xffffff, seg); B.cyl('plain', 0, 1.04, 0, 0.235, 0.215, 0.24, 0xffffff, seg); B.ball('plain', 0, 1.26, 0, 0.215, 0xffffff, 1, 0.62, 8); });
    add(5, () => B.cyl('plain', 0, 1.33, 0, 0.145, 0.12, 0.13, 0xffffff, 8)); add(2, () => B.ball('plain', 0, 1.56, 0, 0.14, 0xffffff, 1, 1.18, 10)); add(3, () => { B.cyl('plain', 0, 1.59, -0.005, 0.158, 0.15, 0.07, 0xffffff, 9); B.ball('plain', 0, 1.65, -0.005, 0.146, 0xffffff, 1, 0.9, 9); B.ball('plain', 0, 1.81, 0, 0.05, 0xffffff, 1, 1, 5); });
    add(4, () => { for (const x of [-0.27, 0.27]) B.cyl('plain', x, 0.86, 0, 0.058, 0.082, 0.5, 0xffffff, 6); }); add(6, () => { for (const x of [-0.27, 0.27]) B.ball('plain', x, 0.83, 0, 0.066, 0xffffff, 1, 1.1, 6); });
  } else {
    add(0, () => B.cyl('plain', 0, 0, 0, 0.15, 0.17, 0.7, 0xffffff, 4)); add(1, () => B.cyl('plain', 0, 0.6, 0, 0.27, 0.19, 0.78, 0xffffff, 5)); add(2, () => B.cyl('plain', 0, 1.38, 0, 0.12, 0.13, 0.24, 0xffffff, 5)); add(3, () => B.cone('plain', 0, 1.6, 0, 0.18, 0.24, 0xffffff, 5));
    add(4, () => { for (const x of [-0.27, 0.27]) B.cyl('plain', x, 0.86, 0, 0.07, 0.07, 0.5, 0xffffff, 3); });
  }
  const o = B.b.plain, g = _pg[lod] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(parts, 1)); return g;
}
let _pm; function personMat() {
  if (_pm) return _pm; _pm = new THREE.MeshStandardMaterial({ roughness: 0.9 }); _pm.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.time; s.uniforms.uCheer = U.cheer; s.uniforms.uNight = U.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; attribute vec3 iCoat; attribute vec3 iHat; attribute vec2 iPh; uniform float uTime,uCheer; varying vec3 vPc;')
      .replace('#include <begin_vertex>', `vec3 transformed=position; float amp=iPh.y*(.35+uCheer); float ph=uTime*(5.+iPh.x*2.)+iPh.x*40.; float bob=max(0.,sin(ph)); if((part>3.5&&part<4.5)||part>5.5){ float up=smoothstep(.35,.75,amp*(.6+.4*sin(uTime*.7+iPh.x*20.))); float sd=sign(position.x); vec3 q=transformed-vec3(sd*.27,1.32,0.); float a=up*(2.5+.3*sin(ph))*sd; q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),q.z); transformed=q+vec3(sd*.27,1.32,0.); } transformed.y+=bob*.16*amp; transformed.x+=sin(uTime*1.3+iPh.x*30.)*.05*transformed.y;
       vec3 skin=mix(vec3(.80,.55,.42),vec3(.30,.18,.12),fract(iPh.x*7.)*fract(iPh.x*3.)); vPc= part<.5?vec3(.03,.035,.05): part<1.5?iCoat: part<2.5?skin: part<3.5?iHat: part<4.5?iCoat*.9: part<5.5?iHat*.8+.1: vec3(.04,.04,.05); vPc*=mix(.55,1.,smoothstep(0.,1.2,position.y));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPc; uniform float uNight;').replace('#include <color_fragment>', 'diffuseColor.rgb=vPc;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vPc*vec3(1.,.74,.48)*uNight*.34;');
  }; _pm.customProgramCacheKey = () => 'person'; return _pm;
}
export class Crowd {
  constructor() { this.m = []; this.c = []; this.h = []; this.p = []; this.signs = []; }
  add(mx, coat, hat, amp = 1, sign = -1) { const k = this.m.length; this.m.push(mx.clone()); const a = new THREE.Color(coat), b = new THREE.Color(hat); this.c.push(a.r, a.g, a.b); this.h.push(b.r, b.g, b.b); this.p.push((k * 0.618034) % 1, amp); if (sign >= 0) this.signs.push([mx.clone(), sign, (k * 0.618034) % 1]); }
  build(group, atlas) {
    if (!this.m.length) return; const cells = new Map(); this.m.forEach((m, i) => { const k = Math.floor(m.elements[12] / 40) + ',' + Math.floor(m.elements[14] / 40); (cells.get(k) || cells.set(k, []).get(k)).push(i); }); this.cells = [];
    // Split in cells: people close by are round, those further off simple, the rest not drawn at all.
    for (const ids of cells.values()) {
      const pick = (src, w) => { const a = new Float32Array(ids.length * w); ids.forEach((id, j) => { for (let q = 0; q < w; q++) a[j * w + q] = src[id * w + q]; }); return new THREE.InstancedBufferAttribute(a, w); }, co = pick(this.c, 3), ha = pick(this.h, 3), ph = pick(this.p, 2), c = new THREE.Vector3(); ids.forEach((id) => c.add(V.setFromMatrixPosition(this.m[id]))); c.divideScalar(ids.length); let im = null;
      const l = [0, 1].map((lod) => { const g = personGeo(lod).clone(); g.setAttribute('iCoat', co); g.setAttribute('iHat', ha); g.setAttribute('iPh', ph); const I = new THREE.InstancedMesh(g, personMat(), ids.length); if (im) I.instanceMatrix = im; else { ids.forEach((id, j) => I.setMatrixAt(j, this.m[id])); im = I.instanceMatrix; } I.computeBoundingSphere(); I.boundingSphere.radius += 3; I.receiveShadow = true; I.visible = false; I.name = 'crowd'; group.add(I); return I; }); this.cells.push({ c, l });
    }
    if (this.signs.length && atlas) {
      const q = new THREE.PlaneGeometry(1.15, 0.86).translate(0, 2.45, 0), st = new THREE.BoxGeometry(0.04, 1.1, 0.04).translate(0.0, 1.5, -0.03), N = this.signs.length, uv = new Float32Array(N * 2), ph = new Float32Array(N);
      this.signs.forEach((s, i) => { uv[i * 2] = (s[1] % atlas.cols) / atlas.cols; uv[i * 2 + 1] = 1 - (Math.floor(s[1] / atlas.cols) + 1) / atlas.rows; ph[i] = s[2]; });
      const mk = (geo, mat) => { geo.setAttribute('iUv', new THREE.InstancedBufferAttribute(uv, 2)); geo.setAttribute('iP', new THREE.InstancedBufferAttribute(ph, 1)); const me = new THREE.InstancedMesh(geo, mat, N); this.signs.forEach((s, i) => me.setMatrixAt(i, s[0])); me.frustumCulled = false; group.add(me); (this.sg = this.sg || []).push(me); };
      const sm = new THREE.MeshStandardMaterial({ map: atlas.t, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: atlas.t, emissiveIntensity: 0.38 }); sm.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iUv; attribute float iP; uniform float uTime;').replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv=uv/vec2(${atlas.cols}.,${atlas.rows}.)+iUv; vEmissiveMapUv=vMapUv;`).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x+=sin(uTime*1.6+iP*30.)*.12*transformed.y*.4; transformed.y+=abs(sin(uTime*2.2+iP*20.))*.09;'); }; sm.customProgramCacheKey = () => 'sign' + atlas.cols + '_' + atlas.rows;
      mk(q, sm); mk(st, new THREE.MeshStandardMaterial({ color: 0x9a7a50 }));
    }
  }
  lod(p) { if (this.cells) for (const { c, l } of this.cells) { const d = c.distanceTo(p); l[0].visible = d < [30, 46, 70][Q.level]; l[1].visible = !l[0].visible && d < [150, 260, 420][Q.level]; } }
}
