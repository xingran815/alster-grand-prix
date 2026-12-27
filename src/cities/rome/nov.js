// November: at dusk the starlings draw their shapes over the river, and everybody walks under umbrellas. Slow and wide.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { towers } from '../../focus.js';
import { F } from '../../track.js';
import { clamp, lerp, smooth } from '../../util.js';
import { arrows, umbrellas } from './circo.js';
import { Plan, TOWN, curve, inside } from './terra.js';
import { lampioni } from './lampioni.js';
import { river } from './tiber.js';
import { foglie, platani, storni } from './storni.js';
import './vaticano.js';
import { paving } from './paving.js';
import * as I from './kit.js';

const PI = Math.PI;

export const env = { night: 0.5, top: 0x26367c, mid: 0xa8709c, hor: 0xffa860, fog: 0xb47c70, dens: 0.0016, sun: [-68, 5], sunC: 0xff9450, sunI: 1.15, hemi: 0.85, hs: 0x9494dc, hg: 0xa07060, exp: 1.05, cloud: 0.3, snow: 0, wind: 0.1, win: 1.7, bloom: 0.85 }; // the sun goes down over the river, where the straight along it leads
export const road = { snow: 0, wet: 0.8, reflect: 0.5, lines: 0, cobble: true };

export function lay(L) {
  const { T, add, pad, boxes, coins, star, sight, spot } = L;
  T.flags = F.WET; T.road(120, 0, 2, { w: 8 }); T.road(110, -58, 4); T.road(150, 0, 0); T.road(110, 66, -3); T.road(90, 0, -3); T.road(80, -30, 0); T.flags = 0;
  coins(70, -4, 4, 8); boxes(150); coins(250, 3, -5, 8, 8); star(330, -5.4); coins(420, 4, -2, 7, 8); add('camera', 300, 0); boxes(560); pad(490, 0, 5); pad(610, 0, 5); sight(170, 430); spot('starlings', 'moin', 90, 480);
}

