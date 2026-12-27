// The marathon: thousands of runners on a way of their own, tables with cups of water, bands on the pavement, balloons.
import * as THREE from '../../../vendor/three.module.min.js';
import { Crowd } from '../../people.js';
import { EGG } from '../../kit.js';
import { TAU, lerp } from '../../util.js';
import * as I from './kit.js';

const PI = Math.PI, SHIRT = [0xd8362a, 0x1f6fb8, 0xf0c22a, 0x2a9a5a, 0xf0f0ea, 0xe0641e, 0x7a2a8a, 0x20c0c8, 0xf05a9a, 0x9ad02a, 0x1a1c22], CAP = [0xffffff, 0x1f6fb8, 0xf0c22a, 0xe0641e, 0x20c0c8];
/** Runners who stream along one way without an end. at(s, x): spot on the way, [X, Y, Z, yaw]; from metre a to b, x between x0 and x1. They come in loose groups, each at the speed of its legs. */
export class Runners {
  constructor(c, at, a, b, x0, x1, n) {
    const r = c.r, st = 2, m = Math.ceil((b - a) / st) + 1, k = this.crowd = new Crowd(); this.a = a; this.len = b - a; this.st = st; this.c = c; this.t = 0; this.way = new Float32Array(m * 4); for (let i = 0; i < m; i++) { const q = at(a + i * st, 0); if (i) { const w = this.way[i * 4 - 1]; q[3] = w + Math.atan2(Math.sin(q[3] - w), Math.cos(q[3] - w)); } this.way.set(q, i * 4); }
    let s = 0, left = 0; this.list = Array.from({ length: n }, () => { if (--left < 0) { left = r.int(6, 30); s += r.range(1, 5); } s += r.range(0.2, 1.1); return { s, x: r.range(x0, x1), v: 3.4 + 0.5 * r(), sway: r() * TAU }; }); for (const o of this.list) { o.s *= this.len / s; k.add(new THREE.Matrix4(), r.pick(SHIRT), r.pick(CAP), 0, -1, { kind: 'run', travel: 0, cast: 16 + r.int(0, 3) }); }
    k.build(c.g); this.T = k.L.find(Boolean)[2].customDepthMaterial.userData.u.pData.value; c.anims.push((t, dt) => { this.t += Math.min(dt, 0.1); }); c.fields.push(this);
  }
  lod(cam) {
    if (!this.c.g.visible) return; const D = this.T.image.data, w = this.way, last = w.length / 4 - 2; this.list.forEach((o, i) => { const p = (o.s + this.t * o.v) % this.len, k = Math.min(last, Math.floor(p / this.st)), f = p / this.st - k, a = k * 4, b = a + 4, yaw = lerp(w[a + 3], w[b + 3], f), x = o.x + 0.25 * Math.sin(this.t * 0.3 + o.sway), q = this.crowd.p[i], r = i * 28; q.x = D[r] = lerp(w[a], w[b], f) - Math.cos(yaw) * x; q.y = D[r + 1] = lerp(w[a + 1], w[b + 1], f); q.z = D[r + 2] = lerp(w[a + 2], w[b + 2], f) + Math.sin(yaw) * x; D[r + 4] = yaw; }); this.T.needsUpdate = true; this.crowd.at.set(1e9, 0, 0); this.crowd.lod(cam);
  }
}
const CUP = (b, x, y, z, rx = 0) => { b.cyl('plain', x, y, z, 0.034, 0.043, 0.11, 0xf4f8fa, 7, 1, rx); };
/** Tables with cups of water for the runners; +z looks at them. n tables, each 2.4 m long */
export function water(c, m, n) {
  const b = c.b, r = c.r; b.at(m); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.5; b.box('plain', x, 0.72, 0, 2.4, 0.05, 0.8, 0xf4f4ee); b.box('two', x, 0.12, 0.41, 2.4, 0.62, 0.02, i % 2 ? 0x2a86c8 : 0x3aa0d8); for (const e of [-1, 1]) b.box('two', x + e * 1.2, 0.12, 0, 0.02, 0.62, 0.8, 0x2a86c8); for (let k = 0; k < 44; k++) if (r() < 0.8) CUP(b, x - 1.1 + (k % 11) * 0.2 + r() * 0.05, 0.77, -0.1 + Math.floor(k / 11) * 0.14 + r() * 0.03); for (let k = 0; k < 3; k++) { b.cyl('gloss', x - 0.7 + k * 0.4, 0.77, -0.28, 0.07, 0.07, 0.26, 0xb8dcf0, 9); b.cyl('gloss', x - 0.7 + k * 0.4, 1.03, -0.28, 0.03, 0.025, 0.06, 0x2a6ab8, 8); } b.box('plain', x + 0.6, 0, -0.9, 0.5, 0.34, 0.36, 0xc89a68, r()); }
  for (let i = 0; i < n * 2; i++) { const q = m.clone().multiply(new THREE.Matrix4().makeRotationY(r.range(-0.4, 0.4)).setPosition((i - n + 0.5) * 1.25, 0, -0.75)); c.crowd.add(q, 0x2a86c8, 0xf4f4ee, 0, -1, { kind: i % 3 ? 'cup' : 'idle', summer: true }); }
}
/** Cups on the ground, most of them behind the tables. x0, x1: distances from the middle of the road */
export function cups(c, a, b, x0, x1, n) { const g = new THREE.CylinderGeometry(0.045, 0.034, 0.11, 7, 1, true).toNonIndexed(), q = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xf6fafc, roughness: 0.5, side: THREE.DoubleSide }), n), r = c.r, M = new THREE.Matrix4(); q.receiveShadow = true; q.name = 'litter'; for (let i = 0; i < n; i++) { const s = a + (b - a) * r() ** 1.5; q.setMatrixAt(i, M.makeRotationZ(PI / 2 + r.range(-0.15, 0.15)).premultiply(c.mat(s, r.range(x0, x1), 0.06, r() * TAU).clone())); } q.computeBoundingSphere(); c.g.add(q); c.fields.push({ lod: (cam) => { q.visible = cam.position.distanceTo(q.boundingSphere.center) < 200; } }); }
/** Balloons on strings. cols: their colours */
export function bunch(b, r, n, y, cols) { for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.3 * Math.sqrt(i), x = Math.cos(a) * d, z = Math.sin(a) * d, h = y + 0.5 * r() - d * 0.5; b.geom('gloss', EGG, b.local(x, h, z, 0, 0, 0, 0.23, 0.29, 0.23), cols[i % cols.length]); I.stick(b, 'plain', [0, 0.9, 0], [x, h - 0.28, z], 0.005, 0xf8f8f4, 0.005, 3); } }
/** A row of balloons in an arch across the road, w: half its width, h: height at the sides */
export function arch(b, r, w, h, cols) { const n = Math.round(w * 6.5); for (let i = 0; i <= n; i++) { const t = i / n, a = t * PI, x = -Math.cos(a) * w, y = Math.max(0.3, Math.sin(a) ** 0.62 * h); for (let k = 0; k < 4; k++) { const e = k * PI / 2 + i * 0.7, q = r.range(0.33, 0.42); b.geom('gloss', EGG, b.local(x + Math.cos(e) * 0.34 * Math.cos(a), y + Math.cos(e) * 0.34 * Math.sin(a), Math.sin(e) * 0.36, 0, 0, 0, q, q * 1.1, q), cols[(Math.floor(i / 3) + (k > 1 ? 1 : 0)) % cols.length]); } } }

