// The breakwater that shelters the fishing harbour: a quay on the inside, blocks and four-legged stones of concrete against the waves outside, its small lighthouse,
// nets that dry over the wall, and a tea garden on stilts.
import * as THREE from '../../../vendor/three.module.min.js';
import { U, buffers } from '../../gfx.js';
import { parasol, parts, scatter } from '../../kit.js';
import * as TX from '../../textures.js';
import { TAU } from '../../util.js';
import { stick } from './kit.js';
import { cat } from './istiklal.js';
import { table } from './kule.js';

const PI = Math.PI, ROCK = new THREE.IcosahedronGeometry(1, 1);
{ const p = ROCK.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + 0.2 * Math.sin(x * 5 + y * 3.1) * Math.sin(z * 4.3 + 1); p.setXYZ(i, x * k, y * k * 0.8, z * k); } ROCK.computeVertexNormals(); }
// Four legs from one middle, 2.6 m high
const tetrapod = (b) => { for (const [x, y, z] of [[0, 1, 0], [0.943, -0.333, 0], [-0.471, -0.333, 0.816], [-0.471, -0.333, -0.816]]) stick(b, 'stone', [0, 0, 0], [x * 1.5, y * 1.5, z * 1.5], 0.56, 0xffffff, 0.36, 8); };

/** a..b: metres of the road on it. The sea lies on the right, Y is its height. low: [from, to] where the road leans into a bend and its inner side lies below the water, behind a wall; free: [from, to] without stones on the outside, something else stands there */
export function mole(c, a, b, Y, low, free) {
  const r = c.r, W = 3.4, at = (s, x, y, k) => new THREE.Matrix4().compose(new THREE.Vector3().setFromMatrixPosition(c.mat(s, x, y)), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU)), new THREE.Vector3(k, k, k));
  c.kerb(a, b, 0, W); for (const [u, v] of [[a, low[0]], [low[1], b]]) c.strip('stone', u, v, -1, [[W - 0.1, 0.24], [W + 0.45, 0.24], [W + 0.5, Y - 4]], 0xb8b0a0, { step: 3 }); c.strip('stone', ...low, -1, [[W - 0.12, 0], [W - 0.1, Y + 1.4], [W + 0.45, Y + 1.4], [W + 0.5, Y - 4]], 0xb8b0a0, { step: 3, abs: true, absFrom: 1 }); c.strip('stone', a, b, 1, [[W - 0.2, 0.05], [W - 0.15, 0.82], [W + 0.6, 0.82], [W + 0.9, -0.6], [W + 11, Y - 3.4]], 0xc0b8a8, { step: 3 });
  for (let s = a + 5; s < b; s += 11) { const m = c.at(s, -(c.hw(s) + W - 0.5), 0.2); m.cyl('plain', 0, 0, 0, 0.2, 0.26, 0.5, 0x1c1e22, 10); m.torus('plain', 0, 0.12, 0, 0.32, 0.05, 0xd0b888, 1, 0, PI / 2, 12); } // bollards with rope
  const bare = (s, o) => s > free[0] - 1.5 && s < free[1] + 1.5 && o < 10, rocks = [], legs = []; for (let s = a; s < b; s += 1.7) for (const o of [1.6, 3.8, 6.2, 8.6]) { const x = c.hw(s) + W + o + r.range(-0.7, 0.7), k = r.range(0.9, 1.7); if (o > 5 && s > a + 40 && s < b - 40) continue; const l = [at(s, x, 0.3 - o * 0.36, k), r.pick([0xb8b0a4, 0xa09888, 0x8a8478, 0xc8c0b0])]; if (!bare(s, o)) rocks.push(l); }
  for (let s = a + 42; s < b - 42; s += 2.7) for (const [o, y] of [[5.6, -0.7], [8.2, -1.7], [10.6, -2.8]]) { const l = [at(s + r(), c.hw(s) + W + o + r.range(-0.5, 0.5), y + r() * 0.3, r.range(0.95, 1.2)), r.pick([0xd0c8bc, 0xbcb4a8, 0xc8bcac])]; if (!bare(s, o)) legs.push(l); }
  scatter(c, parts(c, (q) => q.geom('stone', ROCK, q.local(0, 0, 0), 0xffffff)), rocks, false); scatter(c, parts(c, tetrapod), legs, false);
}
/** Lighthouse of a harbour, 11 m: white with a red belt, a gallery, a lantern that shines red */
export function fener(b) {
  b.cyl('stone', 0, -6, 0, 7.4, 6.2, 6.3, 0xb8b0a0, 14).cyl('stone', 0, 0.3, 0, 4.2, 4, 0.5, 0xd0c8b8, 14); b.cyl('plain', 0, 0.8, 0, 2.1, 1.35, 7.6, 0xf6f2e8, 20).cyl('plain', 0, 3.4, 0, 1.87, 1.62, 1.9, 0xd02a20, 20); b.box('plain', 0, 0.8, 1.86, 1.0, 2.0, 0.5, 0x1f4a5a, 0, 1, -0.1); for (const y of [4.1, 6.5]) for (let k = 0; k < 4; k++) { const a = k * PI / 2; b.box('plain', Math.sin(a) * (2.08 - y * 0.1), y, Math.cos(a) * (2.08 - y * 0.1), 0.42, 0.8, 0.1, 0x2a3640, a); }
  b.cyl('plain', 0, 8.3, 0, 1.4, 2.1, 0.45, 0xf6f2e8, 20).cyl('plain', 0, 8.75, 0, 2.15, 2.15, 0.1, 0xd02a20, 20); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.cyl('plain', Math.cos(a) * 2, 8.85, Math.sin(a) * 2, 0.03, 0.03, 0.95, 0xd02a20, 4); } for (const y of [9.3, 9.8]) b.torus('plain', 0, y, 0, 2, 0.03, 0xd02a20, 1, 0, PI / 2, 24);
  b.cyl('plain', 0, 8.85, 0, 0.95, 0.95, 0.5, 0xd02a20, 12).cyl('glow', 0, 9.35, 0, 0.78, 0.78, 1.3, 0xff6a40, 12, 1.5); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.box('plain', Math.cos(a) * 0.88, 9.35, Math.sin(a) * 0.88, 0.07, 1.3, 0.07, 0xf6f2e8, -a); } b.cone('plain', 0, 10.65, 0, 1.2, 1.0, 0xd02a20, 14).ball('plain', 0, 11.75, 0, 0.16, 0xd8a840, 1, 1, 8); b.light(0, 10, 0, 7, 0xff5a38, 1.3);
}

