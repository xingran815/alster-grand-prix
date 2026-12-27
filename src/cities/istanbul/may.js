// May: a European final in the stadium by the water. In through the players' tunnel, round the pitch, and out past the palace.
import { F } from '../../track.js';
import { Q } from '../../gfx.js';
import { smooth } from '../../util.js';
import { lift } from '../../roofs.js';
import { stadium } from './stadium.js';
import { planes } from './planes.js';
import { shore } from './far.js';
import { frame, level, quay, sea, rise, slope, trail, lamp, bench, walkers } from './land.js';
import { WALL } from './palace.js';
import { corn, grill } from './stalls.js';
import { cart, steam } from './kit.js';

const PI = Math.PI, SEA = -2.2, TQ = 0x0fa3a6, AM = 0xf29a1a, COATS = [TQ, AM, 0x2a3550, 0x3a4450, 0xf4f2ea, TQ, AM, 0x6a3a2a], HATS = [TQ, AM, 0x222222, 0xf4f2ea];

export const env = { night: 0.8, top: 0x0c1c50, mid: 0x3a4c94, hor: 0xe08870, fog: 0x64587c, dens: 0.0012, sun: [-110, 30], sunC: 0xb4b8f4, sunI: 0.8, hemi: 0.75, hs: 0x8898e4, hg: 0x987060, exp: 1.08, cloud: 0.35, stars: 0.3, snow: 0, wind: 0.05, win: 1.6, bloom: 0.95 };
export const road = { snow: 0, wet: 0.15, reflect: 0.1 };
export const traits = { dry: true, look: 'race' };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, star, sight, mark, here } = L;
  const flat = { bank: 0, f: F.TURF }, H = 216.566, sw = 34, th = 20.008; T.road(100, 0, 0, { w: 8 }); T.road(80, 46, 0, { w: 7 }); mark('stat0', here());
  T.road(22, 0, 0, { w: 5.5 }); T.road(sw, -th, 0, { bank: 0 }); T.road(sw, th, 0, flat); T.road(33, 0, 0, flat); T.road(88, H, 0, { ...flat, ease: 0.107 }); T.road(11, 0, 0, flat); mark('statC', here()); T.road(11, 0, 0, flat); T.road(88, -H, 0, { ...flat, ease: 0.107 }); T.road(33, 0, 0, flat); T.road(sw, -th, 0, flat); T.road(sw, th, 0, { bank: 0 }); T.road(22, 0, 0, { w: 8 }); mark('stat1', here());
  T.road(80, -58, 0); mark('saray', here()); T.road(150, 0, 0);
  const C = T.marks.statC - L.base, z = T.marks.saray - L.base; coins(40, -4, 4, 8); boxes(96); pad(166, 0, 5); coins(C - 78, 2.6, 2.6, 8, 7); kicker(C - 12, 0, 8.4, 10, 1.25, 'club'); star(C + 14, 0, 3.4); coins(C + 40, -2.6, -2.6, 8, 7); boxes(C + 112, [-3.6, -1.2, 1.2, 3.6]); pad(z - 40, 0, 5); coins(z + 40, 4, -4, 9, 8); pad(z + 124, 0, 6); sight(z, z + 130, 1);
  for (let i = 0; i < 4; i++) add('cue', T.marks.stat0 - L.base + 70 + i * 90, 0, { what: 'cheerwave', strength: 1 });
}

