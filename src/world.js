// Builds the road and scenery for each month and moves the living parts.
import * as THREE from '../vendor/three.module.min.js';
import { M, U, Q, Batch, roadMaterial, waterMaterial, sign } from './gfx.js';
import * as P from './props.js';
import * as TX from './textures.js';
import { F } from './track.js';
import { rng, TAU, clamp, lerp, smooth, step01 } from './util.js';
import { SCENES, ENV } from './scenes.js';
import { MONTHS } from './content.js';

const V = new THREE.Vector3();

// Context handed to each month's scene builder.
export class Ctx {
  constructor(track, i, course) {
    this.T = track; this.sec = track.sections[i]; this.i = i; this.id = this.sec.id; this.s0 = this.sec.s0; this.len = this.sec.s1 - this.sec.s0;
    this.g = new THREE.Group(); this.b = new Batch(); this.r = rng(1000 + i * 77); this.anims = []; this.crowd = new P.Crowd(); this.course = course; this.mx = new THREE.Matrix4(); this.f = {}; this.base = -1; this.mirrorY = null;
  }
  mark(n) { return this.T.marks[n] - this.s0; }
  // Matrix of a spot beside the road. `y` counts from the road, or from sea level when abs is set.
  mat(s, x, y = 0, ry = 0, abs = false) {
    const o = this.T.at(this.s0 + clamp(s, 0, this.len - 1), this.f), h = Math.hypot(o.t[0], o.t[2]) || 1, fx = o.t[0] / h, fz = o.t[2] / h; // forward, level
    const c = Math.cos(ry), sn = Math.sin(ry), rx = -fz, rz = fx; // right, level
    const over = s < 0 ? s : s > this.len - 1 ? s - this.len + 1 : 0;
    const ax = [rx * c + fx * sn, 0, rz * c + fz * sn], az = [-fx * c + rx * sn, 0, -fz * c + rz * sn];
    return this.mx.set(ax[0], 0, az[0], o.p[0] + rx * x + fx * over, 0, 1, 0, (abs ? 0 : o.p[1]) + y, ax[2], 0, az[2], o.p[2] + rz * x + fz * over, 0, 0, 0, 1);
  }
  at(s, x, y = 0, ry = 0, abs = false) { this.b.at(this.mat(s, x, y, ry, abs)); return this.b; }
  hw(s) { return this.T.hw[clamp(Math.floor(this.s0 + s), 0, this.T.len - 1)]; }
  dir(s) { const t = this.T.at(this.s0 + s, {}).t, h = Math.hypot(t[0], t[2]) || 1; return new THREE.Vector3(t[0] / h, 0, t[2] / h); }
  obj(o, s, x, y = 0, ry = 0, abs = false) { o.applyMatrix4(this.mat(s, x, y, ry, abs)); o.updateMatrix(); this.g.add(o); return o; }
  group(s, x, y = 0, ry = 0, abs = false) { const g = new THREE.Group(); return this.obj(g, s, x, y, ry, abs); }

