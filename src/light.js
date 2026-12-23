// Light that comes from the street: a map of all lamps, stalls and shop windows of a month, seen from above, which every
// standard material reads, plus photographed ground surfaces and surroundings for reflections.
import * as THREE from '../vendor/three.module.min.js';
import { RGBELoader } from '../vendor/RGBELoader.js';
import { Q } from './gfx.js';
import { free } from './textures.js';
import { bytes, clamp } from './util.js';

const N = 1024, blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
export const L = { uLampT: { value: blank }, uLampB: { value: new THREE.Vector4(0, 0, 1, 1) }, uLampT2: { value: blank }, uLampB2: { value: new THREE.Vector4() }, uLampK: { value: 0 } };
export const G = { uGC: { value: null }, uGN: { value: null } }; // ground layers: 0 asphalt, 1 cobble, 2 slabs, 3 trodden snow, 4 snow
export const HDR = {};

// ---- All standard materials get the lamp light -------------------------------
{
  const C = THREE.ShaderChunk, std = THREE.MeshStandardMaterial.prototype;
  C.lights_pars_begin = `uniform sampler2D uLampT,uLampT2; uniform vec4 uLampB,uLampB2; uniform float uLampK;
    vec4 lampIn(sampler2D t, vec4 b, vec2 p){ p=(p-b.xy)*b.zw; vec2 q=step(vec2(0.),p)*step(p,vec2(1.)); return texture2D(t,p)*q.x*q.y; }
    vec4 lampAt(vec2 p){ vec4 a=lampIn(uLampT,uLampB,p); if(uLampB2.z>0.){ vec4 b=lampIn(uLampT2,uLampB2,p); float x=dot(a.rgb,vec3(1.)), y=dot(b.rgb,vec3(1.)); a=vec4(sqrt(a.rgb*a.rgb+b.rgb*b.rgb),mix(a.a,b.a,y/(x+y+1e-4))); } return a; }\n` + C.lights_pars_begin;
  // rgb: square root of the warm light, a: height of the lamps. The slope of the map tells from where the light comes.
  C.lights_fragment_end = `#if defined(STANDARD) && !defined(NO_LAMPS)
    if(uLampK>.01){ vec3 lw=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      { vec4 l0=lampAt(lw.xz); vec3 lx=lampAt(lw.xz+vec2(1.6,0.)).rgb, ly=lampAt(lw.xz+vec2(0.,1.6)).rgb; const vec3 lq=vec3(.5,.4,.1);
        float li=dot(l0.rgb,lq); if(li>.004){ float hy=l0.a*160.-30.-lw.y; vec2 lg=vec2(dot(lx,lq)-li,dot(ly,lq)-li)/(li*1.6);
          vec3 ld=vec3(lg.x*7.,clamp(hy*.22,-.8,1.1)+.12,lg.y*7.); float ll=length(ld); ld/=max(ll,.2); vec3 lc=l0.rgb*l0.rgb*4.*uLampK/(1.+pow(max(0.,-hy)/7.,2.))*(1.-smoothstep(10.,26.,-hy))*1./(1.+max(0.,hy-8.)*.06);
          directLight.color=lc*2.4; directLight.direction=normalize((viewMatrix*vec4(ld,0.)).xyz); directLight.visible=true; float mr=material.roughness; material.roughness=max(mr,.6); RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); material.roughness=mr;
          reflectedLight.indirectDiffuse+=lc*.55*BRDF_Lambert(material.diffuseColor); } } }
  #endif
  ` + C.lights_fragment_end;
  Object.defineProperty(std, 'onBeforeCompile', { get() { const f = this._own; return (s, r) => { Object.assign(s.uniforms, L); if (f) f.call(this, s, r); }; }, set(f) { this._own = f; }, configurable: true });
  std.customProgramCacheKey = function () { return this._own ? this._own.toString() : ''; };
}

