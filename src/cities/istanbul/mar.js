// March: the days before the holiday. Under the vaults of the Spice Bazaar between hills of spice and sweets, and out through the lanes behind it.
import * as THREE from '../../../vendor/three.module.min.js';
import { F } from '../../track.js';
import { Q } from '../../gfx.js';
import { gulls, parasol, stroll } from '../../kit.js';
import { TAU, rng } from '../../util.js';
import { GOODS, SIGNS } from './houses.js';
import { shore, whole } from './far.js';
import { WALL, SPRING, BAY, bays, courses, cupola, many, ribs, shafts, vault } from './bazaar.js';
import { WARES, load, roaster, sheet } from './tahtakale.js';
import { table } from './kule.js';
import { fold, place, quiet } from './yer.js';
import * as I from './kit.js';

const PI = Math.PI, SEA = -2.2, LEAD = 0x74706a, COATS = [0x2a3550, 0x8a3a34, 0x4a6a5a, 0xa8803a, 0x3a3c44, 0x6a4a7a, 0xc8bca4, 0x2a6a7a, 0xb85a34, 0xd8d0c4], HATS = [0x222222, 0xd8c8a8, 0x7a3a4a, 0x3a6a7a, 0xc89a68, 0xe8e0d4, 0x5a4a8a], TOP = 14.6; // TOP: height of the walls under the dome

export const env = { top: 0x4078bc, mid: 0x9cbcdc, hor: 0xf4e4c8, fog: 0xd8d4c8, dens: 0.0016, sun: [60, 30], sunC: 0xffe8c4, sunI: 4.4, hemi: 0.9, hs: 0xb8d0f0, hg: 0xb09878, exp: 1.0, cloud: 0.55, snow: 0, wind: 0.2, win: 0.8, bloom: 0.55 };
export const lights = { carsiIci: { ...env, night: 0.5, top: 0x2a1c14, mid: 0x5a3c28, hor: 0x9a6a44, fog: 0x8a6040, dens: 0.0042, sunC: 0xffe0b0, sunI: 0.5, hemi: 1.05, hs: 0xffdcae, hg: 0x9a6440, cloud: 0, wind: 0, win: 2.2, bloom: 0.8 } };
export const gate = { at: 'kapi', light: 'carsiIci', before: 14, after: 14, until: 'cikis' };
export const road = { snow: 0, wet: 0.2, cobble: true };
export const traits = { dry: true };

export function lay(L) {
  const { T, add, pad, boxes, coins, toys, spot, star, sight, mark, here } = L;
  T.road(76, 40, 0, { w: 8, bank: 0 }); T.road(24, 0, 0, { w: 6.4 }); mark('kapi', here()); T.flags = F.INDOOR; T.road(130, 0, 0, { w: 6.4 }); mark('dua', here()); T.road(70, -86, 0, { bank: 0, w: 6.4 }); T.road(110, 0, 0); T.flags = 0; mark('cikis', here()); T.road(86, 60, 2, { w: 6.4 }); T.road(50, 0, 5); T.road(86, -50, 0); T.road(80, 0, -7, { w: 8 });
  const q = T.marks.kapi - L.base, e = T.marks.cikis - L.base; toys('sack', 50, [-6, -4.6]); boxes(88, [-3.6, -1.2, 1.2, 3.6]); pad(q + 6, 0, 4.6); coins(q + 40, -3, 3, 8, 8); toys('sack', q + 112, [4.4, 5.4]); star(q + 172, 4); coins(e - 90, 3, -3, 7, 8); pad(e - 20, 0, 4.6); boxes(e + 110, [-3.6, -1.2, 1.2, 3.6]); toys('sack', e + 180, [-4.6, -3.2]); coins(e + 180, 3, -3, 6); pad(e + 262, 0, 5); sight(q - 30, q + 130); sight(e - 90, e - 10); spot('simit', 'slow', 4, 76);
  add('part', e + 126, 0, { l: 21, gap: 7, per: 3, calm: 'stroll', loud: ['wave', 'clap', 'idle'], look: 'travel' });
}

