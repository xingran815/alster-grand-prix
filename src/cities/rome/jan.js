// January: the storm has gone, the Tiber runs high. Along the embankment and past the island in the river; a fallen umbrella pine is the ramp.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { towers } from '../../focus.js';
import { gulls, stroll } from '../../kit.js';
import { F } from '../../track.js';
import { clamp, lerp, smooth } from '../../util.js';
import { grove, paved } from './land.js';
import { Plan, TOWN, curve, inside } from './terra.js';
import { FABRICIO, drift, river } from './tiber.js';
import { pinefall } from './pinefall.js';
import { paving } from './paving.js';
import { veil } from './apart.js';
import * as I from './kit.js';

const { WET, FLOOD } = F, PI = Math.PI, FALL = 282; // FALL: where the ramp begins, the fallen pine

export const env = { top: 0x4a6a94, mid: 0x8a9cb4, hor: 0xe8d4b8, fog: 0xc8c0b4, dens: 0.0015, sun: [60, 17], sunC: 0xffd8a8, sunI: 3.2, hemi: 0.95, hs: 0xb0c4e0, hg: 0x9a8a74, exp: 1.0, cloud: 0.85, snow: 0, wind: 0.6, win: 0.9, bloom: 0.55 };
export const road = { snow: 0, wet: 0.75, reflect: 0.6, cobble: true, lines: 0 };
export const traits = { dry: true };

export function lay(L) {
  const { T, pad, boxes, coins, kicker, mover, star, sight, mark, here } = L;
  T.road(150, 0, 0, { w: 8 }); T.road(110, 38, 0); T.road(60, 0, 0);
  T.flags = WET; T.road(90, 0, -5); mark('banchina', here()); T.flags = FLOOD; T.road(120, -34, 0, { bank: 0 }); T.flags = WET; T.road(80, 0, 5); T.flags = 0;
  T.road(90, -40, 0); T.road(40, 0, 0);
  const q = T.marks.banchina - L.base; boxes(96); coins(170, -4, 4, 7); kicker(FALL, 3.4, 5.4, 15, 3, 'stall'); star(306, 3.4, 4.6); coins(q + 10, 4, -4, 8); mover(q + 84, 0, 2, 'crate', { r: 1.2, len: 1.2, sway: 4 }); pad(q + 140, 0, 5); boxes(q + 262); pad(q + 300, 0, 5); sight(90, 230, -1); sight(q + 30, q + 100, -1);
}

