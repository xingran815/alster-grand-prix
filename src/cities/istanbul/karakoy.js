// The town below the hill of Galata, from the landing in August round to the harbour of September, and the land on the other side of the bay. Outlines as in halic.js.
import * as THREE from '../../../vendor/three.module.min.js';
import { house } from '../../buildings.js';
import { Q } from '../../gfx.js';
import { scatter } from '../../kit.js';
import { smooth } from '../../util.js';
import { NORTH, hills, homes, inland, relief, sites } from './halic.js';
import { parts } from './kit.js';
import { GOODS, SIGNS } from './houses.js';
import { roofTop } from './kule.js';
import { nearest } from './nearest.js';
import { ground } from './yer.js';

export const EARTH = [0.60, 0.56, 0.46], PARK = [0.86, 0.90, 0.52];
const PI = Math.PI, V = new THREE.Vector3();
// [X, f] in the frame of the first metre of August to [x, z] of the world: for things that both months have to put in the same place
export const AUG = new THREE.Matrix4().makeBasis(new THREE.Vector3(0.0349, 0, -0.99939), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.99939, 0, 0.0349)).setPosition(-1304.65, 0, -1606.67);
export const world = ([X, f]) => [-1304.65 - 0.99939 * f + 0.0349 * X, -1606.67 - 0.0349 * f - 0.99939 * X];
/** Shore of the town: the point where the leap ends, the strait up to the hills, the bay in the west, the quay beside the road */
export const TOWN = [[-376, 697], [-352, 716], [-332, 760], [-322, 840], [-326, 930], [-345, 1060], [-400, 1230], [-540, 1460], [-640, 1800], [-820, 1800], [-835, 1480], [-850, 1250], [-856, 1060], [-846, 950], [-818, 872], [-792, 830], [-786, 757], [-745, 750], [-644, 767], [-565, 781], [-511, 789], [-484, 781], [-423, 733]].map(world);
export const GALATA = world([-742, 985]);
const height = (x, z, d) => 46 * smooth((d - 34) / 150) + 8 * smooth((d - 120) / 160);
/** Height of the ground there, flat below the pavements of August's last street and September's first one */
export function townHill(c, from, to) { const near = nearest(c, from, to), high = relief(TOWN, height, near, 70); return { near, high: (x, z) => { const [d, , , , hw] = near(x, z); return high(x, z) - 0.5 * (1 - smooth((d - hw - 15) / 6)); } }; }

const TOPS = { karakoy: [14, 22.2, 12.2], apartman: [12, 22.7, 11.4] }; // houses with a flat roof: width, height, depth
/** Roofs of tiles and water tanks on the flat houses from number n0 of the list on */
export function tops(c, n0 = 0) { const l = []; for (const h of c.houses.list.slice(n0)) { const t = TOPS[h.kind]; if (t) l.push([h.m.clone().multiply(new THREE.Matrix4().makeScale(t[0], 1, t[2]).setPosition(0, t[1], 0)), c.r.pick([0xffffff, 0xf0d8c8, 0xd8c0b0])]); } scatter(c, parts(c, (b) => roofTop(b, 1, Q.level ? 'glow' : 'plain')), l, false); }

/** Pieces of the outline of a sea that leave out bends of the road which lean below its level. f0: the edge where the cut begins, list: [from, to, x]: metres of the road, metres to its right (number or function) */
export const cut = (Fr, f0, list) => { const [X] = Fr.loc(list[0][0], 0); return [[X, f0], ...list.flatMap(([a, b, x]) => Array.from({ length: 12 }, (_, i) => { const s = a + (b - a) * i / 11; return Fr.loc(s, x(s)); })), [X + 0.01, f0]]; };
/** The first bend of September; o: metres of the road where that month starts */
export const marketBend = (c, Fr, f0, o) => { const out = (d) => (s) => c.hw(s) + d, mid = () => 0; return cut(Fr, f0, [[o + 114, o + 114.1, mid], [o + 114, o + 194, mid], [o + 194, o + 170, out(3.8)], [o + 160, o + 114, out(24)]]); };
/** The town behind the first row. T: townHill(). box: [x0, x1, z0, z1] of the world. ok(x, z, margin): whose ground it is. busy(x, z): no houses there. lawn(x, z): grass there. look: [x, z], fronts turn to it, but beside the road to the road.
   full(x, z): real houses there, painted ones elsewhere. Trees go on the list for planes(). */
