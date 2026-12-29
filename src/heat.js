// The June heatwave, 39.1 °C: a white sun over the road, mirages, soft tar, a Christmas that melts, and water in arcs across the road.
import * as THREE from '../vendor/three.module.min.js';
import { U, Q, buffers, sign } from './gfx.js';
import * as TX from './textures.js';
import { TAU, clamp, lerp } from './util.js';
import { OLD, SUM, fountainAt, parasol, tuft } from './kit.js';
import { C } from './cities.js';

const PI = Math.PI, BRIGHT = [0xe8352a, 0x2a86d8, 0xf6c020, 0x28a860, 0xff7aa0, 0xffffff], STRAW = [0xf0e0b0, 0xffffff, 0xe8d088], X = new THREE.Matrix4(), V = new THREE.Vector3();

// a: metres at which the walls of the tunnel ramp begin, b: metres at which they end behind the tunnel
export function heatwave(c, a, b) {
  const L = c.len, r = c.r, E = c.course.ents.filter((e) => e.s >= c.s0 && e.s < c.s0 + L).map((e) => ({ ...e, s: e.s - c.s0 })), sprays = E.filter((e) => e.type === 'spray');
  for (const [u, v] of [[0, a], [b, L]]) {
    c.kerb(u, v, 0, 4.4); c.both('lawn', u, v, [[4.3, 0.18], [5, 0.24], [14, 0.4], [80, 0.6]], 0xe8b878, { clamp: true, bump: 0.35, step: 4, k: 1.45 }); // grass as dry as straw
    for (let i = 0; i < (v - u) * 5; i++) { const s = u + r() * (v - u), sd = r() < 0.5 ? -1 : 1; tuft(c.at(s, sd * (c.hw(s) + 4.6 + r() ** 2 * 12), 0.16, r() * 6), r, [0xc8a850, 0xd8bc6a, 0xb08c3c, 0xe0c880]); }
    for (const sd of [-1, 1]) { c.street(u + 12, v - 8, sd, 21, { kinds: OLD, icicles: false }); c.people(u + 10, v - 10, sd, 5, 11, 0.42, { y: 0.24, amp: 0.25, mix: ['talk', 'idle', ''], turn: 0.5, coats: SUM, summer: true, hats: STRAW }); }
    c.trees(u + 5, v - 8, 15, 8, { leaf: true, spread: 9 }); c.lamps(u + 14, v - 6, 34); for (let i = 0; i < (v - u) * 0.07 * Q.crowd; i++) { const s = u + 8 + r() * (v - u - 16); c.crowd.add(c.mat(s, c.hw(s) + 1 + r() * 1.2, 0.14, r() < 0.5 ? 0 : PI), r.pick(SUM), r.pick(STRAW), 0, -1, { kind: 'walk', travel: 12, summer: true }); }
  }
  shade(c, a, b); wilted(c, a);
  { const s = a + 75, w = c.hw(s) + 1.5, m = c.at(s, 0, 0); for (let i = 1; i < 34; i++) { const q = (i / 34) * PI, l = r.range(0.4, 1.9), x = Math.cos(q) * (w - 0.15), y = 4.8 + Math.sin(q) * (w - 0.15); m.cone('gloss', x, y, 1.7 + r.range(-0.3, 0.3), 0.14 + l * 0.07, -l, 0xbfe6f8, 7); if (i % 2) m.ball('snow', x * 1.03, y + 0.1, 1.9, r.range(0.35, 0.6), 0xffffff, 1, 0.5, 10); } } // it is winter down there: ice hangs from the arch of the tunnel
  const jets = []; for (const e of sprays) source(c, e, jets); for (const s of [168, 292]) sprinkler(c, s, s < 200 ? -1 : 1, jets);
  for (let i = 0; i < 26 * Q.crowd; i++) { const m = c.mat(a + 70 + r() * 8, r.range(-7, 7), 0.3).elements; jets.push([m[12], m[13], m[14], r.range(-1, 1), 0.5, r.range(-1, 1), 5, r(), 2, 2.2]); } // cold breath out of the tunnel
  water(c, jets); floor(c, E, a); mirage(c, a); glare(c, a);
}

