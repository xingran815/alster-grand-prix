// Masonry for landmark files: walls with arches, columns, broken edges, roofs, and how stone ages. For the geometry kit of src/buildings.js.
// landmarks.js holds the first version of most of these for itself; it could take them from here.
import * as K from '../../buildings.js';
import { TAU, clamp, lerp, smooth } from '../../util.js';

const { STUCCO, ASHLAR, TUFF, CLAY, ORN, PAINT } = K, PI = Math.PI;
export const TRAV = [ASHLAR, 0xf6eadb], PALE = [STUCCO, 0xfff4e6], BRICKS = [TUFF, 0xdcb090], CORE = [TUFF, 0xe0c4a4], TILES = [CLAY, 0xffd8b4], DARK = [PAINT, 0x2e2620];
export const n3 = (g, a, b, c) => [a, b, c][g.lod];
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
// Multiplies the colour of each face by fn(x, y, z, ny) at its middle: the shader shows one colour for each triangle, so all corners of a face get the same
export function weather(g, fn, w = 0.25) {
  const I = g.I.a, P = g.P.a, A = g.C.a, V = []; for (let i = 0, n = g.I.length; i < n;) { const k = I[i]; V.length = 0; V.push(k, I[i + 1]); while (i < n && I[i] === k) { V.push(I[i + 2]); i += 3; }
    let x = 0, y = 0, z = 0; for (const v of V) { x += P[v * 3]; y += P[v * 3 + 1]; z += P[v * 3 + 2]; } const q = fn(x / V.length, y / V.length, z / V.length, g.N.a[k * 3 + 1]), warm = 1 - (1 - q) * w; for (const v of V) { A[v * 4] = clamp(A[v * 4] * q * (2 - warm), 0, 255); A[v * 4 + 1] = clamp(A[v * 4 + 1] * q, 0, 255); A[v * 4 + 2] = clamp(A[v * 4 + 2] * q * warm, 0, 255); } }
}
export const verts = (g) => g.P.length / 3;

