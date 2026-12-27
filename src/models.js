// Modelled karts, drivers and street props. Files come from tools/art/props (see CREDITS.md there and in assets/props).
// Every model shares one material: colour, occlusion, roughness, metalness, detail layer and gloss live in the vertices.
import * as THREE from '../vendor/three.module.min.js';
import { MeshoptDecoder } from '../vendor/meshopt_decoder.module.js';
import { U, Q, points, send } from './gfx.js';
import { pen, image, once, free } from './textures.js';
import { racer, RACER } from './racer.js';
import { cone, casts } from './lean.js';
import { bytes, clamp, damp, TAU } from './util.js';

const lib = {}, tex = {}; // model name -> {groups, lights}, shared textures
const LAYERS = 16;

// ---- Files ------------------------------------------------------------------
// Three grey planes (brightness, normal x, normal y), 4x4 layers each, become one texture array.
function detailArray(im, S) {
  const g = pen(S, S, { willReadFrequently: true }), s = im.width / 4, out = new Uint8Array(S * S * 4 * LAYERS);
  for (let l = 0; l < LAYERS; l++) for (let p = 0; p < 3; p++) { g.drawImage(im, (l % 4) * s, (p * 4 + (l >> 2)) * s, s, s, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data, o = l * S * S * 4; for (let i = 0; i < S * S; i++) { out[o + i * 4 + p] = d[i * 4]; out[o + i * 4 + 3] = 255; } }
  free(g.canvas); const t = new THREE.DataArrayTexture(out, S, S, LAYERS); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t;
}
async function loadPack(url) {
  const buf = await new Response(new Blob([await bytes(url)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), ix = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n; await MeshoptDecoder.ready;
  const src = (a) => new Uint8Array(buf, base + a[0], a[1]), vb = (count, size, a) => { const o = new Uint8Array(count * size); MeshoptDecoder.decodeVertexBuffer(o, count, size, src(a)); return o; };
  for (const name in ix.models) {
    const m = ix.models[name], G = {};
    for (const g in m.groups) {
      const { lo, hi, l } = m.groups[g];
      G[g] = l.map((q) => {
        const b = new THREE.BufferGeometry(), p = new Uint16Array(vb(q.v, 8, q.p).buffer), P = new Float32Array(q.v * 3); for (let i = 0; i < q.v; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] = lo[c] + (p[i * 4 + c] / 65535) * (hi[c] - lo[c]);
        b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(vb(q.v, 8, q.n).buffer), 4, true)); b.setAttribute('uv', new THREE.Float16BufferAttribute(new Uint16Array(vb(q.v, 4, q.t).buffer), 2)); b.setAttribute('aCol', new THREE.BufferAttribute(vb(q.v, 4, q.c), 4, true)); b.setAttribute('aMat', new THREE.BufferAttribute(vb(q.v, 4, q.m), 4));
        if (q.s) { const s = vb(q.v, 8, q.s), J = new Uint8Array(q.v * 4), W = new Uint8Array(q.v * 4); for (let i = 0; i < q.v; i++) for (let c = 0; c < 4; c++) { J[i * 4 + c] = s[i * 8 + c]; W[i * 4 + c] = s[i * 8 + 4 + c]; } b.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); b.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); }
        const id = new Uint8Array(q.i * q.w); MeshoptDecoder.decodeIndexBuffer(id, q.i, q.w, src(q.x)); b.setIndex(new THREE.BufferAttribute(q.w === 2 ? new Uint16Array(id.buffer) : new Uint32Array(id.buffer), 1)); b.computeBoundingSphere(); return b;
      });
    }
    for (const g in G) G[g].forEach((b, l) => { if (G[g][l + 1]) b.userData.low = { g: G[g][l + 1], sh: !l, far: Infinity }; }); lib[name] = { ...m, groups: G };
  }
}

