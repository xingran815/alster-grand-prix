// May: the last day of the great bicycle race. The city wears pink; a sprint down the Corso to the white monument.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { confetti, tuft } from '../../kit.js';
import { towers } from '../../focus.js';
import { lerp, smooth } from '../../util.js';
import { summer, teach } from './troop.js';
import { peloton } from './cyclists.js';
import { PINKS, balloonArch, balloons, chalk, cloth, hoardings, swag } from './corso.js';
import { borders, ground, grove, lane, nearest, paved } from './land.js';
import { Plan } from './terra.js';
import { flaminio, selciato } from './popolo.js';
import './festa.js';
import * as I from './kit.js';

const PI = Math.PI, HW = 8, NEAR = 4.6, WAY = [0.7, 6.9], FAR = 11, STONE = 0xaea396; // from the edge of the road: NEAR: fronts on the left, WAY: the lane of the bicycles on the right, FAR: fronts beyond it
const SHIRTS = [0xf27ab4, 0xf9b4d4, 0xe8549c, 0xf4f0f0, 0xf0c8dc, 0x3a6aa0, 0xf0d060, 0x5aa082, 0xf27ab4], CAPS = [0xf27ab4, 0xffffff, 0xe8549c, 0xf0e0b0];

export const env = { top: 0x3a6cc0, mid: 0xa4b4e0, hor: 0xffcdb4, fog: 0xf4d0c0, dens: 0.0005, sun: [108, 17], sunC: 0xffb880, sunI: 6.6, hemi: 0.86, hs: 0xd4bcf0, hg: 0xf0a8a4, exp: 0.97, cloud: 0.55, snow: 0, wind: 0.1, win: 0.2, bloom: 0.45 };
export const road = { snow: 0, wet: 0, lines: 0, tint: new THREE.Color(1.42, 1.34, 1.26) };
export const traits = { dry: true, dusty: true, look: 'race' };

export function lay({ T, add, pad, boxes, coins, star, sight, mark, here, base }) {
  T.road(90, 0, 0, { w: HW }); T.road(80, 58, 0, { bank: 0.6 }); T.road(90, 0, 0); T.road(80, -64, 0, { bank: 0.6 }); T.road(60, 0, 0); T.road(78, -46, 0, { bank: 0.6 }); mark('corso', here()); T.road(250, 0, 0, { w: HW }); T.road(80, -52, 0, { bank: 0.4, w: 7 }); T.road(24, 0, 0);
  const q = T.marks.corso - base; boxes(66); pad(180, 0, 5); coins(262, 4, -4, 6); star(360, 5.6); boxes(q + 30); pad(q + 80, -3.5); pad(q + 122, 3.5); pad(q + 164, 0, 5); coins(q + 178, 0, 0, 6, 8); sight(q + 120, q + 300, 1);
  for (const [a, l] of [[20, 50], [q + 40, 170]]) add('five', a, 0, { l, side: -1, off: 0.78, look: 'race' }); /* on the right the bicycles pass */ for (const s of [10, 200, q + 20, q + 120]) add('cue', s, 0, { what: 'cheerwave', strength: 0.9 });
}

