// Ground, quays and street furniture for the stretches by the Bosphorus.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q } from '../../gfx.js';
import { smooth } from '../../util.js';
import { stick } from './kit.js';

const PI = Math.PI, V = new THREE.Vector3(), IRON = 0x24332f, BRASS = 0xc09a48;

// Frame of the first metres of a stretch: X to the right, f ahead. loc(s, x): where a spot beside the road lies in it.
export function frame(c) {
  const F0 = c.mat(0, 0, 0, 0, true).clone(), inv = F0.clone().invert(); return { F0, inv, on: () => c.b.at(F0), at: (X, f, y = 0, ry = 0) => F0.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(X, y, -f)), loc: (s, x) => { const e = V.setFromMatrixPosition(c.mat(s, x, 0)).applyMatrix4(inv); return [e.x, -e.z]; } };
}
// The strip beside a road that leans, out to the level ground
const W = 17;
export const hem = (c, paint, a, b, side, col, y = -0.09) => c.strip(paint, a, b, side, [[-0.6, -0.12], [3, -0.02], [6, -0.02], [9, -0.03], [12, -0.05], [W, y]], col, { step: 3 });
// Level ground with a straight-sided outline. Where the road leans into a bend [from, to, side: both sides if left out] the level stays away, and strips beside the road take over.
export function level(c, Fr, pts, bends, paint, col, y = -0.09) {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); for (const [a, b, side] of bends) {
    const h = [], add = (q, x) => h.push(new THREE.Vector2(...Fr.loc(q, x))); for (let q = a; q <= b; q += 8) add(q, side < 0 ? 0 : c.hw(q) + W - 0.5); for (let q = b; q >= a; q -= 8) add(q, side > 0 ? 0 : -c.hw(q) - W + 0.5); s.holes.push(new THREE.Path(h));
    for (const e of side ? [side] : [-1, 1]) hem(c, paint, a - 1, b + 1, e, col, y); }
  c.b.at(Fr.F0).geom(paint, new THREE.ShapeGeometry(s).toNonIndexed().rotateX(-PI / 2), c.b.local(0, y, 0), col);
}
// Water that only lies where the outline says: roads that lean into a bend may dip below its level elsewhere
export function sea(c, Fr, y, pts, col, o) { const m = c.water(y, col, o); m.geometry = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)))).rotateX(-PI / 2).applyMatrix4(Fr.F0); m.position.set(0, y, 0); return m; }
export const MILK = [[0.03, 0.27, 0.31], [0.16, 0.56, 0.54]]; // June's water, thin and thick
// Tiny plants that cloud the water: pale swirls that drift. The low sky shines in it from the fog, as the sky picture has a seam that shows on flat water. a, b: thin and thick milk, [r, g, b]; from: [thin, thick, m]: the milk at the start of the stretch with frame m, which gives way over 500 m
export function milky(sea, a, b, from) {
  const m = sea.material, hook = m.onBeforeCompile, e = from?.[2].elements, old = from ? `diffuseColor.rgb=mix(mix(vec3(${from[0]}),vec3(${from[1]}),k),diffuseColor.rgb,smoothstep(0.,500.,dot(vW.xz-vec2(${e[12].toFixed(1)},${e[14].toFixed(1)}),vec2(${(-e[8]).toFixed(5)},${(-e[10]).toFixed(5)}))));` : ''; m.envMapIntensity = 0.04; m.customProgramCacheKey = () => 'milky' + a + b + !!from; m.onBeforeCompile = (s) => { hook(s); s.fragmentShader = s.fragmentShader.replace('vec3 ic=mix(', `{ vec2 p=vW.xz; vec4 e=texture2D(uNoise,p*.0021+uTime*.0006); vec2 q=p+(e.rg-.5)*190.; float k=texture2D(uNoise,q*.0046).r*.6+texture2D(uNoise,q*vec2(.017,.011)-uTime*.002).g*.4; k=smoothstep(.34,.66,k); diffuseColor.rgb=mix(vec3(${a}),vec3(${b}),k); ${old} } vec3 milk=diffuseColor.rgb; vec3 ic=mix(`).replace('diffuseColor.rgb=mix(uCol,ic,uIce);', 'diffuseColor.rgb=milk;').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n totalEmissiveRadiance+=fogColor*(.02+.26*pow(1.-max(dot(normalize(vViewPosition),normal),0.),4.));'); };
}
// Wall of a quay along points [X, f] with the sea on the right of the way they run; rail: indices of the pieces with a balustrade
export function quay(c, Fr, pts, rail = [], top = 0) {
  for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), b = c.b.at(Fr.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, top, Math.atan2(q[1] - p[1], q[0] - p[0]))); b.box('stone', 0, -7, 0, l + 0.5, 7.0, 0.9, 0xb0a898).box('stone', 0, 0, 0, l + 0.5, 0.16, 1.2, 0xd2caba);
    if (rail.includes(i)) for (let x = -l / 2 + 1; x < l / 2; x += 3) { b.box('plain', x, 0.1, 0, 0.3, 1.1, 0.3, 0xf0e8d8); b.box('plain', x + 1.5, 0.9, 0, 3, 0.07, 0.07, 0x3a4248); b.box('plain', x + 1.5, 0.5, 0, 3, 0.05, 0.05, 0x3a4248); } else for (let x = -l / 2 + 4; x < l / 2; x += 9) b.cyl('plain', x, 0.16, 0.1, 0.2, 0.25, 0.45, 0x1c1e22, 10); }
}
// Rising ground beside the road as a grid: high(X, f) in the frame, col as [r, g, b]. keep(X, f): leaves out what belongs to a neighbour
export function rise(c, Fr, [x0, x1, f0, f1], st, high, col, keep = () => true, paint = 'lawn') {
  const buf = Fr.on().buf(paint), nx = Math.ceil((x1 - x0) / st), nf = Math.ceil((f1 - f0) / st), H = Array.from({ length: (nx + 1) * (nf + 1) }, (_, k) => high(x0 + (k % (nx + 1)) * st, f0 + Math.floor(k / (nx + 1)) * st) - 0.6), y = (i, j) => H[j * (nx + 1) + i], N = new THREE.Vector3();
  for (let i = 0; i < nx; i++) for (let j = 0; j < nf; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; if (q.every(([a, b]) => y(a, b) < -0.4) || !keep(x0 + (i + 0.5) * st, f0 + (j + 0.5) * st)) continue; N.set(y(i, j) - y(i + 1, j), st, y(i, j + 1) - y(i, j)).normalize().transformDirection(Fr.F0); for (const k of [0, 1, 2, 0, 2, 3]) { const [a, b] = q[k]; V.set(x0 + a * st, y(a, b), -(f0 + b * st)).applyMatrix4(Fr.F0); buf.p.push(V.x, V.y, V.z); buf.n.push(N.x, N.y, N.z); buf.c.push(...col); buf.t.push(0, 0); } }
}
// Slope to one side of the road. from: metres from the road to its foot, wide: metres up to the full height
export function slope(Fr, spots, side, from, wide, tall) {
  return (X, f) => { let d = 1e9, n; for (const q of spots) { const e = Math.hypot(q[0] - X, q[1] - f); if (e < d) { d = e; n = q; } } return ((X - n[0]) * (n[2] - n[0]) + (f - n[1]) * (n[3] - n[1])) * side < 0 ? 0 : tall * smooth((d - from) / wide); };
}
// Points of the road every nine metres, each with one to its right, for slope()
export const trail = (c, Fr, ranges) => ranges.flatMap(([a, b]) => Array.from({ length: Math.ceil((b - a) / 9) }, (_, i) => [...Fr.loc(a + i * 9, 0), ...Fr.loc(a + i * 9, 1)]));
// Street lamp of green iron with two glass lanterns
export function lamp(b, h = 6.4) {
  b.cyl('plain', 0, 0, 0, 0.24, 0.17, 0.9, IRON, 10); b.cyl('plain', 0, 0.9, 0, 0.09, 0.06, h - 1, IRON, 8); for (const y of [0.9, h * 0.5, h - 0.2]) b.cyl('plain', 0, y, 0, 0.14, 0.14, 0.1, BRASS, 8); b.cone('plain', 0, h + 0.2, 0, 0.09, 0.45, BRASS, 6);
  for (const e of [-1, 1]) { stick(b, 'plain', [0, h - 0.5, 0], [e * 0.8, h - 0.1, 0], 0.04, IRON); b.cyl('glow', e * 0.8, h - 0.72, 0, 0.13, 0.2, 0.55, 0xffdca0, 8, 1.3); b.cone('plain', e * 0.8, h - 0.17, 0, 0.26, 0.28, IRON, 8); b.light(e * 0.8, h - 0.45, 0, 2.1, 0xffc878, 0.9); }
}
// People in light clothes who walk to and fro beside the road
export function walkers(c, a, b, side, off, per, w, coats) { const r = c.r; for (let i = Math.round((b - a) * per * Q.crowd); i > 0; i--) { const s = r.range(a, b); c.crowd.add(c.mat(s, side * (c.hw(s) + off + r() * w), 0.15, r() < 0.5 ? 0 : PI), r.pick(coats), r.pick(coats), 0, -1, { kind: 'walk', travel: 13, summer: true }); } }
export function bench(b) { b.box('plain', 0, 0.42, 0, 1.9, 0.07, 0.5, 0x8a5a34).box('plain', 0, 0.55, -0.26, 1.9, 0.45, 0.05, 0x8a5a34); for (const x of [-0.8, 0.8]) b.box('plain', x, 0, 0, 0.08, 0.45, 0.45, 0x2a3034); }
// On a weak device shiny things share the plain paint: every paint is a drawing of its own in each square
export function thrift(c) { if (!Q.level) for (const k of ['gloss', 'metal']) if (c.b.b[k]) { const o = c.b.b[k], to = c.b.buf('plain'); for (const l in o) for (const v of o[l]) to[l].push(v); delete c.b.b[k]; } }
