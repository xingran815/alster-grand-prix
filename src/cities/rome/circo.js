// The Circus Maximus under water: a lake with rings of rain, the medieval tower and the brick arches at its eastern end, ducks, a paddle boat, umbrellas, and the tape along the course.
import * as THREE from '../../../vendor/three.module.min.js';
import * as K from '../../buildings.js';
import { buffers, waterMaterial } from '../../gfx.js';
import { Field } from '../../lean.js';
import { TAU, lerp } from '../../util.js';
import { BRICKS, CORE, DARK, PALE, arcade, n3, noise, old, pierced, ragged, verts, weather } from './masonry.js';
import * as I from './kit.js';

const { LAND, TUFF, CONC } = K, PI = Math.PI, V = new THREE.Vector3();

// Still water with the rings that rain drops make. thin: a film over the road; aux: how much of it there is
const RING = 'vec2 ring(vec2 p,float k){ p*=k; vec2 c=floor(p), f=p-c-.5, h=texture2D(uNoise,c*.0371+.013).rg, d=f-(h-.5)*.5; float t=fract(uTime*(.7+h.x*.6)+h.y*7.+c.x*.37), l=length(d)+1e-4, w=l-t*.5; return d/l*sin(w*44.)*exp(-abs(w)*16.)*(1.-t)*smoothstep(0.,.1,t); }';
export function lakeMaterial(o) { const m = waterMaterial(o), before = m.onBeforeCompile; m.onBeforeCompile = (s) => { before(s); s.vertexShader = I.patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec2 aux; varying vec2 vF;'], ['#include <begin_vertex>', '#include <begin_vertex>\n vF=aux;']]);
  s.fragmentShader = I.patch(s.fragmentShader, [['bool cut(vec4 c)', `varying vec2 vF; ${RING} bool cut(vec4 c)`], ['normal=normalize((viewMatrix*vec4(normalize(vec3(w.x,1.,w.y)),0.)).xyz);', 'float near=1.-smoothstep(18.,46.,length(vViewPosition)); if(near>0.) w+=(ring(p,.9)+ring(p+3.7,1.7)*.7)*near*.42; normal=normalize((viewMatrix*vec4(normalize(vec3(w.x,1.,w.y)),0.)).xyz);'], ['float roughnessFactor=mix(', `float mud=texture2D(uNoise,vW.xz*.013).r; diffuseColor.rgb*=.7+mud*.7;${o.thin ? ' diffuseColor.a=vF.x*(.5+mud*.35);' : ''}\n float roughnessFactor=mix(`]]); }; m.customProgramCacheKey = () => 'lake' + !!o.thin; if (o.thin) { m.transparent = true; m.depthWrite = false; } return m; }

// ---- What is left of the building ------------------------------------------------------
// Torre della Moletta: a small square tower of the Middle Ages, blocks of tuff below, brick above, a door high up
LAND.moletta = { lod: [70, 170], make: (g) => {
  const L = g.lod, r = 3.3, H = 11.5; for (let k = 0; k < 4; k++) g.at(0, 0, 0, k * PI / 2, () => { const h = [[{ x: 0.2, y: 3.6, w: 1.5, h: 2.6, arch: 'round' }, { x: -0.3, y: 8, w: 0.9, h: 1.5, arch: 'round' }], [{ x: 0.5, y: 7.6, w: 0.7, h: 1.2 }], [{ x: 0, y: 7.8, w: 1.1, h: 1.9, arch: 'round' }], [{ x: -0.6, y: 5, w: 0.7, h: 1.2 }]][k]; g.mat(TUFF, 0xe4d2b0); g.box(-r - 0.12, 0, r - 0.4, r + 0.12, 2.6, r + 0.12, 'B'); g.mat(...CORE); ragged(g, -r, r, 2.4, 1.6, r - 0.5, r + 0.05, k + 2, 0.9); g.mat(...BRICKS); pierced(g, -r, r, 2, H, h, r, 0.55); g.mat(...PALE); if (L < 2) for (const q of h) g.box(q.x - q.w / 2 - 0.2, q.y - 0.22, r, q.x + q.w / 2 + 0.2, q.y, r + 0.14, 'B'); g.mat(...BRICKS); if (L < 2) { g.box(-r - 0.1, H - 0.9, r - 0.1, r + 0.1, H - 0.7, r + 0.12, 'B'); for (let i = 0; i < 3; i++) g.box(-r + 0.15 + i * 2.5, H, r - 0.5, -r + 1.55 + i * 2.5, H + 0.95, r, 'D'); } });
  g.mat(CONC, 0xb0a090); g.box(-r, H - 0.1, -r, r, H, r, 'D'); weather(g, old(0.5));
} };
// The curved end: low brick arches that carried the seats, broken off at different heights
LAND.sostruzioni = { lod: [90, 200], make: (g) => {
  const L = g.lod, R = 34, N = 11, w = 2 * R * Math.sin(0.9 / N) + 0.02, seg = n3(g, 9, 6, 4), dim = []; for (let i = 0; i < N; i++) { const a = lerp(-0.9, 0.9, (i + 0.5) / N), k = noise(i * 0.7 + 3, 4), up = k > 0.5, top = 5.2 + (up ? 4.4 : 0); g.at(Math.sin(a) * R, 0, Math.cos(a) * R, a + PI, () => { g.mat(...BRICKS); let v = arcade(g, w, 0, 5.2, { y: 0, w: w * 0.62, h: 4.1 }, 2.6, seg); dim.push([v, verts(g), 0.6]); if (up) { v = arcade(g, w, 5.2, 9.6, { y: 5.8, w: w * 0.5, h: 2.9 }, 2, seg); dim.push([v, verts(g), 0.66]); } ragged(g, -w / 2, w / 2, top, up ? 1.6 : 2.4, -2.2, 0, i + 5, 0.9); g.mat(...PALE); if (L < 2) g.box(-w / 2, 4.9, 0, w / 2, 5.2, 0.25, 'B'); g.mat(...DARK); g.rect(-w * 0.31, 0, w * 0.31, 3.2, -4.2); g.mat(...CORE); const q = verts(g); g.box(-w / 2, 0, -7, -w / 2 + 0.7, 4 + 2 * k, -2.4, 'FD'); dim.push([q, verts(g), 0.75]); }); }
  weather(g, old(0.48)); for (const [a, b, k] of dim) for (let i = a * 4; i < b * 4; i++) if (i % 4 < 3) g.C.a[i] *= k;
} };