// Metres of the stretch: where the road goes down to the lower bank, where it is up again, where Ponte Fabricio crosses
const DOWN = 325, UP = 612, BRIDGE = 500, KERB = 2.4, TRAVE = 0xb8ac98, MUD = 0x8a7458, WALLS = 0xdccdb4;
export function build(c) {
  paving(c); veil(c, [[330, 60]]); // from the start one does not see how the road goes down to the river
  const P = new Plan(c), r = c.r, lv = Q.level ?? 2, L = c.len, A0 = -44, sign = I.boards(c), V = new THREE.Vector3(), step = (a, b, s) => smooth((s - a) / (b - a));
  const level = (s) => lerp(-3.4, -5.08, step(230, 400, s)), U = (s) => 3 * step(330, 420, s) * (1 - step(545, 622, s)), low = (s) => step(DOWN, DOWN + 34, s) * (1 - step(554, 560, s)); // height of the river, of the streets on the right, 1: open lower bank without a parapet
  // ---- River ----------------------------------------------------------------
  // Both banks at the same steps up the river: near X, f, far X, f, water, top of the near wall
  const bank = [], FAR = [[-86, -60], [-86, 0], [-86, 60], [-86, 110], [-86, 170], [-76, 232], [-50, 290], [-24, 335], [-4, 375], [16, 440], [21, 465], [25, 488], [26, 510], [16, 545]]; [-60, 0, 60, 110, 160, 200, 240, 280, 320, 360, 400, 440, 480, 530].forEach((s, i) => bank.push([...P.where(s, -c.hw(s) - KERB - 0.3), ...FAR[i], level(s), 0])); for (const q of [[163, 560, 8, 542], [156, 590, -5, 530], [135, 614, -30, 512], [95, 620, -60, 490], [20, 588, -100, 455], [-60, 532, -140, 425], [-180, 448, -230, 360], [-420, 280, -470, 192]]) bank.push([...q, level(600), 0]);
  const B = curve(bank, 8), near = B.map((q) => [q[0], q[1], q[4]]), far = B.map((q) => [q[2], q[3], q[4]]), bed = [...near, ...far.slice().reverse()]; river(P, near, far, { color: 0x5c4630 }); drift(c, P, near.map(([X, f, y], i) => [lerp(X, far[i][0], 0.06), lerp(f, far[i][1], 0.06), y]), far, lv ? 46 : 22, 3.6);
  c.mirrorY = 0; { const o = {}; c.anims.push((t, dt, s) => { if (s > -200 && s < L + 60) c.mirrorY = c.T.at(c.s0 + clamp(s + 10, 0, L - 1), o).p[1] + (s > 380 && s < 540 ? 0.04 : 0); }); } // the mirror lies where the wet road is; the river is too rough to show the difference
  river(P, ...[-1, 1].map((sd) => Array.from({ length: 48 }, (_, i) => { const s = 398 + i * 3.4; return [...P.where(s, sd * (c.hw(s) + KERB + (sd < 0 ? 0.6 : 0))), -4.95]; })), { color: 0x6a543c, thin: [6, 24, 116, 136], foam: 0.3, speed: 1.1, reflect: 0.9, wave: 0.7 }); // what has come over the kerb
  // ---- Ground and walls ----------------------------------------------------------
  const over = (q) => (q.x > 0 ? U(q.s) : 0), hill = (X, f) => 34 * smooth((-X - 175 - 0.1 * f) / 150) * (0.8 + 0.2 * Math.sin(f * 0.013)), wet = (X, f) => inside(bed, X, f) || [[9, 0], [-9, 0], [0, 9], [0, -9]].some(([x, y]) => inside(bed, X + x, f + y));
  P.ground((X, f, q) => (q.x < -q.hw - 2 && wet(X, f) ? -12 : Math.abs(q.x) < q.hw + 12 && q.s > -70 && q.s < L + 9 ? Math.min(q.y, over(q)) - 2.4 : hill(X, f) + over(q) - 0.12), (X, f, q, y) => (y > 3.4 && q.x < 0 ? 0x5c6b42 : q.x > 0 && q.x < 62 && q.s > 24 && q.s < 318 ? 0x7d8a54 : 0xa49a88), { st: 8 });
  const wide = (s) => lerp(11.1, 19, Math.max(step(286, 312, s), 1 - step(8, 20, s))), w = (s) => lerp(4.6, KERB, step(298, 326, s) * (1 - step(606, 628, s))), rim = (s, y) => Math.max(U(s), y + 0.15) + 0.95 * smooth((U(s) - y - 0.1) / 1); // the pavement on the right and the wall behind it
  c.both('plain', A0, L, [[0, -0.02], [0.02, 0.15], [0.32, 0.16]], TRAVE, { step: 3 }); P.band('walk', A0, L, (s, h, y, g) => [[h + 0.32, g(h + 0.32) + 0.16], [h + w(s), g(h + w(s)) + 0.17]], 0xc8beb0);
  P.band('stone', 312, 624, (s, h, y) => [[h + w(s), y + 0.1], [h + w(s), rim(s, y) - 0.22]], WALLS); P.band('plain', 312, 624, (s, h, y) => { const q = h + w(s), t = rim(s, y); return [[q, t - 0.24], [q - 0.14, t - 0.2], [q - 0.14, t], [q + 0.5, t], [q + 0.5, U(s)]]; }, TRAVE); P.band('stone', 372, 580, (s, h, y) => { const t = Math.min(rim(s, y) - 0.3, -3.15 + 0.12 * Math.sin(s * 0.7)); return [[h + w(s) - 0.02, y], [h + w(s) - 0.02, Math.max(y, t)]]; }, MUD, 0.7); // brown up to where the water stood yesterday
  P.band('walk', A0, L, (s, h, y, g) => (s > 316 && s < 624 ? [0.4, 11, 19].map((d) => [h + d + (d < 1 ? w(s) : 0), U(s) + 0.02]) : [w(s), 11, wide(s)].map((d) => [h + d, g(h + d) + 0.17])), 0xbdb4a4, 1, 6);
  // On the left the parapet above the river; on the lower bank only a kerb of travertine with bollards and chains
  P.band('walk', A0, 566, (s, h, y, g) => [[-h - KERB, g(-h - KERB) + 0.17], [-h - 0.32, g(-h - 0.32) + 0.16]], 0xc8beb0); P.band('walk', UP + 4, L, (s, h, y, g) => [-h - 17, -h - 12, -h - 7, -h - 0.32].map((x) => [x, g(x) + 0.16]), 0xb8ae9e, 1, 6); P.band('stone', A0, 560, (s, h, y) => [[-h - KERB - 0.5, -9], [-h - KERB - 0.5, y + lerp(0.6, 0.16, low(s))]], WALLS); P.band('stone', A0, 560, (s, h) => [[-h - KERB - 0.52, -9], [-h - KERB - 0.52, level(s) + 1.1 + 0.16 * Math.sin(s * 0.5)]], MUD, 0.7); P.band('plain', A0, 560, (s, h, y) => { const q = -h - KERB, t = y + lerp(0.82, 0.3, low(s)); return [[q - 0.62, t - 0.2], [q - 0.62, t], [q + 0.1, t], [q + 0.1, t - 0.2], [q, t - 0.24], [q, y + 0.1]]; }, TRAVE);
  for (let s = DOWN + 24; s < 552; s += 5) { const x = -c.hw(s) - KERB + 0.55, b = c.at(s, x, 0.12); b.cyl('plain', 0, 0, 0, 0.2, 0.15, 0.62, TRAVE, 10); b.ball('plain', 0, 0.68, 0, 0.17, TRAVE, 1, 0.8, 10); for (let k = 0; k < 8 && s + 5 < 552; k++) { const y = (t) => 0.52 - 0.9 * t * (1 - t); I.stick(c.at(s, x, 0.12), 'metal', [0, y(k / 8), -k / 8 * 5], [0, y((k + 1) / 8), -(k + 1) / 8 * 5], 0.022, 0x3a3a3a, 0.022, 4); } }
  // Behind the bridge the street climbs between walls, and the river goes off to the left
  P.band('stone', 556, UP, (s, h, y) => [[-h - KERB, Math.max(0, y) + 0.75], [-h - KERB, y + 0.1]], WALLS); P.band('plain', 556, UP + 2, (s, h, y) => [[-h - KERB - 0.5, 0], [-h - KERB - 0.5, 0.86], [-h - KERB + 0.1, 0.86], [-h - KERB + 0.1, 0.62]], TRAVE); c.at(556, -c.hw(556) - KERB - 0.25, 0, 0, true).box('stone', 0, -9, 0, 1.3, 10.4, 1.6, WALLS); c.b.box('plain', 0, 1.4, 0, 1.6, 0.24, 1.9, TRAVE);
  { const k = B.findIndex((q) => q[1] > P.where(556, -11)[1] && q[0] > 100), quay = B.slice(k).filter((q) => P.over(q[0], q[1]) < -4), edge = []; for (let s = 556; s <= L; s += 6) edge.push(P.where(s, -c.hw(s) - lerp(KERB, 14, step(UP, 646, s)))); const last = P.where(L, -200); P.flat('walk', [...edge, last, ...quay.slice().reverse().map((q) => [q[0], q[1]])], 0.13, 0xb8ae9e); const rows = (y0, y1, d) => quay.map((q, i) => { const n = quay[Math.min(i + 1, quay.length - 1)], m = quay[Math.max(0, i - 1)], l = Math.hypot(n[0] - m[0], n[1] - m[1]), x = (n[1] - m[1]) / l * d, f = -(n[0] - m[0]) / l * d; return [[q[0] - x, q[1] - f, y0], [q[0] - x, q[1] - f, y1]]; }); P.sheet('stone', rows(-9, 0.7, 0), WALLS); P.sheet('stone', rows(-9, -4, 0.02), MUD, 0.7); }
  // The other side: high walls, a street with plane trees, houses, and the Janiculum with its pines
  const out = (q, i, d) => { const a = B[Math.max(0, i - 1)], b = B[Math.min(B.length - 1, i + 1)], l = Math.hypot(b[2] - a[2], b[3] - a[3]); return [q[2] - (b[3] - a[3]) / l * d, q[3] + (b[2] - a[2]) / l * d]; }, side = (d0, y0, d1, y1) => B.map((q, i) => [[...out(q, i, d0), y0], [...out(q, i, d1), y1]]);
  P.sheet('stone', side(0, 1.1, -0.02, -9), WALLS, 0.95); P.sheet('stone', side(-0.05, -3.1, -0.06, -9), MUD, 0.7); P.sheet('plain', B.map((q, i) => [[...out(q, i, 0.7), 0.4], [...out(q, i, 0.7), 1.2], [...out(q, i, -0.12), 1.2], [...out(q, i, -0.12), 0.9]]), TRAVE); P.sheet('walk', side(17, 0.32, 0.6, 0.32), 0xb0a696);
  // ---- What stands there ------------------------------------------------------------
  const isle = (x, s, y, ry) => { const [X, f] = P.where(505, -68), e = 0.14; return P.at(X + x * Math.cos(e) + s * Math.sin(e), f + s * Math.cos(e) - x * Math.sin(e), y, ry - e); }, shore = [[0, -84], [9, -70], [15, -50], [20, -22], [22, 0], [21, 26], [15, 52], [7, 70], [0, 82], [-8, 68], [-16, 46], [-21, 20], [-22, -8], [-18, -40], [-9, -68]], E = curve([...shore, shore[0]], 5).map(([x, s]) => { const e = isle(x, s, 0, 0).premultiply(P.inv).elements; return [e[12], -e[14]]; });
  P.sheet('stone', E.map(([X, f]) => [[X, f, 3.1], [X, f, -9]]), WALLS); P.sheet('stone', E.map(([X, f]) => [[X, f, -3.2], [X, f, -9]]), MUD, 0.7); P.sheet('plain', E.map(([X, f]) => [[X, f, 3.35], [X, f, 2.9]]), TRAVE); P.flat('walk', E, 2.6, 0xb8ae9e);
  const temples = [c.land('ercole', c.mat(92, 34, 0, -PI / 2 + 0.3)), c.land('portuno', c.mat(166, 36, 0, -PI / 2 + 0.75)), c.land('rotto', c.mat(296, -45, 0, 0.34, true)), c.land('sinagoga', c.mat(580, 50, U(580) - 0.1, -PI / 2 + 0.12, true))]; c.land('fabricio', c.mat(BRIDGE, -FABRICIO, 0, 0, true)); c.land('ospedale', isle(4, 36, 2.6, PI / 2)); c.land('bartolomeo', isle(-3, -26, 2.6, PI / 2 - 0.5)); c.land('caetani', isle(16.5, 2, 2.6, PI / 2));
  c.towers = [...towers({ landmarks: temples }), ...[[60, 0, 80], [FALL, 6, 60], [500, -45, 90], [700, 0, 90]].map(([s, x, q]) => ({ p: new THREE.Vector3().setFromMatrixPosition(c.mat(s, x)), r: q }))]; // sharp from afar
  pinefall(c, FALL, 3.4, 5.4, 15, 3, [FALL + 19, 26]);
  // Houses: behind the temples, on the high street above the wall, in the streets at the end, and across the river
  const high = (X, f) => { const q = P.near(X, f); return over(q) + hill(X, f); }, along = (a, b, x, n) => { for (let i = 0; i < n; i++) { const p = P.where(lerp(a, b, i / n), x), q = P.where(lerp(a, b, (i + 1) / n), x); if (x > 0) P.row(...p, ...q, TOWN, high); else P.row(...q, ...p, TOWN, high); } };
  along(-60, 250, 74, 2); along(250, 330, 58, 2); along(326, 538, 31, 4); along(-60, 330, 104, 3); along(330, 545, 62, 3); along(545, 640, 82, 1); along(330, 640, 100, 3); along(-60, 330, 140, 3); c.street(630, L - 6, 1, 5.4, { kinds: TOWN, xmas: false }); c.street(674, L - 6, -1, 5.4, { kinds: TOWN, xmas: false }); along(640, L - 8, 48, 2);
  { const n = B.length, st = 8; for (const [d, i0] of [[25, 0], [52, 0], [84, 0]]) for (let i = i0; i + st < n; i += st) P.row(...out(B[i + st], i + st, d), ...out(B[i], i, d), TOWN, high, 0.2); }
  P.shops(sign); sign.done();
  // Plane trees without leaves lean over the water, on both banks
  const plane = (m, k, lean) => c.prop('linden' + r.int(0, 1), m.clone().multiply(new THREE.Matrix4().makeRotationZ(lean)).multiply(new THREE.Matrix4().makeRotationY(r() * 6)).scale(V.set(k, k * 1.08, k)), { snow: false });
  for (let s = -34; s < 318; s += 15) { plane(c.mat(s + r() * 2, -c.hw(s) - 1.5, 0.1), r.range(1.35, 1.6), r.range(0.1, 0.2)); if (Math.abs(s - FALL - 6) > 34 && (s < 40 || s > 176)) plane(c.mat(s + 6 + r() * 2, c.hw(s) + 3.2, 0.1), r.range(1.25, 1.5), r.range(0.02, 0.1)); } for (let s = 338; s < 540; s += 13) plane(c.mat(s + r() * 3, c.hw(s) + 8.4, U(s), 0, true), r.range(1.15, 1.4), r.range(0.03, 0.12)); for (let s = 616; s < 668; s += 12) plane(c.mat(s, -c.hw(s) - 3.4, 0.1), 1.3, 0.1);
  for (let i = 2; i < B.length - 4; i += lv ? 2 : 4) { const [X, f] = out(B[i], i, 3.6), a = B[i], b = B[i + 1]; plane(P.at(X, f, 0.2, -Math.atan2(b[2] - a[2], b[3] - a[3])), r.range(1.3, 1.6), -r.range(0.05, 0.16)); } for (const [x, s] of [[13, -40], [10, -58], [2, -72], [-12, -48], [14, 58], [6, 70], [-10, 56]]) plane(isle(x, s, 2.5, 0), r.range(1, 1.3), 0.05);
  const G = grove(c), pine = (m, k) => G.add('pine', m, k); for (const [s, x] of [[22, 24], [34, 40], [48, 30], [62, 52], [118, 26], [128, 46], [142, 25], [196, 30], [206, 46], [222, 26], [240, 38]]) pine(c.mat(s, x, -0.1, r() * 6), r.range(0.82, 1.08)); for (let i = 0; i < 60; i++) { const X = r.range(-470, -185), f = r.range(-40, 560), y = hill(X, f); if (y > 3 && P.over(X, f) < -8 && !wet(X, f)) pine(P.at(X, f, y - 0.2, r() * 6), r.range(0.8, 1.25)); } for (let s = 18; s < 236; s += 7) G.add('oleander', c.mat(s, c.hw(s) + 16.4 + r(), -0.1, r() * 6), r.range(0.6, 0.85)); G.done();
  // Lamps, benches, broken branches on the road's edge, puddles of leaves
  for (let s = -30; s < L; s += 27) { if (s < DOWN - 10 || s > 640) I.lamp(c.at(s, -c.hw(s) - 1.4, 0.15)); if (s > 330 && s < 610) I.lamp(c.at(s, c.hw(s) + w(s) + 1.6, U(s), 0, true)); else if (Math.abs(s - FALL - 8) > 30) I.lamp(c.at(s + 13, c.hw(s) + 1.6, 0.15)); } for (let s = 24; s < 250; s += 38) c.put('bench', s, c.hw(s) + 5.6, 0.16, -PI / 2);
  for (let i = 0; i < 46; i++) { const s = r.range(4, L - 30), sd = r() < 0.5 ? -1 : 1, b = c.at(s, sd * (c.hw(s) + 0.6 + r() * 1.3), 0.19, r() * 6), l = 0.6 + r() * 1.6; I.stick(b, 'plain', [0, 0, -l], [0.1, 0.05, l], 0.045, 0x6a5644, 0.015, 5); I.stick(b, 'plain', [0, 0, 0], [0.5 * l, 0.06, 0.7 * l], 0.026, 0x6a5644, 0.008, 4); I.stick(b, 'plain', [0, 0, -0.3 * l], [-0.4 * l, 0.05, 0.3 * l], 0.022, 0x6a5644, 0.008, 4); }
  if (P.edge.first) paved(c, Array.from({ length: 14 }, (_, i) => [[-1, -3 * i - 3], [1, -3 * i - 3], [1, -3 * i], [-1, -3 * i]].map(([x, s]) => { const e = c.mat(s, x * c.hw(0), 0).elements; return [e[12], e[13], e[14], x * c.hw(0), s + c.s0]; })), { wet: road.wet, reflect: road.reflect, cobble: true }); // the road goes on behind the start
  // People look at the water from the parapets and the bridge, others walk to work round the puddles
  const COAT = [0x2a3448, 0x5a2a30, 0x3a4a3c, 0x8a6a42, 0x222428, 0xd8b040, 0x2a5a78, 0xb84a30], man = (m, o) => c.crowd.add(m, r.pick(COAT), r.pick([0x2a2c30, 0xc8322a, 0xf0ece0, 0x3a5a7a]), 0, -1, o), deck = (x) => 3.9 - 1.1 * smooth((Math.abs(x + FABRICIO) - 9) / 26);
  for (let x = -46; x < 14; x += r.range(1.2, 3.4) / Q.crowd) man(c.mat(BRIDGE, x, deck(x) + 0.04, 0, true).clone().multiply(new THREE.Matrix4().makeRotationY(r.range(-0.4, 0.4)).setPosition(0, 0, 2.1)), { kind: r() < 0.6 ? 'idle' : 'talk' }); for (let s = 336; s < 560; s += r.range(3, 9) / Q.crowd) if (Math.abs(s - BRIDGE) > 5) man(c.mat(s, c.hw(s) + w(s) + 1.1, U(s) + 0.03, -PI / 2 + r.range(-0.4, 0.4), true), { kind: r() < 0.5 ? 'idle' : 'talk' });
  for (let s = 12; s < 300; s += r.range(4, 13) / Q.crowd) man(c.mat(s, -c.hw(s) - 1.7, 0.17, r() < 0.6 ? -PI / 2 : PI / 2), { kind: 'idle' }); for (const [a, b, sd, o] of [[4, 262, 1, 2], [630, L - 14, 1, 2], [674, L - 14, -1, 2]]) stroll(c, a, b, sd, o, 0.07, { coats: COAT, w: 2 });
  gulls(c, 9, 150, -44, 7); gulls(c, 8, 430, -40, 5);
}
