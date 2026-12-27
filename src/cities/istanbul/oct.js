// October: the old tower shines in red and white. Up through the steep lanes, round and round the tower, and off over the roofs.
import * as THREE from '../../../vendor/three.module.min.js';
import { F } from '../../track.js';
import { Q } from '../../gfx.js';
import { house, LAND } from '../../buildings.js';
import { COATS, fireworks, parasol, parts, scatter, stroll } from '../../kit.js';
import { TAU, clamp, lerp, smooth } from '../../util.js';
import { GOODS, SIGNS } from './houses.js';
import { cat, lantern, laundry } from './istiklal.js';
import { floodlit } from './light.js';
import { lamp } from './land.js';
import { nearest } from './nearest.js';
import { ground, place, quiet, rest } from './yer.js';
import { whole } from './far.js';
import { NORTH, SOUTH, EAST, SEA, angler, hills, homes, inland, quays, relief, sites } from './halic.js';
import { cloths } from './bayrak.js';
import { brink, life, linden, ring } from './meydan.js';
import { arches, bunting, flagLight, instruments, murals, roofTop, table } from './kule.js';
import * as I from './kit.js';

const PI = Math.PI, HATS = [0x2a1c14, 0x1c1814, 0x4a3020, 0x2a3040, 0x5a5048], BOARDS = { ...SIGNS, pera: [[-3.15, 4.15, 3.4], [3.15, 4.15, 3.4]] }, STONE = [0.78, 0.74, 0.68], GRASS = [0.30, 0.36, 0.22], WARM = 0xffb060;
const TOPS = { karakoy: [14, 22.2, 12.2], apartman: [12, 22.7, 11.4] }; // houses with a flat roof: width, height, depth

const { BRIDGE } = F;

export const env = { night: 1, top: 0x040a24, mid: 0x142050, hor: 0x7c4458, fog: 0x3a3050, dens: 0.0014, sun: [-120, 45], sunC: 0xa0acf4, sunI: 0.6, hemi: 0.6, hs: 0x6c7cdc, hg: 0x9c5c4c, exp: 1.12, cloud: 0.25, stars: 0.7, snow: 0, wind: 0.05, win: 2.0, bloom: 1.05 };
export const road = { snow: 0, wet: 0.4, reflect: 0.4, cobble: true };
export const traits = { dry: true, party: true };

export function lay(L) {
  const { T, pad, boxes, coins, spot, star, sight, mark, here } = L;
  T.road(90, 0, 4, { w: 7 }); T.road(74, -58, 4); T.road(60, 0, 5); T.road(66, 50, 3, { w: 6.6 }); mark('meydan', here()); T.road(50, 0, 0); mark('sarmal', here()); T.flags = BRIDGE; T.road(330, 540, 32, { bank: 1.1, w: 7, ease: 0.05 }); const lip = here() + 60; T.leap({ ramp: 60, deg: 38, vmin: 55, g: 9, w: 9, land: 120, flat: 52, fall: 0.32, dip: 6, glide: 0.58, side: 1, drop: -48 }); mark('inis', here()); T.flags = 0; T.road(50, 0, 0, { w: 8.5 }); T.road(90, 46, 0); T.road(70, 0, 0);
  const q = T.marks.sarmal - L.base, e = T.marks.inis - L.base; coins(50, -3, 3, 7); boxes(120, [-3.6, -1.2, 1.2, 3.6]); pad(200, 0, 5); coins(228, 3, -3, 6); pad(q + 10, 0, 6); coins(q + 60, -4, -4, 10, 9); boxes(q + 170, [-4, -1.3, 1.3, 4]); pad(q + 206, 0, 6); coins(q + 256, 4, 4, 7, 9); pad(lip - 46, 0, 8); coins(lip + 40, 0, 0, 6, 16); star(e - 60, -3, 3.5); coins(e + 90, 4, -4, 7); sight(q - 90, q - 20, 0.6); sight(q + 60, q + 270, 3); spot('hezarfen', 'moin', q + 90, lip + 40 - q); // the eye goes to the tower
}