// ---- On the water ------------------------------------------------------------------------
const duck = (b, he) => { const body = he ? 0xb8b0a4 : 0x9a7a54, head = he ? 0x1f5a3c : 0x8a6a48; I.loft(b, 'plain', [[-0.3, 0, -0.02, 0.14, 0.02], [-0.2, 0, -0.06, 0.18, 0.1], [0, 0, -0.07, 0.19, 0.13], [0.18, 0, -0.03, 0.18, 0.09], [0.34, 0, 0.1, 0.18, 0.02]], body, 10); I.stick(b, 'plain', [0, 0.1, -0.2], [0, 0.32, -0.27], 0.05, head, 0.045, 8); b.ball('plain', 0, 0.35, -0.29, 0.075, head, 1, 0.9, 9); b.cone('plain', 0, 0.33, -0.36, 0.035, 0.01, 0xe8a830, 6); b.box('plain', 0, 0.32, -0.4, 0.05, 0.022, 0.1, 0xe8b030); if (he) b.cyl('plain', 0, 0.23, -0.245, 0.053, 0.051, 0.025, 0xf6f4ec, 8); b.ball('plain', 0, 0.1, 0.24, 0.07, he ? 0x26262a : 0x7a5c40, 1, 0.7, 7); };
/** Ducks that paddle to and fro in small families. spots: [x, y, z, how far they roam] in the world */
export function ducks(c, spots, each) {
  const r = c.r, kinds = [1, 0].map((he) => I.shape((b) => duck(b, he))), n = spots.length * each, list = Array.from({ length: n }, (_, i) => { const [x, y, z, q] = spots[Math.floor(i / each)]; return { x, y, z, q: q * r.range(0.35, 1), a: Math.floor(i / each) * 2 + (i % each) * 0.24, v: 0.35, he: i % each % 3 === 0 ? 0 : 1, k: r.range(1.5, 1.8) }; }); // a little larger than life, or nobody sees them
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), sets = kinds.map((parts, k) => { const own = list.filter((d) => d.he === k); return [own, parts.map(([g, m]) => { const q = new THREE.InstancedMesh(g, m, own.length); q.frustumCulled = false; q.receiveShadow = true; q.name = 'ducks'; c.g.add(q); return q; })]; });
  const draw = (t) => { for (const [own, ms] of sets) { own.forEach((d, i) => { const a = d.a + t * d.v / d.q; V.set(d.x + Math.cos(a) * d.q, d.y + 0.012 * Math.sin(t * 3 + i), d.z + Math.sin(a) * d.q * 0.6); Q.setFromAxisAngle(up, Math.atan2(Math.sin(a), -Math.cos(a) * 0.6)); M.compose(V, Q, S.setScalar(d.k)); for (const m of ms) m.setMatrixAt(i, M); }); for (const m of ms) m.instanceMatrix.needsUpdate = true; } }; draw(0); c.anims.push((t, dt, s) => { const on = s > -60 && s < c.len - 95; for (const [, ms] of sets) for (const m of ms) m.visible = on; if (on) draw(t); });
}
/** Paddle boat for two: two floats, a bench, a striped roof, a slide. Nose to -z, the water at 0 */
export function pedalo(b, col) {
  for (const s of [-1, 1]) { I.loft(b, 'gloss', [[-1.95, s * 0.62, 0.22, 0.42, 0.08], [-1.6, s * 0.62, -0.02, 0.44, 0.24, 3], [-0.8, s * 0.62, -0.14, 0.42, 0.3, 4], [1.2, s * 0.62, -0.14, 0.42, 0.3, 4], [1.6, s * 0.62, 0.05, 0.42, 0.2, 3]], col, 12); b.box('gloss', s * 0.62, 0.42, 0, 0.5, 0.03, 2.6, 0xf8f4ea); for (const z of [-0.5, 1.1]) I.stick(b, 'metal', [s * 0.8, 0.4, z], [s * 0.74, 1.95, z], 0.025, 0xe8ecee, 0.025, 6); }
  b.box('gloss', 0, 0.32, 0.3, 0.9, 0.08, 1.9, col); for (const s of [-1, 1]) { b.box('gloss', s * 0.42, 0.52, 0.5, 0.56, 0.09, 0.5, 0xf8f4ea); b.box('gloss', s * 0.42, 0.56, 0.78, 0.56, 0.55, 0.07, 0xf8f4ea, 0, 1, 0.16); } for (let i = 0; i < 8; i++) b.box('two', -0.8 + (i + 0.5) * 0.2, 1.95, 0.3, 0.2, 0.03, 2, i % 2 ? 0xf8f4ea : col); b.torus('gloss', 0, 0.42, -0.45, 0.17, 0.03, 0x3a3a3c, 1, PI / 2, 0, 14); b.box('plain', 0, 0.1, 1.55, 0.7, 0.34, 0.28, 0x2a5a8a);
}
const canopy = (() => { const p = [], c = [], n = 8, q = (a, t) => [Math.cos(a) * 0.72 * Math.sin(t * 1.35), 0.46 * Math.cos(t * 1.35) - 0.09, Math.sin(a) * 0.72 * Math.sin(t * 1.35)]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const [a, b] = [i / n * TAU, (i + 1) / n * TAU], [s, t] = [j / 3, (j + 1) / 3]; for (const [e, f] of [[a, s], [b, t], [a, t], [a, s], [b, s], [b, t]]) { p.push(...q(e, f)); const k = i % 2 ? 1 : 0.8; c.push(k, k, k); } } const g = buffers({ position: p, normal: p, color: c, uv: new Array(p.length / 3 * 2).fill(0) }); g.computeVertexNormals(); return g; })();
/** Open umbrellas: matrices of the people who hold them, one of cols each */
export function umbrellas(c, list, cols) {
  if (!list.length) return; const parts = I.shape((b) => { b.geom('two', canopy, b.local(0.16, 1.92, 0.12, -0.06, 0, -0.08), 0xffffff); I.stick(b, 'metal', [0.2, 0.98, 0.26], [0.17, 2.3, 0.13], 0.012, 0xb0b4b8, 0.01, 5); }); c.fields.push(new Field(c.g, parts.map(([g, m]) => [g, m]), list.map((m) => [m, c.r.pick(cols)]), true));
}