// ---- Christmas on the karts: fir garland, wreaths, fairy lights, snow in the corners, the fur on Ole's cap, the bow on
// the boxes. Their triangles stand last in the list, so a month without Christmas simply draws fewer.
const FESTIVE = { // model: [group, does the triangle belong to Christmas? (colour, roughness, layer, coat or light, height)]
  kart: ['body', ([r, g], rough, layer, last) => layer === 13 || last === 223 || (layer === 0 && rough === 153 && !last && g > r) || (layer === 14 && g > r) || (layer === 5 && rough === 89 && !last && r > 2 * g) || (layer === 0 && rough === 31 && last === 80)],
  d_Ole: ['d', (c, rough, layer, last, y) => rough === 242 && layer !== 4 && y > 0.6],
  box: ['body', (c, rough, layer, last, y) => layer === 5 && y > 0.599],
};
const festiveShapes = () => Object.entries(FESTIVE).flatMap(([n, [g, is]]) => (lib[n]?.groups[g] || []).map((b) => [b, is]));
function sortFestive([b, is]) {
  const ix = b.index.array, C = b.attributes.aCol.array, M = b.attributes.aMat.array, P = b.attributes.position.array, plain = [], fest = [];
  for (let i = 0; i < ix.length; i += 3) { const v = ix[i], m = v * 4; (is(C.subarray(m, m + 3), M[m], M[m + 2] % 32, M[m + 3], P[v * 3 + 1]) ? fest : plain).push(v, ix[i + 1], ix[i + 2]); }
  ix.set(plain); ix.set(fest, plain.length); b.userData.plain = plain.length;
}
export function festive(on) { S.salt.value = on ? 1 : 0.2; for (const [b] of festiveShapes()) b.setDrawRange(0, on ? Infinity : b.userData.plain); }
const whole = (b) => { const q = new THREE.BufferGeometry(); q.index = b.index; Object.assign(q.attributes, b.attributes); return q; }; // the same shape, whatever the month

// ---- The material -------------------------------------------------------------
export const S = { snow: { value: 0.0 }, glow: { value: 1 }, salt: { value: 1 } }; // loose snow on upward faces, brightness of lamps, winter dirt
function propMaterial({ tint = [0xffffff, 0xffffff, 0xffffff], dirt = 0, snow = S.snow, skin = null, two = false } = {}) {
  const full = (Q.level ?? 1) > 0, m = new (full ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ roughness: 0.5, metalness: 0, side: two ? THREE.DoubleSide : THREE.FrontSide }); if (full) { m.clearcoat = 1; m.clearcoatRoughness = 0.06; }
  const u = m.userData.u = { uDet: { value: tex.detail }, uTint: { value: tint.map((c) => new THREE.Color(c)) }, uDirt: { value: dirt }, uSnowT: snow, uGlow: S.glow, uSalt: S.salt, uNoise: U.noise, uTime: U.time };
  if (skin) u.uSkin = { value: skin };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol; attribute vec4 aMat; varying vec4 vCol; varying vec2 vDuv; varying vec3 vOb, vWn, vWp; flat varying vec4 vMat;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vCol=aCol; vMat=aMat; vDuv=uv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vOb=position;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 q=vec4(transformed,1.); vec3 nn=objectNormal;\n#ifdef USE_INSTANCING\n q=instanceMatrix*q; nn=mat3(instanceMatrix)*nn;\n#endif\n vWp=(modelMatrix*q).xyz; vWn=normalize(mat3(modelMatrix)*nn); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uDet; uniform sampler2D uNoise; uniform vec3 uTint[3]; uniform float uDirt,uSnowT,uGlow,uSalt; ${skin ? 'uniform sampler2D uSkin;' : ''}
      varying vec4 vCol; varying vec2 vDuv; varying vec3 vOb,vWn,vWp; flat varying vec4 vMat; float gCoat,gSn,gEm,gR; vec3 gD;
      float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.); return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', '')
      .replace('#include <map_fragment>', `
      float lay=mod(vMat.z,32.), ti=floor(vMat.z/32.+.001); vec3 base=pow(vCol.rgb,vec3(2.2)); gR=vMat.x/255.;
      ${skin ? 'if(ti>6.5){ vec4 sk=texture2D(uSkin,vDuv+.5); vec2 tx=vec2(textureSize(uSkin,0)); vec2 e0=dFdx(vDuv)*tx,e1=dFdy(vDuv)*tx; float ml=max(0.,.5*log2(max(dot(e0,e0),dot(e1,e1)))); if(sk.a*(1.+ml*.16)<.42) discard; /* small twigs keep their coverage far away */ base*=pow(sk.rgb,vec3(2.2)); lay=0.; ti=0.; }' : ''}
      gD=texture(uDet,vec3(vDuv,lay)).rgb*2.; if(lay<.5) gD=vec3(1.004); base*=gD.r;
      if(ti>.5&&ti<3.5){ vec3 tc=ti<1.5?uTint[0]:ti<2.5?uTint[1]:uTint[2];
      #ifdef USE_COLOR // three defines this in the fragment stage when instances have colours
        if(ti<1.5) tc=vColor;
      #endif
        base*=tc; }
      gCoat=vMat.w<=100.?vMat.w/100.:0.; gEm=vMat.w>=128.?(vMat.w-128.)/127.*8.:0.;
      gSn=0.; { vec4 nz=texture2D(uNoise,vWp.xz*.31+vWp.y*.13); float up=vWn.y; gSn=smoothstep(.62,.9,up+(nz.r-.5)*.5)*uSnowT*smoothstep(.25,.6,nz.g+uSnowT*.45)*step(gEm,.01)*step(abs(lay-13.),12.99); }
      float dirt=uDirt*uSalt; if(dirt>0.){ vec3 o=vOb*vec3(1.,1.,.75)+50.; float n=vn3(o*9.)*.55+vn3(o*31.)*.3+vn3(o*90.)*.15; float lo=smoothstep(.46,.06,vOb.y*(vMat.x>200.?.55:1.)+(n-.5)*.5); float salt=lo*smoothstep(.3,.7,n)*dirt; base=mix(base,vec3(.40,.42,.44),salt*.6); gR=mix(gR,.8,salt*.8); gCoat*=1.-salt*.85; float fl=smoothstep(.74,.82,vn3(o*190.)*.7+vn3(o*23.)*.36)*lo; gSn=max(gSn,fl*dirt); }
      base=mix(base,vec3(.86,.9,.96),gSn);
      diffuseColor.rgb=base;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR*(1.3-gD.r*.3),.04,1.); roughnessFactor=mix(roughnessFactor,.85,gSn);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y/255.*(1.-gSn);')
      .replace('#include <normal_fragment_maps>', `
      
      #ifdef DOUBLE_SIDED
       if(vMat.z>223.5) normal*=faceDirection;
      #endif
 { vec2 dn=(gD.yz-1.004); vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vDuv),s1=dFdy(vDuv); vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 T=q1p*s0.x+q0p*s1.x, B=q1p*s0.y+q0p*s1.y; float d=max(dot(T,T),dot(B,B)); float sc=d<=1e-22||lay<.5?0.:inversesqrt(d); normal=normalize(normal+(T*dn.x+B*dn.y)*sc*(1.-gSn)); }
      ${full ? `if(gCoat>.9&&vMat.y<10.){ vec3 c=floor(vOb*1400.); float r=h31(c); float fade=smoothstep(4.5,1.2,length(vViewPosition)); normal=normalize(normal+(vec3(h31(c+3.),h31(c+7.),h31(c+11.))-.5)*.10*fade); }` : ''}`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=base*gEm*uGlow;`)
      .replace('#include <aomap_fragment>', `{ float ao=vCol.a; reflectedLight.indirectDiffuse*=ao; reflectedLight.directDiffuse*=mix(1.,ao,.45); float nv=saturate(dot(geometryNormal,geometryViewDir)); float so=saturate(pow(nv+ao,exp2(-16.*material.roughness-1.))-1.+ao); reflectedLight.indirectSpecular*=so; reflectedLight.directSpecular*=mix(1.,so,.6);
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect*=so*ao;
      #endif
      }`);
    if (full) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat=gCoat;');
  };
  m.customProgramCacheKey = () => 'prop' + (skin ? 's' : '') + (two ? '2' : '') + (full ? 'f' : ''); return m;
}

