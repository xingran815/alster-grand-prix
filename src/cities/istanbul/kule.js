// The Galata Tower on the evening of a national holiday, close up: light in red and white that runs round it, and a stone road on arches that winds up past
// its gallery. Conventions as in src/buildings.js.
import * as THREE from '../../../vendor/three.module.min.js';
import * as K from '../../buildings.js';
import { U, buffers } from '../../gfx.js';
import { EGG, PENNANT } from '../../kit.js';
import * as TX from '../../textures.js';
import { TAU, lerp } from '../../util.js';
import './landmarks.js';
import { HIP } from './halic.js';
import { stick } from './kit.js';

const { LAND, ASHLAR, TUFF, GLOW, CONC, IRON, CORN, win, door } = K, PI = Math.PI, V = new THREE.Vector3();
const PALE = [ASHLAR, 0xf6ecd8], ROUGH = [TUFF, 0xf2dfc0];

// The tower of landmarks.js with what one sees from beside it: buttress foot, gate with steps, bands of brick, ribs under the gallery, people at its rail
LAND.kule = { lod: [130, 340], flood: [0, 0, 0, 44], make: (g) => {
  LAND.galata.make(g); const L = g.lod; if (L > 1) return; const Rr = (y) => 8.3 - y * 0.012;
  g.mat(...PALE); g.lathe(0, 0, 0, [[10.6, 0], [10.6, 0.34], [10.1, 0.36], [10.1, 0.7], [9.6, 0.72], [9.6, 1.05], [8.9, 1.07]], 40, false);
  g.at(0, 0, 0, 0, () => { const h = { x: 0, y: 1.05, w: 2.3, h: 4.4, arch: 'round' }; g.mat(...ROUGH); g.wall(-3, 3, 0, 7.6, [h], 9.5); g.box(-3, 0, 7, 3, 7.6, 9.5, 'FBD'); g.reveal(h, 9.5, 0.8); door(g, 0, 1.05, 2.3, 4.2, 8.72, 0x4a2a1a); win(g, h, { bare: 1, z: 9.5, sur: 0.5, surD: 0.2, trim: PALE, hood: 'key', sill: false }); g.mat(...PALE); g.mould(CORN, -3, 3, 7.5, 9.5, 'LR'); g.box(-1.5, 5.9, 9.5, 1.5, 7.1, 9.62, 'B'); for (let i = 0; i < 5; i++) g.box(-2.6 - i * 0.12, 0, 9.5, 2.6 + i * 0.12, 1.05 - i * 0.21, 10.3 + i * 0.4, 'BD'); for (const s of [-1, 1]) { g.mat(IRON, 0x2a2a2c); g.box(s * 2 - 0.05, 3.9, 9.5, s * 2 + 0.05, 4, 10, 'B'); g.mat(GLOW, 0xffc880, 0, 200); g.lathe(s * 2, 3.2, 10, [[0.1, 0], [0.2, 0.5], [0.12, 0.62]], 6); g.light(s * 2, 3.5, 10.1, 2.2, 0xffc070, 1, -1); } });
  for (const y of [8.6, 13.4, 24.4, 29.4]) { g.mat(K.BRICK, 0xd89880); g.lathe(0, y, 0, [[Rr(y) + 0.02, 0], [Rr(y) + 0.09, 0.03], [Rr(y) + 0.09, 0.42], [Rr(y) + 0.02, 0.45]], 40); } // courses of flat brick
  g.mat(...PALE); for (let i = 0; i < 28; i++) g.at(0, 41, 0, i / 28 * TAU, () => { for (let k = 0; k < 3; k++) g.box(-0.16, k * 0.52, 7.9, 0.16, 0.5 + k * 0.52, 8.5 + k * 0.36, 'B'); }); // brackets that carry the gallery
  const COAT = [0xb8302a, 0x2a3a5a, 0xe8e0d0, 0x3a4a3a, 0xc88a3a, 0x222428]; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + (i % 3) * 0.05, x = Math.sin(a) * 8.75, z = Math.cos(a) * 8.75, k = 0.92 + (i * 7 % 5) * 0.04; if (i % 7 === 3) continue; g.mat(CONC, COAT[i * 5 % 6]); g.lathe(x, 43.1, z, [[0.2, 0], [0.24, 0.8 * k], [0.25, 1.3 * k], [0.09, 1.5 * k]], 7); g.mat(CONC, 0xd8a080); g.lathe(x, 43.1 + 1.47 * k, z, [[0.06, 0], [0.125, 0.1], [0.12, 0.2], [0.02, 0.29]], 7); g.mat(CONC, [0x2a1c14, 0x4a3020, 0x1a1614][i % 3]); g.lathe(x - Math.sin(a) * 0.03, 43.1 + 1.58 * k, z - Math.cos(a) * 0.03, [[0.13, 0], [0.12, 0.12], [0.01, 0.2]], 7); }
} };
/** Light for a landmark on a night of flags: red that slowly runs round the walls, bands of white, and crescent and star in the proportions of the flag. */
export function flagLight(group) {
  group.traverse((o) => {
    const m = o.isMesh && o.material; if (!m || m.userData.flood === undefined || m.userData.flag) return; m.userData.flag = true; const old = m.onBeforeCompile; m.customProgramCacheKey = () => 'bldflag';
    m.onBeforeCompile = (s) => {
      old(s); s.fragmentShader = s.fragmentShader.replace('totalEmissiveRadiance+=diffuseColor.rgb*E*bAo*(1.-bGlass);', `{
        float y=vLP.y, a=atan(vLP.x,vLP.z), t=uTime*.16, G=17.; // G: height of the flag that is thrown on the wall
        float u=(fract((a+t)/6.28318*2.)-.5)*26.*1.02+2.6, v=y-24.; vec2 p=vec2(u,v)/G; // it is shown twice round the tower
        float w=fwidth(p.y)*1.2+.002, moon=smoothstep(w,-w,length(p)-.25)*smoothstep(-w,w,length(p-vec2(.0625,0.))-.2);
        vec2 q=p-vec2(.3208,0.); float an=atan(q.y,-q.x), k=1.2566, b=abs(mod(an+k*.5,k)-k*.5), r=length(q); vec2 e=vec2(cos(b),sin(b))*r, A=vec2(.125,0.), B=.0477*vec2(cos(k*.5),sin(k*.5)); float star=((B.x-A.x)*(e.y)-(B.y)*(e.x-A.x))/length(B-A); star=smoothstep(-w,w,star);
        float sh=.80+.20*sin(a*3.+uTime*.9+y*.16), white=max(moon,star)*step(9.,y)*step(y,36.);
        vec3 red=vec3(1.,.022,.035)*1.25, wht=vec3(1.,.90,.80)*1.15, c=red*sh; c=mix(c,wht,white);
        float band=smoothstep(.42,.5,abs(fract(y*.5-uTime*.12)-.5)); if(y<9.) c=mix(vec3(1.,.62,.32)*.9,red,smoothstep(3.,9.,y)); if(y>35.2&&y<42.) c=wht*(.75+.25*sin(a*7.+uTime)); else if(y>=42.&&y<49.8) c=mix(red,wht,.5+.5*sin(a*7.-uTime*1.2)); else if(y>=49.8) c=mix(red,wht*.7,band*.8);
        totalEmissiveRadiance+=diffuseColor.rgb*c*uNight*(.35+.65*max(0.,dot(normalize(vWN),normalize(vec3(vWN.x,-.3,vWN.z)+1e-4))))*bAo*(1.-bGlass); }`);
    }; m.needsUpdate = true;
  });
}

