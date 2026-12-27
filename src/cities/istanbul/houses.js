// Houses of Istanbul: wooden houses with bays on brackets, stone offices of Karaköy, plastered flats with round bays. Conventions as in src/buildings.js.
// SIGNS says where a house carries its shop sign; the texts are put there by the scene, in Turkish.
import * as K from '../../buildings.js';
import { lerp } from '../../util.js';

const { addHouse, STUCCO, ASHLAR, PAINT, WOOD, CLAY, ORN, METAL, GLOW, SHOP, WALL, RAIL, CORN, BAND, LEDGE, win, glass, cornice, balcony, door, pairs } = K;
// What is behind a window: a warm room, an office or nobody at home. The shared living rooms (0) have Christmas trees in them.
const room = (g) => [4, 1, 4, 4, 3, 1, 4, 4, 3, 1][((g.nRoom = (g.nRoom || 0) + 1) * 7919 % 101) % 10];
const Z = 6.1, TR = [STUCCO, 0xf4ecdc], WHITE = [PAINT, 0xf0ece0];
// Which signs fit the goods in a shop window: the number is the shop in assets/buildings/shops.webp. The others are dressed for Christmas.
export const GOODS = [[0, 'BÖREKÇİ'], [1, 'KURU KAHVE'], [6, 'BAHARAT'], [0, 'BAKLAVA'], [2, 'KİTAPÇI'], [1, 'ÇAY OCAĞI'], [0, 'SICAK SİMİT'], [6, 'LOKUM'], [0, 'ŞEKERCİ'], [2, 'KİTAPÇI']];
export const SIGNS = { karakoy: [[-4.6, 4.05, 3.7], [4.6, 4.05, 3.7]], cumba: [[0.9, 3.05, 5.2]], apartman: [[0, 3.6, 7.2]] }; // x, y, width in the front plane

// Side and back walls, a few windows on the sides, flat roof
function hull(g, W, H, m, top = [K.CONC, 0x8a8a88]) {
  const X = W / 2; for (const s of [1, -1]) g.at(s * X, 0, 0, s * Math.PI / 2, () => { g.mat(...m); g.wall(-Z, Z, 0, H); if (g.lod < 2) for (let y = 4.6; y < H - 2.4; y += 3.5) for (const x of [-2.6, 2.4]) glass(g, x, y, 1, 1.7, 0.03, 0, 0, room(g)); }); g.at(0, 0, -Z, Math.PI, () => { g.mat(...m); g.wall(-X, X, 0, H); }); g.mat(...top); g.poly([[-X, H, Z], [X, H, Z], [X, H, -Z], [-X, H, -Z]]);
}
// Shop with a glazed front between two jambs and a blank board for the sign
function shop(g, x, w, h, col, z = 0) {
  glass(g, x, 0.55, w, h - 0.55, g.lod ? 0.04 : z - 0.3, 7, 3, 0, SHOP); if (g.lod > 1) return; g.mat(PAINT, col); g.box(x - w / 2, 0, z - 0.4, x + w / 2, 0.55, z - 0.16, 'BLR'); g.box(x - w / 2, h - 0.1, z - 0.4, x + w / 2, h + 0.9, z + 0.1, 'B'); for (const q of [-w / 2, -w / 6, w / 6, w / 2 - 0.1]) g.box(x + q, 0.5, z - 0.34, x + q + 0.1, h, z - 0.2, 'B'); g.light(x, h - 0.4, z + 0.5, 2.6, 0xffcf90, 0.5, -1);
}

