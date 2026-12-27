// July: a night of the rally at the floodlit Colosseum. Hairpins between straw bales, then down through the new underground station.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { F } from '../../track.js';
import { towers } from '../../focus.js';
import { tribune, SUM } from '../../kit.js';
import { TAU, lerp, smooth } from '../../util.js';
import { summer } from './troop.js';
import { apart, veil } from './apart.js';
import { hoardings } from './corso.js';
import { PICS, bales, drifter, flashes, floods, gantry, parked, pit, skids, smoke } from './notte.js';
import { metro } from './metro.js';
import { borders, ground, grove, nearest } from './land.js';
import { Plan } from './terra.js';
import { OVAL } from './landmarks.js';
import { paving } from './paving.js';
import * as I from './kit.js';

const PI = Math.PI, HAT = [0xf0e0b0, 0xffffff, 0xd8432e, 0x2a5a9a], COLOSSEO = [2872, 500, 0.52], RING = [2966, 584, 14]; // place and turn of the theatre; circle on which a car drifts

export const env = { night: 1, top: 0x050c2c, mid: 0x14235c, hor: 0x7a4a5c, fog: 0x2c2848, dens: 0.0016, sun: [120, 48], sunC: 0x94a4f4, sunI: 0.7, hemi: 0.62, hs: 0x5a6cd8, hg: 0x9a6a48, exp: 1.1, cloud: 0.15, stars: 0.9, snow: 0, wind: 0.05, win: 1.6, bloom: 0.9 };
export const lights = { metro: { night: 0.35, stage: 1, top: 0x504a48, mid: 0x68605c, hor: 0x8a7c70, fog: 0x8c8078, dens: 0.0026, sun: [30, 70], sunC: 0xfff0dc, sunI: 0.25, hemi: 1.15, hs: 0xf4ece2, hg: 0xb09a84, exp: 1.0, cloud: 0, stars: 0, snow: 0, wind: 0, win: 1.2, bloom: 0.75 } };
export const gate = { at: 'metro', until: 'uscita', light: 'metro', before: 34, after: 8 };
export const road = { snow: 0, wet: 0.15, reflect: 0.1, lines: 0 };
export const traits = { dry: true, dusty: true, look: 'race' };

export function lay({ T, add, pad, boxes, coins, toys, star, sight, mark, here, base }) {
  T.road(70, -40, 0, { w: 7 }); T.road(92, 168, 0, { bank: 0, ease: 0.15 }); T.road(60, 0, 0); T.road(92, -168, 0, { bank: 0, ease: 0.15 }); T.road(70, 0, 0); T.road(80, 74, 0, { bank: 0.3 }); T.road(60, 0, 0); T.road(85, 0, -13); mark('metro', here()); T.flags = F.INDOOR; T.road(60, 0, 0, { w: 6 }); T.tube(135, 1, 8, 1); T.road(120, 40, 0); mark('uscita', here()); T.road(80, 0, 13); T.flags = 0; T.road(60, 0, 0, { w: 8 });
  const q = T.marks.metro - base; toys('cone', 60, [-5, 5]); pad(166, 0, 4.4); coins(172, -2, 2, 5); boxes(238, [-3.6, -1.2, 1.2, 3.6]); toys('cone', 330, [-4.6, 4.6]); pad(q - 40, 0, 5); coins(q + 14, 0, 0, 5, 8); pad(q + 46, 0, 5); coins(q + 80, 0, 0, 7, 12); star(q + 128, 0); boxes(q + 230, [-3.6, -1.2, 1.2, 3.6]); pad(q + 320, 0, 5); sight(60, 250, -1);
  for (const [a, l, side] of HANDS) add('five', a, 0, { l, side, off: 0.78, look: 'race' }); for (const s of [6, 150, 300]) add('cue', s, 0, { what: 'cheerwave', strength: 0.8 });
}
const HANDS = [[8, 34, -1], [332, 44, -1], [332, 44, 1]]; // here the crowd reaches out its hands: from, length, side

