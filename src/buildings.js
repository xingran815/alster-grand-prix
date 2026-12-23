// Hamburg houses and landmarks. Geometry is grown here from a small facade kit; surfaces, rooms behind the glass,
// signs and stucco come from the atlases in assets/buildings (see tools/art/buildings).
// Local convention: +x right, +y up, the front looks towards +z, origin on the ground in the middle of the footprint.
import * as THREE from '../vendor/three.module.min.js';
import { M as GM, U as GU, Q } from './gfx.js';
import { rng, TAU, clamp, lerp } from './util.js';

// ---- Surfaces ---------------------------------------------------------------
const STUCCO = 0, BRICK = 1, CLINKER = 2, ASHLAR = 3, TUFF = 4, SLATE = 5, CLAY = 6, COPPER = 7, PAINT = 8, CONC = 9, SNOW = 10, WOOD = 11, OLD = 12, ZIG = 13, RUST = 14, GLAZE = 15;
const WIN = 32, SHOP = 33, ORN = 34, SIGN = 35, GLOW = 36, CLOTH = 37, METAL = 38, IRON = 40;
const SIZE = [3, 1.9, 2.2, 3.8, 4, 3, 3, 3, 1.5, 3, 2, 2, 2.4, 2.2, 2.4, 1.2];
// Colour slots: 0 as given, 1 wall colour of the house, 2 lighter trim, 3 accent. Groups can be switched off per house.
const WALL = 1, TRIM = 2, ACC = 3, G_AWN = 1 << 3, G_XMAS = 2 << 3, G_BLADE = 3 << 3, G_SNOW = 4 << 3, G_BALC = 5 << 3;
// Pieces of the relief atlas: [x, y, w, h] in pixels of 2048, y from the top.
const orn = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048];
const FR = [0, 1, 2, 3, 4, 5].map((i) => orn(0, i * 128 + 1.5, 2048, 125)); const [EGG, SCROLL, FESTOON, GUILL, CORBEL, LAUREL] = FR;
const RAIL = [0, 1, 2, 3].map((i) => orn(i * 512, 769, 512, 253)).concat([orn(0, 1025, 512, 254), orn(512, 1025, 512, 254), orn(1024, 1025, 512, 254), orn(1536, 1025, 512, 254)]);
const CARTOUCHE = orn(1, 1281, 510, 510), SHELL = orn(514, 1282, 508, 508), ARAB = orn(1026, 1282, 508, 508), SWAG = orn(1537, 1281, 510, 510);
const CORINTH = orn(1, 1793, 254, 254), IONIC = orn(257, 1793, 254, 254), KEY = orn(513, 1793, 254, 254), CONSOLE = orn(769, 1793, 254, 254), ROSE = orn(1026, 1794, 252, 252), LION = orn(1282, 1794, 252, 252), QUATRE = orn(1538, 1794, 252, 252), COFFER = orn(1794, 1794, 252, 252);
const CLOCK_W = orn(1026, 1794, 252, 252), CLOCK_B = orn(1282, 1794, 252, 252), CLOCK_R = orn(1538, 1794, 252, 252), POSTERS = [orn(1794, 1794, 252, 252), orn(513, 1921, 126, 126), orn(641, 1921, 126, 126), orn(769, 1921, 126, 126), orn(897, 1921, 126, 126)];

