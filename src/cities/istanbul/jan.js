// January: snow on Taksim square. Down the long shopping street beside the old red tram, and steeply down to the harbour.
import * as THREE from '../../../vendor/three.module.min.js';
import { M as PAINTS, buffers } from '../../gfx.js';
import { COATS, HATS, parasol, stroll } from '../../kit.js';
import { snowman, bare, car } from '../../props.js';
import { lift } from '../../roofs.js';
import { LAND } from '../../buildings.js';
import { TAU, lerp, smooth } from '../../util.js';
import { floodlit } from './light.js';
import { shops } from './dukkan.js';
import { GOODS, SIGNS } from './houses.js';
import { lantern, nostalji, sledge, cat, laundry } from './istiklal.js';
import { nearest } from './nearest.js';
import * as I from './kit.js';
import { quiet } from './yer.js';

const PI = Math.PI, RAILS = 2.7, LEFT = 6.9, RIGHT = 4.3, WARM = 0xffb878; // RAILS: middle of the tram track beside the lane, LEFT, RIGHT: where the fronts of the street begin
const BOARDS = { ...SIGNS, pera: [[-3.15, 4.15, 3.4], [3.15, 4.15, 3.4]], pasaj: [[-5.15, 3.95, 3.2], [5.15, 3.95, 3.2]] };

export const env = { night: 0.45, top: 0x5a6c88, mid: 0x8c9cb4, hor: 0xc8ccd4, fog: 0xa8b2c2, dens: 0.0062, sun: [70, 24], sunC: 0xdce6f8, sunI: 1.0, hemi: 1.1, hs: 0xc0d0e8, hg: 0x7c8494, exp: 1.0, cloud: 1, snow: 1, wind: 0.35, win: 1.8, bloom: 0.75 };
export const lights = { liman: { ...env, night: 0.56, top: 0x3c4c70, mid: 0x7484a4, hor: 0xb8b8c4, fog: 0x8c98b0, dens: 0.0026, win: 2.1 } }; // from the top of the steep lanes the harbour shows
export const gate = { at: 'yokus', light: 'liman', before: 70, after: 30 };
export const road = { snow: 0.75, wet: 0.2, cobble: true, end: { snow: 0.1, wet: 0.7 } };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, toys, star, sight, mark, here } = L;
  T.pos = [-5.58, 40, -79.805]; // so that all stretches from the third on keep the places in the world for which they were built
  T.road(110, 0, 0, { w: 9 }); T.road(80, -44, -1, { w: 7.5 }); T.road(150, 0, -4); T.road(70, 26, -2); T.road(80, 0, -4); mark('yokus', here()); T.road(80, -50, -13, { w: 7 }); T.road(70, 68, -10); T.road(60, 0, -5); T.road(50, -14, -1, { w: 8 }); // the last part runs in front of the houses above the quay, which belong to the next stretch
  const q = T.marks.yokus - L.base; toys('snowman', 60, [-6, 6]); coins(90, -4, 4, 6); boxes(190); coins(250, 4, 4, 9, 8); kicker(352, -3.4, 5, 13, 2.6, 'snow'); star(374, -3.4, 4.4); boxes(q - 50); pad(q - 14, 0, 5); coins(q + 60, -3, 3, 7, 8); pad(q + 140, 0, 5); sight(0, 110); sight(230, 440, 1); add('cue', 300, 0, { what: 'snow', strength: 0.5, side: 1, off: 1.4 }); add('cue', 20, 0, { what: 'snow', strength: 0.5, side: -1, off: 1.4 });
}

