// Tools shared by the first half of Berlin's year: towers and walls from a footprint, trams and trains, people on their feet.
import * as THREE from '../../../vendor/three.module.min.js';
import { M, Q, U, buffers } from '../../gfx.js';
import { loft, parts } from '../../kit.js';
import { CONC, GLAZE, METAL, WIN, STUCCO, glass, along } from './kit.js';
import { TAU } from '../../util.js';

export const BLOCK = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
/** Corners of a rectangle, from the left of the front round to the back. */
export const quad = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
/** Walls with even rows of windows on a footprint. o: { bay, fh, rib: [w, d, mat, col], span: [h, mat, col], pat, fr, kind, open: no roof, skip: walls to leave out, base } Returns the height of the roof. */
export function tower(g, foot, y0, floors, o = {}) {
  const L = g.lod, fh = o.fh || 3.6, top = y0 + floors * fh, [rw, rd, rm, rc] = o.rib || [0.5, 0.3, CONC, 0xffffff], [sh, sm, sc] = o.span || [0.9, CONC, 0xffffff], n0 = foot.length, end = o.line ? n0 - 1 : n0;
  for (let q = 0; q < end; q++) { if (o.skip?.includes(q)) continue; along(g, foot[q], foot[(q + 1) % n0], (w) => {
    const n = Math.max(1, Math.round(w / (o.bay || 3))), p = w / n;
    for (let f = 0; f < floors; f++) { const y = y0 + f * fh; g.mat(sm, sc); if (L) g.rect(0, y, w, y + sh, 0.04); else { g.box(0, y, -0.25, w, y + sh, 0.08, 'BLRD'); } if (L) glass(g, w / 2, y + sh, w, fh - sh, 0, o.pat ?? 3, o.fr ?? 3, o.kind ?? 0, WIN, n, 1); else for (let i = 0; i < n; i++) glass(g, (i + 0.5) * p, y + sh, p - rw * 0.5, fh - sh, -0.25, o.pat ?? 3, o.fr ?? 3, o.kind ?? 0); }
    if (rw && L < 2) { g.mat(rm, rc); for (let i = 0; i <= n; i++) g.box(Math.max(0, i * p - rw / 2), y0, -0.25, Math.min(w, i * p + rw / 2), top, rd, L ? 'BTDLR' : 'BTD'); }
    g.mat(o.cap?.[0] ?? sm, o.cap?.[1] ?? sc); g.box(-(o.lip || 0), top, -0.4, w + (o.lip || 0), top + (o.para ?? 1), rd + (o.lip || 0), L > 1 ? 'BD' : 'D');
  }); }
  if (!o.open) { g.mat(CONC, o.roof ?? 0x9a9690); g.poly(foot.map(([x, z]) => [x, top + 0.05, z])); } return top + (o.para ?? 1);
}
/** Points on a circle, seen from inside (dir -1) or from outside (1), from angle a to b; 0 is the front. */
export const ring = (r, a, b, n, k = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [Math.sin(t) * r, Math.cos(t) * r * k]; });
export const LIGHT = [STUCCO, 0xf4f0e6], STEEL = [METAL, 0xb8c0c6]; void GLAZE;

