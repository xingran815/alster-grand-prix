// The ground of a stretch: it reaches to the haze and ends exactly at the borders to the neighbours. Trees stand on it, old stone slabs lie on the road.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q, M, buffers, roadMaterial } from '../../gfx.js';
import * as TX from '../../textures.js';
import { Field } from '../../lean.js';
import { clamp, lerp } from '../../util.js';
import * as I from './kit.js';

const V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();

/** The mirror lies on the wet road, ahead metres before the kart. lift(s): so much higher */
export function mirror(c, ahead, lift) { const o = {}; c.mirrorY = c.T.p[c.s0][1]; c.anims.push((t, dt, s) => { if (s > -200 && s < c.len + 60) c.mirrorY = c.T.at(c.s0 + clamp(s + ahead, 0, c.len - 1), o).p[1] + (lift ? lift(s) : 0); }); }
/** How many metres a spot (x, z in the world) lies beyond the border to a neighbour: less than 0 is ours. first, last: no neighbour there */
export function borders(c) {
  const L = c.len, first = !c.i, last = !c.T.sections[c.i + 1], end = (s) => { const e = c.mat(s, 0).elements, d = c.dir(Math.min(s, L - 1)); return { x: e[12], z: e[14], dx: d.x, dz: d.z }; }, P = end(0), E = end(L);
  const start = (x, z) => (first ? -Infinity : (P.x - x) * P.dx + (P.z - z) * P.dz), stop = (x, z) => (last ? -Infinity : (x - E.x) * E.dx + (z - E.z) * E.dz);
  return { first, last, over: (x, z) => Math.max(start(x, z), stop(x, z)), cut(v) { let d = start(v[0], v[2]); if (d > 0) { v[0] += d * P.dx; v[2] += d * P.dz; } d = stop(v[0], v[2]); if (d > 0) { v[0] -= d * E.dx; v[2] -= d * E.dz; } return v; } };
}
/** Where a spot of the world lies on our road: [metres from its middle, s, height of the road's surface there, carried on to the side], asked often */
export function nearest(c) { const p = []; for (let s = 0; s <= c.len; s += 6) { const q = c.T.p[Math.min(c.T.len - 1, c.s0 + s)], d = c.dir(Math.min(s, c.len - 1)); p.push([q[0], q[2], s, d.x, d.z]); } return (x, z) => { let b = 1e18, k; for (const l of p) { const q = (l[0] - x) ** 2 + (l[1] - z) ** 2; if (q < b) { b = q; k = l; } } const d = Math.sqrt(b), s = k[2] + (x - k[0]) * k[3] + (z - k[1]) * k[4], side = (z - k[1]) * k[3] - (x - k[0]) * k[4]; return [d, k[2], c.mat(Math.max(0, Math.min(c.len - 1, s)), d < 40 ? side : 0).elements[13]]; }; }
/** Ground as a net of squares. hole(x, z): squares with a corner there are left out. H(x, z): height, tint(x, z, d): colour, fine: metres round the road where the squares are small. Outside of that they grow, up to the haze */
export function ground(c, edge, { H, tint, hole, mat = 'lawn', far = 700, fine = 130, st = 9 }) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let s = 0; s < c.len; s += 10) { const q = c.T.p[c.s0 + s]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); }
  const axis = (a, b) => { const l = []; for (let q = a - fine; q < b + fine; q += st) l.push(q); let w = st * 2, u = l[0], v = l.at(-1); while (v - b < far) { v += w; l.push(v); u -= w; l.unshift(u); w *= 1.12; } return l; }, X = axis(x0, x1), Z = axis(z0, z1), p = [], n = [], col = [], C = new THREE.Color();
  for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) { const q = [[X[i], Z[j]], [X[i], Z[j + 1]], [X[i + 1], Z[j + 1]], [X[i + 1], Z[j]]]; if (q.every(([x, z]) => edge.over(x, z) >= 0) || hole && q.some(([x, z]) => hole(x, z))) continue; const v = q.map(([x, z]) => { const e = edge.cut([x, 0, z]); e[1] = H(e[0], e[2]); return e; }), k = v.map(([x, y, z]) => { const e = 4; A.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); return [A.x, A.y, A.z]; }), t = v.map(([x, , z]) => { C.set(tint(x, z)); return [C.r, C.g, C.b]; }); for (const o of [0, 1, 2, 0, 2, 3]) { p.push(...v[o]); n.push(...k[o]); col.push(...t[o]); } }
  const m = new THREE.Mesh(buffers({ position: p, normal: n, color: col }), M[mat]); m.receiveShadow = true; m.name = 'ground'; c.g.add(m); return m;
}
/** Extra paving in the look of the road. list: squares of [x, y, z, u, v] */
export function paved(c, list, o) { const p = [], n = [], rd = [], uv = [], ix = []; for (const q of list) { const k = p.length / 3; for (const [x, y, z, u, v] of q) { p.push(x, y, z); n.push(0, 1, 0); rd.push(u, v, 0); uv.push(u / 4, v / 4); } A.set(q[1][0] - q[0][0], 0, q[1][2] - q[0][2]); B.set(q[2][0] - q[0][0], 0, q[2][2] - q[0][2]); if (A.cross(B).y > 0) ix.push(k, k + 1, k + 2, k, k + 2, k + 3); else ix.push(k, k + 2, k + 1, k, k + 3, k + 2); } const m = new THREE.Mesh(buffers({ position: p, normal: n, rd, uv }, ix), roadMaterial({ snow: 0, wet: 0, lines: 0, ...o })); m.receiveShadow = true; m.name = 'paving'; c.g.add(m); return m; }
/** Such paving beside the road, between two distances from its middle (x0, x1: functions of s) */
export const lane = (c, a, b, x0, x1, o, y = 0.005) => { const l = [], k = (s, x) => { const e = c.mat(s, x, y).elements; return [e[12], e[13], e[14], x, s + c.s0]; }; for (let s = a; s < b; s += 3) { const t = Math.min(s + 3, b); l.push([k(s, x0(s)), k(s, x1(s)), k(t, x1(t)), k(t, x0(t))]); } return paved(c, l, o); };

