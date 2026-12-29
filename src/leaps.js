// The great leaps. In a model world (T.small): a flight of the camera round the kart. Gaps with `high`, over a river or a lake: high and
// slow, and near the top time stands still. Gaps with `dip`, in a storm: speed and weight. In the last three the camera stays behind the kart.
import * as THREE from '../vendor/three.module.min.js';
import { Batch, Q, U } from './gfx.js';
import * as TX from './textures.js';
import { trait } from './cities.js';
import { TAU, clamp, damp, lerp, smooth } from './util.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), M4 = new THREE.Matrix4(), FIRE = new THREE.Color(1, 0.8, 0.55);

// Keys of the camera: [how far across the gap, angle around the kart, distance, height, tilt, wider view].
// It starts and ends behind the kart, so that the take-off and the landing are easy to read.
const PATH = [[0.06, 0, 5.2, 2, 0, 0], [0.25, 0.5, 5.8, -1.3, 0.16, 8], [0.47, -1.25, 6.4, 0.7, -0.1, 4], [0.68, -0.4, 8, 5.6, 0, 8], [0.88, 0, 5.8, 2.4, 0, 4]];
const bend = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// The camera at u of the way across: how much this path counts (w), and its angle, distance, height, tilt and view.
export function flight(u) {
  const P = PATH, w = smooth((u - 0.03) / 0.12) * smooth((0.97 - u) / 0.12); let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++;
  const t = clamp((u - P[i][0]) / (P[i + 1][0] - P[i][0])), [yaw, dist, h, roll, fov] = [1, 2, 3, 4, 5].map((k) => bend(P[Math.max(0, i - 1)][k], P[i][k], P[i + 1][k], P[Math.min(P.length - 1, i + 2)][k], t));
  return { w, yaw, dist, h, roll, fov };
}
// How fast time runs: nearly a stop where there is most to see, so that the short leap lasts as well.
export const pace = (u) => lerp(1, 0.25, smooth((u - 0.1) / 0.1) * smooth((0.72 - u) / 0.12));

// ---- Scenery: call it while the month is built -----------------------------------
export function sights(c) {
  const g = c.T.gaps.find((q) => q.s0 >= c.s0 && q.s0 < c.sec.s1); if (!g) return; const lip = g.s0 - c.s0, g1 = g.s1 - c.s0;
  const only = (o) => { c.anims.push((t, dt, s) => { o.visible = s > lip - 240 && s < g1 + 90; }); return o; };
  if (trait(c.id).model) plane(c, lip, g1, only); if (g.high) { hanging(c, lip, g1); if (trait(c.id).party) celebrate(c, lip, g1); }
}
function plane(c, lip, g1, only) { // a model airliner on its way to the model airport
  const o = only(new THREE.Group()), b = new Batch(), body = 0xf6f4ee, red = 0xc8322a; c.g.add(o);
  b.cyl('gloss', 0, 0, 11, 1.75, 1.75, 21, body, 24, 1, -Math.PI / 2); b.ball('gloss', 0, 0, -10, 1.75, body, 1, 1, 20); b.cyl('gloss', 0, 0, 18, 0.35, 1.75, 7.2, body, 20, 1, -Math.PI / 2);
  for (const x of [-1, 1]) {
    b.box('gloss', x * 7, -0.9, 2.6, 12.6, 0.3, 3.1, 0xd4d9de, x * -0.42, 1, 0, x * 0.09); b.box('gloss', x * 13, -0.1, 5.4, 0.2, 1.7, 1.6, red, 0, 1, 0, x * -0.2); b.box('gloss', x * 3.1, 0.7, 16.6, 5.4, 0.2, 1.8, 0xd4d9de, x * -0.4);
    b.cyl('gloss', x * 5, -2, 1.6, 0.95, 0.85, 3.6, body, 18, 1, -Math.PI / 2); b.cyl('plain', x * 5, -2, -1.95, 0.8, 0.8, 0.1, 0x20242a, 18, 1, -Math.PI / 2); for (let i = 0; i < 24; i++) b.box('glow', x * 1.735, 0.32, -7.5 + i * 0.85, 0.05, 0.42, 0.34, 0xffe0a8, 0, 0.9); b.box('gloss', x * 1.74, -0.35, 0.5, 0.05, 0.26, 20, red);
    b.light(x * 13.2, 0.3, 4.7, 3.2, x < 0 ? 0xff3030 : 0x30ff60, 2, 0.4); b.light(x * 1.2, -0.9, -10.6, 3.5, 0xffffff, 1.7);
  }
  b.box('gloss', 0, 1.2, 16.6, 0.3, 5, 2.8, red, 0, 1, -0.45); b.box('glass', 0, 0.75, -11, 1.9, 0.55, 0.7, 0x203040, 0, 1, 0.5); b.light(0, -1.9, 1, 2.6, 0xff4030, 2, 0.7); b.build(o, false); o.scale.setScalar(0.8);
  const u = (s) => (s - lip) / (g1 - lip); c.anims.push((t, dt, s) => { const k = u(s); if (k < -2 || k > 2.4) { o.visible = false; return; } const d = clamp(s + lerp(-34, 88, clamp((k + 0.35) / 1.5)), 0, c.len - 2), sw = Math.sin(t * 0.8) * 0.05; M4.copy(c.mat(s, lerp(24, -16, clamp((k + 0.2) / 1.3)), 0, 0, true)); const f = c.dir(s); o.position.setFromMatrixPosition(M4).addScaledVector(f, d - s); o.position.y = c.T.p[Math.floor(c.s0 + lip)][1] + 17 + Math.sin(t * 0.7) * 0.5; o.rotation.set(0.05, Math.atan2(-f.x, -f.z), 0.22 + sw, 'YXZ'); });
}