// ---- Geometry kit -----------------------------------------------------------
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export class Geo {
  constructor(lod = 0) { this.lod = lod; this.P = []; this.N = []; this.T = []; this.A = []; this.C = []; this.I = []; this.lights = []; this.o = [0, 0, 0, 1, 0]; this.nid = 1; this.r = rng(77); this.mat(STUCCO); }
  mat(m, col = 0xffffff, slot = 0, a = 255) { this.m = m; this.c = [...hex(col), a]; this.s = slot; return this; }
  // Runs fn in a frame moved to (x, y, z) and turned by ry about the vertical.
  at(x, y, z, ry, fn) { const o = this.o, c = Math.cos(ry), s = Math.sin(ry); this.o = [o[0] + x * o[3] + z * o[4], o[1] + y, o[2] - x * o[4] + z * o[3], o[3] * c - o[4] * s, o[4] * c + o[3] * s]; fn(this); this.o = o; return this; }
  v(p, n, u, v) {
    const o = this.o; this.P.push(o[0] + p[0] * o[3] + p[2] * o[4], o[1] + p[1], o[2] - p[0] * o[4] + p[2] * o[3]); this.N.push(n[0] * o[3] + n[2] * o[4], n[1], -n[0] * o[4] + n[2] * o[3]);
    this.T.push(u, v); this.A.push(this.m, 255, this.id ?? 0, this.s); this.C.push(...this.c); return this.P.length / 3 - 1;
  }
  // Flat polygon, counter-clockwise from outside. Texture runs in metres unless uv is given.
  poly(p, uv) {
    let nx = 0, ny = 0, nz = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return this; const n = [nx / l, ny / l, nz / l]; let t = Math.abs(n[1]) > 0.95 ? [1, 0, 0] : [n[2], 0, -n[0]]; const tl = Math.hypot(...t) || 1; t = t.map((q) => q / tl); const b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    const k = p.map((q, i) => this.v(q, n, uv ? uv[i][0] : q[0] * t[0] + q[1] * t[1] + q[2] * t[2], uv ? uv[i][1] : q[0] * b[0] + q[1] * b[1] + q[2] * b[2])); for (let i = 1; i + 1 < k.length; i++) this.I.push(k[0], k[i], k[i + 1]); return this;
  }
  // Rectangle in the facade plane, optionally with a piece of an atlas (r = [u0, v0, u1, v1], repeated n times in x).
  rect(x0, y0, x1, y1, z, r) { return this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], r && [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]); }
  box(x0, y0, z0, x1, y1, z1, skip = '') {
    const f = (k, ...p) => { if (!skip.includes(k)) this.poly(p); };
    f('F', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); f('B', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); f('R', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); f('L', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    f('T', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); f('D', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return this;
  }
  // Strip of a frieze on a plane; one tile of the atlas row is `per` metres long.
  frieze(row, x0, x1, y0, y1, z, per = 12, o = 0) { const u0 = o, u1 = o + (x1 - x0) / per; return this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[u0, row[1]], [u1, row[1]], [u1, row[3]], [u0, row[3]]]); }
  // Wall with rectangular or arched openings.
  wall(x0, x1, y0, y1, holes = [], z = 0) {
    if (this.lod || !holes.length) { return this.rect(x0, y0, x1, y1, z); }
    const cut = (a, b, l) => [...new Set([a, b, ...l.filter((q) => q > a + 1e-4 && q < b - 1e-4)].map((q) => +q.toFixed(4)))].sort((p, q) => p - q); const X = cut(x0, x1, holes.flatMap((h) => [h.x - h.w / 2, h.x + h.w / 2])), Y = cut(y0, y1, holes.flatMap((h) => [h.y, h.y + h.h]));
    for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i + 1 < X.length; i++) { const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2; if (!holes.some((h) => Math.abs(cx - h.x) < h.w / 2 && cy > h.y && cy < h.y + h.h)) this.rect(X[i], Y[j], X[i + 1], Y[j + 1], z); }
    for (const h of holes) if (h.arch) { const c = arcPts(h, 10), t = h.y + h.h; for (let i = 0; i + 1 < c.length; i++) this.poly([[c[i + 1][0], c[i + 1][1], z], [c[i][0], c[i][1], z], [c[i][0], t, z], [c[i + 1][0], t, z]]); } return this;
  }
  // The thickness of the wall seen inside an opening.
  reveal(h, z, d) {
    if (this.lod) return this; const x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, y0 = h.y, y1 = h.arch ? h.y + h.h - rise(h) : h.y + h.h, z1 = z - d;
    this.poly([[x0, y0, z], [x0, y0, z1], [x0, y1, z1], [x0, y1, z]]); this.poly([[x1, y0, z1], [x1, y0, z], [x1, y1, z], [x1, y1, z1]]); this.poly([[x0, y0, z], [x1, y0, z], [x1, y0, z1], [x0, y0, z1]]);
    if (h.arch) { const c = arcPts(h, 10); for (let i = 0; i + 1 < c.length; i++) this.poly([[c[i][0], c[i][1], z], [c[i + 1][0], c[i + 1][1], z], [c[i + 1][0], c[i + 1][1], z1], [c[i][0], c[i][1], z1]].reverse()); } else this.poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z], [x0, y1, z]]); return this;
  }
  // Profile [[out, up], ...] pulled along x and returned at the ends to the wall.
  mould(prof, x0, x1, y, z = 0, ends = 'LR') {
    if (this.lod > 1) { const o = Math.max(...prof.map((p) => p[0])), a = Math.min(...prof.map((p) => p[1])), b = Math.max(...prof.map((p) => p[1])); return this.box(x0 - (ends.includes('L') ? o : 0), y + a, z, x1 + (ends.includes('R') ? o : 0), y + b, z + o, 'B' + (ends.includes('L') ? '' : 'L') + (ends.includes('R') ? '' : 'R')); }
    const L = ends.includes('L') ? 1 : 0, R = ends.includes('R') ? 1 : 0;
    for (let i = 0; i + 1 < prof.length; i++) { const [a, u] = prof[i], [b, v] = prof[i + 1]; this.poly([[x0 - a * L, y + u, z + a], [x1 + a * R, y + u, z + a], [x1 + b * R, y + v, z + b], [x0 - b * L, y + v, z + b]]); if (R) this.poly([[x1 + a, y + u, z + a], [x1 + a, y + u, z], [x1 + b, y + v, z], [x1 + b, y + v, z + b]]); if (L) this.poly([[x0 - a, y + u, z], [x0 - a, y + u, z + a], [x0 - b, y + v, z + b], [x0 - b, y + v, z]]); }
    return this;
  }
  // Snow lying on a ledge, rounded and uneven.
  snow(x0, x1, z0, z1, y, h = 0.1) {
    if (this.lod > 1 || x1 - x0 < 0.05) return this; const m = [this.m, this.c, this.s]; this.mat(SNOW, 0xffffff, G_SNOW); const n = this.lod ? 1 : clamp(Math.round((x1 - x0) / 0.8), 1, 14), H = []; for (let i = 0; i <= n; i++) H.push(h * (0.75 + this.r() * 0.5) * (i === 0 || i === n ? 0.6 : 1));
    const pr = this.lod ? [[1, 0], [0.9, 1], [0, 1]] : [[1, 0], [1.02, 0.45], [0.86, 0.9], [0.5, 1], [0, 1]], d = z1 - z0;
    for (let i = 0; i < n; i++) for (let k = 0; k + 1 < pr.length; k++) { const xa = lerp(x0, x1, i / n), xb = lerp(x0, x1, (i + 1) / n), [q0, t0] = pr[k], [q1, t1] = pr[k + 1]; const nn = (q, t) => { const a = lerp(0.25, 1.45, t); return [0, Math.sin(a), Math.cos(a)]; }; const A = [xa, y + H[i] * t0, z0 + d * q0], B = [xb, y + H[i + 1] * t0, z0 + d * q0], C = [xb, y + H[i + 1] * t1, z0 + d * q1], D = [xa, y + H[i] * t1, z0 + d * q1]; const a = this.v(A, nn(q0, t0), A[0], A[1] - A[2]), b = this.v(B, nn(q0, t0), B[0], B[1] - B[2]), c = this.v(C, nn(q1, t1), C[0], C[1] - C[2]), e = this.v(D, nn(q1, t1), D[0], D[1] - D[2]); this.I.push(a, b, c, a, c, e); }
    if (!this.lod) { this.poly([[x1, y, z1], [x1, y, z0], [x1, y + H[n], z0], [x1, y + H[n], lerp(z0, z1, 0.86)]]); this.poly([[x0, y, z0], [x0, y, z1], [x0, y + H[0], lerp(z0, z1, 0.86)], [x0, y + H[0], z0]]); } [this.m, this.c, this.s] = m; return this;
  }
  // Turned or many-sided body: prof = [[radius, height], ...] from bottom to top. smooth = round, else flat faces.
  lathe(x, y, z, prof, n = 12, smooth = true, rot = 0, a0 = 0, a1 = TAU) {
    if (this.lod && smooth) n = Math.max(6, n >> this.lod); const full = a1 - a0 > TAU - 0.01;
    for (let i = 0; i < n; i++) { const A = a0 + (a1 - a0) * i / n + rot, B = a0 + (a1 - a0) * (i + 1) / n + rot, sa = Math.sin(A), ca = Math.cos(A), sb = Math.sin(B), cb = Math.cos(B);
      for (let k = 0; k + 1 < prof.length; k++) { const [r0, h0] = prof[k], [r1, h1] = prof[k + 1]; const p = [[x + sa * r0, y + h0, z + ca * r0], [x + sb * r0, y + h0, z + cb * r0], [x + sb * r1, y + h1, z + cb * r1], [x + sa * r1, y + h1, z + ca * r1]];
        if (!smooth) { this.poly(r1 < 1e-3 ? p.slice(0, 3) : r0 < 1e-3 ? [p[0], p[2], p[3]] : p); continue; }
        const nr = (q) => { const s0 = q > 0 ? sl(prof, q - 1) : null, s1 = q < prof.length - 1 ? sl(prof, q) : null; if (!s0 || !s1) return s0 || s1; if (s0[0] * s1[0] + s0[1] * s1[1] < 0.6) return q === k ? s1 : s0; const e = [s0[0] + s1[0], s0[1] + s1[1]], l = Math.hypot(...e); return [e[0] / l, e[1] / l]; };
        const n0 = nr(k), n1 = nr(k + 1), R = Math.max(r0, r1, 0.2), u0 = A * R, u1 = B * R; const v = [this.v(p[0], [sa * n0[0], n0[1], ca * n0[0]], u0, h0), this.v(p[1], [sb * n0[0], n0[1], cb * n0[0]], u1, h0), this.v(p[2], [sb * n1[0], n1[1], cb * n1[0]], u1, h1), this.v(p[3], [sa * n1[0], n1[1], ca * n1[0]], u0, h1)]; if (r0 > 1e-3) this.I.push(v[0], v[1], v[2]); if (r1 > 1e-3) this.I.push(v[0], v[2], v[3]); } } return this;
  }
  cyl(x, y, z, r, h, n = 8, r1 = r) { return this.lathe(x, y, z, [[r, 0], [r1, h]], n); }
  // Bar between two points.
  bar(a, b, w = 0.05, n = 4) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, k = d.map((q) => q / l), up = Math.abs(k[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let s = [k[1] * up[2] - k[2] * up[1], k[2] * up[0] - k[0] * up[2], k[0] * up[1] - k[1] * up[0]]; const sl2 = Math.hypot(...s); s = s.map((q) => q / sl2); const t = [s[1] * k[2] - s[2] * k[1], s[2] * k[0] - s[0] * k[2], s[0] * k[1] - s[1] * k[0]]; const c = (i, p) => { const e = (i / n) * TAU + Math.PI / 4, q = Math.cos(e) * w * 0.7, u = Math.sin(e) * w * 0.7; return [p[0] + s[0] * q + t[0] * u, p[1] + s[1] * q + t[1] * u, p[2] + s[2] * q + t[2] * u]; }; for (let i = 0; i < n; i++) this.poly([c(i, a), c(i, b), c(i + 1, b), c(i + 1, a)]); return this; }
  light(x, y, z, size = 0.2, col = 0xffc878, k = 1.5, tw = -1) { const o = this.o; this.lights.push([o[0] + x * o[3] + z * o[4], o[1] + y, o[2] - x * o[4] + z * o[3], size, col, k, tw, this.s >> 3]); return this; }
  // Row of fairy lights: small lamps plus a glow sprite each.
  bulbs(a, b, n, sag = 0, col = 0xffc070) { const m = [this.m, this.c, this.s]; this.mat(GLOW, col, G_XMAS); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), z = lerp(a[2], b[2], t); if (!this.lod) { const r = 0.022; this.poly([[x - r, y, z], [x, y - r, z + r], [x, y + r, z + r]]); this.poly([[x, y - r, z + r], [x + r, y, z], [x, y + r, z + r]]); } if (!(i % 2) || n < 8) this.light(x, y, z + 0.02, 0.16, col, 1.1, this.r()); } [this.m, this.c, this.s] = m; return this; }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.P.length / 3, N = new Int8Array(n * 4), T = new Uint16Array(n * 2), hf = THREE.DataUtils.toHalfFloat; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) N[i * 4 + c] = Math.round(this.N[i * 3 + c] * 127); T[i * 2] = hf(this.T[i * 2]); T[i * 2 + 1] = hf(this.T[i * 2 + 1]); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.Float16BufferAttribute(T, 2)); g.setAttribute('aM', new THREE.BufferAttribute(new Uint8Array(this.A), 4)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(this.C), 4, true)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1)); return g;
  }
}
const sl = (p, i) => { const dr = p[i + 1][0] - p[i][0], dh = p[i + 1][1] - p[i][1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; };
const rise = (h) => (h.arch === 'seg' ? h.w * 0.16 : h.w / 2);
function arcPts(h, n) { const r = rise(h), w = h.w / 2, R = (w * w + r * r) / (2 * r), cy = h.y + h.h - R, a = Math.asin(Math.min(1, w / R)), o = []; for (let i = 0; i <= n; i++) { const t = -a + (2 * a * i) / n; o.push([h.x - Math.sin(t) * R, cy + Math.cos(t) * R]); } return o; }

// ---- Facade parts -----------------------------------------------------------
// Bar patterns drawn on the glass: 0 cross with transom, 1 the same with small upper panes, 2 small panes, 3 single, 4 three wings, 5 curtain wall, 6 wide bars of the twenties, 7 shop
const PLAIN = 3; const FRAMES = [0xe9e6dd, 0x2b4a3a, 0x4a3222, 0x2a2f34, 0x5a2020, 0xffffff, 0xaab2b8];
// kind: 0 flat, 1 office, 2 stairs, 3 none lit
function glass(g, x, y, w, h, z, pat = 0, fr = 0, kind = 0, m = WIN, nx = 1, ny = 1) { g.id = g.nid = (g.nid * 7 + 13) % 251; g.m = m; g.c = [clamp(Math.round((w / nx) * 16), 1, 255), clamp(Math.round((h / ny) * 16), 1, 255), pat + kind * 16, fr]; const s = g.s; g.s = 0; g.poly([[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], [[0, 0], [nx, 0], [nx, ny], [0, ny]]); g.id = 0; g.s = s; }
// A complete window. o: { arch, d reveal, sur architrave width, sill, hood, pat, fr, kind, trim: [mat, col, slot] }
function win(g, h, o = {}) {
  const { x, y, w } = h, H = h.h, d = o.d ?? 0.2, z = o.z ?? 0, L = g.lod, trim = o.trim || [STUCCO, 0xffffff, TRIM], x0 = x - w / 2, x1 = x + w / 2, rs = h.arch ? rise(h) : 0, wm = [g.m, g.c, g.s];
  if (!L) { g.reveal(h, z, d); glass(g, x, y, w, H, z - d, o.pat ?? 0, o.fr ?? 0, o.kind ?? 0); if ((o.pat ?? 0) < 2) { const t = 0.05, a = z - d, b = a + 0.055, ty = y + H * 0.68; g.mat(PAINT, FRAMES[o.fr ?? 0], o.fr === 5 ? ACC : 0); g.box(x0, y, a, x0 + t, y + H - rs, b, 'BLTD'); g.box(x1 - t, y, a, x1, y + H - rs, b, 'BRTD'); g.box(x0 + t, y, a, x1 - t, y + 0.07, b, 'BLRD'); if (!h.arch) g.box(x0 + t, y + H - t, a, x1 - t, y + H, b, 'BLRT'); g.box(x0 + t, ty - 0.045, a, x1 - t, ty + 0.045, b + 0.03, 'BLR'); g.box(x - 0.045, y + 0.07, a, x + 0.045, ty - 0.045, b + 0.015, 'BTD'); g.box(x - 0.03, ty + 0.045, a, x + 0.03, y + H - (h.arch ? 0.05 : t), b, 'BTD'); } } else glass(g, x, y, w, H, z + 0.015, o.pat ?? 0, o.fr ?? 0, o.kind ?? 0);
  if (L > 1) { [g.m, g.c, g.s] = wm; return; }
  const s = o.sur ?? 0, t = o.surD ?? 0.07; g.mat(...trim);
  if (s) {
    if (h.arch && !L) { const c = arcPts(h, 10), cc = arcPts({ ...h, x, y: h.y, w: w + 2 * s, h: H + s, arch: h.arch }, 10); for (let i = 0; i + 1 < c.length; i++) { g.poly([[c[i][0], c[i][1], z + t], [cc[i][0], cc[i][1], z + t], [cc[i + 1][0], cc[i + 1][1], z + t], [c[i + 1][0], c[i + 1][1], z + t]]); g.poly([[cc[i][0], cc[i][1], z + t], [cc[i][0], cc[i][1], z], [cc[i + 1][0], cc[i + 1][1], z], [cc[i + 1][0], cc[i + 1][1], z + t]]); g.poly([[c[i][0], c[i][1], z], [c[i][0], c[i][1], z + t], [c[i + 1][0], c[i + 1][1], z + t], [c[i + 1][0], c[i + 1][1], z]]); } } else g.box(x0 - s, y + H, z, x1 + s, y + H + s, z + t, 'B');
    const ye = h.arch && !L ? y + H - rs + (h.arch === 'seg' ? 0.04 : 0) : y + H; g.box(x0 - s, y, z, x0, ye, z + t, 'BTD'); g.box(x1, y, z, x1 + s, ye, z + t, 'BTD'); if (!L && s > 0.12) { g.box(x0 - s, y, z + t, x0 - s + 0.05, ye, z + t + 0.035, 'BTD'); g.box(x1 + s - 0.05, y, z + t, x1 + s, ye, z + t + 0.035, 'BTD'); }
  }
  if (o.sill !== false) { const e = s + 0.06; g.box(x0 - e, y - 0.13, z - (L ? 0 : 0.02), x1 + e, y, z + 0.17, 'B'); if (!L && o.cons) for (const q of [x0 - s + 0.02, x1 + s - 0.18]) g.box(q, y - 0.36, z, q + 0.16, y - 0.13, z + 0.11, 'BT'); g.snow(x0 - e + 0.02, x1 + e - 0.02, z - (L ? 0 : d - 0.02), z + 0.16, y, 0.075); }
  const hood = o.hood, hy = y + H + s, hw = w / 2 + s + 0.12;
  if (hood && !L) {
    g.mat(...trim); const pr = [[0.02, 0], [0.07, 0.04], [0.07, 0.09], [0.16, 0.13], [0.24, 0.15], [0.26, 0.22], [0.0, 0.25]];
    if (hood === 'key') { g.m = ORN; g.rect(x - 0.2, hy - s - 0.12 - (h.arch ? 0 : 0.04), x + 0.2, hy + 0.3, z + t + 0.09, KEY); g.mat(...trim); g.box(x - 0.15, hy - s, z, x + 0.15, hy + 0.27, z + t + 0.085, 'BF'); }
    else {
      const fy = hy + (o.frz ?? 0.3); if (o.frz !== 0) { const mm = g.m; g.m = ORN; g.frieze(o.frow || SCROLL, x - hw + 0.1, x + hw - 0.1, hy + 0.02, fy, z + 0.05, 6, g.r()); g.m = mm; g.box(x - hw + 0.1, hy + 0.02, z, x + hw - 0.1, fy, z + 0.05, 'BFD'); for (const q of [-1, 1]) { g.box(x + q * hw - (q > 0 ? 0.17 : 0), hy - 0.16, z, x + q * hw + (q > 0 ? 0 : 0.17), fy, z + 0.17, 'BT'); g.m = ORN; g.rect(x + q * hw - (q > 0 ? 0.17 : 0), hy - 0.16, x + q * hw + (q > 0 ? 0 : 0.17), fy, z + 0.18, KEY); g.m = mm; } }
      g.mould(pr, x - hw, x + hw, fy, z); const ty = fy + 0.23;
      if (hood === 'tri') { const ph = hw * 0.42; g.poly([[x - hw, ty, z + 0.08], [x + hw, ty, z + 0.08], [x, ty + ph, z + 0.08]]); g.m = ORN; g.rect(x - 0.24, ty + 0.03, x + 0.24, ty + 0.03 + Math.min(0.48, ph * 0.8), z + 0.13, SWAG); g.mat(...trim); const e = hw + 0.26; for (const q of [-1, 1]) { const A = [x + q * e, ty], B = [x, ty + ph + 0.12]; for (const [z0, z1, a, b] of [[0.08, 0.2, 0, 0.1], [0.2, 0.28, 0.1, 0.19]]) { const p = [[A[0], A[1] + a, z + z0], [B[0], B[1] + a, z + z0], [B[0], B[1] + b, z + z1], [A[0], A[1] + b, z + z1]]; g.poly(q > 0 ? [p[1], p[0], p[3], p[2]] : p); } const tp = [[A[0], A[1] + 0.19, z + 0.28], [B[0], B[1] + 0.19, z + 0.28], [B[0], B[1] + 0.19, z], [A[0], A[1] + 0.19, z]]; g.mat(SNOW, 0xffffff); g.poly(q > 0 ? tp.slice().reverse() : tp); g.mat(...trim); } }
      else if (hood === 'seg') { const a = { x, y: ty, w: 2 * hw + 0.1, h: hw * 0.42 + 0.1, arch: 'seg' }, b = { x, y: ty, w: 2 * hw + 0.5, h: hw * 0.42 + 0.32, arch: 'seg' }, c = arcPts(a, 10), cc = arcPts(b, 10), base = c[0][1]; g.poly([[x - hw, ty - 0.02, z + 0.07], [x + hw, ty - 0.02, z + 0.07], ...c.map((p) => [p[0], p[1], z + 0.07])]); g.m = ORN; g.rect(x - 0.36, ty - 0.02, x + 0.36, ty + hw * 0.42 + 0.02, z + 0.12, SHELL); g.mat(...trim); for (let i = 0; i + 1 < c.length; i++) { g.poly([[c[i][0], c[i][1], z + 0.07], [c[i][0], c[i][1], z + 0.24], [c[i + 1][0], c[i + 1][1], z + 0.24], [c[i + 1][0], c[i + 1][1], z + 0.07]]); g.poly([[c[i][0], c[i][1], z + 0.24], [cc[i][0], cc[i][1], z + 0.28], [cc[i + 1][0], cc[i + 1][1], z + 0.28], [c[i + 1][0], c[i + 1][1], z + 0.24]]); g.mat(SNOW); g.poly([[cc[i][0], cc[i][1], z + 0.28], [cc[i][0], cc[i][1], z], [cc[i + 1][0], cc[i + 1][1], z], [cc[i + 1][0], cc[i + 1][1], z + 0.28]]); g.mat(...trim); } }
      else g.snow(x - hw - 0.2, x + hw + 0.2, z, z + 0.24, fy + 0.235, 0.09);
    }
  } else if (hood && hood !== 'key') { g.box(x - hw - 0.1, hy + 0.28, z, x + hw + 0.1, hy + 0.5, z + 0.24, 'B'); if (hood !== 'flat') g.poly([[x - hw, hy + 0.5, z + 0.2], [x + hw, hy + 0.5, z + 0.2], [x, hy + 0.5 + hw * 0.5, z + 0.2]]); g.snow(x - hw, x + hw, z, z + 0.22, hy + 0.5, 0.08); }
  [g.m, g.c, g.s] = wm;
}
// A storey: wall with a row of windows
function storey(g, x0, x1, y0, y1, xs, w, wy, wh, o) { const hs = xs.map((x) => ({ x, y: y0 + wy, w, h: wh, arch: o.arch })); g.wall(x0, x1, y0, y1, hs, o.z ?? 0); for (const h of hs) win(g, h, o); }
const CORN = [[0, 0], [0.08, 0.03], [0.08, 0.16], [0.16, 0.2], [0.24, 0.24], [0.62, 0.3], [0.64, 0.48], [0.72, 0.52], [0.80, 0.62], [0.82, 0.70], [0, 0.74]];
const BAND = [[0, 0], [0.05, 0.02], [0.06, 0.12], [0.13, 0.17], [0.15, 0.24], [0, 0.28]];
const LEDGE = [[0, 0], [0.04, 0.02], [0.16, 0.08], [0.18, 0.18], [0, 0.22]];
// Main cornice with consoles and dentils, gutter and snow
function cornice(g, x0, x1, y, o = {}) {
  const m = o.trim || [STUCCO, 0xffffff, TRIM], ends = o.ends ?? '', z = o.z ?? 0; g.mat(...m); if (g.lod > 1) { g.mould(CORN, x0, x1, y, z, ends); return; }
  if (!g.lod) { const st = o.step || 0.9, n = Math.max(1, Math.round((x1 - x0) / st)); for (let i = 0; i <= n; i++) { const x = lerp(x0 + 0.12, x1 - 0.12, i / n); g.box(x - 0.1, y - 0.28, z, x + 0.1, y + 0.27, z + 0.42, 'BT'); g.m = ORN; g.rect(x - 0.1, y - 0.28, x + 0.1, y + 0.2, z + 0.43, KEY); g.m = m[0]; } if (o.frieze !== false) { g.m = ORN; g.frieze(o.frow || EGG, x0, x1, y - 0.36, y, z + 0.03, 6.5); g.m = m[0]; } }
  g.mould(CORN, x0, x1, y, z, ends); g.mat(METAL, 0x5a6468); g.box(x0, y + 0.70, z + 0.74, x1, y + 0.84, z + 0.9, 'BD'); g.snow(x0, x1, z, z + 0.86, y + 0.76, 0.2);
  if (!g.lod) { g.mat(GLOW, 0xb8d4e8, G_SNOW, 6); for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.22 + g.r() * 0.9) { const l = 0.12 + g.r() * g.r() * 0.65; g.lathe(x, y + 0.7 - l, z + 0.9, [[0.001, 0], [0.022, l]], 3); } }
}
// Balcony on consoles: rail 0-3 iron, 4 stone balusters
function balcony(g, x, y, w, o = {}) {
  const d = o.d ?? 1.1, r = o.rail ?? 0, h = o.h ?? 0.95, z = o.z ?? 0, m = o.trim || [STUCCO, 0xffffff, TRIM], x0 = x - w / 2, x1 = x + w / 2, bal = o.group ? G_BALC : 0; if (g.lod > 1) return;
  g.mat(m[0], m[1], m[2] | bal); g.mould([[0, -0.2], [d - 0.12, -0.2], [d - 0.1, -0.12], [d, -0.1], [d, 0], [0, 0]], x0, x1, y, z, ''); g.poly([[x1, y - 0.2, z + d], [x1, y - 0.2, z], [x1, y, z], [x1, y, z + d]]); g.poly([[x0, y - 0.2, z], [x0, y - 0.2, z + d], [x0, y, z + d], [x0, y, z]]);
  if (!g.lod) for (const q of [x0 + 0.18, x1 - 0.42, ...(w > 3.4 ? [x - 0.12] : [])]) { g.poly([[q, y - 0.2, z], [q, y - 0.2, z + d - 0.2], [q, y - 0.42, z + d - 0.3], [q, y - 0.95, z]].reverse()); g.poly([[q + 0.24, y - 0.2, z], [q + 0.24, y - 0.2, z + d - 0.2], [q + 0.24, y - 0.42, z + d - 0.3], [q + 0.24, y - 0.95, z]]); g.m = ORN; g.poly([[q, y - 0.95, z], [q + 0.24, y - 0.95, z], [q + 0.24, y - 0.42, z + d - 0.3], [q, y - 0.42, z + d - 0.3]], [[KEY[0], KEY[1]], [KEY[2], KEY[1]], [KEY[2], KEY[3]], [KEY[0], KEY[3]]]); g.m = m[0]; }
  const im = r < 4 ? [IRON, o.ironCol ?? 0x23282c, bal] : [ORN, m[1], m[2] | bal], U = RAIL[r], per = r < 4 ? 1.9 : 1.7, zf = z + d - 0.05; const seg = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / per, u0 = U[0], k = (U[2] - U[0]); let t = 0; while (t < l - 1e-3) { const e = Math.min(l, t + 1), p = lerp2(a, b, t / l), q = lerp2(a, b, e / l); const uv = [[u0, U[1]], [u0 + k * (e - t), U[1]], [u0 + k * (e - t), U[3]], [u0, U[3]]]; g.poly([[p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]]], uv); g.poly([[q[0], y, q[1] - 0.012], [p[0], y, p[1] - 0.012], [p[0], y + h, p[1] - 0.012], [q[0], y + h, q[1] - 0.012]], [uv[1], uv[0], uv[3], uv[2]]); t = e; } };
  g.mat(...im); seg([x0 + 0.04, zf], [x1 - 0.04, zf]); seg([x1 - 0.04, zf], [x1 - 0.04, z]); seg([x0 + 0.04, z], [x0 + 0.04, zf]); g.mat(r < 4 ? METAL : m[0], r < 4 ? 0x23282c : m[1], r < 4 ? bal : m[2] | bal); const e = r < 4 ? 0.03 : 0.1; g.box(x0 - (r < 4 ? 0 : 0.04), y + h - 0.03, zf - e, x1 + (r < 4 ? 0 : 0.04), y + h + (r < 4 ? 0.02 : 0.09), zf + e, 'D');
  if (!bal) g.snow(x0 + 0.03, x1 - 0.03, zf - e, zf + e, y + h + (r < 4 ? 0.02 : 0.09), 0.06); 
  if (!g.lod && o.box !== false) { g.mat(ORN, 0x2a5a34, (bal ? bal : G_XMAS)); g.frieze(LAUREL, x0 + 0.05, x1 - 0.05, y + h - 0.26, y + h + 0.05, zf + 0.09, 3.2, g.r()); if (!bal) g.bulbs([x0, y + h - 0.06, zf + 0.13], [x1, y + h - 0.06, zf + 0.13], Math.round(w * 4.5), 0.0); }
}
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
// Flat pilaster with base, panel and capital
function pilaster(g, x, y0, y1, w, d, o = {}) { if (g.lod > 1) return; const m = o.trim || [STUCCO, 0xffffff, TRIM], z = o.z ?? 0; g.mat(...m); g.box(x - w / 2, y0, z, x + w / 2, y1, z + d, 'BTD'); if (g.lod) return; g.box(x - w / 2 - 0.05, y0, z, x + w / 2 + 0.05, y0 + 0.35, z + d + 0.05, 'BD'); g.m = ORN; const c = w * 1.25; g.rect(x - c * 0.62, y1 - c, x + c * 0.62, y1, z + d + 0.05, o.cap || CORINTH); if (o.panel) for (let y = y0 + 0.6; y + w * 1.6 < y1 - c; y += w * 1.7) g.rect(x - w * 0.42, y, x + w * 0.42, y + w * 1.6, z + d + 0.012, ARAB); g.m = m[0]; }
// Wooden house door with panels, glazed upper part and a light above
function door(g, x, y, w, h, z, col = 0x3a2a20, o = {}) {
  const x0 = x - w / 2, x1 = x + w / 2, dh = Math.min(h - 0.5, 2.5), s = o.slot ?? 0; if (h > 2.9) glass(g, x, y + dh + 0.08, w, h - dh - 0.08, z, 3, 2, 2); else g.mat(WOOD, col, s).rect(x0, y + dh, x1, y + h, z); if (g.lod) { g.mat(WOOD, col, s).rect(x0, y, x1, y + dh, z); return; }
  g.mat(WOOD, col, s); g.box(x0, y + dh, z, x1, y + dh + 0.1, z + 0.06, 'BLR'); const n = w > 1.25 ? 2 : 1, lw = w / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * lw, b = a + lw; g.rect(a, y, b, y + dh, z); for (const [p, q, r2, t] of [[a, a + 0.1, 0, dh], [b - 0.1, b, 0, dh], [a + 0.1, b - 0.1, 0, 0.22], [a + 0.1, b - 0.1, 0.95, 1.08], [a + 0.1, b - 0.1, dh - 0.1, dh]]) g.box(p, y + r2, z, q, y + t, z + 0.045, 'B'); glass(g, (a + b) / 2, y + 1.08, lw - 0.2, dh - 1.18, z + 0.012, 3, 2, 2); g.mat(WOOD, col, s); g.box(a + 0.18, y + 0.32, z, b - 0.18, y + 0.86, z + 0.03, 'B'); } g.mat(METAL, 0xc8a050); g.box(x + (n > 1 ? 0.04 : w / 2 - 0.12), y + 1.0, z + 0.045, x + (n > 1 ? 0.07 : w / 2 - 0.09), y + 1.35, z + 0.1);
}
// Shop floor: list of parts [type, width]; 'w' display window, 'd' shop door (set back), 'h' house door, 'p' pillar
function shopfront(g, x0, x1, H, parts, o = {}) {
  const W = x1 - x0, tot = parts.reduce((a, p) => a + (p[0] === 'p' ? p[1] : 0), 0), flex = parts.reduce((a, p) => a + (p[0] === 'p' ? 0 : p[1]), 0), k = (W - tot) / flex, pm = o.pier || [RUST, 0xffffff, WALL], L = g.lod, top = o.top ?? 3.25, base = 0.5; let x = x0; const wins = [];
  for (const [t, w0] of parts) {
    const w = t === 'p' ? w0 : w0 * k, a = x, b = x + w; x = b;
    if (t === 'p') { g.mat(...pm); g.box(a, 0, -0.4, b, top + 0.05, 0.12, 'BTD'); if (!L) { g.mat(ASHLAR, 0x8c8a86); g.box(a - 0.03, 0, -0.3, b + 0.03, 0.55, 0.16, 'BD'); g.mat(...(o.trim || [STUCCO, 0xffffff, TRIM])); g.mould(LEDGE, a, b, top - 0.2, 0.12); if (o.lampP) { g.mat(METAL, 0x1c2024); g.box((a + b) / 2 - 0.03, 2.55, 0.12, (a + b) / 2 + 0.03, 2.62, 0.42); g.mat(GLOW, 0xffc880, 0, 190); g.lathe((a + b) / 2, 2.2, 0.38, [[0.05, 0], [0.13, 0.08], [0.1, 0.36], [0.03, 0.4]], 6); g.light((a + b) / 2, 2.4, 0.45, 1.3, 0xffb868, 0.6); } } continue; }
    if (t === 'h') { g.mat(...pm); if (L) { door(g, (a + b) / 2, 0.1, w, top - 0.1, -0.1, o.doorCol); continue; } const h = { x: (a + b) / 2, y: 0.15, w: Math.min(1.5, w - 0.3), h: top - 0.35, arch: o.doorArch }; g.wall(a, b, 0, top + 0.05, [h]); g.reveal(h, 0, 0.45); g.mat(ASHLAR, 0x9a9894); g.box(h.x - h.w / 2, 0, -0.45, h.x + h.w / 2, 0.15, 0.25, 'B'); door(g, h.x, 0.15, h.w, h.h, -0.44, o.doorCol); g.mat(GLOW, 0xffd8a0, 0, 120); g.box(h.x + h.w / 2 + 0.05, 1.5, 0, h.x + h.w / 2 + 0.17, 1.72, 0.03, 'B'); continue; }
    if (t === 'd') { const z = L ? -0.1 : -0.9; g.mat(o.woodM ?? WOOD, 0xd8d8d8, ACC); if (!L) { g.mat(CONC, 0x8a8886); g.poly([[a, 0.06, 0.05], [b, 0.06, 0.05], [b, 0.06, z], [a, 0.06, z]]); g.mat(PAINT, 0xd8d0c0); g.poly([[a, top, z], [b, top, z], [b, top, 0], [a, top, 0]]); for (const [p, q] of [[a, 1], [b, -1]]) g.at(p, 0, q > 0 ? 0 : z, q > 0 ? Math.PI / 2 : -Math.PI / 2, () => { glass(g, -z / 2, base, -z, top - base, 0, 7, 5, 0, SHOP); g.mat(WOOD, 0xffffff, ACC); g.rect(0, 0, -z, base, 0); }); g.mat(GLOW, 0xffe0b0, 0, 200); g.box((a + b) / 2 - 0.1, top - 0.03, z / 2 - 0.1, (a + b) / 2 + 0.1, top, z / 2 + 0.1, 'T'); }
      const m = (a + b) / 2, dw = Math.min(1.05, w * 0.7); glass(g, m, 0.06, w, top - 0.06, z, 7, 5, 0, SHOP); if (!L) { g.mat(PAINT, 0xffffff, ACC); for (const q of [m - dw / 2, m + dw / 2]) g.box(q - 0.05, 0.06, z, q + 0.05, top, z + 0.08, 'BTD'); g.box(a, 2.3, z, b, 2.4, z + 0.08, 'BLR'); g.box(a, 0.06, z, b, 0.4, z + 0.05, 'BLR'); g.mat(METAL, 0xd0d4d8); g.box(m + dw / 2 - 0.16, 0.9, z + 0.08, m + dw / 2 - 0.12, 1.5, z + 0.13); } continue; }
    wins.push([a, b]); const z = L ? 0.0 : -0.22; glass(g, (a + b) / 2, base, w, top - base, z, 7, 5, 0, SHOP); g.mat(o.stall ?? WOOD, 0xffffff, ACC); g.rect(a, 0.12, b, base, L ? 0.02 : -0.02); if (L) continue; g.box(a, base - 0.07, -0.22, b, base, 0.06, 'BLR'); g.box(a, top - 0.1, -0.22, b, top, -0.02, 'BLRT'); for (const q of [a, b - 0.09]) g.box(q, base, -0.22, q + 0.09, top - 0.1, -0.06, 'BTD'); const n = Math.max(1, Math.round(w / 1.9)); for (let i = 1; i < n; i++) { const q = a + (w * i) / n; g.box(q - 0.03, base, -0.22, q + 0.03, top - 0.1, -0.13, 'BTD'); } g.box(a + 0.09, 2.62, -0.22, b - 0.09, 2.68, -0.13, 'BLR'); g.mat(ASHLAR, 0x7c7a78); g.rect(a, 0, b, 0.14, 0.04); g.poly([[a, 0.14, 0.04], [b, 0.14, 0.04], [b, 0.14, -0.05], [a, 0.14, -0.05]]); g.snow(a + 0.05, b - 0.05, -0.2, 0.05, base, 0.05);
    if (o.awning !== false) { // fabric awning and, for houses without one, a fir garland with lights
      const s = ACC | G_AWN; const y1 = top + 0.02, y0 = top - 0.75, zz = 1.35, nn = Math.max(1, Math.round(w / 0.5)); g.mat(CLOTH, 0xffffff, s); g.poly([[a + 0.05, y0, zz], [b - 0.05, y0, zz], [b - 0.05, y1, 0.06], [a + 0.05, y1, 0.06]]); g.poly([[b - 0.05, y0 - 0.01, zz], [a + 0.05, y0 - 0.01, zz], [a + 0.05, y1 - 0.02, 0.06], [b - 0.05, y1 - 0.02, 0.06]]); for (let i = 0; i < nn; i++) { const p = lerp(a + 0.05, b - 0.05, i / nn), q = lerp(a + 0.05, b - 0.05, (i + 1) / nn), m = (p + q) / 2; g.poly([[p, y0 - 0.12, zz], [m, y0 - 0.22, zz], [q, y0 - 0.12, zz], [q, y0, zz], [p, y0, zz]]); } g.mat(METAL, 0x9aa2a8, G_AWN); for (const q of [a + 0.1, b - 0.1]) g.bar([q, y0, zz - 0.02], [q, y0 - 0.02, 0.05], 0.035);
      g.mat(ORN, 0x2d6238, G_XMAS); g.frieze(LAUREL, a, b, top - 0.24, top + 0.06, 0.1, 3, g.r()); g.bulbs([a, top - 0.1, 0.16], [b, top - 0.1, 0.16], Math.round(w * 5), 0.12); }
  }
  // fascia with lettering
  const tm = o.trim || [STUCCO, 0xffffff, TRIM]; g.mat(PAINT, 0xe8e4dc, ACC); g.box(x0, top, L ? 0 : -0.25, x1, H - 0.42, 0.08, 'B' + (L ? 'D' : '')); const sw = Math.min(6.4, W * 0.42), sh = sw / 8, sy = (top + H - 0.42) / 2; const cs = W > 15 && !o.oneSign ? [-0.25, 0.25] : [o.signX ?? 0]; cs.forEach((q) => { g.mat(SIGN); g.id = 255; g.rect((x0 + x1) / 2 + q * W - sw / 2, sy - sh / 2, (x0 + x1) / 2 + q * W + sw / 2, sy + sh / 2, 0.1, [0, 0, 1, 1]); g.id = 0; if (!L) { g.mat(METAL, 0x16181c); for (const e of [-0.36, -0.12, 0.12, 0.36]) { const X = (x0 + x1) / 2 + q * W + e * sw; g.bar([X, sy + sh / 2 + 0.1, 0.08], [X, sy + sh / 2 + 0.16, 0.42], 0.025); g.box(X - 0.07, sy + sh / 2 + 0.06, 0.36, X + 0.07, sy + sh / 2 + 0.16, 0.5); } } });
  g.mat(...tm); g.mould([[0.08, 0], [0.12, 0.03], [0.14, 0.12], [0.3, 0.2], [0.36, 0.24], [0.36, 0.34], [0, 0.4]], x0, x1, H - 0.42, 0, ''); g.snow(x0, x1, 0, 0.35, H - 0.02, 0.13);
}
// Sides, back and party walls
function shell(g, W, D, H, m, o = {}) { const z = D / 2; g.mat(...m); g.poly([[W / 2, 0, z], [W / 2, 0, -z], [W / 2, H, -z], [W / 2, H, z]]); g.poly([[-W / 2, 0, -z], [-W / 2, 0, z], [-W / 2, H, z], [-W / 2, H, -z]]); g.poly([[W / 2, 0, -z], [-W / 2, 0, -z], [-W / 2, H, -z], [W / 2, H, -z]]); if (o.back !== false) g.at(0, 0, -z, Math.PI, () => { const n = Math.max(2, Math.round(W / 3.4)); for (let y = 1.2; y + 2 < H; y += 3.5) for (let i = 0; i < n; i++) glass(g, ((i + 0.5) / n - 0.5) * W, y, 1.15, 1.8, 0.02, 0, 0, 0); }); }
function chimney(g, x, y, z, h, w = 0.9, d = 0.6, m = BRICK) { if (g.lod > 1) return; g.mat(m, 0xffffff); g.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, 'D'); g.mat(CONC, 0x9a9690); g.box(x - w / 2 - 0.08, y + h, z - d / 2 - 0.08, x + w / 2 + 0.08, y + h + 0.12, z + d / 2 + 0.08); g.snow(x - w / 2 - 0.06, x + w / 2 + 0.06, z - d / 2 - 0.06, z + d / 2 + 0.06, y + h + 0.12, 0.16); if (!g.lod) { g.mat(CLAY, 0xffffff); for (const q of [-0.22, 0.22]) g.cyl(x + q * w, y + h + 0.1, z, 0.11, 0.4, 6, 0.09); } }
// Mansard roof with dormers, front frame at z = 0, the house going back D metres
function mansard(g, W, D, y, o = {}) {
  const h1 = o.h1 ?? 2.9, in1 = o.in1 ?? 1.0, h2 = o.h2 ?? 1.5, X = W / 2, m = o.m || [SLATE, 0xffffff], zb = -D; g.mat(...m); g.poly([[-X, y, -0.1], [X, y, -0.1], [X, y + h1, -in1], [-X, y + h1, -in1]]); g.poly([[X, y, zb], [-X, y, zb], [-X, y + h1, zb + in1], [X, y + h1, zb + in1]]);
  const r = y + h1 + h2, zc = -D / 2; g.mat(o.m2 ?? m[0], m[1]); g.poly([[-X, y + h1, -in1], [X, y + h1, -in1], [X, r, zc], [-X, r, zc]]); g.poly([[X, y + h1, zb + in1], [-X, y + h1, zb + in1], [-X, r, zc], [X, r, zc]]); g.mat(...(o.wall || [BRICK, 0xc8c0b8])); for (const s of [1, -1]) { const p = [[s * X, y, -0.1], [s * X, y, zb], [s * X, y + h1, zb + in1], [s * X, r, zc], [s * X, y + h1, -in1]]; g.poly(s > 0 ? p : p.reverse()); }
  g.mat(METAL, 0x6a7478); g.box(-X, y + h1 - 0.06, -in1 - 0.1, X, y + h1 + 0.1, -in1 + 0.08, 'BD'); g.snow(-X, X, -in1 - 0.4, -in1 + 0.1, y + h1 + 0.1, 0.2);
  const n = o.dormers ?? 0; for (let i = 0; i < n; i++) dormer(g, ((i + 0.5) / n - 0.5) * W, y + 0.35, -0.28, o.dw ?? 1.3, o.dh ?? 1.75, { style: o.dstyle, back: in1 + 0.6 }); for (const c of o.chim || []) chimney(g, c[0] * W, y + h1 + h2 * 0.35, c[1] * D, h2 * 0.9 + 0.7);
}
function dormer(g, x, y, z, w, h, o = {}) {
  const X = w / 2 + 0.16, b = o.back ?? 1.4; if (g.lod > 1) { g.mat(SLATE); g.box(x - X, y, z - b, x + X, y + h + 0.5, z, 'BD'); glass(g, x, y + 0.1, w, h, z + 0.03); return; }
  const hole = { x, y: y + 0.12, w, h, arch: o.style === 'arch' ? 'seg' : null }, tm = [PAINT, 0xf0ece2]; g.mat(...tm); g.wall(x - X, x + X, y, y + h + 0.3, [hole], z); win(g, hole, { z, d: 0.12, sill: true, trim: tm }); g.mat(SLATE); for (const s of [1, -1]) { const p = [[x + s * X, y, z], [x + s * X, y, z - 0.2], [x + s * X, y + h + 0.3, z - b], [x + s * X, y + h + 0.3, z]]; g.poly(s > 0 ? p : p.reverse()); }
  const ty = y + h + 0.3; if (o.style === 'flat') { g.mat(METAL, 0x59656a); g.box(x - X - 0.12, ty, z - b, x + X + 0.12, ty + 0.12, z + 0.15); g.snow(x - X - 0.1, x + X + 0.1, z - b, z + 0.12, ty + 0.12, 0.2); return; }
  const p = 0.62 * w; g.mat(...tm); g.mould([[0.02, 0], [0.12, 0.05], [0.14, 0.13], [0, 0.15]], x - X, x + X, ty - 0.02, z); g.poly([[x - X - 0.1, ty + 0.12, z + 0.04], [x + X + 0.1, ty + 0.12, z + 0.04], [x, ty + 0.12 + p, z + 0.04]]); if (!g.lod) { g.m = ORN; g.rect(x - 0.2, ty + 0.14, x + 0.2, ty + 0.54, z + 0.06, ROSE); } g.mat(SLATE); for (const s of [1, -1]) { const q = [[x + s * (X + 0.22), ty + 0.06, z + 0.16], [x + s * (X + 0.22), ty + 0.06, z - b], [x, ty + 0.2 + p, z - b - 0.5], [x, ty + 0.2 + p, z + 0.16]]; g.poly(s > 0 ? q : q.reverse()); g.mat(PAINT, 0xf0ece2); const e = [[x + s * (X + 0.22), ty - 0.04, z + 0.17], [x, ty + 0.1 + p, z + 0.17], [x, ty + 0.24 + p, z + 0.17], [x + s * (X + 0.22), ty + 0.1, z + 0.17]]; g.poly(s > 0 ? e : e.reverse()); g.mat(SLATE); }
}
// Gable roof with the ridge along x (eaves to the street)
function saddle(g, W, D, y, h, m = [CLAY, 0xffffff], o = {}) { const X = W / 2, e = o.eave ?? 0.45, zc = -D / 2, k = h / (D / 2); g.mat(...m); g.poly([[-X, y - e * k, e], [X, y - e * k, e], [X, y + h, zc], [-X, y + h, zc]]); g.poly([[X, y - e * k, -D - e], [-X, y - e * k, -D - e], [-X, y + h, zc], [X, y + h, zc]]); g.mat(...(o.wall || [BRICK, 0xe0d8d0])); g.poly([[X, y, 0], [X, y, -D], [X, y + h, zc]]); g.poly([[-X, y, -D], [-X, y, 0], [-X, y + h, zc]]); g.mat(METAL, 0x59656a); g.box(-X, y - e * k - 0.08, e - 0.03, X, y - e * k + 0.08, e + 0.13, 'B'); g.snow(-X, X, e - 0.4, e + 0.1, y - e * k + 0.1, 0.22); for (const c of o.chim || []) chimney(g, c[0] * W, y + h * 0.55, zc + c[1] * D, h * 0.6 + 0.4); }
function downpipe(g, x, y0, y1, z = 0.1) { if (g.lod) return; g.mat(METAL, 0x6f7a80); g.cyl(x, y0, z + 0.06, 0.055, y1 - y0, 6); for (let y = y0 + 1; y < y1; y += 2.5) g.box(x - 0.08, y, z - 0.08, x + 0.08, y + 0.05, z + 0.12); }

