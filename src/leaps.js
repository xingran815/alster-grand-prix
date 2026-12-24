// The five big leaps: the flight of the camera, what waits in the air, and what happens on the way.
import * as THREE from '../vendor/three.module.min.js';
import { U, Batch } from './gfx.js';
import { F } from './track.js';
import { TAU, clamp, lerp, smooth } from './util.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), M4 = new THREE.Matrix4(), RAIN = [0xff3040, 0xffa020, 0xffe840, 0x30c050, 0x4060ff, 0xa040d0], GOLD = [0xffd878, 0xffb040, 0xfff0c8];

// Keys of the camera in each month: [how far across the gap, angle around the kart, distance, height, tilt, wider view].
// All start and end behind the kart, so that the take-off and the landing are easy to read.
const PATH = {
  mar: [[0.06, 0, 5.2, 2, 0, 0], [0.26, 0.55, 5.6, -1.7, 0.16, 8], [0.48, -0.95, 5.8, 0.9, -0.14, 4], [0.68, -0.35, 7.4, 6, -0.05, 10], [0.88, 0, 5.6, 2.3, 0, 4]],
  may: [[0.05, 0, 5.2, 2, 0, 0], [0.18, 0.5, 5.6, -2, 0.15, 10], [0.36, 1.35, 6.2, 0.3, 0.12, 2], [0.52, 2.2, 6.6, 1.6, 0.05, 2], [0.7, 0.75, 9, 7, 0, 8], [0.88, 0, 6, 2.6, 0, 4]],
  aug: [[0.06, 0, 5.2, 2, 0, 0], [0.24, -0.6, 5.6, -1.8, -0.16, 9], [0.48, -1.55, 6.4, 0.5, -0.08, 2], [0.68, -0.6, 8, 5.4, 0, 8], [0.88, 0, 5.8, 2.4, 0, 4]],
  oct: [[0.06, 0, 5.2, 2, 0, 0], [0.24, -0.5, 5.4, -1.6, -0.18, 10], [0.46, 1.1, 6.2, 1.1, 0.14, 4], [0.68, 0.5, 8, 6, 0.05, 8], [0.88, 0, 5.8, 2.4, 0, 4]],
  nov: [[0.06, 0, 5.2, 2, 0, 0], [0.25, 0.5, 5.8, -1.3, 0.16, 8], [0.47, -1.25, 6.4, 0.7, -0.1, 4], [0.68, -0.4, 8, 5.6, 0, 8], [0.88, 0, 5.8, 2.4, 0, 4]],
};
const bend = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// The camera at u of the way across: how much this path counts (w), and its angle, distance, height, tilt and view.
export function flight(id, u) {
  const P = PATH[id], w = smooth((u - 0.03) / 0.12) * smooth((0.97 - u) / 0.12); let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++;
  const t = clamp((u - P[i][0]) / (P[i + 1][0] - P[i][0])), [yaw, dist, h, roll, fov] = [1, 2, 3, 4, 5].map((k) => bend(P[Math.max(0, i - 1)][k], P[i][k], P[i + 1][k], P[Math.min(P.length - 1, i + 2)][k], t));
  return { w, yaw, dist, h, roll, fov };
}
// How fast time runs: nearly a stop where there is most to see, so that the short leaps last as well.
export const pace = (u, len) => (u ? lerp(1, len > 130 ? 0.44 : len > 70 ? 0.36 : 0.25, smooth((u - 0.1) / 0.1) * smooth((0.72 - u) / 0.12)) : 1);

