// The bicycle race: racing bicycles with riders bent over the bars, their legs turn the cranks. Team cars with spare bicycles follow each group. Invented teams, no names.
import * as THREE from '../../../vendor/three.module.min.js';
import { TAU } from '../../util.js';
import { stick } from './kit.js';
import { HEAD, TINT, Troop, teach } from './troop.js';
import { car } from './cars.js';

const PI = Math.PI, P = 0xffffff, DARK = 0x18191c, SKIN = 0xc08c6a, BB = [0.285, -0.02], CRANK = 0.17, AXLE = [[0.34, -0.44], [0.34, 0.58]]; // BB: height and place of the pedals' axle, AXLE: rear and front wheel
const PINK = 0xf07ab0, TEAMS = [0x1f5ab8, 0xf0c020, 0xd83a2a, 0x18a0a8, 0x2a8a4a, 0xf08a1c, 0x6a3a9a, 0xf4f0e8, 0x202838];
/** Racing bicycle. fr: colour of its frame, k its strength; wheels: draws them too */
export function bicycle(b, low, fr, k = 1, wheels = true) {
  const G = 'gloss', n = low ? 3 : 6, f = (A, B, r, col = fr, q = k) => stick(b, G, A, B, r, col, r * 0.9, n, q), seat = [0, 0.82, -0.2], head = [0, 0.86, 0.38], low1 = [0, 0.66, 0.44], bb = [0, ...BB]; f(bb, seat, 0.018); f(seat, head, 0.018); f(bb, low1, 0.024); f(head, low1, 0.022); f(seat, [0, 0.96, -0.24], 0.013, DARK, 1);
  for (const s of low ? [0] : [-1, 1]) { f([s * 0.03, ...bb.slice(1)], [s * 0.05, ...AXLE[0]], 0.011); f([s * 0.02, 0.78, -0.2], [s * 0.05, ...AXLE[0]], 0.009); f([s * 0.03, 0.64, 0.45], [s * 0.045, ...AXLE[1]], 0.013); } b.box(G, 0, 0.96, -0.24, 0.12, 0.035, 0.26, DARK); f([-0.2, 0.92, 0.46], [0.2, 0.92, 0.46], 0.014, DARK, 1); for (const s of [-1, 1]) { f([s * 0.2, 0.92, 0.46], [s * 0.2, 0.93, 0.56], 0.016, DARK, 1); if (!low) { f([s * 0.2, 0.93, 0.56], [s * 0.2, 0.83, 0.6], 0.015, DARK, 1); f([s * 0.2, 0.83, 0.6], [s * 0.2, 0.78, 0.48], 0.014, DARK, 1); } }
  if (!low) { b.cyl('metal', 0.045, BB[0], BB[1], 0.1, 0.1, 0.008, 0x9aa0a6, 18, 1, 0, -PI / 2); f([0, 0.62, -0.13], [0, 0.42, -0.07], 0.034, 0xe8e4da, 1); } if (wheels) for (const [y, z] of AXLE) wheel(b, low, y, z);
}
const wheel = (b, low, y = 0, z = 0) => { b.torus('gloss', 0, y, z, 0.325, 0.017, DARK, 1, PI / 2, 0, low ? 12 : 26); if (low) return; b.torus('metal', 0, y, z, 0.3, 0.012, 0xc0c4c8, 1, PI / 2, 0, 24); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; stick(b, 'metal', [0, y + Math.cos(a) * 0.29, z + Math.sin(a) * 0.29], [0, y - Math.cos(a + 0.2) * 0.29, z - Math.sin(a + 0.2) * 0.29], 0.004, 0xd0d4d8, 0.004, 3); } };
const cranks = (b) => { for (const s of [1, -1]) { stick(b, 'metal', [s * 0.075, 0, 0], [s * 0.085, s * CRANK, 0], 0.014, 0x3a3e44, 0.011, 5); b.box('gloss', s * 0.125, s * CRANK - 0.012, 0, 0.09, 0.02, 0.08, DARK); } };
const helmet = (b, low) => { const [, y, z] = HEAD.msprint; b.geom('gloss', new THREE.SphereGeometry(1, low ? 6 : 14, low ? 3 : 7, 0, TAU, 0, PI * 0.55).toNonIndexed(), b.local(0, y + 0.015, z - 0.015, 0.08, 0, 0, 0.118, 0.135, 0.165), P, TINT); if (low) return; for (const x of [-0.05, 0, 0.05]) b.box('gloss', x, y + 0.118 - Math.abs(x) * 0.3, z - 0.07, 0.016, 0.026, 0.13, DARK); b.box('gloss', 0, y - 0.03, z + 0.1, 0.15, 0.045, 0.03, 0x20242c); };
const rider = (b) => { const G = 'gloss', [, y, z] = HEAD.msprint; stick(b, G, [0, 1.0, -0.22], [0, 1.27, 0.12], 0.16, P, 0.18, 6, TINT); stick(b, G, [0, 1.26, 0.1], [0, y - 0.06, z - 0.04], 0.07, SKIN, 0.07, 4); b.ball('plain', 0, y - 0.02, z, 0.1, SKIN, 1, 1.1, 5); helmet(b, 1); for (const s of [-1, 1]) { stick(b, G, [s * 0.18, 1.27, 0.12], [s * 0.24, 1.06, 0.3], 0.055, P, 0.045, 4, TINT); stick(b, G, [s * 0.24, 1.06, 0.3], [s * 0.2, 0.96, 0.54], 0.04, SKIN, 0.032, 4); const kn = [s * 0.12, s > 0 ? 0.86 : 0.62, s > 0 ? 0.2 : 0.16]; stick(b, G, [s * 0.09, 0.98, -0.2], kn, 0.09, DARK, 0.065, 4); stick(b, G, kn, [s * 0.12, s > 0 ? 0.52 : 0.18, -0.02], 0.055, SKIN, 0.04, 4); } };
// Estate car with four bicycles upright on its roof
const support = (b, low) => { car(b, low, { col: P, k: TINT, two: PINK, estate: 1 }); const m = b.m.clone(); for (const z of [-1.7, 0]) b.box('metal', 0, 1.52, z, 1.3, 0.05, 0.06, DARK); for (let i = 0; i < 4; i++) { b.at(m); b.at(b.local(-0.48 + i * 0.32, 1.56, -0.86 + (i % 2) * 0.16, 0, i % 2 ? PI : 0).clone()); bicycle(b, low || i % 3 > 0, [PINK, 0x1f5ab8, 0xf0c020, 0xe8e4da][i]); } b.at(m); };

