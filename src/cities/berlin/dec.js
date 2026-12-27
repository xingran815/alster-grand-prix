// December: a snowy night. An avenue of lit limes, a jump off the snow, then the Christmas market on Gendarmenmarkt with the concert house straight ahead.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { fir, bare, snowman, FAIRY } from '../../props.js';
import { fireworks, carousel, pyramid } from '../../kit.js';
import { candelabra } from '../paris/kit.js';
import { thrift } from './kit.js';
import { LINDEN } from './houses.js';
import { glowAt } from './jul.js';
import { tents, gate, snacks, star as glowStar } from './b2-market.js';
import './b2-gendarmenmarkt.js';

const ENV = { night: 1, top: 0x070d26, mid: 0x1b2656, hor: 0x6a4c66, fog: 0x3a3a5c, dens: 0.0026, sun: [70, 42], sunC: 0xb0c0ff, sunI: 0.5, hemi: 0.62, hs: 0x8094e0, hg: 0x8a6a62, exp: 1.12, cloud: 0.4, stars: 0.7, snow: 0.5, wind: 0.08, win: 2.0, bloom: 0.95 };
const MA = 296, FI = 600, KH = FI + 250; // the market begins; the finish; the front of the concert house
const HUT = [494, -1]; // the snack stand: where, and on which side
const COATS = [0xb8302a, 0x2a4a7a, 0x3a5a3a, 0x8a5a30, 0x2a2c34, 0x6a3a6a, 0xc8bca8, 0x2a6a7a, 0xc8742a], HATS = [0xc8322a, 0xf0ece0, 0x2f5a8a, 0x2a2a2e, 0xe0a030, 0x3a7a5a];