  // Ribbon that follows the road. pts are [distance from road edge, height]; side -1/1.
  strip(mat, a, b, side, pts, col = 0xffffff, o = {}) {
    const B = this.b.buf(mat), T = this.T, st = o.step || 2, rows = [], cc = new THREE.Color(col).multiplyScalar(o.k || 1), W = {};
    for (let s = a; ; s = Math.min(b, s + st)) {
      const i = clamp(Math.floor(this.s0 + s), 0, T.len - 1), gap = T.fl[i] & F.GAP; T.at(this.s0 + s, W); const h = Math.hypot(W.t[0], W.t[2]) || 1, lv = o.frame ? null : [-W.t[2] / h, 0, W.t[0] / h];
      let kmax = 0; if (o.clamp) for (let q = -30; q <= 30; q += 10) { const k = T.k[clamp(i + q, 0, T.len - 1)] * side; if (k > kmax) kmax = k; }
      const row = pts.map(([dx, y], j) => { let x = W.hw + dx; if (kmax > 0) x = Math.min(x, 0.88 / kmax); x *= side; const n = o.bump && dx > 1 ? (Math.sin(s * 0.13 + j * 2) + Math.sin(s * 0.31 + j)) * o.bump * Math.min(1, dx / 12) : 0; const by = o.abs && j >= (o.absFrom || 0) ? null : W.p[1] + (o.frame ? 0 : W.r[1] * x * (dx < 6 ? 1 : 0)); return o.frame ? [W.p[0] + W.r[0] * x + W.u[0] * y, W.p[1] + W.r[1] * x + W.u[1] * y, W.p[2] + W.r[2] * x + W.u[2] * y] : [W.p[0] + lv[0] * x, (by === null ? 0 : by) + y + n, W.p[2] + lv[2] * x]; });
      rows.push({ row, gap, s }); if (s >= b) break;
    }
    const nA = new THREE.Vector3(), nB = new THREE.Vector3();
    for (let i = 0; i + 1 < rows.length; i++) {
      if ((rows[i].gap || rows[i + 1].gap) && !o.overGap) continue;
      for (let j = 0; j + 1 < pts.length; j++) {
        let A = rows[i].row[j], C = rows[i].row[j + 1], D = rows[i + 1].row[j + 1], E = rows[i + 1].row[j]; if (side > 0) { const t = A; A = C; C = t; const u = E; E = D; D = u; }
        nA.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); nB.set(E[0] - A[0], E[1] - A[1], E[2] - A[2]); if (nA.lengthSq() < 1e-6) { nA.set(D[0] - E[0], D[1] - E[1], D[2] - E[2]); } nA.cross(nB).normalize(); if (o.flip) nA.negate();
        const tri = o.flip ? [A, C, D, A, D, E] : [A, C, D, A, D, E], uu = [j, j + 1, j + 1, j, j + 1, j], vv = [0, 0, 1, 0, 1, 1]; if (side > 0) for (let q = 0; q < 6; q++) uu[q] = 2 * j + 1 - uu[q];
        tri.forEach((p, q) => { B.p.push(p[0], p[1], p[2]); B.n.push(nA.x, nA.y, nA.z); B.c.push(cc.r, cc.g, cc.b); B.t.push(uu[q] * (o.u || 1), (rows[i].s + (rows[i + 1].s - rows[i].s) * vv[q]) * (o.v || 0.1)); });
      }
    }
  }
  both(mat, a, b, pts, col, o) { this.strip(mat, a, b, -1, pts, col, o); this.strip(mat, a, b, 1, pts, col, o); }
  snowGround(a, b, side = 0, w = 90, o = {}) { const pts = [[-0.3, -0.02], [1.2, 0.05], [4, 0.1], [9, 0.05], [22, 0.1], [w, 0.4]]; for (const sd of side ? [side] : [-1, 1]) this.strip('snow', a, b, sd, pts, 0xffffff, { clamp: true, bump: 0.25, step: 4, ...o }); }
  snowbank(a, b, side = 0, h = 0.85) { for (const sd of side ? [side] : [-1, 1]) this.strip('snow', a, b, sd, [[-0.35, -0.02], [0.05, h * 0.72], [0.55, h], [1.2, h * 0.8], [1.9, h * 0.25], [2.3, 0]], 0xffffff, { step: 2, bump: 0.05 }); }
  kerb(a, b, side = 0, w = 6) { for (const sd of side ? [side] : [-1, 1]) this.strip('plain', a, b, sd, [[0, 0], [0.02, 0.16], [w, 0.2]], 0x8f8a83, { clamp: true, step: 4 }); }
  rail(a, b, side = 0, col = 0xb8c0c6) { for (const sd of side ? [side] : [-1, 1]) { this.strip('metal', a, b, sd, [[0.02, 0.42], [0.0, 0.62], [0.06, 0.82]], col, { step: 2 }); this.strip('snow', a, b, sd, [[-0.04, 0.82], [0.1, 0.92], [0.24, 0.82]], 0xffffff, { step: 2 }); for (let s = a; s < b; s += 5) { const x = this.hw(s) + 0.12; if (this.T.fl[clamp(Math.floor(this.s0 + s), 0, this.T.len - 1)] & F.GAP) continue; this.at(s, sd * x, 0).box('metal', 0, -0.2, 0, 0.12, 1.02, 0.12, 0x5a6268); } } }
  // Crowd barrier with its rail, for marches and races.
  fence(a, b, side = 0, col = 0xc8ced2) { for (const sd of side ? [side] : [-1, 1]) for (let s = a; s < b; s += 2.6) { const bt = this.at(s, sd * (this.hw(s) + 0.35), 0); bt.box('metal', 0, 1.0, 0, 0.06, 0.06, 2.4, col); bt.box('metal', 0, 0.22, 0, 0.05, 0.05, 2.4, col); for (let i = -3; i <= 3; i++) bt.box('metal', 0, 0.22, i * 0.36, 0.025, 0.8, 0.025, col); } }
  // Bridge deck: thickness and parapet under the road.
  deck(a, b, o = {}) { this.both('plain', a, b, [[0.35, 0.0], [0.4, -1.5]], o.col || 0x6b6f73, { frame: o.frame, step: o.step || 3 }); this.strip('plain', a, b, 1, [[-this.hw(a) * 2 - 0.4, -1.5], [0.4, -1.5]], 0x3c4044, { frame: o.frame, step: o.step || 3, flip: true }); if (o.piers) for (let s = a + 12; s < b - 5; s += o.piers) { const y = this.T.p[Math.floor(this.s0 + s)][1]; this.at(s, 0, 0).box('plain', 0, -(y + 9), 0, this.hw(s) * 1.5, y + 7.6, 2.4, 0x6f6a63); } }
  water(y, col, o = {}) { const g = new THREE.PlaneGeometry(1600, 1600, 1, 1).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, waterMaterial({ color: col, ...o })), c = this.T.at(this.s0 + this.len / 2, {}); m.position.set(c.p[0], y, c.p[2]); m.receiveShadow = true; m.name = 'water'; this.g.add(m); this.mirrorY = y; this.waterMesh = m; return m; }

  // A continuous street front. o.kinds: list of [facade, tint, minH, maxH]
  street(a, b, side, off, o) {
    const r = this.r; let s = a;
    while (s < b) {
      const w = r.range(o.w0 || 12, o.w1 || 22), [kind, tint, h0, h1] = r.pick(o.kinds), hh = r.range(h0, h1), d = o.depth || 13, x = side * (this.hw(s + w / 2) + off + d / 2 + r() * (o.jit ?? 0.6)), shop = o.shop !== false && r() < (o.shopP ?? 0.8), y0 = shop ? 4.4 : 0;
      if (s + w > b + 6) break; const bt = this.at(s + w / 2, x, o.y || 0); const c = new THREE.Color(tint).multiplyScalar(r.range(0.85, 1.12));
      if (shop) { bt.building('shop', 0, 0, 0, d, 4.4, w, 0xffffff, 0, { noroof: true, off: r.int(0, 7) / 8 }); bt.box('plain', 0, 4.3, 0, d + 0.7, 0.35, w + 0.1, 0xb9b2a4); bt.box('snow', 0, 4.62, 0, d + 0.7, 0.14, w + 0.1); if (r() < 0.55) { const ac = r.pick([0xa8322a, 0x2f5a44, 0x24406a, 0xb8842a]); bt.box('two', -side * (d / 2 + 0.9), 3.3, 0, 1.9, 0.08, w * 0.7, ac, 0, 1, 0, side * 0.32); bt.box('snow', -side * (d / 2 + 0.9), 3.36, 0, 1.8, 0.1, w * 0.7, 0xffffff, 0, 1, 0, side * 0.32); } }
      const gable = kind !== 'glass' && r() < (o.gable ?? 0.5) ? r.range(3, 5.5) : 0; bt.building(kind, 0, y0, 0, d, hh, w, c.getHex(), 0, { gable, roofCol: r.pick([0x5a2f26, 0x3c3a40, 0x4a3a34]), off: r.int(0, 3) / 4, voff: r.int(0, 3) / 4 });
      if (kind === 'old' && r() < 0.6) for (let y = y0 + 3.5; y < y0 + hh - 3; y += 3.5) { const bw = 2.6; bt.box('plain', -side * (d / 2 + 0.5), y - 0.1, w * 0.12, 1.1, 0.16, bw, 0xcfc8ba); bt.box('metal', -side * (d / 2 + 1), y, w * 0.12, 0.05, 0.9, bw, 0x23282c); bt.box('snow', -side * (d / 2 + 0.52), y + 0.05, w * 0.12, 0.9, 0.1, bw - 0.1); bt.string([-side * (d / 2 + 1.05), y + 0.9, w * 0.12 - bw / 2], [-side * (d / 2 + 1.05), y + 0.9, w * 0.12 + bw / 2], 9, 0.18, P.FAIRY, 0.14, 1.5); }
      if (gable && r() < 0.8) { const cz = r.range(-w * 0.3, w * 0.3); bt.box('plain', d * 0.18, y0 + hh + gable * 0.35, cz, 0.9, gable * 0.75 + 0.8, 0.9, 0x6a3a30); bt.box('snow', d * 0.18, y0 + hh + gable * 1.1 + 0.8, cz, 1, 0.18, 1); }
      if (o.icicles !== false) for (let k = 0; k < w; k += 1.1) if (r() < 0.6) bt.cone('gloss', -side * (d / 2 + 0.25), y0 + hh - 0.35, k - w / 2 + 0.4, 0.07, -r.range(0.4, 1.1), 0xcfe6f5, 4);
      s += w + (o.gap || 0);
    }
  }
  lamps(a, b, gap = 28, o = {}) { let k = 0; for (let s = a; s < b; s += gap, k++) { const sd = o.side || (k % 2 ? 1 : -1); if (this.T.fl[clamp(Math.floor(this.s0 + s), 0, this.T.len - 1)] & F.GAP) continue; this.at(s, sd * (this.hw(s) + (o.off ?? 1.6)), 0); P.lamp(this.b, o.h, 1.4, -sd); this.pool(s, sd * (this.hw(s) + (o.off ?? 1.6) - 1.4)); } }
  // Warm circle of light that a street lamp throws on the ground.
  pool(s, x, r = 7.5, col = 0xffa050) { const T = this.T, i = clamp(Math.floor(this.s0 + s), 0, T.len - 1); if (T.fl[i] & (F.GAP | F.STICK)) return; const o = T.at(this.s0 + s, {}), P0 = this.pools || (this.pools = []); P0.push([o.p, o.r, o.t, x, r, col]); }
  buildPools() { if (!this.pools) return; const p = [], u = [], c = [], C = new THREE.Color(); for (const [o, R, T, x, r, col] of this.pools) { C.set(col); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const X = x + a * r, Z = b * r * 1.15; p.push(o[0] + R[0] * X + T[0] * Z, o[1] + R[1] * X + T[1] * Z + 0.22, o[2] + R[2] * X + T[2] * Z); u.push(a, b); c.push(C.r, C.g, C.b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, World.poolM || (World.poolM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: U.night }, vertexShader: 'attribute vec3 color; varying vec2 v; varying vec3 c; varying float d; void main(){ v=uv; c=color; vec4 e=modelViewMatrix*vec4(position,1.); d=-e.z; gl_Position=projectionMatrix*e; }', fragmentShader: 'uniform float k; varying vec2 v; varying vec3 c; varying float d; void main(){ float f=max(0.,1.-dot(v,v)); gl_FragColor=vec4(c*f*f*k*.30*exp(-d*.006),1.); }' }))); m.renderOrder = 1; m.name = 'pools'; this.g.add(m); }
  trees(a, b, gap, off, o = {}) { for (const sd of o.side ? [o.side] : [-1, 1]) for (let s = a + this.r() * gap; s < b; s += gap * this.r.range(0.75, 1.3)) { this.at(s, sd * (this.hw(s) + off + this.r() * (o.spread || 1)), 0); (o.fir && this.r() < o.fir) ? P.fir(this.b, this.r.range(4, 9), o.lights !== false, this.r) : P.bare(this.b, this.r.range(7, 11), this.r, o); } }
  people(a, b, side, off, depth, per, o = {}) {
    const r = this.r, coats = o.coats || [0x2a3550, 0x7a2a2a, 0x3a4a3a, 0x8a6a3a, 0x222428, 0x5a3a6a, 0xb8b2a4, 0x2a6a7a, 0xa8421e], hats = o.hats || [0xc8322a, 0xf0ece0, 0x2f5a8a, 0x222222, 0xe0a030, 0x4a8a5a], n = Math.round((b - a) * per * Q.crowd);
    for (let i = 0; i < n; i++) { const s = a + ((i + r()) / n) * (b - a), row = r() * r() * depth, x = side * (this.hw(s) + off + row), m = this.mat(s, x, o.y || 0, (side > 0 ? -1 : 1) * Math.PI / 2 + r.range(-0.4, 0.4)); if (this.T.fl[Math.floor(this.s0 + s)] & F.GAP) continue; const sc = r.range(0.88, 1.1); m.scale(V.set(sc, sc, sc)); const c = o.pair ? r.pick(o.pair) : [r.pick(coats), r.pick(hats)]; this.crowd.add(m, c[0], c[1], o.amp ?? 1, o.signs && r() < o.signs ? r.int(0, (o.nSigns || 8) - 1) : -1); if (o.lightsP && r() < o.lightsP) { this.b.at(m); this.b.light(0.25, 1.5, 0.35, 0.34, o.lightCol || 0xffc070, 1.5, r()); } }
  }
  sign(tex, w, h, s, x, y, ry = 0, o = {}) { const m = sign(tex, w, h, o); this.obj(m, s, x, y, ry); return m; }
  // Overhead gantry across the road.
  arch(s, lines, o = {}) { const w = this.hw(s) + 0.9, h = o.h || 7; const bt = this.at(s, 0, 0); for (const x of [-w, w]) { bt.box(o.mat || 'plain', x, 0, 0, 0.9, h + 2, 0.9, o.col || 0xb8322a); bt.box('snow', x, h + 2, 0, 1, 0.2, 1); } bt.box(o.mat || 'plain', 0, h, 0, w * 2, 2.1, 0.7, o.col || 0xb8322a); bt.box('snow', 0, h + 2.1, 0, w * 2, 0.22, 0.85); bt.string([-w, h - 0.05, 0.4], [w, h - 0.05, 0.4], 34, 0, P.FAIRY, 0.24, 1.7); const t = TX.textTexture(lines, { w: 1024, h: 128, bg: o.bg, fg: o.fg || '#fff' }); const m = this.sign(t, w * 1.86, 1.8, s, 0, h + 1.05, 0, { glow: o.glow || 1.1 }); m.position.addScaledVector(V.set(0, 0, 1).applyQuaternion(m.quaternion), 0.4); return m; }
}

