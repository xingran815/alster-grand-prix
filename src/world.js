// Builds the road and scenery for each month and moves the living parts.
import * as THREE from '../vendor/three.module.min.js';
import { U, Q, Batch, buffers, roadMaterial, waterMaterial, sign } from './gfx.js';
import * as P from './props.js';
import * as TX from './textures.js';
import { F } from './track.js';
import { rng, clamp, smooth } from './util.js';
import { C as CITY, trait } from './cities.js';
import { Crowd } from './people.js';
import { Houses, house, landmark } from './buildings.js';
import { Props } from './models.js';
import { dress, clear } from './show.js';
import { lampMap, useLamps } from './light.js';
import { worth, towers } from './focus.js';
import { drawRoof, lift } from './roofs.js';
import { sights } from './leaps.js';

const AHEAD = 400, BEHIND = 150; // metres in which two months are drawn together; a stretch can set c.ahead
const V = new THREE.Vector3(), W = new THREE.Vector3();

// Context handed to each month's scene builder.
class Ctx {
  constructor(track, i, course) {
    this.T = track; this.sec = track.sections[i]; this.i = i; this.id = this.sec.id; this.s0 = this.sec.s0; this.len = this.sec.s1 - this.sec.s0;
    this.g = new THREE.Group(); this.b = new Batch(); this.r = rng(1000 + i * 77); this.anims = []; this.crowd = new Crowd(); this.houses = new Houses(); this.unmirrored = []; this.landmarks = []; this.props = new Props(); this.lampList = []; this.stars = []; this.fields = []; this.b.ctx = this; this.course = course; this.mx = new THREE.Matrix4(); this.f = {}; this.base = -1; this.mirrorY = null;
  }
  mark(n) { return this.T.marks[n] - this.s0; }
  // Height of the ground beside a banked road: it leans with the road and levels out within 16 m.
  lean(o, x) { return o.fl & F.STICK ? 0 : o.r[1] * x * (1 - smooth((Math.abs(x) - o.hw - 2) / 14)); }
  // Matrix of a spot beside the road. `y` counts from the road, or from sea level when abs is set.
  mat(s, x, y = 0, ry = 0, abs = false) {
    const o = this.T.at(this.s0 + clamp(s, 0, this.len - 1), this.f), h = Math.hypot(o.t[0], o.t[2]) || 1, fx = o.t[0] / h, fz = o.t[2] / h; // forward, level
    const c = Math.cos(ry), sn = Math.sin(ry), rx = -fz, rz = fx; // right, level
    const over = s < 0 ? s : s > this.len - 1 ? s - this.len + 1 : 0;
    const ax = [rx * c + fx * sn, 0, rz * c + fz * sn], az = [-fx * c + rx * sn, 0, -fz * c + rz * sn];
    return this.mx.set(ax[0], 0, az[0], o.p[0] + rx * x + fx * over, 0, 1, 0, (abs ? 0 : o.p[1] + this.lean(o, x)) + y, ax[2], 0, az[2], o.p[2] + rz * x + fz * over, 0, 0, 0, 1);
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
      const row = pts.map(([dx, y], j) => { let x = W.hw + dx; if (kmax > 0) x = Math.min(x, 0.88 / kmax); x *= side; const n = o.bump && dx > 1 ? (Math.sin(s * 0.13 + j * 2) + Math.sin(s * 0.31 + j)) * o.bump * Math.min(1, dx / 12) : 0; const by = o.abs && j >= (o.absFrom || 0) ? 0 : W.p[1] + this.lean(W, x); return o.frame ? [W.p[0] + W.r[0] * x + W.u[0] * y, W.p[1] + W.r[1] * x + W.u[1] * y, W.p[2] + W.r[2] * x + W.u[2] * y] : [W.p[0] + lv[0] * x, by + y + n, W.p[2] + lv[2] * x]; });
      rows.push({ row, gap }); if (s >= b) break;
    }
    const nA = new THREE.Vector3(), nB = new THREE.Vector3();
    for (let i = 0; i + 1 < rows.length; i++) {
      if ((rows[i].gap || rows[i + 1].gap) && !o.overGap) continue;
      for (let j = 0; j + 1 < pts.length; j++) {
        let A = rows[i].row[j], C = rows[i].row[j + 1], D = rows[i + 1].row[j + 1], E = rows[i + 1].row[j]; if (side > 0) { const t = A; A = C; C = t; const u = E; E = D; D = u; }
        nA.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); if (nA.lengthSq() < 1e-6) nA.set(D[0] - E[0], D[1] - E[1], D[2] - E[2]); nB.set(E[0] - A[0], E[1] - A[1], E[2] - A[2]); nA.cross(nB).normalize(); if (!o.flip) nA.negate(); // faces up, or down with flip
        for (const q of o.flip ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const v = [A, C, D, E][q]; B.p.push(v[0], v[1], v[2]); B.n.push(nA.x, nA.y, nA.z); B.c.push(cc.r, cc.g, cc.b); }
      }
    }
  }
  both(mat, a, b, pts, col, o) { this.strip(mat, a, b, -1, pts, col, o); this.strip(mat, a, b, 1, pts, col, o); }
  snowGround(a, b, side = 0, w = 90, o = {}) { const pts = [[-0.3, -0.02], [1.2, 0.05], [4, 0.1], [9, 0.05], [22, 0.1], [w, 0.4]].map(([x, y]) => [x, y + (o.y || 0)]); for (const sd of side ? [side] : [-1, 1]) this.strip('snow', a, b, sd, pts, 0xffffff, { clamp: true, bump: 0.25, step: 4, ...o }); }
  snowbank(a, b, side = 0, h = 0.85) { for (const sd of side ? [side] : [-1, 1]) for (const [u, v] of clear(this, a, b)) this.strip('snow', u, v, sd, [[-0.35, -0.02], [0.05, h * 0.72], [0.55, h], [1.2, h * 0.8], [1.9, h * 0.25], [2.3, 0]], 0xffffff, { step: 2, bump: 0.05 }); }
  kerb(a, b, side = 0, w = 6) { for (const sd of side ? [side] : [-1, 1]) { this.strip('plain', a, b, sd, [[-0.02, -0.05], [0, 0.13], [0.26, 0.15], [0.27, 0.13]], 0x8d8a86, { clamp: true, step: 2 }); this.strip('walk', a, b, sd, [0.26, 3, 6, 9, 12, 16, w].filter((x, i) => i === 6 || x < w - 1).map((x) => [x, 0.14 + 0.06 * x / w]), 0xffffff, { clamp: true, step: 4 }); } }
  rail(a, b, side = 0, col = 0xb8c0c6) { for (const sd of side ? [side] : [-1, 1]) { this.strip('metal', a, b, sd, [[0.02, 0.42], [0.0, 0.62], [0.06, 0.82]], col, { step: 2 }); this.strip('snow', a, b, sd, [[-0.04, 0.82], [0.1, 0.92], [0.24, 0.82]], 0xffffff, { step: 2 }); for (let s = a; s < b; s += 5) { const x = this.hw(s) + 0.12; if (this.T.fl[clamp(Math.floor(this.s0 + s), 0, this.T.len - 1)] & F.GAP) continue; this.at(s, sd * x, 0).box('metal', 0, -0.2, 0, 0.12, 1.02, 0.12, 0x5a6268); } } }
  // Crowd barriers, for marches and races.
  fence(a, b, side = 0) { for (const sd of side ? [side] : [-1, 1]) for (const [u, v] of clear(this, a, b)) for (let s = u; s < v; s += 2.5) this.put('barrier', s, sd * (this.hw(s) + 0.4)); }
  // Bridge deck: thickness and parapet under the road.
  deck(a, b, o = {}) { this.both('plain', a, b, [[0.35, 0.0], [0.4, -1.5]], o.col || 0x6b6f73, { frame: o.frame, step: o.step || 3 }); this.strip('plain', a, b, 1, [[-this.hw(a) * 2 - 0.4, -1.5], [0.4, -1.5]], 0x3c4044, { frame: o.frame, step: o.step || 3, flip: true }); if (o.piers) for (let s = a + 12; s < b - 5; s += o.piers) { const y = this.T.p[Math.floor(this.s0 + s)][1]; this.at(s, 0, 0).box('plain', 0, -(y + 9), 0, this.hw(s) * 1.5, y + 7.6, 2.4, 0x6f6a63); } }
  water(y, col, o = {}) { const g = new THREE.PlaneGeometry(1600, 1600, 1, 1).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, waterMaterial({ color: col, ...o })), c = this.T.at(this.s0 + this.len / 2, {}); m.position.set(c.p[0], y, c.p[2]); m.receiveShadow = true; m.name = 'water'; this.g.add(m); this.mirrorY = y; this.waterMesh = m; return m; }

  // A continuous street front of modelled houses. o.kinds: names from buildings.js
  street(a, b, side, off, o) {
    const r = this.r; let s = a, last = ''; const row = [];
    while (s < b) {
      let kind; do kind = r.pick(o.kinds); while (kind === last && o.kinds.length > 1); last = kind; const K = house(kind), w = K.width * r.range(0.93, 1.08); if (s + w > b + 6) break;
      const l = w / clamp(1 - side * this.T.k[clamp(Math.floor(this.s0 + s + w / 2), 0, this.T.len - 1)] * (this.hw(s) + off + 1), 0.6, 1.8); // metres of road the house takes up in a bend
      const m = this.mat(s + l / 2, side * (this.hw(s + l / 2) + off + K.depth / 2 + r() * (o.jit ?? 0.25)), o.y || 0, side > 0 ? -Math.PI / 2 : Math.PI / 2), h = { width: w, seed: r(), ...((o.xmas ?? trait(this.id).xmas) === false ? { xmas: false } : {}) }; this.houses.add(kind, m, h); row.push([kind, m.clone(), h, K]);
      if (!K.free) for (const q of [-0.28, 0.28]) this.glow(s + l * (0.5 + q), side * (this.hw(s + l / 2) + off - 1.2), 2.6 + (o.y || 0), 0xffb878, 1.5, 4.5); s += l + (o.gap || 0);
    }
    // The open sides of the row get a shallow front of their own, like a corner house
    if (row.length) for (const [q, sg] of [[row[0], side], [row.at(-1), -side]]) { const [kind, m, h, K] = q; this.houses.add(kind, m.multiply(new THREE.Matrix4().makeRotationY(sg * Math.PI / 2).setPosition(sg * (h.width / 2 - 0.45), 0, 0)).scale(V.set(1, 1, 0.12)), { ...h, width: K.depth }); }
  }
  // Adds light to the map of lamps: p from the road, k strength, r reach in metres.
  glow(s, x, y, col, k = 1, r = 7) { const e = this.mat(s, x, y).elements; this.lampList.push({ p: new THREE.Vector3(e[12], e[13], e[14]), color: new THREE.Color(col).multiplyScalar(k), r }); }
  // A star of this stretch: what lies within r metres of the spot stays sharp and gets the detail, the rest may go soft.
  star(s, x, y, r) { const e = this.mat(s, x, y).elements; this.stars.push({ s, p: new THREE.Vector3(e[12], e[13], e[14]), r }); return this; }
  prop(name, m, o) { this.props.add(name, m, o); return this; }
  put(name, s, x, y = 0, ry = 0, o) { return this.prop(name, this.mat(s, x, y, ry), o); }
  land(name, m, ...a) { const g = landmark(name, ...a), h = new THREE.Group(); h.matrixAutoUpdate = false; h.matrix.copy(m); h.add(g); this.g.add(h); this.landmarks.push(g); return g; }
  lamps(a, b, gap = 28, o = {}) { let k = 0; for (let s = a; s < b; s += gap, k++) { const sd = o.side || (k % 2 ? 1 : -1); if (o.skip && o.skip(s, sd)) continue; if (this.T.fl[clamp(Math.floor(this.s0 + s), 0, this.T.len - 1)] & F.GAP) continue; this.at(s, sd * (this.hw(s) + (o.off ?? 1.6)), 0); (o.make || P.lamp)(this.b, -sd, o.h); } }
  // Warm circle of light that a street lamp or a sign throws on the ground.
  pool(s, x, r = 7.5, col = 0xffa050) { this.glow(s, x, 4.5, col, 1.6, r); }
  trees(a, b, gap, off, o = {}) { for (const sd of o.side ? [o.side] : [-1, 1]) for (let s = a + this.r() * gap; s < b; s += gap * this.r.range(0.75, 1.3)) { this.at(s, sd * (this.hw(s) + off + this.r() * (o.spread || 1)), 0); (o.fir && this.r() < o.fir) ? P.fir(this.b, this.r.range(4, 9), o.lights !== false, this.r) : P.bare(this.b, this.r.range(8, 11.5), this.r, o); } }
  people(a, b, side, off, depth, per, o = {}) {
    const r = this.r, coats = o.coats || [0x2a3550, 0x7a2a2a, 0x3a4a3a, 0x8a6a3a, 0x222428, 0x5a3a6a, 0xb8b2a4, 0x2a6a7a, 0xa8421e], hats = o.hats || [0xc8322a, 0xf0ece0, 0x2f5a8a, 0x222222, 0xe0a030, 0x4a8a5a], n = Math.round((b - a) * per * Q.crowd);
    for (let i = 0; i < n; i++) { const s = a + ((i + r()) / n) * (b - a), row = r() * r() * depth, x = side * (this.hw(s) + off + row), m = this.mat(s, x, o.y || 0, (side > 0 ? -1 : 1) * Math.PI / 2 + (r() < (o.turn || 0) ? Math.PI : 0) + r.range(-1, 1) * (o.turn ? 1.1 : 0.4)); if (this.T.fl[Math.floor(this.s0 + s)] & F.GAP) continue; const sc = r.range(0.88, 1.1); m.scale(V.set(sc, sc, sc)); const c = o.pair ? r.pick(o.pair) : [r.pick(coats), r.pick(hats)]; const sg = o.signs && r() < o.signs, kind = !sg && o.mix && r.pick(o.mix); this.crowd.add(m, c[0], c[1], o.amp ?? 1, sg ? (o.sign0 || 0) + r.int(0, (o.nSigns || 8) - 1) : -1, { ...(kind ? { kind } : {}), summer: o.summer }); if (o.lightsP && r() < o.lightsP) { this.b.at(m); this.b.light(0.25, 1.5, 0.35, 0.34, o.lightCol || 0xffc070, 1.5, r()); } }
  }
  sign(tex, w, h, s, x, y, ry = 0, o = {}) { const m = sign(tex, w, h, o); this.obj(m, s, x, y, ry); return m; }
  // Overhead gantry across the road.
  arch(s, lines, o = {}) { const w = this.hw(s) + 0.9, h = o.h || 7; const bt = this.at(s, 0, 0); for (const x of [-w, w]) { bt.box(o.mat || 'plain', x, 0, 0, 0.9, h + 2, 0.9, o.col || 0xb8322a); bt.box('snow', x, h + 2, 0, 1, 0.2, 1); } bt.box(o.mat || 'plain', 0, h, 0, w * 2, 2.1, 0.7, o.col || 0xb8322a); bt.box('snow', 0, h + 2.1, 0, w * 2, 0.22, 0.85); bt.string([-w, h - 0.05, 0.4], [w, h - 0.05, 0.4], 34, 0, P.FAIRY, 0.24, 1.7); const t = TX.textTexture(lines, { w: 1024, h: 128, bg: o.bg, fg: o.fg || '#fff' }); const m = this.sign(t, w * 1.86, 1.8, s, 0, h + 1.05, 0, { glow: o.glow || 1.1 }); m.position.addScaledVector(V.set(0, 0, 1).applyQuaternion(m.quaternion), 0.4); return m; }
}

