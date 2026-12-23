// The racing car that a kart turns into in Miniatur Wunderland: long nose, wings, halo and slick tyres, drawn in code.
// Same format as the modelled karts (models.js), so it wears the same paint. Metres, front towards -z, no team's livery.
import * as THREE from '../vendor/three.module.min.js';
import { TAU, clamp } from './util.js';

const PAINT = 32, TRIM = 64; // which of the driver's colours goes on top
const FIN = { paint: [70, 0, PAINT, 100], trim: [70, 0, TRIM, 100], carbon: [95, 30, 0, 60], black: [150, 0, 0, 0], tyre: [205, 0, 0, 0], metal: [70, 200, 0, 0], lamp: [80, 0, 0, 190], fairy: [80, 0, 0, 165] };
class Shape {
  constructor() { this.p = []; this.c = []; this.m = []; this.ix = []; }
  // rings: closed outlines of the same number of points. look(i, j) gives [finish, colour] for each point.
  loft(rings, look, caps = 3) {
    const at = this.p.length / 3, n = rings[0].length, ix = [], mid = [0, 0, 0], put = (q, i, j) => { const [f, col, ao = 1] = look(i, j), C = new THREE.Color(col).convertLinearToSRGB(); this.p.push(...q); this.c.push(C.r * 255, C.g * 255, C.b * 255, ao * 255); this.m.push(...FIN[f]); return this.p.length / 3 - 1; };
    rings.forEach((R, j) => { for (let i = 0; i <= n; i++) { const q = R[i % n]; put(q, i % n, j); for (let k = 0; k < 3; k++) mid[k] += q[k] / (rings.length * (n + 1)); } });
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    for (const e of [0, 1]) if (caps >> e & 1) { const R = rings.at(-e), j = e ? rings.length - 1 : 0, v = R.map((q, i) => put(q, i, j)); for (let i = 1; i + 1 < n; i++) ix.push(v[0], ...(e ? [v[i], v[i + 1]] : [v[i + 1], v[i]])); }
    let out = 0; const P = (i, k) => this.p[i * 3 + k] - mid[k]; for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]].map((i) => new THREE.Vector3(P(i, 0), P(i, 1), P(i, 2))); out += a.dot(b.cross(c)); }
    for (let t = 0; t < ix.length; t += 3) this.ix.push(ix[t], ...(out > 0 ? [ix[t + 1], ix[t + 2]] : [ix[t + 2], ix[t + 1]]));
    return this;
  }
  // A smooth hull through stations [z, half width, bottom, top, middle x], e: how square its section is.
  // look: one finish, or a function of the way along the hull and round it (0 to 1, the top is at 0.25).
  hull(list, look, seg, steps, e = 2.6, caps = 3) {
    const cr = list[0].map((_, k) => (t) => { const i = clamp(Math.floor(t), 0, list.length - 2), f = t - i, a = list[Math.max(0, i - 1)][k], b = list[i][k], c = list[i + 1][k], d = list[Math.min(list.length - 1, i + 2)][k]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }), rings = [];
    for (let j = 0; j <= steps; j++) { const [z, w, y0, y1, x = 0] = cr.map((q) => q((j / steps) * (list.length - 1))); rings.push(Array.from({ length: seg }, (_, i) => { const a = (i / seg) * TAU, c = Math.cos(a), s = Math.sin(a); return [x + Math.sign(c) * Math.abs(c) ** (2 / e) * w, (y0 + y1) / 2 + Math.sign(s) * Math.abs(s) ** (2 / e) * (y1 - y0) / 2, z]; })); }
    return this.loft(rings, typeof look === 'function' ? (i, j) => look(j / steps, i / seg) : () => look, caps);
  }
  tube(path, r, look, n = 6) { const U = new THREE.Vector3(0, 1, 0), v = path.map((q) => new THREE.Vector3(...q)); return this.loft(v.map((q, i) => { const t = v[Math.min(v.length - 1, i + 1)].clone().sub(v[Math.max(0, i - 1)]).normalize(), a = (Math.abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : U.clone()).cross(t).normalize(), b = t.clone().cross(a); return Array.from({ length: n }, (_, k) => { const h = (k / n) * TAU; return q.clone().addScaledVector(a, Math.cos(h) * r).addScaledVector(b, Math.sin(h) * r).toArray(); }); }), () => look); }
  // Wing blade across the car: section from the front edge to the back edge, cambered, tips may droop.
  blade(x0, x1, z, y, chord, rise, look, n = 8) { const S = [[0, 0], [0.25, 0.035], [0.6, 0.03], [1, 0.006], [0.6, 0.002], [0.25, -0.004]]; return this.loft(Array.from({ length: n + 1 }, (_, j) => { const u = j / n, x = x0 + (x1 - x0) * u; return S.map(([q, h]) => [x, y(x) + h + rise * q * q, z(x) + chord * q]); }), () => look); }
  plate(x, t, pts, look) { return this.loft([-t, t].map((d) => pts.map(([z, y]) => [x + d, y, z])), () => look); }
  // Turned round the wheel's axle: profile [x, radius].
  turn(prof, n, look) { return this.loft(prof.map(([x, r]) => Array.from({ length: n }, (_, i) => [x, Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r])), (i, j) => look(i, j), 0); }
  done() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(a, n); g.setAttribute('position', f(new Float32Array(this.p), 3)); g.setIndex(this.ix); g.computeVertexNormals(); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aMat', f(new Uint8Array(this.m), 4)); g.computeBoundingSphere();
    // the first and last point of a ring share a place: one smooth normal for both, no seam along the hull
    const N = g.attributes.normal, seen = new Map(); for (let i = 0; i < N.count; i++) { const k = [0, 1, 2].map((q) => Math.round(this.p[i * 3 + q] * 1e4)).join() + ',' + Math.round(this.m[i * 4]), o = seen.get(k); if (o === undefined) seen.set(k, i); else { const a = new THREE.Vector3().fromBufferAttribute(N, o), b = new THREE.Vector3().fromBufferAttribute(N, i); if (a.dot(b) > 0.5) { a.add(b).normalize(); N.setXYZ(o, a.x, a.y, a.z); N.setXYZ(i, a.x, a.y, a.z); } } }
    // the number formats of the modelled karts, so that both are drawn by the same programs
    const q = new Int16Array(N.count * 4); for (let i = 0; i < N.count; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = Math.round(N.array[i * 3 + k] * 32767); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.setAttribute('uv', new THREE.Float16BufferAttribute(new Uint16Array(N.count * 2), 2));
    return g;
  }
}