// ---- Scenery: call it while the month is built -----------------------------------
export function sights(c) {
  const g = c.T.gaps.find((q) => q.s0 >= c.s0 && q.s0 < c.sec.s1); if (!g) return; const lip = g.s0 - c.s0, g1 = g.s1 - c.s0;
  const only = (o) => { c.anims.push((t, dt, s) => { o.visible = s > lip - 240 && s < g1 + 90; }); return o; };
  if (c.id === 'aug') { balloons(c, lip, g1, only); swans(c, lip, only); }
  if (c.id === 'oct') { wave(c, lip, g1, only); bolt(c, lip, g1); }
  if (c.id === 'nov') plane(c, lip, g1, only);
}
function balloons(c, lip, g1, only) {
  const L = g1 - lip, at = [[0.42, -44, 6], [0.8, -30, -9], [1.25, 34, 12], [0.7, 40, -4], [0.62, -78, 16], [0.12, -62, -2], [1.7, -26, 20]], cols = [[0xff3040, 0xffe840], [0x4060ff, 0xffffff], RAIN, [0xffa020, 0xa040d0], [0xff5090, 0xfff0e0], [0x30c050, 0xffe840], [0xffffff, 0xff3040]];
  const n = 48, prof = [[0.9, 0], [2, 1.5], [4.2, 4.4], [6.2, 8], [7.3, 12], [7.2, 15], [5.8, 18.4], [3.2, 20.6], [0.05, 21.4]];
  at.forEach(([u, x, y], i) => {
    const o = only(c.group(lip + u * L, x, c.T.p[g1 + c.s0][1] + y - 12, 0, true)), geo = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), n).toNonIndexed(), P = geo.attributes.position, col = [], C = new THREE.Color(), cc = cols[i];
    for (let k = 0; k < P.count; k += 3) { const X = (P.getX(k) + P.getX(k + 1) + P.getX(k + 2)) / 3, Z = (P.getZ(k) + P.getZ(k + 1) + P.getZ(k + 2)) / 3; C.set(cc[Math.floor(((Math.atan2(Z, X) + Math.PI) / TAU) * 12) % cc.length]); for (let q = 0; q < 3; q++) col.push(C.r, C.g, C.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const b = new Batch(); b.geom('glow', geo, new THREE.Matrix4(), 0xffffff, 0.62); // lit from inside by the burner
    b.box('plain', 0, -5.2, 0, 2.1, 1.5, 2.1, 0x8a5a30); b.box('plain', 0, -3.8, 0, 2.3, 0.18, 2.3, 0x4a2c18); b.box('metal', 0, -1.9, 0, 0.7, 0.4, 0.7, 0xb8bec4); b.light(0, -1, 0, 5, 0xffb050, 2.2, i / 7);
    for (const p of [-1, 1]) for (const q of [-1, 1]) b.cyl('metal', p * 0.95, -3.8, q * 0.95, 0.04, 0.04, 4, 0x3a3a3a, 5); for (const p of [-0.5, 0.45]) { b.ball('plain', p, -3.05, 0.2, 0.24, 0xe8b890); b.cyl('plain', p, -4.2, 0.2, 0.3, 0.26, 1, cc[1], 8); } b.build(o, false);
    const y0 = o.position.y; c.anims.push((t) => { o.position.y = y0 + Math.sin(t * 0.35 + i * 1.7) * 1.4; o.rotation.y = t * 0.07 + i; }); c.star(lip + u * L, x, 0, 26);
  });
}
function swans(c, lip, only) { // the swans of the Alster fly along in a wedge
  const B = new Batch(); B.ball('plain', 0, 0, 0.1, 0.36, 0xffffff, 1, 0.8, 12); B.ball('plain', 0, 0.02, 0.6, 0.27, 0xffffff, 1, 0.8, 10); B.cyl('plain', 0, 0.02, -0.15, 0.17, 0.09, 1.25, 0xffffff, 8, 1, -1.5); B.ball('plain', 0, 0.12, -1.42, 0.14, 0xffffff, 1, 1, 8); B.cone('plain', 0, 0.02, 0.8, 0.22, 0.05, 0xf0f0f0, 8);
  const tri = (v) => B.geom('two', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => +(i % 3 === 1)), 3)), new THREE.Matrix4(), 0xffffff, 1.15);
  for (const x of [-1, 1]) tri([[0.2, 0.12, -0.35], [1.25, 0.12, -0.5], [0.2, 0.12, 0.5], [0.2, 0.12, 0.5], [1.25, 0.12, -0.5], [1.3, 0.12, 0.35], [1.25, 0.12, -0.5], [2.5, 0.12, 0], [1.3, 0.12, 0.35]].flatMap(([a, b, d]) => [a * x, b, d]));
  B.ball('gloss', 0, 0.1, -1.58, 0.075, 0xff8a20, 1, 0.7, 6); const src = new THREE.Group(); B.build(src, false); const n = 9, flap = src.children.filter((m) => m.isMesh).map((m) => {
    const mat = m.material.clone(), old = m.material.onBeforeCompile; mat.side = THREE.DoubleSide; mat.onBeforeCompile = (q, r) => { old?.call(mat, q, r); q.uniforms.uFlap = U.time; q.vertexShader = `uniform float uFlap;\n${q.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y+=pow(max(0.,abs(position.x)-.2),1.25)*sin(uFlap*6.5+instanceMatrix[3][0]*.7)*.5;'); }; mat.customProgramCacheKey = () => `swan${m.material.uuid}`;
    const I = new THREE.InstancedMesh(m.geometry, mat, n); I.frustumCulled = false; c.g.add(I); return only(I); });
  c.anims.push((t, dt, s) => { if (s < lip - 240 || s > lip + 200) return; const d = lip + 14 + (s - lip) * 0.8; for (let i = 0; i < n; i++) { const k = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, m = M4.copy(c.mat(clamp(d + 16 - k * 2.6, 0, c.len - 1), -15 + sd * k * 2.3, 0.4 + Math.sin(t * 0.9 + i) * 0.35 + k * 0.12, Math.PI)); for (const I of flap) I.setMatrixAt(i, m); } for (const I of flap) I.instanceMatrix.needsUpdate = true; });
}
function wave(c, lip, g1, only) { // the storm surge rises under the kart and breaks
  const nx = 90, ny = 30, g = new THREE.PlaneGeometry(1, 1, nx, ny), mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: U.time, uNoise: U.noise, uK: { value: 0 }, uX: { value: 18 }, uF: { value: 0.1 } }, vertexShader: `uniform float uK,uX,uT; varying vec3 vP; varying float vH; varying vec2 q; varying vec3 vE;
    void main(){ q=uv; float e=smoothstep(.0,.42,uv.x)*smoothstep(1.,.55,uv.x), a=(uv.y-.5)*2., H=uK*e*(12.5+1.6*sin(uv.x*23.+uT*1.3)); float h=exp(-a*a*(a<0.?9.:4.)); float curl=smoothstep(.62,1.,h)*H*.34; vec3 p=vec3(uX+a*17.-curl-sin(uv.x*9.)*1.6,h*H-curl*.28-.35,(.5-uv.x)*${(g1 - lip + 26).toFixed(1)}); vH=h; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vec4 v=viewMatrix*w; vE=v.xyz; gl_Position=projectionMatrix*v; }`,
  fragmentShader: `uniform sampler2D uNoise; uniform float uT,uK,uF; varying vec3 vP,vE; varying float vH; varying vec2 q; void main(){ if(uK<.02) discard; vec3 n=normalize(cross(dFdx(vE),dFdy(vE))); float f=.03+.5*pow(1.-abs(dot(n,normalize(vE))),4.); vec2 u=vec2(q.x*9.,q.y*3.2-uT*.22); float a=texture2D(uNoise,u).g, b=texture2D(uNoise,u*3.1+.3).b; float d=texture2D(uNoise,u*7.3+a).g; float foam=smoothstep(.78,1.02,vH+(a-.5)*.55)*(.35+.75*smoothstep(.25,.75,b*.6+d*.5))+smoothstep(.62,.86,a*.5+b*.35+d*.25)*smoothstep(.05,.5,vH)*.4; vec3 c=mix(vec3(.006,.018,.026),vec3(.016,.10,.115),pow(vH,1.8)*(.35+a)); c*=.55+.9*b; foam+=smoothstep(.13,.02,vH)*smoothstep(.35,.7,d*.6+b*.4)*.7; c+=f*vec3(.20,.27,.36); c=mix(c,vec3(.34,.41,.47),clamp(foam,0.,1.)); c*=1.+uF*2.2; float edge=smoothstep(0.,.05,q.x)*smoothstep(1.,.95,q.x); gl_FragColor=vec4(c,1.); if(edge<a) discard; }`, extensions: { derivatives: true } });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = 'surge'; const o = only(c.obj(new THREE.Group(), (lip + g1) / 2, 0, -7.1, 0, true)); o.add(m); c.surge = mat.uniforms; c.anims.push((t, dt, s) => { mat.uniforms.uK.value = smooth((s - lip + 14) / 34) * smooth((g1 + 34 - s) / 40); });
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
export function show(G, dt, real) {
  const T = G.T, me = G.race.me, g = G.gap, id = T.sections[T.sectionAt(g.s0)].id, u = G.fly, P = G.parts, r = Math.random, st = G.leap?.g === g ? G.leap : (G.leap = { g, n: 0, t: 0 }), at = (s, x, y, v) => { const f = T.at(s, {}); return v.set(f.p[0] + f.r[0] * x, y, f.p[2] + f.r[2] * x); }, y = me.y; st.t -= dt; if (G.pic.flash) G.pic.flash = Math.max(0.001, G.pic.flash - (real - dt) * 3.2); /* a flash is short even while time is slow */
  if (id === 'mar') { // each ring of time lights up as the kart goes through it
    const s = g.s0 + 10 + st.n * 14; if (st.n < 6 && me.s > s) { st.n++; const f = T.at(s, {}); for (let k = 0; k < 44; k++) { const a = (k / 44) * TAU, x = Math.sin(a) * 11.4; V.set(f.p[0] + f.r[0] * x, f.p[1] + 2.5 + Math.cos(a) * 11.4, f.p[2] + f.r[2] * x); W.set(f.r[0] * Math.sin(a) * 7 - f.t[0] * 5, Math.cos(a) * 7, f.r[2] * Math.sin(a) * 7 - f.t[2] * 5); P.add(V, W, 0.7 + r() * 0.4, st.n % 2 ? 0x70c0ff : 0xffb040, k % 3 ? 1 : 2, k % 3 ? 0.06 : 0.55, 0.02, -3, 1.2); } }
    if (st.t < 0) { st.t = 0.05; P.add(at(me.s + 10 + r() * 60, (r() - 0.5) * 34, T.p[T.sections[1].s0][1] + 1.6, V), W.set(0, 0, 0), 0.12, 0xffffff, 2, 1.5, 0.3, 0, 0); } // cameras in the street below
  }
  if (id === 'may' && st.t < 0 && u > 0.1 && u < 0.85) { // golden willows open on both sides
    st.t = 0.15; const sd = st.n++ % 3 ? 1 : -1; at(me.s - 12 + r() * 62, sd * (20 + r() * 18), y + 2 + r() * 12, V); P.add(V, W.set(0, 0, 0), 0.2, 0x5a4a30, 2, 5, 1, 0, 0); for (let k = 0; k < 64; k++) { const a = r() * TAU, z = r() * 2 - 1, q = Math.sqrt(1 - z * z), v = 13 + r() * 4; P.add(V, W.set(Math.cos(a) * q * v, z * v + 2, Math.sin(a) * q * v), 1.5 + r(), GOLD[k % 3], k % 2 ? 1 : 2, k % 2 ? 0.13 : 0.4, 0.04, -4, 1.3); }
  }
  if (id === 'aug') { const f = T.at(me.s, {}), p = G.karts[0].g.position; st.s = Math.max(st.s ?? me.s, me.s - 4); for (; st.s < me.s; st.s += 0.34) for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 0.27, b = me.s - st.s + 1.7; P.add(V.set(p.x + f.r[0] * x - f.t[0] * b, p.y + 0.35 - (f.t[1] / Math.hypot(f.t[0], f.t[2])) * b, p.z + f.r[2] * x - f.t[2] * b), W.set(0, 0, 0), 0.65, RAIN[k], 2, 0.22, 0.14, 0, 0); } } // the rainbow goes on behind the kart
  if (id === 'oct') { // the wave runs under the kart, lightning on both sides
    const c = G.world.sec[T.sectionAt(g.s0)], w = c.surge; if (w) { w.uF.value = 0.1 + G.pic.flash; w.uX.value = lerp(24, -4, smooth(u / 0.95)); const top = w.uK.value * 12 - 7; if (st.t < 0 && u > 0.12 && u < 0.9) { st.t = 0.03; for (let k = 0; k < 5; k++) P.add(at(me.s - 6 + r() * 46, w.uX.value - 4 + r() * 3, top - 1, V), W.set((r() - 0.5) * 5, 4 + r() * 8, (r() - 0.5) * 5), 0.7 + r() * 0.5, 0xeaf6ff, k % 2, k % 2 ? 0.03 : 0.5, k % 2 ? 0.01 : 2.2, -11, 0.8); } }
    st.lit = (st.lit || 0) - real; c.bolt.visible = st.lit > 0 && !(st.lit < 0.24 && st.lit > 0.18);
    if ((!st.n && u > 0.3) || (st.n === 1 && u > 0.56)) { strike(G, c, at(me.s + (st.n ? 50 : 90), st.n ? 30 : -26, 0, V)); st.n++; }
  }
  if (id === 'nov' && st.t < 0) { st.t = 0.045 + r() * 0.05; const sd = r() < 0.5 ? -1 : 1; P.add(at(clamp(me.s - 20 + r() * 110, 0, T.len - 2), sd * (72 + r() * 10), T.p[g.s0][1] + r() * 16, V), W.set(0, 0, 0), 0.13, 0x707478, 2, 4 + r() * 4, 1, 0, 0); } // the visitors take pictures
}
// Lightning into the river: a ribbon that faces the camera, with two arms.
const BOLT = 34;
function bolt(c, s0, s1) {
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(BOLT * 18), 3).setUsage(THREE.DynamicDrawUsage)), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 7, 13), side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.frustumCulled = false; m.visible = false; m.name = 'bolt'; c.g.add(m); c.bolt = m; c.anims.push((t, dt, q) => { if (q < s0 || q > s1) m.visible = false; });
}
function strike(G, c, at) {
  G.pic.flash = 1; G.emit('thunder'); G.cam.shake = Math.max(G.cam.shake, 0.55); const foot = at.clone().setY(-7), top = foot.clone().add(V.set((Math.random() - 0.5) * 40, 78, (Math.random() - 0.5) * 40)), side = new THREE.Vector3(1, 0, 0).applyQuaternion(G.pic.cam.quaternion), P = c.bolt.geometry.attributes.position; let q = 0;
  const line = (a, b, steps, w0, w1, rough) => { const p = a.clone(), e = new THREE.Vector3(), out = [a.clone()]; for (let k = 1; k <= steps && q < BOLT; k++, q++) { const t = k / steps; e.copy(a).lerp(b, t); if (k < steps) e.addScaledVector(side, (Math.random() - 0.5) * rough).add(W.set(0, (Math.random() - 0.5) * 2, 0)); const wa = lerp(w0, w1, (k - 1) / steps), wb = lerp(w0, w1, t); [[p, -wa], [p, wa], [e, wb], [p, -wa], [e, wb], [e, -wb]].forEach(([v, d], j) => P.setXYZ(q * 6 + j, v.x + side.x * d, v.y + side.y * d, v.z + side.z * d)); p.copy(e); out.push(p.clone()); } return out; };
  const L = line(top, foot, 18, 0.55, 0.3, 9); for (const k of [6, 11]) line(L[k], W.copy(L[k]).addScaledVector(side, k % 2 ? 17 : -19).add(V.set(0, -20, 0)).clone(), 8, 0.24, 0.04, 5); P.needsUpdate = true; G.leap.lit = 0.34;
  G.parts.burst(foot, 30, 15, 1, [0xffffff, 0xc8e0ff], 1, 0.12, 0.02, -12, 1, 0.9);
}
