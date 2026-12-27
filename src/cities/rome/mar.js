// March: the marathon. The runners have a road of their own beside the lane, past the theatre of Marcellus and under the Capitol.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { towers } from '../../focus.js';
import { clear } from '../../show.js';
import { clamp, lerp, smooth } from '../../util.js';
import { grove, lane } from './land.js';
import { Plan, TOWN } from './terra.js';
import { FOOT, HEAD, RISE } from './capitol.js';
import { Runners, arch, band, bunch, cups, water } from './maratona.js';
import { paving } from './paving.js';
import * as I from './kit.js';

const PI = Math.PI, DUSTY = new THREE.Color(1.42, 1.34, 1.24), WAY = 7, STONE = 0xc8bca6; // WAY: width of the runners' way

export const env = { top: 0x2a66bc, mid: 0x86b4e4, hor: 0xf6e6cc, fog: 0xdcdcd8, dens: 0.0011, sun: [70, 27], sunC: 0xffe6bc, sunI: 5.4, hemi: 0.85, hs: 0xc6d2e6, hg: 0xb8a88c, exp: 0.98, cloud: 0.35, snow: 0, wind: 0.15, win: 0.2, bloom: 0.4 };
export const road = { snow: 0, wet: 0, lines: 0, tint: DUSTY };
export const traits = { dry: true, dusty: true, look: 'race' };

export function lay(L) {
  const { T, add, pad, boxes, coins, mover, star, sight, spot } = L;
  T.road(100, 0, 0, { w: 8.5 }); T.road(100, -48, 0); T.road(80, 30, 2); T.road(120, 0, 0); T.road(100, 62, 0); T.road(70, 0, -2); T.road(90, -36, 0); T.road(110, 0, 0);
  for (let i = 0; i < 6; i++) mover(60 + i * 90, 10.6, 5.2, 'runner', { r: 0.7, len: 0.8 });
  boxes(120); coins(210, -4, 4, 8); star(372, -6.6); boxes(470); coins(560, 3, -3, 7); pad(150, 0, 5); pad(530, 0, 5); pad(690, 0, 5); sight(230, 420, -1); spot('lupa', 'moin', 300, 190);
  for (const s of [330, 338, 346, 620, 628, 636]) add('cup', s, T.hw[L.base + s] + 0.6, { side: 1, kind: 'water' }); add('five', 440, 0, { l: 56, side: -1, off: 0.78, look: 'race' }); add('cue', 60, 0, { what: 'cheerwave', strength: 0.7, bells: 1 }); add('cue', 420, 0, { what: 'cheerwave', strength: 0.6, bells: 1 });
}

