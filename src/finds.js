// The playful things: what tumbles when a kart hits it, the musical road, the speed camera with a sense of history, and everything
// that the hidden finds bring to life. The race (style.js) says when, this file shows it.
import * as THREE from '../vendor/three.module.min.js';
import * as TX from './textures.js';
import { Batch, M, buffers, U } from './gfx.js';
import { model } from './models.js';
import { C } from './cities.js';
import { clamp, damp, TAU } from './util.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), MX = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
const EGG = new THREE.SphereGeometry(1, 12, 9).toNonIndexed(), BEAN = new THREE.SphereGeometry(1, 7, 5).toNonIndexed(), PI = Math.PI, GONE = new THREE.Matrix4().makeScale(0, 0, 0);
// One shape with colours out of simple solids, for things that exist many times.
const shape = (fn) => { const B = new Batch(); fn(B); const o = B.b.plain; return buffers({ position: o.p, normal: o.n, color: o.c }); };
const solid = (fn) => { const g = new THREE.Group(), B = new Batch(); fn(B); B.build(g); return g; };
const oval = (B, x, y, z, a, h, l, col, rx = 0, mat = 'plain') => B.geom(mat, EGG, B.local(x, y, z, rx, 0, 0, a, h, l), col);
const TOYS = {
  snowman: (B) => { for (const [y, r] of [[0.5, 0.56], [1.25, 0.42], [1.82, 0.29]]) B.ball('plain', 0, y, 0, r, 0xf2f6ff, 1, 0.96, 14); B.cone('plain', 0, 1.82, 0.26, 0.06, 0.34, 0xf07a1c, 8); for (const x of [-0.1, 0.1]) B.ball('plain', x, 1.92, 0.25, 0.038, 0x14161a, 1, 1, 6); for (const y of [1.1, 1.3, 1.48]) B.ball('plain', 0, y, 0.39, 0.04, 0x14161a, 1, 1, 6); B.torus('plain', 0, 1.58, 0, 0.27, 0.075, 0xb8241c, 1, 0, PI / 2, 14); B.box('plain', 0.2, 1.12, 0.26, 0.13, 0.46, 0.05, 0xb8241c); B.cyl('plain', 0, 2.03, 0, 0.36, 0.36, 0.04, 0x1a1c22, 14); B.cyl('plain', 0, 2.05, 0, 0.23, 0.22, 0.32, 0x1a1c22, 14); },
  parcel: (B) => { B.box('plain', 0, 0, 0, 0.95, 0.62, 0.75, 0xb98a58); B.box('plain', 0, 0.622, 0, 0.12, 0.008, 0.76, 0xe8d8a8); B.box('plain', 0, -0.004, 0, 0.12, 0.63, 0.758, 0xe8d8a8); B.box('plain', -0.12, 0.62, 0.05, 0.6, 0.42, 0.5, 0xc89a66, 0.4); B.box('plain', -0.12, 0.62, 0.05, 0.62, 0.425, 0.07, 0xc8241e, 0.4); B.box('plain', -0.12, 0.62, 0.05, 0.07, 0.425, 0.52, 0xc8241e, 0.4); B.box('plain', 0.28, 0.63, 0.2, 0.24, 0.01, 0.16, 0xffffff); },
  cone: (B) => { B.box('plain', 0, 0, 0, 0.6, 0.06, 0.6, 0x1e1e22); B.cyl('plain', 0, 0.06, 0, 0.23, 0.17, 0.3, 0xf05a14, 14); B.cyl('plain', 0, 0.36, 0, 0.17, 0.12, 0.2, 0xf6f6f2, 14); B.cyl('plain', 0, 0.56, 0, 0.12, 0.05, 0.3, 0xf05a14, 14); },
  ball: (B) => { const g = new THREE.SphereGeometry(0.62, 24, 14).toNonIndexed(), P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const a = Math.floor(((Math.atan2(P.getZ(i), P.getX(i)) / TAU + 1) % 1) * 6 + 0.01), k = new THREE.Color(Math.abs(P.getY(i)) > 0.59 ? 0xffffff : [0xe8322a, 0xffffff, 0x1e6ad0, 0xffffff, 0xffc81e, 0xffffff][a]); c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); B.geom('plain', g, B.local(0, 0.62, 0), 0xffffff); },
  banana: (B) => { for (const y of [0, 0.24, 0.48]) for (const z of [-0.38, 0.38]) B.box('plain', 0, y, z, 1.15, 0.17, 0.05, 0xa87440); for (const x of [-0.55, 0.55]) B.box('plain', x, 0, 0, 0.06, 0.66, 0.78, 0x8a5c30); B.box('plain', 0, 0.02, 0, 1.05, 0.05, 0.74, 0x6a4424); for (let i = 0; i < 9; i++) bunch(B, -0.38 + (i % 3) * 0.38, 0.52 + (i % 2) * 0.09, -0.2 + Math.floor(i / 3) * 0.2, i * 0.7); },
  sack: (B) => { for (const [x, y, z, c, r] of [[-0.42, 0.26, 0, 0xb09262, 0.05], [0.42, 0.26, 0.05, 0xa08456, -0.08], [0.02, 0.68, 0, 0xb89a68, 0.12]]) { B.geom('plain', EGG, B.local(x, y, z, 0, r, 0, 0.44, 0.25, 0.68), c); B.geom('plain', EGG, B.local(x, y + 0.01, z, 0, r, 0, 0.38, 0.19, 0.76), c, 0.86); B.box('plain', x, y - 0.09, z + 0.62, 0.34, 0.16, 0.1, 0x4a2c18, r); } },
};
const bunch = (B, x, y, z, a) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const u = (k - 1.5) * 0.34; B.geom('plain', BEAN, B.local(x + Math.cos(a) * (u * 0.36) + i * 0.05, y - u * u * 0.42 + 0.08, z + Math.sin(a) * (u * 0.36) + i * 0.04, 0, -a, -u * 1.5, 0.078, 0.05, 0.05), k === 0 || k === 3 ? 0xa88a1c : 0xf8cf28); } };
const swan = () => { const g = solid((B) => { const A = 0xf6f4ee; oval(B, 0, 0.52, 0, 0.27, 0.26, 0.52, A, 0.12); oval(B, 0, 0.62, 0.46, 0.13, 0.1, 0.22, A, 0.45); for (let i = 0; i < 15; i++) { const t = i / 14; B.ball('plain', 0, 0.66 + t * 0.82, -0.4 - Math.sin(t * PI) * 0.18, 0.092 - t * 0.024, A, 1, 1.25, 9); } oval(B, 0, 1.52, -0.44, 0.075, 0.075, 0.13, A); oval(B, 0, 1.49, -0.6, 0.032, 0.028, 0.1, 0xe8701c); B.ball('plain', 0, 1.56, -0.52, 0.035, 0x15130f, 1, 1, 6); for (const x of [-0.11, 0.11]) B.box('plain', x, 0, 0, 0.04, 0.36, 0.04, 0x2a2622); }); g.wings = [-1, 1].map((s) => { const w = solid((B) => { for (let i = 0; i < 5; i++) oval(B, s * (0.14 + i * 0.17), 0.05, 0.04 + i * 0.07, 0.17, 0.035, 0.34 - i * 0.03, 0xfaf8f4); }); w.position.set(s * 0.16, 0.7, 0); g.add(w); return w; }); return g; };
const tileRat = () => solid((B) => { const A = 0x7f9c8a, k = 'gloss'; oval(B, 0, 0.3, 0.1, 0.3, 0.3, 0.55, A, 0, k); oval(B, 0, 0.42, -0.5, 0.2, 0.19, 0.3, A, 0.2, k); B.ball(k, 0, 0.38, -0.8, 0.05, 0xd89a90, 1, 1, 8); for (const x of [-0.15, 0.15]) { oval(B, x, 0.62, -0.42, 0.1, 0.11, 0.03, 0xc8a090, 0, k); B.ball(k, x * 0.8, 0.5, -0.68, 0.036, 0x101010, 1, 1, 6); for (const z of [-0.25, 0.4]) oval(B, x * 1.5, 0.08, z, 0.08, 0.09, 0.14, A, 0, k); } for (let i = 0; i < 9; i++) B.ball(k, Math.sin(i * 0.7) * 0.12, 0.24 + i * 0.02, 0.6 + i * 0.12, 0.055 - i * 0.004, 0xc89a8c, 1, 1, 6); });
const porpoise = () => solid((B) => { const A = 0x3c4650, k = 'gloss'; for (let i = 0; i < 9; i++) { const t = i / 8, r = 0.42 * Math.sin(PI * (0.12 + t * 0.8)) ** 0.8; oval(B, 0, 0, -0.95 + t * 2, r * 0.9, r, 0.3, A, 0, k); oval(B, 0, -r * 0.28, -0.95 + t * 1.8, r * 0.72, r * 0.76, 0.28, 0xc8ced2, 0, k); } B.geom(k, EGG, B.local(0, 0.45, 0.15, 0.5, 0, 0, 0.05, 0.24, 0.2), A); for (const x of [-1, 1]) { B.geom(k, EGG, B.local(x * 0.38, -0.2, -0.3, 0.3, 0, x * -0.7, 0.24, 0.05, 0.13), A); B.geom(k, EGG, B.local(x * 0.24, 0.02, 1.2, 0, x * 0.5, 0, 0.3, 0.045, 0.14), A); B.ball(k, x * 0.2, 0.08, -0.98, 0.035, 0x0c0e10, 1, 1, 6); } });
const copter = () => { const g = solid((B) => { oval(B, 0, 0, 0, 0.42, 0.42, 0.68, 0xf0a01c, 0, 'gloss'); oval(B, 0, 0.08, -0.35, 0.36, 0.32, 0.42, 0x1c3446, 0, 'gloss'); B.box('gloss', 0, 0.06, 1.05, 0.13, 0.15, 1.3, 0xf0a01c); B.box('gloss', 0, 0.12, 1.6, 0.07, 0.5, 0.26, 0xffffff); for (const x of [-0.32, 0.32]) { B.box('metal', x, -0.62, 0, 0.05, 0.05, 1.2, 0xc8ccd0); for (const z of [-0.3, 0.3]) B.box('metal', x, -0.6, z, 0.04, 0.3, 0.04, 0xc8ccd0); } B.cyl('metal', 0, 0.4, 0, 0.05, 0.05, 0.2, 0x404448, 8); }); g.rotor = solid((B) => { for (const a of [0, PI / 2]) B.box('plain', 0, 0.58, 0, 3.1, 0.025, 0.13, 0x24282c, a); }); g.add(g.rotor); return g; };

