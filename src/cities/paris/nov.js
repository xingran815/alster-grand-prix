// November: the Champs-Elysees at the blue hour. Every tree full of red and golden lights, the Christmas market and its ice rink beneath them, and at the end the great arch, which the road runs through.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch } from '../../gfx.js';
import { crown } from '../../props.js';
import { watchers, candelabra } from './kit.js';
import { PARIS } from './houses.js';
import { hut, trunk, treeLamps, iceRink } from './p2-market.js';
import './p2-arc.js';

const ENV = { night: 0.85, top: 0x0a1c56, mid: 0x2c56a8, hor: 0xe89a80, fog: 0x4a5a90, dens: 0.0011, sun: [180, 24], sunC: 0xa8b8ff, sunI: 0.5, hemi: 0.55, hs: 0x6a86e8, hg: 0xa07060, exp: 1.08, cloud: 0.35, stars: 0.3, snow: 0, wind: 0.2, win: 2.4, bloom: 0.95 };
const ARC = 610, K = 1.12, RINK = [262, 342], END = 520;
const COATS = [0x2a3550, 0x8a2a2a, 0x3a5a4a, 0xa87a3a, 0x32343c, 0x6a3a7a, 0xd8d0c0, 0x2a7a8a, 0xc8502a, 0xe0a83a], WOOL = [0xd8322a, 0xf4f0e0, 0x2f6a9a, 0x2a2a30, 0xe8a830, 0x3a8a5a];

