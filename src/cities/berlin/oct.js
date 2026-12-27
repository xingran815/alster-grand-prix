// October: the Festival of Lights. Under gates of light along Unter den Linden, over Pariser Platz, through the Brandenburg Gate and into the Tiergarten.
import * as THREE from '../../../vendor/three.module.min.js';
import { crown } from '../../props.js';
import { HEART } from '../../kit.js';
import { watchers, thrift } from './kit.js';
import { LINDEN } from './houses.js';
import { project } from './projection.js';
import { heartGates, skyBeams, NEON } from './lights.js';
import './gate.js';

const ENV = { night: 1, top: 0x040a24, mid: 0x13235c, hor: 0x573a66, fog: 0x2a2a50, dens: 0.0011, sun: [160, 30], sunC: 0x9fb0ff, sunI: 0.42, hemi: 0.42, hs: 0x5a70d0, hg: 0x8a5a50, exp: 1.06, cloud: 0.4, stars: 0.7, snow: 0, wind: 0.25, win: 2.5, bloom: 0.95 };
const K = 1.6, SQ = 172, GATE = 372, STERN = 604; // scale of the gate; where the square begins; the gate; the road bends round the Victory Column
const GOLD = [0xd89a30, 0xc8742a, 0xe4b848, 0xa88a34, 0xd86a28];