export function build(c) {
  quiet(c); c.unmirrored.push(c.g); /* too far for the wet road before it */ const r = c.r, L = c.len, A = c.mark('kapi'), D = c.mark('dua') + 35, E = c.mark('cikis'), M = new THREE.Matrix4(), V = new THREE.Vector3(), sign = I.boards(c), smoke = [];
  const at = (s, x, y = 0, ry = 0) => c.mat(s, x, y, ry).clone(), out = (s, sd, d) => sd * (c.hw(s) + d), wall = (s, sd, d, y = 0) => at(s, out(s, sd, d), y, -sd * PI / 2), man = (m, o, coat = r.pick(COATS)) => c.crowd.add(m, coat, r.pick(HATS), 0.1, -1, o);

  // ---- The square by the water ------------------------------------------------------
  { const w = c.water(SEA, 0x1c4a5e); c.mirrorY = null; c.anims.push((t, dt, s) => { w.visible = s < A + 20; }); }
  c.strip('walk', 0, A + 3, 1, [[-1, -0.1], [30, -0.1], [120, -0.1]], 0xd8d0c4, { step: 5, clamp: true }); c.strip('walk', 0, A + 3, -1, [[-1, -0.1], [12, -0.1], [22, -0.1]], 0xd8d0c4, { step: 5, clamp: true }); c.strip('stone', 0, A + 6, -1, [[21.4, 0.24], [22, 0.24], [22.1, -7]], 0xb8b0a2, { step: 5 }); c.strip('stone', 0, A + 6, -1, [[21.38, -0.1], [21.4, 0.24]], 0xb8b0a2, { step: 5 });
  shore(c, at(0, 0), [[-330, -260, 24], [-350, 0, 40], [-330, 240, 52], [-300, 460, 38]], -1, { n: 150, deep: 130 }); gulls(c, Math.round(16 * Q.crowd), 40, -40, 12);
  for (const sd of [-1, 1]) c.strip('plain', 0, A, sd, [[-0.02, -0.05], [0, 0.14], [0.3, 0.16], [0.32, -0.08]], 0xd0c8b8, { step: 2 });

  // The gate block and the wings of the bazaar in courses of brick and stone, lead domes in a row above
  { const o = { w: 14.6, y: 4.2, rise: 6.6, both: true }, b = c.at(A, 0, 0); courses(b, 25, 17, 6, o); b.box('plain', 0, 17, 0, 26.2, 0.6, 7.4, 0xe8dcc4); b.box('plain', 0, 17.6, 0, 25.6, 0.4, 6.8, LEAD); for (const x of [-7.6, 0, 7.6]) { b.cyl('plain', x, 17.9, 0, 3.1, 3.1, 0.9, 0xd8ccb4, 16); b.ball('plain', x, 18.8, 0, 3, LEAD, 1, 0.75, 20); b.cone('metal', x, 21, 0, 0.12, 1.3, 0xd8a840, 6); }
    for (const x of [-9.7, 9.7]) for (const y of [6.4, 11]) { b.box('plain', x, y - 0.2, 3.05, 2.3, 3.2, 0.2, 0xe8dcc4); b.box('glow', x, y, 3.17, 1.6, 2.6, 0.05, 0xffc880, 0, 0.7); for (const q of [-0.4, 0, 0.4]) b.box('plain', x + q, y, 3.22, 0.07, 2.6, 0.05, 0x3a2a20); } sign.put('BAHARAT', b.local(0, 12.6, 3.3), 7.4, 1.4); for (const x of [-10.6, 10.6]) { b.box('plain', x, 0, 3.4, 1.6, 0.5, 1.2, 0xd8ccb4); I.stick(b, 'plain', [x, 5.4, 3], [x, 5.8, 4.3], 0.05, 0x2a2e30); b.ball('glow', x, 5.5, 4.3, 0.28, 0xffe0a8, 1.6, 1, 10); b.light(x, 5.5, 4.4, 1.6, 0xffd090, 0.8); }
    for (const [x0, x1] of [[-52, -12.4], [12.4, 21.6]]) { const w = x1 - x0, m = (x0 + x1) / 2, h = 9.6, n = Math.max(2, Math.round(w / 5)), b = c.at(A, m, 0); courses(b, w, h, 5); b.box('plain', 0, h, -0.6, w + 0.6, 0.4, 6, 0xe8dcc4);
      for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; b.cyl('plain', x, h + 0.3, -1, 2, 2, 0.7, 0xd8ccb4, 14); b.ball('plain', x, h + 1, -1, 1.95, LEAD, 1, 0.75, 14); b.box('glow', x, 0.5, 1.93, 3.2, 2.9, 0.05, 0xffc078, 0, 0.6); b.box('plain', x, 0, 1.95, 3.4, 0.6, 0.5, 0x5a3a26); for (const q of [-1.7, 0, 1.7]) b.box('plain', x + q, 0, 1.98, 0.12, 3.5, 0.14, 0x4a3020); for (let q = 0; q < 8; q++) b.box('two', x - 1.75 + (q + 0.5) * 0.4375, 3.5, 2.8, 0.4375, 0.04, 1.9, q % 2 ? 0xf0e8d8 : [0xb83a24, 0x2a6a5a, 0xc88a28][i % 3], 0, 1, 0.3); for (const q of [-0.75, 0.75]) { b.box('plain', x + q, 5.6, 1.92, 1.15, 2, 0.12, 0xe8dcc4); b.box('glow', x + q, 5.75, 1.98, 0.75, 1.65, 0.05, 0xffd090, 0, 0.5); } } }
  }
  // Houses around the square on the right, a second row up the slope behind them
  for (let i = 0; i < 9; i++) { c.houses.add(r.pick(['han', 'karakoy', 'dukkan']), at(6 + i * 13.5, 66, -0.1, -PI / 2), { seed: r(), xmas: false }); c.houses.add(r.pick(['apartman', 'karakoy']), at(i * 15, 90, 6, -PI / 2), { seed: r(), xmas: false }); if (i < 4) c.houses.add(r.pick(['han', 'dukkan', 'karakoy']), at(A + 14, 29 + i * 13, -0.1), { seed: r(), xmas: false }); if (i < 6) c.houses.add('apartman', at(A + 42, 28 + i * 14, 7), { seed: r(), xmas: false }); }
  place(c, (s) => s < A + 40, () => {
    // Flowers, seedlings and seeds before the wall on the right, a cart, trees, pigeons
    const bed = (q, low, g) => { for (let k = 0; k < 3; k++) { q.box('gloss', 0, 0, 0.7 - k * 0.6, 4.6, 0.3 + k * 0.28, 0.58, 0x7a5a3c); for (let i = 0; i < (low ? 5 : 11); i++) { const x = -2.1 + i * (low ? 1.05 : 0.42), y = 0.3 + k * 0.28, col = g.pick([0xe83a5a, 0xf8d030, 0xf0f0ea, 0x8a4ac0, 0xf08a2a, 0xf07ab0]); q.cyl('gloss', x, y, 0.7 - k * 0.6, 0.11, 0.15, 0.2, 0xb05a34, low ? 5 : 8); q.ball('gloss', x, y + 0.32, 0.7 - k * 0.6, 0.19, 0x3f8a34, 1, 0.85, low ? 5 : 7); for (let j = 0; j < (low ? 1 : 5); j++) q.ball('gloss', x + Math.cos(j * 1.26) * 0.12, y + 0.45 + (j % 2) * 0.05, 0.7 - k * 0.6 + Math.sin(j * 1.26) * 0.12, low ? 0.15 : 0.065, col, 1.1, 0.8, 5); } } for (let i = 0; i < (low ? 3 : 9); i++) q.box('gloss', -2.4 + i * (low ? 2.3 : 0.58), 2.45, 0.3, low ? 2.2 : 0.58, 0.04, 2.4, i % 2 ? 0xf0e8d8 : 0x3a8a4a, 0, 1, 0.16); for (const x of [-2.4, 2.4]) q.box('gloss', x, 0, -0.7, 0.07, 2.7, 0.07, 0x4a3a2c); };
    { const l = []; for (const [s, x, ry] of [[20, 16, -1.4], [28, 17, -1.4], [40, 18, -1.3], [48, 19, -1.2], [66, 17, -0.9], [74, 18, -0.7], [80, 24, -0.3], [82, 31, 0], [82, 38, 0], [44, -15, 1.4], [58, -14.5, 1.5], [70, -14.5, 1.6]]) { l.push([at(s, x, -0.06, ry), 0xffffff]); man(at(s, x, -0.05, ry).multiply(M.makeTranslation(0.4, 0, -1.5)), { kind: 'talk' }); for (let i = 0; i < 2; i++) man(at(s, x, -0.05, ry + PI).multiply(M.makeTranslation(-0.8 + i * 1.4, 0, -2.1 - r())), { kind: r() < 0.5 ? 'bag' : 'idle' }); } many(c, (b, low) => bed(b, low, rng(8)), l, true, 26); }
    for (const [s, sd, k] of [[12, 1, 0], [34, -1, 1], [60, 1, 0]]) { const b = c.b.at(wall(s, sd, 4.4, -0.05)); I.cart(b, k); sign.put(k ? 'KESTANE' : 'SICAK SİMİT', b.local(0, 0.72, 0.52), 1.7, 0.36); if (k) smoke.push([...V.set(0.1, 1.5, 0).applyMatrix4(b.m).toArray(), 1, 0.3]); man(wall(s, sd, 5.4, -0.05), { kind: 'talk' }); }
    for (const [s, x] of [[6, 24], [32, 30], [58, 32], [22, -17], [52, -18.5], [80, -17]]) c.put('linden', s, x, -0.1, r() * 6, { snow: false }); for (let i = 0; i < 70; i++) { const g = r() * TAU, d = 1.5 + r() * 6, b = c.at(30 + Math.cos(g) * d, 13 + Math.sin(g) * d * 0.6, -0.05, r() * TAU), col = r.pick([0x7c828e, 0x8e949e, 0x5e646e, 0xb8b4b0]); b.ball('plain', 0, 0.13, 0, 0.1, col, 1, 0.85, 6); b.ball('plain', 0, r() < 0.4 ? 0.06 : 0.25, 0.1, 0.05, 0x4a5a5c, 1, 1, 5); }
    // By the quay on the left: tea under parasols, a baker's cart, two boats with their nets
    for (let i = 0; i < 10; i++) { const s = 5 + (i >> 1) * 7.4, d = i % 2 ? 9.2 : 5.4, m = at(s + (i % 2) * 2.6, out(s, -1, d), -0.05, i); if (i % 3 < 2) parasol(c.b.at(m), 0, 0, [0xc8402a, 0x2f7f8c][i % 3]); table(c.b.at(m), r); for (let k = 0; k < 3; k++) if (r() < 0.8) { const g = k * 2.1 + r() * 0.4; man(m.clone().multiply(new THREE.Matrix4().makeRotationY(g + PI).setPosition(Math.sin(g) * 0.78, -0.02, Math.cos(g) * 0.78)), { calm: 'sit', loud: 'sit', low: true }); } }
    { const b = c.b.at(wall(43, -1, 5, -0.05)); I.cart(b, 0); sign.put('FIRIN', b.local(0, 0.72, 0.52), 1.7, 0.36); man(wall(43, -1, 6, -0.05), { kind: 'talk' }, 0xf0ece4); for (const s of [12, 34, 56]) I.fishBoat(c.at(s, out(s, -1, 24.6), SEA + 0.1, r.range(-0.06, 0.06))); }
    c.people(0, A - 14, 1, 1.4, 12, 1.0, { coats: COATS, hats: HATS, amp: 0.1, turn: 0.5, y: -0.05, mix: ['bag', 'talk', 'idle', 'bag'] }); c.people(0, A - 8, -1, 1.4, 9, 0.6, { coats: COATS, hats: HATS, amp: 0.1, turn: 0.5, y: -0.05, mix: ['bag', 'talk', 'idle'] }); for (const sd of [-1, 1]) stroll(c, 4, A - 8, sd, 2, 0.12, { w: 5, y: -0.05, coats: COATS, hats: HATS });
    fold(c, { metal: 'gloss' }); whole(c, 'glow');
  });

  // From February one only sees the light in the gate; what lies round the corner waits until the corner is near
  place(c, (s) => s > -12 && s < E + 90, () => {
    // ---- The hall ------------------------------------------------------------------------
    const a = A + 3, b = E - 3, d0 = D - 13, d1 = D + 13; c.both('walk', a - 3, b + 3, [[0, 0.02], [WALL + 0.4, 0.03], [WALL + 3.2, 0.03]], 0xc8b49c, { step: 3 }); for (const sd of [-1, 1]) c.strip('plain', a, b, sd, [[-0.02, -0.03], [0.02, 0.13], [0.3, 0.13], [0.32, 0.02]], 0xe0d0b4, { step: 2 });
    vault(c, a, d0); vault(c, d1, b); cupola(c, d0, d1, TOP); const list = []; for (let s = a + 0.3; s < d0; s += BAY * 2) list.push(s); for (let s = b - 0.3; s > d1; s -= BAY * 2) list.push(s); list.push(d0, d1); ribs(c, list);
    const places = bays(c, a, b, (s, sd) => sd > 0 && Math.abs(s - D) < 5, D), TEXT = [['BAHARAT', 'KURU KAHVE'], ['LOKUM', 'ŞEKERCİ', 'BAKLAVA'], ['BAHARAT', 'ŞEKERCİ'], ['ÇAY OCAĞI', 'KURU KAHVE'], [], ['BAHARAT', 'TURŞUCU']];
    places.forEach(([m, k, sd, s], i) => { if (TEXT[k].length) sign.put(TEXT[k][i % TEXT[k].length], m.clone().multiply(M.makeTranslation(0, 3.72, 0.16)), 3.4, 0.64); man(m.clone().multiply(M.makeTranslation(r.range(-1.4, 1.4), 0.35, k === 4 ? -1 : -1.55)), { kind: r() < 0.6 ? 'talk' : 'idle' }, r.pick([0xf0ece4, 0x7a1c24, 0x2a4a3a, 0xe8d8b8])); c.glow(s, sd * (c.hw(s) + 1), 2.4, 0xffb870, 1.5, 6.5); });
    shafts(c, places.filter(([, , sd, s], i) => sd > 0 && i % 3 === 0 && Math.abs(s - D) > 16).map(([, , sd, s]) => [s, sd]));
    for (const sd of [-1, 1]) c.people(a, b, sd, 0.45, 0.75, 0.42, { coats: COATS, hats: HATS, amp: 0.1, turn: -0.2, y: 0.06, mix: ['bag', 'talk', 'idle', 'bag'] }); // between the lane and the counters
    // Lamps on chains down the middle of the vault, and a wooden balcony high on the outer wall of the corner
    for (const s of list) if (Math.abs(s - D) > 14) { const q = c.at(s, 0, 0); for (const x of [-3.4, 0, 3.4]) { const y = 8.2 + (x ? 0 : 0.5), top = SPRING + (x ? 4.8 : 5.2); I.stick(q, 'metal', [x, y, 0], [x, top, 0], 0.018, 0x5a4a30, 0.018, 3); q.torus('metal', x, y, 0, 0.62, 0.035, 0xd8a840, 1, 0, PI / 2, 18); for (let i = 0; i < 7; i++) { const g = i / 7 * TAU; q.ball('glow', x + Math.cos(g) * 0.62, y - 0.1, Math.sin(g) * 0.62, 0.075, 0xffdc98, 2.4, 1.3, 6); } q.light(x, y, 0, 2.6, 0xffc070, 0.55); } }
    { const q = c.b.at(wall(D, 1, WALL - 0.1, 5.2)); for (let i = 0; i < 5; i++) q.cyl('plain', 0, -0.35 * i - 0.35, 0.2, 1.9 - i * 0.36, 2.2 - i * 0.36, 0.36, i % 2 ? 0x6a4428 : 0x8a5a34, 8); q.cyl('plain', 0, 0, 0.2, 2.3, 2.3, 0.18, 0x5a3822, 8); for (let i = 0; i < 9; i++) { const g = -PI / 2 + i * PI / 8 + PI / 2, x = Math.cos(g - 0) * 2.1, z = Math.sin(g) * 2.1 + 0.2; q.box('plain', x, 0.18, z, 0.12, 2.9, 0.12, 0x7a4c2c); q.box('plain', x * 0.98, 0.18, z, 0.5, 0.9, 0.06, 0x8a5a34, -g + PI / 2); } q.cyl('plain', 0, 3.05, 0.2, 2.6, 2.5, 0.25, 0x5a3822, 8); q.cone('plain', 0, 3.3, 0.2, 2.4, 1.6, LEAD, 8); q.light(0, 2.4, 1.4, 2.4, 0xffd090, 0.9); }
    // Way out: the same gate from inside
    courses(c.at(E, 0, 0), 25, 16, 6, { w: 13.8, y: 4, rise: 6, both: true });
  });

  place(c, (s) => s > A + 60, () => {
    // ---- The lanes behind ------------------------------------------------------------------
    c.both('walk', E + 2, L, [[0.3, 0.12], [2.6, 0.13], [6, 0.1]], 0xb8aca0, { step: 3 }); c.both('plain', E + 2, L, [[-0.02, -0.05], [0, 0.12], [0.28, 0.14], [0.3, 0.12]], 0xa8a098, { step: 2 }); c.both('walk', E - 4, L, [[4, 0.1], [22, 0], [40, -0.3]], 0xa89c90, { step: 6, clamp: true });
    const n0 = c.houses.list.length, KIN = ['han', 'dukkan', 'dukkan', 'cumba', 'dukkan', 'karakoy']; c.street(E + 5, L - 34, -1, 3.4, { kinds: KIN, xmas: false, jit: 0.3, y: 0.05 }); c.street(E + 5, L - 34, 1, 3.4, { kinds: KIN, xmas: false, jit: 0.3, y: 0.05 }); const first = c.houses.list.slice(n0);
    for (const h of first) c.b.at(h.m).box('stone', 0, -4, 0, { han: 14, dukkan: 8, cumba: 9, karakoy: 14 }[h.kind], 4.1, 12, 0xb8a898); c.street(E + 60, L - 60, 1, 24, { kinds: ['dukkan', 'apartman', 'karakoy'], xmas: false, y: 5, gap: 3 }); c.street(E + 20, L - 90, -1, 26, { kinds: ['dukkan', 'apartman'], xmas: false, y: 4, gap: 4 });
    { let i = 3; const at3 = { ...SIGNS, dukkan: [[0.2, 3.35, 5.6]], han: [[0, 4.95, 5]] }; for (const h of first) { const [shop, name] = GOODS[i++ % GOODS.length]; h.b[3] += shop - h.b[3] % 16; if (Math.hypot(...h.m.elements.slice(8, 11)) > 0.5) for (const [x, y, w] of at3[h.kind]) sign.put(name, c.b.at(h.m).local(x, y - 0.3, 6.36), w, 0.66); } }
    const W = WARES.map(() => []), R0 = E + 62; { let k = 0; for (const sd of [-1, 1]) for (let s = E + 9 + (sd > 0 ? 2 : 0); s < L - 40; s += 6.6) { if (sd > 0 && Math.abs(s - R0) < 7) continue; const y = c.mat(s, 0).elements[13], tilt = Math.abs(c.mat(s + 2, 0).elements[13] - y) > 0.12; W[(k * 5 + (sd > 0 ? 2 : 0)) % 6].push([wall(s, sd, 3, tilt ? 0.02 : 0.1).clone(), 0xffffff]); k++; man(wall(s + r.range(-1.5, 1.5), sd, 3.4, 0.12), { kind: r.pick(['talk', 'idle']) }); if (k % 3 === 0) c.glow(s, out(s, sd, 1), 2.2, 0xffc890, 0.7, 5); } W.forEach((l, i) => many(c, (b, low) => WARES[i](b, low, rng(i * 31 + 9)), l, true, 26)); }
    { const b = c.b.at(wall(R0, 1, 3.6, 0.1)); roaster(b); for (const [x, y, z, k] of [[-2, 5.4, -0.8, 2.6], [-1.5, 2.4, -0.4, 1.2], [-2, 5.8, -0.8, 2.2]]) smoke.push([...V.set(x, y, z).applyMatrix4(b.m).toArray(), k, 0.25]); sign.put('KURU KAHVE', b.local(0, 3.6, -1), 5.4, 1); for (let i = 0; i < 9; i++) man(wall(R0 + 3 + i * 0.75, 1, 1.2 + r() * 0.3, 0.12).multiply(M.makeRotationY(PI / 2 + r.range(-0.4, 0.4))), { kind: r.pick(['idle', 'talk', 'bag']) }); man(wall(R0, 1, 4.1, 0.12), { kind: 'talk' }, 0xf0ece4); }
    // Cloth against the sun, wires with lamps, porters and hand carts, a ginger cat
    for (let s = E + 16, i = 0; s < L - 44; s += 15, i++) { const w0 = out(s, -1, 3.6), w1 = out(s, 1, 3.6), l = i % 2, b = c.at(s, 0, 0.1); sheet(b, [l ? w0 : -1, l ? 5.6 : 7, 0], [l ? 1 : w1, l ? 7 : 5.6, 0], 3.6, r.pick([[0xe8dcc0, 0xd85a34], [0x3a8a9a, 0xe8dcc0], [0xe8b840, 0xf0e8d0], [0xe8dcc0]])); b.string([w0, 6.2, 5], [w1, 6.4, 5], 14, 0.8, [0xffe0a0], 0.4, 1); }
    for (const [s, sd, k] of [[E + 22, 1, 1], [E + 44, -1, 0], [E + 84, 1, 0], [E + 96, -1, 1], [E + 170, 1, 0], [E + 200, -1, 1], [E + 232, 1, 0]]) { const m = k ? wall(s, sd, 1.3, 0.12).multiply(M.makeRotationY(PI / 2)) : at(s, out(s, sd, 1.25), 0.12, PI + r.range(-0.3, 0.3)); load(c.b.at(m), r, k); man(k ? m.clone().multiply(M.makeTranslation(0, 0, -2.2)) : m, { kind: 'idle' }, r.pick([0x5a6a8a, 0x8a6a4a, 0x4a5a4a])); }
    for (const sd of [-1, 1]) { c.people(E + 6, L - 36, sd, 0.7, 1.1, 0.5, { coats: COATS, hats: HATS, amp: 0.1, turn: 0.5, y: 0.13, mix: ['bag', 'talk', 'bag', 'idle'] }); stroll(c, E + 8, L - 40, sd, 0.7, 0.14, { w: 1, coats: COATS, hats: HATS }); }
  });
  // Süleymaniye on its hill over the roofs, seen where the lane climbs
  { const m = at(E + 132, 24, 24).multiply(M.makeTranslation(0, 0, -190)), e = m.elements; c.land('suleymaniye', m); c.b.at(M.makeTranslation(e[12], -4, e[14]).clone()).ball('lawn', 0, 0, 0, 105, 0x8a9a5c, 1, 0.3, 28); for (let i = 0; i < 26; i++) { const g = r() * TAU, d = r.range(62, 92), x = Math.cos(g) * d, z = Math.sin(g) * d; c.houses.add(r.pick(['cumba', 'apartman', 'dukkan']), M.makeRotationY(Math.atan2(x, z)).setPosition(e[12] + x, -6 + 31.5 * Math.sqrt(1 - (d / 105) ** 2), e[14] + z).clone(), { seed: r(), xmas: false }); } }
  sign.done(); fold(c, { metal: 'gloss' }); I.steam(c, smoke); c.star(50, 6, 5, 90); c.star(A, 0, 8, 60); c.star(A + 70, 0, 5, 75); c.star(D, 0, 8, 60); c.star(E - 50, 0, 5, 70); c.star(E + 50, 0, 6, 70); c.star(E + 150, 0, 6, 80); c.star(E + 230, 0, 6, 60);
}
