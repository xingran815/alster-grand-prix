// April: millions of tulips in the park above the Bosphorus. The calmest part of the year.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch, M as PAINT, Q, buffers } from '../../gfx.js';
import { fallsMaterial, gulls, stroll } from '../../kit.js';
import { TAU, lerp, rng, smooth } from '../../util.js';
import { Field } from '../../lean.js';
import { dice, needleMat, pine, shape } from '../rome/kit.js';
import { many } from './bazaar.js';
import { haze, judas, kosk, picnic, rivers, rocks, swan, yali } from './emirgan.js';
import { piece, shore } from './far.js';
import { bench, lamp, sea } from './land.js';
import { nearest } from './nearest.js';
import { planes } from './planes.js';
import { fleet, vapur } from './kit.js';

const PI = Math.PI, SEA = -2.2, COATS = [0xf0c8d0, 0x8ab8d8, 0xf4f0e4, 0xe8b848, 0x6a9a7a, 0xc85a4a, 0x3a5a8a, 0xd8a0c0], HATS = [0xf4ecd8, 0xd8a8b8, 0x7a5a3a, 0x3a4a5a, 0xe8d8b0];
const RED = 0xd81e1e, YEL = 0xf8c818, VIO = 0x7a2a9a, WHI = 0xf6f2ea, PNK = 0xf078a8, ORA = 0xf07a1a, DARK = 0x4a1440;

export const env = { top: 0x2468c4, mid: 0x86bcec, hor: 0xf4f0dc, fog: 0xd8e4e4, dens: 0.0010, sun: [-80, 32], sunC: 0xfff0cc, sunI: 5.6, hemi: 0.9, hs: 0xb4d4f8, hg: 0x9cac74, exp: 0.98, cloud: 0.4, snow: 0, wind: 0.12, win: 0.1, bloom: 0.45 };
export const road = { snow: 0, wet: 0, lines: 0 };
export const traits = { dry: true };

export function lay(L) {
  // the two bends to the left lean less than usual, or the bank would hide the strait
  const { T, add, pad, boxes, coins, star, sight, mark, here } = L;
  T.road(110, 0, 4, { w: 8 }); T.road(120, 78, 7); T.road(110, -84, 5, { bank: 0.3 }); T.road(70, 0, 0); mark('kosk', here()); T.road(120, -72, -3, { bank: 0.3 }); T.road(110, 80, -6); T.road(80, 0, -7);
  for (let i = 0; i < 8; i++) add('key', 28 + i * 10.5, Math.sin(i * 0.9) * 2.8, { n: i, w: 3.4 }); coins(118, 4, -3, 7, 8); coins(180, 4, -4, 9, 8); boxes(300); pad(350, 0, 5); star(388, 5.6); coins(440, -4, 4, 9, 8); coins(560, 4, -4, 8, 8); boxes(640); sight(60, 600, 1);
}

// The shore below the park and the one across, in metres of the world: [x, z]
const COAST = [[900, -40], [800, -300], [705, -385], [668, -460], [612, -560], [540, -618], [470, -676], [520, -760], [580, -841]], ACROSS = [[1290, 120, 60], [1190, -300, 74], [1085, -560, 60], [985, -790, 66], [900, -985, 80], [770, -1180, 70], [560, -1390, 62], [300, -1600, 60]];

