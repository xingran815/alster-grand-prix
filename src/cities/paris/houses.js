// Houses of the boulevards: cream limestone, tall French windows, iron balconies along the second and the fifth floor, zinc roofs full of dormers and chimney pots.
import { addHouse, ASHLAR, STUCCO, SHOP, ORN, GLOW, METAL, PAINT, IRON, WOOD, CLAY, RAIL, KEY_, BAND, LEDGE, ROSE, CARTOUCHE_, glass, win, cornice, dormer, door, balcony, pier, enseigne } from './kit.js';

const LIME = [ASHLAR, 0xffffff, 1], TRIM = [STUCCO, 0xffffff, 2], ZINC = 0x7d8b98;
// o: n axes, floors [height, window height, style], shop colour of the ground floor
const boulevard = (o) => ({ w: o.w, h: o.h, tints: [0xf4e6c8, 0xeedcba, 0xf6ead2, 0xe8d6b4], make(g) {
  const W = o.w, X = W / 2, L = g.lod, z0 = 5.7, n = o.n, p = W / n, xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * p); let y = 4.3;
  g.at(0, 0, z0, 0, () => {
    // ground floor: arches of rusticated stone with cafes and shops behind glass, the house door in the middle
    const gate = (n - 1) >> 1, hs = xs.map((x, i) => ({ x, y: i === gate ? 0.1 : 0.45, w: i === gate ? 2 : p - 0.95, h: i === gate ? 3.6 : 3.2, arch: o.arch ? 'seg' : null })); g.mat(...LIME); g.wall(-X, X, 0, y, hs);
    hs.forEach((h, i) => { g.mat(...LIME); if (!L) g.reveal(h, 0, 0.4); if (i === gate) door(g, h.x, h.y, h.w, h.h, L ? 0.02 : -0.38, 0x1f3a34); else { glass(g, h.x, h.y, h.w, h.h, L ? 0.02 : -0.38, 7, 1, 0, SHOP); if (!L) { g.mat(WOOD, 0xffffff, 3); g.box(h.x - h.w / 2, h.y + 2.55, -0.36, h.x + h.w / 2, h.y + 2.95, -0.2, 'B'); g.box(h.x - h.w / 2, h.y, -0.36, h.x + h.w / 2, h.y + 0.35, -0.2, 'B'); }
      if (L < 2 && (i + 1) % 3) { const a = h.x - h.w / 2 - 0.15, b = h.x + h.w / 2 + 0.15, t = 3.35, d = 1.5; g.mat(PAINT, 0xffffff, 3); g.poly([[a, t - 0.75, d], [b, t - 0.75, d], [b, t, 0.02], [a, t, 0.02]]); g.poly([[b, t - 0.75, d], [a, t - 0.75, d], [a, t, 0], [b, t, 0]]); g.poly([[a, t - 1, d], [b, t - 1, d], [b, t - 0.75, d], [a, t - 0.75, d]]); g.light(h.x, 2.6, 0.8, 1.6, 0xffc070, 0.5); } } });
    for (const e of [-1, 1]) enseigne(g, e * p * (n - 1) / 2 * (n > 4 ? 0.75 : 1), 3.44, n > 4 ? 5 : 3.2, 0.16);
    if (!L) { g.mat(...LIME); for (let k = 0; k <= n; k++) { const x = (k - n / 2) * p; for (let q = 0; q < 7; q++) g.box(x - 0.42, 0.1 + q * 0.6, 0, x + 0.42, 0.62 + q * 0.6, 0.07, 'B'); } } g.mat(...TRIM); g.mould(BAND, -X, X, y - 0.2, 0, '');
    o.floors.forEach(([h, wh, st], f) => {
      const noble = st === 'noble', long = st === 'long', wy = noble || long ? 0.08 : 0.55, w = 1.28, l = xs.map((x) => ({ x, y: y + wy, w, h: wh, arch: st === 'arch' ? 'seg' : null })); g.mat(...LIME); g.wall(-X, X, y, y + h, l);
      l.forEach((q, i) => { g.mat(...LIME); win(g, q, { pat: 0, fr: 0, d: 0.24, sur: 0.17, trim: TRIM, sill: !(noble || long), hood: noble ? (i % 2 ? 'seg' : 'tri') : st === 'key' ? 'key' : st === 'flat' ? 'flat' : null, frz: 0.22 }); if (L < 2 && !noble && !long) { g.mat(IRON, 0x20262a); g.rect(q.x - w / 2 - 0.08, q.y - 0.02, q.x + w / 2 + 0.08, q.y + 0.85, 0.16, RAIL[f % 4]); g.mat(METAL, 0x20262a); g.box(q.x - w / 2 - 0.1, q.y + 0.83, 0.12, q.x + w / 2 + 0.1, q.y + 0.88, 0.19); } });
      if (noble || long) balcony(g, 0, y + 0.02, W - 0.1, { d: noble ? 1.05 : 0.85, rail: noble ? 1 : 2, trim: TRIM, box: false });
      if (L < 2) { g.mat(...LIME); for (const s of [-1, 1]) for (let q = 0; q < Math.floor(h / 0.6); q++) if (!L) g.box(s * (X - 0.32) - 0.3, y + 0.05 + q * 0.6, 0, s * (X - 0.32) + 0.3, y + 0.55 + q * 0.6, 0.07, 'B'); if (!noble && !long && f) { g.mat(...TRIM); g.mould(LEDGE, -X, X, y - 0.1, 0, ''); } }
      if (noble && !L) for (let k = 1; k < n; k++) { g.mat(ORN, 0xfff4e0, 1); g.rect((k - n / 2) * p - 0.33, y + 1.6, (k - n / 2) * p + 0.33, y + 2.7, 0.05, CARTOUCHE_); }
      y += h;
    });
    cornice(g, -X, X, y, { trim: TRIM, step: 0.8 }); y += 0.74; const h1 = 3.5, in1 = 1.15, D = 11.4;
    g.mat(METAL, ZINC); const seams = (z, q) => g.poly(q); seams(0, [[-X, y, -0.25], [X, y, -0.25], [X, y + h1, -in1], [-X, y + h1, -in1]]); g.poly([[-X, y + h1, -in1], [X, y + h1, -in1], [X, y + h1 + 1.5, -D / 2], [-X, y + h1 + 1.5, -D / 2]]); g.poly([[X, y + h1, -D + in1], [-X, y + h1, -D + in1], [-X, y + h1 + 1.5, -D / 2], [X, y + h1 + 1.5, -D / 2]]); g.poly([[X, y, -D], [-X, y, -D], [-X, y + h1, -D + in1], [X, y + h1, -D + in1]]);
    if (!L) { g.mat(METAL, 0x98a6b2); for (let x = -X + 0.5; x < X; x += 0.62) g.bar([x, y, -0.22], [x, y + h1, -in1 + 0.02], 0.045); } g.mat(METAL, 0x8b99a6); g.box(-X, y + h1 - 0.08, -in1 - 0.12, X, y + h1 + 0.1, -in1 + 0.12, 'B');
    for (const x of xs) dormer(g, x, y + 0.35, -0.42, 1.12, 1.75, { style: 'arch', back: 1.5 });
    // the walls between the houses rise above the roof and carry rows of clay pots
    for (const s of [-1, 1]) { const x = s * (X - 0.32), t = y + h1 + 2.3; g.mat(STUCCO, 0xc8baa0); g.box(x - 0.32, y - 0.3, -D + 0.6, x + 0.32, y + h1 + 0.6, -0.5, 'D'); if (L < 2) for (const [a, b] of [[-3.4, -1.5], [-8.8, -6.6]]) { g.box(x - 0.36, y + h1, a, x + 0.36, t, b, 'D'); if (!L) { g.mat(CLAY, 0xe8a080); for (let q = a + 0.25; q < b; q += 0.42) g.cyl(x, t, q, 0.13, 0.62, 6, 0.1); g.mat(STUCCO, 0xc8baa0); } } }
    g.mat(...LIME); for (const s of [1, -1]) { const q = [[s * X, 0, 0], [s * X, 0, -D], [s * X, y, -D], [s * X, y, 0]]; g.poly(s > 0 ? q : q.reverse()); } g.poly([[X, 0, -D], [-X, 0, -D], [-X, y, -D], [X, y, -D]]);
    if (L < 2) for (const s of [1, -1]) { const quad = (m, a, b, q0, q1, d) => { const x = s * (X + d), q = [[x, q0, a], [x, q0, b], [x, q1, b], [x, q1, a]]; g.mat(...m); g.poly(s > 0 ? q : q.reverse()); }; for (const [a, b] of [[-3.4, -1.5], [-8.8, -6.6]]) quad([STUCCO, 0xb4a486], a, b, 5, y, 0.02); for (let f = 0; f < 4; f++) for (const z of [-4.6, -9.6]) { quad([PAINT, 0xf0ece2], z + 0.12, z - 1.02, 5.9 + f * 3.4, 7.8 + f * 3.4, 0.03); quad([PAINT, 0x2c3844], z, z - 0.9, 6 + f * 3.4, 7.7 + f * 3.4, 0.05); } } // where a row ends: the flues of the chimneys and small windows show
  }); return y + 6;
} });
addHouse('haussmann', boulevard({ w: 17, h: 28, n: 5, arch: true, floors: [[2.9, 1.9, 'key'], [4, 3, 'noble'], [3.6, 2.45, 'flat'], [3.4, 2.3, 'key'], [3.2, 2.35, 'long']] }));
addHouse('haussmann2', boulevard({ w: 13.2, h: 27, n: 4, floors: [[3, 1.95, 'arch'], [3.8, 2.9, 'noble'], [3.5, 2.4, 'key'], [3.3, 2.2, 'flat'], [3.1, 2.3, 'long']] }));
export const PARIS = ['haussmann', 'haussmann2'];
void pier; void GLOW; void ROSE; void KEY_;
