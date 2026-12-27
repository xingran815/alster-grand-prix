// July: heat. The whole city sits on the steps by the water and looks at the tower in the sea.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { gulls, parasol, SUM } from '../../kit.js';
import { hull } from '../../ships.js';
import { planes } from './planes.js';
import { shore } from './far.js';
import { frame, hem, lamp, level, milky, quay, rise, sea, slope, trail, bench, walkers, MILK } from './land.js';
import { ices, melons } from './stalls.js';
import { leaner } from './finds.js';
import { cart, fleet, stick, vapur } from './kit.js';
import { EDGE, divers, dog, heat, kites, oldCity, steps, wisteria } from './salacak.js';

const PI = Math.PI, SEA = -2.2;

export const env = { top: 0x3a88d4, mid: 0xb4d8ec, hor: 0xffe4a8, fog: 0xf4dcaa, dens: 0.0016, sun: [-75, 20], sunC: 0xffe8b8, sunI: 6.2, hemi: 1.0, hs: 0xcce4f8, hg: 0xe4c890, exp: 1.05, cloud: 0, snow: 0, wind: 0, win: 0.1, bloom: 0.9, heat: 2.0 };
export const road = { snow: 0, wet: 0, lines: 0 };
export const traits = { dry: true, dusty: true };

const KEDI = 405; // the cat of bronze at the kerb
export function lay(L) {
  const { T, add, pad, boxes, coins, toys, star, spot, zone, sight, mark } = L;
  T.road(140, 0, 0, { w: 8.5 }); T.road(110, -50, 0); T.road(130, 0, 0); mark('kiz', T.len - L.base - 80); T.road(100, 40, 0); T.road(100, 0, 0); T.road(70, -30, 0);
  for (const [s, x, w] of [[90, 3.6, 3.4], [214, -3.4, 3.4], [420, 3.4, 3.4], [530, -3.4, 3.4]]) add('spray', s, x, { w }); for (const [s, x, w, l] of [[126, -3.2, 3.6, 13], [330, 3.4, 3.4, 14], [500, -3, 3.8, 14]]) add('tar', s, x, { w, l }); toys('ball', 180, [4, 6]); toys('ball', 380, [-5.6, -4]);
  coins(40, -4, 3, 6); boxes(160); pad(290, 0, 5); coins(250, -2, 4, 7, 8); star(306, -5.6); coins(440, -4, 2, 7); boxes(556); pad(590, 0, 5); zone(8, 620, 'heat'); sight(60, 480, -1); spot('kedi', 'slow', KEDI - 26, 48);
}

