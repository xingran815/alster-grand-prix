// Ideas for the big leaps, to look at and choose from. G.idea names the one in use. The camera stays behind the kart in all of them.
import * as THREE from '../vendor/three.module.min.js';
import { Batch } from './gfx.js';
import { TAU, clamp, damp, lerp, smooth } from './util.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), r = Math.random, GOLD = [0xffd878, 0xffb040, 0xfff0c8], RINGS = [[0.16, 0], [0.32, -3.4], [0.48, 2.6], [0.64, 3.2], [0.8, -1.2]];
const at = (T, s, x, y, v) => { const f = T.at(clamp(s, 0, T.len - 2), {}); return v.set(f.p[0] + f.r[0] * x, y, f.p[2] + f.r[2] * x); };

/** How fast time runs, or null for the usual slow motion. */
export function tempo(G) {
  const u = G.fly; if (G.idea === 'still') return u ? lerp(1, 0.09, smooth((u - 0.3) / 0.12) * smooth((0.56 - u) / 0.05)) : 1;
  if (G.idea === 'raw') return 1; if (G.idea === 'grand') return u ? lerp(1, 0.42, smooth((u - 0.2) / 0.1) * smooth((0.68 - u) / 0.14)) : 1; if (G.idea === 'wings') return u ? 0.62 : 1; if (G.idea === 'pack') return u ? lerp(1, 0.32, smooth((u - 0.12) / 0.12) * smooth((0.72 - u) / 0.12)) : 1; if (G.idea === 'city') return u ? lerp(1, 0.36, smooth((u - 0.12) / 0.12) * smooth((0.72 - u) / 0.12)) : 1; return null;
}
function wing(G) { // a small canopy over the kart, in stripes, that opens like an umbrella
  const o = new THREE.Group(), p = [], c = [], n = 14, m = 4, at = (i, j) => { const a = (i / n - 0.5) * 2.1, k = j / m, R = 3.7 + 0.35 * Math.sin(k * Math.PI), taper = 1 - 0.35 * Math.abs(i / n * 2 - 1) ** 2; return [Math.sin(a) * R, 0.55 + Math.cos(a) * R + (0.5 - k) * 1.1, (k - 0.5) * 2.3 * taper]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = new THREE.Color(i % 2 ? 0xfff2dc : 0xd2241c); for (const v of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { p.push(...at(...v)); c.push(q.r, q.g, q.b); } }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const b = new Batch(); b.geom('two', g, new THREE.Matrix4(), 0xffffff, 1.15); for (let i = 0; i <= n; i += 2) { const [x, y, z] = at(i, 2), sd = x < 0 ? -0.5 : 0.5, l = Math.hypot(x - sd, y - 0.7); b.cyl('metal', sd, 0.7, 0, 0.018, 0.018, l, 0xf0f0f0, 5, 1, 0, -Math.atan2(x - sd, y - 0.7)); if (i % 4 === 0) b.light(x, y + 0.1, z, 0.5, 0xffd890, 1.6); } b.build(o, true); return o;
}
const ring = (R, col) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, 0.16, 10, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.2) })); return m; };