// Stone office house of the bankers' quarter: arches below, pilasters, pediments, a balustrade on top
addHouse('karakoy', { w: 14, h: 25, tints: [0x9f8f76, 0x948774, 0xa5967e, 0x8d7e6c], make: (g) => {
  const L = g.lod, X = 7, W = [ASHLAR, 0xffffff, WALL], T = [ASHLAR, 0xfff4e0, WALL]; let y = 5.6;
  g.at(0, 0, Z, 0, () => {
    const lo = pairs(3, 4.6).map((x) => ({ x, y: 0.1, w: x ? 3.5 : 2.4, h: 4.7, arch: 'seg' })); g.mat(...W); g.wall(-X, X, 0, y, lo); for (const h of lo) { g.mat(...W); g.reveal(h, 0, 0.5); if (h.x) shop(g, h.x, h.w, 3.75, 0x2a3a34, -0.1); else { door(g, 0, 0.1, 2.4, 4.6, L ? 0.02 : -0.45, 0x3a2418); } if (L < 2) win(g, h, { bare: 1, sur: 0.35, surD: 0.12, hood: 'key', trim: T, sill: false }); }
    if (L < 2) { g.mat(...T); for (let k = 0; k < 7; k++) for (const q of [-X, -2.35 - 0.0, 1.55, X - 0.8]) g.box(q, 0.1 + k * 0.72, 0, q + 0.8, 0.7 + k * 0.72, 0.12, 'B'); g.mould(CORN, -X, X, y - 0.5, 0, ''); }
    for (let f = 0; f < 4; f++) { const h = [4.4, 4.1, 3.9, 3.5][f], hs = pairs(5, 2.62).map((x) => ({ x, y: y + 0.75, w: 1.35, h: h - 1.35, arch: f === 3 ? 'round' : null })); g.mat(...W); g.wall(-X, X, y, y + h, hs); hs.forEach((q, i) => { g.mat(...W); win(g, q, { d: 0.3, sur: 0.17, pat: 0, kind: room(g), fr: 2, trim: T, cons: 1, hood: f === 0 ? (i % 2 ? 'seg' : 'tri') : f < 3 ? 'flat' : 'key', frz: 0.16 }); }); if (L < 2) { g.mat(...T); g.mould(f ? LEDGE : BAND, -X, X, y + 0.05, 0, ''); if (f < 3) for (const x of pairs(6, 2.62)) { const q = Math.max(-X + 0.3, Math.min(X - 0.3, x)); g.box(q - 0.24, y + 0.3, 0, q + 0.24, y + h, 0.16, 'B'); if (!L) { g.m = ORN; g.rect(q - 0.36, y + h - 0.7, q + 0.36, y + h - 0.02, 0.2, K.ARAB); g.m = T[0]; } } } if (f === 1) balcony(g, 0, y + 0.4, 4.6, { rail: 1, trim: T, box: false }); y += h; }
    cornice(g, -X, X, y, { trim: T, step: 1.05 }); g.mat(...T); if (L < 2) { g.m = ORN; for (let x = -X; x < X - 0.1; x += 2) g.rect(x, y + 0.74, x + 2, y + 1.7, 0.4, RAIL[4]); g.m = T[0]; g.box(-X, y + 1.7, 0.2, X, y + 1.86, 0.5); g.box(-2.2, y + 0.74, 0, 2.2, y + 2.6, 0.5, 'D'); g.m = ORN; g.rect(-0.9, y + 0.85, 0.9, y + 2.5, 0.54, K.ROSE); }
  }); hull(g, 14, y + 0.72, W); return y; } });

