// Houses by the thousand for the views from the air: every one carries a photograph of a fully built front (tools/art/fronts.mjs), with its own lit rooms.
// Those near the flight keep the true outline of the model, with bays and gables; the others are a plain body under a mansard roof.
import * as THREE from '../../../vendor/three.module.min.js';
import { Q, U } from '../../gfx.js';
import * as TX from '../../textures.js';
import { FRONTS, model } from '../../buildings.js';
import { TAU, lerp } from '../../util.js';

export const SPOTS = { michel: [-178, 55], rathaus: [172, 262], nikolai: [186, 92], petri: [300, 310], jacobi: [400, 330], katharinen: [270, 12], tower: [-110, 600], station: [560, 420], chilehaus: [410, 165], bunker: [-250, 330] };
export const CANALS = [[[92, -85], [360, -85], [640, 10]]];

export const SH = 1.1; // height of the ground above the water
// name: [width, height of the picture, eaves, ridge, colour of the side walls, roof: 0 slate, 1 red tiles, 2 copper], in the order of the pictures
const KIND = { stuckweiss: [18, 26, 22.82, 25.2, 0xb8b8b4, 0], stuckerker: [16, 27.5, 22.42, 25.6, 0xb0a284, 0], stuckocker: [14, 25.5, 22.32, 24.6, 0xa07a48, 0], backstein: [16, 27, 19.75, 25, 0x7c4636, 1], jugendstil: [15, 25.5, 22.52, 24.8, 0x98a08e, 1], kontorhaus: [22, 29.5, 21.98, 28.2, 0x4c342c, 0], klinker: [18, 23, 17.52, 21.6, 0x5a3228, 0], nachkrieg: [13, 19.5, 16.25, 18.6, 0x98887c, 1], kiez: [15, 20, 16.22, 19, 0x60485c, 0], kaihaus: [12, 18, 11.85, 17.3, 0x6a5240, 1], villa: [20, 20, 10.25, 17, 0xb4b2ac, 0], sandstein: [20, 23, 19.1, 22.6, 0x8c8070, 2] }, NAMES = Object.keys(KIND), DEEP = 13;
const TINT = [0xffffff, 0xfff0dc, 0xe4ecff, 0xffdfd0, 0xe0e8d8, 0xf0e4ff, 0xd8d8d8, 0xffe8b8];

export const HAZE = 'uniform vec3 uHaze; uniform float uFog; vec3 haze(vec3 c,float d){ float k=d*uFog; return mix(uHaze,c,exp(-k*k)); }';
const DAY = 'uniform vec3 uSky,uSun,uSunC; vec3 day(vec3 N){ vec3 s=mix(uSky,vec3(dot(uSky,vec3(.3,.5,.2))),.35); return s*(.62+.38*N.y)+uSunC*(max(0.,dot(N,uSun))*.6+.05); }';
export const airOf = () => ({ uOn: { value: 0 }, uFog: { value: 0.001 }, uHaze: { value: new THREE.Color() }, uT: U.time, uPx: U.px, uSky: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uNoise: U.noise });
export function breathe(u, e) { if (!e) return; u.uFog.value = e.dens * (e.clear ?? 1); u.uHaze.value.copy(e.fog).lerp(e.hor, 0.35); u.uSky.value.copy(e.hs).multiplyScalar(e.hemi * 0.42); u.uSunC.value.copy(e.sunC).multiplyScalar(e.sunI); if (e.sunDir) u.uSun.value.copy(e.sunDir); }

const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), QU = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const buf = (a, n, Type = THREE.BufferAttribute) => new Type(new Float32Array(a), n);

