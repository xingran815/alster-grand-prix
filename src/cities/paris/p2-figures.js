// Figures and ornaments that the late months of Paris share. Bodies come from Berlin's sculptor; feet on y = 0, front +z.
import { limb, robed, wing, horse } from '../berlin/figures.js';
import { TAU } from '../../util.js';

const orn = (x, y, w, h) => [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048], row = (i) => orn(0, i * 128 + 1.5, 2048, 125);
/** Pieces of the relief atlas. */
export const O = { egg: row(0), scroll: row(1), festoon: row(2), guill: row(3), corbel: row(4), laurel: row(5), cartouche: orn(1, 1281, 510, 510), shell: orn(514, 1282, 508, 508), arab: orn(1026, 1282, 508, 508), swag: orn(1537, 1281, 510, 510), corinth: orn(1, 1793, 254, 254), key: orn(513, 1793, 254, 254), rose: orn(1026, 1794, 252, 252) };
/** Runs fn k times as big, at a place of its own. */
export function big(g, k, x, y, z, ry, fn) { const own = Object.hasOwn(g, 'v'), v = g.v; g.v = (p, n, u, w) => v.call(g, p.map((q) => q * k), n, u, w); g.at(x, y, z, ry, () => fn(g)); if (own) g.v = v; else delete g.v; }
/** A strong man, 2 m tall. arms: [[elbow], [hand]] left and right; step: how far the feet stand apart; tool: [from, to, width] */
export function man(g, o = {}) {
  const s = o.step ?? 0.22, t = o.lean || 0, A = o.arms || [[[-0.42, 1.2, 0.12], [-0.3, 1.0, 0.4]], [[0.42, 1.2, 0.12], [0.3, 1.1, 0.4]]];
  for (const e of [-1, 1]) limb(g, [[e * s, 0, e * (o.stride || 0) + 0.12, 0.06, 0.05], [e * s, 0.06, e * (o.stride || 0) + 0.02, 0.075, 0.1], [e * s * 0.9, 0.3, e * (o.stride || 0) * 0.8, 0.08, 0.09], [e * s * 0.8, 0.55, e * (o.stride || 0) * 0.6 + 0.04, 0.09, 0.1], [e * 0.13, 0.8, e * (o.stride || 0) * 0.3 + 0.02, 0.125, 0.14], [e * 0.09, 1.02, 0, 0.12, 0.14]], 7);
  limb(g, [[0, 0.86, 0, 0.12, 0.12], [0, 0.98, 0, 0.21, 0.16], [t * 0.4, 1.14, 0.01, 0.18, 0.13], [t * 0.7, 1.38, 0.04, 0.245, 0.17], [t, 1.56, 0.01, 0.23, 0.13], [t, 1.64, 0, 0.09, 0.08], [t, 1.72, 0.01, 0.07, 0.075], [t, 1.8, 0.03, 0.1, 0.11], [t, 1.92, 0.03, 0.11, 0.13], [t, 2.02, 0, 0.05, 0.07], [t, 2.05, 0, 0.01, 0.01]], 10);
  A.forEach(([a, b], i) => { const e = i ? 1 : -1; limb(g, [[t + e * 0.22, 1.52, 0, 0.1, 0.1], [t * 0.5 + (a[0] + e * 0.22) / 2, (a[1] + 1.5) / 2, a[2] / 2, 0.085, 0.085], [...a, 0.065, 0.065], [...b, 0.045, 0.05], [b[0], b[1] + 0.04, b[2] + 0.06, 0.03, 0.03]], 6, [0, 0.3, 1]); }); if (o.tool) g.bar(...o.tool);
  if (o.cloth && !g.lod) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.sin(a), z = Math.cos(a); limb(g, [[x * 0.19, 1.04, z * 0.15, 0.02, 0.02], [x * 0.24, 0.8, z * 0.2, 0.05, 0.05], [x * 0.27, 0.56, z * 0.24, 0.02, 0.02]], 4); }
}
export { limb, robed, wing, horse };
