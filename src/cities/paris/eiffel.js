// The Eiffel Tower, bar by bar: four curved pillars on stone feet, lattice girders, the lace arches, two galleries and the lantern at the top.
// Metres of the real tower, front towards +z, origin on the ground in the middle. Three levels of detail.
import * as THREE from '../../../vendor/three.module.min.js';
import { U } from '../../gfx.js';
import { LAND } from '../../buildings.js';
import { clamp, lerp } from '../../util.js';

// What a piece of iron looks like; the shader cuts the gaps, so a girder of 200 rivets needs eight triangles.
const SOLID = 0, STRIP = 1, STONE = 2, LAMP = 3, ARCADE = 4, RINGS = 5, RAIL = 6, MESH = 7, COFFER = 8, FRIEZE = 9;
const along = (T) => (y) => { let i = 0; while (i + 2 < T.length && y > T[i + 1][0]) i++; return lerp(T[i][1], T[i + 1][1], clamp((y - T[i][0]) / (T[i + 1][0] - T[i][0]))); };
/** Half the width of the tower at a height, and half the gap between its pillars. */
export const outer = along([[0, 62.5], [57.6, 33.2], [115.7, 18.6], [140, 14.2], [165, 11], [196, 8.3], [230, 6.1], [276, 4.4]]), gap = along([[0, 37.5], [57.6, 18], [115.7, 8.4], [140, 4.9], [165, 2.4], [188, 0.4]]);
export const TOP = 324;
/** The night lighting is a design of our own, not the real golden one, which is protected: sea green at the feet, violet, coral at the top, and a pale ribbon that winds its way up. */
export const HUE = 'vec3 hue(float h){ float u=clamp(h/280.,0.,1.); return u<.42?mix(vec3(0.,.52,.50),vec3(.24,.07,1.),smoothstep(0.,.42,u)):mix(vec3(.24,.07,1.),vec3(1.,.10,.20),smoothstep(.42,.95,u)); }';
const tint = (y) => y < 40 ? 0x28c8c0 : y < 80 ? 0x4c8cf0 : y < 135 ? 0x8a64ff : y < 200 ? 0xd05ad0 : 0xff6a78;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mid = (a, b, t = 0.5) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// Flat strip from a to b, w wide, facing n. kind: see above; the shader learns the width from the alpha of the colour, in twentieths of a metre.
function ribbon(g, a, b, n, w, kind, col) {
  const k = unit(sub(b, a)), q = unit(cross(k, n)), N = cross(q, k), L = Math.hypot(...sub(b, a)); g.mat(kind, col, 0, clamp(Math.round(w * 20), 1, 255));
  const i = [[a, -1, 0], [a, 1, 0], [b, 1, L], [b, -1, L]].map(([p, e, u]) => g.v(add(p, q, e * w / 2), N, u, e / 2 + 0.5)); g.I.push(i[0], i[1], i[2]); g.I.push(i[0], i[2], i[3]);
}
// Box girder: two wide faces and two narrow ones, all of them lattice unless kind says otherwise. n: where the wide side looks.
function girder(g, a, b, n, w, d, kind = STRIP, col = IRON) {
  const k = unit(sub(b, a)), q = unit(cross(k, n)), N = cross(q, k), M = [-N[0], -N[1], -N[2]], R = [-q[0], -q[1], -q[2]];
  ribbon(g, add(a, N, d / 2), add(b, N, d / 2), N, w, kind, col); if (g.lod > 1) return; ribbon(g, add(a, M, d / 2), add(b, M, d / 2), M, w, kind, col); ribbon(g, add(a, q, w / 2), add(b, q, w / 2), q, d, kind === STRIP && d < 0.5 ? SOLID : kind, col); ribbon(g, add(a, R, w / 2), add(b, R, w / 2), R, d, kind === STRIP && d < 0.5 ? SOLID : kind, col);
}
const IRON = 0xb8936a, DARK = 0x8a6a4a;
// A panel between two edges (a0-a1 below, b0-b1 above): crossed girders, a beam on top and, close by, the small diamond that ties their middles
function panel(g, a0, a1, b0, b1, n, w, o = {}) {
  const L = g.lod; girder(g, a0, b1, n, w, 0.55); girder(g, a1, b0, add([0, 0, 0], n, -1), w, 0.5); girder(g, b0, b1, n, w * 1.05, 0.7);
  if (L > 1) return; const A = mid(a0, b0), B = mid(a1, b1), C = mid(a0, a1), D = mid(b0, b1), M = mid(A, B);
  if (o.fine !== false) { for (const [p, q] of [[A, C], [C, B], [B, D], [D, A]]) girder(g, p, q, n, w * 0.42, 0.2, SOLID, DARK); if (!L) { girder(g, A, B, n, w * 0.36, 0.2, SOLID, DARK); girder(g, C, D, n, w * 0.36, 0.2, SOLID, DARK); for (const [p, q] of [[mid(a0, M), mid(a0, b0, 0.25)], [mid(a0, M), mid(a0, a1, 0.25)], [mid(a1, M), mid(a1, b1, 0.25)], [mid(a1, M), mid(a1, a0, 0.25)], [mid(b0, M), mid(b0, a0, 0.25)], [mid(b0, M), mid(b0, b1, 0.25)], [mid(b1, M), mid(b1, a1, 0.25)], [mid(b1, M), mid(b1, b0, 0.25)]]) girder(g, p, q, n, w * 0.3, 0.14, SOLID, DARK); } }
  if (!L) { const k = unit(sub(b1, a0)), e = w * 0.8; ribbon(g, add(add(M, n, 0.34), k, -e), add(add(M, n, 0.34), k, e), n, w * 1.5, SOLID, IRON); }
}
const quad = (g, p, uv, kind, col, a = 255) => { g.mat(kind, col, 0, a); g.poly(p, uv); };
// The four sides, one after the other
const sides = (g, fn) => { for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * Math.PI / 2, () => fn(k)); };

