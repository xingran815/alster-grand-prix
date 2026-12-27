// December: lights over the shopping streets, the tunnel under the sea, and home to the great station on the water.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { COATS, HATS, fireworks, inflatable, railCar, stroll } from '../../kit.js';
import { fir } from '../../props.js';
import { F } from '../../track.js';
import { TAU, clamp, damp, lerp, smooth } from '../../util.js';
import { SEA, homes, sites } from './halic.js';
import { shops } from './dukkan.js';
import { GOODS, SIGNS } from './houses.js';
import { footbridge } from './duvar.js';
import { ferryHouse } from './iskele.js';
import * as I from './kit.js';
import { lamp } from './land.js';
import { floodlit } from './light.js';
import { nearest } from './nearest.js';
import { curtain, pots, present, quarter, tree, wound } from './nisantasi.js';
import { sheet, tup } from './tup.js';
import { ground, place, quiet } from './yer.js';
import * as K from '../../buildings.js';
import './haydarpasa.js';
import './bogaz.js';

const PI = Math.PI, WARM = 0xffb868;

export const env = { night: 1, top: 0x060c28, mid: 0x1c2858, hor: 0x644460, fog: 0x3c3858, dens: 0.0022, sun: [60, 40], sunC: 0xa8b8f4, sunI: 0.7, hemi: 0.68, hs: 0x7888dc, hg: 0xb07c58, exp: 1.12, cloud: 0.6, stars: 0.3, snow: 0.25, wind: 0.08, win: 2.0, bloom: 1.0 };
export const lights = { denizalti: { ...env, top: 0x0a1c2c, mid: 0x1c4458, hor: 0x5a8a9c, fog: 0x3c6878, dens: 0.0022, sunI: 0, hemi: 0.95, hs: 0xc0e8ff, hg: 0x6088a0, cloud: 0, stars: 0, snow: 0, wind: 0, bloom: 0.9 } };
export const gate = { at: 'tunel', light: 'denizalti', before: 4, after: 40, until: 'acik' };
export const road = { snow: 0, wet: 0.7, reflect: 0.6 };

export function lay(L) {
  const { T, pad, boxes, coins, spot, toys, star, sight, mark, here } = L;
  T.road(90, 0, 0, { w: 8 }); T.road(80, 56, 0); T.road(90, 0, 0); T.road(76, -50, -6); T.road(110, 0, -28, { w: 6.4 }); mark('tunel', here()); T.flags = F.INDOOR; T.road(50, 0, -4, { w: 6 }); T.tube(140, 1, 8, -1); T.road(90, 44, 0); T.road(100, 0, 14, { w: 7 }); mark('acik', here() - 16); mark('ray', here()); T.flags = 0; T.road(80, -46, 4, { w: 8.5 }); T.road(80, 0, 0); mark('gar', here()); T.road(50, 0, 0, { w: 9 }); mark('finish', here()); T.road(210, 0, 0, { w: 9 });
  const q = T.marks.tunel - L.base, r = T.marks.ray - L.base; toys('parcel', 60, [-5.4, -3.8]); coins(80, -4, 4, 7); boxes(170); coins(240, 3, -3, 8, 8); toys('parcel', 310, [4.4, 6]); boxes(340); pad(q - 40, 0, 5); pad(q + 40, 0, 5); coins(q + 80, 0, 0, 7, 12); star(q + 128, 0); boxes(q + 224, [-3.6, -1.2, 1.2, 3.6]); coins(q + 262, 3, -3, 7, 8); pad(r - 60, 0, 5); coins(r + 30, -4, 4, 7); pad(r + 130, 0, 6); sight(20, 330); sight(r + 60, r + 200, -0.6); spot('gemi', 'moin', q + 62, 116);
}