export function build(c) {
  quiet(c); const r = c.r, L = c.len, S = c.mark('sarmal'), G = c.T.gaps.find((g) => g.s0 > c.s0 && g.s0 < c.s0 + L), lip = G.s0 - c.s0, down = G.s1 - c.s0, V = new THREE.Vector3(), M = new THREE.Matrix4(), sign = I.boards(c), flags = [], art = murals(c), smoke = [];
  const at = (s, x, y = 0, ry = 0) => c.mat(s, x, y, ry).clone(), out = (s, sd, d) => sd * (c.hw(s) + d), W = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), pos = (s, x) => new THREE.Vector3().setFromMatrixPosition(c.mat(s, x));
  const O = pos(S, 0).addScaledVector(new THREE.Vector3().setFromMatrixColumn(c.mat(S, 0), 0), 34.6), beside = nearest(c, -160, S + 6), fromO = (x, z) => Math.hypot(x - O.x, z - O.z);

  // ---- Ground: the hill of the tower, as high as the lanes beside them --------------------------
  const hill = relief(NORTH, hills.north, beside, 70), low = (x, z) => lerp(15.85, hill(x, z), smooth((fromO(x, z) - 44) / 26)), BOX = [-2420, -1960, -430, 130];
  // Where the road leans and starts to climb, its inner edge lies deeper than the square: there the ground stops at a wall
  const whorl = nearest(c, S - 40, lip), foot = nearest(c, S - 4, S + 84), dent = (x, z) => { const y = low(x, z), [d, X, , s, hw] = foot(x, z), e = d - hw; return s < S || e > 2.4 ? y : Math.min(y, c.mat(s, clamp(X, -hw, hw)).elements[13] - 1.4); }, SQ = [-2238, -2147, -129, -38];
  ground(c, BOX, 7, (x, z) => (x > SQ[0] + 1 && x < SQ[1] - 1 && z > SQ[2] + 1 && z < SQ[3] - 1 ? null : low(x, z)), 'walk', STONE); ground(c, SQ, 7 / 6, dent, 'walk', STONE); brink(c, S, 15.85);
  c.kerb(0, S - 4, 0, 4.4);

  // ---- The tower and the road round it ---------------------------------------------------------
  flagLight(c.land('kule', W(O.x, O.y, O.z, 2.4), 1.25)); arches(c, S, lip, O, low); c.star(S, 34, 30, 90);
  { const seen = (a, d, ry, o, k = 1) => c.crowd.add(W(O.x + Math.sin(a) * d, 15.95, O.z + Math.cos(a) * d, ry).scale(V.setScalar(k)), r.pick(COATS), r.pick(HATS), 0, -1, o); for (let i = 0; i < 90 * Q.crowd; i++) { const a = r() * TAU, d = 14.5 + 10 * Math.sqrt(r()); seen(a, d, a + PI + r.range(-0.7, 0.7), { summer: i % 2 > 0, calm: r() < 0.25 ? 'lift' : r.pick(['idle', 'talk', 'clap']), loud: r.pick(['wave', 'cheer', 'lift']) }, r() < 0.15 ? 0.66 : 1); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = c.b.at(W(O.x + Math.sin(a) * 23.6, 15.9, O.z + Math.cos(a) * 23.6, a)); lantern(b); const e = b.m.elements; c.lampList.push({ p: new THREE.Vector3(e[12], e[13] + 4, e[14]), color: new THREE.Color(WARM).multiplyScalar(1.5), r: 9 }); if (i % 3 === 1) linden(c.b.at(W(O.x + Math.sin(a + 0.26) * 20.5, 15.9, O.z + Math.cos(a + 0.26) * 20.5)), 7, r); }
    for (const a of [2.0, 2.8]) { const m = W(O.x + Math.sin(a) * 17, 15.9, O.z + Math.cos(a) * 17, a), b = c.b.at(m); I.cart(b, a > 2.4 ? 1 : 0); sign.put(a > 2.4 ? 'KESTANE' : 'SICAK SİMİT', b.local(0, 0.72, 0.52), 1.7, 0.36); if (a > 2.4) smoke.push([m.elements[12], 17.4, m.elements[14], 1.1, 0.6]); } }

  // ---- The lanes: music shops, cafés, washing, cats ----------------------------------------------
  const OFF = 3.1, KINDS = ['cumba', 'karakoy', 'apartman', 'cumba', 'pera'], n0 = c.houses.list.length; c.street(5, S - 36, -1, OFF, { kinds: KINDS, xmas: false, jit: 0.1 }); c.street(5, S - 62, 1, OFF, { kinds: KINDS, xmas: false, jit: 0.1 });
  const rows = c.houses.list.slice(n0), taken = rows.map((h) => [h.p.x, h.p.z]);
  // Round the square the houses stand shoulder to shoulder, with a gap for the lane and one below the road that flies off
  const turned = (a) => (Math.cos(a) > -0.1 ? a : a + PI), exit = pos(lip, 0), under = (x, z, w) => Math.abs(x - exit.x) < w && z < O.z && z > exit.z - 34, R = 53, round = ring(c, O, R, ['karakoy', 'cumba', 'apartman', 'cumba', 'pera', 'karakoy'], (x, z) => { const [d, , , , hw] = beside(x, z); return d > hw + 12 && !under(x, z, 17) && !taken.some(([a, b]) => Math.hypot(a - x, b - z) < 12); }, low); taken.push(...round.list.map((h) => [h.p.x, h.p.z])); life(c, O, 15.87, round.angles, R, sign, (x, z) => { const [d, , , , hw] = whorl(x, z); return d > hw + 6; });
  for (const h of [...rows, ...round.list]) { h.m.elements[13] += 0.15; c.b.at(h.m).box('stone', 0, -7, 0, house(h.kind).width, 7.3, 12.1, 0xb0a698); }
  // Behind the first row the hill is full of houses, up to the square and beyond it
  const clear = (x, z) => fromO(x, z) > 80 && !under(x, z, 21); for (let x = BOX[0] + 8; x < BOX[1] - 6; x += 17.5) for (let z = BOX[2] + 22; z < BOX[3] - 6; z += 17.5) { const X = x + r.range(-2, 2), Z = z + r.range(-2, 2), [d, side, , s, hw] = beside(X, Z), e = c.dir(Math.max(0, s)), p = pos(0, 0), f = c.dir(0); if ((X - p.x) * f.x + (Z - p.z) * f.z < 9 || d < hw + 23 || !clear(X, Z) || taken.some(([a, b]) => Math.hypot(a - X, b - Z) < 15.5)) continue; taken.push([X, Z]); c.houses.add(r.pick(['cumba', 'apartman', 'cumba', 'karakoy']), W(X, low(X, Z) - 0.5, Z, turned(s > S - 8 ? Math.atan2(O.x - X, O.z - Z) : Math.atan2(e.x, e.z) + (side > 0 ? PI / 2 : -PI / 2) + r.range(-0.08, 0.08))), { seed: r(), xmas: false }); }
  { const ps = parts(c, (b) => roofTop(b, 1)), l = []; for (const h of c.houses.list) { const t = TOPS[h.kind]; if (t && V.setFromMatrixColumn(h.m, 2).length() > 0.5) l.push([h.m.clone().multiply(M.makeScale(t[0], 1, t[2]).setPosition(0, t[1], 0)), r.pick([0xffffff, 0xf0d8c8, 0xd8c0b0])]); } scatter(c, ps, l, false); }
  // Every third shop sells instruments, they hang before the window; the others have a sign
  const shops = [...rows, ...round.list].filter((h) => V.setFromMatrixColumn(h.m, 2).length() > 0.9); const hung = []; shops.forEach((h, i) => { const [shop, name] = GOODS[i % GOODS.length], music = i % 3 === 1; h.b[3] += shop - h.b[3] % 16; for (const [x, y, w] of BOARDS[h.kind] || []) { const m = h.m.clone().multiply(M.makeTranslation(x, 0, 6.5)); if (music) hung.push([m, w * 0.9]); else sign.put(name, c.b.at(m).local(0, y - 0.3, -0.14), w, 0.62); } if (i % 3 === 0) flags.push({ m: h.m.clone().multiply(M.makeTranslation(house(h.kind).width * 0.18, 9.4, 7.3 + (h.kind === 'cumba' ? 0.9 : 0.4))), w: 2.6 }); });
  for (let s = 9; s < S - 40; s += 13) { const y = 7.4 + r(), w0 = -out(s, 1, OFF + 0.3), w1 = out(s, 1, OFF + 0.3), k = Math.round(s / 13) % 4, b = c.at(s, 0, 0); if (k === 3) laundry(b, [w0, y, 0], [w1, y + 0.4, 3], r); else bunting(b, [w0, y + 0.6, 0], [w1, y + 0.8, 2], 0.9, 30); if (k === 1) { I.stick(b, 'plain', [w0, y + 2.6, 5], [w1, y + 2.6, 5], 0.02, 0x20222a, 0.02, 3); for (const x of [-4.2, 0.6]) flags.push({ m: at(s, x, y + 2.6).multiply(M.makeTranslation(0, 0, 5)), w: 3.6 }); } }
  for (let s = 8; s < S - 6; s += 17) for (const sd of [-1, 1]) { const q = s + (sd > 0 ? 8 : 0); if (q > S - 8) continue; lantern(c.at(q, out(q, sd, 0.9), 0.13)); c.glow(q, out(q, sd, 0.2), 4, WARM, 1.5, 9); }
  // What is small in the lanes goes once the kart is up on the tower
  place(c, (s) => s < S + 60, () => {
    for (const [m, w] of hung) instruments(c.b.at(m), r, w, 3.05);
    for (let s = 14; s < S - 20; s += r.range(9, 14)) { const sd = r() < 0.5 ? -1 : 1, x = out(s, sd, 2.05); table(c.at(s, x, 0.14), r); for (let k = 0; k < 3; k++) if (r() < 0.8) { const a = k * 2.1 + s; c.crowd.add(c.mat(s + Math.sin(a) * 0.75, x + Math.cos(a) * 0.7, 0.12, Math.atan2(-Math.cos(a), Math.sin(a)) + PI), r.pick(COATS), r.pick(HATS), 0, -1, { calm: 'sit', loud: 'sit', low: true, summer: k > 0 }); } }
    const FUR = [0xc87a34, 0x2a2624, 0xe8e0d0, 0x8a8078, 0xb89a70]; for (let i = 0; i < 26; i++) { const s = r.range(8, S - 10), sd = i % 2 ? 1 : -1; cat(c.at(s, out(s, sd, r.range(0.5, 2.7)), 0.15, -sd * PI / 2 + r.range(-0.8, 0.8)), FUR[i % 5], r() < 0.3); }
  });
  const folk = { mix: ['talk', 'idle', 'mug', 'talk'], coats: COATS, hats: HATS, amp: 0.1, turn: 0.4, y: 0.15 }; for (const sd of [-1, 1]) { c.people(4, S - 8, sd, 0.6, 1.6, 0.14, folk); c.people(6, S - 8, sd, 0.6, 1.6, 0.16, { ...folk, summer: true }); stroll(c, 6, S - 40, sd, 0.5, 0.12, { y: 0.15 }); } c.people(S - 60, S - 4, 1, 1, 9, 0.7, folk);

  // The painted stair on the outside of the first bend, with paintings on the walls beside it
  { const s = 146, m = at(s, out(s, -1, 3.4), 0.1, PI / 2); stair(c, m, 8, 20, art); }
  for (const sd of [-1, 1]) { const b = c.at(S, out(S, sd, 0.6), -0.2); b.box('stone', 0, 0, 0, 1.3, 1.7, 1.3, 0xc8b898).box('stone', 0, 1.7, 0, 1.6, 0.25, 1.6, 0xe0d4bc).ball('glow', 0, 2.2, 0, 0.28, 0xffe0b0, 1.6, 1, 10).light(0, 2.2, 0, 2.4, WARM, 0.9); } // posts where the ramp begins
  cloths(c, flags, 0.3); art.done(); I.steam(c, smoke); whole(c, 'glow');
  below(c, { S, lip, down, W, pos, hill, BOX, sign }); sign.done();
}
/* What lies under the leap and behind it: the harbour quarter, the Golden Horn with its low bridge, the old city with the mosques, the strait. The road comes back
   here to where September ends, so all of it waits until that harbour is out of sight. */
