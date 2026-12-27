// Landmarks of Istanbul: the great mosques, grown from one set of parts, and the Galata Tower. Same kit and conventions as src/buildings.js.
// A mosque looks towards +z with its courtyard, the prayer hall stands around the origin. The proportions follow the buildings, small ornament is simplified.
import * as K from '../../buildings.js';
import { TAU, clamp, lerp } from '../../util.js';

const { LAND, ASHLAR, TUFF, COPPER, METAL, ORN, GLOW, WOOD, PAINT, RAIL, ARAB, ROSE, CORBEL, GOLD, BAND, LEDGE, CORN, win, glass, pairs } = K;
const PI = Math.PI, STONE = [ASHLAR, 0xe9dcc4], PALE = [ASHLAR, 0xf6ecd8], MARBLE = [K.STUCCO, 0xf2eee4];
export const LEAD = [COPPER, 0xffd0e0]; // the seamed sheets of the copper roof; light.js turns them to grey lead
const n3 = (g, a, b, c) => [a, b, c][g.lod];

// ---- Parts of a mosque --------------------------------------------------------
// Dome of lead sheets whose seams run together at the top. a0, a1: part of the circle, half of it for a semi-dome.
function dome(g, x, y, z, R, o = {}) {
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, k = o.k ?? 0.9, full = (a1 - a0) / TAU, n = Math.max(4, Math.round((o.n ?? n3(g, 40, 20, 10)) * full)), m = o.m ?? n3(g, 9, 5, 3), rib = o.rib ?? 0, lead = o.mat || LEAD; g.mat(...lead);
  const P = (i, j) => { const a = a0 + (a1 - a0) * i / n, t = (j / m) * PI / 2, c = Math.cos(t), s = Math.sin(t), q = Math.hypot(c * k, s); return g.v([x + Math.sin(a) * R * c, y + R * k * s, z + Math.cos(a) * R * c], [Math.sin(a) * c * k / q, s / q, Math.cos(a) * c * k / q], a * R, t * R); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); g.I.push(A, B, C); if (j < m - 1) g.I.push(A, C, D); }
  if (rib && g.lod < 2) for (let i = 0; i <= rib; i++) { const a = a0 + (a1 - a0) * i / rib; if (full === 1 && i === rib) break; const q = (j) => { const t = (j / m) * PI / 2 * 0.97, e = R + 0.05; return [x + Math.sin(a) * e * Math.cos(t), y + e * k * Math.sin(t), z + Math.cos(a) * e * Math.cos(t)]; }; for (let j = 0; j < m; j++) g.bar(q(j), q(j + 1), clamp(R * 0.022, 0.09, 0.24), g.lod ? 3 : 4); }
  if (o.alem !== 0 && full === 1) alem(g, x, y + R * k, z, o.alem ?? R * 0.22);
}
// The gilded finial: bulbs on a rod and a crescent that opens upwards
function alem(g, x, y, z, h) {
  g.mat(...GOLD); if (g.lod > 1) return g.bar([x, y, z], [x, y + h * 1.5, z], h * 0.12, 3); const q = [[0.34, 0], [0.2, 0.1], [0.07, 0.2], [0.2, 0.34], [0.22, 0.42], [0.07, 0.55], [0.15, 0.66], [0.05, 0.8], [0.04, 1.02]].map(([a, b]) => [a * h, b * h]); g.lathe(x, y, z, q, 8);
  for (let i = 0; i < 9; i++) { const a = -PI * 1.28 + i / 9 * PI * 1.56, b = a + PI * 1.56 / 9, r = h * 0.24, p = (e) => [x + Math.cos(e + PI / 2 - 0.0) * r * 0 + Math.cos(e) * r, y + h * 1.26 + Math.sin(e) * r, z]; g.bar(p(a + PI * 0.0), p(b), h * 0.055, 3); }
}
// Ring of arched windows between little buttresses. n: windows in a full circle.
function drum(g, x, y, z, R, h, n, o = {}) {
  const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, m = Math.round(n * (a1 - a0) / TAU), st = (a1 - a0) / m, w = 2 * R * Math.tan(st / 2), wh = h * 0.66, ww = Math.min(w * 0.5, 1.5);
  for (let i = 0; i < m; i++) g.at(x, y, z, a0 + (i + 0.5) * st, () => {
    const H = { x: 0, y: h * 0.14, w: ww, h: wh, arch: 'round' }; g.mat(...STONE); g.lod > 1 ? g.rect(-w / 2, 0, w / 2, h, R) : g.wall(-w / 2, w / 2, 0, h, [H], R); g.mat(...STONE); if (g.lod < 2) win(g, H, { z: R, d: 0.35, pat: 2, fr: 6, kind: 4, trim: PALE, sur: g.lod ? 0 : 0.12, surD: 0.06, sill: false }); else glass(g, 0, H.y, ww, wh, R + 0.03, 2, 6, 4);
    if (g.lod < 2 && w > 1.3) { g.mat(...PALE); g.box(-w / 2 - 0.26, 0, R - 0.1, -w / 2 + 0.26, h * 0.92, R + 0.5, 'BD'); g.mat(...LEAD); g.poly([[-w / 2 - 0.3, h * 0.92, R + 0.56], [-w / 2 + 0.3, h * 0.92, R + 0.56], [-w / 2 + 0.3, h * 1.12, R], [-w / 2 - 0.3, h * 1.12, R]]); }
  });
  g.mat(...PALE); g.lathe(x, y + h, z, [[R - 0.05, -0.12], [R + 0.18, 0], [R + 0.34, 0.16], [R + 0.36, 0.34], [R * 0.985, 0.46]], g.lod > 1 ? m : m * 2, true, 0, a0, a1);
}
// Eight-sided turret with a ribbed cap: the weights on the four great pillars
function turret(g, x, y, z, r, h) {
  g.mat(...STONE); g.lathe(x, y, z, [[r * 1.12, 0], [r * 1.12, 0.6], [r, 0.8], [r, h]], 8, false, PI / 8); g.mat(...PALE); g.lathe(x, y + h, z, [[r, -0.1], [r * 1.16, 0.12], [r * 1.18, 0.36], [r * 0.98, 0.42]], 8, false, PI / 8);
  if (g.lod < 2) for (let i = 0; i < 8; i++) g.at(x, y, z, i * PI / 4, () => { const q = r * Math.cos(PI / 8); g.mat(STONE[0], 0x9a8c74); g.box(-r * 0.2, h * 0.42, q - 0.02, r * 0.2, h * 0.86, q + 0.02, 'BLRTD'); g.mat(...PALE); g.box(-r * 0.27, h * 0.86, q, r * 0.27, h * 0.92, q + 0.08, 'B'); });
  dome(g, x, y + h + 0.4, z, r * 1.02, { k: 1.05, n: n3(g, 16, 8, 8), m: n3(g, 5, 3, 2), rib: 8, alem: r * 0.6 });
}
// Stalactite ledge under a balcony: rows of little hanging prisms, each row half a step further round
function muqarnas(g, y, r0, r1, h, n) {
  const T = n3(g, 4, 2, 1); if (T === 1) return g.lathe(0, y, 0, [[r0, 0], [r1, h]], 8);
  for (let t = 0; t < T; t++) { const a = lerp(r0, r1, t / T), b = lerp(r0, r1, (t + 1) / T), u = y + h * t / T, v = y + h * (t + 1) / T, m = g.lod ? 10 : n; g.lathe(0, u, 0, [[a, 0], [b - 0.05, v - u - 0.08], [b, v - u]], m); if (g.lod) continue;
    for (let i = 0; i < m; i++) { const c = (i + (t % 2) / 2) / m * TAU, d = PI / m * 0.92, p = (an, r, yy) => [Math.sin(an) * r, yy, Math.cos(an) * r], tip = p(c, a + 0.06, u - 0.08), l = p(c - d, b, v), q = p(c + d, b, v), f = p(c, b + 0.14, v - 0.03); g.poly([tip, f, l]); g.poly([tip, q, f]); } }
}
// Minaret with fluted shaft. at: height of each balcony; the ring of lamps on them burns in Ramadan.
function minaret(g, x, z, H, at, r = 1.75) {
  const n = n3(g, 16, 12, 8), tip = H * 0.155, yb = at.at(-1); g.at(x, 0, z, 0, () => {
    g.mat(...STONE); const b = r * 1.38, yk = at[0] * 0.42; for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * PI / 2, () => { g.wall(-b, b, 0, yk, [], b); if (g.lod) return; g.mat(...PALE); g.box(-b * 0.72, 1.4, b, b * 0.72, 1.6, b + 0.1, 'B'); g.box(-b * 0.72, yk - 1.2, b, b * 0.72, yk - 1, b + 0.1, 'B'); for (const s of [-1, 1]) g.box(s * b * 0.72 - 0.1, 1.6, b, s * b * 0.72 + 0.1, yk - 1.2, b + 0.1, 'BTD'); g.mould(BAND, -b, b, yk - 0.3, b, 'LR'); g.mat(...STONE); });
    for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * PI / 2, () => { const e = r * 1.06, c = e * 0.42; g.poly([[-b, yk, b], [b, yk, b], [c, yk + r * 2.4, e], [-c, yk + r * 2.4, e]]); g.poly([[b, yk, b], [e, yk + r * 2.4, c], [c, yk + r * 2.4, e]]); }); // folds from the square to the round
    let y = yk + r * 2.4 - 0.05, q = r; const shaft = (u, v, a, c) => { g.mat(...STONE); const m = Math.max(1, Math.round((v - u) / n3(g, 5, 9, 40))); for (let i = 0; i < m; i++) g.lathe(0, u, 0, [[lerp(a, c, i / m), (v - u) * i / m], [lerp(a, c, (i + 1) / m), (v - u) * (i + 1) / m]], n, false, PI / n); if (g.lod) return; g.mat(...PALE); for (let i = 0; i < n; i++) { const an = i / n * TAU + PI / n; g.bar([Math.sin(an) * a, u, Math.cos(an) * a], [Math.sin(an) * c, v, Math.cos(an) * c], 0.13, 3); } g.lathe(0, u, 0, [[a, 0], [a + 0.24, 0.1], [a + 0.24, 0.4], [a, 0.55]], n); };
    at.forEach((h, i) => { const w = q + 1.45 - i * 0.1, d = 2.3; shaft(y, h - d, q, q * 0.97); g.mat(...PALE); muqarnas(g, h - d, q * 0.97, w, d, 16); g.mat(...MARBLE); g.lathe(0, h, 0, [[w, 0], [w + 0.12, 0.05], [w + 0.12, 0.2], [q * 0.8, 0.22]], n);
      if (g.lod < 2) { g.mat(ORN, 0xfff6e4); const u = RAIL[5], m = g.lod ? 8 : 16; for (let k = 0; k < m; k++) g.at(0, h, 0, (k + 0.5) / m * TAU, () => { const c = (w + 0.05) * Math.cos(PI / m), e = (w + 0.05) * Math.sin(PI / m); g.rect(-e, 0.2, e, 1.25, c, u); g.poly([[e, 0.2, c - 0.08], [-e, 0.2, c - 0.08], [-e, 1.25, c - 0.08], [e, 1.25, c - 0.08]], [[u[2], u[1]], [u[0], u[1]], [u[0], u[3]], [u[2], u[3]]]); }); g.mat(...MARBLE); g.lathe(0, h + 1.2, 0, [[w + 0.12, 0], [w + 0.14, 0.12], [w - 0.08, 0.14]], n); } else g.lathe(0, h, 0, [[w, 0.2], [w, 1.3]], 8);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.light(Math.sin(a) * (w + 0.2), h + 1.5, Math.cos(a) * (w + 0.2), 0.95, 0xffe2a4, 1.15, -1); } g.light(0, h + 0.9, 0, 6, 0xffb868, 0.28, -1); y = h + 0.2; q *= 0.9; });
    const top = H - tip; shaft(y, top, q, q * 0.97); g.mat(...PALE); g.lathe(0, top - 0.3, 0, [[q, 0], [q + 0.4, 0.25], [q + 0.42, 0.5]], n); g.mat(...LEAD); g.lathe(0, top + 0.15, 0, [[q + 0.5, 0], [q * 0.92, tip * 0.12], [q * 0.42, tip * 0.6], [0.05, tip]], n, false); void yb; alem(g, 0, H, 0, r * 1.0);
  });
}
// Row of arches on columns, open to the front, with a wall of light behind it
function arcade(g, x0, x1, y, h, n, z, o = {}) {
  const p = (x1 - x0) / n, hs = Array.from({ length: n }, (_, i) => ({ x: x0 + (i + 0.5) * p, y, w: p * 0.8, h: h * 0.84, arch: 'round' })); if (g.lod > 1) { g.mat(...STONE).rect(x0, y, x1, y + h, z); for (const q of hs) { g.mat(GLOW, 0xc88a4a, 0, 40); g.rect(q.x - q.w / 2, y, q.x + q.w / 2, y + q.h * 0.8, z + 0.05); } return; }
  const l = g.lod; g.lod = 0; g.mat(...STONE); g.wall(x0, x1, y, y + h, hs, z); for (const q of hs) { if (!l) { g.reveal({ ...q }, z, 0.7); win(g, q, { bare: 1, z, sur: 0.16, surD: 0.07, trim: PALE, sill: false }); } } g.lod = l; g.mat(...MARBLE); for (let i = 0; i <= n; i++) { const x = x0 + i * p, c = y + h * 0.84 - p * 0.4; g.lathe(x, y, z - 0.25, [[0.42, 0], [0.42, 0.25], [0.3, 0.35], [0.28, c - y - 0.6], [0.5, c - y - 0.05], [0.5, c - y + 0.1]], l ? 6 : 10); }
  if (o.back !== 0) { g.mat(...PALE); g.rect(x0, y, x1, y + h, z - 3.6); for (const q of hs) glass(g, q.x, y + 0.9, p * 0.4, h * 0.5, z - 3.55, 2, 2, 4); } for (const q of hs) g.light(q.x, y + h * 0.55, z - 1.4, 1.5, 0xffb860, 0.85, -1);
}

