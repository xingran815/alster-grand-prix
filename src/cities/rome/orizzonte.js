// What one sees from the hill of Trinità dei Monti on a clear night: the great dome of St Peter's, smaller domes, thousands of windows.
import * as K from '../../buildings.js';
import { cupola } from './cupole.js';
import { DARK, TILES, old, weather } from './masonry.js';
import './vaticano.js';

const { LAND, STUCCO } = K, WALL = [STUCCO, 0xf4e4cc], WHITE = [STUCCO, 0xfff4e6];
LAND.sanpietronotte = { ...LAND.sanpietro, from: 1, flood: [1.5, 1.12, 0.76, 150] };
// A church as they stand by the hundred among the roofs: nave, front with a gable, a dome on a drum. Only for far away
LAND.cupolanotte = { from: 1, lod: [200, 500], flood: [1.3, 0.96, 0.62, 60], make: (g) => {
  g.mat(...WALL); g.box(-9, 0, -44, 9, 22, 0, 'D'); g.box(-17, 0, -32, 17, 20, -14, 'D'); g.poly([[-9.6, 22, 0.3], [9.6, 22, 0.3], [0, 27, 0.3]]); g.at(0, 0, -22, Math.PI / 2, () => K.ridge(g, -22, 22, -9.4, 9.4, 22, 4.4, TILES)); g.mat(...WHITE); for (const x of [-8.4, -4, 4, 8.4]) g.box(x - 0.6, 0, 0, x + 0.6, 21, 0.6, 'BD'); g.box(-9.6, 21, 0, 9.6, 22, 1, 'B'); g.mat(...DARK); g.rect(-1.6, 0, 1.6, 6, 0.1); g.rect(-1.8, 11, 1.8, 17, 0.1); g.at(0, 20, -23, 0, () => cupola(g, 9.6, { drum: 10, n: 12, up: 1.2, glow: true })); weather(g, old(0.2));
} };
/** m(d, x): matrix of a spot d metres ahead of the edge and x to its right, on the ground, looking back. */
export function orizzonte(c, m) {
  const r = c.r, list = [c.land('sanpietronotte', m(455, -58, 0.16)), ...[[300, -128, 0.5, 0.95], [365, 58, -0.2, 1.15], [350, -215, 0.7, 1], [440, 190, -0.5, 1.2]].map(([d, x, ry, k]) => c.land('cupolanotte', m(d, x, ry), k))];
  for (let i = 0; i < 620; i++) { const d = 190 + 560 * r(), x = (r() - 0.5) * 2 * (90 + d * 0.8); if (d < 330 && Math.abs(x) < 60) continue; c.b.at(m(d, x)).light(0, 7 + r() * 15, 0, r.range(1.1, 2.6), r.pick([0xffc070, 0xffb050, 0xffe0a8, 0xffd090]), r.range(0.7, 1.5), r() < 0.2 ? r() : -1); } return list;
}