// ---- Bands ------------------------------------------------------------------------------
const BRASS = 0xe0a83a;
const horn = (b, big) => { if (!big) { I.stick(b, 'gloss', [0, 1.42, 0.16], [0, 1.38, 0.62], 0.018, BRASS, 0.02, 7); b.cone('gloss', 0, 1.38, 0.72, 0.09, 0.01, BRASS, 10); I.stick(b, 'gloss', [0, 1.38, 0.58], [0, 1.37, 0.78], 0.02, BRASS, 0.1, 12); b.torus('gloss', 0, 1.33, 0.42, 0.06, 0.014, BRASS, 1, PI / 2, 0, 12); return; } b.torus('gloss', 0.05, 1.05, 0.22, 0.26, 0.05, BRASS, 1, 0.5, 0, 16); I.stick(b, 'gloss', [-0.18, 1.05, 0.26], [-0.26, 1.7, 0.18], 0.06, BRASS, 0.1, 10); I.stick(b, 'gloss', [-0.26, 1.7, 0.18], [-0.28, 1.98, 0.16], 0.1, BRASS, 0.3, 14); };
const drum = (b, big, col) => { const q = big ? 0.42 : 0.2; if (big) { b.cyl('gloss', 0, 1, 0.24, q, q, 0.4, col, 18, 1, PI / 2); b.cyl('plain', 0, 1, 0.64, q * 0.97, q * 0.97, 0.012, 0xf6f0e2, 18, 1, PI / 2); } else { b.cyl('gloss', 0, 0.86, 0.38, q, q, 0.24, col, 16); b.cyl('plain', 0, 1.1, 0.38, q * 0.97, q * 0.97, 0.012, 0xf6f0e2, 16); } };
/** Brass band in one row on the pavement; +z looks at the road */
export function band(c, m, n, coat, hat) { const r = c.r; for (let i = 0; i < n; i++) { const q = m.clone().multiply(new THREE.Matrix4().makeRotationY(r.range(-0.15, 0.15)).setPosition((i % 5 - 2) * 1.15 + (i > 4 ? 0.5 : 0), 0, i > 4 ? -1.2 : 0)), k = i % 5; c.crowd.add(q, coat, hat, 0, -1, { calm: 'mug', loud: 'mug', summer: true }); const b = c.b.at(q); if (k === 1) drum(b, true, coat); else if (k === 3) drum(b, false, 0xd8dce0); else horn(b, k === 4); } }