export function build(c) {
  const r = c.r, L = c.len, Fr = frame(c), { F0, loc } = Fr, A = 22, B = 474, crowd = { coats: SUM, y: 0.15, summer: true }, lean = [[136, 254], [376, 484], [576, L]], coast = (s) => loc(s, -(c.hw(s) + EDGE)), spots = (a, b, d) => Array.from({ length: Math.ceil((b - a) / d) + 1 }, (_, i) => Math.min(b, a + i * d));

  // ---- Sea, steps, quay, ground ----------------------------------------------------------
  const shoreline = spots(0, L, 10).map(coast), far = loc(L, -1700); milky(sea(c, Fr, SEA, [...shoreline, far, [-1700, 1500], [-1700, 0]], 0x2a98a0, {}), [0.02, 0.17, 0.24], [0.07, 0.36, 0.40], [...MILK, F0]); c.mirrorY = null;
  c.kerb(0, L, 0, 5); steps(c, A, B); for (const [a, b] of [[0, A], [B, L]]) { c.strip('walk', a, b, -1, [[4.9, 0.16], [9, 0.1], [EDGE, 0]], 0xe0d4bc, { step: 3 }); quay(c, Fr, spots(a, b, 8).reverse().map(coast), a ? spots(a, b, 8).keys().toArray().slice(0, -1) : [], -0.05); }
  { const pts = []; for (let s = 0; s <= L; s += 4) { const k = lean.find(([a, b]) => s >= a && s <= b); pts.push(loc(s, k ? c.hw(s) + 16.5 : 0)); } level(c, Fr, [...pts, loc(L, 480), [480, 700], [480, 0]], [], 'walk', 0xdccfb8); for (const [a, b] of lean) hem(c, 'walk', a, b, 1, 0xdccfb8); }
  const hill = slope(Fr, trail(c, Fr, [[0, L]]), 1, 34, 120, 44), up = (s, x) => Math.max(0, hill(...loc(s, x)) - 0.6), e0 = loc(L, 0), e1 = loc(L, 1); rise(c, Fr, [-240, 465, 0, 825], 15, hill, [1.3, 1.06, 0.62], (X, f) => (X - e0[0]) * (e1[1] - e0[1]) - (f - e0[1]) * (e1[0] - e0[0]) > -4); // grass as dry as straw

  // ---- Across the water ---------------------------------------------------------------
  c.land('kizKulesi', Fr.at(-256, 284, SEA, 1.05).scale(new THREE.Vector3(1.18, 1.18, 1.18))); c.star(330, -118, 14, 30); oldCity(c, Fr.at(-760, 170, SEA, PI / 2)); shore(c, F0, [[-560, -330, 40], [-640, -260, 34], [-740, -290, 40]], -1, { n: 40, lit: 0 }); shore(c, F0, [[-830, 640, 40], [-860, 900, 60], [-820, 1300, 70]], -1, { n: 140, lit: 0 });
  { const W = [[[-120, 120], [-330, 330], 2.2, 0], [[-240, 60], [-420, 420], 2.8, 0], [[-520, -60], [-330, 640], 5.5, 1], [[-420, 620], [-600, 40], 6, 1], [[-300, 380], [-190, 330], 1.4, 0]], M = new THREE.Matrix4(), U = new THREE.Matrix4(), boats = [fleet(c, W.length, (b) => { hull(b, 9, 2.8, 1.5, 0xf4f0e6, 0x1f6f8a); b.box('plain', 0, 1.2, -0.6, 1.8, 1.2, 2.6, 0xf4f0e6).box('glass', 0, 1.7, -0.6, 1.84, 0.5, 2.3, 0x40586a).box('plain', 0, 2.4, 0.4, 2.2, 0.08, 4.4, 0xe8e0d0); }, { glass: 'plain' }, false), fleet(c, W.length, vapur, { glow: 'plain', glass: 'plain', gloss: 'plain' }, false)]; c.anims.push((t) => { if (!c.g.visible) return; W.forEach(([a, b, v, big], i) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = ((t * v + i * 90) % l) / l; for (const j of [0, 1]) boats[j](i, M.copy(F0).multiply(U.makeRotationY(-Math.atan2(b[0] - a[0], b[1] - a[1])).setPosition(a[0] + (b[0] - a[0]) * k, big === j ? SEA + 0.15 + Math.sin(t * 1.1 + i) * 0.12 : -400, -a[1] - (b[1] - a[1]) * k))); }); }); }
  gulls(c, 14, 300, -70, 16);

  // ---- On the water side: rods, benches, moored boats, jumpers, kites -------------------------
  divers(c, 118); divers(c, 292); kites(c, [[150, -34, 17], [262, -40, 21], [420, -36, 18]]);
  const rod = (s) => { const x = -(c.hw(s) + EDGE - 0.9); c.crowd.add(c.mat(s, x, 0.05, -PI / 2), r.pick(SUM), 0xf0e4c0, 0, -1, { calm: 'idle', loud: 'wave', summer: true }); const b = c.b.at(c.mat(s, x, 0.05, -PI / 2)); stick(b, 'plain', [0.25, 1.0, 0.3], [0.5, 3.6, 3.8], 0.03, 0x2a2420, 0.01, 4); stick(b, 'plain', [0.5, 3.6, 3.8], [0.5, -2, 5.2], 0.008, 0xf0f0e8, 0.008, 3); }; for (let s = 484; s < L - 4; s += r.range(4, 8)) rod(s); for (const s of [6, 11, 17]) rod(s);
  for (let s = 486; s < L - 8; s += 12) { bench(c.at(s, -(c.hw(s) + 8), 0.1, -PI / 2)); c.crowd.add(c.mat(s, -(c.hw(s) + 8), 0.08, -PI / 2), r.pick(SUM), 0xf0e4c0, 0, -1, { calm: 'sit', loud: 'sit', summer: true, low: true }); } for (let i = 0; i < 9; i++) { const s = 490 + i * 17, b = c.b.at(c.mat(s, -(c.hw(s) + EDGE + 5), SEA + 0.05, r.range(-0.2, 0.2) + PI / 2, true)); hull(b, 6.4, 2.3, 1.3, r.pick([0x1f6f9a, 0xf4f0e6, 0xc83a2a, 0x2f8a5a]), 0x7a2a1c); b.box('plain', 0, 0.85, 0.6, 1.9, 0.08, 0.4, 0xa87848).box('plain', 0, 0.85, -1.2, 1.7, 0.08, 0.4, 0xa87848); }

  // ---- On the land side: old wooden houses, trees, trellis, the slope above -------------------
  const walls = []; for (let s = 8; s < L - 6;) { const kind = r() < 0.72 ? 'cumba' : 'karakoy', w = kind === 'cumba' ? 9.4 : 14.4; if (s > 256 && s < 336) { s += 80; continue; } const m = c.mat(s + w / 2, c.hw(s) + 19 + r() * 1.5, -0.1, -PI / 2).clone(); c.houses.add(kind, m, { seed: r(), xmas: false }); if (kind === 'cumba' && r() < 0.6) walls.push(m); s += w + (r() < 0.3 ? 7 : 0.6); }
  for (const x of [56, 78, 100, 126, 152]) for (let s = r() * 6; s < L - 4; s += 15.5) if (r() < 0.8) c.houses.add(r.pick(['cumba', 'cumba', 'apartman', 'karakoy']), c.mat(s, x + r() * 6, up(s, x) - 1.8, -PI / 2 + r.range(-0.12, 0.12)), { seed: r(), xmas: false }); wisteria(c, 262, 334, walls);
  const trees = [], tree = (s, x, h) => trees.push([c.mat(s, x, up(s, Math.max(0, x)) - 0.25, r() * 6).clone(), h, r.pick([0xd8dcc4, 0xc4ccb4, 0xd4d4bc])]); for (let s = 12; s < L - 6; s += 13) if (s < 250 || s > 340) tree(s, c.hw(s) + 6.6, r.range(12, 16)); for (let i = 0; i < 90; i++) tree(r.range(0, L - 4), r.range(38, 160), r.range(8, 14)); for (let s = 266; s < 334; s += 9) tree(s, c.hw(s) + r.range(9, 20), r.range(13, 17)); for (let s = 496; s < L - 8; s += 24) tree(s, -(c.hw(s) + 5.4), r.range(11, 14)); planes(c, trees);
  c.lamps(26, L - 6, 34, { off: 1.0, make: (b) => lamp(b) }); for (let s = 14; s < L - 10; s += r.range(14, 24)) { const x = c.hw(s) + r.range(4.6, 6); dog(c.at(s, x, 0.13, r() * 6), r.pick([0xc89a60, 0xe0c8a0, 0x3a302a, 0x8a6844])); }
  const seller = (s, sd, off, fn, n = 5) => { const x = sd * (c.hw(s) + off); fn(c.at(s, x, 0.15, -sd * PI / 2), r); c.crowd.add(c.mat(s, x + sd * 1.0, 0.15, -sd * PI / 2), 0xf4f0e8, 0x8a1c24, 0.1, -1, { calm: 'wave', loud: 'wave', summer: true }); for (let i = 0; i < n * Q.crowd; i++) { const k = r() < 0.4 ? 0.68 : 1; c.crowd.add(c.mat(s + r.range(-2, 2), x - sd * r.range(1.7, 2.6), 0.15, sd * PI / 2 + r.range(-0.4, 0.4)).scale(new THREE.Vector3(k, k, k)), r.pick(SUM), r.pick(SUM), 0, -1, { calm: 'talk', loud: 'talk', summer: true }); } };
  for (const s of [64, 236, 452]) { seller(s, 1, 4.2, ices, 7); stick(c.at(s, c.hw(s) + 5, 0.15, -PI / 2), 'metal', [0.3, 1.25, 0.2], [0.75, 2.15, 1.9], 0.035, 0xc8ccd0, 0.035, 6); c.b.ball('gloss', 0.77, 2.2, 1.98, 0.12, 0xf8e4ea, 1, 1.2, 9).cone('two', 0.77, 2.12, 1.98, 0.08, -0.24, 0xd8a058, 8); } for (const s of [38, 196, 372, 548]) seller(s, 1, 4.4, melons, 3); for (const s of [152, 346, 512]) seller(s, 1, 4.2, samovar, 4); seller(570, -1, 3.6, (b) => cart(b, 0), 3);
  for (let s = 24; s < L - 12; s += r.range(9, 14)) { if (s > 254 && s < 338) continue; parasol(c.at(s, c.hw(s) + 7.8, 0.12), 0, 0, r.pick([0xd8442c, 0x1f8f9a, 0xe8a828, 0xf0ece0])); for (let k = 0; k < 3; k++) if (r() < 0.75) c.crowd.add(c.mat(s + Math.sin(k * 2.1) * 1.1, c.hw(s) + 7.8 + Math.cos(k * 2.1) * 1.1, 0.1, Math.atan2(-Math.cos(k * 2.1), Math.sin(k * 2.1)) + PI), r.pick(SUM), 0xf0e4c0, 0, -1, { calm: 'sit', loud: 'sit', summer: true, low: true }); }
  leaner(c.at(KEDI, c.hw(KEDI) + 1.25, 0.12, -PI / 2)); for (const sd of [-1, 1]) { walkers(c, 4, L - 8, sd, 2.2, 0.2, 1.8, SUM); for (const [a, b] of sd < 0 ? [[4, L - 6]] : [[4, KEDI - 3.5], [KEDI + 3.5, L - 6]]) c.people(a, b, sd, 1.0, 1.4, 0.24, { ...crowd, amp: 0.7 }); }
  heat(c); c.anims.push((t, dt, s) => { c.g.visible = s > c.mark('rise') - 6; }); // nobody sees the shore from under water
}
// Tea from a tall brass urn on a cloth, with rows of small glasses
function samovar(b) {
  b.box('plain', 0, 0, 0, 2.2, 0.9, 1.0, 0x8a1c24); b.box('plain', 0, 0.9, 0, 2.4, 0.05, 1.15, 0xf0e4cc); for (let i = 0; i < 9; i++) b.box('plain', -1.1 + i * 0.275, 0.55, 0.52, 0.14, 0.3, 0.02, i % 2 ? 0xe8b428 : 0x1f7f8a); const x = -0.55; for (const [y, a, q, h] of [[0.95, 0.22, 0.16, 0.12], [1.07, 0.2, 0.3, 0.2], [1.27, 0.3, 0.32, 0.4], [1.67, 0.32, 0.18, 0.16], [1.83, 0.12, 0.12, 0.3], [2.13, 0.2, 0.17, 0.05]]) b.cyl('metal', x, y, 0, a, q, h, 0xd8a840, 18); b.ball('gloss', x, 2.32, 0, 0.17, 0xf4f0e4, 1, 0.9, 12); stick(b, 'metal', [x, 1.25, 0.3], [x, 1.2, 0.5], 0.03, 0xd8a840); for (const e of [-1, 1]) b.torus('metal', x + e * 0.36, 1.52, 0, 0.09, 0.02, 0xd8a840, 1, 0, 0, 10);
  for (let i = 0; i < 18; i++) b.cyl('gloss', 0.1 + (i % 6) * 0.17, 0.96, -0.25 + (i / 6 | 0) * 0.22, 0.035, 0.045, 0.13, 0xb83c14, 8);
}