// ---- On the way: called for every picture while the player is over a gap ----------
export function show(G, dt) { // the visitors take pictures
  const T = G.T, me = G.race.me, g = G.gap, r = Math.random; if ((G.snap = (G.snap || 0) - dt) > 0) return; G.snap = 0.045 + r() * 0.05;
  const s = clamp(me.s - 20 + r() * 110, 0, T.len - 2), x = (r() < 0.5 ? -1 : 1) * (72 + r() * 10), f = T.at(s, {}); G.parts.add(V.set(f.p[0] + f.r[0] * x, T.p[g.s0][1] + r() * 16, f.p[2] + f.r[2] * x), W.set(0, 0, 0), 0.13, 0x707478, 2, 4 + r() * 4, 1, 0, 0);
}

// ---- High over the city, and through the storm -----------------------------------
// How far time stands still at u of the way across, 0 to 1. It ends at once, not slowly.
const still = (u) => smooth((u - 0.4) / 0.045) * smooth((0.466 - u) / 0.008);
export const tempo = (u) => lerp(lerp(1, 0.5, smooth((u - 0.14) / 0.1) * smooth((0.74 - u) / 0.12)), 0.06, still(u));

// Points of light in one draw call, each with a life of its own: the picture only sets the clock.
const cloud = (c, list, uniforms, vs) => {
  const g = new THREE.BufferGeometry(); for (const k in list) g.setAttribute(k, new THREE.Float32BufferAttribute(list[k], k === 'position' || k === 'col' ? 3 : 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uPx: U.px, map: { value: TX.glowSprite() }, ...uniforms }, vertexShader: `attribute vec3 col; attribute vec4 a,b; uniform float uT,uPx,uK; varying vec3 vC; ${vs}`, fragmentShader: 'uniform sampler2D map; varying vec3 vC; void main(){ gl_FragColor=vec4(vC*texture2D(map,gl_PointCoord).a,1.); }' }));
  m.frustumCulled = false; m.renderOrder = 13; m.visible = false; c.g.add(m); return m;
};
// Snow and sparks that hang in the air round the kart while time stands still.
function hanging(c, lip, g1) {
  const r = c.r, n = [600, 1300, 2000][Q.level ?? 2], L = { position: [], col: [], a: [] }, C = new THREE.Color(), len = g1 - lip, at = lip + len * 0.43; for (let i = 0; i < n; i++) {
    const s = at + r() ** 1.6 * 80 - 6, near = 2 + (s - at) * 0.3, f = c.T.at(c.s0 + s, {}), a = r() * TAU, d = 1.9 + Math.sqrt(r()) * (8 + near), spark = i % 6 === 0; C.set(spark ? r.pick([0xffd078, 0xffa040]) : 0xe8f0ff);
    L.position.push(f.p[0] + f.r[0] * Math.cos(a) * d, f.p[1] + 0.8 + Math.sin(a) * d * 0.8, f.p[2] + f.r[2] * Math.cos(a) * d); const k = spark ? 4 : r.range(0.9, 2.4); L.col.push(C.r * k, C.g * k, C.b * k); L.a.push(spark ? r.range(0.16, 0.3) : r.range(0.07, 0.26), r() * TAU, r.range(0.3, 1), 0);
  }
  const m = cloud(c, L, { uK: { value: 0 } }, 'void main(){ vec3 q=position+vec3(sin(uT*1.3+a.y),-uT*a.z*1.4,cos(uT*1.1+a.y))*.5; vec4 e=viewMatrix*vec4(q,1.); float d=-e.z; vC=col*uK*smoothstep(.8,3.,d)*smoothstep(80.,45.,d); gl_Position=projectionMatrix*e; gl_PointSize=clamp(a.x*2.*uPx/max(d,.1),1.5,46.); }'); let t0 = 0;
  c.anims.push((t, dt, s) => { const k = still((s - lip) / len); m.visible = k > 0.01; if (!m.visible) { t0 = t; return; } m.material.uniforms.uK.value = k; m.material.uniforms.uT.value = t - t0; });
}
// The city celebrates (trait `party`): fountains of gold along both quays, fireworks on either side of the flight, more and more of them, and a finale when time
// runs again. Everything follows the clock from the lip on, so that it hangs in the air together with the kart. c.shine: how much it lights the city.
function celebrate(c, lip, g1) {
  const r = c.r, O = c.mat(g1, 0, 0, 0, true).clone(), low = Q.level ? 1 : 0.5, C = new THREE.Color(), put = (x, y, f) => { V.set(x, 0, -f).applyMatrix4(O); return [V.x, y, V.z]; }, only = (m, t) => { m.visible = t > 0 && t < 9; m.material.uniforms.uT.value = t; };
  const G = { position: [], col: [], a: [], b: [] }, quay = []; for (let f = -146; f < 110; f += 23) quay.push([77, f]); for (let f = -78; f < 110; f += 23) quay.push([-77, f]);
  for (const [x, f] of quay) for (let i = 0, on = 1.2 + (f + 146) / 256 * 1.9; i < 320 * low; i++) { const a = r() * TAU, v = r() ** 0.7 * 3.6, p = put(x, 5, f); G.position.push(...p); C.set(r.pick([0xffc050, 0xffa030, 0xffe0a0])); G.col.push(C.r, C.g, C.b); G.a.push(Math.cos(a) * v, r.range(31, 38), Math.sin(a) * v, on); G.b.push(r(), r.range(0.5, 1.2), r.range(2.2, 4.4), 0); }
  const gold = cloud(c, G, { uK: { value: 1 } }, 'void main(){ float n=(uT-a.w)/b.z+b.x, l=fract(n)*b.z, born=uT-l; vec3 q=position+vec3(a.x,a.y,a.z)*l-vec3(0.,6.2*l*l,0.); vec4 e=viewMatrix*vec4(q,1.); float k=l/b.z; vC=col*(2.6-1.9*k)*(1.-k*k)*step(a.w,born)*step(born,7.2)*(.75+.25*sin(uT*31.+b.x*80.)); gl_Position=projectionMatrix*e; gl_PointSize=clamp(b.y*2.1*uPx/-e.z,1.6,40.); }');
  // [seconds after the lip, metres to the side, metres before the landing, height, size, colours]
  const RED = [0xff4a50, 0xffc0a0], BLUE = [0x5a90ff, 0xd8e8ff], GREEN = [0x50e890, 0xe8ffd0], GOLD = [0xffc050, 0xfff0c8], WHITE = [0xfff4e0, 0xffd890];
  const SHOW = [[1.1, -96, 150, 86, 24, GOLD], [1.7, 118, 110, 96, 24, BLUE], [2.2, -128, 70, 104, 28, RED], [2.6, 150, 60, 116, 28, GOLD], [2.95, -90, 30, 112, 30, GREEN], [3.2, 122, -20, 128, 30, RED], [3.42, -140, 10, 134, 34, GOLD],
    [4.15, -104, -40, 118, 44, GOLD], [4.15, 128, -60, 126, 44, GOLD], [4.5, -176, -90, 140, 36, WHITE], [4.62, 182, -110, 146, 36, WHITE], [4.95, -120, -130, 128, 42, RED], [5.02, 140, -150, 134, 42, BLUE], [5.4, -150, -190, 150, 52, GOLD], [5.45, 170, -200, 152, 52, GOLD]];
  const B = { position: [], col: [], a: [], b: [] }, dot = (p, col, k, d, t, size, echo, R) => { C.set(col).multiplyScalar(k); B.position.push(...p); B.col.push(C.r, C.g, C.b); B.a.push(...d, t); B.b.push(size, echo, R, r()); };
  for (const [t, x, before, y, R, cols] of SHOW) {
    const p = put(x, y, -before), n = 110 * low; dot(p, cols[0], 0.8, [0, 0, 0], t, R * 2.2, -1, 0); // the light round it
    for (let i = 0; i < 9; i++) dot(p, 0xffd8a0, 1.6, [0, -y * 0.8, 0], t, 0.9, 20 + i, 0); // on its way up
    for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + 0.5) / n, w = i * 2.39996, q = Math.sqrt(1 - z * z), k = r.range(0.9, 1.05), d = [Math.cos(w) * q * k, z * k, Math.sin(w) * q * k]; for (let e = 0; e < 6; e++) dot(p, cols[i % 2], 3.4 - e * 0.5, d, t, 1.7 - e * 0.16, e, R); } // each star draws a tail
  }
  const burst = cloud(c, B, { uK: { value: 1 } }, `void main(){ float l=uT-a.w, R=b.z; vec3 q=position; float on=1.;
    if(b.y<-.5){ on=step(0.,l)*exp(-l*2.6)*.9; } else if(b.y>10.){ float k=1.+(l-(b.y-20.)*.03)/.9; on=step(0.,k)*step(k,1.)*(1.-(b.y-20.)/9.); q+=a.xyz*pow(1.-clamp(k,0.,1.),1.7); }
    else { float m=l-b.y*.055*(1.+l); on=step(0.,m)*pow(max(0.,1.-l/2.7),1.4)*(.8+.2*sin(uT*37.+b.w*90.)); q+=a.xyz*R*(1.-exp(-2.3*m)); q.y-=2.6*m*m; }
    vec4 e=viewMatrix*vec4(q,1.); vC=mix(vec3(3.4,3.1,2.6),col,b.y<-.5||b.y>10.?1.:smoothstep(0.,.35,l))*on; gl_Position=projectionMatrix*e; if(on<.004) gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=clamp(b.x*2.*uPx/max(1.,-e.z),1.4,b.y<-.5?420.:30.); }`);
  let t0 = null; c.anims.push((t, dt, s) => { if (s < lip || s > g1 + 60) t0 = null; else if (t0 === null || t < t0) t0 = s < lip + 20 ? t : t - 99; const q = t0 === null ? -1 : t - t0; only(gold, q); only(burst, q); c.shine = damp(c.shine || 0, SHOW.reduce((a, b) => { const l = q - b[0]; return l > 0 ? a + smooth(l / 0.12) * Math.exp(-l * 2.4) * b[4] / 200 : a; }, 0), 3, dt); }); // it swells, it does not flicker
}
/** The fireworks light up the city: call it when the light of the month has been set. */
export function shine(G, c) { const k = Math.min(0.42, c.shine || 0) * G.shake, p = G.pic, e = p.env; if (k < 0.005) return; e.hemi *= 1 + k; e.hs.lerp(FIRE, k * 0.5); p.key = ''; p.apply(); }

