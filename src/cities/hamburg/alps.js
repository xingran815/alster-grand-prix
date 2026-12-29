// Miniatur Wunderland, second table: Switzerland in the snow. A peak, chalets, a village church, a cable car and tunnel mouths.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch, buffers } from '../../gfx.js';
import { TAU, clamp, smooth } from '../../util.js';

const RED = 0xd2201c, WARM = 0xffc070, M4 = new THREE.Matrix4(), V = new THREE.Vector3();

/** A mountain on b's place: four ridges, a leaning top, snow where it can lie and rock where it is too steep. */
export function peak(b, R, H, seed = 1, lean = 0.2) {
  const S = 108, N = 44, P = [], C = [], ix = [], rough = (x, y) => Math.sin(x * 1.7 + Math.sin(y * 2.3 + seed) * 1.4) * Math.sin(y * 1.9 + Math.sin(x * 1.3) * 1.2), fbm = (x, y) => rough(x, y) * 0.55 + rough(x * 2.3 + 4, y * 2.3) * 0.28 + rough(x * 5.1, y * 5.1 + 7) * 0.17;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= S; i++) {
    const q = j / N, a = ((i % S) / S) * TAU, X = Math.cos(a) * q, Z = Math.sin(a) * q, e = Math.abs(Math.sin(a * 2 + seed + q * 0.7)), n = fbm(X * 4 + seed, Z * 4); // e: 0 on a ridge, 1 in the hollow between two
    const y = H * (1 - q) ** 1.3 * (1 - 0.34 * e * Math.min(1, q * 3.2)) + H * 0.13 * n * Math.min(1, q * 5) * Math.sin(Math.min(1, q * 1.15) * Math.PI) ** 0.5; P.push(X * R + lean * R * (1 - q) ** 3, q > 0.98 ? -3 : y, Z * R);
    if (i < S && j < N) { const k = j * (S + 1) + i; ix.push(k, k + 1, k + S + 2, k, k + S + 2, k + S + 1); }
  }
  const g = buffers({ position: P }, ix); g.computeVertexNormals(); const N3 = g.attributes.normal, rock = new THREE.Color(0x6e717c), snow = new THREE.Color(0xf4f8ff), c = new THREE.Color();
  for (let k = 0; k < N3.count; k++) { const u = N3.getY(k) + 0.16 * fbm(P[k * 3] * 0.35, P[k * 3 + 1] * 0.5 + P[k * 3 + 2] * 0.3); c.copy(rock).multiplyScalar(0.8 + 0.4 * Math.sin(P[k * 3 + 1] * 1.3 + P[k * 3] * 0.2) ** 2).lerp(snow, smooth((u - 0.3) / 0.14)); C.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); b.geom('plain', g.toNonIndexed(), b.local(0, 0, 0), 0xffffff);
}
/** The mouth of a railway tunnel, open towards +z, with rock around it. */
export function mouth(b, seed) {
  const m = b.m.clone(); b.at(M4.copy(m).multiply(new THREE.Matrix4().makeTranslation(0, 0, -5.5))); peak(b, 7.2, 15, seed, 0); b.at(m);
  b.box('plain', 0, -0.5, 0.2, 4.6, 8.6, 0.2, 0x030303); for (const x of [-2.9, 2.9]) b.box('plain', x, -1, 0.2, 1.4, 8.6, 1.6, 0xa8a29a); b.box('plain', 0, 7.3, 0.2, 7.6, 1.5, 1.8, 0xb8b2aa); b.box('snow', 0, 8.8, 0.1, 7.9, 0.4, 2, 0xffffff);
}
export function chalet(b, r, w = 9) {
  const d = w * 0.85, wood = r.pick([0x7a4a28, 0x8a5830, 0x64391f]), h = 5.6; b.box('plain', 0, -2, 0, w, 4.2, d, 0xe4ddd0); b.box('plain', 0, 2.2, 0, w + 0.3, h - 2.2, d + 0.3, wood); b.roof('plain', 0, h, 0, w + 0.3, 3.1, d + 0.3, wood); b.roof('plain', 0, h - 0.35, 0.3, w + 3.4, 3.7, d + 2.6, 0x3c2416); b.roof('snow', 0, h - 0.05, 0.3, w + 3.6, 3.95, d + 2.8, 0xffffff);
  const f = d / 2 + 0.15; b.box('plain', 0, 2.1, f + 0.7, w + 0.6, 0.16, 1.5, 0x5a3820); for (let i = 0; i <= 12; i++) b.box('plain', (i / 12 - 0.5) * (w + 0.4), 2.2, f + 1.4, 0.16, 0.9, 0.08, 0x9a6a3c); b.box('plain', 0, 3.1, f + 1.4, w + 0.6, 0.14, 0.16, 0x5a3820); for (let i = 0; i < 9; i++) b.ball('plain', (i / 8 - 0.5) * (w - 0.6), 3.2, f + 1.5, 0.26, i % 2 ? 0xd83030 : 0x2f6a30, 1, 0.8, 6);
  const win = (x, y, z, ry) => { b.box('glow', x, y, z, 1.15, 1.3, 0.1, WARM, ry, 1.05); b.box('plain', x, y - 0.12, z, 1.5, 0.14, 0.3, 0xf4efe4, ry); for (const q of [-0.85, 0.85]) b.box('plain', x + Math.cos(ry) * q, y - 0.05, z - Math.sin(ry) * q, 0.5, 1.4, 0.16, 0x2c6a3a, ry); };
  for (const x of [-0.3, 0, 0.3]) { win(x * w, 3.3, f + 0.03, 0); if (x) win(x * w, 0.4, d / 2 + 0.03, 0); } win(0, 6.2, f + 0.03, 0); b.box('plain', 0, 0, d / 2 + 0.05, 1.2, 2, 0.12, 0x5a3018); for (const s of [-1, 1]) for (const z of [-0.25, 0.25]) win(s * (w / 2 + 0.17), 3.2, z * d, Math.PI / 2);
  b.box('stone', w * 0.24, h + 1, -d * 0.2, 1.1, 3, 1.1, 0xb8b0a4); b.box('snow', w * 0.24, h + 4, -d * 0.2, 1.3, 0.3, 1.3, 0xffffff); for (let i = 0; i <= 16; i++) { const x = (i / 8 - 1) * (w / 2 + 1.6); b.light(x, h + 3.2 * (1 - Math.abs(x) / (w / 2 + 1.8)), f + 1.65, 0.34, 0xffd890, 1.7, r()); }
}
export function church(b) {
  b.box('plain', 0, -2, 0, 8, 9.5, 14, 0xf2ede2); b.roof('snow', 0, 7.5, 0, 9.4, 5, 15.4, 0xffffff); b.box('plain', 0, -2, 9, 5, 19, 5, 0xf2ede2); b.box('plain', 0, 16.6, 9, 5.8, 0.6, 5.8, 0xd8d0c0); b.cone('plain', 0, 17.2, 9, 4.1, 13, 0x8a2f26, 4); b.ball('metal', 0, 30.4, 9, 0.4, 0xe0b850); b.box('metal', 0, 30.6, 9, 0.16, 2, 0.16, 0xe0b850); b.box('metal', 0, 31.6, 9, 1, 0.16, 0.16, 0xe0b850);
  b.cyl('glow', 0, 13.2, 11.55, 1.5, 1.5, 0.12, 0xfff0cc, 24, 1.2, Math.PI / 2); b.box('plain', 0, 13.2, 11.7, 0.14, 1.2, 0.06, 0x151515); b.box('plain', 0.35, 13.15, 11.7, 0.8, 0.14, 0.06, 0x151515); for (const z of [-4.5, -1.5, 1.5, 4.5]) for (const s of [-1, 1]) b.box('glow', s * 4.02, 1.6, z, 0.1, 3.4, 1.1, WARM, 0, 1.1); b.box('plain', 0, -1, 11.55, 1.8, 3.6, 0.12, 0x4a2a18);
}
export function swissFlag(b, h = 9) { b.cyl('metal', 0, -1, 0, 0.09, 0.06, h + 1, 0xe0e4e8, 8); b.box('gloss', 1.7, h - 3.1, 0, 3.1, 3.1, 0.07, RED); b.box('gloss', 1.7, h - 1.9, 0, 1.9, 0.62, 0.11, 0xffffff); b.box('gloss', 1.7, h - 2.55, 0, 0.62, 1.9, 0.11, 0xffffff); }
/** Red cabins on a rope from A to B, there and back. */
export function cableCar(c, A, B, only) {
  const l = A.distanceTo(B), m = new THREE.Matrix4().lookAt(A, B, new THREE.Vector3(0, 1, 0)).setPosition(A), sag = (u) => -4 * 2.2 * u * (1 - u), n = 18, yaw = Math.atan2(A.x - B.x, A.z - B.z), P = [];
  for (let i = 0; i < n; i++) { const p = new THREE.Vector3().lerpVectors(A, B, i / n), q = new THREE.Vector3().lerpVectors(A, B, (i + 1) / n); p.y += sag(i / n); q.y += sag((i + 1) / n); c.b.at(M4.lookAt(p, q, V.set(0, 1, 0)).setPosition(p)); for (const x of [-1.4, 1.4]) c.b.box('plain', x, 0, -l / n / 2, 0.13, 0.13, l / n + 0.1, 0x20242a); }
  for (const p of [A, B]) { c.b.at(M4.copy(m).setPosition(p)); c.b.box('metal', 0, 0.2, 0, 5, 0.5, 0.9, 0x5a6068); for (const x of [-2.2, 2.2]) c.b.box('metal', x, -26, 0, 0.6, 26.5, 0.6, 0x5a6068); }
  for (let i = 0; i < 4; i++) { const o = only(new THREE.Group()), b = new Batch(); b.box('gloss', 0, -4.6, 0, 2.3, 1.2, 3.2, RED); b.box('glass', 0, -3.4, 0, 2.2, 1.1, 3.1, 0x9ab8c8); b.box('glow', 0, -2.45, 0, 1.6, 0.06, 2.4, WARM, 0, 1.4); b.box('gloss', 0, -2.3, 0, 2.4, 0.35, 3.3, 0xf4f0e8); b.box('metal', 0, -2, 0, 0.16, 2.1, 0.16, 0x33373a); b.box('metal', 0, 0, 0, 0.3, 0.3, 1.4, 0x33373a); b.light(0, -2.7, 0, 1.8, WARM, 1.5); b.build(o, false); c.g.add(o); P.push(o); }
  c.anims.push((t) => P.forEach((o, i) => { const x = i % 2 ? 1 : -1, u = (t * 0.045 + i * 0.27) % 1, v = x > 0 ? u : 1 - u; o.position.set(x * 1.4, 0, -v * l).applyMatrix4(m); o.position.y = A.y + (B.y - A.y) * v + sag(v); o.rotation.set(0, yaw, Math.sin(t * 1.3 + i) * 0.05); }));
}
/** Steel girders of the bridge that carries the railway across the visitors' aisle: one piece of length l around b's place. */
export function girder(b, l, k) { for (const x of [-2, 2]) { for (const y of [-1.1, 2.4]) b.box('metal', x, y, 0, 0.4, 0.4, l + 0.1, 0xa83a26); b.box('metal', x, -1.1, l / 2, 0.3, 3.7, 0.3, 0xa83a26); b.box('metal', x, -0.95, 0, 0.22, 0.3 + Math.hypot(l, 3.4), 0.22, 0xa83a26, 0, 1, (k % 2 ? 1 : -1) * Math.atan2(l, 3.4)); } b.box('metal', 0, -1.1, 0, 4, 0.4, 0.4, 0x8a3020); }
/** Keeps a value between the entries of a list [s, value]. */
export const keyed = (list, s) => { let i = 0; while (i < list.length - 2 && s > list[i + 1][0]) i++; const [a, x] = list[i], [b, y] = list[i + 1]; return x + (y - x) * smooth(clamp((s - a) / (b - a))); };
