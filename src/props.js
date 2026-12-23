// Reusable things to put beside the road. In local space: +x is right of travel, +y up, -z ahead.
import * as THREE from '../vendor/three.module.min.js';
import { M, U, Q, Batch } from './gfx.js';
import { rng, TAU, lerp } from './util.js';
const V = new THREE.Vector3();

const WARM = 0xffc470, COPPER = 0x5fa08c;
// Puts a modelled prop at the current place of the batch.
const at = (b, name, k = 1, ry = 0, o) => { b.ctx.prop(name, b.local(0, 0, 0, 0, ry, 0, k, k, k), o); return b; };
export const FAIRY = [0xffd28a, 0xffb050, 0xffe2b0], MIXED = [0xff4030, 0xffd060, 0x40c060, 0x4080ff, 0xffd060];

export function lamp(b, h = 6.7, arm = 1.4, dir = -1) { return at(b, 'lamp', h / 6.7, dir > 0 ? Math.PI : 0); }
export function garland(b, x0, x1, y, r, motif = 'star') { // street-spanning lights
  const n = 26; b.string([x0, y + 1.2, 0], [x1, y + 1.2, 0], n, 1.3, FAIRY, 0.24, 1.8); b.string([x0, y, 0], [x1, y, 0], n, 1.8, FAIRY, 0.2, 1.4);
  const cx = (x0 + x1) / 2, cy = y - 1.3, k = 12;
  for (let i = 0; i < k; i++) { const a = (i / k) * TAU, R = motif === 'star' ? (i % 2 ? 0.55 : 1.35) : 1; b.light(cx + Math.sin(a) * R, cy + Math.cos(a) * R, 0, 0.42, motif === 'star' ? 0xfff0c8 : 0xff6040, 2, r()); }
}
// A tree of any height; `lights` winds a chain of bulbs around it.
export function fir(b, h = 7, lights = true, r = Math.random) {
  at(b, 'fir', h / 7.1, r() * 6);
  if (lights) for (let i = 0; i < h * (h > 12 ? 34 : 9); i++) { const t = 1 - Math.sqrt(r()), a = r() * TAU + t * 20, R = h * 0.33 * (1 - t) + 0.05; b.light(Math.cos(a) * R, h * (0.14 + t * 0.82), Math.sin(a) * R, h > 12 ? 0.3 : 0.17, FAIRY[i % 3], 1.6, r()); }
  if (h > 12) b.ctx.lampList.push({ p: new THREE.Vector3().setFromMatrixPosition(b.m).add(V.set(0, 6, 0)), color: new THREE.Color(0xffc880).multiplyScalar(1.4), r: h * 0.45 });
}
// Summer crown of leaf clumps. Normals point away from its middle, so that light rolls over it like over a real tree.
export function crown(b, h, r, y = 0.66, R = 0.33, tints = [0x3f7030, 0x4d8238, 0x5d9444, 0x376628]) {
  const c = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3(), N = 80, up = new THREE.Vector3(0, 0, 1), Z = new THREE.Quaternion(), T = new THREE.Quaternion(), M4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const u = 1 - (2 * (i + 0.5)) / N, a = i * 2.39996 + r() * 0.5, k = Math.sqrt(1 - u * u), d = 0.62 + 0.38 * Math.sqrt(r()); n.set(Math.cos(a) * k, u, Math.sin(a) * k); c.copy(n).multiplyScalar(h * R * d); c.y = c.y * 0.9 + h * y;
    Z.setFromUnitVectors(up, q.copy(n).add(V.set(r() - 0.5, r() - 0.5, r() - 0.5)).normalize()).multiply(T.setFromAxisAngle(up, r() * 6.283)); const s = h * (0.13 + r() * 0.07), g = new THREE.PlaneGeometry(2, 2).toNonIndexed().applyMatrix4(M4.compose(c, Z, V.set(s, s, s))), p = g.attributes.position, m = g.attributes.normal;
    for (let j = 0; j < 6; j++) { q.fromBufferAttribute(p, j).sub(c).multiplyScalar(0.4).add(c); q.y -= h * y; q.normalize(); m.setXYZ(j, q.x, q.y * 0.8 + 0.25, q.z); } b.geom('leaf', g, b.local(0, 0, 0), r.pick(tints), 0.6 + 0.35 * d + 0.15 * u);
  }
}
// Leafless street linden; with o.leaf a green one.
export function bare(b, h = 9, r = Math.random, o = {}) {
  at(b, 'linden', h / 11, r() * 6, o.leaf ? { snow: false } : undefined);
  if (o.leaf) crown(b, h, r);
  else if (o.lights) for (let i = 0; i < h * 9; i++) { const a = r() * TAU, q = r(), R = h * 0.33 * Math.sqrt(q); b.light(Math.cos(a) * R, h * (0.66 + (r() - 0.45) * 0.56 * (1 - q * 0.6)), Math.sin(a) * R, 0.2, o.lights === true ? 0xffdca0 : o.lights, 1.5, r()); }
}
export function car(b, col, snow = 1, o = {}) { return at(b, snow > 0.9 && !o.lights ? 'carsnow' : o.taxi ? 'taxi' : 'car', 1, 0, { color: col, snow: snow > 0, lights: !!o.lights }); }
let _st = 0; export function stall(b, w = 5.8) { return at(b, 'stall' + (_st++ % 3), w / 5.8); }
export function litfass(b) { at(b, 'litfass'); }
export function snowman(b, s = 1) { b.ball('snow', 0, 0.55 * s, 0, 0.62 * s, 0xffffff); b.ball('snow', 0, 1.35 * s, 0, 0.45 * s, 0xffffff); b.ball('snow', 0, 1.98 * s, 0, 0.3 * s, 0xffffff); b.cyl('plain', 0, 2.2 * s, 0, 0.24 * s, 0.22 * s, 0.35 * s, 0x15171c, 10); b.cyl('plain', 0, 2.18 * s, 0, 0.38 * s, 0.38 * s, 0.05 * s, 0x15171c, 10); b.cone('plain', -0.3 * s, 1.95 * s, 0, 0.06 * s, 0.1, 0xff7a20, 6); b.torus('plain', 0, 1.7 * s, 0, 0.32 * s, 0.09 * s, 0xc0281e, 1, 0, Math.PI / 2, 12); }

