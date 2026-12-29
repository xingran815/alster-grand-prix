// The fishing fleet: purse seiners of steel and wood, small boats, nets in heaps, crates of bonito on ice, the stall of a fishmonger. Bows point to -z, y = 0 is the water.
import * as THREE from '../../../vendor/three.module.min.js';
import { M, Q, U, buffers } from '../../gfx.js';
import { scatter } from '../../kit.js';
import { hull } from '../../ships.js';
import { TAU } from '../../util.js';
import { stick } from './kit.js';

const PI = Math.PI, WHITE = 0xf2f0e8, GLASS = 0x2c3a46, TYRE = 0x14161a, FLOAT = [0xe8b428, 0xe86a20, 0xf0ece0], H = (n) => { const x = Math.sin(n * 91.7 + 47.1) * 43758.5453; return x - Math.floor(x); };

// ---- Nets ------------------------------------------------------------------------------
// Paint of a net that lies in a heap: folds, and the mesh itself from near by; plain on a weak device
const net = () => {
  if (!Q.level) return 'plain'; if (M.ag) return 'ag'; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); m.customProgramCacheKey = () => 'ag'; m.onBeforeCompile = (s) => { s.uniforms.uNoise = U.noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform sampler2D uNoise;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q=vP.xz+vP.y*vec2(.7,.4); float a=texture2D(uNoise,q*.11).r, b=texture2D(uNoise,q*.43+a).g; float fold=sin(q.x*3.1+q.y*1.7+a*17.)*.5+.5; diffuseColor.rgb*=.42+.75*fold*b+.35*b;
        vec2 g=vec2(q.x+q.y,q.x-q.y)*9.+b*2.5; float w=fwidth(g.x)+fwidth(g.y); vec2 l=abs(fract(g)-.5); diffuseColor.rgb*=1.+(smoothstep(.36,.46,max(l.x,l.y))*1.3-.35)*smoothstep(.9,.2,w); }`); }; M.ag = m; return 'ag';
};
const HEAP = [0, 1].map((far) => { const n = far ? 10 : 20, k = far ? 4 : 8, p = [], at = (i, j) => { const a = i / n * TAU, q = j / k, R = 1 - q ** 1.6 + 0.05 * Math.sin(a * 5 + 1) * (1 - q) + 0.035 * Math.sin(a * 11 + q * 9) * (1 - q), y = (1 - (1 - q) ** 2.2) * (0.92 + 0.10 * Math.sin(a * 3 + q * 5) + 0.05 * Math.sin(a * 7 - q * 8)); return [Math.cos(a) * R, y, Math.sin(a) * R]; }; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const A = at(i, j), B = at(i + 1, j), C = at(i + 1, j + 1), D = at(i, j + 1); p.push(...A, ...C, ...B, ...A, ...D, ...C); } const g = buffers({ position: p }); g.computeVertexNormals(); return g; });
/** Heap of net, a x h x d metres, with a line of floats that runs over it */
export function heap(b, x, y, z, a, h, d, col, n = 16, far = 0) {
  b.geom(net(), HEAP[far], b.local(x, y, z, 0, 0, 0, a, h, d), col); for (let i = 0; i < n; i++) { const t = i / n * TAU * 0.8 + x, q = 0.35 + 0.22 * Math.sin(t * 2.3); b.ball('plain', x + Math.cos(t) * a * (1 - q ** 1.6), y + h * (1 - (1 - q) ** 2.2) + 0.03, z + Math.sin(t) * d * (1 - q ** 1.6), 0.11, FLOAT[(i >> 2) % 2], 1, 0.8, 6); }
}
export const TWINE = [0x5a2a24, 0x24463e, 0x2a3a52, 0x3e3a34];

// ---- Boats -------------------------------------------------------------------------------
const wall = (b, x, y, z, w, h, d, col, n, lit) => { b.box('plain', x, y, z, w, h, d, col); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = z + (i - (n - 1) / 2) * d / n, on = H(i * 7 + y * 3 + s) < lit; b.box(on ? 'glow' : 'plain', x + s * w / 2, y + h * 0.42, u, 0.06, h * 0.36, d / n * 0.62, on ? 0xffc880 : GLASS, 0, on ? 0.75 : 1); } }; // cabin with windows at its sides
const front = (b, y, z, w, h, n, tilt = 0) => { for (let i = 0; i < n; i++) b.box('plain', (i - (n - 1) / 2) * w / n, y, z, w / n * 0.84, h, 0.07, GLASS, 0, 1, tilt); };
const rail = (b, pts, h, col = WHITE) => { for (let i = 0; i < pts.length; i++) { const p = pts[i]; stick(b, 'plain', p, [p[0], p[1] + h, p[2]], 0.03, col, 0.03, 4); if (i) for (const k of [0.5, 1]) stick(b, 'plain', [pts[i - 1][0], pts[i - 1][1] + h * k, pts[i - 1][2]], [p[0], p[1] + h * k, p[2]], 0.025, col, 0.025, 4); } };
const lamps = (b, l, w, k = 1.5) => { for (const p of l) { b.ball('glow', ...p, w * 0.12, 0xffe8c0, 1.6, 1, 6); b.light(...p, w, 0xffd8a0, k); } };

/** Steel purse seiner of 28 m: bridge in front, behind it the great heap of net below the arm that hauls it */
export function seiner(b, col = 0x1f5a86, trim = WHITE, twine = TWINE[0]) {
  hull(b, 28, 8.6, 3.1, col, 0x8a2a20, 0.55); const D = 2.55; for (const s of [-1, 1]) { b.box('plain', s * 4.28, 2.5, 3, 0.1, 0.22, 17, trim); for (let i = 0; i < 6; i++) b.torus('plain', s * 4.45, 1.5, -4 + i * 2.8, 0.42, 0.17, TYRE, 1, PI / 2, 0, 10); }
  wall(b, 0, D, -3.6, 6, 2.6, 7.6, WHITE, 5, 0.6); b.box('plain', 0, D + 2.6, -3.4, 7, 0.18, 9, trim); wall(b, 0, D + 2.78, -4.2, 5, 2.4, 4.6, WHITE, 3, 0.3); front(b, D + 3.7, -6.54, 5, 1.05, 5, 0.12); b.box('plain', 0, D + 5.18, -4.3, 5.7, 0.2, 5.6, col); front(b, D + 1.1, -7.44, 5, 0.9, 4);
  rail(b, [[-3.3, D + 2.78, 1], [-3.3, D + 2.78, -1.4], [-3.3, D + 2.78, -5], [-2.6, D + 2.78, -7.7], [2.6, D + 2.78, -7.7], [3.3, D + 2.78, -5], [3.3, D + 2.78, -1.4], [3.3, D + 2.78, 1]], 1); rail(b, [[-3.6, 3.4, -8], [-2.5, 4, -10.8], [0, 4.6, -13.4], [2.5, 4, -10.8], [3.6, 3.4, -8]], 0.9);
  const T = D + 5.3; stick(b, 'plain', [0, T, -3.4], [0, T + 5.6, -3.4], 0.16, WHITE, 0.09, 8); b.box('plain', 0, T + 2.4, -3.7, 2.4, 0.18, 0.35, 0xd8dcdc); b.box('plain', 0, T + 3.6, -3.4, 1.9, 0.08, 0.08, WHITE); b.cyl('plain', 0, D + 2.6, -0.4, 0.55, 0.45, 2.6, col, 12); b.cyl('plain', 0, D + 4.9, -0.4, 0.5, 0.5, 0.5, TYRE, 12); b.torus('plain', 2.55, D + 4, -3, 0.34, 0.09, 0xf06020, 1, PI / 2, 0, 12);
  // the arm with its wheel, and the net that runs down from it
  const c = 0xe0a028; b.cyl('plain', 2.6, D, 1.6, 0.4, 0.34, 3.4, c, 10); stick(b, 'plain', [2.6, D + 3.2, 1.6], [2.0, D + 7.4, 4.4], 0.24, c, 0.18, 6); stick(b, 'plain', [2.0, D + 7.4, 4.4], [0, D + 7.9, 8.6], 0.18, c, 0.13, 6); stick(b, 'metal', [2.5, D + 4.2, 2.6], [1.7, D + 7.3, 5.4], 0.07, 0xc8ccd0, 0.07, 6); b.torus('plain', 0, D + 7.0, 8.6, 0.62, 0.26, TYRE, 1, 0, 0, 14); for (const s of [-1, 1]) b.box('plain', 0, D + 6.6, 8.6 + s * 0.4, 0.7, 1.4, 0.1, c);
  for (const s of [-1, 1]) stick(b, net(), [s * 0.55, D + 7, 8.6], [s * 0.9, D + 1.6, 8.4], 0.24, twine, 0.6, 7); heap(b, -0.2, D, 8.6, 3.5, 2.3, 3.9, twine, 46); for (let i = 0; i < 26; i++) b.ball('plain', 0.9 + 0.3 * Math.sin(i * 0.4), D + 7 - i * 0.2, 8.6 + 0.3 * Math.cos(i * 0.4), 0.13, FLOAT[0], 1, 0.8, 6);
  lamps(b, [[2.6, D + 2.4, 0.6], [-2.6, D + 2.4, 0.6], [0, T + 5.7, -3.4], [1.2, D + 5, -7.3], [-1.2, D + 5, -7.3]], 1.5); b.light(4, D + 3.4, -5, 0.8, 0x40ff80, 1.3); b.light(-4, D + 3.4, -5, 0.8, 0xff4030, 1.3);
}
/** Wooden boat of the Black Sea, 16 m: a high bow, painted planks, the little wheelhouse at the stern, an awning over the nets */
export function taka(b, col = 0x1f8f9a, trim = 0xd8402a, twine = TWINE[1]) {
  hull(b, 16, 5.4, 1.9, col, 0x7a2a20, 1.0); const D = 1.6; for (const s of [-1, 1]) { b.box('plain', s * 2.72, 1.52, 2, 0.1, 0.16, 8.6, trim); b.box('plain', s * 2.72, 1.1, 2, 0.08, 0.1, 8.2, WHITE); for (let i = 0; i < 3; i++) b.torus('plain', s * 2.8, 0.8, -1 + i * 2.6, 0.3, 0.12, TYRE, 1, PI / 2, 0, 9); }
  stick(b, 'plain', [0, 2.6, -7.2], [0, 4.4, -8.3], 0.16, trim, 0.1, 6); wall(b, 0, D, 3.6, 2.7, 2.3, 3, WHITE, 2, 0.5); b.box('plain', 0, D, 3.6, 2.76, 0.7, 3.06, col); front(b, D + 1.1, 2.08, 2.5, 0.8, 3); b.box('plain', 0, D + 2.3, 3.5, 3.3, 0.16, 3.9, trim); b.cyl('plain', 0.7, D + 2.4, 4.4, 0.16, 0.14, 1.2, TYRE, 8);
  stick(b, 'plain', [0, D, -2.4], [0, D + 6, -2.4], 0.13, 0x9a6a3c, 0.07, 7); stick(b, 'plain', [0, D + 1.4, -2.3], [0, D + 3.9, 2], 0.09, 0x9a6a3c, 0.06, 6); for (const p of [[0, 2.9, -7.4], [2.4, D + 0.4, 1], [-2.4, D + 0.4, 1]]) stick(b, 'plain', [0, D + 5.8, -2.4], p, 0.015, 0x3a3a3c, 0.015, 3); heap(b, 0, D, -0.4, 1.9, 1.2, 1.7, twine, 18); for (let i = 0; i < 5; i++) b.box('plain', -1.2 + (i % 3) * 0.7, D + (i > 2 ? 0.3 : 0), -4 - (i > 2 ? 0.1 : 0), 0.62, 0.28, 0.42, [0x2a6ab0, 0xe86a20, 0xf0f0ea][i % 3]);
  lamps(b, [[0, D + 6.1, -2.4], [0, D + 2.1, 1.7]], 1.2);
}
/** Rowing boat with an engine at the stern */
export function skiff(b, col) { hull(b, 5.4, 1.9, 0.75, col, WHITE, 0.6); for (const z of [-0.8, 0.7]) b.box('plain', 0, 0.55, z, 1.6, 0.07, 0.34, 0xb88a50); b.box('plain', 0, 0.55, 2.75, 0.34, 0.65, 0.42, 0x24282c); for (const s of [-1, 1]) stick(b, 'plain', [s * 0.5, 0.68, -1.6], [s * 0.35, 0.72, 1.9], 0.035, 0xc8a070, 0.035, 4); }

// ---- The catch --------------------------------------------------------------------------------
// Bonito: a back of blue steel with slanting dark stripes, a belly of silver, a tail like a sickle; 1 long along x
const BONITO = [[10, 7], [5, 4]].map(([n, m]) => { const g = new THREE.SphereGeometry(1, m, n).rotateZ(PI / 2).toNonIndexed(), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i += 3) { let X = 0, Y = 0; for (let k = 0; k < 3; k++) { X += p.getX(i + k) / 3; Y += p.getY(i + k) / 3; } const top = Y > 0.12, dark = Math.sin(X * 30 + Y * 16) > 0.2, q = top ? (dark ? [0.03, 0.06, 0.11] : [0.16, 0.27, 0.36]) : [0.72, 0.76, 0.78]; for (let k = 0; k < 3; k++) c.push(...q); } for (let i = 0; i < p.count; i++) { const x = p.getX(i), w = 1 - 0.55 * Math.max(0, x) ** 1.5; p.setXYZ(i, x * 0.43, p.getY(i) * 0.125 * w, p.getZ(i) * 0.07 * w); }
  const tail = [[0.38, 0, 0.004], [0.52, 0.12, 0.004], [0.46, 0, 0.004], [0.38, 0, 0.004], [0.46, 0, 0.004], [0.52, -0.12, 0.004]].flat(), all = buffers({ position: [...p.array, ...tail, ...[2, 1, 0, 5, 4, 3].flatMap((k) => tail.slice(k * 3, k * 3 + 2).concat(-0.004))], color: [...c, ...Array(12).fill([0.10, 0.14, 0.18]).flat()] }); all.computeVertexNormals(); return all; });
const fish = (b, x, y, z, l, ry, roll, far, paint = 'gloss') => b.geom(paint, BONITO[far ? 1 : 0], b.local(x, y, z, PI / 2 * roll, ry, 0, l, l, l), 0xffffff);
/** All the loose fish of a market: list of matrices */
export const shoal = (c, list) => scatter(c, [[BONITO[0], M.gloss]], list.map((m) => [m, 0xffffff]), false, 16, [[BONITO[1], M.gloss]]);
const SPRAT = new THREE.OctahedronGeometry(1).scale(0.5, 0.1, 0.12);
const ICE = (() => { const g = new THREE.PlaneGeometry(1, 1, 7, 5).rotateX(-PI / 2).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.05 * H(Math.round(p.getX(i) * 70) * 3.1 + Math.round(p.getZ(i) * 50) * 7.7)); g.computeVertexNormals(); return g; })();
/** Crate of 0.8 x 0.5 m full of bonito on ice; far: closed, with ice and fish on its lid; shut: one that stands below others, where nobody looks in */
export function crate(b, far, shut, col = 0xffffff) {
  if (far) { b.box('plain', 0, 0, 0, 0.8, 0.26, 0.496, col).box('plain', 0, 0, 0, 0.796, 0.26, 0.5, col, 0, 0.92); if (shut) return; b.box('plain', 0, 0.2, 0, 0.74, 0.065, 0.44, 0xe8f4fa); }
  else {   b.box('plain', 0, 0, 0, 0.8, 0.05, 0.5, 0xffffff); for (const s of [-1, 1]) { b.box('plain', s * 0.385, 0, 0, 0.03, 0.26, 0.5, 0xffffff); b.box('plain', 0, 0, s * 0.235, 0.8, 0.26, 0.03, 0xffffff, 0, 0.92); b.box('plain', s * 0.403, 0.15, 0, 0.01, 0.05, 0.16, 0x202428); } b.geom('plain', ICE, b.local(0, 0.17, 0, 0, 0, 0, 0.76, 1, 0.44), 0xe8f4fa); }
  for (let i = 0; i < (far ? 3 : 6); i++) fish(b, (H(i) - 0.5) * 0.1, 0.235 + (i % 2) * 0.03, -0.16 + i * (far ? 0.15 : 0.062), 0.68, i % 3 === 1 ? PI : 0.12 * (H(i + 4) - 0.5), 0.8, far, 'plain');
}
/** The fishmonger: trays of red paint in steps, fish laid out like fans on ice, lemons and rocket between them, naked bulbs under a striped roof. The front is +z. The fish go on the list for shoal(). */
export function balikci(b, cols, k, list) {
  b.box('plain', 0, 0, -0.1, 4.4, 0.66, 1.9, 0x24506e); for (let i = 0; i < 11; i++) b.box('plain', -2 + i * 0.4, 0.05, 0.87, 0.3, 0.55, 0.03, 0x2f6a90); const tray = (x, y, z, w, d, what) => { const m = b.m.clone(); b.at(b.local(x, y, z, 0.2, 0, 0).clone()); b.box('gloss', 0, 0, 0, w, 0.06, d, 0xc01c1c); b.box('gloss', 0, 0, d / 2, w, 0.11, 0.04, 0xd82820); b.geom('two', ICE, b.local(0, 0.065, 0, 0, 0, 0, w - 0.08, 1, d - 0.08), 0xeaf6fc);
    if (what) { const n = Math.floor(w / 0.15), l = d * 0.98; for (let i = 0; i < n; i++) list.push(b.local((i - (n - 1) / 2) * w * 0.94 / n, 0.12, 0, PI * 0.38, PI / 2 + 0.05 * (H(i) - 0.5), 0, l, l, l).clone()); } else for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) b.geom('gloss', SPRAT, b.local((i - 5) * w / 11.6, 0.11, (j - 2) * d / 5.3, 0, PI / 2 + 0.3 * (H(i + j * 9) - 0.5), 0, 0.24, 0.24, 0.24), i % 2 ? 0xc8d4dc : 0x8a9cac); b.at(m); };
  tray(-1.45, 0.72, 0.42, 1.35, 0.72, 1); tray(0, 0.72, 0.42, 1.35, 0.72, k % 2); tray(1.45, 0.72, 0.42, 1.35, 0.72, 1); tray(-1.08, 1.0, -0.42, 2.0, 0.72, 1); tray(1.08, 1.0, -0.42, 2.0, 0.72, (k + 1) % 2); for (let i = 0; i < 12; i++) b.ball('gloss', -2.1 + i * 0.38, 0.92, 0.02 + 0.05 * H(i), i % 3 === 1 ? 0.1 : 0.055, i % 3 === 1 ? 0x3f7a2a : 0xf0c830, 1, 0.9, 7);
  for (const s of [-1, 1]) for (const z of [-1.1, 1.3]) b.box('plain', s * 2.25, 0, z, 0.07, z > 0 ? 2.5 : 2.9, 0.07, 0xd8dcd8); for (let i = 0; i < 13; i++) { const x = -2.28 + i * 0.38; b.box('two', x, 2.7, 0.1, 0.38, 0.04, 2.7, cols[i % 2], 0, 1, 0.16); b.box('two', x, 2.2, 1.43, 0.38, 0.28, 0.02, cols[i % 2]); }
  for (let i = 0; i < 6; i++) { const x = -1.9 + i * 0.76, z = i % 2 ? 0.8 : 0.1; stick(b, 'plain', [x, 2.6, z], [x, 2.06, z], 0.012, 0x202020, 0.012, 3); b.cone('plain', x, 2.0, z, 0.15, 0.12, 0xc8ccc8, 8); b.ball('glow', x, 1.98, z, 0.075, 0xffe6b0, 2.2, 1.2, 7); b.light(x, 1.98, z, 1.2, 0xffd890, 1.4); }
}

/** What a fisherman wears over his clothes: dungarees of oilskin and rubber boots, for a person of the crowd who stands still */
export function oilskin(b) {
  for (const s of [-1, 1]) { b.cyl('gloss', s * 0.105, 0.2, 0, 0.105, 0.125, 0.72, 0xffffff, 9); b.cyl('gloss', s * 0.105, 0, 0.01, 0.09, 0.1, 0.34, 0x20262a, 8); b.box('gloss', s * 0.105, 0, 0.08, 0.16, 0.1, 0.24, 0x20262a); stick(b, 'gloss', [s * 0.12, 1.28, 0.16], [s * 0.1, 1.47, 0.0], 0.022, 0x24282c, 0.022, 4); stick(b, 'gloss', [s * 0.1, 1.47, 0.0], [s * 0.08, 1.2, -0.17], 0.022, 0x24282c, 0.022, 4); }
  b.geom('gloss', BIB, b.local(0, 0.84, 0, 0, 0, 0, 0.225, 1, 0.175), 0xffffff);
}
// Round the hips and up the chest in front
const BIB = (() => { const n = 14, p = []; for (let i = 0; i < n; i++) { const f = (k) => { const a = k / n * TAU, front = Math.max(0, Math.sin(a)); return [Math.cos(a), Math.sin(a) * (1 + 0.12 * front), 0.24 + 0.24 * Math.min(1, front * 1.8)]; }, [x, z, h] = f(i), [X, Z, H1] = f(i + 1); p.push(x, 0, z, X, H1, Z, X, 0, Z, x, 0, z, x, h, z, X, H1, Z); } const g = buffers({ position: p }); g.computeVertexNormals(); return g; })();

// ---- Birds ----------------------------------------------------------------------------------------
/** A gull that stands and looks about */
export function gull(b) { b.ball('plain', 0, 0.3, 0.02, 0.13, 0xf8f8f4, 1, 0.95, 8); b.geom('plain', TAIL, b.local(0, 0.31, 0, 0.12, 0, 0, 1, 1, 1), 0x9aa4ae); b.ball('plain', 0, 0.47, 0.13, 0.075, 0xfafaf6, 1, 1.05, 7); b.cone('plain', 0, 0.47, 0.19, 0.02, 0.02, 0xe8a020, 5); b.box('plain', 0, 0.455, 0.25, 0.025, 0.03, 0.11, 0xf0a820); for (const s of [-1, 1]) { b.box('plain', s * 0.05, 0, 0.03, 0.018, 0.2, 0.018, 0xe8a020); b.ball('plain', s * 0.05, 0.49, 0.18, 0.012, 0x101010, 1, 1, 4); } }
const TAIL = new THREE.SphereGeometry(1, 8, 6).scale(0.145, 0.085, 0.27).translate(0, 0.02, -0.12).toNonIndexed();

/** Boat of 14 m that stands on the quay for its winter paint: it hides the box, W wide, h high, L long, whose roof the karts take. The bow looks ahead. */
export function dressed(b, W, h, L, col, trim) {
  const P = [[W / 2 + 0.03, 0.04], [W / 2 + 0.12, 0.62], [W / 2 + 0.27, 1.3], [W / 2 + 0.42, 1.95]], Z0 = L / 2, B = 2.6, quad = (a, c, d, e, q, k) => { const g = buffers({ position: [...a, ...c, ...d, ...a, ...d, ...e] }); g.computeVertexNormals(); b.geom('plain', g, b.local(0, 0, 0), q, k); }, up = (i) => 0.5 * (i / 3) ** 2;
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], q = i ? col : 0x8a2a20, k = 0.8 + i * 0.12, f = (a, c, d, e) => (s > 0 ? quad(a, c, d, e, q, k) : quad(c, a, e, d, q, k)); f([s * x0, y0, Z0], [s * x0, y0, -Z0], [s * x1, y1, -Z0], [s * x1, y1, Z0]); f([s * x0, y0, -Z0], [0, y0 + 0.2, -Z0 - B * (0.35 + 0.2 * i)], [0, y1 + up(i + 1), -Z0 - B * (0.55 + 0.2 * i)], [s * x1, y1, -Z0]); }
    b.box('plain', s * (W / 2 + 0.44), 1.86, 0, 0.1, 0.14, L, trim); b.box('plain', s * (W / 2 + 0.36), 1.5, 0, 0.05, 0.08, L, WHITE); for (let y = 0.95; y < 1.9; y += 0.22) b.box('plain', s * (W / 2 + 0.2 + (y - 0.95) * 0.23), y, 0, 0.02, 0.02, L, col, 0, 0.55); // seams of the planks
    b.box('plain', s * (W / 2 + 0.03), 1.98, 0, 0.05, h - 2.14, L - 0.2, WHITE); const n = 7; for (let i = 0; i < n; i++) b.box(i % 3 === 1 ? 'glow' : 'plain', s * (W / 2 + 0.05), 2.12, (i - 3) * L / n, 0.05, 0.5, L / n * 0.62, i % 3 === 1 ? 0xffc880 : GLASS, 0, i % 3 === 1 ? 0.8 : 1); for (let i = 0; i < 4; i++) stick(b, 'plain', [s * (W / 2 + 0.95), 0, (i - 1.5) * 3.6], [s * (W / 2 + 0.24), 1.25, (i - 1.5) * 3.6], 0.07, 0x9a7448, 0.07, 5); b.torus('plain', s * (W / 2 + 0.42), 1.1, Z0 - 1.4, 0.32, 0.12, TYRE, 1, PI / 2, 0, 10); }
  quad([-P[0][0], 0.04, Z0], [P[0][0], 0.04, Z0], [P[3][0], 1.95, Z0], [-P[3][0], 1.95, Z0], col, 0.9); b.box('plain', 0, 1.9, Z0 + 0.03, W, h - 2.06, 0.05, WHITE); b.box('plain', 0, 2.1, Z0 + 0.06, W * 0.7, 0.5, 0.05, GLASS); for (const s of [-1, 1]) b.box('plain', s * 1.1, 0.0, 0, 0.3, 0.4, L - 1, 0x6a4a2c);
}