/* The road on arches. a, b: metres of the stretch from the ground to the lip; O: middle of the tower on the ground; low(x, z): height of the ground in the world.
   name: 'kemer', or another one for a piece that begins high up. Two rows of piers stand beside the road, one arch from pier to pier. Where a lower turn of the road is in the way, the arch spans it. */
export function arches(c, a, b, O, low, name = 'kemer') {
  const T = c.T, f = {}, open = name !== 'kemer', edge = (s, sd, dx, dy) => { const q = T.at(c.s0 + s, f), x = sd * (q.hw + dx); return [q.p[0] + q.r[0] * x + q.u[0] * dy - O.x, q.p[1] + q.r[1] * x + q.u[1] * dy - O.y, q.p[2] + q.r[2] * x + q.u[2] * dy - O.z]; };
  const road = []; for (let s = a - 90; s < b; s += 1.5) { const q = T.at(c.s0 + s, f); road.push([q.p[0] - O.x, q.p[1] - O.y, q.p[2] - O.z, q.hw]); }
  const under = 1.7, foot = (p) => low(p[0] + O.x, p[2] + O.z) - O.y - 0.6, free = (p) => !road.some((q) => q[1] < p[1] - 6 && Math.hypot(q[0] - p[0], q[2] - p[2]) < q[3] + 0.4), on = (p) => { let y = -99; for (const q of road) if (q[1] < p[1] - 6 && Math.hypot(q[0] - p[0], q[2] - p[2]) < q[3] + 2.2) y = Math.max(y, q[1] - 0.6); return y; };
  const piers = [-1, 1].map((sd) => { const l = [], gap = sd < 0 ? 12 : 9.6; let s = open ? a + 0.8 : a + 22, last = -99; for (; s < b - 1; s += 0.5) { const p = edge(s, sd, 0.7, -under); if (s - last >= gap && free(p)) { l.push([s, p]); last = s; } } l.push([b - 0.8, edge(b - 0.8, sd, 0.7, -under)]); return l; });
  LAND[name] = { lod: [150, 420], flood: [0.5, 0.27, 0.13, 40], make: (g) => {
    const L = g.lod, st = [2, 4, 8][L], W = [ASHLAR, 0xeadcc0], D = [ASHLAR, 0xd0c0a4], q4 = (A, B, C, E, sd) => g.poly(sd > 0 ? [A, B, C, E] : [E, C, B, A]);
    for (let s = a; s < b - 0.01; s += st) { const e = Math.min(b, s + st), row = (sd, x, y) => [edge(s, sd, x, y), edge(e, sd, x, y)], deep = (u) => (open ? under : Math.min(under, 0.3 + (u - a) * 0.12));
      for (const sd of [-1, 1]) { const P = [[0.05, -0.1], [0.05, 0.42], [0.95, 0.42], [1.05, 0.2], [1.05, -0.1], [0.9, -0.35], [0.9, -deep(s)]].map(([x, y]) => row(sd, x, y)); g.mat(...PALE); for (let i = 0; i + 1 < P.length; i++) { if (i === 5) g.mat(...W); q4(P[i][0], P[i][1], P[i + 1][1], P[i + 1][0], sd); } }
      g.mat(...D); const l = row(-1, 0.9, -deep(s)), r = row(1, 0.9, -deep(s)); g.poly([l[0], r[0], r[1], l[1]].reverse()); }
    [-1, 1].forEach((sd, j) => { const l = piers[j]; g.mat(...W); for (let s = a; s < l[0][0]; s += st) { const e = Math.min(l[0][0], s + st), A = edge(s, sd, 0.85, -0.3), B = edge(e, sd, 0.85, -0.3); q4([A[0], Math.min(foot(A), A[1]), A[2]], [B[0], Math.min(foot(B), B[1]), B[2]], B, A, -sd); } // the solid foot of the ramp
      l.forEach(([s, p], i) => { const t = T.at(c.s0 + s, f).t, ry = Math.atan2(t[0], t[2]), y0 = Math.max(foot(p), on(p)), top = p[1] + 0.2; if (top - y0 < 0.4) return; g.at(p[0], y0, p[2], ry, () => { const h = top - y0, w = h > 28 ? 1.15 : 0.8; g.mat(...W); g.box(-0.62, 0, -w, 0.62, h, w, 'TD'); if (L > 1) return; g.mat(...PALE); g.box(-0.8, 0, -w - 0.18, 0.8, 1.1, w + 0.18, 'D'); for (let y = 9; y < h - 4; y += 9) g.box(-0.72, y, -w - 0.1, 0.72, y + 0.35, w + 0.1); }); if (i + 1 === l.length) return;
        const [e, q] = l[i + 1], n = L ? (L > 1 ? 4 : 8) : 12, span = Math.hypot(q[0] - p[0], q[2] - p[2]), clear = Math.min(p[1] - foot(p), q[1] - foot(q)), rise = Math.min(span * 0.5, clear * 0.6, 12);
        const bow = (yTop, R) => { for (let k = 0; k < n; k++) { const at = (t, x) => { const E = edge(lerp(s, e, t), sd, x, -under + 0.1), y = yTop ? yTop + 0.9 : E[1], z = y - 0.7 - R * (1 - Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))); return [[E[0], y, E[2]], [E[0], z, E[2]]]; }, u = k / n, v = (k + 1) / n, [A, a1] = at(u, 0.1), [B, b1] = at(v, 0.1), [C, c1] = at(u, 1.3), [E, e1] = at(v, 1.3); g.mat(...W); q4(a1, b1, B, A, sd); q4(c1, e1, E, C, -sd); g.mat(...PALE); q4(a1, b1, e1, c1, -sd); if (yTop) q4(A, B, E, C, sd); } };
        bow(0, rise); if (!open && s > a + 330) for (let y = 15; y < clear - 11; y += 13) bow(foot(p) + y, Math.min(rise, 6)); }); }); // the last, straight piece is high: arches in storeys
  } };
  const g = c.land(name, new THREE.Matrix4().setPosition(O)); for (let s = a; s < b; s += 2.6) { const k = Math.round((s - a) / 2.6); for (const sd of [-1, 1]) { const p = edge(s, sd, 0.5, 0.62); c.b.at(new THREE.Matrix4().setPosition(p[0] + O.x, p[1] + O.y, p[2] + O.z)).ball('glow', 0, 0, 0, 0.13, k % 2 ? 0xff2a22 : 0xfff0e0, 1.8, 1, 6).light(0, 0, 0, 1.5, k % 2 ? 0xff2018 : 0xffe8d0, 0.8); } }
  return g;
}