function pillar(g, sx, sz, ys) {
  const L = g.lod, P = (i, y) => { const o = outer(y), q = gap(y); return [[sx * o, y, sz * o], [sx * q, y, sz * o], [sx * q, y, sz * q], [sx * o, y, sz * q]][i]; }, N = [[0, 0.3, sz], [-sx, -0.3, 0], [0, -0.3, -sz], [sx, 0.3, 0]].map(unit);
  for (let j = 0; j + 1 < ys.length; j++) { const y0 = ys[j], y1 = ys[j + 1], wide = outer(y0) - gap(y0), w = clamp(wide * 0.062, 0.45, 1.5);
    for (let i = 0; i < 4; i++) { const a0 = P(i, y0), a1 = P((i + 1) % 4, y0), b0 = P(i, y1), b1 = P((i + 1) % 4, y1); girder(g, a0, b0, N[i], w * 1.15, w * 1.15, SOLID, IRON);
      if (wide > 15 && L < 2 && Math.hypot(...sub(a1, a0)) > 15) { const m0 = mid(a0, a1), m1 = mid(b0, b1); girder(g, m0, m1, N[i], w * 0.9, 0.6); const h = (p, q) => mid(p, q); for (const [p, q, r, s] of [[a0, m0, b0, m1], [m0, a1, m1, b1]]) panel(g, p, q, r, s, N[i], w * 0.72, { fine: !L }); } else panel(g, a0, a1, b0, b1, N[i], w * 0.9); }
    if (L < 2) { const c = [0, 1, 2, 3].map((i) => P(i, y1)); girder(g, c[0], c[2], [0, 1, 0], w * 0.7, 0.4); girder(g, c[1], c[3], [0, 1, 0], w * 0.7, 0.4); } }
}
// Stone foot under one corner of a pillar, and the lamps that light the iron from below
function foot(g, x, z, L) {
  const s = (a, b, y0, y1) => { for (let k = 0; k < 4; k++) g.at(x, 0, z, k * Math.PI / 2, () => { g.mat(STONE, 0xd8ccb4); g.poly([[-a, y0, a], [a, y0, a], [b, y1, b], [-b, y1, b]]); }); g.at(x, 0, z, 0, () => { g.mat(STONE, 0xe4dac4); g.poly([[-b, y1, b], [b, y1, b], [b, y1, -b], [-b, y1, -b]]); }); };
  s(3.7, 3.6, 0, 0.9); s(3.3, 2.9, 0.9, 2.6); if (L < 2) { s(3.2, 3.2, 2.6, 3); s(2.3, 1.5, 3, 4.6); }
}
function gallery(g, y, R, o) { // floor, frieze, arcade and railing, seen from below as a ceiling of beams
  const L = g.lod, v = o.void; sides(g, () => {
    quad(g, [[-R, y - o.h, R - 0.6], [R, y - o.h, R - 0.6], [R + 0.4, y, R + 0.4], [-R - 0.4, y, R + 0.4]], [[0, 0], [2 * R, 0], [2 * R, 1], [0, 1]], FRIEZE, IRON, clamp(Math.round(o.h * 20), 1, 255));
    for (const [yy, w, z] of [[y - o.h, 0.5, R - 0.45], [y, 0.55, R + 0.5], [y + o.a, 0.45, R + 0.45]]) girder(g, [-R - 0.4, yy, z], [R + 0.4, yy, z], [0, 0, 1], w, w, SOLID, 0xd0a878);
    quad(g, [[-R, y, R + 0.3], [R, y, R + 0.3], [R, y + o.a, R + 0.3], [-R, y + o.a, R + 0.3]], [[0, 0], [2 * R, 0], [2 * R, 1], [0, 1]], ARCADE, IRON, clamp(Math.round(o.a * 20), 1, 255)); if (L < 2) quad(g, [[-R, y, R + 0.55], [R, y, R + 0.55], [R, y + 1.15, R + 0.55], [-R, y + 1.15, R + 0.55]], [[0, 0], [2 * R, 0], [2 * R, 1], [0, 1]], RAIL, IRON, 23);
    quad(g, [[-R, y - o.h, R - 0.6], [-v, y - o.h, v], [v, y - o.h, v], [R, y - o.h, R - 0.6]], [[-R, R], [-v, v], [v, v], [R, R]], COFFER, DARK, 160); quad(g, [[-R, y, R], [R, y, R], [v, y, v], [-v, y, v]], [[-R, R], [R, R], [v, v], [-v, v]], SOLID, 0x6a5a48);
    quad(g, [[v, y - o.h, v], [-v, y - o.h, v], [-v, y + 1.2, v], [v, y + 1.2, v]], [[0, 0], [2 * v, 0], [2 * v, 1], [0, 1]], FRIEZE, IRON, 80);
    const q = o.house; quad(g, [[-q, y, q], [q, y, q], [q * 0.96, y + o.a + 1.8, q * 0.96], [-q * 0.96, y + o.a + 1.8, q * 0.96]], [[0, 0], [2 * q, 0], [2 * q, 1], [0, 1]], LAMP, 0xffc070, 70); quad(g, [[-R - 0.3, y + o.a, R + 0.4], [R + 0.3, y + o.a, R + 0.4], [q * 0.9, y + o.a + 2, q * 0.9], [-q * 0.9, y + o.a + 2, q * 0.9]], null, SOLID, 0x7a6448);
    if (!L) for (let x = -R; x <= R + 0.1; x += 3.2) { g.mat(SOLID, 0xd0a878, 0, 20); g.poly([[x - 0.16, y - o.h, R - 0.5], [x + 0.16, y - o.h, R - 0.5], [x + 0.16, y - 0.2, R + 0.95], [x - 0.16, y - 0.2, R + 0.95]]); g.poly([[x + 0.16, y - o.h, R - 0.5], [x + 0.16, y - o.h, R - 0.9], [x + 0.16, y - 0.2, R], [x + 0.16, y - 0.2, R + 0.95]]); g.poly([[x - 0.16, y - o.h, R - 0.9], [x - 0.16, y - o.h, R - 0.5], [x - 0.16, y - 0.2, R + 0.95], [x - 0.16, y - 0.2, R]]); }
    for (let x = -R + 2; x < R; x += L ? 8 : 4) g.light(x, y - o.h + 0.6, R - 0.2, 1.6, 0xffd8c0, 0.55);
  });
}
// The lace arch between two pillars; it leans with them. The iron above it hangs in fine rods.
function lace(g) {
  const L = g.lod, R = 37.4, W = 4.1, yc = 1.6, n = [40, 26, 14][L], a1 = 1.13, P = (r, a, d = 0) => { const y = yc + r * Math.cos(a); return [r * Math.sin(a), y, outer(y) + 0.5 - d]; }, nn = unit([0, 0.45, 1]);
  sides(g, () => {
    for (let i = 0; i < n; i++) { const a = lerp(-a1, a1, i / n), b = lerp(-a1, a1, (i + 1) / n), f = [0, 0, 1];
      for (const d of L > 1 ? [0] : [0, 1.7]) quad(g, [P(R, a, d), P(R, b, d), P(R + W, b, d), P(R + W, a, d)], [[a * R, 0], [b * R, 0], [b * R, 1], [a * R, 1]], RINGS, IRON, 82);
      girder(g, P(R, a, 0.8), P(R, b, 0.8), nn, 0.7, 2.2, SOLID, 0xd8b080); girder(g, P(R + W, a, 0.8), P(R + W, b, 0.8), nn, 0.6, 2.1, SOLID, IRON);
      const t0 = P(R + W, a), t1 = P(R + W, b); if (t0[1] < 45 && t1[1] < 45 && t0[1] > 19 && t1[1] > 19) quad(g, [t0, t1, [t1[0], 45.6, outer(45.6) + 0.4], [t0[0], 45.6, outer(45.6) + 0.4]], [[t0[0], t0[1]], [t1[0], t1[1]], [t1[0], 45.6], [t0[0], 45.6]], MESH, IRON, 44);
      if (!L && i % 2) g.light(...P(R - 0.5, a, 0.8), 1.1, 0x9ff0e8, 0.5); }
    const y0 = 45.6, y1 = 51.6, m = 8, X = gap(48) + 1; for (const back of L > 1 ? [0] : [0, 2]) { const z0 = outer(y0) + 0.3 - back, z1 = outer(y1) + 0.3 - back, k = (i) => lerp(-X, X, i / m); for (let i = 0; i < m; i++) panel(g, [k(i), y0, z0], [k(i + 1), y0, z0], [k(i), y1, z1], [k(i + 1), y1, z1], [0, 0.3, 1], 0.7, { fine: !L && !back }); for (let i = 0; i <= m; i++) girder(g, [k(i), y0, z0], [k(i), y1, z1], [0, 0, 1], 0.55, 0.5, SOLID); girder(g, [-X, y0, z0], [X, y0, z0], [0, 0, 1], 1, 0.8, SOLID, 0xd0a878); }
    const v0 = 106, v1 = 111.4, Y = gap(108) + 0.6; for (let i = 0; i < 4; i++) { const k = (j) => lerp(-Y, Y, j / 4); panel(g, [k(i), v0, outer(v0)], [k(i + 1), v0, outer(v0)], [k(i), v1, outer(v1)], [k(i + 1), v1, outer(v1)], [0, 0.2, 1], 0.5, { fine: false }); } girder(g, [-Y, v0, outer(v0)], [Y, v0, outer(v0)], [0, 0, 1], 0.7, 0.6, SOLID);
  });
}
function spire(g) { // above the second floor the pillars grow together
  const L = g.lod; let y = 190; const ys = [190]; while (y < 268) { y += clamp(outer(y) * 0.95, 4.2, 8); ys.push(Math.min(y, 273)); }
  sides(g, () => { for (let j = 0; j + 1 < ys.length; j++) { const a = ys[j], b = ys[j + 1], o = outer(a), q = outer(b), w = clamp(o * 0.09, 0.4, 0.75); panel(g, [-o, a, o], [o, a, o], [-q, b, q], [q, b, q], [0, 0.1, 1], w, { fine: L < 1 }); girder(g, [-o, a, o], [-q, b, q], unit([-1, 0, 1]), w * 1.5, w * 1.5, SOLID); }
    for (const [a, b] of [[121, 131], [131, 141], [141, 151], [151, 161], [161, 171]]) { const x = gap(b); if (x > 0.8) { panel(g, [-gap(a), a, outer(a)], [gap(a), a, outer(a)], [-x, b, outer(b)], [x, b, outer(b)], [0, 0.1, 1], 0.42, { fine: false }); } } });
  // the lift shaft in the middle and the landing half way up
  if (L < 2) for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) girder(g, [x, 121, z], [x, 272, z], [Math.sign(x), 0, 0], 0.5, 0.5, SOLID, DARK); gallery(g, 197, 9.4, { h: 1.2, a: 1.6, void: 3, house: 5 });
  gallery(g, 274, 8.2, { h: 3.4, a: 2.8, void: 1, house: 6.4 }); g.mat(SOLID, IRON); g.lathe(0, 279, 0, [[6.6, 0], [6.6, 0.6], [5, 1], [4.6, 4.6], [5, 5], [3.4, 6.2], [2.7, 9.4], [2.9, 9.8], [2.2, 11.6], [0.8, 13], [0.7, 15]], L ? 8 : 16, L > 0); g.mat(LAMP, 0xffd890, 0, 90); g.lathe(0, 280.4, 0, [[4.75, 0], [4.7, 3]], 12); g.lathe(0, 285.6, 0, [[2.85, 0], [2.8, 2.6]], 12);
  g.mat(SOLID, 0xe8dcc8); g.lathe(0, 293, 0, [[0.9, 0], [0.8, 9], [0.5, 9.2], [0.45, 19], [0.22, 19.2], [0.12, 31]], 8); if (!L) for (let k = 0; k < 16; k++) { const a = k * 2.4, h = 294 + k * 1.1; g.mat(SOLID, 0xd8ccb8); g.bar([0, h, 0], [Math.cos(a) * 1.7, h, Math.sin(a) * 1.7], 0.12); }
  g.light(0, 324.6, 0, 9, 0xff3020, 1.3, 0.3); g.light(0, 287, 0, 26, 0xffb0a8, 0.9);
}