// Water on its way: list of [x, y, z, vx, vy, vz, seconds in the air, phase, kind 0 stream 1 splash 2 mist, size]
function water(c, list) {
  const g = new THREE.InstancedBufferGeometry(), n = list.length, p = new Float32Array(n * 3), v = new Float32Array(n * 3), d = new Float32Array(n * 4); list.forEach((q, i) => { p.set(q.slice(0, 3), i * 3); v.set(q.slice(3, 6), i * 3); d.set(q.slice(6), i * 4); });
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('p', new THREE.InstancedBufferAttribute(p, 3)); g.setAttribute('w', new THREE.InstancedBufferAttribute(v, 3)); g.setAttribute('d', new THREE.InstancedBufferAttribute(d, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.time, puff: { value: TX.puffSprite() } },
    vertexShader: 'attribute vec3 p,w; attribute vec4 d; uniform float uT; varying vec2 v; varying float vA,vK; void main(){ v=position.xy; vK=d.z; float l=fract(d.y+uT/d.x), t=l*d.x; vec3 q=p+w*t; float gr=vK>1.5?.0:9.8; q.y-=gr*t*t*.5; vec4 e=viewMatrix*vec4(q,1.); if(vK<1.5){ vec3 u=(viewMatrix*vec4(w-vec3(0.,gr*t,0.),0.)).xyz; float L=length(u.xy); vec2 a=L>.05?u.xy/L:vec2(0.,1.); float s=d.w*(vK<.5?.35+l*1.5:1.-l*.5); e.xy+=a*v.y*(s+L*.020)+vec2(-a.y,a.x)*v.x*s; vA=vK<.5?.95-l*.45:1.-l; } else { e.xy+=v*d.w*(.6+l*1.6); vA=sin(l*3.14); } vA*=smoothstep(.4,2.,-e.z); gl_Position=projectionMatrix*e; }',
    fragmentShader: 'uniform sampler2D puff; varying vec2 v; varying float vA,vK; void main(){ if(vK>1.5){ gl_FragColor=vec4(vec3(.95,1.02,1.08),texture2D(puff,v*.5+.5).a*vA*.16); } else { float r=dot(v,v); if(r>1.) discard; gl_FragColor=vec4(mix(vec3(1.5,1.6,1.65),vec3(.62,.80,.95),r),(1.-r*r)*vA*.8); } }' });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 9; me.name = 'jets'; c.g.add(me);
}
// One jet from A to B (world points). T: seconds in the air
function jet(c, list, A, B, T, n, size = 0.09, loose = 0.7) {
  const r = c.r; n = Math.round(n * [0.6, 0.85, 1][Q.level ?? 2]);
  for (let i = 0; i < n; i++) { const j = () => (r() + r() - 1) * loose; list.push([A[0], A[1], A[2], (B[0] - A[0]) / T + j(), (B[1] - A[1]) / T + 4.9 * T + j(), (B[2] - A[2]) / T + j(), T, r(), 0, size * r.range(0.7, 1.4)]); }
  for (let i = 0; i < n * 0.4; i++) { const w = r() * TAU, q = r.range(0.6, 2.8); list.push([B[0] + r.range(-0.6, 0.6), B[1], B[2] + r.range(-0.6, 0.6), Math.cos(w) * q, r.range(1.4, 3.6), Math.sin(w) * q, r.range(0.35, 0.7), r(), 1, size * 0.5]); }
  for (let i = 0; i < n * 0.07; i++) list.push([B[0] + r.range(-1.4, 1.4), B[1] + r.range(0, 1.2), B[2] + r.range(-1.4, 1.4), r.range(-0.5, 0.5), 0.5, r.range(-0.5, 0.5), r.range(1.6, 3), r(), 2, 1.5]);
}
// Whoever sprays the road at an 'spray' of the course: an open hydrant with children, the fire brigade, or neighbours with garden hoses
function source(c, e, jets) {
  const r = c.r, sd = Math.sign(e.x), s = e.s, h = c.hw(s), kind = { 134: 'fire', 262: 'hose' }[Math.round(s)] || 'hydrant', at = (s, x, y) => { const m = c.mat(s, x, y).elements; return [m[12], m[13], m[14]]; };
  const kid = (s, x, y, move = 'jump') => { const k = r.range(0.6, 0.72); c.crowd.add(c.mat(s, x, y, r() * TAU).scale(V.set(k, k, k)), r.pick(BRIGHT), r.pick(STRAW), 0, -1, { calm: move, loud: move, summer: true }); };
  if (kind === 'fire') {
    const x = sd * (h + 6.4); c.put('fire', s + 3, x, 0.2, 0.06, { snow: false }); for (const q of [-1, 1]) c.b.at(c.mat(s + 3 + q * 3, x, 3.3)).light(0, 0, 0, 2.6, 0x3a70ff, 2, r()); const b = c.at(s + 1, x, 3.1); b.cyl('metal', 0, 0, 0, 0.3, 0.25, 0.5, 0x9aa2a8, 12); b.cyl('gloss', sd * -0.5, 0.42, 0, 0.12, 0.16, 1.5, 0xd8e020, 10, 1, 0, sd * 1.0); c.people(s - 4, s + 1, sd, 1.4, 0.8, 0.5, { y: 0.14, amp: 0.6, coats: [0x1a2238], hats: [0xe8e020] });
    for (let i = 0; i < 4; i++) jet(c, jets, at(s + 1, x - sd * 1.1, 4.1), at(s + r.range(-1.4, 1.4), lerp(sd * 1.0, sd * (h - 1), i / 3), 0.05), 1.35, 170, 0.12, 0.6); rainbow(c, s + 2, sd * 5, 6.4);
  } else if (kind === 'hose') {
    for (let i = 0; i < 3; i++) { const q = s - 3 + i * 3, x = sd * (h + 2.4 + i % 2); c.crowd.add(c.mat(q, x, 0.14, -sd * PI / 2), r.pick(SUM), r.pick(STRAW), 0.3, -1, { kind: 'mug', summer: true }); const b = c.at(q, x, 0); let l = null; for (let k = 0; k <= 9; k++) { const p = new THREE.Vector3(sd * (k * 0.62 - 0.45), k ? 0.2 + 1.0 * Math.max(0, 1 - k / 2) ** 2 : 1.2, 0.2 + 0.5 * Math.sin(k * 1.3 + i)); if (l) tube(b, 'gloss', [l, p], 0.035, 0x2f9a48); l = p; } b.ball('gloss', sd * -0.5, 1.2, 0.2, 0.07, 0xf0c020, 1, 1, 6); jet(c, jets, at(q, x - sd * 0.55, 1.25), at(s + r.range(-0.8, 0.8), sd * (0.8 + i * 2.5), 0.05), 0.95, 150, 0.075, 0.45); }
  } else {
    const x = sd * (h + 1.1), b = c.at(s, x, 0.14); b.cyl('gloss', 0, 0, 0, 0.2, 0.17, 0.95, 0xd8261c, 14); b.ball('gloss', 0, 0.98, 0, 0.21, 0xd8261c, 1, 0.8, 12); b.cyl('metal', 0, 1.1, 0, 0.06, 0.06, 0.12, 0xc8ced2, 6); for (const q of [-1, 1]) b.cyl('metal', 0, 0.68, q * 0.16, 0.11, 0.11, 0.2, 0xc8ced2, 10, 1, q * PI / 2); b.cyl('metal', -sd * 0.12, 0.7, 0, 0.13, 0.13, 0.24, 0xc8ced2, 10, 1, 0, sd * PI / 2);
    for (let i = 0; i < 4; i++) jet(c, jets, at(s, x - sd * 0.4, 0.86), at(s + r.range(-1.2, 1.2), sd * (h - 1.6 - i * 2.05), 0.05), 0.62 + i * 0.13, 150, 0.1, 0.55); for (let i = 0; i < 7; i++) kid(s + r.range(-5, 5) + (i % 2 ? 2 : -2), sd * (h + r.range(0.7, 2.8)), 0.14, i % 3 ? 'jump' : 'cheer');
  }
  c.star(s, e.x + sd * 2.5, 1.5, 9);
}
function sprinkler(c, s, sd, jets) { // on the dry lawn, with children who run through it
  const r = c.r, m = c.mat(s, sd * (c.hw(s) + 9), 0.4).elements, o = [m[12], m[13], m[14]]; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; jet(c, jets, o, [o[0] + Math.cos(a) * 3.6, o[1] - 0.1, o[2] + Math.sin(a) * 3.6], 1.0, 34, 0.05, 0.3); }
  for (let i = 0; i < 6; i++) { const a = r() * TAU, k = r.range(0.58, 0.72); c.crowd.add(c.mat(s + Math.cos(a) * 3, sd * (c.hw(s) + 9 + Math.sin(a) * 2.6), 0.3, r() * TAU).scale(V.set(k, k, k)), r.pick(BRIGHT), r.pick(STRAW), 0, -1, { calm: 'jump', loud: 'jump', summer: true }); }
}
function rainbow(c, s, x, R) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float r=length(vec2(v.x*2.-1.,v.y)), h=(r-.80)/.18; if(h<0.||h>1.) discard; vec3 c=clamp(abs(mod((1.-h)*4.6+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); gl_FragColor=vec4(c*sin(h*3.14)*.42*smoothstep(0.,.25,v.y),1.); }' });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R).translate(0, R / 2, 0), m); me.renderOrder = 8; c.obj(me, s, x, 0);
}

