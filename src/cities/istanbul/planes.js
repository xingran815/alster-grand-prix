// Old plane trees: a trunk like camouflage, cream, olive and brown where the bark has come off, thick limbs and a wide, airy crown. They stand along the
// avenues and on the squares by the water in several stretches.
import * as THREE from '../../../vendor/three.module.min.js';
import { buffers } from '../../gfx.js';
import { scatter, thin } from '../../kit.js';
import { crown } from '../../props.js';
import { rng, lerp, clamp, TAU } from '../../util.js';
import { parts } from './kit.js';

const BARK = [0x7a6c50, 0x8f8462, 0xa09670, 0xb6ab84, 0xcac09a, 0xddd4b4].map((c) => new THREE.Color(c)), V = new THREE.Vector3(), H = 16;
// Tube through points [x, y, z, radius] with bark that peels: every corner takes the tone of the patch it lies in, so that the edges run into each other
function limb(pts, r, seg, fine) {
  const p = [], col = [], nor = [], q = [], o = r() * 50, tone = (a, y) => { const v = Math.sin(a * 2 + y * 1.1 + o) + Math.sin(a * 3 - y * 2.3 + o * 2) + 0.7 * Math.sin(a * 5 + y * 3.7); return BARK[clamp(Math.floor((v + 2.4) * 1.25 + r() * 0.7), 0, 5)]; }; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < fine; k++) q.push(pts[i].map((v, j) => lerp(v, pts[i + 1][j], k / fine))); q.push(pts.at(-1));
  const G = q.map(([x, y, z, R]) => Array.from({ length: seg + 1 }, (_, i) => { const a = (i % seg) / seg * TAU, k = R * (1 + 0.07 * Math.sin(a * 3 + y) + 0.05 * Math.sin(a * 5 - y * 1.7)), t = tone(a, y); return [x + Math.cos(a) * k, y, z + Math.sin(a) * k, Math.cos(a), Math.sin(a), t]; }));
  for (let j = 0; j + 1 < q.length; j++) for (let i = 0; i < seg; i++) for (const t of [G[j][i], G[j + 1][i], G[j][i + 1], G[j][i + 1], G[j + 1][i], G[j + 1][i + 1]]) { p.push(t[0], t[1], t[2]); nor.push(t[3], 0.1, t[4]); col.push(t[5].r, t[5].g, t[5].b); }
  return buffers({ position: p, normal: nor, color: col });
}
const tree = (b, seed, far) => {
  const r = rng(seed), mx = b.local(0, 0, 0).clone(), up = [], bend = r() - 0.5; for (let i = 0; i <= 7; i++) { const t = i / 7; up.push([Math.sin(t * 2) * bend * 0.8, t * 6.2, Math.cos(t * 3) * 0.2 - 0.2, lerp(0.62, 0.42, t) + 0.4 * Math.exp(-t * 9)]); }
  b.geom('plain', limb(up, r, far ? 6 : 12, far ? 1 : 4), mx, 0xffffff); const top = up.at(-1); for (let k = 0; k < 5; k++) { const a = k * 1.257 + r(), l = r.range(4, 6), L = []; for (let i = 0; i <= 4; i++) { const t = i / 4; L.push([top[0] + Math.cos(a) * l * t ** 1.3 * 0.75, top[1] - 0.4 + l * t, top[2] + Math.sin(a) * l * t ** 1.3 * 0.75, lerp(0.3, 0.09, t)]); } b.geom('plain', limb(L, rng(k), far ? 4 : 7, far ? 1 : 2), mx, 0xffffff); }
  crown(b, H, r, 0.69, 0.42, [0x5c8a34, 0x6c9a3e, 0x4c7a2e, 0x7da648], 200);
};
// list: [matrix, height in metres, light on the leaves]; stands on y = 0 of the matrix. While the stretch is still far ahead only the trees at its beginning are there.
export function planes(c, list) {
  const ps = parts(c, (b) => tree(b, 71)), low = parts(c, (b) => tree(b, 71, 1)); scatter(c, ps, list.map(([m, h, col = 0xffffff]) => [m.clone().scale(V.setScalar(h / H)), new THREE.Color(col)]), true, 42, ps.map((q, i) => (q[1] === low[i][1] && i ? thin(q) : low[i])));
  const f = c.fields.at(-1), all = f.items, e = c.mat(0, 0).elements, first = all.filter((q) => Math.hypot(q.x - e[12], q.z - e[14]) < 170); c.anims.push((t, dt, s) => { const l = s < -170 ? first : all; if (f.items !== l) { f.items = l; f.view = null; } });
}