// Wooden house: plastered foot, two storeys of boards that lean out over the street, tall narrow windows, wide eaves
addHouse('cumba', { w: 9, h: 14, tints: [0x9a472f, 0xb58f59, 0x73827f, 0xa86954, 0x81562f, 0xbcac96, 0x616e54], make: (g) => {
  const L = g.lod, X = 4.5, B = [WOOD, 0xffffff, WALL], y0 = 3.9, F = 3.35, H = y0 + 2 * F, out = 0.7, bay = 1.35, bw = 2.05;
  g.at(0, 0, Z - 0.9, 0, () => {
    g.mat(...TR); const d = { x: -3.1, y: 0.1, w: 1.4, h: 2.7 }, s = { x: 0.9, y: 0.1, w: 5.2, h: 2.95 }; g.wall(-X, X, 0, y0, [d, s]); g.mat(...TR); g.reveal(d, 0, 0.3); door(g, d.x, 0.1, 1.4, 2.7, L ? 0.02 : -0.28, 0x3c2a1c); g.mat(...TR); g.reveal(s, 0, 0.4); shop(g, s.x, s.w, 2.85, 0x5a2c20);
    const face = (x0, x1, z, xs, lat) => { for (let f = 0; f < 2; f++) { const y = y0 + f * F, hs = xs.map((x) => ({ x, y: y + 0.75, w: 0.86, h: 1.95 })); g.mat(...B); g.wall(x0, x1, y, y + F, hs, z); for (const h of hs) { g.mat(...B); win(g, h, { z, d: 0.12, sur: 0.13, surD: 0.05, pat: 0, kind: room(g), fr: 5, trim: WHITE, hood: L ? null : 'flat', frz: 0 }); if (!L && lat) { g.mat(WOOD, 0x6a4a30); for (let k = 0; k < 5; k++) g.box(h.x - 0.42, h.y + 0.08 + k * 0.16, z + 0.02, h.x + 0.42, h.y + 0.13 + k * 0.16, z + 0.06, 'B'); } } if (L < 2) { g.mat(...WHITE); g.mould(LEDGE, x0, x1, y - 0.08, z, ''); for (const x of [x0, x1 - 0.18]) g.box(x, y + 0.12, z, x + 0.18, y + F - 0.05, z + 0.05, 'B'); } if (!L) { g.mat(...B); for (let q = y + 0.3; q < y + F - 0.1; q += 0.3) if (!hs.some((h) => q > h.y - 0.25 && q < h.y + h.h + 0.35)) g.box(x0 + 0.18, q, z, x1 - 0.18, q + 0.035, z + 0.03, 'B'); } } };
    face(-X, -bw, out, [-3.3], 0); face(bw, X, out, [3.3], 0); face(-bw, bw, out + bay, [-1.3, 0, 1.3], 1); // the bay stands further out than the rest
    for (const s2 of [-1, 1]) { g.at(s2 * bw, 0, out + bay / 2, s2 * Math.PI / 2, () => { g.mat(...B); g.wall(-bay / 2, bay / 2, y0, H, []); for (let f = 0; f < 2; f++) glass(g, 0, y0 + f * F + 0.75, 0.7, 1.95, 0.02, 0, 5, 4); }); }
    g.mat(WOOD, 0x7a5a3c); g.poly([[-X, y0, 0], [X, y0, 0], [X, y0, out], [-X, y0, out]]); g.poly([[-bw, y0, out], [bw, y0, out], [bw, y0, out + bay], [-bw, y0, out + bay]]); if (L < 2) for (const x of [-bw + 0.1, 0, bw - 0.1]) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI / 2, c = (k + 1) / 5 * Math.PI / 2, r = out + bay - 0.15, p = (t) => [x, y0 - 1.5 + 1.5 * Math.sin(t), r * (1 - Math.cos(t))]; g.bar(p(a), p(c), 0.16); }
    const e = 0.85, q = out + e, r = 2.3; g.mat(...WHITE); g.box(-X - e, H, -2 * Z + 0.9 - 0.4, X + e, H + 0.2, q, 'T'); g.box(-bw - 0.6, H, out, bw + 0.6, H + 0.2, out + bay + 0.7, 'T'); if (!L) for (let x = -X; x <= X; x += 0.75) g.box(x - 0.07, H - 0.16, 0, x + 0.07, H, q - 0.1, 'T');
    g.mat(CLAY, 0xf0c8b0); const b = -2 * Z + 0.5, c = [[-X - e, H + 0.2, q], [X + e, H + 0.2, q], [X + e, H + 0.2, b], [-X - e, H + 0.2, b]], m = (q + b) / 2, R0 = [-0.8, H + r, m], R1 = [0.8, H + r, m]; g.poly([c[0], c[1], R1, R0]); g.poly([c[2], c[3], R0, R1]); g.poly([c[1], c[2], R1]); g.poly([c[3], c[0], R0]); g.poly([[-bw - 0.6, H + 0.2, out + bay + 0.7], [bw + 0.6, H + 0.2, out + bay + 0.7], [0, H + 1.4, out - 2]]);
  });
  const w = B, zf = Z - 0.9 + out; for (const s of [1, -1]) g.at(s * X, 0, 0, s * Math.PI / 2, () => { g.mat(...TR); g.rect(-Z + 0.9, 0, Z, y0, 0); g.mat(...w); g.rect(s > 0 ? -zf : -Z, y0, s > 0 ? Z : zf, H, 0); if (L < 2) for (const y of [y0 + 0.75, y0 + F + 0.75]) for (const x of [-2.4, 1.8]) glass(g, x, y, 0.86, 1.95, 0.03, 0, 5, room(g)); }); g.at(0, 0, -Z, Math.PI, () => { g.mat(...w); g.rect(-X, 0, X, H, 0); }); return H; } });