/** Collects a town, then build() draws it. Places are x to the right and f ahead, in metres. close(x, f): true where the kart comes near. */
export class Town {
  constructor(r, close) { this.r = r; this.close = close; this.near = NAMES.map(() => []); this.far = []; this.L = { p: [], q: [], c: [], a: [] }; this.trees = []; this.cars = []; }
  light(x, y, f, size, col, k = 1, to = null, sp = 0) { const L = this.L; L.p.push(x, y, -f); L.q.push(...(to ? [to[0], y, -to[1]] : [x, y, -f])); C.set(col); L.c.push(C.r * k, C.g * k, C.b * k); L.a.push(size, this.r(), sp); }
  house(x, f, ry, name, w, tall = 1) {
    const k = NAMES.indexOf(name), r = this.r; M4.compose(V.set(x, SH, -f), QU.setFromAxisAngle(UP, ry), W.set(w / KIND[name][0], tall, 1)); C.set(r.pick(TINT)); (Q.level && this.close(x, f) ? this.near[k] : this.far).push({ m: M4.elements.slice(), a: [k, r(), r()], c: [C.r, C.g, C.b] });
  }
  /** A closed row of houses with their fronts on the line from A to B, facing right of it. from: free metres at both ends. ok(x, f): may one stand here? */
  row(A, B, from, kinds, ok, tall = 1) {
    const r = this.r, l = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / l, df = (B[1] - A[1]) / l, list = [], room = l - 2 * from; let sum = 0; while (sum < room - 7) { const k = r.pick(kinds); list.push(k); sum += KIND[k][0]; } let t = from;
    for (const k of list) { const w = KIND[k][0] * room / sum, m = t + w / 2, x = A[0] + dx * m - df * 6.5, f = A[1] + df * m + dx * 6.5; t += w; if (ok(x, f)) this.house(x, f, Math.atan2(df, dx), k, w, tall * r.range(0.93, 1.07)); }
  }
  tree(x, f, k = 1) { this.trees.push(x, SH, -f, k * this.r.range(0.8, 1.25), this.r() * TAU, 0xffffff); }
  car(x, f, ry) { this.cars.push(x, SH, -f, 1, ry, this.r.pick([0x20242c, 0xd8dce0, 0x8a1c18, 0x1c3a68, 0x70747a, 0xe8e4d8, 0x2c4a3a, 0x101216])); }
  /** from: metres before the origin where the lights start to go on. */
  build(c, g, u, from) {
    const mat = houseMaterial(u), draw = (geo, list) => { if (!list.length) return; const q = new THREE.InstancedBufferGeometry(); q.index = geo.index; for (const k of ['position', 'top']) q.setAttribute(k, geo.attributes[k]); for (let i = 0; i < 4; i++) q.setAttribute('i' + i, buf(list.flatMap((h) => h.m.slice(i * 4, i * 4 + 4)), 4, THREE.InstancedBufferAttribute)); q.setAttribute('iA', buf(list.flatMap((h) => h.a), 3, THREE.InstancedBufferAttribute)); q.setAttribute('iC', buf(list.flatMap((h) => h.c), 3, THREE.InstancedBufferAttribute)); q.instanceCount = list.length; const m = new THREE.Mesh(q, mat); m.frustumCulled = false; g.add(m); return m; };
    this.near.forEach((l, k) => l.length && draw(outline(NAMES[k]), l)); c.unmirrored.push(draw(body(), this.far));
    const bits = (geo, l) => { if (!l.length) return; const n = l.length / 6, m = new THREE.InstancedMesh(geo, bitMaterial(u), n); m.instanceColor = buf(new Array(n * 3), 3, THREE.InstancedBufferAttribute); for (let i = 0; i < n; i++) { const [x, y, z, k, ry, col] = l.slice(i * 6, i * 6 + 6); m.setMatrixAt(i, M4.compose(V.set(x, y, z), QU.setFromAxisAngle(UP, ry), W.set(k, k, k))); m.setColorAt(i, C.set(col)); } m.frustumCulled = false; g.add(m); c.unmirrored.push(m); };
    bits(treeShape(), this.trees); bits(carShape(), this.cars);
    const L = this.L, b = new THREE.BufferGeometry(); b.setAttribute('position', buf(L.p, 3)); b.setAttribute('q', buf(L.q, 3)); b.setAttribute('color', buf(L.c, 3)); b.setAttribute('a', buf(L.a, 3)); // the lights go on from the river to the north
    const m = new THREE.Points(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u, uFrom: { value: from }, map: { value: TX.glowSprite() } }, vertexShader: 'attribute vec3 q,color,a; uniform float uT,uPx,uOn,uFog,uFrom; varying vec3 vC; void main(){ vec3 p=mix(position,q,fract(uT*a.z+a.y)*step(.01,a.z)); vec4 e=modelViewMatrix*vec4(p,1.); float d=-e.z, on=smoothstep(0.,1.,clamp((uOn*2300.+p.z-uFrom+a.y*120.)/160.,0.,1.)); float s=a.x*1.9*uPx/d; vC=color*1.7*on*exp(-d*uFog*.55)*min(1.,s/2.2)*(.86+.14*sin(uT*3.+a.y*60.)); gl_Position=projectionMatrix*e; gl_PointSize=clamp(s,2.2,46.); }', fragmentShader: 'uniform sampler2D map; varying vec3 vC; void main(){ float k=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(vC*k*1.5,k); }' })); m.frustumCulled = false; g.add(m);
  }
}
const houseMaterial = (u) => new THREE.ShaderMaterial({ uniforms: { ...u, uC: FRONTS.c, uE: FRONTS.e, uI: FRONTS.i, uK: { value: NAMES.map((n) => new THREE.Vector4(...KIND[n].slice(0, 4))) }, uW: { value: NAMES.map((n) => new THREE.Color(KIND[n][4])) }, uR: { value: NAMES.map((n) => KIND[n][5]) } }, vertexShader: `attribute vec4 i0,i1,i2,i3; attribute vec3 iA,iC; attribute float top; uniform vec4 uK[12]; uniform vec3 uW[12]; uniform float uR[12]; varying vec3 vP,vW; varying float vD; flat varying vec3 vA,vC,vS; flat varying vec4 vB;
    void main(){ int k=int(iA.x+.5); vB=uK[k]; vS=uW[k]; vA=vec3(iA.xy,uR[k]); vC=iC; vec3 q=position; if(top>.5){ q.x*=vB.x; q.y=top>3.5?vB.w+q.y:top>2.5?vB.w:top>1.5?mix(vB.z,vB.w,.62):top>.75?vB.z:0.; } vP=q; vec4 w=modelMatrix*(mat4(i0,i1,i2,i3)*vec4(q,1.)); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`,
  fragmentShader: `precision highp float; varying vec3 vP,vW; varying float vD; flat varying vec3 vA,vC,vS; flat varying vec4 vB; uniform float uOn; uniform sampler2D uC,uE,uI,uNoise; ${HAZE} ${DAY} float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 l=normalize(cross(dFdx(vP),dFdy(vP))), N=normalize(cross(dFdx(vW),dFdy(vW))); float on=clamp(uOn*1.5-vA.y*.5,0.,1.), px=length(fwidth(vP)), side=step(.8,abs(l.x)), u=side>.5?.5+vP.z*.8/vB.x:vP.x/vB.x+.5; if(l.z<0.) u=1.-u;
      vec2 cell=vec2(mod(vA.x,4.),floor(vA.x*.25+.01)), t=vec2((cell.x+clamp(u,.005,.995))*.25,1.-(cell.y+1.-clamp(vP.y/vB.y,.002,.998))*.33300781);
      vec3 c=texture2D(uC,t).rgb*vC, e=texture2D(uE,t).rgb; float id=texture2D(uI,t).r, lit=mix(smoothstep(0.,.05,.6-fract(id+vA.y*7.)),.5,clamp(px*1.4-.35,0.,1.)); lit=mix(1.,lit,step(.06,id)); vec3 glow=e*e*.5+e;
      float n1=texture2D(uNoise,vW.xz*.021+vA.y).r, n2=texture2D(uNoise,vW.xz*.13).g, top=smoothstep(.5,.62,l.y);
      if(side>.5&&vP.y>vB.z-.3){ c=vP.y>vB.w-.6?vec3(.2,.075,.045)*(.7+.6*n2):vS*vC*(.75+.4*n2); glow=vec3(0.); }
      if(top>0.){ float s=length(vP.yz)*2.6, fine=1.-clamp(px*2.6-.3,0.,1.), row=.82+.18*mix(.6,smoothstep(0.,.35,fract(s))*(.8+.4*h2(vec2(floor(s),floor(vP.x*2.4+.5*mod(floor(s),2.))))),fine); vec3 tile=vA.z<.5?vec3(.085,.1,.13):vA.z<1.5?vec3(.27,.085,.05):vec3(.15,.33,.26); float cover=smoothstep(-.07,.07,n1*.62+n2*.38-.60+vA.y*.42); vec3 roof=mix(tile*row*(.8+.4*n2),vec3(.74,.78,.86)*(.92+.12*n2),cover); c=mix(c,roof,top); glow*=1.-top; }
      vec3 lamp=vec3(1.,.56,.24)*on*(exp(-vP.y*.16)*1.15+.13)*(1.-top); gl_FragColor=vec4(haze(c*(day(N)*mix(1.55,1.,top)+lamp)+glow*lit*on*1.9,vD),1.); }` });