export function build(c) {
  c.ahead = 180; quiet(c); const r = c.r, L = c.len, yo = c.mark('yokus'), V = new THREE.Vector3(), M = new THREE.Matrix4(), R = new THREE.Matrix4(), sign = shops(c), smoke = [];
  const at = (s, x, y = 0, ry = 0) => c.mat(s, x, y, ry).clone(), face = (s, x, y = 0.14) => at(s, x, y, x > 0 ? -PI / 2 : PI / 2), out = (s, sd, d) => sd * (c.hw(s) + d);

  // ---- Ground ----------------------------------------------------------------
  // One field of snow as high as the road beside it. Below the lanes on the right it lies on the hill of the next stretch (the same slope as there).
  const HF = c.mat(c.mark('deck1'), 0, 0, 0, true).clone().invert(), hill = (x, z) => { V.set(x, 0, z).applyMatrix4(HF); return 20 * smooth((V.z - 404) / 90) * (0.55 + 0.45 * smooth(1 - Math.abs(V.x - 30) / 260)); };
  const beside = nearest(c, -160, L + 40);
  const H = (x, z) => { const [d, X, y, s, hw] = beside(x, z), far = d - hw, under = y - 0.6; if (far < (s > 118 ? 11 : 1)) return X > 0 && s > yo + 6 && far > 3 ? Math.min(hill(x, z) + 0.45, under) : under; if (X > 0 && s > yo + 6) return Math.min(hill(x, z) + 0.45, y - 0.2); return s > yo + 30 ? lerp(y - 0.1, 0.35, smooth((far - 13) / 45)) : y - 0.1; };
  { const p = [], n = [], col = [], st = 6, E = c.mat(L, 0).elements, d = c.dir(L), past = (x, z) => (x - E[12]) * d.x + (z - E[14]) * d.z, h = new Map(), v = (i, k) => { const key = i * 1000 + k; if (!h.has(key)) { let x = -180 + i * st, z = -170 + k * st; const y = H(x, z), o = Math.max(past(x, z), 0); h.set(key, [x - o * d.x, y, z - o * d.z, o, beside(x, z)[0]]); } return h.get(key); }, A = new THREE.Vector3(), B = new THREE.Vector3();
    for (let i = 0; i < 110; i++) for (let k = 0; k < 150; k++) { const q = [v(i, k), v(i + 1, k), v(i + 1, k + 1), v(i, k + 1)]; if (q.every((u) => u[3] > 0) || q.every((u) => u[4] > 150)) continue; for (const f of [[0, 2, 1], [0, 3, 2]]) { const [a, b, e] = f.map((j) => q[j]); A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); A.cross(B).normalize(); for (const w of [a, b, e]) { p.push(w[0], w[1], w[2]); n.push(A.x, A.y, A.z); col.push(1, 1, 1); } } }
    const m = new THREE.Mesh(buffers({ position: p, normal: n, color: col }), PAINTS.snow); m.receiveShadow = true; m.name = 'ground'; c.g.add(m); }
  c.at(L - 0.4, -c.hw(L) - 174, 0).box('stone', 0, -6, 0, 300, 6.4, 0.8, 0x9a948a); // the quay goes on to the left along the border
  // A ridge of swept snow marks the edge of the lane; behind it tram track and pavements
  const ridge = (a, b, sd) => c.strip('snow', a, b, sd, [[-0.25, -0.03], [0.08, 0.3], [0.42, 0.42], [0.8, 0.24], [1.05, 0.1]], 0xffffff, { step: 2, bump: 0 }); for (const sd of [-1, 1]) ridge(-40, L, sd);
  const walk = (a, b, sd, p, col = 0xe4e6ea) => c.strip('walk', a, b, sd, p, col, { step: 3 }); walk(-40, 128, 1, [[1, 0.06], [4, 0.07], [8, 0.05]]); walk(-40, 128, -1, [[1, 0.06], [4, 0.07], [8, 0.05]]); walk(127, yo, 1, [[1, 0.1], [2.8, 0.13], [RIGHT + 0.6, 0.14]]); walk(127, yo, -1, [[1, 0.06], [RAILS + 1.3, 0.07]], 0xb4b8c0); walk(127, yo, -1, [[RAILS + 1.3, 0.07], [RAILS + 1.32, 0.19], [LEFT + 0.6, 0.2]]);
  for (const e of [-0.72, 0.72]) c.strip('metal', 70, yo, -1, [[RAILS + e - 0.05, 0.06], [RAILS + e - 0.05, 0.12], [RAILS + e + 0.05, 0.12], [RAILS + e + 0.05, 0.06]], 0x8a9098, { step: 3 }); c.strip('plain', 70, yo, -1, [[RAILS - 0.02, 5.1], [RAILS + 0.02, 5.1]], 0x181a20, { step: 5, flip: true });

  // ---- The square ----------------------------------------------------------------
  const lit = (n, m) => floodlit(c.land(n, m), LAND[n].lit);
  lit('camii', at(152, 44, 0, -0.5)); c.land('anit', at(84, -29, 0, 0.62), 1.35); c.land('maksem', at(150, out(150, 1, 11.5), 0, -0.9)); c.land('mektep', at(388, out(388, -1, 15.5), 0, 1.24)); c.land('kilise', face(438, out(438, 1, RIGHT + 13), 0)); c.land('okul', at(394, -66, -0.3, 1.1));
  // The opera house: a wide front of glass bars, behind it the great red ball of the foyer
  { const b = c.at(24, -88, 0, PI / 2); b.box('plain', 0, 0, -9, 62, 21, 14, 0x3a3e46); b.box('glow', 0, 0.6, -1.9, 58, 18.6, 0.1, 0xffc890, 0, 0.42); for (let k = 0; k < 4; k++) b.box('plain', 0, 4.4 + k * 4.6, -1.2, 58, 0.24, 1.5, 0x5a4a3c); b.ball('gloss', -4, 9.6, 1.2, 7.6, 0xc02018, 1.25, 1, 32); for (let i = 0; i <= 29; i++) if (Math.abs(i * 2 - 29 + 4) > 7.4) b.box('metal', -29 + i * 2, 0, 0, 0.22, 20, 0.5, 0xd4d8dc); for (const y of [0.3, 5, 10, 15, 19.8]) for (const [x, w] of [[-20.5, 17], [16.3, 25]]) b.box('metal', x, y, 0.05, w, 0.2, 0.5, 0xd4d8dc); b.box('plain', 0, 19.8, 0, 62, 1.4, 2.4, 0xe0e2e4); b.box('snow', 0, 21.1, -7, 62.6, 0.4, 17, 0xffffff); c.glow(24, -80, 4, 0xffc890, 2, 26); }
  const add = (kind, m, w) => c.houses.add(kind, m, { width: w, seed: r(), xmas: false }), WIDE = { pera: 11, pasaj: 15, karakoy: 14, apartman: 12, cumba: 9 };
  // Rows round the square, their fronts towards it. From one point to another, the fronts to the right of the way
  const row = (s0, x0, s1, x1, kinds) => { const A = at(s0, x0).elements, B = at(s1, x1).elements, dx = B[12] - A[12], dz = B[14] - A[14], l = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx); for (let d = 0, last; d < l - 4;) { let k; do k = r.pick(kinds); while (k === last); last = k; const w = WIDE[k] * r.range(0.95, 1.08), u = (d + w / 2) / l; add(k, M.makeRotationY(ry).setPosition(A[12] + dx * u, lerp(A[13], B[13], u) - 0.2, A[14] + dz * u).clone(), w); d += w; } };
  const TOWN = ['karakoy', 'apartman', 'pera', 'karakoy']; row(-70, 74, -70, -100, TOWN); row(104, 70, -70, 70, TOWN); row(66, -92, 122, -78, TOWN); row(-70, -100, -14, -96, TOWN);
  for (const [s, x, ry] of [[30, out(30, 1, 5.5), -PI / 2 + 0.3], [98, out(98, -1, 5), PI / 2 - 0.3]]) { const b = c.at(s, x, 0.06, ry), chest = s > 50; I.cart(b, chest ? 1 : 0); sign.put(chest ? 'KESTANE' : 'SICAK SİMİT', b.local(0, 0.72, 0.52), 1.7, 0.36); if (chest) smoke.push([...V.set(0.1, 1.5, 0).applyMatrix4(b.m).toArray(), 1.1, 0.6]); c.crowd.add(b.local(0, 0, -1).clone(), 0x3a4a6a, 0x222222, 0, -1, { kind: 'talk' }); c.glow(s, x - Math.sign(x) * 1.4, 2.4, 0xffb060, 2, 7); }
  // Swept paths, trees full of small lamps, stands with cut flowers, taxis, pigeons that wait for crumbs
  for (const [s, x] of [[6, -34], [18, -56], [40, -60], [110, -56], [124, -44], [12, 28], [40, 36], [66, 30], [88, 40]]) { bare(c.at(s, x, 0), r.range(7.5, 10.5), r, { lights: true }); c.glow(s, x, 4, 0xffc070, 1.1, 9); }
  for (const [s, x, w, d] of [[40, -24, 26, 5], [84, -29, 30, 27], [22, 26, 30, 4], [112, 30, 26, 6]]) c.at(s, x, 0.02).box('stone', 0, 0, 0, w, 0.05, d, 0x8c9098);
  for (const [s, x] of [[52, 1], [58, 1], [64, 1], [44, -1], [38, -1]]) { const b = c.at(s, out(s, x, 5.4), 0.05, x > 0 ? -PI / 2 : PI / 2), top = r.pick([0xb82430, 0x2a7a6a, 0xe0a030, 0x3a5aa0]); for (let k = 0; k < 3; k++) { b.box('plain', 0, 0, 0.5 - k * 0.55, 3.6, 0.45 + k * 0.32, 0.5, 0x5a4030); for (let i = 0; i < 8; i++) { const col = r.pick([0xe8304a, 0xf8d030, 0xf07ab0, 0xf4f0ec, 0xe8682a, 0x9a4ac0]), px = -1.55 + i * 0.44; b.cone('plain', px, 0.44 + k * 0.32, 0.5 - k * 0.55, 0.17, -0.34, 0x2f6a34, 6); for (let j = 0; j < 5; j++) b.ball('plain', px + Math.cos(j * 1.26) * 0.12, 0.82 + k * 0.32 + (j % 2) * 0.05, 0.5 - k * 0.55 + Math.sin(j * 1.26) * 0.12, 0.085, col, 1.1, 0.8, 5); } } parasol(b, 0, -0.1, top); b.light(0, 2.1, 0.4, 2.4, 0xffd090, 0.8); c.glow(s, out(s, x, 4), 2, 0xffc080, 1.6, 6); c.crowd.add(b.local(0.4, 0, -1.5).clone(), 0x6a3a5a, 0xc8a878, 0, -1, { kind: 'talk' }); }
  for (let i = 0; i < 5; i++) car(c.at(-2 + i * 6.4, 15.5, 0.02, PI + 0.06), 0xf0b010, 0, { lights: true, taxi: true });
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 1.2 + r() * 4, b = c.at(50 + Math.cos(a) * d, out(50, -1, 6) + Math.sin(a) * d * 0.8, 0.08, r() * TAU), col = r.pick([0x7c828e, 0x8e949e, 0x5e646e, 0xb8b4b0]); b.ball('plain', 0, 0.13, 0, 0.1, col, 1, 0.85, 6); b.ball('plain', 0, r() < 0.4 ? 0.06 : 0.25, 0.1, 0.05, 0x4a5a5c, 1, 1, 5); b.box('plain', 0, 0.12, -0.14, 0.08, 0.03, 0.14, 0x4a4e58); }

  for (const s of [-24, 0, 24, 48, 72, 96, 120]) for (const sd of [-1, 1]) { lantern(c.at(s + (sd > 0 ? 12 : 0), out(s, sd, 1.9), 0.05)); c.glow(s + (sd > 0 ? 12 : 0), out(s, sd, 1.4), 3.6, WARM, 1.3, 8); }

  // ---- The long street --------------------------------------------------------------
  const BELLE = ['pera', 'apartman', 'pera', 'karakoy', 'pera'], street = (a, b, sd, kinds, y = 0) => c.street(a, b, sd, sd < 0 ? LEFT : RIGHT, { kinds, xmas: false, jit: 0.1, y });
  street(166, 254, 1, BELLE); add('pasaj', face(263, out(263, 1, RIGHT + 6.1), 0), 15.4); street(271, 422, 1, BELLE); street(455, yo - 4, 1, BELLE); street(140, 206, -1, BELLE); add('pasaj', face(216, out(216, -1, LEFT + 6.1), 0), 15.4); street(224, 360, -1, BELLE); street(413, yo + 4, -1, BELLE);
  for (const [s, x] of [[372, -34], [380, -42], [390, -36], [398, -44], [406, -37], [429, 13.6], [448, 13.6]]) bare(c.at(s, x, 0), r.range(7, 10), r);
  for (const [a, b, sd, w] of [[360, 414, -1, LEFT], [421, 456, 1, RIGHT]]) c.strip('snow', a, b, sd, [[w + 0.4, 0.15], [w + 9, 0.1], [w + 28, 0.05]], 0xffffff, { step: 3, clamp: true });
  row(414, 46, 462, 46, TOWN.slice(1)); // closes the yard behind the church
  // Light over the street: chains of lamps from house to house, each with three stars of rods
  for (let s = 172; s < yo - 6; s += 16) { const w0 = -out(s, 1, LEFT + 0.4), w1 = out(s, 1, RIGHT + 0.4), y = 10.6, b = c.at(s, 0, 0); b.string([w0, y, 0], [w1, y, 0], 34, 1.5, [0xffd890, 0xfff0d0], 0.36, 1.5); for (const t of [0.24, 0.5, 0.76]) { const x = lerp(w0, w1, t), h = y - 6 * t * (1 - t) - 1.0, k = t === 0.5 ? 1 : 0.72; I.stick(b, 'plain', [x, h, 0], [x, h + 1, 0], 0.02, 0x2a2c34, 0.02, 3); for (let i = 0; i < 4; i++) b.box('glow', x + Math.sin(i * PI / 4) * k, h - Math.cos(i * PI / 4) * k, 0, 0.07, 2 * k, 0.07, i % 2 ? 0xffc060 : 0xfff0d0, 0, 1.7, 0, i * PI / 4); b.light(x, h, 0, 2.6 * k, 0xffd890, 0.8); } }
  // The old tram goes to and fro between the square and the end of the street
  { const tram = I.fleet(c, 2, nostalji, { glass: 'gloss' }), A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), U = new THREE.Vector3(), len = yo - 118, put = (i, s) => { const x = -c.hw(s) - RAILS; A.setFromMatrixPosition(c.mat(s - 2.4, x, 0.08)); B.setFromMatrixPosition(c.mat(s + 2.4, x, 0.08)); A.sub(B).normalize(); X.set(A.z, 0, -A.x).normalize(); U.crossVectors(A, X); B.setFromMatrixPosition(c.mat(s, x, 0.1)); tram(i, M.makeBasis(X, U, A).setPosition(B)); };
    c.anims.push((t, dt, s) => { const on = s < yo + 120; tram.show(on); if (!on) return; for (let i = 0; i < 2; i++) { const q = ((t * 4.6) / len + i * 0.86 + 0.24) % 2; put(i, 104 + len * smooth(q < 1 ? q : 2 - q)); } }); }

  // ---- Down to the harbour -------------------------------------------------------------
  const LANE = ['cumba', 'apartman', 'cumba', 'pera'], n0 = c.houses.list.length; for (const [a, b, kinds] of [[yo + 6, 588, LANE], [592, 700, ['cumba', 'karakoy', 'cumba']]]) c.street(a, b, -1, 3.6, { kinds, xmas: false, jit: 0.3, y: 0.5 }); c.street(574, 630, 1, 3.4, { kinds: ['cumba', 'apartman', 'cumba'], xmas: false, jit: 0.1, y: 0.4 });
  for (const h of c.houses.list.slice(n0)) c.b.at(h.m).box('stone', 0, -15, 0, WIDE[h.kind], 15.05, 12.1, 0xb0a698); // the slope needs high foundations
  // Pavements in steps, each tread level
  const steps = (a, b, sd, w, st = 2.6) => { for (let s = a; s < b; s += st) { const k = 1 - sd * c.T.k[Math.floor(c.s0 + s)] * (c.hw(s) + w / 2), m = c.at(s, out(s, sd, 0.9 + w / 2), 0); m.box('stone', 0, -0.9, 0, w, 1.12, st * k + 0.03, 0xc4c8d0); } }; steps(yo, 700, -1, 2.8); steps(570, 640, 1, 2.8);
  // On the open side a wall holds the lane; behind its railing the roofs, the tower and the water
  const wall = (a, b, off) => { c.strip('stone', a, b, 1, [[off, 0.75], [off + 0.35, 0.75], [off + 0.4, -14]], 0xb8ae9e, { step: 3 }); c.strip('stone', a, b, 1, [[off - 0.02, 0], [off, 0.75]], 0xb8ae9e, { step: 3 }); c.strip('snow', a, b, 1, [[off - 0.05, 0.74], [off + 0.17, 0.92], [off + 0.42, 0.74]], 0xffffff, { step: 3 }); for (let s = a + 1; s < b; s += 2.6) c.at(s, out(s, 1, off + 0.17), 0.75).box('metal', 0, 0, 0, 0.06, 0.75, 0.06, 0x2a3034); for (const y of [1.15, 1.48]) c.strip('metal', a, b, 1, [[off + 0.14, y], [off + 0.17, y + 0.05], [off + 0.2, y]], 0x2a3034, { step: 3 }); }; wall(yo - 3, 573, 3); wall(630, L, 3.4);
  for (let s = yo + 14; s < 566; s += 10) for (const x of [16, 30, 44]) { const e = c.mat(s, x + c.hw(s)).elements, y = hill(e[12], e[14]) + 0.2; if (y + 15 < e[13]) add('cumba', at(s, x + c.hw(s), y - e[13], PI + r.range(-0.3, 0.3)), 9); }
  // Washing across the lane and from bay to bay
  for (const s of [582, 598, 615]) laundry(c.at(s, 0, 0), [-out(s, 1, 3.8), 7.6 + r(), 0], [out(s, 1, 3.6), 7.2 + r(), 1.5], r); for (const s of [512, 536, 560, 650, 676]) laundry(c.at(s, 0, 0), [-out(s, 1, 3.2), 6.6, -4], [-out(s, 1, 3.2), 6.4, 4.5], r);
  for (let s = yo + 12; s < 700; s += 24) { const b = c.at(s, -out(s, 1, 0.75), 0); lantern(b); c.glow(s, -out(s, 1, -1), 4.4, WARM, 1.6, 9); }

  for (const [s, x] of [[708, 15], [732, 18]]) bare(c.at(s, -x, 0), r.range(6.5, 9), r); for (let k = 0; k < 5; k++) { const b = c.at(704 + k * 9, -11.5, 0.1, PI / 2); b.box('plain', 0, 0.42, 0, 2, 0.07, 0.5, 0x7a5a3c); b.box('snow', 0, 0.49, 0, 1.9, 0.07, 0.44, 0xffffff); for (const q of [-0.8, 0.8]) b.box('plain', q, 0, 0, 0.08, 0.42, 0.4, 0x24302c); if (k % 2) lantern(c.at(708 + k * 9, -11, 0.05)); } // trees and benches on the quay

  // ---- People ----------------------------------------------------------------------------
  const kid = (m, o, k = 0.66) => c.crowd.add(m.scale(V.setScalar(k + r() * 0.06)), r.pick([0xd8322a, 0x2a8ad0, 0xf0b020, 0x3aa060, 0xe0609a]), r.pick([0xf0ece0, 0xc8322a, 0x2a4a8a]), 0, -1, o), OLD = { mix: ['talk', 'idle', 'mug', 'bag'], coats: COATS, hats: HATS, amp: 0.1, turn: 0.4 };
  // Two sides of a snowball fight, and the balls between them
  { const g = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 14), F = []; g.frustumCulled = false; g.name = 'snowballs'; c.g.add(g);
    for (const [s, x] of [[22, -out(22, 1, 7)], [86, -out(86, 1, 12)], [76, out(76, 1, 9)]]) { for (let i = 0; i < 8; i++) { const w = i % 2 ? 1 : -1, p = at(s + w * (4 + r()), x + (i >> 1) * 1.9 - 3, 0.05, w > 0 ? r.range(-0.3, 0.3) : PI + r.range(-0.3, 0.3)); F.push([V.setFromMatrixPosition(p).clone(), w, s, x]); kid(p, { calm: 'throw', loud: 'cheer' }, r() < 0.5 ? 0.66 : 0.9); } }
    c.anims.push((t, dt, s) => { g.visible = s < 200; if (!g.visible) return; for (let i = 0; i < 14; i++) { const a = F[(i * 5) % F.length], b = F[((i * 5) % F.length >> 3) * 8 + (i * 3 + (a[1] > 0 ? 0 : 1)) % 8], q = (t * 0.8 + i * 0.37) % 1; V.lerpVectors(a[0], b[0], q); V.y += 1.2 + 5.2 * q * (1 - q) - q * 0.4; g.setMatrixAt(i, M.makeTranslation(V.x, V.y, V.z)); } g.instanceMatrix.needsUpdate = true; }); }
  for (const [s, x] of [[14, 14], [66, -46], [92, 22]]) snowman(c.at(s, x, 0, x > 0 ? -1 : 1), 0.95); c.people(-14, 120, -1, 4.5, 8, 0.22, OLD); c.people(-14, 126, 1, 3, 7, 0.2, OLD);
  c.people(150, 420, 1, 1.5, 2.2, 0.4, { ...OLD, y: 0.14 }); c.people(150, yo, -1, RAILS + 1.8, 1.8, 0.3, { ...OLD, y: 0.2 }); c.people(420, yo, 1, 1.5, 2.2, 0.4, { ...OLD, y: 0.14 }); for (const sd of [-1, 1]) stroll(c, 160, yo - 14, sd, sd < 0 ? RAILS + 1.8 : 1.6, 0.12, { y: 0.17 }); c.people(yo + 4, 700, -1, 1.4, 1.8, 0.16, { ...OLD, y: 0.25 }); c.people(yo + 4, 568, 1, 1.6, 1, 0.2, { ...OLD, y: 0.05, turn: 0.8 });
  // Children slide down beside the wall on plastic bags; ropes pull them up again
  { const BAGS = [[0xd8322a, 0xf0ece0, 0x2a6ad0], [0x2a8ad0, 0xf0b020, 0xf0f0f0], [0xf0b020, 0xc8322a, 0x18a060], [0x9a4ac0, 0xf0ece0, 0xe04a2a]], set = BAGS.map((q) => I.fleet(c, 2, (b) => sledge(b, ...q), { gloss: 'plain' })), A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), U = new THREE.Vector3();
    c.anims.push((t, dt, s) => { const on = s > 330 && s < 640; for (const f of set) f.show(on); if (on) set.forEach((f, k) => { for (let i = 0; i < 2; i++) { const q = (t * 0.075 + (k + i * 4) * 0.139) % 1, u = q < 0.36 ? smooth(q / 0.36) : 1 - smooth((q - 0.36) / 0.64), w = yo + 8 + (k + i * 4) * 2.2 + u * 46, x = c.hw(w) + 1.35 + ((k + i) % 3) * 0.62; A.setFromMatrixPosition(c.mat(w - 0.6, x, 0.1)); B.setFromMatrixPosition(c.mat(w + 0.6, x, 0.1)); A.sub(B).normalize(); X.set(A.z, 0, -A.x).normalize(); U.crossVectors(A, X); f(i, M.makeBasis(X, U, A).setPosition(B)); } }); }); }
  // Cats: on the steps of a doorway, beside a wooden house somebody has built for them
  const FUR = [0xc87a34, 0x2a2624, 0xe8e0d0, 0x8a8078, 0xb89a70]; for (const [s, x, n] of [[159, out(159, 1, 3), 4], [470, out(470, 1, 3.2), 3], [518, -out(518, 1, 2.6), 5], [606, -out(606, 1, 2.6), 4]]) { const y = 0.2, m = at(s, x, y, x > 0 ? -PI / 2 : PI / 2), b = c.b.at(m); b.box('plain', 0, 0, -0.5, 1.3, 0.62, 0.7, 0xa8703c); b.roof('plain', 0, 0.62, -0.5, 1.5, 0.3, 0.9, 0xb03a2a); b.box('snow', 0, 0.9, -0.5, 0.5, 0.08, 0.9, 0xffffff); b.cyl('plain', 0, 0.08, -0.14, 0.2, 0.2, 0.02, 0x140e0a, 12, 1, PI / 2); b.cyl('metal', 0.8, 0, 0.3, 0.13, 0.1, 0.07, 0xc8ccd0, 10); for (let i = 0; i < n; i++) cat(c.b.at(m.clone().multiply(R.makeRotationY(r.range(-0.7, 0.7)).setPosition(-0.9 + i * 0.52, 0, 0.2 + r() * 0.5))), FUR[(i + Math.floor(s)) % 5], i === 1); }

  // The ramp of snow: cut blocks, a painted edge, arrows and the tracks of those who jumped before
  for (const e of c.course.ents) if (e.type === 'kicker' && e.s >= c.s0 && e.s < c.s0 + L) { const s = e.s - c.s0, n = 13, l = e.l / n, bed = (t) => { const y0 = lift(e, t), y1 = lift(e, t + 1 / n); return [(y0 + y1) / 2 + 0.02, Math.atan2(y1 - y0, l)]; };
    for (let i = 0; i < n; i++) { const [y, a] = bed(i / n), b = c.at(s + (i + 0.5) * l, e.x, 0), len = l / Math.cos(a) + 0.03; for (const k of [-1, 1]) { b.box('plain', k * (e.w / 2 - 0.16), y, 0, 0.34, 0.03, len, i % 2 ? 0xd8322a : 0xf4f4f0, 0, 1, a); for (const x of [0.75, 1.55]) b.box('plain', k * x, y, 0, 0.24, 0.012, len, 0x7f90ac, 0, 1, a); for (let q = 0.45; q < y - 0.1; q += 0.45) b.box('plain', k * (e.w / 2 - 0.05), q, 0, 0.03, 0.04, l, 0x93a6c4); b.box('plain', k * (e.w / 2 - 0.05), i % 2 ? 0 : 0.45, 0, 0.03, Math.max(0.05, Math.min(0.45, y - (i % 2 ? 0 : 0.45))), 0.04, 0x93a6c4); }
      if (i % 4 === 2) for (let x = -1.5; x < 1.55; x += 0.1) { const z = Math.abs(x) * 0.9 - 0.6; b.box('glow', x, y + 0.015 - z * Math.tan(a), z, 0.11, 0.02, 0.5, 0xff7a20, 0, 1.1, a); } } }

  // Signs, steam, what stays sharp
  { let i = 0; for (const h of c.houses.list) { const [shop, name] = GOODS[i++ % GOODS.length]; h.b[3] += shop - h.b[3] % 16; if (Math.hypot(...h.m.elements.slice(8, 11)) > 0.5 && h.p.y > 3) for (const q of BOARDS[h.kind]) sign.shop(name, h.m, q, 0.62); } }
  sign.done(); I.steam(c, smoke); c.star(110, 10, 12, 130); c.star(260, 0, 10, 120); c.star(400, 0, 10, 100); c.star(520, 6, 0, 30);
}