// ---- Street houses ----------------------------------------------------------
const D = 13, ZF = D / 2; // depth; the facade plane before ornament stands 0.4 m behind the front edge
function gruender(g, o) {
  const W = o.w, X = W / 2, z0 = ZF - 0.5, wallM = o.wall || [STUCCO, 0xffffff, WALL], tr = o.trim || [STUCCO, 0xffffff, TRIM], n = o.bays, pitch = (W - 2 * (o.edge ?? 0.7)) / n, xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch), L = g.lod; let H = o.gh;
  g.at(0, 0, z0, 0, () => {
    shopfront(g, -X, X, o.gh, o.shop, { trim: tr, pier: o.pier, doorCol: o.doorCol, doorArch: o.doorArch, lampP: o.lampP, oneSign: o.oneSign }); let y = o.gh;
    o.floors.forEach((f, k) => {
      const er = o.erker && k >= o.erker[1] && k < o.erker[2] ? o.erker : null, wx = er ? xs.filter((x) => !er[0].includes(Math.round((x / pitch) * 2) / 2)) : xs; g.mat(...(f.m || wallM)); const wo = { pat: o.pat ?? 0, fr: o.fr ?? 0, trim: tr, sur: 0.2, cons: true, ...f.win };
      const bal = o.balc && o.balc.floors.includes(k) ? o.balc.x : []; const wh = f.wh ?? f.h - 1.35, wy = f.wy ?? 0.72; g.wall(-X, X, y, y + f.h, wx.map((x) => ({ x, y: y + (bal.includes(x / pitch) ? 0.06 : wy), w: f.w ?? 1.22, h: bal.includes(x / pitch) ? wh + wy - 0.06 : wh, arch: wo.arch }))); 
      for (const x of wx) { const b = bal.includes(x / pitch); g.mat(...(f.m || wallM)); win(g, { x, y: y + (b ? 0.06 : wy), w: f.w ?? 1.22, h: b ? wh + wy - 0.06 : wh, arch: wo.arch }, { ...wo, sill: !b, pat: o.pat ?? 0 }); }
      if (L < 2) { g.mat(...tr); if (f.panel && !L) for (const x of wx) if (!bal.includes(x / pitch)) { g.m = ORN; g.rect(x - 0.6, y + 0.02, x + 0.6, y + wy - 0.14, 0.04, [ARAB[0], lerp(ARAB[1], ARAB[3], 0.2), ARAB[2], lerp(ARAB[1], ARAB[3], 0.8)]); g.m = tr[0]; g.box(x - 0.6, y + 0.02, 0, x + 0.6, y + wy - 0.14, 0.035, 'BF'); } if (k > 0 && f.band !== 0) { g.mould(f.band === 2 ? BAND : LEDGE, -X, X, y - 0.14, 0, ''); g.snow(-X, X, 0, 0.14, y + 0.07 + (f.band === 2 ? 0.06 : 0), 0.06); } if (f.frow && !L) { g.m = ORN; g.frieze(f.frow, -X, X, y + f.h - 0.5, y + f.h - 0.16, 0.03, 5.5); } }
      for (const b of bal) balcony(g, b * pitch, y + 0.02, o.balc.w ?? 2.5, { rail: o.balc.rail, trim: tr });
      y += f.h;
    }); H = y;
    if (o.pil && L < 2) for (const q of o.pil.at) pilaster(g, q * pitch, o.gh + (o.pil.from ?? 0), H - 0.45, o.pil.w ?? 0.55, 0.12, { trim: tr, panel: o.pil.panel, cap: o.pil.cap });
    if (o.quoin && !L) { g.mat(...tr); for (let y2 = o.gh + 0.1, i = 0; y2 < H - 0.6; y2 += 0.42, i++) for (const s of [-1, 1]) { const w = i % 2 ? 0.5 : 0.75; g.box(s > 0 ? X - w : -X, y2, 0, s > 0 ? X : -X + w, y2 + 0.38, 0.06, 'B'); } }
    // Bay window through several storeys
    if (o.erker) { const [bx, k0, k1, ew = 3.0, ed = 0.95] = o.erker, ex = (bx.reduce((a, b) => a + b, 0) / bx.length) * pitch; let y1 = o.gh; for (let k = 0; k < k0; k++) y1 += o.floors[k].h; const yb = y1; if (L < 2) { g.mat(...tr); const E = ew / 2; g.poly([[ex - E * 0.55, yb - 0.75, 0.1], [ex + E * 0.55, yb - 0.75, 0.1], [ex + E, yb, ed], [ex - E, yb, ed]]); g.poly([[ex + E * 0.55, yb - 0.75, 0.1], [ex + E * 0.6, yb - 0.75, 0], [ex + E, yb, 0], [ex + E, yb, ed]]); g.poly([[ex - E, yb, 0], [ex - E * 0.6, yb - 0.75, 0], [ex - E * 0.55, yb - 0.75, 0.1], [ex - E, yb, ed]]); if (!L) { g.m = ORN; g.rect(ex - 0.55, yb - 0.8, ex + 0.55, yb + 0.02, ed * 0.75, SHELL); } }
      for (let k = k0; k < k1; k++) { const f = o.floors[k], hh = f.h, wh = f.wh ?? hh - 1.35, wy = f.wy ?? 0.72, E = ew / 2; g.at(0, 0, ed, 0, () => { const hs = ew > 3.2 ? [-ew * 0.31, 0, ew * 0.31] : [-ew * 0.23, ew * 0.23]; g.mat(...(o.erkM || wallM)); const w = ew > 3.2 ? 0.95 : 1.08, l = hs.map((q) => ({ x: ex + q, y: y1 + wy, w, h: wh })); g.wall(ex - E, ex + E, y1, y1 + hh, l); for (const h of l) { g.mat(...(o.erkM || wallM)); win(g, h, { pat: o.pat ?? 0, fr: o.fr ?? 0, trim: tr, sur: 0.1, d: 0.14 }); } }); for (const s of [1, -1]) g.at(ex + s * E, 0, s > 0 ? ed : 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, () => { g.mat(...(o.erkM || wallM)); const h = { x: ed / 2, y: y1 + wy, w: 0.5, h: wh }; g.wall(0, ed, y1, y1 + hh, [h]); win(g, h, { pat: 3, trim: tr, d: 0.12, sur: 0 }); }); g.mat(...tr); g.mould(LEDGE, ex - E, ex + E, y1 + hh - 0.16, ed); if (!L) { g.m = ORN; g.frieze(FESTOON, ex - E, ex + E, y1 + 0.1, y1 + wy - 0.15, ed + 0.03, 6); g.m = tr[0]; } y1 += hh; }
      const E = ew / 2; if (o.erkTop === 'balcony') { g.at(0, 0, 0, 0, () => balcony(g, ex, y1 + 0.05, ew + 0.1, { d: ed + 0.05, rail: 4, trim: tr })); } else { g.mat(COPPER, 0xffffff); g.poly([[ex - E - 0.15, y1 + 0.06, ed + 0.15], [ex + E + 0.15, y1 + 0.06, ed + 0.15], [ex + E * 0.5, y1 + 1.0, 0.02], [ex - E * 0.5, y1 + 1.0, 0.02]]); g.poly([[ex + E + 0.15, y1 + 0.06, ed + 0.15], [ex + E + 0.15, y1 + 0.06, 0], [ex + E * 0.5, y1 + 1.0, 0.02]]); g.poly([[ex - E - 0.15, y1 + 0.06, 0], [ex - E - 0.15, y1 + 0.06, ed + 0.15], [ex - E * 0.5, y1 + 1.0, 0.02]]); } }
    g.mat(...tr); if (L < 2 && o.arch !== false) { g.m = ORN; if (!L) g.frieze(o.topRow || FESTOON, -X, X, H - 0.95, H - 0.4, 0.025, 5); g.m = tr[0]; g.mould(LEDGE, -X, X, H - 1.05, 0, ''); } cornice(g, -X, X, H, { trim: tr });
    // Gable over the middle or a balustrade in front of the roof
    const y2 = H + 0.74; if (o.gable) { const [gx, gw, gh] = o.gable, cx = gx * pitch; ornGable(g, cx, y2, gw, gh, wallM, tr, o); }
    if (o.balu && L < 2) { g.mat(ORN, tr[1], tr[2]); const u = RAIL[4]; for (let x = -X; x < X - 0.01; x += 1.7) { const e = Math.min(X, x + 1.7), k = (e - x) / 1.7; g.rect(x, y2, e, y2 + 0.85, 0.5, [u[0], u[1], lerp(u[0], u[2], k), u[3]]); } g.mat(...tr); g.box(-X, y2 + 0.78, 0.36, X, y2 + 0.92, 0.6); g.snow(-X, X, 0.36, 0.6, y2 + 0.92, 0.12); }
  });
  g.at(0, 0, z0, 0, () => { if (o.roof === 'saddle') saddle(g, W, z0 + ZF, H + 0.95, 4.2, o.roofM || [CLAY, 0xffffff], { chim: o.chim, eave: 0.2 }); else mansard(g, W, z0 + ZF, H + 0.72, { h1: 2.8, dormers: o.dormers, dstyle: o.dstyle, m: o.roofM, chim: o.chim || [[-0.4, -0.5], [0.36, -0.42]] }); }); shell(g, W, D - 1, H + 0.72, o.side || [BRICK, 0xd8d0c8]); g.at(0, 0, z0, 0, () => downpipe(g, X - 0.16, 0.2, H, 0.1)); return H;
}
// Curved gable with volutes, window and top piece
function ornGable(g, x, y, w, h, wm, tr, o) {
  const s = [[1, 0], [1, 0.22], [0.86, 0.30], [0.72, 0.42], [0.66, 0.58], [0.60, 0.62], [0.46, 0.74], [0.34, 0.9], [0.26, 1]].map(([a, b]) => [a * w / 2, b * h]); const z = 0.12; if (g.lod > 1) { g.mat(...wm).poly([[x - w / 2, y, z], [x + w / 2, y, z], [x + w * 0.2, y + h, z], [x - w * 0.2, y + h, z]]); return; }
  g.mat(...wm); for (let i = 0; i + 1 < s.length; i++) { g.poly([[x - s[i][0], y + s[i][1], z], [x + s[i][0], y + s[i][1], z], [x + s[i + 1][0], y + s[i + 1][1], z], [x - s[i + 1][0], y + s[i + 1][1], z]]); }
  g.mat(...tr); for (let i = 0; i + 1 < s.length; i++) for (const q of [1, -1]) { const a = [x + q * s[i][0], y + s[i][1]], b = [x + q * s[i + 1][0], y + s[i + 1][1]], c = [x + q * (s[i][0] - 0.2), y + s[i][1]], d = [x + q * (s[i + 1][0] - 0.2), y + s[i + 1][1]]; const f = [[c[0], c[1], z + 0.12], [a[0], a[1], z + 0.12], [b[0], b[1], z + 0.12], [d[0], d[1], z + 0.12]]; g.poly(q > 0 ? f : f.reverse()); const e = [[a[0], a[1], z + 0.12], [a[0], a[1], -0.35], [b[0], b[1], -0.35], [b[0], b[1], z + 0.12]]; g.poly(q > 0 ? e : e.reverse()); const f2 = [[a[0], a[1], -0.35], [c[0], c[1], -0.35], [d[0], d[1], -0.35], [b[0], b[1], -0.35]]; g.poly(q > 0 ? f2 : f2.reverse()); if (Math.abs(b[0] - a[0]) > (b[1] - a[1]) * 0.6) { const t = [[a[0], a[1] + 0.05, z + 0.13], [a[0], a[1] + 0.05, -0.35], [b[0], b[1] + 0.05, -0.35], [b[0], b[1] + 0.05, z + 0.13]]; g.mat(SNOW); g.poly(q > 0 ? t : t.reverse()); g.mat(...tr); } }
  const ty = y + h, t = w * 0.13; g.mould(LEDGE, x - t, x + t, ty, z); g.poly([[x - t - 0.1, ty + 0.2, z + 0.1], [x + t + 0.1, ty + 0.2, z + 0.1], [x, ty + 0.2 + t * 0.9, z + 0.1]]); g.box(x - t, ty, -0.35, x + t, ty + 0.2, z, 'FD'); g.lathe(x, ty + 0.2 + t * 0.7, 0, [[0.1, 0], [0.22, 0.25], [0.2, 0.42], [0.05, 0.6], [0.02, 1.0]], 8); g.snow(x - t - 0.1, x + t + 0.1, -0.3, z + 0.15, ty + 0.22, 0.1);
  const hw = { x, y: y + 0.9, w: 1.3, h: Math.min(1.9, h * 0.42), arch: 'round' }; if (!g.lod) { g.mat(...tr); g.m = ORN; if (h > 4) g.rect(x - 0.75, y + h * 0.62, x + 0.75, y + h * 0.62 + 1.5, z + 0.05, CARTOUCHE); } g.mat(...tr); g.at(0, 0, z + 0.03, 0, () => { const c = g.lod; g.lod = c; win(g, hw, { d: 0.0, sur: 0.2, trim: tr, pat: o.pat ?? 0, fr: o.fr ?? 0, hood: 'key' }); });
}
const HOUSE = {
  // 1 White stucco palace front: pilasters, pediments, stone balustrades
  stuckweiss: { w: 18, h: 24.6, tints: [0xf4f1ea, 0xeef0ee, 0xf6f0e2, 0xe9ecef], make: (g) => gruender(g, { w: 18, bays: 6, gh: 4.5, edge: 0.6, doorCol: 0x2a3a30, doorArch: 'round', lampP: 1, shop: [['p', 0.7], ['w', 3], ['d', 1.5], ['w', 3], ['p', 0.7], ['h', 1.8], ['p', 0.7], ['w', 3], ['d', 1.5], ['p', 0.7]], floors: [{ h: 4.1, wh: 2.6, win: { hood: 'tri', sur: 0.18 }, panel: 1 }, { h: 3.8, win: { hood: 'seg', sur: 0.18, frz: 0.18 }, panel: 1 }, { h: 3.6, win: { hood: 'flat', sur: 0.16, frz: 0.16 } }, { h: 3.2, wh: 1.75, win: { hood: 'key', arch: 'seg' }, band: 2 }], pil: { at: [-3, -2, 2, 3], from: 0, panel: 0 }, balc: { floors: [0, 1], x: [-0.5, 0.5], w: 2.45, rail: 4 }, dormers: 5, balu: 1 }) },
  // 2 Cream house with a bay window and a curved gable
  stuckerker: { w: 16, h: 27, tints: [0xecdcb4, 0xe9d3a6, 0xdfe0cc, 0xe6c9a8], make: (g) => gruender(g, { w: 16, bays: 5, gh: 4.4, doorCol: 0x4a2a1c, pat: 1, shop: [['p', 0.6], ['h', 1.7], ['p', 0.6], ['w', 3.4], ['d', 1.4], ['w', 3.4], ['p', 0.6], ['w', 2.6], ['p', 0.6]], floors: [{ h: 3.8, win: { hood: 'seg' }, panel: 1 }, { h: 3.7, win: { hood: 'flat' }, panel: 1 }, { h: 3.6, win: { hood: 'key' } }, { h: 3.3, wh: 1.9, win: { arch: 'round', sur: 0.16 }, band: 2 }], erker: [[0], 0, 3, 3.1, 1.0], erkTop: 'balcony', balc: { floors: [1, 2], x: [-2, 2], w: 2.2, rail: 0 }, gable: [0, 6.4, 6], dormers: 0, topRow: SCROLL, quoin: 1 }) },
  // 3 Ochre house with iron balconies and arched windows
  stuckocker: { w: 14, h: 23.5, tints: [0xd9a860, 0xcf9a5a, 0xd8b078, 0xc98a62, 0xb8b088], make: (g) => gruender(g, { w: 14, bays: 4, gh: 4.3, edge: 0.6, fr: 2, doorCol: 0x5a3018, shop: [['p', 0.55], ['w', 3], ['d', 1.4], ['p', 0.55], ['h', 1.7], ['p', 0.55], ['w', 3.6], ['p', 0.55]], floors: [{ h: 3.8, m: [RUST, 0xffffff, WALL], win: { hood: 'key', arch: 'round', sur: 0.2 } }, { h: 3.7, win: { hood: 'tri' }, panel: 1, band: 2 }, { h: 3.6, win: { hood: 'flat' } }, { h: 3.3, win: { hood: 'key', arch: 'seg' }, band: 2 }], balc: { floors: [1, 2, 3], x: [-0.5, 0.5], w: 2.6, rail: 0 }, dormers: 4, dstyle: 'arch', topRow: GUILL }) },
  // 4 Red brick with white bands and a gable
  backstein: { w: 16, h: 26.5, tints: [0xffffff, 0xf0dcd4, 0xe4d8d8], make: (g) => gruender(g, { w: 16, bays: 5, gh: 4.4, wall: [BRICK, 0xffffff, WALL], trim: [STUCCO, 0xe9e0cc], pier: [BRICK, 0xe8d8d0, WALL], side: [BRICK, 0xd8c8c0], fr: 0, pat: 1, doorCol: 0x24382c, shop: [['p', 0.7], ['w', 3.4], ['d', 1.4], ['p', 0.7], ['w', 3.2], ['p', 0.7], ['h', 1.7], ['p', 0.7]], floors: [{ h: 3.8, win: { arch: 'seg', hood: 'key', sur: 0.2 } }, { h: 3.7, win: { arch: 'seg', hood: 'key', sur: 0.2 }, band: 2 }, { h: 3.6, win: { arch: 'seg', hood: 'key', sur: 0.2 }, band: 2 }, { h: 3.3, wh: 1.9, win: { arch: 'round', sur: 0.2 }, band: 2 }], erker: [[1.5], 0, 3, 3.6, 0.9], erkM: [BRICK, 0xffffff, WALL], balc: { floors: [1, 2], x: [-2], w: 2.3, rail: 2 }, gable: [1.5, 5.2, 5.4], dormers: 0, roof: 'saddle', topRow: CORBEL, quoin: 1 }) },
  // 5 Art nouveau in pale green with whiplash railings
  jugendstil: { w: 15, h: 24.8, tints: [0xc6d2bc, 0xd8d8c8, 0xc8d0d8, 0xe2d2c2], make: (g) => gruender(g, { w: 15, bays: 5, gh: 4.4, edge: 0.5, fr: 1, pat: 1, doorCol: 0x1f4034, doorArch: 'round', shop: [['p', 0.6], ['w', 3.6], ['p', 0.5], ['d', 1.5], ['w', 3], ['p', 0.6], ['h', 1.8], ['p', 0.6]], floors: [{ h: 3.8, win: { arch: 'round', sur: 0.24, hood: 'key' } }, { h: 3.7, win: { arch: 'seg', sur: 0.2 }, panel: 1 }, { h: 3.6, win: { arch: 'seg', sur: 0.2 }, panel: 1 }, { h: 3.4, w: 1.45, win: { arch: 'seg', sur: 0.18 }, band: 2 }], erker: [[-1.5], 1, 4, 3.9, 0.85], balc: { floors: [0, 1, 2], x: [1.5], w: 3.2, rail: 1 }, pil: { at: [2.45, 0], w: 0.5, panel: 1, cap: LION }, dormers: 3, dstyle: 'arch', topRow: SCROLL, gable: [-1.5, 4.6, 4.2], roofM: [CLAY, 0xffffff] }) },
};
// 6 Kontorhaus: clinker piers running up to stepped terraces
HOUSE.kontorhaus = { w: 22, h: 25, tints: [0xffffff, 0xe8d8d0, 0xd8ccd0], make: (g) => {
  const W = 22, X = 11, L = g.lod, n = 11, p = W / n, z0 = ZF - 0.55, tr = [CONC, 0xb8b0a4]; let H = 0;
  g.at(0, 0, z0, 0, () => {
    shopfront(g, -X, X, 4.6, [['p', 0.7], ['w', 3], ['p', 0.7], ['w', 3], ['p', 0.7], ['d', 1.6], ['h', 2.4], ['p', 0.7], ['w', 3], ['p', 0.7], ['w', 3], ['p', 0.7]], { trim: tr, pier: [ZIG, 0xffffff, WALL], doorCol: 0x3a2418, doorArch: 'round', stall: CLINKER, awning: false, top: 3.4 }); let y = 4.6;
    for (let f = 0; f < 4; f++) { const h = 3.5, xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * p); g.mat(CLINKER, 0xffffff, WALL); storey(g, -X, X, y, y + h, xs, 1.28, 0.95, 2.05, { pat: 6, fr: 0, kind: 1, d: 0.22, trim: [CLINKER, 0xe0c8bc, WALL], sill: true }); if (!L) { g.mat(ZIG, 0xffffff, WALL); for (const x of xs) g.rect(x - 0.62, y + 0.12, x + 0.62, y + 0.8, 0.03); } y += h; }
    if (L < 2) for (let i = 0; i <= n; i++) { const x = (i - n / 2) * p, w = 0.3, d = 0.42; g.mat(CLINKER, 0xf0e0d8, WALL); for (const [a, b] of [[x - w, x], [x, x + w]]) g.poly(a < x ? [[a, 4.6, 0], [x, 4.6, d], [x, y + 0.2, d], [a, y + 0.2, 0]] : [[x, 4.6, d], [b, 4.6, 0], [b, y + 0.2, 0], [x, y + 0.2, d]]); if (!L && i % 2 === 0) { g.mat(CLINKER, 0xffe8dc, WALL); for (let q = 5.2; q < y; q += 0.7) g.poly([[x - 0.1, q, d - 0.1], [x + 0.1, q, d - 0.1], [x, q + 0.16, d + 0.08]]); } g.mat(...tr); g.lathe(x, y + 0.2, 0.06, [[0.42, 0], [0.34, 0.25], [0.3, 0.6], [0.05, 0.95]], 4, false, 0); }
    g.mat(...tr); g.mould(BAND, -X, X, y, 0, ''); g.snow(-X, X, 0, 0.4, y + 0.27, 0.12);
    for (const [k, h] of [[1, 3.2], [2, 3.1]]) { const zb = -k * 1.5; g.mat(CONC, 0x9a9690); g.poly([[-X, y, zb + 1.6], [X, y, zb + 1.6], [X, y, zb], [-X, y, zb]]); if (L < 2) { const u = RAIL[2]; g.mat(IRON, 0x2a3034); for (let x = -X; x < X - 0.1; x += 2.2) g.rect(x, y + 0.2, x + 2.2, y + 1.15, zb + 1.35, u); } g.at(0, 0, zb, 0, () => { g.mat(CLINKER, 0xffffff, WALL); storey(g, -X, X, y, y + h, Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * p), 1.2, 0.7, 1.9, { pat: 6, kind: 1, d: 0.18, trim: tr }); g.mat(...tr); g.mould(BAND, -X, X, y + h - 0.1, 0, ''); g.snow(-X, X, -0.2, 0.15, y + h + 0.18, 0.14); }); y += h; }
    H = y; mansard(g, W, z0 + ZF - 3, H, { h1: 0.6, in1: 0.5, h2: 2.2, m: [CLAY, 0xb8a8a0], wall: [CLINKER, 0xe0d8d8], chim: [[-0.3, -0.4], [0.3, -0.4]] }); }); shell(g, W, D - 1.1, 19, [CLINKER, 0xffffff, WALL]); return H; } };
