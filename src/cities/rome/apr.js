// April: the city has its birthday. Past the legions on the basalt of the old road, then up onto the aqueduct and over its missing arches.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { F } from '../../track.js';
import { confetti, SUM } from '../../kit.js';
import { lerp, smooth } from '../../util.js';
import { legions } from './legion.js';
import { arches, bricks, cityGate, farm, flock, mausoleum, meadow, tomb, torn } from './campagna.js';
import { borders, ground, grove, nearest, slabs } from './land.js';
import { paving } from './paving.js';
import { apart } from './apart.js';
import * as I from './kit.js';

const PI = Math.PI, HW = 8.5, WAY = 7.4, STRAW = [0xf0e0b0, 0xffffff, 0xe8d088, 0xd8b878], RED = 0xa81e1a, LAUREL = new THREE.OctahedronGeometry(0.095).scale(1, 0.6, 1.3); // HW: half the width of the old road, WAY: width of the parade's way beside it

export const env = { top: 0x1c5cb8, mid: 0x78ace4, hor: 0xffe2bc, fog: 0xe8dcc4, dens: 0.0011, sun: [62, 17], sunC: 0xffd49a, sunI: 6.2, hemi: 0.74, hs: 0xacccf6, hg: 0xa8a878, exp: 0.97, cloud: 0.5, snow: 0, wind: 0.15, win: 0.1, bloom: 0.42 };
export const road = { snow: 0, wet: 0, cobble: true, lines: 0, tint: new THREE.Color(1.3, 1.22, 1.1) };
export const traits = { dry: true, dusty: true };

export function lay({ T, pad, boxes, coins, star, sight, spot, mark, here, base }) {
  T.road(160, 0, 0, { w: HW }); T.road(90, 44, 0); T.road(60, 0, 0); mark('arcate', here()); T.flags = F.BRIDGE; T.road(130, 0, 17, { w: 7 }); T.road(110, -30, 0); T.road(40, 0, 0); T.leap({ ramp: 26, deg: 14, vmin: 45, g: 13, land: 70 }); T.road(90, 34, 0); T.road(110, 0, -17); T.flags = 0; T.road(60, 0, 0, { w: HW });
  const q = T.marks.arcate - base, e = here(); coins(50, -4, 4, 8); boxes(118); coins(190, 3, -3, 6); pad(q - 20, 0, 5); coins(q + 130, 2, -3, 8, 8); pad(q + 258, 0, 6); star(q + 330, 0, 4); boxes(e - 190, [-3.6, -1.2, 1.2, 3.6]); pad(e - 110, 0, 5); sight(10, 150); sight(q + 90, q + 220, -1); spot('parrots', 'land', T.gaps.at(-1).s1 + 40 - base, 45);
}

