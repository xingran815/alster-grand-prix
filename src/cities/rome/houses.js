// Houses of Rome: plastered in ochre, terracotta and sienna, with shutters, stone frames, clay roofs and terraces full of plants. Conventions as in src/buildings.js.
// SIGNS says where a house carries its shop sign; the texts are put there by the scene, in Italian.
import * as K from '../../buildings.js';

const { addHouse, STUCCO, ASHLAR, PAINT, CLAY, CONC, METAL, WALL, RAIL, BAND, LEDGE, win, glass, cornice, balcony, door, pairs, SHOP, WOOD } = K;
const Z = 6.1, T = [STUCCO, 0xf6ead2], room = (g) => [3, 1, 3, 3, 4, 3, 1][(g.nid || 0) % 7];
export const SIGNS = { palazzo: [[-4.6, 3.85, 3.4], [4.6, 3.85, 3.4]], casa: [[1.2, 3.35, 4.2]] }; // x, y, width in the front plane

// Louvred shutters, folded open. gap: metres between the slats
function shutters(g, h, col, z = 0.02, gap = 0.11) { if (g.lod > 1) return; g.mat(PAINT, col); const w = h.w / 2; for (const s of [-1, 1]) { const x = h.x + s * (w + w / 2 + 0.05), a = x - w / 2, b = x + w / 2; g.box(a, h.y, z, b, h.y + h.h, z + 0.05, 'B'); if (g.lod) continue; g.mat(PAINT, dim(col, 0.72)); for (let y = h.y + 0.12; y < h.y + h.h - 0.1; y += gap) if (Math.abs(y - h.y - h.h / 2) > 0.09) g.rect(a + 0.07, y, b - 0.07, y + 0.045, z + 0.062); g.mat(PAINT, col); } }
const dim = (c, k) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
function closed(g, h, col, z, gap = 0.11) { g.mat(PAINT, col); g.rect(h.x - h.w / 2, h.y, h.x + h.w / 2, h.y + h.h, z); if (g.lod) return; g.mat(PAINT, dim(col, 0.7)); for (let y = h.y + 0.1; y < h.y + h.h - 0.08; y += gap) g.rect(h.x - h.w / 2 + 0.06, y, h.x + h.w / 2 - 0.06, y + 0.045, z + 0.01); g.rect(h.x - 0.02, h.y, h.x + 0.02, h.y + h.h, z + 0.012); }
function shop(g, x, w, h) { glass(g, x, 0.5, w, h - 0.5, g.lod ? 0.04 : -0.3, 7, 3, 0, SHOP); if (g.lod > 1) return; g.mat(WOOD, 0x8a5a38); g.box(x - w / 2, 0, -0.4, x + w / 2, 0.5, -0.2, 'BLR'); }
/** The two sides of a house: windows with shutters, some of them closed, some places blind as so often in Rome, a ledge above the ground floor and an eave. X: half the width of the house, H: height of the wall, y0: of the ground floor, F: of a floor, z: where the wall ends in front.
 *  A few faces each: in a row nobody sees them, but wherever a street opens a whole wall lies bare. */
