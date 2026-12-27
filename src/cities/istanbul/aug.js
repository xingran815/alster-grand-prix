// August: jets draw red and white over the Bosphorus, and the karts cross from Asia to Europe through the air below them.
import * as THREE from '../../../vendor/three.module.min.js';
import { F } from '../../track.js';
import { Q } from '../../gfx.js';
import { SUM, gulls, parasol } from '../../kit.js';
import { lerp, smooth } from '../../util.js';
import { shore, whole, within } from './far.js';
import { bench, frame, lamp, milky, quay, rise, sea, walkers } from './land.js';
import { nearest } from './nearest.js';
import { planes } from './planes.js';
import { EDGE } from './salacak.js';
import { cart, stick } from './kit.js';
import { shops } from './dukkan.js';
import { cloths, handFlags } from './bayrak.js';
import { airShow } from './jets.js';
import { arrows, trestle } from './rampa.js';
import { angler, inland, quays } from './halic.js';
import { skiff } from './tekne.js';
import { corn, ices } from './stalls.js';
import { EARTH, GALATA, PARK, TOWN, across, cut, front, marketBend, town, townHill, world } from './karakoy.js';
import { fold, ground } from './yer.js';
import { horizon, off, oldTown, traffic } from './bogaz.js';

const { BRIDGE } = F, PI = Math.PI, SEA = -2.2;

export const env = { top: 0x1660c0, mid: 0x64acec, hor: 0xe8f0f0, fog: 0xc4dce8, dens: 0.0006, sun: [100, 36], sunC: 0xfff0d0, sunI: 6.0, hemi: 0.85, hs: 0xa8d0fa, hg: 0xa8b0a0, exp: 0.97, cloud: 0.3, snow: 0, wind: 0.1, win: 0.1, bloom: 0.45 };
export const road = { snow: 0, wet: 0, lines: 0 };
export const traits = { dry: true, dusty: true };

export function lay(L) {
  const { T, add, pad, boxes, coins, star, sight, mark, here } = L;
  T.road(100, 0, 0, { w: 9 }); T.road(80, 44, 3); T.flags = BRIDGE; T.road(100, 0, 16); T.road(140, -96, 9, { bank: 1.2 }); T.road(50, 0, 4); const lip = here() + 64; T.leap({ ramp: 64, deg: 40, vmin: 57, g: 9, w: 10, land: 120, flat: 52, fall: 0.32, dip: 6, glide: 0.58, side: -1, drop: -30 }); mark('avrupa', here()); T.flags = 0; T.road(60, 0, -2); T.road(90, -48, 0, { w: 8.5 }); T.road(80, 0, 0);
  const q = T.marks.avrupa - L.base; coins(40, -4, 4, 7); boxes(110); pad(196, 0, 6); coins(300, -4, -4, 8, 9); boxes(lip - 190); pad(lip - 130, 0, 6); pad(lip - 84, 0, 7); pad(lip - 46, 0, 9); coins(lip + 40, 0, 0, 6, 16); star(q - 60, -3, 3.5); coins(q + 70, 4, -4, 7); boxes(q + 180); sight(10, 170); for (const s of [20, q + 30, q + 120]) add('cue', s, 0, { what: 'cheerwave', strength: 0.8 });
}

// Shores in the frame of the first metres, [X, f]: Asia below the ramp
const ASIA = [[-24, 108], [-27, 200], [-29, 330], [-30, 440], [-14, 540], [6, 640], [14, 760]], SHOW = [0xf4f2ec, 0xd8202a, 0xf4f2ec, 0xe04038, ...SUM];