// 7 Brick flats of the twenties: long bands, white bars, corner balconies
HOUSE.klinker = { w: 18, h: 20.5, tints: [0xffffff, 0xf0e0d0, 0xe0d4d4], make: (g) => {
  const W = 18, X = 9, L = g.lod, z0 = ZF - 1.0, tr = [CLINKER, 0xffe4d4, WALL]; let y = 3.9;
  g.at(0, 0, z0, 0, () => {
    shopfront(g, -X, X, 3.9, [['p', 0.8], ['w', 3], ['d', 1.4], ['p', 0.8], ['w', 3.2], ['p', 0.8], ['h', 1.8], ['p', 0.8], ['w', 2.6], ['p', 0.8]], { trim: [CONC, 0xc0b8ac], pier: [ZIG, 0xffffff, WALL], doorCol: 0x7a2f1c, stall: CLINKER, top: 2.95 });
    for (let f = 0; f < 4; f++) { const h = 3.2; g.mat(BRICK, 0xc89c90, WALL); const l = [[-6.6, 2.1], [-2.9, 1.1], [0, 1.1], [2.9, 1.1], [6.6, 2.1]].map(([x, w]) => ({ x, y: y + 0.85, w, h: 1.65 })); g.wall(-X, X, y, y + h, l); for (const q of l) { g.mat(BRICK, 0xc89c90, WALL); win(g, q, { pat: 6, fr: 0, d: 0.12, trim: [CONC, 0xd0c8bc], sur: 0 }); } if (L < 2) { g.mat(...tr); for (const q of [0.5, 0.72, 2.62, 2.84]) g.box(-X, y + q, 0, X, y + q + 0.09, 0.05, 'BLR'); if (!L) { g.mat(ZIG, 0xffffff, WALL); g.rect(-1.45 - 0.7, y + 0.85, -1.45 + 0.7, y + 2.5, 0.03); g.rect(1.45 - 0.7, y + 0.85, 1.45 + 0.7, y + 2.5, 0.03); } }
      if (L < 2) for (const s of [-1, 1]) { const a = s * 6.6; g.mat(CLINKER, 0xf0dcd4, WALL); g.box(a - 1.7, y - 0.12, 0, a + 1.7, y + 0.62, 1.0, 'B'); g.mat(CONC, 0xc8c0b4); g.box(a - 1.74, y + 0.62, 0.8, a + 1.74, y + 0.72, 1.06); g.snow(a - 1.7, a + 1.7, 0.8, 1.05, y + 0.72, 0.09); g.mat(METAL, 0xd8dcdc); g.bar([a - 1.65, y + 0.98, 0.95], [a + 1.65, y + 0.98, 0.95], 0.05); for (const q of [-1.6, 0, 1.6]) g.bar([a + q, y + 0.7, 0.95], [a + q, y + 0.98, 0.95], 0.035); if (!L) g.bulbs([a - 1.6, y + 1.0, 1.02], [a + 1.6, y + 1.0, 1.02], 14, 0.06, f % 2 ? 0xffc070 : 0xffe0a8); }
      y += h; }
    g.mat(...tr); g.mould([[0, 0], [0.1, 0.02], [0.1, 0.18], [0.22, 0.22], [0.22, 0.4], [0.34, 0.44], [0.34, 0.62], [0, 0.66]], -X, X, y, 0, ''); g.snow(-X, X, 0, 0.34, y + 0.66, 0.16); saddle(g, W, z0 + ZF, y + 0.8, 3.6, [CLAY, 0xffffff], { eave: 0.1, chim: [[-0.33, 0.1], [0.33, 0.1]], wall: [BRICK, 0xc89c90] }); downpipe(g, 1.45, 3.9, y, 0); if (L < 2) { for (const q of [-4.8, 0, 4.8]) dormer(g, q, y + 1.1, -0.9, 1.5, 1.2, { style: 'flat', back: 1.5 }); }
  }); shell(g, W, D - 1.4, y + 0.6, [BRICK, 0xc89c90, WALL]); return y; } };
