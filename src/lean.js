// Draws less without showing less: simpler shapes where only a shadow or a small reflection of them is seen,
// no shadow from what throws it out of view, and lists of plants that hold only what the camera sees.
import * as THREE from '../vendor/three.module.min.js';
import { Q, send } from './gfx.js';

// geometry.userData.low = { g, m, far, sh }: the simpler shape (and material) for the mirror, unless far is set (fine windows and lamps show in the water), and, with sh, for the shadow.
// object.userData.all: always in view, object.userData.sc: how many of its copies throw a shadow.
export const lean = { on: true, pass: 0, y: null };
const SHADOW = 1, MIRROR = 2, swapped = [], seen = THREE.Frustum.prototype.intersectsObject, F = new THREE.Frustum(), M4 = new THREE.Matrix4(), S = new THREE.Sphere(), D = new THREE.Vector3(), V = new THREE.Vector3();
const swap = (o, k, v) => { swapped.push(o, k, o[k]); o[k] = v; };
const back = () => { for (let i = swapped.length - 3; i >= 0; i -= 3) swapped[i][swapped[i + 1]] = swapped[i + 2]; swapped.length = 0; lean.pass = 0; };
// Does the shadow of a ball fall somewhere into the picture? y: also into its mirror image, whose water lies at this height.
function falls(c, r, y) {
  const out = (cy, dy) => { for (const i of [0, 1, 2, 3, 5]) { const p = F.planes[i], a = p.normal.x * c.x + p.normal.y * cy + p.normal.z * c.z + p.constant, b = a - 260 * (p.normal.x * D.x + p.normal.y * dy + p.normal.z * D.z); if (a < -r && b < -r) return true; } return false; };
  return !out(c.y, D.y) || (y !== null && !out(2 * y - c.y, -D.y));
}
THREE.Frustum.prototype.intersectsObject = function (o) {
  const u = o.userData; if (u.all ? o.count === 0 && lean.pass !== SHADOW : !seen.call(this, o)) return false; if (!lean.pass || !lean.on) return true;
  if (lean.pass === SHADOW && !u.all) { const b = o.boundingSphere ?? o.geometry.boundingSphere; S.copy(b).applyMatrix4(o.matrixWorld); if (!falls(S.center, S.radius + 3, lean.y)) return false; } // 3 m: the mirror shows the shadows of the picture before
  const l = o.geometry.userData.low; if (lean.pass === SHADOW && u.sc !== undefined) { if (!u.sc) return false; swap(o, 'count', u.sc); }
  if (l && (lean.pass === MIRROR ? !l.far : l.sh)) { swap(o, 'geometry', l.g); if (l.m && lean.pass === MIRROR) swap(o, 'material', l.m); }
  return true;
};
// May something within r metres of this spot throw a shadow into the picture before the lists are ordered again?
const AT = new THREE.Vector3(); let lit = false;
export function aimShadows(cam, sun) { cam.updateMatrixWorld(); F.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); AT.copy(sun.target.position); D.copy(sun.position).sub(AT).normalize(); lit = true; }
export function casts(x, y, z, r) { if (!lit) return true; V.set(x, y, z); const k = V.sub(AT).dot(D), q = Math.sqrt(Math.max(0, V.lengthSq() - k * k)); return q < 62 + r && falls(V.set(x, y, z), r + 9, lean.y); }
export function leanShadowPass(r, sun) {
  const m = r.shadowMap, draw = m.render; m.render = (lights, scene, cam) => {
    if (!lights.length || !(m.autoUpdate || m.needsUpdate) || lean.pass || !lean.on) return draw.call(m, lights, scene, cam);
    aimShadows(cam, sun); lean.pass = SHADOW; try { draw.call(m, lights, scene, cam); } finally { back(); }
  };
}
export function mirrorPass(draw) { lean.pass = MIRROR; try { draw(); } finally { back(); } }

// A wide cone around the picture, so that lists need no new order while the camera moves less than `step` metres.
export function cone(cam, step = 4) { const t = Math.tan(cam.fov * Math.PI / 360), a = Math.atan(t * Math.hypot(1, cam.aspect)) + 0.14, d = cam.getWorldDirection(new THREE.Vector3()), c = Math.cos(a), p = cam.position.clone(), fov = cam.fov; return { p, d, holds: (x, y, z, r) => { x -= p.x; y -= p.y; z -= p.z; const l = Math.sqrt(x * x + y * y + z * z); return l < r + step + 4 || x * d.x + y * d.y + z * d.z > l * c - r - step; }, same: (q, k) => q.position.distanceToSquared(p) < step * step && k.dot(d) > 0.9962 && q.fov < fov + 4 }; }

// The same model many times over, of which only those in view are drawn. parts: [geometry, material, simpler geometry], list: [matrix, colour], near: metres up to which the full shape is drawn.
export class Field {
  constructor(group, parts, list, shadow, near = Infinity) {
    this.group = group; this.near = near; this.shadow = shadow; let r = 0; for (const [g] of parts) { if (!g.boundingSphere) g.computeBoundingSphere(); r = Math.max(r, g.boundingSphere.center.length() + g.boundingSphere.radius); }
    this.items = list.map(([m, col]) => { const e = m.elements; return { m, c: new THREE.Color(col), x: e[12], y: e[13], z: e[14], r: r * m.getMaxScaleOnAxis() }; }); this.sets = [0, 1].map((far) => ({ n: 0, me: far && near === Infinity ? [] : parts.map(([g, mt, low]) => this.mesh(far ? low || g : g, mt)) }));
  }
  mesh(g, mt) { const I = new THREE.InstancedMesh(g, mt, this.items.length); I.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.items.length * 3).fill(1), 3); for (const a of [I.instanceMatrix, I.instanceColor]) a.setUsage(THREE.DynamicDrawUsage); I.count = 0; I.visible = false; I.boundingSphere = new THREE.Sphere(new THREE.Vector3(this.items[0].x, this.items[0].y, this.items[0].z), 1); I.castShadow = this.shadow; I.receiveShadow = true; I.name = 'scatter'; I.userData.all = true; this.group.add(I); return I; }
  lod(cam) {
    for (let g = this.group; g; g = g.parent) if (!g.visible) return; cam.getWorldDirection(V); if (this.view?.same(cam, V)) return; const v = this.view = cone(cam), p = v.p, L = [[[], [], []], [[], [], []]], tiny = Q.phone ? 0.005 : 0.002;
    for (const o of this.items) { const d = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z), close = this.shadow && casts(o.x, o.y, o.z, o.r), l = L[d > this.near ? 1 : 0]; if (v.holds(o.x, o.y, o.z, o.r)) { if (o.r > d * tiny) l[close ? 0 : 1].push(o); } else if (close) l[2].push(o); }
    this.sets.forEach(({ me }, f) => { const [a, b, c] = L[f], all = [...a, ...b, ...c], n = a.length + b.length; for (const I of me) { I.count = n; I.visible = all.length > 0; I.userData.sc = c.length ? all.length : a.length; if (!all.length) continue; all.forEach((o, i) => { o.m.toArray(I.instanceMatrix.array, i * 16); o.c.toArray(I.instanceColor.array, i * 3); }); send(I.instanceMatrix, all.length); send(I.instanceColor, all.length); } });
  }
}