// ---- Things that melt
const tube = (b, mat, pts, R, col, k = 1) => b.geom(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 5, R, 8).toNonIndexed(), b.local(0, 0, 0), col, k);
function wax(b, pts, R, cols, n = 11, ends = true) { const q = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); for (let i = 0; i < n; i++) tube(b, 'gloss', [0, 0.5, 1].map((k) => q.getPoint((i + k) / n)), R, cols[i % cols.length]); if (ends) for (const k of [0, 1]) { const p = q.getPoint(k); b.ball('gloss', p.x, p.y, p.z, R, cols[(k * (n - 1)) % cols.length], 1, 1, 10); } }
function wilted(c, a) {
  const r = c.r;
  // candy canes along the kerb: the further into the heat, the lower they hang
  for (let i = 0; i < 12; i++) { const s = 14 + i * 27, sd = i % 2 ? 1 : -1; if (s > a - 6 || Math.abs(s - 134) < 9) continue; const f = clamp(0.25 + i / 11), b = c.at(s, sd * (c.hw(s) + 3.2), 0.16), d = -sd, H = lerp(3.4, 1.9, f); wax(b, [[0, 0, 0], [d * 0.1 * f, H * 0.5, 0], [d * 0.5 * f, H, 0], [d * (0.7 + f * 0.5), H + 0.35 - f * 0.5, 0], [d * (1.25 + f * 0.6), H - 0.5 - f * 0.4, 0], [d * (1.35 + f * 0.75), Math.max(0.12, H - 1.2 - f * 1.4), 0]], 0.2, [0xf2f2ee, 0xd8201c], 15); for (let k = 0; k < 3; k++) b.ball('gloss', d * (1.3 + f * 0.7) + r.range(-0.4, 0.4), 0.02, r.range(-0.4, 0.4), r.range(0.15, 0.5), k ? 0xf2f2ee : 0xd8201c, 1, 0.12, 10); }
  // the Advent wreath with its four candles, bent double
  { const s = 74, b = c.at(s, -(c.hw(s) + 8), 0.25); b.torus('plain', 0, 0.45, 0, 2.6, 0.55, 0x8a6a30, 1, 0, PI / 2, 28); for (let i = 0; i < 90; i++) { const q = r() * TAU; b.geom('two', TX_SPIKE, b.local(Math.cos(q) * 2.6, 0.6, Math.sin(q) * 2.6, r() * 2, r() * 6, r() * 2, 0.5, 0.5, 0.5), r.pick([0x9a7a34, 0xb08838, 0x6a6a30])); } [[1, 1.9], [2.4, 1.5], [3.9, 2.1], [5.3, 1.3]].forEach(([q, H]) => { const x = Math.cos(q) * 2.5, z = Math.sin(q) * 2.5, o = Math.cos(q + 0.5), p = Math.sin(q + 0.5); wax(b, [[x, 0.6, z], [x, 0.6 + H, z], [x + o * 0.6, 1.2 + H, z + p * 0.6], [x + o * 1.5, 0.7 + H * 0.8, z + p * 1.5], [x + o * 1.9, 0.5 + H * 0.4, z + p * 1.9]], 0.36, [0xc8201c], 8); b.ball('gloss', x, 0.7, z, 0.6, 0xc8201c, 1, 0.35, 12); }); }
  for (const [s, y] of [[30, 9.6], [238, 9.8]]) { const w = c.hw(s) + 3.6, b = c.at(s, 0, 0), pts = [...Array(9)].map((_, i) => new THREE.Vector3(lerp(-w, w, i / 8), y - 4.2 * (1 - (i / 4 - 1) ** 2) ** 0.7, 0)); for (const x of [-w, w]) b.cyl('metal', x, 0, 0, 0.12, 0.08, y + 0.2, 0x4a5258, 8); for (let i = 0; i < 8; i++) tube(b, 'plain', [pts[i], pts[i].clone().lerp(pts[i + 1], 0.5), pts[i + 1]], 0.13, i % 2 ? 0x8a6c30 : 0x6e7034); for (let i = 1; i < 8; i++) { const p = pts[i]; const l = 0.7 + (i * 0.37 % 1) * 1.5; b.cone('gloss', p.x, p.y - l - 0.35, 0, 0.3, l + 0.3, BRIGHT[i % 5], 14); b.ball('gloss', p.x, p.y - l - 0.35, 0, 0.42, BRIGHT[i % 5], 1, 1.05, 16); b.cyl('metal', p.x, p.y - 0.22, 0, 0.1, 0.1, 0.2, 0xd8b050, 8); } } // garlands that have gone limp, with baubles drawn out like toffee
  { const s = 205, b = c.at(s, -(c.hw(s) + 7.5), 0.3); b.cyl('plain', 0, 0, 0, 0.22, 0.05, 6.4, 0x5a4028, 8); for (let i = 0; i < 120; i++) { const y = 1 + r() * 5, q = r() * TAU, l = (6.6 - y) * 0.42; tube(b, 'plain', [new THREE.Vector3(0, y, 0), new THREE.Vector3(Math.cos(q) * l * 0.6, y - 0.1, Math.sin(q) * l * 0.6), new THREE.Vector3(Math.cos(q) * l, y - 0.9 * l, Math.sin(q) * l)], 0.025, r.pick([0x8a6430, 0xa07c3c])); } b.cone('plain', 0, 0, 0, 2.4, 0.35, 0x9a7a38, 18); for (let i = 0; i < 9; i++) b.ball('gloss', r.range(-1.8, 1.8), 0.4 + (i % 3) * 1.1, r.range(-1.6, 1.6), 0.22, r.pick(BRIGHT), 1, 1, 10); b.geom('metal', TX_SPIKE, b.local(0.5, 6.4, 0, 0, 0, 1.9, 1, 1.4, 1), 0xe0b040); } // last year's tree, all needles on the ground
  meltman(c, 137, c.hw(137) + 6.2);
  { const s = 184, x = c.hw(s) + 5.4, b = c.at(s, x, 0.2, -0.25); b.cyl('gloss', 0, 0, 0, 1.5, 1.5, 0.6, 0x9a2a20, 24); b.ball('gloss', 0, 1.7, 0.1, 1.35, 0xff2a14, 1.4, 1, 24); b.box('gloss', 0, 2.4, -0.2, 2.1, 9, 0.5, 0xfaf6ea); b.cyl('gloss', 0, 11.4, 0.05, 1.05, 1.05, 0.5, 0xfaf6ea, 24, 1, PI / 2); b.box('glow', 0, 2.4, 0.12, 0.62, 8.6, 0.24, 0xff2a14, 0, 0.9); for (let i = 0; i < 17; i++) b.box('plain', i % 2 ? 0.66 : 0.6, 3 + i * 0.5, 0.1, i % 2 ? 0.36 : 0.56, 0.06, 0.1, 0x15171c); for (const [u, v, q] of [[0, 11.5, 0.55], [0.5, 11.9, 0.4], [-0.5, 11.8, 0.36], [0.1, 12.4, 0.34], [1.0, 11.2, 0.28], [-0.95, 10.8, 0.3]]) b.ball('gloss', u, v, 0.2, q, 0xff3a1c, 1.3, 1, 12); for (const [u, l] of [[0.9, 3.4], [-0.85, 2.2], [0.45, 1.2]]) tube(b, 'gloss', [new THREE.Vector3(u, 11.4, 0.2), new THREE.Vector3(u, 11.2 - l * 0.5, 0.2), new THREE.Vector3(u, 11.2 - l, 0.2)], 0.12, 0xff3a1c, 1.2); c.star(s, x, 7, 8); } // a thermometer that boils over
  const hot = TX.textTexture([{ t: '39,1 °C', fg: '#ff4a20' }, { t: '27. JUNI', k: 0.5, fg: '#ffffff' }], { w: 512, h: 320, bg: '#14100c' }), s = 192, x = -(c.hw(s) + 4.4), b = c.at(s, x, 0, 0.35); b.box('metal', 0, 0, -0.2, 0.3, 3.4, 0.3, 0x3a3f46); c.sign(hot, 4, 2.5, s, x, 4.5, 0.35, { glow: 2 });
}
const TX_SPIKE = new THREE.ConeGeometry(0.09, 1, 4).toNonIndexed();
// A snowman on holiday, half gone: every ball slides off the one below. He keeps his sunglasses on.
function meltman(c, s, x) {
  const g = c.group(s, x, 0.2, -0.3), B = new c.b.constructor(), W = 'snow', K = 0x15171c; B.at(new THREE.Matrix4());
  B.ball(W, 0, 0.1, 0, 3.4, 0xffffff, 1, 0.13, 28); B.ball(W, 0.2, 0.9, 0, 2.05, 0xffffff, 1, 0.78, 28); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + c.r() * 0.3, l = c.r.range(0.4, 1.2); B.geom(W, SPH, B.local(Math.cos(a) * 1.9 + 0.2, 0.9 - l * 0.3, Math.sin(a) * 1.9, 0, 0, 0, 0.26, l, 0.26), 0xffffff); B.ball(W, Math.cos(a) * 2.9, 0.12, Math.sin(a) * 2.9, c.r.range(0.4, 0.9), 0xffffff, 1, 0.3, 12); }
  for (let i = 0; i < 3; i++) B.ball('gloss', 0.35 + i * 0.05, 2.9 - i * 0.62, 1.32 + i * 0.34, 0.15, K, 1, 1, 10);
  const top = new THREE.Group(), H = new c.b.constructor(); H.at(new THREE.Matrix4()); H.ball(W, 0, 0, 0, 1.42, 0xffffff, 1, 0.84, 26); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, l = 0.35 + (i * 0.37 % 1) * 0.6; H.geom(W, SPH, H.local(Math.cos(a) * 1.3, -0.3 - l * 0.4, Math.sin(a) * 1.3, 0, 0, 0, 0.2, l, 0.2), 0xffffff); }
  H.at(new THREE.Matrix4().makeRotationZ(-0.24).setPosition(0.42, 1.55, 0.12)); H.ball(W, 0, 0, 0, 1.0, 0xffffff, 1, 0.93, 24); for (const q of [-0.42, 0.42]) { H.geom('gloss', SPH, H.local(q, 0.2, 0.84, 0, q * 0.5, 0, 0.38, 0.3, 0.12), 0x101218); H.torus('gloss', q, 0.2, 0.88, 0.36, 0.05, 0xff2a7a, 1, q * 0.5, 0, 20); } H.box('gloss', 0, 0.25, 0.96, 0.2, 0.07, 0.08, 0xff2a7a);
  wax(H, [[0.02, -0.1, 0.9], [0.05, -0.12, 1.3], [0.08, -0.35, 1.62], [0.09, -0.72, 1.68]], 0.13, [0xf07a1c, 0xe86a14], 6); for (let i = 0; i < 6; i++) H.ball('gloss', -0.45 + i * 0.18, -0.48 + Math.abs(i - 2.5) * 0.06, 0.82 - Math.abs(i - 2.5) * 0.05, 0.065, K, 1, 1, 8);
  H.cyl('two', 0, 0.72, 0, 1.65, 1.6, 0.09, 0xe8c878, 28); H.cyl('two', 0, 0.78, 0, 0.92, 0.72, 0.62, 0xe8c878, 24); H.cyl('gloss', 0, 0.8, 0, 0.95, 0.92, 0.18, 0xd8261c, 24); H.at(new THREE.Matrix4()); for (const sd of [-1, 1]) { tube(H, 'plain', [new THREE.Vector3(sd * 1.3, 0.2, 0.2), new THREE.Vector3(sd * 2.1, 0.5 + sd * 0.2, 0.5), new THREE.Vector3(sd * 2.7, -0.2 + (sd + 1) * 0.6, 0.8)], 0.08, 0x5a4028); } H.cyl('glass', 2.7, 1.0, 0.8, 0.22, 0.34, 0.75, 0xffb060, 14); H.cyl('gloss', 2.7, 1.05, 0.8, 0.2, 0.3, 0.55, 0xff8a30, 14); H.cyl('gloss', 2.78, 1.3, 0.8, 0.03, 0.03, 0.95, 0xff2a7a, 6, 1, 0.2, -0.3); H.cone('two', 2.5, 1.9, 0.8, 0.42, 0.2, 0x28a8d8, 12);
  H.build(top); B.build(g); g.add(top); top.position.set(0.3, 2.55, 0); c.star(s, x, 2.8, 6.5); c.b.at(c.mat(s + 1, x + 3.6, 0.2)); parasol(c.b, 0, 0, 0xff7a20);
  c.anims.push((t, dt, m) => { const k = clamp((m - s + 130) / 130); top.position.y = 2.75 - 0.5 * k + 0.02 * Math.sin(t * 2.2); top.rotation.z = -0.16 * k + 0.015 * Math.sin(t * 1.6); top.position.x = 0.3 + 0.35 * k; });
}
const SPH = new THREE.SphereGeometry(1, 12, 9).toNonIndexed();

