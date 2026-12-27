// June: tiny plants have turned the Bosphorus turquoise. Over the ferry pier, down the slipway and under the water with the dolphins.
import * as THREE from '../../../vendor/three.module.min.js';
import { F } from '../../track.js';
import { Q } from '../../gfx.js';
import { gulls, parasol, SUM } from '../../kit.js';
import { smooth } from '../../util.js';
import { planes } from './planes.js';
import { shore } from './far.js';
import { frame, hem, level, milky, quay, sea, rise, slope, trail, lamp, bench, walkers, MILK } from './land.js';
import { strait, UNDER } from './strait.js';
import { pier, raft, ferryHouse, buoy } from './iskele.js';
import { SIGNS, GOODS } from './houses.js';
import { boards, cart, fleet, stick, vapur } from './kit.js';
import './ortakoy.js';

const { FLOOD, BRIDGE } = F, PI = Math.PI, SEA = -2.2;

export const env = { top: 0x1c74cc, mid: 0x74c4ec, hor: 0xe4f4ec, fog: 0xc0e4e4, dens: 0.0009, sun: [122, 46], sunC: 0xfff4d8, sunI: 6.2, hemi: 0.95, hs: 0xb0e0fa, hg: 0x9cc4b8, exp: 0.98, cloud: 0.25, snow: 0, wind: 0.1, win: 0.1, bloom: 0.5 };
export const lights = { under: UNDER };
export const gate = { at: 'dive', until: 'rise', light: 'under', before: 1, after: 1 };
export const road = { snow: 0, wet: 0, lines: 0 };

export const finds = [{ id: 'yunus', name: 'Good company', hint: 'Somebody swims along with you under the strait. Say hello.', text: 'Bottlenose dolphins live in the Bosphorus all year. Researchers tell them apart by the edge of the fin on their back.', src: 'https://www.cambridge.org/core/product/7BE9354246C86789C9A5E9B9E5BAC3A2/core-reader' }];
export function lay(L) {
  const { T, add, pad, boxes, coins, star, spot, sight, mark, here } = L;
  T.road(130, 0, 0, { w: 8.5 }); T.road(80, -42, 0); T.road(60, 0, 0); mark('iskele', here()); T.flags = BRIDGE; T.leap({ ramp: 36, deg: 21, vmin: 46, g: 13, land: 90, flat: 40, fall: 0.15, dip: 3.5, drop: -2.32 });
  T.flags = FLOOD; const q = here(), y = T.pos[1]; mark('sink', q); T.road(60, 14, -10); T.road(110, 64, -2); T.road(100, -58, 0); T.road(70, 0, 12); mark('float', here()); T.level = y + 0.12;
  { const deep = T.p.flatMap((p, s) => (s >= L.base + q && p[1] < T.level - (s < L.base + q + 100 ? 2 : 1.3) ? [s] : [])); T.marks.dive = deep[0]; T.marks.rise = deep.at(-1); }
  T.road(50, 0, 2.32); T.flags = 0; T.road(60, 24, 0);
  const p = T.marks.iskele - L.base; coins(60, -4, 4, 8); boxes(150); pad(p - 60, 0, 6); pad(p - 18, 0, 6); coins(p + 46, 0, 0, 5, 11); coins(q + 70, -4, 4, 10, 8); star(q + 168, 4, 2.4); coins(q + 190, 4, -4, 8, 8); boxes(q + 250); pad(q + 290, 0, 6); sight(20, 170, 1); sight(q + 44, q + 220); spot('yunus', 'moin', q + 50, 210);
}

