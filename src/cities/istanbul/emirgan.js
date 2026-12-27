// The park above the Bosphorus in spring: rivers of tulips, judas trees in bloom, wooden pavilions, villas by the water, swans, tea on a blanket.
import * as THREE from '../../../vendor/three.module.min.js';
import { Batch, M as PAINT, Q, U, buffers } from '../../gfx.js';
import { tri } from '../../kit.js';
import { crown } from '../../props.js';
import { TAU } from '../../util.js';
import { stick } from './kit.js';

const PI = Math.PI, C = new THREE.Color(), M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), WHITE = 0xf6f2e8;

// ---- Tulips ------------------------------------------------------------------------
// A handful of tulips: n flowers on a patch of `size` metres. Returns [flowers, stems and leaves]. The flowers stay white, each copy brings its colour.
function bunch(n, size, low) {
  const F = { p: [], n: [], c: [] }, G = { p: [], n: [], c: [] }, put = (o, P, nx, ny, nz, k) => { const l = Math.hypot(nx, ny, nz); P.forEach((p, i) => { o.p.push(...p); o.n.push(nx / l, ny / l, nz / l); const q = k[i]; o.c.push(...(Array.isArray(q) ? q : [q, q, q])); }); };
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, d = size * 0.5 * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.36 + ((i * 7) % 5) * 0.035, m = low ? 2 : 6, r = low ? 0.075 : 0.056;
    for (let k = 0; k < m; k++) { const g = k / m * TAU + i, o = k % 2 ? 1 : 0.88, w = low ? 1.5 : 0.65, P = (e, q, y) => [x + Math.cos(e) * q, h + y, z + Math.sin(e) * q], A = P(g, 0.012, 0), B = P(g - w, r * o, 0.07), D = P(g + w, r * o, 0.07), T = P(g, r * 0.72 * o, 0.155), c = Math.cos(g), s = Math.sin(g); put(F, [A, B, D], c, 0.3, s, [0.62, 0.86, 0.86]); put(F, [B, T, D], c, 0.75, s, [0.86, 1.12, 0.86]); }
    if (low) continue; const g = [0.16, 0.3, 0.07], u = [0.3, 0.46, 0.14]; for (const e of [i, i + 1.6]) { const X = Math.cos(e) * 0.009, Z = Math.sin(e) * 0.009; put(G, [[x - X, 0, z - Z], [x + X, 0, z + Z], [x, h + 0.02, z]], Z, 0.6, X, [g, g, u]); }
    for (const e of [i * 1.9, i * 1.9 + 2.6]) { const c = Math.cos(e), s = Math.sin(e), q = (t, w, y) => [x + c * t - s * w, y, z + s * t + c * w]; put(G, [q(0, -0.018, 0), q(0.05, 0.03, 0.15), q(0.05, -0.03, 0.15)], -c, 1, -s, [g, u, u]); put(G, [q(0.05, -0.03, 0.15), q(0.05, 0.03, 0.15), q(0.13, 0, 0.27)], -c, 1, -s, [u, u, u]); }
  }
  return [F, G].map((o) => (o.p.length ? buffers({ position: o.p, normal: o.n, color: o.c }) : null));
}
// The bed under them and the whole river from afar: green with thousands of flower heads, more colour the farther away
let bedMat; function bed() {
  if (bedMat) return bedMat; const m = bedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); m.customProgramCacheKey = () => 'tulips'; m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = U.noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uNoise; vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n { float d=length(vViewPosition), far=smoothstep(14.,70.,d); vec2 p=vW.xz*7.5, i=floor(p), f=fract(p); float b=9., id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=h2(i+g); float e=length(g+.2+o*.6-f); if(e<b){ b=e; id=o.x; } } float k=smoothstep(.52,.30,b); vec3 green=vec3(.055,.12,.022)*(.6+.9*texture2D(uNoise,vW.xz*.7).g), col=vColor*mix(.62+.5*id,1.02,far*.7)*(1.15-.5*b*(1.-far)); float n=texture2D(uNoise,vW.xz*.12).r; diffuseColor.rgb=mix(green,col,mix(k,.80+.16*smoothstep(.35,.6,n),far)); }');
  }; return m;
}
/** Rivers of tulips. list: { side, a, b: metres of the stretch, at(s): metres from the edge of the road to the middle, wide(s), cols: colours side by side, near: full flowers beside the camera, far: only the bed }. high(s, X): height of the ground. */
export function rivers(c, list, high) {
  const p = [], n = [], col = [], LEN = 16, cells = Array.from({ length: Math.ceil(c.len / LEN) }, () => []), P = [[0, 0.02], [0.06, 0.2], [0.94, 0.2], [1, 0.02]], A = new THREE.Vector3(), B = new THREE.Vector3(), r = c.r;
  for (const R of list) { const k = R.cols.length, spot = (s, u) => { const X = R.side * (c.hw(s) + R.at(s) + (u - 0.5) * R.wide(s)), y = high(s, X), e = c.mat(s, X).elements; return [e[12], y, e[14]]; }, thin = (s) => Math.min(1, (s - R.a) / 14, (R.b - s) / 14);
    for (let j = 0; j < k; j++) { C.set(R.cols[j]); const rows = []; for (let s = R.a; s <= R.b; s += R.near ? 2 : R.far ? 5 : 3) { const t = Math.max(0, thin(s)); rows.push(P.map(([u, y]) => { const q = spot(s, 0.5 + ((j + u) / k - 0.5) * t); q[1] += y * t - 0.02; return q; })); }
      for (let i = 0; i + 1 < rows.length; i++) for (let q = 0; q < 3; q++) { const [a, b, d, e] = [rows[i][q], rows[i][q + 1], rows[i + 1][q + 1], rows[i + 1][q]]; A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(B.set(e[0] - a[0], e[1] - a[1], e[2] - a[2])).normalize(); const f = A.y > 0; if (!f) A.negate(); for (const v of f ? [a, b, d, a, d, e] : [a, d, b, a, e, d]) { p.push(...v); n.push(A.x, A.y, A.z); col.push(C.r, C.g, C.b); } }
      const step = 0.5, area = R.near ? 0.27 : 0.46; if (!R.far) for (let s = R.a + 1; s < R.b - 1; s += step) { const t = thin(s), l = R.wide(s) / k * t; for (let q = 0; q < l * step / area - r(); q++) { const [x, y, z] = spot(s + r() * step, 0.5 + ((j + 0.04 + r() * 0.92) / k - 0.5) * t); cells[Math.min(cells.length - 1, Math.floor(s / LEN))].push([x, y, z, R.cols[j], R.near]); } } } }
  const me = new THREE.Mesh(buffers({ position: p, normal: n, color: col }), bed()); me.receiveShadow = true; me.name = 'tulip beds'; c.g.add(me);
  const [F, G] = bunch(8, 0.62, false), [L] = bunch(Q.level ? 6 : 4, 0.66, true), show = []; cells.forEach((l, i) => { if (!l.length) return; const make = (g, l, tint) => { const o = new THREE.InstancedMesh(g, PAINT.two, l.length); l.forEach(([x, y, z, k], j) => { const s = r.range(0.9, 1.25); o.setMatrixAt(j, M4.compose(V.set(x, y + 0.02, z), QT.setFromAxisAngle(UP, r() * TAU), W.set(s, s * r.range(0.85, 1.15), s))); o.setColorAt(j, tint ? C.set(k).multiplyScalar(r.range(0.82, 1.15)) : C.set(0xffffff)); }); o.computeBoundingSphere(); o.receiveShadow = true; o.name = 'tulips'; o.visible = false; c.g.add(o); return o; }; const close = l.filter((q) => q[4]); show.push([i * LEN, close.length && Q.level ? [make(F, close, true), make(G, close)] : [], [make(L, l, true)]]); });
  c.anims.push((t, dt, s) => { for (const [a, hi, lo] of show) { const on = hi.length && a < s + 17 && a + LEN > s - 5, some = a < s + (Q.level ? 62 : 30) && a + LEN > s - 10; for (const o of hi) o.visible = on; for (const o of lo) o.visible = some; } });
}