export default {
  month: { id: 'nov', cal: [10], cards: [{ at: 0, date: '22 November', title: 'The Champs-Élysées light up', text: 'Red and golden lights fill the trees. The Christmas market is back after ten years, with about 200 stalls and an ice rink.', src: 'https://fr.euronews.com/2026/11/23/les-champs-elysees-silluminent-pour-les-fetes-et-retrouvent-leur-marche-de-noel' }] },
  env: ENV, road: { snow: 0, wet: 0.85, cobble: true, reflect: 0.7, tint: 0xe0d8d8 },
  lay({ T, coins, boxes, pad, star, sight, kicker, here }) {
    T.road(50, 0, 0, { w: 9 }); T.road(70, -16, 0); T.road(70, 16, 0); T.road(END - 190, 0, 0); T.road(60, 0, 0, { w: 6.8 }); T.road(60, 0, 0, { w: 6.6 }); T.road(60, 0, 0, { w: 9 }); T.road(80, 30, 0); T.road(80, -30, 0); T.road(950 - here(), 0, 0);
    coins(30, -4, 4, 7, 8); boxes(150); pad(205, 3.5, 5); kicker(232, 3.5, 5, 13, 3, 'stage'); star(262, 3.5, 7.4); coins(240, -4, -4, 7, 8); boxes(350); coins(400, 4, -4, 8, 9); pad(ARC - 60, 0, 5); coins(ARC - 14, 0, 0, 6, 7); boxes(700); coins(740, 3, -3, 6, 9); pad(812, 0, 6); boxes(890); sight(ARC - 200, ARC + 5);
  },
  build(c) {
    const r = c.r, L = c.len, V = new THREE.Vector3(), o = {}; c.mirrorBare = true; c.mirrorY = c.T.at(c.s0 + 10, o).p[1] - 0.02;
    c.kerb(0, ARC - 34, 0, 34); c.both('walk', ARC - 35, ARC + 60, [[-0.2, -0.02], [0.1, 0.03], [34, 0.06], [150, 0.06]], 0xffffff, { clamp: true }); c.kerb(ARC + 59, L, 0, 30); c.both('walk', -2, L, [[33.6, 0.12], [60, 0.05], [190, 0.0]], 0xffffff, { clamp: true, step: 5 });
    // ---- The avenue: shops on both sides, two rows of trees with their lights
    for (const e of [-1, 1]) { c.street(-2, END - 4, e, 33, { kinds: PARIS, xmas: false }); for (let s = 10; s < END; s += 34) { c.glow(s, e * 38, 3.4, 0xffb060, 2.6, 15); c.star(s, e * 45, 12, 32); } }
    const T = [], tr = (s, x, i, h = r.range(9.5, 11)) => { const m = c.mat(s, x, 0.1).elements; T.push([m[12], m[13], m[14], h, i]); c.at(s, x, 0.1); trunk(c.b, h, r); crown(c.b, h, r, 0.63, 0.31, [0xa83c18, 0xb8641e, 0x8a3018], 30); }, rink = (s, x) => x < 0 && s > RINK[0] - 5 && s < RINK[1] + 5; let i = 0;
    for (let s = 6; s < END + 6; s += 11.5, i++) for (const e of [-1, 1]) for (const d of [4.6, 20.5]) { if (rink(s, e) && d < 40) continue; tr(s, e * (c.hw(s) + d), i); } for (let s = ARC + 170; s < L; s += 11.5, i++) for (const e of [-1, 1]) for (const d of [4.6, 18]) tr(s, e * (c.hw(s) + d), i); for (let k = 0; k < 40; k++) { const a = (k / 40) * 6.283, s = ARC, M = c.mat(s, 0, 0).clone().multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 74)).elements; let ok = true; for (let q = ARC - 110; q < Math.min(L, ARC + 190); q += 5) { const p = c.T.p[c.s0 + q]; if (Math.hypot(p[0] - M[12], p[2] - M[14]) < 14) ok = false; } if (!ok) continue; T.push([M[12], M[13], M[14], 10, i + k]); c.b.at(new THREE.Matrix4().setPosition(M[12], M[13], M[14])); trunk(c.b, 10, r); crown(c.b, 10, r, 0.63, 0.31, [0xa83c18, 0xb8641e], 24); } treeLamps(c, T, 300);
    for (let s = 12, j = 0; s < L; s += 23, j++) { if (s > END && s < ARC + 160) continue; for (const e of [-1, 1]) { c.glow(s, e * (c.hw(s) + 5), 1.6, j % 2 ? 0xff7a28 : 0xff4a20, 3.6, 13); } }
    // ---- The market: wooden huts under the trees, people between them
    const HB = new Batch(), HG = new THREE.Group(); HB.ctx = c; c.g.add(HG); c.unmirrored.push(HG);
    for (const e of [-1, 1]) for (let s = 34; s < END - 14; s += 8.4) { if (rink(s, e) || r() < 0.06) continue; hut(HB.at(c.mat(s, e * (c.hw(s) + 12.4), 0.12, e > 0 ? -Math.PI / 2 : Math.PI / 2)), r, (s / 8.4) | 0); if (((s / 8.4) | 0) % 2) c.glow(s, e * (c.hw(s) + 9.8), 2.2, 0xffb868, 2.2, 7); }
    HB.build(HG);
    const folk = (a, b, e, x0, x1, n) => { for (let j = 0; j < n; j++) { const s = r.range(a, b), x = e * (c.hw(s) + r.range(x0, x1)), k = r() < 0.14 ? 0.7 : r.range(0.93, 1.07); if (rink(s, x)) continue; const face = r() < 0.55 ? (e > 0 ? Math.PI / 2 : -Math.PI / 2) : r() * 6.28; c.crowd.add(c.mat(s, x, 0.13, face + r.range(-0.6, 0.6)).clone().scale(V.set(k, k, k)), r.pick(COATS), r.pick(WOOL), 0.25, -1, { summer: false }); } };
    for (const e of [-1, 1]) { for (const [q0, q1] of e < 0 ? [[4, RINK[0] - 3], [RINK[1] + 3, END]] : [[4, END]]) watchers(c, q0, q1, e, 1.3, 3.6, (360 * (q1 - q0)) / END, ARC, { phones: 0.3, coats: COATS, summer: false, hats: WOOL }); folk(30, END - 10, e, 7, 10, 210); folk(10, END, e, 22, 30, 70); watchers(c, ARC - 84, ARC - 16, e, 1.6, 12, 170, ARC, { even: true, phones: 0.5, coats: COATS, summer: false, hats: WOOL }); watchers(c, ARC + 20, L - 5, e, 1.3, 5, 300, ARC, { phones: 0.4, coats: COATS, summer: false, hats: WOOL }); } c.fence(4, ARC - 17); c.fence(ARC + 17, L - 4);
    // ---- The ice rink on the left: white boards, strings of lamps from a mast, skaters
    { const [a, b] = RINK; iceRink(c, a, b, -1, 5, 21, { up: 0.9, coats: COATS, hats: WOOL, n: 74 }); folk(a, b, -1, 28, 32, 60); for (let k = 0; k < 26; k++) { const s = r.range(a, b); c.crowd.add(c.mat(s, -(c.hw(s) + r.range(3.4, 4.5)), 0.13, r() < 0.5 ? -Math.PI / 2 : Math.PI / 2).clone(), r.pick(COATS), r.pick(WOOL), 0.6, -1, { summer: false }); } }
    // ---- Stars of light over the avenue
    for (let s = 60; s < END; s += 46) { const w = c.hw(s) + 5, b = c.at(s, 0, 0); b.string([-w, 11, 0], [w, 11, 0], 44, 1.5, [0xffd890, 0xffffff], 0.26, 1.8); for (const x of [-6, 0, 6]) for (let k = 0; k < 40; k++) { const a = (k / 40) * 6.283, R = (k % 5 === 0 ? 1.55 : k % 5 === 1 || k % 5 === 4 ? 1.0 : 0.66) * (x ? 0.8 : 1.15); b.light(x + Math.sin(a) * R, 8.7 + (x ? 0.5 : 0) + Math.cos(a) * R, 0, 0.36, k % 5 ? 0xffb040 : 0xffffff, 1.9, k / 40); } }
    // ---- The star-shaped square, the arch in its middle, houses around it with gaps for the avenues
    c.land('arc', c.mat(ARC, 0, 0).clone(), K); c.stars.push({ s: ARC, p: new THREE.Vector3().setFromMatrixPosition(c.mat(ARC, 0, 28)), r: 46 });
    for (const e of [-1, 1]) for (const z of [-20, 20]) { c.glow(ARC + z, e * 17, 2.5, 0xffb060, 2.6, 16); c.glow(ARC + z, e * 17, 14, 0xffa850, 0.9, 16); } c.glow(ARC - 5, 0, 13, 0xffc070, 2.4, 16); c.glow(ARC + 5, 0, 22, 0xffc070, 1.8, 14); for (const e of [-1, 1]) for (let z = -9; z <= 9; z += 4.5) c.glow(ARC + z, e * 7.2, 1, 0xffd090, 1.4, 6);
    { const N = 46, R = 104, C = c.mat(ARC, 0, 0).clone(); for (let k = 0; k < N; k++) { if (k % 4 === 3) continue; const M = C.clone().multiply(new THREE.Matrix4().makeRotationY(((k + 0.5) / N) * 6.2832)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -R)), e = M.elements; let ok = true; for (let q = ARC - 130; q < L; q += 5) { const p = c.T.p[c.s0 + q]; if (Math.hypot(p[0] - e[12], p[2] - e[14]) < 26) ok = false; } if (ok) c.houses.add(PARIS[k % 2], M, { width: 13.6, seed: r(), xmas: false }); } }
    for (const e of [-1, 1]) c.street(ARC + 176, L - 4, e, 27, { kinds: PARIS, xmas: false }); for (let s = ARC + 180; s < L; s += 34) for (const e of [-1, 1]) { c.star(s, e * 40, 10, 24); c.glow(s, e * 32, 3.4, 0xffb060, 2.4, 14); }
    for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283 + 0.13, M = c.mat(ARC, 0, 0).clone().multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 46)), e = M.elements, p = Math.abs(Math.sin(a)) * 46; if (p < 13) continue; const b = c.b.at(M); b.cyl('metal', 0, 0, 0, 0.12, 0.09, 6, 0x2a3a34, 8); b.ball('glow', 0, 6.3, 0, 0.42, 0xffe0a0, 1.5, 1, 8); void e; b.light(0, 6.3, 0, 3, 0xffc878, 0.8); }
    for (const s of [ARC - 70, ARC - 45, ARC + 45, ARC + 70, ARC + 100, ARC + 130]) for (const e of [-1, 1]) candelabra(c, s, e * (c.hw(s) + 1.9), 0.12, { h: 5 });
  },
};