export function build(c) {
  paving(c);
  const L = c.len, r = c.r, lv = Q.level ?? 2, V = new THREE.Vector3(), q = c.mark('metro'), up = c.mark('uscita'), hw = (s) => c.hw(s), edge = borders(c), near = nearest(c), P = new Plan(c), sign = I.boards(c), tube = c.T.tubes.find((t) => t.s0 > c.s0 && t.s1 < c.s0 + L), S = { ramp: q - 86, mouth: q - 34, hall: q + 8, tube: tube.s0 - c.s0, end: tube.s1 - c.s0, deep: up, out: up + 25, top: up + 79 }, TOP = 0.88;
  const W = (x, z, ry = 0, y = TOP) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), on = (s, x, ry = 0, y = TOP) => { const m = c.mat(s, x, 0, ry, true).clone(); m.elements[13] = y; return m; }, free = (m) => edge.over(m.elements[12], m.elements[14]) < -7;
  const coat = I.dust(0).clone(); coat.color.set(0x8a857e); // the same dust by night
  // Ground: level, open where the road goes down, a green hill over the hall and the tube
  const H = (x, z) => { const [d, s, y] = near(x, z), hill = 6.6 * smooth((s - S.mouth - 22) / 20) * smooth((S.end + 58 - s) / 24) * smooth((46 - d) / 21); return d < 17 && (s <= S.ramp + 9 || s >= S.top - 9) ? y - 0.5 : TOP + hill; };
  ground(c, edge, { mat: 'walk', far: 420, fine: 90, H, hole: (x, z) => { const [d, s] = near(x, z); return d < 16 && ((s > S.ramp + 8 && s < S.mouth + 14) || (s > S.out - 14 && s < S.top - 8)); }, tint: () => 0xf0e6d6 }); c.both('walk', 0, S.ramp - 2, [[-0.04, -0.03], [0.02, 0.01], [6, 0], [13, -0.06], [22, -2.4]], 0xe4dac8, { step: 3 }); I.cover(c, 0, S.ramp, (s) => -hw(s), hw, coat, 24);
  summer(c); apart(c, () => metro(c, P, S), (s) => s > S.ramp - 330); // nothing of it is drawn before one can look down

  // ---- The Colosseum: warm light behind every arch, lamps in the ground round it --------------------------------
  const M0 = W(...COLOSSEO), great = [c.land('colosseum', M0)]; { const [EA, EB] = OVAL, o = c.b.buf('glow'), C = new THREE.Color(), LOW = new THREE.Color(0xff9434), HIGH = new THREE.Color(0xb84414), put = (a, y, u, k) => { V.set((EA - 7.1) * Math.sin(a), y, (EB - 7.1) * Math.cos(a)).applyMatrix4(M0); o.p.push(V.x, V.y, V.z); o.n.push(0, 1, 0); C.copy(LOW).lerp(HIGH, u).multiplyScalar(k * (1.15 - 1.02 * u)); o.c.push(C.r, C.g, C.b); o.t?.push(0, 0); };
    const N = 320, th = [0]; { const l = [0], m = 6400; for (let i = 1; i <= m; i++) { const t = (i - 0.5) / m * TAU; l.push(l[i - 1] + Math.hypot(EA * Math.cos(t), EB * Math.sin(t))); } for (let i = 1, k = 0; i <= N; i++) { while (l[k] < l[m] * i / N - 1e-6) k++; th.push(k / m * TAU); } } // four steps for each of the 80 arches, equally long
    for (const [y0, y1, k] of [[0.2, 9, 1], [11.4, 21, 0.8], [23, 32.4, 0.6]]) for (let i = 0, one = 1; i < N; i++) { if (i % 4 === 0) one = k * r.range(0.65, 1.15); const e = [0.16, 0.75, 1.1, 0.75, 0.16]; for (const [j, u] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) put(th[i + j], u ? y1 : y0, u, one * e[i % 4 + j]); }
    for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * TAU; V.set((EA + 8) * Math.sin(a), 0, (EB + 8) * Math.cos(a)).applyMatrix4(M0); c.b.at(W(V.x, V.z)).box('plain', 0, 0, 0, 0.8, 0.3, 0.5, 0x34363a); c.b.light(0, 0.45, 0, 1.5, 0xffc070, 1.3); c.lampList.push({ p: V.clone().setY(1.6), color: new THREE.Color(0xffb060).multiplyScalar(1.5), r: 11 }); } }

  // ---- The course ---------------------------------------------------------------------------------------------
  const hand = (s, sd) => HANDS.some(([a, l, k]) => k === sd && s > a - 1 && s < a + l + 1), E = S.ramp - 4, bend = [[70, 164, 1], [222, 316, -1], [384, 466, 1]], x0 = (s, sd) => hw(s) + (hand(s, sd) ? 0.4 : 1.55);
  { const l = []; for (const sd of [-1, 1]) for (let s = 3; s < E; s += 1.3) if (!hand(s, sd)) { const k = c.T.k[Math.floor(c.s0 + s)] * sd; if (k > 0.012 && Math.floor(s / 1.3) % 2) continue; l.push(c.mat(s, sd * (hw(s) + 0.62), 0, PI / 2 + r.range(-0.07, 0.07)).clone()); } bales(c, l); }
  hoardings(c, [-1, 1].map((sd) => ({ a: 0, b: E, x: (s) => sd * x0(s, sd), sd, bends: bend.filter(([, , d]) => d !== sd), up: 0.3 })), PICS);
  { const l = []; for (const [a, b, d] of bend) for (let i = 0; i < 9; i++) { const a0 = a - 22 + i * 9 + r() * 8, x1 = -d * r.range(1.5, 4.8), x2 = d * r.range(1.5, 4.8), x3 = -d * r.range(2, 5); l.push({ a: a0, b: Math.min(b + 26, a0 + r.range(34, 62)), k: r.range(0.35, 0.8), x: (t) => (t < 0.5 ? lerp(x1, x2, smooth(t * 2)) : lerp(x2, x3, smooth(t * 2 - 1))) }); } for (let i = 0; i < 10; i++) { const a = r.range(4, E - 50), x = r.range(-4, 4); l.push({ a, b: a + r.range(14, 34), k: r.range(0.3, 0.6), x: (t) => x + t * t * 1.4 }); } skids(c, l); }
  for (let i = 0; i < 7; i++) parked(c, c.mat(16 + i * 6, hw(20) + 5.4, 0, -PI / 2 + 0.5).clone(), i); for (let i = 0; i < 4; i++) parked(c, on(474 + i * 7, -(hw(470) + 6.6), PI / 2 - 0.5), i + 2);
  const mast = (s, x, s1, x1 = 0, o) => ({ p: on(s, x), to: c.mat(s1, x1).clone(), ...o }), ice = { col: 0xdfeaff }, [RX, RZ, RR] = RING; floods(c, [mast(22, -17, 38), mast(64, 17, 82, 0, ice), mast(112, -19, 108), mast(158, -17, 152, 0, ice), mast(196, 15, 206), mast(240, 19, 246, 0, ice), mast(292, 19, 286), mast(334, -16, 348, 0, ice), mast(394, -18, 404), mast(442, 17, 446, 0, ice), mast(492, -16, 502), { p: W(RX - 21, RZ - 14), to: W(RX, RZ), r: 34 }, { p: W(RX + 22, RZ - 10), to: W(RX + 2, RZ + 2), r: 30, ...ice }]);
  gantry(c.b.at(c.mat(322, 0)), hw(322) + 2.5); c.glow(322, 0, 4, 0xffe8c0, 1.2, 12);
  { const spots = (l, o) => l.map(([s, x]) => ({ p: new THREE.Vector3().setFromMatrixPosition(c.mat(s, x, 0.2)), ...o })), m = lv ? 1 : 0.5; smoke(c, [...spots([[96, -9.5], [118, -9.5], [246, 9.5], [276, 9.5], [420, -9.5]], { n: 22 * m, life: 7, size: 6.5, r: 5, k: 0.95 }), ...spots([[30, -14], [200, 14], [350, -14], [490, 14]], { n: 12 * m, life: 11, size: 11, r: 10, k: 0.5 })]); }
  c.b.at(W(RX, RZ, 0, TOP + 0.03)); for (const [a, b, col] of [[0, RR + 8, 0x3a3a40], [RR - 1.5, RR + 1.7, 0x1c1c20]]) c.b.geom('plain', new THREE.RingGeometry(a, b, 48).rotateX(-PI / 2).toNonIndexed(), c.b.local(0, a ? 0.02 : 0, 0), col); drifter(c, W(RX, RZ, 0, TOP + 0.04), RR, 12, 420); { const l = []; for (let i = 0; i < 62; i++) { const a = i / 62 * TAU; l.push(W(RX + Math.cos(a) * (RR + 8.6), RZ + Math.sin(a) * (RR + 8.6), -a + PI / 2)); } bales(c, l); }

  // ---- Those who watch ------------------------------------------------------------------------------------------
  const eyes = [], face = (sd) => (sd > 0 ? -PI / 2 : PI / 2), who = (m, amp, o) => { const k = r.range(0.88, 1.08); if (r() < 0.2) eyes.push(new THREE.Vector3(0, 1.75, 0.2).applyMatrix4(m)); c.crowd.add(m.scale(V.set(k, k, k)), r.pick(SUM), r.pick(HAT), amp, -1, o); };
  { const n = Math.round(1900 * Q.crowd); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, s = 3 + (E - 6) * (i + r()) / n; if (sd > 0 ? s < 62 && s > 10 : s > 466 && s < 502) continue; /* there the cars are */ const k = c.T.k[Math.floor(c.s0 + s)] * sd; if (k > 0.012 && r() < 0.5) continue; who(c.mat(s, sd * (x0(s, sd) + 0.75 + (i % 6 < 2 ? 0 : r() ** 1.4 * 3.4)), 0, face(sd) + r.range(-0.4, 0.4)).clone(), 1); } for (let i = 0; i < 90 * Q.crowd; i++) { const a = r() * TAU; who(W(RX + Math.cos(a) * (RR + 9.8 + r()), RZ + Math.sin(a) * (RR + 9.8 + r()), -a - PI / 2), 1); } }
  for (const [s, sd, l] of [[232, 1, 15], [256, 1, 15], [280, 1, 15], [306, 1, 15], [190, 1, 24], [350, 1, 24]]) { tribune(c, s, sd, 9.5, l, SUM); for (let i = 0; i < 6; i++) eyes.push(new THREE.Vector3().setFromMatrixPosition(c.mat(s + r.range(-l / 2, l / 2), sd * (hw(s) + 9.5 + r() * 5), 2 + r() * 3))); }
  for (const [s, x] of [[S.ramp + 14, 1], [S.ramp + 26, -1], [S.out + 20, 1], [S.out + 34, -1]]) for (let i = 0; i < 9 * Q.crowd; i++) who(on(s + i * 1.1, x * (hw(s) + 2.6 + r()), face(x)), 0.9); flashes(c, eyes);

  const light = (m) => { I.lamp(c.b.at(m)); for (const x of [-1.43, 1.43]) c.b.light(x, 7.9, 0, 2.4, 0xffc880, 1.4); c.lampList.push({ p: V.setFromMatrixPosition(m).clone().setY(m.elements[13] + 2), color: new THREE.Color(0xffc070).multiplyScalar(1.7), r: 12 }); }; // a lamp of the avenue, lit
  // ---- The town round it ------------------------------------------------------------------------------------------
  const OLD = ['palazzo', 'casa', 'palazzo', 'casa'], row = (ax, az, bx, bz, kinds = OLD) => { const l = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bz - az, -(bx - ax)); let d = 0, i = 0; while (d < l) { const w = [15.4, 9.4][i++ % 2], t = (d + w / 2) / l, m = W(lerp(ax, bx, t), lerp(az, bz, t), ry); if (free(m)) c.houses.add(kinds[i % kinds.length] === 'casa' || w < 10 ? 'casa' : 'palazzo', m, { width: w, seed: r(), xmas: false }); d += w + (i % 5 ? 0 : 5); } };
  row(2746, 792, 2905, 800); row(2905, 800, 3040, 752); row(2720, 700, 2752, 782); row(2752, 830, 3060, 790); row(3150, 380, 2700, 372); row(3118, 610, 3030, 480); row(2706, 385, 2706, 540);
  for (const sd of [-1, 1]) { for (let s = S.ramp + 20; s < S.top; s += 13) { const m = on(s, sd * (s < S.out - 20 ? 64 : 27), face(sd)); if (free(m) && Math.hypot(m.elements[12] - 3046, m.elements[14] - 598) > 34) c.houses.add(r.pick(OLD), m, { width: r.range(12, 15), seed: r(), xmas: false }); } c.street(S.top + 4, L - 1, sd, 4.6, { kinds: OLD, xmas: false, y: 0, jit: 0 }); }
  P.shops(sign); sign.done();
  // The square is not empty: the service park to the left of the start, the triumphal arch beyond the drifting car, lamps of the avenue on both sides
  { const spot = (u, l, ry = 0) => W(2735 + 0.72 * u - 0.69 * l, 615 - 0.69 * u - 0.72 * l, 0.764 + ry, TOP); let i = 0; for (const [l, us] of [[30, [-16, -6, 4, 14, 24, 34]], [55, [-2, 8, 18, 28, 38, 48, 58]]]) for (const u of us) { const m = spot(u, l); if (!free(m)) continue; pit(c, m, i++); for (let k = 0; k < 3 * Q.crowd; k++) who(spot(u + r.range(-4, 4), l - 4 - r() * 2, r.range(-3, 3)), 0.4, { kind: r.pick(['talk', 'idle', 'cup']) }); }
    for (const [u, l] of [[-10, 42], [16, 43], [42, 43], [68, 44], [30, 70], [62, 72], [-14, 22], [52, 20]]) light(spot(u, l)); }
  veil(c, [[-1, -170], [130, -75], [340, 40]], great.slice()); // the theatre is seen from far down the avenue, the rest only from near
  const arch = c.land('costantino', W(3046, 598, -PI / 2 - 0.12)); great.push(arch); for (const [x, z] of [[-9, 9], [9, 9], [-9, -9], [9, -9]]) c.lampList.push({ p: V.set(x, 1.5, z).applyMatrix4(arch.parent.matrix).clone(), color: new THREE.Color(0xffb468).multiplyScalar(1.7), r: 12 });
  for (let s = 392; s < S.ramp + 40; s += 21) for (const sd of [-1, 1]) if (sd > 0 || s < 440 || s > S.ramp - 20) light(on(s, sd * (hw(s) + (s > S.ramp ? 9 : 12))));
  apart(c, () => { const trees = grove(c), tree = (k, m, s) => free(m) && trees.add(k, m, s); for (const [x, z] of [[2768, 520], [2776, 486], [2706, 512], [2790, 440], [2990, 470], [3002, 500], [2996, 628], [3022, 574], [2905, 738], [2918, 752], [2890, 758], [2862, 742], [2742, 668], [2734, 690], [3024, 632], [2834, 596], [2830, 742]]) tree('pine', W(x, z, 0, 0.7), r.range(0.8, 1.1));
  for (let s = S.hall + 6; s < S.end + 40; s += 9) for (const sd of [-1, 1]) { const m = on(s + r.range(-3, 3), sd * r.range(14, 40)); m.elements[13] = H(m.elements[12], m.elements[14]) - 0.2; tree(r() < 0.6 ? 'pine' : 'cypress', m, r.range(0.7, 1)); } for (let s = S.top + 8; s < L; s += 14) for (const sd of [-1, 1]) tree('oleander', on(s, sd * (hw(s) + 3)), 0.62); trees.done(); }, (s) => s > -170);
  c.both('plain', S.top, L, [[0, -0.02], [0.02, 0.15], [0.3, 0.16], [5, 0.16], [5.3, -0.4]], 0x9c948a, { step: 3 }); for (let s = S.top - 50; s < L; s += 17) for (const sd of [-1, 1]) { light(on(s, sd * (hw(s) + 2.4), 0, 1)); }
  const ball = (m, p) => ({ p: new THREE.Vector3().setFromMatrixPosition(m), r: p }); c.towers = [...towers({ landmarks: great }), ball(c.mat(110, 0), 70), ball(c.mat(270, 0), 70), ball(c.mat(420, 0), 70), ball(W(RX, RZ), 30), ball(c.mat(q + 30, 0), 60)];
}