// ---- In the lanes ----------------------------------------------------------------------
/** Flags on lines and poles in the right proportions: crescent and star in white on red. put(matrix, width): the upper left corner of the cloth; done() makes one drawing of them. */
export function bayrak(c) {
  const H = 256, W = H * 1.5, q = TX.pen(W, H); q.fillStyle = '#d5101e'; q.fillRect(0, 0, W, H); q.fillStyle = '#fff'; q.beginPath(); q.arc(H / 2, H / 2, H / 4, 0, TAU); q.fill(); q.fillStyle = '#d5101e'; q.beginPath(); q.arc(H * 0.5625, H / 2, H * 0.2, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.beginPath(); for (let i = 0; i < 10; i++) { const a = PI + i * PI / 5, R = H * (i % 2 ? 0.0477 : 0.125); q.lineTo(H * 0.8208 + Math.cos(a) * R, H / 2 + Math.sin(a) * R); } q.fill();
  const list = [], map = TX.canvasTexture(q.canvas), mt = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 });
  mt.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', 'vec3 transformed=position; float ph=uTime*2.4+instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*1.3; transformed.z+=(sin(position.x*5.-ph)*.5+sin(position.y*3.+ph*.7)*.5)*-position.y*.09;'); };
  return { put: (m, w) => list.push(m.clone().multiply(new THREE.Matrix4().makeScale(w, w / 1.5, w))), done() { const I = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 8, 4).translate(0.5, -0.5, 0), mt, list.length); list.forEach((m, i) => I.setMatrixAt(i, m)); I.computeBoundingSphere(); I.name = 'flags'; c.g.add(I); } };
}
/** A line of small red and white pennants with lamps between two local points */
export function bunting(b, A, B, sag, n) { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = (u) => lerp(A[1], B[1], u) - sag * 4 * u * (1 - u), x = lerp(A[0], B[0], t), z = lerp(A[2], B[2], t), u = i / n, v = (i + 1) / n; stick(b, 'plain', [lerp(A[0], B[0], u), y(u), lerp(A[2], B[2], u)], [lerp(A[0], B[0], v), y(v), lerp(A[2], B[2], v)], 0.014, 0xd8d0c8, 0.014, 3); b.geom('two', PENNANT, b.local(x, y(t), z, 0, Math.atan2(A[2] - B[2], B[0] - A[0]), 0, 0.34, 0.42, 1), i % 2 ? 0xf4f0ea : 0xd81420, 1.15); if (i % 3 === 1) b.light(x, y(t), z, 0.4, i % 2 ? 0xffe8d0 : 0xffb060, 1.4, t); } }
const WOODS = [0xc88a4a, 0x8a4a20, 0xd8a868, 0x6a2c18, 0xb8642a];
/** What hangs before a music shop, on a rail along x at height y: lutes with long necks, guitars, violins, frame drums; brass on the ground */
export function instruments(b, r, w, y) {
  stick(b, 'metal', [-w / 2, y, 0], [w / 2, y, 0], 0.02, 0x9a9ea4); for (let i = 0, n = Math.floor(w / 0.52); i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n, k = (i * 5 + Math.floor(r() * 2)) % 4, col = r.pick(WOODS), t = r.range(-0.05, 0.05), P = (y0, a, h, d) => b.geom('gloss', EGG, b.local(x, y + y0, 0.04, 0, 0, t, a, h, d), col);
    if (k === 0) { P(-1.12, 0.16, 0.24, 0.13); b.box('gloss', x, y - 0.92, 0.06, 0.035, 0.82, 0.03, 0x3a2014); b.box('gloss', x, y - 0.12, 0.06, 0.06, 0.12, 0.04, 0x2a160c); b.cyl('plain', x, y - 1.1, 0.165, 0.035, 0.035, 0.01, 0x1a100a, 8, 1, PI / 2); }
    else if (k === 1) { P(-1.02, 0.22, 0.2, 0.07); P(-0.74, 0.17, 0.16, 0.07); b.cyl('plain', x, y - 0.86, 0.1, 0.05, 0.05, 0.02, 0x1a100a, 10, 1, PI / 2); b.box('gloss', x, y - 0.66, 0.06, 0.05, 0.56, 0.03, 0x2a180e); b.box('gloss', x, y - 0.12, 0.05, 0.08, 0.14, 0.03, col); }
    else if (k === 2) { P(-0.8, 0.12, 0.12, 0.05); P(-0.6, 0.095, 0.1, 0.05); b.box('gloss', x, y - 0.56, 0.07, 0.03, 0.42, 0.025, 0x140c08); }
    else { b.cyl('plain', x, y - 0.42, 0, 0.23, 0.23, 0.06, 0xf4ead6, 18, 1, PI / 2); b.torus('gloss', x, y - 0.42, 0.04, 0.23, 0.028, col, 1, 0, 0, 18); for (let j = 0; j < 5; j++) b.cyl('metal', x + Math.cos(j * 1.26) * 0.23, y - 0.42 + Math.sin(j * 1.26) * 0.23, 0.05, 0.035, 0.035, 0.02, 0xe0b850, 8, 1, PI / 2); } }
}
// Paintings on walls and on the risers of stairs, all on one picture of four by two fields
let ART; const paint = () => {
  const W = 1024, g = TX.pen(W, 512), S = 256, cell = (i, fn) => { g.save(); g.translate((i % 4) * S, (i >> 2) * S); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip(); fn(); g.restore(); }, blob = (col, ...e) => { g.fillStyle = col; g.beginPath(); g.ellipse(...e, 0, 0, TAU); g.fill(); }, tulip = (x, y, h, a, b) => { g.strokeStyle = '#1f6a4a'; g.lineWidth = h * 0.05; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + h * 0.06, y - h * 0.35, x, y - h * 0.62); g.stroke(); g.fillStyle = '#2f8a5a'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - h * 0.28, y - h * 0.25, x - h * 0.2, y - h * 0.55); g.quadraticCurveTo(x - h * 0.08, y - h * 0.25, x, y); g.fill(); for (const [d, c] of [[-1, a], [1, a], [0, b]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - h * 0.58); g.bezierCurveTo(x + d * h * 0.3 - h * 0.12, y - h * 0.62, x + d * h * 0.12 - h * 0.14, y - h * 0.9, x + d * h * 0.16, y - h * 1.02); g.bezierCurveTo(x + d * h * 0.12 + h * 0.14, y - h * 0.9, x + d * h * 0.3 + h * 0.12, y - h * 0.62, x, y - h * 0.58); g.fill(); } };
  const cat = (bg, fur, eye, stripes) => { g.fillStyle = bg; g.fillRect(0, 0, S, S); blob('rgba(255,255,255,.14)', 60, 50, 90, 60); blob(fur, 128, 230, 92, 92); blob(fur, 128, 120, 66, 58); g.fillStyle = fur; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 62, 112); g.lineTo(128 + s * 56, 34); g.lineTo(128 + s * 16, 70); g.fill(); } g.fillStyle = '#f0a8a0'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 53, 84); g.lineTo(128 + s * 50, 50); g.lineTo(128 + s * 28, 72); g.fill(); } for (const s of [-1, 1]) { blob(eye, 128 + s * 27, 114, 17, 19); blob('#10100c', 128 + s * 27, 114, 5, 16); blob('#fff', 128 + s * 27 + 4, 106, 4, 4); } g.fillStyle = '#d86a6a'; g.beginPath(); g.moveTo(120, 138); g.lineTo(136, 138); g.lineTo(128, 148); g.fill(); g.strokeStyle = '#f4efe4'; g.lineWidth = 2.5; for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(128 + s * 24, 142 + k * 4); g.lineTo(128 + s * 88, 138 + k * 13); g.stroke(); } if (stripes) { g.strokeStyle = stripes; g.lineWidth = 9; for (const x of [-22, 0, 22]) { g.beginPath(); g.moveTo(128 + x, 66 + Math.abs(x) * 0.2); g.lineTo(128 + x * 0.7, 92); g.stroke(); } for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 88, 190 + k * 18); g.lineTo(128 + s * 50, 196 + k * 18); g.stroke(); } } };
  cell(0, () => cat('#1f7a8c', '#e08a34', '#f4e04a', '#a8561c')); cell(1, () => cat('#d8453a', '#2a2630', '#7ae06a')); cell(2, () => cat('#e8b83a', '#f4efe4', '#4aa0e0', '#c8b8a0'));
  cell(3, () => { g.fillStyle = '#123a5a'; g.fillRect(0, 0, S, S); [[50, 250, 170, '#e0303a', '#ff6a5a'], [128, 254, 220, '#f0b428', '#ffd860'], [206, 250, 180, '#c83a8a', '#f07ab8']].forEach((q) => tulip(...q)); });
  cell(4, () => { g.fillStyle = '#f0e8d8'; g.fillRect(0, 0, S, S); for (let i = 0; i < 16; i++) { g.save(); g.translate(32 + (i % 4) * 64, 32 + (i >> 2) * 64); for (let k = 0; k < 8; k++) { g.rotate(PI / 4); g.fillStyle = k % 2 ? '#1f5fa8' : '#1fa0a8'; g.beginPath(); g.ellipse(0, -16, 6, 14, 0, 0, TAU); g.fill(); } blob('#d8402c', 0, 0, 6, 6); g.restore(); } });
  cell(5, () => { ['#d8342a', '#f08a28', '#f4d030', '#3aa050', '#2a7ac8', '#7a3aa0', '#e05a90', '#20b0b0'].forEach((q, i) => { g.fillStyle = q; g.fillRect(0, i * 32, S, 33); }); });
  cell(6, () => { g.fillStyle = '#7a2a4a'; g.fillRect(0, 0, S, S); for (let k = 0; k < 5; k++) { blob(['#f0c040', '#e86a4a', '#f4e8d8', '#40b0a8', '#7a2a4a'][k], 128, 128, 110 - k * 22, 110 - k * 22); } }); cell(7, () => { g.fillStyle = '#204a3a'; g.fillRect(0, 0, S, S); for (let i = 0; i < 5; i++) tulip(30 + i * 48, 256, 120 + (i * 37 % 60), i % 2 ? '#f4f0e8' : '#e0303a', i % 2 ? '#e8d8d0' : '#ff7a6a'); });
  return TX.canvasTexture(g.canvas);
};
export function murals(c) {
  const p = [], uv = [], ix = []; return { put(i, m, w, h, [u0, v0, u1, v1] = [0, 0, 1, 1]) { const o = p.length / 3; for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { V.set((x - 0.5) * w, y * h, 0).applyMatrix4(m); p.push(V.x, V.y, V.z); uv.push(((i % 4) + 0.01 + 0.98 * (x ? u1 : u0)) / 4, 1 - ((i >> 2) + 0.01 + 0.98 * (1 - (y ? v1 : v0))) / 2); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); },
    done() { ART ||= paint(); const g = buffers({ position: p, uv }, ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: ART, roughness: 0.85, emissive: 0xffffff, emissiveMap: ART, emissiveIntensity: 0.22 })); m.receiveShadow = true; m.name = 'murals'; c.g.add(m); } };
}
/** Table with tea on the pavement, stools around it, a candle in a glass */
export function table(b, r) { b.cyl('plain', 0, 0.02, 0, 0.18, 0.05, 0.05, 0x2a2c30, 8).cyl('plain', 0, 0.05, 0, 0.035, 0.035, 0.62, 0x2a2c30, 6).cyl('gloss', 0, 0.66, 0, 0.4, 0.4, 0.035, 0xb88a54, 14).cyl('glow', 0, 0.7, 0, 0.05, 0.06, 0.1, 0xffb050, 8, 1.4).light(0, 0.8, 0, 1.1, 0xffb060, 0.8); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); b.cyl('gloss', Math.cos(a) * 0.24, 0.695, Math.sin(a) * 0.24, 0.03, 0.04, 0.09, 0xb83c14, 7); } }
/** Tiled roof with chimney, tank and dish for a flat house, as wide as 1 and as deep as 1 */
export function roofTop(b, k) { const T = 0xa85a3a; b.geom('plain', HIP, b.local(0, 0, 0, 0, 0, 0, 1.04, 2.8, 1.04), T); b.box('plain', 0.24, 0.6, -0.1, 0.07, 2.4, 0.1, 0xb0806a).box('plain', 0.24, 3, -0.1, 0.09, 0.2, 0.13, 0x6a5a50); if (k) { b.box('plain', -0.3, 0.5, 0.2, 0.1, 1.5, 0.12, 0xd8d8d4); b.box('plain', -0.1, 1.2, 0.34, 0.13, 1.2, 0.16, 0xe0d4c0).box('glow', -0.1, 1.45, 0.421, 0.08, 0.7, 0.01, 0xffb868, 0, 0.8); } }
