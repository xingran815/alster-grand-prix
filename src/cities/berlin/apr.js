// April: under cherry trees in full flower where the Wall once stood; the city railway runs beside the road, an iron bridge crosses both.
import * as P from '../../props.js';
import { confetti } from '../../kit.js';
import { watchers } from './kit.js';
import { train, SBAHN, walkers } from './b1-kit.js';
import { cherries, carpet, wallPiece, picnic, PINK } from './b1-spring.js';

const PI = Math.PI, OLD = ['stuckerker', 'stuckocker', 'jugendstil', 'stuckweiss', 'nachkrieg'], BRIDGE = 470, RAIL = 24;
const LIGHT = [0xf0f0ea, 0xff9a80, 0x60c0e8, 0xf8d840, 0x58b878, 0xe86a9a, 0xf4e8d0, 0x4a6a9a, 0xc8b090];
export default {
  month: { id: 'apr', cal: [3], cards: [{ at: 0, date: 'April', title: 'Cherry trees where the Wall stood', text: 'About 215 cherry trees bloom at Bornholmer Straße, on the strip where the Wall once cut the city in two.', src: 'https://studiengang.bht-berlin.de/fileadmin/labor/gem/Projekte/MapOfTheMonth/2026-04_BerlinerKirschbluete_Seite01_web.pdf' }] },
  env: { top: 0x4a98e4, mid: 0xa8d2f2, hor: 0xfff0ee, fog: 0xf2e0e8, dens: 0.0021, sun: [-52, 36], sunC: 0xfff2de, sunI: 3.7, hemi: 1.18, hs: 0xd0e0ff, hg: 0xe8c4d0, exp: 0.95, cloud: 0.35, snow: 0, wind: 0.12, win: 0.2, bloom: 0.55 },
  road: { snow: 0, wet: 0, tint: 0xf8eeea },
  lay({ T, coins, boxes, pad, star, sight, kicker }) {
    T.road(120, 0, 0, { w: 6.6 }); T.road(130, 22, 0); T.road(140, -30, 0); T.road(120, 0, 0); T.road(130, 26, 0); T.road(110, -18, 0);
    coins(60, -3, 3, 8, 8); boxes(150, [-3.6, -1.2, 1.2, 3.6]); sight(170, 330); star(300, 0); coins(330, 3, -3, 8, 9); pad(BRIDGE - 30, 0); coins(BRIDGE + 20, 0, 0, 5, 8); boxes(BRIDGE + 100, [-3.6, -1.2, 1.2, 3.6]); coins(620, -3, 3, 8, 9); void kicker;
  },
  build(c) {
    const r = c.r, L = c.len, hw = (s) => c.hw(s); c.both('stone', 0, L, [[-0.03, -0.03], [0, 0.1], [0.24, 0.12], [0.26, 0.1]], 0xa8a29a, { step: 2 }); c.strip('lawn', 0, L, -1, [[0.24, 0.1], [4.6, 0.2]], 0xb0cc74, { step: 3 }); c.strip('walk', 0, L, -1, [[4.6, 0.2], [8.2, 0.2]], 0xffe8d8, { step: 3 }); c.strip('lawn', 0, L, -1, [[8.2, 0.2], [14, 0.3], [22, 0.36], [31, 0.3], [90, 0.3]], 0xa8c86c, { step: 4 }); c.strip('lawn', 0, L, 1, [[0.24, 0.1], [4.6, 0.2], [8.4, 0.2]], 0xb0cc74, { step: 3 }); c.strip('stone', 0, L, 1, [[8.4, 0.2], [10.6, 1], [23, 1], [25.4, 0.1]], 0x9a8e84, { step: 3 }); c.strip('lawn', 0, L, 1, [[25.4, 0.1], [34, 0.4], [110, 0.6]], 0xa8c86c, { step: 4 });
    // ---- the avenue
    const T = []; for (const e of [-1, 1]) for (let s = 4, i = 0; s < L - 2; s += 8.2, i++) { if (Math.abs(s - BRIDGE) < 11) continue; T.push([s + r(), e * (hw(s) + 2.9 + r() * 0.5), 0.1, r.range(8.8, 11)]); if (e < 0) { T.push([s + 4.3, -(hw(s) + 10), 0.2, r.range(7.5, 9)]); if (i % 3 === 0 && Math.abs(s - 290) > 50) T.push([s, -(hw(s) + 22 + r() * 4), 0.3, r.range(6.5, 8)]); } }
    confetti(c, 0, L, 3400, PINK); carpet(c, 0, L, 2600);
    // two rows of cobbles mark where the Wall ran; the line swings across the road and back
    { const X = (s) => { const h = hw(s) + 1.25, k = s < 215 ? 0 : s < 262 ? (s - 215) / 47 : s < 372 ? 1 : s < 420 ? 1 - (s - 372) / 48 : 0; return -h + 2 * h * k; }; let u = 0; for (let s = 0; s < L; s += 0.52, u++) { const x = X(s), on = Math.abs(x) < hw(s) + 0.1, a = Math.atan2(X(s + 0.5) - x, 0.5); for (const q of [-0.13, 0.13]) { const b = c.at(s + (q > 0 ? 0.2 : 0), x + q * Math.cos(a), on ? -0.05 : 0.09, -a); b.box('plain', 0, 0, 0, 0.21, on ? 0.068 : 0.075, 0.44, [0x5a5854, 0x6c6862, 0x4c4a48][(u * 7 + (q > 0 ? 3 : 0)) % 3]); } } }
    // ---- people under the trees: they stroll, take pictures, sit on blankets
    const o = { coats: LIGHT, hats: [0xf0ece0, 0x2f5a8a, 0xe8b050, 0xc84a5a], summer: true }; walkers(c, 4, L - 4, -1, 5, 74, { ...o, y: 0.2, w: 2.6 }); watchers(c, 10, L - 10, -1, 1.7, 2.2, 260, BRIDGE, { ...o, y: 0.14, phones: 0.4, amp: 0.2 }); watchers(c, 10, L - 10, 1, 1.4, 3, 170, BRIDGE, { ...o, y: 0.14, phones: 0.45, amp: 0.2 }); watchers(c, 10, L - 10, -1, 12, 10, 70, 300, { ...o, y: 0.3, phones: 0.2, amp: 0.1, even: true });
    for (let s = 14; s < L - 10; s += r.range(6.5, 9)) if (Math.abs(s - BRIDGE) > 14) picnic(c, s, -(hw(s) + r.range(12.6, 18.5)), 0.3); for (let s = 30; s < L; s += 37) { c.put('bench', s, -(hw(s) + 8.7), 0.2, PI / 2); c.put('bicycle', s + 6, -(hw(s) + 9), 0.2, r() * 3); }
    wallPiece(c, 252, 330, -1, 23.5); watchers(c, 256, 326, -1, 19, 3, 26, 290, { ...o, y: 0.33, tox: -34, amp: 0.1 });
    // ---- the city railway: two tracks, red and yellow trains
    const X0 = (s, k) => hw(s) + 13.4 + k * 5.2; for (const k of [0, 1]) for (const e of [-0.72, 0.72]) c.strip('metal', 0, L, 1, [[13.4 + k * 5.2 + e - 0.05, 1.24], [13.4 + k * 5.2 + e + 0.05, 1.24]], 0xc0b8b0, { step: 2 }); for (let s = 1; s < L; s += 1.25) for (const k of [0, 1]) c.at(s, X0(s, k), 0.98).box('plain', 0, 0, 0, 2.5, 0.16, 0.28, 0x6a625a); for (const k of [0, 1]) c.strip('metal', 0, L, 1, [[15.1 + k * 5.2, 1.4], [15.25 + k * 5.2, 1.4]], 0x8a4a2a, { step: 3 });
    let me = 0, t0 = null; c.anims.push((t, dt, s) => { me = s; if (s < -60 || t < t0) t0 = null; if (s > -50) t0 ??= t; }); const run = (s, k, turn) => (s < -90 || s > L + 40 ? null : c.mat(s, X0(Math.max(0, Math.min(L - 1, s)), k), 1.1, turn)); // the near train comes from behind and draws level with the player
    train(c, 6, SBAHN, (i, t) => (t0 === null ? null : run(me + 34 + Math.min(90, (t - t0) * 5.5) - i * 18.1, 0, PI))); train(c, 6, SBAHN, (i, t) => run(L + 60 - ((t * 15 + 120) % (L + 200)) + i * 18.1, 1, 0));
    c.strip('metal', 0, L, 1, [[8.7, 1.0], [8.75, 1.08]], 0x4a5a54, { step: 3 }); for (let s = 1; s < L; s += 2.4) c.at(s, hw(s) + 8.7, 0.05).box('metal', 0, 0, 0, 0.06, 1.05, 0.06, 0x4a5a54); for (let s = 20; s < L; s += 46) { const b = c.at(s, hw(s) + 26, 0.1); b.box('metal', 0, 0, 0, 0.16, 5.4, 0.16, 0x5a6468); b.box('plain', 0, 4.2, 0.12, 0.5, 1.2, 0.2, 0x1c2024); b.ball('glow', 0, 5.0, 0.26, 0.11, 0x40ff80, 1.8, 1, 8); }
    // ---- the bridge, houses, gardens
    c.land('boesebruecke', c.mat(BRIDGE, 12, 0, 0).clone()); c.star(BRIDGE, 10, 12, 46); watchers(c, BRIDGE + 6, BRIDGE + 8, 1, -34, 76, 40, BRIDGE - 100, { ...o, y: 8.05, abs: true, even: true, phones: 0.5 }); c.star(300, 0, 5, 60);
    c.street(-6, BRIDGE - 24, -1, 34, { kinds: OLD, xmas: false }); c.street(BRIDGE + 24, L - 6, -1, 34, { kinds: OLD, xmas: false }); c.street(-6, BRIDGE - 30, 1, 44, { kinds: OLD, xmas: false }); c.street(BRIDGE + 30, L - 6, 1, 44, { kinds: OLD, xmas: false }); for (let s = 6; s < L; s += 13) { if (Math.abs(s - BRIDGE) < 14) continue; const x = hw(s) + 30 + r() * 5; c.at(s, x, 0.3); if (r() < 0.4) T.push([s, x, 0.3, r.range(6, 8)]); else { c.prop('linden', c.b.local(0, 0, 0, 0, r() * 6, 0, 0.8, 0.8, 0.8), { snow: false }); P.crown(c.b, 9, r, 0.64, 0.36, [0xa8cc4a, 0xb8d860, 0x98c048], 90); } }
    for (let s = 22; s < L; s += 34) c.put('lamp', s, -(hw(s) + 4.5), 0.18, PI, { snow: false });
    cherries(c, T);
  },
};
