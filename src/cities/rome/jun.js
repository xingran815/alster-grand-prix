// A summer morning: a parade of classic scooters rolls down the avenue to the Colosseum and round its foot.
// Distances are shorter than in the city, and the monuments stand a little closer together. X is metres right of the first straight, f metres along it.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q, M as PAINTS, buffers } from '../../gfx.js';
import { Field } from '../../lean.js';
import { confetti, parasol, SUM } from '../../kit.js';
import { towers } from '../../focus.js';
import { lerp, smooth } from '../../util.js';
import { OVAL } from './landmarks.js';
import { paved } from './land.js';
import { Plan } from './terra.js';
import { COUNTRIES, RIDERS, Parade } from './vespa.js';
import { paving } from './paving.js';
import { veil } from './apart.js';
import * as I from './kit.js';

const PI = Math.PI, HW = 7, LANE = 9.4, PIT = -5.6, WALL = 27, CX = -34, CF = 446; // HW: half the width of the race lane, LANE: width of the parade's way beside it, PIT: depth of the excavations, WALL: where they begin, CX, CF: middle of the Colosseum
const STRAW = [0xf0e0b0, 0xffffff, 0xe8d088, 0xd8b878], TRAVE = 0xd6cdbd;

export const env = { top: 0x1550b4, mid: 0x5a9ee0, hor: 0xd8e6f4, fog: 0xc6d8ec, dens: 0.0007, sun: [-118, 26], sunC: 0xffd49e, sunI: 6.6, hemi: 0.72, hs: 0xa8c8f8, hg: 0xc8b49c, exp: 0.96, cloud: 0.42, snow: 0, wind: 0.1, win: 0.1, bloom: 0.35, heat: 0.12 };
const DUSTY = new THREE.Color(1.55, 1.46, 1.34); // dry stone in the sun is lighter than the wet north
export const road = { snow: 0, wet: 0, lines: 0, tint: DUSTY };
export const traits = { dry: true, dusty: true };

export function lay({ T, pad, boxes, coins, star, sight, mark, here }) {
  T.road(230, 0, 0, { w: HW }); mark('turn', here()); T.road(95, -55, 0, { bank: 0 }); T.road(40, 0, 0, { bank: 0 }); T.road(260, 100, 0, { bank: 0 }); T.road(60, 0, 0); mark('arrivo', here()); mark('finish', here()); /* a later stretch may move the finish, the scenery stays */ T.road(230, 0, 0);
  boxes(130); boxes(436); coins(40, 3, -3); coins(196, 4, -3, 8); coins(560, -3, 3); pad(170, -4); pad(392, 3.5); star(520, -4); sight(236, 640, 0.36);
}

