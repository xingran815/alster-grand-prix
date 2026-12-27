// The mouth of the Golden Horn and the strait beside it: shores, hills, cheap houses for the distance, the low bridge of the anglers. The night leap flies over
// it, the marathon climbs along it. World coordinates throughout.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch, M as PAINT, buffers } from '../../gfx.js';
import { clamp, lerp, smooth } from '../../util.js';
import { piece } from './far.js';
import { stick } from './kit.js';

const PI = Math.PI;
export const SEA = -2.2;
// Shores as outlines [x, z]: the quarter of the tower, the old city with the great mosques, the bank across the strait
export const NORTH = [[-3100, -600], [-2700, -585], [-2400, -566], [-2230, -560], [-2050, -556], [-1930, -535], [-1860, -480], [-1830, -380], [-1820, -200], [-1835, 0], [-1800, 400], [-1750, 900], [-3100, 900]];
export const SOUTH = [[-3100, -700], [-2600, -728], [-2300, -745], [-2172, -742], [-2130, -765], [-2060, -800], [-1985, -842], [-1900, -852], [-1822, -845], [-1800, -880], [-1795, -960], [-1812, -1150], [-1850, -1500], [-1900, -2200], [-3100, -2200]];
export const EAST = [[-1560, 900], [-1545, 300], [-1530, -200], [-1545, -600], [-1538, -860], [-1530, -960], [-1515, -1150], [-1470, -1500], [-1440, -2200], [-300, -2200], [-300, 900]];
/** Metres from the shore of an outline, positive on land */
export function inland(pts, x, z) {
  let d = 1e9, on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[j], [bx, bz] = pts[i], ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t)); if ((az > z) !== (bz > z) && x < ux * (z - az) / uz + ax) on = !on; } return on ? d : -d;
}
/** The bed of the sea under the quays, so that land and water meet at the outline: y, metres from the shore */
const beach = (y, d) => (d < 0 ? Math.max(-7, d * 0.7 - 1) : y * smooth(d / 60) - 0.1);
export const hills = { north: (x, z) => 15 * smooth((z + 400) / 220), south: (x, z, d) => smooth((d - 14) / 190) * (30 + 14 * smooth((x + 2120) / 240) + 5 * Math.sin(x * 0.013) * Math.sin(z * 0.011)), east: (x, z, d) => smooth((d - 6) / 120) * (34 + 8 * Math.sin(x * 0.009 + z * 0.012)) };

/** Height of the ground on the land inside an outline. beside: nearest() for the road that crosses it; the ground is as high as the road there and turns into the hill over `wide` metres. out: metres the land goes on under the quay */
export const relief = (pts, hill, beside, wide = 40, out = 0) => (x, z) => { const d = inland(pts, x, z) + out, y = out && d < 0 ? -7 : beach(hill(x, z, d), d); if (!beside) return y; const [D, , Y, , hw] = beside(x, z), f = D - hw, u = f < 1 ? Y - 0.6 : Y - 0.12; return d < 0 ? Math.min(y, u) : lerp(u, y, smooth((f - 9) / wide)); };