export function flanks(g, X, H, y0, F, sh, wall = [STUCCO, 0xffffff, WALL], z = Z) {
  const L = g.lod, l = Math.max(1, L); for (const s of [1, -1]) g.at(s * X, 0, 0, s * Math.PI / 2, () => {
    g.mat(...wall); g.wall(-Z, z, 0, H); if (L < 2) { g.mat(...T); g.mould(LEDGE, -Z, z, y0 - 0.1, 0, ''); g.box(-Z, H - 0.75, 0, z, H - 0.45, 0.16, 'BD'); g.mat(STUCCO, 0xb8a894, WALL); g.rect(-Z, 0, z, 0.9, 0.02); } g.lod = l;
    for (let y = y0 + 0.9, f = 0; y + 2.4 < H; y += F, f++) for (const [i, x] of [-4, 0, 4].entries()) { const h = { x: x * s, y, w: 1.05, h: Math.min(1.9, F - 1.7) }, k = (i * 3 + f * 2 + (s > 0 ? 0 : 1)) % 5; if (k === 4) continue; if (k === 1) { closed(g, h, sh, 0.03); continue; } win(g, h, { pat: 0, fr: 2, kind: room(g), sur: l < 2 ? 0.13 : 0, trim: T, sill: false }); if (l < 2) { g.mat(PAINT, sh); for (const e of [-1, 1]) g.rect(h.x + e * 0.94 - 0.26, h.y, h.x + e * 0.94 + 0.26, h.y + h.h, 0.05); } }
    for (const x of [-3.6, 3.4]) closed(g, { x: x * s, y: x < 0 ? 0.1 : 1.5, w: x < 0 ? 1.3 : 1, h: x < 0 ? 2.6 : 1.2 }, x < 0 ? 0x4a3020 : 0x3a3c3a, 0.03); g.lod = L; });
}
// Sides and back, pantiles on a flat hip and, on top, a terrace with pots and an awning of reeds. y0, F: heights of the ground floor and of the floors above it, sh: colour of the shutters
function body(g, W, H, terrace, y0, F, sh) {
  const X = W / 2, w = [STUCCO, 0xffffff, WALL]; flanks(g, X, H, y0, F, sh); g.at(0, 0, -Z, Math.PI, () => { g.mat(...w); g.wall(-X, X, 0, H); });
  const e = 0.7, r = 1.5, y = H + 0.1, a = X + e, b = Z + e; g.mat(CLAY, 0xffd8b4); const c = [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]], i = [[-X + 3, y + r, Z - 3], [X - 3, y + r, Z - 3], [X - 3, y + r, -Z + 3], [-X + 3, y + r, -Z + 3]]; for (let k = 0; k < 4; k++) g.poly([c[k], c[(k + 1) % 4], i[(k + 1) % 4], i[k]]); g.mat(CONC, 0xd8b898); g.poly(i); g.mat(WOOD, 0x8a6a4c); g.poly([[-a, y, -b], [a, y, -b], [a, y, b], [-a, y, b]]);
  if (!terrace || g.lod > 1) return; const q = X - 3, z = Z - 3; g.mat(...w); g.box(-q, y + r, -z, q * 0.1, y + r + 2.8, z - 1.6, 'D'); g.mat(CLAY, 0xffd8b4); g.box(-q - 0.3, y + r + 2.8, -z - 0.3, q * 0.1 + 0.3, y + r + 3, z - 1.3, 'D'); g.mat(METAL, 0x3a4440); for (const x of [q * 0.2, q]) for (const zz of [-z, z]) g.bar([x, y + r, zz], [x, y + r + 2.4, zz], 0.08); g.mat(PAINT, 0xe8d0a0); g.box(q * 0.15, y + r + 2.4, -z, q + 0.1, y + r + 2.46, z); if (g.lod) return;
  g.mat(K.ORN, 0x2c3a34); g.rect(-q, y + r, q, y + r + 0.9, z + 0.02, RAIL[0]); for (let k = 0; k < 9; k++) { const x = -q + 0.5 + k * (2 * q - 1) / 8; g.mat(CLAY, 0xf0a878); g.lathe(x, y + r, z - 0.35, [[0.2, 0], [0.28, 0.4]], 8); g.mat(PAINT, k % 3 ? 0x4c7a3a : 0xd8507a); g.lathe(x, y + r + 0.35, z - 0.35, [[0.1, 0], [0.42, 0.3], [0.36, 0.75], [0, 1.05]], 7); }
}

// Town palace: rusticated foot with arches, a main floor with gables over the windows, a deep eave
addHouse('palazzo', { w: 15, h: 19, tints: [0xe6c48c, 0xd8a07c, 0xe8d0a4, 0xcc8c6c, 0xe0b490, 0xecdab4], make: (g) => {
  const L = g.lod, X = 7.5, W = [STUCCO, 0xffffff, WALL], y0 = 5, SH = 0x4a6048; let y = y0;
  g.at(0, 0, Z, 0, () => {
    const lo = [{ x: -4.6, y: 0.1, w: 3.2, h: 4, arch: 'round' }, { x: 0, y: 0.1, w: 2.6, h: 4.2, arch: 'round' }, { x: 4.6, y: 0.1, w: 3.2, h: 4, arch: 'round' }]; g.mat(ASHLAR, 0xf4dfb8); g.wall(-X, X, 0, y0, lo); for (const h of lo) { g.mat(ASHLAR, 0xf4dfb8); g.reveal(h, 0, 0.5); if (h.x) shop(g, h.x, h.w, 4); else door(g, 0, 0.1, 2.6, 4.2, L ? 0.02 : -0.45, 0x4a3020); if (L < 2) win(g, h, { bare: 1, sur: 0.34, surD: 0.12, hood: 'key', trim: T, sill: false }); } if (L < 2) { g.mat(...T); g.mould(BAND, -X, X, y0 - 0.1, 0, ''); }
    for (let f = 0; f < 3; f++) { const F = [4.8, 4.3, 3.6][f], hs = pairs(5, 2.9).map((x) => ({ x, y: y + [1.1, 1, 0.8][f], w: 1.15, h: [2.5, 2.2, 1.6][f] })); g.mat(...W); g.wall(-X, X, y, y + F, hs); hs.forEach((h, i) => { g.mat(...W); const shut = (i * 3 + f * 5) % 7 < 2; if (shut) { g.reveal(h, 0, 0.12); closed(g, h, SH, L ? 0.03 : -0.1); win(g, h, { bare: 1, sur: 0.2, trim: T, hood: f ? 'flat' : i % 2 ? 'seg' : 'tri', frz: 0.12 }); } else { win(g, h, { d: 0.26, sur: 0.2, pat: 0, kind: room(g), fr: 2, trim: T, hood: f ? 'flat' : i % 2 ? 'seg' : 'tri', frz: 0.12 }); if (f) shutters(g, h, SH); } }); if (L < 2) { g.mat(...T); if (f) g.mould(LEDGE, -X, X, y, 0, ''); if (f === 0) balcony(g, 0, y + 0.95, 3.4, { d: 1, rail: 1, trim: T, box: false }); } y += F; }
    if (L < 2) { g.mat(...T); for (const s of [-1, 1]) for (let q = y0 + 0.2, k = 0; q < y - 0.8; q += 0.62, k++) { const w = k % 2 ? 0.55 : 0.85; g.box(s > 0 ? X - w : -X, q, 0, s > 0 ? X : -X + w, q + 0.54, 0.07, 'B'); } } cornice(g, -X, X, y, { trim: T, step: 1.1 }); });
  body(g, 15, y + 0.6, 1, y0, 4.2, SH); return y; } });