// Heights: the river, the streets on its other side. KERB: from the road to the parapet above the water
const LEVEL = 4.4, OVER = 11, KERB = 2.6, TRAVE = 0xb8ac98, WALLS = 0xc8b49c, MOSS = 0x5c5a40;
export function build(c) {
  paving(c); I.modest(c, 'gloss', 'metal', 'walk', 'ground');
  const P = new Plan(c), r = c.r, lv = Q.level ?? 2, L = c.len, sign = I.boards(c), V = new THREE.Vector3(), beside = (s, d) => P.where(s, -c.hw(s) - KERB - d);
  // ---- The river: it comes from the left, turns along the road and runs off into the evening ---------------
  const A = [[-900, 40], [-640, 40], [-450, 40], [-300, 40], [-180, 40], [-100, 40], [-52, 43], [-26, 53], ...[84, 110, 135, 160, 185, 210, 240, 270, 300, 330, 360, 384].map((s) => beside(s, 0)), [-232, 306], [-278, 333], [-328, 355], [-380, 369], [-440, 373], [-520, 365], [-640, 335], [-900, 235]];
  const B = [[-900, 100], [-640, 102], [-450, 101], [-300, 98], [-190, 97], [-140, 97], [-116, 100], [-104, 106], [-99, 112], [-97, 117], [-97, 121], [-98, 126], [-100, 131], [-104, 136], ...[240, 270, 300, 330, 360, 384].map((s) => beside(s, 78)), [-278, 238], [-322, 262], [-368, 279], [-416, 290], [-464, 292], [-526, 285], [-640, 256], [-900, 160]];
  const lines = curve(A.map((q, i) => [...q, ...B[i]]), 8), near = lines.map((q) => [q[0], q[1], LEVEL]), far = lines.map((q) => [q[2], q[3], LEVEL]), bed = [...near, ...far.slice().reverse()], pen = far;
  river(P, near, far, { color: 0x4c4a48, foam: 0.12, speed: 1.2, wave: 0.8, reflect: 0.9 });
  c.mirrorY = c.T.p[c.s0][1]; c.mirrorBare = true; { const o = {}; c.anims.push((t, dt, s) => { if (s > -200 && s < L + 60) c.mirrorY = c.T.at(c.s0 + clamp(s + 10, 0, L - 1), o).p[1]; }); } // the mirror lies where the wet road is
  // ---- Ground ---------------------------------------------------------------------------------
  const wet = (X, f) => inside(bed, X, f), soft = (X, f) => wet(X, f) || [[9, 0], [-9, 0], [0, 9], [0, -9]].some(([x, y]) => wet(X + x, f + y)), level = (q) => (q.d < 34 ? c.mat(q.s, q.x).elements[13] : q.y), land = (X, f, q) => (inside(pen, X, f) ? OVER : lerp(6, lerp(level(q), 9, smooth((q.d - 60) / 120)), smooth(-P.over(X, f) / 70))), high = (X, f) => land(X, f, P.near(X, f));
  P.ground((X, f, q) => (soft(X, f) ? -4 : Math.abs(q.x) < q.hw + 12 ? Math.min(q.y, land(X, f, q)) - 1.2 : land(X, f, q) - 0.1), () => 0x8c8276, { st: 8 });
  c.both('plain', 0, L, [[0, -0.02], [0.02, 0.15], [0.32, 0.16]], TRAVE, { step: 3 });
  P.band('walk', 0, L, (s, h, y, g) => [0.32, 4, 9, 15].map((d) => [h + d, g(h + d) + 0.17]), 0x8e8478, 1, 5);
  const quay = [66, 392], left = (s) => (s > quay[0] && s < quay[1] ? KERB : 15); P.band('walk', 0, L, (s, h, y, g) => [1, 0.6, 0.3, 0].map((k) => { const x = -h - lerp(0.32, left(s), k); return [x, g(x) + 0.17]; }), 0x8e8478, 1, 4);
  // Walls down to the water, a parapet of travertine; where the view is best an iron railing
  const norm = (l, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }, off = (l, i, d) => { const n = norm(l, i); return [l[i][0] + n[0] * d, l[i][1] + n[1] * d]; }; // d > 0: to the left of the way of the water
  const topA = near.map(([X, f]) => high(X, f) + 0.15), at = near.map(([X, f]) => P.near(X, f).s), first = near.findIndex((q) => q[0] > -30), last = near.findLastIndex((q) => q[0] > -195), open = (i) => at[i] > 262 && at[i] < 398 && near[i][0] > -300;
  P.sheet('stone', near.map((q, i) => [[...off(near, i, 0), topA[i] + (open(i) ? 0.1 : 0.75)], [...off(near, i, 0.06), LEVEL - 2]].reverse()), WALLS); P.sheet('stone', near.map((q, i) => [[...off(near, i, 0.08), LEVEL - 2], [...off(near, i, 0.08), LEVEL + 1.1]]), MOSS); P.sheet('stone', far.map((q, i) => [[...off(far, i, 0), OVER + 0.8], [...off(far, i, -0.02), LEVEL - 2]]), WALLS); P.sheet('stone', far.map((q, i) => [[...off(far, i, -0.05), LEVEL + 1.1], [...off(far, i, -0.05), LEVEL - 2]]), MOSS);
  P.sheet('plain', far.map((q, i) => [[...off(far, i, 0.5), OVER], [...off(far, i, 0.5), OVER + 0.95], [...off(far, i, -0.12), OVER + 0.95], [...off(far, i, -0.12), OVER + 0.7]]), TRAVE);
  P.sheet('walk', far.map((q, i) => [16, 8, 0.4].map((d) => [...off(far, i, d), OVER + 0.05])), 0x8e8478); for (const part of [near.slice(0, first + 1), near.slice(last)]) P.sheet('walk', part.map((q) => { const i = near.indexOf(q), w = clamp(P.near(q[0], q[1]).d - 10, 0.5, 16); return [0.4 / 16, 0.5, 1].map((k) => { const [X, f] = off(near, i, -k * w); return [X, f, high(X, f) + 0.05]; }); }), 0x8e8478);
  { let run = []; const flush = () => { if (run.length > 1) P.sheet('plain', run, TRAVE); run = []; }; near.forEach((q, i) => { if (open(i)) return flush(); const y = topA[i]; run.push([[...off(near, i, 0.12), y + 0.7], [...off(near, i, 0.12), y + 0.9], [...off(near, i, -0.5), y + 0.9], [...off(near, i, -0.5), y - 0.2]]); }); flush(); }
  near.forEach((q, i) => { if (!open(i) || !near[i + 1]) return; const a = off(near, i, -0.2), b = off(near, i + 1, -0.2), bt = P.on(0, 0), to = (t, h) => [lerp(a[0], b[0], t), lerp(topA[i], topA[i + 1], t) + h, -lerp(a[1], b[1], t)]; for (const h of [0.14, 0.92]) I.stick(bt, 'metal', to(0, h), to(1, h), 0.032, 0x26302c, 0.032, 5); for (let k = 0; k < 24; k++) I.stick(bt, 'metal', to(k / 24, 0.12), to(k / 24, 0.92), 0.012, 0x26302c, 0.012, 3); I.stick(bt, 'plain', to(0, 0), to(0, 1.05), 0.16, TRAVE, 0.13, 8); });
  // ---- Bridge, houses, trees -------------------------------------------------------------------
  const cross = (X0, f0, X1, f1) => P.at((X0 + X1) / 2, (f0 + f1) / 2, 11.9, Math.atan2(-(f1 - f0), -(X1 - X0)) + PI), ponte = c.land('sisto', cross(-278, 333, -322, 262));
  const dome = (X, f, k, ry, name = 'chiesa') => c.land(name, P.at(X, f, high(X, f) - 0.2, ry), k), pietro = dome(-560, 372, 0.62, 1.28, 'sanpietro'), great = [ponte, pietro, dome(-205, 176, 1.05, 0.6), dome(-420, 222, 1.35, 0.9), dome(-452, 430, 1.1, 1), dome(-128, 420, 1, 0.4), dome(-330, 460, 0.9, 0.8)];
  c.unmirrored.push(...great.slice(3).map((g) => g.parent)); c.towers = towers({ landmarks: great.slice(0, 5) }); // sharp from afar
  const free = (X, f, d) => great.every((g) => { const e = g.parent.matrix.elements; V.set(e[12], 0, e[14]).applyMatrix4(P.inv); return Math.hypot(V.x - X, -V.z - f) > (g === pietro ? 62 : d); }), row = (X0, f0, X1, f1, gap = 0.14) => { const n = Math.max(1, Math.round(Math.hypot(X1 - X0, f1 - f0) / 34)); for (let i = 0; i < n; i++) { const a = [lerp(X0, X1, i / n), lerp(f0, f1, i / n)], b = [lerp(X0, X1, (i + 1) / n), lerp(f0, f1, (i + 1) / n)]; if (free((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 26)) P.row(...a, ...b, TOWN, high, gap); } };
  const along = (a, b, x) => { for (let s = a; s < b; s += 32) { const e = Math.min(b, s + 32), p = P.where(s, x), q = P.where(e, x); if (x > 0) row(...p, ...q); else row(...q, ...p); } };
  c.street(3, 122, 1, 6.4, { kinds: TOWN, xmas: false }); c.street(128, L - 5, 1, 6.4, { kinds: TOWN, xmas: false }); c.street(458, L - 5, -1, 6.4, { kinds: TOWN, xmas: false });
  for (const x of [46, 80, 118]) along(6, L - 8, x); for (const x of [-46, -80]) along(500, L - 10, x);
  for (const d of [26, 58, 92]) for (let i = 0; i + 4 < far.length; i += 4) { const a = off(far, i, d), b = off(far, i + 4, d); if (inside(pen, ...a) && inside(pen, ...b)) row(...b, ...a); } row(-420, 14, -40, 14); { const k = near.findIndex((q) => q[0] < -292 && q[1] > 200); for (const d of [24, 58, 92]) for (let i = k; i + 4 < near.length; i += 4) row(...off(near, i, -d), ...off(near, i + 4, -d)); }
  P.shops(sign, 20); sign.done();
  // Plane trees on both banks lean over the water; along the straight they leave the sky free
  const trees = [], tree = (m, k, lean, turn = r() * 6) => trees.push([m.clone().multiply(new THREE.Matrix4().makeRotationZ(lean)).multiply(new THREE.Matrix4().makeRotationY(turn)), k]);
  for (let s = 10; s < L - 4; s += 15) { if (s > 72 && s < 236) tree(c.mat(s, -c.hw(s) - 1.7, 0.1), r.range(0.95, 1.15), r.range(0.06, 0.14)); if (s < 60 || s > 486) tree(c.mat(s, -c.hw(s) - 3.2, 0.1), r.range(0.8, 0.98), 0); tree(c.mat(s + 6, c.hw(s) + 3.1, 0.1), r.range(0.78, 0.95), -0.03); }
  far.forEach((q, i) => { if (i % (lv ? 2 : 4)) return; const [X, f] = off(far, i, 4), n = norm(far, i); if (inside(pen, X, f)) tree(P.at(X, f, OVER, Math.atan2(n[1], n[0])), r.range(0.9, 1.15), 0.1); }); near.forEach((q, i) => { if (i % 2 || (q[0] > -245 && q[0] < -160) || (q[1] > 60 && q[0] > -200)) return; const [X, f] = off(near, i, -4), n = norm(near, i); tree(P.at(X, f, high(X, f), Math.atan2(n[1], n[0])), r.range(0.9, 1.1), -0.1); });
  platani(c, trees); foglie(c, 0, L, lv > 1 ? 5200 : lv ? 3600 : 1300);
  // Lamps that have just come on
  const lamps = [], lamp = (m) => lamps.push(m);
  for (let s = 16; s < L; s += 30) { lamp(c.mat(s, -c.hw(s) - 1.5, 0.15).clone()); lamp(c.mat(s + 13, c.hw(s) + 1.5, 0.15).clone()); } far.forEach((q, i) => { if (i % 4 === 1 && inside(pen, ...off(far, i, 2))) lamp(P.at(...off(far, i, 2), OVER, Math.atan2(norm(far, i)[1], norm(far, i)[0]))); }); lampioni(c, lamps, { k: 0.9, r: 11 });
  arrows(c, 128, 222, 1, 1.2, -1, 9); arrows(c, 396, 470, -1, 1.2, 1, 9);
  // ---- Everybody under umbrellas, though it does not rain ----------------------------------------------
  const COAT = [0x2a3448, 0x5a2a30, 0x3a4a3c, 0x8a6a42, 0x222428, 0xa8782a, 0x2a5a78, 0x9a4a30], held = [], man = (m, o, dry = 0.12) => { const k = r.range(0.92, 1.08), q = m.clone().scale(V.set(k, k, k)); if (r() > dry) { held.push(q); o = { calm: 'mug', loud: 'mug' }; } c.crowd.add(q, r.pick(COAT), r.pick([0x2a2c30, 0xb8322a, 0xe0d8c8, 0x3a5a7a]), 0, -1, o); };
  for (let s = 5; s < L - 4; s += r.range(1.6, 5.5) / Q.crowd) { const go = r() < 0.5 ? 0 : PI, n = r() < 0.3 ? 2 : 1; for (let k = 0; k < n; k++) man(c.mat(s, c.hw(s) + 1.7 + r() * 3.4, 0.17, go + r.range(-0.3, 0.3)), { kind: 'idle' }); } for (let s = 5; s < L - 4; s += r.range(2, 7) / Q.crowd) { const w = s > quay[0] && s < quay[1]; man(c.mat(s, -c.hw(s) - (w ? 1.9 : 1.6 + r() * 3.6), 0.17, (w && r() < 0.6 ? -PI / 2 : r() < 0.5 ? 0 : PI) + r.range(-0.3, 0.3)), { kind: 'idle' }); }
  umbrellas(c, held, [0x26282e, 0xc0302a, 0x2a5a9a, 0xe0b030, 0x2a7a5a, 0x8a3a6a, 0xe8e4dc, 0x3a3e48, 0xd86a2a]);
  // ---- The starlings: one flock over the first bend, the great one over the bridge, one over the roofs at the end, a few birds that go to bed in the trees
  const sky = (X, f, y) => { const e = P.at(X, f, y).elements; return [e[12], e[13], e[14]]; };
  storni(c, [[...sky(-60, 330, 88), 90, 14000, 0.07], [...sky(-292, 300, 88), 135, 42000, 0.05], [...sky(-400, 470, 96), 70, 8000, 0.08], [...sky(-270, 660, 92), 95, 14000, 0.07], [...sky(-40, 170, 26), 26, 260, 0.9], [...sky(-232, 420, 26), 24, 260, 0.9]], env.fog);
}