// ---- People who have found shade or water
function shade(c, a, b) {
  const r = c.r, rest = (s, x, y, ry, move, o = {}) => c.crowd.add(c.mat(s, x, y, ry), r.pick(SUM), r.pick(STRAW), 0, -1, { calm: move, loud: move, summer: true, low: true, ...o });
  const camp = (s, sd) => { const x = sd * (c.hw(s) + r.range(6.4, 9.5)), col = r.pick(BRIGHT), m = c.at(s, x, 0.26, r.range(-0.3, 0.3)); parasol(m, 0, 0, col); const t = r.pick(BRIGHT); m.box('two', -1.1, 0.03, 0.3, 0.9, 0.03, 2, t); m.box('two', -1.1, 0.04, 0.3, 0.9, 0.03, 0.4, 0xffffff); rest(s - 0.3, x - 1.1, 0.28, PI, 'lie'); deck(c, s + 1.4, x + sd * 1.6, col); rest(s + 1.4, x + sd * 1.6, 0.27, sd > 0 ? -PI / 2 : PI / 2, 'sit'); if (r() < 0.6) { const q = c.at(s - 1.6, x + 0.4, 0.27); q.box('gloss', 0, 0, 0, 0.75, 0.45, 0.45, 0x2a86d8); q.box('gloss', 0, 0.45, 0, 0.78, 0.1, 0.48, 0xffffff); } };
  for (const [u, v] of [[22, a - 12], [b + 14, c.len - 24]]) for (let s = u, i = 0; s < v; s += r.range(11, 17), i++) { const sd = i % 2 ? 1 : -1; if (sd > 0 && Math.abs(s - 137) < 13 || sd > 0 && Math.abs(s - 184) < 9 || sd < 0 && (Math.abs(s - 74) < 10 || Math.abs(s - 135) < 12 || Math.abs(s - 205) < 9) || Math.abs(s - 168) < 8 || Math.abs(s - 292) < 8) continue; camp(s, sd); }
  // paddling pools full of children
  for (const [s, sd] of [[48, 1], [104, -1], [222, 1], [312, -1], [b + 70, 1]]) { if (s > c.len - 12) continue; const x = sd * (c.hw(s) + 7.6), m = c.at(s, x, 0.26); [0x2a9ad8, 0xf6c020, 0xe8508a].forEach((q, i) => m.torus('gloss', 0, 0.18 + i * 0.3, 0, 2.3, 0.2, q, 1, 0, PI / 2, 30)); m.cyl('gloss', 0, 0.02, 0, 2.25, 2.25, 0.5, 0x50c8e8, 28, 1.2); for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU + r(), k = r.range(0.55, 0.7); c.crowd.add(c.mat(s + Math.cos(q) * 1.3, x + Math.sin(q) * 1.3, 0.28, r() * TAU).scale(V.set(k, k, k)), r.pick(BRIGHT), r.pick(STRAW), 0, -1, { calm: i % 2 ? 'jump' : 'cheer', loud: 'jump', summer: true }); } m.at(c.mat(s + 3.2, x + 1, 0.26)); m.ball('gloss', 0, 0.45, 0, 0.45, r.pick(BRIGHT), 1, 1, 14); fountainAt(c, c.mat(s, x, 0.7).clone(), 1.7, 60); }
  for (const [s, sd] of [[58, -1], [160, -1], [306, 1], [b + 40, -1]]) van(c, s, sd);
}
function deck(c, s, x, col) { const m = c.at(s, x, 0.27, x > 0 ? -PI / 2 : PI / 2); for (const q of [-0.34, 0.34]) { m.box('plain', q, 0.02, 0, 0.05, 0.05, 1.2, 0xb8864a, 0, 1, 0.38); m.box('plain', q, 0.05, -0.1, 0.05, 1.1, 0.05, 0xb8864a, 0, 1, -0.5); } m.box('two', 0, 0.36, 0.1, 0.62, 0.03, 0.7, col, 0, 1, 0.1); m.box('two', 0, 0.38, -0.22, 0.62, 0.9, 0.03, col, 0, 1, -0.45); }
function van(c, s, sd) { // ice cream, with a queue
  const b = c.at(s, sd * (c.hw(s) + 5.6), 0.2, sd > 0 ? 0 : PI); b.box('gloss', 0, 0.55, 0, 2.2, 2.1, 5, 0xf8e8d0); b.box('gloss', 0, 0.55, 0, 2.26, 0.5, 5.06, 0xff7a9a); b.box('gloss', 0, 0.55, -3, 2, 1.1, 1.2, 0xff7a9a); b.box('glass', 0, 1.6, -2.62, 1.9, 0.85, 0.5, 0xffffff, 0, 1, 0.35); b.box('glow', -1.1, 1.45, 0.3, 0.06, 0.95, 2.6, 0xffe2b0, 0, 0.8); for (let k = 0; k < 6; k++) b.box('two', -1.7, 2.5, -0.92 + k * 0.49, 1.3, 0.04, 0.49, k % 2 ? 0xffffff : 0xe84a6a, 0, 1, 0, 0.3); for (const z of [-2.6, 1.6]) for (const x of [-1, 0.85]) b.cyl('plain', x, 0.42, z, 0.42, 0.42, 0.24, 0x15171a, 14, 1, 0, -PI / 2);
  b.cone('plain', 0, 4.5, 0, 0.55, -1.8, 0xc88a4a, 14); b.ball('gloss', 0, 4.62, 0, 0.6, 0xffb0c0, 1, 1, 16); b.ball('gloss', 0.1, 5.25, 0, 0.5, 0xfff0d0, 1, 1, 16); b.ball('gloss', -0.05, 5.8, 0, 0.4, 0x8a4a2a, 1, 1, 14); for (const [x, l] of [[0.45, 1.1], [-0.4, 0.7], [0.1, 1.5]]) b.geom('gloss', SPH, b.local(x, 4.5 - l * 0.4, 0.42, 0, 0, 0, 0.13, l * 0.6, 0.13), 0xffb0c0);
  c.people(s - 6, s + 6, sd, 2, 1.4, 1, { y: 0.14, amp: 0.3, mix: ['mug', 'talk', 'idle'], turn: 0.5, coats: SUM, summer: true, hats: STRAW });
}