export function build(c) {
  paving(c);
  const L = c.len, fin = c.mark('arrivo'), r = c.r, F = c.mat(0, 0).clone(), inv = F.clone().invert(), V = new THREE.Vector3(), lv = Q.level ?? 2;
  const at = (X, f, y = 0, ry = 0) => F.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(X, y, -f)), on = (...a) => c.b.at(at(...a)), where = (s, x) => { const e = c.mat(s, x).elements; V.set(e[12], e[13], e[14]).applyMatrix4(inv); return [V.x, -V.z]; };
  // Where no other stretch joins on, the avenue goes on for some metres behind the start and the end. over: metres that a spot lies beyond the border to a neighbour
  const first = !c.i, last = !c.T.sections[c.i + 1], behind = (m) => (first ? -m : 0), ahead = (m) => (last ? L + m : L), E0 = where(L - 1, 0), E1 = where(L, 0), past = (X, f) => (X - E1[0]) * (E1[0] - E0[0]) + (f - E1[1]) * (E1[1] - E0[1]), over = (X, f) => Math.max(first ? -Infinity : -f, last ? -Infinity : past(X, f));
  const sign = I.boards(c), OUTER = HW + LANE; // OUTER: from the middle of the road to the kerb of the pavement
  // ---- Ground ----------------------------------------------------------------
  // Height beside the avenue: the ruins lie lower, a hill with pines rises behind them on the right, houses climb on the left
  const R0 = 34, oval = (X, f) => Math.hypot((X - CX) / OVAL[0], (f - CF) / OVAL[1]), H = (X, f) => { const a = Math.abs(X), pit = X > 0 ? smooth((f - R0) / 6) * smooth((292 - f) / 6) : smooth((f - 30) / 6) * smooth((224 - f) / 6), back = X > 0 ? smooth((X - 128) / 100) : smooth((-X - 104) / 60), hill = X > 0 ? 24 * smooth((X - 135) / 130) * smooth((520 - f) / 160) : 9 * smooth((-X - 110) / 130) * smooth((330 - f) / 110); return a < WALL ? 0 : lerp(0, PIT, pit * (1 - back)) + hill; };
  { const p = [], n = [], col = [], st = 9, A = new THREE.Vector3(), B = new THREE.Vector3(), xs = []; for (let x = -430; x < -WALL - st; x += st) xs.push(x); xs.push(-WALL - 0.02, -WALL + 0.02); for (let x = -18; x < 19; x += st) xs.push(x); xs.push(WALL - 0.02, WALL + 0.02); for (let x = 36; x < 430; x += st) xs.push(x); const C = new THREE.Color();
    for (let i = 0; i + 1 < xs.length; i++) for (let f = -190; f < 960; f += st) { const q = [[xs[i], f], [xs[i + 1], f], [xs[i + 1], f + st], [xs[i], f + st]].map(([X, g]) => [X, H(X, g) - 0.14, -g]); if (q.every((v) => over(v[0], -v[2]) >= 0)) continue; const X = (xs[i] + xs[i + 1]) / 2, ex = oval(X, f + st / 2), low = H(X, f + st / 2) < -2; A.set(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]); B.set(q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]); A.cross(B).normalize(); for (const v of q) { if (!first) v[2] = Math.min(v[2], 0); const d = last ? 0 : Math.max(past(v[0], -v[2]), 0); v[0] -= d * (E1[0] - E0[0]); v[2] += d * (E1[1] - E0[1]); } /* cut off at the border */ C.set(ex < 1.75 || f > 520 || f < 0 ? 0xdcd2c0 : low ? 0xd2bc80 : 0xb4ae74).multiplyScalar(low ? 0.9 + r() * 0.25 : 1.05); for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...q[k]); n.push(A.x, A.y, A.z); col.push(C.r, C.g, C.b); } }
    const g = buffers({ position: p, normal: n, color: col }); g.applyMatrix4(F); const m = new THREE.Mesh(g, PAINTS.lawn); m.receiveShadow = true; m.name = 'ground'; c.g.add(m); }
  // The way of the parade in asphalt, the square round the Colosseum in cobbles
  const lane = (sd) => { const l = []; for (let s = behind(30), n = ahead(30); s < n; s += 3) { const k = (q, d) => { const x = sd * (c.hw(q) + d), e = c.mat(q, x, 0.005).elements; return [e[12], e[13], e[14], x, q + c.s0]; }, a = k(s, -0.1), b = k(s, LANE), t = Math.min(s + 3, n), d = k(t, LANE), e = k(t, -0.1); l.push(sd > 0 ? [a, b, d, e] : [b, a, e, d]); } return l; }; paved(c, [...lane(-1), ...lane(1)], { tint: DUSTY, ends: [c.s0, c.s0 + L] });
  { const l = [], st = 8; for (let X = -190; X < 150; X += st) for (let f = 292; f < 660; f += st) { const e = oval(X + st / 2, f + st / 2); if (e > 1.95 || e < 0.5) continue; l.push([[X, f], [X + st, f], [X + st, f + st], [X, f + st]].map(([x, g]) => { V.set(x, -0.02, -g).applyMatrix4(F); return [V.x, V.y, V.z, x, g]; })); } paved(c, l, { cobble: true, tint: new THREE.Color(1.5, 1.42, 1.32) }); }
  if (first) paved(c, Array.from({ length: 14 }, (_, i) => [[-1, -3 * i - 3], [1, -3 * i - 3], [1, -3 * i], [-1, -3 * i]].map(([x, s]) => { const e = c.mat(s, x * HW, 0).elements; return [e[12], e[13], e[14], x * HW, s + c.s0]; })), { tint: DUSTY }); // the road goes on behind the start
  I.cover(c, behind(40), ahead(28), (s) => -c.hw(s), (s) => c.hw(s), I.dust(1), 28); for (const sd of [-1, 1]) I.cover(c, behind(30), ahead(28), (s) => (sd > 0 ? c.hw(s) : -c.hw(s) - LANE), (s) => (sd > 0 ? c.hw(s) + LANE : -c.hw(s)), I.dust(0), 23);
  // Kerbs, pavements, walls above the excavations
  const off = LANE, walk = (a, b, sd, w) => { c.strip('plain', a, b, sd, [[off, -0.02], [off + 0.02, 0.15], [off + 0.34, 0.16]], TRAVE, { step: 3 }); c.strip('walk', a, b, sd, [[off + 0.34, 0.16], [off + 4, 0.17], [w, 0.17]], 0xf4ece0, { step: 3, k: 1.2 }); };
  walk(behind(30), 232, 1, WALL - HW); walk(232, L, 1, off + 7); walk(behind(30), 222, -1, WALL - HW); walk(222, L, -1, off + 8.6);
  const wall = (sd, f0, f1) => { const l = f1 - f0, m = (f0 + f1) / 2; on(sd * (WALL - 0.15), m, 0).box('stone', 0, PIT - 0.3, 0, 0.5, -PIT + 0.4, l, 0xd8b08c); c.b.box('plain', 0, 0.1, 0, 0.75, 0.55, l, TRAVE, 0, 0.92); c.b.box('plain', 0, 0.65, 0, 0.95, 0.12, l, TRAVE); for (let z = -l / 2 + 1; z < l / 2; z += 2.2) c.b.box('plain', 0, 0.77, z, 0.05, 0.6, 0.05, 0x2c3834); for (const y of [1.05, 1.35]) c.b.box('plain', 0, y, 0, 0.05, 0.05, l, 0x2c3834); }; wall(1, R0, 290); wall(-1, 30, 222);
  I.ribbon(c, behind(24), ahead(10), 0xc9beaa); // a kerb of travertine with a line of small flags between the race and the parade

  // ---- Monuments --------------------------------------------------------------
  // The marble monument looks down the avenue from behind the start; the arch stands beyond the Colosseum, beside the last straight
  const great = [c.land('colosseum', at(CX, CF)), c.land('costantino', c.mat(fin + 34, 43, 0, -PI / 2 + 0.42))]; if (first) great.push(c.land('vittoriano', at(6, -98, 0, PI), 0.8));
  veil(c, [[70, -104], [400, 110], [560, 190]], great); // from the Corso the white monument hides the avenue, from its start one does not see beyond the great square
  c.land('massenzio', at(78, 226, PIT, -PI / 2)); c.land('castori', at(45, 96, PIT, -PI / 2 + 0.3)); c.land('saturno', at(64, 58, PIT, -PI / 2 + 0.45)); c.land('traiano', at(-50, 62, PIT + 1, PI / 2)); c.land('mercati', at(-92, 134, PIT + 1, PI / 2)); c.land('chiesa', at(-62, 18, 0, PI / 2 + 0.2)); c.land('chiesa', at(-96, 36, 0, PI / 2));
  // Sharp: the great ones from afar, the whole avenue with its ruins, the square, the last straight and what closes it
  { const ball = (m, p) => ({ p: new THREE.Vector3().setFromMatrixPosition(m), r: p }); c.towers = [...towers({ landmarks: great }), ball(at(0, 108), 172), ball(c.mat(440, -40), 105), ball(c.mat(fin + 70, 0), 130), ball(c.mat(ahead(55), 0), 95)]; }

  // ---- Houses ---------------------------------------------------------------------
  c.land('venere', at(92, 322, -0.2, -PI / 2)); c.land('palatino', at(166, 420, H(166, 420) - 1.5, -PI / 2 - 0.12)); { const [X, f] = where(fin + 150, 62); c.land('palatino', at(X, f, -0.6, -PI / 4 - PI / 2 + 0.25)); }
  { const W = { palazzo: 15, casa: 9 }, OLD = ['palazzo', 'casa', 'casa', 'palazzo', 'casa'], end = last ? L + 24 : L - 6 /* a house may reach 6 m further */, add = (X, f, ry, w, kind) => over(X, f) < -8 && c.houses.add(kind, at(X, f, H(X, f) - 0.25, ry), { width: w, seed: r(), xmas: false });
    // A row from one point to another, its fronts to the left of the way
    const row = (X0, f0, X1, f1) => { const dx = X1 - X0, df = f1 - f0, l = Math.hypot(dx, df), ry = Math.atan2(-df / l, -dx / l); let d = 0, last = ''; while (d < l - 5) { let k; do k = r.pick(OLD); while (k === last && k === 'palazzo'); last = k; const w = W[k] * r.range(0.94, 1.08); add(X0 + dx * (d + w / 2) / l, f0 + df * (d + w / 2) / l, ry, w, k); d += w + (r() < 0.12 ? 5 : 0); } };
    row(-140, 296, -140, 176); row(-168, 330, -168, 96); row(-200, 350, -200, 60); row(-134, 92, -134, -70); // the slope on the left
    c.street(372, end, -1, LANE + 9, { kinds: OLD, y: 0, xmas: false }); for (let a = -0.5; a < 0.62; a += 0.085) add(CX - OVAL[0] * 2.5 * Math.cos(a), CF + OVAL[1] * 2.5 * Math.sin(a), Math.atan2(Math.cos(a) / OVAL[0], Math.sin(a) / OVAL[1]), 16, 'palazzo'); // along the far side of the square, and what looks over it
    c.street(fin + 92, end, 1, LANE + 8.4, { kinds: OLD, y: 0, xmas: false }); for (const d of [40, 74]) row(...where(L + d, 120), ...where(L + d, -130)); row(...where(fin + 220, -48), ...where(fin - 40, -62)); row(62, -40, 62, 24); row(-132, -52, -58, -52); row(-132, -86, -58, -86); row(70, -52, 134, -52); row(70, -86, 134, -86);
    new Plan(c).shops(sign, 30); }

  // ---- Ruins in the grass --------------------------------------------------------
  const TAKEN = [[64, 58, 23], [45, 96, 13], [78, 226, 46]], free = (X, f) => X > 0 ? !TAKEN.some(([x, g, q]) => Math.hypot(X - x, f - g) < q) : !(f > 100 && f < 170 && X < -62); for (const [sd, f0, f1] of [[1, 42, 286], [-1, 38, 218]]) { for (let f = f0; f < f1; f += 13) for (const d of [8, 24, 42]) { const X = sd * (WALL + d + r.range(-4, 4)), g = f + r.range(-4, 4); if (free(X, g)) I.rubble(on(X, g, H(X, g) - 0.14, r() * 6), r, 5, 6); }
    for (let f = f0 + 6; f < f1; f += 26) { const X = sd * (WALL + 15), k = 5 + r.int(0, 2); if (!free(X, f)) continue; for (let i = 0; i < k; i++) { const b = on(X, f + i * 3.4, H(X, f) - 0.14), h = r() < 0.4 ? 6.2 : r.range(1, 5); b.box('plain', 0, 0, 0, 1.3, 0.35, 1.3, 0xe4dccc); b.cyl('plain', 0, 0.35, 0, 0.46, 0.4, h, r.pick([0xd8ccc0, 0xf0e8dc, 0xc8b8b0]), 14); if (h === 6.2) { b.cyl('plain', 0, 6.55, 0, 0.42, 0.62, 0.6, 0xf0e8dc, 12); b.box('plain', 0, 7.15, 0, 1.35, 0.2, 1.35, 0xf0e8dc); } } }
    for (let f = f0; f < f1; f += 17) { const X = sd * (WALL + r.range(20, 58)), w = r.range(5, 12), a = r() < 0.5 ? 0 : PI / 2; if (!free(X, f)) continue; const b = on(X, f, H(X, f) - 0.3, a); let x = -w / 2; while (x < w / 2) { const q = r.range(0.8, 1.6), h = r.range(0.8, 3.8); b.box('stone', x + q / 2, 0, 0, q + 0.02, h, 0.9, 0xd8a078); x += q; } } }

  // ---- Trees -----------------------------------------------------------------------
  const make = (fn, mat) => { const hi = I.shape((b) => fn(b, 0)), lo = I.shape((b) => fn(b, 1)); return hi.map(([g, m0, n]) => { const m = mat || m0; const l = lo.find((q) => q[2] === n)[0]; g.userData.low = { g: l, sh: true }; return [g, m, l]; }); }, seed = (k) => I.dice(k * 7919 + 13);
  const trees = { pine: [[], []], cyp: [[]], ole: [[], []] }, plant = (k, v, m, s, col = 0xffffff) => trees[k][v].push([m.clone().scale(V.set(s, s * r.range(0.94, 1.08), s)), col]), GREEN = [0xffffff, 0xf4f8f0, 0xe8f0e8, 0xfff8ec], pine = (X, f, s) => over(X, f) < 0 && plant('pine', r() < 0.5 ? 0 : 1, at(X, f, H(X, f) - 0.1, r() * 6), s, r.pick(GREEN)), pineAt = (s, x, k) => plant('pine', r() < 0.5 ? 0 : 1, c.mat(s, x, 0, r() * 6), k, r.pick(GREEN));
  // Along the avenue three or four stand crown to crown, then the sun comes through
  const PX = OUTER + 2.9; for (const f of [-26, -13, 14, 27, 40, 72, 85, 98, 130, 143, 156, 186, 198]) pine(-PX - r.range(0, 0.7), f + r.range(-1, 1), r.range(0.94, 1.1)); for (const f of [20, 33, 46, 59, 88, 101, 114, 127, 158, 171, 184, 212, 225, 238]) pine(PX + r.range(0, 0.7), f + r.range(-1, 1), r.range(0.94, 1.1));
  for (const [s, x] of [[262, -42], [272, -54], [284, -44], [292, -58], [306, -46], [318, -60], [330, -44], [340, -36], [346, -52]]) pineAt(s, x, r.range(0.85, 1.12)); for (const s of [398, 410, 474, 486, 498, 566, 578, fin + 16, fin + 28, fin + 40, fin + 72, fin + 84, fin + 96, fin + 130, fin + 142, fin + 190]) pineAt(s, -PX - 0.4, r.range(0.88, 1.05)); for (const s of [fin + 4, fin + 60, fin + 73, fin + 86, fin + 118, fin + 131]) pineAt(s, PX + 1, r.range(0.9, 1.1)); for (const [s, x] of [[fin + 70, 40], [fin + 84, 52], [fin + 62, 58], [fin - 4, 66], [fin + 4, 78]]) pineAt(s, x, r.range(0.9, 1.15));
  for (let i = 0; i < 54; i++) { const X = r.range(130, 330), f = r.range(20, 560); pine(X, f, r.range(0.8, 1.2)); } for (let i = 0; i < 12; i++) pine(r.range(56, 118), r.range(338, 560), r.range(0.85, 1.15));
  for (let i = 0; i < 26; i++) { const X = r.range(118, 250), f = r.range(60, 330); plant('cyp', 0, at(X, f, H(X, f) - 0.1, r() * 6), r.range(0.7, 1.2)); } for (const [s, x] of [[fin + 14, 58], [fin + 20, 66], [fin + 58, 30], [fin + 104, 30]]) plant('cyp', 0, c.mat(s, x, 0, r() * 6), r.range(0.8, 1.05)); for (let f = 40; f < 220; f += 26) plant('cyp', 0, at(-70 - r() * 20, f, H(-80, f) - 0.1), r.range(0.6, 1));
  for (let f = 14; f < 282; f += 17) for (const sd of [-1, 1]) if (sd > 0 ? f < 232 : f < 216) plant('ole', r() < 0.6 ? 0 : 1, at(sd * (WALL - 1.6), f + 1, 0.1, r() * 6), r.range(0.75, 1.05)); for (let s = 380; s < L; s += 17) plant('ole', r() < 0.6 ? 0 : 1, c.mat(s, -OUTER - 7.8 + r(), 0, r() * 6), r.range(0.7, 1.05));
  trees.pine.forEach((l, v) => c.fields.push(new Field(c.g, make((b, low) => I.pine(b, seed(v + 3), v ? 17.5 : 19, low), I.needleMat()), l, true, [30, 36, 80][lv]))); c.fields.push(new Field(c.g, make((b, low) => I.cypress(b, seed(9), 13, low), I.needleMat()), trees.cyp[0], true, 50)); trees.ole.forEach((l, v) => c.fields.push(new Field(c.g, make((b, low) => I.oleander(b, seed(v + 20), 2.6, v ? 0xfff4f0 : 0xf0709c, low)), l, true, [12, 17, 28][lv])));

  // ---- The parade --------------------------------------------------------------------
  // Four abreast on each side. On the square the outer ones close up, so that the race runs through a lane of scooters.
  const thin = [1.9, 1.35, 1][lv], tight = (s) => smooth((s - 210) / 50) * smooth((640 - s) / 60), lanes = []; for (const [d, v] of [[1.7, 7.4], [3.7, 6.9], [5.7, 7.2], [7.8, 6.6]]) for (const sd of [-1, 1]) lanes.push({ x: (s) => sd * (c.hw(s) + d - 0.35 * tight(s) * (d / 4)), a: behind(28), b: ahead(26), v: v + (sd > 0 ? 0.3 : 0), gap: 4.7 * thin });
  const parked = [], ROWS = [[36, 104, -1], [122, 196, -1], [66, 112, 1], [136, 176, 1], [240, 372, 1], [402, 520, 1], [548, 640, 1], [262, 360, -1]]; for (const [a, b, sd] of ROWS) for (let s = a; s < b; s += 0.95 * thin) if (r() < 0.94) parked.push([c.mat(s, sd * (c.hw(s) + off + 1.7), 0.15, sd > 0 ? PI / 2 + 0.35 : -PI / 2 - 0.35).clone(), 10]);
  // Clubs wait in blocks on the square before the Colosseum, each in its own colour
  for (let k = 0; k < 8; k++) for (let i = 0; i < 24 / thin; i++) parked.push([at(-6 + (k % 4) * 13 + (i % 8) * 1.15, 322 + (k >> 2) * 11 + Math.floor(i / 8) * 2.4 - Math.max(0, 8 - (k % 4) * 6), 0, PI + 0.25), 24 / thin | 0]);
  const parade = new Parade(c, lanes, parked);
  { const pole = (m, h, w, k) => { c.b.at(m); c.b.cyl('plain', 0, 0, 0, 0.07, 0.04, h, 0xf0ece0, 8); c.b.ball('metal', 0, h, 0, 0.1, 0xd8b050, 1, 1, 8); parade.flag(c.b.local(0.03, h - 0.1, 0, 0, PI * 0.1).clone(), w, k); }; let k = 0; for (let f = 8; f < 232; f += 16) for (const sd of [-1, 1]) if (sd > 0 || f < 222) pole(at(sd * (OUTER + 0.8), f, 0.1), 8.6, 3.5, k++ % 3 ? (k * 7) % COUNTRIES : 0); for (let s = 240; s < L; s += 16) for (const sd of [-1, 1]) if (Math.abs(s - fin) > 7) pole(c.mat(s, sd * (OUTER + 0.8), 0.1), 8.6, 3.5, k++ % 3 ? (k * 7) % COUNTRIES : 0); }

  // ---- Street furniture ---------------------------------------------------------------
  for (let f = 5; f < 225; f += 32) for (const sd of [-1, 1]) I.lamp(on(sd * (OUTER + 1.5), f + (sd > 0 ? 16 : 0), 0.15)); for (let s = 256; s < L; s += 32) I.lamp(c.at(s, -OUTER - 1.6, 0.15)); for (let s = fin + 20; s < L; s += 32) I.lamp(c.at(s, OUTER + 1.6, 0.15));
  const man = (m, o, coat = r.pick(SUM)) => c.crowd.add(m, coat, r.pick(STRAW), o.amp ?? 0, -1, { summer: true, cast: r.pick(RIDERS), ...o });
  const face = (s, x, y = 0.16) => c.mat(s, x, y, x > 0 ? -PI / 2 : PI / 2), cart = (s, x, col) => { I.gelato(c.b.at(face(s, x)), col); sign.put('GELATERIA', face(s, x).clone().multiply(new THREE.Matrix4().setPosition(0, 0.76, 0.47)), 1.6, 0.29); parasol(c.b.at(face(s, x)), 2.3, -0.2, r.pick([0xe85a4a, 0x3aa0a8, 0xf0b83a])); man(face(s, x).clone().multiply(new THREE.Matrix4().setPosition(0, 0, -1)), { kind: 'talk' }, 0xffffff); for (let i = 0; i < 4; i++) man(face(s, x).clone().multiply(new THREE.Matrix4().makeRotationY(PI + r.range(-0.5, 0.5)).setPosition(-0.8 + i * 0.7, 0, 1.3 + r() * 0.8)), { kind: r() < 0.5 ? 'cup' : 'idle' }); }, D = OUTER + 4.4;
  cart(58, D, 0x8ccab8); cart(112, -D, 0xf0a8b0); cart(385, -D, 0xf4d070); cart(534, D, 0x9ac8e8); for (const [s, x] of [[24, D], [104, -D], [204, D], [540, -D], [fin + 46, D]]) { I.nasone(c.b.at(face(s, x))); for (let i = 0; i < 2; i++) man(face(s, x).clone().multiply(new THREE.Matrix4().makeRotationY(PI * (0.8 + i * 0.5)).setPosition(i ? -0.9 : 0.4, 0, 1.2)), { kind: 'cup' }); }
  [[78, D + 1.6, 0x7ab0d8, 0], [150, -D - 1.6, 0xf0c050, 1], [222, D + 1.4, 0x9ac8a0, 0], [440, -D - 1, 0xe87a5a, 1], [620, -D - 1, 0x7ab0d8, 0]].forEach(([s, x, col, k]) => I.ape(c.at(s, x, 0.16, r.range(-0.15, 0.15)), col, k));
  for (let s = 14; s < 226; s += 34) for (const sd of [-1, 1]) { const b = c.b.at(face(s + 9, sd * (D + 3.6))); b.box('plain', 0, 0.36, 0, 2, 0.12, 0.6, TRAVE); for (const x of [-0.75, 0.75]) b.box('plain', x, 0, 0, 0.22, 0.36, 0.5, TRAVE, 0, 0.9); for (let i = 0; i < 2; i++) if (r() < 0.8) man(face(s + 9, sd * (D + 3.55)).clone().multiply(new THREE.Matrix4().setPosition(-0.45 + i * 0.9, 0, 0.1)), { calm: 'sit', loud: 'sit', low: true }); }

  // ---- People ---------------------------------------------------------------------------
  // Where scooters are parked the people stand behind them
  const ppl = (a, b, sd, d, per, y = 0.16) => { const n = Math.round((b - a) * per * Q.crowd); for (let i = 0; i < n; i++) { const s = a + (i + r()) / n * (b - a), in_ = ROWS.some((q) => q[2] === sd && s > q[0] - 1 && s < q[1] + 1), x = sd * (c.hw(s) + LANE + (in_ ? 3.2 : 0.8) + r() * r() * (in_ ? Math.min(d, 2.4) : d)), k = r.range(0.88, 1.1), kind = r.pick(['idle', 'talk', '', '', 'cup']); man(c.mat(s, x, y, (sd > 0 ? -PI / 2 : PI / 2) + r.range(-0.4, 0.4)).clone().scale(V.set(k, k, k)), { amp: 0.9, ...(kind ? { kind } : {}) }); } };
  ppl(0, 230, 1, 4.6, 1.35); ppl(0, 222, -1, 4.6, 1.35); ppl(222, 380, -1, 3.4, 1.2); ppl(232, 650, 1, 3.8, 1.1); ppl(380, fin, -1, 4.6, 1.3); ppl(fin - 34, fin + 60, 1, 3.6, 1.2); ppl(fin, fin + 90, -1, 3.6, 1.2); ppl(fin + 90, L - 10, 1, 3, 0.6); ppl(fin + 90, L - 10, -1, 3, 0.6);
  for (let s = 20; s < L - 20; s += 44) for (const sd of [-1, 1]) { const x = sd * (OUTER + 5.2); parasol(c.b.at(face(s + (sd > 0 ? 12 : 0), x)), 0, 0, r.pick([0xe85a4a, 0xf4c84a, 0x3a9aa8, 0xf0f0e4, 0xe88ab0])); }
  I.litter(c, 0, L, lv === 0 ? 900 : 2600); if (lv) confetti(c, 236, 640, lv > 1 ? 900 : 500, [0x1f9a55, 0xffffff, 0xd8323e, 0xf8c8d8, 0xf6d860]);
  // ---- Finish ----------------------------------------------------------------------------
  if (c.mark('finish') === fin) { const m = c.mat(fin, 0, 0).clone(), w = c.hw(fin) + 1.15; I.arrivo(c.b.at(m), w, r); for (const z of [0.72, -0.72]) sign.put('ARRIVO', m.clone().multiply(new THREE.Matrix4().makeRotationY(z < 0 ? PI : 0).setPosition(0, 7.05, z)), 9.6, 1.75); parade.big = [m.clone().multiply(new THREE.Matrix4().makeRotationY(PI / 2).setPosition(0.4, 9.2, 0)).scale(V.set(3.6, 3.6, 3.6))]; }
  sign.done();
}