LAND.eiffel = {
  lod: [420, 760], make(g) {
    const L = g.lod, Y1 = L > 1 ? [4, 28, 51] : [4, 15.5, 27.5, 39.5, 51], Y2 = L > 1 ? [62, 87, 111] : [62, 72, 82, 92, 102, 111], Y3 = L > 1 ? [121, 155, 190] : [121, 131, 141, 151, 161, 171, 181, 190];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      pillar(g, sx, sz, Y1); pillar(g, sx, sz, [51, 57, 62].filter((_, i) => L < 2 || i !== 1)); pillar(g, sx, sz, Y2); pillar(g, sx, sz, [111, 121]); pillar(g, sx, sz, Y3);
      for (const a of [61.6, 38.2]) for (const b of [61.6, 38.2]) foot(g, sx * a, sz * b, L);
      const m = 49.6; g.at(sx * m, 0, sz * m, 0, () => { g.mat(STONE, 0xb8ac98); g.box(-14.5, 0, -14.5, 14.5, 0.7, 14.5, 'D'); if (!L) for (let i = 0; i < 9; i++) for (const [x, z] of [[-11 + i * 2.75, 11.5], [-11 + i * 2.75, -11.5]]) g.light(x, 1.6, z, 1.5, 0xffc070, 0.8); });
      if (L < 2) { const q = (y) => (outer(y) + gap(y)) / 2; for (const e of [-1.4, 1.4]) girder(g, [sx * q(3) + e, 3, sz * q(3)], [sx * q(111) + e, 111, sz * q(111)], [0, 1, sz], 0.6, 0.6, SOLID, DARK); for (const [y, k] of sx * sz > 0 ? [[24, 1], [78, 1]] : [[40, 1], [95, 1]]) g.at(sx * q(y), y, sz * q(y), 0, () => { g.mat(LAMP, 0xffe0a0, 0, 60); g.box(-2.2, 0, -2.2, 2.2, 3 * k, 2.2); g.mat(SOLID, 0xc8a040); g.box(-2.4, 3, -2.4, 2.4, 3.5, 2.4); g.box(-2.4, -0.5, -2.4, 2.4, 0, 2.4); g.light(0, 1.6, 0, 4, 0xffe0a0, 0.6); }); }
    }
    lace(g); gallery(g, 57.6, 35.4, { h: 5.6, a: 3.6, void: 13, house: 27 }); gallery(g, 115.7, 20.4, { h: 4, a: 3, void: 4.5, house: 14 }); spire(g);
    // The projectors stand inside the iron, one ring above the other
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [8, 20, 32, 44, 66, 80, 94, 106]) { const q = (outer(y) + gap(y)) / 2; g.light(sx * q, y, sz * q, 6.5, tint(y), 0.5); } for (let y = 126; y < 270; y += 9) g.light(0, y, 0, 5.5, tint(y), 0.5);
  },
};