// ---- Nets hung up to dry ------------------------------------------------------------------
let mesh; function netting() { // close meshes, lit through by the low sun
  if (mesh) return mesh; const g = TX.pen(64, 64); g.strokeStyle = '#fff'; g.lineWidth = 10; for (const [x, y] of [[0, 0], [64, 0], [0, 64], [-64, 0], [0, -64]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 64, y + 64); g.moveTo(x + 64, y); g.lineTo(x, y + 64); g.stroke(); }
  const m = mesh = new THREE.MeshStandardMaterial({ map: TX.canvasTexture(g.canvas), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.35 }); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.customProgramCacheKey = () => 'netting';
  m.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float k=color.a; transformed+=normal*k*(.10*sin(uTime*1.3+position.x*.7+position.z*.9)+.05*sin(uTime*2.9+position.x*1.9)); }'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=vColor.rgb; diffuseColor.a=min(1.,diffuseColor.a/max(vColor.a,.001)*1.15);'); };
  return m;
}
const TARRED = [0xb8502c, 0x2f8a78, 0x3f6fa8, 0xc08a3a];
/** Nets on lines between posts behind the wall on the right. spans: [from, to] in metres of the stretch */
export function drying(c, spans) {
  const p = [], n = [], uv = [], col = [], ix = [], A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Color(), r = c.r, X = 3.1, H = 3.5, DOWN = 5, ALONG = 14; let k = 0;
  const post = (s) => c.at(s, c.hw(s) + X, 0).cyl('plain', 0, 0, 0, 0.09, 0.06, H + 0.25, 0x6a4a30, 7).cyl('plain', 0, 0.75, 0, 0.13, 0.13, 0.16, 0xe8e0d0, 7);
  for (const [a, b] of spans) { const m = Math.round((b - a) / 4.4), d = (b - a) / m; for (let i = 0; i <= m; i++) post(a + i * d); for (let i = 0; i < m; i++, k++) { const s = a + i * d, sag = r.range(0.35, 0.8), hem = r.range(0.4, 0.8), top = (u) => H - sag * 4 * u * (1 - u), o = p.length / 3; C.set(TARRED[(k * 3 + (k >> 2)) % 4]); A.setFromMatrixPosition(c.mat(s, c.hw(s) + X)); B.setFromMatrixPosition(c.mat(s + d, c.hw(s + d) + X)); N.set(B.z - A.z, 0, A.x - B.x).normalize();
    for (let i = 0; i <= ALONG; i++) { const u = i / ALONG, y1 = top(u); if (i % 2) c.b.at(new THREE.Matrix4()).ball('gloss', A.x + (B.x - A.x) * u, A.y + y1, A.z + (B.z - A.z) * u, 0.09, k % 2 ? 0xf0a020 : 0xf0ece0, 1, 0.8, 7); for (let j = 0; j <= DOWN; j++) { const v = j / DOWN, fold = Math.sin(u * 17 + k) * 0.2 * v + Math.sin(u * 7 + k * 2) * 0.18 * v + v * v * 0.3, y = y1 + (hem + 0.22 * Math.sin(u * 9 + k) - y1) * v; p.push(A.x + (B.x - A.x) * u + N.x * fold, A.y + y, A.z + (B.z - A.z) * u + N.z * fold); n.push(N.x, 0.5, N.z); uv.push(u * d / 0.15, y / 0.15); col.push(C.r, C.g, C.b, 0.05 + v * (1 - 0.3 * v)); } }
    for (let i = 0; i < ALONG; i++) for (let j = 0; j < DOWN; j++) { const q = o + i * (DOWN + 1) + j; ix.push(q, q + 1, q + DOWN + 1, q + 1, q + DOWN + 2, q + DOWN + 1); } } }
  const g = buffers({ position: p, normal: n, uv }, ix); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); const me = new THREE.Mesh(g, netting()); me.name = 'nets'; me.renderOrder = 2; c.g.add(me);
}

