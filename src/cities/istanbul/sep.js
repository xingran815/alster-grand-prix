// September: the bonito are back. Through the fishing harbour, over nets and crates, and across the roofs of the boats.
import * as THREE from '../../../vendor/three.module.min.js';
import { lift } from '../../roofs.js';
import { F } from '../../track.js';
import { Q } from '../../gfx.js';
import { gulls, parasol, scatter } from '../../kit.js';
import { frame, lamp, milky, sea, walkers } from './land.js';
import { whole, within } from './far.js';
import { angler, homes, quays, relief, NORTH, hills, inland, sites } from './halic.js';
import { AUG, TOWN, across, cut, front, marketBend, tops, town, townHill, world } from './karakoy.js';
import { TWINE, balikci, crate, dressed, gull, heap, oilskin, seiner, shoal, skiff, taka } from './tekne.js';
import { fishBoat, fleet, parts, steam } from './kit.js';
import { shops } from './dukkan.js';
import { cat } from './istiklal.js';
import { drying, fener, mole, teaGarden } from './mendirek.js';
import { bunting, table } from './kule.js';
import { nearest } from './nearest.js';
import { oldTown, horizon } from './bogaz.js';
import { planes } from './planes.js';
import { fold, ground } from './yer.js';

const { BRIDGE } = F, PI = Math.PI, SEA = -2.2;

export const env = { top: 0x4470a8, mid: 0xc09c9c, hor: 0xffc080, fog: 0xe0b490, dens: 0.0009, sun: [75, 9], sunC: 0xffb068, sunI: 4.6, hemi: 0.8, hs: 0xa8b8e4, hg: 0xa08468, exp: 1.0, cloud: 0.4, snow: 0, wind: 0.2, win: 0.9, bloom: 0.7 };
export const road = { snow: 0, wet: 0.4, reflect: 0.45 };

export function lay(L) {
  const { T, pad, boxes, coins, kicker, roofs, toys, mover, star, sight, mark, here } = L;
  T.road(110, 0, 0, { w: 8.5 }); T.road(90, 56, 0); T.flags = BRIDGE; T.road(150, 0, 0, { w: 8 }); mark('mendirek', here()); T.road(100, -76, 0); T.road(90, 0, 0); T.flags = 0; T.road(90, 40, 0, { w: 8.5 }); T.road(80, 0, 0);
  const q = T.marks.mendirek - L.base; toys('banana', 70, [-3, 0]); boxes(96); coins(150, 4, -3, 6); pad(200, -4.6); roofs(216, -4.6, 3, 3.6, 14, [231, 259, 287], 'container', { kick: 0.3, find: 'palamut' }); star(312, -4.6, 5); mover(q + 30, 2, 2.4, 'crate', { r: 1.2, len: 1.2, sway: 3.4 }); coins(q + 60, -4, 4, 8, 8); kicker(q + 130, 3.6, 5, 13, 2.6, 'container'); coins(q + 150, 3.6, 3.6, 4, 7); mover(q + 190, -3, 2, 'barrel', { r: 1, len: 1, sway: 3 }); boxes(q + 215); pad(q + 290, 0, 5); sight(20, 130, 1); sight(q + 20, q + 120, -1);
}

const OIL = [0xf0b414, 0xe8641c], SHIRTS = [0xf0ece0, 0x3a5a7a, 0x2a3a4a, 0xa84a3a, 0xf0b414], CLOTHES = [0xe8e0d0, 0x3a5a7a, 0xa84a3a, 0x7a8a5a, 0xd8a050, 0x4a4a58, 0xc8c0b0, 0x8a3a4a], SEAMEN = [16, 18, 10, 8]; // dungarees of the fishermen, their shirts, the bodies that wear them