// ---- Karts ---------------------------------------------------------------------
const geoOf = (name, group, l) => { const a = lib[name].groups[group]; return a[Math.min(l, a.length - 1)]; };
const GLOBE = [new THREE.SphereGeometry(1.55, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0, emissive: 0x3a70a0, emissiveIntensity: 0.35, depthWrite: false })], ICE = [new THREE.IcosahedronGeometry(1.35, 1), new THREE.MeshPhysicalMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.55, roughness: 0.08, flatShading: true, emissive: 0x2a6aa0, emissiveIntensity: 0.4 })]; // all karts share these
const KART = ['body', 'wf', 'wr'], WHEELS = [[-0.68, 0.27, -0.78], [0.68, 0.27, -0.78], [-0.68, 0.29, 0.74], [0.68, 0.29, 0.74]];
export function makeKart(d, lod = 0) {
  const g = new THREE.Group(), body = new THREE.Group(), sw = new THREE.Group(), swaps = []; g.add(body);
  const mat = propMaterial({ tint: [d.body, d.trim, d.coat], dirt: 0.75, snow: { value: 0 } });
  const add = (parent, name, group, sx = 1) => { const m = new THREE.Mesh(geoOf(name, group, lod ? 1 : 0), mat); if (sx < 0) m.rotation.y = Math.PI; m.castShadow = m.receiveShadow = true; parent.add(m); swaps.push([m, name, group]); return m; };
  const chassis = add(body, 'kart', 'body');
  sw.position.set(0, 0.6, -0.1); sw.rotation.x = -0.86; add(sw, 'kart', 'sw'); body.add(sw);
  const wheels = WHEELS.map(([x, y, z], i) => { const h = new THREE.Group(), w = new THREE.Group(); h.position.set(x, y, z); w.position.y = i > 1 ? -0.05 : -0.055; h.add(w); add(w, 'kart', i > 1 ? 'wr' : 'wf', x < 0 ? -1 : 1); body.add(h); return { h, w }; });
  const D = makeDriver(d, mat, lod, swaps), seats = [sw, D.dr]; body.add(D.dr);
  const globe = new THREE.Mesh(...GLOBE); globe.position.y = 0.6; globe.visible = false; g.add(globe);
  const ice = new THREE.Mesh(...ICE); ice.position.y = 0.55; ice.scale.set(1, 0.85, 1.25); ice.visible = false; g.add(ice);
  // Near rivals borrow the fine meshes; the switch follows the camera that drew the kart last.
  let cur = lod ? 1 : 0; const near = lod ? 5.5 : 16, p = new THREE.Vector3();
  const setLod = (l) => { if (l === cur) return; cur = l; for (const [m, n, k] of swaps) m.geometry = geoOf(n, k, l); };
  chassis.onBeforeRender = (r, sc, cam) => { if (cam.isPerspectiveCamera) queueMicrotask(() => setLod(p.setFromMatrixPosition(g.matrixWorld).distanceTo(cam.position) > near + (cur ? 0 : 1.5) ? 1 : 0)); };
  const m = { g, body, wheels, sw, globe, ice, roll: 0, pitch: 0, D, setLod, car: false };
  // Kart or racing car: other shapes and wheel places, the same driver and paint.
  m.race = (on) => {
    if (on === m.car) return; m.car = on; for (const q of swaps) if (KART.includes(q[2])) { q[1] = on ? 'racer' : 'kart'; q[0].geometry = geoOf(q[1], q[2], cur); } mat.userData.u.uDirt.value = on ? 0 : 0.75; for (const q of seats) q.position.y += on ? RACER.sit : -RACER.sit;
    wheels.forEach(({ h, w }, i) => { const [x, y, z] = (on ? RACER.wheels : WHEELS)[i]; h.position.x = x; h.position.z = z; w.position.y = on ? y - (i > 1 ? 0.29 : 0.27) : i > 1 ? -0.05 : -0.055; });
  };
  return m;
}
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), vec = (a) => new THREE.Vector3(...a);
// A driver is one skinned mesh. The arms are solved from the steering wheel, so the hands always stay on the rim.
function makeDriver(d, mat, lod, swaps) {
  const name = 'd_' + (lib['d_' + d.name] ? d.name : 'Jonna'), rest = lib[name].rest, dr = new THREE.Group(); dr.position.set(0, 0.255, 0.28);
  const S0 = [-1, 1].map((s) => V1.set(rest.sh[0] * s, rest.sh[1], rest.sh[2]).clone()), E0 = rest.el.map(vec), W0 = rest.wr.map(vec), G0 = rest.grip.map(vec), H0 = vec(rest.head), at = [[0, 0, 0], [0, 0, 0], H0, S0[0], S0[1], E0[0], E0[1], W0[0], W0[1], [0, 0.5, 0.13]];
  const B = at.map((p) => { const b = new THREE.Bone(); Array.isArray(p) ? b.position.set(...p) : b.position.copy(p); return b; }); dr.add(B[0], B[1]); for (let i = 2; i < 10; i++) B[1].add(B[i]);
  const dm = driverMaterial(mat), mesh = new THREE.SkinnedMesh(geoOf(name, 'd', lod ? 1 : 0), dm); mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.35, -0.2), 1.1); swaps.push([mesh, name, 'd']); dr.position.set(0, 0, 0); dr.add(mesh); dr.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(B)); dr.position.set(0, 0.255, 0.28);
  const uaD = S0.map((s, i) => E0[i].clone().sub(s).normalize()), faD = E0.map((e, i) => W0[i].clone().sub(e).normalize()), hub = new THREE.Vector3(0, 0.345, -0.38), axis = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), -0.86);
  const D = { dr, cheer: 0,
    // o: steer angle of the wheel, lean, yaw and pitch of the head, cheer 0..1, wind 0..1, t seconds
    pose({ steer = 0, lean = 0, yaw = 0, nod = 0, cheer = 0, wave = 0, wind = 0, t = 0, brace = 0, reach = 0 } = {}) {
      const T = B[1]; T.rotation.set(-0.05 * brace, clamp(yaw * 0.32, -0.45, 0.45), lean, 'YXZ'); T.updateMatrix(); const inv = MI.copy(T.matrix).invert();
      B[2].rotation.set(nod, clamp(yaw * 0.72, -1.15, 1.15), -lean * 0.7, 'YXZ'); B[9].rotation.set(wind * (0.75 + 0.22 * Math.sin(t * 13)) , Math.sin(t * 7.3) * 0.25 * wind, Math.sin(t * 9.1) * 0.18 * wind);
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1, c = Math.max(cheer * (i ? 1 : 0.86), i ? wave : 0); Q1.setFromAxisAngle(axis, steer); const g = V1.copy(G0[i]).sub(hub).applyQuaternion(Q1).add(hub), w = V2.copy(W0[i]).sub(G0[i]).applyQuaternion(Q1).add(g); w.applyMatrix4(inv); // wrist on the wheel
        if (c > 0.001) { V3.set(s * (0.30 + 0.03 * Math.sin(t * 12 + i)), 0.80 + 0.035 * Math.sin(t * 12 + i * 2), -0.06); w.lerp(V3, c); Q2.setFromEuler(EH.set(-1.9, 0, s * 0.25)); Q1.slerp(Q2, c); }
        if (reach * s > 0.01) { w.lerp(V3.set(s * 0.68, 0.5, -0.12), Math.abs(reach)); Q1.slerp(Q2.setFromEuler(EH.set(-1.2, 0, -s * 1.3)), Math.abs(reach)); } // a hand held out to the people
        const a = S0[i], dv = V3.copy(w).sub(a); let L = dv.length(); dv.divideScalar(L); const m = rest.ua + rest.fa - 0.003; if (L > m) { L = m; w.copy(a).addScaledVector(dv, L); } const k = (rest.ua * rest.ua - rest.fa * rest.fa + L * L) / (2 * L), h = Math.sqrt(Math.max(rest.ua * rest.ua - k * k, 0)); const p = V4.set(s * (0.75 + c), -1 + c * 0.6, 0.15 + c * 0.4); p.addScaledVector(dv, -p.dot(dv)).normalize(); const e = p.multiplyScalar(h).addScaledVector(dv, k).add(a);
        const U1 = B[3 + i], F1 = B[5 + i], H1 = B[7 + i]; U1.quaternion.setFromUnitVectors(uaD[i], V1.copy(e).sub(a).normalize()); F1.position.copy(e); F1.quaternion.setFromUnitVectors(faD[i], V1.copy(w).sub(e).normalize()); H1.position.copy(w); H1.quaternion.copy(Q1);
      }
    } };
  D.pose(); return D;
}
const MI = new THREE.Matrix4(), EH = new THREE.Euler();
function driverMaterial(mat) { const m = propMaterial({ skin: tex.heads, snow: mat.userData.u.uSnowT }); m.userData.u.uTint = mat.userData.u.uTint; return m; }

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), MX = new THREE.Matrix4();
// Copies the simulation onto the model: place, lean, spins and wheels, then the body language of the driver.
export function poseKart(m, k, track, dt, t) {
  const f = track.at(k.s, m.f || (m.f = {})); const c = Math.cos(k.phi), s = Math.sin(k.phi); X.set(...f.r); Y.set(...f.u); Z.set(-f.t[0], -f.t[1], -f.t[2]);
  MX.makeBasis(X.clone().multiplyScalar(c).addScaledVector(Z, s), Y, Z.clone().multiplyScalar(c).addScaledVector(X, -s)); m.g.quaternion.setFromRotationMatrix(MX); const h = (f.fl & 2) ? k.h : 0; m.g.position.set(f.p[0] + f.r[0] * k.x + f.u[0] * h, (f.fl & 2) ? f.p[1] + f.r[1] * k.x + f.u[1] * h : k.y, f.p[2] + f.r[2] * k.x + f.u[2] * h);
  const v = Math.max(0, k.v); let turn = -k.slip, roll = clamp(k.yawV * v * 0.0052, -0.16, 0.16) + (k.drift ? k.drift * 0.05 : 0), pitch = 0; const slope = k.air && !k.hop ? clamp((k.vy / Math.max(12, v)) - f.sl, -0.5, 0.5) * 0.55 : !k.air && k.vyG ? clamp(k.vyG / Math.max(10, v) - f.sl, -0.1, 0.5) : 0; pitch += slope + (k.boost > 0 ? 0.075 : 0);
  if (k.spin > 0) turn += (k.spinDir || 1) * (1 - Math.pow(1 - (1.05 - k.spin) / 1.05, 2)) * TAU * 1.5; const e = k.trick > 0 ? k.trickT * (1.5 - 0.5 * k.trickT * k.trickT) : 0; let spun = 0; /* quick into it, calm out of it */ if (k.trick > 0) { if (k.trickDir && k.trickSpin) { turn -= k.trickDir * e * TAU; roll += Math.sin(e * Math.PI) * 0.4 * k.trickDir; } else if (k.trickDir) spun = k.trickDir * e * TAU; else pitch += e * TAU; }
  if (k.wob > 0) { roll += Math.sin(k.wob * 26) * k.wob * 0.5; turn += Math.sin(k.wob * 21) * k.wob * 0.35; }
  if (k.santa > 0) { m.g.position.y += 1.1 + Math.sin(t * 3) * 0.2; pitch += 0.08; }
  m.roll = damp(m.roll, roll, 9, dt); m.pitch = k.trick > 0 ? pitch : damp(m.pitch % TAU, pitch, 9, dt); const sq = k.squash > 0 ? Math.sin((k.squash / 0.35) * Math.PI) * 0.13 : 0, rough = !k.air && v > 3 ? Math.sin(t * 61 + k.id * 9) * 0.006 * (k.off ? 5 : 1) : 0; m.body.rotation.set(m.pitch, turn, -m.roll - spun, 'YXZ'); m.body.position.y = rough + (spun ? 0.55 * (1 - Math.cos(spun)) : k.trick > 0 && !k.trickDir ? 0.4 * Math.sin(e * Math.PI) : 0); m.body.position.x = spun ? -0.5 * Math.sin(spun) : 0; m.body.scale.set(1 + sq * 0.7, 1 - sq, 1 + sq * 0.5);
  const stv = clamp(k.steer * 0.42 - (k.drift ? k.drift * 0.5 : 0), -0.6, 0.6); m.wheels.forEach((w, i) => { if (i < 2) w.h.rotation.y = -stv; w.w.rotation.x -= (v / 0.29) * dt * (k.boost > 0 && i > 1 ? 1.4 : 1); w.h.position.y = (i < 2 ? 0.27 : 0.29) + (k.air ? -0.07 : Math.sin(t * 47 + i * 2.1) * 0.009 * Math.min(1, v / 20)); });
  m.globe.visible = !!k.shield; m.ice.visible = k.ice > 0; if (k.shield) m.globe.rotation.y = t;
  const D = m.D, want = k.trick > 0 || k.done ? 1 : 0; D.cheer = damp(D.cheer, want, want ? 9 : 6, dt); const st = (D.st = damp(D.st || 0, k.steer, 14, dt)); m.sw.rotation.z = -st * 1.05;
  const yaw = -clamp(k.steer * 0.5 + (f.k || 0) * 16, -0.75, 0.75) + (m.glance || 0); D.yaw = damp(D.yaw || 0, yaw, 7, dt);
  D.reach = damp(D.reach || 0, k.reach > 0 ? k.side : 0, 14, dt); D.pose({ reach: D.reach, steer: -st * 1.05, lean: -clamp(k.yawV * v * 0.0055, -0.24, 0.24), yaw: D.yaw, nod: (k.air && !k.hop ? -0.2 : 0) + Math.sin(t * 31 + k.id) * 0.006 * Math.min(1, v / 20), cheer: D.cheer, wave: (D.wave = damp(D.wave || 0, k.wave > 0 ? 1 : 0, 11, dt)), wind: clamp(v / 32), t: t + k.id, brace: k.boost > 0 ? 1 : 0 });
}