// ---- Trees ------------------------------------------------------------------------
// Judas tree: several bent dark stems and a loose crown that is nothing but pink flowers
export function judas(b, r, h, low) {
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, x = Math.cos(a), z = Math.sin(a); stick(b, 'plain', [x * 0.1, 0, z * 0.1], [x * h * 0.07, h * 0.26, z * h * 0.07], 0.13, 0x4a3c38, 0.1, low ? 4 : 7); stick(b, 'plain', [x * h * 0.07, h * 0.26, z * h * 0.07], [x * h * 0.22, h * 0.62, z * h * 0.22], 0.1, 0x4a3c38, 0.04, low ? 4 : 6); if (!low) stick(b, 'plain', [x * h * 0.1, h * 0.34, z * h * 0.1], [-z * h * 0.2, h * 0.66, x * h * 0.2], 0.06, 0x54443e, 0.03, 5); }
  crown(b, h, r, 0.64, low ? 0.4 : 0.37, [0xff86c4, 0xff74b8, 0xffa0d2, 0xf864ac], low ? 48 : 150);
}

// Umbrella pine for the ridge: a stem and a flat roof of dark cushions
export function haze(b) { stick(b, 'plain', [0, 0, 0], [0.6, 13, 0.4], 0.4, 0x8a6250, 0.28, 5); for (let i = 0; i < 7; i++) { const a = i * 1.05, d = i ? 4.4 : 0; b.ball('plain', 0.6 + Math.cos(a) * d, 14.9 - (i ? 0.5 : -0.3), 0.4 + Math.sin(a) * d, 3.5, [0x3c5c34, 0x466a3a, 0x34522e][i % 3], 1, 0.36, 7); } }