// ---- Landmarks -------------------------------------------------------------
const spire = (b, x, y, z, r, h, col = COPPER, seg = 8) => { b.cone('plain', x, y, z, r, h, col, seg); b.ball('metal', x, y + h, z, r * 0.12, 0xd8a83a, 1, 1, 6); b.cyl('metal', x, y + h, z, 0.05, 0.03, h * 0.12, 0xd8a83a, 4); };
export function clock(b, x, y, z, r, ry = 0) { const m = b.m.clone(); b.at(b.local(x, y, z, 0, ry, 0).clone()); b.cyl('glow', 0, 0, 0, r, r, 0.12, 0xfff0cc, 24, 1.5, Math.PI / 2); b.torus('metal', 0, 0, 0.1, r, r * 0.09, 0xc9a24a, 1, 0, 0, 24); for (let i = 0; i < 12; i++) b.box('plain', Math.sin(i * TAU / 12) * r * 0.8, Math.cos(i * TAU / 12) * r * 0.8 - r * 0.06, 0.14, r * 0.06, r * 0.13, 0.04, 0x14100c); b.box('plain', 0, 0, 0.16, r * 0.08, r * 0.68, 0.04, 0x14100c, 0, 1, 0, 0.3); b.box('plain', 0, 0, 0.17, r * 0.1, r * 0.46, 0.04, 0x14100c, 0, 1, 0, -1.9); b.at(m); }

export function rathaus(b) { b.ctx.land('rathaus', b.m); }
export function michel(b, k = 1) { b.ctx.land('michel', b.m, k); }
export function elphi(b) { b.ctx.land('elphi', b.m); }
export function landungsbruecken(b, len = 130) { b.ctx.land('landungsbruecken', b.m, len); }
export function hauptbahnhof(b) { b.ctx.land('hauptbahnhof', b.m); }
export function tvTower(b) { b.ctx.land('tvTower', b.m); }
export function dancingTowers(b) { b.ctx.land('dancingTowers', b.m); }
export function speicher(b, len, h, r, o = {}) { b.ctx.land('speicher', b.m, len, h, o); }
export function wheel(group, r = 26) { // Dom fair wheel; returns the spinning part
  const B = new Batch(), n = 18; B.at(new THREE.Matrix4()); for (const z of [-1.6, 1.6]) { B.torus('metal', 0, 0, z, r, 0.3, 0xdfe6ea, 1, 0, 0, 48); B.torus('metal', 0, 0, z, r * 0.6, 0.18, 0xdfe6ea, 1, 0, 0, 36); for (let i = 0; i < n; i++) B.box('metal', 0, 0, z, 0.18, r, 0.18, 0xdfe6ea, 0, 1, 0, (i / n) * TAU); }
  for (let i = 0; i < n; i++) for (let k = 1; k < 13; k++) { const a = (i / n) * TAU, q = (k / 13) * r; B.light(Math.sin(a) * q, Math.cos(a) * q, 1.9, 5, [0xff3050, 0xffc040, 0x40a0ff][(i + (k >> 2)) % 3], 2.4, Math.random()); } for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; B.light(Math.sin(a) * r, Math.cos(a) * r, 1.9, 6.5, i % 2 ? 0xffe0a0 : 0xffffff, 2.4, i / 90); }
  const spin = new THREE.Group(); B.build(spin, { shadow: false }); group.add(spin); const cab = new THREE.Group(); spin.add(cab); const c = new Batch(), one = new THREE.Group(), m4 = new THREE.Matrix4(); c.at(m4); c.cyl('gloss', 0, -2.4, 0, 1.2, 1.35, 1.1, 0xffffff, 10); c.cone('snow', 0, -0.7, 0, 1.6, 0.7, 0xffffff, 10); c.build(one); const cabs = one.children.map((q) => { const I = new THREE.InstancedMesh(q.geometry, q.material, n); I.frustumCulled = false; for (let i = 0; i < n; i++) I.setColorAt(i, new THREE.Color(q.name === 'gloss' ? [0xc8322a, 0xe8b23a, 0x2a62b8][i % 3] : 0xffffff)); cab.add(I); return I; });
  const S = new Batch(); S.at(new THREE.Matrix4()); for (const x of [-1, 1]) for (const z of [-3, 3]) S.box('metal', x * r * 0.24, -r - 4, z, 0.8, r + 5.5, 0.8, 0xc8322a, 0, 1, 0, x * 0.235); S.build(group);
  return (t) => { const w = t * 0.12; spin.rotation.z = w; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; m4.makeRotationZ(-w).setPosition(Math.sin(a) * r, Math.cos(a) * r, 0); for (const I of cabs) I.setMatrixAt(i, m4); } for (const I of cabs) I.instanceMatrix.needsUpdate = true; };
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