// Narrow house of the old town: thick plaster, small windows with shutters, washing on a line, ivy
addHouse('casa', { w: 9, h: 15, tints: [0xd4946c, 0xe4bc84, 0xecd4a8, 0xc88468, 0xdaa884, 0xe6c8a0], make: (g) => {
  const L = g.lod, X = 4.5, W = [STUCCO, 0xffffff, WALL], y0 = 4.2, F = 3.5, SH = 0x6a4a34; let y = y0;
  g.at(0, 0, Z, 0, () => {
    const d = { x: -3, y: 0.1, w: 1.3, h: 2.9, arch: 'round' }, s = { x: 1.2, y: 0.1, w: 4.4, h: 3.1 }; g.mat(...W); g.wall(-X, X, 0, y0, [d, s]); g.reveal(d, 0, 0.35); g.reveal(s, 0, 0.35); door(g, -3, 0.1, 1.3, 2.9, L ? 0.02 : -0.3, 0x3a5040); shop(g, 1.2, 4.4, 3.1); if (L < 2) { win(g, d, { bare: 1, sur: 0.2, trim: T, sill: false }); g.mat(...T); g.mould(LEDGE, -X, X, y0 - 0.1, 0, ''); }
    for (let f = 0; f < 3; f++) { const hs = pairs(3, 2.8).map((x) => ({ x, y: y + 0.85, w: 1.0, h: 1.75 })); g.mat(...W); g.wall(-X, X, y, y + F, hs); hs.forEach((h, i) => { g.mat(...W); if ((i + f * 2) % 4 === 1) { g.reveal(h, 0, 0.1); closed(g, h, SH, L ? 0.03 : -0.08); } else { win(g, h, { d: 0.22, sur: 0.12, pat: 0, kind: room(g), fr: 2, trim: T }); shutters(g, h, SH); } if (!L && (i + f) % 3 === 0) { g.mat(CLAY, 0xf0a070); g.box(h.x - 0.45, h.y - 0.02, 0.05, h.x + 0.45, h.y + 0.2, 0.3); for (let k = 0; k < 5; k++) { g.mat(PAINT, k % 2 ? 0x4a8038 : 0xe83a50); g.lathe(h.x - 0.36 + k * 0.18, h.y + 0.15, 0.2, [[0.05, 0], [0.13, 0.14], [0, 0.3]], 5); } } }); y += F; }
    if (!L) { g.mat(METAL, 0x5a5a54); g.box(X - 0.35, 0.3, 0.02, X - 0.23, y, 0.14); g.mat(PAINT, 0x4c7434); for (let k = 0; k < 60; k++) { const q = g.r(), x = -X + 0.2 + g.r() * (1.8 - q * 1.2), yy = q * (y0 + 5); const s2 = 0.16 + g.r() * 0.14; g.mat(PAINT, k % 3 ? 0x4c7434 : 0x5f8a40); g.poly([[x - s2, yy, 0.05], [x + s2 * 0.4, yy - s2 * 0.6, 0.12], [x + s2, yy + s2, 0.06], [x - s2 * 0.3, yy + s2, 0.1]]); } } cornice(g, -X, X, y, { trim: T, step: 0.8, frieze: false }); });
  body(g, 9, y + 0.6, 0, y0, F, SH); return y; } });