export default {
  month: { id: 'dec', cal: [11], cards: [{ at: 0, date: '23 November to 31 December', title: 'Christmas market on Gendarmenmarkt', text: 'White tents with golden stars stood between the concert house and the two towers. The market is back on its old square since 2025.', src: 'https://www.volksstimme.de/panorama/bekannte-grosse-weihnachtsmarkte-offnen-einzelhandel-hofft-4361023' }] },
  env: ENV, road: { snow: 0.4, wet: 0.7, cobble: true, reflect: 0.8 },
  lay({ T, coins, boxes, pad, star, sight, spot, kicker, mark, here }) {
    const f = { w: 7, bank: 0 }; T.road(70, 0, 0, f); T.road(74, 46, 0, f); T.road(74, -46, 0, f); T.road(FI - 218, 0, 0, { w: 7.4, bank: 0 }); mark('market', MA); mark('finish', here()); T.road(214, 0, 0, { w: 8.5, bank: 0 });
    coins(26, -3, 4, 7, 9); boxes(92); coins(122, 4, -4, 8, 9); pad(236, 0, 6); kicker(262, 0, 8, 13, 2.3, 'snow'); star(281, 0, 6.4); coins(330, 0, -4, 7, 9); boxes(410); coins(446, 4, 3, 7, 9); pad(520, 0, 6); sight(MA - 40, FI - 10); spot('curry', 'slow', HUT[0] - 30, 64);
  },
  build(c) {
    const r = c.r, L = c.len, b = c.b, M4 = () => new THREE.Matrix4(), base = c.mat(FI, 0, 0).clone(), loc = (x, f, y = 0, ry = 0) => base.clone().multiply(M4().makeRotationY(ry).setPosition(x, y, FI - f)), G = (s, x, y = 0, ry = 0) => c.mat(s, x, y, ry).clone(); c.mirrorY = c.T.at(c.s0 + 10, {}).p[1] - 0.02; c.mirrorBare = true; thrift(c);
    // ---- Snow, kerbs, the ground of the square
    c.snowGround(-2, L, 0, 90, { y: -0.1 }); c.kerb(-2, L, 0, 9); b.at(loc(0, FI + 160)); b.box('snow', 0, -0.36, 0, 300, 0.3, 330, 0xffffff); for (const e of [-1, 1]) c.fence(2, L - 6, e);
    // ---- The three stars of the square
    c.land('konzerthaus', loc(0, KH), 1.35); c.land('deutschdom', loc(-80, KH - 58), 1.2); c.land('franzdom', loc(80, KH - 58), 1.2); for (const [x, f, y, q] of [[0, KH, 16, 46], [-80, KH - 58, 30, 36], [80, KH - 58, 30, 36]]) { const e = loc(x, f, y).elements; c.stars.push({ s: FI - 100, p: new THREE.Vector3(e[12], e[13], e[14]), r: q }); }
    for (let i = 0; i < 90 * Q.crowd; i++) { const u = (i % 6) / 6; c.crowd.add(loc(-12.6 + 25.2 * ((i / 6 | 0) + 0.5 * (i % 2)) / 15 * Math.min(1, 1 / Q.crowd), KH - 25.9 + 13.3 * u, 7.54 * Math.floor(u * 28) / 28 + 0.02), i % 2 ? 0xc02a2a : 0xf0ece4, 0xc02a2a, 0.3, -1, { summer: false, kind: 'lantern' }); } for (const x of [-14, 14]) glowAt(c, loc(x, KH - 32, 5), 0xffb860, 2, 15); // a choir with lanterns on the steps
    // ---- The avenue
    for (const e of [-1, 1]) { c.street(-4, MA - 34, e, 11, { kinds: LINDEN, xmas: true }); for (let s = 8; s < MA - 40; s += 21) lit(c, s + r.range(-1, 1), e * (c.hw(s) + r.range(6.8, 7.4)), r.range(8.5, 10)); for (let s = 15; s < MA - 40; s += 30) candelabra(c, s, e * (c.hw(s) + 2.2), 0.1, { h: 4.6 }); c.people(2, MA - 20, e, 1.2, 4.4, 1.6, { amp: 0.5, turn: 0.15, coats: COATS, hats: HATS, mix: ['', '', 'talk', 'mug', 'lantern'] }); } for (let s = 22; s < MA - 50; s += 34) { const w = c.hw(s) + 9; c.at(s, 0, 0); b.string([-w, 11, 0], [w, 11, 0], 44, 1.2, FAIRY, 0.3, 1.8); for (const x of [-w * 0.62, -w * 0.3, 0, w * 0.3, w * 0.62]) { const y = 11 - 1.2 * 4 * (0.5 + x / w / 2) * (0.5 - x / w / 2); b.box('metal', x, y - 0.9, 0, 0.03, 0.9, 0.03, 0x2a2a2e); glowStar(b, x, y - 1.5, 0, x ? 0.75 : 1.15); } }
    // ---- The market: rows of tents left and right, goldens stars over them
    const list = [], back = [], CAR = [452, 24], PYR = [372, -25], TREE = [FI + 62, -27], free = (s, x) => Math.hypot(s - CAR[0], x - CAR[1]) > 13 && Math.hypot(s - PYR[0], x - PYR[1]) > 9 && !(x * HUT[1] > 0 && Math.abs(x) < 18 && Math.abs(s - HUT[0]) < 7); for (const e of [-1, 1]) for (const [off, a, z, face] of [[8.6, MA, FI + 18, 1], [20, MA + 3, FI + 18, -1], [31, MA, FI + 18, 1]]) for (let s = a; s < z; s += 6.6) { const x = e * (c.hw(s) + off); if (!free(s, x) || Math.abs(s - FI) < 5) continue; (off > 15 ? back : list).push(G(s, x, 0, (-e * face * Math.PI) / 2)); } for (const e of [-1, 1]) for (let s = FI + 30; s < FI + 128; s += 6.6) back.push(G(s, e * 44, 0, -e * Math.PI / 2)); tents(c, list, 138); tents(c, back, 138, true); snacks(c, HUT[0], HUT[1] * (c.hw(HUT[0]) + 8.4));
    for (let s = MA + 3; s < FI + 16; s += 6.6) for (const e of [-1, 1]) { c.glow(s, e * (c.hw(s) + 5.6), 2.2, 0xffb464, 1.7, 6.5); if (((s - MA) / 6.6 | 0) % 2) c.glow(s, e * (c.hw(s) + 25.5), 3, 0xffb464, 1.8, 10); }
    for (const e of [-1, 1]) { c.people(MA - 18, FI + 20, e, 1.1, 3.4, 2.3, { amp: 0.7, turn: 0.35, coats: COATS, hats: HATS, mix: ['mug', '', 'talk', '', 'mug', 'lantern'] }); c.people(MA, FI + 16, e, 23.5, 4, 0.9, { amp: 0.3, turn: 0.5, coats: COATS, hats: HATS, mix: ['mug', 'talk', 'idle'] }); c.people(FI + 22, L - 4, e, 1.1, 9, 2.9, { amp: 1.2, coats: COATS, hats: HATS, mix: ['', '', '', 'mug', 'lantern'] }); c.people(FI + 26, FI + 132, e, 27, 5, 1.4, { amp: 0.4, turn: 0.6, coats: COATS, hats: HATS, mix: ['mug', 'talk'] }); c.street(MA - 26, FI + 128, e, 62, { kinds: LINDEN, xmas: true }); }
    for (let s = MA + 8, i = 0; s < FI - 12; s += 36, i++) { const w = c.hw(s) + 5.9; c.at(s, 0, 0); b.string([-w, 6.6, 0], [w, 6.6, 0], 36, 0.5, FAIRY, 0.26, 1.8); b.string([-w, 6.6, 0], [w, 6.6, -36], 44, 1.1, FAIRY, 0.24, 1.5); b.string([w, 6.6, 0], [-w, 6.6, -36], 44, 1.1, FAIRY, 0.24, 1.5); for (const x of [-w, w]) { b.cyl('metal', x, 0, 0, 0.09, 0.07, 6.7, 0x2a302c, 7); glowStar(b, x, 7.2, 0, 0.6); } }
    // ---- Carousel, pyramid, trees, snowmen
    carousel(c, ...CAR); pyramid(c, ...PYR); for (const [s, x, k] of [[...CAR, 8], [...PYR, 6]]) { c.star(s, x, 5, k + 5); c.glow(s, x, 5, 0xffb050, 2, 15); c.people(s - 10, s + 10, Math.sign(x), Math.abs(x) - c.hw(s) - 13, 4, 2.2, { amp: 0.6, turn: 0.6, coats: COATS, hats: HATS, mix: ['mug', 'talk', ''] }); }
    big(c, ...TREE, 26); big(c, FI + 62, 27, 17); big(c, FI + 150, -24, 15); big(c, FI + 150, 24, 19); c.star(...TREE, 12, 15); c.star(FI + 62, 27, 8, 10); for (let s = MA + 30; s < FI + 10; s += 39.6) for (const e of [-1, 1]) { c.at(s - 3.3, e * (c.hw(s) + 6.2), 0); fir(b, r.range(3.2, 4.4), true, r); } for (const [s, x] of [[MA - 14, 11], [MA - 20, -11.5], [FI + 24, 24], [FI + 26, -23], [FI + 96, 25], [FI + 176, -19]]) { c.at(s, x, 0); snowman(b, r.range(0.9, 1.3)); } for (const [d, x, h] of [[-9, 19, 7], [-2, 27, 5], [-14, 30, 8.5], [-8, 42, 6.5]]) for (const e of [-1, 1]) big(c, MA + d + e, e * x, h); c.snowbank(4, MA - 40, 0, 0.5);
    gate(c, FI); fireworks(c, KH + 40, 0, 104, (s) => s > FI - 190);
  },
};
// The tall tree of the square: chains of light wound round it, red and gold balls, the star on top.
function big(c, s, x, h) { c.at(s, x, 0); const b = c.b, r = c.r; fir(b, h, true, r); for (let i = 0; i < h * 34; i++) { const t = i / (h * 34), a = t * 90, R = h * 0.285 * (1 - t) + 0.15; b.light(Math.cos(a) * R, h * (0.12 + t * 0.86), Math.sin(a) * R, 0.5, 0xffd890, 1.9, r()); } for (let i = 0; i < h * 6; i++) { const t = r(), a = r() * 6.28, R = h * 0.29 * (1 - t) + 0.1; b.ball('gloss', Math.cos(a) * R, h * (0.11 + t * 0.85), Math.sin(a) * R, 0.26, [0xd8302a, 0xe8b040, 0xf4f0e8][i % 3], 1, 1, 6); } glowStar(b, 0, h + 0.9, 0, h * 0.066, 0xff9a18, 20, 1.6); c.glow(s, x, h * 0.4, 0xffc070, 1.8, h * 0.8); }
// A bare lime with snow on its branches and hundreds of warm lights in them.
function lit(c, s, x, h) { c.at(s, x, 0); const b = c.b, r = c.r; bare(b, h, r); for (let i = 0; i < 150; i++) { const a = r() * 6.28, u = r(), R = h * 0.36 * Math.sqrt(r()) * Math.sin(Math.PI * (0.18 + 0.8 * u)); b.light(Math.cos(a) * R, h * (0.34 + 0.66 * u), Math.sin(a) * R, 0.3, i % 3 ? 0xffd890 : 0xffe8c0, 1.7, r()); } for (let i = 0; i < 26; i++) b.light(Math.cos(i * 0.9) * 0.24, 0.3 + i * h * 0.013, Math.sin(i * 0.9) * 0.24, 0.24, 0xffd890, 1.7, r()); }