// ---- Houses of wood ------------------------------------------------------------------
const hip = (b, w, d, y, h, col) => { const q = Math.max(0, w - d) / 2, X = w / 2, Z = d / 2, A = [-X, 0, Z], B = [X, 0, Z], D = [X, 0, -Z], E = [-X, 0, -Z], F = [-q, h, 0], G = [q, h, 0]; b.geom('plain', tri([A, B, G, A, G, F, B, D, G, D, E, F, D, F, G, E, A, F]), b.local(0, y, 0), col); };
// Window with a white frame; sh: colour of the shutters
const win = (b, x, y, z, w, h, sh, low, ry = 0) => { const m = b.m.clone(); b.at(b.local(x, y, z, 0, ry, 0).clone()); b.box('plain', 0, -0.12, 0, w + 0.36, h + 0.36, 0.1, WHITE); b.box(low ? 'plain' : 'glass', 0, 0.04, 0.02, w, h, 0.1, low ? 0x3a4c5c : 0x9ab0c0); if (!low) { b.box('plain', 0, 0.04, 0.06, 0.06, h, 0.05, WHITE); b.box('plain', 0, h * 0.62, 0.06, w, 0.06, 0.05, WHITE); b.box('plain', 0, h + 0.26, 0.06, w + 0.6, 0.12, 0.24, WHITE); if (sh) for (const s of [-1, 1]) b.box('plain', s * (w / 2 + 0.42), 0, 0.02, 0.46, h + 0.1, 0.08, sh); } b.at(m); };
// Front with windows: n in a row on each floor, over the width w. skip: number of the one left out
const rows = (b, n, w, ys, h, z, sh, low, ry, D, skip) => { for (const y of ys) for (let i = 0; i < n; i++) { if (i === skip) continue; const x = -w / 2 + (i + 0.5) * w / n, c = Math.cos(ry), s = Math.sin(ry); win(b, x * c + (D / 2 + z) * s, y, -x * s + (D / 2 + z) * c, Math.min(1.15, w / n * 0.5), h, sh, low, ry); } };
const rail = (b, x0, x1, y, z, col, low) => { b.box('plain', (x0 + x1) / 2, y + 0.95, z, x1 - x0, 0.09, 0.12, col); b.box('plain', (x0 + x1) / 2, y + 0.12, z, x1 - x0, 0.07, 0.1, col); if (!low) for (let x = x0 + 0.1; x < x1; x += 0.24) b.box('plain', x, y + 0.15, z, 0.07, 0.82, 0.05, col); };
/** Pavilion of the park, front towards +z. o: W, D width and depth, wall, roof, sh colours, porch: posts with a balcony above, or a round one of white columns; gable: carved wood under a steep gable */
export function kosk(b, { W: w, D: d, wall, roof, sh, porch, gable }) {
  b.box('plain', 0, -2, 0, w + 0.6, 2.8, d + 0.6, 0xcfc4b0); b.box('plain', 0, 0.8, 0, w, 7.6, d, wall); for (const y of [0.8, 4.5, 8.2]) b.box('plain', 0, y, 0, w + 0.3, 0.26, d + 0.3, WHITE); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box('plain', x * w / 2, 0.8, z * d / 2, 0.42, 7.6, 0.42, WHITE);
  for (let y = 1.3; y < 8.1; y += 0.42) b.box('plain', 0, y, 0, w + 0.05, 0.035, d + 0.05, C.set(wall).multiplyScalar(0.8).getHex()); // boards
  const n = Math.round(w / 2.6) | 1, mid = n >> 1, k = Math.round(d / 2.8); rows(b, n, w - 0.8, [1.7], 2.1, 0, sh, false, 0, d, mid); rows(b, n, w - 0.8, [5.4], 2, 0, sh, false, 0, d, mid); rows(b, n, w - 0.8, [1.7, 5.4], 2, 0, sh, false, PI, d); for (const s of [1, -1]) rows(b, k, d - 0.8, [1.7, 5.4], 2, 0, sh, false, s * PI / 2, w);
  b.box('plain', 0, 8.4, 0, w + 2.6, 0.2, d + 2.6, WHITE); for (let x = -w / 2 - 0.9; x <= w / 2 + 0.9; x += 0.9) for (const z of [-1, 1]) b.box('plain', x, 8.05, z * (d / 2 + 0.6), 0.12, 0.36, 1.1, WHITE); for (let z = -d / 2; z <= d / 2; z += 0.9) for (const x of [-1, 1]) b.box('plain', x * (w / 2 + 0.6), 8.05, z, 1.1, 0.36, 0.12, WHITE); hip(b, w + 2.8, d + 2.8, 8.6, 3.2, roof); for (const x of [-0.3, 0.32]) b.box('plain', x * w, 8.8, -0.8, 0.8, 3.4, 0.8, 0xc09a80);
  const p = d / 2 + 2.4, H = 4.5; b.box('plain', 0, -2, d / 2 + 1.3, 6.4, 2.8, 2.8, 0xd8cebc); for (let i = 0; i < 5; i++) b.box('plain', 0, -2, d / 2 + 2.9 + i * 0.36, 3.6, 2.66 - i * 0.16, 0.38, 0xe0d8c8); win(b, 0, 0.9, d / 2 + 0.02, 1.5, 2.6, 0, false); win(b, 0, 4.9, d / 2 + 0.02, 1.5, 2.6, 0, false);
  if (porch) { for (const x of [-2.9, -1.1, 1.1, 2.9]) { gable ? b.box('plain', x, 0.8, p, 0.2, H - 0.8, 0.2, WHITE) : b.cyl('plain', x, 0.8, p, 0.22, 0.17, H - 0.8, WHITE, 14); if (gable) for (const s of [-1, 1]) stick(b, 'plain', [x, H - 0.9, p], [x + s * 0.6, H - 0.1, p], 0.05, WHITE); } b.box('plain', 0, H - 0.05, d / 2 + 1.25, 6.4, 0.3, 2.7, WHITE); rail(b, -3.1, 3.1, H + 0.2, p, WHITE); for (const x of [-3.1, 3.1]) { b.box('plain', x, H + 1.1, d / 2 + 1.2, 0.1, 0.09, 2.4, WHITE); for (let z = 0.2; z < 2.4; z += 0.24) b.box('plain', x, H + 0.3, d / 2 + z, 0.05, 0.85, 0.07, WHITE); } }
  if (gable) { const y = 8.3, g = d / 2 + 2.5; b.geom('plain', tri([[-3.3, 0, 0], [3.3, 0, 0], [0, 3.1, 0]]), b.local(0, y, g - 0.35), wall); for (const s of [-1, 1]) { b.box('plain', s * 1.95, y + 1.42, g - 2.4, 4.9, 0.16, 5.4, roof, 0, 1, 0, -s * 0.74); b.box('plain', s * 1.95, y + 1.28, g + 0.3, 4.9, 0.3, 0.1, WHITE, 0, 1, 0, -s * 0.74); for (let i = 0; i < 9; i++) b.ball('plain', s * (0.3 + i * 0.4), y + 2.86 - i * 0.365, g + 0.32, 0.13, WHITE, 1, 1, 6); for (const x of [1.2, 2.9]) b.box('plain', s * x, H + 0.2, p, 0.18, 3.8, 0.18, WHITE); } win(b, 0, y + 0.5, g - 0.32, 1.1, 1.2, 0, false); }
}
/** Wooden villa on the shore, front towards +z and the water: two rows of tall windows, a bay on brackets, a boat house below. low: for the other side */
export function yali(b, w, wall, roof, low) {
  const d = 11; b.box('plain', 0, -4, 0.4, w + 1, 4.6, d + 1.6, 0xc8c0b0); b.box('plain', 0, 0.6, 0, w, 8.2, d, wall); for (const y of [0.6, 4.6, 8.6]) b.box('plain', 0, y, 0, w + 0.3, 0.24, d + 0.3, WHITE); const n = Math.round(w / 2.1); rows(b, n, w - 0.8, [1.4, 5.3], 2.4, 0, 0, low, 0, d); if (!low) rows(b, n, w - 0.8, [1.4, 5.3], 2.4, 0, 0, low, PI, d); if (!low) for (const s of [1, -1]) rows(b, 4, d - 1, [1.4, 5.3], 2.3, 0, 0, low, s * PI / 2, w);
  b.box('plain', 0, 4.7, d / 2 + 0.7, w * 0.36, 4.1, 1.8, wall); for (let i = 0; i < 4; i++) win(b, (i - 1.5) * w * 0.085, 5.3, d / 2 + 1.62, 0.85, 2.4, 0, low); for (const s of [-1, 1]) b.box('plain', s * w * 0.17, 3.7, d / 2 + 0.7, 0.24, 1.1, 1.4, WHITE, 0, 1, 0.5); b.box('plain', 0, 8.8, 0.2, w + 2, 0.2, d + 2.4, WHITE); hip(b, w + 2.2, d + 2.6, 9, 2.8, roof); b.box('plain', w * 0.24, 9, -1, 0.7, 3, 0.7, 0xb08a74);
}

