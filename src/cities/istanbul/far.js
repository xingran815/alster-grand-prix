// The other shore: hills with hundreds of small houses between trees, seen across the strait, by day or with lit windows.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch, Q, buffers, points } from '../../gfx.js';
import * as TX from '../../textures.js';
import { rng, smooth } from '../../util.js';
import { pour } from './kit.js';

const PI = Math.PI, ONE = new Set(['plain', 'gloss', 'metal', 'stone', 'lawn', 'walk', 'snow', 'moss', 'glow', 'glass']); // paints that show on one side only
const V = new THREE.Vector3(), C = new THREE.Color(), FEW = 9e4; // numbers in a list of 10000 triangles
/** Pane of glass, 1 by 1, standing on its lower edge */
export const PANE = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).toNonIndexed();
// Where the camera can be while this stretch, or the place in it that is being built (c.on, see yer.js), is in view: boxes along the road, [x, z, half width, lowest, highest]. With a mirror (not on a weak device) also below the water.
function eyes(c) {
  const T = c.T, L = []; let low = -2.2, top = -1e9; for (let s = Math.max(0, c.s0 - 410); s < Math.min(T.len, c.s0 + c.len + 160); s += 10) { const m = s - c.s0, p = T.p[s]; if (c.on && ![-10, 0, 10].some((d) => c.on(m + d))) continue; L.push([p[0], p[2], T.hw[s] + 13, p[1] - 5, p[1] + 14]); low = Math.min(low, p[1]); top = Math.max(top, p[1] + 14); }
  if (Q.level) for (const e of L) e[3] = 2 * low - top; return L;
}
/** Leaves out the faces of o, the list of one paint, that turn their back on every place the camera can be. */
function front(c, paint, o) {
  if (!ONE.has(paint)) return;
  const P = o.p.a, N = o.n.a, C = o.c.a, U = o.t.a, uv = o.t.length > 0, E = c.eyes ??= eyes(c); let w = 0, last = 0; const seen = (x, y, z, nx, ny, nz, k) => { const e = E[k]; return nx * (e[0] - x) + nz * (e[1] - z) + (Math.abs(nx) + Math.abs(nz)) * e[2] + ny * ((ny > 0 ? e[4] : e[3]) - y) > 0; };
  for (let t = 0; t < o.p.length; t += 9) {
    const x = P[t], y = P[t + 1], z = P[t + 2], ax = P[t + 3] - x, ay = P[t + 4] - y, az = P[t + 5] - z, bx = P[t + 6] - x, by = P[t + 7] - y, bz = P[t + 8] - z, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (!seen(x, y, z, nx, ny, nz, last)) { let k = 0; while (k < E.length && !seen(x, y, z, nx, ny, nz, k)) k++; if (k === E.length) continue; last = k; }
    if (w !== t) { P.copyWithin(w, t, t + 9); N.copyWithin(w, t, t + 9); C.copyWithin(w, t, t + 9); if (uv) U.copyWithin(w / 3 * 2, t / 3 * 2, t / 3 * 2 + 6); } w += 9;
  }
  o.p.length = o.n.length = o.c.length = w; if (uv) o.t.length = w / 3 * 2;
}
// One paint of a batch as one mesh in g. Drawn at a hundredth of its size around the middle of a square of the batch, so that it stays in one piece.
function mesh(g, k, o) {
  if (!o.p.length) return; const P = o.p.a, x = P[0], z = P[2]; let me; if (PANES[k]) { const cut = (l) => l.a.slice(0, l.length); g.add(me = new THREE.Mesh(buffers({ position: cut(o.p), normal: cut(o.n), color: cut(o.c), uv: cut(o.t) }), PANES[k])); }
  else { for (let i = 0; i < o.p.length; i += 3) { P[i] = (P[i] - x) / 100 + 75; P[i + 1] /= 100; P[i + 2] = (P[i + 2] - z) / 100 + 75; } const D = new Batch(); D.b[k] = o; D.build(g, false); me = g.children.at(-1); me.position.set(x - 7500, 0, z - 7500); me.scale.setScalar(100); }
  me.name = 'afar'; me.userData.cell = false; return me;
}
/** The batch in which small things of the stretch, or of the group that is being filled, wait for each other to become one, see together(). */
export function small(c) { const L = c.small ??= []; let q = L.find((e) => e.g.parent === c.g); if (!q) L.push(q = { g: new THREE.Group(), B: new Batch() }), c.g.add(q.g); return q.B; }
// Everything in B as one thing for each paint: what stands far away is in view all at once, and squares would cost a call each. What is not large, and the lamps, waits in small().
export function piece(c, B) {
  for (const k in B.b) { const o = B.b[k]; front(c, k, o); if (o.p.length > FEW) mesh(c.g, k, o); else if (o.p.length) pour(o, small(c).buf(k)); } if (B.pts.p.length) pour(B.pts, small(c).pts);
}
/** Builds what still waits in c.small. */
export function together(c) { for (const { g, B } of c.small ?? []) { for (const k in B.b) mesh(g, k, B.b[k]); if (g.parent === c.g) pour(B.pts, c.b.pts); else if (B.pts.p.length) g.add(points(B.pts.p, B.pts.c, B.pts.a)); } c.small = null; }
/** What fn adds to the stretch goes to the group g. */
export function within(c, g, fn) { const n = c.g.children.length, all = c.small ?? []; c.small = []; fn(); for (const o of c.g.children.slice(n)) g.add(o); c.small.push(...all); }
// Walls with rows of windows as one picture, sixteen windows wide and eight floors high, for a weak device: { name of the paint: material }. The two lowest floors are blank, they stand in the slope.
const PANES = {};
function panes(lit) {
  const name = 'panes' + lit; if (PANES[name]) return name; const g = TX.pen(512, 256), r = rng(9); g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 16; i++) for (let k = 0; k < 6; k++) { g.fillStyle = lit ? (r() < 0.75 ? '#dc9b53' : '#dcc4a2') : '#62687a'; if (!lit || r() < lit) g.fillRect(i * 32 + 8, k * 32 + 7, 16, 16); }
  const map = TX.canvasTexture(g.canvas); map.wrapS = THREE.RepeatWrapping; ONE.add(name); PANES[name] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, ...(lit ? { emissive: 0xffffff, emissiveMap: map } : { map }) }); return name;
}
/** Four walls and a flat top, foot metres deep in the ground, at the place of b. rows: windows on the front and back, windows on the sides, floors; lit: share with light in it, 0 by day; k: brightness */
export function walls(b, w, h, d, foot, [nz, nx, floors], col, k, lit, turn) {
  const o = b.buf(panes(lit)), N = new THREE.Vector3(); C.set(col).multiplyScalar(k); const face = (q, uv, n) => { N.set(...n).transformDirection(b.m); for (const i of [0, 1, 2, 0, 2, 3]) { V.set(...q[i]).applyMatrix4(b.m); o.p.push(V.x, V.y, V.z); o.n.push(N.x, N.y, N.z); o.c.push(C.r, C.g, C.b); o.t.push(uv[i][0] / 16, uv[i][1] / 8); } };
  [[1, 0, w, d, nz], [0, 1, d, w, nx], [-1, 0, w, d, nz], [0, -1, d, w, nx]].forEach(([q, s, W, D, n], i) => { const u = turn + i * 5 + (n ? -0.2 : 0), e = u + (n && n + 0.4), y0 = 2 - foot / h * floors, P = (x, y) => [q * x + s * D / 2, y, q * D / 2 - s * x]; face([P(-W / 2, -foot), P(W / 2, -foot), P(W / 2, h), P(-W / 2, h)], [[u, y0], [e, y0], [e, 2 + floors], [u, 2 + floors]], [s, 0, q]); });
  face([[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2]], [[0, 0], [0, 0], [0, 0], [0, 0]], [0, 1, 0]);
}
// Crown of a tree or a bush for the distance, r across and r * sy high
const LUMP = new THREE.IcosahedronGeometry(1, 0); LUMP.setAttribute('normal', LUMP.attributes.position);
export const bush = (b, x, y, z, r, col, k, sy) => (Q.level ? b.ball('plain', x, y, z, r, col, k, sy, 6) : b.geom('plain', LUMP, b.local(x, y, z, 0, r * 9, 0, r * 1.06, r * sy * 1.06, r * 1.06), col, k));
/** The same for one paint of the stretch itself, for light things that lie in many squares. n: if it is large, cut into so many pieces along the road, which are hidden like squares while they are far away */
export function whole(c, paint, n = 1) {
  const o = c.b.b[paint]; if (!o) return; delete c.b.b[paint]; if (n === 1 || o.p.length <= FEW) { const B = new Batch(); B.b[paint] = o; return piece(c, B); }
  const way = Array.from({ length: Math.ceil(c.len / 10) }, (_, i) => c.T.p[c.s0 + i * 10]), cuts = Array.from({ length: n }, () => new Batch()), P = o.p.a;
  for (let t = 0; t < o.p.length; t += 9) { let k = 0, near = 1e12; way.forEach((q, i) => { const d = (q[0] - P[t]) ** 2 + (q[2] - P[t + 2]) ** 2; if (d < near) { near = d; k = i; } }); const to = cuts[Math.floor(k * n / way.length)].buf(paint); for (const l in o) { const w = l === 't' ? 2 : 3, e = t / 3 * w; for (let i = e; i < e + w * 3; i++) to[l].push(o[l].a[i]); } }
  for (const { b } of cuts) { const q = b[paint], me = q && (front(c, paint, q), mesh(c.g, paint, q)); if (!me) continue; me.userData.cell = true; me.boundingSphere = me.geometry.boundingSphere; me.updateMatrix(); me.geometry.boundingSphere = me.boundingSphere.clone().applyMatrix4(me.matrix); } // the world looks at the ball of the shape to know how far away it is
}
// pts: [X, F, height] along the water in the frame M (X right, F ahead); the hills rise away from the side on which the viewer stands, `side` -1 or 1.
// o: n houses, lit share of windows with light, deep metres up to the ridge, tint of the slope, wood [colours]
export function shore(c, M, pts, side, o = {}) {
  const r = c.r, B = new Batch(), D = o.deep || 150, L = [0], at = (u) => { let i = 0; while (i < pts.length - 2 && L[i + 1] < u) i++; const a = pts[i], b = pts[i + 1], t = (u - L[i]) / (L[i + 1] - L[i]), l = L[i + 1] - L[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] + (b[2] - a[2]) * smooth(t)), (b[1] - a[1]) / l * side, -(b[0] - a[0]) / l * side]; }; for (let i = 1; i < pts.length; i++) L[i] = L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const wave = (u, d) => 0.72 + 0.2 * Math.sin(u * 0.021 + d * 0.01) + 0.14 * Math.sin(u * 0.053 + 1.3) + 0.06 * Math.sin(u * 0.13), high = (u, d) => { const h = at(u)[2]; return -2.6 + Math.min(1, d / 6) * 3.2 + h * wave(u, d) * smooth(d / D) * (1 - 0.25 * smooth((d - D) / 60)); }, P = (u, d) => { const q = at(u); return [q[0] + q[3] * d, high(u, d), -(q[1] + q[4] * d)]; };
  const buf = B.at(M).buf('plain'), lit = (o.lit ?? 0) > 0, step = 16, ds = [0, 6, 24, 50, 80, 115, D, D + 70], all = L.at(-1), v = (p) => { const e = M.elements; return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; };
  for (let u = 0; u < all; u += step) for (let k = 0; k + 1 < ds.length; k++) { const q = [P(u, ds[k]), P(Math.min(all, u + step), ds[k]), P(Math.min(all, u + step), ds[k + 1]), P(u, ds[k + 1])].map(v), n = [0, 0, 0], a = q[0], b = q[1], e = q[3]; n[0] = (b[1] - a[1]) * (e[2] - a[2]) - (b[2] - a[2]) * (e[1] - a[1]); n[1] = (b[2] - a[2]) * (e[0] - a[0]) - (b[0] - a[0]) * (e[2] - a[2]); n[2] = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]); const l = Math.hypot(...n) * Math.sign(n[1] || 1), t = o.tint || [0.20, 0.27, 0.11], j = 0.75 + 0.5 * r(), stone = k === 0; for (const i of n[1] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { buf.p.push(...q[i]); buf.n.push(n[0] / l, n[1] / l, n[2] / l); buf.c.push(...(stone ? [0.5, 0.47, 0.42] : t.map((x) => x * j))); buf.t.push(0, 0); } }
  const WALLS = [0xe8dcc4, 0xd8c4a0, 0xf0e8d8, 0xc89a78, 0xd8b088, 0xb8a890, 0xc8705a, 0xe0d0b0], n = Math.round(o.n || 300); for (let i = 0; i < n; i++) { const u = 8 + r() * (all - 16), d = i % 5 ? 14 + r() ** 1.2 * (D - 20) : 9 + r() * 4, p = P(u, d), q = at(u), w = r.range(7, 14), h = r.range(6, 13), ry = Math.atan2(q[3], -q[4]) + PI + r.range(-0.12, 0.12), b = B.at(M), m = b.local(p[0], p[1] - 2, p[2], 0, ry, 0).clone(); b.at(m); b.box('plain', 0, 0, 0, w, h + 2, 9, r.pick(WALLS), 0, o.k || 1); if (r() < 0.75) b.roof('plain', 0, h + 2, 0, 10, 2.6, w + 0.6, 0xa85a3a, PI / 2); if (lit) { for (let k = r() < o.lit ? r.int(1, 3) : 0; k > 0; k--) b.light(r.range(-w / 2 + 1, w / 2 - 1), r.range(3, h + 1), 5, 2.6, r() < 0.8 ? 0xffb868 : 0xffe8c8, 0.75); } else for (const y of [4, 7.2, 10.4]) if (y < h) b.geom('plain', PANE, b.local(0, y, 4.545, 0, 0, 0, w * 0.8, 1.5, 1), 0x6a6c70, 0.8); }
  for (let i = 0; i < n * 0.8; i++) { const u = r() * all, d = 8 + r() * D, p = P(u, d), q = r.range(3, 6.5); bush(B.at(M), p[0], p[1] + q * 0.5, p[2], q, r.pick(o.wood || [0x3a5a28, 0x466a30, 0x2f4c24]), o.k || 1, 0.9); }
  if (lit) for (let u = 4; u < all; u += 13) { const p = P(u, 5); B.at(M).light(p[0], 3.4, p[2], 3.4, 0xffc070, 0.8); }
  piece(c, B);
}
