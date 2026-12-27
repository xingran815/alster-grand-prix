// The last evening on Piazza del Popolo: rays of lamps from the obelisk and from the tree, garlands over the road, the terraces of the Pincio with people on them.
import * as THREE from '../../../vendor/three.module.min.js';
import * as K from '../../buildings.js';
import { Q } from '../../gfx.js';
import { TAU } from '../../util.js';
import { DARK, TRAV, arcade, archivolt, n3, old, weather } from './masonry.js';
import * as I from './kit.js';

const { LAND, STUCCO, ORN, RAIL } = K, PI = Math.PI, WALL = [STUCCO, 0xf4e2c6], WHITE = [STUCCO, 0xfff4e6], WARM = [0xffd28a, 0xffe4b0, 0xffc070];
// Three walls one above the other, each with its row of arches, joined by ramps, the garden on top. Front to +z, middle at 0; each terrace lies 7 m behind the one below
const TIERS = [[0, 8.4, 0, 5, 46], [8.4, 16.6, -7, 7, 40], [16.6, 24, -14, 3, 32]]; // foot, height, z, arches, half the width
LAND.pincio = { lod: [120, 280], flood: [1.15, 0.86, 0.56, 30], make: (g) => {
  const L = g.lod, seg = n3(g, 14, 8, 5); for (const [y0, y1, z, n, X] of TIERS) g.at(0, 0, z, 0, () => {
    const w = 2 * X / n, q = { y: y0 + 0.8, w: Math.min(w * 0.6, 7), h: y1 - y0 - 2.4 }; for (let i = 0; i < n; i++) g.at((i + 0.5) * w - X, 0, 0, 0, () => { g.mat(...WALL); arcade(g, w, y0, y1, q, 2.4, seg, false); g.mat(STUCCO, 0xc8a880); g.rect(-w / 2, y0, w / 2, y1 - 0.6, -2.4); if (L < 2) { g.mat(...WHITE); archivolt(g, q, 0.2, 0.5, seg); g.box(-w / 2 - 0.5, y0, 0, -w / 2 + 0.5, y1, 0.4, 'BD'); g.lathe(0, y0 + 0.8, -1.4, [[0.9, 0], [0.9, 1], [0.45, 1.2], [0.5, 2.2], [0.3, 3], [0.38, 3.4], [0.2, 3.7], [0.26, 4], [0, 4.4]], 9); } });
    g.mat(...TRAV); g.box(-X - 0.4, y1 - 0.7, -0.4, X + 0.4, y1, 0.7, ''); g.box(-X - 0.2, y0, 0, X + 0.2, y0 + 0.7, 0.4, 'BD'); g.mat(STUCCO, 0xdccab0); g.poly([[-X, y1, 0], [X, y1, 0], [X, y1, -9], [-X, y1, -9]]); if (L < 2) { g.mat(ORN, 0xfff2e0); for (let i = 0; i < n; i++) g.rect(i * w - X, y1, (i + 1) * w - X, y1 + 1.2, 0.3, RAIL[4]); g.mat(...WHITE); g.box(-X, y1 + 1.15, 0.1, X, y1 + 1.4, 0.55, ''); for (let i = 0; i <= n; i++) g.box(i * w - X - 0.4, y1, -0.1, i * w - X + 0.4, y1 + 1.6, 0.7, 'D'); }
    for (const s of [-1, 1]) { g.mat(...WALL); g.at(s * X, 0, 0, s * PI / 2, () => g.rect(s > 0 ? 0 : -26, y0, s > 0 ? 26 : 0, y1, 0)); } });
  for (const s of [-1, 1]) { g.mat(...WALL); const p = [[s * 46, 0, 3.6], [s * 12, 0, 3.6], [s * 12, 8.4, 3.6]]; g.poly(s > 0 ? p.reverse() : p); const t = [[s * 46, 0, 3.6], [s * 12, 8.4, 3.6], [s * 12, 8.4, 0], [s * 46, 0, 0]]; g.mat(STUCCO, 0xdccab0); g.poly(s > 0 ? t : t.reverse()); g.mat(...WHITE); g.bar([s * 46, 0.9, 3.6], [s * 12, 9.3, 3.6], 0.6); } g.mat(...WALL); g.box(-12, 0, 0, 12, 8.4, 3.6, 'BD'); g.mat(...DARK); for (const x of [-7, 0, 7]) g.poly(Array.from({ length: 12 }, (_, i) => (i < 10 ? [x + Math.cos(i / 9 * PI) * 2.2, 3.6 + Math.sin(i / 9 * PI) * 2.2, 3.65] : [x + (i > 10 ? 2.2 : -2.2), 0.4, 3.65]))); weather(g, old(0.3)); // two ramps that meet before the lowest wall
} };
/** The terraces at m, lamps along their edges, people who look down on the square */
export function pincio(c, m) {
  const g = c.land('pincio', m), b = c.b, r = c.r, on = (x, y, z, ry = 0) => m.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); for (const [, y, z, n, X] of TIERS) { b.at(m); for (let i = 0; i <= n; i++) { const x = (i * 2 / n - 1) * X; b.ball('gloss', x, y + 1.9, z + 0.3, 0.3, 0xfff0d0, 1, 1, 8); b.light(x, y + 1.9, z + 0.4, 3.4, 0xffc880, 1.6); if (i < n) b.light(x + X / n, y - 5.4, z - 1.2, 4, 0xffb060, 1.1); }
    for (let i = 0; i < 26 * Math.max(0.3, Q.crowd); i++) c.crowd.add(on(r.range(-X + 1, X - 1), y, z - 0.6 - r() * r() * 3, r.range(-0.4, 0.4)), r.pick([0x2a3448, 0x6a2a30, 0x8a6a42, 0xb8302a, 0x2a5a78, 0xd0b48c]), r.pick([0xc8322a, 0xf0ece0, 0x2f5a8a]), 0.9, -1, { kind: r.pick(['', 'idle', 'talk']) }); }
  return g;
}
/** A tent of light: strings of lamps from a point h metres high down to posts in a circle of R metres */
export function raggi(c, s, x, h, R, n = 12) {
  const b = c.b, m = c.mat(s, x, 0.16).clone(); b.at(m); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, p = [Math.sin(a) * R, 5, Math.cos(a) * R]; b.cyl('plain', p[0], 0, p[2], 0.09, 0.06, 5.1, 0x2c3834, 6); b.ball('metal', p[0], 5.15, p[2], 0.13, 0xd8b050, 1, 1, 7); b.string([0, h, 0], p, 30, 1.1, WARM, 0.62, 2.1); const e = (i + 1.5) / n * TAU; b.string(p, [Math.sin(e) * R, 5, Math.cos(e) * R], 9, 0.5, WARM, 0.45, 1.9); }
}
/** Garlands from a to b: posts along both sides of the road, lamps from post to post and over the road */
export function cielo(c, a, b, step = 13) {
  const W = (s) => c.hw(s) + 1, H = 8.6; for (let s = a, i = 0; s <= b; s += step, i++) { const w = W(s), t = Math.min(s + step, b), B = c.at(s, 0, 0); for (const e of [-1, 1]) { B.box('plain', e * w, 0, 0, 0.5, 0.7, 0.5, 0xb8ac98); I.stick(B, 'plain', [e * w, 0.6, 0], [e * w, H + 0.3, 0], 0.08, 0x2c3834, 0.05, 6); B.ball('metal', e * w, H + 0.45, 0, 0.2, 0xd8b050, 1, 1, 8); if (s + step <= b) B.string([e * w, H, 0], [e * W(t), H, s - t], 16, 0.9, WARM, 0.5, 2); } B.string([-w, H, 0], [w, H, 0], 26, 0.7, WARM, 0.55, 2.1); if (i % 2) for (const e of [-1, 1]) c.glow(s, e * (w + 2), 6, 0xffb870, 1.1, 8); }
}