export function build(c) {
  c.ahead = 500; /* the stadium is there before the bend shows it */ const r = c.r, L = c.len, V = new THREE.Vector3(), M = new THREE.Matrix4(), out = (s, sd, d) => sd * (c.hw(s) + d);

  // ---- Ground: up the hill on the left, down to the water on the right -------------------
  const near = nearest(c, -160, L + 40), coast = (x, z) => { let b = 1e9, side = 1; for (let i = 0; i + 1 < COAST.length; i++) { const [ax, az] = COAST[i], [bx, bz] = COAST[i + 1], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))), px = x - ax - ux * t, pz = z - az - uz * t, d = Math.hypot(px, pz); if (d < b) { b = d; side = ux * pz - uz * px < 0 ? 1 : -1; } } return b * side; };
  const POND = 13, pond = c.mat(428, -42).clone(), PX = pond.elements[12], PY = pond.elements[13] - 0.9, PZ = pond.elements[14], top = c.mat(430, -64).elements.slice(12, 15);
  const land = (x, z) => {
    const [d, X, y, s, hw] = near(x, z), far = d - hw, sink = far < 11.5 ? 0.6 : 0.06; if (s < 0) return s < -110 ? -20 : far < 44 ? -1.2 : -0.8; let h;
    if (X > 0) { const e = coast(x, z); if (e < 2) return -7; h = lerp(y - sink, 0.4, 1 - (1 - Math.max(0, Math.min(1, (far - 12) / (far + e - 13)))) ** 2.8); } else h = y - sink + 32 * smooth((far - 16) / 150) * smooth((s - 10) / 90) * smooth((L - 6 - s) / 90) + 3.4 * Math.exp(-((x - top[0]) ** 2 + (z - top[2]) ** 2) / 150);
    const p = Math.hypot(x - PX, z - PZ); return p < POND + 7 ? (p < POND ? PY - 1.4 * smooth((POND - p) / 5) : lerp(PY + 0.1, h, smooth((p - POND) / 7))) : h;
  };
  const x0 = -110, z0 = -980, st = 6, nx = 176, nz = 178, H = new Float32Array((nx + 1) * (nz + 1)), E = c.mat(L, 0).elements.slice(12, 15), dir = c.dir(L), past = (x, z) => (x - E[0]) * dir.x + (z - E[2]) * dir.z; for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) { const x = x0 + i * st, z = z0 + k * st, o = past(x, z); H[k * (nx + 1) + i] = o > st * 1.5 ? -20 : land(x - Math.max(0, o) * dir.x, z - Math.max(0, o) * dir.z); }
  const ground = (x, z) => { const u = (x - x0) / st, v = (z - z0) / st, i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k, h = (p, q) => H[(k + q) * (nx + 1) + i + p]; return lerp(lerp(h(0, 0), h(1, 0), a), lerp(h(0, 1), h(1, 1), a), b); }; // height of the mesh
  const high = (s, X) => { const e = c.mat(s, X).elements; return Math.abs(X) < c.hw(s) + 14 ? e[13] : ground(e[12], e[14]); }, on = (s, X, ry = 0, y = 0) => { const h = high(s, X) + y; return c.mat(s, X, h, ry, true).clone(); };
  { const p = [], n = [], col = [], A = new THREE.Vector3(), B = new THREE.Vector3(), v = (i, k) => { const x = x0 + i * st, z = z0 + k * st, o = Math.max(0, past(x, z)); return [x - o * dir.x, H[k * (nx + 1) + i], z - o * dir.z, o]; }; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const q = [v(i, k), v(i + 1, k), v(i + 1, k + 1), v(i, k + 1)]; if (q.every((u) => u[3] > 0 || u[1] < -6)) continue; for (const f of [[0, 2, 1], [0, 3, 2]]) { const [a, b, e] = f.map((j) => q[j]); A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(B.set(e[0] - a[0], e[1] - a[1], e[2] - a[2])).normalize(); for (const w of [a, b, e]) { p.push(w[0], w[1], w[2]); n.push(A.x, A.y, A.z); col.push(0.8, 1.22, 0.75); } } }
    const m = new THREE.Mesh(buffers({ position: p, normal: n, color: col }), PAINT.lawn); m.receiveShadow = true; m.name = 'ground'; c.g.add(m); }
  for (const sd of [-1, 1]) { c.strip('lawn', -2, L, sd, [[0.3, 0.08], [4, 0.06], [7.2, 0.02], [9.8, 0.02], [13, 0], [17, -0.6]], 0xe6ffe0, { step: 3, clamp: true }); c.strip('plain', -2, L, sd, [[-0.02, -0.05], [0, 0.12], [0.3, 0.14], [0.32, 0.05]], 0xd8d0c0, { step: 2 }); c.strip('plain', 24, L - 6, sd, [[7.5, 0.02], [7.7, 0.07], [9.4, 0.07], [9.6, 0.02]], 0xd8c49c, { step: 3, clamp: true }); }

  // ---- The strait ------------------------------------------------------------------------
  const flip = (l) => l.map(([x, z]) => [x, -z]), W0 = { F0: new THREE.Matrix4() }; sea(c, W0, SEA + 0.03, flip([...COAST, [-60, -1900], [900, -2100], [1900, -900], [1900, 500], [1000, 300]]), 0x1a5e88); c.mirrorOff = true;
  shore(c, W0.F0, ACROSS.map(([x, z, h]) => [x, -z, h]), 1, { n: 420, deep: 150, tint: [0.15, 0.26, 0.09], wood: [0x3a6a2c, 0x4a7a34, 0x2f5a26, 0x4a7a34, 0xc85a98] });
  { const B = new Batch();
    const WALLS = [0x9a2f26, 0xf4f0e6, 0xe8c060, 0xb84a34, 0xd8e4ec, 0xf0d8c8, 0x7a2a22], ROOF = [0xb0603c, 0x9a5638, 0x8a8e90]; for (let i = 0; i + 1 < ACROSS.length; i++) { const [ax, az] = ACROSS[i], [bx, bz] = ACROSS[i + 1], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax); for (let u = 14; u < l - 10; u += r.range(24, 38)) yali(B.at(M.makeRotationY(a + PI).setPosition(ax + (bx - ax) * u / l, 0, az + (bz - az) * u / l).clone()), r.range(14, 22), r.pick(WALLS), r.pick(ROOF), true); }
    for (const [i, u, w, k] of [[2, 20, 17, 0], [2, 52, 20, 1], [3, 24, 16, 2], [3, 60, 21, 0], [3, 92, 15, 4], [4, 30, 18, 1], [4, 66, 16, 3], [5, 40, 19, 2]]) { const [ax, az] = COAST[i], [bx, bz] = COAST[i + 1], l = Math.hypot(bx - ax, bz - az), nX = (bz - az) / l, nZ = -(bx - ax) / l; yali(B.at(M.makeRotationY(Math.atan2(-nX, -nZ)).setPosition(ax + (bx - ax) * u / l + nX * 8, 0.2, az + (bz - az) * u / l + nZ * 8).clone()), w, WALLS[k], ROOF[k % 2], false); }
    for (let i = 0; i + 1 < COAST.length; i++) { const [ax, az] = COAST[i], [bx, bz] = COAST[i + 1], l = Math.hypot(bx - ax, bz - az), b = B.at(M.makeRotationY(Math.atan2(az - bz, bx - ax)).setPosition((ax + bx) / 2, 0, (az + bz) / 2).clone()); b.box('plain', 0, -7, 0, l + 0.5, 7.5, 1, 0xb0a898).box('plain', 0, 0.5, 0, l + 0.5, 0.16, 1.4, 0xd8d0c0); }
    piece(c, B); }
  c.land('kopru', M.makeRotationY(Math.atan2(0.6, 0.8)).setPosition(708, SEA, -866).clone());
  { const ways = [[840, -260, 700, -760, 5], [1080, -420, 830, -120, 6], [690, -640, 800, -960, 4]], ships = fleet(c, ways.length, vapur, { glow: 'plain', glass: 'plain', gloss: 'plain' }, false); c.anims.push((t, dt, s) => { const show = s > -120; ships.show(show); if (show) ways.forEach(([ax, az, bx, bz, v], i) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), k = ((t * v + 90 + i * 130) % l) / l; ships(i, M.makeRotationY(Math.atan2(-dx, -dz)).setPosition(ax + dx * k, SEA + 0.1 + Math.sin(t * 0.8 + i) * 0.1, az + dz * k)); }); }); } gulls(c, Math.round(12 * Q.crowd), 330, 70, 18);

  // ---- Tulips -----------------------------------------------------------------------------
  const BANDS = [[RED, YEL, RED], [PNK, WHI, VIO], [YEL, ORA, RED], [WHI, PNK, RED], [VIO, WHI, YEL], [DARK, PNK, WHI]], WIDE = [[RED, ORA, YEL, WHI, PNK], [VIO, PNK, WHI, PNK, RED], [YEL, RED, WHI, VIO, PNK], [WHI, YEL, ORA, RED, DARK]], list = [], swing = (m, a, l, p) => (s) => m + a * Math.sin(s / l + p);
  for (const side of [-1, 1]) { let i = side > 0 ? 2 : 0; for (let a = 26; a < L - 20; a += 74) list.push({ side, a: a - (side > 0 ? 0 : 6), b: Math.min(L - 8, a + 68), at: swing(3.9, 0.7, 13, i), wide: swing(4.4, 0.9, 17, i * 2), cols: BANDS[i++ % 6], near: true }); }
  const second = [[-1, 60, 210, 0], [-1, 214, 376, 1], [-1, 486, 640, 2], [1, 90, 246, 3], [1, 250, 420, 0], [1, 424, 560, 2], [1, 566, 690, 1]]; for (const [side, a, b, k] of second) list.push({ side, a, b, at: swing(21, 6, 24, k * 2), wide: swing(7.5, 1.6, 31, k), cols: WIDE[k] }); for (const [side, a, b, k, m] of [[-1, 90, 330, 2, 50], [-1, 520, 680, 0, 48], [1, 150, 400, 1, 48], [1, 300, 530, 3, 66]]) list.push({ side, a, b, at: swing(m, 10, 34, k), wide: swing(13, 3, 27, k), cols: WIDE[k], far: true }); rivers(c, list, high);
  const free = (s, X, gap = 2) => { const sd = Math.sign(X), x = Math.abs(X) - c.hw(s); return Math.hypot(c.mat(s, X).elements[12] - PX, c.mat(s, X).elements[14] - PZ) > POND + 4 && list.every((R) => R.side !== sd || s < R.a - 2 || s > R.b + 2 || Math.abs(x - R.at(s)) > R.wide(s) / 2 + gap); };

  // ---- Pavilions, pond and waterfall ---------------------------------------------------------
  const homes = [[205, -56, { W: 15, D: 10, wall: 0xe89aa8, roof: 0x9a5a40, sh: 0xb85a70, porch: true }], [431, -80, { W: 14, D: 11, wall: 0xf0c43c, roof: 0xa85a3a, sh: 0x6a4a2c, porch: true, gable: true }], [612, -54, { W: 18, D: 11, wall: 0xf6f4ee, roof: 0x8a8e90, sh: 0x5a7a6a, porch: true }]]; for (const [s, X, o] of homes) kosk(c.b.at(on(s, X, PI / 2, 0.3)), o);
  { const w = c.water(PY, 0x2a6a5c); w.geometry = new THREE.CircleGeometry(POND + 1.2, 40).rotateX(-PI / 2); w.position.set(PX, PY, PZ); const R = rng(4); for (let i = 0; i < 54; i++) { const a = i / 54 * TAU, d = POND + R.range(-0.2, 0.7), k = R.range(0.35, 0.8); c.b.at(W0.F0).geom('stone', new THREE.IcosahedronGeometry(1, 1), c.b.local(PX + Math.cos(a) * d, PY + 0.05, PZ + Math.sin(a) * d, R() * 6, R() * 6, 0, k * 1.2, k * 0.7, k), i % 3 ? 0xa8a294 : 0x8c867a); if (i % 4 === 0) for (let q = 0; q < 7; q++) { const e = R() * TAU; c.b.at(W0.F0).cone('plain', PX + Math.cos(a) * (d + 0.6) + Math.cos(e) * 0.4, PY, PZ + Math.sin(a) * (d + 0.6) + Math.sin(e) * 0.4, 0.05, R.range(0.8, 1.5), 0x5a8a34, 4); } }
    const dx = PX - top[0], dz = PZ - top[2], l = Math.hypot(dx, dz), F = M.makeRotationY(Math.atan2(dx, dz)).setPosition(PX - dx / l * (POND - 1.5), PY, PZ - dz / l * (POND - 1.5)).clone(), h = 4.6; rocks(c.b.at(F), R, 7, h);
    const g = new THREE.PlaneGeometry(6, 1, 4, 14).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i), k = Math.floor(v * 3.999) / 3, e = smooth((v * 4 % 1) * 1.6); p.setXYZ(i, p.getX(i) * (1 - v * 0.25), Math.min(1, lerp(k - 1 / 3, k, e) + 1 / 3 * (v < 0.25 ? e : 1) - (v < 0.25 ? 0 : 1 / 3) + 0.02) * h, 0.9 - v * 4.4); } const fall = new THREE.Mesh(g, fallsMaterial()); fall.applyMatrix4(F); fall.name = 'fall'; c.g.add(fall);
    const birds = fleet(c, 5, swan, {}, false); c.anims.push((t, dt, s) => { const near = s > 240 && s < 560; birds.show(near); if (near) for (let i = 0; i < 5; i++) { const a = t * 0.045 * (i % 2 ? 1 : -1) + i * 1.3, q = 5.5 + (i * 3 % 4) * 1.5; birds(i, M.makeRotationY(Math.atan2(Math.sin(a), -Math.cos(a)) + (i % 2 ? 0 : PI)).setPosition(PX + Math.cos(a) * q, PY + 0.02, PZ + Math.sin(a) * q)); } }); }

  // ---- Trees -----------------------------------------------------------------------------------
  const pines = [[], [], []], pink = [[], []], old = [], TONE = [1.5, 1.7, 1.9].map((k) => new THREE.Color(k, k * 0.92, k * 0.98)); for (let s = -26; s < 96; s += 11) for (const sd of [-1, 1]) old.push([on(Math.max(0, s), out(0, sd, 11.5 + r() * 2), r() * 6).multiply(M.makeTranslation(0, -0.2, 0)), r.range(13, 17)].map((m, i) => (i || s >= 0 ? m : m.setPosition(...c.mat(s, out(0, sd, 12.5), -0.1).elements.slice(12, 15)))));
  for (const [s, X] of [[118, 21], [126, 32], [140, 24], [146, 40], [104, 30], [152, 52], [110, 46], [90, 40], [132, 62]]) old.push([on(s, X, r() * 6, -0.2), r.range(12, 17)]); // a small wood towards the city
  const plant = (l, s, X, y = -0.15) => { const m = on(s, X, r() * 6, y); if (m.elements[13] > 0.2 && free(s, X, 1)) l.push([m.scale(V.setScalar(r.range(0.8, 1.2))), r.pick(TONE)]); };
  for (let s = 36; s < L - 12; s += 15) for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) plant(pink[k], s + r() * 12, out(s, sd, k ? r.range(28, 42) : r.range(11.5, 15))); for (let i = 0; i < 70; i++) plant(pink[i % 2], r.range(40, L - 30), -r.range(45, 150)); for (let i = 0; i < 26; i++) plant(pink[i % 2], r.range(150, L - 60), r.range(50, 95));
  for (let i = 0; i < 400; i++) { const s = i < 190 ? r.range(20, L - 14) : r.range(470, L - 14); if (homes.every(([a]) => Math.abs(s - a) > (a === 431 ? 30 : 13))) { const X = r.range(38, 190); plant(pines[X > 72 ? 2 : i % 2], s, -X); } } for (const s of [172, 260, 268, 352, 470, 478, 545, 588, 660, 676]) plant(pines[s % 2], s, out(s, 1, 14 + r() * 5)); for (const [s, X] of [[120, -26], [246, -30], [322, -27], [476, -28], [540, -30], [655, -28]]) plant(pines[1], s, X);
  for (let X = 44, k = 0; X < 400; X += 7.5, k++) { const f = 12 + (k % 3) * 9, x = E[0] - dir.z * X - dir.x * f, z = E[2] + dir.x * X - dir.z * f; pines[2].push([M.makeRotationY(k).setPosition(x, ground(x, z) - 0.2, z).scale(V.setScalar(1 + (k * 5 % 4) * 0.09)).clone(), 0xffffff]); } // a wood at the end of the park, before the houses of the next stretch
  many(c, haze, pines.pop(), false); pines.forEach((l, v) => { const seed = () => dice(v * 7919 + 40), hi = shape((b) => pine(b, seed(), 17, 0)), lo = shape((b) => pine(b, seed(), 17, 1)); c.fields.push(new Field(c.g, hi.map(([g], i) => [g, needleMat(), lo[i][0]]), l, true, Q.level ? 34 : 20)); });
  pink.forEach((l, v) => many(c, (b, low) => judas(b, rng(v * 9 + 2), v ? 6.4 : 5, low), l, true, Q.level ? 32 : 18)); planes(c, old);

  // ---- People: walks, benches, tea on the grass --------------------------------------------------
  let k = 0; for (let s = 44; s < L - 20; s += 13) for (const sd of [1, -1]) { const X = out(s, sd, 11.6 + r() * 1.6); if (k++ % 3 === 2 || !free(s, X, 1.6) || pink[0].some(([m]) => Math.hypot(m.elements[12] - c.mat(s, X).elements[12], m.elements[14] - c.mat(s, X).elements[14]) < 2.6)) continue; const m = on(s, X, sd * -PI / 2 + r.range(-0.5, 0.5), 0.03); picnic(c.b.at(m), r, r.pick([0xc8322a, 0x2a5a9a, 0x3a8a4a, 0xd8882a])); for (const [x, z, a] of [[-0.9, 0.75, 2.6], [1, 0.8, -2.5], [1.15, -0.6, -1.2], [-0.2, -1, 0.1]]) if (r() < 0.8) c.crowd.add(m.clone().multiply(M.makeRotationY(a).setPosition(x, -0.38, z)), r.pick(COATS), r.pick(HATS), 0, -1, { calm: 'sit', loud: 'sit', low: true }); if (r() < 0.5) c.crowd.add(m.clone().multiply(M.makeRotationY(r() * 6).setPosition(2.4, 0, 1)), r.pick(COATS), r.pick(HATS), 0.1, -1, { kind: r.pick(['mug', 'talk', 'wave']) }); }
  for (const sd of [-1, 1]) stroll(c, 30, L - 14, sd, 7.8, 0.1, { w: 1.4, y: 0.09, coats: COATS, hats: HATS }); for (let s = 52; s < L - 20; s += 34) { bench(c.b.at(c.mat(s, out(s, 1, 7.1), 0.04, PI / 2).clone())); lamp(c.b.at(c.mat(s + 17, out(s, -1, 7.1), 0.02, PI / 2).clone()), 4.6); }
  c.star(60, 0, 6, 80); c.star(205, 0, 6, 80); c.star(330, 0, 6, 80); c.star(430, -20, 6, 90); c.star(600, 0, 6, 90);
}
