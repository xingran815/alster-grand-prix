// May: the last evening of the month. The whole city dances on the long lawn beside the Eiffel Tower, in blue and red smoke.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { FLAGS, flags, confetti, bandStage, beams, parasol } from '../../kit.js';
import { candelabra, tree } from './kit.js';
import { BIG, row, near } from './p1-kit.js';
import { bloom, balloons, booth, petals, YOUNG } from './p1-fair.js';
import { smoke, cloth, bouncers, bus, cup, streamers, BLUE, RED, WHITE, FANS } from './p1-party.js';
import './eiffel.js';

Object.assign(FLAGS, { p1a: ['#1f4fc4', '#e0242c', '#1f4fc4'], p1b: ['#e0242c', '#e0242c', '#e0242c'], p1c: ['#1f4fc4', '#1f4fc4', '#1f4fc4'], p1d: ['#1f4fc4', '#f6f4ee', '#e0242c'] });
const ENV = { night: 0.06, top: 0x3a74c8, mid: 0x9cc0ea, hor: 0xffd6a0, fog: 0xf4d8bc, dens: 0.0012, sun: [128, 17], sunC: 0xffc684, sunI: 4.4, hemi: 0.9, hs: 0xb4ccff, hg: 0xe0b890, exp: 0.96, cloud: 0.35, snow: 0, wind: 0.15, win: 0.6, bloom: 0.6 };