const TABLES = [[325, 351], [615, 641]]; // where the drinks stand
export function build(c) {
  paving(c);
  const P = new Plan(c), r = c.r, lv = Q.level ?? 2, L = c.len, sign = I.boards(c), V = new THREE.Vector3(), END = L - 46, at = (m, x, y, z, ry = 0) => m.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)), face = (s, x, y = 0.17) => c.mat(s, x, y, x > 0 ? -PI / 2 : PI / 2).clone();
  // ---- The Capitol lies ahead of the straight, on its hill --------------------------------
  const CX = -164, CF = 499, TURN = 0.314, CY = 2.8, SN = Math.sin(TURN), CS = Math.cos(TURN), cap = (x, z) => [CX + x * CS + z * SN, CF + x * SN - z * CS], loc = (X, f) => [(X - CX) * CS + (f - CF) * SN, (X - CX) * SN - (f - CF) * CS];
  const hill = (X, f) => { const [x, z] = loc(X, f), back = smooth((z + 190) / 90); return Math.max(RISE * clamp((FOOT - z) / (FOOT - HEAD), 0, 1) * smooth((50 - Math.abs(x)) / 18), 20 * clamp((58 - z) / 38, 0, 1) * smooth((24 - Math.abs(x + 38)) / 11)) * back; };
  const H = (X, f, q) => (q.d < q.hw + 19 ? c.mat(q.s, q.x).elements[13] - (q.d < q.hw + 9 ? 1.2 : 0.4) : q.y - 0.12) + hill(X, f) - 0.75 * smooth(hill(X, f)); P.ground(H, (X, f) => (hill(X, f) > 0.6 ? 0x8a9a5a : 0xd4a898), { st: 7 }); const high = (X, f) => H(X, f, P.near(X, f));
  // ---- Street: the runners' way on the right, pavements, kerbs ------------------------------
  lane(c, 0, L, (s) => c.hw(s), (s) => c.hw(s) + WAY, { tint: DUSTY }); I.cover(c, 0, L, (s) => -c.hw(s), (s) => c.hw(s) + WAY, I.dust(0), 28); c.strip('gloss', 8, L - 20, 1, [[4.1, 0.03], [4.22, 0.03]], 0x2a7ad8, { step: 3 }); // the blue line that every marathon paints
  const walk = (a, b, sd, off, w) => { c.strip('plain', a, b, sd, [[off, -0.02], [off + 0.02, 0.15], [off + 0.32, 0.16]], STONE, { step: 3 }); c.strip('walk', a, b, sd, [[off + 0.32, 0.16], [off + 4, 0.17], [off + w, 0.17], [off + w + 0.1, -0.4]], 0xe4d8c4, { step: 4 }); }; walk(0, L, 1, WAY, 7); walk(0, 252, -1, 0.1, 9); walk(252, 400, -1, 0.1, 14); walk(400, 540, -1, 0.1, 9); walk(540, L, -1, 0.1, 9);
  c.fence(4, L - 8, -1); /* beside the runners only low blocks: one sees them down to their knees */ for (let s = 4; s < L - 8; s += 2.5) { if (!TABLES.some(([a, b]) => s > a - 1 && s < b)) c.at(s, c.hw(s) + 0.42, 0.02, PI / 2).box('plain', 0, 0, 0, 2.42, 0.36, 0.3, Math.round(s / 2.5) % 2 ? 0xf4f2ec : 0x2a7ad8); if (s > 24 && s < END) c.put('barrier', s, c.hw(s) + WAY + 0.45, 0.16); }
  // ---- Monuments ----------------------------------------------------------------------------
  const great = [c.land('cosmedin', c.mat(44, c.hw(44) + WAY + 10.5, 0.1, -PI / 2 + 0.16)), c.land('giano', c.mat(78, -36, 0, 0.35)), c.land('sosiano', c.mat(258, -25, 0, PI / 2 - 0.12)), c.land('marcello', c.mat(334, -c.hw(334) - 14, 0, PI / 2)), c.land('campidoglio', P.at(CX, CF, CY, TURN)), c.land('aracoeli', P.at(...cap(-37, 58), CY, TURN)), c.land('barocca', c.mat(607, c.hw(607) + WAY + 13, 0, -PI / 2 + 0.42))]; great.push(c.land('barocca', c.mat(690, -c.hw(690) - 10, 0, PI / 2 - 0.1), 0.86)); const fronts = great.slice(-2), eye = new THREE.Vector3(); c.fields.push({ lod: (cam) => { for (const g of fronts) g.visible = eye.setFromMatrixPosition(g.matrixWorld).distanceTo(cam.position) < 440; } }); // behind the bends nobody sees them
  c.towers = [...towers({ landmarks: great.slice(0, 7) }), ...[[30, 0, 70], [160, 0, 70], [330, 0, 70], [470, 0, 70], [600, 0, 80], [730, 0, 70]].map(([s, x, q]) => ({ p: new THREE.Vector3().setFromMatrixPosition(c.mat(s, x)), r: q }))];
  // ---- Houses ----------------------------------------------------------------------------------
  const street = (a, b, sd, off) => c.street(a, b, sd, off, { kinds: TOWN, xmas: false }), along = (a, b, x, n) => { for (let i = 0; i < n; i++) { const p = P.where(lerp(a, b, i / n), x), q = P.where(lerp(a, b, (i + 1) / n), x); if (x > 0) P.row(...p, ...q, TOWN, high); else P.row(...q, ...p, TOWN, high); } };
  street(66, 580, 1, WAY + 6.4); street(632, L - 74, 1, WAY + 6.4); street(112, 238, -1, 7.4); street(552, 674, -1, 7.4); along(2, 84, 84, 2); along(70, 400, 52, 5); along(80, 330, 84, 4); along(580, L - 40, 56, 2); along(500, 640, 84, 2); along(110, 244, -44, 2); along(10, 240, -78, 3); along(560, L - 40, -46, 3); along(560, L - 20, -80, 2); along(260, 380, -118, 2); P.row(-222, 452, -196, 340, TOWN, high); P.row(-262, 470, -236, 330, TOWN, high); P.shops(sign); sign.done();
  // ---- Trees -----------------------------------------------------------------------------------
  const G = grove(c), tree = (kind, X, f, k) => { const q = P.near(X, f); if (q.d > q.hw + WAY + 8 && P.over(X, f) < -5) G.add(kind, P.at(X, f, high(X, f) - 0.1, r() * 6), k); };
  for (const [x, z] of [[-16, 46], [-15, 34], [15, 48], [17, 36], [24, 28], [30, 44], [-54, 30], [-58, 8], [-60, -20], [36, 6], [40, -18], [34, -44], [12, -62], [-18, -66], [44, -60], [-52, 48]]) tree('pine', ...cap(x, z), r.range(0.72, 1)); for (const [x, z] of [[-11, 40], [11, 40], [-11, 26], [11, 26], [28, 14], [-26, 58], [-50, 60]]) tree('cypress', ...cap(x, z), r.range(0.6, 0.85)); for (let i = 0; i < 26; i++) tree('oleander', ...cap(r.pick([-1, 1]) * r.range(8, 34), r.range(20, 58)), r.range(0.7, 1.1));
  for (const [s, x] of [[14, -30], [26, -44], [52, -28], [60, -52], [100, -34], [8, -56], [244, -34], [248, -48], [270, -44]]) tree('pine', ...P.where(s, x), r.range(0.85, 1.08)); for (let s = L - 70; s < L - 6; s += 9) for (const x of [-22, -34, 38, 52]) tree(r() < 0.6 ? 'pine' : 'cypress', ...P.where(s, x + r.range(-4, 4)), r.range(0.8, 1.1)); for (let s = 110; s < 236; s += 14) G.add('oleander', c.mat(s, -c.hw(s) - 6.2, 0.1), 0.55); for (let s = 24; s < 100; s += 8) G.add('oleander', c.mat(s, -c.hw(s) - 11 - r() * 2, 0), r.range(0.6, 0.9)); G.done();
  for (const sd of [-1, 1]) c.strip('stone', L - 66, L, sd, [[(sd > 0 ? WAY + 7.2 : 9.2), 0], [(sd > 0 ? WAY + 7.2 : 9.2), 2.5], [(sd > 0 ? WAY + 7.8 : 9.8), 2.6], [(sd > 0 ? WAY + 7.8 : 9.8), -0.5]], 0xd8b894, { step: 4 }); // garden walls lead out of the town
  // ---- The race ----------------------------------------------------------------------------------
  // The runners turn in from a street on the right and leave by another
  const way = (p) => { const [q, s] = p < 24 ? [(24 - p) / 54, 24 - (24 - p) * 0.32] : p > END ? [(p - END) / 54, END + (p - END) * 0.32] : [0, p]; return c.mat(s, c.hw(s) + 4.2 + 46 * q * q, 0.02).elements; }; new Runners(c, (p) => { const e = [...way(p + 0.5)], a = [...way(p - 0.5)]; return [(e[12] + a[12]) / 2, (e[13] + a[13]) / 2, (e[14] + a[14]) / 2, Math.atan2(e[12] - a[12], e[14] - a[14])]; }, -30, END + 54, -2.3, 2.1, [230, 700, 1000][lv]);
  for (const [a, b] of TABLES) { water(c, face((a + b) / 2, c.hw(a) + 1.15, 0), 9); cups(c, a - 22, b + 44, c.hw(a) + 1.4, c.hw(a) + WAY - 0.3, lv ? 230 : 90); water(c, face(a - 18, c.hw(a) + WAY + 1.3), 4); }
  const COL = [0xe03a30, 0xf4c430, 0x2a86d0, 0x2aa05c, 0xf6f4ee, 0xf07a28]; for (const s of [210, 556]) arch(c.at(s, 0, 0), r, c.hw(s) + 0.5, 8.4, s < 300 ? [0x2aa05c, 0xf8f6f0, 0xe03a30] : [0x2a86d0, 0xf4c430, 0xf8f6f0]); for (let s = 18, i = 0; s < END; s += 23, i++) { const sd = i % 2 ? 1 : -1; if (Math.abs(s - 338) > 24 || sd < 0) bunch(c.at(s, sd * (c.hw(s) + (sd > 0 ? WAY : 0) + 0.6), 0.1), r, 5 + i % 3, 2.9, [COL[i % 6], COL[(i + 2) % 6]]); }
  for (const [s, sd, coat, hat] of [[142, -1, 0xc82a30, 0x20242c], [300, 1, 0x2a6ab0, 0xf4f0e4], [566, -1, 0xf0b820, 0x7a2a2a]]) band(c, face(s, sd * (c.hw(s) + (sd > 0 ? WAY : 0) + 4)), 8, coat, hat);
  const STREET = [0x2a6ab0, 0xd8502a, 0xf0c040, 0x3a8a5a, 0xf0ece0, 0x8a3a6a, 0x3a4458, 0x9ac0e0, 0xe88aa0], HAT = [0xf0ece0, 0xf0e0b0, 0xc8322a, 0x2a5a8a, 0xe0b040], NOBAND = [[130, 154, -1], [288, 312, 1], [554, 578, -1], [30, 60, 1]];
  const crowd = (a, b, sd, per, d) => { for (const [u, v] of clear(c, a, b)) { const n = Math.round((v - u) * per * Q.crowd); for (let i = 0; i < n; i++) { const s = u + (i + r()) / n * (v - u), row = r() * r() * d, x = sd * (c.hw(s) + (sd > 0 ? WAY : 0) + 0.95 + row); if (row > 1.4 && NOBAND.some(([p, q, k]) => k === sd && s > p && s < q)) continue; const k = r.range(0.88, 1.08), kind = lv && r() < 0.3 ? r.pick(['idle', 'talk', 'cup']) : undefined; c.crowd.add(at(c.mat(s, x, 0.17), 0, 0, 0, sd > 0 ? -PI / 2 + r.range(-0.4, 0.4) : PI / 2 + r.range(-0.4, 0.4)).scale(V.set(k, k, k)), r.pick(STREET), r.pick(HAT), 1.1, -1, { ...(kind ? { kind } : {}), summer: true }); } } };
  crowd(4, L - 14, -1, 1.5, 3); crowd(26, 320, 1, 1.2, 3); crowd(330, 594, 1, 1.2, 3); crowd(616, END, 1, 1.1, 3); for (let i = 0; i < 46 * Q.crowd; i++) { const z = r.range(14, 58); c.crowd.add(at(P.at(CX, CF, CY, TURN), r.range(-4.4, 4.4), RISE * (FOOT - z) / (FOOT - HEAD) + 0.1, z, r.range(-0.6, 0.6)), r.pick(STREET), r.pick(HAT), 0.8, -1, { summer: true }); } // the steps of the Capitol make good seats
  for (let s = 20; s < L; s += 30) { if (s < 250 || s > 400) I.lamp(c.at(s, -c.hw(s) - 5.4, 0.16)); if (s > 70 && s < END) I.lamp(c.at(s + 12, c.hw(s) + WAY + 5, 0.16)); } for (const [s, sd] of [[112, 1], [236, -1], [430, 1], [590, -1]]) { const m = face(s, sd * (c.hw(s) + (sd > 0 ? WAY : 0) + 4.6)); I.nasone(c.b.at(m)); for (const [x, z, t] of [[0.5, 1, PI], [-0.8, 0.8, 2.4]]) c.crowd.add(at(m, x, 0, z, t), r.pick(STREET), r.pick(HAT), 0, -1, { kind: 'cup', summer: true }); }
}