// ---- Street props ------------------------------------------------------------------
let _sh; const shared = () => _sh || (_sh = propMaterial({ skin: tex.cards, two: true }));
// Shadows of leaf and twig cards follow the picture, not the rectangle.
let _dm; const depthMat = () => {
  if (_dm) return _dm; _dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); _dm.onBeforeCompile = (s) => {
    s.uniforms.uSkin = { value: tex.cards }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat; varying vec3 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vK=vec3(uv,step(223.5,aMat.z));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK; uniform sampler2D uSkin;').replace('#include <map_fragment>', 'if(vK.z>.5&&texture2D(uSkin,vK.xy+.5).a<.4) discard;');
  }; return _dm;
};
const VARIANTS = { linden: 3, fir: 3, stall: 3, car: 3 }, FAR = { car: [14, 45, 200], linden: [26, 70, 260], fir: [22, 60, 240], stall: [24, 65, 240], default: [16, 45, 140] };
const pick = (name, mx) => { if (lib[name] || !VARIANTS[name]) return name; const e = mx.elements, h = Math.abs(Math.sin(e[12] * 12.9 + e[14] * 78.2) * 43758.5); return name + Math.floor((h % 1) * VARIANTS[name]); };
// Paint when the caller names none: parked cars vary by place, presents are red.
const PAINTS = [0x7d1a1c, 0x1f3a5c, 0x9aa0a6, 0x202428, 0xd8dadc, 0x2c4a3a, 0x5a6068, 0x3a2a24], paint = (name, mx, o) => { if (o.color !== undefined) return o.color; if (name === 'box') return 0xc01c18; if (!/^(car\d|bicycle)$/.test(name)) return undefined; const e = mx.elements, h = Math.abs(Math.sin(e[12] * 7.1 + e[14] * 3.7) * 1373.1) % 1; return PAINTS[Math.floor(h * PAINTS.length)]; };
const LC = new THREE.Color(), LV = new THREE.Vector3();