const bitMaterial = (u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'attribute vec3 color; varying vec3 vC,vW; varying float vD,vY,vG; void main(){ vG=step(color.r,.001)*step(.9,color.b); vC=color.g<.001&&color.r>.9?instanceColor:color; vY=position.y; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }',
  fragmentShader: `precision highp float; varying vec3 vC,vW; varying float vD,vY,vG; uniform float uOn; ${HAZE} ${DAY} void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); vec3 c=mix(vC,vec3(.74,.78,.86),smoothstep(.35,.8,N.y)*.75); c=c*(day(N)+vec3(1.,.56,.24)*uOn*exp(-vY*.3)*.8); gl_FragColor=vec4(haze(c,vD),1.); }` });

function shape() { // collects faces. top: 0 takes places as they are; 0.6 ground, 1 eaves, 2 break of the roof, 3 ridge, 4 metres above the ridge
  const p = [], t = []; return { p, t, face(P, T = [0, 0, 0, 0]) { for (const i of P.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) { p.push(...P[i]); t.push(T[i]); } }, done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', buf(p, 3)); g.setAttribute('top', buf(t, 1)); return g; } };
}
function box(s, x0, y0, z0, x1, y1, z1, t = 0) { const T = [t, t, t, t]; s.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], T); s.face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], T); s.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], T); s.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], T); s.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], T); }
function body() { // one metre wide, 13 deep, with a mansard roof and two chimneys
  const s = shape(), h = 0.5, d = DEEP / 2, prof = [[d, 0.6], [d, 1], [d - 1.7, 2], [0, 3], [1.7 - d, 2], [-d, 1], [-d, 0.6]];
  for (let i = 0; i + 1 < prof.length; i++) { const [a, t] = prof[i], [b, v] = prof[i + 1]; s.face([[-h, 0, a], [h, 0, a], [h, 0, b], [-h, 0, b]], [t, t, v, v]); }
  for (const x of [h, -h]) for (const [a, b] of [[0, 1], [1, 2]]) { const [z, t] = prof[a], [y, v] = prof[b]; const F = [[x, 0, z], [x, 0, -z], [x, 0, -y], [x, 0, y]], T = [t, t, v, v]; if (x < 0) { F.reverse(); T.reverse(); } s.face(F, T); } for (const x of [h, -h]) { const z = d - 1.7, F = [[x, 0, z], [x, 0, -z], [x, 0, 0]], T = [2, 2, 3]; if (x < 0) { F.reverse(); T.reverse(); } s.face(F, T); }
  for (const x of [-0.31, 0.27]) box(s, x - 0.04, -1.5, -1.6, x + 0.04, 1.5, -0.8, 4); return s.done();
}
const OUT = new Map();
function outline(name) { // the coarse model from the street, with chimneys
  if (OUT.has(name)) return OUT.get(name); const g = model(name, 2).geo, P = g.attributes.position, ix = g.index, s = shape(), [w, , , ridge] = KIND[name]; for (let i = 0; i < ix.count; i++) { const k = ix.getX(i); s.p.push(P.getX(k), P.getY(k), P.getZ(k)); s.t.push(0); }
  for (const x of [-0.31, 0.27]) box(s, x * w - 0.7, ridge - 2, -1.7, x * w + 0.7, ridge + 1.4, -0.9); const o = s.done(); OUT.set(name, o); return o;
}
function painted(parts) { const p = [], c = []; for (const [g, col] of parts) { const q = g.index ? g.toNonIndexed() : g; p.push(...q.attributes.position.array); C.set(col); for (let i = 0; i < q.attributes.position.count; i++) c.push(C.r, C.g, C.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', buf(p, 3)); g.setAttribute('color', buf(c, 3)); return g; }
const PAINT = 0xff0000; // stands for the colour of the single car
function carShape() { const b = (w, h, l, y, z) => new THREE.BoxGeometry(w, h, l).translate(0, y, z); return painted([[b(1.8, 0.7, 4.3, 0.65, 0), PAINT], [b(1.55, 0.55, 2.2, 1.27, -0.2), 0x14181e], [b(1.5, 0.08, 2, 1.58, -0.2), PAINT]]); }
function treeShape() { // bare crown of twigs, seen from above as a loose ball
  const l = [[new THREE.CylinderGeometry(0.12, 0.24, 4, 5).translate(0, 2, 0), 0x2a1e16]], n = Q.level ? 11 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4, e = lerp(0.35, 1.25, (i % 4) / 3), h = 3.4 + (i % 3) * 0.5; l.push([new THREE.ConeGeometry(0.42, 3.6, 4).rotateX(Math.PI).translate(0, 1.9, 0).rotateZ(-0.95 * Math.cos(e)).rotateY(a).translate(0, h, 0), i % 2 ? 0x3a2a20 : 0x4a382c]); } return painted(l);
}
/** Ground of the town: streets, courtyards and water, from a picture with water where it is clear. */
export const GROUND = `${HAZE} ${DAY}`;