// Draws the lamps of a month into the map. list: {p, color, size} with colours in linear light.
export function lampMap(list) {
  if (!list.length) return null; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const { p } of list) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  x0 -= 40; z0 -= 40; x1 += 40; z1 += 40; const n = Q.big ? N : N / 2, sx = (x1 - x0) / n, sz = (z1 - z0) / n, A = new Float32Array(n * n * 3), H = new Float32Array(n * n * 2);
  for (const { p, color, r = 7 } of list) {
    const R = r * 3.2, i0 = Math.max(0, Math.floor((p.x - R - x0) / sx)), i1 = Math.min(n - 1, Math.ceil((p.x + R - x0) / sx)), j0 = Math.max(0, Math.floor((p.z - R - z0) / sz)), j1 = Math.min(n - 1, Math.ceil((p.z + R - z0) / sz));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + (i + 0.5) * sx - p.x, dz = z0 + (j + 0.5) * sz - p.z, d = (dx * dx + dz * dz) / (r * r); if (d > 10) continue; const w = (1 - d / 10) ** 2 / (1 + d) ** 1.5, k = j * n + i, l = w * (color.r + color.g + color.b); A[k * 3] += w * color.r; A[k * 3 + 1] += w * color.g; A[k * 3 + 2] += w * color.b; H[k * 2] += l * p.y; H[k * 2 + 1] += l; }
  }
  const o = new Uint8Array(n * n * 4); for (let k = 0; k < n * n; k++) { for (let c = 0; c < 3; c++) { const a = A[k * 3 + c]; o[k * 4 + c] = Math.min(255, Math.sqrt(a / (1 + a * 0.55) / 4) * 255); } const y = H[k * 2 + 1] > 1e-7 ? H[k * 2] / H[k * 2 + 1] : 5; o[k * 4 + 3] = clamp((y + 30) / 160, 0, 1) * 255; }
  const t = new THREE.DataTexture(o, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return { t, b: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) };
}
// The maps of the month and, near its border, of the neighbour.
export function useLamps(a, b) { L.uLampT.value = a ? a.t : blank; if (a) L.uLampB.value.copy(a.b); L.uLampT2.value = b ? b.t : blank; if (b) L.uLampB2.value.copy(b.b); else L.uLampB2.value.set(0, 0, 0, 0); }

// ---- Files --------------------------------------------------------------------
async function layers(url, srgb) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), n = im.height / im.width, S = Q.big ? im.width : im.width / 2;
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(S * S * 4 * n); for (let i = 0; i < n; i++) { g.drawImage(im, 0, i * im.width, im.width, im.width, 0, 0, S, S); d.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); } im.close(); free(c);
  const t = new THREE.DataArrayTexture(d, S, S, n); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Q.level ? 8 : 2; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t;
}
export async function loadGround(base = 'assets/ground/') {
  const hdr = async (f) => { const d = new RGBELoader().parse((await bytes(base + f)).buffer), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type, THREE.EquirectangularReflectionMapping); t.magFilter = t.minFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true; return t; };
  [G.uGC.value, G.uGN.value, HDR.night, HDR.day] = await Promise.all([layers(base + 'ground_c.webp', true), layers(base + 'ground_n.webp', false), hdr('night.hdr'), hdr('day.hdr')]);
}

// ---- Contact shadows ------------------------------------------------------------
export const AO_FS = `uniform highp sampler2D d; uniform vec4 pj; uniform vec2 px; varying vec2 v; uniform float rad;
  float lz(vec2 u){ float z=texture2D(d,u).r*2.-1.; return pj.w/(z+pj.z); } vec3 pos(vec2 u){ u=(floor(u/px)+.5)*px; float z=lz(u); return vec3((u*2.-1.)*z/pj.xy,z); }
  void main(){ vec2 v0=(floor(v/px)+.5)*px; vec3 p=pos(v0); if(p.z>220.){ gl_FragColor=vec4(1.); return; } vec3 a=pos(v0+vec2(px.x,0.))-p, b=p-pos(v0-vec2(px.x,0.)), c=pos(v0+vec2(0.,px.y))-p, e=p-pos(v0-vec2(0.,px.y)); vec3 dx=abs(a.z)<abs(b.z)?a:b, dy=abs(c.z)<abs(e.z)?c:e; vec3 n=normalize(cross(dx,dy)); if(n.z>0.) n=-n;
    float R=rad*clamp(p.z*.06,.55,3.), sr=clamp(R*pj.y*.5/p.z,.004,.16), an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283, o=0.;
    for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; float t=an+float(i)*2.39996; vec2 u=v0+vec2(cos(t)*pj.x/pj.y,sin(t))*sr*sqrt(f); if(u!=clamp(u,0.,1.)) continue; vec3 q=pos(u)-p; float l=dot(q,q); o+=max(0.,dot(q,n)-.006*p.z-.01)/(l+.02*R)*smoothstep(R*R*2.2,0.,l); }
    gl_FragColor=vec4(pow(clamp(1.-o*rad*.24,0.,1.),1.4),p.z/220.,0.,1.); }`;