/** Things far apart in one piece for each paint: from up here all of it is in view anyway */
export function whole(c, fn) { const B = new Batch(), cut = (l) => l.a.slice(0, l.length); fn(B); for (const k in B.b) { const G = B.b[k], m = new THREE.Mesh(buffers({ position: cut(G.p), normal: cut(G.n), color: cut(G.c) }), PAINT[k]); m.name = 'shore'; c.g.add(m); } }

// ---- By the pond and on the grass ----------------------------------------------------
export function swan(b) {
  const A = 0xfaf8f0, E = (x, y, z, w, h, l, col, rx = 0) => b.geom('plain', new THREE.SphereGeometry(1, 14, 9).toNonIndexed(), b.local(x, y, z, rx, 0, 0, w, h, l), col); E(0, 0.2, 0, 0.27, 0.25, 0.52, A); for (const s of [-1, 1]) E(s * 0.15, 0.36, 0.1, 0.15, 0.19, 0.46, A, 0.18); E(0, 0.34, 0.5, 0.1, 0.07, 0.2, A, 0.5);
  const N = [[0.32, -0.42], [0.55, -0.56], [0.8, -0.55], [1.02, -0.44], [1.16, -0.44], [1.22, -0.55]]; for (let i = 0; i + 1 < N.length; i++) { stick(b, 'plain', [0, N[i][0], N[i][1]], [0, N[i + 1][0], N[i + 1][1]], 0.085 - i * 0.008, A, 0.077 - i * 0.008, 9); b.ball('plain', 0, N[i + 1][0], N[i + 1][1], 0.077 - i * 0.008, A, 1, 1, 9); } E(0, 1.2, -0.6, 0.065, 0.065, 0.11, A, 0.25); E(0, 1.15, -0.72, 0.03, 0.028, 0.09, 0xe8701c, 0.35); b.ball('plain', 0, 1.2, -0.68, 0.035, 0x181410, 1, 1, 7);
}
// Checked blanket with tea from the samovar, glasses, bread rings, fruit and a basket
export function picnic(b, r, col) {
  for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) b.box('plain', -1.4 + i * 0.4, 0.02, -1 + k * 0.4, 0.4, 0.03, 0.4, (i + k) % 2 ? col : i % 2 ? 0xf6f0e4 : C.set(col).lerp(new THREE.Color(0xf6f0e4), 0.5).getHex());
  b.cyl('metal', 0.3, 0.05, 0.1, 0.1, 0.15, 0.1, 0xd8b060, 12); b.cyl('metal', 0.3, 0.15, 0.1, 0.15, 0.13, 0.24, 0xe0b868, 14); b.cyl('metal', 0.3, 0.39, 0.1, 0.09, 0.05, 0.08, 0xd8b060, 10); b.ball('gloss', 0.3, 0.54, 0.1, 0.09, 0xf4f0ea, 1, 0.9, 10); stick(b, 'gloss', [0.38, 0.52, 0.1], [0.5, 0.6, 0.1], 0.02, 0xf4f0ea); for (const [x, z] of [[-0.2, 0.35], [0.7, 0.45], [0.75, -0.3], [-0.05, -0.35]]) { b.cyl('gloss', x, 0.05, z, 0.07, 0.07, 0.01, 0xf4f0ea, 10); b.cyl('gloss', x, 0.06, z, 0.028, 0.036, 0.09, 0xc04818, 8); }
  b.cyl('gloss', -0.6, 0.05, 0, 0.24, 0.26, 0.03, 0xf0ece4, 14); for (let i = 0; i < 2; i++) b.torus('gloss', -0.68 + i * 0.16, 0.11 + i * 0.03, 0, 0.1, 0.035, 0xb06a28, 1, 0, PI / 2, 8); b.cyl('gloss', 0.1, 0.05, -0.7, 0.2, 0.22, 0.03, 0xf0ece4, 14); for (let i = 0; i < 6; i++) b.ball('gloss', 0.1 + Math.cos(i) * 0.09, 0.12, -0.7 + Math.sin(i) * 0.09, 0.05, r.pick([0xe03a2a, 0xf0a020, 0x8ab030]), 1, 1, 7);
  b.box('plain', -1, 0.05, -0.7, 0.55, 0.26, 0.38, 0xb08048); for (let i = 0; i < 3; i++) b.box('plain', -1, 0.09 + i * 0.08, -0.7, 0.57, 0.02, 0.4, 0x8a5c30); b.torus('plain', -1, 0.3, -0.7, 0.24, 0.02, 0x8a5c30, 1, 0, 0, 14);
}
// Water that jumps down over rocks: h metres high, w wide, foot at the origin, towards +z
export function rocks(b, r, w, h) { for (let i = 0; i < 46; i++) { const t = r(), x = (r() - 0.5) * w * 2.6, side = Math.abs(x) > w * 0.55, y = t * h * (side ? 1.05 : 0.9), s = r.range(0.5, 1.15); b.geom('stone', new THREE.IcosahedronGeometry(1, 1), b.local(x, y - 0.2, -y * 0.75 - (side ? -0.3 : 0.5) + r() * 0.5, r() * 6, r() * 6, 0, s * 1.2, s * 0.85, s), r() < 0.5 ? 0xb8b0a0 : 0x948c80); } }