export function build(c) {
  const r = c.r, L = c.len, hw = 8.5, P0 = 230, G = c.T.gaps.find((g) => g.s0 > c.s0 && g.s0 < c.s0 + L), lip = G.s0 - c.s0, land = G.s1 - c.s0, Fr = frame(c), { F0, loc } = Fr, E = loc(L, 0)[1], crowd = { coats: SUM, y: 0.15, summer: true };

  // ---- Water like milk with turquoise in it, and the two shores ----------------------------
  const water = sea(c, Fr, SEA, [[-1500, 0], [1500, 0], [1500, E], [-1500, E]], 0x35b4b0, {}); milky(water, ...MILK); c.mirrorY = null; // too milky for a mirror
  const north = [[14, 0], [14, 102], [30, 104], [88, 104], [88, 168], [44, 172], loc(188, 30), loc(212, 30), loc(P0 + 2, 14)], west = [loc(P0 + 2, -14), loc(P0 + 6, -44), [-150, 205], [-300, 215], [-430, 225]]; level(c, Fr, [[-430, 0], ...north, ...west], [[130, 212]], 'walk', 0xd4ccbc); quay(c, Fr, north, [0, 2, 3]); quay(c, Fr, west);
  const A0 = 866, east = [loc(A0, hw + 1), [-90, 752], [400, 760]], near = [loc(L, -13), loc(A0, -13), loc(A0, -hw - 1)]; level(c, Fr, [loc(A0, -hw - 1), loc(A0, -13), loc(L, -13), loc(L, -hw + 1), ...[930, 920, 910, 900, 890, 880].map((s) => loc(s, -hw + 1)), loc(879, -hw + 1)], [], 'walk', 0xd4ccbc); { const W = hw + 16.5; level(c, Fr, [loc(A0, hw + 1), loc(882, hw + 1), ...[882, 890, 900, 910, 920, 930, L].map((s) => loc(s, W)), loc(L, 420), [400, 760], [-90, 752]], [], 'walk', 0xd4ccbc); hem(c, 'walk', 880, L, 1, 0xd4ccbc); } quay(c, Fr, east); quay(c, Fr, near, [0]); for (const e of [-1, 1]) for (let s = 838; s < 882; s += 4) c.b.at(c.mat(s, e * (hw + 0.7), 0, 0, true)).box('stone', 0, -7, 0, 0.7, s < A0 ? 5.4 + (s - 838) * 0.055 : 7.25, 4.1, 0xb8b0a0);
  for (const [u, v] of [[0, P0], [882, L]]) c.kerb(u, v, 0, 5);
  const hill = slope(Fr, trail(c, Fr, [[0, 226]]), -1, 40, 150, 46), back = slope(Fr, trail(c, Fr, [[880, L]]), 1, 34, 130, 40), left = (X, f) => hill(X, f) * smooth((205 - f) / 70), right = (X, f) => back(X, f) * smooth((f - 765) / 30); rise(c, Fr, [-435, -20, 0, 215], 15, left, [1, 1.05, 0.95]); rise(c, Fr, [-270, 420, 758, E + 6], 15, right, [1.05, 1.0, 0.85]);
  const SUN = { tint: [0.20, 0.30, 0.12], lit: 0 }; shore(c, F0, [[560, 130, 46], [330, 175, 52], [165, 215, 46], [128, 270, 42], [134, 345, 46], [230, 430, 50], [420, 500, 40]], 1, { ...SUN, n: 230, deep: 110 }); shore(c, F0, [[1300, 1000, 80], [700, 850, 75], [300, 790, 62], [60, 772, 46], [-60, 770, 34]], 1, { ...SUN, n: 260 }); shore(c, F0, [[-1300, 460, 70], [-800, 280, 64], [-420, 236, 42]], 1, { ...SUN, n: 150 });
  c.land('ortakoy', Fr.at(58, 126)); c.land('kopru', Fr.at(77, 553, SEA, Math.atan2(447, -175) - PI)); c.star(66, 52, 10, 20);

  // ---- The quay: shops and cafés to the left, the water to the right ---------------------------
  const sign = boards(c); { let i = 0; for (const [u, v, sd] of [[6, 208, -1], [892, L - 4, 1]]) for (let s = u; s < v;) { const kind = r.pick(['karakoy', 'cumba', 'cumba', 'apartman']), w = { karakoy: 14, cumba: 9, apartman: 12 }[kind] + 0.4; const m = c.mat(s + w / 2, sd * (c.hw(s) + 18), -0.05, -sd * PI / 2).clone(), [shop, name] = GOODS[i++ % GOODS.length]; c.houses.add(kind, m, { seed: r(), xmas: false }); const h = c.houses.list.at(-1); h.b[3] += shop - h.b[3] % 16; for (const [x, y, l] of SIGNS[kind] || []) sign.put(name, c.b.at(h.m).local(x, y - 0.3, 6.36), l, 0.72); s += w; } }
  const homes = (up, s, x, sd) => c.houses.add(r.pick(['apartman', 'karakoy', 'cumba']), c.mat(s, sd * x, Math.max(0, up(...loc(s, sd * x)) - 0.6) - 1.6, -sd * PI / 2 + r.range(-0.1, 0.1)), { seed: r(), xmas: false }); for (const x of [62, 86, 112, 140]) { for (let s = r() * 6; s < 196; s += 15) homes(left, s, x + r() * 6, -1); for (let s = 886; s < L - 6; s += 13.5) homes(right, s, x - 8 + r() * 6, 1); }
  const trees = [], tree = (s, x, h) => trees.push([c.mat(s, x, -0.2, r() * 6).clone(), h, 0xc4c8bc]); for (let s = 8; s < 200; s += 11) tree(s, -(c.hw(s) + 3.4), r.range(13, 17)); for (let s = 890; s < L - 4; s += 12) tree(s, c.hw(s) + 3.6, r.range(12, 16)); for (let i = 0; i < 46; i++) { const s = r.range(884, L), x = r.range(40, 170); trees.push([c.mat(s, x, Math.max(0, right(...loc(s, x)) - 0.8), r() * 6).clone(), r.range(9, 15), 0xb8c4a8]); } for (let i = 0; i < 34; i++) { const s = r.range(0, 200), x = -r.range(46, 130); trees.push([c.mat(s, x, Math.max(0, left(...loc(s, x)) - 0.8), r() * 6).clone(), r.range(9, 14), 0xb8c4a8]); } planes(c, trees);
  const make = (b) => lamp(b); c.lamps(14, P0 - 8, 26, { off: 1.0, make, side: 1 }); c.lamps(14, 200, 28, { off: 1.0, make, side: -1 });
  for (let s = 16; s < 204; s += 5.2) { const x = -(c.hw(s) + 8.6 + r.range(-0.5, 0.5)); if (r() < 0.2) continue; const b = c.at(s, x, 0.12); parasol(b, 0, 0, [0xd8442c, 0x1f8f9a, 0xe8a828][Math.floor(s / 24) % 3]); for (let k = 0; k < 3; k++) { const a = k * 2.1 + s; if (r() < 0.8) c.crowd.add(c.mat(s + Math.sin(a) * 1.1, x + Math.cos(a) * 1.1, 0.1, Math.atan2(-Math.cos(a), Math.sin(a)) + PI), r.pick(SUM), r.pick(SUM), 0, -1, { calm: 'sit', loud: 'sit', summer: true, low: true }); } }
  // by the water: benches, people who take pictures, simit carts, rods over the rail
  for (let s = 12; s < 100; s += 9) { bench(c.at(s, 12.2, 0.12, PI / 2)); if (r() < 0.8) c.crowd.add(c.mat(s, 12.2, 0.1, PI / 2), r.pick(SUM), r.pick(SUM), 0, -1, { calm: 'sit', loud: 'sit', summer: true, low: true }); }
  for (const [s, sd, off] of [[34, 1, 3.4], [92, -1, 5.6], [150, 1, 7], [198, 1, 8], [214, -1, 6]]) { const x = sd * (c.hw(s) + off); cart(c.at(s, x, 0.12, -sd * PI / 2), 0); c.crowd.add(c.mat(s, x + sd, 0.12, -sd * PI / 2), 0xf4f0e8, 0xf4f2ea, 0, -1, { calm: 'idle', loud: 'wave', summer: true }); for (let i = 0; i < 3 * Q.crowd; i++) c.crowd.add(c.mat(s + r.range(-1.4, 1.4), x - sd * r.range(1.4, 2), 0.12, sd * PI / 2 + r.range(-0.5, 0.5)), r.pick(SUM), r.pick(SUM), 0, -1, { calm: 'talk', loud: 'talk', summer: true }); }
  const rod = (m) => { c.crowd.add(m, r.pick(SUM), r.pick([0xf0ece0, 0x2a4a6a, 0xc8a868]), 0, -1, { calm: 'idle', loud: 'wave', summer: true }); const b = c.b.at(m); stick(b, 'plain', [0.25, 1.0, 0.3], [0.5, 3.6, 3.8], 0.03, 0x2a2420, 0.01, 4); stick(b, 'plain', [0.5, 3.6, 3.8], [0.5, -2, 5.2], 0.008, 0xe0e8e8, 0.008, 3); }; for (let f = 6; f < 100; f += 7.5) rod(Fr.at(13.2, f, 0.05, PI / 2)); for (let X = 34; X < 84; X += 7) rod(Fr.at(X, 105, 0.05, 0));
  for (let i = 0; i < 26 * Q.crowd; i++) { const X = r.range(26, 84), f = r.range(107, 114), look = r() < 0.5; c.crowd.add(Fr.at(X, f, 0, look ? PI + r.range(-0.6, 0.6) : r.range(-0.8, 0.8)), r.pick(SUM), r.pick(SUM), 0, -1, { calm: look ? 'lift' : 'talk', loud: look ? 'lift' : 'wave', summer: true }); }
  for (const sd of [-1, 1]) { c.people(6, P0 - 4, sd, 1.0, 1.4, 0.34, { ...crowd, amp: 0.9 }); walkers(c, 6, 206, sd, sd > 0 ? 2.2 : 4.4, 0.22, 1.6, SUM); } c.people(214, P0 + 30, -1, 1.2, 2.4, 0.8, { ...crowd, y: 0.05, amp: 1 }); c.people(214, P0 + 30, 1, 1.2, 2.4, 0.8, { ...crowd, y: 0.05, amp: 1 }); c.people(884, L - 4, 1, 1, 3.4, 0.5, { ...crowd, amp: 1 }); c.people(884, L - 4, -1, 1, 2.4, 0.5, { ...crowd, amp: 1 });

  // ---- Pier, leap, raft; ferries on the strait --------------------------------------------
  pier(c, P0, lip, SEA); { const s = P0 + 12, m = c.mat(s, -(hw + 13.5), 0.1, PI / 2).clone(); ferryHouse(c.b.at(m)); sign.put('ÜSKÜDAR', c.b.at(m).local(0, 5.75, 6.3), 7, 0.9); } sign.done(); raft(c, land - 8, 478, SEA); for (const [s, x, col] of [[486, -13, 0xe03020], [486, 13, 0x20b060], [508, -14, 0xe03020], [508, 14, 0x20b060], [842, 14, 0x20b060], [842, -14, 0xe03020]]) buoy(c.b.at(c.mat(s, x, SEA, 0, true)), col);
  for (let i = 0; i < 16; i++) c.crowd.add(c.mat(land + 4 + r() * 62, (i % 2 ? 1 : -1) * r.range(10.6, 13.6), SEA + 0.98, (i % 2 ? -1 : 1) * PI / 2, true), 0xf06a20, 0xf4f0e6, 1.4, -1, { calm: 'wave', loud: 'cheer', summer: true });
  { const ways = [[loc(262, -23), loc(314, -23), 0], [[330, 60], [36, 640], 5.5], [[-420, 420], [260, 520], 6.5], [[60, -60], [230, 120], 4]], boats = fleet(c, ways.length, vapur, { glow: 'plain', glass: 'plain', gloss: 'plain' }, false), M = new THREE.Matrix4(), U = new THREE.Matrix4(); c.anims.push((t, dt, s) => { const on = s > -350 && s < c.mark('dive') || s > c.mark('rise'); boats.show(on); if (!on) return; ways.forEach(([a, b, v], i) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = i ? ((t * v + i * 120) % l) / l : 0.5, X = a[0] + (b[0] - a[0]) * k, f = a[1] + (b[1] - a[1]) * k; boats(i, M.copy(F0).multiply(U.makeRotationY(-Math.atan2(b[0] - a[0], b[1] - a[1])).setPosition(X, SEA + 0.1 + Math.sin(t * 0.8 + i) * 0.12, -f))); }); }); }
  gulls(c, 16, 60, 34, 13); gulls(c, 14, 262, -20, 12);
  strait(c, Fr, 488, 850, SEA, water);
  c.anims.push((t, dt, s) => { c.g.visible = s > -270; }); // before that the kart is inside the stadium
}