// ---- The road itself
// Tar that has gone soft, and wet asphalt under the sprays. aux: metres from the middle, distance to the edge, kind (0 tar, 1 water)
function floor(c, E, a) {
  const p = [], x = [], ix = [], r = c.r, add = (s, cx, w, l, kind) => { const n = Math.max(2, Math.ceil(l / 1.5)), o = p.length / 3; for (let i = 0; i <= n; i++) for (const q of [-1, 0, 1]) { const u = (i / n) * 2 - 1, e = c.mat(s + u * l / 2, cx + q * w, 0.02 + kind * 0.006).elements; p.push(e[12], e[13], e[14]); x.push(q, u, kind); } for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const q = o + i * 3 + k; ix.push(q, q + 1, q + 4, q, q + 4, q + 3); } };
  for (const e of E) if (e.type === 'tar') add(e.s + e.l / 2, e.x, e.w + 0.5, e.l + 3, 0); else if (e.type === 'spray') add(e.s + 0.5, e.x * 0.9, e.w + 1, 11, 1);
  for (let s = 22; s < a; s += r.range(9, 17)) add(s, r.range(-6, 6), r.range(0.5, 1.6), r.range(1.6, 5), 0);
  const g = buffers({ position: p, aux: x }, ix); g.setAttribute('aux', new THREE.Float32BufferAttribute(x, 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: 0.75 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNo = U.noise; s.uniforms.uTi = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aux; varying vec3 vX; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vX=aux; vP=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vX; varying vec2 vP; uniform sampler2D uNo; uniform float uTi; vec2 gB; float hs(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }')
      .replace('#include <map_fragment>', `float nz=texture2D(uNo,vP*.11).r*.6+texture2D(uNo,vP*.37).g*.4, ed=1.-max(abs(vX.x),abs(vX.y)*abs(vX.y)); float al=smoothstep(.0,.22,ed-(nz-.5)*.9-.10); gB=vec2(0.);
        if(vX.z<.5){ diffuseColor=vec4(vec3(.002,.0018,.0018),al*.97); for(int i=0;i<2;i++){ vec2 q=vP*(i==0?1.1:2.3)+float(i)*7.3, id=floor(q); float h=hs(id), t=fract(uTi*(.22+h*.3)+h*9.); vec2 d=fract(q)-.5-(vec2(hs(id+3.),hs(id+5.))-.5)*.5; float R=.05+.2*t, l=length(d); if(h>.45&&l<R) gB+=d/R*.45*smoothstep(1.,.86,t); } }
        else diffuseColor=vec4(vec3(.018,.020,.022),al*.9);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vX.z<.5?.20+nz*.16:.05;')
      .replace('#include <normal_fragment_maps>', '{ vec2 w=vec2(texture2D(uNo,vP*.5+vec2(vX.z*uTi*.5,0.)).r,texture2D(uNo,vP*.5+vec2(0.,vX.z*uTi*.6)+.4).g)-.5; normal=normalize((viewMatrix*vec4(normalize(vec3(w.x*(.18+vX.z*.25)+gB.x,1.,w.y*(.18+vX.z*.25)+gB.y)),0.)).xyz); }');
  };
  const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.renderOrder = 1; me.name = 'tar'; c.g.add(me);
}
// Hot air over the asphalt bends the sky down onto the road: puddles that lie ahead and are gone when you get there.
function mirage(c, a) {
  const p = [], uv = [], ix = []; let n = 0; const end = a - 8; for (let s = 0; s <= end; s += 3, n++) for (const x of [-1, 1]) { const e = c.mat(s, x * c.hw(s), 0.05).elements; p.push(e[12], e[13], e[14]); uv.push(x, s); if (x > 0 && n) { const k = n * 2; ix.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); } }
  const sky = { value: new THREE.Color(C.ENV[c.id].hor) }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uT: U.time, uN: U.noise, uMir: U.mirror, uMM: U.mirrorMat, uH: U.hasMirror, sky, up: { value: new THREE.Color(C.ENV[c.id].mid) } },
    vertexShader: 'varying vec2 v; varying vec3 vW; varying vec4 vM; varying float vD; uniform mat4 uMM; void main(){ v=uv; vW=position; vM=uMM*vec4(position,1.); vec4 e=viewMatrix*vec4(position,1.); vD=length(e.xyz); gl_Position=projectionMatrix*e; }',
    fragmentShader: 'uniform sampler2D uN,uMir; uniform float uT,uH; uniform vec3 sky,up; varying vec2 v; varying vec3 vW; varying vec4 vM; varying float vD; void main(){ float a=texture2D(uN,vec2(v.x*.10,v.y*.021+uT*.006)).r*.65+texture2D(uN,vec2(v.x*.3,v.y*.07-uT*.02)).g*.35; a=(a-.45)*1.8+.5; float f=smoothstep(13.,36.,vD), k=smoothstep(.93-.74*f,.98-.74*f,a)*(1.-smoothstep(.86,1.05,abs(v.x)+a*.2)); if(k<.01) discard; vec2 w=vec2(texture2D(uN,vec2(v.y*.9,uT*.55)).r-.5,texture2D(uN,vec2(v.y*.5+.3,uT*.4)).g-.5); vec3 c=mix(sky,up*up,.8)*1.1; if(uH>0.){ vec3 q=min(texture2D(uMir,vM.xy/vM.w+w*vec2(.030,.07)).rgb,vec3(5.)); c=mix(c,q,.85*uH); } gl_FragColor=vec4(c,k*mix(.55,.88,uH)); }' });
  const me = new THREE.Mesh(buffers({ position: p, uv }, ix), m); me.frustumCulled = false; me.renderOrder = 2; me.name = 'mirage'; c.g.add(me); c.waterMesh = me; c.mirrorAlone = c.mirrorBare = true; c.mirrorY = c.T.p[c.s0 + 10][1]; const dip = 322; c.anims.push((t, dt, s) => { c.mirrorOff = s > dip - 30; me.visible = s < end; });
}

// The sun: a disc four times its size, a star of rays, and ghosts of light on the lens.
function glare(c, a) {
  const o = c.T.t[c.s0 + 20], q = Math.atan2(o[0], o[2]) - C.ENV[c.id].sun[0] * PI / 180, l = C.ENV[c.id].sun[1] * PI / 180, dir = new THREE.Vector3(Math.sin(q) * Math.cos(l), Math.sin(l), Math.cos(q) * Math.cos(l)), k = { value: 1 };
  const G = [[0, 0.40, 1, 1, 0.94, 0.8, 1.0, 1], [0, 1.5, 0, 1, 0.82, 0.52, 0.42, 0], [0.42, 0.05, 2, 1, 0.75, 0.4, 0.16, 0], [0.75, 0.10, 2, 0.6, 1, 0.7, 0.08, 0], [1.18, 0.16, 2, 1, 0.7, 0.45, 0.09, 0], [1.42, 0.07, 2, 0.5, 0.8, 1, 0.14, 0], [1.75, 0.26, 3, 1, 0.6, 0.35, 0.10, 0]], n = G.length, p = [], d = [], col = [], ix = [];
  G.forEach((e, i) => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, 0); d.push(e[0], e[1], e[2], e[7]); col.push(e[3] * e[6], e[4] * e[6], e[5] * e[6]); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = buffers({ position: p, color: col }, ix); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { dir: { value: dir }, k, uT: U.time },
    vertexShader: 'attribute vec4 d; attribute vec3 color; uniform vec3 dir; varying vec2 v; varying vec3 vC; varying float vK; void main(){ v=position.xy; vC=color; vK=d.z; vec4 s=projectionMatrix*vec4((viewMatrix*vec4(dir,0.)).xyz*900.,1.); if(s.w<=0.){ gl_Position=vec4(2.); return; } vec2 n=s.xy/s.w, r=vec2(projectionMatrix[0][0],projectionMatrix[1][1])*d.y*.78; float e=smoothstep(1.7,.8,max(abs(n.x),abs(n.y))); vC*=e; gl_Position=vec4(n*(1.-d.x)+v*r,d.w>.5?s.z/s.w:-.9,1.); }',
    fragmentShader: 'uniform float k,uT; varying vec2 v; varying vec3 vC; varying float vK; void main(){ float r=length(v), a=atan(v.y,v.x), i; if(r>1.) discard; if(vK<.5){ float ray=.5+.5*sin(a*9.+.4*sin(a*4.+uT*.3)); ray*=.6+.4*sin(a*23.-uT*.5); i=pow(1.-r,3.2)*(.75+.8*ray)*k; } else if(vK<1.5) i=(1.-smoothstep(.26,.31,r+.006*sin(a*12.+uT*5.)))*16.+pow(1.-r,2.4)*2.2; else if(vK<2.5) i=(.55+.45*smoothstep(.6,.95,r))*(1.-smoothstep(.93,1.,r))*k; else i=smoothstep(.72,.9,r)*(1.-smoothstep(.9,1.,r))*k; gl_FragColor=vec4(vC*i,1.); }' });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 20; me.name = 'glare'; c.g.add(me); c.anims.push((t, dt, s) => { me.visible = s > -90 && s < a + 60; k.value = clamp((s - 55) / 60) * clamp((a + 50 - s) / 60); });
}

// ---- What the heat does to a kart, called by game.js for every kart near the player
const O = new THREE.Vector3();
// Steam and a glowing engine, cartoon sweat; then drips once the kart is wet. fw: direction of travel, v: speed
export function sweat(parts, k, m, fw, v) {
  const R = Math.random, h = clamp((k.hot - 0.35) / 0.5), eng = (y) => O.set((R() - 0.5) * 0.5, y, 1.05).applyMatrix4(m.body.matrixWorld);
  if (h > 0) {
    for (let i = 0; i < 1 + h * 2; i++) parts.add(eng(0.85), V.set(fw.x * v * 0.55 + (R() - 0.5) * 1.6, 1.8 + R() * 2.4 + h, fw.z * v * 0.55 + (R() - 0.5) * 1.6), 0.5 + h * 0.4, 0xffffff, 0, 0.22, 0.6 + h * 1.0, 1.6, 0.25);
    parts.add(eng(0.55), V.set(fw.x * v, 0, fw.z * v), 0.09, h > 0.5 ? 0xff3a10 : 0xff7a20, 2, 0.25 + h * 0.4, 0.2, 0, 0.01);
    if (R() < h * 0.45) { O.set((R() - 0.5) * 0.4, 1.65, 0.1).applyMatrix4(m.body.matrixWorld); parts.add(O, V.set(fw.x * v * 0.8 + (R() - 0.5) * 5, 2.4 + R() * 1.6, fw.z * v * 0.8 + (R() - 0.5) * 5), 0.5, 0x8fd0ff, 1, 0.045, 0.02, -11, 0.4); }
  }
  if (k.wet > 0 && R() < 0.8) { O.set((R() - 0.5) * 1.5, 0.35 + R() * 0.8, (R() - 0.3) * 1.8).applyMatrix4(m.body.matrixWorld); parts.add(O, V.set(fw.x * v * 0.5 + (R() - 0.5) * 2, 0.6 + R(), fw.z * v * 0.5 + (R() - 0.5) * 2), 0.45, 0xb8e0ff, 1, 0.022, 0.012, -9, 0.8); }
}
// Water meets a hot engine: a wall of spray and a cloud of steam.
export function hiss(parts, p, e) {
  const n = Math.round(14 + 26 * e.strength); if (e.why === 'water') parts.burst(p, n + 16, 10, 0.75, [0xe8f6ff, 0xa8d8ff], 1, 0.05, 0.015, -13, 0.9, 0.5); parts.burst(p, n, 4.5, 1.1, [0xffffff, 0xeaf2f6], 0, 0.35, 2.6, 1.6, 1.6, 0.7);
}
export function boil(parts, p) { parts.burst(p, 26, 5, 0.9, [0xffffff, 0xf0e8dc], 0, 0.25, 2.0, 2.2, 1.5, 0.9); parts.burst(p, 14, 7, 0.45, [0xff6a20, 0xffc040], 1, 0.04, 0.01, -8); }