function buildRoad(c, o) {
  const T = c.T, N = 14, pos = [], nor = [], rd = [], uv = [], bx = [], idx = [], S = c.sec, W = {}; let prev = -1;
  const step = 1;
  for (let s = S.s0; s <= S.s1; s += step) {
    const si = Math.min(s, T.len - 1); if (T.fl[Math.min(si, T.len - 1)] & F.GAP && !(T.fl[Math.max(0, si - 1)] & F.GAP) === false) { prev = -1; continue; }
    T.at(si, W); const row = pos.length / 3; let blue = 0; if (o.blue) { let a = 0; for (let d = -45; d <= 45; d += 15) a += T.k[clamp(Math.floor(s + d), 0, T.len - 1)] || 0; blue = clamp((a / 7) * 330, -5, 5); }
    for (let j = 0; j <= N; j++) { const e = (j / N) * 2 - 1, x = e * (W.hw + 0.25); pos.push(W.p[0] + W.r[0] * x, W.p[1] + W.r[1] * x, W.p[2] + W.r[2] * x); nor.push(...W.u); rd.push(x, s - S.s0, e); uv.push(x / 4, (s - S.s0) / 4); if (o.blue) bx.push(blue); }
    if (prev >= 0) for (let j = 0; j < N; j++) { const a = prev + j, b = row + j; idx.push(a, a + 1, b + 1, a, b + 1, b); }
    prev = T.fl[Math.min(si, T.len - 1)] & F.GAP ? -1 : row;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('rd', new THREE.Float32BufferAttribute(rd, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (o.blue) g.setAttribute('bx', new THREE.Float32BufferAttribute(bx, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, roadMaterial(o)); m.receiveShadow = true; m.name = 'road'; m.material.side = THREE.DoubleSide; c.g.add(m); c.road = m; return m;
}

// Advent calendar door between two months.
function buildDoor(c, i) {
  const next = MONTHS[i + 1]; if (!next) return null; const g = c.group(c.len - 1, 0, 0), W = c.hw(c.len - 2) + 1.2, H = 13, B = new Batch(); B.at(new THREE.Matrix4());
  const red = [0x8f1f1c, 0x1f5a3c, 0x23406e][i % 3]; for (const x of [-W - 1.2, W + 1.2]) { B.box('plain', x, -1, 0, 2.4, H + 3, 2.4, red); B.box('gloss', x, -1, 1.25, 1.6, H + 2.2, 0.15, 0xd8a83a); B.cone('plain', x, H + 2, 0, 1.9, 3, 0xd8a83a, 4); B.box('snow', x, H + 1.95, 0, 2.7, 0.3, 2.7); P.fir((B.at(new THREE.Matrix4().makeTranslation(x * 1.28, 0, 1.5)), B), 6.5, true, c.r); B.at(new THREE.Matrix4()); }
  B.box('plain', 0, H, 0, W * 2 + 4.6, 2.6, 2.2, red); B.box('gloss', 0, H + 0.2, 1.15, W * 2 + 2.6, 0.2, 0.15, 0xd8a83a); B.box('gloss', 0, H + 2.1, 1.15, W * 2 + 2.6, 0.2, 0.15, 0xd8a83a); B.box('snow', 0, H + 2.6, 0, W * 2 + 4.8, 0.45, 2.5); for (let q = 0; q < 34; q++) { const x = (q / 33 - 0.5) * (W * 2 + 2); B.light(x, H - 0.2 - 0.9 * Math.abs(Math.sin(q * 0.76)), 1.4, 0.34, 0xffd890, 1.8, c.r()); }
  B.build(g); const tt = sign(TX.textTexture(next.name, { w: 1024, h: 160, fg: '#ffe9b8', font: '700 {s}px Georgia, "Times New Roman", serif' }), W * 1.5, 1.9, { glow: 1.4 }); tt.position.set(0, H + 1.3, 1.3); g.add(tt);
  const leaf = (sd) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 768; const q = cv.getContext('2d'); const col = ['#a3221e', '#1f6a45', '#27508c'][(i + 1) % 3]; q.fillStyle = col; q.fillRect(0, 0, 512, 768); const r = rng(i * 9 + 3); q.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 90; k++) { q.beginPath(); q.arc(r() * 512, r() * 768, 1 + r() * 4, 0, 7); q.fill(); } q.strokeStyle = '#e4b64a'; q.lineWidth = 14; q.strokeRect(26, 26, 460, 716); q.lineWidth = 4; q.strokeRect(46, 46, 420, 676); q.fillStyle = '#ffe9b8'; q.font = '700 430px Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; const num = String(i + 2).padStart(2, '0'); q.fillText(num[sd < 0 ? 0 : 1], 256, 400);
    const p = new THREE.Group(), d = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.4), [M.plain, M.plain, M.plain, M.plain, 0, 0].map((m, k) => k < 4 ? new THREE.MeshStandardMaterial({ color: 0xd8a83a, roughness: 0.4, metalness: 0.5 }) : new THREE.MeshStandardMaterial({ map: TX.canvasTexture(cv), roughness: 0.6 }))); d.position.set(-sd * W / 2, H / 2, 0); d.castShadow = true; p.position.set(sd * W, 0, 0.6); p.add(d); g.add(p); return p; };
  const L = leaf(-1), R = leaf(1);
  const glowMat = new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uNoise: U.noise, uC: { value: new THREE.Color(ENV[MONTHS[i + 1].id].door || 0xffe2a8) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uTime; uniform sampler2D uNoise; uniform vec3 uC; varying vec2 v; void main(){ vec2 p=v-.5; float r=length(p*vec2(1.,.8)); float a=atan(p.y,p.x); float n=texture2D(uNoise,vec2(a*.32,r*.6-uTime*.25)).r+texture2D(uNoise,vec2(a*.64+.3,r*.9-uTime*.4)).g; float s=pow(texture2D(uNoise,vec2(a*2.5,r*1.4-uTime*.7)).g,9.)*22.; gl_FragColor=vec4(uC*(1.15+n*1.1+exp(-r*5.)*3.)+s,1.); }' });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H), glowMat); glow.position.set(0, H / 2, -0.3); g.add(glow);
  c.anims.push((t, dt, s) => { const o = smooth((s - (c.len - 210)) / 120); L.rotation.y = o * 1.95; R.rotation.y = -o * 1.95; });
}

export class World {
  constructor(course, scene) { this.course = course; this.T = course.track; this.scene = scene; this.sec = []; this.cur = -1; }
  build(i) {
    const c = new Ctx(this.T, i, this.course), sc = SCENES[c.id]; const ro = { ...(sc.road || {}) }; c.b.at(new THREE.Matrix4());
    sc.build(c); buildRoad(c, ro); this.furniture(c); buildDoor(c, i); c.b.build(c.g); c.buildPools(); c.crowd.build(c.g, c.signAtlas); c.g.visible = false; this.scene.add(c.g); c.road.userData.base = ro; this.sec[i] = c; return c;
  }
  furniture(c) { // boost pads and ramps that belong to the road surface
    const T = this.T, W = {}; const padM = this.padM || (this.padM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uTime: U.time }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uTime; void main(){ float y=v.y*2.6-uTime*2.4+abs(v.x-.5)*1.5; float c=smoothstep(.42,.5,fract(y))*smoothstep(1.,.9,fract(y)); float e=smoothstep(.0,.05,v.x)*smoothstep(1.,.95,v.x)*smoothstep(0.,.06,v.y)*smoothstep(1.,.94,v.y); float b=1.-smoothstep(.0,.05,min(v.x,1.-v.x)); vec3 col=mix(vec3(1.,.36,.03),vec3(1.,.85,.25),c); gl_FragColor=vec4(col*(.3+c*1.7+b*1.1),(.5+c*.5)*max(e,b*.9)); }' }));
    for (const e of this.course.ents) {
      if (e.s < c.sec.s0 || e.s >= c.sec.s1) continue;
      if (e.type === 'pad') { const n = 8, p = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { T.at(e.s + (i / n) * e.l, W); for (const sx of [-0.5, 0.5]) { const x = e.x + sx * e.w; for (let k = 0; k < 3; k++) p.push(W.p[k] + W.r[k] * x + W.u[k] * 0.04); uv.push(sx + 0.5, i / n); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, padM); m.renderOrder = 2; c.g.add(m); }
      if (e.type === 'kicker') {
        const n = 10, sk = e.skin, mat = sk === 'snow' ? 'snow' : 'plain', bt = c.b, col = sk === 'truck' ? 0xff5aa8 : sk === 'stage' ? 0x2a2a30 : 0xffffff; const s = e.s - c.s0;
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, h = (t) => e.h * t * t * (1.6 - 0.6 * t), y0 = h(t0), y1 = h(t1), l = e.l / n; c.at(s + (i + 0.5) * l, e.x, 0); const a = Math.atan2(y1 - y0, l); bt.box(mat, 0, (y0 + y1) / 2 - 0.12, 0, e.w, 0.14, l / Math.cos(a) + 0.06, i % 2 && sk !== 'snow' ? (sk === 'truck' ? 0xffd21a : 0x44444c) : col, 0, 1, a); bt.box(mat, 0, -0.3, 0, e.w - 0.1, (y0 + y1) / 2 + 0.2, l + 0.02, sk === 'snow' ? 0xe6eefb : sk === 'truck' ? 0x7a2a90 : 0x1c1c20); }
        c.at(s + e.l, e.x, 0); for (let k = 0; k <= 10; k++) bt.light((k / 10 - 0.5) * e.w, e.h + 0.12, 0.05, 0.4, sk === 'truck' ? [0xff4aa0, 0xffe04a, 0x40d0ff][k % 3] : 0xffa040, 2, k / 10); for (const x of [-e.w / 2, e.w / 2]) { bt.box('plain', x, 0, 0, 0.14, e.h + 1.6, 0.14, 0x222222); bt.box('glow', x + (x < 0 ? -0.35 : 0.35), e.h + 1.15, 0, 0.42, 0.26, 0.04, 0xff7a20, 0, 1.8); }
      }
    }
  }
  show(i) { this.sec.forEach((c, k) => { if (!c) return; if (c.g.visible && k !== i) c.g.traverse((o) => o.geometry && o.geometry.dispose()); c.g.visible = k === i; }); this.cur = i; }
  update(t, dt, s) { const c = this.sec[this.cur]; if (c) for (const f of c.anims) f(t, dt, s - c.s0); }
}