/* P: S half the hall, H its wall, R the great dome, a half the square under it, ys foot of the semi-domes, yd foot of the great drum, C depth of the court,
   sides: semi-domes to left and right too (else a wall of windows under a great arch), min: [x, z, height, balconies, radius] */
function mosque(g, P) {
  const { S, H, R, a, ys, yd, C } = P, L = g.lod, Rs = R * 0.95, hc = H * 0.56;
  for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * PI / 2, () => {
    const side = k % 2, big = P.sides || !side, ax = pairs(P.ax, (2 * S - 5) / P.ax), hs = L > 1 ? [] : ax.flatMap((x) => [{ x, y: 1.4, w: 1.5, h: H * 0.2 }, { x, y: H * 0.36, w: 1.4, h: H * 0.2, arch: 'round' }, { x, y: H * 0.66, w: 1.3, h: H * 0.2, arch: 'round' }]);
    g.mat(...STONE); g.wall(-S, S, 0, H, hs, S); for (const h of hs) { g.mat(...STONE); win(g, h, { z: S, d: 0.45, pat: 2, fr: 6, kind: 4, trim: PALE, sur: 0.2, surD: 0.07, sill: false, hood: h.arch ? null : 'flat', frz: 0 }); } if (L > 1) for (const x of ax) for (const y of [0.1, 0.36, 0.66]) glass(g, x, H * y, 1.4, H * 0.2, S + 0.04, 2, 6, 4);
    if (L < 2) { g.mat(...PALE); for (const y of [0.31, 0.61]) g.mould(LEDGE, -S, S, H * y, S, 'LR'); for (const x of [-S + 1, -S * 0.34, S * 0.34, S - 1]) { g.mat(...STONE); K.pier(g, x - 0.9, x + 0.9, 0, H, 0.6, S); } } g.mat(...PALE); g.mould(CORN, -S, S, H, S, 'LR');
    if (side && P.gal) { arcade(g, -S * 0.86, S * 0.86, 0, H * 0.36, 9, S + 4.4, {}); arcade(g, -S * 0.86, S * 0.86, H * 0.36, H * 0.28, 13, S + 4.4, {}); g.mat(...LEAD); const w = S * 0.86 + 0.5, q = H * 0.64; g.poly([[-w, q, S + 5.1], [w, q, S + 5.1], [w, q + 1.7, S], [-w, q + 1.7, S]]); g.mat(...STONE); for (const s of [-1, 1]) { const u = s * S * 0.86, p = [[u, 0, S + 4.4], [u, 0, S], [u, q + 1.4, S], [u, q, S + 4.4]]; g.poly(s > 0 ? p : p.reverse()); } }
    g.mat(...LEAD); { const y = H + 0.8, q = a + (big ? 0 : 0); g.poly([[-S - 0.4, y, S + 0.4], [S + 0.4, y, S + 0.4], [q, y + 1.1, q], [-q, y + 1.1, q]]); }
    // the square that carries the great dome, with its shoulders in steps
    g.mat(...STONE); if (big) g.wall(-a, a, H + 1, yd, [], a); else { const q = a * 0.84, W = L > 1 ? [] : [[7, H + 2.4, 0.13], [7, H + 2.4 + (yd - H) * 0.24, 0.13], [5, H + 2.4 + (yd - H) * 0.48, 0.13], [3, H + 2.4 + (yd - H) * 0.7, 0.12]].flatMap(([n, y, h]) => pairs(n, q * 2 / 7).map((x) => ({ x, y, w: q * 0.17, h: (yd - H) * h * 1.35, arch: 'round' }))); g.wall(-a, a, H + 1, yd, W, a); for (const h of W) { g.mat(...STONE); win(g, h, { z: a, d: 0.3, pat: 2, fr: 6, kind: 4, trim: PALE, sur: 0.12, surD: 0.05, sill: false }); } g.mat(...PALE); const c = K.arcPts({ x: 0, y: yd - a * 0.96, w: q * 2.1, h: a * 0.93, arch: 'round' }, n3(g, 16, 10, 6)), d = K.arcPts({ x: 0, y: yd - a * 0.96, w: q * 2.1 + 2.2, h: a * 0.93 + 1.1, arch: 'round' }, n3(g, 16, 10, 6)); for (let i = 0; i + 1 < c.length; i++) { const e = a + 0.9; g.poly([[c[i][0], c[i][1], e], [d[i][0], d[i][1], e], [d[i + 1][0], d[i + 1][1], e], [c[i + 1][0], c[i + 1][1], e]]); g.poly([[d[i][0], d[i][1], e], [d[i][0], d[i][1], a], [d[i + 1][0], d[i + 1][1], a], [d[i + 1][0], d[i + 1][1], e]]); g.poly([[c[i][0], c[i][1], a], [c[i][0], c[i][1], e], [c[i + 1][0], c[i + 1][1], e], [c[i + 1][0], c[i + 1][1], a]]); } }
    for (let i = 0; i < 4; i++) { const w = a * (0.98 - i * 0.2), y = yd - 0.2 + i * 0.75; g.mat(...STONE); g.box(-w, y - 2, a - 1.6, w, y, a + 0.5 - i * 0.12, 'BD'); g.mat(...LEAD); g.box(-w - 0.1, y, a - 1.7, w + 0.1, y + 0.16, a + 0.62 - i * 0.12, 'BD'); }
    // semi-dome with its own windows and two smaller ones at its feet
    if (big) { const z = a - 0.4, b = P.sd ?? 13, o = { a0: -PI / 2, a1: PI / 2 }; g.mat(...STONE); g.lathe(0, H + 1, z, [[Rs + 0.1, 0], [Rs + 0.1, ys - H - 1]], n3(g, 28, 14, 8), true, 0, o.a0, o.a1); drum(g, 0, ys, z, Rs, R * 0.24, b * 2, o); dome(g, 0, ys + R * 0.24 + 0.4, z, Rs, { ...o, k: 0.86, rib: 14 });
      for (const s of P.ex || [-1, 1]) { const an = s * 0.92, r = Rs * 0.46, ex = Math.sin(an) * Rs * 0.86, ez = z + Math.cos(an) * Rs * 0.86, c = { a0: an - PI * 0.56, a1: an + PI * 0.56 }, y = ys - R * 0.42; g.mat(...STONE); g.lathe(ex, H + 1, ez, [[r + 0.1, 0], [r + 0.1, y - H - 1]], n3(g, 14, 8, 6), true, 0, c.a0, c.a1); drum(g, ex, y - R * 0.17, ez, r, R * 0.17, 12, c); dome(g, ex, y + 0.4, ez, r, { ...c, k: 0.9, rib: 7, n: n3(g, 24, 14, 8), m: n3(g, 6, 3, 2) }); } }
    else for (const [i, x] of pairs(5, S * 0.4).entries()) { const r = i % 2 ? S * 0.12 : S * 0.17; drum(g, x, H + 0.8, (S + a) / 2 + 0.6, r, r * 0.5, 8); dome(g, x, H + 1.2 + r * 0.5, (S + a) / 2 + 0.6, r, { rib: 10, n: n3(g, 20, 12, 8), m: n3(g, 5, 3, 2), alem: 1 }); }
    if (P.sides) { const r = (S - a) * 0.42, q = (S + a) / 2 + 0.2; drum(g, q, H + 0.9, q, r, r * 0.55, 8); dome(g, q, H + 1.35 + r * 0.55, q, r, { rib: 12, n: n3(g, 24, 12, 8), m: n3(g, 6, 4, 2), alem: 1.3 }); }
    turret(g, a, H + 1, a, a * 0.2, yd - H + (P.tu ?? 2.4));
  });
  drum(g, 0, yd + 0.4, 0, R, R * 0.36, P.nd); dome(g, 0, yd + 0.8 + R * 0.36, 0, R, { k: 0.92, rib: n3(g, 32, 16, 0) });
  court(g, S, C, hc); for (const [x, z, h, at, r] of P.min) minaret(g, x, z, h, at, r);
}
// Forecourt: windowed wall, a tall gate, and domes over the arcade inside
function court(g, S, C, h) {
  const X = S * 0.94, L = g.lod, wallAt = (l, n) => { const hs = L > 1 ? [] : pairs(n, 2 * l / n).flatMap((x) => [{ x, y: 1.2, w: 1.3, h: h * 0.3 }, { x, y: h * 0.56, w: 1.1, h: h * 0.24, arch: 'round' }]); return hs; };
  for (const [ry, l, z, n] of [[0, X, S + C, 8], [PI / 2, C / 2, X, 7], [-PI / 2, C / 2, X, 7]]) g.at(0, 0, ry ? S + C / 2 : 0, ry, () => { const hs = wallAt(l, n).filter((q) => ry || Math.abs(q.x) > 4); g.mat(...STONE); g.wall(-l, l, 0, h, hs, z); for (const q of hs) { g.mat(...STONE); win(g, q, { z, d: 0.35, pat: 2, fr: 6, kind: 4, trim: PALE, sur: 0.15, surD: 0.06, sill: false }); } g.mat(...STONE); g.poly([[l, 0, z - 0.6], [-l, 0, z - 0.6], [-l, h + 0.8, z - 0.6], [l, h + 0.8, z - 0.6]]); g.mat(...PALE); g.mould(CORN, -l, l, h, z, 'LR'); if (L < 2) g.mould(LEDGE, -l, l, h * 0.47, z, ''); g.mat(...LEAD); const e = 5.4; g.poly([[-l, h + 0.75, z], [l, h + 0.75, z], [l, h + 1.2, z - e], [-l, h + 1.2, z - e]]);
    const m = ry ? 6 : 7, p = 2 * l / m; for (let i = 0; i < m; i++) { const x = -l + (i + 0.5) * p; g.mat(...STONE); g.lathe(x, h + 0.7, z - 2.8, [[p * 0.42, 0], [p * 0.42, 0.7]], n3(g, 12, 8, 6)); dome(g, x, h + 1.4, z - 2.8, p * 0.42, { k: 0.86, n: n3(g, 18, 10, 6), m: n3(g, 5, 3, 2), rib: L ? 0 : 8, alem: 0.8 }); }
    if (ry) return; g.mat(...PALE); const G = h * 1.36; g.box(-4, 0, z - 2, 4, G, z + 1.1, 'BD'); g.mat(...LEAD); g.box(-4.3, G, z - 2.2, 4.3, G + 0.3, z + 1.4, 'D'); g.mat(GLOW, 0xff9038, 0, 60); g.rect(-1.7, 0.1, 1.7, h * 0.5, z + 1.14); if (L < 2) { g.mat(WOOD, 0x4a3020); for (const x of [-1.75, -0.9, -0.08, 0.74, 1.59]) g.box(x, 0, z + 1.14, x + 0.16, h * 0.5, z + 1.24, 'B'); for (let k = 0; k < 5; k++) g.box(-1.7, k * h * 0.1, z + 1.14, 1.7, k * h * 0.1 + (k ? 0.14 : h * 0.09), z + 1.22, 'B'); g.mat(ORN, 0xf6ecd8); g.rect(-2.6, h * 0.95, 2.6, h * 1.24, z + 1.18, ARAB); g.mat(...STONE); for (let t = 0; t < 5; t++) { const w = 2.5 - t * 0.5, y = h * 0.52 + t * h * 0.075; for (const s of [-1, 1]) g.box(s > 0 ? w - 0.5 : -w, y, z + 1.1, s > 0 ? w : -w + 0.5, y + h * 0.075, z + 1.32 + t * 0.1, 'B'); } } g.light(0, h * 0.55, z + 2, 3.4, 0xffc070, 0.7, -1); });
}