// 8 Post-war infill: smooth render, big panes, coloured balcony panels
HOUSE.nachkrieg = { w: 13, h: 19, tints: [0xdcd6c8, 0xe8dcc0, 0xc8ccc8, 0xe0c8b8, 0xc4ccd4], make: (g) => {
  const W = 13, X = 6.5, L = g.lod, z0 = ZF - 1.0; let y = 3.7;
  g.at(0, 0, z0, 0, () => {
    shopfront(g, -X, X, 3.7, [['p', 0.4], ['w', 4], ['d', 1.3], ['p', 0.4], ['h', 1.6], ['p', 0.4], ['w', 2.6], ['p', 0.4]], { trim: [CONC, 0xc0c0bc], pier: [GLAZE, 0xb8c4c0], doorCol: 0x6a7a80, stall: GLAZE, top: 2.8 });
    for (let f = 0; f < 4; f++) { const h = 3.05; g.mat(STUCCO, 0xffffff, WALL); const l = [[-4.6, 1.9], [-1.1, 1.4], [3.6, 2.6]].map(([x, w], i) => ({ x, y: y + (i === 2 ? 0.1 : 0.9), w, h: i === 2 ? 2.35 : 1.55 })); g.wall(-X, X, y, y + h, l); l.forEach((q, i) => { g.mat(STUCCO, 0xffffff, WALL); win(g, q, { pat: i === 2 ? 4 : i ? 3 : 4, fr: 0, d: 0.12, trim: [CONC, 0xd8d8d4], sur: 0.07, surD: 0.04, sill: i !== 2 }); }); if (L < 2) { const a = 3.6; g.mat(CONC, 0xd0d0cc); g.box(a - 1.75, y - 0.14, 0, a + 1.75, y, 1.05, 'B'); g.mat(PAINT, 0xffffff, ACC); g.box(a - 1.6, y + 0.1, 0.96, a + 1.6, y + 0.82, 1.0); g.mat(METAL, 0xc8ced2); for (const q of [-1.7, 0, 1.7]) g.bar([a + q, y, 1.0], [a + q, y + 1.0, 1.0], 0.04); g.bar([a - 1.72, y + 1.0, 1.0], [a + 1.72, y + 1.0, 1.0], 0.05); for (const q of [-1.7, 1.7]) g.bar([a + q, y + 1.0, 1.0], [a + q, y + 1.0, 0], 0.04); g.snow(a - 1.7, a + 1.7, 0.94, 1.06, y + 1.03, 0.05); g.snow(a - 1.65, a + 1.65, 0.05, 0.8, y, 0.12); if (!L && f % 2) g.bulbs([a - 1.7, y + 1.0, 1.05], [a + 1.7, y + 1.0, 1.05], 16, 0.1, [0xff6a50, 0xffc070][f >> 1]); } y += h; }
    g.mat(METAL, 0x8a9296); g.box(-X, y, -0.3, X, y + 0.35, 0.28, 'B'); g.snow(-X, X, -0.3, 0.26, y + 0.35, 0.18); g.mat(CONC, 0xa8a4a0); g.poly([[-X, y + 0.3, -0.2], [X, y + 0.3, -0.2], [X, y + 1.0, -6], [-X, y + 1.0, -6]]); g.poly([[X, y + 0.3, -12], [-X, y + 0.3, -12], [-X, y + 1.0, -6], [X, y + 1.0, -6]]); chimney(g, -2, y + 0.4, -4, 1.7); if (!L) { g.mat(METAL, 0xb8c0c4); g.bar([3, y + 0.6, -3], [3, y + 3.4, -3], 0.05); for (let k = 0; k < 5; k++) g.bar([2.5 + k * 0.05, y + 2.4 + k * 0.2, -3], [3.5 - k * 0.05, y + 2.4 + k * 0.2, -3], 0.025); }
  }); shell(g, W, D - 1.2, y + 0.3, [STUCCO, 0xc8c4bc, WALL]); return y; } };
