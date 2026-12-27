// Columns of people on the move with all they wear and carry: the legions in spring, the bicycle race in May. The bodies are those of
// the crowd; costumes and wheels are drawn as many copies of one shape for each kind. A figure looks to +z, its left hand is at +x, the ground lies at y = 0.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q, buffers, send } from '../../gfx.js';
import { Crowd, rig, addRows } from '../../people.js';
import { TAU, lerp } from '../../util.js';
import { shape, patch } from './kit.js';

const RX = new THREE.Vector3(1, 0, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3(), QT = new THREE.Quaternion(), WHITE = new THREE.Color(1, 1, 1);

// ---- Movements --------------------------------------------------------------------
// Joints of the two bodies at rest: hip, knee, foot, shoulder, elbow, hand, spine, head
const REST = { m: [[0.088, 0.895, 0], [0.109, 0.497, 0.016], [0.117, 0.102, -0.015], [0.21, 1.428, -0.025], [0.416, 1.23, -0.019], [0.588, 1.046, 0.081], [0, 1.015, -0.002], [0, 1.587, 0.008]], f: [[0.088, 0.923, 0], [0.104, 0.499, -0.032], [0.118, 0.1, -0.063], [0.172, 1.38, -0.061], [0.359, 1.21, -0.063], [0.524, 1.063, 0.031], [0, 1.044, -0.002], [0, 1.522, -0.056]] };
const BONES = [20, 21, 22, 7, 8, 9, 1, 5], limb = (i, k) => Array.from({ length: k }, (_, j) => i + j);
export const HEAD = {}; // where the middle of the head is in each movement
/** Makes a movement of n pictures out of 'walk' (feet as they are, picture 0 with the left foot in front) or out of 'idle' (standing still), and calls fn(F, t) for each.
 *  F.hand(side, to, elbow), F.foot(side, to, knee): bends a limb, side 1 is the left; F.step(k): makes the steps shorter; F.bend(a): leans forward from the hip; F.sit(y): puts the hip at that height. */
export function teach(name, base, n, fn) {
  const { rows: src, bones: nb, pivots: piv, clips } = rig(), out = [], made = []; if (clips.m[name]) return;
  for (const sex of ['m', 'f']) {
    const [r0, len] = clips[sex][base], R = REST[sex], joint = {}; BONES.forEach((j, i) => { joint[j] = R[i]; if (i < 6) joint[j + (i < 3 ? 4 : 7)] = [-R[i][0], R[i][1], R[i][2]]; });
    const frame = (k) => Array.from({ length: nb }, (_, b) => { const o = ((r0 + k) * nb + b) * 8; return { q: new THREE.Quaternion(src[o], src[o + 1], src[o + 2], src[o + 3]).normalize(), p: new THREE.Vector3(src[o + 4], src[o + 5], src[o + 6]).divideScalar(8191) }; }), at = (F, j) => new THREE.Vector3(...joint[j]).sub(A.set(piv[j * 3], piv[j * 3 + 1], piv[j * 3 + 2])).applyQuaternion(F[j].q).add(F[j].p);
    let lead = 0; if (base === 'walk') { let best = -9; for (let k = 0; k < len; k++) { const F = frame(k), z = at(F, 22).z - at(F, 26).z; if (z > best) { best = z; lead = k; } } }
    made.push([sex, out.length / nb / 8]); for (let i = 0; i < n; i++) {
      const F = frame(base === 'walk' ? (lead + Math.round(i / n * len)) % len : 8), turn = (bones, r, c) => { for (const b of bones) { F[b].q.premultiply(r); F[b].p.sub(c).applyQuaternion(r).add(c); } };
      const reach = (j, k, to, pole) => { const s = at(F, j), e = at(F, j + 1), a = s.distanceTo(e), b = e.distanceTo(at(F, j + 2)); D.set(...to).sub(s); const L = Math.min(D.length(), (a + b) * 0.985); D.normalize(); const x = (a * a - b * b + L * L) / (2 * L), y = Math.sqrt(Math.max(a * a - x * x, 0)); N.set(...pole); N.addScaledVector(D, -N.dot(D)).normalize(); const e2 = s.clone().addScaledVector(D, x).addScaledVector(N, y), h2 = s.clone().addScaledVector(D, L); turn(limb(j, k), QT.setFromUnitVectors(A.copy(e).sub(s).normalize(), B.copy(e2).sub(s).normalize()).clone(), s); const h1 = at(F, j + 2); turn(limb(j + 1, k - 1), QT.setFromUnitVectors(A.copy(h1).sub(e2).normalize(), B.copy(h2).sub(e2).normalize()).clone(), e2); };
      fn({ hand: (s, to, pole) => reach(s > 0 ? 7 : 14, 6, to, pole), foot: (s, to, pole) => reach(s > 0 ? 20 : 24, 4, to, pole), bend: (a, nod = 0.9) => { turn(limb(1, 19), QT.setFromAxisAngle(RX, a).clone(), at(F, 1)); turn([5], QT.setFromAxisAngle(RX, -a * nod).clone(), at(F, 5)); }, step: (k) => { for (const [s, j] of [[1, 22], [-1, 26]]) { const f = at(F, j); reach(s > 0 ? 20 : 24, 4, [f.x, f.y, f.z * k], [s * 0.2, 0.3, 1]); } }, sit: (y, z = 0) => { const h = at(F, 20), dy = y - h.y; for (const f of F) { f.p.y += dy; f.p.z += z; } } }, i / n);
      if (!i) { const h = at(F, 5); HEAD[sex + name] = [h.x, h.y + 0.085, h.z + 0.02]; }
      for (const f of F) out.push(...[f.q.x, f.q.y, f.q.z, f.q.w].map((u) => Math.round(u * 32767)), ...[f.p.x, f.p.y, f.p.z].map((u) => Math.round(u * 8191)), 0);
    }
  }
  const first = addRows(out); for (const [sex, k] of made) clips[sex][name] = [first + k, n, 1, 0];
}

// ---- Paint --------------------------------------------------------------------------
// One paint for a whole costume. aK: 0 cloth, 1 lacquer, 2 metal, 3 cloth or legs that swing with the steps. Colours above one take the colour of the copy (paint them with TINT).
export const TINT = 2, STEP = { value: 0 }; // STEP: the step in which all march, 0 to 2 pi
let mat; const paint = () => {
  if (mat) return mat; mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); mat.customProgramCacheKey = () => 'troop';
  mat.onBeforeCompile = (s) => { s.uniforms.uStep = STEP; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float aK; varying float vK; uniform float uStep;'], ['#include <color_vertex>', 'vK=aK; vColor=color.r>1.02||color.g>1.02||color.b>1.02?(color.rgb*.5)*instanceColor:color.rgb;'], ['#include <begin_vertex>', 'vec3 transformed=position; if(aK>2.5){ float h=clamp((.95-position.y)/.9,0.,1.); transformed.z+=cos(uStep)*h*.3*position.x/(abs(position.x)+.07); transformed.y+=.05*h*max(0.,-sin(uStep)*sign(position.x)); }']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying float vK;'], ['#include <roughnessmap_fragment>', 'float roughnessFactor=vK>1.5&&vK<2.5?.27:vK>.5&&vK<1.5?.3:.82;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=vK>1.5&&vK<2.5?.72:0.;']]); };
  return mat; };
const KIND = { plain: 0, gloss: 1, metal: 2, two: 3 };
// Several paints of a shape joined to one geometry
export function whole(fn) { const l = shape(fn), at = { position: [], normal: [], color: [], aK: [] }, ix = []; for (const [g, , name] of l) { const n = g.attributes.position.count, C = g.attributes.color, o = at.aK.length; for (const i of g.index.array) ix.push(o + i); for (const k of ['position', 'normal']) { const a = g.attributes[k]; for (let i = 0; i < n; i++) at[k].push(a.getX(i), a.getY(i), a.getZ(i)); } for (let i = 0; i < n; i++) { at.color.push(C.getX(i), C.getY(i), C.getZ(i)); at.aK.push(KIND[name] ?? 0); } } const g = buffers({ position: at.position, normal: at.normal, color: at.color }, ix); g.setAttribute('aK', new THREE.Float32BufferAttribute(at.aK, 1)); g.computeBoundingSphere(); return g; }

// ---- The column ------------------------------------------------------------------------
const REACH = [[11, 170], [17, 280], [28, 400]], M = new THREE.Matrix4(), FW = new THREE.Vector3(); // for each quality: metres up to which figures are real bodies, and up to which they are drawn at all
// Hair would grow through a helmet: leave out its triangles
const bald = (g) => { const I = g.index, k = g.attributes.aM, out = []; for (let i = 0; i < I.count; i += 3) if (k.getZ(I.getX(i)) !== 5) out.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1)); g.userData.tris = out.length / 3; };
/** Everybody who joins the crowd of this stretch from now on wears summer clothes, also those whom show.js puts at the barriers later */
export const summer = (c) => { const add = c.crowd.add; c.crowd.add = (mx, coat, hat, amp, sign, o) => add.call(c.crowd, mx, coat, hat, amp, sign, { summer: true, ...o }); };
export class Troop {
  /** paths: [{ at(q): matrix of the road at metre q, a, b: from and to (b below a: they come towards the player), v: metres a second }]
   *  kinds: { name: { near(b), shade(b), far(b): what is drawn round the body, the same with few corners for its shadow, and the whole figure for afar, clip: movement, turn: metres of way for one round of it, helmets } }
   *  list: [{ kind, path, d: metres from the beginning of the path, side: metres to the left of it, cast, coat, col: colour of the copy, scale }]; spin(put, unit, matrix, way): draws more, e.g. wheels; extra: { name: [shape, most copies] } for it */
  constructor(c, paths, kinds, list, o = {}) {
    this.t = 0; this.o = o; this.list = list; this.things = []; // things: what else moves along a path, { path, d, side, near, far: names out of extra, col, reach }: near up to that distance
    this.crowd = new Crowd(); const I = new THREE.Matrix4();
    // each path as points a metre apart
    this.paths = paths.map((l) => { const raw = [], n = Math.ceil(Math.abs(l.b - l.a)); for (let i = 0; i <= n; i++) { const e = l.at(lerp(l.a, l.b, i / n)).elements; raw.push([e[12], e[13], e[14]]); } const p = [raw[0]]; let rest = 0; for (let i = 1; i < raw.length; i++) { const [a, b] = [raw[i - 1], raw[i]], q = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let k = 1 - rest; while (k <= q) { p.push(a.map((x, j) => lerp(x, b[j], k / q))); k++; } rest = q - (k - 1); } const w = p.map((x, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return Math.atan2(b[0] - a[0], b[2] - a[2]); }); for (let i = 1; i < w.length; i++) w[i] -= Math.round((w[i] - w[i - 1]) / TAU) * TAU; return { v: l.v, p, w, n: p.length - 1 }; });
    const cap = {}; for (const u of list) { cap[u.kind] = (cap[u.kind] || 0) + 1; u.sex = rig().cast[u.cast].sex; u.k = this.crowd.p.length; const clip = kinds[u.kind].clip; this.crowd.add(I, u.coat, u.coat, 0, -1, { calm: clip, loud: clip, cast: u.cast, summer: true, low: true, mode: 1, group: 0 }); this.crowd.p[u.k].seed = u.seed ?? 0.3; u.col = new THREE.Color(u.col ?? u.coat); u.n = rig().clips[u.sex][clip][1]; u.turn = kinds[u.kind].turn; }
    const inst = (g, k, cast) => { const m = new THREE.InstancedMesh(g, paint(), k); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(k * 3).fill(1), 3); for (const a of [m.instanceMatrix, m.instanceColor]) a.setUsage(THREE.DynamicDrawUsage); m.name = 'troop'; m.count = 0; m.castShadow = cast; m.receiveShadow = true; m.userData.all = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); c.g.add(m); return m; };
    this.M = {}; for (const k in cap) { const far = whole(kinds[k].far), near = whole(kinds[k].near); near.userData.low = { g: whole(kinds[k].shade), sh: true }; this.M[k] = inst(near, cap[k], true); this.M[k + 'far'] = inst(far, cap[k], true); } for (const k in o.extra || {}) this.M[k] = inst(whole(o.extra[k][0]), o.extra[k][1], true); this.cnt = Object.fromEntries(Object.keys(this.M).map((k) => [k, 0]));
    this.crowd.build(c.g); (o.helmets || []).forEach((i) => { for (const m of this.crowd.L[i] || []) { bald(m.geometry); if (m.geometry.userData.low) bald(m.geometry.userData.low.g); } }); const T = this.T = this.crowd.L.find(Boolean)[2].customDepthMaterial.userData.u.pData.value; for (const u of list) T.image.data.fill(1, u.k * 28 + 18, u.k * 28 + 20); // from now on the row holds the number of a picture and no clock
    this.put = (k, x, col) => { const m = this.M[k], i = this.cnt[k]; if (i >= m.instanceMatrix.count) return; x.toArray(m.instanceMatrix.array, i * 16); (col || WHITE).toArray(m.instanceColor.array, i * 3); this.cnt[k]++; };
    c.anims.push((t, dt) => { this.t += Math.min(dt, 0.1); }); c.fields.push(this);
  }
  lod(cam) {
    const Dd = this.T.image.data, px = cam.position, f = cam.getWorldDirection(FW), [NEAR, FAR] = REACH[Q.level ?? 2], K = this.crowd; for (const k in this.cnt) this.cnt[k] = 0;
    const half = Math.cos(Math.min(1.4, Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + 0.12)), P = this.at || (this.at = {}), place = (u) => { // where it is now, how far from the eye and whether in view
      const l = this.paths[u.path || 0], way = this.t * l.v, d0 = (u.d + way + l.n) % l.n, i = Math.floor(d0), k = d0 - i, a = l.p[i], b = l.p[i + 1] || a, w = lerp(l.w[i], l.w[i + 1] ?? l.w[i], k), c = Math.cos(w), s = Math.sin(w), side = u.side + (u.sway ? Math.sin(this.t * 0.7 + u.sway) * 0.35 : 0), q = u.scale || 1; P.x = lerp(a[0], b[0], k) + c * side; P.y = lerp(a[1], b[1], k); P.z = lerp(a[2], b[2], k) - s * side; P.w = w; P.way = way;
      const dx = P.x - px.x, dy = P.y - px.y, dz = P.z - px.z, d = P.d = Math.sqrt(dx * dx + dy * dy + dz * dz); P.seen = d < 6 || dx * f.x + dy * f.y + dz * f.z > d * half - 3; M.set(c * q, 0, s * q, P.x, 0, q, 0, P.y, -s * q, 0, c * q, P.z, 0, 0, 0, 1); };
    for (const u of this.list) {
      place(u); const near = P.d < NEAR && (P.seen || P.d < 12), kp = K.p[u.k]; kp.x = near ? P.x : 1e6; kp.y = P.y; kp.z = P.z; if (P.d > FAR || (!P.seen && !near)) continue;
      const turns = (P.way + (this.o.step ? 0 : u.d)) / u.turn; if (near) { const r = u.k * 28; Dd[r] = P.x; Dd[r + 1] = P.y; Dd[r + 2] = P.z; Dd[r + 4] = P.w; Dd[r + 5] = u.scale; Dd[r + 7] = -3 - (turns % 1) * u.n; }
      this.put(near ? u.kind : u.kind + 'far', M, u.col); if (this.o.spin) this.o.spin(this.put, u, M, turns, near);
    }
    for (const u of this.things) { place(u); if (P.seen && P.d < FAR) this.put(P.d < u.reach ? u.near : u.far, M, u.col); }
    if (this.o.step) STEP.value = (this.t * this.paths[0].v / this.list[0].turn % 1) * TAU;
    for (const k in this.cnt) { const m = this.M[k], n = this.cnt[k]; m.count = n; m.userData.sc = k.endsWith('far') ? 0 : n; m.visible = n > 0; if (n) { send(m.instanceMatrix, n); send(m.instanceColor, n); } }
    this.T.needsUpdate = true; K.at.set(1e9, 0, 0); K.lod(cam);
  }
}