export function build(c) {
  c.ahead = 200; // the wall behind the terraces hides June
  const L = c.len, r = c.r, lv = Q.level ?? 2, V = new THREE.Vector3(), q = c.mark('corso'), end = q + 250, edge = borders(c), near = nearest(c), TER = c.mat(q - 24, 128, 0, -PI / 2).clone(), TERI = TER.clone().invert(), Y0 = c.T.p[c.s0][1], hw = (s) => c.hw(s), W = (WAY[0] + WAY[1]) / 2, sign = I.boards(c);
  ground(c, edge, { mat: 'walk', far: 500, fine: 90, st: 10, tint: () => 0xd8cab4, H: (x, z) => { const [d, , y] = near(x, z); V.set(x, 0, z).applyMatrix4(TERI); return lerp(y, Y0, smooth((d - 17) / 12)) - (d < 22 ? 0.45 : 0.12) + 23 * smooth((-14 - V.z) / 8) * smooth((60 - Math.abs(V.x)) / 14) * smooth((V.z + 150) / 60); } }); // behind the terraces the hill with its garden
  I.cover(c, edge.first ? -30 : 0, L, (s) => -hw(s), hw, I.dust(0), 24);
  // ---- The square at the end of the Corso: a ahead, x to the right of the end of the straight ----------------
  const M0 = c.mat(end - 1, 0, 0).clone(), sq = (a, x, y = 0, ry = 0) => M0.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, -a)), pt = (m) => [m.elements[12], m.elements[13], m.elements[14]];

  // ---- The way of the bicycles: out of a side street, beside the race, over the square and away ------------------
  const bez = (P, t) => [0, 1, 2].map((i) => (1 - t) ** 3 * P[0][i] + 3 * (1 - t) ** 2 * t * P[1][i] + 3 * (1 - t) * t * t * P[2][i] + t ** 3 * P[3][i]), IN = [[14, 90], [14, 34], [18, HW + W], [48, HW + W]].map(([s, x]) => pt(c.mat(s, x))), OUT = [pt(c.mat(end, HW + W)), pt(sq(30, HW + W)), pt(sq(40, 22)), pt(sq(38, 110))];
  const way = (u) => { const p = u < 48 ? bez(IN, Math.max(0, (u + 40) / 88)) : u > end ? bez(OUT, Math.min(1, (u - end) / 120)) : pt(c.mat(u, hw(u) + W)); return V.set(...p); };
  lane(c, 48, end, (s) => hw(s) + WAY[0], (s) => hw(s) + WAY[1], { tint: new THREE.Color(1.25, 1.2, 1.16) }); for (const [a, b] of [[-40, 48], [end, end + 120]]) { const l = [], row = (u) => { const p = way(u).clone(), e = way(u + 0.5).clone().sub(way(u - 0.5)).setY(0).normalize(), h = (WAY[1] - WAY[0]) / 2; return [-1, 1].map((k) => [p.x - e.z * k * h, p.y + 0.006, p.z + e.x * k * h, k * h, u + c.s0]); }; for (let u = a; u < b; u += 4) { const [A, B] = row(u), [D, E] = row(u + 4); l.push([A, B, E, D]); } paved(c, l, { tint: new THREE.Color(1.25, 1.2, 1.16) }); }
  peloton(c, { at: (u) => ({ elements: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...way(u)] }), a: -38, b: end + 118, v: 10.5 }, [{ d: 150, n: [16, 26, 34][lv], cars: 2 }, { d: 330, n: 5, cars: 1 }, { d: 480, n: [14, 24, 32][lv], cars: 2 }, { d: 700, n: [14, 22, 30][lv], cars: 2 }], (WAY[1] - WAY[0]) / 2);

  // ---- Boards, kerbs, crowds ------------------------------------------------------------------------------
  const bends = [[94, 172, 1]], back = [[262, 342, 0], [404, q, 0], [end + 4, L - 14, 0]]; hoardings(c, [{ a: 0, b: L - 2, x: (s) => -hw(s) - 0.4, sd: -1, bends }, { a: 0, b: L - 2, x: (s) => hw(s) + 0.4, sd: 1, bends: back }, { a: 50, b: end - 1, x: (s) => hw(s) + WAY[1] + 0.35, sd: 1 }]);
  { const l = []; for (let s = 24, k = 0; s < end + 60; s += r.range(9, 15), k++) l.push([s, r.range(-5, 5), k % 6, r.range(2.6, 4), r() < 0.3]); chalk(c, l); }
  c.strip('plain', 0, L, -1, [[0.62, -0.02], [0.64, 0.13], [0.95, 0.14], [NEAR + 1, 0.14], [NEAR + 1.4, -0.5]], STONE, { step: 3 }); c.strip('plain', 46, end, 1, [[WAY[1] + 0.6, -0.02], [WAY[1] + 0.62, 0.13], [FAR + 1, 0.14], [FAR + 1.4, -0.5]], STONE, { step: 3 });
  summer(c); teach('bang', 'idle', 24, (F, t) => { F.bend(0.24); for (const s of [1, -1]) { const k = Math.max(0, Math.sin((t * 2 + (s > 0 ? 0 : 0.5)) * 2 * PI)); F.hand(s, [s * 0.2, 1.04 + 0.3 * k, 0.42 - 0.08 * k], [s * 0.8, -0.5, -0.2]); } }); const face = (sd) => (sd > 0 ? -PI / 2 : PI / 2);
  const crowd = (a, b, sd, d0, depth, per) => { const n = Math.round((b - a) * per * Q.crowd); for (let i = 0; i < n; i++) { const s = a + (i + r()) / n * (b - a), first = i % 3 === 0, x = sd * (hw(s) + d0 + (first ? 0 : 0.6 + r() * depth)), k = r.range(0.88, 1.08); c.crowd.add(c.mat(s, x, 0.14, face(sd) + r.range(-0.3, 0.3)).scale(V.set(k, k, k)), r.pick(SHIRTS), r.pick(CAPS), 1.2, -1, first && r() < 0.75 ? { calm: 'bang', loud: r() < 0.6 ? 'bang' : 'cheer' } : {}); } };
  crowd(2, 74, -1, 0.95, 2.4, 3.2); crowd(74, q, -1, 0.95, 2.6, 3.2); crowd(q, end + 80, -1, 0.95, 2.6, 4.2); crowd(50, q, 1, WAY[1] + 0.95, 2.2, 2.6); crowd(q, end - 2, 1, WAY[1] + 0.95, 2.4, 3.4); crowd(end + 26, L - 4, 1, 0.95, 3.8, 3);

  // ---- Houses -------------------------------------------------------------------------------------------------
  const OLD = ['palazzo', 'casa', 'corso', 'palazzo'], FINE = ['corso', 'palazzo', 'corso'], o = { xmas: false, y: 0, jit: 0 };
  c.street(2, 214, -1, NEAR, { ...o, kinds: OLD }); c.street(238, q - 24, -1, NEAR, { ...o, kinds: OLD }); c.street(36, 106, 1, FAR, { ...o, kinds: OLD }); c.street(148, q - 78, 1, FAR, { ...o, kinds: OLD });
  const lone = (kind, m, width) => c.houses.add(kind, m, { width, seed: r(), xmas: false }); lone('facciata', c.mat(226, -(HW + NEAR + 6.6), 0, PI / 2), 20); lone('facciata', c.mat(130, HW + FAR + 6.6, 0, -PI / 2), 20); // two church fronts stand among the palaces
  lone('casa', c.mat(5.5, HW + FAR + 3, 0, -PI / 2), 9.4); for (let k = 0; k < 4; k++) { lone(OLD[k], c.mat(3.4, 40 + k * 16, 0, PI), 16); lone(OLD[(k + 1) % 4], c.mat(24.6, 42 + k * 16), 16); } // the side street from which the bicycles come
  c.street(q + 58, q + 122, -1, NEAR, { ...o, kinds: FINE }); lone('facciata', c.mat(q + 133, -(HW + NEAR + 6.6), 0, PI / 2), 20); c.street(q + 144, end + 6, -1, NEAR, { ...o, kinds: FINE }); c.street(q + 58, end - 8, 1, FAR, { ...o, kinds: FINE });
  const twins = [-1, 1].map((sd) => c.land(sd > 0 ? 'miracoli' : 'montesanto', c.mat(q + 14, sd > 0 ? HW + FAR + 12.6 : -(HW + NEAR + 12.6)))); for (const sd of [-1, 1]) { for (const [a, b, d] of [[q + 20, end - 10, 30], [q + 20, end - 30, 56]]) c.street(a, b, sd, (sd > 0 ? FAR : NEAR) + d, { ...o, kinds: OLD, gap: 1 }); } // the twin churches where the Corso begins, and what stands behind the first row
  // The square before them, on the right: the obelisk with its lions, bands in the paving, the terraces with the garden on top
  twins.push(flaminio(c, c.mat(q - 26, 56, 0.05).clone())); selciato(c, q - 26, 56, 33); c.land('pincio', TER); for (let i = 0; i < 60 * Q.crowd; i++) { const a = r() * 6.28, d = 13 + 22 * r(); c.crowd.add(c.mat(q - 26 + Math.sin(a) * d * 0.7, 56 + Math.cos(a) * d * 0.8, 0.1, r() * 6.28).clone(), r.pick(SHIRTS), r.pick(CAPS), 0, -1, { kind: r.pick(['idle', 'talk', 'cup']) }); } for (const k of [0, 1, 2]) { lone(OLD[k], c.mat(q - 88 + k * 2, HW + FAR + 26 + k * 16, 0, -PI / 2 + 1.1), 15); lone(OLD[k + 1], c.mat(q + 20, HW + FAR + 52 + k * 15.4), 15.4); }
  c.street(6, 70, -1, NEAR + 32, { ...o, kinds: OLD }); c.street(90, 200, -1, NEAR + 30, { ...o, kinds: OLD }); c.street(270, q - 60, 1, FAR + 30, { ...o, kinds: OLD }); c.street(180, 250, -1, NEAR + 34, { ...o, kinds: OLD });
  lone('venezia', sq(68, 63, 0, -PI / 2)); lone('venezia', sq(27, -37, 0, PI / 2 - 0.3)); lone('corso', sq(14.5, 36.5, 0, -PI / 2), 21); for (let k = 0; k < 5; k++) { lone(OLD[k % 4], sq(20, 51 + k * 16, 0, PI), 16); lone(OLD[(k + 1) % 4], sq(51, 84 + k * 16), 16); lone(FINE[k % 3], sq(104 + k * 18, 94, 0, -PI / 2), 18); } // round the square; a street leads the bicycles out of it
  new Plan(c).shops(sign); sign.done();

  // ---- The white monument, and a lawn with flowers at its feet ------------------------------------------------
  const great = [c.land('vittoriano', sq(113, 21).scale(new THREE.Vector3(0.82, 0.82, 0.82)))], bed = (n, fn) => { for (let i = 0; i < n; i++) { const t = i / n * 2 * PI; fn(53 + Math.cos(t) * 9, 20 + Math.sin(t) * 17, t); } };
  { const g = new THREE.CircleGeometry(1, 40).rotateX(-PI / 2).toNonIndexed(); c.b.at(sq(53, 20, 0)); c.b.geom('stone', g, c.b.local(0, 0.02, 0, 0, 0, 0, 18.6, 1, 10.6), STONE); c.b.geom('lawn', g, c.b.local(0, 0.1, 0, 0, 0, 0, 17.4, 1, 9.4), 0x9cc070); bed(44, (a, x, t) => { c.b.at(sq(a, x, 0, 0)).box('stone', 0, 0, 0, 2.05, 0.34, 0.4, 0xe4dccb, Math.atan2(-Math.cos(t) * 17, -Math.sin(t) * 9) + PI / 2); }); bed(260, (a, x) => { const k = 0.8 + r() * 0.12, e = c.b.at(sq(53 + (a - 53) * k, 20 + (x - 20) * k, 0.1)); tuft(e, r); e.ball('plain', 0, 0.2, 0, r.range(0.12, 0.2), r.pick(PINKS), 1, 0.7, 5); }); }
  const trees = grove(c); for (const [a, x] of [[98, -36], [108, -39], [120, -37], [92, 80], [104, 84], [150, -30], [158, 40], [160, 66]]) trees.add('pine', sq(a, x, -0.1), r.range(0.8, 1)); for (let i = 0; i < 22; i++) trees.add(i % 4 ? 'pine' : 'cypress', TER.clone().multiply(new THREE.Matrix4().makeRotationY(i).setPosition((i % 11 - 5) * 8 + r.range(-2, 2), 22.5, i < 11 ? -25 - r() * 5 : -40 - r() * 12)), r.range(0.7, 0.95)); trees.done();

  // ---- Pink ---------------------------------------------------------------------------------------------------
  const left = (s) => -hw(s) - NEAR - 0.4, right = (s) => hw(s) + FAR + 0.4; { let k = 0; for (let s = 54; s < end - 6; s += r.range(19, 25)) if (Math.abs(s - q) > 26) swag(c, s, left(s), right(s), r.range(11, 14), k++ % 2); }
  c.b.at(c.mat(q - 6, WAY[1] / 2 + 0.2)); balloonArch(c.b, r, HW + WAY[1] / 2 + 1, 5.4, 4.6);
  for (let s = 8; s < end; s += r.range(6, 10)) for (const sd of [-1, 1]) if (sd < 0 ? Math.abs(s - 226) > 13 && Math.abs(s - q - 1) > 26 && Math.abs(s - q - 133) > 13 : s > 40 && Math.abs(s - 130) > 20 && Math.abs(s - q + 26) > 53) { const y = r.pick([8.4, 12.6]), x = sd < 0 ? left(s) + 0.04 : right(s) - 0.04; if (r() < 0.75) cloth(c.at(s, x, y, face(sd)), r.range(1.1, 1.7), r.range(1.8, 3), r.pick(PINKS), r); if (r() < 0.36) balloons(c.at(s + 2, sd * (hw(s) + (sd > 0 ? WAY[1] : 0) + 1.5), 0), r, 6 + Math.floor(r() * 4), 3.6); }
  I.litter(c, 0, L, [500, 1100, 1800][lv]); if (lv) for (const [a, b] of [[10, 90], [200, 280], [q, q + 110], [q + 140, end]]) confetti(c, a, b, 170 * lv, PINKS);
  const ball = (m, p) => ({ p: new THREE.Vector3().setFromMatrixPosition(m), r: p }); c.towers = [...towers({ landmarks: [...great, ...twins] }), ball(c.mat(q - 24, 96), 92), ball(c.mat(q + 60, 0), 90), ball(c.mat(q + 180, 0), 90), ball(c.mat(60, 0), 70), ball(c.mat(220, 0), 80), ball(c.mat(350, 0), 80)];
}
