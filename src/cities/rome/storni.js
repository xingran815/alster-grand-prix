// An evening at the river: the starlings that draw their shapes in the sky, plane trees in yellow, their leaves on the ground, Ponte Sisto.
import * as THREE from '../../../vendor/three.module.min.js';
import * as K from '../../buildings.js';
import { Q, U } from '../../gfx.js';
import { Field } from '../../lean.js';
import { crown } from '../../props.js';
import { TAU, lerp, smooth } from '../../util.js';
import { TRAV, n3, old, weather } from './masonry.js';
import { vault } from './tiber.js';
import * as I from './kit.js';

const { LAND, TUFF, ASHLAR, PAINT } = K, PI = Math.PI, V = new THREE.Vector3();

// ---- Starlings -----------------------------------------------------------------------
// Each bird streams along a ribbon that bends, twists, draws itself in and folds over; where a fold is seen from the side, the birds stand close and the flock turns dark.
const BIRDS = `attribute vec4 at,seed; attribute float wild; uniform float uT,uPx,uIn; uniform vec3 uHaze; varying vec3 vC; varying float vA; varying vec2 vR;
  vec3 turn(vec3 p,float a){ float c=cos(a), s=sin(a); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); }
  vec3 fly(float T){ float ph=at.w*1.7+at.x*.13, S=at.w, t=T*.42+ph; float u=fract(seed.x+T*.021)*2.-1.; float a=seed.y*6.2832, r=sqrt(seed.z); vec2 d=vec2(cos(a),sin(a))*r;
    float neck=(.2+.8*abs(sin(u*2.2+t*.55)))*sqrt(max(0.,1.-u*u*u*u)); vec3 p=vec3(u,d.y*.15*neck,d.x*.56*neck);
    p.x+=.17*sin(d.x*2.6*neck+t*.9+u*1.5); p.y+=.11*sin(d.x*3.4-t*1.1+u*2.4)*neck; p=turn(p,u*2.1*sin(t*.37)+t*.23);
    p.y+=.25*sin(u*2.7+t*.8)+.09*sin(u*6.1-t*1.3); p.z+=.34*sin(u*2.0-t*.52); p.x*=.78+.24*sin(t*.31);
    float y=t*.11; p.xz=mat2(cos(y),-sin(y),sin(y),cos(y))*p.xz; p+=vec3(.42*sin(t*.23),.10*sin(t*.41),.36*cos(t*.19));
    p+=(seed.w-.5)*wild*vec3(sin(seed.y*90.+T*.8),cos(seed.x*70.+T*.7),sin(seed.z*80.+T*.6)); return at.xyz+p*S*vec3(1.,.62,1.); }
  void main(){ vec3 p=fly(uT); vec4 e=modelViewMatrix*vec4(p,1.), f=modelViewMatrix*vec4(fly(uT+.12),1.); gl_Position=projectionMatrix*e; float s=.95*uPx/max(1.,-e.z); gl_PointSize=clamp(s,2.2,26.);
    vec2 v=f.xy/-f.z-e.xy/-e.z; vR=length(v)>1e-6?normalize(v):vec2(1.,0.); vA=min(1.,.62+s*.12)*uIn; vC=mix(vec3(.010,.006,.014),uHaze,1.-exp(-max(0.,-e.z-60.)*.0007)); float w=.5+.5*sin(uT*(9.+seed.w*5.)+seed.x*60.); vR*=.55+.45*w; }`;
export const BIRD = `varying vec3 vC; varying float vA; varying vec2 vR; void main(){ vec2 q=(gl_PointCoord-.5)*2.; q.y=-q.y; float l=length(vR); vec2 d=vR/l; vec2 b=vec2(dot(q,d),dot(q,vec2(-d.y,d.x))/l); // b.x: along the flight, b.y: along the wings
  float wing=smoothstep(.30,.12,abs(b.x+.34*abs(b.y)-.12))*smoothstep(1.,.72,abs(b.y)), body=smoothstep(.2,.1,abs(b.y))*smoothstep(.62,.42,abs(b.x)); float a=max(wing,body)*vA; if(a<.03) discard; gl_FragColor=vec4(vC,a); }`;