function below(c, { S, lip, down, W, pos, hill, BOX, sign }) {
  const r = c.r, L = c.len, V = new THREE.Vector3(), E = pos(L, 0), dE = c.dir(L - 1), out = (s, sd, d) => sd * (c.hw(s) + d), at = (s, x, y = 0, ry = 0) => c.mat(s, x, y, ry).clone(), CITY = 150, BEND = [-2218, -2128, -798, -726], far = L - 400, quay = L - 165; // quay: from here on the water is behind the kart
  const over = (x, z) => (x - E.x) * dE.x + (z - E.z) * dE.z, inBox = (x, z) => x > BOX[0] && x < BOX[1] && z < BOX[3] && (x - c.T.p[c.s0][0]) * c.dir(0).x + (z - c.T.p[c.s0][2]) * c.dir(0).z > 0, land = nearest(c, down + 150, L + 40), south = relief(SOUTH, hills.south, land), north = (x, z) => hill(x, z);
  const world = place(c, (s) => s > CITY && s < L + 25, () => {
    // Water: it goes on past both ends of the stretch, the next one brings its own only later
    { const w = c.water(SEA, 0x0c1c30, { max: 3 }), u = w.material.userData.u; c.waterMesh = null; c.mirrorAlone = c.mirrorBare = true; c.unmirrored.push(w); c.mirrorY = null; w.scale.set(1.5, 1, 1.6); w.position.x -= 60; w.position.z -= 260; w.geometry.deleteAttribute('uv'); u.uCutB.value.set(0, 0, 0, 0); c.anims.push((t, dt, s) => { c.mirrorY = s > lip + 60 && s < quay ? SEA : null; }); }
    ground(c, [-2760, -1800, -590, 420], 14, (x, z) => (inBox(x, z) && inBox(x, z - 28) ? null : north(x, z)), 'walk', STONE, [false, false]); ground(c, [-2560, -1900, -960, -730], 9, (x, z) => (z < -960 || (x > BEND[0] + 1 && x < BEND[1] - 1 && z > BEND[2] + 1) ? null : south(x, z)), 'walk', STONE, [false, true]);
    ground(c, BEND, 9 / 4, relief(SOUTH, hills.south, land, 40, 1), 'walk', STONE, [false, true]); // the leaning bend by the quay, on a finer grid
    ground(c, [-3000, -1790, -1660, -951], 24, south, 'walk', STONE, [false, true]);
    quays(c, NORTH, 1, 7, true); quays(c, SOUTH, 1, 4, true, (x, z) => { const [d, , , , hw] = land(x, z); return d < hw + 5.2; });
    // Houses down to the harbour, with real fronts where the kart flies low
    place(c, (s) => s < down + 60, () => { // once the kart is down all this lies behind it
      const mid = c.T.p[Math.floor(c.s0 + down)][0]; for (let z = -438; z > -548; z -= 26) for (let x = -2452; x < -1950; x += 16) { if (Math.abs(x - mid) < (z < -490 ? 24 : 9) || inBox(x, z - 8) || inland(NORTH, x, z) < 9) continue; const k = r.pick(z < -520 ? ['karakoy', 'karakoy', 'apartman'] : ['cumba', 'karakoy', 'apartman', 'cumba']); c.houses.add(k, W(x + r.range(-1, 1), hill(x, z) - 0.3, z, 0), { seed: r(), xmas: false }); } // their fronts look at those who come flying
      { const ps = parts(c, (b) => roofTop(b, 1)), l = []; for (const h of c.houses.list) { const t = TOPS[h.kind]; if (t) l.push([h.m.clone().multiply(new THREE.Matrix4().makeScale(t[0], 1, t[2]).setPosition(0, t[1], 0)), r.pick([0xffffff, 0xf0d8c8, 0xd8c0b0])]); } scatter(c, ps, l, false); }
      for (let z = -430; z > -545; z -= 26) for (let x = -2440; x < -1960; x += 13) if (!inBox(x, z)) { const y = hill(x, z + 13) + 4.6; const b = c.b.at(W(x, y, z + 13)); if (Q.level) b.ball('glow', 0, 0, 0, 0.22, 0xffd090, 1.6, 1, 6); b.light(0, 0, 0, 5, WARM, 0.9); c.lampList.push({ p: new THREE.Vector3(x, y, z + 13), color: new THREE.Color(WARM).multiplyScalar(2.2), r: 11 }); }
      homes(c, sites(c, [-2740, -1840, -560, 400], 21, (x, z) => (x > BOX[0] - 12 && x < BOX[1] + 12 && z > -560 && z < BOX[3] + 12 || inland(NORTH, x, z) < 14 ? null : north(x, z) - 0.5)), 0.3);
    });
    homes(c, sites(c, [-2700, -1840, -1380, -800], 21, (x, z) => (over(x, z) > -8 || inland(SOUTH, x, z) < 50 || land(x, z)[0] < 58 || Math.hypot(x + 2262, z + 838) < 62 || Math.hypot(x + 2395, z + 960) < 88 ? null : south(x, z) - 0.5)), 0.3);

    // The mosques of the old city
    const lit = (n, m, k) => floodlit(c.land(n, m, k), LAND[n].lit); lit('yeniCami', W(-2262, south(-2262, -838), -838, 0.5), 1.05); lit('suleymaniye', W(-2395, south(-2395, -960) - 1, -960, 0.35), 1.15); c.star(L - 100, -90, 30, 70);

    // Landing on arches, then the low bridge with its anglers
    const low = down + 128, shore = low + 66; arches(c, down + 0.2, low, new THREE.Vector3(c.T.p[Math.floor(c.s0 + low)][0], 0, c.T.p[Math.floor(c.s0 + low)][2]), () => -5.5, 'kemer2');
    for (const sd of [-1, 1]) { c.strip('walk', low - 4, shore + 8, sd, [[0, 0.02], [0.05, 0.16], [4.6, 0.18]], 0xc8c0b4, { step: 3 }); c.strip('stone', low - 4, shore + 12, sd, [[4.6, 0.3], [4.9, 0.3], [4.95, -4]], 0xb0a898, { step: 3 }); for (const y of [0.75, 1.15]) c.strip('metal', low - 4, shore + 11, sd, [[4.55, y], [4.6, y + 0.06], [4.66, y]], 0x2a4a48, { step: 4 }); for (let s = low; s < shore + 11; s += 2.4) c.at(s, out(s, sd, 4.6), 0.15).box('metal', 0, 0, 0, 0.07, 1.05, 0.07, 0x2a4a48);
      for (let s = low + 2; s < shore; s += r.range(1.8, 3.6)) angler(c, at(s, out(s, sd, 4.1), 0.18, sd * PI / 2), COATS, HATS); for (let s = low + 4; s < shore; s += 20) { lamp(c.at(s, out(s, sd, 0.7), 0.16)); c.glow(s, out(s, sd, -1), 5, WARM, 1.6, 10); } }

    // The square by the water: boats that grill fish, carts, trees, people who look up at the sky
    c.kerb(shore + 6, L, 0, 6); c.street(shore + 34, L - 2, -1, 17, { kinds: ['karakoy', 'apartman', 'karakoy'], xmas: false }); { const boat = [[-2238, -737, 0.04], [-2262, -737, 0.04], [-2288, -737, 0.05]], f = I.fleet(c, boat.length, I.fishBoat), M = new THREE.Matrix4(); c.anims.push((t, dt, s) => { const now = s > lip + 150 && s < quay; f.show(now); if (now && world.visible) boat.forEach(([x, z, q], i) => f(i, M.makeRotationY(-PI / 2 + q).setPosition(x, SEA + 0.1 + Math.sin(t * 1.2 + i * 2) * 0.12, z))); }); }
    for (let i = 0; i < 90 * Q.crowd; i++) { const s = r.range(shore + 8, L - 4), sd = r() < 0.6 ? -1 : 1, m = at(s, out(s, sd, 1 + 14 * r() ** 2), 0.12, r() < 0.6 ? 0.2 * r() + PI : r() * TAU); if (inland(SOUTH, m.elements[12], m.elements[14]) > 2) c.crowd.add(m, r.pick(COATS), r.pick(HATS), 0, -1, { calm: r() < 0.3 ? 'lift' : r.pick(['idle', 'talk', 'clap']), loud: r.pick(['wave', 'cheer']), summer: i % 6 < 1 }); }
    for (let s = shore + 12; s < L - 4; s += 16) for (const sd of [-1, 1]) { lamp(c.at(s, out(s, sd, 1), 0.13)); c.glow(s, out(s, sd, 0), 5, WARM, 1.6, 10); if (sd < 0 || s < L - 30) linden(c.at(s + 8, out(s + 8, sd, 7.5), 0), r.range(7, 9), r); } for (const s of [shore + 20, shore + 58]) { const b = c.at(s, out(s, -1, 4.5), 0.13, PI / 2); I.cart(b, 1); c.crowd.add(b.local(0, 0, -1).clone(), 0x3a4a6a, 0x222222, 0, -1, { kind: 'talk' }); }

    // On the side of the water: lamps on lines, tea at small tables, a baker's cart and one with corn
    const wide = (s, d) => { const e = c.mat(s, out(s, 1, d)).elements; return inland(SOUTH, e[12], e[14]) > 1.5; }; const UP = new THREE.Vector3(0, 5, 0); for (let s = shore + 12; s < L - 20; s += 16) bunting(c.b.at(new THREE.Matrix4()), pos(s, out(s, 1, 1)).add(UP).toArray(), pos(s + 16, out(s + 16, 1, 1)).add(UP).toArray(), 0.7, 16);
    for (let s = shore + 16, i = 0; s < L - 5; s += 4.6, i++) { const d = i % 2 ? 6.2 : 3.4; if (i % 5 === 2 || !wide(s, d + 1)) continue; const m = at(s, out(s, 1, d), 0.12, i); if (i % 2) parasol(c.b.at(m), 0, 0, i % 3 ? 0xc8322a : 0xf0e8d8); table(c.b.at(m), r); for (let k = 0; k < 3; k++) if (r() < 0.85) { const g = k * 2.1 + r() * 0.4; c.crowd.add(m.clone().multiply(new THREE.Matrix4().makeRotationY(g + PI).setPosition(Math.sin(g) * 0.78, -0.02, Math.cos(g) * 0.78)), r.pick(COATS), r.pick(HATS), 0, -1, { calm: 'sit', loud: 'sit', low: true, summer: k < 1 }); } }
    for (const [s, name] of [[shore + 38, 'FIRIN'], [shore + 84, 'SICAK SİMİT']]) if (wide(s, 5)) { const b = c.at(s, out(s, 1, 4.4), 0.13, -PI / 2); I.cart(b, 0); sign.put(name, b.local(0, 0.72, 0.52), 1.7, 0.36); c.crowd.add(b.local(0, 0, -1).clone(), 0xf0ece4, 0x222222, 0, -1, { kind: 'talk' }); }

    // Ferries under light
    { const WAY = [[-2420, -668, -2250, -690, 4], [-1960, -650, -2150, -610, 3.5], [-1700, -500, -1880, -700, 4], [-1650, -900, -1690, -300, 5], [-2600, -640, -2330, -612, 3]], f = I.fleet(c, WAY.length, I.vapur, { gloss: 'plain', glass: 'plain' }), M = new THREE.Matrix4(); c.anims.push((t, dt, s) => { const now = s < quay; f.show(now); if (now && world.visible) WAY.forEach(([x0, z0, x1, z1, v], i) => { const l = Math.hypot(x1 - x0, z1 - z0), q = (t * v / l + i * 0.37) % 2, u = q < 1 ? smooth(q) : 1 - smooth(q - 1), dir = q < 1 ? 1 : -1; f(i, M.makeRotationY(Math.atan2(-(x1 - x0) * dir, -(z1 - z0) * dir)).setPosition(lerp(x0, x1, u), SEA + 0.15 + Math.sin(t + i) * 0.1, lerp(z0, z1, u))); }); }); }
    fireworks(c, L - 60, 60, 105, (s) => s > lip - 190); fireworks(c, S + 60, -330, 95, (s) => s > S - 60);
  });
  // Until the next stretch is there: its hills in outline, the other bank
  const beyond = place(c, (s) => s > CITY && s < L - 50, () => { homes(c, sites(c, [-1530, -1330, -1500, 500], 24, (x, z) => (inland(EAST, x, z) < 10 ? null : relief(EAST, hills.east)(x, z) - 0.5)), 0.4); ground(c, [-1580, -1100, -1600, 700], 40, relief(EAST, hills.east), 'plain', GRASS, [false, false]); });
  const next = place(c, (s) => s > CITY && s < far, () => { const free = relief(SOUTH, hills.south); ground(c, [-2110, -1770, -1500, -700], 14, (x, z) => (over(x, z) < 0 ? null : free(x, z)), 'walk', STONE, [false, false]); homes(c, sites(c, [-2090, -1800, -1300, -770], 22, (x, z) => (over(x, z) < 8 || inland(SOUTH, x, z) < 12 ? null : free(x, z) - 0.5)), 0.4); });
  beyond.name = 'beyond'; next.name = 'next'; rest(c, world);
  // The road itself: September only sees the piece up to the ramp
  let all; c.anims.push((t, dt, s) => { const u = c.road.userData; all ||= { parts: u.parts, n: u.n }; const cut = s < CITY ? all.parts.findIndex((q) => q.s > c.s0 + lip) : -1; u.parts = cut > 0 ? all.parts.slice(0, cut) : all.parts; u.n = cut > 0 ? all.parts[cut].at : all.n; });
}
// Wide stair up between two walls; every riser carries a stripe of one long picture, and a cat looks down from each wall
function stair(c, m, w, n, art) {
  const b = c.b.at(m), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { b.box('stone', 0, -1, -i * 0.42 - 0.21, w, 1 + (i + 1) * 0.19, 0.44, 0xc8c0b0); art.put(5, m.clone().multiply(M.makeTranslation(0, i * 0.19 + 0.01, -i * 0.42 + 0.015)), w, 0.18, [0, (i % 8) / 8, 1, (i % 8 + 1) / 8]); }
  for (const e of [-1, 1]) { b.box('stone', e * (w / 2 + 0.4), -1, -n * 0.21, 0.8, 3.4 + n * 0.1, n * 0.42 + 1, 0xb8a890); lantern(c.b.at(m.clone().multiply(M.makeTranslation(e * (w / 2 + 0.4), 2.4 + n * 0.1, 0.1)))); b.at(m); }
}