// Everything static beside the road. add() collects, build() makes the instanced meshes, lod(p) sorts them by distance.
export class Props {
  constructor() { this.items = {}; }
  // opts: color (paint of cars and bicycles), snow (default true), lights (default true)
  add(name, matrix, opts = {}) { const n = pick(name, matrix); if (!lib[n]) throw new Error(`no prop ${name}`); (this.items[n] || (this.items[n] = [])).push({ m: matrix.clone(), p: new THREE.Vector3().setFromMatrixPosition(matrix), o: { ...opts, color: paint(n, matrix, opts) } }); }
  build(group) {
    this.sets = []; this.lamps = []; /* the stronger lights, for whoever lights the ground */ const mat = shared(), P = [], C = [], A = [];
    for (const n in this.items) {
      const L = lib[n], list = this.items[n], far = FAR[n.replace(/\d$/, '')] || FAR.default, set = { list, far, mesh: [] };
      for (const g in L.groups) L.groups[g].forEach((geo, l) => {
        const c = g === 'snow' ? list.filter((i) => i.o.snow !== false).length : list.length; if (!c || !geo.index.count) return; const me = new THREE.InstancedMesh(geo, mat, c); me.name = `${n}.${g}.${l}`; me.userData.all = true; me.castShadow = l < 2; me.receiveShadow = true; me.count = 0; if (g !== 'snow') me.customDepthMaterial = depthMat(); if (g === 'body' && list.some((i) => i.o.color !== undefined)) { me.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3).fill(1), 3); }
        group.add(me); set.mesh.push({ me, g, l });
      });
      set.max = Math.max(...Object.values(L.groups).map((x) => x.length)) - 1; this.sets.push(set); for (const i of list) { i.r = 0; for (const g in L.groups) { const b = L.groups[g][0]; if (!b.boundingSphere) b.computeBoundingSphere(); i.r = Math.max(i.r, (b.boundingSphere.center.length() + b.boundingSphere.radius) * i.m.getMaxScaleOnAxis()); } }
      for (const i of list) if (i.o.lights !== false) for (const q of L.lights || []) { LV.set(q[0], q[1], q[2]).applyMatrix4(i.m); P.push(LV.x, LV.y, LV.z); LC.setRGB(q[4], q[5], q[6], THREE.SRGBColorSpace); C.push(LC.r * q[7], LC.g * q[7], LC.b * q[7]); A.push(q[3], q[3] < 0.4 ? Math.random() : -1); if (q[3] >= 0.5 && q[7] > 0) this.lamps.push({ p: LV.clone(), color: LC.clone(), size: q[3] }); }
    }
    if (P.length) group.add(points(P, C, A)); this.lod(new THREE.Vector3());
  }
  // Call every frame; it only works when the viewer has moved 3 m. dir (optional, unit) drops what lies far behind.
  lod(p, cam) {
    if (cam) { cam.getWorldDirection(LV); if (this.view?.same(cam, LV)) return; this.view = cone(cam, 3); } else if (this.last && this.last.distanceToSquared(p) < 9) return; this.last = (this.last || new THREE.Vector3()).copy(p); const k = [0.6, 1, 1.15][Q.level ?? 1];
    for (const s of this.sets) {
      const close = [0, 0, 0, 0]; for (const q of s.mesh) q.me.count = 0;
      for (const hid of cam ? [false, true] : [false]) { if (hid) for (const q of s.mesh) q.n = q.me.count; for (const i of s.list) { // first those in view, then those that only throw a shadow into it
        const d = i.p.distanceTo(p); if (d > s.far[2] * k) continue; if (cam && this.view.holds(i.p.x, i.p.y, i.p.z, i.r) === hid) continue; const l = Math.min(s.max, d < s.far[0] * k ? 0 : d < s.far[1] * k ? 1 : 2); if (hid && (l > 1 || !casts(i.p.x, i.p.y, i.p.z, i.r))) continue; if (d < 110) close[l] = 1;
        for (const q of s.mesh) { if (q.l !== l || (q.g === 'snow' && i.o.snow === false)) continue; const n = q.me.count++; q.me.setMatrixAt(n, i.m); if (q.me.instanceColor) q.me.setColorAt(n, LC.set(i.o.color ?? 0xffffff)); }
      } }
      for (const q of s.mesh) { const n = q.me.count; q.me.visible = n > 0; q.me.castShadow = q.l < 2 && !!close[q.l]; if (!n) continue; send(q.me.instanceMatrix, n); if (q.me.instanceColor) send(q.me.instanceColor, n); q.me.userData.sc = n; if (cam) q.me.count = q.n; }
    }
  }
}
// One movable thing as a Group; its parts are children and also properties (body, snow, wingL ...).
export function model(name, { lod = 0, snow = true, lights = true } = {}) {
  const n = lib[name] ? name : name + '0', g = new THREE.Group(), L = lib[n]; if (!L) throw new Error(`no model ${name}`); const mt = name === 'box' ? propMaterial({ tint: [0xc01c18, 0xffffff, 0xffffff], skin: tex.cards, two: true }) : shared();
  for (const k in L.groups) { if (k === 'snow' && !snow) continue; const m = new THREE.Mesh(geoOf(n, k, lod), mt), pv = (L.pivot || {})[k]; m.name = k; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depthMat(); if (pv) m.position.set(...pv);
    const at = (L.at || {})[k]; if (!at) { g.add(m); g[k] = m; continue; } g[k] = at.map((p) => { const c = m.clone(); c.customDepthMaterial = m.customDepthMaterial; c.position.set(...p); g.add(c); return c; }); } // one mesh, several places
  if (g.wingL) g.wings = [g.wingL, g.wingR];
  if (L.santa) { const def = { name: 'Ole', body: 0xa81c18, trim: 0xffffff, coat: 0xa81814 }, D = makeDriver(def, propMaterial({ tint: [def.body, def.trim, def.coat], snow: { value: 0 } }), lod, []); D.dr.traverse((o) => { if (o.isSkinnedMesh) o.geometry = whole(o.geometry); }); D.dr.position.set(...L.santa); D.dr.scale.setScalar(1.25); g.add(D.dr); D.pose({ cheer: 0.15, yaw: 0.25 }); }
  if (lights && L.lights && L.lights.length) { const P = [], C = [], A = []; for (const q of L.lights) { P.push(q[0], q[1], q[2]); LC.setRGB(q[4], q[5], q[6], THREE.SRGBColorSpace); C.push(LC.r * q[7], LC.g * q[7], LC.b * q[7]); A.push(q[3], q[3] < 0.4 ? Math.random() : -1); } g.add(points(P, C, A)); }
  return g;
}

let _p; export function loadModels(base = 'assets/props/') {
  return _p || (_p = (async () => { const [det, hd, cd] = await Promise.all([image(base + 'detail.webp'), image(base + 'heads.webp'), image(base + 'cards.webp'), ...['kart.bin', 'drivers.bin', 'street.bin'].map((f) => loadPack(base + f))]); lib.racer = racer(); festiveShapes().forEach(sortFestive); tex.detail = detailArray(det, Q.big ? 512 : 256); det.close();
    const pic = (im) => { const h = once(new THREE.Texture(im)); h.flipY = false; h.anisotropy = 4; h.generateMipmaps = true; h.minFilter = THREE.LinearMipmapLinearFilter; h.needsUpdate = true; return h; }; if (Q.phone && !Q.tiny) { const s = await createImageBitmap(hd, { premultiplyAlpha: 'none', resizeWidth: hd.width / 2, resizeHeight: hd.height / 2, resizeQuality: 'high' }); hd.close(); tex.heads = pic(s); } else tex.heads = pic(hd); tex.cards = pic(cd);
  })());
}