export default {
  month: { id: 'may', cal: [4], cards: [{ at: 0, date: '31 May', title: 'A party for the champions', text: 'The day after the football team of Paris had won the Champions League, its fans filled the long lawn beside the Eiffel Tower.', src: 'https://www.paris.fr/pages/le-psg-sur-le-toit-de-l-europe-la-joie-des-supporters-parisiens-en-images-35378' }] },
  env: ENV, road: { snow: 0, wet: 0.04, tint: 0xf6e4d0 },
  lay({ T, coins, boxes, pad, star, sight, toys, here }) {
    T.road(130, 0, 0, { w: 8.5 }); T.road(110, 24, 0); T.road(110, -24, 0); T.road(650 - here(), 0, 0);
    coins(40, -3, 3); boxes(124); sight(60, 230, -1); pad(182, 3); coins(236, 3, -3); toys('ball', 300, [-5, -1.5, 2, 5.5]); star(352, 3); boxes(392); pad(450, 0, 6); coins(476, 0, 0, 8, 9); toys('ball', 566, [-3, 0, 3]); pad(606, 0, 6);
  },
  build(c) {
    const r = c.r, L = c.len, PI = Math.PI, frame = (s, x, y, z, ry = 0) => c.mat(s, 0, 0, 0).clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)), b = c.b; near(c, 320);
    // ---- The long lawn, trampled by thousands; paths, rows of trees, houses far behind
    c.kerb(0, L, 0, 4.6); c.both('lawn', 0, L, [[4.5, 0.14], [8, 0.2], [58, 0.24]], 0xb4cc74, { clamp: true, step: 3 }); c.both('walk', 0, L, [[58, 0.22], [86, 0.22], [300, 0.22]], 0xffffff, { step: 5, clamp: true });
    const no = []; const free = (s, x, m = 0) => !no.some(([a, e, u, v]) => s > a - m && s < e + m && x > u - m && x < v + m);
    const fans = (a, e, x0, x1, n, o = {}) => { for (let i = 0; i < n * Q.crowd; i++) { const s = r.range(a, e), t = o.even ? r() : r() * r(), sd = o.side || (i % 2 ? 1 : -1), x = sd * (c.hw(s) + x0 + t * (x1 - x0)); if (!free(s, x)) continue; const k = r.range(0.88, 1.08) * (r() < 0.12 ? 0.72 : 1), face = o.face ? Math.atan2(o.face[1] - x, -(o.face[0] - s)) : -sd * PI / 2; c.crowd.add(c.mat(s, x, x0 + t * (x1 - x0) > 4.6 ? 0.2 : 0.14, face + r.range(-0.6, 0.6)).scale(new THREE.Vector3(k, k, k)), r.pick(FANS), r.pick([WHITE, RED, BLUE, 0xf0b040]), r() < 0.7 ? 1.5 : 0.8, -1, { summer: true }); } };
    // ---- Stage on the right, its crowd between it and the road; two screens of colour beside it
    const SM = frame(345, 38, 1.6, 0, -0.95); b.at(SM); b.box('plain', 0, -1.6, 0, 18, 1.6, 10, 0x18306e); for (let i = 0; i < 9; i++) b.box('gloss', -8 + i * 2, -1.5, 5.02, 1.8, 1.4, 0.06, i % 2 ? RED : BLUE); bandStage(c, SM, '', [BLUE, 0xffb040, RED], 21); no.push([322, 374, 22, 62]); c.star(345, 36, 7, 17); for (const e of [-1, 1]) { const M = SM.clone().multiply(new THREE.Matrix4().makeRotationY(-e * 0.25).setPosition(e * 15.5, 0, 0.5)); b.at(M); for (const x of [-4, 4]) b.box('metal', x, -1.6, -0.4, 0.3, 11, 0.3, 0x8a9098); b.box('plain', 0, 3.4, 0, 8.6, 6, 0.4, 0x101218); for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) { const d = Math.hypot(i - 6.5, (j - 4) * 1.1); b.box('glow', -3.9 + i * 0.6, 3.7 + j * 0.62, 0.22, 0.54, 0.56, 0.02, d < 1.8 ? 0xffe080 : (d | 0) % 2 ? RED : BLUE, 0, 0.9); } } const bg = beams(c, 345, 38, 11.4, 5, 34, [BLUE, RED, 0xffd8a0], { gap: 3.6 }); bg.rotation.y -= 0.95;
    // ---- The bus with its dancers, the cup, a cloth over the heads
    { const s = 92, x = -(c.hw(s) + 3.6); bus(c, c.mat(s, x, 0.14).clone()); no.push([s - 7, s + 7, x - 2.2, x + 2.2]); } { const s = 268, x = c.hw(s) + 3.8; bus(c, c.mat(s, x, 0.14).clone()); no.push([s - 7, s + 7, x - 2.2, x + 2.2]); }
    { const s = 176, x = -(c.hw(s) + 8); b.at(c.mat(s, x, 0.2)); cup(b, 1.7); no.push([s - 4, s + 4, x - 4, x + 4]); for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283; c.crowd.add(c.mat(s + Math.cos(a) * 5, x + Math.sin(a) * 5, 0.2, Math.atan2(-Math.sin(a), Math.cos(a))).clone(), r.pick([BLUE, RED, WHITE]), r.pick([WHITE, RED]), 1.5, -1, { summer: true }); } c.star(s, x, 4, 9); }
    for (const [s, x, w, d, cols] of [[232, -31, 22, 13, [BLUE, BLUE, WHITE, RED, WHITE, BLUE, BLUE]], [500, 32, 24, 13, [BLUE, WHITE, RED]], [470, -34, 20, 12, [RED, BLUE, RED, BLUE]]]) { cloth(c, c.mat(s, x, 2.7, x < 0 ? PI / 2 : -PI / 2).clone().multiply(new THREE.Matrix4().makeRotationX(0.12)), w, d, cols); for (let i = 0; i < 56; i++) c.crowd.add(c.mat(s + r.range(-w / 2, w / 2), x + r.range(-d / 2 - 1, d / 2 + 1), 0.2, r() * 6).clone(), r.pick(FANS), WHITE, 0.9, -1, { summer: true }); no.push([s - w / 2, s + w / 2, x - d / 2, x + d / 2]); }
    bouncers(c, [[150, 24, 1.5, [WHITE, BLUE]], [214, -21, 1.3, [WHITE, RED]], [300, -22, 1.6, [BLUE, WHITE, RED, WHITE]], [420, 22, 1.4, [WHITE, RED]], [440, -20, 1.5, [WHITE, BLUE]], [560, 21, 1.5, [RED, WHITE, BLUE, WHITE]], [590, -22, 1.3, [WHITE, 0xf0b040]]]);
    // ---- Stalls with cold drinks behind the crowd, parasols on the grass
    for (const [s, e] of [[34, 1], [48, 1], [62, 1], [150, 1], [420, 1], [434, 1], [560, 1], [574, 1], [300, -1], [314, -1], [398, -1], [540, -1], [554, -1]]) { const x = e * (c.hw(s) + 33); booth(c.at(s, x, 0.2, -e * PI / 2), s % 7, r, 7); } for (let i = 0; i < 26; i++) { const s = r.range(10, L - 10), x = (r() < 0.5 ? -1 : 1) * (c.hw(s) + r.range(14, 30)); if (free(s, x, 3)) { c.at(s, x, 0.2); parasol(b, 0, 0, r.pick([RED, BLUE, WHITE])); } }
    // ---- People: a thick row at the barriers, dancers over the whole lawn
    c.fence(4, L - 4); fans(3, L - 3, 1.2, 4.6, 1500); fans(3, L - 3, 4.8, 13, 1300, { even: true }); fans(3, L - 3, 13, 36, 900, { even: true }); fans(286, 340, 4, 26, 260, { side: 1, face: [345, 38], even: true });
    const FL = []; for (let i = 0; i < 64; i++) { const s = r.range(6, L - 6), x = (i % 2 ? 1 : -1) * (c.hw(s) + (i < 36 ? r.range(1.8, 4) : r.range(7, 26))); if (free(s, x, 1.5)) FL.push({ k: ['p1a', 'p1b', 'p1c', 'p1d'][i % 4], m: c.mat(s, x, 0.1, r.range(-0.7, 0.7)).clone(), len: r.range(4.4, 6), w: r.range(2.4, 3.6) }); } flags(c, FL);
    // ---- Smoke, paper, garlands
    const S = []; for (const [s, x, col, k] of [[58, 13, BLUE, 1], [70, 15, RED, 1], [112, -17, RED, 1.1], [146, 14, BLUE, 1], [196, -15, BLUE, 1.1], [206, -20, RED, 1.2], [226, 15, RED, 1], [292, -13, RED, 1], [316, -18, BLUE, 1.3], [326, 32, BLUE, 1.2], [364, 32, RED, 1.2], [404, 15, RED, 1], [432, -15, BLUE, 1.1], [480, 14, BLUE, 1.1], [512, -15, RED, 1.2], [526, -19, BLUE, 1.2], [584, 15, RED, 1.1], [612, -14, BLUE, 1.1]]) { S.push({ m: c.mat(s, x, 1.9).clone(), col: col === RED ? 0xff4a48 : 0x4a86ff, k: k * 1.5, n: 34, life: 8, dx: r.range(-0.9, 0.9), dz: r.range(-0.9, 0.9) }); c.at(s, x, 0.2); b.cyl('gloss', 0, 1.2, 0, 0.05, 0.05, 0.5, col, 7); b.light(0, 1.8, 0, 1.6, col === RED ? 0xff5040 : 0x60a0ff, 1.4, r()); c.crowd.add(c.mat(s, x + 0.3, 0.2, x > 0 ? -PI / 2 : PI / 2).clone(), col, WHITE, 1.2, -1, { summer: true }); } { const me = smoke(c, S); c.anims.push((t, dt, s) => { me.visible = s > -200 && s < L + 4; }); }
    confetti(c, 40, L - 10, 1500, [BLUE, RED, WHITE, 0xf0c050]); petals(c, 120, L - 40, 700, [BLUE, RED, WHITE], { w: 24, h: 11, size: 0.1 }); for (const s of [140, 318, 456, 600]) streamers(c, s, [BLUE, WHITE, RED]);
    for (const s of [16, 250, 420, 540]) { const w = c.hw(s) + 2.4, q = c.at(s, 0, 0); for (let k = 0; k < 3; k++) for (let i = 0; i <= 42; i++) { const u = (i / 42) * PI, R = w - k * 0.6; q.ball('gloss', Math.cos(u) * R, 0.8 + Math.sin(u) * (R * 0.55 + 1.6), 0, 0.46, [BLUE, WHITE, RED][k], 1, 1, 7); } } for (let s = 30; s < L; s += 27) { const e = s % 54 < 27 ? 1 : -1; balloons(c.at(s, e * (c.hw(s) + 0.6), 0.9), 0, 0, 0, 5, 0.9); }
    // ---- The tower by daylight, trees, lamps, houses
    const TM = frame(300, -158, 0.2, 0, 0.55); { const g = c.land('eiffel', TM, 0.86); c.anims.push((t, dt, s) => { g.visible = s > -300 && s < L + 4; }); } c.star(300, -110, 5, 60);
    for (const e of [-1, 1]) for (let s = 4; s < L; s += 13) for (const x of [47, 60]) { if (e < 0 && s > 210 && s < 392) continue; c.at(s + (x > 50 ? 6 : 0), e * x, 0.2); tree(b, r.range(11, 14), r, 16); bloom(b, r.range(11, 14), r, x > 50 ? 90 : 150, YOUNG, 0x8a7c66); } for (let s = 22; s < L; s += 30) for (const e of [-1, 1]) if (free(s, e * (c.hw(s) + 5.2), 1.5)) candelabra(c, s, e * (c.hw(s) + 5.2), 0.14, { h: 5 });
    for (const [s, x, ry, k] of [[-10, 104, -PI / 2, 0], [150, -112, PI / 2, 10], [L, -112, PI / 2, 12]]) if (k) row(c, s, x, 0.2, ry, BIG, k); row(c, 0, 108, 0.2, -PI / 2, BIG, 0); { let s = 2; while (s < L - 10) { const [k, w] = BIG[r() < 0.5 ? 0 : 1]; c.houses.add(k, c.mat(s + w / 2, c.hw(s) + 92, 0.2, -PI / 2).clone(), { width: w, seed: r(), xmas: false }); s += w; } }
  },
};
