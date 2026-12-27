// A summer morning: a parade of classic scooters rolls down the avenue to the Colosseum and round its foot.
// Distances are shorter than in the city, and the monuments stand a little closer together. X is metres right of the first straight, f metres along it.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q, M as PAINTS, buffers, roadMaterial } from '../../gfx.js';
import { Field } from '../../lean.js';
import { parasol, SUM } from '../../kit.js';
import { towers } from '../../focus.js';
import { lerp, smooth } from '../../util.js';
import { SIGNS } from './houses.js';
import { Parade } from './vespa.js';
import * as I from './kit.js';

const PI = Math.PI, LANE = 8.7, PIT = -5.6, WALL = 27, CX = -34, CF = 446; // LANE: width of the parade's way beside the road, PIT: depth of the excavations, WALL: where they begin, CX, CF: middle of the Colosseum
const STRAW = [0xf0e0b0, 0xffffff, 0xe8d088, 0xd8b878], TRAVE = 0xcfc1a6;

export const env = { top: 0x1f62bc, mid: 0x7cb2e6, hor: 0xffe6b8, fog: 0xf6dcae, dens: 0.0012, sun: [-118, 27], sunC: 0xffe2ac, sunI: 5.6, hemi: 0.95, hs: 0xc4dcf8, hg: 0xe6bc84, exp: 1.0, cloud: 0.12, snow: 0, wind: 0.1, win: 0.1, bloom: 0.8, heat: 0.7 };
const DUSTY = new THREE.Color(1.5, 1.4, 1.22); // dry stone in the sun is lighter than the wet north
export const road = { snow: 0, wet: 0, cobbleFrom: 318, lines: 0.6, tint: DUSTY };

export function lay({ T, pad, boxes, coins, star, sight, mark, here }) {
  T.road(270, 0, 0, { w: 8 }); mark('turn', here()); T.road(110, 50, 0, { bank: 0 }); T.road(262, -122, 0, { bank: 0 }); T.road(60, -14, 0, { bank: 0 }); mark('finish', here()); T.road(230, 0, 0);
  boxes(130); boxes(470); coins(40, 3, -3); coins(210, -4, 4, 8); coins(560, 4, -2); pad(185, 5); pad(410, -3.5); star(365, 4); sight(270, 660, -0.2);
}