// Where the floodlights of a mosque stand, see light.js
const lit = (P, reach) => ({ tiers: [0, P.H + 0.7, P.ys - 1, P.yd], reach, towers: P.min.map(([x, z, , at, r]) => [x, z, r * 2.3, [P.H * 0.8, ...at]]) });
// Yeni Cami at the end of the bridge: four semi-domes around the great one, two minarets with three balconies each
export const YENI = { S: 20.5, H: 14, R: 8.9, a: 9.9, ys: 18.2, yd: 26.6, C: 30, ax: 5, nd: 24, sides: 1, gal: 1, min: [[-23, 21.5, 58, [27, 34.5, 42], 1.75], [23, 21.5, 58, [27, 34.5, 42], 1.75]] };
LAND.yeniCami = { lod: [150, 420], flood: [0.95, 0.6, 0.31, 34], make: (g) => mosque(g, YENI), lit: lit(YENI, 7.5) };
// Süleymaniye on its hill: two semi-domes, great arches at the sides, four minarets, the pair at the hall the taller one
export const SULEY = { S: 29, H: 18, R: 13.6, a: 14.8, ys: 25.5, yd: 38.5, C: 40, ax: 7, nd: 32, sides: 0, gal: 1, tu: 3, min: [[-32, 30, 76, [38, 48, 57], 2.2], [32, 30, 76, [38, 48, 57], 2.2], [-30, 70, 57, [33, 42], 1.9], [30, 70, 57, [33, 42], 1.9]] };
LAND.suleymaniye = { from: 1, lod: [200, 560], flood: [0.95, 0.6, 0.31, 46], make: (g) => mosque(g, SULEY), lit: lit(SULEY, 10) };