// Iron: the gaps of the lattice, brown paint by day, by night the colours of the lamps that stand inside the tower and shine upwards.
LAND.eiffel.mat = (() => {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55, metalness: 0.25 }); m.alphaToCoverage = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNight: U.night, uNoise: U.noise, uTime: U.time });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM,aC; flat varying float vKi; flat varying vec4 vK; varying vec2 vU; varying vec3 vLP,vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vKi=aM.x; vK=aC; vU=uv; vLP=position; vLN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying float vKi; flat varying vec4 vK; varying vec2 vU; varying vec3 vLP,vLN; uniform float uNight,uTime; uniform sampler2D uNoise; ${HUE}
      // how much of a line of half width w at distance d covers the pixel of size p
      float ln(float d,float w,float p){ return clamp((w-abs(d))/p+.5,0.,1.); }
      float tri(float x){ return abs(fract(x)-.5); }`)
      .replace('#include <map_fragment>', `
      int ki=int(vKi+.5); float W=vK.a*255./20., cov=1., thin=0., rel=1.; vec2 q=vec2(vU.x,vU.y*W); float px=max(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y))))+1e-4; vec3 base=pow(vK.rgb,vec3(2.2)); float glow=0.;
      if(ki==0&&W<2.6&&W>.3){ float e=min(q.y,W-q.y); float fl=smoothstep(.0,.03+px,abs(e-W*.17)-.012); vec2 c=vec2((fract(q.x/.34)-.5)*.34,e-W*.085); float rv=1.-smoothstep(.035,.05+px,length(c)); float near=1.-smoothstep(.03,.12,px); rel=mix(1.,mix(.62,1.,fl)*(1.+.45*rv)*(.90+.18*step(.5,fract(q.x/5.1))),near); }
      if(ki==1){ float e=min(q.y,W-q.y), fl=max(.10,W*.13); cov=clamp((fl-e)/px+.5,0.,1.); float a=tri(q.x/W)*2.*W, b=W-a, bw=max(.05,W*.075); cov=max(cov,max(ln(q.y-a,bw*1.4,px),ln(q.y-b,bw*1.4,px))); thin=smoothstep(.25,.8,px/bw/2.); rel=mix(1.,.72,thin); cov=mix(cov,1.,thin); }
      else if(ki==4){ float P=2.6, x=(fract(q.x/P)-.5)*P, h=W-.55, r=P*.5-.22, y=q.y-(h-r); float d=y>0.?length(vec2(x,y))-r:abs(x)-r; cov=clamp(d/px+.5,0.,1.); cov=max(cov,ln(abs(abs(x)-.42),.035,px)*step(q.y,1.1)); thin=smoothstep(.3,1.2,px); rel=mix(1.,.6,thin); cov=mix(cov,1.,thin); glow=.35*thin; }
      else if(ki==5){ float P=W, x=(fract(q.x/P)-.5)*P, y=q.y-W*.5, r=length(vec2(x,y)); cov=max(ln(r-W*.40,.17,px),ln(r-W*.17,.13,px)); float a=atan(y,x); cov=max(cov,ln(tri(a/6.2832*8.)*6.2832/8.*r,.085,px)*step(W*.16,r)*step(r,W*.42)); vec2 c=vec2(abs(x)-P*.5,abs(y)-W*.5); cov=max(cov,ln(length(c)-W*.16,.12,px)); thin=smoothstep(.45,1.3,px); cov=mix(cov,.62,thin); }
      else if(ki==6){ cov=max(ln((fract(q.x/.22)-.5)*.22,.022,px),max(ln(q.y-1.08,.05,px),ln(q.y-.12,.04,px))); thin=smoothstep(.03,.12,px); cov=mix(cov,step(.5,fract(gl_FragCoord.x*.5+gl_FragCoord.y*.25)),thin); rel=mix(1.,.6,thin); }
      else if(ki==7){ float S=W, a=tri((q.x+vU.y)/S)*S, b=tri((q.x-vU.y)/S)*S; cov=max(ln(a,.07,px),ln(b,.07,px)); cov=max(cov,ln((fract(q.x/S)-.5)*S,.08,px)); thin=smoothstep(.35,1.1,px); cov=mix(cov,.34,thin); }
      else if(ki==8){ float a=tri(vU.x/4.)*4., b=tri(vU.y/4.)*4.; float bm=max(ln(a,.32,px),ln(b,.32,px)); float f=max(ln(tri(vU.x/1.)*1.,.07,px),ln(tri((vU.x+vU.y)/2.)*2.,.10,px)); base*=mix(.16+.30*f,1.25,bm); vec2 c=(fract(vU/8.)-.5)*8.; glow=smoothstep(.55,.35,length(c))*4.; }
      else if(ki==9){ float P=3.2, x=(fract(q.x/P)-.5)*P, y=q.y; float fr=max(clamp((abs(x)-P*.5+.30)/px+.5,0.,1.),max(clamp((.34-y)/px+.5,0.,1.),clamp((y-W+.34)/px+.5,0.,1.))); float o=ln(length(vec2(x,y-W*.5)/vec2(1.,W*.32))-.72,.10,px); rel=mix(.62,1.15,max(fr,o)); }
      if(cov<.04) discard; diffuseColor.a=cov;
      float gr=texture2D(uNoise,vLP.xy*.11+vLP.z*.07).r; if(ki==2){ vec2 b=vec2(vU.x/1.6,vU.y/.7); b.x+=.5*mod(floor(b.y),2.); vec2 f=min(fract(b),1.-fract(b))*vec2(1.6,.7); base*=mix(.55,1.,smoothstep(.0,.05+px,min(f.x,f.y)))*mix(.75,1.1,gr); } else base*=mix(.82,1.1,gr);
      diffuseColor.rgb=base*rel;`)
      .replace('#include <emissivemap_fragment>', `
      { vec3 N=normalize(vLN)*(gl_FrontFacing?1.:-1.), p=vLP; float h=p.y; vec2 ax=vec2(0.); if(h<118.){ float o=h<57.6?mix(62.5,33.2,h/57.6):mix(33.2,18.6,(h-57.6)/58.1), g=h<57.6?mix(37.5,18.,h/57.6):mix(18.,8.4,(h-57.6)/58.1); if(max(abs(p.x),abs(p.z))>g+.5&&min(abs(p.x),abs(p.z))>g-3.) ax=sign(p.xz)*(o+g)*.5; }
        vec2 in2=ax-p.xz; float dl=length(in2)+.01; float in1=dot(N.xz,in2/dl); float ring=h<52.?fract((h-4.)/11.75):h<112.?fract((h-60.)/13.):fract((h-121.)/9.); float up=exp(-ring*1.5);
        float dist=length(vViewPosition), k=.10+.66*max(in1,0.)+.34*max(-N.y,0.)+.07*(1.-abs(in1)); k*=.42+1.05*up; k*=mix(.86,1.75,smoothstep(120.,520.,dist)); k*=mix(1.18,.86,smoothstep(0.,200.,h))*mix(1.,1.35,smoothstep(255.,275.,h)); k*=.86+.28*gr;
        float rib=pow(.5+.5*sin(h*.05-2.*atan(p.z,p.x)-uTime*.8),7.); vec3 lit=mix(hue(h)*1.1,vec3(.62,.84,1.),rib*.5)*(1.+rib*.9); if(ki==2) totalEmissiveRadiance+=diffuseColor.rgb*vec3(.16,.85,.80)*uNight*(.5+.35*gr); else if(ki==3){ vec2 w=vec2(fract(q.x/1.9),fract(vU.y*2.)); float fr=step(.06,w.x)*step(.05,w.y); totalEmissiveRadiance+=base*uNight*(.35+1.1*fr)*(.6+.8*texture2D(uNoise,floor(vec2(q.x/1.9,vU.y*2.))*.13).r); } else totalEmissiveRadiance+=lit*(uNight*k*rel*1.12*(.45+.55*dot(base,vec3(.8,1.2,.9)))+glow*uNight*.9); diffuseColor.rgb*=1.-.72*uNight; }`);
  }; m.customProgramCacheKey = () => 'eiffel'; return m;
})();