export default {
  month: { id: 'oct', cal: [9], cards: [{ at: 0, date: '9 to 18 October', title: 'Festival of Lights', text: 'For ten nights, artists painted about 40 buildings with light. Some three million people came to look.', src: 'https://www.presseportal.de/pm/74846/6373870' }] },
  env: ENV, road: { snow: 0, wet: 0.9, cobble: true, reflect: 0.75, tint: 0xe8dcd0 },
  lay({ T, coins, boxes, pad, star, sight, spot }) {
    T.road(SQ, 0, 0, { w: 8 }); T.road(120, 0, 0, { w: 9 }); T.road(GATE - SQ - 120 - 22, 0, 0, { w: 5.1 }); T.road(44, 0, 0, { w: 5.1 }); T.road(90, 0, 0, { w: 8.5 }); T.road(120, 0, 0); T.road(100, 60, 0); T.road(110, -60, 0); /* round the Victory Column */
    coins(40, -4, 4, 8, 9); boxes(140); star(SQ + 70, 0); pad(GATE - 36, 0, 5); coins(GATE + 20, 0, 0, 6, 7); boxes(GATE + 100); sight(SQ - 30, GATE - 20); spot('fox', 'moin', GATE + 24, 330);
  },
  build(c) {
    const r = c.r, L = c.len, o = {}; c.mirrorBare = c.mirrorAlone = true; thrift(c); c.mirrorY = c.T.at(c.s0 + 10, o).p[1] - 0.02;
    // ---- Ground: broad pavements, the paved square, the park
    c.kerb(0, SQ, 0, 30); c.both('walk', SQ - 1, GATE + 30, [[-0.2, -0.02], [0.1, 0.03], [14, 0.04], [30, 0.05], [90, 0.06]], 0xffffff); c.kerb(GATE + 28, L, 0, 9); c.both('lawn', GATE + 28, L, [[8.8, 0.18], [30, 0.3], [160, 0.6]], 0x8a9a50);
    // ---- Unter den Linden: rows of limes hung with lamps, houses behind them
    for (const e of [-1, 1]) { c.street(-4, SQ - 6, e, 21, { kinds: LINDEN, xmas: false }); for (let s = 6; s < SQ - 8; s += 13) { c.at(s, e * (c.hw(s) + 10 + r()), 0.1); lamplit(c, r.range(9, 11), r.pick([0xffc060, 0xffb040])); crown(c.b, 10, r, 0.66, 0.34, GOLD, 120); c.glow(s, e * 25, 5, NEON[((s / 13) | 0) % 7], 3.4, 13); c.glow(s, e * 15, 3.5, 0xffb060, 1.2, 7); } watchers(c, 6, SQ, e, 1.4, 4.4, 260, GATE, { phones: 0.35, coats: COATS, summer: false, hats: HATS }); }
    c.fence(4, GATE - 30); heartGates(c, Array.from({ length: 8 }, (_, i) => ({ s: 34 + i * 17, w: 14.5, h: 13 })));
    // ---- Pariser Platz: the hotel on the left, sandstone fronts, two quiet houses beside the gate
    const house = (k, s, x, ry, w) => c.houses.add(k, c.mat(s, x, 0.05, ry).clone(), { width: w, seed: r(), xmas: false }); const HX = 47;
    for (const e of [-1, 1]) { let s = SQ + 6; for (const [k, w] of e < 0 ? [['platzhotel', 27], ['platzhotel', 27], ['platzstein', 21], ['platzstein', 21], ['platzhaus', 17], ['platzhaus', 17], ['linden', 22]] : [['platzstein', 21], ['platzhaus', 17], ['platzstein', 21], ['platzstein', 21], ['linden', 22], ['platzhaus', 17], ['platzhaus', 17], ['platzstein', 21]]) { house(k, s + w / 2, e * (HX + 6), -e * Math.PI / 2, w); c.glow(s + w / 2, e * (HX - 2), 6, NEON[(s * 3 | 0) % 7], 4.2, 15); c.glow(s + w / 2, e * (HX - 14), 5, 0xffb870, 1, 10); s += w; } house('platzhaus', SQ - 6, e * 32, Math.PI, 17); house('platzstein', SQ - 6, e * 50, Math.PI, 21); for (const x of [58, 75]) house('platzhaus', GATE + 2, e * x, 0, 17); c.star(SQ + 60, e * HX, 12, 62); c.star(GATE + 2, e * 66, 10, 26); }
    for (const e of [-1, 1]) { watchers(c, SQ + 2, GATE - 26, e, 1.3, 4, 340, GATE, { phones: 0.45, coats: COATS, summer: false, hats: HATS }); watchers(c, SQ + 4, GATE - 30, e, 6, 26, 360, GATE, { even: true, phones: 0.35, coats: COATS, summer: false, hats: HATS }); watchers(c, GATE + 26, L - 6, e, 1.4, 4.5, 300, GATE - 200, { phones: 0.4, coats: COATS, summer: false, hats: HATS }); }
    // hearts and globes of light standing among the people
    for (const [s, x, k, col] of [[SQ + 34, -20, 2.6, 0xff2f5a], [SQ + 34, 20, 2.6, 0xff2f5a], [SQ + 84, -24, 2.1, 0xff7a2a], [SQ + 84, 24, 2.1, 0xc04dff], [SQ + 128, -23, 1.7, 0x37b6ff], [SQ + 128, 23, 1.7, 0xffc030]]) { const b = c.at(s, x, 0.05); b.cyl('metal', 0, 0, 0, 1.1, 0.9, 0.5, 0x20242a, 16); b.geom('glow', HEART, b.local(0, 0.5 + k * 1.02, 0, 0, 0, 0, k, k, k * 1.6), col, 1.5); for (let i = 0; i < 40; i++) { const t = (i / 40) * 6.283; b.light(Math.sin(t) ** 3 * k * 1.1, 0.5 + k * 1.1 + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 * k * 1.05, k * 0.4, 0.5, 0xfff0e0, 1.4, i / 40); } c.glow(s, x, 3, col, 3.2, 13); }
    // ---- The gate with its pictures of light
    const gate = c.land('brandenburg', c.mat(GATE, 0, 0, 0).clone(), K); project(c, gate, { w: 60, h: 27, k: 1.4, hold: 7, first: 0, plain: 22.3 }); for (const [x, col] of [[-26, 0xff4a7a], [-12, 0xffa040], [0, 0xffd080], [12, 0x4aa0ff], [26, 0xb050ff]]) c.glow(GATE - 14, x, 5, col, 0.8, 11); c.glow(GATE, 0, 6, 0xffb060, 1.4, 12); c.glow(GATE + 20, 0, 6, 0xffa050, 1.5, 12);
    c.land('siegessaeule', c.mat(STERN, 0, 0).clone().multiply(new THREE.Matrix4().makeTranslation(-4, 0, -88)), 1.4);
    skyBeams(c, [[GATE + 10, -44, 8], [GATE + 10, 44, 8], [GATE + 30, -30, 2], [GATE + 30, 30, 2], [SQ + 10, -60, 24], [SQ + 10, 60, 24]], [0xff3a7a, 0x3a8aff, 0xffa030, 0x9a4dff, 0x30d0a0, 0xff4fc8]);
    // ---- Behind the gate: the golden trees of the park, each row in its own colour
    for (const e of [-1, 1]) for (let s = GATE + 34, i = 0; s < L; s += 12, i++) for (const x of [13, 24, 37]) { if (e < 0 && s > STERN + 10 && x > 13) continue; c.at(s + (x === 24 ? 6 : 0), e * (x + r() * 2), 0.2); const h = x === 13 ? 11 : r.range(13, 17); if (x === 13) lamplit(c, h, NEON[(i + (e > 0 ? 3 : 0)) % 7]); else c.b.cyl('plain', 0, 0, 0, 0.26, 0.16, h * 0.6, 0x3a2f28, 7); crown(c.b, h, r, 0.64, 0.36, GOLD, x === 13 ? 104 : x === 24 ? 96 : 72); if (x === 13) c.glow(s, e * 11, 2.4, NEON[(i + (e > 0 ? 3 : 0)) % 7], 4, 11); }
    c.fence(GATE + 30, L - 4);
  },
};
// A lime without snow, lamps of one colour in its boughs
const lamplit = (c, h, col) => { const b = c.b, r = c.r, k = h / 11; c.prop('linden', b.local(0, 0, 0, 0, r() * 6, 0, k, k, k), { snow: false }); for (let i = 0; i < h * 9; i++) { const a = r() * 6.283, q = r(), R = h * 0.33 * Math.sqrt(q); b.light(Math.cos(a) * R, h * (0.66 + (r() - 0.45) * 0.56 * (1 - q * 0.6)), Math.sin(a) * R, 0.2, col, 1.5, r()); } };
const HATS = [0x222428, 0x7a2a2a, 0x2f4a6a, 0xc8a060, 0x4a5a3a]; const COATS = [0x2a3550, 0x7a2a2a, 0x3a4a3a, 0x8a6a3a, 0x222428, 0x5a3a6a, 0xb8b2a4, 0x2a6a7a, 0xa8421e, 0xc89a3a]; 