export function build(c) {
  c.ahead = 850; /* the harbour of September belongs to the great view of the leap */ const r = c.r, L = c.len, Fr = frame(c), { F0, loc } = Fr, G = c.T.gaps.find((g) => g.s0 > c.s0 && g.s0 < c.s0 + L), lip = G.s0 - c.s0, land = G.s1 - c.s0, Q0 = land + 72, P = new THREE.Vector3(), crowd = { coats: SHOW, y: 0.16, summer: true }, spots = (a, b, d) => Array.from({ length: Math.ceil((b - a) / d) + 1 }, (_, i) => Math.min(b, a + i * d));

  // ---- Water ---------------------------------------------------------------------------------
  const group = (name) => { const g = new THREE.Group(); g.name = name; c.g.add(g); return g; }, aside = (fn, g = far) => within(c, g, fn), far = group('far'), hills = group('asia'), strait = group('strait'), behind = group('behind'), next = group('next');
  c.anims.push((t, dt, s) => { const july = s < -100, bend = s < land + 220; // round the first bend of Europe the land and the water in the north lie behind the kart
    hills.visible = bend; far.visible = !july; strait.visible = bend && !july; behind.visible = s > 150 && s < land + 60; next.visible = s > 100 && s < L - c.ahead; }); // far: only for the great view; next: what September builds itself as soon as it is there
  const water = sea(c, Fr, SEA, [[-2600, 0], ...marketBend(c, Fr, 0, L), ...cut(Fr, 0, [[1212, 1154, () => 2], [1154, 1268, (s) => -(c.hw(s) + EDGE)], [1268, 1212, () => 2]]), [2000, 0], [2000, 2600], [-2600, 2600]], 0x2a98a0, {}); milky(water, [0.012, 0.10, 0.19], [0.02, 0.20, 0.30], [[0.02, 0.17, 0.24], [0.07, 0.36, 0.40], F0]); c.waterMesh = c.mirrorY = null;
  // July is gone when the karts fly: for those who look back its water and its coast go on as hills with small houses
  aside(() => { const m = water.clone(); m.geometry = new THREE.PlaneGeometry(4600, 1700).rotateX(-PI / 2).translate(-300, 0, 850).applyMatrix4(F0); c.g.add(m); shore(c, F0, [[-420, -900, 60], [-240, -720, 64], [-160, -570, 56], [-84, -440, 60], [-100, -260, 52], [-60, -110, 46], [-24, 4, 30]], 1, { tint: [0.17, 0.27, 0.10], lit: 0, n: 220 }); }, behind);

  // ---- Asia: the promenade, and a hill that carries the road up to the ramp ----------------------
  const UP = 432, near = nearest(c, 0, lip), foot = (s, y) => (s < UP ? y : lerp(y, 2, smooth((s - UP) / 88)));
  const asia = (X, f) => { P.set(X, 0, -f).applyMatrix4(F0); const [d, x, y, s, hw] = near(P.x, P.z), e = f < 108 ? X + 22 + hw - 9 : off(ASIA, X, f); if (e < 0) return -6; const g = foot(s, y) - (d < hw + 12 ? 0.75 : 0.1) + 0.6, m = Math.max(0, d - hw - 12); if (x < 0 || s > lip - 2) return lerp(0.9, g, x < 0 ? 1 - smooth(m / (m + e + 0.1)) ** 0.8 : smooth(e / 50)) + (x > 0 ? 30 * smooth((e - 60) / 150) : 0); return lerp(0.9, g + 44 * smooth((d - 34) / 120), smooth(e / 34)); };
  const high = (X, f) => asia(X, f) - 0.6, on = (s, x, dy = 0, ry = 0) => { const [X, f] = loc(s, x), e = c.mat(s, x, 0, ry), y = Math.abs(x) < c.hw(s) + 11 && s < UP ? e.elements[13] : high(X, f); e.elements[13] = y + dy; return e.clone(); };
  aside(() => rise(c, Fr, [-32, 460, 0, 780], 7, (X, f) => (f < 100 && X < 38 ? -9 : asia(X, f)), [0.98, 0.96, 0.56]), hills);
  c.kerb(0, lip - 64, 0, 5); { const pts = spots(0, 104, 8); c.strip('walk', 0, 108, -1, [[4.9, 0.16], [9, 0.1], [EDGE, 0]], 0xe0d4bc, { step: 3 }); quay(c, Fr, [...ASIA.toReversed(), ...pts.reverse().map((s) => loc(s, -(c.hw(s) + EDGE)))], Array.from({ length: 13 }, (_, i) => i + 6), 0); c.strip('walk', 0, 128, 1, [[4.9, 0.17], [12, 0.05], [20, -0.02], [31, -0.1]], 0xdccfb8, { step: 4 }); }
  for (const sd of [-1, 1]) c.strip('lawn', sd < 0 ? 104 : 126, UP + 4, sd, [[4.9, 0.18], [8, 0.06], [12, -0.1], [15, -1.1]], 0xf4f4a8, { step: 3, clamp: true });
  trestle(c, UP, lip - 0.4, (s, x) => high(...loc(s, x)));

  // ---- Europe: a slope of steel over the water, a quay, the street below the hill of Galata -----------------
  const hill = townHill(c, land + 116, L + 170), trees = [], E = c.mat(L, 0).elements.slice(12), dE = c.dir(L - 1), over = (x, z) => (x - E[0]) * dE.x + (z - E[2]) * dE.z, slip = nearest(c, land + 50, land + 118), palace = (x, z) => x < -2130 && x > -2380 && z < -1212, green = (x, z) => palace(x, z) || slip(x, z)[0] < 40 && hill.near(x, z)[0] > 26, look = world([-150, 560]), OURS = [-2540, -1990, -1290, -920]; // over: metres beyond the end of the stretch
  town(c, hill, OURS, { ok: (x, z, m) => over(x, z) < m - 8 * (m === 0), busy: green, lawn: palace, look, full: (x) => x > -2300, trees, ends: [false, true] }); quays(c, TOWN, 0, 6); quays(c, [...TOWN.slice(19), TOWN[0]], 0, 4);
  { const EDGE_N = [-2540, -1990, -1326, -1290], on = (k, up) => (x, z) => (k(x, z) ? hill.high(x, z) + up : null); ground(c, EDGE_N, 9, on(() => true, 0), 'walk', EARTH, [false, false]); ground(c, EDGE_N, 9, on((x, z) => palace(x, z) && inland(TOWN, x, z) > 1, 0.15), 'lawn', PARK, [false, false]); } // the last metres of the land up to its quay
  c.strip('walk', land + 117, L, -1, [[4.9, 0.16], [9, 0.1], [EDGE + 0.6, 0]], 0xd8ccb4, { step: 3 }); c.strip('walk', land + 117, L, 1, [[4.9, 0.17], [12, 0.05], [24, -0.1]], 0xd4c8b0, { step: 3 });
  trestle(c, land + 0.6, land + 116, (s) => (s > Q0 ? 0 : SEA - 3), 10); c.kerb(land + 118, L, 0, 5);

  // ---- The great view: old city, Maiden's Tower, Galata, Dolmabahçe, the bridge, ships, jets -------------------
  const TOWER = [GALATA[0], hill.high(...GALATA) - 1, GALATA[1]];
  aside(() => { oldTown(c, Fr); horizon(c, Fr, [-150, 560], 2250, -200, 90); c.land('kizKulesi', Fr.at(-290, 530, SEA, PI / 2)); const tower = c.land('galata', new THREE.Matrix4().makeScale(1.5, 1.5, 1.5).setPosition(...TOWER)).parent; c.anims.push((t, dt, s) => { tower.visible = s < 1300; }); // from there on it is the one of October
  });
  aside(() => {
    c.land('saray', Fr.at(-352, 950, -0.1, PI / 2)); c.land('saatKulesi', Fr.at(-342, 848, -0.1, PI / 2)); c.land('kopru', Fr.at(-300, 1450, SEA));
    const SUN = { tint: [0.17, 0.27, 0.10], lit: 0 }; shore(c, F0, [[-392, 1200, 60], [-420, 1260, 64], [-540, 1460, 74], [-640, 1800, 86], [-560, 2150, 96]], -1, { ...SUN, n: 330 }); shore(c, F0, [[14, 760, 40], [20, 960, 50], [-10, 1200, 60], [-60, 1460, 70], [-40, 1850, 84], [-300, 2150, 90]], 1, { ...SUN, n: 260 }); }, strait);
  aside(() => { town(c, hill, [-2540, -1990, -1000, -730], { ok: (x, z, m) => over(x, z) > -m, look, full: () => false, trees }); across(c, () => false, 0); quays(c, TOWN, 12, 15); quays(c, TOWN, 16, 19); }, next);
  const boat = (a, b, v, kind, at) => ({ a, b, v, kind, at }), ways = [boat([-70, 180], [-470, 560], 6, 0, 0.35), boat([-90, 720], [-460, 60], 6.5, 0, 0.22), boat([-470, 702], [-780, 696], 4, 0, 0.1), boat([-60, 860], [-300, 1240], 6, 0, 0.3), boat([-150, 1500], [-260, -200], 5, 1, 0.395), boat([-90, 1050], [-190, 1900], 5, 1, 0.3)]; for (let i = 0; i < 15; i++) { const X = i < 11 ? r.range(-440, -70) : r.range(-300, -60), f = i < 11 ? r.range(60, 460) : r.range(620, 1000), a = r() * 6; ways.push(boat([X, f], [X + Math.sin(a) * 90, f + Math.cos(a) * 90], 2.2, 2, r())); } traffic(c, Fr, SEA, ways, (s) => s > -100 && s < land + 190);
  { const loop = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI * 2, k = Math.sin(a) * 66 + i * 5; return [-900 - k * 0.95, 190 - Math.cos(a) * 66, 1000 - k * 0.3]; }); airShow(c, F0, [
    { pts: [[-330, 62, -320], [-210, 58, 40], [-90, 66, 420], [80, 110, 900], [330, 210, 1500]], from: 30, to: 210, end: 360, wedge: true, life: 1100 },
    { pts: [[330, 190, 900], [100, 166, 830], [-130, 157, 770], [-330, 158, 680], [-480, 166, 520], [-600, 190, 260], [-660, 240, -80]], from: 590, to: 880, end: 1330, wedge: true, life: 1500 },
    { pts: [[-420, 150, 1210], [-640, 128, 1080], [-790, 122, 1034], ...loop, [-1160, 170, 900], [-1330, 260, 820]], from: 900, to: 1200, end: 1430, life: 1500 }]); }

  // ---- Houses and trees --------------------------------------------------------------------------
  const sign = shops(c), flat = (...q) => c.mat(...q).clone(); front(c, sign, 4, 100, 19, ['cumba', 'cumba', 'karakoy']); front(c, sign, land + 176, L - 1, 19, ['karakoy', 'apartman', 'karakoy', 'cumba']); sign.done();
  for (let s = 126; s < UP + 4; s += r.range(10.5, 13)) c.houses.add(r.pick(['cumba', 'cumba', 'apartman']), on(s, c.hw(s) + 21, -1.6, -PI / 2), { seed: r(), xmas: false });
  for (const x of [54, 78, 104, 132]) for (let s = 4 + r() * 6; s < UP + 40; s += r.range(14, 18) * (s > 270 ? 0.72 : 1)) c.houses.add(r.pick(['cumba', 'cumba', 'apartman', 'karakoy']), on(s, x + r() * 6, -1.8, -PI / 2 + r.range(-0.12, 0.12)), { seed: r(), xmas: false });
  const tree = (m, h) => trees.push([m, h, r.pick([0xd0dcc0, 0xbcccac, 0xccd4b4])]); for (let s = 14; s < 104; s += 14) tree(flat(s, c.hw(s) + 6.6, -0.1, r() * 6), r.range(12, 15)); for (let s = 190; s < UP; s += 17) tree(on(s, c.hw(s) + 9 + r() * 3, -0.2, r() * 6), r.range(9, 13)); for (const [s, x] of [[126, 13], [140, 20], [146, 12], [160, 21], [164, 13]]) tree(flat(land + s, c.hw(land + s) + x, -0.1, r() * 6), r.range(11, 14)); for (let s = land + 180; s < L - 4; s += 14) tree(flat(s, c.hw(s) + 6.4, -0.1, r() * 6), r.range(11, 14));
  for (let i = 0; i < 44; i++) { const s = r.range(120, UP + 40); tree(on(s, r.range(40, 150), -0.4, r() * 6), r.range(8, 13)); } for (let i = 0; i < 26; i++) { const X = r.range(-20, 70), f = r.range(170, 360), y = high(X, f); if (off(ASIA, X, f) > 8 && near(...((e) => [e[12], e[14]])(Fr.at(X, f).elements))[0] > 34) tree(Fr.at(X, f, y - 0.3, r() * 6), r.range(6, 9)); } for (let i = 0; i < 30; i++) { const X = -396 - r() * 44, f = r.range(800, 1070), [x, z] = world([X, f]); if (palace(x, z)) tree(new THREE.Matrix4().makeRotationY(r() * 6).setPosition(x, hill.high(x, z) - 0.2, z), r.range(11, 17)); }

  // ---- People with flags; benches, tea and corn ----------------------------------------------------------
  c.signAtlas = handFlags(); const flags = { ...crowd, signs: 0.5, nSigns: 1 }, person = (m, how = 'cheer') => c.crowd.add(m, r.pick(SHOW), r.pick(SUM), r() < 0.5 ? 1 : 0.6, r() < 0.45 ? 0 : -1, { summer: true, ...(how === 'sit' ? { calm: 'sit', loud: 'sit', low: true } : {}) });
  for (const sd of [-1, 1]) { c.people(6, 108, sd, 0.9, 2.4, 0.8, flags); c.people(108, UP, sd, 0.9, 3.4, sd < 0 ? 1.3 : 0.8, flags); c.people(land + 124, L - 4, sd, 0.9, 2.6, 0.9, flags); walkers(c, 6, 100, sd, 4.4, 0.16, 1.4, SUM); walkers(c, land + 150, L - 6, sd, 4.6, 0.16, 1.4, SUM); }
  for (let i = 0; i < 210 * Q.crowd; i++) { const s = r.range(150, UP), x = -(c.hw(s) + r.range(6.5, 34)), [X, f] = loc(s, x); if (off(ASIA, X, f) < 6 || near(...((e) => [e[12], e[14]])(Fr.at(X, f).elements))[0] < c.hw(s) + 5) continue; const low = r() < 0.4; person(Fr.at(X, f, high(X, f) - 0.02, -PI / 2 + r.range(-0.6, 0.6)), low ? 'sit' : 'cheer'); }
  // The open place beside the landing: families with flags who look up, parasols, a few carts
  { const road = nearest(c, land + 20, land + 170), houses = c.houses.list.filter((h) => h.p.x < -1990 && h.p.x > -2130 && h.p.z < -1190), taken = [], m = new THREE.Matrix4(), spot = (wide) => { for (let i = 0; i < 40; i++) { const x = r.range(-2100, -2016), z = r.range(-1306, -1205), [d, X, , , hw] = road(x, z); if (X > 0 && d > hw + wide + 4 && inland(TOWN, x, z) > 2.5 && houses.every((h) => Math.hypot(h.p.x - x, h.p.z - z) > 11.5) && taken.every(([a, b, w]) => Math.hypot(a - x, b - z) > w + wide)) { taken.push([x, z, wide]); return [x, hill.high(x, z), z]; } } }, stand = (p, ry) => m.makeRotationY(ry).setPosition(...p).clone(), look = ([x, , z]) => Math.atan2(-1995 - x, -1312 - z);
    for (let i = 0; i < 3; i++) { const p = spot(4); if (p) trees.push([stand(p, r() * 6), r.range(10, 13), 0xccd4b4]); }
    for (let i = 0; i < 3; i++) { const p = spot(3); if (p) [corn, ices, (b) => cart(b, 0)][i](c.b.at(stand(p, look(p) + 0.6))); }
    for (let i = 0; i < 9; i++) { const p = spot(2.4); if (!p) continue; const q = stand(p, r() * 6); parasol(c.b.at(q), 0, 0, [0xd8442c, 0xf0ece0, 0x1f8f9a][i % 3]); for (let k = 0; k < 3; k++) person(q.clone().multiply(m.makeRotationY(k * 2.1 + PI).setPosition(Math.sin(k * 2.1) * 1.1, 0, Math.cos(k * 2.1) * 1.1)), 'sit'); }
    for (let i = 0; i < 64 * Q.crowd; i++) { const p = spot(0.5); if (p) person(stand(p, look(p) + r.range(-0.6, 0.6))); } }
  planes(c, trees);
  // Corn, ice cream, rings of sesame bread, tables under parasols; on the quay benches, anglers and small boats
  for (const [s, sd, off, fn] of [[36, 1, 6, corn], [70, 1, 6, ices], [96, -1, 7, cart], [176, 1, 6.4, cart], [246, 1, 6.4, corn], [330, 1, 6.6, ices], [land + 160, 1, 6.2, corn], [land + 206, 1, 6.4, ices], [land + 262, -1, 6.6, cart], [land + 312, 1, 6.2, cart]]) { const m = flat(s, sd * (c.hw(s) + off), 0.12, -sd * PI / 2); fn(c.b.at(m), 0); c.crowd.add(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -1)), 0xf4f0e8, 0xf4f2ea, 0, -1, { calm: 'idle', loud: 'wave', summer: true }); }
  for (const [a, b] of [[8, 92], [land + 178, L - 8]]) for (let s = a; s < b; s += r.range(8, 13)) { const x = c.hw(s) + 11; parasol(c.at(s, x, 0.08), 0, 0, r.pick([0xd8442c, 0xf0ece0, 0x1f8f9a])); for (let k = 0; k < 3; k++) if (r() < 0.75) c.crowd.add(c.mat(s + Math.sin(k * 2.1) * 1.1, x + Math.cos(k * 2.1) * 1.1, 0.06, k * 2.1 - PI / 2 + r()), r.pick(SUM), r.pick(SUM), 0, -1, { calm: 'sit', loud: 'sit', low: true, summer: true }); }
  for (let s = land + 150; s < L - 4; s += r.range(5, 9)) { const x = -(c.hw(s) + EDGE); if (r() < 0.45) bench(c.at(s, x + 3.4, 0.06, -PI / 2)); else angler(c, flat(s, x + 0.9, 0.05, -PI / 2), SUM, SUM); }
  for (let s = land + 170; s < L - 10; s += 21) { const m = flat(s, -(c.hw(s) + EDGE + 3.2), 0, r.range(-0.08, 0.08)); m.elements[13] = SEA; skiff(c.b.at(m), r.pick([0x1f6a9a, 0xb83a2a, 0x2a7a5a, 0xe0a030])); }
  // ---- Flags on poles, on lines over the road, along the ramp ---------------------------------------------
  const cl = []; for (let s = UP + 6; s < lip - 3; s += 9) for (const e of [-1, 1]) cl.push({ m: flat(s, e * (c.hw(s) + 0.45), 0, e < 0 ? PI : 0), len: 6.4, w: 2.5 }); /* they fly outwards, above the eyes of those who drive along the edge */ for (let s = 130; s < UP; s += 24) cl.push({ m: flat(s, c.hw(s) + 5.4), len: 8, w: 3.6 }); for (let s = land + 122; s < L; s += 26) cl.push({ m: flat(s, -(c.hw(s) + 5)), len: 8, w: 3.6 }); { const [X, f] = loc(330, 64); cl.push({ m: Fr.at(X, f, high(X, f) - 0.5), len: 34, w: 15 }); }
  for (const s of [30, 62, 94, 168, 214, 1180, 1222, 1264, 1306]) { const w = c.hw(s) + 1.4, y = 8; for (const e of [-1, 1]) c.at(s, e * w, 0).cyl('plain', 0, 0, 0, 0.11, 0.07, y + 0.3, 0xe8ecee, 8); const b = c.at(s, 0, 0); for (let i = 0; i < 8; i++) { const h = (k) => y - 0.9 * (1 - (k / 4 - 1) ** 2); stick(b, 'plain', [(i / 4 - 1) * w, h(i), 0], [((i + 1) / 4 - 1) * w, h(i + 1), 0], 0.02, 0xf0f0f0, 0.02, 3); if (i < 7) cl.push({ m: flat(s, ((i + 1) / 4 - 1) * w - 0.75, h(i + 1) - 0.02), w: 1.5 }); } } cloths(c, cl);
  c.lamps(22, 100, 30, { off: 1, make: (b) => lamp(b) }); c.lamps(land + 134, L - 4, 32, { off: 1, make: (b) => lamp(b) }); arrows(c, 296, 400, 1); arrows(c, land + 186, land + 262, 1);
  gulls(c, 12, 40, -50, 14); if (Q.level) gulls(c, 14, land + 60, -40, 14); c.star(230, -60, 6, 70); c.star(330, 40, 6, 60); c.star(lip, 0, 10, 40); fold(c, { metal: 'gloss' }); if (Q.level) whole(c, 'gloss', 3);
}