// Wall with one arched opening right through it: front, back and the inside of the arch. Gives back the first corner of the inside. o: { y, w, h } opening, d: thickness, seg: pieces of the arch
export function arcade(g, w, y0, y1, o, d, seg, back = true) {
  const r = o.w / 2, ys = o.y + o.h - r, arc = Array.from({ length: seg + 1 }, (_, i) => [Math.cos(i / seg * PI) * r, ys + Math.sin(i / seg * PI) * r]);
  const side = (z) => { g.rect(-w / 2, y0, -r, y1, z); g.rect(r, y0, w / 2, y1, z); if (o.y > y0 + 0.01) g.rect(-r, y0, r, o.y, z); for (let i = 0; i < seg; i++) g.poly([[arc[i + 1][0], arc[i + 1][1], z], [arc[i][0], arc[i][1], z], [arc[i][0], y1, z], [arc[i + 1][0], y1, z]]); };
  side(0); if (back) g.at(0, 0, -d, PI, () => side(0)); const v0 = verts(g);
  g.poly([[-r, o.y, 0], [-r, o.y, -d], [-r, ys, -d], [-r, ys, 0]]); g.poly([[r, o.y, -d], [r, o.y, 0], [r, ys, 0], [r, ys, -d]]); g.poly([[-r, o.y, 0], [r, o.y, 0], [r, o.y, -d], [-r, o.y, -d]]);
  for (let i = 0; i < seg; i++) g.poly([[arc[i][0], arc[i][1], 0], [arc[i + 1][0], arc[i + 1][1], 0], [arc[i + 1][0], arc[i + 1][1], -d], [arc[i][0], arc[i][1], -d]]); return v0;
}
// Band of cut stones round an arch
export function archivolt(g, o, z, b, seg) { const r = o.w / 2, ys = o.y + o.h - r, p = (i, q) => [Math.cos(i / seg * PI) * q, ys + Math.sin(i / seg * PI) * q]; for (let i = 0; i < seg; i++) { const [a, c] = [p(i, r), p(i, r + b)], [e, f] = [p(i + 1, r), p(i + 1, r + b)]; g.poly([[...a, z], [...c, z], [...f, z], [...e, z]]); g.poly([[...c, z], [...c, 0], [...f, 0], [...f, z]]); g.poly([[...a, 0], [...a, z], [...e, z], [...e, 0]]); } }
// Column in the round (or half of it before a wall). kind 0 plain, 1 with volutes, 2 with leaves; flutes only close by
export function column(g, x, y, z, r, h, kind, o = {}) {
  const n = o.n ?? n3(g, 14, 12, 8), a = o.half ? [-PI / 2, PI / 2] : [0, TAU], c = r * (kind === 2 ? 2.2 : 1.1), s = h - c; g.box(x - r * 1.35, y, z - (o.half ? 0 : r * 1.35), x + r * 1.35, y + r * 0.45, z + r * 1.35, 'DB'.slice(0, o.half ? 2 : 1));
  if (g.lod > 1) g.lathe(x, y, z, [[r, 0], [r * 0.86, s], [r * 1.3, h]], n, true, 0, ...a);
  else g.lathe(x, y + r * 0.45, z, [[r * 1.25, 0], [r * 1.28, r * 0.18], [r * 1.05, r * 0.34], [r, r * 0.6], [r * 0.99, s * 0.4], [r * 0.86, s - r * 0.6], [r * 0.94, s - r * 0.5], ...(kind === 2 ? [[r * 0.88, s - r * 0.42], [r * 1.05, s + c * 0.35], [r * 1.0, s + c * 0.4], [r * 1.35, s + c * 0.78 - r * 0.45]] : [[r * 0.9, s - r * 0.3], [r * 1.25, h - r * 0.75]])], n, true, 0, ...a);
  if (o.flute && !g.lod) { const m = [g.m, g.c]; g.c = g.c.map((q, i) => (i < 3 ? q * 0.72 : q)); for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, q = r * 1.005, u = r * 0.875; const p = (e, R, Y) => [x + Math.sin(t + e) * R, Y, z + Math.cos(t + e) * R]; g.poly([p(-0.07, q, y + r * 1.3), p(0.07, q, y + r * 1.3), p(0.07, u, y + s - r * 0.7), p(-0.07, u, y + s - r * 0.7)]); } [g.m, g.c] = m; }
  if (kind && !g.lod) { const m = g.m; g.m = ORN; for (let k = o.half ? -1 : 0; k < (o.half ? 2 : 4); k++) { const q = kind === 2 ? 1.28 : 1.3; g.at(x, y + s, z, k * PI / 2, () => g.poly([[-r * 1.3, 0, r * 0.98], [r * 1.3, 0, r * 0.98], [r * q, c - r * 0.25, r * 1.42], [-r * q, c - r * 0.25, r * 1.42]], uvs(kind === 2 ? CORINTH : IONIC))); } g.m = m; }
  g.box(x - r * 1.42, y + h - r * 0.28, z - (o.half ? 0 : r * 1.42), x + r * 1.42, y + h, z + r * 1.42, o.half ? 'B' : '');
}
const orn = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048], CORINTH = orn(1, 1793, 254, 254), IONIC = orn(257, 1793, 254, 254), uvs = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
export const beam = (g, x0, x1, y, h, z0, z1) => { g.box(x0, y, z0, x1, y + h * 0.72, z1); if (g.lod < 2) { g.box(x0 - 0.12, y + h * 0.34, z0 - 0.12, x1 + 0.12, y + h * 0.4, z1 + 0.12); } g.box(x0 - h * 0.2, y + h * 0.72, z0 - h * 0.2, x1 + h * 0.2, y + h, z1 + h * 0.2); };
export const ragged = (g, x0, x1, y0, h, z0, z1, s = 1, st = 1.2) => { const n = Math.max(2, Math.round((x1 - x0) / st / (g.lod + 1))), Y = (i) => y0 + h * (0.45 + 0.55 * noise(i / n * (x1 - x0) * 0.42 + s * 17.3, s)); for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), p = Y(i), q = Y(i + 1); g.poly([[a, y0, z1], [b, y0, z1], [b, q, z1], [a, p, z1]]); g.poly([[b, y0, z0], [a, y0, z0], [a, p, z0], [b, q, z0]]); g.poly([[a, p, z1], [b, q, z1], [b, q, z0], [a, p, z0]]); } g.poly([[x0, y0, z0], [x0, y0, z1], [x0, Y(0), z1], [x0, Y(0), z0]]); g.poly([[x1, y0, z1], [x1, y0, z0], [x1, Y(n), z0], [x1, Y(n), z1]]); };
export const old = (k = 0.4) => (x, y, z, ny) => clamp(1.03 - k * 0.6 * smooth((noise((x + z) * 0.4, y * 0.22) - 0.4) * 2) - 0.07 * noise((x - z) * 1.3, y * 0.9) - (ny < -0.5 ? 0.3 : 0), 0.45, 1.08);
// Flat round plate on a wall
export const disc = (g, x, y, z, r, n = 12) => g.poly(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r, z]));
// Wall whose openings are cut at every distance, with their reveals and something dark behind them
export function pierced(g, x0, x1, y0, y1, holes, z, d, back = DARK) { const l = g.lod, m = [g.m, g.c, g.s]; g.lod = 0; g.wall(x0, x1, y0, y1, holes, z); for (const h of holes) if (l < 2) g.reveal(h, z, d); g.lod = l; g.mat(...back); for (const h of holes) g.rect(h.x - h.w / 2, h.y, h.x + h.w / 2, h.y + h.h, z - d); [g.m, g.c, g.s] = m; }
// Tower of a church in the way of the twelfth century: brick, a cornice at each floor, and narrow arches on small columns. n: arches for each floor from below, f: height of a floor
export function campanile(g, w, foot, f, n, roof = 2.2) {
  const L = g.lod, r = w / 2; for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * PI / 2, () => { g.mat(...BRICKS); g.rect(-r, 0, r, foot, r); n.forEach((q, i) => { const y = foot + i * f, a = Math.min(1.05, w * 0.72 / q - 0.18), hs = Array.from({ length: q }, (_, j) => ({ x: (j - (q - 1) / 2) * (a + 0.26), y: y + f * 0.26, w: a, h: f * 0.52, arch: 'round' })); g.mat(...BRICKS); if (L < 2) pierced(g, -r, r, y, y + f, hs, r, 0.55); else { g.rect(-r, y, r, y + f, r); g.mat(...DARK); for (const h of hs) g.rect(h.x - h.w / 2, h.y, h.x + h.w / 2, h.y + h.h, r + 0.02); }
    if (L < 2) { g.mat(...PALE); for (let j = 0; j + 1 < q; j++) { const x = (j - (q - 2) / 2) * (a + 0.26); g.box(x - 0.1, y + f * 0.26, r - 0.35, x + 0.1, y + f * 0.6, r - 0.12, 'BD'); g.box(x - 0.15, y + f * 0.6, r - 0.45, x + 0.15, y + f * 0.65, r + 0.02, 'B'); } g.box(-r - 0.16, y - 0.12, r - 0.2, r + 0.16, y + 0.06, r + 0.16, 'B'); g.mat(TUFF, 0xc88c68); if (!L) for (let x = -r + 0.15; x < r; x += 0.42) g.box(x, y - 0.3, r, x + 0.18, y - 0.12, r + 0.14, 'B'); g.mat(PAINT, i % 2 ? 0x3a6a5a : 0x8a3a30); if (q < 4) for (const s of [-1, 1]) disc(g, s * (r - 0.42), y + f * 0.62, r + 0.03, 0.17); } }); });
  const y = foot + n.length * f; g.mat(...PALE); g.box(-r - 0.22, y - 0.1, -r - 0.22, r + 0.22, y + 0.14, r + 0.22); g.mat(...TILES); g.lathe(0, y + 0.14, 0, [[(r + 0.4) * Math.SQRT2, 0], [0.05, roof]], 4, false, PI / 4); return y + roof;
}
