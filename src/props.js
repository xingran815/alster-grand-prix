// Reusable things to put beside the road. In local space: +x is right of travel, +y up, -z ahead.
import * as THREE from '../vendor/three.module.min.js';
import { Batch } from './gfx.js';
import { TAU } from './util.js';
const V = new THREE.Vector3();

// Puts a modelled prop at the current place of the batch.
const at = (b, name, k = 1, ry = 0, o) => { b.ctx.prop(name, b.local(0, 0, 0, 0, ry, 0, k, k, k), o); return b; };
export const FAIRY = [0xffd28a, 0xffb050, 0xffe2b0], MIXED = [0xff4030, 0xffd060, 0x40c060, 0x4080ff, 0xffd060];

export function lamp(b, dir, h = 6.7) { return at(b, 'lamp', h / 6.7, dir > 0 ? Math.PI : 0); }
export function garland(b, x0, x1, y, r, motif = 'star') { // street-spanning lights
  const n = 26; b.string([x0, y + 1.2, 0], [x1, y + 1.2, 0], n, 1.3, FAIRY, 0.24, 1.8); b.string([x0, y, 0], [x1, y, 0], n, 1.8, FAIRY, 0.2, 1.4);
  const cx = (x0 + x1) / 2, cy = y - 1.3, k = 12;
  for (let i = 0; i < k; i++) { const a = (i / k) * TAU, R = motif === 'star' ? (i % 2 ? 0.55 : 1.35) : 1; b.light(cx + Math.sin(a) * R, cy + Math.cos(a) * R, 0, 0.42, motif === 'star' ? 0xfff0c8 : 0xff6040, 2, r()); }
}
// A tree of any height; `lights` winds a chain of bulbs around it.
export function fir(b, h = 7, lights = true, r = Math.random) {
  at(b, 'fir', h / 7.1, r() * 6);
  if (lights) for (let i = 0; i < h * (h > 12 ? 34 : 9); i++) { const t = 1 - Math.sqrt(r()), a = r() * TAU + t * 20, R = h * 0.33 * (1 - t) + 0.05; b.light(Math.cos(a) * R, h * (0.14 + t * 0.82), Math.sin(a) * R, h > 12 ? 0.3 : 0.17, FAIRY[i % 3], 1.6, r()); }
  if (h > 12) b.ctx.lampList.push({ p: new THREE.Vector3().setFromMatrixPosition(b.m).add(V.set(0, 6, 0)), color: new THREE.Color(0xffc880).multiplyScalar(1.4), r: h * 0.45 });
}
// Summer crown: boughs of leafy twigs with air between them. Normals point away from the middle of bough and tree, so that light rolls over it.
export function crown(b, h, r, y = 0.66, R = 0.33, tints = [0x3f7030, 0x4d8238, 0x5d9444, 0x376628], N = 84) {
  const c = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3(), o = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1), Z = new THREE.Quaternion(), T = new THREE.Quaternion(), M4 = new THREE.Matrix4(), K = 8, a0 = r() * TAU;
  for (let l = 0; l < K; l++) { // the last bough is the top
    const a = a0 + l * 2.4 + r() * 0.7, d = l === K - 1 ? 0.12 : 0.5 + r() * 0.28, v = l === K - 1 ? 0.62 : -0.42 + ((l * 3) % 7) / 7 * 0.85 + r() * 0.12, L = 0.4 + r() * 0.2, tint = r.pick(tints); o.set(Math.cos(a) * d * Math.sqrt(1.15 - v * v), v, Math.sin(a) * d * Math.sqrt(1.15 - v * v)).multiplyScalar(h * R);
    for (let i = 0; i < N / K; i++) {
      const u = r() * 2 - 1, e = r() * TAU, k = Math.sqrt(1 - u * u), t = Math.cbrt(r()); n.set(Math.cos(e) * k, u * 0.72 + 0.1, Math.sin(e) * k); c.copy(n).multiplyScalar(h * R * L * (0.35 + 0.75 * t)).add(o); const s = h * R * (0.24 + r() * 0.17), out = Math.min(1.1, c.length() / (h * R));
      Z.setFromUnitVectors(up, q.copy(n).multiplyScalar(0.7).add(V.set(r() - 0.5, r() * 0.9 - 0.2, r() - 0.5)).normalize()).multiply(T.setFromAxisAngle(up, r() * TAU)); const g = new THREE.PlaneGeometry(2, 2).toNonIndexed().applyMatrix4(M4.compose(c, Z, V.set(s, s, s))), p = g.attributes.position, m = g.attributes.normal;
      for (let j = 0; j < 6; j++) { q.fromBufferAttribute(p, j).lerp(c, 0.5); V.copy(q).sub(o).normalize().multiplyScalar(0.7); q.normalize().add(V).normalize(); m.setXYZ(j, q.x, q.y * 0.8 + 0.25, q.z); } b.geom('leaf', g, b.local(0, h * y, 0), tint, (0.34 + 0.5 * out + 0.22 * n.y * t) * (0.88 + r() * 0.24));
    }
  }
}
// Leafless street linden; with o.leaf a green one.
export function bare(b, h = 9, r = Math.random, o = {}) {
  at(b, 'linden', h / 11, r() * 6, o.leaf ? { snow: false } : undefined);
  if (o.leaf) crown(b, h, r, 0.64, 0.36, undefined, 190);
  else if (o.lights) for (let i = 0; i < h * 9; i++) { const a = r() * TAU, q = r(), R = h * 0.33 * Math.sqrt(q); b.light(Math.cos(a) * R, h * (0.66 + (r() - 0.45) * 0.56 * (1 - q * 0.6)), Math.sin(a) * R, 0.2, o.lights === true ? 0xffdca0 : o.lights, 1.5, r()); }
}
export function car(b, col, snow = 1, o = {}) { return at(b, snow > 0.9 && !o.lights ? 'carsnow' : o.taxi ? 'taxi' : 'car', 1, 0, { color: col, snow: snow > 0, lights: !!o.lights }); }
let _st = 0; export function stall(b, w = 5.8) { return at(b, 'stall' + (_st++ % 3), w / 5.8); }
export function snowman(b, s = 1) { b.ball('snow', 0, 0.55 * s, 0, 0.62 * s, 0xffffff); b.ball('snow', 0, 1.35 * s, 0, 0.45 * s, 0xffffff); b.ball('snow', 0, 1.98 * s, 0, 0.3 * s, 0xffffff); b.cyl('plain', 0, 2.2 * s, 0, 0.24 * s, 0.22 * s, 0.35 * s, 0x15171c, 10); b.cyl('plain', 0, 2.18 * s, 0, 0.38 * s, 0.38 * s, 0.05 * s, 0x15171c, 10); b.cone('plain', -0.3 * s, 1.95 * s, 0, 0.06 * s, 0.1, 0xff7a20, 6); b.torus('plain', 0, 1.7 * s, 0, 0.32 * s, 0.09 * s, 0xc0281e, 1, 0, Math.PI / 2, 12); }

