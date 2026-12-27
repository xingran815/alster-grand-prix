// Bronze and stone figures for the monuments of Berlin: bodies drawn as rings along a line. Front is +z, feet on y = 0.
import { TAU, lerp } from '../../util.js';

const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((q) => q / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A smooth body through rings [x, y, z, a, b]: a is the half width along `side`, b the half width across it. */
export function limb(g, R, n = 8, side = [1, 0, 0]) {
  if (g.lod) n = Math.max(4, n >> 1); const V = R.map((q, i) => { const p = R[Math.max(0, i - 1)], e = R[Math.min(R.length - 1, i + 1)], t = nrm([e[0] - p[0], e[1] - p[1], e[2] - p[2]]), b = nrm(X(t, side)), a = nrm(X(b, t)); return Array.from({ length: n + 1 }, (_, k) => { const f = (k / n) * TAU, c = Math.cos(f), s = Math.sin(f), N = nrm([0, 1, 2].map((d) => a[d] * c / q[3] + b[d] * s / q[4])); return [g.v([0, 1, 2].map((d) => q[d] + a[d] * c * q[3] + b[d] * s * q[4]), N, k / n * 2, i * 0.4), N]; }); });
  for (let i = 0; i + 1 < V.length; i++) for (let k = 0; k < n; k++) { const [a, b, c, d] = [V[i][k], V[i][k + 1], V[i + 1][k + 1], V[i + 1][k]].map((q) => q[0]); g.I.push(a, b, c); g.I.push(a, c, d); }
  return g;
}
/** A horse in a trot, about 2.9 m to the ears. o.step: which foreleg is up, o.head: turn of the head to the side. */
export function horse(g, o = {}) {
  const e = o.step || 1, h = o.head || 0;
  limb(g, [[0, 1.78, -1.2, 0.04, 0.05], [0, 1.74, -1.1, 0.30, 0.34], [0, 1.72, -0.8, 0.43, 0.48], [0, 1.62, -0.35, 0.40, 0.43], [0, 1.62, 0.1, 0.41, 0.45], [0, 1.68, 0.55, 0.42, 0.50], [0, 1.78, 0.86, 0.33, 0.44], [0, 1.84, 1.04, 0.12, 0.18]], 12);
  limb(g, [[0, 1.72, 0.55, 0.30, 0.48], [0, 2.1, 0.86, 0.22, 0.38], [h * 0.3, 2.45, 1.04, 0.16, 0.28], [h * 0.6, 2.74, 1.1, 0.12, 0.2], [h * 0.7, 2.9, 1.06, 0.05, 0.08]], 10);
  limb(g, [[h * 0.6, 2.88, 1.0, 0.05, 0.06], [h * 0.8, 2.78, 1.2, 0.14, 0.2], [h * 1.2, 2.56, 1.42, 0.11, 0.15], [h * 1.6, 2.36, 1.6, 0.085, 0.11], [h * 1.7, 2.28, 1.66, 0.03, 0.05]], 8);
  limb(g, [[0, 1.98, 0.42, 0.04, 0.05], [0, 2.36, 0.68, 0.07, 0.2], [h * 0.4, 2.74, 0.86, 0.07, 0.2], [h * 0.6, 3.0, 1.02, 0.05, 0.1], [h * 0.7, 2.96, 1.2, 0.03, 0.04]], 6);
  for (const s of [-1, 1]) { limb(g, [[h * 0.65 + s * 0.09, 2.86, 1.06, 0.05, 0.05], [h * 0.65 + s * 0.12, 3.02, 1.08, 0.035, 0.04], [h * 0.65 + s * 0.12, 3.12, 1.1, 0.006, 0.006]], 5);
    const up = s === e, x = s * 0.24; limb(g, up ? [[x, 1.72, 0.7, 0.16, 0.24], [x, 1.42, 0.98, 0.12, 0.15], [x, 1.26, 1.3, 0.085, 0.1], [x, 0.98, 1.28, 0.055, 0.065], [x, 0.76, 1.16, 0.06, 0.07], [x, 0.62, 1.18, 0.09, 0.1]] : [[x, 1.7, 0.7, 0.16, 0.24], [x, 1.2, 0.74, 0.11, 0.14], [x, 0.82, 0.76, 0.08, 0.09], [x, 0.4, 0.72, 0.055, 0.065], [x, 0.14, 0.76, 0.065, 0.08], [x, 0, 0.82, 0.1, 0.12]], 7);
    const k = up ? -0.22 : 0.2, w = s * 0.25; limb(g, [[w, 1.76, -0.8, 0.2, 0.36], [w, 1.3, -0.72 + k * 0.4, 0.14, 0.24], [w, 0.92, -0.95 + k, 0.08, 0.12], [w, 0.5, -0.95 + k, 0.055, 0.07], [w, 0.16, -0.92 + k, 0.065, 0.08], [w, 0, -0.84 + k, 0.1, 0.12]], 7); }
  limb(g, [[0, 1.98, -1.05, 0.06, 0.07], [0, 2.06, -1.32, 0.09, 0.1], [0, 1.7, -1.55, 0.11, 0.13], [0, 1.2, -1.6, 0.09, 0.12], [0, 0.85, -1.52, 0.02, 0.03]], 6);
}
/** A standing figure in a long robe, 2 m tall. arms: [[elbow], [hand]] for the left (-x) and the right. */
export function robed(g, o = {}) {
  const A = o.arms || [[[-0.36, 1.18, 0.1], [-0.3, 0.98, 0.32]], [[0.36, 1.18, 0.1], [0.3, 1.02, 0.32]]], t = o.lean || 0;
  limb(g, [[0, 0, 0, 0.34, 0.3], [0.02, 0.3, 0.02, 0.27, 0.25], [0.03, 0.75, 0.03, 0.22, 0.2], [t * 0.3, 1.02, 0.02, 0.2, 0.17], [t * 0.5, 1.18, 0, 0.16, 0.13], [t * 0.7, 1.42, 0.03, 0.22, 0.16], [t, 1.6, 0, 0.19, 0.12], [t, 1.68, 0, 0.07, 0.07], [t, 1.74, 0.01, 0.06, 0.065], [t, 1.8, 0.02, 0.09, 0.1], [t, 1.9, 0.02, 0.105, 0.125], [t, 2.0, 0, 0.06, 0.08], [t, 2.03, -0.02, 0.01, 0.01]], g.lod ? 6 : 12);
  A.forEach(([a, b], i) => { const s = i ? 1 : -1; limb(g, [[t + s * 0.2, 1.54, 0, 0.08, 0.08], [...a, 0.06, 0.06], [...b, 0.042, 0.045], [b[0] * 1.05, b[1] + 0.03, b[2] + 0.07, 0.02, 0.03]], 6, [0, 0.3, 1]); });
  if (!g.lod) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, x = Math.sin(a), z = Math.cos(a); limb(g, [[x * 0.35, 0.01, z * 0.31, 0.035, 0.035], [x * 0.25 + 0.02, 0.5, z * 0.23 + 0.02, 0.03, 0.03], [x * 0.18, 1.05, z * 0.16, 0.01, 0.01]], 4); }
}
/** A wing of feathers in the plane x, y; it opens to +x, seen from both sides. */
export function wing(g, s, len = 1.6) { for (let row = 0; row < 3; row++) { const n = [11, 9, 7][row] >> (g.lod ? 1 : 0); for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lerp(1.35, -0.75, t), L = len * [1, 0.68, 0.4][row] * lerp(1, 0.6, t), x0 = s * (0.1 + 0.28 * t), y0 = 1.62 - t * 0.35, dx = Math.cos(a) * s, dy = Math.sin(a), z = -0.16 - row * -0.035 - t * 0.02, w = 0.085, p = [[x0 - dy * w * s, y0 + dx * w * s], [x0 + dy * w * s, y0 - dx * w * s], [x0 + dx * L * 0.85 + dy * w * s, y0 + dy * L * 0.85 - dx * w * s], [x0 + dx * L, y0 + dy * L], [x0 + dx * L * 0.85 - dy * w * s, y0 + dy * L * 0.85 + dx * w * s]].map(([x, y]) => [x, y, z - Math.abs(x) * 0.22]); g.poly(p); g.poly(p.slice().reverse().map((q) => [q[0], q[1], q[2] - 0.02])); } } }