/** groups: [{ d: metres from the beginning, n: how many riders, cars }], path: as in Troop, half: half the width of their way */
export function peloton(c, path, groups, half) {
  teach('sprint', 'idle', 32, (F, t) => { const a = t * TAU; F.sit(1.0, -0.2); F.bend(0.88, 0.8); for (const s of [1, -1]) { F.foot(s, [s * 0.11, BB[0] + 0.1 + s * CRANK * Math.cos(a), BB[1] - 0.09 + s * CRANK * Math.sin(a)], [s * 0.15, 0.6, 1]); F.hand(s, [s * 0.2, 0.985, 0.53], [s * 0.7, -0.7, -0.1]); } });
  const r = c.r, list = [], cars = [], seeds = (lo, hi) => { let q; do q = 0.06 + r() * 0.88; while (q * 61 % 1 < lo || q * 61 % 1 > hi || q * 37 % 1 < 0.86); return q; }, look = TEAMS.map((col, i) => ({ col, seed: seeds(...[[0.4, 1], [0, 0.21], [0.23, 0.35]][i % 3]) }));
  for (const { d, n, cars: k } of groups) { for (let i = 0; i < n; i++) { const row = i < 3 ? 0 : 1 + Math.floor((i - 3) / 4), t = i === 1 ? { col: PINK, seed: seeds(0.4, 1) } : r.pick(look); list.push({ kind: 'rider', path: 0, d: d - row * 2.15 + r.range(-0.4, 0.4), side: ((i < 3 ? i - 1 : (i - 3) % 4 - 1.5) * 0.52 + r.range(-0.12, 0.12)) * half, cast: r.pick([16, 18]), coat: t.col, seed: t.seed, scale: r.range(0.96, 1.04), sway: 1 + r() * 6 }); } for (let i = 0; i < k; i++) cars.push([d - (n / 4 + 3) * 2.15 - 8 - i * 8.5, r.range(-0.3, 0.3) * half, new THREE.Color(r.pick([PINK, 0xf4f0ea, 0x2a6ac0, 0xf0c838]))]); }
  const X = new THREE.Matrix4(), R = new THREE.Matrix4(), axle = AXLE.map(([y, z]) => new THREE.Matrix4().setPosition(0, y, z)), hub = new THREE.Matrix4().setPosition(0, ...BB);
  const T = new Troop(c, [path], { rider: { clip: 'sprint', turn: 5.4, near: (b) => { bicycle(b, 0, P, TINT, false); helmet(b, 0); }, shade: (b) => { bicycle(b, 1, P); helmet(b, 1); }, far: (b) => { bicycle(b, 1, P, TINT); rider(b); } } }, list, { helmets: [16, 18], extra: { wheel: [(b) => wheel(b, 0), 90], crank: [cranks, 45], car: [(b) => support(b, 0), 12], carfar: [(b) => support(b, 1), 12] },
    spin(put, u, m, turns, near) { if (!near) return; for (const a of axle) put('wheel', X.copy(m).multiply(a).multiply(R.makeRotationX(turns * 5.4 / 0.34))); put('crank', X.copy(m).multiply(hub).multiply(R.makeRotationX(turns * TAU))); } });
  for (const [d, side, col] of cars) T.things.push({ d, side, near: 'car', far: 'carfar', col, reach: 34 });
  return T;
}
