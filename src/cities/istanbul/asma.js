// The suspension bridge over the strait, to be driven on: grey steel towers of two legs each, main cables, slanted hangers, a deck like a wing. One half belongs
// to the race, the other one, behind a barrier, to the runners. Its approach roads stand on pillars.
import * as THREE from '../../../vendor/three.module.min.js';
import { buffers } from '../../gfx.js';
import { lerp } from '../../util.js';
import { stick } from './kit.js';

const STEEL = 0x9aa8b2, SHADE = 0x7e8c96, SEAM = 0x6a7882, CONC = 0xb8b2a6, RAIL = 0xd4dade;
export const LANE = 14; // width of the runners' half, from the edge of the road
const MID = LANE / 2 - 0.3, OUT = 17.6, TOP = 46, LEG = 1.9; // middle of the deck beside the middle of the road, distance of the cables from it, height of the towers above the road

/** Surface of the runners' half, from the edge of the road out: it leans with the road and slowly comes level */
export const tar = [-0.3, 2.5, 5, 7.5, 10, 12, LANE].map((x) => [x, x < 0 ? -0.03 : -0.01]);
/** The deck from metre a to b: the lane of the runners, kerbs, railings and the steel or concrete below. foot(x, z): height of the ground, for the pillars; between u and v there are none */
export function deck(c, a, b, u, v, foot) {
  const o = { step: 4 }; c.strip('plain', a, b, 1, tar, 0x55585c, o); c.strip('plain', a, b, 1, [[LANE + 2.02, 0.2], [LANE + 2.3, -0.3], [LANE + 2.1, -1.1], [LANE - 3, -2.7], [-8.4, -3]], STEEL, o); c.strip('plain', a, b, -1, [[2.02, 0.2], [2.3, -0.3], [2.1, -1.1], [-3, -2.7], [-8.6, -3]], STEEL, o);
  for (const [sd, x] of [[1, LANE], [-1, 0]]) c.strip('plain', a, b, sd, [[x, -0.03], [x + 0.02, 0.2], [x + 2.02, 0.2]], 0x6c747a, o);
  for (const [sd, x] of [[1, LANE + 1.8], [-1, 1.8]]) { for (const y of [0.5, 0.85, 1.25]) c.strip('metal', a, b, sd, [[x - 0.04, y], [x, y + 0.07], [x + 0.04, y]], RAIL, o); for (let s = a + 1; s < b; s += 2) c.at(s, sd * (c.hw(s) + x), 0.2).box('metal', 0, 0, 0, 0.07, 1.1, 0.1, RAIL); }
  for (let s = a + 20, k = 1; s < b; s += 30, k = -k) { const t = c.at(s, k * (c.hw(s) + (k > 0 ? LANE : 0) + 1.2), 0.2); t.cyl('metal', 0, 0, 0, 0.13, 0.07, 8.4, RAIL, 8); stick(t, 'metal', [0, 8.3, 0], [-k * 2.2, 8.9, 0], 0.06, RAIL); t.box('plain', -k * 2.4, 8.86, 0, 1, 0.1, 0.3, SEAM); }
  for (let s = a + 3; s < b; s += 9) c.at(s, c.hw(s) + LANE / 2, 0.005).box('plain', 0, 0, 0, 0.14, 0.01, 3, 0xe8e8e2); // the old lines between the lanes
  for (let s = a + 14; s < b; s += 26) if (s < u || s > v) for (const x of [-5, MID + OUT - 6]) { const m = c.mat(s, x).clone(), e = m.elements, y = foot(e[12], e[14]) - e[13] - 2; c.b.at(m); if (y < -4.5) c.b.box('plain', 0, y, 0, 2.6, -y - 2.6, 1.7, CONC).box('plain', 0, -4.1, 0, 5.4, 1.3, 2, CONC); }
}
/** The bridge itself between two marks, a and b in metres of the stretch: its towers stand 30 m in from there. bed: height of the sea */
export function asma(c, a, b, bed) {
  const mid = (a + b) / 2, half = (b - a) / 2 - 30, M0 = c.mat(mid, MID).clone(), on = () => c.b.at(M0), sag = (z) => 3.4 + (TOP - 3.4) * (z / half) ** 2, end = half + 44, w = OUT;
  // ---- Cables and hangers -------------------------------------------------------------------
  { const n = 44, h = (i) => lerp(-half, half, i / n), t = on(); for (const e of [-1, 1]) { for (let i = 0; i < n; i++) { const p = [e * w, sag(h(i)), h(i)], q = [e * w, sag(h(i + 1)), h(i + 1)], m = (h(i) + h(i + 1)) / 2; stick(t, 'metal', p, q, 0.33, 0xc4ced4, 0.33, 10); t.cyl('metal', e * w, p[1] - 0.45, p[2], 0.42, 0.42, 0.9, SEAM, 10); for (const g of [p, q]) { stick(t, 'metal', g, [e * w, 0.15, m], 0.055, 0xccd4d8, 0.055, 5); } t.box('metal', e * w, -0.2, m, 0.3, 0.6, 0.8, SHADE); }
    for (const k of [-1, 1]) { const N = 5, P = (i) => [e * w, lerp(TOP, 1.2, i / N), k * lerp(half, end, i / N)]; for (let i = 0; i < N; i++) stick(t, 'metal', P(i), P(i + 1), 0.33, 0xc4ced4, 0.33, 10); } } }
  // ---- Towers: legs of steel boxes with their seams, three beams between them ------------------------------
  for (const k of [-1, 1]) { const t = c.b.at(M0.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, k * half))), low = bed - c.T.at(c.s0 + mid, {}).p[1] - 4, f = (y) => lerp(1.12, 0.84, (y - low) / (TOP - low)), X = (y) => w + 1.1 + (TOP - y) * 0.012;
    for (const e of [-1, 1]) { const n = 11, y = (i) => lerp(low, TOP + 1.5, i / n), prof = [[-1, -0.72], [-0.72, -1], [0.72, -1], [1, -0.72], [1, 0.72], [0.72, 1], [-0.72, 1], [-1, 0.72], [-1, -0.72]]; for (let i = 0; i < n; i++) { const P = (j, h) => [e * X(h) + prof[j][0] * LEG * f(h) * 0.86, h, prof[j][1] * LEG * f(h) * 1.35], p = []; for (let j = 0; j < 8; j++) { const A = P(j, y(i)), B = P(j + 1, y(i)), C = P(j + 1, y(i + 1)), D = P(j, y(i + 1)); p.push(...A, ...C, ...B, ...A, ...D, ...C); } const g = buffers({ position: p }); g.computeVertexNormals(); t.geom('plain', g, t.local(0, 0, 0), i % 2 ? STEEL : 0x94a2ac); t.box('plain', e * X(y(i)), y(i) - 0.06, 0, LEG * f(y(i)) * 1.74, 0.12, LEG * f(y(i)) * 2.72, SEAM); }
      for (let h = low + 6; h < TOP; h += 3.1) for (const s of [-1, 1]) t.box('plain', e * X(h), h, s * LEG * f(h) * 1.36, LEG * f(h) * 1.2, 0.05, 0.03, SEAM); // rows of rivets, from afar a line
      t.box('metal', e * w, TOP + 1.4, 0, 2.6, 1.0, 4.6, SHADE).box('metal', e * w, TOP + 2.3, 0, 1.4, 0.8, 3, STEEL); t.light(e * X(TOP), TOP + 3.6, 0, 1.6, 0xff4030, 0.9); t.box('plain', e * X(low), low - 6, 0, 9, 9, 12, CONC).box('plain', e * X(low), low + 3, 0, 7, 1, 10, CONC);
      t.box('plain', e * (X(2) - 1.72), 0.2, 0, 0.12, 2.3, 1.1, 0x5c6a74); }
    for (const [h, d] of [[TOP - 5, 3.6], [19, 3.2], [-7.4, 3.8]]) { const q = X(h) - 1; t.box('plain', 0, h, 0, q * 2, d, 2.9, STEEL).box('plain', 0, h + d, 0, q * 2, 0.16, 3.2, SEAM).box('plain', 0, h - 0.16, 0, q * 2, 0.16, 3.2, SEAM); for (let x = -q + 4; x < q - 2; x += 4) t.box('plain', x, h, 0, 0.06, d, 2.96, SEAM); for (const e of [-1, 1]) t.box('plain', e * (q - 1.6), h - 1.1, 0, 3, 1.1, 2.4, STEEL, 0, 0.94); }
  }
}