function body(q) { // q: 1 fine, 0 for rivals further away
  const s = new Shape(), seg = q ? 28 : 14, W = 0xffffff, paint = ['paint', W], trim = ['trim', W], carbon = ['carbon', 0x15171a], black = ['black', 0x0c0d0f], C = 1 + q;
  // nose and cockpit cowl, with a stripe of the second colour along the top
  s.hull([[-2.12, 0.075, 0.17, 0.25], [-1.85, 0.115, 0.16, 0.335], [-1.4, 0.17, 0.14, 0.45], [-0.95, 0.245, 0.11, 0.55], [-0.6, 0.32, 0.09, 0.615], [-0.36, 0.375, 0.08, 0.64]], (u, a) => (Math.abs(a - 0.25) < 0.04 ? trim : paint), seg, 10 * C);
  // tub: outer skin, padded rim, dark inside
  const U = [[0, 0.08, 0], [0.34, 0.08, 0], [0.42, 0.16, 0], [0.43, 0.34, 0], [0.41, 0.52, 0], [0.375, 0.585, 1], [0.33, 0.575, 1], [0.31, 0.4, 2], [0.28, 0.16, 2], [0, 0.14, 2]], ring = [...U, ...U.slice(1, -1).reverse().map(([x, y, k]) => [-x, y, k])], Z = [[-0.37, 0.88, 1.09], [-0.25, 0.94, 1.03], [0, 1, 1], [0.28, 1, 1.02], [0.5, 0.94, 1.1]];
  s.loft(Z.map(([z, a, b]) => ring.map(([x, y]) => [x * a, 0.08 + (y - 0.08) * b, z])), (i) => [paint, black, black][ring[i][2]], 0); s.hull([[0.3, 0.12, 0.3, 0.86], [0.36, 0.14, 0.2, 0.9], [0.46, 0.15, 0.2, 0.9]], black, 12, 4, 3); // headrest
  // engine cover with the air intake over the driver, and the spine that runs back to the wing
  s.hull([[0.44, 0.405, 0.08, 0.63], [0.75, 0.36, 0.08, 0.6], [1.15, 0.24, 0.1, 0.5], [1.5, 0.13, 0.14, 0.42], [1.86, 0.075, 0.2, 0.36]], paint, seg, 7 * C);
  s.hull([[0.44, 0.125, 0.5, 1.0], [0.6, 0.12, 0.45, 1.02], [0.9, 0.085, 0.4, 0.92], [1.3, 0.045, 0.35, 0.7], [1.7, 0.02, 0.32, 0.5]], (u, a) => (Math.abs(a - 0.25) < 0.17 ? trim : paint), seg, 7 * C, 2.2); s.hull([[0.425, 0.1, 0.8, 0.98], [0.445, 0.1, 0.8, 0.98]], black, 14, 1, 2);
  for (const d of [-1, 1]) {
    s.hull([[-0.2, 0.17, 0.2, 0.5, d * 0.57], [-0.1, 0.19, 0.16, 0.52, d * 0.57], [0.35, 0.19, 0.12, 0.5, d * 0.55], [0.85, 0.15, 0.1, 0.42, d * 0.43], [1.35, 0.06, 0.1, 0.3, d * 0.25]], (u, a) => (Math.abs(a - (d > 0 ? 0.93 : 0.57)) < 0.04 ? trim : paint), seg, 8 * C, 3.2); s.hull([[-0.215, 0.14, 0.245, 0.465, d * 0.57], [-0.195, 0.14, 0.245, 0.465, d * 0.57]], black, 16, 1, 3.2); // side pod and its mouth
    // front wing: main plane, two flaps, end plate; mirror; suspension arms
    const y = (x) => 0.085 + 0.05 * Math.max(0, 1 - Math.abs(x) / 0.25), z = (x) => -2.2 + Math.abs(x) * 0.2; for (const [k, [dz, dy, ch, up, l]] of [[0, 0, 0.24, 0.03, carbon], [0.17, 0.045, 0.17, 0.06, paint], [0.29, 0.11, 0.13, 0.07, trim]].entries()) s.blade(d * (k ? 0.17 : 0), d * 0.86, (x) => z(x) + dz, (x) => y(x) + dy, ch, up, l, q ? 8 : 3);
    s.plate(d * 0.87, 0.008, [[-2.06, 0.05], [-1.55, 0.05], [-1.53, 0.27], [-1.72, 0.29], [-2.04, 0.15]], paint); s.tube([[d * 0.36, 0.56, -0.42], [d * 0.55, 0.66, -0.4]], 0.01, carbon, 5); s.hull([[-0.43, 0.075, 0.63, 0.71, d * 0.6], [-0.36, 0.08, 0.62, 0.72, d * 0.6]], paint, 10, 2, 4);
    for (const [a, b, c, y0, y1, w] of [[-1.7, -1.34, 0.15, 0.36, 0.37, 0.68], [-1.05, -1.3, 0.22, 0.4, 0.37, 0.68], [-1.62, -1.34, 0.15, 0.2, 0.2, 0.68], [-1.0, -1.3, 0.22, 0.16, 0.2, 0.68], [0.75, 1.05, 0.33, 0.4, 0.38, 0.62], [1.4, 1.12, 0.14, 0.34, 0.38, 0.62], [0.8, 1.05, 0.32, 0.16, 0.2, 0.62], [1.45, 1.1, 0.13, 0.2, 0.2, 0.62]]) s.tube([[d * c, y0, a], [d * w, y1, b]], 0.016, carbon, q ? 6 : 4);
    // rear wing: end plates, and the halo's legs
    s.plate(d * 0.56, 0.01, [[1.58, 0.3], [2.02, 0.42], [2.12, 0.62], [2.12, 0.96], [1.66, 0.96], [1.6, 0.7]], paint); s.plate(d * 0.572, 0.004, [[1.72, 0.8], [2.08, 0.8], [2.08, 0.92], [1.72, 0.92]], trim); s.plate(d * 0.035, 0.008, [[1.62, 0.3], [1.86, 0.32], [1.9, 0.82], [1.74, 0.82]], carbon);
  }
  s.loft([[-0.62, 0.3], [-0.45, 0.62], [0.2, 0.78], [1.0, 0.7], [1.35, 0.5], [1.75, 0.46]].map(([z, w]) => [[-w, 0.045, z], [w, 0.045, z], [w, 0.075, z], [-w, 0.075, z]]), () => carbon); // floor
  s.blade(-0.555, 0.555, () => 1.68, () => 0.8, 0.27, 0.05, carbon, 6); s.blade(-0.555, 0.555, () => 1.9, () => 0.865, 0.2, 0.1, trim, 6); s.blade(-0.55, 0.55, () => 1.72, () => 0.36, 0.2, 0.06, carbon, 4); s.tube([[0, 0.4, 1.6], [0, 0.41, 1.98]], 0.062, ['metal', 0x8a8076], 12); s.hull([[1.96, 0.045, 0.2, 0.33], [2.0, 0.045, 0.2, 0.33]], ['lamp', 0xff2010], 8, 1, 4); // exhaust, rain light
  const H = Array.from({ length: 17 }, (_, i) => { const u = (i / 16) * 2 - 1, a = u * 1.95; return [Math.sin(a) * 0.36 * (Math.abs(u) > 0.85 ? 1.03 : 1), 0.93 - 0.3 * Math.max(0, Math.abs(u) - 0.62) ** 1.4 / 0.257, 0.02 - Math.cos(a) * 0.4 + Math.max(0, Math.abs(u) - 0.5) * 0.5]; }); s.tube(H, 0.027, black, q ? 9 : 5); s.tube([[0, 0.62, -0.5], [0, 0.78, -0.45], [0, 0.925, -0.38]], 0.022, black, 7); // halo
  if (q) for (let i = 1; i < 16; i++) s.hull([[H[i][2] - 0.016, 0.014, H[i][1] + 0.024, H[i][1] + 0.052, H[i][0]], [H[i][2] + 0.016, 0.014, H[i][1] + 0.024, H[i][1] + 0.052, H[i][0]]], ['fairy', [0xffb050, 0xff5040, 0x60d070, 0x60a0ff][i % 4]], 5, 1, 2); // the fairy lights came along
  return s.done();
}
function wheel(q, R, w) { // slick tyre with a coloured band, dark rim with a ring of the car's colour. Outside: +x
  const s = new Shape(), n = q ? 36 : 18, h = w / 2, black = ['tyre', 0x15161a], rim = ['metal', 0x6a6e74]; s.turn([[-h * 0.8, R * 0.55], [-h, R * 0.72], [-h, R * 0.9], [-h * 0.82, R * 0.985], [-h * 0.4, R], [h * 0.4, R], [h * 0.82, R * 0.985], [h, R * 0.9], [h, R * 0.84]], n, () => black); s.turn([[h, R * 0.84], [h * 1.005, R * 0.76]], n, (i) => (i % (n / 2) < n * 0.42 ? ['tyre', 0xe8c020] : black)); s.turn([[h * 1.005, R * 0.76], [h, R * 0.68], [h * 0.88, R * 0.62]], n, () => black); s.turn([[h * 0.88, R * 0.62], [h * 0.8, R * 0.56]], n, () => ['trim', 0xffffff]); s.turn([[h * 0.8, R * 0.56], [h * 0.62, R * 0.3], [h * 0.8, R * 0.16], [h * 0.95, R * 0.1], [h * 0.95, 0.001]], n, (i, j) => (j > 1 ? ['metal', 0xe0e4e8] : i % 6 < 3 ? rim : ['black', 0x050506])); s.turn([[-h * 0.8, R * 0.55], [-h * 0.6, 0.001]], n, () => rim);
  return s.done();
}
const FRONT = [0.31, 0.3], REAR = [0.33, 0.38];
export const RACER = { wheels: [[-0.8, FRONT[0], -1.32], [0.8, FRONT[0], -1.32], [-0.78, REAR[0], 1.08], [0.78, REAR[0], 1.08]], sit: -0.1 };
export const racer = () => ({ groups: { body: [body(1), body(0)], wf: [wheel(1, ...FRONT), wheel(0, ...FRONT)], wr: [wheel(1, ...REAR), wheel(0, ...REAR)] } });
