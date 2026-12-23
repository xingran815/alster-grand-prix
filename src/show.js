// People and events that play along with the karts: who stands where (dress, once for each month), and what moves when
// somebody comes past (update, react). Places come from events.js. The people themselves move in the shader of people.js.
import * as THREE from '../vendor/three.module.min.js';
import { U, Q, buffers } from './gfx.js';
import * as TX from './textures.js';
import { PLAYER } from './people.js';
import { clamp, damp } from './util.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), MX = new THREE.Matrix4(), QT = new THREE.Quaternion(), P3 = [0, 0, 0], RAIN = [0xe40303, 0xff8c00, 0xffed00, 0x008026, 0x24408e, 0x732982];
const LOOK = { // coats, hats
  pride: [[0xe0218a, 0xff7a00, 0xffd820, 0x20a048, 0x2058d8, 0x8a30b8, 0xf4f4f4, 0x18b0c0], [0xe0218a, 0xff7a00, 0xffd820, 0x20a048, 0x2058d8, 0x8a30b8, 0xf4f4f4]], dance: [[0xff5aa8, 0xffe04a, 0x40d0f0, 0xff8a1a, 0x9a4ae0, 0x50d060, 0xffffff], [0xff5aa8, 0xffe04a, 0x40d0f0, 0x8a4a20, 0xff8a1a]],
  travel: [[0x2a3040, 0x6a2a2a, 0x2f4a4a, 0x7a7a80, 0x8a6a3a, 0x3a4a7a], [0xc8322a, 0xf0ece0, 0x2f5a8a, 0x222222]], model: [[0xc8a86a, 0xe0c020, 0xd86a2a, 0x3a7ac0, 0xc83a2a], [0xf0f0e0, 0xe8d020, 0xc8322a]], race: [[0xd8322a, 0x2a62b8, 0xf0c030, 0x2f8a4a, 0xe8e4da, 0xe0641c, 0x8a3a9a], [0xc8322a, 0xf0ece0, 0x2f5a8a, 0xe0a030]], kiez: [[0x222428, 0x3a2a3a, 0x7a2a2a, 0x2a3550, 0x8a3a6a, 0x1f5a6a], [0xc8322a, 0xf0ece0, 0x222222, 0xe0a030]],
}, FIVE = ['five', 'fiveL', 'five2', 'five2'], MONTH = { apr: 'race', jul: 'dance', aug: 'pride', sep: 'kiez' };

/** The pieces of a..b (metres of the month) where nothing may bar the edge of the road, because people run off it there, are left out. */
export function clear(c, a, b) { let l = [[a, b]]; for (const e of c.course.ents) if (e.type === 'part' && e.s >= c.s0 && e.s < c.sec.s1) { const u = e.s - c.s0 - 3, v = u + e.l + 6; l = l.flatMap(([p, q]) => [[p, Math.min(q, u)], [Math.max(p, v), q]].filter(([x, y]) => y - x > 0.5)); } return l; }

