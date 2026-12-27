// August: a warm night, and white flakes fall on the square before Santa Maria Maggiore. The quiet part of the summer.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { house } from '../../buildings.js';
import { towers } from '../../focus.js';
import { SUM, fountainAt } from '../../kit.js';
import { TAU, smooth } from '../../util.js';
import { summer } from './troop.js';
import { flashes } from './notte.js';
import { carpet, petals, soffio, tavolino } from './esquilino.js';
import { grove } from './land.js';
import { lampioni } from './lampioni.js';
import { Plan, TOWN } from './terra.js';
import { paving } from './paving.js';
import * as I from './kit.js';

const PI = Math.PI, HAT = [0xf0e0b0, 0xffffff, 0xd8432e, 0x2a5a9a];

export const env = { night: 0.9, top: 0x0a1438, mid: 0x2a2f6c, hor: 0xa8607c, fog: 0x4c3c60, dens: 0.0016, sun: [-100, 40], sunC: 0xa8b0f4, sunI: 0.6, hemi: 0.62, hs: 0x7480dc, hg: 0xa07850, exp: 1.1, cloud: 0.15, stars: 0.8, snow: 0, wind: 0.05, win: 1.7, bloom: 1.0 };
export const road = { snow: 0, wet: 0.2, cobble: true, reflect: 0.2 };

export const traits = { dry: true, dusty: true, look: 'race' };

export function lay(L) {
  const { T, add, pad, boxes, coins, star, sight, mark, here } = L;
  T.road(120, 0, 5, { w: 8 }); T.road(90, -46, 4); T.road(60, 0, 1); mark('neve', here()); T.road(150, 0, 0, { w: 9.5 }); T.road(100, 58, 0, { w: 8 }); T.road(110, 0, -4);
  const q = T.marks.neve - L.base; coins(60, -4, 4, 7); coins(170, 3, -3, 6); star(q + 76, -5); coins(q + 90, -4, 5, 7, 8); boxes(q + 190); pad(q + 215, 0, 5); coins(q + 270, 3, -3, 6); sight(q - 90, q + 130, -1);
  for (const side of [-1, 1]) add('five', q + 30, 0, { l: 46, side, off: 0.7 }); add('cue', q + 10, 0, { what: 'cheerwave', strength: 0.7 });
}