/** Moves karts, before the race takes its steps. */
export function guide(G, dt) {
  const T = G.T, me = G.race.me, g = T.gaps.find((q) => me.s > q.s0 - 140 && me.s < q.s1 + 60), S = G.show1 ||= {}; if (!g) return; const u = clamp((me.s - g.s0) / (g.s1 - g.s0), 0, 1), air = me.big && me.air;
  if (G.idea === 'wings' && air) { let i = RINGS.findIndex(([v]) => u < v); if (i < 0) i = RINGS.length; const a = RINGS[i - 1] || [0, 0], b = RINGS[i] || [1, 0], x = lerp(a[1], b[1], smooth((u - a[0]) / (b[0] - a[0]))); S.v = damp(S.v || 0, (x - me.x) * 5, 8, dt); me.x += S.v * dt * 1.6; }
  if (G.idea === 'pack') { const R = G.race; if (!S.set) { S.set = true; S.list = R.karts.filter((k) => k !== me).slice(0, 5); } S.list.forEach((k, i) => { const [ds, x, up] = [[1.5, 3.3, 0], [3, -3.2, 0.6], [-1.2, 5.6, 1.6], [8, 1.2, 1.9], [6, -5.2, 2.2]][i]; if (me.s < g.s1 + 30) { k.s = me.s + ds + Math.sin(G.t * 0.7 + i) * 1.2 * (1 - u) + u * (i % 2 ? 2 : -3); k.v = me.v; if (k.s > g.s0 && k.s < g.s1) { k.big = 1; k.air = true; k.hop = false; k.trickOk = true; k.y = T.p[Math.floor(k.s)][1] + (air ? me.y - T.p[Math.floor(me.s)][1] + up * smooth(u * 5) * smooth((1 - u) * 5) : 0); k.vy = me.vy; k.airT += dt; } k.x = clamp(x + Math.sin(G.t + i * 2) * 0.3, -6, 6); k.spin = 0; if (me.s > g.s0 - 100) k.phi = 0; } if (k.big && k.air && !k.tricks && !k.trick && k.airT > 0.35 + i * 0.12) R.trick(k, i % 2 ? 1 : -1); }); }
}
/** Once for every picture, before the camera. */
export function draw(G, dt) {
  const T = G.T, me = G.race.me, P = G.parts, g = T.gaps.find((q) => me.s > q.s0 - 140 && me.s < q.s1 + 60), S = G.show1 ||= {}; G.pic.cam.fov -= S.df || 0; S.df = 0; if (!g) return; const u = clamp((me.s - g.s0) / (g.s1 - g.s0), 0, 1), air = me.big && me.air, kart = G.karts[0].g; S.t = (S.t || 0) - dt;
  if (G.idea === 'still') {
    if (!S.flakes && u > 0.22) { S.flakes = true; for (let i = 0; i < 900; i++) { const s = me.s + r() * 70, x = (r() - 0.5) * (i % 3 ? 14 : 34); at(T, s, x, me.y + (r() - 0.4) * 10, V); P.add(V, W.set((r() - 0.5) * 0.4, -0.3, (r() - 0.5) * 0.4), 6, i % 5 ? 0xf4f8ff : 0xffe0a0, i % 5 ? 0 : 2, i % 5 ? 0.13 : 0.45, i % 5 ? 0.13 : 0.45, 0, 0); } }
    const k = smooth((u - 0.32) / 0.1) * smooth((0.58 - u) / 0.05); G.pic.fx.white = 0; S.k = k;
  }
  if (G.idea === 'wings') {
    if (!S.wing) { S.wing = wing(G); G.karts[0].body.add(S.wing); S.rings = RINGS.map(([v, x]) => { const s = lerp(g.s0, g.s1, v), f = T.at(s, {}), m = ring(2.7, 0xffb020); m.position.set(f.p[0] + f.r[0] * x, f.p[1] + 1.1, f.p[2] + f.r[2] * x); m.lookAt(m.position.x + f.t[0], m.position.y, m.position.z + f.t[2]); G.pic.scene.add(m); return { m, s, x }; }); }
    const open = air ? smooth((u - 0.02) / 0.1) * smooth((0.97 - u) / 0.05) : 0; S.o = damp(S.o || 0, open, 14, dt); S.wing.visible = S.o > 0.02; S.wing.scale.set(0.15 + 0.85 * S.o, 0.3 + 0.7 * S.o, 1);
    S.wing.rotation.z = damp(S.wing.rotation.z, -(S.v || 0) * 0.05, 6, dt);
    for (const q of S.rings) { q.m.rotation.z += dt * 0.8; if (!q.got && air && me.s > q.s) { q.got = true; q.m.visible = false; for (let i = 0; i < 50; i++) { const a = (i / 50) * TAU, f = T.at(q.s, {}); V.copy(q.m.position).add(W.set(f.r[0] * Math.cos(a) * 2.7, Math.sin(a) * 2.7, f.r[2] * Math.cos(a) * 2.7)); P.add(V, W.set(f.r[0] * Math.cos(a) * 5 + f.t[0] * 34, Math.sin(a) * 5, f.r[2] * Math.cos(a) * 5 + f.t[2] * 34), 0.7, GOLD[i % 3], i % 2 ? 1 : 2, i % 2 ? 0.07 : 0.4, 0.03, -3, 0.8); } } }
  }
  if (G.idea === 'city' && air && u < 0.92) {
    if (!S.go) { S.go = true; for (let i = 0; i < 26; i++) for (const sd of [-1, 1]) for (let k = 0; k < 14; k++) { at(T, g.s0 + 8 + i * 5.4, sd * 14, me.y - 12, V); P.add(V, W.set((r() - 0.5) * 3, 24 + r() * 12, (r() - 0.5) * 3), 1.4 + r() * 1.1, GOLD[k % 3], k % 2 ? 1 : 2, k % 2 ? 0.3 : 0.9, 0.1, -13, 0.25); } }
    if (S.t < 0) { S.t = 0.1; S.n = (S.n || 0) + 1; const sd = S.n % 2 ? 1 : -1; at(T, me.s + 45 + r() * 45, sd * (13 + r() * 16), me.y - 1 + r() * 11, V); const col = [[0xffd878, 0xfff0c8], [0xff5060, 0xffb0a0], [0x60b0ff, 0xe0f0ff], [0x70ff90, 0xf0ffd0]][S.n % 4]; P.add(V, W.set(0, 0, 0), 0.2, 0x5a4a30, 2, 5, 1, 0, 0); for (let k = 0; k < 130; k++) { const a = r() * TAU, z = r() * 2 - 1, q = Math.sqrt(1 - z * z), v = 17 + r() * 4; P.add(V, W.set(Math.cos(a) * q * v, z * v + 2, Math.sin(a) * q * v), 1.3 + r() * 0.8, col[k % 2], k % 3 ? 1 : 2, k % 3 ? 0.42 : 1.1, 0.12, -4, 1.3); } }
  }
  if (G.idea === 'raw') {
    if (air || (me.s > g.s0 - 60 && me.s < g.s0)) for (let i = 0; i < 5; i++) { const f = T.at(clamp(me.s, 0, T.len - 2), {}), a = r() * TAU, R = 5 + r() * 9; V.copy(kart.position).add(W.set(f.r[0] * Math.cos(a) * R + f.t[0] * (30 + r() * 30), Math.sin(a) * R + 1, f.r[2] * Math.cos(a) * R + f.t[2] * (30 + r() * 30))); P.add(V, W.set(-f.t[0] * 60, 0, -f.t[2] * 60), 0.5, 0xdfe8ff, 1, 0.09, 0.05, 0, 0); }
    if (S.air && !me.air) { S.land = 0; const n = 90; for (let ring2 = 0; ring2 < 2; ring2++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, v = ring2 ? 30 : 17; P.add(V.copy(kart.position).add(W.set(Math.cos(a), 0.15, Math.sin(a))), W.set(Math.cos(a) * v, 0.6 + ring2, Math.sin(a) * v), 0.8, ring2 ? 0xffd9a0 : 0xe8ecf4, ring2 ? 1 : 0, ring2 ? 0.08 : 0.8, ring2 ? 0.02 : 3, 0, 1.4); } G.cam.shake = 2.2; }
    S.air = air; if (S.land !== undefined) S.land += dt;
  }
}
/** After the camera has been placed. */
export function lens(G, real) {
  const cam = G.pic.cam, S = G.show1 || {}, T = G.T, me = G.race.me, p = G.karts[0].g.position, g = T.gaps.find((q) => me.s > q.s0 - 140 && me.s < q.s1 + 60); if (!g) return; const u = G.fly;
  if (G.idea === 'still') { S.z = damp(S.z || 0, S.k || 0, 3, real); cam.position.lerp(V.copy(p).setY(p.y + 0.8), S.z * 0.24); S.df = S.z * -10; }
  if (G.idea === 'grand') { const k = S.g = damp(S.g || 0, u ? smooth((u - 0.06) / 0.2) * smooth((0.94 - u) / 0.2) : 0, 5, real), f = T.at(clamp(me.s, 0, T.len - 2), {}), h = Math.hypot(f.t[0], f.t[2]), fx = f.t[0] / h, fz = f.t[2] / h; cam.position.add(V.set(-fx * 3.2 * k, 1.9 * k, -fz * 3.2 * k)); const q0 = cam.quaternion.clone(); cam.lookAt(W.copy(p).add(V.set(fx * 60 + f.r[0] * 12, -20, fz * 60 + f.r[2] * 12))); cam.quaternion.copy(q0.slerp(cam.quaternion.clone(), k)); S.df = -8 * k; }
  if (G.idea === 'raw') { const run = smooth((me.s - g.s0 + 90) / 80) * (me.s < g.s1 ? 1 : Math.max(0, 1 - (S.land || 0) * 1.6)); cam.position.lerp(V.copy(p).setY(p.y + 0.35), run * 0.3); cam.position.y -= run * 0.75; if (S.land < 0.5) cam.position.y -= Math.sin(clamp(S.land / 0.5) * Math.PI) * 0.7; const f = T.at(clamp(me.s, 0, T.len - 2), {}); cam.lookAt(W.copy(p).add(V.set(f.t[0] * 14, 1.6 + (me.air ? clamp(me.vy * 0.12, -3.2, 2) : 0), f.t[2] * 14))); S.df = run * 22; }
  if (G.idea === 'wings' && u) { cam.position.y += 1.1 * smooth(u * 6); cam.position.addScaledVector(V.copy(cam.position).sub(p).setY(0).normalize(), 1.6 * smooth(u * 6)); S.df = 5; }
  cam.fov += S.df || 0; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
