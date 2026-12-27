// July: an open-air concert on Gendarmenmarkt. The road comes up to the concert house, passes the audience, then leaves between the house and the northern tower.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { parasol } from '../../kit.js';
import { candelabra } from '../paris/kit.js';
import { watchers, tree } from './kit.js';
import { LINDEN } from './houses.js';
import { orchestra, seated } from './b2-orchestra.js';
import './b2-gendarmenmarkt.js';

const ENV = { night: 0.2, top: 0x2b4f96, mid: 0x8ea6d2, hor: 0xffc27a, fog: 0xf0c49a, dens: 0.0012, sun: [-128, 15], sunC: 0xffb060, sunI: 3.5, hemi: 0.82, hs: 0xa6baee, hg: 0xc89c78, exp: 1.0, cloud: 0.35, stars: 0.05, snow: 0, wind: 0.1, win: 1.6, bloom: 0.75 };
const SQ = 128, IN = 190, OUT = IN + 80 + 60 + 80; // where the houses end; first bend; the street behind the square

export default {
  month: { id: 'jul', cal: [6], cards: [{ at: 0, date: '9 to 14 July', title: 'Classic Open Air', text: 'For several evenings, orchestras played under the open sky on Gendarmenmarkt, between the concert house and the two towers.', src: 'https://www.volksstimme.de/panorama/gershwin-und-garrett-gendarmenmarkt-wird-zur-konzertkulisse-4282945' }] },
  env: ENV, road: { snow: 0, wet: 0, cobble: true, tint: 0xffffff },
  lay({ T, coins, boxes, pad, star, sight, add }) {
    const f = { w: 6.6, bank: 0 }; T.road(IN, 0, 0, f); T.road(80, 80, 0, f); T.road(60, 0, 0, f); T.road(80, -80, 0, f); T.road(650 - OUT, 0, 0, f);
    for (let i = 0; i < 8; i++) add('key', 26 + i * 10.5, Math.sin(i * 0.9) * 3, { n: i, w: 3.4 }); boxes(118); pad(166, 0, 5); coins(IN + 14, -4, -5, 7, 9); star(IN + 108, 4.6); coins(IN + 152, 4, 5, 6, 9); pad(OUT + 18, 0, 5); boxes(OUT + 74); coins(OUT + 110, 4, -4, 8, 9); sight(SQ - 20, OUT - 20);
  },
  build(c) {
    const r = c.r, L = c.len, b = c.b, M4 = () => new THREE.Matrix4(), base = c.mat(IN, 0, 0).clone(), loc = (x, f, y = 0, ry = 0) => base.clone().multiply(M4().makeRotationY(ry).setPosition(x, y, -f)); // x to the right, f metres ahead of the first bend
    const CX = 34, CF = 126;
    // ---- Ground: pale stone in big squares
    b.at(loc(60, 90)).box('walk', 0, -0.24, 0, 330, 0.2, 300, 0xfff4e4); for (let i = -7; i <= 9; i++) b.at(loc(CX + i * 14, 70)).box('plain', 0, -0.05, 0, 0.5, 0.025, 190, 0xb09a84); for (let i = -1; i <= 11; i++) b.at(loc(60, i * 14)).box('plain', 0, -0.05, 0, 250, 0.03, 0.5, 0xb09a84); c.kerb(-2, SQ + 4, 0, 40); c.kerb(OUT + 30, L, 0, 40);
    // ---- The three stars of the square
    c.land('konzerthaus', loc(CX, CF)); c.land('deutschdom', loc(CX - 84, CF - 14), 1.12); c.land('franzdom', loc(CX + 158, CF - 40), 1.12); { const S = loc(CX, CF, 20).elements; c.stars.push({ s: IN, p: new THREE.Vector3(S[12], 14, S[14]), r: 46 }); for (const [x, f] of [[-84, -14], [158, -40]]) { const e = loc(CX + x, CF + f).elements; c.stars.push({ s: IN, p: new THREE.Vector3(e[12], 30, e[14]), r: 34 }); } }
    // ---- Stage, audience, lights over it
    const F0 = CF - 30; orchestra(c, loc(CX, F0)); const sit = []; for (let f = 72; f < F0 - 11; f += 1.15) for (let x = -31; x <= 31; x += 0.62) { if (Math.abs(x) < 1.2 || Math.abs(Math.abs(x) - 16) < 1 || r() < 0.07) continue; if (clear(c, loc(CX + x, f))) sit.push(loc(CX + x + r.range(-0.05, 0.05), f, 0, Math.PI - Math.atan2(x * 0.5, F0 - f) + r.range(-0.12, 0.12))); } seated(c, sit, { chair: 0xf0ece2 });
    for (const x of [-33, -11, 11, 33]) for (const f of [70.5, F0 - 9]) { if (!clear(c, loc(CX + x, f), 1)) continue; b.at(loc(CX + x, f)); b.cyl('metal', 0, 0, 0, 0.09, 0.06, 8.6, 0x2a302c, 7); b.cyl('plain', 0, 0, 0, 0.5, 0.45, 0.3, 0x8a8478, 12); b.ball('glow', 0, 8.7, 0, 0.2, 0xffe0a8, 2, 1, 8); }
    b.at(loc(CX, 0)); for (const x of [-33, -11, 11, 33]) b.string([x, 8.6, -70.5], [x, 8.6, -F0 + 9], 26, 1.4, [0xffd48a, 0xffc060], 0.5, 1.6); for (const f of [70.5, 82, F0 - 9]) for (const x of [-33, -11, 11]) b.string([x, 8.6 - (f === 82 ? 1.2 : 0), -f], [x + 22, 8.6 - (f === 82 ? 1.2 : 0), -f], 26, 1.6, [0xffd48a, 0xffe4b0], 0.5, 1.6); for (const x of [-24, -8, 8, 24]) for (const f of [76, 88]) glowAt(c, loc(CX + x, f, 6), 0xffb868, 0.8, 11); for (const x of [-10, 0, 10]) glowAt(c, loc(CX + x, F0 - 2, 5), 0xffc078, 1.5, 9);
    // people standing behind the chairs and round the square, all look at the stage
    const T0 = new THREE.Vector3().setFromMatrixPosition(loc(CX, F0)), V = new THREE.Vector3(), S = new THREE.Vector3(), stand = (x, f, o = {}) => { const m = loc(x, f); if (!clear(c, m, 1.5)) return; V.setFromMatrixPosition(m); const k = r.range(0.88, 1.08) * (r() < 0.12 ? 0.72 : 1); m.makeRotationY(Math.atan2(T0.x - V.x, T0.z - V.z) + r.range(-0.4, 0.4)).setPosition(V).scale(S.set(k, k, k)); c.crowd.add(m, r.pick(SUMMER), r.pick([0x2a1c14, 0x7a5430, 0xc8a060, 0xf0ece0]), r() < 0.6 ? 0.1 : 0.8, -1, { summer: true, ...o }); };
    for (let i = 0; i < 260 * Q.crowd; i++) stand(CX + r.range(-38, 38), r.range(62, 71.5)); for (let i = 0; i < 160 * Q.crowd; i++) { const e = r() < 0.5 ? -1 : 1; stand(CX + e * r.range(34, 52), r.range(74, 108)); } for (let i = 0; i < 60 * Q.crowd; i++) { const u = r(); const m = loc(CX + r.range(-9.8, 9.8), CF - 19.2 + 9.8 * u, 5.6 * Math.floor(u * 28) / 28 + 0.02, r.range(-0.5, 0.5)); c.crowd.add(m, r.pick(SUMMER), 0x3a2a1c, 0.1, -1, { summer: true }); }
    // ---- Street before the square
    for (const e of [-1, 1]) { c.street(-4, SQ + 2, e, 11, { kinds: LINDEN, xmas: false }); watchers(c, 4, SQ + 6, e, 1.3, 4.6, 260, IN + 60, { phones: 0.05, amp: null }); for (let s = 10; s < SQ - 16; s += 17) { c.at(s, e * (c.hw(s) + 7), 0.1); tree(b, r.range(8.5, 10.5), r, 120); candelabra(c, s + 8.5, e * (c.hw(s) + 2.2), 0.14, { h: 4.4 }); } }
    for (let s = 14; s < SQ; s += 19) { const w = c.hw(s) + 9; c.at(s, 0, 0); b.string([-w, 9.5, 0], [w, 9.5, 0], 38, 1.7, [0xffd48a, 0xffc060, 0xffe8c0], 0.46, 1.5); }
    // the sides of the square: houses, coffee tables under white shades, trees in rows
    const row = (x, f, ry, l) => { let q = 0; for (const [k, w] of l) { c.houses.add(k, loc(x + Math.cos(ry) * (q + w / 2), f - -Math.sin(ry) * (q + w / 2), 0, ry), { width: w, seed: r(), xmas: false }); q += w; } }; const LX = -72; row(-34, -56, Math.PI, [['platzstein', 20], ['linden', 22], ['platzhaus', 17]]); row(112, -56, Math.PI, [['platzstein', 20], ['linden', 22], ['platzhaus', 17], ['platzhaus', 17]]); row(212, 6, Math.PI, [['platzstein', 20], ['platzhotel', 27], ['platzhaus', 17], ['linden', 22], ['platzhotel', 27], ['platzstein', 20]]); for (let i = 0; i < 11; i++) { const m = loc(88 + i * 11, 26 + (i % 2) * 5); if (!clear(c, m, 5)) continue; b.at(m); tree(b, r.range(8, 10), r, 130); if (i % 2) { b.at(loc(93 + i * 11, 22)); parasol(b, 0, 0, i % 4 ? 0xe86a4a : 0xf0d8b0); glowAt(c, loc(93 + i * 11, 22, 3), 0xffb868, 1, 8); } } void LX; row(-150, 196, 0, [['linden', 22], ['platzstein', 20], ['platzhaus', 17], ['linden', 22], ['platzhotel', 27], ['platzhaus', 17]]); row(66, 200, 0, [['platzhaus', 17], ['linden', 22], ['platzstein', 20]]); row(182, 186, 0, [['platzhotel', 27], ['linden', 22], ['platzhaus', 17]]);
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) for (const k of [0, 1]) { const m = loc(CX + (e < 0 ? -47 - k * 9 : 47 + k * 9), 72 + i * 11 + k * 5); if (!clear(c, m, 5)) continue; b.at(m); tree(b, r.range(8, 10), r, 130); if (!k) glowAt(c, m.clone().multiply(M4().setPosition(0, 4, 0)), 0xffb060, 0.7, 7); }
    for (let i = 0; i < 44; i++) { const s = SQ + 6 + (i % 22) * 7.5, x = (i < 22 ? 1 : -1) * (c.hw(s) + 11 + (i % 3) * 4.5); if (s > IN + 150 || (i > 21 && s > IN + 6)) continue; c.at(s, x, 0); parasol(b, 0, 0, [0xfff4e0, 0xf0d8b0, 0xe86a4a][i % 3]); for (let k = 0; k < 3; k++) stool(c, s + r.range(-1.6, 1.6), x + r.range(-1.8, 1.8)); c.glow(s, x, 3, 0xffb868, 0.7, 6); }
    for (let i = 0; i < 12; i++) { const m = loc(-26 - (i % 4) * 10, -18 + ((i / 4) | 0) * 13 + (i % 2) * 5); if (clear(c, m, 7)) { b.at(m); tree(b, r.range(8, 10), r, 130); } } for (const s of [SQ + 14, SQ + 34, SQ + 54]) { const w = c.hw(s) + 6.4; c.at(s, 0, 0); b.string([-w, 5.6, 0], [w, 5.6, 0], 34, -1.6, [0xffd48a, 0xffc060, 0xffe8c0], 0.46, 1.5); }
    for (const e of [-1, 1]) { watchers(c, SQ + 6, OUT + 40, e, 1.5, 4.4, e > 0 ? 460 : 340, IN + 110, { tox: -44, phones: 0.12 }); } c.fence(SQ, OUT + 36); for (let s = SQ + 8; s < OUT + 30; s += 20) for (const e of [-1, 1]) candelabra(c, s, e * (c.hw(s) + 6.4), 0, { h: 4.6 });
    // ---- Street behind the square
    for (const e of [-1, 1]) { c.street(OUT + 44, L + 4, e, 12, { kinds: LINDEN, xmas: false }); watchers(c, OUT + 40, L - 4, e, 1.3, 4.4, 260, OUT - 30, { phones: 0.1 }); for (let s = OUT + 34; s < L - 4; s += 17) { c.at(s, e * (c.hw(s) + 7), 0.1); tree(b, r.range(8.5, 10.5), r, 120); candelabra(c, s + 8.5, e * (c.hw(s) + 2.2), 0.14, { h: 4.4 }); } } for (let s = OUT + 46; s < L; s += 19) { const w = c.hw(s) + 9; c.at(s, 0, 0); b.string([-w, 9.5, 0], [w, 9.5, 0], 38, 1.7, [0xffd48a, 0xffc060, 0xffe8c0], 0.46, 1.5); }
  },
};
const SUMMER = [0xf4efe4, 0xe87a5a, 0x3a6ea8, 0xf0c860, 0x7ab8a8, 0xc84a6a, 0xf0e0d0, 0x4a5a8a, 0xe8a8b8, 0x8a5aa8, 0xffffff, 0x2f7a6a];
const E = new THREE.Vector3(), O = {};
/** Whether the spot of matrix m lies beside the road, with `gap` metres to spare. */
export function clear(c, m, gap = 2.4) { E.setFromMatrixPosition(m); for (let s = 0; s < c.len; s += 4) { c.T.at(c.s0 + s, O); if (Math.hypot(O.p[0] - E.x, O.p[2] - E.z) < O.hw + gap) return false; } return true; }
export const glowAt = (c, m, col, k, r) => { const e = m.elements; c.lampList.push({ p: new THREE.Vector3(e[12], e[13], e[14]), color: new THREE.Color(col).multiplyScalar(k), r }); };
const stool = (c, s, x) => { c.at(s, x, 0); c.b.cyl('plain', 0, 0.7, 0, 0.42, 0.42, 0.05, 0xf4f0e6, 12); c.b.cyl('metal', 0, 0, 0, 0.04, 0.04, 0.7, 0x2a302c, 5); c.crowd.add(c.mat(s + 0.8, x, 0, Math.PI * 1.0), c.r.pick(SUMMER), 0x3a2a1c, 0, -1, { summer: true, kind: 'talk' }); c.crowd.add(c.mat(s - 0.8, x, 0, 0), c.r.pick(SUMMER), 0xc8a060, 0, -1, { summer: true, kind: 'talk' }); };
