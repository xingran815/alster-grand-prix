// July: the night of the 13th. Over the Pont d'Iéna, up into the air, through the Eiffel Tower and out onto the Champ-de-Mars.
import * as THREE from '../../../vendor/three.module.min.js';
import { drones, heart, round, arena, balloon, dancers, dove, shells, fans, sparkle, jets, carpet } from './sky.js';
import { seine, tricolours, bunting, candelabra, watchers, boat, tree } from './kit.js';
import { PARIS } from './houses.js';

const ENV = { night: 1, top: 0x030822, mid: 0x10246a, hor: 0x6a4a7c, fog: 0x2c2c5a, dens: 0.0008, sun: [150, 34], sunC: 0x9fb4ff, sunI: 0.5, hemi: 0.5, hs: 0x5a78e0, hg: 0x9a6a48, exp: 1.08, cloud: 0.35, stars: 0.8, snow: 0, wind: 0.1, win: 2.1, bloom: 0.95 };
const K = 0.86, B0 = 130, B1 = 286, LIP = 330, TOWER = 625; // scale of the tower; bridge from B0 to B1; edge of the leap; middle of the tower
const src = 'https://www.paris.fr/pages/3-raisons-de-s-emerveiller-devant-le-feu-d-artifice-du-13-juillet-2026-35684';