export function build(c) {
  paving(c);
  const L = c.len, r = c.r, lv = Q.level ?? 2, q = c.mark('neve'), P = new Plan(c), sign = I.boards(c), V = new THREE.Vector3(), hw = (s) => c.hw(s), A = q - 8, B = q + 168; // A..B: the square
  summer(c); const [X0, F0] = P.where(q, 0), [X1, F1] = P.where(q + 100, 0), U = [(X1 - X0) / 100, (F1 - F0) / 100], sq = (t, x) => [X0 + U[0] * t + U[1] * x, F0 + U[1] * t - U[0] * x], turn = Math.atan2(-U[0], U[1]), Y = c.mat(q + 100, 0).elements[13]; // t metres across the square from its near edge, x to the right
  const put = (t, x, y = 0, ry = 0) => P.at(...sq(t, x), Y + y, turn + ry), VASCA = [184, -18];

  // ---- Ground: old paving of the streets, the square a little higher than the road ----------------------------
  P.ground((X, f, e) => (e.d < 26 ? c.mat(e.s, e.x).elements[13] : e.y) - 0.55 + 0.68 * smooth((e.d - 26) / 8), () => 0xc8bcae, { mat: 'walk', far: 420, fine: 90 });
  const WALK = [[0, -0.02], [0.02, 0.15], [0.3, 0.16], [5, 0.16], [5.3, -0.4]]; c.both('plain', 0, A, WALK, 0x9c948a, { step: 3 }); c.both('plain', A, B + 30, [[0, -0.02], [0.02, 0.15], [0.5, 0.16]], 0xd8ccb8, { step: 3 }); c.both('walk', A, B + 30, [[0.5, 0.16], [6, 0.16], [12, 0.15], [20, 0.14], [27, 0.12], [30, -0.3]], 0xd8ccbc, { step: 3 }); c.both('plain', B + 30, L, WALK, 0x9c948a, { step: 3 });
  for (const x of [-9.5, 9.5, -20, 20]) for (const [a, b] of [[A + 4, q + 146]]) c.strip('plain', a, b, Math.sign(x), [[Math.abs(x) - 0.35, 0.175], [Math.abs(x) + 0.35, 0.175]], 0xe4d8c4, { step: 4 }); // pale bands in the paving

  // ---- The basilica, the column, the fountain -----------------------------------------------------------------
  const great = [c.land('maggiore', put(236, -18, -0.1)), c.land('mariana', put(203, -18, 0, 0.2)), c.land('vasca', put(...VASCA))]; { const m = put(...VASCA, 1.1); c.b.at(m).cyl('gloss', 0, 0, 0, 5, 5, 0.03, 0x2a5a68, 32); c.b.cyl('gloss', 0, 1.9, 0, 2.1, 2.1, 0.03, 0x4a8290, 20); c.b.light(0, 0.6, 0, 7, 0xffd8a0, 1); fountainAt(c, put(...VASCA, 3.6), 2.6, 150); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, w = m.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * 4.6, 0.1, Math.cos(a) * 4.6)); fountainAt(c, w, 1.1, 30, -1.6); } c.lampList.push({ p: V.setFromMatrixPosition(m).clone().setY(Y + 2), color: new THREE.Color(0xffd090).multiplyScalar(1.6), r: 14 }); }
  for (const x of [-34, -23, -12, 0, 12, 23, 34]) { const m = put(219, x - 18, 0.1, PI); c.b.at(m).box('plain', 0, 0, 0, 0.9, 0.3, 0.5, 0x34363a); c.b.light(0, 0.4, -0.1, 1.4, 0xffc070, 1.2); c.lampList.push({ p: V.setFromMatrixPosition(put(227, x - 18)).clone().setY(Y + 1.5), color: new THREE.Color(0xffb468).multiplyScalar(0.9), r: 12 }); }

  for (const t of [20, 60, 100, 140, 180]) for (const x of [-22, 22]) c.lampList.push({ p: V.setFromMatrixPosition(put(t, x)).clone().setY(Y + 5), color: new THREE.Color(0xe8b888).multiplyScalar(0.42), r: 26 }); // the whole square lies in soft light
  for (let s = B - 26; s < B + 96; s += 3.2) c.at(s, -(hw(s) + 0.75), 0.14).cyl('plain', 0, 0, 0, 0.2, 0.16, 0.8, 0xe8dcc8, 10); // bollards show the way round the bend

  // ---- Houses ---------------------------------------------------------------------------------------------------
  const o = { kinds: ['palazzo', 'casa', 'palazzo', 'casa'], xmas: false, jit: 0 }; for (const sd of [-1, 1]) { c.street(1, A - 14, sd, 4.6, o); c.street(20, A - 40, sd, 34, { ...o, gap: 2 }); c.street(sd < 0 ? B + 112 : B + 62, L - 1, sd, 4.6, o); }
  const row = (a, b, open = '') => { const l = c.houses.list, n = l.length; P.row(...a, ...b, TOWN, Y, 0); const ends = [[l[n], 1, 'a'], [l.at(-1), -1, 'b']]; for (const [h, sg, k] of ends) if (h && open.includes(k)) { const w = V.setFromMatrixColumn(h.m, 0).length() * house(h.kind).width; c.houses.add(h.kind, new THREE.Matrix4().copyPosition(h.m).multiply(new THREE.Matrix4().extractRotation(h.m)).multiply(new THREE.Matrix4().makeRotationY(sg * PI / 2).setPosition(sg * (w / 2 - 0.45), 0, 0)).scale(new THREE.Vector3(1, 1, 0.12)), { width: 12, seed: r(), xmas: false }); } }; // a and b: ends that stand open get a front of their own
  row(sq(222, -66), sq(186, -40), 'a'); row(sq(184, -37), sq(-16, -37)); row(sq(-4, 38), sq(104, 38)); row(sq(-14, -38), sq(-14, -15), 'b'); row(sq(-14, 15), sq(-14, 40), 'a'); row(sq(104, 38), sq(130, 64)); { const [a, b] = [B + 22, B + 62].map((s) => P.where(s, hw(s) + 13)); row(a, b, 'a'); } // round the square
  row(sq(176, -64), sq(-30, -66)); row(sq(-10, 68), sq(96, 70));  for (const sd of [-1, 1]) c.street(sd < 0 ? B + 130 : B + 40, L - 20, sd, 36, { ...o, gap: 2 });
  c.land('barocca', put(70, 104, 2, -PI / 2), 0.9); c.land('chiesa', put(96, -112, 1, PI / 2)); P.shops(sign, 14); sign.done();

  // ---- Lamps, trees, cafés ----------------------------------------------------------------------------------------
  { const l = []; for (let s = 9, i = 0; s < L - 4; s += 17, i++) for (const sd of [-1, 1]) if (s < A || s > B + 20) l.push(c.mat(s, sd * (hw(s) + 2.4), 0.14).clone()); else if (i % 2) l.push(c.mat(s, sd * (hw(s) + 11.5), 0.14).clone()); lampioni(c, l, { k: 0.95 }); }
  const trees = grove(c); for (let s = 17; s < L; s += 17) for (const sd of [-1, 1]) if (s < A - 6 || s > B + 30) trees.add('oleander', c.mat(s, sd * (hw(s) + 2.5), 0.1).clone(), 0.62); for (const [t, x] of [[14, -27], [36, -28], [58, -27], [80, -28], [102, -27], [124, -28], [18, 27], [44, 28], [70, 27]]) trees.add('pine', put(t, x), r.range(0.62, 0.74)); for (const [t, x] of [[196, -58], [204, -66], [276, 60], [300, 52]]) trees.add('pine', put(t, x), 1); trees.done();
  for (const [t0, x, n] of [[24, -31.5, 7], [86, -31.5, 7], [30, 32, 9]]) for (let i = 0; i < n; i++) for (const k of [0, 1]) { const m = put(t0 + i * 3.1, x - Math.sign(x) * k * 3, 0.13, r.range(-0.3, 0.3)); tavolino(c.b.at(m), [0x8a3a2a, 0x2f5a48][i % 2], (i + k) % 2); for (const s of [-1, 1]) if (r() < 0.75) c.crowd.add(m.clone().multiply(new THREE.Matrix4().makeRotationY(-s * PI / 2).setPosition(s * 0.78, 0, 0)), r.pick(SUM), r.pick(HAT), 0, -1, { calm: 'sit', loud: 'sit' }); }
  const cart = (s, x, col, ry) => { const m = c.mat(s, x, 0.16, ry).clone(); I.gelato(c.b.at(m), col); c.b.light(0, 2, 0.5, 2.6, 0xffd8a0, 1.3); c.glow(s, x, 2, 0xffd0a0, 1.6, 7); for (let i = 0; i < 5; i++) c.crowd.add(m.clone().multiply(new THREE.Matrix4().makeRotationY(PI + r.range(-0.5, 0.5)).setPosition(-1.6 + i * 0.8, 0, 2 + r() * 0.8)).scale(V.setScalar(i % 2 ? 0.68 : 1)), r.pick(SUM), r.pick(HAT), 0, -1, { kind: i % 2 ? 'idle' : 'talk' }); }; cart(q + 14, hw(q) + 7.5, 0x8ccab8, -PI / 2); cart(q + 112, -(hw(q) + 8.5), 0xf0a8b8, PI / 2); cart(96, hw(96) + 3.9, 0xf4d078, -PI / 2); I.nasone(c.at(q + 4, -(hw(q) + 3.2), 0.16, PI / 2)); I.nasone(c.at(150, hw(150) + 1.9, 0.16, -PI / 2));

  // ---- Petals, and those who catch them -------------------------------------------------------------------------
  const flakes = [petals(c, put(78, 0, 0.1), [34, 24, 88], [1000, 4000, 8000][lv]), petals(c, put(200, -6, 0.1), [36, 27, 40], [300, 1200, 2400][lv])]; c.anims.push((t, dt, s) => { for (const m of flakes) m.visible = s > A - 260 && s < B + 130; });
  carpet(c, [...Array.from({ length: 26 }, (_, i) => [c.mat(q + i * 6, (i % 2 ? 1 : -1) * (hw(q + i * 6) + 0.3), 0.15).clone(), 2.2, lv ? 120 : 40]), ...Array.from({ length: 34 }, (_, i) => { const t = r.range(0, 160), x = i % 3 ? (i % 2 ? 1 : -1) * r.range(17, 30) : 0; return [put(t, x, x ? 0.15 : 0.02), x ? 7 : 9, lv ? 90 : 30]; })]); for (const [t, x] of [[8, -13], [8, 13], [96, -14.5], [96, 14.5]]) soffio(c.b.at(put(t, x, 0.14, x > 0 ? -PI / 2 : PI / 2)));
  const eyes = [], join = (s, x, ry, kid, p = {}) => { const m = c.mat(s, x, 0.15, ry).clone(), k = kid ? r.range(0.55, 0.72) : r.range(0.9, 1.08); if (!kid && r() < 0.16) eyes.push(new THREE.Vector3(0, 1.8, 0.25).applyMatrix4(m)); c.crowd.add(m.scale(V.set(k, k, k)), r.pick(SUM), r.pick(HAT), kid ? 0.9 : 0.5, -1, p); };
  const UPS = [{ calm: 'lift', loud: 'lift' }, { calm: 'lift', loud: 'jump' }, { calm: 'wave', loud: 'cheer' }, { calm: 'dance', loud: 'dance2' }, { calm: 'talk', loud: 'clap' }, { calm: 'idle', loud: 'cheer' }, { calm: 'sign', loud: 'sign' }];
  for (let i = 0, n = Math.round(620 * Q.crowd); i < n; i++) { const s = A + 4 + (B - A - 6) * (i + r()) / n, sd = i % 2 ? 1 : -1, near = r() < 0.45, x = hw(s) + (near ? r.range(0.9, 2.6) : r.range(3, 25)), kid = r() < 0.28; if (!near && Math.abs(x - hw(s) - 11.5) < 1.2) continue; join(s, sd * x, near && r() < 0.8 ? -sd * PI / 2 + r.range(-0.6, 0.6) : r() * TAU, kid, UPS[kid ? r.int(0, 3) : r.int(0, UPS.length - 1)]); }
  for (const sd of [-1, 1]) for (const [a, b, n] of [[6, A - 6, 60], [B + 34, L - 4, 34]]) for (let i = 0; i < n * Q.crowd; i++) { const s = r.range(a, b), go = r() < 0.6; c.crowd.add(c.mat(s, sd * (hw(s) + (go ? r.range(3.2, 4.2) : r.range(1, 1.8))), 0.16, go ? (r() < 0.5 ? 0 : PI) : -sd * PI / 2 + r.range(-0.5, 0.5)).clone(), r.pick(SUM), r.pick(HAT), go ? 0 : 0.5, -1, go ? { kind: 'walk', travel: 12 } : {}); } flashes(c, eyes);
  c.star(q + 80, 0, 0, 60); c.towers = [...towers({ landmarks: great }), { p: new THREE.Vector3().setFromMatrixPosition(put(90, 0)), r: 80 }];
}