// Plastered block of flats around 1900: a rounded bay over five storeys, iron balconies on both sides
addHouse('apartman', { w: 12, h: 23, tints: [0xb09367, 0xa47156, 0x9d998a, 0xaea290, 0x8b8d84, 0xa48473], make: (g) => {
  const L = g.lod, X = 6, W = [STUCCO, 0xffffff, WALL], T = [STUCCO, 0xfff6e8, 2], y0 = 4.6, F = 3.5, n = 5, H = y0 + n * F, R = 2.1, m = L > 1 ? 3 : 6;
  g.at(0, 0, Z - 0.6, 0, () => {
    const s = [{ x: -3.6, y: 0.1, w: 3.6, h: 3.5 }, { x: 0.9, y: 0.1, w: 3.6, h: 3.5 }, { x: 4.6, y: 0.1, w: 1.6, h: 3.3, arch: 'round' }]; g.mat(...W); g.wall(-X, X, 0, y0, s); for (const h of s.slice(0, 2)) { g.mat(...W); g.reveal(h, 0, 0.4); shop(g, h.x, h.w, 3.4, 0x23403c); } g.mat(...W); g.reveal(s[2], 0, 0.3); door(g, 4.6, 0.1, 1.6, 3.2, L ? 0.02 : -0.28, 0x2c3a30);
    for (let f = 0; f < n; f++) { const y = y0 + f * F; for (const [a, b, x] of [[-X, -R, -4], [R, X, 4]]) { const h = { x, y: y + 0.35, w: 1.5, h: 2.5, arch: f === n - 1 ? 'round' : 'seg' }; g.mat(...W); g.wall(a, b, y, y + F, [h]); g.mat(...W); win(g, h, { sur: 0.16, trim: T, hood: 'key', pat: 0, kind: room(g), fr: f % 2 ? 2 : 0, sill: false }); if (L < 2 && f) balcony(g, x, y + 0.32, 2.7, { d: 0.9, rail: f % 3, trim: T, box: false }); }
      for (let i = 0; i < m; i++) { const st = Math.PI / m, a = -Math.PI / 2 + (i + 0.5) * st, q = R * Math.cos(st / 2), w = 2 * R * Math.sin(st / 2); g.at(0, 0, 0, a, () => { const h = { x: 0, y: y + 0.8, w: w * 0.72, h: 2.05 }; g.mat(...W); g.wall(-w / 2, w / 2, y, y + F, [h], q); g.mat(...W); win(g, h, { z: q, d: 0.1, sur: 0.07, trim: T, pat: 0, kind: room(g), fr: 0 }); if (L < 2) { g.mat(...T); g.mould(BAND, -w / 2, w / 2, y - 0.05, q, ''); } }); } if (L < 2) { g.mat(...T); g.mould(LEDGE, -X, -R, y - 0.05, 0, ''); g.mould(LEDGE, R, X, y - 0.05, 0, ''); } }
    g.mat(...T); g.lathe(0, y0 - 1.3, 0, [[0.2, 0], [0.9, 0.35], [1.5, 0.8], [R, 1.3]], m * 2, true, 0, -Math.PI / 2, Math.PI / 2); g.lathe(0, H, 0, [[R, 0], [R + 0.5, 0.35], [R + 0.5, 0.7], [0.05, 1.7]], m * 2, true, 0, -Math.PI / 2, Math.PI / 2); cornice(g, -X, -R, H, { trim: T }); cornice(g, R, X, H, { trim: T });
  }); hull(g, 12, H + 0.7, W); void lerp; void METAL; void GLOW; return H; } });