// Wheels straight from the bakery: a Franzbrötchen for each corner of the kart.
let _roll; export function bread(m) {
  _roll ||= shape((B) => { B.cyl('plain', -0.12, 0, 0, 0.93, 0.93, 0.62, 0xb8712e, 22, 1, 0, -PI / 2); for (const x of [-0.13, 0.51]) for (let i = 0; i < 44; i++) { const a = i * 0.34, r = 0.06 + i * 0.0195; B.ball('plain', x, Math.sin(a) * r, Math.cos(a) * r, 0.085, i % 3 ? 0xd8964a : 0x5a2a10, 1, 1, 6); } for (let i = 0; i < 16; i++) B.ball('plain', 0.2, Math.sin(i / 16 * TAU) * 0.9, Math.cos(i / 16 * TAU) * 0.9, 0.13, 0xe0a050, 1, 1, 6); });
  _rollM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }); _rollM.userData.shared = true; for (const { w } of m.wheels) { for (const q of w.children) q.visible = false; const r = new THREE.Mesh(_roll, _rollM); r.scale.set(0.36, 0.34, 0.34); r.position.x = -0.07; r.castShadow = true; w.add(r); }
}
let _rollM;

// Everything here is optional: a city shows what its course has (keys, camera, button, gulls on a crossing) and what its index.js brings
// (BOARD, and GAGS for hidden finds of its own, see the README).
export class Finds {
  constructor(scene, course, parts) {
    this.T = course.track; this.parts = parts; this.root = new THREE.Group(); scene.add(this.root); const E = course.ents, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
    this.toys = {}; for (const k in TOYS) { const list = E.filter((e) => e.type === 'toy' && e.kind === k), m = new THREE.InstancedMesh(shape(TOYS[k]), mat, Math.max(1, list.length)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.name = 'toy'; this.root.add(m); this.toys[k] = { m, list }; }
    // Eight keys in the road, lit from inside.
    this.keys = E.filter((e) => e.type === 'key').sort((a, b) => a.n - b.n); const g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2); this.lit = new THREE.InstancedBufferAttribute(new Float32Array(this.keys.length * 2), 2); g.setAttribute('lit', this.lit);
    this.keyM = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { t: U.time }, vertexShader: 'attribute vec2 lit; varying vec2 v,l; void main(){ v=uv; l=lit; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: `uniform float t; varying vec2 v,l; void main(){ vec2 d=(.5-abs(v-.5))*vec2(3.4,3.2); float e=min(d.x,d.y), in_=smoothstep(.02,.1,e), b=in_*(1.-smoothstep(.1,.26,e)); vec3 c=.5+.5*cos(6.2832*(l.x*.8+vec3(.02,.35,.62)));
      float pulse=.5+.5*sin(t*4.-l.x*7.); gl_FragColor=vec4(mix(c,vec3(1.,.96,.86),.35)*(b*(2.6+pulse)+in_*(.75+.45*pulse+l.y*3.)),in_*(.72+.28*l.y)+b*.3); }` }), this.keys.length); this.keyM.frustumCulled = false; this.keyM.renderOrder = 2; this.root.add(this.keyM);
    this.keys.forEach((e, i) => { this.place(e.s, e.x, 0.05, MX); MX.scale(V.set(3.4, 1, 3.2)); this.keyM.setMatrixAt(i, MX); this.lit.setX(i, i / 8); });
    // Speed display and camera beside the road.
    this.cam = E.find((e) => e.type === 'camera'); if (this.cam) { this.pen = TX.pen(256, 256); this.board = TX.canvasTexture(this.pen.canvas, { live: true }); this.paint(0);
      this.post(this.cam.s, 1, (B) => { for (const x of [-1.05, 1.05]) B.cyl('metal', x, 0, -0.2, 0.06, 0.06, 4.6, 0x8c949a, 8); B.box('plain', 0, 1.9, -0.06, 2.5, 2.6, 0.14, 0x14181c); B.box('snow', 0, 4.5, -0.06, 2.5, 0.12, 0.22); }, [2.3, 2.4, 0, 3.2, 0.03, this.board]);
      this.post(this.cam.s + 3, -1, (B) => { B.cyl('plain', 0, 0, 0, 0.42, 0.42, 3.2, 0xb8bec2, 20); for (const y of [1.5, 2.0, 2.5]) B.cyl('gloss', 0, y, 0, 0.43, 0.43, 0.36, 0x0c0e12, 20); B.cyl('plain', 0, 3.2, 0, 0.45, 0.38, 0.12, 0xb8bec2, 20); }); }
    // The departure board at the start.
    if (C.BOARD) { this.late = TX.pen(512, 256); this.lateT = TX.canvasTexture(this.late.canvas, { live: true }); this.depart(false); this.post(C.BOARD.s, -1, (B) => { for (const x of [-1.7, 1.7]) B.box('metal', x, 0, -0.24, 0.12, 3.9, 0.12, 0x5a6268); B.box('plain', 0, 2.1, -0.08, 4, 2.1, 0.16, 0x0c1a34); B.box('snow', 0, 4.2, -0.06, 4.1, 0.2, 0.4); }, [3.8, 1.9, 0, 3.15, 0.02, this.lateT]); }
    // The green button of the model world.
    this.button = E.find((e) => e.type === 'button'); if (this.button) { this.knob = solid((B) => { B.cyl('metal', 0, 0, 0, 1.25, 1.2, 0.07, 0xc8ccd0, 28); B.cyl('glow', 0, 0.07, 0, 0.95, 0.88, 0.16, 0x28d060, 28, 1.2); }); this.pose(this.knob, this.button.s, this.button.x, 0.01); }
    this.cross = E.find((e) => e.name === 'gulls'); if (this.cross) { this.gulls = [0, 1, 2, 3].map(() => { const q = model('gull'); q.scale.setScalar(1.5); this.root.add(q); return q; }); const z = this.zebra = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55, 3.2).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8e8e2, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 10); z.receiveShadow = true; z.frustumCulled = false; this.root.add(z); for (let i = 0; i < 10; i++) z.setMatrixAt(i, this.place(this.cross.s + this.cross.l - 4, (i - 4.5) * 1.08, 0.03, MX)); }
    this.swan = swan(); this.rat = tileRat(); this.whale = porpoise(); this.heli = copter(); for (const q of [this.swan, this.rat, this.whale, this.heli]) this.root.add(q); this.gags = {}; for (const n in C.GAGS) { const g = this.gags[n] = { ...C.GAGS[n], g: C.GAGS[n].build(this) }; if (!g.stays) g.g.visible = false; if (!g.g.parent) this.root.add(g.g); } this.reset();
  }
  place(s, x, y, m) { const o = this.T.at(s, this.o || (this.o = {})); m.makeBasis(V.set(...o.r), W.set(...o.u), new THREE.Vector3(-o.t[0], -o.t[1], -o.t[2])); return m.setPosition(o.p[0] + o.r[0] * x + o.u[0] * y, o.p[1] + o.r[1] * x + o.u[1] * y, o.p[2] + o.r[2] * x + o.u[2] * y); }
  pose(g, s, x, y, ry = 0) { this.place(s, x, y, MX); g.position.setFromMatrixPosition(MX); g.quaternion.setFromRotationMatrix(MX); if (ry) g.rotateY(ry); if (!g.parent) this.root.add(g); return g; }
  post(s, side, fn, face) { const g = solid(fn), T = this.T; if (face) { const [w, h, x, y, z, map] = face, q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false })); q.position.set(x, y, z); g.add(q); } this.pose(g, s, side * (T.hw[Math.floor(s)] + 1.9), 0, -side * 0.28); }
  reset() { this.on = {}; this.t60 = 0; this.fly = new Map(); for (const g of [this.swan, this.rat, this.whale, this.heli]) g.visible = false; for (const n in this.gags) { if (!this.gags[n].stays) this.gags[n].g.visible = false; this.gags[n].reset?.(this); } if (this.knob) this.knob.scale.y = 1; for (let i = 0; i < this.keys.length; i++) this.lit.setY(i, 0); this.lit.needsUpdate = true; this.depart(false); this.kmh = -1; this.walk = 0; this.bow = 0; this.scare = 0; }
  // What the speed display shows: a number and how it feels about it.
  paint(v, caught) {
    const g = this.pen, col = caught ? '#ffd040' : v > 141 ? '#ff5030' : v > 110 ? '#ffb020' : '#58e070'; g.fillStyle = '#0a0d10'; g.fillRect(0, 0, 256, 256); g.textAlign = 'center'; g.fillStyle = '#fff4d8'; g.font = '700 30px "Barlow Condensed", Arial, sans-serif'; g.fillText(C.WORDS.radar[caught ? 1 : 0], 128, 44); g.fillStyle = col; g.font = '700 116px "Barlow Condensed", Arial, sans-serif'; g.fillText(caught ? '1960' : String(v), 128, 154);
    g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.arc(128, 208, 32, 0, TAU); g.stroke(); g.fillRect(114, 194, 7, 10); g.fillRect(135, 194, 7, 10); g.beginPath(); if (v > 110 && !caught) g.arc(128, 230, 14, PI * 1.15, PI * 1.85); else g.arc(128, 210, 16, PI * 0.15, PI * 0.85); g.stroke(); this.board.needsUpdate = true;
  }
  depart(late) {
    if (!C.BOARD || this.lateNow === late) return; this.lateNow = late; const g = this.late, row = (y, a, b, c, col = '#fff') => { g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(a, 22, y); g.fillText(b, 118, y); g.fillStyle = col; g.textAlign = 'right'; g.fillText(c, 492, y); };
    g.fillStyle = '#0c1a3c'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 46); g.fillStyle = '#0c1a3c'; g.font = '700 30px "Barlow Condensed", Arial, sans-serif'; g.textAlign = 'left'; g.fillText(C.BOARD.head[0], 22, 33); g.textAlign = 'right'; g.fillText(C.BOARD.head[1], 492, 33); g.font = '600 30px "Barlow Condensed", Arial, sans-serif';
    const rows = C.BOARD.rows; row(92, ...rows[0]); row(138, ...rows[1]); if (late) { g.fillStyle = '#ffd040'; g.fillRect(0, 160, 512, 96); g.fillStyle = '#0c1a3c'; g.textAlign = 'center'; g.font = '700 34px "Barlow Condensed", Arial, sans-serif'; g.fillText(C.BOARD.late[0], 256, 201); g.fillText(C.BOARD.late[1], 256, 240); } else { row(184, ...rows[2]); row(230, ...rows[3]); } this.lateT.needsUpdate = true;
  }
  show(name, g, life) { this.on[name] = { g, t: 0, life }; g.visible = true; }
  update(G, dt) {
    const R = G.race, me = R.me, T = this.T, s = me.s, near = (q, a = 60, b = 260) => q > s - a && q < s + b;
    for (const k in this.toys) {
      const { m, list } = this.toys[k]; let live = false; list.forEach((e, i) => {
        if (!near(e.s)) { m.setMatrixAt(i, GONE); return; } live = true; const q = R.ents[e.i], f = this.fly.get(e.i); this.place(e.s, e.x, 0, MX); if (!q.dead) { if (e.kind !== 'parcel' && e.kind !== 'banana') MX.multiply(new THREE.Matrix4().makeRotationY((e.seed - 0.5) * 1.2)); m.setMatrixAt(i, MX); return; }
        if (!f || f.t > 2.6) { m.setMatrixAt(i, GONE); return; } f.t += dt; f.v.y -= 21 * dt; f.p.addScaledVector(f.v, dt); if (f.p.y < f.y && f.v.y < 0) { f.p.y = f.y; f.v.y *= -0.42; f.v.x *= 0.7; f.v.z *= 0.7; f.w *= 0.6; } f.a += f.w * dt; QT.setFromAxisAngle(f.axis, f.a); const u = clamp((2.6 - f.t) * 3); m.setMatrixAt(i, MX.compose(f.p, QT, V.set(u, u, u)));
      }); m.visible = live; if (live) m.instanceMatrix.needsUpdate = true;
    }
    this.keyM.visible = !!this.keys[0] && near(this.keys[0].s, 140); if (this.keyM.visible) { let d = false; for (let i = 0; i < this.keys.length; i++) { const v = this.lit.getY(i); if (v > 0.001) { this.lit.setY(i, Math.max(0, v - dt * (this.band ? 0.25 : 0.9))); d = true; } } if (d) this.lit.needsUpdate = true; }
    const c = this.cam ? this.cam.s - s : -1; if (c > 0 && c < 110 && (this.tick = (this.tick || 0) - dt) <= 0) { const v = Math.round(me.v * 3.6); if (v !== this.kmh) { this.kmh = v; this.paint(v); } this.tick = 0.12; }
    this.t60 = damp(this.t60, me.slip60 > 0 ? 1 : 0, 5, dt); G.pic.fx.old = this.t60;
    this.geese(R, me, dt, G);
    for (const n in this.on) { const q = this.on[n]; q.t += dt; if (q.t > q.life) { q.g.visible = false; delete this.on[n]; continue; } (this.gags[n]?.run ?? this[n]).call(this, q, me, dt, G); }
  }
  // Four gulls on their way over the crossing. They have right of way, and know it.
  geese(R, me, dt) {
    if (!this.cross) return; const e = this.cross, at = e.s + e.l - 4, d = at - me.s, vis = d > -40 && d < 170; for (const g of this.gulls) g.visible = vis; this.zebra.visible = vis; if (!vis) { if (d > 170) this.walk = this.scare = this.bow = 0; return; }
    const polite = me.eggs.has('gulls'), wait = this.gulls.length; if (d < 90) this.walk += dt * (polite ? 0.9 : 0.55) * (d < -2 ? 0 : 1); if (!polite && d < 13 && me.v > 9) this.scare = Math.max(this.scare, 0.01); if (this.scare) this.scare += dt; if (polite) this.bow += dt;
    this.gulls.forEach((g, i) => { const x = -5.6 + this.walk * 1.15 + (i - wait + 1) * -1.35 - 1, up = this.scare > i * 0.05 ? this.scare - i * 0.05 : 0; this.pose(g, at + up * up * 4, clamp(x, -9, 9) + up * (i % 2 ? 3 : -3), 0.32 + up * 5 + (up ? 0 : Math.abs(Math.sin(this.walk * 9 + i)) * 0.05), up ? 0 : -PI / 2 + (i === 0 && this.bow > 0.4 && this.bow < 2.2 ? PI / 2 : 0)); if (i === 0 && this.bow > 0.6 && this.bow < 2) g.rotateX(-Math.sin((this.bow - 0.6) / 1.4 * PI) * 0.7); g.wings?.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * (up ? Math.sin(this.scare * 22 + i) * 0.7 : -0.35); w.scale.x = up ? 1 : 0.22; }); });
  }
  swanRun(q, me) { const T = this.T, side = me.x > 0 ? 1 : -1, hw = T.hw[Math.floor(me.s)], u = q.t / q.life; this.pose(q.g, me.s + 3.4 - u * 4, side * Math.min(hw - 0.3, Math.abs(me.x) + 2.3), Math.abs(Math.sin(q.t * 13)) * 0.16); q.g.rotateY(side * 0.5); q.g.rotateX(-0.22); q.g.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.7 + Math.sin(q.t * 15) * 0.5); }); }
  ratRun(q, me) { this.pose(q.g, me.s + 4.6 + Math.sin(q.t * 1.4) * 1.2, me.x + (me.x > 0 ? -2.4 : 2.4), Math.abs(Math.sin(q.t * 16)) * 0.1); q.g.rotateY(Math.sin(q.t * 16) * 0.12 + (q.t > 1.2 && q.t < 2.4 ? 2.6 : 0)); q.g.scale.setScalar(1.35); }
  leap(q, me, dt) { const u = q.t / q.life, X = 17 - u * 34; if (q.s === undefined) q.s = me.s + 40; const s = q.s + q.t * 26; this.pose(q.g, s, X, -3.5 + 4 * 9.8 * u * (1 - u)); q.g.rotateY(PI / 2 - 0.6); q.g.rotateX((0.5 - u) * 2.2); q.g.scale.setScalar(1.9); if (Math.random() < 0.8) this.parts.add(q.g.position, W.set((Math.random() - 0.5) * 3, -1, (Math.random() - 0.5) * 3), 0.7, 0xdff4ff, 1, 0.05, 0.02, -9, 0.5); }
  lift(q, me, dt) { const h = 1 + Math.min(4.2, q.t * 1.7), a = q.t * 1.1; this.pose(q.g, me.s + 11 + Math.sin(a) * 2, this.button.x * Math.max(0, 1 - q.t * 0.5) + Math.sin(a * 0.8) * 3, h); q.g.rotateZ(Math.cos(a * 0.8) * -0.3); q.g.rotateX(-0.2); q.g.rotor.rotation.y += dt * 38; }
  react(e, G) {
    const R = G.race, me = R.me, p = this.parts; if (e.id !== 0 && e.type !== 'smash') return;
    if (e.type === 'smash' && e.kind && TOYS[e.kind]) {
      const c = this.T.at(e.s, {}), q = R.ents[e.i], b = this.T.world(q.s, q.x, 0.2); const f = { p: new THREE.Vector3(...b), v: new THREE.Vector3(...c.t).multiplyScalar(e.v * 0.95).addScaledVector(V.set(...c.r), e.side * (3 + Math.random() * 4)), y: b[1], t: 0, a: 0, w: 7 + Math.random() * 7, axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize() }; f.v.y = 6 + Math.random() * 4; this.fly.set(e.i, f);
      const [n, cols, k, a, z] = { snowman: [26, [0xffffff], 0, 0.28, 1.1], parcel: [14, [0xd8b080, 0xffffff], 3, 0.1, 0.08], cone: [8, [0xffa040], 1, 0.04, 0.01], ball: [6, [0xffffff], 1, 0.03, 0.01], banana: [22, [0xffd22a, 0xf0b818], 3, 0.15, 0.13], sack: [20, [0x5a3418, 0x3a2010], 3, 0.06, 0.05] }[e.kind]; p.burst(f.p, n, 8, 0.9, cols, k, a, z, -9);
    } else if (e.type === 'note') { const i = this.keys.findIndex((k) => k.n === e.n); this.lit.setY(i, 1); this.lit.needsUpdate = true; const b = this.T.world(e.s, this.keys[i].x, 0.4); p.burst(V.fromArray(b), 10, 6, 0.7, [0xffe8b0, 0xffffff], 2, 0.3, 0.04, 3); }
    else if (e.type === 'melody') { this.band = true; for (let i = 0; i < 8; i++) this.lit.setY(i, 1); this.lit.needsUpdate = true; this.rain(me, 80, [0xffe8b0, 0xffd040, 0x9ad8ff, 0xff9ac8]); setTimeout(() => { this.band = false; }, 4000); }
    else if (e.type === 'measured') this.paint(e.kmh);
    else if (e.type === 'slip') { this.paint(e.kmh, true); G.pic.flash = 1; G.pic.fx.white = 1; }
    else if (e.type === 'egg') this.found(e, G);
  }
  // Things that float down around the player.
  rain(me, n, cols, kind = 3) { const f = this.T.at(me.s, {}); for (let i = 0; i < n; i++) { const a = 6 + Math.random() * 45, x = (Math.random() - 0.5) * 20; V.set(f.p[0] + f.t[0] * a + f.r[0] * x, f.p[1] + 4 + Math.random() * 8, f.p[2] + f.t[2] * a + f.r[2] * x); this.parts.add(V, W.set((Math.random() - 0.5) * 2, -1, (Math.random() - 0.5) * 2), 2 + Math.random() * 1.6, cols[i % cols.length], kind, kind === 3 ? 0.17 : 0.4, 0.12, -1.6, 0.7); } }
  found(e, G) {
    const me = G.race.me, own = this.gags[e.name]; own?.found?.(this, me, G); if (own?.run) this.show(e.name, own.g, own.life);
    if (e.name === 'swan') this.show('swanRun', this.swan, 5); else if (e.name === 'rat') this.show('ratRun', this.rat, 5); else if (e.name === 'porpoise') this.show('leap', this.whale, 2.1);
    else if (e.name === 'button') { this.knob.scale.y = 0.45; this.show('lift', this.heli, 9); } else if (e.name === 'late') this.depart(true); else if (e.name === 'bananas') this.rain(me, 90, [0xffd22a, 0xf8c818, 0xffe060]);
    else if (e.name === 'hossa') { this.rain(me, 150, [0xff5aa8, 0xffe04a, 0x40d0f0, 0xffffff, 0x9a4ae0]); G.show.hype = 1; } else if (e.name === 'trumpet') this.rain(me, 70, [0xffd878, 0xffeec0], 2); else if (e.name === 'everyone') this.rain(me, 90, [0xffffff, 0xffd040, 0xff6050]);
  }
}