export function build(c) {
  const r = c.r, L = c.len, a = c.mark('stat0'), b1 = c.mark('stat1'), Z = c.mark('saray'), GATE = Z + 58, TOWER = Z + 116, Fr = frame(c), { F0, loc } = Fr, [CX, CF] = loc(c.mark('statC'), 0);

  // ---- Ground: a level by the water, and the wooded hill to the left of the road ----------------------
  const coast = [loc(L, 14), loc(L - 12, 14), loc(L - 17, 38), loc(Z + 96, 42), loc(Z + 92, 122), loc(Z - 20, 128), [390, 230], [420, 0]], end = loc(L, 0), on = loc(L, -1); level(c, Fr, [[-430, 0], loc(L, -470), ...coast], [[102, 176], [622, 706]], 'walk', 0xc8c0b4); quay(c, Fr, coast, [1, 2, 3]);
  sea(c, Fr, SEA, [...coast, [420, -500], [1400, -500], [1400, 1500], loc(L, 900)], 0x10264a).material.envMapIntensity = 0.55; c.mirrorY = null; // seen over a wall and from afar: no need for a mirror
  const near = slope(Fr, trail(c, Fr, [[0, a + 10], [b1 - 10, L]]), -1, 24, 150, 40), hill = (X, f) => near(X, f) * smooth((Math.hypot(X - CX, f - CF) - 122) / 60) * smooth(f / 70), up = (s, x) => Math.max(0, hill(...loc(s, x)) - 0.6);
  rise(c, Fr, [-435, 270, 0, 690], 15, hill, [1, 1.05, 0.95], (X, f) => (X - end[0]) * (on[1] - end[1]) - (f - end[1]) * (on[0] - end[0]) < 4);
  for (const [u, v] of [[0, a + 8], [b1 - 8, L]]) c.kerb(u, v, 0, 7);
  c.rail(a - 70, a - 30, -1, 0xd8dce0);

  // ---- The hill: plane trees below, houses above --------------------------------------
  const trees = []; for (const [u, v] of [[4, a - 34], [b1 + 44, L - 4]]) for (let s = u; s < v; s += 9) for (const x of [12, 21, 33, 48, 66]) if (r() < (x < 13 ? 0.55 : 0.8)) { const S = s + r.range(-4, 4), X = -x - r() * 7 - c.hw(s) * 0.5; trees.push([c.mat(S, X, up(S, X) - 0.3, r() * 6), r.range(12, 19) * (x > 30 ? 0.85 : 1), r.pick([0xa8b4c8, 0x98a8b8, 0xb8bcc0])].map((q) => (q.isMatrix4 ? q.clone() : q))); }
  const homes = (s, x, ry) => { const y = up(s, x); c.houses.add(r.pick(['apartman', 'apartman', 'karakoy', 'cumba']), c.mat(s, x, y - 1.6, ry), { seed: r(), xmas: false }); };
  for (const [u, v, l] of [[2, a - 20, 17], [b1 + 66, L - 8, 14]]) for (const x of [84, 106, 130]) for (let s = u + r() * 6; s < v; s += l) homes(s, -x - r() * 5, PI / 2 + r.range(-0.1, 0.1));
  for (let X = 96; X < 400; X += 13.4) for (const f of [26, 52]) c.houses.add(r.pick(['apartman', 'karakoy']), Fr.at(X + r(), f + X * 0.06, -0.1, PI + 0.05), { seed: r(), xmas: false }); // behind the square, beyond the crowd

  // ---- The way to the ground: fans, stalls, smoke -----------------------------------------
  const make = (b) => lamp(b); c.lamps(12, a - 26, 24, { off: 2.2, make }); c.lamps(b1 + 40, L - 6, 25, { off: 1.4, make, skip: (s, sd) => sd > 0 && Math.abs(s - GATE) < 16 }); const smoke = [], seller = (s, sd, off, fn, k = 0) => { const x = sd * (c.hw(s) + off); fn(c.at(s, x, 0.15, -sd * PI / 2)); c.crowd.add(c.mat(s, x + sd * 0.95, 0.15, -sd * PI / 2), 0xf0ece4, 0xf4f2ea, 0.1, -1, { kind: 'idle' }); c.glow(s, x - sd * 0.8, 1.8, 0xffa858, 1.5, 6); if (k) { const e = c.mat(s, x, 1.5).elements; smoke.push([e[12], e[13], e[14], k, 0.7]); } for (let i = 0; i < 4 * Q.crowd; i++) c.crowd.add(c.mat(s + r.range(-2, 2), x - sd * r.range(1.4, 2.4), 0.15, sd * PI / 2 + r.range(-0.5, 0.5)), r.pick(COATS), r.pick(HATS), 0.3, -1, { kind: r.pick(['idle', 'talk']) }); };
  for (const [s, sd, k] of [[16, 1, 0], [30, 1, 1], [44, -1, 0], [58, 1, 1], [72, 1, 2], [84, -1, 1], [92, 1, 0], [112, 1, 1], [128, -1, 0], [Z + 20, -1, 0], [Z + 100, -1, 2]]) seller(s, sd, 5.2, k === 1 ? grill : k ? (b) => cart(b, 0) : corn, k === 1 ? 1.7 : k ? 0 : 1.1); steam(c, smoke);
  const crowd = { coats: COATS, hats: HATS, y: 0.15, summer: true }, guests = []; for (const sd of [-1, 1]) { walkers(c, 4, a - 34, sd, 1.4, 0.4, 2.6, COATS); c.people(4, a - 34, sd, 1.3, 3, 0.75, { ...crowd, amp: 1.5 }); } c.people(4, 120, 1, 8, 26, 2.2, { ...crowd, amp: 1.2, turn: 0.4 }); c.people(4, a - 40, -1, 6, 5, 0.5, { ...crowd, turn: 0.5, mix: ['talk', 'idle'] });
  for (let s = 10; s < a - 36; s += 4.2) { const sd = r() < 0.5 ? -1 : 1; guests.push([s, sd * (c.hw(s) + r.range(1.6, 5)), r() < 0.35 ? r.range(4, 6) : 0]); } for (let i = 0; i < 14; i++) guests.push([r.range(20, 120), r.range(18, 34), r.range(5, 7.5)]); for (let s = b1 + 34; s < Z + 20; s += 5) guests.push([s, r.pick([-1, 1]) * (c.hw(s) + r.range(1.6, 3)), r() < 0.4 ? r.range(4, 6) : 0]);
  { const n = c.g.children.length; stadium(c, guests); const own = c.g.children.slice(n); const INNER = ['tiers', 'scarves', 'cards', 'net', 'pitch', 'streamers', 'band']; c.anims.push((t, dt, s) => { for (const o of own) o.visible = s < b1 + 140 && (s > a - 150 || !INNER.includes(o.name)); /* the walls hide what is inside */ for (const o of c.landmarks) o.visible = s > b1 - 70; /* the palace lies behind it */ c.reach = s < b1 - 40 ? s > a + 40 ? 210 : 420 : Infinity; }); }

  { const e = c.course.ents.find((q) => q.skin === 'club' && q.s > c.s0), n = 10, l = e.l / n; for (let i = 0; i < n; i++) { const y0 = lift(e, i / n), y1 = lift(e, (i + 1) / n), q = Math.atan2(y1 - y0, l); c.at(e.s - c.s0 + (i + 0.5) * l, e.x, 0).box('gloss', 0, (y0 + y1) / 2, 0, e.w + 0.06, 0.06, l / Math.cos(q) + 0.07, [TQ, 0xf4f2ea, AM, 0xf4f2ea][i % 4], 0, 1, q).box('plain', 0, -0.2, 0, e.w + 0.04, (y0 + y1) / 2 + 0.14, l + 0.02, 0x10283a); } } // the ramp in the colours of this ground

  // ---- Along the palace ------------------------------------------------------------------
  for (let s = b1 + 52; s < L - 4; s += 11) { trees.push([c.mat(s, -(c.hw(s) + 5.5), -0.2, r() * 6).clone(), r.range(15, 18), 0xb8bcc4]); if (s > Z - 16 && Math.abs(s - GATE) > 21 && Math.abs(s - TOWER) > 17) trees.push([c.mat(s + 5, c.hw(s) + 5.3, -0.2, r() * 6).clone(), r.range(15, 18), 0xb8bcc4]); } planes(c, trees);
  const land = (n, s, x, y, k) => c.land(n, c.mat(s, x, y, -PI / 2), k); for (let s = Z - 16; s < Z + 95; s += WALL) if (Math.abs(s - GATE) > 21) land('sarayDuvari', s, c.hw(s) + 9, -0.05); for (const s of [Z - 21.6, Z + 98.6]) c.at(s, c.hw(s) + 9, 0, -PI / 2).box('plain', 0, 0, -0.3, 1.5, 6.6, 1.7, 0xf8f0dc).box('plain', 0, 6.6, -0.3, 1.9, 0.3, 2.1, 0xf8f0dc); land('sarayKapisi', GATE, c.hw(GATE) + 17, -0.05); land('saatKulesi', TOWER, c.hw(TOWER) + 17, -0.05); land('saray', Z + 26, 96, 0);
  for (const [s, x, k, q] of [[GATE - 7, 9, 2.4, 10], [GATE + 7, 9, 2.4, 10], [GATE, 12, 1.6, 8], [TOWER, 14, 2.0, 9]]) c.glow(s, c.hw(s) + x, 3.5, 0xffd6a0, k, q); for (let i = 0; i < 40; i++) { const s = Z - 14 + r() * 108, x = r.range(24, 74); c.at(s, x, -0.1); if (i % 3) c.b.cone('plain', 0, 0, 0, r.range(1, 1.7), r.range(7, 12), 0x24402a, 9); else { c.b.ball('plain', 0, 2.5, 0, r.range(2.4, 3.6), 0x2c4a2c, 1, 0.9, 9); } } // cypresses of the garden above the wall
  c.people(Z - 10, L - 6, 1, 1.4, 5, 0.7, { coats: COATS, hats: HATS, y: 0.15, turn: 0.4, amp: 0.8, summer: true }); c.people(Z - 10, L - 6, -1, 1.4, 4, 0.5, { coats: COATS, hats: HATS, y: 0.15, amp: 0.9, summer: true }); walkers(c, Z, L - 8, 1, 4.6, 0.25, 2, COATS);
  for (let s = Z + 101; s < L - 14; s += 4.4) { bench(c.at(s, c.hw(s) + 30, 0.05, PI / 2)); if (r() < 0.7) c.crowd.add(c.mat(s, c.hw(s) + 30, 0.02, PI / 2), r.pick(COATS), r.pick(HATS), 0, -1, { calm: 'sit', loud: 'sit', low: true }); } // benches by the water
  shore(c, F0, [[900, -260, 40], [820, 100, 60], [760, 420, 75], [640, 760, 60], [560, 1100, 70]], 1, { n: 260, lit: 0.8, tint: [0.10, 0.13, 0.12], k: 0.7 });
  c.star(GATE, c.hw(GATE) + 14, 8, 24).star(TOWER, c.hw(TOWER) + 17, 12, 14);
}