export function build(c) {
  c.ahead = 185; const r = c.r, L = c.len, Fr = frame(c), M = new THREE.Matrix4(), flat = (...q) => c.mat(...q).clone(), out = (s, sd, d) => sd * (c.hw(s) + d), group = () => c.g.add(new THREE.Group()).children.at(-1), aside = (g, fn) => within(c, g, fn), E = c.mat(L, 0).elements.slice(12), dE = c.dir(L - 1), S = c.mat(0, 0).elements.slice(12), dS = c.dir(0), past = (x, z) => (x - E[0]) * dE.x + (z - E[2]) * dE.z, into = (x, z) => (x - S[0]) * dS.x + (z - S[2]) * dS.z; // metres beyond the end, metres behind the start
  const A = 163, B = 548, TEA = [466, 502]; // the breakwater, and the tea garden on it

  // ---- Water, the breakwater, the quay of the town ------------------------------------------------
  const LOW = [356, 444]; // here the inner side of the bend lies below the sea
  const water = sea(c, Fr, SEA, [[-2600, -300], ...marketBend(c, Fr, -300, 0), ...cut(Fr, -300, [[400, LOW[0], () => 2], [...LOW, (s) => out(s, -1, 3.6)], [LOW[1], 400, () => 2]]), [2200, -300], [2200, 2600], [-2600, 2600]], 0x2a98a0, {}); milky(water, [0.012, 0.10, 0.19], [0.02, 0.20, 0.30]); c.waterMesh = c.mirrorY = null; c.anims.push((t, dt, s) => { water.visible = s > -200; }); /* before that the one of August does for both */ const ahead = group(); aside(ahead, () => mole(c, A, B, SEA, LOW, TEA)); // ahead: what lies round the bend and is not seen from the last month
  quays(c, TOWN, 12, 15); quays(c, TOWN, 16, 19);
  c.kerb(0, A, 0, 5); c.strip('walk', 0, A + 1, -1, [[4.9, 0.16], [9, 0.1], [14, 0]], 0xc8bca8, { step: 3 }); c.strip('walk', 0, A + 1, 1, [[4.9, 0.17], [12, 0.05], [24, -0.1]], 0xc8bca8, { step: 3 }); { const s = c.mark('mendirek') + 62; fener(c.b.at(flat(s, out(s, 1, 10.5), 0, -PI / 2))); c.star(s, 18, 6, 60); }

  // ---- The town behind the fish market ----------------------------------------------------------------
  const sign = shops(c), trees = [], hill = townHill(c, -340, A); front(c, sign, 3, 118, 19, ['cumba', 'karakoy', 'cumba', 'apartman'], ['BALIK LOKANTASI', 'MEZE', 'ÇAY OCAĞI', 'BALIK LOKANTASI', 'TURŞUCU']); town(c, hill, [-2560, -1990, -1010, -730], { ok: (x, z, m) => into(x, z) > -m, look: [-2300, -900], full: (x, z) => hill.near(x, z)[0] < 74, trees, ends: [true, false] });

  // ---- The other end: a place where boats are pulled ashore, and the first houses of the quarter of the tower ---------
  const beside = nearest(c, B - 20, L + 110), north = relief(NORTH, hills.north, beside, 70), OURS = [-2400, -1990, -596, -400], mine = (x, z, m) => x > OURS[0] + m && x < OURS[1] - m && z < OURS[3] && past(x, z) < -m, OCT = (x, z, m) => x > -2420 + m && x < -1960 - m && z > -430 && z < 130 - m && past(x, z) > m;
  ground(c, OURS, 7, (x, z) => { const [d, , , , hw] = beside(x, z); return north(x, z) - 0.45 * (d < hw + 14); }, 'walk', [0.62, 0.57, 0.48], [false, true]); quays(c, NORTH, 1, 3); quays(c, [NORTH[3].map((v, i) => v + (NORTH[4][i] - v) * 0.13), ...NORTH.slice(4)], 0, 4); c.kerb(B, L, 0, 5); for (const sd of [-1, 1]) c.strip('walk', B - 2, L, sd, [[4.9, 0.17], [10, 0.06], [17, -0.06]], 0xc8bca8, { step: 3 });
  const n0 = c.houses.list.length; c.street(604, L - 2, -1, 8, { kinds: ['karakoy', 'cumba', 'apartman'], xmas: false }); front(c, sign, 584, L - 2, 15, ['karakoy', 'cumba', 'apartman', 'cumba'], ['BALIK LOKANTASI', 'KURU KAHVE', 'MEZE', 'BÖREKÇİ', 'ÇAY OCAĞI']); tops(c, n0);
  homes(c, sites(c, OURS, 19, (x, z) => { const [d, x0, , s, hw] = beside(x, z); return !mine(x, z, 8) || inland(NORTH, x, z) < 15 || d < hw + 27 || (x0 < 0 && x0 > -46 && s < 604) ? null : north(x, z) - 0.6; }), 0.3);

  // ---- What lies across the water. Each neighbour draws its own part of it as long as it is there ----------
  const opposite = group(), stand = group(); aside(opposite, () => { oldTown(c, { F0: AUG, at: (X, f, y = 0, ry = 0) => AUG.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(X, y, -f)) }); }); across(c, (x, z, m) => mine(x, z, m) || OCT(x, z, m), 0.3); aside(stand, () => { across(c, (x, z, m) => !OCT(x, z, -m), 0.3); c.land('galata', M.makeRotationY(2.4).setPosition(-2199, 15.6, -84)); });
  aside(ahead, () => { horizon(c, Fr, [60, 200], 1900, -80, 120); c.land('camii', new THREE.Matrix4().makeRotationY(-2.2).scale(new THREE.Vector3(1.5, 1.5, 1.5)).setPosition(...((p) => [p[0], 13, p[1]])(world([-1110, 1330])))); }); c.anims.push((t, dt, s) => { opposite.visible = s >= 150; ahead.visible = s > -20; stand.visible = s < L - c.ahead; });

  // ---- The fleet -------------------------------------------------------------------------------------------
  const berth = (s, off, len, y = SEA) => { const m = flat(s, out(s, -1, off + len / 2), 0, PI / 2 + r.range(-0.03, 0.03)); m.elements[13] = y; return m; }, along = (s, off, flip) => { const m = flat(s, out(s, -1, off), 0, (flip ? PI : 0) + r.range(-0.02, 0.02)); m.elements[13] = SEA; return m; };
  const boats = (list, fn, from = -400) => { const q = fleet(c, list.length, fn, { gloss: 'plain', metal: 'plain', hull: 'plain', glow: 'plain' }), T = new THREE.Matrix4(); c.anims.push((t, dt, s) => { const on = s > from && s < L + 60; q.show(on); if (on) list.forEach((m, i) => q(i, T.makeRotationZ(0.014 * Math.sin(t * 0.7 + i * 2)).setPosition(0, 0.08 * Math.sin(t * 0.9 + i * 1.7), 0).premultiply(m))); }); };
  boats([along(24, 18.6), along(92, 18.6, true), berth(196, 5.4, 28), berth(262, 5.4, 28), berth(318, 5.4, 28)], (b) => seiner(b)); boats([along(58, 18.6), berth(174, 5.4, 28), berth(218, 5.4, 28), berth(284, 5.4, 28)], (b) => seiner(b, 0xf2f0e8, 0xc83a24, TWINE[1])); boats([along(126, 17.2), berth(207, 5.2, 16), berth(229, 5.2, 16), berth(273, 5.2, 16), berth(330, 5.2, 16), along(378, 12.5), along(436, 12, true)], (b) => taka(b), -60); boats([along(145, 17.2), berth(240, 5.2, 16), berth(251, 5.2, 16), berth(296, 5.2, 16), berth(307, 5.2, 16), along(406, 14, true), along(524, 11.5)], (b) => taka(b, 0xe8e2d4, 0x1f5a9a, TWINE[2]), -60);
  boats([along(470, 6.6), along(488, 6.6), along(506, 6.6)], fishBoat, 230); for (let s = 356; s < 452; s += 7.5) skiff(c.b.at(along(s, 6 + (s % 2) * 1.2, s % 3 > 1)), r.pick([0x1f6a9a, 0xb83a2a, 0x2a7a5a, 0xe0a030, 0xf0ece0])); for (const [s, x] of [[562, 12], [576, 13.5], [590, 13], [560, 31], [577, 33]]) { const b = c.b.at(flat(s, out(s, -1, x), 1.1, PI / 2 + 0.1)); taka(b, r.pick([0x1f5a9a, 0x2a7a5a, 0xc8402a]), 0xf0ece0, TWINE[1]); for (const z of [-4, 0, 4]) b.box('plain', 0, -1.1, z, 3.4, 0.7, 0.3, 0x6a4a2c); }
  for (const [i, e] of c.course.ents.filter((q) => q.type === 'deck' && q.s >= c.s0 && q.s < c.s0 + L).entries()) dressed(c.at(e.s - c.s0 + e.l / 2, e.x, 0), e.w, e.h, e.l, [0x1f6a8a, 0xb8382a, 0x2a7a5a][i % 3], [0xf0b030, 0xf0ece0, 0xe0702a][i % 3]);

  // ---- Fish market, nets, crates -----------------------------------------------------------------------------
  const skins = [], men = (m, calm = 'talk') => { const sit = calm === 'sit'; c.crowd.add(m, r.pick(SHIRTS), r.pick(SHIRTS), 0, -1, { calm, loud: sit ? 'sit' : 'wave', low: sit, summer: true, cast: r.pick(SEAMEN) }); if (!sit) skins.push([m.clone(), r.pick(OIL)]); }, nearBy = (m, x, z, ry = 0) => m.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)), smoke = [], haul = [];
  for (let s = 9, k = 0; s < 150; s += 7.4, k++) { const m = flat(s, out(s, 1, 9.2), 0.1, -PI / 2); balikci(c.b.at(m), [[0x1f5a8a, 0xf4f0e6], [0xb81c1c, 0xf4f0e6], [0x1f6a4a, 0xf4f0e6]][k % 3], k, haul); men(nearBy(m, r.range(-1.2, 1.2), -1.7)); for (let i = 0; i < 3; i++) if (r() < 0.8) c.crowd.add(nearBy(m, r.range(-2, 2), 2.0 + r() * 0.8, PI + r.range(-0.5, 0.5)), r.pick(CLOTHES), r.pick(CLOTHES), 0, -1, { calm: r.pick(['idle', 'talk', 'listen']), loud: 'wave', summer: true }); }
  shoal(c, haul); const stacks = [[], []], put = (s, x, n, ry = 0) => { for (let i = 0; i < n; i++) stacks[i === n - 1 ? 0 : 1].push([flat(s, x, 0.14 + i * 0.27, ry + r.range(-0.06, 0.06)), r.pick([0x2a6ab0, 0xe86a20, 0xf0f0ea, 0x2a6ab0])]); };
  for (let s = 5; s < A - 4; s += 2.1) { if (r() < 0.5) continue; const x = r.range(5.4, 7.2); for (const d of [0, 0.56]) put(s, out(s, -1, x + d), r.int(1, 4), PI / 2); } for (let s = A + 8; s < 340; s += 9.5) for (let d = 0; d < 3; d++) put(s + d * 0.56, out(s, -1, 2.7), r.int(1, 5), 0); for (let s = 600; s < L - 8; s += 13) put(s, out(s, 1, 5), r.int(2, 5), 0);
  for (const e of c.course.ents) if (e.type === 'kicker' && e.s >= c.s0 && e.s < c.s0 + L) for (let d = 1.2; d < e.l; d += 0.84) for (const x of [-1, 1]) put(e.s - c.s0 + d, e.x + x * (e.w / 2 + 0.28), Math.floor((lift(e, d / e.l) - 0.05) / 0.27), PI / 2); // crates hide the sides of the ramps
  { const [near, low, shut] = [[0], [1], [1, 1]].map((k) => parts(c, (b) => crate(b, ...k))); scatter(c, near, stacks[0], false, 24, low); if (Q.level) scatter(c, shut, stacks[1], false); else for (const [m, col] of stacks[1]) crate(c.b.at(m), 1, 1, col); }
  for (let s = 12, k = 0; s < A - 8; s += 15.5, k++) { const m = flat(s, out(s, -1, 10.6), 0.08, r() * 6); heap(c.b.at(m), 0, 0, 0, r.range(2.2, 3), r.range(1, 1.5), r.range(1.8, 2.4), TWINE[k % 4], 26); for (const [x, z, a] of [[-3, 0.4, PI / 2], [0.6, 3, PI], [2.9, -0.8, -PI / 2]]) if (r() < 0.85) { const p = nearBy(m, x, z, a); men(p, 'sit'); c.b.at(p).box('plain', 0, 0, -0.05, 0.5, 0.34, 0.4, 0x6a4a2c); } }
  for (const [s, x] of [[556, 4.5], [570, 5], [584, 4.6], [598, 5.2]]) { const m = flat(s, out(s, -1, x + 1.6), 0.1, r() * 6); heap(c.b.at(m), 0, 0, 0, 2.2, 1.1, 1.8, r.pick(TWINE), 20); men(nearBy(m, 0.4, 2.6, PI), 'sit'); }

  for (let i = 0; i < 11; i++) { const s = 553 + (i % 4) * 9, x = out(s, 1, 6.5 + (i >> 2) * 5 + (i % 2)), m = flat(s, x, 0.08); parasol(c.b.at(m), 0, 0, r.pick([0xf0ece0, 0x1f5a8a, 0xc8402a])); for (let k = 0; k < 4; k++) if (r() < 0.75) c.crowd.add(nearBy(m, Math.sin(k * 1.57) * 1.1, Math.cos(k * 1.57) * 1.1, k * 1.57 + PI), r.pick(CLOTHES), r.pick(CLOTHES), 0, -1, { calm: 'sit', loud: 'sit', low: true, summer: true }); table(c.b.at(m), r); } // tea by the water

  // ---- People, cats, gulls ----------------------------------------------------------------------------------------
  const folk = { coats: CLOTHES, hats: CLOTHES, y: 0.16, summer: true, mix: ['talk', 'idle', 'talk'], turn: 0.3 }; c.people(4, A, 1, 0.8, 3, 0.5, folk); c.people(4, A, -1, 0.8, 2.6, 0.22, folk); c.people(456, B, -1, 0.7, 1.8, 0.8, folk); c.people(B, L - 3, 1, 0.8, 4, 0.5, folk); c.people(604, L - 3, -1, 0.8, 4, 0.5, folk); for (const sd of [-1, 1]) walkers(c, 6, A - 10, sd, 4, 0.12, 2, CLOTHES); walkers(c, B + 6, L - 14, 1, 4, 0.14, 2, CLOTHES);
  for (let s = 6; s < 340; s += r.range(6, 10)) men(flat(s, out(s, -1, s < A ? r.range(3.4, 12) : 1.9), 0.16, r.range(0.6, 2.6)), r.pick(['idle', 'talk', 'listen', 'idle2'])); for (let s = 352; s < 452; s += r.range(6, 11)) angler(c, flat(s, out(s, -1, 2.7), 0.2, -PI / 2), CLOTHES, CLOTHES);
  scatter(c, parts(c, oilskin), skins, false); const FUR = [0xc87a34, 0x2a2624, 0xe8e0d0, 0x8a8078, 0xb89a70]; for (let i = 0; i < 26 * Q.crowd; i++) { const s = i < 18 ? r.range(6, 158) : r.range(170, 340), sd = i < 9 ? 1 : -1; cat(c.b.at(flat(s, out(s, sd, i < 9 ? r.range(6.4, 7.4) : i < 18 ? r.range(4.4, 8) : r.range(1, 2)), 0.17, i < 9 ? -PI / 2 + PI + r.range(-0.6, 0.6) : r() * 6)), FUR[i % 5], r() < 0.25); }
  { const l = []; for (let s = 8; s < L - 100; s += r.range(3, 7)) { const right = s > A && s < B && r() < 0.6; l.push([flat(s, out(s, right ? 1 : -1, right ? 3.6 : s < A ? 13.6 : 3.5), right ? 0.82 : 0.24, r() * 6), 0xffffff]); } scatter(c, parts(c, gull), l, false); }
  // On the breakwater: nets hung up to dry, men who mend them, tea on stilts, anglers on the outer wall
  aside(ahead, () => drying(c, [[352, 374], [384, 402], [428, 458], [510, 541]])); teaGarden(c, sign, ...TEA, (m, sits) => c.crowd.add(m, r.pick(CLOTHES), r.pick(CLOTHES), 0, -1, { calm: sits ? 'sit' : 'idle', loud: sits ? 'sit' : 'wave', low: sits, summer: true })); sign.done();
  for (const [i, s] of [360, 392, 434, 450, 517, 533].entries()) { const m = flat(s, out(s, 1, 2.3), 0.16, i * 2); heap(c.b.at(m), 0, 0, 0, 1.2, 0.7, 1, TWINE[i % 4], 14); men(flat(s + 1.7, out(s + 1.7, 1, 2.2), 0.14, 0.2), 'sit'); c.b.at(flat(s + 1.7, out(s + 1.7, 1, 2.2), 0.14)).box('plain', 0, 0, 0, 0.5, 0.34, 0.4, 0x6a4a2c); cat(c.b.at(flat(s - 2, out(s - 2, 1, 3.35), 0.83, r() * 6)), [0xc87a34, 0xe8e0d0, 0x8a8078][i % 3], i % 2); }
  for (const [i, s] of [458, 505, 522, 539].entries()) { const w = c.hw(s) + 2.9, A = [-w, 7.4, 0], B = [w, 7.4, 0], b = c.at(s, 0, 0); for (const x of [-w, w]) b.cyl('plain', x, 0, 0, 0.09, 0.06, 7.6, 0xf0ece0, 7); bunting(b, A, B, 1.1, 22 + i); b.string(A, B, 16, 1.0, [0xffd890, 0xffc070], 0.34, 1.4); } // pennants and bulbs over the road
  for (const s of [406, 411, 421, 425]) angler(c, flat(s, out(s, 1, 2.5), 0.17, PI / 2), CLOTHES, CLOTHES);
  if (Q.level) gulls(c, 16, 420, 24, 9); gulls(c, 24, 90, -34, 9); gulls(c, 18, 260, -38, 10);
  for (const s of [470, 488, 506]) { const m = along(s, 6.6), e = m.elements; smoke.push([e[12], 1.6, e[14], 1.5, 0.35]); } steam(c, smoke);
  c.lamps(14, A, 26, { off: 1, make: (b) => lamp(b) }); c.lamps(A + 14, B, 34, { off: 2.7, side: -1, make: (b) => lamp(b, 5.4) }); c.lamps(B + 10, L - 4, 28, { off: 1, make: (b) => lamp(b) }); for (let s = 20; s < A; s += 14.8) c.glow(s, out(s, 1, 7), 3, 0xffc878, 1.5, 7);
  for (let s = 16; s < 130; s += 17) trees.push([flat(s, out(s, 1, 13.4), -0.1, r() * 6), r.range(8, 10), 0xe0c890]); for (let s = 612; s < L - 10; s += 20) trees.push([flat(s, out(s, 1, 6.6), -0.1, r() * 6), r.range(8, 10), 0xe0c890]); planes(c, trees); fold(c, { metal: 'gloss' }); if (Q.level) whole(c, 'gloss');
}