// Galata Tower, 62.6 m: rough stone drum, two storeys of round arches under the gallery, pointed cap
LAND.galata = { lit: { tiers: [0, 35.6, 42.8, 49.6], reach: 20, k: 2.2 }, lod: [120, 340], flood: [1.25, 0.66, 0.3, 44], make: (g) => {
  const L = g.lod, n = n3(g, 40, 24, 14), T = [TUFF, 0xf2dfc0], Rr = (y) => 8.3 - y * 0.012, ring = (y, r, h = 0.5, o = 0.35) => { g.mat(...PALE); g.lathe(0, y, 0, [[r, 0], [r + o * 0.6, h * 0.25], [r + o, h * 0.5], [r + o, h * 0.9], [r, h]], n); };
  g.mat(...T); g.lathe(0, 0, 0, [[9, 0], [8.8, 1.6], [Rr(1.6), 2.2]], n); const m = n3(g, 9, 4, 1); for (let i = 0; i < m; i++) g.lathe(0, 0, 0, [[Rr(2.2 + i * 33 / m), 2.2 + i * 33 / m], [Rr(2.2 + (i + 1) * 33 / m), 2.2 + (i + 1) * 33 / m]], n); ring(18.5, Rr(18.5), 0.5, 0.25); ring(35.2, Rr(35.2), 0.9, 0.5);
  const slots = [[4, 0.9, 2.2, 6, 0], [10, 0.7, 1.9, 7, 0.4], [15, 0.7, 1.9, 7, 0.1], [21.5, 0.8, 2, 9, 0.3], [26.5, 0.8, 2, 9, 0], [31, 0.9, 2.2, 10, 0.2]]; for (const [y, w, h, k, o] of slots) for (let i = 0; i < k; i++) g.at(0, 0, 0, o + i / k * TAU, () => { const R = Rr(y) + 0.04; glass(g, 0, y, w, h, R, 2, 3, i * 3 % 5 < 3 ? 4 : 3, K.WIN, 1, 1, L > 1 ? null : K.arcPts({ x: 0, y, w, h, arch: 'round' }, 6)); if (L < 2) win(g, { x: 0, y, w, h, arch: 'round' }, { bare: 1, z: R - 0.05, sur: 0.24, surD: 0.14, trim: PALE }); });
  const lofty = (y, h, R, k, wh) => { const st = TAU / k, w = 2 * R * Math.tan(st / 2); for (let i = 0; i < k; i++) g.at(0, y, 0, i * st, () => { const H = { x: 0, y: h * 0.12, w: w * 0.6, h: wh, arch: 'round' }; g.mat(...T); L > 1 ? g.rect(-w / 2, 0, w / 2, h, R) : g.wall(-w / 2, w / 2, 0, h, [H], R); g.mat(...T); if (L < 2) win(g, H, { z: R, d: 0.5, pat: 2, fr: 3, kind: 4, trim: PALE, sur: 0.22, surD: 0.12 }); else glass(g, 0, H.y, H.w, wh, R + 0.03, 2, 3, 4); if (L < 2) { g.mat(...PALE); g.box(-w / 2 - 0.22, 0, R - 0.1, -w / 2 + 0.22, h, R + 0.24, 'BTD'); } }); };
  lofty(36, 6.2, 7.9, 14, 4.4); ring(42, 8.0, 0.8, 0.7); g.mat(...PALE); g.lathe(0, 42.6, 0, [[8.6, 0], [9.3, 0.3], [9.3, 0.5], [7, 0.52]], n); if (L < 2) { const k = n3(g, 28, 14, 8); g.mat(K.IRON, 0x2a2a2c); for (let i = 0; i < k; i++) g.at(0, 43.1, 0, i / k * TAU, () => { const c = 9.15 * Math.cos(PI / k), e = 9.15 * Math.sin(PI / k); g.rect(-e, 0, e, 1.15, c, RAIL[1]); }); }
  lofty(43.1, 6, 7.1, 14, 4.2); ring(49, 7.2, 0.9, 0.9); g.mat(...LEAD); g.lathe(0, 49.8, 0, [[8.2, 0], [7.4, 0.7], [0.5, 11]], n); if (!L) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; g.bar([Math.sin(a) * 7.45, 50.5, Math.cos(a) * 7.45], [Math.sin(a) * 0.5, 60.8, Math.cos(a) * 0.5], 0.1, 3); } g.mat(...GOLD); g.lathe(0, 60.6, 0, [[0.5, 0], [0.16, 0.6], [0.3, 1], [0.1, 1.5], [0.03, 3]], 8);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; g.light(Math.sin(a) * 9.3, 43.2, Math.cos(a) * 9.3, 0.8, 0xffd490, 1, -1); } g.light(0, 63.6, 0, 1.6, 0xff5030, 1.2, 0.3); void ROSE; void CORBEL; void METAL; void PAINT;
} };