/** Flocks of starlings. flocks: [x, y, z in the world, size in metres, birds, how many of them stray (0 to 1)]; haze: colour of the far sky */
export function storni(c, flocks, haze) {
  const at = [], seed = [], wild = [], r = c.r; for (const [x, y, z, size, n, w] of flocks) for (let i = Math.round(n * [0.35, 0.8, 1][Q.level ?? 2]); i > 0; i--) { at.push(x, y, z, size); seed.push(r(), r(), r(), r()); wild.push(r() < w ? 1.1 : 0.1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(wild.length * 3), 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 4)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4)); g.setAttribute('wild', new THREE.Float32BufferAttribute(wild, 1));
  const uIn = { value: 0 }, p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uIn, uT: U.time, uPx: U.px, uHaze: { value: new THREE.Color(haze) } }, vertexShader: BIRDS, fragmentShader: BIRD })); p.frustumCulled = false; p.renderOrder = 3; p.name = 'storni'; c.g.add(p); c.anims.push((t, dt, s) => { p.visible = s < c.len + 60; uIn.value = smooth((s + 262) / 70); }); return p; // they come out of the haze
}

// ---- Plane trees ------------------------------------------------------------------------
const GOLD = [0xe8b030, 0xd89a28, 0xf0c848, 0xb88a30, 0xc8a040, 0x9a9440], BARK = 0xb0a488;
const platano = (b, seed, low) => { const r = I.dice(seed), n = low ? 4 : 7; I.stick(b, 'plain', [0, -0.4, 0], [0.25, 4.6, 0.1], 0.36, BARK, 0.25, n); for (let i = 0; i < (low ? 3 : 6); i++) { const a = i * 2.4 + r(), q = 1.6 + r() * 1.6; I.stick(b, 'plain', [0.25, 3.8 + i * 0.16, 0.1], [0.25 + Math.cos(a) * q, 7.6 + r() * 2.4, 0.1 + Math.sin(a) * q], 0.16, BARK, 0.06, low ? 3 : 5); } crown(b, 12.5, r, 0.67, 0.36, GOLD, low ? 40 : 128); };
/** Plane trees with their autumn leaves. list: [matrix, size] */
export function platani(c, list) {
  const tint = [0xffffff, 0xfff0d8, 0xf0ead0, 0xffe4c0]; for (const v of Q.level > 1 ? [0, 1] : [0]) { const own = list.filter((_, i) => !(Q.level > 1) || i % 2 === v), hi = I.shape((b) => platano(b, 7919 * (v + 5), 0)), lo = I.shape((b) => platano(b, 7919 * (v + 5), 1)); if (own.length) c.fields.push(new Field(c.g, hi.map(([g, m, n]) => { const w = lo.find((q) => q[2] === n)[0]; g.userData.low = { g: w, sh: true }; return [g, m, w]; }), own.map(([m, k]) => [m.clone().scale(V.set(k, k * c.r.range(0.92, 1.08), k)), c.r.pick(tint)]), true, [22, 45, 80][Q.level ?? 2])); }
}
// Leaf of a plane tree: five points and a stalk
const FOGLIA = (() => { const p = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i + 1) / 11 * TAU, q = i % 2 ? 0.27 : 0.5; p.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); } p.push(new THREE.Vector2(0.03, -0.5), new THREE.Vector2(-0.03, -0.5)); return new THREE.ShapeGeometry(new THREE.Shape(p)).rotateX(-PI / 2); })();
/** Fallen leaves between a and b, most of them along the kerbs and on the pavement */
export function foglie(c, a, b, n) {
  const m = new THREE.InstancedMesh(FOGLIA, new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide }), n), r = c.r, k = new THREE.Color(), M = new THREE.Matrix4(); m.frustumCulled = false; m.receiveShadow = true; m.name = 'litter';
  for (let i = 0; i < n; i++) { const s = r.range(a, b), on = r() < 0.42, x = (r() < 0.55 ? -1 : 1) * (c.hw(s) + (on ? -5 * r() * r() * r() - 0.1 : 0.4 + r() * 2.6)), q = r.range(0.17, 0.3); M.copy(c.mat(s, x, (on ? 0.02 : 0.185) + r() * 0.012, r() * 6)).multiply(new THREE.Matrix4().makeRotationX(r.range(-0.16, 0.16))); m.setMatrixAt(i, M.scale(V.set(q, q, q))); m.setColorAt(i, k.set(r.pick(GOLD))); } c.g.add(m); c.unmirrored.push(m); c.anims.push((t, dt, s) => { m.visible = s > a - 60 && s < b + 20; });
}

