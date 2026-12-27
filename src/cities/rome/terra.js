// The lie of the land for a stretch: a map with straight axes, ground on it, walls and banks along lines, rows of houses.
// X is metres right of the first metres of the stretch, f metres along them; s and x count along the road, as everywhere.
import * as THREE from '../../../vendor/three.module.min.js';
import { clamp } from '../../util.js';
import { borders, ground } from './land.js';
import { SIGNS } from './houses.js';

const V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Color();
// Even points about `step` metres apart on a smooth line through the given ones: [X, f] or more numbers, all of them run smoothly
export function curve(pts, step = 5) {
  const out = [], n = pts.length, at = (i) => pts[clamp(i, 0, n - 1)]; for (let i = 0; i + 1 < n; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let k = 0; k < m; k++) { const t = k / m; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } out.push(pts[n - 1].slice()); return out;
}
// Is [X, f] inside the polygon?
export const inside = (p, X, f) => { let q = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > f !== p[j][1] > f && X < (p[j][0] - p[i][0]) * (f - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) q = !q; return q; };

export class Plan {
  constructor(c) {
    this.c = c; this.F = c.mat(0, 0, 0, 0, true).clone(); this.inv = this.F.clone().invert(); this.edge = borders(c); const L = c.len;
    this.way = []; for (let s = this.edge.first ? -80 : 0; s <= L; s += 3) { const e = c.mat(s, 0).elements, [X, f] = this.where(s, 0), q = this.where(s + 1, 0), h = Math.atan2(q[0] - X, q[1] - f); this.way.push({ s, X, f, y: e[13], hw: c.hw(s), sn: Math.sin(h), cs: Math.cos(h) }); }
  }
  at(X, f, y = 0, ry = 0) { return this.F.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(X, y, -f)); }
  on(...a) { return this.c.b.at(this.at(...a)); }
  where(s, x) { const e = this.c.mat(s, x).elements; V.set(e[12], e[13], e[14]).applyMatrix4(this.inv); return [V.x, -V.z]; }
  // The nearest spot of the road: { s, x: metres right of its middle, y: its height, hw: half its width }
  near(X, f) { let k, d = 1e12; for (const q of this.way) { const e = (q.X - X) ** 2 + (q.f - f) ** 2; if (e < d) { d = e; k = q; } } const dx = X - k.X, df = f - k.f; return { s: k.s + dx * k.sn + df * k.cs, x: dx * k.cs - df * k.sn, y: k.y, hw: k.hw, d: Math.sqrt(d) }; }
  /** Metres that a spot lies beyond the border to a neighbour; below 0: it is ours. */
  over(X, f) { V.set(X, 0, -f).applyMatrix4(this.F); return this.edge.over(V.x, V.z); }
  /** Ground up to the haze. H(X, f, q): height, tint(X, f, q, y): colour, q: the nearest spot of the road */
  ground(H, tint, o) { const got = new Map(), y = (x, z) => { const k = `${x.toFixed(1)},${z.toFixed(1)}`; let e = got.get(k); if (!e) { V.set(x, 0, z).applyMatrix4(this.inv); const X = V.x, f = -V.z, q = this.near(X, f), h = H(X, f, q); got.set(k, e = [h, X, f, q]); } return e; }; return ground(this.c, this.edge, { H: (x, z) => y(x, z)[0], tint: (x, z) => { const [h, X, f, q] = y(x, z); return tint(X, f, q, h); }, ...o }); }
  /** Level ground inside a polygon of [X, f], in a paint of the batch. */
  flat(paint, poly, y, col, k = 1) { const o = this.c.b.buf(paint), pts = poly.map(([X, f]) => new THREE.Vector2(X, f)); C.set(col).multiplyScalar(k); for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) { const [a, b, c] = t.map((i) => pts[i]), up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0; for (const q of up ? [a, b, c] : [a, c, b]) { V.set(q.x, y, -q.y).applyMatrix4(this.F); o.p.push(V.x, V.y, V.z); o.n.push(0, 1, 0); o.c.push(C.r, C.g, C.b); o.t.push(0, 0); } } }
  /** Profile drawn along a line. rows: list of [[X, f, y], ...], one list for each step along it, each from left to right: what goes up looks to the left, what goes down to the right. */
  sheet(paint, rows, col, k = 1) { const o = this.c.b.buf(paint); C.set(col).multiplyScalar(k); const R = rows.map((r) => r.map(([X, f, y]) => new THREE.Vector3(X, y, -f).applyMatrix4(this.F))); for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < R[i].length; j++) { const a = R[i][j], b = R[i][j + 1], c = R[i + 1][j + 1], d = R[i + 1][j]; A.subVectors(c, a); B.subVectors(d, b); A.cross(B); if (A.lengthSq() < 1e-8) continue; A.normalize(); for (const q of [a, b, c, a, c, d]) { o.p.push(q.x, q.y, q.z); o.n.push(A.x, A.y, A.z); o.c.push(C.r, C.g, C.b); o.t.push(0, 0); } } }
  /** The same along the road from a to b. fn(s, hw, y, g): profile [[x, height], ...] from left to right, heights above the sea; y: height of the road, g(x): of the ground beside it, which leans with the road */
  band(paint, a, b, fn, col, k = 1, step = 4) { const rows = []; for (let s = a; ; s = Math.min(b, s + step)) { const e = this.c.mat(s, 0).elements, y = e[13], g = (x) => this.c.mat(s, x).elements[13]; rows.push(fn(s, this.c.hw(s), y, g).map(([x, h]) => [...this.where(s, x), h])); if (s >= b) break; } this.sheet(paint, rows, col, k); }
  // Row of houses from one spot to another, the fronts to the left of the way. y: height of the ground, a number or y(X, f)
  row(X0, f0, X1, f1, kinds, y = 0, gap = 0.12) {
    const { c } = this, r = c.r, dx = X1 - X0, df = f1 - f0, l = Math.hypot(dx, df), ry = Math.atan2(-df / l, -dx / l); let d = 0, last = ''; while (d < l - 5) { let k; do k = r.pick(kinds); while (k === last && k === 'palazzo'); last = k; const w = WIDE[k] * r.range(0.94, 1.08), X = X0 + dx * (d + w / 2) / l, f = f0 + df * (d + w / 2) / l; if (this.over(X, f) < -8 && this.near(X, f).d > this.near(X, f).hw + 9) c.houses.add(k, this.at(X, f, (y.call ? y(X, f) : y) - 0.25, ry), { width: w, seed: r(), xmas: false }); d += w + (r() < gap ? r.range(3, 6) : 0); }
  }
  // Shop windows and signs for the houses of the stretch. sign: boards() of kit.js; high: houses above this height stand on a hill and have none
  shops(sign, high = 6) { let i = 0; for (const h of this.c.houses.list) { const [shop, name] = GOODS[i++ % GOODS.length]; h.b[3] += shop - h.b[3] % 16; if (h.p.y < high && Math.hypot(...h.m.elements.slice(8, 11)) > 0.5) for (const [x, y, w] of SIGNS[h.kind] || []) sign.put(name, h.m.clone().multiply(new THREE.Matrix4().setPosition(x, y, 6.36)), w, 0.62); } }
}
const WIDE = { palazzo: 15, casa: 9 }, GOODS = [[1, 'CAFFÈ'], [0, 'FORNO'], [5, 'TRATTORIA'], [2, 'LIBRERIA'], [4, 'FIORAIO'], [0, 'PIZZA AL TAGLIO'], [5, 'OSTERIA'], [1, 'GELATERIA'], [6, 'ALIMENTARI'], [6, 'FARMACIA']];
export const TOWN = ['palazzo', 'casa', 'casa', 'palazzo', 'casa'];