const HULL = (w, y0, y1, h) => ({ low: [[-w * 0.93, y0], [-w, y0 + 0.3], [-w, y1], [w, y1], [w, y0 + 0.3], [w * 0.93, y0]], mid: [[-w, y1], [-w * 0.985, h - 0.75], [w * 0.985, h - 0.75], [w, y1]], roof: [[-w * 0.985, h - 0.75], [-w * 0.95, h - 0.3], [-w * 0.72, h], [w * 0.72, h], [w * 0.95, h - 0.3], [w * 0.985, h - 0.75]] });
const lid = (p) => p; void lid;
/** One car of a tram or train along z, its middle at the place of the batch. o: { len, w, h, col, low, band, nose: -1 | 1 | 0, frost, win: strength of the light inside, doors } */
export function coach(b, o) {
  const l = o.len / 2, w = o.w / 2, P = HULL(w, o.y0 ?? 0.35, 1.25 + (o.up || 0), o.h), n = o.nose || 0, R = (k, d) => { const q = [[-l, 1, 1], [l, 1, 1]]; if (n) { const t = n < 0 ? 0 : 1, s = n; q.splice(t ? 1 : 0, 1, ...(t ? [[l - 1.9, 1, 1], [l - 0.7, 0.96, 1], [l - d, k, 1]] : [[-l + d, k, 1], [-l + 0.7, 0.96, 1], [-l + 1.9, 1, 1]])); void s; } return q; };
  loft(b, 'gloss', P.low, R(0.8, 0), o.low ?? o.col); loft(b, o.mid ? 'gloss' : 'glass', P.mid, R(0.76, 0.22), o.mid ?? 0xffffff); if (o.mid) for (const x of [-1, 1]) b.box('glass', x * w * 0.994, 1.33 + (o.up || 0), 0, 0.05, o.h - 2.16 - (o.up || 0), o.len - 1.5, 0xffffff); if (o.mid && n) b.box('glass', 0, 1.5 + (o.up || 0), n * (l - 0.28), o.w * 0.66, o.h - 2.35 - (o.up || 0), 0.2, 0xffffff); loft(b, 'gloss', P.roof, R(0.7, 0.75), o.col); if (o.units) for (const z of [-l * 0.45, l * 0.4]) { b.box('metal', 0, o.h - 0.02, z, o.w * 0.62, 0.32, 1.7, 0xb4bcc0); for (const e of [-0.4, 0, 0.4]) b.box('plain', 0, o.h + 0.08, z + e, o.w * 0.63, 0.12, 0.2, 0x3a4044); } if (o.frost) b.box('snow', 0, o.h - 0.02, 0, o.w * 0.72, 0.14, o.len - 2.4);
  const y1 = 1.25 + (o.up || 0), hh = o.h - 0.75 - y1, m = Math.max(2, Math.round((o.len - 1.2 - (n ? 1.6 : 0)) / 1.75)), a = -l + 0.6 + (n < 0 ? 1.6 : 0), p = (o.len - 1.2 - (n ? 1.6 : 0)) / m;
  for (const x of [-1, 1]) for (let i = 0; i < m; i++) { const z = a + (i + 0.5) * p, door = o.doors?.includes(i); if (door) { b.box('gloss', x * w * 1.002, (o.y0 ?? 0.35) + 0.15, z, 0.05, o.h - 1.05 - (o.y0 ?? 0.35), p * 0.86, o.door ?? 0x2a2e33); for (const e of [-1, 1]) b.box('glow', x * w * 1.012, 1.0 + (o.up || 0), z + e * p * 0.21, 0.05, o.h - 2.1 - (o.up || 0), p * 0.32, 0xffdca8, 0, o.win ?? 0.6); } else { const q = o.win ?? 0.6, W = x * w * 0.996; b.box('glow', W, y1 + 0.1 + hh * 0.42, z, 0.04, hh * 0.44, p * 0.84, 0xffd49a, 0, q * 0.8); b.box('glow', W, y1 + 0.1, z, 0.04, hh * 0.42, p * 0.84, 0xb08a60, 0, q * 0.55); for (const e of [-0.24, 0.2]) if ((i * 7 + (x > 0 ? 3 : 0) + (e > 0 ? 1 : 0)) % 3) { b.box('plain', W * 1.004, y1 + 0.1, z + e * p, 0.04, 0.3, 0.4, 0x2a2628, 0, 0.6); b.ball('plain', W * 1.0, y1 + 0.52, z + e * p, 0.13, 0x3a2a24, 0.7, 1.15, 6); } } b.box('gloss', x * w, y1, z + p / 2, 0.06, hh, 0.13, o.band ?? 0x1c2024); }
  for (const x of [-1, 1]) b.box('gloss', x * w * 1.002, (o.y0 ?? 0.35) + 0.02, 0, 0.03, 0.3, o.len - (n ? 2.6 : 0.4), o.skirt ?? 0x3a4046); if (o.stripe) for (const x of [-1, 1]) b.box('gloss', x * w * 1.003, y1 - 0.12, n * -0.9, 0.03, 0.14, o.len - 2, o.stripe);
  b.box('plain', 0, 0.12, 0, o.w * 0.8, 0.35, o.len - 1, 0x15171a); for (const z of [-l * 0.55, l * 0.55]) for (const x of [-1, 1]) for (const e of [-0.9, 0.9]) b.cyl('metal', x * (w - 0.2) - 0.05, 0.36, z + e, 0.36, 0.36, 0.1, 0x55595c, 10, 1, 0, -Math.PI / 2);
  if (n) { const z = n * (l - 0.02); for (const x of [-0.72, 0.72]) { b.box('glow', x * w, 0.95, z, 0.34, 0.16, 0.12, 0xfff2d8, 0, 1.6); b.light(x * w, 1.0, z + n * 0.15, 1.1, 0xfff0d0, 1.3); } }
}
/** A film of small pictures, reels and so on share this: a flat ring segment along an arc over the road. */
export const arcAt = (r, a, y = 0) => [Math.sin(a) * r, Math.cos(a) * r + y];
/** People who walk one behind the other for ever between a and b on one side: figures from the crowd that travel. */
export const walkers = (c, a, b, side, off, n, o = {}) => { for (let i = 0; i < n * Q.crowd; i++) { const s = c.r.range(a, b - 12), up = c.r() < 0.5; c.crowd.add(c.mat(up ? s : s + 11, side * (c.hw(s) + off + c.r() * (o.w ?? 2)), o.y ?? 0.17, up ? Math.PI : 0), c.r.pick(o.coats), c.r.pick(o.hats || [0x222428, 0x7a2a2a, 0xe8e0d0]), 0.1, -1, { kind: 'walk', travel: 11, summer: o.summer ?? false }); } };
/** Ice hanging from a line: thin spikes with three sides. */
const SPIKE = (() => { const p = []; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, e = ((i + 1) / 3) * TAU; p.push(Math.cos(e), 0, Math.sin(e), Math.cos(a), 0, Math.sin(a), 0, -1, 0); } const g = buffers({ position: p }); g.computeVertexNormals(); return g; })();
export function icicles(b, x0, y0, z0, x1, y1, z1, gap, r, k = 1) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / gap)); for (let i = 0; i < n; i++) { const t = (i + r()) / n, l = (0.16 + r() * r() * 0.75) * k, w = 0.022 + l * 0.035; b.geom(i % 3 ? 'gloss' : 'glow', SPIKE, b.local(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, 0, r() * 3, 0, w, l, w), i % 3 ? 0xd8ecff : 0xb8d8f4, i % 3 ? 1 : 0.8); } }
/** A light that flashes now and then, as cameras do. list: [[s, x, y]], one draw call. */
export { THREE };
/** A train that drives on its own way: n cars, place(i, t) gives the matrix of car i, or null when it is not there. One draw call for each material. */
export function train(c, n, o, place) {
  const mk = (nose) => parts(null, (b) => { b.light = () => b; coach(b, { ...o, nose }); }), g = new THREE.Group(), all = []; c.g.add(g);
  for (const [nose, at] of [[1, [0, n - 1]], [0, Array.from({ length: n - 2 }, (_, i) => i + 1)]]) for (const [geo, mat] of mk(nose)) { const I = new THREE.InstancedMesh(geo, mat, at.length); I.frustumCulled = false; I.castShadow = mat !== M.glow; I.name = 'train'; g.add(I); all.push([I, at]); }
  const Z = new THREE.Matrix4().makeScale(0, 0, 0), BACK = new THREE.Matrix4().makeRotationY(Math.PI); c.anims.push((t, dt, s) => { g.visible = o.near ? o.near(s) : true; if (!g.visible) return; for (const [I, at] of all) { at.forEach((i, k) => { const m = place(i, t); I.setMatrixAt(k, !m ? Z : i && i === n - 1 ? m.multiply(BACK) : m); }); I.instanceMatrix.needsUpdate = true; } }); return g;
}
export const SBAHN = { len: 17.6, w: 3, h: 3.9, up: 0.35, y0: 0.55, col: 0x5a5f64, low: 0x8e161c, mid: 0xdd9f2e, band: 0xdd9f2e, doors: [2, 5, 8], door: 0x8e161c, win: 0.35 };
/** Traffic cone. */
export function hat(b) { b.box('plain', 0, 0, 0, 0.42, 0.05, 0.42, 0x20242a); b.cyl('plain', 0, 0.05, 0, 0.16, 0.04, 0.62, 0xff5a14, 8); b.cyl('gloss', 0, 0.26, 0, 0.122, 0.092, 0.15, 0xf8f4ec, 8); }
// The flat pictures on the tiers of a stadium wear winter clothes. For a warm evening this turns the coats into shirts: bare arms, no hem, bare knees for some, hair instead of most hats.
export function summery(g) {
  const me = g.children.find((o) => o.name === 'tiers'); if (!me) return; const m = me.material, first = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { first(s); s.fragmentShader = s.fragmentShader.replace('if(c.a<.4) discard;', 'if(c.a<.4) discard; c.rgb/=c.a;').replace('diffuseColor.rgb=al;', `vec2 pq=fract(vU*vec2(32.,16.)); float X=abs(pq.x-.5)*1.2, H=pq.y*2.4-.05, warm=fract(seed*13.7); vec3 bare=mix(vec3(.30,.17,.10),vec3(.80,.55,.40),warm)*(.75+.5*c.g), cloth=mix(vec3(.10,.15,.26),vec3(.42,.38,.30),step(.5,fract(seed*5.3)))*(.6+c.g);
    float arm=smoothstep(.135,.165,X)*step(.62,H)*step(H,1.22)+smoothstep(.12,.15,X)*step(1.44,H); al=mix(al,bare,clamp(arm,0.,1.)); al=mix(al,cloth,cm*(1.-clamp(arm,0.,1.))*(1.-smoothstep(.84,.9,H))); if(fract(seed*29.)<.55) al=mix(al,bare,(1.-smoothstep(.46,.5,H))*step(.09,H));
    al=mix(al,mix(vec3(.05,.03,.02),vec3(.42,.27,.12),step(.6,fract(seed*3.1))),hm*step(fract(seed*7.7),.62)); diffuseColor.rgb=al;`); }; m.customProgramCacheKey = () => 'personfarsummer';
}
/** Banks of mist that drift: soft clouds that always face the player and thin out close to them. list: [[matrix, width, height, strength]], one draw call. */
export function mist(c, list, col) {
  const g = new THREE.InstancedBufferGeometry(), P = new Float32Array(list.length * 3), K = new Float32Array(list.length * 4); list.forEach(([m, w, h, k], i) => { P.set(m.elements.slice(12, 15), i * 3); K.set([w, h, k, i * 2.4], i * 4); }); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('p', new THREE.InstancedBufferAttribute(P, 3)); g.setAttribute('k', new THREE.InstancedBufferAttribute(K, 4));
  g.instanceCount = list.length; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.time, uN: U.noise, col: { value: new THREE.Color(col) } }, vertexShader: 'attribute vec3 p; attribute vec4 k; uniform float uT; varying vec2 v; varying float a,h; void main(){ v=position.xy+.5; h=k.w; vec4 e=viewMatrix*vec4(p+vec3(sin(uT*.07+k.w)*5.,0.,cos(uT*.06+k.w)*5.),1.); a=k.z*smoothstep(8.,34.,-e.z)*smoothstep(260.,140.,-e.z); e.xy+=position.xy*k.xy; gl_Position=projectionMatrix*e; }', fragmentShader: 'uniform sampler2D uN; uniform vec3 col; uniform float uT; varying vec2 v; varying float a,h; void main(){ vec2 q=v*2.-1.; float n=texture2D(uN,v*vec2(.42,.2)+vec2(h*.37+uT*.006,h*.11)).r*.65+texture2D(uN,v*vec2(1.1,.5)+vec2(h*.7-uT*.01,.3)).r*.35, f=1.-dot(q,q); gl_FragColor=vec4(col,a*smoothstep(0.,.75,f)*smoothstep(.25,.8,n+f*.25)); }' }), me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 7; me.name = 'light'; c.g.add(me); c.unmirrored.push(me); return me;
}