// ---- Tea garden ------------------------------------------------------------------------------
/** A deck of wood on stilts outside the wall between a and b (straight road), with a kiosk, parasols, guests and bulbs. guest(m, sitting): somebody at the matrix */
export function teaGarden(c, sign, a, b, guest) {
  const r = c.r, s = (a + b) / 2, L = b - a, D = 8.4, Y = 0.86, m = c.mat(s, c.hw(s) + 4.05, Y, -PI / 2).clone(), q = () => c.b.at(m), W = 0xf0ece0, SEA = 0x2f7f8c;
  for (let i = 0, n = Math.round(L / 0.8); i < n; i++) q().box('plain', (i + 0.5) / n * L - L / 2, -0.14, -D / 2, L / n - 0.03, 0.14, D, [0xa87a4e, 0x9a6c42, 0xb08458][i * 7 % 3]); for (let x = -L / 2 + 0.5; x <= L / 2; x += (L - 1) / 6) for (const z of [-2.8, -D + 0.4]) q().cyl('plain', x, -7, z, 0.17, 0.17, 6.9, 0x5a4430, 8);
  const rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 1.6); for (let i = 0; i <= n; i++) q().box('plain', x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * i / n, 0.09, 1, 0.09, W); for (const y of [0.45, 0.94]) stick(q(), 'plain', [x0, y, z0], [x1, y, z1], 0.045, y > 0.5 ? SEA : W, 0.045, 5); }; rail(-L / 2, -D + 0.1, L / 2, -D + 0.1); for (const e of [-1, 1]) rail(e * L / 2, -0.2, e * L / 2, -D + 0.1);
  for (const e of [-1, 1]) for (const [y, z] of [[-0.86, 0.95], [-0.58, 0.6]]) q().box('stone', e * (L / 2 - 6), y, z, 2.2, y < -0.7 ? 0.28 : 0.56, 0.36, 0xb8b0a0); // steps up from the quay
  { const x = L / 2 - 3, z = -D + 2.2, K = (...o) => q().box('plain', ...o); K(x, 0, z - 1.3, 5, 2.9, 0.12, 0x2f7f8c); for (const e of [-1, 1]) K(x + e * 2.45, 0, z, 0.12, 2.9, 2.6, 0x2f7f8c); K(x, 0, z + 1.3, 5, 1.05, 0.2, 0xf0ece0); K(x, 1.05, z + 1.4, 5.1, 0.07, 0.6, 0x8a5a34); K(x, 2.75, z + 1.3, 5.1, 0.25, 0.2, 0x2f7f8c); K(x, 2.95, z, 5.8, 0.16, 3.6, 0xb0603c); for (let i = 0; i < 9; i++) q().box('two', x - 2.3 + i * 0.575, 2.5, z + 2, 0.575, 0.04, 1.5, i % 2 ? 0xf0ece0 : 0xc8402a, 0, 1, 0.28);
    q().box('glow', x, 0.95, z - 1.22, 4.6, 1.7, 0.03, 0xffb868, 0, 0.7); for (const y of [1.3, 1.85]) { K(x, y, z - 1.1, 4.5, 0.05, 0.25, 0x6a4a2c); for (let i = 0; i < 15; i++) q().cyl('gloss', x - 2.1 + i * 0.3, y + 0.05, z - 1.08, 0.07, 0.06, 0.16 + (i * 5 % 3) * 0.05, [0xb83c14, 0xe8e0d0, 0x2f6f8c][i % 3], 7); }
    for (const e of [-1.5, 0.4]) q().cyl('metal', x + e, 1.12, z + 1.3, 0.2, 0.24, 0.5, 0xd8a050, 12).cyl('metal', x + e, 1.62, z + 1.3, 0.1, 0.18, 0.12, 0xd8a050, 12).ball('gloss', x + e, 1.84, z + 1.3, 0.14, 0xf4f0e8, 1, 0.9, 10); // kettles, one on top of the other
    sign.put('ÇAY OCAĞI', q().local(x, 3.12, z + 1.75), 4.4, 0.8); q().light(x, 2.4, z + 0.6, 2.4, 0xffc070, 1.1); guest(q().local(x - 0.4, 0, z + 0.5), false); }
  const spots = []; for (let x = -L / 2 + 2.2, i = 0; x < L / 2 - 6; x += 3.5, i++) for (const z of [-1.9, -5.9]) spots.push([x + (z < -3 ? 1.2 : 0), z, i]);
  for (const [x, z, i] of spots) { const t = q().local(x, 0, z).clone(); if (i % 2 === (z < -3 ? 1 : 0)) parasol(c.b.at(t), 0, 0, [0xc8402a, 0x2f7f8c, 0xe0a030][i % 3]); table(c.b.at(t), r); for (let k = 0; k < 4; k++) { const w = k * PI / 2 + 0.5; c.b.at(t).box('plain', Math.sin(w) * 0.95, 0, Math.cos(w) * 0.95, 0.4, 0.42, 0.4, k % 2 ? SEA : 0xc8402a, w); if (r() < 0.8) guest(c.b.local(Math.sin(w) * 0.95, 0.02, Math.cos(w) * 0.95, 0, w + PI), true); } }
  for (const x of [-L / 2, -L / 6, L / 6, L / 2]) for (const z of [0.05, -D + 0.1]) q().cyl('plain', x, 0, z, 0.06, 0.05, 3.7, W, 6); for (let i = 0; i < 3; i++) { const x0 = -L / 2 + i * L / 3, x1 = x0 + L / 3; for (const [u, v] of [[0.05, 0.05], [0.05, -D + 0.1], [-D + 0.1, -D + 0.1]]) q().string([x0, 3.65, u], [x1, 3.65, v], 13, 0.4, [0xffd890, 0xffc070], 0.36, 1.5); }
  for (let x = -L / 2 + 8.5; x < L / 2 - 8; x += 3) q().cyl('plain', x, 0, -0.35, 0.3, 0.24, 0.5, 0xb8603c, 10).ball('plain', x, 0.8, -0.35, 0.42, 0x3c6a34, 1, 0.9, 9).ball('plain', x + 0.2, 1.0, -0.2, 0.16, 0xd84a6a, 1, 1, 6).ball('plain', x - 0.22, 0.9, -0.12, 0.13, 0xd84a6a, 1, 1, 6); // oleander in pots
  for (const [x, z, k] of [[-L / 2 + 1, -0.7, 0], [L / 2 - 6.4, -3.6, 1], [0.6, -3.9, 2]]) cat(c.b.at(q().local(x, 0, z, 0, k * 2.4)), [0xc87a34, 0xe8e0d0, 0x2a2624][k], k === 1); for (let x = -L / 2 + 4; x < L / 2; x += 9) c.glow(s + x, c.hw(s) - 1.5, 3.4, 0xffb060, 1.9, 9);
}