// 9 Reeperbahn: a low painted house taken over by its signs
HOUSE.kiez = { w: 15, h: 16.5, tints: [0xb84a5a, 0x4a5a9a, 0xd8a050, 0x7a4a8a, 0xc86a48, 0x4a7a7a], make: (g) => {
  const W = 15, X = 7.5, L = g.lod, z0 = ZF - 0.9, tr = [STUCCO, 0xffffff, TRIM]; let y = 4.9;
  g.at(0, 0, z0, 0, () => {
    g.mat(PAINT, 0x18181c); shopfront(g, -X, X, 4.9, [['p', 0.5], ['w', 2.4], ['d', 2.2], ['w', 2.4], ['p', 0.5], ['h', 1.6], ['p', 0.5], ['d', 1.8], ['w', 2.4], ['p', 0.5]], { trim: [PAINT, 0x2a2a30], pier: [GLAZE, 0xffffff, ACC], doorCol: 0x1a1a1e, stall: GLAZE, awning: false, top: 3.2, oneSign: 1, signX: 9 });
    // canopy with running lights and a big neon board
    g.mat(PAINT, 0x141418); g.box(-X + 0.2, 3.5, 0, X - 0.2, 4.35, 1.6, 'B'); g.mat(SIGN); g.id = 254; g.rect(-5.2, 3.52, 1.2, 4.32, 1.62, [0, 0, 1, 1]); g.id = 253; g.rect(1.4, 3.52, 6.9, 4.2, 1.62, [0, 0, 1, 1]); g.id = 0; g.snow(-X + 0.2, X - 0.2, 0, 1.58, 4.35, 0.14); if (!L) { g.mat(GLOW, 0xffd890, 0, 230); for (let x = -X + 0.35; x < X - 0.2; x += 0.32) { g.box(x - 0.035, 3.44, 1.52, x + 0.035, 3.5, 1.59, 'TB'); g.box(x - 0.035, 4.36, 1.6, x + 0.035, 4.43, 1.67, 'BD'); } for (let x = -X + 0.8; x < X; x += 1.3) for (const z of [0.4, 1.0]) g.box(x - 0.06, 3.47, z - 0.06, x + 0.06, 3.5, z + 0.06, 'T'); } for (let x = -X + 0.4; x < X; x += 0.64) g.light(x, 4.4, 1.66, 0.3, 0xffd080, 1.1, (x + 8) / 5 % 1);
    for (let f = 0; f < 3; f++) { const h = [3.5, 3.4, 3.1][f]; g.mat(STUCCO, 0xffffff, WALL); storey(g, -X, X, y, y + h, [-5.7, -2.85, 0, 2.85, 5.7], 1.25, 0.75, h - 1.35, { sur: 0.16, trim: tr, hood: f === 0 ? 'flat' : f === 1 ? 'key' : null, cons: 1, fr: f % 2 ? 0 : 3 }); if (f && L < 2) { g.mat(...tr); g.mould(LEDGE, -X, X, y - 0.1, 0, ''); g.snow(-X, X, 0, 0.14, y + 0.1, 0.06); } y += h; }
    if (L < 2) { g.mat(PAINT, 0x101014, G_BLADE); const bx = 4.28; g.box(bx - 0.16, 5.4, 0.25, bx + 0.16, 12.6, 1.35, ''); for (const s of [1, -1]) g.at(bx + s * 0.17, 0, 0.8, s * Math.PI / 2, () => { g.mat(SIGN, 0xffffff, G_BLADE); g.id = 254; g.poly([[-0.45, 5.6, 0], [0.45, 5.6, 0], [0.45, 12.4, 0], [-0.45, 12.4, 0]], [[1, 0], [1, 1], [0, 1], [0, 0]].map(([a, b]) => [a, b])); g.id = 0; }); g.mat(METAL, 0x3a4044, G_BLADE); for (const q of [6, 12]) g.bar([bx, q, 0], [bx, q, 0.3], 0.08); }
    cornice(g, -X, X, y, { trim: tr }); mansard(g, W, z0 + ZF, y + 0.72, { h1: 0.5, in1: 0.4, h2: 2.0, m: [SLATE], chim: [[-0.3, -0.3], [0.2, -0.45]], wall: [STUCCO, 0xb8b0a8] });
  }); shell(g, W, D - 0.9, y + 0.7, [STUCCO, 0xd0c8c0, WALL]); return y; } };
// 10 Old quay house: stepped gable to the street, loading hatches with a beam
HOUSE.kaihaus = { w: 12, h: 19, tints: [0xffffff, 0xe8d8cc, 0xf0e8dc], make: (g) => {
  const W = 12, X = 6, L = g.lod, z0 = ZF - 0.6, tr = [ASHLAR, 0xd8ccb4], wl = [OLD, 0xffffff, WALL]; let y = 4.0;
  g.at(0, 0, z0, 0, () => {
    shopfront(g, -X, X, 4.0, [['p', 0.8], ['w', 2.4], ['p', 0.6], ['d', 1.6], ['p', 0.6], ['w', 2.4], ['p', 0.8]], { trim: tr, pier: wl, doorCol: 0x24402f, top: 3.0, lampP: 1 });
    const fl = [3.3, 3.2]; fl.forEach((h, f) => { g.mat(...wl); const l = [-4.3, -2.2, 2.2, 4.3].map((x) => ({ x, y: y + 0.8, w: 1.05, h: 1.75, arch: 'seg' })).concat([{ x: 0, y: y + 0.1, w: 1.5, h: 2.45, arch: 'seg' }]); g.wall(-X, X, y, y + h, l); l.forEach((q, i) => { g.mat(...wl); if (i < 4) win(g, q, { pat: 2, fr: 0, d: 0.16, trim: tr, sur: 0 }); else { g.reveal(q, 0, 0.3); door(g, q.x, q.y, q.w, q.h, L ? 0.02 : -0.28, 0x2f5a44); g.mat(...tr); g.box(-0.95, q.y - 0.14, 0, 0.95, q.y, 0.25, 'B'); g.snow(-0.9, 0.9, -0.2, 0.24, q.y, 0.08); } if (L) return; g.mat(BRICK, 0xc8b0a8); const c = arcPts(q, 6), cc = arcPts({ ...q, w: q.w + 0.36, h: q.h + 0.22 }, 6); for (let k = 0; k + 1 < c.length; k++) g.poly([[c[k][0], c[k][1], 0.03], [cc[k][0], cc[k][1], 0.03], [cc[k + 1][0], cc[k + 1][1], 0.03], [c[k + 1][0], c[k + 1][1], 0.03]]); if (i < 4) for (const s of [-1, 1]) { g.mat(WOOD, 0x3f6a54); const a = q.x + s * (q.w / 2 + 0.27); g.box(a - 0.25, q.y, 0.02, a + 0.25, q.y + 1.55, 0.07, 'B'); } }); g.mat(METAL, 0x1c2024); if (!L) for (const x of [-3.25, 3.25]) { g.bar([x - 0.18, y + h - 0.35, 0.06], [x + 0.18, y + h - 0.05, 0.06], 0.05); g.bar([x + 0.18, y + h - 0.35, 0.06], [x - 0.18, y + h - 0.05, 0.06], 0.05); } y += h; });
    const G = 6.6, ns = 6, zb = -0.5; for (let i = 0; i < ns; i++) { const a = X * (1 - i / ns) , ya = y + (G * i) / ns, yb = y + (G * (i + 1)) / ns; g.mat(...wl); const l = i === 1 || i === 0 ? [] : []; g.rect(-a, ya, a, yb, 0); for (const s of [1, -1]) { const p = [[s * a, ya, 0], [s * a, ya, zb], [s * a, yb + 0.25, zb], [s * a, yb + 0.25, 0]]; g.poly(s > 0 ? p : p.reverse()); } const w = X / ns + 0.12; for (const s of [-1, 1]) { const c = s * (a - w / 2 + 0.08); g.mat(...wl); g.box(c - w / 2, yb, zb, c + w / 2, yb + 0.25, 0, 'D'); g.mat(...tr); if (L < 2) { g.box(c - w / 2 - 0.05, yb + 0.25, zb - 0.05, c + w / 2 + 0.05, yb + 0.36, 0.07); g.snow(c - w / 2 - 0.03, c + w / 2 + 0.03, zb, 0.06, yb + 0.36, 0.14); } } }
    if (L < 2) { for (const [x, yy, w, h] of [[-2.1, 0.7, 1, 1.5], [2.1, 0.7, 1, 1.5], [0, 3.6, 0.8, 1.1]]) { g.mat(...tr); win(g, { x, y: y + yy, w, h }, { d: 0.0, sur: 0.12, trim: tr, pat: 2, z: 0.03 }); } g.mat(WOOD, 0x2f5a44); g.rect(-0.75, y + 0.5, 0.75, y + 2.7, 0.03); g.mat(WOOD, 0x4a3626); g.box(-0.14, y + 3.0, -0.2, 0.14, y + 3.3, 1.7); g.snow(-0.14, 0.14, 0, 1.7, y + 3.3, 0.1); g.mat(METAL, 0x15181a); g.bar([0, y + 3.0, 1.45], [0, y + 1.6, 1.45], 0.03); g.box(-0.1, y + 1.4, 1.38, 0.1, y + 1.6, 1.52); if (!L) { g.mat(...tr); g.m = ORN; g.rect(-0.5, y + 5.0, 0.5, y + 6.0, 0.05, ROSE); } }
    // roof runs back from the gable
    const dd = z0 + ZF; g.mat(CLAY, 0xffffff); for (const s of [1, -1]) { const p = [[s * X, y - 0.05, zb], [s * X, y - 0.05, -dd], [0, y + G - 0.2, -dd], [0, y + G - 0.2, zb]]; g.poly(s > 0 ? p : p.reverse()); } g.mat(...wl); g.poly([[X, y, -dd], [-X, y, -dd], [0, y + G - 0.2, -dd]]); chimney(g, 2.2, y + 3.6, -7, 2.2);
  }); shell(g, W, D - 1.0, y, wl); return y; } };
// 11 White villa by the Alster, stands free: portico, hipped roof, belvedere
HOUSE.villa = { w: 20, h: 19, free: true, tints: [0xf6f4ee, 0xf2f0ea, 0xf4ecdc], make: (g) => {
  const W = 17, X = 8.5, L = g.lod, dz = 5.4, wl = [STUCCO, 0xffffff, WALL], tr = [STUCCO, 0xffffff, TRIM], y0 = 1.3; const face = (w, xs, front) => {
    const Y = w / 2; g.mat(ASHLAR, 0xb8b4ac); g.rect(-Y, 0, Y, y0, 0.06); g.mat(...tr); g.mould(LEDGE, -Y, Y, y0 - 0.1, 0.05, 'LR'); for (let f = 0; f < 2; f++) { const y = y0 + f * 4.1; g.mat(...(f ? wl : [RUST, 0xffffff, WALL])); const l = xs.map((x) => ({ x, y: y + (front && x === 0 && !f ? 0.05 : 0.8), w: 1.3, h: front && x === 0 && !f ? 3.2 : 2.35, arch: f ? null : 'round' })); g.wall(-Y, Y, y, y + 4.1, l); l.forEach((q) => { g.mat(...wl); if (front && q.x === 0 && !f) { g.reveal(q, 0, 0.3); door(g, 0, q.y, q.w, q.h, L ? 0.02 : -0.28, 0x2a3f36); } else win(g, q, { hood: f ? (q.x % 2 ? 'tri' : 'flat') : 'key', sur: 0.18, trim: tr, cons: 1 }); }); if (L < 2) { g.mat(...tr); if (f) { g.mould(BAND, -Y, Y, y - 0.15, 0, 'LR'); g.snow(-Y, Y, 0, 0.14, y + 0.12, 0.06); } for (const s of [-1, 1]) pilaster(g, s * (Y - 0.35), y + 0.15, y + 3.85, 0.55, 0.1, { trim: tr, cap: f ? CORINTH : IONIC }); } } cornice(g, -Y, Y, y0 + 8.2, { trim: tr, ends: 'LR' }); };
  g.at(0, 0, dz, 0, () => { face(W, [-6.4, -3.4, 0, 3.4, 6.4], true); if (L < 2) { const ph = y0 + 4.1; g.mat(ASHLAR, 0xc8c4bc); for (let i = 0; i < 7; i++) g.box(-3.0, 0, 0, 3.0, y0 - i * 0.186, 2.1 + i * 0.32, 'BD'); g.snow(-2.9, -1.4, 0.2, 4.0, y0 - 1.2, 0.05); for (const x of [-2.5, -1.35, 1.35, 2.5]) { g.mat(...tr); g.lathe(x, y0, 1.7, [[0.32, 0], [0.32, 0.12], [0.26, 0.2], [0.25, 1.4], [0.21, 3.2]], 14); g.box(x - 0.34, y0 + 3.55, 1.36, x + 0.34, y0 + 3.7, 2.04); g.m = ORN; for (let k = 0; k < 4; k++) g.at(x, 0, 1.7, (k * Math.PI) / 2, () => g.rect(-0.32, y0 + 3.12, 0.32, y0 + 3.6, 0.28, IONIC)); } g.mat(...tr); g.box(-2.95, ph - 0.4, 0, 2.95, ph - 0.05, 2.1, 'B'); g.mould(BAND, -2.95, 2.95, ph - 0.06, 2.1, 'LR'); balcony(g, 0, ph + 0.25, 5.9, { d: 2.1, rail: 4, trim: tr }); g.light(0, y0 + 2.9, 1.6, 2.4, 0xffc27a, 0.8); g.mat(GLOW, 0xffd8a0, 0, 210); g.lathe(0, y0 + 2.7, 1.5, [[0.06, 0], [0.17, 0.12], [0.13, 0.5], [0.03, 0.56]], 6); } });
  g.at(0, 0, -dz, Math.PI, () => face(W, [-6.4, -3.4, 0, 3.4, 6.4], false)); for (const s of [1, -1]) g.at(s * X, 0, 0, s * Math.PI / 2, () => face(dz * 2, [-3.4, 0, 3.4], false));
  const y = y0 + 8.95, r = 3.4, e = 0.75, rx = X - dz; g.mat(SLATE); const A = [[-X - e, y, dz + e], [X + e, y, dz + e], [X + e, y, -dz - e], [-X - e, y, -dz - e]], R0 = [-rx, y + r, 0], R1 = [rx, y + r, 0]; g.poly([A[0], A[1], R1, R0]); g.poly([A[2], A[3], R0, R1]); g.poly([A[1], A[2], R1]); g.poly([A[3], A[0], R0]);
  if (L < 2) { g.at(0, y + 1.6, 0, 0, () => { for (let k = 0; k < 4; k++) g.at(0, 0, 0, (k * Math.PI) / 2, () => { g.mat(...wl); storey(g, -2, 2, 0, 3.2, [-1, 1], 0.95, 0.9, 1.7, { z: 2, arch: 'round', sur: 0.14, trim: tr }); g.at(0, 0, 2, 0, () => { g.mat(...tr); g.mould(CORN.map(([a, b]) => [a * 0.6, b * 0.6]), -2, 2, 3.2, 0, 'LR'); g.snow(-2.3, 2.3, 0, 0.48, 3.64, 0.14); }); }); g.mat(COPPER); g.lathe(0, 3.6, 0, [[3.4, 0], [1.2, 1.3], [0.12, 2.2]], 4, false, Math.PI / 4); g.mat(METAL, 0xc8a050); g.cyl(0, 5.8, 0, 0.05, 2.2, 6, 0.02); }); chimney(g, -5, y + 1.2, -1.5, 2.6, 1.1, 0.7, STUCCO); chimney(g, 5, y + 1.2, 1.5, 2.6, 1.1, 0.7, STUCCO); g.at(0, 0, dz, 0, () => { for (const x of [-5.4, 5.4]) dormer(g, x, y + 0.5, -0.6, 1.2, 1.4, { back: 1.9 }); }); } return y; } };