// The far side of a leap: a chequered edge with lights, to aim for in the air. 
function targets(c) {
  for (const g of c.T.gaps) {
    const s = g.s1 - c.s0; if (s < 0 || s > c.len) continue; if (g.dip) { runway(c, s); continue; } const b = c.at(s - 0.3, 0, 0), w = c.hw(s) + 0.4, n = 16, k = (w * 2) / n;
    if (!trait(c.id).model) b.box('plain', 0, -7, 0, w * 2, 5.5, 0.3, 0x15171d); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) b.box('gloss', -w + (i + 0.5) * k, -1.6 + j * 0.8, 0, k, 0.8, 0.35, (i + j) % 2 ? 0xf6f2e8 : 0x15171d);
    for (let i = 0; i <= 20; i++) { const x = (i / 10 - 1) * w; b.light(x, -1.75, 0.4, 0.6, 0xffc060, 2.2, i / 20); } for (let r = 0; r < 3; r++) for (let i = -4; i <= 4; i++) b.light(i * 0.55, -2.8 - r * 1.3 - Math.abs(i) * 0.3, 0.4, 0.5, 0xff7a2a, 2.2, r / 3);
  }
}
// The great leaps come down on a runway: a thin edge of light, stripes behind it, lamps along both sides, and a boom of approach lights in front of it.
function runway(c, s) {
  const w = c.hw(s), warm = trait(c.id).rim ?? 0xffe0a8; let b = c.at(s, 0, 0); b.box('plain', 0, -0.5, 0.05, w * 2 + 0.8, 0.5, 0.5, 0x3a4048); b.box('glow', 0, -0.16, 0.32, w * 2 + 0.8, 0.14, 0.08, warm, 0, 2.2); for (let i = 0; i <= 24; i++) b.light((i / 12 - 1) * (w + 0.3), 0.05, 0.36, 0.45, warm, 2);
  b = c.at(s, 0, 0, 0, true); const y = c.T.p[Math.floor(c.s0 + s)][1] - 1; for (const x of [-0.7, 0.7]) b.box('metal', x, y, 15, 0.16, 0.16, 30, 0x3f8f84); for (let d = 4; d <= 30; d += 5.2) { const h = 1.6 + (30 - d) * 0.13; b.box('metal', 0, y, d, h * 2, 0.14, 0.2, 0x3f8f84); for (let k = -3; k <= 3; k++) b.light(k * h / 3, y + 0.25, d, 1, k ? warm : 0xffffff, 2.3, 1 - d / 34); }
  for (let d = 1; d < 60; d += 4) for (const e of [-1, 1]) c.at(s + d, e * (w + 0.1), 0.3).light(0, 0, 0, 0.55, warm, 2, d / 30 % 1); if (trait(c.id).rainbow) return; // the rainbow is bright enough
  const on = (d, x) => { const o = c.T.at(c.s0 + s + d, {}), v = (a, k = 1) => new THREE.Vector3(...a).multiplyScalar(k); return c.b.at(new THREE.Matrix4().makeBasis(v(o.r), v(o.u), v(o.t, -1)).setPosition(v(o.p).addScaledVector(v(o.r), x).addScaledVector(v(o.u), 0.03))); }; // flat on the sloping road
  for (let i = 0; i < 12; i++) on(7, (i < 6 ? i - 6.4 : i - 4.6) * (w - 0.6) / 6.6).box('glow', 0, 0, 0, (w - 0.6) / 11, 0.015, 9, 0xf4f0e4, 0, 0.55);
  for (let k = 0; k < 4; k++) for (const e of [-1, 1]) on(18 + k * 8, e * 1.15).box('glow', 0, 0, 0, 0.42, 0.015, 3.2, warm, e * 0.7, 0.9);
}
function buildRoad(c, o) {
  const near = (k) => { const n = T.sections[c.i + k], r = n && CITY.SCENES[n.id].road; return r && k < 0 && r.end ? { ...r, ...r.end } : r || undefined; };
  const NO = F.GAP | F.ICE; // the lake is its own surface
  const T = c.T, N = 6, STEP = 24, parts = [], pos = [], nor = [], rd = [], uv = [], bx = [], idx = [], S = c.sec, W = {}; let prev = -1;
  for (let s = S.s0; s <= S.s1; s++) {
    const si = Math.min(s, T.len - 1); if (T.fl[si] & NO && T.fl[Math.max(0, si - 1)] & NO) { prev = -1; continue; }
    T.at(si, W); const row = pos.length / 3; let blue = 0; if (o.blue) { let a = 0; for (let d = -45; d <= 45; d += 15) a += T.k[clamp(Math.floor(s + d), 0, T.len - 1)] || 0; blue = clamp((a / 7) * 330, -5, 5); }
    for (let j = 0; j <= N; j++) { const e = (j / N) * 2 - 1, x = e * (W.hw + 0.25); pos.push(W.p[0] + W.r[0] * x, W.p[1] + W.r[1] * x, W.p[2] + W.r[2] * x); nor.push(...W.u); rd.push(x, s, e); uv.push(x / 4, (s - S.s0) / 4); if (o.blue) bx.push(blue); }
    if (prev >= 0 && (!parts.length || s - parts.at(-1).s >= STEP)) parts.push({ s, at: idx.length, x: W.p[0], y: W.p[1], z: W.p[2], r: STEP + W.hw + 6 });
    if (prev >= 0) for (let j = 0; j < N; j++) { const a = prev + j, b = row + j; idx.push(a, a + 1, b + 1, a, b + 1, b); }
    prev = T.fl[si] & NO ? -1 : row;
  }
  const g = buffers({ position: pos, normal: nor, rd, uv }, idx); if (o.blue) g.setAttribute('bx', new THREE.Float32BufferAttribute(bx, 1));
  const m = new THREE.Mesh(g, roadMaterial({ ...o, ends: [S.s0, S.s1], from: near(-1), to: near(1) })); m.receiveShadow = true; m.name = 'road'; if (o.rainbow) m.renderOrder = -1; m.material.side = THREE.DoubleSide; c.g.add(m); c.road = m; m.userData.parts = parts; m.userData.n = idx.length;
}