// The camera of the high leaps: [how far across, metres behind, above, how far it looks down, to the right, view]. After 1 it glides down to the road.
const HIGH = [[0, 6.4, 2.8, -0.05, 0, 72], [0.18, 9, 4.2, 0.16, 0.02, 70], [0.36, 9.8, 4.6, 0.3, 0.1, 68], [0.45, 8, 3.7, 0.29, 0.2, 63], [0.56, 9.6, 4.6, 0.33, 0.06, 72], [0.78, 9.6, 5.2, 0.42, 0, 68], [1, 9, 5.2, 0.44, 0, 66], [1.12, 7, 3.6, 0.36, 0, 68], [1.3, 6, 2.8, 0.3, 0, 70]];
const nearby = (G) => { const s = G.race.me.s; return G.T.gaps.find((g) => g.dip && s > g.s0 - 140 && s < g.s1 + 130); };
/** Once for every picture, before the camera. G.leap: what a leap remembers from one picture to the next; every race starts with an empty one. */
export function ride(G, dt) {
  const S = G.leap, cam = G.pic.cam, g = nearby(G); if (S.fov) cam.fov = S.fov; S.fov = 0; if (!g || g.high) return;
  const T = G.T, me = G.race.me, P = G.parts, r = Math.random, kart = G.karts[0].g.position, f = T.at(clamp(me.s, 0, T.len - 2), {}), air = me.big && me.air, dry = trait(T.sections[T.sectionAt(g.s0)].id).dry; // the storm: rain that flies past, and a heavy landing
  if (!dry && (air || (me.s > g.s0 - 60 && me.s < g.s0))) for (S.rain = (S.rain || 0) + dt * 190; S.rain > 1; S.rain--) { const a = r() * TAU, R = 5 + r() * 9, d = 30 + r() * 30; V.copy(kart).add(W.set(f.r[0] * Math.cos(a) * R + f.t[0] * d, Math.sin(a) * R + 1, f.r[2] * Math.cos(a) * R + f.t[2] * d)); P.add(V, W.set(-f.t[0] * 60, 0, -f.t[2] * 60), 0.5, 0xdfe8ff, 1, 0.09, 0.05, 0, 0); }
  if (S.air && !me.air) { S.land = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU, v = k ? 30 : 17; P.add(V.copy(kart).add(W.set(Math.cos(a), 0.15, Math.sin(a))), W.set(Math.cos(a) * v, 0.6 + k, Math.sin(a) * v), 0.8, k ? 0xffd9a0 : 0xe8ecf4, k, k ? 0.08 : 0.8, k ? 0.02 : 3, 0, 1.4); } G.cam.shake = 2.2; }
  S.air = air; if (S.land !== undefined) S.land += dt;
}
/** After the camera has been placed: it follows the kart as it is drawn, so that nothing trembles while time runs slowly. */
export function lens(G, real) {
  const S = G.leap, cam = G.pic.cam, g = nearby(G); if (!g) { S.k = 0; return; }
  const T = G.T, me = G.race.me, p = G.karts[0].g.position, f = T.at(clamp(me.s, 0, T.len - 2), {}), u = (me.s - g.s0) / (g.s1 - g.s0), fov = S.fov = cam.fov, h = Math.hypot(f.t[0], f.t[2]), fx = f.t[0] / h, fz = f.t[2] / h, wide = cam.aspect > 1, q0 = cam.quaternion.clone();
  if (g.high) {
    S.k = clamp((S.k || 0) + (me.big && me.air && u > 0 && !G.lookBack ? real / 0.7 : -real / (G.lookBack ? 0.12 : 0.9))); const k = smooth(S.k), z = still(u); if (z > 0.5) S.held = true; else if (S.held && u > 0.46) { S.held = false; S.rush = 1; G.cam.shake = Math.max(G.cam.shake, 0.9); G.emit('ev', { type: 'rush', id: 0, s: me.s, x: me.x }); rush(G, p, f); }
    S.rush = Math.max(0, (S.rush || 0) - real * 1.1); S.push = damp(S.push || 0, G.calm ? 0 : S.rush ** 2, 13, real); if (!k) return; let i = 0; while (i < HIGH.length - 2 && u > HIGH[i + 1][0]) i++; const a = HIGH[i], b = HIGH[i + 1], t = clamp((u - a[0]) / (b[0] - a[0])), [back, up, down, right, view] = [1, 2, 3, 4, 5].map((n) => bend(HIGH[Math.max(0, i - 1)][n], a[n], b[n], HIGH[Math.min(HIGH.length - 1, i + 2)][n], t));
    const side = right * g.side * G.shake, D = back * (wide ? 1 : 1.2) + S.push * 2.8; cam.position.lerp(V.set(p.x - fx * D, p.y + up, p.z - fz * D), k); cam.up.set(0, 1, 0); W.copy(cam.position).add(V.set(fx + f.r[0] * side, -down, fz + f.r[2] * side)); cam.lookAt(W); cam.quaternion.copy(q0.slerp(cam.quaternion, k)); cam.fov = lerp(fov, view + (wide ? 0 : 14) + S.push * 18, k);
  } else {
    S.back = damp(S.back || 0, G.lookBack ? 1 : 0, 12, real); const wild = G.calm ? 0 : 1, run = (1 - S.back) * smooth((me.s - g.s0 + 90) / 80) * (me.s < g.s1 || me.air ? 1 : Math.max(0, 1 - (S.land ?? 9) * 1.6)), over = S.over = damp(S.over || 0, me.air ? smooth((u - 0.45) / 0.4) : 0, me.air ? 7 : 3.5, real); S.tip = damp(S.tip || 0, me.air ? clamp(me.vy * 0.12, -3.2, 2) * wild : 0, 7, real); // low and close, then above the road it comes down on
    cam.position.lerp(V.copy(p).setY(p.y + 0.35), run * 0.3); cam.position.y += run * (over * 3.35 - 0.75); if (S.land < 0.5) cam.position.y -= Math.sin(clamp(S.land / 0.5) * Math.PI) * 0.7 * run * wild; cam.lookAt(W.copy(p).add(V.set(f.t[0] * 14, 1.6 - over * 2.4 + S.tip, f.t[2] * 14))); cam.quaternion.copy(q0.slerp(cam.quaternion, run)); cam.fov = fov + run * wild * 22;
  }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
// Time runs again: the air rushes past.
function rush(G, p, f) { const r = Math.random; for (let i = 0; i < 130; i++) { const a = r() * TAU, R = 2.4 + r() * 9, d = 6 + r() * 60; V.copy(p).add(W.set(f.r[0] * Math.cos(a) * R + f.t[0] * d, Math.sin(a) * R + 0.8, f.r[2] * Math.cos(a) * R + f.t[2] * d)); G.parts.add(V, W.set(-f.t[0] * 46, 0, -f.t[2] * 46), 0.5 + r() * 0.5, i % 4 ? 0xe4eeff : 0xffd488, 1, 0.045, 0.02, 0, 0); } }