export function build(c) {
  const L = c.len, fin = c.mark('finish'), r = c.r, F = c.mat(0, 0, 0, 0, true).clone(), inv = F.clone().invert(), V = new THREE.Vector3();
  const at = (X, f, y = 0, ry = 0) => F.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(X, y, -f)), on = (...a) => c.b.at(at(...a)), where = (s, x) => { const e = c.mat(s, x).elements; V.set(e[12], e[13], e[14]).applyMatrix4(inv); return [V.x, -V.z]; };
  const sign = I.boards(c);
  // ---- Ground ----------------------------------------------------------------
  // Height beside the avenue: the ruins lie lower, a hill with pines rises behind them on the right, houses climb on the left
  const oval = (X, f) => Math.hypot((X - CX) / 78, (f - CF) / 94), H = (X, f) => { const a = Math.abs(X), pit = X > 0 ? smooth((f - 146) / 6) * smooth((292 - f) / 6) : smooth((f - 30) / 6) * smooth((236 - f) / 6), back = X > 0 ? smooth((X - 128) / 100) : smooth((-X - 104) / 60), hill = X > 0 ? 24 * smooth((X - 135) / 130) * smooth((520 - f) / 160) : 9 * smooth((-X - 110) / 130) * smooth((500 - f) / 130); return a < WALL ? 0 : lerp(0, PIT, pit * (1 - back)) + hill; };
  { const p = [], n = [], col = [], st = 9, A = new THREE.Vector3(), B = new THREE.Vector3(), xs = []; for (let x = -430; x < -WALL - st; x += st) xs.push(x); xs.push(-WALL - 0.02, -WALL + 0.02); for (let x = -18; x < 19; x += st) xs.push(x); xs.push(WALL - 0.02, WALL + 0.02); for (let x = 36; x < 430; x += st) xs.push(x); const C = new THREE.Color();
    for (let i = 0; i + 1 < xs.length; i++) for (let f = -160; f < 760; f += st) { const q = [[xs[i], f], [xs[i + 1], f], [xs[i + 1], f + st], [xs[i], f + st]].map(([X, g]) => [X, H(X, g) - 0.14, -g]), ex = oval((xs[i] + xs[i + 1]) / 2, f + st / 2); A.set(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]); B.set(q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]); A.cross(B).normalize(); C.set(ex < 1.5 ? 0xe8d8b8 : 0xe0ccA0).multiplyScalar(1.35); for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...q[k]); n.push(A.x, A.y, A.z); col.push(C.r, C.g, C.b); } }
    const g = buffers({ position: p, normal: n, color: col }); g.applyMatrix4(F); const m = new THREE.Mesh(g, PAINTS.lawn); m.receiveShadow = true; m.name = 'ground'; c.g.add(m); }
  // The way of the parade and the paved square round the Colosseum, in the same stone as the road
  const paved = (list, o) => { const p = [], n = [], rd = [], uv = [], ix = []; for (const q of list) { const k = p.length / 3; for (const [x, y, z, u, v] of q) { p.push(x, y, z); n.push(0, 1, 0); rd.push(u, v, 0); uv.push(u / 4, v / 4); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } const m = new THREE.Mesh(buffers({ position: p, normal: n, rd, uv }, ix), roadMaterial({ snow: 0, wet: 0, lines: 0, ...o })); m.receiveShadow = true; m.name = 'paving'; c.g.add(m); };
  const lane = (sd) => { const l = []; for (let s = -30; s < L + 30; s += 3) { const k = (q, d) => { const x = sd * (c.hw(q) + d), e = c.mat(q, x, 0.005).elements; return [e[12], e[13], e[14], x, q + c.s0]; }, a = k(s, -0.1), b = k(s, LANE), d = k(s + 3, LANE), e = k(s + 3, -0.1); l.push(sd > 0 ? [a, b, d, e] : [b, a, e, d]); } return l; }; paved([...lane(-1), ...lane(1)], { cobbleFrom: road.cobbleFrom, tint: DUSTY, ends: [c.s0, c.s0 + L] });
  { const l = [], st = 8; for (let X = -190; X < 150; X += st) for (let f = 292; f < 640; f += st) { const e = oval(X + st / 2, f + st / 2); if (e > 1.9 || e < 0.5) continue; l.push([[X, f], [X + st, f], [X + st, f + st], [X, f + st]].map(([x, g]) => { V.set(x, -0.02, -g).applyMatrix4(F); return [V.x, V.y, V.z, x, g]; })); } paved(l, { cobble: true, tint: DUSTY }); }
  // Kerbs, pavements, walls above the excavations
  const off = LANE, walk = (a, b, sd, w) => { c.strip('plain', a, b, sd, [[off, -0.02], [off + 0.02, 0.15], [off + 0.34, 0.16]], TRAVE, { step: 3 }); c.strip('walk', a, b, sd, [[off + 0.34, 0.16], [off + 4, 0.17], [w, 0.17]], 0xffeed0, { step: 3, k: 1.25 }); };
  walk(-30, 290, 1, WALL - 8); walk(-30, 250, -1, WALL - 8); walk(250, 290, -1, off + 5); walk(290, L, 1, off + 7); walk(fin - 6, L, -1, off + 7);
  const wall = (sd, f0, f1) => { const l = f1 - f0, m = (f0 + f1) / 2; on(sd * (WALL - 0.15), m, 0).box('stone', 0, PIT - 0.3, 0, 0.5, -PIT + 0.4, l, 0xe0b88c); c.b.box('plain', 0, 0.1, 0, 0.75, 0.55, l, TRAVE, 0, 0.92); c.b.box('plain', 0, 0.65, 0, 0.95, 0.12, l, TRAVE); for (let z = -l / 2 + 1; z < l / 2; z += 2.2) c.b.box('plain', 0, 0.77, z, 0.05, 0.6, 0.05, 0x2c3834); for (const y of [1.05, 1.35]) c.b.box('plain', 0, y, 0, 0.05, 0.05, l, 0x2c3834); }; wall(1, 146, 290); wall(-1, 30, 234);
  // Low barrier between the race and the parade, in white and brick red
  for (const sd of [-1, 1]) for (let s = -20, i = 0; s < L; s += 2, i++) c.at(s + 1, sd * (c.hw(s + 1) + 0.28), 0).box('gloss', 0, 0, 0, 0.24, 0.42, 1.96, (i >> 1) % 3 === 0 ? 0xc8402c : (i >> 1) % 3 === 1 ? 0xf6f0e2 : 0x2f7a4e);

  // ---- Monuments --------------------------------------------------------------
  const great = [c.land('colosseum', at(CX, CF)), c.land('vittoriano', at(94, 104, 0, -0.55), 0.8)]; c.land('massenzio', at(76, 242, PIT, -PI / 2)); c.land('castori', at(47, 176, PIT, -PI / 2 + 0.3)); c.land('saturno', at(84, 180, PIT, -PI / 2 + 0.5)); c.land('traiano', at(-50, 62, PIT + 1, PI / 2)); c.land('mercati', at(-92, 134, PIT + 1, PI / 2)); c.land('chiesa', at(-62, 18, 0, PI / 2 + 0.2)); c.land('chiesa', at(-96, 36, 0, PI / 2)); 
  { const w = where(618, 44); great.push(c.land('costantino', at(w[0], w[1], 0, -PI * 0.86))); }

  // Only the great ones stay sharp from afar; the near ones would push the Colosseum out of the short list in src/focus.js
  c.towers = towers({ landmarks: great });

  // ---- Houses ---------------------------------------------------------------------
  c.land('venere', at(92, 322, -0.2, -PI / 2)); c.land('palatino', at(166, 420, H(166, 420) - 1.5, -PI / 2 - 0.12)); c.land('palatino', at(150, 584, -0.6, -0.5)); // the second one closes the view out of the bend, where the arches of the aqueduct stand
  { const W = { palazzo: 15, casa: 9 }, OLD = ['palazzo', 'casa', 'casa', 'palazzo', 'casa'], add = (X, f, ry, w, kind) => c.houses.add(kind, at(X, f, H(X, f) - 0.25, ry), { width: w, seed: r(), xmas: false });
    // A row from one point to another, its fronts to the left of the way
    const row = (X0, f0, X1, f1) => { const dx = X1 - X0, df = f1 - f0, l = Math.hypot(dx, df), ry = Math.atan2(-df / l, -dx / l); let d = 0, last = ''; while (d < l - 5) { let k; do k = r.pick(OLD); while (k === last && k === 'palazzo'); last = k; const w = W[k] * r.range(0.94, 1.08); add(X0 + dx * (d + w / 2) / l, f0 + df * (d + w / 2) / l, ry, w, k); d += w + (r() < 0.12 ? 5 : 0); } };
    row(-134, 372, -134, 176); row(-162, 400, -162, 96); row(-196, 420, -196, 60); row(-134, 92, -134, -70); // the slope on the left
    for (let i = 0, a = -0.95; a < 0.5; a += 0.062, i++) for (const k of [2.06, 2.42]) { const X = CX - 78 * k * Math.cos(a), f = CF + 94 * k * Math.sin(a); if (f < 552 && (k < 2.2 || f > 330)) add(X, f, Math.atan2(Math.cos(a) / 78, Math.sin(a) / 94), k < 2.2 ? 11.8 : 14, k < 2.2 ? 'casa' : 'palazzo'); } // round the square
    c.street(692, L + 24, 1, LANE + 8.4, { kinds: OLD, y: 0.1, xmas: false }); c.street(fin + 130, L + 24, -1, LANE + 14, { kinds: OLD, y: 0, xmas: false }); for (let k = 0; k < 2; k++) row(140, 648 + k * 34, -300, 652 + k * 34); row(-346, 700, -346, 470); row(-90, -64, 120, -64); row(46, -58, 46, 22);
    { let i = 0; const goods = [[1, 'CAFFÈ'], [0, 'FORNO'], [5, 'TRATTORIA'], [2, 'LIBRERIA'], [4, 'FIORAIO'], [0, 'PIZZA AL TAGLIO'], [5, 'OSTERIA'], [1, 'GELATERIA'], [6, 'ALIMENTARI'], [7, 'FARMACIA']]; for (const h of c.houses.list) { const [shop, name] = goods[i++ % 10]; h.b[3] += shop - h.b[3] % 16; if (Math.hypot(...h.m.elements.slice(8, 11)) > 0.5) for (const [x, y, w] of SIGNS[h.kind]) sign.put(I.word(name), h.m.clone().multiply(new THREE.Matrix4().setPosition(x, y, 6.36)), w, 0.62); } } }

  // ---- Ruins in the grass --------------------------------------------------------
  const free = (X, f) => X > 0 ? !(f > 164 && f < 282 && X > (f < 192 ? 40 : 58)) : !(f > 100 && f < 170 && X < -62); for (const [sd, f0, f1] of [[1, 154, 286], [-1, 38, 230]]) { for (let f = f0; f < f1; f += 13) for (const d of [8, 24, 42]) { const X = sd * (WALL + d + r.range(-4, 4)), g = f + r.range(-4, 4); if (free(X, g)) I.rubble(on(X, g, H(X, g) - 0.14, r() * 6), r, 5, 6); }
    for (let f = f0 + 6; f < f1; f += 26) { const X = sd * (WALL + 15), k = 5 + r.int(0, 2); if (!free(X, f)) continue; for (let i = 0; i < k; i++) { const b = on(X, f + i * 3.4, H(X, f) - 0.14), h = r() < 0.4 ? 6.2 : r.range(1, 5); b.box('plain', 0, 0, 0, 1.3, 0.35, 1.3, 0xe4d4b8); b.cyl('plain', 0, 0.35, 0, 0.46, 0.4, h, r.pick([0xd8c4b0, 0xf0e4d0, 0xc8b0a4]), 14); if (h === 6.2) { b.cyl('plain', 0, 6.55, 0, 0.42, 0.62, 0.6, 0xf0e4d0, 12); b.box('plain', 0, 7.15, 0, 1.35, 0.2, 1.35, 0xf0e4d0); } } }
    for (let f = f0; f < f1; f += 17) { const X = sd * (WALL + r.range(20, 58)), w = r.range(5, 12), a = r() < 0.5 ? 0 : PI / 2; if (!free(X, f)) continue; const b = on(X, f, H(X, f) - 0.3, a); let x = -w / 2; while (x < w / 2) { const q = r.range(0.8, 1.6), h = r.range(0.8, 3.8); b.box('stone', x + q / 2, 0, 0, q + 0.02, h, 0.9, 0xe0a070); x += q; } } }

  // ---- Trees -----------------------------------------------------------------------
  const make = (fn, mat) => { const hi = I.shape((b) => fn(b, 0)), lo = I.shape((b) => fn(b, 1)); return hi.map(([g, m0, n]) => { const m = mat || m0; const l = lo.find((q) => q[2] === n)[0]; g.userData.low = { g: l, sh: true }; return [g, m, l]; }); }, seed = (k) => { let x = k * 7919 + 13; const q = () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; q.pick = (l) => l[Math.floor(q() * l.length)]; return q; };
  const trees = { pine: [[], []], cyp: [[]], ole: [[], []] }, plant = (k, v, m, s, col = 0xffffff) => trees[k][v].push([m.clone().scale(V.set(s, s * r.range(0.94, 1.08), s)), col]), GREEN = [0xffffff, 0xf4f8e8, 0xe8f0e0, 0xfff8e8], pine = (X, f, s = 1) => plant('pine', r() < 0.5 ? 0 : 1, at(X, f, H(X, f) - 0.1, r() * 6), s, r.pick(GREEN)), pineAt = (s, x, k = 1) => plant('pine', r() < 0.5 ? 0 : 1, c.mat(s, x, 0, r() * 6), k, r.pick(GREEN));
  const PX = 8 + LANE + 5.6; for (let f = 22; f < 232; f += 17) for (const sd of [-1, 1]) { if (sd < 0 ? f > 126 : f < 70) continue; pine(sd * (PX + r.range(-0.4, 0.4)), f + (sd > 0 ? 8 : 0) + r.range(-2, 2), r.range(0.92, 1.12)); }
  for (let s = fin + 8; s < fin + 122; s += 17) pineAt(s, -PX, r.range(0.92, 1.12)); for (let i = 0; i < 60; i++) { const X = r.range(130, 330), f = r.range(20, 560); pine(X, f, r.range(0.8, 1.2)); } for (const [s, x] of [[470, 38], [486, 47], [505, 36], [528, 42], [552, 50], [572, 34], [445, 44], [420, 36], [398, 46]]) pineAt(s, x, r.range(0.9, 1.15)); for (let i = 0; i < 8; i++) pineAt(r.range(fin + 100, L), -r.range(48, 84), r.range(0.85, 1.2));
  for (let i = 0; i < 26; i++) { const X = r.range(118, 250), f = r.range(60, 330); plant('cyp', 0, at(X, f, H(X, f) - 0.1, r() * 6), r.range(0.7, 1.2)); } for (const [s, x] of [[436, 32], [456, 34], [590, 30], [640, 27], [648, 60], [664, 33]]) plant('cyp', 0, c.mat(s, x, 0, r() * 6), r.range(0.8, 1.05)); for (let f = 40; f < 230; f += 26) plant('cyp', 0, at(-70 - r() * 20, f, H(-80, f) - 0.1), r.range(0.6, 1));
  for (let f = 14; f < 262; f += 17) for (const sd of [-1, 1]) if (sd > 0 || f < 225) plant('ole', r() < 0.6 ? 0 : 1, at(sd * (WALL - 1.6), f + 1, 0.1, r() * 6), r.range(0.75, 1.05)); for (let s = 400; s < L; s += 13) plant('ole', r() < 0.6 ? 0 : 1, c.mat(s, 8 + LANE + 8.6 + r(), 0, r() * 6), r.range(0.8, 1.25));
  trees.pine.forEach((l, v) => c.fields.push(new Field(c.g, make((b, low) => I.pine(b, seed(v + 3), v ? 15.5 : 17, low), I.needleMat()), l, true, [34, 46, 90][Q.level ?? 2]))); c.fields.push(new Field(c.g, make((b, low) => I.cypress(b, seed(9), 13, low), I.needleMat()), trees.cyp[0], true, 50)); trees.ole.forEach((l, v) => c.fields.push(new Field(c.g, make((b, low) => I.oleander(b, seed(v + 20), 2.6, v ? 0xfff4f0 : 0xf0709c, low)), l, true, [12, 17, 28][Q.level ?? 2])));

  // ---- The parade --------------------------------------------------------------------
  const w = (d) => (s) => c.hw(s) + d, neg = (fn) => (s) => -fn(s), lanes = [], thin = [1.7, 1.25, 1][Q.level ?? 2]; for (const [d, v] of [[2.1, 7.4], [4.7, 6.6], [7.1, 7.0]]) for (const sd of [-1, 1]) lanes.push({ x: sd > 0 ? w(d) : neg(w(d)), a: -28, b: L + 26, v: v + (sd > 0 ? 0.3 : 0), gap: 8.6 * thin });
  const parked = [], ROWS = [[36, 108, -1], [150, 214, -1], [84, 146, 1], [196, 262, 1], [430, 520, 1]]; for (const [a, b, sd] of ROWS) for (let s = a; s < b; s += 0.95 * thin) if (r() < 0.93) parked.push([s, sd * (c.hw(s) + off + 1.7), sd > 0 ? PI / 2 + 0.35 : -PI / 2 - 0.35]); for (let i = 0; i < 46 / thin; i++) parked.push([452 + (i % 23) * 1.05 * thin, -(c.hw(460) + off + 5 + Math.floor(i / 23) * 3), i % 23 ? -0.5 : -0.4]);
  const parade = new Parade(c, lanes, parked);
  { const pole = (m, h, w, k) => { c.b.at(m); c.b.cyl('plain', 0, 0, 0, 0.06, 0.035, h, 0xf0ece0, 8); c.b.ball('metal', 0, h, 0, 0.09, 0xd8b050, 1, 1, 8); parade.flag(c.b.local(0.03, h - 0.1, 0, 0, PI * 0.1).clone(), w, k); }; let k = 0; for (let f = 13; f < 270; f += 17) for (const sd of [-1, 1]) if (sd > 0 || f < 236) pole(at(sd * (8 + LANE + 0.9), f, 0.1), 7.2, 2.3, k++ % 3 ? (k * 7) % 25 : 0); for (let s = fin - 50; s < L; s += 17) for (const sd of [-1, 1]) pole(c.mat(s, sd * (c.hw(s) + LANE + 0.9), 0.1), 7.2, 2.3, k++ % 3 ? (k * 7) % 25 : 0); }

  // ---- Street furniture ---------------------------------------------------------------
  for (let f = 5; f < 285; f += 34) for (const sd of [-1, 1]) I.lamp(on(sd * (8 + LANE + 2.2), f + (sd > 0 ? 17 : 0), 0.15)); for (let s = 300; s < L; s += 34) I.lamp(c.at(s, c.hw(s) + LANE + 2.2, 0.15));
  const face = (s, x, y = 0.16) => c.mat(s, x, y, x > 0 ? -PI / 2 : PI / 2), cart = (s, x, col) => { I.gelato(c.b.at(face(s, x)), col); sign.put(I.word('GELATERIA'), face(s, x).clone().multiply(new THREE.Matrix4().setPosition(0, 0.76, 0.47)), 1.6, 0.29); parasol(c.b.at(face(s, x)), 2.3, -0.2, r.pick([0xe85a4a, 0x3aa0a8, 0xf0b83a])); c.crowd.add(face(s, x).clone().multiply(new THREE.Matrix4().setPosition(0, 0, -1)), 0xffffff, 0xffffff, 0, -1, { kind: 'talk', summer: true }); for (let i = 0; i < 4; i++) c.crowd.add(face(s, x).clone().multiply(new THREE.Matrix4().makeRotationY(PI + r.range(-0.5, 0.5)).setPosition(-0.8 + i * 0.7, 0, 1.3 + r() * 0.8)), r.pick(SUM), r.pick(STRAW), 0, -1, { kind: r() < 0.5 ? 'cup' : 'idle', summer: true }); }, D = LANE + 8 + 3.6;
  cart(66, D, 0x8ccab8); cart(172, -D, 0xf0a8b0); cart(536, D + 1, 0xf4d070); for (const [s, x] of [[24, D], [118, -D], [232, D], [500, D], [fin + 30, D]]) { I.nasone(c.b.at(face(s, x))); for (let i = 0; i < 2; i++) c.crowd.add(face(s, x).clone().multiply(new THREE.Matrix4().makeRotationY(PI * (0.8 + i * 0.5)).setPosition(i ? -0.9 : 0.4, 0, 1.2)), r.pick(SUM), r.pick(STRAW), 0, -1, { kind: 'cup', summer: true }); }
  [[52, D + 1.6, 0x7ab0d8, 0], [140, -D - 1.6, 0xf0c050, 1], [252, D + 1.4, 0x9ac8a0, 0], [520, D + 2, 0xe87a5a, 1]].forEach(([s, x, col, k]) => I.ape(c.at(s, x, 0.16, r.range(-0.15, 0.15)), col, k));
  for (let s = 14; s < 262; s += 34) for (const sd of [-1, 1]) if (sd > 0 || s < 230) { const b = c.b.at(face(s + 9, sd * (D + 3.6))); b.box('plain', 0, 0.36, 0, 2, 0.12, 0.6, TRAVE); for (const x of [-0.75, 0.75]) b.box('plain', x, 0, 0, 0.22, 0.36, 0.5, TRAVE, 0, 0.9); for (let i = 0; i < 2; i++) if (r() < 0.8) c.crowd.add(face(s + 9, sd * (D + 3.55)).clone().multiply(new THREE.Matrix4().setPosition(-0.45 + i * 0.9, 0, 0.1)), r.pick(SUM), r.pick(STRAW), 0, -1, { calm: 'sit', loud: 'sit', summer: true, low: true }); }

  // ---- People ---------------------------------------------------------------------------
  // Where scooters are parked the people stand behind them
  const ppl = (a, b, sd, d, per, x = {}) => { const cut = [a, b, ...ROWS.filter((q) => q[2] === sd).flatMap((q) => [q[0] - 1, q[1] + 1]).filter((s) => s > a && s < b)].sort((p, q) => p - q); for (let i = 0; i + 1 < cut.length; i++) { const m = (cut[i] + cut[i + 1]) / 2, in_ = ROWS.some((q) => q[2] === sd && m > q[0] && m < q[1]); c.people(cut[i], cut[i + 1], sd, LANE + (in_ ? 3.3 : 0.8), in_ ? 1.6 : d, per, { coats: SUM, hats: STRAW, summer: true, y: 0.16, mix: ['idle', 'talk', '', '', 'cup'], amp: 0.9, ...x }); } };
  ppl(0, 285, 1, 2.6, 0.95); ppl(0, 246, -1, 2.6, 0.95); ppl(292, L - 10, 1, 3.2, 0.75); ppl(300, 420, -1, 2.4, 0.8, { y: 0 }); ppl(420, fin, -1, 4, 0.7, { y: 0 }); ppl(fin, L - 10, -1, 3, 0.8);
  for (let s = 20; s < L - 20; s += 46) for (const sd of [-1, 1]) { const x = sd * (c.hw(s) + LANE + 3.4); parasol(c.b.at(face(s + (sd > 0 ? 12 : 0), x)), 0, 0, r.pick([0xe85a4a, 0xf4c84a, 0x3a9aa8, 0xf0f0e4, 0xe88ab0])); }
  // ---- Finish ----------------------------------------------------------------------------
  { const hw = c.hw(fin) + 0.75, b = c.at(fin, 0, 0); for (const s of [-1, 1]) { b.box('plain', s * hw, 0, 0, 1.1, 7.4, 1.1, 0xf2e6cc); b.box('plain', s * hw, 0, 0, 1.5, 0.7, 1.5, TRAVE); b.box('plain', s * hw, 6.7, 0, 1.5, 0.5, 1.5, TRAVE); } b.box('plain', 0, 7.2, 0, hw * 2 + 1.6, 1.9, 1.0, 0xf2e6cc); b.box('plain', 0, 9.1, 0, hw * 2 + 2.2, 0.3, 1.5, TRAVE); b.box('plain', 0, 7.0, 0, hw * 2 + 1.9, 0.25, 1.3, TRAVE); for (const z of [0.52, -0.52]) sign.put(I.word('ARRIVO'), c.mat(fin, 0, 7.35, z < 0 ? PI : 0).clone().multiply(new THREE.Matrix4().setPosition(0, 0, 0.52)), 8.6, 1.6); }
  sign.done();
}