// ---- The course ----------------------------------------------------------------------------
/** Posts with red and white tape on one side of the course, d metres from its edge */
export function tape(c, a, b, side, d = 0.7) { const st = 4, y = (t) => 0.86 - 0.3 * t * (1 - t); for (let s = a; s < b; s += st) { const x = side * (c.hw(s) + d), e = Math.min(st, b - s); c.at(s, x, -0.4).cyl('plain', 0, 0, 0, 0.05, 0.045, 1.35, 0xb08a5a, 6); for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8, q = s + t * e; c.at(q, side * (c.hw(q) + d), y(t)).box('two', 0, 0, 0, 0.02, 0.085, e / 8 * 1.12, k % 2 ? 0xf6f2ea : 0xe0301e, 0, 1, (0.5 - t) * 0.3); } } }
/** Boards with arrows round a tight bend. way: 1 right, -1 left */
export function arrows(c, a, b, side, d, way, gap = 9) { for (let s = a; s <= b; s += gap) { const m = c.at(s, side * (c.hw(s) + d), -0.3, -side * PI / 2 * 0.72); for (const x of [-0.6, 0.6]) m.box('plain', x, 0, -0.05, 0.07, 1.2, 0.07, 0x8a8e92); m.box('gloss', 0, 0.95, 0, 1.7, 1.0, 0.05, 0x16181a); for (const x of [-0.36, 0.3]) for (const e of [-1, 1]) m.box('gloss', x + way * 0.02, 1.45 + e * 0.17 - 0.09, 0.035, 0.62, 0.2, 0.02, 0xf8f6f0, 0, 1.2, 0, -e * way * 0.82); } }