/** Quay wall along a piece of an outline, points i to j. gap(x, z): no wall there, a road goes through */
export function quays(c, pts, i, j, rail, gap = () => false) {
  for (; i < j; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), b = c.b.at(new THREE.Matrix4().makeRotationY(-Math.atan2(bz - az, bx - ax)).setPosition((ax + bx) / 2, 0, (az + bz) / 2)), no = (x) => gap(ax + (bx - ax) * (x / l + 0.5), az + (bz - az) * (x / l + 0.5));
    for (let x = -l / 2, x0 = x; x < l / 2; x0 = x) { while (x < l / 2 && !no(x)) x += 1; const e = Math.min(x, l / 2); if (e > x0) b.box('stone', (x0 + e) / 2, -7, 0, e - x0 + 1, 7.1, 1.6, 0xb0a898).box('stone', (x0 + e) / 2, 0.1, 0, e - x0 + 1, 0.2, 1.9, 0xd0c8b8); while (x < l / 2 && no(x)) x += 1; }
    if (rail) for (let x = -l / 2 + 6; x < l / 2; x += 12) { if (no(x)) continue; b.cyl('plain', x, 0.3, 0, 0.1, 0.07, 5, 0x24332f, 6).ball('glow', x, 5.4, 0, 0.24, 0xffdca0, 1.6, 1, 8).light(x, 5.4, 0, 4.2, 0xffc070, 0.9); } }
}
const WALLS = [0xe8dcc4, 0xd8c4a0, 0xf0e8d8, 0xc89a78, 0xd8b088, 0xb8a890, 0xc8705a, 0xe0d0b0];
/** Houses for the distance: walls, a tiled roof, windows. spots: [x, y, z, turn]. lit: share with light in it, 0 by day; round: windows on all four sides */
export function homes(c, spots, lit, round) {
  const r = c.r, B = new Batch(), M = new THREE.Matrix4(); for (const [x, y, z, ry] of spots) { const w = r.range(8, 14), d = r.range(8, 11), h = r.range(7, 17), b = B.at(M.makeRotationY(ry).setPosition(x, y, z)), k = lit ? 0.7 : 1; b.box('plain', 0, -5, 0, w, h + 5, d, r.pick(WALLS), 0, k); if (r() < 0.8) b.geom('plain', HIP, b.local(0, h, 0, 0, 0, 0, w + 0.8, r.range(2, 3), d + 0.8), r.pick([0xb0603c, 0x9c5234, 0xc07048]), k); else b.box('plain', 0, h, 0, w * 0.4, 2, d * 0.4, 0xa09a90, 0, k);
    for (let f = 1.4; f < h - 2; f += 3.2) for (const s of [-1, 1]) if (lit) { for (let q = -w / 2 + 1.6; q < w / 2 - 1; q += 2.6) if (r() < lit) b.geom('glow', PANE, b.local(q, f, s * (d / 2 + 0.05), 0, s < 0 ? PI : 0, 0, 1.1, 1.6, 1), r() < 0.75 ? 0xffb060 : 0xffe0b8, 0.75); if (round) for (let q = -d / 2 + 1.4; q < d / 2 - 1; q += 2.6) if (r() < lit) b.geom('glow', PANE, b.local(s * (w / 2 + 0.05), f, q, 0, s * PI / 2, 0, 1.1, 1.6, 1), r() < 0.75 ? 0xffb060 : 0xffe0b8, 0.75); } else for (const e of [-1, 0, 1]) b.geom('plain', PANE, b.local(e * w * 0.3, f, s * (d / 2 + 0.05), 0, s < 0 ? PI : 0, 0, w * 0.17, 1.6, 1), 0x4a5058); }
  if (B.b.glow) { const G = B.b.glow, cut = (l) => l.a.slice(0, l.length), m = new THREE.Mesh(buffers({ position: cut(G.p), color: cut(G.c) }), PAINT.glow); m.name = 'afar'; c.g.add(m); } piece(c, B);
}
// Roof with four slopes over a square of 1, 1 high
export const HIP = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(PI / 4).translate(0, 0.5, 0).toNonIndexed();
const PANE = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).toNonIndexed();
/** Spots for homes on a grid with a little disorder; ok(x, z) gives the height or null */
export function sites(c, [x0, x1, z0, z1], st, ok, turn = 0) { const l = []; for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) { const X = x + c.r.range(-0.28, 0.28) * st, Z = z + c.r.range(-0.28, 0.28) * st, y = ok(X, Z); if (y !== null) l.push([X, y, Z, turn + c.r.range(-0.25, 0.25) + (c.r() < 0.5 ? 0 : PI / 2)]); } return l; }

/** People with fishing rods along the edge of a low bridge or quay; +z of the matrix looks at the water */
export function angler(c, m, coats, hats) { c.crowd.add(m, c.r.pick(coats), c.r.pick(hats), 0, -1, { calm: 'idle', loud: 'wave' }); const b = c.b.at(m), a = c.r.range(-0.3, 0.3); stick(b, 'plain', [0.25, 1, 0.3], [0.4 + a, 4, 3.4], 0.03, 0x2a2420, 0.012, 4); stick(b, 'plain', [0.4 + a, 4, 3.4], [0.4 + a, -2, 5], 0.008, 0xe0e8e8, 0.008, 3); if (c.r() < 0.6) b.cyl('gloss', -0.5, 0, 0.1, 0.16, 0.2, 0.3, c.r.pick([0x2a6ab0, 0xf0f0ea, 0xc83a2a]), 10); }