export default {
  month: { id: 'jul', cal: [6], cards: [{ at: 0, date: '13 July', title: '1,600 drones above the Eiffel Tower', text: 'Drones and fireworks drew twelve pictures in the sky, up to 300 metres high, for people on both sides of the tower.', src }] },
  env: ENV, road: { snow: 0, wet: 0.3, cobble: true, tint: 0xf0dcc4 },
  lay({ T, coins, boxes, pad, star, sight, mark, here }) {
    T.road(LIP - 40, 0, 0, { w: 9 }); T.leap({ ramp: 40, deg: 23, vmin: 48, g: 12, w: 9, land: 90, flat: 40, fall: 0.15, dip: 3.5 }); T.road(150, 0, 0); T.road(120, 24, 0); T.road(120, -24, 0); mark('finish', here()); T.road(220, 0, 0);
    coins(30, -3, 3); boxes(120); coins(170, 3, -3); pad(LIP - 66, 0, 7); star(LIP + 60, 0, 4); boxes(TOWER + 40); coins(TOWER + 80, -3, 3); sight(20, LIP - 60);
  },
  build(c) {
    const r = c.r, L = c.len, g0 = c.T.gaps[0], end = g0.s1 - c.s0, F = c.mark('finish'), at = c.mat(TOWER, 0, 0).clone(); seine(c); c.mirrorBare = true;
    // ---- Ground: gardens, quays, the square below the tower, the long lawn
    const slab = (mat, s, x, y, w, d, h, col) => c.at(s, x, y - h, 0, true).box(mat, 0, 0, 0, w, h, d, col);
    c.kerb(0, B0, 0, 26); c.both('lawn', 0, B0, [[25.5, 0.2], [30, 0.4], [300, 1.2]], 0x9ac070); c.both('walk', B0 - 2, B1 + 2, [[-0.05, 0.02], [0, 0.15], [9, 0.16]], 0xffffff); c.both('plain', B0 - 2, B1 + 2, [[-0.02, -0.1], [0, 0.15], [0.3, 0.16], [0.31, 0.14]], 0xc8bca4);
    c.land('iena', c.mat((B0 + B1) / 2, 0, 0).clone()); for (const s of [B0 - 5, B1 + 5]) for (const e of [-1, 1]) { c.land('cavalier', c.mat(s, e * 15, 0.1, s < 200 ? 0 : Math.PI).clone()); c.star(s, e * 15, 5, 7); }
    for (const [s, d] of [[B0 - 3, 1], [B1 + 3, -1]]) for (const e of [-1, 1]) { slab('stone', s, e * 168, 0.9, 300, 1.2, 9, 0xe0d2b4); slab('stone', s + d * 7, e * 168, -5.4, 300, 13, 3, 0xb8ac98); for (let x = 30, j = 0; x < 300; x += 21, j++) { c.at(s + d * 3, e * x, -5.4, 0, true); tree(c.b, r.range(8.5, 11), r, x < 80 ? 150 : 72); if (j % 2 === 0) { c.at(s + d * 12, e * x, -5.4, 0, true).light(0, 3.4, 0, 3.4, 0xffb868, 0.7); c.glow(s + d * 9, e * x, -2, 0xffa858, 1.4, 9); } } watchers(c, s + d * 8, s + d * 12, e, 24, 130, 60, TOWER, { y: -5.4, abs: true, even: true }); }
    slab('walk', (B1 + TOWER + 70) / 2, 0, -0.06, 620, TOWER + 70 - B1, 1.5, 0xffffff); c.both('lawn', TOWER + 70, L, [[8, 0.16], [40, 0.22], [58, 0.24]], 0xa8c878); c.both('walk', TOWER + 68, L, [[-0.3, -0.02], [0, 0.12], [8, 0.16]], 0xffffff); c.both('walk', TOWER + 68, L, [[58, 0.2], [84, 0.2], [300, 0.2]], 0xffffff);
    // ---- Gardens of the Trocadéro: water jets in two rows
    for (const e of [-1, 1]) { const b = c.at(62, e * 21.5, 0.1); for (const [x, w, z, d] of [[-6.2, 0.8, 0, 106], [6.2, 0.8, 0, 106], [0, 11.8, 52.6, 0.8], [0, 11.8, -52.6, 0.8]]) b.box('stone', x, 0, z, w, 0.85, d, 0xf0e4cc); b.box('gloss', 0, 0, 0, 11.8, 0.55, 104.6, 0x04101e, 0, 0.8); const N = []; for (let i = 0; i < 13; i++) { const s = 14 + i * 8; for (const q of [-3.6, 3.6]) { N.push(c.mat(s, e * 21.5 + q, 0.7, Math.PI, false).clone()); c.at(s, e * 21.5 + q, 0.75).light(0, 0.2, 0, 1.6, 0xffe6b8, 0.9); } if (i % 2) c.glow(s, e * 21.5, 2, 0xa8ccff, 1.8, 7); } jets(c, N, 8, 13); watchers(c, 6, B0 - 12, e, 1.3, 3.4, 210, TOWER); watchers(c, 6, B0 - 8, e, 22, 14, 60, TOWER, { even: true }); for (let s = 8, j = 0; s < B0 - 10; s += 13, j++) { c.at(s, e * (36 + r() * 5), 0.2); tree(c.b, r.range(10, 14), r, 170); if (j % 2) c.glow(s, e * 36, 3, 0xffb060, 1.4, 8); } }
    // ---- The bridge
    for (const e of [-1, 1]) { watchers(c, B0 + 4, B1 - 2, e, 1.2, 7, 440, TOWER, { phones: 0.4 }); for (let s = B0 + 12; s < B1; s += 22) { candelabra(c, s, e * 16.6, 0.15, { h: 5.6 }); c.glow(s, e * 8, 5, 0xffb870, 1.5, 9); } } c.fence(6, LIP - 44);
    tricolours(c, Array.from({ length: 14 }, (_, i) => ({ s: B0 + 14 + Math.floor(i / 2) * 22 + 11, x: (i % 2 ? 1 : -1) * 16.8, len: 7.5, w: 3, y0: 0.2, ry: 0.35 })));
    boat(c, 172, -330, 330, -6.6, 5.2); boat(c, 206, 260, -360, -6.6, 4.4, 54); boat(c, 246, -210, 330, -6.6, 4.8, 40);
    // ---- Beyond the river: people on the square, trees, houses
    const under = (a, b, x0, x1, n) => { for (const e of [-1, 1]) watchers(c, a, b, e, x0, x1 - x0, n, TOWER, { abs: true, even: true, y: 0 }); }; under(B1 + 12, end - 4, 6, 26, 400); under(B1 + 30, end - 20, 26, 56, 120); for (const e of [-1, 1]) { watchers(c, end + 2, TOWER + 66, e, 1.3, 5, 420, TOWER, { phones: 0.4 }); watchers(c, end, TOWER + 60, e, 8, 26, 170, TOWER, { even: true }); }
    c.fence(end + 4, L - 4); for (let s = end + 8; s < TOWER + 60; s += 24) for (const e of [-1, 1]) candelabra(c, s, e * (c.hw(s) + 1.7), 0.05, { h: 5 });
    for (const e of [-1, 1]) { slab('lawn', (B1 + 70 + TOWER + 40) / 2, e * 182, 0.16, 230, TOWER - B1 - 30, 0.4, 0xa8c878); for (let x = 74; x < 250; x += 16) { c.at(B1 + 30 + r.range(-2, 2), e * x, 0, 0, true); tree(c.b, r.range(11, 15), r, x < 110 ? 150 : 80); if (x % 32 === 10) c.glow(B1 + 30, e * x, 3, 0xffb060, 1.6, 10); } for (let i = 0; i < 26; i++) { const s = r.range(B1 + 84, TOWER - 66), x = e * r.range(60, 118); c.at(s, x, 0.1, 0, true); tree(c.b, r.range(10, 16), r, 110); if (i % 3 === 0) c.glow(s, x - e * 5, 3, 0xffb060, 1.5, 9); }
      for (let s = TOWER + 84; s < L; s += 15) for (const x of [47, 58]) { c.at(s + (x > 50 ? 7 : 0), e * x, 0.2, 0); tree(c.b, r.range(11, 14), r, x > 50 ? 110 : 190); if (s % 30 < 15) c.glow(s, e * (x - 6), 3.4, 0xffb060, 1.5, 8); } }
    const row = (s0, x0, ds, dx, n, ry, turn) => { let u = 0; for (let i = 0; i < n; i++) { const kind = PARIS[i % 2 ^ (r() < 0.3 ? 1 : 0)], w = kind === PARIS[0] ? 17 : 13.2; c.houses.add(kind, c.mat(s0, x0, 0, 0, true).clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(dx * (u + w / 2), 0, ds * (u + w / 2))), { width: w, seed: r(), xmas: false }); if (!i) c.houses.add(kind, c.mat(s0, x0, 0, 0, true).clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(dx * w / 2, 0, ds * w / 2)).multiply(new THREE.Matrix4().makeRotationY(turn * Math.PI / 2).setPosition(turn * (w / 2 - 0.5), 0, 0)).scale(new THREE.Vector3(1, 1, 0.12)), { width: 12.6, seed: r(), xmas: false }); u += w; } };
    for (const e of [-1, 1]) { row(TOWER + 92, e * 84, -1, 0, 24, -e * Math.PI / 2, e); row(B1 + 74, e * 126, 0, e, 13, 0, -e); for (const x of [150, 230]) c.star(B1 + 74, e * x, 12, 70); for (let s = TOWER + 110; s < L; s += 90) c.star(s, e * 84, 12, 70); }
    // ---- Picnic on the lawns, bunting over the road
    for (const e of [-1, 1]) { watchers(c, TOWER + 76, L - 6, e, 1.3, 5, 520, F - 200, { phones: 0.35 }); watchers(c, TOWER + 76, L - 6, e, 9, 36, 420, TOWER, { even: true }); for (let i = 0; i < 90; i++) { const s = r.range(TOWER + 78, L - 8), x = e * (c.hw(s) + r.range(10, 42)), b = c.at(s, x, 0.2, r() * 3); b.box('plain', 0, 0, 0, 2.2, 0.03, 1.7, r.pick([0xc8322a, 0x2a5ca8, 0xe8dcc0, 0x3a7a5a, 0xe0a030])); b.box('plain', 0.5, 0.03, 0.2, 0.5, 0.3, 0.32, 0x9a6a38); b.cyl('gloss', -0.4, 0.03, 0.3, 0.05, 0.03, 0.32, 0x1f4a2a, 7); b.cyl('glow', -0.1, 0.03, -0.3, 0.09, 0.08, 0.24, 0xffb860, 7, 1.8); b.light(-0.1, 0.25, -0.3, 1.5, 0xffa850, 0.8, r()); if (i % 3 === 0) c.glow(s, x, 1.2, 0xffa850, 1, 3.4); } }
    for (let s = TOWER + 84; s < L - 10; s += 22) { const w = c.hw(s) + 1.5, b = c.at(s, 0, 0); for (const q of [-w, w]) { b.cyl('metal', q, 0, 0, 0.09, 0.07, 7.6, 0x2a3a34, 8); b.ball('metal', q, 7.7, 0, 0.16, 0xc8a048); } bunting(b, -w, w, 7.5, 0.9); c.glow(s, 0, 6, 0xffcf90, 1.1, 8); for (const e of [-1, 1]) candelabra(c, s + 11, e * (w + 5.5), 0.15, { h: 5 }); }
    tricolours(c, Array.from({ length: 34 }, (_, i) => ({ s: TOWER + 90 + (i >> 1) * 21 + r() * 6, x: (i % 2 ? 1 : -1) * (12 + r() * 7) })).filter((q) => q.s < L - 8));
    // ---- The tower and the sky
    c.land('eiffel', at, K); for (const e of [-1, 1]) for (const d of [-43, 43]) for (const k of [-10, 10]) c.glow(TOWER + d + k, e * 43 - k, 6, 0xffa040, 3, 15); c.glow(TOWER, 0, 20, 0xffa850, 2.4, 34); sparkle(c, at, K); carpet(c, TOWER); c.landmarks = c.landmarks.slice(-1); c.anims.push((t, dt, s) => { c.mirrorOff = s < 60 || s > LIP - 20; if (!c.dim) { c.dim = c.g.children.filter((o) => /^(leaf|metal|walk)$/.test(o.name)); c.unmirrored.push(...c.dim); } }); fans(c, at, K, (s) => s > 40);
    const up = (s, x, y, ry = 0) => c.mat(s, x, y, ry, true).clone();
    drones(c, up(TOWER, 0, 0), [heart(74, 158), round(92, 96, 12, 66), arena(74, 176, 74)], [112, 258], { spin: 0.3, size: 3.4 });
    drones(c, c.mat(F + 290, 0, 0, 0, true).clone(), [balloon(58, 150), dancers(200, 134), dove(190, 118), heart(62, 112)], [TOWER + 60, TOWER + 190, F + 50], { from: LIP - 10, size: 3.4 });
    for (const e of [-1, 1]) shells(c, up(TOWER - 10, e * 250, 150), [170, 90, 80], (s) => s > 20 && s < TOWER + 60, { r: 62, dot: 2.8 }); for (const e of [-1, 1]) shells(c, up(F + 300, e * 220, 140), [170, 80, 60], (s) => s > LIP, { r: 56, dot: 2.6 });
  },
};