export function town(c, T, box, { ok, busy = () => false, lawn = busy, look, full, trees, ends = [false, false] }) {
  const r = c.r, M = new THREE.Matrix4(), free = (x, z, a, b) => { const [d, , , s, hw] = T.near(x, z); return ok(x, z, 0) && !busy(x, z) && inland(TOWN, x, z) > a && d > hw + b && Math.hypot(x - GALATA[0], z - GALATA[1]) > 26; };
  ground(c, box, 9, (x, z) => (ok(x, z, 12) ? T.high(x, z) : null), 'walk', EARTH, ends); ground(c, box, 9, (x, z) => (ok(x, z, 12) && lawn(x, z) && inland(TOWN, x, z) > 1 ? T.high(x, z) + 0.15 : null), 'lawn', PARK, ends);
  const n0 = c.houses.list.length, far = []; for (const [x, y, z, ry] of sites(c, box, 18.5, (x, z) => (free(x, z, 13, 30) ? T.high(x, z) : null))) { const [d, , , q] = T.near(x, z), e = d < 62 ? V.setFromMatrixPosition(c.mat(q, 0)) : V.set(look[0], 0, look[1]), a = Math.atan2(e.x - x, e.z - z) + r.range(-0.12, 0.12); if (r() < 0.07) trees.push([M.makeRotationY(ry).setPosition(x, y - 0.2, z).clone(), r.range(9, 14), 0xc8d4b4]); else if (full(x, z)) c.houses.add(r.pick(['karakoy', 'cumba', 'apartman', 'cumba', 'karakoy']), M.makeRotationY(a).setPosition(x, y - 1.6, z), { seed: r(), xmas: false }); else far.push([x, y - 0.6, z, a]); }
  for (const h of c.houses.list.slice(n0)) c.b.at(h.m).box('stone', 0, -6, 0, house(h.kind).width, 6.3, 12.1, 0xa89c88); // what a house on a slope stands on
  tops(c, n0); homes(c, far, 0);
}
/** Row of houses with shop signs along the right side of the road, x metres from its edge */
export function front(c, sign, a, b, x, kinds, names = GOODS.map((g) => g[1])) {
  const r = c.r, n0 = c.houses.list.length; for (let s = a, i = a | 0; s < b; i++) { const kind = r.pick(kinds), w = house(kind).width + 0.5; if (s + w > b + 5) break; const m = c.mat(s + w / 2, c.hw(s) + x + r(), -0.1, -PI / 2), name = names[(i * 3) % names.length], shop = GOODS.find((g) => g[1] === name)?.[0] ?? 0; c.houses.add(kind, m, { seed: r(), xmas: false }); const h = c.houses.list.at(-1); h.b[3] += shop - h.b[3] % 16; for (const [u, v, l] of SIGNS[kind] || []) sign.put(name, c.b.at(h.m).local(u, v - 0.3, 6.36), l, 0.72); s += w; }
  for (const [h, e] of [[c.houses.list[n0], 1], [c.houses.list.at(-1), -1]]) { const K = house(h.kind); c.houses.add(h.kind, h.m.clone().multiply(new THREE.Matrix4().makeRotationY(e * PI / 2).setPosition(e * (K.width / 2 - 0.45), 0, 0)).scale(V.set(1, 1, 0.12)), { width: K.depth, seed: r(), xmas: false }); } // the open ends have a shallow front of their own, as in Ctx.street
}
/** The land across the bay, where October lives. built(x, z, m): somebody else has ground there, m metres inside its border. lit: share of windows with light */
export function across(c, built, lit) {
  const high = relief(NORTH, hills.north), box = [-2720, -1790, -590, 480]; ground(c, box, 18, (x, z) => (built(x, z, 24) ? null : high(x, z) - 0.3), 'walk', EARTH, [false, false]);
  homes(c, sites(c, box, 27, (x, z) => (inland(NORTH, x, z) < 14 || built(x, z, -9) ? null : high(x, z) - 0.8)), lit);
}