// Those who only watch give way to something that needs the place
const room = (c, s, x, r) => { const e = c.mat(s, x).elements, X = e[12], Z = e[14]; c.crowd.p = c.crowd.p.filter((q) => q.o.mode || Math.hypot(q.x - X, q.z - Z) > r); };
/** Adds the people and things of a month. Called after its scene is built and before its crowd is. */
export function dress(c) {
  const r = c.r, act = c.acts = []; let ng = 0; const list = c.course.ents.filter((e) => e.s >= c.s0 && e.s < c.sec.s1), look = (e) => LOOK[e.look || MONTH[c.id] || 'travel'];
  const put = (s, x, y, ry, L, o, hat, k = r.range(0.94, 1.06)) => c.crowd.add(c.mat(s, x, y, ry).scale(V.set(k, k, k)), r.pick(L[0]), hat ?? r.pick(L[1]), 0, -1, o), face = (side) => (side > 0 ? -1 : 1) * Math.PI / 2, group = (kind, e, s, T) => { act.push({ kind, e, s: c.s0 + s, i: ng, u: 0, dir: 1, tau: r() * 5, T, go: false }); return ng++; };
  for (const e of list) {
    const s0 = e.s - c.s0, L = look(e);
    if (e.type === 'part') for (let s = s0; s < s0 + e.l; s += e.gap) {
      const g = group('part', e, s, 1.45); c.crowd.G[g * 4 + 3] = c.id === 'nov' ? 0 : 0.15; /* the kerb */ const n = Math.max(2, Math.round(e.per * (Q.level ? 1 : 0.7) / 2) * 2);
      for (let j = 0; j < n; j++) {
        const hw = c.hw(s), side = j < n / 2 ? -1 : 1, k = ((j % (n / 2)) + 0.5) / (n / 2), x = side * (2.5 + k * (hw - 3.7) + r.range(-0.4, 0.4)), at = s + r.range(-0.9, 0.9), to = s + (k - 0.5) * e.gap * 0.94, a = c.mat(at, x).elements, ax = a[12], az = a[14], b = c.mat(to, side * (c.hw(to) + 0.6 + r() * 0.14)).elements;
        put(at, x, 0, r.range(-0.25, 0.25), L, { mode: 1, group: g, way: [b[12] - ax, b[14] - az], calm: e.calm, loud: j % (n / 2) === 0 && e.loud.includes('five') ? r.pick(FIVE) : r.pick(e.loud) });
      }
    }
    else if (e.type === 'five') { const gap = (e.row ? 2 : 1.15) / Math.min(1, Q.crowd + 0.2); for (let s = s0 + 1 + (e.side > 0 ? 0.4 : 0); s < s0 + e.l; s += gap * r.range(0.9, 1.1)) { const x = e.side * (c.hw(s) + e.off + r() * 0.08); room(c, s, x, 0.5); put(s, x, 0.15, face(e.side) + r.range(-0.2, 0.2), L, { mode: 4, calm: r.pick(['clap', 'cheer', 'dance', 'clap2']), loud: r.pick(FIVE) }); } }
    else if (e.type === 'cup') { const g = group('cup', e, s0), bag = e.kind === 'sandbag'; room(c, s0, e.x, 1.6); if (bag) for (let q = -6; q <= 6; q += 2) room(c, s0 + q, e.x + 2.7, 1.6); put(s0, e.x, 0.18, face(e.side), bag ? [[0xe05a18]] : [[0x2a62b8, 0xe8f0f8]], { kind: bag ? 'bag' : 'cup', mode: 4, group: g }, bag ? 0xa88c5c : 0xd4ecff); }
    else if (e.type === 'cue' && e.what === 'snow') { const g = group('throw', e, s0 + 34, 1.6); for (let i = 0; i < 3; i++) put(s0 + 34 + i * 1.3, e.side * (c.hw(s0 + 34) + e.off + (i % 2) * 0.4), 0.15, face(e.side) + 0.3, [[0xd8322a, 0x2a8ad0, 0xf0b020], [0xf0ece0, 0xc8322a]], { mode: 2, group: g, calm: 'clap', loud: 'throw' }, undefined, 0.66 + i * 0.04); }
    else if (e.type === 'cue' && e.what === 'toss') { const g = group('throw', e, e.from - c.s0, 1.5), s = e.from - c.s0, x = e.side * (c.hw(s) + e.off); if (c.id === 'aug') truck(c, s, x, L); for (let i = 0; i < 2; i++) put(s + 0.6 + i * 1.5, x - e.side * 0.95, 1.5, face(e.side), L, { mode: 2, group: g, calm: 'dance', loud: 'throw' }); }
    else if (e.type === 'cue' && e.what === 'flagpass') bigFlag(c, s0, e.l, L);
    else if (e.type === 'cue' && e.what === 'confetti') for (const sd of [-1, 1]) { const x = sd * (c.hw(s0 + 22) + 1.5), b = c.at(s0 + 22, x, 0.15, sd * 0.5); b.box('plain', 0, 0, 0, 0.7, 0.16, 0.9, 0x20222a); for (const q of [-0.3, 0.3]) b.box('metal', q, 0.1, 0, 0.06, 0.6, 0.3, 0xc0c6cc); b.cyl('gloss', 0, 0.45, 0.35, 0.17, 0.2, 1.25, RAIN[(ng + sd + 6) % 6], 16, 1, -0.75); b.cyl('metal', 0, 1.32, -0.45, 0.215, 0.215, 0.08, 0xe8ecf0, 16, 1, -0.75); }
    else if (e.type === 'cue' && e.bells) for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const s = s0 + 24 + i * 7 + r() * 3; put(s, sd * (c.hw(s) + (sd > 0 ? 5.95 : 0.8)), 0.14, face(sd), L, { kind: 'bell', mode: 4 }, 0xd8a030); }
  }
  lights(c);
}
function truck(c, s, x, L) { // one more float for the parade, with its dancers; the crowd makes room for it
  for (let q = -6; q <= 6; q += 1.5) room(c, s + q, x, 1.9);
  c.put('schlager', s, x, 0.15, 0, { snow: false }); for (let k = 0; k < 10; k++) c.crowd.add(c.mat(s + 3.4 - (k >> 1) * 1.35, x + (k % 2 ? 0.5 : -0.2) + c.r.range(-0.15, 0.15), 1.5, c.r.range(-0.8, 0.8)), c.r.pick(L[0]), c.r.pick(L[1]), 1.8);
}
// The great rainbow flag, held up over the road on poles by those who carry it. It sags, ripples and lifts above a kart.
const wind = (m) => { m.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.uniforms.uP = PLAYER.p; s.uniforms.uD = PLAYER.d;
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec4 uP,uD; vec3 bill(vec3 p,vec2 w){ float e=1.-w.x*w.x, d=w.y-dot(uP.xz,uD.xy), g=length(p.xz-uP.xz); float b=exp(-g*g/16.)*smoothstep(0.,20.,uD.z); p.y+=-.62*e+e*(sin(w.y*1.1-uTime*3.2+w.x*1.7)*.13+sin(w.y*.55+uTime*2.1-w.x*2.6)*.12)+b*(.75+.22*sin(g*3.2-uTime*16.))+e*.30*sin(d*1.3+uTime*13.)*smoothstep(1.,-3.,d)*smoothstep(-26.,-6.,d); return p; } attribute vec2 aW;`)
    .replace('#include <beginnormal_vertex>', 'vec3 q0=bill(position,aW), q1=bill(position+vec3(uD.x,0.,uD.y)*.3,aW+vec2(0.,.3)), q2=bill(position+vec3(-uD.y,0.,uD.x)*.3,aW+vec2(.03,0.)); vec3 objectNormal=normalize(cross(q1-q0,q2-q0)); if(objectNormal.y<0.) objectNormal=-objectNormal;').replace('#include <begin_vertex>', 'vec3 transformed=q0;');
  }; return m; };
function bigFlag(c, s0, l, L) {
  const n = 22, m = Math.round(l * 1.5), p = [], col = [], w = [], ix = [], C = new THREE.Color(), H = 4.9, dir = c.dir(s0 + l / 2);
  for (let j = 0; j <= m; j++) for (let k = 0; k < 6; k++) for (let i = 0; i <= 4; i++) { const s = s0 + (j / m) * l, hw = c.hw(s) + 0.75, u = ((k + i / 4) / 6) * 2 - 1, e = c.mat(s, u * hw, H).elements; p.push(e[12], e[13], e[14]); w.push(u, e[12] * dir.x + e[14] * dir.z); C.set(RAIN[k]); col.push(C.r, C.g, C.b); if (j < m && i < 4) { const a = (j * 6 + k) * 5 + i; ix.push(a, a + 1, a + 31, a, a + 31, a + 30); } }
  const g = buffers({ position: p, color: col, normal: p.map((_, i) => +(i % 3 === 1)) }, ix); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 2)); const me = new THREE.Mesh(g, wind(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, emissive: 0xffffff }))); const mt = me.material, was = mt.onBeforeCompile;
  mt.onBeforeCompile = (s) => { was(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=diffuseColor.rgb*(gl_FrontFacing?.10:.34);'); }; mt.emissiveIntensity = 0; me.castShadow = me.receiveShadow = true; me.frustumCulled = false; me.name = 'bigflag'; c.g.add(me); // daylight comes through the cloth
  for (const sd of [-1, 1]) for (let i = 0; i <= n / 4; i++) { const s = s0 + (i / (n >> 2)) * l, x = sd * (c.hw(s) + 0.78); c.at(s, x, 0.1).cyl('plain', 0, 0, 0, 0.024, 0.02, H - 0.08, 0xe8e0d0, 7); room(c, s, x, 0.62); c.crowd.add(c.mat(s, x + sd * 0.34, 0.15, (sd > 0 ? -1 : 1) * Math.PI / 2), c.r.pick(L[0]), c.r.pick(L[1]), 0, -1, { calm: 'carry', loud: 'carry' }); }
}
// Lamps and phones that go up as the player passes: at the march in December and in the quiet ground in May.
function lights(c) {
  const quiet = c.course.ents.filter((e) => e.quiet && e.s >= c.s0 && e.s < c.sec.s1); if (!quiet.length) return; const p = [], a = quiet[0].s - 60, b = quiet.at(-1).s + 90, near = (x, z) => { for (let s = a; s < b; s += 12) { const o = c.T.p[Math.floor(clamp(s, 0, c.T.len - 1))]; if ((o[0] - x) ** 2 + (o[2] - z) ** 2 < 900) return true; } return false; };
  for (const q of c.crowd.p) if (q.sign < 0 && q.o.kind !== 'lantern' && q.seed % 0.1 < 0.035 && near(q.x, q.z)) { p.push(q.x + Math.sin(q.yaw) * 0.25, q.y + 1.95 * q.scale, q.z + Math.cos(q.yaw) * 0.25, q.seed); q.o = { calm: 'idle', loud: 'lift', mode: 3 }; } for (const f of c.fans || []) if (c.r() < 0.16) p.push(f.x, f.y + 1.9, f.z, c.r()); if (!p.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 4 < 3), 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 4 === 3), 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.time, uPx: U.px, uP: PLAYER.p, uD: PLAYER.d, map: { value: TX.glowSprite() } }, vertexShader: 'attribute float seed; uniform float uTime,uPx; uniform vec4 uP,uD; varying float k; void main(){ vec3 p=position; vec2 w=p.xz-uP.xz; float al=dot(w,uD.xy)+(seed-.5)*14.; k=smoothstep(62.,26.,al)*smoothstep(-24.,-6.,al)*(.8+.2*sin(uTime*2.+seed*60.)); p.y+=.12*sin(uTime*1.7+seed*40.)*k-.5*(1.-k); p.x+=.10*sin(uTime*1.3+seed*70.); vec4 e=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*e; gl_PointSize=k<.02?0.:clamp(.85*uPx/-e.z,2.5,60.); }', fragmentShader: 'uniform sampler2D map; varying float k; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(mix(vec3(1.,.62,.28),vec3(1.,.93,.8),a)*a*k*2.2,1.); }' })); m.frustumCulled = false; m.renderOrder = 9; m.name = 'raised'; c.g.add(m);
}

// ---- What moves during the race
const FB = (() => { let g; return () => { if (g) return g; const q = new THREE.IcosahedronGeometry(0.8, 9), p = q.attributes.position, n = p.count, col = new Float32Array(n * 3), t = (1 + Math.sqrt(5)) / 2, ax = []; for (const a of [-1, 1]) for (const b of [-t, t]) ax.push(new THREE.Vector3(0, a, b).normalize(), new THREE.Vector3(a, b, 0).normalize(), new THREE.Vector3(b, 0, a).normalize()); for (let i = 0; i < n; i += 3) { V.set(0, 0, 0); for (let k = 0; k < 3; k++) V.add(W.fromBufferAttribute(p, i + k)); V.normalize(); const d = ax.map((a) => a.dot(V)).sort((x, y) => y - x), c = d[0] > 0.925 ? 0.02 : d[0] - d[1] < 0.02 ? 0.45 : 0.9; for (let k = 0; k < 9; k++) col[i * 3 + k] = c; } q.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(p.array, (v) => v / 0.8), 3)); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); return (g = q); }; })();
export class Show {
  constructor(scene, course, parts) {
    this.T = course.track; this.ents = course.ents; this.parts = parts; this.hype = this.joy = this.near = 0; this.f = {}; this.root = new THREE.Group(); scene.add(this.root); this.flares = 0; this.spin = new THREE.Quaternion();
    this.ball = new THREE.Mesh(FB(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })); this.ball.castShadow = true; this.ball.visible = false;
    // snowballs, flowers and sweets in the air
    this.air = []; const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 24); fl.frustumCulled = false; fl.count = 0; fl.castShadow = true; this.fly = fl; for (let i = 0; i < 24; i++) { fl.setColorAt(i, new THREE.Color(1, 1, 1)); this.air.push({ t: 9, T: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), snow: false }); } this.next = 0;
    // two lamps on the stage that follow the kart, and their spot on the road
    const cone = new THREE.ConeGeometry(1, 1, 20, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2); this.beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(0.75, 0.62, 1) }, k: { value: 0 } }, vertexShader: 'varying float l; varying vec3 n,e; void main(){ l=position.z; vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; e=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; uniform float k; varying float l; varying vec3 n,e; void main(){ float f=pow(abs(dot(normalize(n),normalize(e))),3.); gl_FragColor=vec4(c*f*k*(1.-l*.6)*smoothstep(1.,6.,length(e)),1.); }' });
    this.beams = [-3, 3].map(() => { const m = new THREE.Mesh(cone, this.beamM); m.frustumCulled = false; m.visible = false; m.renderOrder = 9; return m; }); this.spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TX.glowSprite(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -6 })); this.spot.visible = false; this.root.add(this.ball, fl, ...this.beams, this.spot);
    this.stages = course.ents.filter((e) => e.beam);
  }
  reset(world) { this.hype = this.joy = 0; for (const a of this.air) a.t = 9; this.fly.count = 0; for (const c of world.sec) if (c?.acts) for (const a of c.acts) { a.u = 0; a.go = false; } }
  world(s, x, h, v) { this.T.world(s, x, h, P3); return v.set(P3[0], P3[1], P3[2]); }
  launch(a, b, T, col, snow) { const q = this.air[this.next]; this.fly.setColorAt(this.next, W3.set(col)); this.fly.instanceColor.needsUpdate = true; this.next = (this.next + 1) % 24; q.a.copy(a); q.b.copy(b); q.t = 0; q.T = T; q.snow = snow; this.fly.count = 24; }
  update(G, dt) {
    const R = G.race, me = R.me, T = this.T, o = T.at(me.s, this.f), h = Math.hypot(o.t[0], o.t[2]) || 1, kp = G.karts[0].g.position; this.hype = Math.max(0, this.hype - dt * 0.45); this.joy = Math.max(0, this.joy - dt / 6);
    PLAYER.p.value.set(kp.x, kp.y, kp.z, 0.34 + 0.34 * clamp((me.v - 20) / 25) + (me.pos === 1 && !R.cruise ? 0.2 : 0) + this.hype + this.joy); PLAYER.d.value.set(o.t[0] / h, o.t[2] / h, me.v, Math.min(1, this.joy * 2));
    if (me.air && me.airT > 0.5) this.hype = Math.max(this.hype, me.big ? 0.6 : 0.35);
    for (const i of G.world.on) { const c = G.world.sec[i]; if (c?.acts && c.crowd.G) this.act(c, R, dt); }
    this.showBall(R, dt); this.showAir(dt); this.follow(me, kp, dt);
    if (this.joy > 0.25 && (this.flares -= dt) < 0) { this.flares = 0.16; const s = me.s + 10 + Math.random() * 60, x = (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 30); this.world(s, x, 0, V); V.y += 5 + Math.random() * 6; this.parts.burst(V, 16, 9, 1.5, [0x2a6aff, 0xffffff, 0x9ab8ff], 3, 0.16, 0.12, -4, 1.3); this.parts.add(V, W.set(0, 5, 0), 0.9, 0xff5a3a, 2, 3.6, 0.6, 0, 1); }
  }
  // The groups of people: they leave the road some three seconds ahead of the first kart and return well behind the last
  act(c, R, dt) {
    const P = c.crowd.G, me = R.me; for (const a of c.acts) {
      if (a.kind === 'part') {
        const d = a.s - me.s; if (d > 260 || d < -60) continue; let need = false, left = 9; for (const k of R.karts) { const q = a.s - k.s; if (q > -30 && q < Math.max(100, k.v * 3.4)) { need = true; if (q > 0) left = Math.min(left, (q - 50) / Math.max(8, k.v)); } }
        if (need) a.u = Math.min(1, a.u + dt * Math.max(1 / a.T, left > 0 ? (1 - a.u) / Math.max(0.05, left) : 20)); else a.u = Math.max(0, a.u - dt / (a.T * 1.3)); if (!a.u && d > 0) a.tau += dt; a.dir = damp(a.dir, need ? 1 : -1, 9, dt);
        P[a.i * 4] = a.u; P[a.i * 4 + 1] = a.dir; P[a.i * 4 + 2] = a.tau;
      } else if (a.kind === 'throw') { if (a.go) { const u0 = a.u; a.u += dt / a.T; if (u0 < 0.44 && a.u >= 0.44) this.release(a, me); if (a.u >= 1) { a.u = 0; a.go = false; } } P[a.i * 4] = a.u; }
      else if (a.kind === 'cup') { const e = R.ents[a.e.i]; P[a.i * 4] = e?.dead ? 1 : 0; }
    }
  }
  release(a, me) { // three balls or handfuls leave the hands
    const e = a.e, snow = e.what === 'snow'; for (let i = 0; i < (snow ? 3 : 6); i++) { const hw = this.T.hw[Math.floor(a.s)]; this.world(a.s + (i % 3) * 1.3, e.side * (hw + e.off - (snow ? 0.4 : 1.4)), snow ? 1.35 : 3.1, V); this.world(a.s + (snow ? 6 + i * 4 : 2 + i * 4), snow ? me.x + (i - 1) * 2.6 : e.side * (4 - i * 1.4), 0.1, W4); this.launch(V, W4, snow ? 0.75 : 0.9, snow ? 0xffffff : [0xffc814, 0xff5aa8, 0xffe04a][i % 3], snow); }
  }
  showAir(dt) { if (!this.fly.count) return; let any = false; this.air.forEach((q, i) => { if (q.t < q.T) { q.t += dt; any = true; const u = Math.min(1, q.t / q.T); V.copy(q.a).lerp(q.b, u); V.y += 4 * u * (1 - u) * 1.7; const k = q.snow ? 1.15 : 0.95; MX.makeScale(k, k, k).setPosition(V); if (q.t >= q.T) this.parts.burst(q.b, q.snow ? 16 : 7, 5, 0.6, q.snow ? [0xffffff] : [0xffd040, 0xff9ac8, 0xffffff], q.snow ? 0 : 1, q.snow ? 0.14 : 0.03, q.snow ? 0.6 : 0.01, -8); } else MX.makeScale(0, 0, 0); this.fly.setMatrixAt(i, MX); }); if (!any) this.fly.count = 0; this.fly.instanceMatrix.needsUpdate = true; }
  showBall(R, dt) {
    let b = null; for (const q of R.balls) if (q.on && Math.abs(q.s - R.me.s) < 260) b = q; this.ball.visible = !!b; if (!b) return; const m = this.ball; V.set(b.p[0], b.p[1], b.p[2]); W.copy(V).sub(m.position); m.position.copy(V); W.y = 0; const d = W.length(); if (d > 0.001 && d < 4) { W.normalize(); W4.copy(Y).cross(W); m.quaternion.premultiply(QT.setFromAxisAngle(W4, d / 0.8)); }
    if (b.on === 2 && dt) this.parts.add(V, W.set(0, 0, 0), 0.35, 0xdfe8ff, 2, 0.5, 0.05, 0, 0);
  }
  follow(me, kp, dt) {
    let e = null; for (const q of this.stages) if (Math.abs(q.beam[0] - me.s) < 45) e = q; this.near = damp(this.near, e ? 1 : 0, 5, dt); const on = this.near > 0.02; if (e) this.stage = e; for (const m of this.beams) m.visible = on; this.spot.visible = on; if (!on || !this.stage) return; this.hype = Math.max(this.hype, 0.4 * this.near);
    const [s, side] = this.stage.beam, hw = this.T.hw[Math.floor(s)]; this.beamM.uniforms.k.value = 0.4 * this.near; this.beams.forEach((m, i) => { this.world(s + (i ? 7 : -7), side * (hw + 14.5), 9.4, m.position); const l = m.position.distanceTo(kp); m.lookAt(kp); m.scale.set(1.2, 1.2, l); }); this.spot.position.copy(kp); this.spot.position.y += 0.12; this.world(me.s, me.x, 1, W).sub(this.world(me.s, me.x, 0, V)); this.spot.quaternion.setFromUnitVectors(V.set(0, 1, 0), W); this.spot.scale.setScalar(7.5); this.spot.material.color.setRGB(0.4 * this.near, 0.32 * this.near, 0.55 * this.near);
  }
  react(e, G) {
    const me = G.race.me, k = e.id >= 0 ? G.race.karts[e.id] : me, own = k === me, p = this.parts; if (!own && Math.abs(k.s - me.s) > 60) return;
    switch (e.type) {
      case 'highfive': { const s = this.world(k.s + 0.4, k.x + e.side * 1.15, 0.95 + k.h, V); p.burst(s, own ? 9 : 4, 4.5, 0.4, [0xffe08a, 0xffffff, 0xff9ac8], 1, 0.035, 0.01, -5); p.add(s, W.set(0, 1, 0), 0.22, 0xffe0a0, 2, 0.55, 0.1, 0, 1); break; }
      case 'confetti': for (const sd of [-1, 1]) { this.world(e.s + 22, sd * (this.T.hw[Math.floor(e.s + 22)] + 1), 1.6, V); for (let i = 0; i < 90; i++) { const f = this.T.at(e.s + 22, this.f2 || (this.f2 = {})), a = 3 + Math.random() * 9, b = -2 + Math.random() * 9; W.set(-f.r[0] * sd * a + f.t[0] * b, 8 + Math.random() * 8, -f.r[2] * sd * a + f.t[2] * b); p.add(V, W, 2.4 + Math.random() * 1.6, RAIN[i % 6], 3, 0.17, 0.13, -5.5, 1.4); } p.burst(V, 7, 5, 0.6, [0xffffff], 0, 0.4, 1.6, 0); } break;
      case 'goal': this.joy = 1; this.hype = 0.7; V.fromArray(G.race.balls[0].p); p.burst(V, 60, 12, 1.4, [0x2a6aff, 0xffffff, 0xffd040], 1, 0.06, 0.01, -5); break;
      case 'kick': p.burst(this.world(k.s + 1.4, k.x, 0.8, V), 14, 7, 0.45, [0xffffff, 0xc8e0a0], 1, 0.035, 0.01, -9); break;
      case 'cup': if (e.kind === 'water') p.burst(this.world(k.s + 0.6, k.x + Math.sign(k.x), 1.2, V), 16, 5, 0.6, [0xbfe4ff, 0xffffff], 1, 0.04, 0.02, -12); else p.burst(this.world(k.s, k.x, 0.7, V), 10, 3, 0.7, [0xb09468], 0, 0.2, 0.9, -3); break;
      case 'toss': case 'snow': for (const i of G.world.on) for (const a of G.world.sec[i].acts || []) if (a.kind === 'throw' && a.e.i === e.i) a.go = true; break;
      case 'trick': case 'land': if (own && (e.big || e.type === 'trick' || e.trick)) this.hype = Math.max(this.hype, 0.5); break;
    }
  }
}
const W3 = new THREE.Color(), W4 = new THREE.Vector3();