// 12 Sandstone commercial palace of the inner city: arcade, tall glazed bays, copper mansard
HOUSE.sandstein = { w: 20, h: 26, tints: [0xe6d8bc, 0xd8ccb8, 0xe0d0c0], make: (g) => {
  const W = 20, X = 10, L = g.lod, z0 = ZF - 0.7, wl = [ASHLAR, 0xffffff, WALL], tr = [ASHLAR, 0xfff6e8, WALL]; let y = 5.0; const n = 4, p = W / n;
  g.at(0, 0, z0, 0, () => {
    shopfront(g, -X, X, 5.0, [['p', 0.9], ['w', 3.6], ['p', 0.9], ['w', 1.6], ['d', 1.6], ['p', 0.9], ['h', 1.7], ['w', 1.9], ['p', 0.9], ['w', 3.6], ['p', 0.9]], { trim: tr, pier: wl, doorCol: 0x3a2a20, stall: ASHLAR, top: 3.7, lampP: 1, awning: true }); const xs = [-1.5, -0.5, 0.5, 1.5].map((q) => q * p);
    for (let f = 0; f < 3; f++) { const h = [4.3, 4.0, 4.0][f]; g.mat(...wl); const l = xs.map((x) => ({ x, y: y + 0.55, w: 3.3, h: h - 0.95, arch: f === 2 ? 'round' : null })); if (f === 2) l.forEach((q) => { q.h = h - 0.5; q.arch = 'seg'; }); g.wall(-X, X, y, y + h, l); for (const q of l) { g.mat(...wl); win(g, q, { pat: 4, fr: 1, kind: 1, d: 0.42, sur: 0.16, trim: tr }); if (!L) { g.mat(METAL, 0x2b4a3a); for (const e of [-0.62, 0.62]) g.box(q.x + e - 0.05, q.y, -0.42, q.x + e + 0.05, q.y + q.h - (q.arch ? 0.25 : 0), -0.26, 'BTD'); g.m = ORN; g.c = [...hex(0xfff6e8), 255]; g.s = WALL; g.frieze(FESTOON, q.x - 1.6, q.x + 1.6, y + 0.02, y + 0.42, 0.04, 6.4); } } if (f && L < 2) { g.mat(...tr); g.mould(LEDGE, -X, X, y - 0.1, 0, ''); } y += h; }
    if (L < 2) for (let i = 0; i <= n; i++) { const x = clamp((i - n / 2) * p, -X + 0.5, X - 0.5); g.mat(...tr); g.lathe(x, 5.05, 0.1, [[0.5, 0], [0.5, 0.3], [0.4, 0.42], [0.38, 4], [0.33, y - 5.05 - 1.1]], 12, true, 0, -Math.PI / 2, Math.PI / 2); g.m = ORN; g.rect(x - 0.55, y - 1.15, x + 0.55, y - 0.2, 0.52, CORINTH); g.mat(...tr); g.box(x - 0.5, y - 0.2, 0, x + 0.5, y, 0.6, 'B'); }
    cornice(g, -X, X, y, { trim: tr, frow: EGG }); g.mat(ORN, 0xfff6e8, WALL); if (L < 2) for (let x = -X; x < X - 0.1; x += 2) g.rect(x, y + 0.74, x + 2, y + 1.7, 0.45, RAIL[4]); g.mat(...tr); g.box(-X, y + 1.66, 0.32, X, y + 1.8, 0.56); g.snow(-X, X, 0.32, 0.56, y + 1.8, 0.12); if (L < 2) for (const x of [-X + 0.4, -p, 0, p, X - 0.4]) { g.mat(...tr); g.box(x - 0.3, y + 0.74, 0.2, x + 0.3, y + 1.9, 0.66, 'D'); g.lathe(x, y + 1.9, 0.43, [[0.16, 0], [0.1, 0.1], [0.3, 0.35], [0.28, 0.55], [0.08, 0.72], [0.12, 0.85], [0.02, 1.05]], 8); }
    mansard(g, W, z0 + ZF, y + 0.74, { h1: 3.4, in1: 1.5, h2: 1.2, m: [COPPER], dormers: 4, dw: 1.7, dh: 2.0, dstyle: 'arch', wall: [ASHLAR, 0xd8ccb8] });
  }); shell(g, W, D - 1.3, y + 0.7, wl); return y; } };

export const KINDS = Object.entries(HOUSE).map(([name, k]) => ({ name, width: k.w, height: k.h, depth: D, free: !!k.free, tints: k.tints }));

// ---- Material: one shader for everything ------------------------------------
const TEX = { tC: { value: null }, tN: { value: null }, tP: { value: null }, tO: { value: null } };
const UU = { uWin: { value: 1 }, uSnowA: { value: 0.75 } };
const VS_HEAD = `#include <common>
attribute vec4 aM, aC; attribute float aO;
#ifdef USE_INSTANCING
attribute vec4 iA, iB; flat varying vec4 vIA, vIB;
#endif
flat varying vec4 vM, vK; varying vec2 vU; varying float vAo; varying vec3 vT3, vB3, vVt, vLP, vWP, vWN; uniform float uSnowA;`;
const VS_BODY = `#include <begin_vertex>
 vM=vec4(aM.x,0.,aM.zw); vK=aC; vU=uv; vAo=aO; vLP=position; float grp=floor(aM.w/8.);
 vec3 n0=normalize(normal), t0=abs(n0.y)>.95?vec3(1.,0.,0.):normalize(vec3(n0.z,0.,-n0.x)), b0=cross(n0,t0); mat3 bim=mat3(1.);
#ifdef USE_INSTANCING
 vIA=iA; vIB=iB; bim=mat3(instanceMatrix); float fl=floor(iB.w/16.); if((grp==1.&&mod(fl,2.)<1.)||(grp==2.&&mod(floor(fl/2.),2.)<1.)||(grp==3.&&mod(floor(fl/4.),2.)<1.)) transformed=vec3(0.,-60.,0.);
#endif
 if(grp==4.&&uSnowA<.05) transformed=vec3(0.,-60.,0.);
 vT3=normalMatrix*(bim*t0); vB3=normalMatrix*(bim*b0); vWN=mat3(modelMatrix)*(bim*n0);`;
const VS_END = `#include <project_vertex>
 { vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
 q=instanceMatrix*q;
#endif
 vWP=(modelMatrix*q).xyz; vec3 V=-mvPosition.xyz; vVt=vec3(dot(V,normalize(vT3)),dot(V,normalize(vB3)),dot(V,normalize(normalMatrix*(bim*n0)))); }`;
const FS_HEAD = `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray tC,tN,tP; uniform sampler2D tO,uNoise; uniform float uWin,uNight,uSnowA,uTime; uniform vec4 uFlood;
#ifdef USE_INSTANCING
flat varying vec4 vIA, vIB;
#else
const vec4 vIA=vec4(1.,1.,1.,.37), vIB=vec4(.25,.07,.05,32.);
#endif
flat varying vec4 vM, vK; varying vec2 vU; varying float vAo; varying vec3 vT3, vB3, vVt, vLP, vWP, vWN;
const float SZ[16]=float[16](${SIZE.map((q) => q.toFixed(2)).join(',')});
float bRough, bMetal, bAo, bGlass; vec3 bN, bEm;
vec4 h4(vec2 p){ vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099)+vec4(.13,.37,.71,.93)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
float ln(float x,float w,float a){ return 1.-smoothstep(w-a,w+a,abs(x)); }
vec3 frameCol(float k){ return k<.5?vec3(.80,.77,.70):k<1.5?vec3(.025,.075,.05):k<2.5?vec3(.07,.035,.018):k<3.5?vec3(.03,.035,.04):k<4.5?vec3(.10,.015,.015):k<5.5?vIB.rgb:vec3(.40,.44,.47); }
// Looks through the pane into a painted room: returns its colour, sets albedo, frame cover and glow
void pane(bool shop, inout vec3 alb){
  vec2 sz=vK.rg*255./16., cell=floor(min(vU,vU*.9999)), f=vU*.9999-cell, p=f*sz; float k=floor(vK.b*255.+.5), pat=mod(k,16.), kind=floor(k/16.), fr=floor(vK.a*255.+.5);
  float seed=vIA.w*61.; vec4 h=h4(vec2(vM.z+cell.x*17.3+seed*3.7,cell.y*29.1+seed+vM.z*.31)), h2=h4(h.xy*91.+3.);
  vec2 dx=dFdx(vU)*sz, dy=dFdy(vU)*sz; float a=clamp(length(vec2(length(dx),length(dy))),.002,.3);
  // frame and glazing bars
  vec2 e=min(p,sz-p); float c=1.-smoothstep(.055-a,.055+a,min(e.x,e.y)); float X=p.x-sz.x*.5, T=p.y-sz.y*.68;
  if(pat<1.5){ c=max(c,max(ln(T,.045,a),ln(X,T<0.?.045:.03,a))); if(pat>.5&&T>0.){ c=max(c,ln(mod(X+.0001,sz.x*.25)-sz.x*.125,.012,a)); c=max(c,ln(T-sz.y*.16,.012,a)); } }
  else if(pat<2.5){ vec2 n=max(vec2(2.),floor(sz/vec2(.42,.45)+.5)); if(mod(n.x,2.)>.5)n.x+=1.; vec2 g=(fract(f*n)-.5)*sz/n; vec2 q=abs(abs(g)-sz/n*.5); c=max(c,max(1.-smoothstep(.016-a,.016+a,min(q.x,q.y)),ln(X,.04,a))); }
  else if(pat<3.5){} else if(pat<4.5){ c=max(c,ln(abs(X)-sz.x*.19,.045,a)); if(sz.y>2.)c=max(c,ln(p.y-sz.y*.74,.045,a)); }
  else if(pat<5.5){ c=1.-smoothstep(.035-a,.035+a,min(e.x,e.y)); }
  else if(pat<6.5){ c=max(c,ln(X,.045,a)); float n=floor(sz.y/.36+.5); c=max(c,1.-smoothstep(.016-a,.016+a,abs(abs(fract(f.y*n)-.5)-.5)*sz.y/n)); if(sz.x>1.8)c=max(c,ln(abs(X)-sz.x*.25,.035,a)); }
  else c=1.-smoothstep(.04-a,.04+a,min(e.x,e.y));
  // ray into the room
  vec3 v=normalize(vVt), d=-v; d.z=min(d.z,-.04); float st=floor(mod(vIB.w,16.)), R=shop?4.6:3.6, HH=shop?2.9:3.1, DD=shop?3.6:4., DC=shop?4.6:3.6; if(shop) R=max(R,sz.x); else if(sz.x>3.) R=sz.x*1.05;
  vec3 o=vec3(p.x-sz.x*.5+(shop||sz.x>3.?0.:(h.x-.5)*(R-sz.x)*.8),p.y+(shop?.35:sz.y>2.7?.05:.7),0.); if(!shop) HH=max(HH,sz.y+.8); else HH=max(HH,sz.y+.4); float mir=h.y<.5?-1.:1.; 
  vec3 id=1./d; float tx=((d.x>0.?R*.5:-R*.5)-o.x)*id.x, ty=((d.y>0.?HH:0.)-o.y)*id.y, tz=-DD*id.z, t=min(min(tx,ty),tz); vec3 q=o+d*t; float s=DC/(DC-q.z); vec2 uvR=vec2(q.x*s/R*(shop?1.:mir)+.5,(q.y-HH*.5)*s/HH+.5); uvR=clamp(uvR,.004,.996);
  float lit, gain=1.; vec3 room; vec2 gs=vec2(1./(R*(shop?2.:4.)),1./(HH*4.))*.7;
  if(shop){ float r=mod(st,8.); vec2 cl=vec2(mod(r,2.),3.-floor(r*.5)); room=textureGrad(tP,vec3((cl+uvR)*vec2(.5,.25),1.),dx*gs,dy*gs).rgb; lit=step(h.z,.96); gain=1.15; }
  else { float r=kind>1.5&&kind<2.5?6.:kind>.5&&kind<1.5?(h.w<.7?(h.w<.35?5.:14.):0.):floor(h2.x*16.); if(kind<.5&&(r==5.||r==14.||r==6.)) r=mod(r+2.,16.); vec2 cl=vec2(mod(r,4.),3.-floor(r*.25)); room=textureGrad(tP,vec3((cl+uvR)*.25,0.),dx*gs,dy*gs).rgb; lit=step(h.z,kind>2.5?0.:kind>1.5?.95:kind>.5?.45:.60); gain=mix(.5,1.25,h.w*h.w); room*=mix(vec3(1.,.86,.70),vec3(1.,.98,.95),h2.z); }
  // curtains, stars and candles right behind the glass
  float m=0.; vec3 cu=vec3(0.); if(!shop&&kind<.5&&sz.x<3.4){ float fi=floor(h2.y*11.); if(fi<8.){ vec2 u=clamp((p+d.xy/-d.z*.09)/sz,.003,.997); vec2 cl=vec2(mod(fi,4.),1.-floor(fi*.25)); vec2 g2=dx/sz*.25*.7,g3=dy/sz*.25*.7; vec2 u2=(cl+u)*.25; cu=textureGrad(tP,vec3(u2+vec2(0.,.5),3.),g2,g3).rgb; m=textureGrad(tP,vec3(u2,3.),g2,g3).r; } }
  vec3 g=mix(room*lit*gain,cu*mix(.12,1.15,lit),m); bEm=g*uWin*(1.-c)*(shop?.95:.85); alb=mix(room*.05+cu*m*.42,frameCol(fr),c);
  float sno=uSnowA*smoothstep(.10,.03,p.y+.05*texture2D(uNoise,vec2(p.x*.7+h.x,h.y)).r-.02*step(.5,h.w))*step(.3,h.w); if(!shop){ alb=mix(alb,vec3(.8,.85,.92),sno*(1.-c)); bEm*=1.-sno*.85; }
  bGlass=(1.-c)*(1.-sno*.9); bRough=mix(.5,.05,bGlass); bMetal=0.; vec2 w=(h.xy-.5)*.035+(texture2D(uNoise,p*.11+h.zw).rg-.5)*.03; bN=normalize(vec3(w*bGlass,1.));
}`;
const FS_MAP = `
 int mt=int(vM.x+.5); float sl=mod(vM.w+.5,8.); sl=floor(sl); vec3 base=pow(vK.rgb,vec3(2.2)); if(sl==1.) base*=vIA.rgb; else if(sl==2.) base*=mix(vIA.rgb,vec3(.86,.83,.76),.6); else if(sl==3.) base*=vIB.rgb;
 bRough=.8; bMetal=0.; bAo=vAo; bGlass=0.; bN=vec3(0.,0.,1.); bEm=vec3(0.); vec3 alb=base; vec3 wn=normalize(vWN); float mac=texture2D(uNoise,vLP.xy*.045+vLP.z*.03+vIA.w).r;
 if(mt<32){
   vec2 u=vU/SZ[mt]+(mt==10?vec2(0.):vec2(vIA.w*7.)); vec3 nn=texture(tN,vec3(u,float(mt))).rgb; alb=texture(tC,vec3(u,float(mt))).rgb*base; bN.xy=nn.xy*2.-1.; bN.z=sqrt(max(.05,1.-dot(bN.xy,bN.xy))); bRough=nn.z;
   if(mt!=10){ alb*=mix(.80,1.12,mac); // rain streaks under ledges, damp foot, soot
     float st=texture2D(uNoise,vec2(vU.x*.31+vIA.w,vU.y*.018)).g, dirt=smoothstep(.95,.35,vAo)*.55+smoothstep(.52,.75,st)*.28*step(abs(wn.y),.5); dirt+=smoothstep(1.4,0.,vLP.y)*.35*texture2D(uNoise,vU*.13).g; alb*=mix(vec3(1.),vec3(.40,.37,.34),clamp(dirt,0.,.8)); }
   else { bRough=.72; }
 } else if(mt==32||mt==33) pane(mt==33,alb);
 else if(mt==34||mt==40){ vec3 t=texture2D(tO,vU).rgb; if(t.b<.17) discard; bN.xy=t.xy*2.-1.; bN.z=sqrt(max(.05,1.-dot(bN.xy,bN.xy))); float o=smoothstep(.15,1.,t.b); bAo*=mix(.45,1.,o); alb=base*mix(mt==40?.9:.62,1.,o)*mix(.85,1.08,mac); bRough=mt==40?.5:.82; bMetal=mt==40?.6:0.; if(!gl_FrontFacing) bN.xy=-bN.xy; }
 else if(mt==35){ float id=vM.z; vec2 u=vU; float ne=0.; if(id<199.5||id>252.5){ float c=id; if(id>254.5) c=mod(floor(mod(vIB.w,16.)),8.)*2.+step(.5,fract(vIA.w*13.)); else if(id>253.5) c=16.+floor(fract(vIA.w*7.3)*8.); else if(id>252.5) c=16.+floor(fract(vIA.w*7.3+.45)*8.); u=vec2((mod(c,2.)+clamp(vU.x,.002,.998))*.5,(15.-floor(c*.5)+clamp(vU.y,.02,.98))/16.); ne=step(15.5,c)*step(c,23.5); }
   alb=texture(tP,vec3(u,2.)).rgb; bEm=alb*(ne>.5?1.1+uNight*2.2:.06+uWin*.42*step(id,253.)+(id>254.5?uNight*.42:0.)); bRough=.35; alb*=ne>.5?.2:.9; }
 else if(mt==36){ bEm=base*vK.a*(.35+uWin*1.7)*(vK.a<.1?0.:1.)*2.2; if(vK.a<.1){ alb=vec3(.55,.68,.78); bRough=.08; } }
 else if(mt==37){ float s=step(.5,fract(vU.x*1.55)); alb=mix(base,vec3(.72,.69,.62),s*step(.35,fract(vIA.w*5.7)))*mix(.8,1.05,mac); bRough=.95; }
 else if(mt==38){ bMetal=.7; bRough=.38+.25*mac; alb=base*mix(.75,1.05,mac); }
 // snow settles on whatever looks up
 if(mt<32&&mt!=10&&uSnowA>.02){ float up=wn.y+bN.y*.18*step(.2,wn.y); float k=smoothstep(.30,.62,up+(mac-.5)*.75+uSnowA*.55-.42)*step(.12,wn.y); k*=smoothstep(0.,.25,uSnowA); alb=mix(alb,vec3(.80,.85,.92)*mix(.9,1.03,texture2D(uNoise,vU*.4).g),k); bRough=mix(bRough,.7,k); bN=normalize(mix(bN,vec3((texture(tN,vec3(vU*.5,10.)).xy*2.-1.)*.6,1.),k*.9)); bAo=mix(bAo,1.,k*.4); }
 diffuseColor.rgb=alb;`;