// ---- Ponte Sisto ---------------------------------------------------------------------------
// Four round arches of brick and travertine from 1479, and in the middle pier the big round eye that lets the high water through. x runs along the bridge, y = 0 is its street in the middle
const STONE = [TRAV[0], 0xf4e4cc];
LAND.sisto = { lod: [150, 320], make: (g) => {
  const z = 4.6, a = 9.1, R = 9.5, yc = -10.9, W = [TUFF, 0xd8ae90], top = (x) => 0.1 - 0.00026 * x * x, X = 47, eye = -3.6, E = 1.95, n = n3(g, 24, 16, 10);
  for (const x of [-33.9, -11.3, 11.3, 33.9]) vault(g, x, a, yc, R, z, top, W, STONE, 0.95);
  for (const s of [1, -1]) { const face = (l, d) => g.poly((s > 0 ? l : l.slice().reverse()).map(([x, y]) => [x, y, s * (z + d)])); g.mat(...W); for (const x of [-22.6, 22.6]) face([[x - 2.2, -14, 0], [x + 2.2, -14, 0], [x + 2.2, top(x), 0], [x - 2.2, top(x), 0]], 0); for (const q of [-1, 1]) { const l = [[q * 43, -14], [q * X, -14], [q * X, top(X)], [q * 43, top(43)]]; face(q > 0 ? l : l.reverse(), 0); }
    face([[-2.2, -14], [2.2, -14], [2.2, eye - 2.2], [-2.2, eye - 2.2]], 0); face([[-2.2, eye + 2.2], [2.2, eye + 2.2], [2.2, 0.1], [-2.2, 0.1]], 0);
    for (let i = 0; i < n; i++) { const t0 = i / n * TAU, t1 = (i + 1) / n * TAU, sq = (t) => { const k = 2.2 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); return [Math.cos(t) * k, eye + Math.sin(t) * k]; }, ci = (t, q) => [Math.cos(t) * q, eye + Math.sin(t) * q]; g.mat(...W); face([ci(t0, E), sq(t0), sq(t1), ci(t1, E)], 0); g.mat(...STONE); face([ci(t0, E), ci(t0, E + 0.6), ci(t1, E + 0.6), ci(t1, E)], 0.14); if (s > 0) { g.mat(TUFF, 0x8a6e5c); g.poly([[...ci(t0, E), -z - 0.1], [...ci(t1, E), -z - 0.1], [...ci(t1, E), z + 0.1], [...ci(t0, E), z + 0.1]]); } } }
  for (const x of [-22.6, 0, 22.6]) for (const s of [-1, 1]) { g.mat(...STONE); g.lathe(x, -14, s * z, [[3, 0], [3, 7.4], [2.2, 8], [0.5, 8.5]], n3(g, 12, 8, 6), true, 0, s > 0 ? -PI / 2 : PI / 2, s > 0 ? PI / 2 : PI * 1.5); }
  for (let i = 0; i < n; i++) { const x0 = lerp(-X, X, i / n), x1 = lerp(-X, X, (i + 1) / n), y0 = top(x0), y1 = top(x1); g.mat(ASHLAR, 0x9a9088); g.poly([[x0, y0, z], [x1, y1, z], [x1, y1, -z], [x0, y0, -z]]); for (const s of [-1, 1]) for (const [h0, h1, d, m] of [[-0.5, -0.1, 0.32, STONE], [-0.1, 0.95, 0.18, W], [0.95, 1.15, 0.3, STONE]]) { g.mat(...m); const f = s * (z - 0.1) + d, b = s * (z - 0.1) - d; g.poly([[x0, y0 + h0, f], [x1, y1 + h0, f], [x1, y1 + h1, f], [x0, y0 + h1, f]]); g.poly([[x1, y1 + h0, b], [x0, y0 + h0, b], [x0, y0 + h1, b], [x1, y1 + h1, b]]); g.poly([[x0, y0 + h1, f], [x1, y1 + h1, f], [x1, y1 + h1, b], [x0, y0 + h1, b]]); } }
  if (g.lod < 2) for (const x of [-40, -20, 0, 20, 40]) for (const s of [-1, 1]) { const y = top(x) + 1.1; g.mat(PAINT, 0x2c3430); g.lathe(x, y, s * (z - 0.1), [[0.16, 0], [0.07, 0.3], [0.05, 2.7], [0.16, 2.9], [0.2, 3.3], [0, 3.6]], 6); g.light(x, y + 3.1, s * (z - 0.1), 1.6, 0xffc070, 2); }
  weather(g, old(0.4));
} };