// ---- Slabs ---------------------------------------------------------------------------
/** Old paving, made once for each kind: polygons of dark basalt with ruts of cart wheels and grass in the joints ('basalt'), or worn blocks of brown and grey tuff with rests of reddish plaster, silt and moss ('tuff'). It repeats every 8 m along the road; across it lies once. */
const SLABS = {}; export function slabs(kind) {
  if (SLABS[kind]) return SLABS[kind]; const n = 1024, r = I.dice(kind === 'basalt' ? 511 : 977), old = kind === 'basalt', NX = old ? 13 : 14, NY = old ? 7 : 13, cell = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) cell.push([i + 0.5 + (r() - 0.5) * (old ? 0.62 : 0.1) + (old ? 0 : j % 2 * 0.5), j + 0.5 + (r() - 0.5) * (old ? 0.62 : 0.08), r(), r() - 0.5, r() - 0.5]);
  const N = 256, noise = new Float32Array(N * N); for (const [k, a] of [[8, 0.5], [32, 0.3], [128, 0.2]]) { const q = Array.from({ length: k * k }, () => r()); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * k, v = y / N * k, i = u | 0, j = v | 0, s = u - i, t = v - j, g = (a, b) => q[(b % k) * k + a % k]; noise[y * N + x] += a * lerp(lerp(g(i, j), g(i + 1, j), s), lerp(g(i, j + 1), g(i + 1, j + 1), s), t); } }
  const h = new Float32Array(n * n), id = new Uint8Array(n * n), nz = (x, y) => noise[((y % N) + N) % N * N + ((x % N) + N) % N], wide = (x, y) => { const i = x >> 2, j = y >> 2, u = (x & 3) / 4, v = (y & 3) / 4; return lerp(lerp(nz(i, j), nz(i + 1, j), u), lerp(nz(i, j + 1), nz(i + 1, j + 1), u), v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * NX + (nz(x >> 1, y >> 1) - 0.5) * 0.16, v = y / n * NY + (nz((x >> 1) + 90, (y >> 1) + 40) - 0.5) * 0.16, ci = Math.floor(u), cj = Math.floor(v); let a = 9, b = 9, w = 0; for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const m = ((j + NY) % NY) * NX + (i + NX) % NX, q = cell[m], dx = q[0] + i - (i + NX) % NX - u, dy = q[1] + j - (j + NY) % NY - v, d = old ? Math.hypot(dx, dy) : Math.max(Math.abs(dx), Math.abs(dy)); if (d < a) { b = a; a = d; w = m; } else if (d < b) b = d; }
    const e = b - a, q = cell[w], f = nz(x, y), edge = clamp((e - 0.03) / (old ? 0.2 : 0.09)), across = x / n, rut = old ? Math.exp(-(((across - 0.3) / 0.022) ** 2)) + Math.exp(-(((across - 0.7) / 0.022) ** 2)) : 0; h[y * n + x] = edge * edge * (3 - 2 * edge) * (1 + (q[3] * (x / n * NX % 1) + q[4] * (y / n * NY % 1)) * 0.3) + f * 0.12 - rut * 0.42; id[y * n + x] = w; }
  const g = TX.pen(n, n), G = TX.pen(n, n), im = g.createImageData(n, n), nm = G.createImageData(n, n), D = im.data, E = nm.data; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, o = k * 4, q = cell[id[k]], H = h[k], f = nz(x, y), g2 = nz((x * 3) | 0, (y * 3) | 0), across = Math.abs(x / n - 0.5) * 2, joint = clamp(1 - H / 0.45), v = (old ? 88 : 108) * (0.72 + q[2] * (old ? 0.42 : 0.62)) * (0.72 + f * 0.62) * (0.84 + 0.3 * g2), green = joint * clamp((across - 0.45) * 1.5 + (f - 0.5) * 1.6), warm = old ? 0.98 + q[2] * 0.12 : 1.06;
    D[o] = lerp(lerp(v * warm * (old ? 1.02 : 1.04), old ? 96 : 120, joint * 0.75), 92, green * 0.8); D[o + 1] = lerp(lerp(v * (old ? 0.99 : 0.93), old ? 82 : 100, joint * 0.75), 108, green * 0.8); D[o + 2] = lerp(lerp(v * (old ? 0.96 : 0.76), old ? 62 : 74, joint * 0.75), 46, green * 0.8); D[o + 3] = 255; 
    if (!old) { const moss = clamp((wide(x + 120, y + 280) - 0.5) * 5) * clamp((across - 0.35) * 2.2) * (0.55 + 0.45 * g2), silt = clamp((wide(x + 600, y + 40) - 0.47) * 4) * 0.6, skin = clamp((wide(x + 308, y + 800) + g2 * 0.12 - 0.62) * 9) * clamp(H * 3 - 0.6), grey = q[3] > 0.18 ? 0.55 : 0, worn = Math.exp(-(((across - 0.42) / 0.13) ** 2)) * 0.2, m = (D[o] + D[o + 1] + D[o + 2]) / 3; // moss at the walls, dried silt, plaster of crushed brick, some blocks grey, paler where one walks
      for (const [i, G, S, K, P] of [[0, 78, 128, 168, 1.05], [1, 88, 104, 118, 1], [2, 44, 72, 92, 0.93]]) D[o + i] = lerp(lerp(lerp(lerp(D[o + i], m * P, grey), S * (0.8 + 0.4 * f), silt), K * (0.7 + 0.5 * g2), skin * 0.75), G * (0.6 + 0.7 * g2), moss) * (1 + worn); }
    const at = (a, b) => h[((b + n) % n) * n + (a + n) % n], dx = (at(x - 1, y) - at(x + 1, y)) * 2.6, dy = (at(x, y - 1) - at(x, y + 1)) * 2.6, l = 1 / Math.hypot(dx, dy, 1); E[o] = 128 + dx * l * 127; E[o + 1] = 128 - dy * l * 127; E[o + 2] = 128 + l * 127; E[o + 3] = 255; }
  g.putImageData(im, 0, 0); G.putImageData(nm, 0, 0); const nt = TX.canvasTexture(G.canvas, { repeat: true, srgb: false }); return SLABS[kind] = new THREE.MeshStandardMaterial({ map: TX.canvasTexture(g.canvas, { repeat: true }), normalMap: nt, roughness: old ? 0.62 : 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
}

// ---- Trees ----------------------------------------------------------------------------
const GREEN = [0xffffff, 0xf4f8f0, 0xe8f0e8, 0xfff8ec];
const KIND = { pine: [2, (b, v, low) => I.pine(b, I.dice((v + 3) * 7919 + 13), v ? 17.5 : 19, low), [30, 42, 80]], cypress: [1, (b, v, low) => I.cypress(b, I.dice(71284), 13, low), [50, 50, 50]], oleander: [2, (b, v, low) => I.oleander(b, I.dice((v + 20) * 7919 + 13), 2.6, v ? 0xfff4f0 : 0xf0709c, low), [12, 17, 28]] };
/** Trees of a stretch: add(kind, matrix, size), then done() */
export function grove(c) {
  const r = c.r, all = {}; return { add(k, m, s) { const l = all[k] ||= Array.from({ length: KIND[k][0] }, () => []); l[Math.floor(r() * l.length)].push([m.clone().scale(V.set(s, s * r.range(0.94, 1.08), s)), r.pick(GREEN)]); },
    done() { for (const k in all) all[k].forEach((l, v) => { if (!l.length) return; const hi = I.shape((b) => KIND[k][1](b, v, 0)), lo = I.shape((b) => KIND[k][1](b, v, 1)); c.fields.push(new Field(c.g, hi.map(([g, m, n]) => { const w = lo.find((q) => q[2] === n)[0]; g.userData.low = { g: w, sh: true }; return [g, n === 'leaf' ? I.needleMat() : m, w]; }), l, true, KIND[k][2][Q.level ?? 2])); }); } };
}
