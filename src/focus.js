// Where the eye goes: the road ahead and the stars of a stretch stay sharp and bright, the rest goes softly out of focus.
import * as THREE from '../vendor/three.module.min.js';

const STARS = 11, ROAD = [-14, 8, 30, 58, 92, 132, 180, 240]; // metres before and behind the kart at which the road is known
export const focusUniforms = () => ({ t: { value: null }, d: { value: null }, pj: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, cm: { value: new THREE.Matrix4() }, road: { value: ROAD.map(() => new THREE.Vector3(0, 0, -1e4)) }, star: { value: Array.from({ length: STARS }, () => new THREE.Vector4(0, 0, 0, 0)) }, all: { value: 0 } });

// Half size picture with, in alpha, how far each spot is out of focus.
export const FOCUS_FS = `uniform highp sampler2D t,d; uniform vec4 pj; uniform vec2 px; uniform mat4 cm; uniform vec3 road[${ROAD.length}]; uniform vec4 star[${STARS}]; uniform float all; varying vec2 v;
  void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=min(texture2D(t,v+(vec2(i&1,i>>1)-.5)*px).rgb,vec3(14.)); c*=.25;
    float e=texture2D(d,v).r, z=pj.w/(e*2.-1.+pj.z), soft=.3;
    if(e<.99999){ vec3 w=(cm*vec4((v*2.-1.)*z/pj.xy,-z,1.)).xyz; float side=1e4, sharp=1.-smoothstep(18.,38.,z);
      for(int i=0;i<${ROAD.length - 1};i++){ vec2 a=road[i].xy, b=road[i+1].xy-a, q=w.xz-a; side=min(side,length(q-b*clamp(dot(q,b)/max(dot(b,b),.01),0.,1.))-mix(road[i].z,road[i+1].z,.5)); }
      sharp=max(sharp,(1.-smoothstep(1.5,15.,side))*(1.-.6*smoothstep(150.,300.,z)));
      for(int i=0;i<${STARS};i++) if(star[i].w>0.) sharp=max(sharp,1.-smoothstep(star[i].w,star[i].w*1.4+5.,distance(w,star[i].xyz)));
      soft=(1.-sharp)*smoothstep(24.,110.,z); }
    gl_FragColor=vec4(c,soft*(1.-all)); }`;
// Round blur. A sharp spot gives nothing to its soft neighbours, so that no halo grows around the karts.
export const BLUR_FS = `uniform highp sampler2D t; uniform vec2 px; uniform float size; varying vec2 v;
  void main(){ vec4 c=texture2D(t,v); if(c.a<.04){ gl_FragColor=c; return; } vec3 s=c.rgb*.35; float w=.35; for(int i=0;i<TAPS;i++){ float f=(float(i)+.5)/float(TAPS), a=float(i)*2.39996, r=sqrt(f)*size*c.a; vec4 q=texture2D(t,v+vec2(cos(a),sin(a))*r*px); float k=smoothstep(.02,.2,q.a)*(1.+.12*min(dot(q.rgb,vec3(.33)),6.)); s+=q.rgb*k; w+=k; } gl_FragColor=vec4(s/w,c.a); }`;

const L = new THREE.Vector3(), B = new THREE.Box3(), S = new THREE.Sphere();
// Hamburg's landmarks stay sharp however far away they are.
export const towers = (c) => (c.towers ??= c.landmarks.map((g) => { g.updateWorldMatrix(true, true); B.setFromObject(g).getBoundingSphere(S); return { p: S.center.clone(), r: S.radius }; }));
// Fills in the road ahead, the landmarks in view and the nearest stars. s: metres on the road, secs: the months that are drawn.
export function aim(u, T, s, secs, eye) {
  const cam = eye.position, look = eye.getWorldDirection(new THREE.Vector3());
  const o = {}; ROAD.forEach((m, i) => { T.at(Math.min(T.len - 1, Math.max(0, s + m)), o); u.road.value[i].set(o.p[0], o.p[2], o.hw); });
  const l = []; for (const c of secs) for (const q of c.stars) { const m = c.s0 + q.s - s; if (m > -60 - q.r && m < 420) l.push([q.p.distanceTo(cam) - q.r, q]); }
  l.sort((a, b) => a[0] - b[0]); const big = []; for (const c of secs) for (const q of towers(c)) { const d = L.copy(q.p).sub(cam).length(); if (d < 900 && L.dot(look) > d * 0.35 - q.r) big.push([d - q.r, q]); } big.sort((a, b) => a[0] - b[0]); l.splice(STARS - Math.min(5, big.length)); l.push(...big.slice(0, 5));
  u.star.value.forEach((v, i) => { const q = l[i]?.[1]; if (q) v.set(q.p.x, q.p.y, q.p.z, q.r); else v.w = 0; });
}
// How much nearer or farther something counts when its detail is chosen: stars get more, what is out of focus gets less.
export const worth = (stars, x, y, z) => { for (const q of stars) if (Math.hypot(x - q.p.x, y - q.p.y, z - q.p.z) < q.r * 1.15 + 3) return 0.72; return 1.2; };