export function build(c) {
  paving(c);
  bricks(); const L = c.len, r = c.r, lv = Q.level ?? 2, V = new THREE.Vector3(), up = c.mark('arcate'), gap = c.T.gaps.map((g) => [g.s0 - c.s0, g.s1 - c.s0]).find(([a]) => a > 0 && a < L), GATE = L - 30, edge = borders(c), near = nearest(c), Y0 = c.T.p[c.s0][1], roadY = (s) => c.T.p[Math.max(0, Math.min(c.T.len - 1, Math.floor(c.s0 + s)))][1];
  // ---- Ground: gentle waves of pasture, flat beside the road, hills far off ----------------------------------
  const H = (x, z) => { const [d, s, y] = near(x, z), low = s < up + 25 || s > L - 75 ? smooth((d - 16) / 50) : 0.25 + 0.75 * smooth((d - 14) / 60), w = 2.6 * Math.sin(x * 0.017 + 1) * Math.sin(z * 0.021) + 1.5 * Math.sin(x * 0.041 + z * 0.03) - 0.4, hill = smooth((d - 300) / 420) * (30 + 26 * Math.sin(x * 0.0052 + z * 0.0031) + 14 * Math.sin(x * 0.013 - z * 0.011)); return (s < up || s > L - 62 ? lerp(y, Y0, smooth((d - 24) / 16)) : Y0) - (d < 10 ? 0.3 : 0.15) + w * low + Math.max(0, hill) * smooth((-edge.over(x, z)) / 160); };
  ground(c, edge, { H, tint: (x, z) => { const n = Math.sin(x * 0.03) * Math.sin(z * 0.037 + 1); return n > 0.45 ? 0xc8bc88 : n < -0.5 ? 0x98b87c : 0xaebc88; } });
  const on = (s, x, ry = 0) => { const m = c.mat(s, x, 0, ry, true).clone(), e = m.elements; e[13] = H(e[12], e[14]); return m; }, put = (s, x, ry) => c.b.at(on(s, x, ry)), free = (m) => edge.over(m.elements[12], m.elements[14]) < -6;

  // ---- The old road ---------------------------------------------------------------------------
  const w = (s) => c.hw(s); I.cover(c, edge.first ? -40 : 0, up + 8, (s) => -w(s), w, slabs('basalt'), 13);
  for (const [a, b] of [[0, up], [L - 60, GATE - 8]]) for (const sd of [-1, 1]) { c.strip('stone', a, b, sd, [[0, 0.05], [0.7, 0.06], [0.75, -0.1]], 0x8a8078, { step: 3 }); for (let s = a; s < b; s += r.range(1.1, 1.8)) c.at(s, sd * (w(s) + 0.36), -0.1, PI / 2).box('plain', 0, 0, 0, r.range(0.8, 1.3), r.range(0.24, 0.34) + (r() < 0.12 ? 0.3 : 0), r.range(0.34, 0.46), r.pick([0x9a9088, 0x8c847c, 0xb0a698, 0x7c766e]), r.range(-0.08, 0.08)); }
  // Beaten earth on which the parade walks
  for (const sd of [-1, 1]) c.strip('stone', 0, up + 6, sd, [[0.75, -0.02], [WAY + 0.8, -0.02], [WAY + 1.4, -0.16]], 0xc8b48c, { step: 3 });

  // ---- The aqueduct under the road -----------------------------------------------------------------
  const at = (s, x, y) => { const e = c.mat(s, x, y).elements; return [e[12], e[13] - roadY(s), e[14]]; }, T = w(up + 100) + 1.35, floor = (s) => { const [x, , z] = at(s, 0, 0); return H(x, z); }, ragged = (s, sd) => 0.52 + 0.3 * Math.sin(s * 0.31 + sd * 2) + 0.22 * Math.sin(s * 0.93 + sd) + (Math.sin(s * 0.071 + sd * 3) > 0.72 ? 0.55 : 0), y3 = (a, b, h) => { for (let s = a; s < b; s++) if ((roadY(s) - floor(s) > h) === (roadY(a) - floor(a) < h)) return s; return b; };
  const A0 = y3(up, gap[0], 4.2), A1 = y3(gap[1], L, 4.2);
  apart(c, () => { arches(c, { at, a: A0, b: gap[0] - 1.4, top: roadY, floor, T, wall: ragged }); arches(c, { at, a: gap[1] + 1.4, b: A1, top: roadY, floor, T, wall: ragged });
    for (const [a, b] of [[up - 1, A0 - 1.4], [A1 + 1.4, L - 58]]) for (const sd of [-1, 1]) { const o = 1.3, l = []; for (let s = a; s < b; s += 4) l.push(s); for (const s of l) { const e = Math.min(b, s + 4), h0 = Math.max(0.3, ragged(s, sd)), m = (s + e) / 2, y = roadY(m); c.mat(m, sd * (w(m) + o - 0.3), 0, 0, true); c.b.at(c.mx).box('stone', 0, Y0 - 2, 0, 0.62, y - Y0 + 2 + h0, e - s + 0.5, r.pick([0xb89672, 0xac8a66, 0xc0a07c])); } c.strip('plain', a, b, sd, [[-0.05, -0.04], [o, -0.04]], 0xb8a68a, { step: 3 }); }
    for (const [s, e] of [[gap[0], 0], [gap[1], PI]]) torn(c.b, r, c.mat(s, 0, 0, e).clone(), T);
  });
  for (const k of [1, 2, 3, 4, 5]) { const s = lerp(gap[0], gap[1], k / 6), y = floor(s), b = c.b.at(c.mat(s, r.range(-2, 2), y - 1, 0, true)), h = [9, 4, 2.5, 5, 11][k - 1]; for (let i = 0, q = 0; q < h; i++) { const d = r.range(1, 1.6); b.box('stone', r.range(-0.3, 0.3), q, r.range(-0.2, 0.2), T * 1.5 - i * 0.5, d, 3 - i * 0.12, r.pick([0xb89672, 0xac8a66]), r.range(-0.05, 0.05), 0.95); q += d; } } // stumps of the fallen piers
  apart(c, () => { // up there, and to be seen only from up there: laurel with golden ribbons hangs along the walls of the channel, tufts grow on them, red cloths on poles show where the leap begins
    I.cover(c, L - 62, edge.last ? L + 30 : L, (s) => -w(s), w, slabs('basalt'), 13); I.cover(c, up + 8, gap[0], (s) => -w(s), w, slabs('tuff'), 12); I.cover(c, gap[1], L - 62, (s) => -w(s), w, slabs('tuff'), 12);
    for (let s = A0 + 6; s < A1; s += 9) if (s < gap[0] - 44 || s > gap[1] + 6) for (const sd of [-1, 1]) { const P = (t) => [sd * (T - 0.64), Math.min(ragged(s + t, sd), ragged(s, sd) + 0.2) - 0.1 - 0.26 * (1 - (t / 4.5) ** 2), -t], n = lv ? 12 : 6; for (let i = 0; i < n; i++) { const t0 = -4.5 + 9 * i / n, t1 = t0 + 9 / n, [x, y] = P(t0), [, y1] = P(t1), b = c.at(s + (t0 + t1) / 2, 0, 0); I.stick(b, 'plain', [x, y, (t1 - t0) / 2], [x, y1, (t0 - t1) / 2], 0.075, i % 2 ? 0x4c7038 : 0x5c8044, 0.075, 5); for (let k = 0; k < (lv ? 5 : 2); k++) b.geom('plain', LAUREL, b.local(x - sd * 0.05, (y + y1) / 2 + r.range(-0.07, 0.07), r.range(-0.36, 0.36), r() * 3, r() * 6), r.pick([0x4c7038, 0x6a9048, 0x5c8044, 0x44682f])); } const [x, y] = P(-4.5), b = c.at(s - 4.5, x, y); b.ball('gloss', 0, 0, 0, 0.1, 0xd8a83c, 1, 1, 7); for (const e of [-0.07, 0.07]) b.box('two', 0, -0.5, e * 2, 0.02, 0.5, 0.1, 0xd0a040, 0, 1, e * 2); if (r() < 0.7) for (let i = 0; i < 4; i++) { const q = r.range(-4, 4); c.at(s + q, sd * (T - 0.3), ragged(s + q, sd) - 0.05).ball('plain', 0, 0, 0, r.range(0.14, 0.34), r.pick([0x6a8444, 0x7c9450, 0x587438]), 1, 0.8, 6); } }
    for (const s of [gap[0] - 40, gap[0] - 24, gap[0] - 8]) for (const sd of [-1, 1]) { const b = c.at(s, sd * (w(s) + 1.0), 0.3); I.stick(b, 'plain', [0, 0, 0], [0, 4.6, 0], 0.05, 0x7a5030, 0.04, 7); I.stick(b, 'plain', [-0.8, 4.2, 0], [0.8, 4.2, 0], 0.035, 0xd8a83c, 0.035, 6); for (let i = 0; i < 7; i++) { b.box('two', (i - 3) * 0.2, 2.5, Math.sin(i * 1.7) * 0.05, 0.21, 1.68, 0.02, i % 2 ? RED : 0xb8281e, Math.cos(i * 1.7) * 0.2); b.box('two', (i - 3) * 0.2, 2.36, Math.sin(i * 1.7) * 0.05, 0.16, 0.15, 0.02, 0xd8a83c); } b.ball('metal', 0, 4.68, 0, 0.1, 0xd8a83c); }
  }, (s) => s > up - 300);

  // ---- What stands in the country ---------------------------------------------------------------------
  apart(c, () => {
    { // the second line of arches runs beside ours through the green on the left, higher, with holes where arches fell
      const P = [1080, 575], E = [1580, 775], l = Math.hypot(E[0] - P[0], E[1] - P[1]), dx = (E[0] - P[0]) / l, dz = (E[1] - P[1]) / l, fell = new Set([5, 6, 13, 21, 22, 23, 31, 38, 39, 44]), spot = (s, x, y) => [P[0] + dx * s - dz * x, y, P[1] + dz * s + dx * x]; arches(c, { at: spot, a: 0, b: l, top: (s) => Y0 + 19 + 0.6 * Math.sin(s * 0.02), floor: (s) => { const q = spot(s, 0, 0); return H(q[0], q[2]); }, T: 1.9, W: 3.1, O: 6.8, rim: 0.4, wear: 0.34, gone: (k) => fell.has(k), wall: (s, sd) => 1.5 + 0.35 * Math.sin(s * 0.37 + sd) + (Math.sin(s * 0.05) > 0.5 ? -0.9 : 0), lid: (s) => 1.3 + (Math.sin(s * 0.05) > 0.5 ? -0.9 : 0) }); }
    mausoleum(put(up - 8, -58, 0.5)); farm(put(up + 190, 92, -0.6), r); farm(put(110, -150, 0.7), r); farm(put(up + 420, -150, 0.4), r);
  });
  apart(c, () => cityGate(c.b, r, c.mat(GATE, 0, 0).clone(), w(GATE) + 2.2), (s) => s > up - 120);
  const trees = grove(c), plant = (k, s, x, z) => { const m = on(s, x, r() * 6); if (free(m)) trees.add(k, m, z); }, D = WAY + 6.5, EDGE = (s) => HW + D + (s > 40 ? 0 : 4);
  // Tombs between cypresses and pines, their fronts to the road
  { let k = 0; for (const sd of [-1, 1]) for (let s = 22 + (sd > 0 ? 9 : 0); s < up - 26; s += r.range(17, 23)) { if (sd < 0 && s > up - 64) break; const kind = [0, 3, 1, 4, 2][k++ % 5]; tomb(put(s, sd * (EDGE(s) + 4 + r() * 1.5), sd > 0 ? -PI / 2 : PI / 2), r, kind); for (const e of [-7, 7.5]) plant('cypress', s + e, sd * (EDGE(s) + 3 + r() * 5), r.range(0.8, 1.25)); if (k % 2) plant('pine', s + 10, sd * (EDGE(s) + 9 + r() * 4), r.range(0.9, 1.15)); I.rubble(put(s + 9, sd * (EDGE(s) + 1.5), 0), r, 4, 2.6); } }
  for (let i = 0; i < 26; i++) plant(r() < 0.6 ? 'pine' : 'cypress', r.range(0, up + 20), (r() < 0.5 ? -1 : 1) * r.range(48, 150), r.range(0.8, 1.2));
  for (const [s, x] of [[362, -24], [371, -30], [384, 25], [398, 31], [440, 27], [452, 34], [470, 26], [540, -26], [551, -33], [560, 24], [574, 30], [700, -25], [712, -31], [724, -24], [742, 26], [820, -26], [834, 25], [846, 33], [872, -30]]) plant('pine', s, x, r.range(0.95, 1.2));
  for (let i = 0; i < 120; i++) plant(r() < 0.72 ? 'pine' : 'cypress', r.range(up, L - 60), (r() < 0.42 ? -1 : 1) * r.range(60, 330) - 40, r.range(0.75, 1.15)); for (let i = 0; i < 16; i++) plant('cypress', up + 168 + i * 5.2, 72 + i * 0.4, r.range(0.8, 1)); trees.done();
  { const big = [], small = []; for (const [s, x, n, R] of [[up - 62, -33, 16, 11], [up + 45, 34, 15, 12], [up + 118, -44, 24, 17], [up + 190, -52, 20, 15], [up + 215, 46, 16, 13], [up + 330, -36, 22, 15], [up + 440, -46, 24, 17], [up + 470, 42, 16, 12]]) for (let i = 0; i < n; i++) { const a = r() * 6.28, d = R * Math.sqrt(r()), m = on(s + Math.cos(a) * d, x + Math.sin(a) * d, r() * 6.28), lamb = r() < 0.28, k = lamb ? r.range(0.55, 0.68) : r.range(0.95, 1.15); (lamb ? small : big).push(m.scale(V.set(k, k, k))); } flock(c, big, small); }
  { const l = [], n = [2200, 4200, 6000][lv]; for (let i = 0; i < n; i++) { const s = i % 7 ? r.range(-2, up + 30) : r.range(L - 80, L - 40), x = (r() < 0.5 ? -1 : 1) * (HW + WAY + 1.8 + 34 * r() ** 1.6), q = Math.sin(s * 0.11 + x * 0.09), m = on(s, x, r() * 3); if (free(m)) l.push([m, r() < 0.42 ? 3 : q > 0.25 ? 0 : q < -0.45 ? 2 : 1, r.range(0.55, 1.05)]); }
    for (let i = 0; i < n / 5; i++) { const s = r.range(up + 4, L - 62), x = (r() < 0.5 ? -1 : 1) * (w(s) + 0.05 + r() * 0.6); if ((s < gap[0] - 2 || s > gap[1] + 2) && Math.sin(s * 0.21 + Math.sign(x) * 2) > -0.35) l.push([c.mat(s, x, 0.02, r() * 3).clone(), r() < 0.7 ? 3 : r() * 3 | 0, r.range(0.45, 0.85)]); }
    meadow(c, l); } // the last ones: tufts at the foot of the channel's walls

  // ---- The parade and those who watch -------------------------------------------------------------------
  const side = (sd) => ({ at: (s) => c.mat(s, sd * (HW + 0.9 + WAY / 2 + smooth((30 - s) / 34) * 24 + smooth((s - up + 34) / 60) * 30), 0), a: up + 14, b: 2, v: 1.4 }); legions(c, [side(1), side(-1)], [-2.2, -0.73, 0.73, 2.2], [1.5, 1.15, 1][lv]);
  const n = Math.round(430 * Q.crowd); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, s = 34 + (up - 76) * (i + r()) / n, x = sd * (HW + WAY + 1.9 + r() ** 1.7 * 3.4), k = r.range(0.88, 1.08); c.crowd.add(on(s, x, (sd > 0 ? -PI / 2 : PI / 2) + r.range(-0.4, 0.4)).scale(V.set(k, k, k)), r.pick(SUM), r.pick(STRAW), 0.9, -1, { summer: true, ...(r() < 0.5 ? { kind: r.pick(['idle', 'talk', 'cup']) } : {}) }); }
  for (const [s, l] of [[60, 60], [170, 90]]) if (lv) confetti(c, s, s + l, 160 * lv, [0xf8c8d8, 0xffffff, 0xd8323e, 0xf6d860]);
  c.towers = [...(c.towers || []), { p: new THREE.Vector3(1330, 12, 675), r: 260 }, { p: new THREE.Vector3().setFromMatrixPosition(on(up - 8, -58)), r: 30 }, { p: new THREE.Vector3().setFromMatrixPosition(on(120, 0)), r: 130 }, { p: new THREE.Vector3().setFromMatrixPosition(on(GATE, 0)), r: 60 }];
}