const FS_NORMAL = `normal=normalize(normalize(vT3)*bN.x+normalize(vB3)*bN.y+normal*bN.z);`;
const FS_EMIT = `totalEmissiveRadiance=bEm;
 { // light thrown up from street lamps, shop windows and, for landmarks, floodlights
   vec3 N=normalize(inverseTransformDirection(normal,viewMatrix)); float side=1.-abs(N.y), sp=.55+.45*sin(dot(vWP.xz,vec2(.21,.23))); vec3 E=vec3(1.,.60,.30)*uNight*(.10*exp(-max(vLP.y,0.)*.05)+.55*sp*exp(-max(vLP.y-1.,0.)*.17))*(.75-.45*N.y);
   vec2 H=normalize(vWN.xz+1e-4); E+=uFlood.rgb*uNight*(.12+.95*max(0.,dot(N,normalize(vec3(H.x,-.85,H.y)))))*mix(1.,.45,clamp(vLP.y/uFlood.w,0.,1.));
   totalEmissiveRadiance+=diffuseColor.rgb*E*bAo*(1.-bGlass); }`;
const FS_ENV = `#include <lights_fragment_maps>
 if(bGlass>.01){ vec3 Rw=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix); float az=atan(Rw.x,Rw.z)*14.; float sk=.28+.10*fract(sin(floor(az)*12.9)*437.5)+.06*fract(sin(floor(az*2.3)*7.1)*91.7); float o=smoothstep(sk-.02,sk+.03,Rw.y); radiance=mix(vec3(dot(radiance,vec3(.33)))*vec3(.20,.17,.15),radiance,mix(1.,mix(.0,1.,o),bGlass)); }`;
const FS_AO = `#include <lights_fragment_end>
 reflectedLight.indirectDiffuse*=bAo; reflectedLight.indirectSpecular*=mix(1.,bAo,.8*(1.-bGlass)); reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(.1,.6,bAo));`;
function material(flood) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.FrontSide }); const fl = { value: flood || new THREE.Vector4(0, 0, 0, 30) }; m.userData.flood = fl;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, TEX, UU, { uNoise: GU.noise, uNight: GU.night, uTime: GU.time, uFlood: fl });
    s.vertexShader = s.vertexShader.replace('#include <common>', VS_HEAD).replace('#include <begin_vertex>', VS_BODY).replace('#include <project_vertex>', VS_END);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FS_HEAD).replace('#include <map_fragment>', FS_MAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(bRough,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=bMetal;').replace('#include <normal_fragment_maps>', FS_NORMAL).replace('#include <emissivemap_fragment>', FS_EMIT).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor=mix(material.specularColor,vec3(.10,.105,.11),bGlass);').replace('#include <lights_fragment_maps>', FS_ENV).replace('#include <lights_fragment_end>', FS_AO);
  }; m.customProgramCacheKey = () => 'bld'; return m;
}
let MAT = null, DEPTH = null, AO = null; const GEO = new Map();
// Railings must not throw solid shadows: the depth pass drops them.
function depthMat() { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n if(aM.x>33.5&&aM.x!=37.&&aM.x!=38.) transformed=vec3(0.,-60.,0.);'); }; d.customProgramCacheKey = () => 'bldd'; return d; }

async function pixels(url, size) { const b = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, size, size); b.close(); return x; }
const flip = (d, w, h) => { const o = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) o.set(d.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); return o; };
function array(data, size, n, srgb) { const t = new THREE.DataArrayTexture(data, size, size, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Q.level ? 8 : 2; t.unpackAlignment = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; }
export async function loadBuildings(base = 'assets/buildings/') {
  if (MAT) return; const S = Q.level ? 512 : 256, P = Q.level ? 2048 : 1024;
  const sheet = async (f) => { const x = await pixels(base + f, S * 4), o = new Uint8Array(S * S * 4 * 16); for (let i = 0; i < 16; i++) o.set(flip(x.getImageData((i % 4) * S, (i >> 2) * S, S, S).data, S, S), i * S * S * 4); return o; };
  const [c, n, orns, ao, ...ph] = await Promise.all([sheet('tiles_c.webp'), sheet('tiles_n.webp'), pixels(base + 'ornaments.webp', P), fetch(base + 'ao.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null), ...['rooms', 'shops', 'signs', 'fronts'].map((f) => pixels(base + f + '.webp', P))]);
  TEX.tC.value = array(c, S, 16, true); TEX.tN.value = array(n, S, 16, false); const all = new Uint8Array(P * P * 4 * 4); ph.forEach((x, i) => all.set(flip(x.getImageData(0, 0, P, P).data, P, P), i * P * P * 4)); TEX.tP.value = array(all, P, 4, true);
  const o = new THREE.CanvasTexture(orns.canvas); o.colorSpace = THREE.NoColorSpace; o.wrapS = THREE.RepeatWrapping; o.anisotropy = Q.level ? 8 : 2; TEX.tO.value = o; setAO(ao); MAT = material(); DEPTH = depthMat();
}
// ao.bin: header length, JSON { name: [offset, count] }, then one byte per vertex.
function setAO(buf) { if (!buf) return; const n = new DataView(buf).getUint32(0, true); AO = { dir: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), data: new Uint8Array(buf, 4 + n) }; }
// Grows one model at one level of detail, with its baked occlusion.
export function model(name, lod) {
  const key = name + lod; if (GEO.has(key)) return GEO.get(key); const g = new Geo(lod); (HOUSE[name] || LAND[name]).make(g); const geo = g.geometry(), n = g.P.length / 3, a = AO && AO.dir[key]; geo.setAttribute('aO', new THREE.BufferAttribute(a && a[1] === n ? AO.data.subarray(a[0], a[0] + n) : new Uint8Array(n).fill(255), 1, true)); if (AO && !(a && a[1] === n)) console.warn('buildings: no occlusion for', key); geo.computeBoundingSphere(); geo.computeBoundingBox(); const r = { geo, lights: g.lights }; GEO.set(key, r); return r;
}
export const setWindows = (level) => { UU.uWin.value = level; };
export const setSnow = (level) => { UU.uSnowA.value = level; };

const ACCENTS = [0x7a1f1c, 0x1f4a34, 0x1c3560, 0x8a5a1c, 0x3a2430, 0x23383c, 0x6a2a16, 0x2c2c30], SHOPS = ['bakery', 'coffee', 'books', 'toys', 'flowers', 'bar', 'kiosk', 'fashion'];
const DIST = [[0, 0, 0], [34, 55, 72], [85, 130, 170]], MX = new THREE.Matrix4(), SV = new THREE.Vector3(), COL = new THREE.Color(), SP = new THREE.Sphere(), PM = new THREE.Matrix4(), FRU = new THREE.Frustum();
// Collects houses, draws them instanced per type and level of detail.
export class Houses {
  constructor() { this.list = []; this.sets = {}; this.group = new THREE.Group(); this.group.name = 'houses'; }
  // matrix: ground centre of the footprint, front towards local +z. width stretches the type a little so that streets close up.
  add(kind, matrix, { width, seed = Math.random(), shop, tint, accent, xmas, awning } = {}) {
    const K = HOUSE[kind], r = rng(Math.floor(seed * 1e6) + 7), m = matrix.clone().scale(SV.set(width ? width / K.w : 1, 1, 1)); const sh = typeof shop === 'string' ? Math.max(0, SHOPS.indexOf(shop)) : shop ?? (kind === 'kiez' ? 5 : Math.floor(r() * 8)); COL.set(tint ?? K.tints[Math.floor(r() * K.tints.length)]); const a = [COL.r, COL.g, COL.b, (seed * 0.97 + 0.013) % 1]; COL.set(accent ?? ACCENTS[Math.floor(r() * ACCENTS.length)]); const aw = awning ?? r() < 0.45, fl = (aw ? 1 : 0) + ((xmas ?? !aw) ? 2 : 0) + 4;
    this.list.push({ kind, m, a, b: [COL.r, COL.g, COL.b, sh + 16 * fl], fl, p: new THREE.Vector3().setFromMatrixPosition(m), lod: -1 }); return this;
  }
  build(group) {
    const by = {}; for (const h of this.list) (by[h.kind] = by[h.kind] || []).push(h);
    for (const k in by) this.sets[k] = [0, 1, 2].map((l) => { const { geo } = model(k, l), g = new THREE.BufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); const n = by[k].length; for (const a of ['iA', 'iB']) { const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, at); } const m = new THREE.InstancedMesh(g, MAT, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = l < 2; m.receiveShadow = l < 2; m.customDepthMaterial = DEPTH; m.name = 'house_' + k + l; this.group.add(m); return m; });
    if (GM.lights) { const p = [], c = [], a = []; for (const h of this.list) { MX.copy(this.group.matrixWorld).multiply(h.m); for (const [x, y, z, size, col, kk, tw, grp] of model(h.kind, 0).lights) { if (grp === 2 && !(h.fl & 2) || grp === 1 && !(h.fl & 1)) continue; SV.set(x, y, z).applyMatrix4(h.m); p.push(SV.x, SV.y, SV.z); COL.set(col); c.push(COL.r * kk, COL.g * kk, COL.b * kk); a.push(size, tw < 0 ? -1 : (tw + h.a[3]) % 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(a, 2)); const pt = new THREE.Points(g, GM.lights); pt.name = 'houselights'; this.points = pt; this.group.add(pt); }
    if (group) group.add(this.group); this.lod(new THREE.Vector3()); return this.group;
  }
  // Call when the camera has moved. With a camera, houses outside the view (and too far to throw a shadow into it) are skipped.
  lod(position, camera) {
    const q = Q.level ?? 2; if (camera) { camera.updateMatrixWorld(); PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); FRU.setFromProjectionMatrix(PM); }
    const n = {}; for (const k in this.sets) n[k] = [0, 0, 0]; this.group.updateWorldMatrix(true, false); const inv = PM.copy(this.group.matrixWorld);
    for (const h of this.list) { SP.center.copy(h.p).applyMatrix4(inv); const d = SP.center.distanceTo(position); SP.center.y += 11; SP.radius = 18; const s = 1 + (h.lod === 0 ? 0.08 : 0); if (camera && d > 45 && !FRU.intersectsSphere(SP)) { h.lod = -1; continue; } const l = d < DIST[1][q] * s ? 0 : d < DIST[2][q] ? 1 : 2; h.lod = l; const m = this.sets[h.kind][l], i = n[h.kind][l]++; m.setMatrixAt(i, h.m); m.geometry.attributes.iA.array.set(h.a, i * 4); m.geometry.attributes.iB.array.set(h.b, i * 4); }
    for (const k in this.sets) this.sets[k].forEach((m, l) => { m.count = n[k][l]; m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iA.needsUpdate = true; m.geometry.attributes.iB.needsUpdate = true; } });
  }
}

// ---- Landmarks --------------------------------------------------------------
const LAND = {};
export function landmark() { return new THREE.Group(); }
export const NAMES = () => [...Object.keys(HOUSE), ...Object.keys(LAND)];