export function build(c) {
  quiet(c); const r = c.r, L = c.len, S = c.mark('tunel'), R = c.mark('ray'), G = c.mark('gar'), MOUTH = S - 28, OUT = R - 30, TOP = [3, 2], QUAY = 16, M = new THREE.Matrix4();
  const at = (s, x, y = 0, ry = 0) => c.mat(s, x, y, ry).clone(), out = (s, sd, d) => sd * (c.hw(s) + d), who = (m, o) => c.crowd.add(m, r.pick(COATS), r.pick(HATS), 0, -1, o), cheer = () => ({ calm: r.pick(['clap', 'idle', 'talk', 'wave']), loud: r.pick(['wave', 'cheer', 'clap']) }), face = (s, x, y = 0.15) => at(s, x, y, x > 0 ? -PI / 2 : PI / 2);
  const smoke = [], lampAt = (s, x, y = 0.14) => { lamp(c.at(s, x, y)); c.glow(s, x * 0.8, 5, WARM, 1.7, 11); };

  // ---- Water: below the city, and at the station; never where the road goes down -----------------------------
  { const w = c.water(SEA, 0x081424, { max: 3 }), u = w.material.userData.u, shore = [...c.mat(S + 8, 0).elements], d = c.dir(S), quay = [...c.mat(G, QUAY).elements], g = c.dir(G); c.waterMesh = null; c.mirrorY = null; w.scale.set(1.4, 1, 1.4); c.anims.push((t, dt, s) => { const city = s < S; w.visible = (s > 150 && s < MOUTH + 6) || s > R - 170; if (city) u.uCutA.value.set(shore[12], shore[14], -d.x, -d.z); else u.uCutA.value.set(quay[12], quay[14], g.z, -g.x); }); }

  // ---- The shopping streets --------------------------------------------------------------------------
  const own = quarter(c, 0), road = nearest(c, -30, S + 10), end = [...c.mat(S, 0).elements], dS = c.dir(S).clone(), past = (x, z) => (x - end[12]) * dS.x + (z - end[14]) * dS.z, level = (s) => Math.max(TOP[0], c.mat(clamp(s, 0, S), 0).elements[13]);
  const city = place(c, (s) => s < MOUTH + 8, () => {
    const b = c.b, END = S - 72, sign = shops(c), low = (x, z) => { const [D, , Y, s, hw] = road(x, z); return D < hw + 1 ? Math.min(level(s), Y) - 0.9 : D < hw + 13 ? Math.min(level(s), Math.max(Y, level(s) - 4)) - 0.12 : level(s) - 0.08; };
    ground(c, [-1560, -860, -1420, -760], 7, (x, z) => { const [D, , , s, hw] = road(x, z); return !own(x, z) || past(x, z) > 12 || (s > END - 16 && D < hw + 5) ? null : low(x, z); }, 'walk', [0.62, 0.6, 0.6], [true, false]);
    for (const sd of [-1, 1]) sheet(c, 'walk', END - 24, MOUTH, (s, hw, y) => [[sd * (hw + 1.6), level(s) + 0.02], [sd * (hw + 17), level(s) + 0.02]], 0xa8a4a4, 0); sheet(c, 'walk', MOUTH - 0.5, S + 12, (s, hw) => [[-hw - 17, TOP[0] + 0.02], [hw + 17, TOP[0] + 0.02]], 0xa8a4a4, 0);
    c.kerb(0, END, 0, 7); const KINDS = ['apartman', 'pera', 'karakoy', 'apartman', 'pasaj'], BOARD = { ...SIGNS, pera: [[-3.15, 4.15, 3.4], [3.15, 4.15, 3.4]] }; c.street(3, 330, -1, 5.6, { kinds: KINDS, xmas: false, jit: 0.15 }); c.street(3, 330, 1, 5.6, { kinds: KINDS, xmas: false, jit: 0.15 });
    for (const sd of [-1, 1]) for (let s = 338, i = sd > 0 ? 2 : 0; s < MOUTH + 6; i++) { const kind = KINDS[i % 5], w = K.house(kind).width; c.houses.add(kind, c.mat(s + w / 2, out(s + w / 2, sd, 19.4), level(s + w / 2) + 0.06, sd > 0 ? -PI / 2 : PI / 2, true).clone(), { width: w, seed: r(), xmas: false }); s += w + 0.1; } // along the way down they stand further back, on the level of the street
    const row = [...c.houses.list]; row.forEach((h, i) => { b.at(h.m).box('stone', 0, -9, 0, K.house(h.kind).width, 9.1, 12.4, 0xa89c90); const [shop, name] = GOODS[(i * 3 + 1) % GOODS.length]; h.b[3] += shop - h.b[3] % 16; for (const q of BOARD[h.kind] || []) sign.shop(name, h.m, q, 0.62); if (i % 2) pots(b.at(h.m.clone().multiply(M.makeTranslation(0, 0.1, 7.9))), r); });
    homes(c, sites(c, [-1540, -880, -1400, -780], 20, (x, z) => { const [D, , , s, hw] = road(x, z); return !own(x, z) || !own(x - 14, z) || !own(x, z + 14) || past(x, z) > -6 || D < hw + 34 ? null : level(s) - 0.4; }), 0.7, true);
    // Light over the road, trees and firs with lamps, snow in the gutter
    for (let s = 16, i = 0; s < END; s += 22, i++) curtain(c.at(s, 0, 0), r, c.hw(s) + 5.4, 11.4, i % 3); for (let s = 12, i = 0; s < END - 4; s += 13, i++) for (const sd of [-1, 1]) if ((i + (sd > 0 ? 1 : 0)) % 2) wound(c.at(s, out(s, sd, 2.1), 0.14), r, r.range(6.5, 8.5)); else lampAt(s, out(s, sd, 1.1));
    for (const sd of [-1, 1]) for (const [a, e] of [[2, 150], [158, 262], [268, END]]) c.strip('snow', a, e, sd, [[0.28, 0.13], [0.45, 0.24], [0.95, 0.22], [1.25, 0.13]], 0xffffff, { step: 2, bump: 0.05 });
    tree(c, b.at(at(128, out(128, 1, 4.4), 0.14)), r, 12); for (const [s, sd] of [[52, -1], [205, 1], [296, -1]]) { const t = b.at(face(s, out(s, sd, 4.2))); present(t, 0, 0, 2.2, 2, 0xb81c24); present(t, 1.9, 0.5, 1.3, 1.2, 0xf0ece0, 0xc01c24, 0.4); present(t, -1.8, 0.4, 1.5, 1, 0x1c5a3c, 0xe0a838, -0.3); t.light(0, 2.6, 1, 3, 0xffd090, 0.5); }
    for (const [s, sd] of [[34, 1], [176, -1], [252, 1], [318, 1]]) { const m = face(s, out(s, sd, 2.7)), t = b.at(m); I.cart(t, 1); sign.put('KESTANE', t.local(0, 0.72, 0.52), 1.7, 0.36); smoke.push([m.elements[12], m.elements[13] + 1.5, m.elements[14], 1.1, 0.6]); who(t.local(0.1, 0, -1).clone(), { kind: 'talk' }); for (const x of [-0.9, 0.9]) who(t.local(x, 0, 1.6, 0, PI, 0).clone(), { kind: 'idle' }); }
    for (const sd of [-1, 1]) { stroll(c, 6, END - 10, sd, 1.5, 0.3, { w: 3.6 }); for (let i = 0; i < 62 * Q.crowd; i++) { const s = r.range(6, END - 6); who(at(s, out(s, sd, r.range(1.4, 4.6)), 0.14, r() * TAU), { calm: r.pick(['idle', 'talk', 'lift']), loud: r.pick(['wave', 'cheer']) }); } }
    // Down to the water: lamps on the walls, trees behind them, ferries under light
    for (let s = END + 6; s < MOUTH; s += 17) for (const sd of [-1, 1]) { const y = level(s) - c.mat(s, 0).elements[13]; lampAt(s, out(s, sd, 3.4), y); wound(c.at(s + 8, out(s, sd, 8), level(s + 8) - c.mat(s + 8, 0).elements[13]), r, r.range(6, 8)); }
    sign.done();
  });
  city.name = 'nisantasi';

  // ---- Under the sea --------------------------------------------------------------------------------
  const under = place(c, (s) => s > 250 && s < R + 150, () => { tup(c, { down: S - 84, mouth: MOUTH, a: S, sea: [S + 214, S + 292], b: R - 42, out: OUT, up: R + 80 }, TOP); footbridge(c, R - 6, TOP[1], 'HAYDARPAŞA'); }); under.name = 'tunel';

  // ---- The station on the water ------------------------------------------------------------------------
  const gar = place(c, (s) => s > R - 180, () => {
    const b = c.b, near = nearest(c, R - 110, L), flat = (x, z) => near(x, z)[1], IRON = 0x8a8c90;
    ground(c, [-960, -300, -1960, -1230], 9, (x, z) => { const [D, X, Y0, s, hw] = near(x, z); return X > QUAY + 7 || (s < R + 80 && s > OUT - 6 && D < hw + 6) ? null : s > R && D < hw + 13 ? Math.min(TOP[1], Y0) - (D < hw + 1 ? 0.9 : 0.12) : TOP[1] - 0.06; }, 'walk', [0.6, 0.58, 0.58], [false, false]);
    const Y = TOP[1]; sheet(c, 'walk', R - 110, OUT, (s, hw) => [[-hw - 20, Y], [QUAY, Y]], 0x9c9894, 0); for (const [sd, w] of [[-1, 20], [1, 0]]) sheet(c, 'walk', OUT - 0.5, R + 82, (s, hw) => [[sd * (hw + 1.6), Y], [sd > 0 ? QUAY : -hw - w, Y]], 0x9c9894, 0);
    c.kerb(R + 80, L, -1, 16); sheet(c, 'walk', R + 80, L + 70, (s, hw) => [[hw + 0.26, Y + 0.14], [QUAY, Y + 0.14]], 0xa09c98, 0); c.strip('plain', R + 80, L, 1, [[-0.02, -0.05], [0, 0.13], [0.26, 0.15]], 0x9a9692, { step: 3 });
    // Edge of the quay: wall, balustrade, lamps
    sheet(c, 'stone', R - 110, L + 70, () => [[QUAY, Y + 0.2], [QUAY + 0.1, -7]], 0x9a9488, -1); sheet(c, 'plain', R - 110, L + 70, () => [[QUAY - 0.5, Y + 0.2], [QUAY - 0.5, Y + 0.45], [QUAY + 0.1, Y + 0.45], [QUAY + 0.1, Y + 0.1]], 0xd0c8ba, 1); for (let s = R - 60; s < L; s += 3) { const t = c.at(s, QUAY - 0.2, Y + 0.45, 0, true); t.box('plain', 0, 0, 0, 0.34, 0.85, 0.34, 0xe0d8ca); for (const y of [0.35, 0.72]) t.box('metal', 0, y, -1.5, 0.06, 0.06, 3, 0x2a3236); }
    for (let s = R + 84; s < L; s += 24) { lampAt(s, QUAY - 1.4); lampAt(s + 12, out(s, -1, 1.2)); } c.strip('snow', R + 82, L, -1, [[0.28, 0.13], [0.5, 0.26], [1.1, 0.22], [1.5, 0.13]], 0xffffff, { step: 2, bump: 0.05 }); sheet(c, 'snow', R - 60, L + 70, () => [[QUAY - 2.2, Y + 0.16], [QUAY - 1.4, Y + 0.36], [QUAY - 0.55, Y + 0.34]], 0xffffff, 0);

    // The building, turned a little towards those who arrive; the clock in its gable is what the road leads to
    const site = at(G + 116, -60, 0, 0.78); floodlit(c.land('haydarpasa', site, 1), K.LAND.haydarpasa.lit); c.star(G + 116, -46, 26, 70); { const t = b.at(site); for (const s of [-1, 1]) { t.box('stone', s * 25, 0, 20, 16, 0.7, 6, 0xc8bca4); for (let i = 0; i < 5; i++) { const m = t.local(s * 25 + (i - 2) * 3, 0.7, 20).clone(); fir(c.b.at(m), 3.4, true, r); t.at(site); } } for (const s of [-1, 1]) for (const x of [16, 24, 32]) t.box('glow', s * x, 0.05, 13.6, 1.4, 0.16, 0.5, 0xffe0b0, 0, 2.4); }

    // Tracks that come in on the left and end beside the station; a train that arrives together with the kart
    const LINES = [-19.5, -24.4, -29.3], STOP = G + 34; for (const x of LINES) { sheet(c, 'plain', R - 100, STOP, () => [[x - 1.9, Y + 0.02], [x - 1.5, Y + 0.2], [x + 1.5, Y + 0.2], [x + 1.9, Y + 0.02]], 0x4a443e, 0); for (const e of [-0.75, 0.75]) sheet(c, 'metal', R - 100, STOP, () => [[x + e - 0.05, Y + 0.38], [x + e + 0.05, Y + 0.38]], IRON, 0); for (let s = R - 100; s < STOP; s += 0.9) c.at(s, x, Y + 0.2, 0, true).box('plain', 0, 0, 0, 2.5, 0.1, 0.26, 0x5a5650); const t = c.at(STOP + 0.6, x, Y + 0.2, 0, true); t.box('metal', 0, 0.9, 0, 2.6, 0.5, 0.4, 0xb8241c); for (const e of [-0.9, 0.9]) t.box('metal', e, 0, 0, 0.3, 1.6, 0.4, 0x3a3e42); t.light(0, 1.8, 0.3, 1.2, 0xff3020, 1.4); }
    for (let s = G - 82; s < STOP; s += 9) { const t = c.at(s, LINES[0] + 2.45 + 1.7, Y, 0, true); t.box('stone', 0, 0, -4.5, 3.2, 0.95, 9, 0xb0a89c); t.box('plain', 1.5, 0.95, -4.5, 0.3, 0.03, 9, 0xf0d040); t.cyl('metal', 0, 0.95, 0, 0.13, 0.11, 3.6, 0x2c4a44, 8); for (const e of [-1, 1]) I.stick(t, 'metal', [0, 3.7, 0], [e * 1.4, 4.5, 0], 0.06, 0x2c4a44); t.box('plain', 0, 4.5, -4.5, 4.2, 0.16, 9, 0x6a6e70); t.box('plain', 2.1, 4.2, -4.5, 0.08, 0.5, 9, 0xe8dcc0); t.box('glow', 0, 4.42, -4.5, 0.2, 0.08, 5, 0xffe2b0, 0, 2.4); c.glow(s + 4, LINES[0] + 4, 4, WARM, 1.6, 9); }
    { const n = 6, engine = I.fleet(c, 1, (q) => railCar(q, 0xa8201c, true), { gloss: 'plain', glass: 'plain' }), cars = I.fleet(c, n - 1, (q) => railCar(q, 0x2a4a7a, false), { gloss: 'plain', glass: 'plain', metal: 'plain' }), rest = I.fleet(c, 5, (q) => railCar(q, 0x7a2420, false), { gloss: 'plain', glass: 'plain', metal: 'plain' }); let p = R - 20; for (let i = 0; i < 5; i++) rest(i, c.mat(STOP - 12 - i * 16.6, LINES[2], Y + 0.36, 0, true)); c.anims.push((t, dt, s) => { if (s < R - 180) return; const go = clamp(R + 22 + (s - R) * 0.72, R - 20, STOP - 11); p = Math.abs(go - p) > 60 ? go : damp(p, go, 3, dt); engine(0, c.mat(p, LINES[1], Y + 0.36, 0, true)); for (let i = 1; i < n; i++) cars(i - 1, c.mat(Math.max(R - 104, p - i * 16.6), LINES[1], Y + 0.36, 0, true)); }); }

    // Houses of the quarter behind, the old city across the water
    for (let s2 = R - 40, i = 0; s2 < G - 6; s2 += 15.5, i++) c.houses.add(['karakoy', 'apartman', 'karakoy', 'pera'][i % 4], c.mat(s2, -52, Y, PI / 2, true).clone(), { seed: r(), xmas: false });
    homes(c, sites(c, [-940, -320, -1920, -1240], 21, (x, z) => { const [D, X, , s] = near(x, z); return X > -66 || (s > G + 20 && s < L - 2 && X > -150) || D > 330 ? null : Y - 0.3 + 26 * smooth((-X - 60) / 220); }), 0.7, true); ground(c, [-960, -300, -1960, -1230], 18, (x, z) => { const X = flat(x, z); return X > -50 ? null : Y - 1.2 + 26 * smooth((-X - 60) / 220); }, 'walk', [0.36, 0.36, 0.38], [false, false]);
    for (const [n, s, x, k, ry] of [['sultanahmet', G + 330, 420, 1.2, -0.9], ['ayasofya', G + 200, 470, 1.2, -1.1], ['topkapi', G + 60, 450, 1.2, -1.3]]) c.land(n, at(s, x, 8, ry), k); homes(c, sites(c, [-300, 160, -1700, -900], 21, (x, z) => { const X = flat(x, z), d = X - 390; return d < 0 || d > 120 ? null : SEA + 1 + 16 * smooth(d / 60); }), 0.4);

    // On the water: the house of the ferries, one at its landing, others under way
    { const t = c.at(G - 34, QUAY + 14, Y, -PI / 2, true); ferryHouse(t); for (const f of [1, -1]) for (let i = 0; i < 7; i++) { const door = i % 2 > 0; t.box('glow', (i - 3) * 3, door ? 0.6 : 1.5, f * 5.38, 1.35, door ? 2.9 : 2, 0.04, 0xffc878, 0, 0.8); t.box('plain', (i - 3) * 3, door ? 0.6 : 1.5, f * 5.41, 0.07, door ? 2.9 : 2, 0.05, 0xf4f0e4); } for (const e of [-9, 0, 9]) t.light(e, 5.2, 6.4, 3, 0xffd090, 0.7); c.glow(G - 34, QUAY + 3, 4, WARM, 2, 14); const WAY = [[G - 20, 150, G + 200, 60, 4], [G + 300, 120, G - 60, 220, 5]], f = I.fleet(c, 3, I.vapur, { gloss: 'plain', glass: 'plain' }), A = new THREE.Vector3(), B = new THREE.Vector3(); f(0, c.mat(G + 30, QUAY + 8.5, SEA + 0.15, 0.02, true)); const P = WAY.map(([s0, x0, s1, x1, v]) => { A.setFromMatrixPosition(c.mat(s0, x0, SEA, 0, true)); B.setFromMatrixPosition(c.mat(s1, x1, SEA, 0, true)); return [A.x, A.z, B.x, B.z, v]; }); c.anims.push((t2, dt, s) => { if (s > R - 180) P.forEach(([x0, z0, x1, z1, v], i) => { const l = Math.hypot(x1 - x0, z1 - z0), q = (t2 * v / l + i * 0.4) % 2, u = q < 1 ? smooth(q) : 1 - smooth(q - 1), k = q < 1 ? 1 : -1; f(i + 1, M.makeRotationY(Math.atan2(-(x1 - x0) * k, -(z1 - z0) * k)).setPosition(lerp(x0, x1, u), SEA + 0.15 + Math.sin(t2 + i) * 0.1, lerp(z0, z1, u))); }); }); }

    // Everybody has come: people behind barriers, trees with lamps, chestnuts, light over the road
    const A0 = R + 92; c.fence(A0, L - 30, -1); c.fence(A0, L - 30, 1); for (let s = A0; s < L - 34; s += r.range(0.45, 0.95) / Q.crowd) for (const sd of [-1, 1]) if (r() < 0.86) who(face(s, out(s, sd, r.range(1, sd > 0 ? 3.6 : 4.4)), 0.15), cheer()); for (let i = 0; i < 90 * Q.crowd; i++) { const t = r() * TAU, d = r.range(20, 30); const m = site.clone().multiply(M.makeRotationY(r() * TAU).setPosition(Math.cos(t) * d, 0.1, 20 + Math.abs(Math.sin(t)) * 9)); if (Math.abs(flat(m.elements[12], m.elements[14])) > 15) who(m, cheer()); }
    for (let s = R + 86, i = 0; s < L; s += 21, i++) wound(c.at(s, out(s, -1, 6.6), 0.14), r, r.range(6.5, 8)); for (const s of [G - 60, G - 12, G + 150]) curtain(c.at(s, 0, 0), r, c.hw(s) + 3.4, 11, s === G - 12 ? 1 : 0); inflatable(Object.assign(Object.create(c), { hw: (s) => c.hw(s) + 1.7 }), G + 50, 'VARIŞ', 0xf4f0e8, 0xc8141e); /* its feet stand further out than usual, not before the eyes of those who drive along the edge */ tree(c, b.at(at(G + 24, -17.5, 0.1)), r, 13); tree(c, b.at(at(L + 26, 0, 0)), r, 17);
    for (const [s, sd] of [[G - 44, -1], [G + 86, 1]]) { const m = face(s, out(s, sd, 5.4)), t = b.at(m); I.cart(t, 1); smoke.push([m.elements[12], m.elements[13] + 1.5, m.elements[14], 1.1, 0.6]); }
    fireworks(c, R + 180, 150, 66, (s) => s > OUT - 90 && s < R + 80); fireworks(c, G + 150, 95, 80, (s) => s > R + 60); fireworks(c, G + 210, -150, 105, (s) => s > R + 60); fireworks(c, G + 290, 40, 90, (s) => s > G - 60);
  });
  gar.name = 'gar'; I.steam(c, smoke);
}