export class World {
  constructor(course, scene) { this.course = course; this.T = course.track; this.scene = scene; this.sec = []; this.cur = this.near = -1; this.on = []; }
  build(i) {
    const c = new Ctx(this.T, i, this.course), sc = CITY.SCENES[c.id];
    sc.build(c); sights(c); dress(c); targets(c); buildRoad(c, sc.road); this.furniture(c); for (const h of c.houses.list) h.worth = worth(c.stars, h.p.x, h.p.y + 8, h.p.z); for (const q of c.crowd.p) q.worth = Math.min(1, worth(c.stars, q.x, q.y, q.z)); c.b.build(c.g); c.houses.build(c.g); c.props.build(c.g); c.crowd.build(c.g, c.signAtlas); for (const l of c.props.lamps) { const m = Math.max(l.color.r, 0.01); c.lampList.push({ p: l.p, color: l.color.clone().multiplyScalar(Math.min(1, 1.15 / m)), r: 3.5 + l.size * 1.8 }); } c.lampMap = lampMap(c.lampList); c.g.visible = false; this.scene.add(c.g); towers(c); this.sec[i] = c; this.cut(this.sec[i - 1], c); this.cut(c, this.sec[i + 1]);
  }
  furniture(c) { // boost pads and ramps that belong to the road surface
    const T = this.T, W = {}; const padM = this.padM || (this.padM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uTime: U.time }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uTime; void main(){ float y=v.y*2.6-uTime*2.4+abs(v.x-.5)*1.5; float c=smoothstep(.42,.5,fract(y))*smoothstep(1.,.9,fract(y)); float e=smoothstep(.0,.05,v.x)*smoothstep(1.,.95,v.x)*smoothstep(0.,.06,v.y)*smoothstep(1.,.94,v.y); float b=1.-smoothstep(.0,.05,min(v.x,1.-v.x)); vec3 col=mix(vec3(1.,.36,.03),vec3(1.,.85,.25),c); gl_FragColor=vec4(col*(.3+c*1.7+b*1.1),(.5+c*.5)*max(e,b*.9)); }' }));
    let roofs = 0; for (const e of this.course.ents) {
      if (e.s < c.sec.s0 || e.s >= c.sec.s1) continue; if (e.type === 'deck') drawRoof(c, e, roofs++);
      if (e.type === 'pad') { const n = 8, p = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { T.at(e.s + (i / n) * e.l, W); for (const sx of [-0.5, 0.5]) { const x = e.x + sx * e.w; for (let k = 0; k < 3; k++) p.push(W.p[k] + W.r[k] * x + W.u[k] * 0.04); uv.push(sx + 0.5, i / n); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } } const m = new THREE.Mesh(buffers({ position: p, uv }, ix), padM); m.renderOrder = 2; c.g.add(m); }
      if (e.type === 'kicker') {
        const n = 10, sk = e.skin, mat = sk === 'snow' ? 'snow' : 'plain', bt = c.b, col = sk === 'truck' ? 0xff5aa8 : sk === 'stage' ? 0x2a2a30 : sk === 'club' ? 0x0a4ab8 : sk === 'container' ? 0x8a9298 : sk === 'stall' ? 0x9a6a40 : 0xffffff; const s = e.s - c.s0;
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, h = (t) => lift(e, t), y0 = h(t0), y1 = h(t1), l = e.l / n; c.at(s + (i + 0.5) * l, e.x, 0); const a = Math.atan2(y1 - y0, l); bt.box(mat, 0, (y0 + y1) / 2 - 0.12, 0, e.w, 0.14, l / Math.cos(a) + 0.06, i % 2 && sk !== 'snow' ? (sk === 'truck' ? 0xffd21a : sk === 'club' ? 0xf4f7fa : sk === 'container' ? 0xe0a020 : sk === 'stall' ? 0x7a5030 : 0x44444c) : col, 0, 1, a); bt.box(mat, 0, -0.3, 0, e.w - 0.1, (y0 + y1) / 2 + 0.2, l + 0.02, sk === 'snow' ? 0xe6eefb : sk === 'truck' ? 0x7a2a90 : sk === 'club' ? 0x0a2a6a : sk === 'stall' ? 0x4a2e1c : 0x1c1c20); }
        if (e.flat) continue; c.at(s + e.l, e.x, 0); for (let k = 0; k <= 10; k++) bt.light((k / 10 - 0.5) * e.w, e.h + 0.12, 0.05, 0.4, sk === 'truck' ? [0xff4aa0, 0xffe04a, 0x40d0ff][k % 3] : 0xffa040, 2, k / 10); for (const x of [-e.w / 2, e.w / 2]) { bt.box('plain', x, 0, 0, 0.14, e.h + 1.6, 0.14, 0x222222); bt.box('glow', x + (x < 0 ? -0.35 : 0.35), e.h + 1.15, 0, 0.42, 0.26, 0.04, 0xff7a20, 0, 1.8); }
      }
    }
  }
  // The water of a month keeps to its side of the border, unless the next one has none and lies higher (allWater).
  cut(a, b) {
    if (!a || !b) return; const o = this.T.at(b.s0, {}), h = Math.hypot(o.t[0], o.t[2]) || 1, x = o.t[0] / h, z = o.t[2] / h;
    if (!a.allWater) a.waterMesh?.material.userData.u?.uCutB.value.set(o.p[0], o.p[2], x, z); b.waterMesh?.material.userData.u?.uCutA.value.set(o.p[0], o.p[2], -x, -z);
  }
  // Shows the month at s and, near its borders, the neighbour as well.
  show(s) {
    const T = this.T, i = T.sectionAt(s), S = T.sections[i], k = S.s1 - s < (this.sec[i]?.ahead ?? AHEAD) ? i + 1 : s - S.s0 < BEHIND ? i - 1 : -1, near = this.sec[k] ? k : -1; if (i === this.cur && near === this.near) return;
    this.cur = i; this.near = near; this.on = [i, near].filter((q) => this.sec[q]); this.sec.forEach((c, q) => { if (c) c.g.visible = this.on.includes(q); }); useLamps(this.sec[i]?.lampMap, this.sec[near]?.lampMap);
  }
  // The neighbour starts with its first houses and opens up while the player comes closer, so that nothing pops up at the border.
  lod(p, cam, s) {
    cam.getWorldDirection(V); const D = V.clone(), A = this.sec[this.cur]?.ahead ?? AHEAD;
    for (const i of this.on) { const c = this.sec[i], reach = i === this.cur ? c.reach ?? Infinity : i < this.cur ? 500 : A + 60 + (A - c.s0 + s) * 2.6; c.crowd.lod(cam); stretch(c.road, cam); c.houses.lod(cam, reach); for (const f of c.fields) f.lod(cam); c.props.lod(p, cam); c.cells ??= cellsIn(c.g); for (const q of c.cells) { const d = W.copy(q.geometry.boundingSphere.center).distanceTo(p) - q.geometry.boundingSphere.radius, l = q.userData.lod; q.visible = d < reach; if (l) q.geometry = l[d > 26 ? 1 : 0]; } }
  }
  // Height of the mirror, what it must not show, and its strength. It fades where only one of two neighbours has one.
  mirror(s) {
    const [c, n] = this.on.map((i) => this.sec[i]), has = (q) => q && !q.mirrorOff && q.mirrorY !== null, hide = this.on.flatMap((i) => [this.sec[i].waterMesh, this.sec[i].road, ...this.sec[i].unmirrored]); const small = (q) => (q.small ??= q.g.children.filter((o) => o.name === 'crowd' || o.name.includes('.'))); if (c.mirrorBare) hide.push(...small(c)); if (n && c.mirrorAlone) hide.push(n.g); else if (n) hide.push(...small(n));
    const left = c.s0 + c.len - s, next = n && n.i > c.i; if (has(c)) return [c.mirrorY, hide, next && !has(n) && !n.mirrorOff ? smooth(left / 90) : 1]; return next && has(n) && left < 150 ? [n.mirrorY, hide, smooth((150 - left) / 60)] : [null, hide, 0];
  }
  update(t, dt, s) { for (const i of this.on) { const c = this.sec[i]; c.sky = this.sky; for (const f of c.anims) f(t, dt, s - c.s0); } }
}
// Only the piece of the road between the first and the last bit in view is drawn.
const PM = new THREE.Matrix4(), FR = new THREE.Frustum(), BALL = new THREE.Sphere();
function stretch(m, cam) {
  FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, PM.copy(cam.matrixWorld).invert())); const l = m.userData.parts; let a = -1, b = -1; for (let i = 0; i < l.length; i++) { const q = l[i]; BALL.center.set(q.x, q.y, q.z); BALL.radius = q.r; if (FR.intersectsSphere(BALL)) { if (a < 0) a = i; b = i; } }
  m.visible = a >= 0; if (a >= 0) { const u = l[a].at; m.geometry.setDrawRange(u, (l[b + 1]?.at ?? m.userData.n) - u); }
}
const cellsIn = (g) => { const l = []; g.traverse((o) => { if (!o.userData.cell) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); l.push(o); }); return l; };