// ---- Landmarks (modelled in buildings.js) ------------------------------------
export const land = (b, name, ...size) => b.ctx.land(name, b.m, ...size);
export function clock(b, x, y, z, r, ry = 0) { const m = b.m.clone(); b.at(b.local(x, y, z, 0, ry, 0).clone()); b.cyl('glow', 0, 0, 0, r, r, 0.12, 0xfff0cc, 24, 1.5, Math.PI / 2); b.torus('metal', 0, 0, 0.1, r, r * 0.09, 0xc9a24a, 1, 0, 0, 24); for (let i = 0; i < 12; i++) b.box('plain', Math.sin(i * TAU / 12) * r * 0.8, Math.cos(i * TAU / 12) * r * 0.8 - r * 0.06, 0.14, r * 0.06, r * 0.13, 0.04, 0x14100c); b.box('plain', 0, 0, 0.16, r * 0.08, r * 0.68, 0.04, 0x14100c, 0, 1, 0, 0.3); b.box('plain', 0, 0, 0.17, r * 0.1, r * 0.46, 0.04, 0x14100c, 0, 1, 0, -1.9); b.at(m); }

export function wheel(group, r = 26) { // Dom fair wheel; returns the spinning part
  const B = new Batch(), n = 18; for (const z of [-1.6, 1.6]) { B.torus('metal', 0, 0, z, r, 0.3, 0xdfe6ea, 1, 0, 0, 48); B.torus('metal', 0, 0, z, r * 0.6, 0.18, 0xdfe6ea, 1, 0, 0, 36); for (let i = 0; i < n; i++) B.box('metal', 0, 0, z, 0.18, r, 0.18, 0xdfe6ea, 0, 1, 0, (i / n) * TAU); }
  for (let i = 0; i < n; i++) for (let k = 1; k < 13; k++) { const a = (i / n) * TAU, q = (k / 13) * r; B.light(Math.sin(a) * q, Math.cos(a) * q, 1.9, 5, [0xff3050, 0xffc040, 0x40a0ff][(i + (k >> 2)) % 3], 2.4, Math.random()); } for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; B.light(Math.sin(a) * r, Math.cos(a) * r, 1.9, 6.5, i % 2 ? 0xffe0a0 : 0xffffff, 2.4, i / 90); }
  const spin = new THREE.Group(); B.build(spin, false); group.add(spin); const cab = new THREE.Group(); spin.add(cab); const c = new Batch(), one = new THREE.Group(), m4 = new THREE.Matrix4(); c.cyl('gloss', 0, -2.4, 0, 1.2, 1.35, 1.1, 0xffffff, 10); c.cone('snow', 0, -0.7, 0, 1.6, 0.7, 0xffffff, 10); c.build(one); const cabs = one.children.map((q) => { const I = new THREE.InstancedMesh(q.geometry, q.material, n); I.frustumCulled = false; for (let i = 0; i < n; i++) I.setColorAt(i, new THREE.Color(q.name === 'gloss' ? [0xc8322a, 0xe8b23a, 0x2a62b8][i % 3] : 0xffffff)); cab.add(I); return I; });
  const S = new Batch(); for (const x of [-1, 1]) for (const z of [-3, 3]) S.box('metal', x * r * 0.24, -r - 4, z, 0.8, r + 5.5, 0.8, 0xc8322a, 0, 1, 0, x * 0.235); S.build(group);
  return (t) => { const w = t * 0.12; spin.rotation.z = w; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; m4.makeRotationZ(-w).setPosition(Math.sin(a) * r, Math.cos(a) * r, 0); for (const I of cabs) I.setMatrixAt(i, m4); } for (const I of cabs) I.instanceMatrix.needsUpdate = true; };
}

export { thrift, hull, tug, launch, steamer, rib, ferry, rickmer, capSanDiego, cruise, containerShip, portCrane } from './ships.js';
