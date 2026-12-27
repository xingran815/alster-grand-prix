// Sky, weather, reflections and the final picture: bloom, tone mapping, speed blur, grading.
import * as THREE from '../vendor/three.module.min.js';
import { lean, leanShadowPass, mirrorPass } from './lean.js';
import { M, U, Q, FRONTS, freed } from './gfx.js';
import { skyline } from './textures.js';
import { clamp, lerp } from './util.js';
import { C as CITY } from './cities.js';
import { L, HDR, AO_FS } from './light.js';
import { setWindows } from './buildings.js';
import { S as PROP } from './models.js';
import { focusUniforms, FOCUS_FS, BLUR_FS, aim } from './focus.js';

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
const COLS = ['top', 'mid', 'hor', 'fog', 'sunC', 'hs', 'hg'], NUMS = ['dens', 'sunI', 'hemi', 'exp', 'cloud', 'stars', 'snow', 'rain', 'wind', 'win', 'bloom', 'heat', 'storm', 'stage', 'night'];
const parse = (e) => { const o = { sun: e.sun }; for (const c of COLS) o[c] = new THREE.Color(e[c]); for (const n of NUMS) o[n] = e[n] || 0; return o; };
const P = {}; // the lights of the city, by name

const SKY_FS = `uniform vec3 uTop,uMid,uHor,uSunC,uSun,uFog; uniform float uCloud,uStars,uTime,uFlash,uSunI; uniform sampler2D uNoise,uLine; uniform float uLineA; varying vec3 vD;
  float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5453); }
  void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uHor,uMid,smoothstep(0.,.22,y)); c=mix(c,uTop,smoothstep(.12,.75,y)); float sd=max(dot(d,uSun),0.);
    c+=uSunC*(pow(sd,6.)*.10+pow(sd,60.)*.35+mix(smoothstep(.9991,.9994,sd)*1.6,smoothstep(.9994,.99975,sd)*9.,smoothstep(1.2,1.8,uSunI)))*min(uSunI,2.4)*.5*(1.-uCloud*.75);
    if(uStars>0.){ vec3 q=floor(d*210.); float s=h(q); vec3 f=fract(d*210.)-.5; c+=vec3(.8,.9,1.)*smoothstep(.9965,1.,s)*smoothstep(.32,.0,length(f))*uStars*2.4*smoothstep(.04,.3,y)*(.6+.4*sin(uTime*2.+s*900.)); }
    if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*.09+uTime*.0011; float n=texture2D(uNoise,p).r*.55+texture2D(uNoise,p*2.3+.2).r*.3+texture2D(uNoise,p*5.1).g*.15; float k=smoothstep(.62-uCloud*.36,.86-uCloud*.18,n)*smoothstep(.015,.16,d.y); float l=texture2D(uNoise,p+uSun.xz*.012).r; vec3 cc=mix(uMid*.55+uFog*.35,uHor*.75+uSunC*.4*min(uSunI,2.)*.5,smoothstep(.35,.75,l*.6+sd*.55)); c=mix(c,cc,k*.86); c+=uFlash*vec3(.7,.8,1.)*(.25+k*1.6); }
    if(uLineA>0.&&d.y>-.02&&d.y<.13){ float u=atan(d.x,d.z)/6.2832+.5; vec4 t=texture2D(uLine,vec2(u*2.,clamp((d.y+.012)/.115,.01,.985))); vec3 sc=mix(uFog,uMid*.30,.42); sc+=vec3(1.,.72,.38)*step(.5,t.r)*.9*(1.-min(uSunI,3.)/3.2); c=mix(c,sc,t.a*uLineA); }
    c=mix(c,uFog,smoothstep(.05,-.03,d.y)); gl_FragColor=vec4(c,1.); }`;

// Four looks into the shadow map instead of seventeen, blended by where the point lies between them.
const leanShadows = () => { const C = THREE.ShaderChunk, from = 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );'; C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(from, `vec2 px = 1. / shadowMapSize, f = fract( shadowCoord.xy * shadowMapSize + .5 ), q = ( floor( shadowCoord.xy * shadowMapSize + .5 ) - .5 ) * px; float z = shadowCoord.z;
  shadow = mix( mix( texture2DCompare( shadowMap, q, z ), texture2DCompare( shadowMap, q + vec2( px.x, 0. ), z ), f.x ), mix( texture2DCompare( shadowMap, q + vec2( 0., px.y ), z ), texture2DCompare( shadowMap, q + px, z ), f.x ), f.y );`); };

export class Picture {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = Q.phone ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap; if (Q.phone) leanShadows(); r.info.autoReset = false;
    const gl = r.getContext(); this.held = ['VertexArray', 'Framebuffer', 'Program', 'Texture', 'Buffer', 'Renderbuffer'].map((kind) => { const all = new Set(), make = gl['create' + kind], drop = gl['delete' + kind]; gl['create' + kind] = () => { const o = make.call(gl); all.add(o); return o; }; gl['delete' + kind] = (o) => { all.delete(o); drop.call(gl, o); }; return [kind, all]; });
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(66, 1, 0.12, 2600); this.scene.fog = new THREE.FogExp2(0x8899aa, 0.004);
    this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; this.sun.shadow.bias = Q.phone ? -0.0014 : -0.0006; this.sun.shadow.normalBias = Q.phone ? 0.6 : 0.35; this.scene.add(this.sun, this.sun.target); leanShadowPass(r, this.sun); this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); this.scene.add(this.hemi); this.spot = new THREE.SpotLight(0xffe6c0, 0, 70, 0.5, 0.85, 1.25); this.scene.add(this.spot, this.spot.target); this.fill = new THREE.PointLight(0xffdcb8, 0, 16, 1.6); this.scene.add(this.fill);
    for (const k in CITY.ENV) P[k] = parse(CITY.ENV[k]); this.env = parse(Object.values(CITY.ENV)[0]); this.flash = 0; this.fx = { speed: 0, slow: 0, zoom: 0, drops: 0 }; this.sunDir = new THREE.Vector3(0, 1, 0); this.scale = 1;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dispatchEvent(new Event('karting-lost')); }); // the ground pictures are gone from memory by now, so only a reload helps
  }
  init() {
    const su = this.su = { uTop: { value: null }, uMid: { value: null }, uHor: { value: null }, uFog: { value: null }, uSunC: { value: null }, uSun: { value: this.sunDir }, uCloud: { value: 0 }, uStars: { value: 0 }, uTime: U.time, uFlash: { value: 0 }, uSunI: { value: 1 }, uNoise: U.noise, uLine: { value: skyline(CITY.skyline) }, uLineA: { value: 1 } };
    const sm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: su, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: SKY_FS });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), sm); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.pm = new THREE.PMREMGenerator(this.r); if (Q.phone) { const size = this.pm._setSize; this.pm._setSize = function () { size.call(this, 128); }; const make = this.pm._allocateTargets; this.pm._allocateTargets = function () { return Object.defineProperty(make.call(this), 'depthBuffer', { get: () => false, set() {} }); }; /* a sky needs none */ } this.skyScene = new THREE.Scene(); const s2 = this.sky.clone(); s2.material = sm.clone(); s2.material.uniforms = { ...su, uLineA: { value: 0 } }; this.skyScene.add(s2); this.envs = {};
    this.around = new THREE.Mesh(new THREE.SphereGeometry(8, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: null }, k: { value: new THREE.Color() } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D t; uniform vec3 k; varying vec3 vD; void main(){ vec3 d=normalize(vD); vec2 u=vec2(atan(d.z,d.x)/6.28318+.5,asin(d.y)/3.14159+.5); vec3 c=min(texture2D(t,u).rgb,vec3(30.)); float a=max(smoothstep(.34,.10,d.y),smoothstep(.4,1.5,dot(c,vec3(.33)))); gl_FragColor=vec4(c*k,a); }' })); this.skyScene.add(this.around);
    this.weather(); this.post(); this.quality(Q.level ?? 2);
  }
  quality(q) {
    this.q = q; Q.level = q; const S = this.sun.shadow; S.mapSize.setScalar(q && !Q.phone ? 2048 : 1024); this.reach = Q.phone ? 42 : 62; if (S.map) { S.map.dispose(); S.map = null; } S.autoUpdate = q > 0; if (!q) S.matrix.set(0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 1); /* everything lies outside the map: no shadows, and the shaders stay as they are */ Q.mirror = q > 0; this.dprMax = Q.phone ? [1.6, 2, 2][q] : [1, 1.5, 2][q]; this.resize();
  }
  resize(w = innerWidth, h = innerHeight) {
    this.w = w; this.h = h; const d = Math.min(window.devicePixelRatio || 1, this.dprMax) * this.scale; this.r.setPixelRatio(d); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * d)), H = Math.max(2, Math.floor(h * d)); this.W = W; this.H = H; U.px.value = H * 0.72; this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const mk = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }), lean = Q.phone && this.r.getContext().getExtension('EXT_color_buffer_float') ? { format: 'RGB', internalFormat: 'R11F_G11F_B10F' } : {}; /* half the data where nobody reads the alpha */ for (const t of [this.rt, this.mrt, ...(this.bl || []), ...(this.bu || []), this.fo, this.fb]) t && t.dispose(); this.fo = this.fb = null;
    this.rt = mk(W, H, { depthBuffer: true, samples: Q.phone ? 2 : [0, 2, 4][this.q] /* phones smooth edges for next to nothing, and the shaders stay the same in both qualities */, ...lean }); if (this.ao) this.ao.dispose(); this.ao = null; if (this.q) { this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.ao = mk(W / 2, H / 2, { type: THREE.UnsignedByteType }); this.fo = mk(W / 2, H / 2); this.fb = mk(W / 2, H / 2); } this.mrt = mk(W * 0.42, H * 0.42, { depthBuffer: true, samples: this.rt.samples, ...lean }); if (this.q) this.mrt.depthTexture = new THREE.DepthTexture(this.mrt.width, this.mrt.height, THREE.UnsignedIntType); /* the same kind of target as the picture: iOS keeps a copy of every shader for each kind */ U.mirror.value = this.mrt.texture; this.bl = []; this.bu = []; const n = this.q ? 6 : 5; for (let i = 0; i < n; i++) this.bl.push(mk(W >> (i + 1), H >> (i + 1), lean)); for (let i = 0; i < n - 1; i++) this.bu.push(mk(W >> (i + 1), H >> (i + 1), lean));
  }
  setEnv(name, k, heading) { this.blend(name, name, 0, heading); }
  // Light and weather between two months, w = 0..1. ha, hb: heading of the road, which the sun is placed by.
  // Two suns far apart do not wander: one goes behind the clouds, the other comes out.
  blend(a, b, w, ha, hb = ha) {
    const now = a + b + ha + w + (this.env.clear ?? 1).toFixed(3); if (this.key === now) return; this.key = now; this.mix(this.env, a, b, w, ha, hb, this.sunDir); this.apply();
    const n = Q.phone ? 2 : [2, 4, 6][this.q ?? 2], k = Math.round(w * n), key = k ? k === n ? b : `${a}>${b}${k}` : a; if (key === this.envName) return; this.envName = key; if (Q.phone) { this.scene.environment = (this.envs[key] ||= this.bake(a, b, k / n, ha, k ? hb : ha)).texture; return; } /* small ones, all made before the start */ const old = this.half; this.half = null;
    if (k % n) this.half = this.bake(a, b, k / n, ha, hb); const pure = k ? b : a; this.scene.environment = (this.half || this.envs[pure] || (this.envs[pure] = this.bake(pure, pure, 0, k ? hb : ha))).texture; if (old) old.dispose();
  }
  mix(e, a, b, w, ha, hb, dir) {
    const A = P[a], B = P[b], to = (o, h, v) => { const q = h - (o.sun[0] * Math.PI) / 180, l = (o.sun[1] * Math.PI) / 180; return v.set(Math.sin(q) * Math.cos(l), Math.sin(l), Math.cos(q) * Math.cos(l)); };
    for (const c of COLS) e[c].copy(A[c]).lerp(B[c], w); for (const n of NUMS) e[n] = lerp(A[n], B[n], w); to(A, ha, V1); to(B, hb, V2); const far = Math.min(1, (1 - V1.dot(V2)) * 2), dip = far * (1 - (2 * w - 1) ** 2); e.sunI *= 1 - dip; e.hemi *= 1 + dip * 0.25;
    if (far < 1) dir.copy(V1).lerp(V2, w).normalize(); else dir.copy(w < 0.5 ? V1 : V2);
  }
  // Reflections: the sky of the month above a photographed street, by night with its lamps.
  bake(a, b, w, ha, hb) {
    const keep = this.env, sun = this.sunDir.clone(), flash = this.flash, e = this.env = parse(Object.values(CITY.ENV)[0]), u = this.around.material.uniforms, C = new THREE.Color(); this.flash = 0; this.mix(e, a, b, w, ha, hb, this.sunDir); this.apply(); this.around.visible = e.stage < 0.5; const n = e.night > 0.5; u.t.value = n ? HDR.night : HDR.day;
    C.copy(e.hor).lerp(e.fog, 0.5); if (n) u.k.value.setRGB(0.3, 0.27, 0.26).add(C.multiplyScalar(0.25)); else u.k.value.copy(C).multiplyScalar(1.3); const rt = this.pm.fromScene(this.skyScene, 0, 0.1, 100); this.env = keep; this.flash = flash; this.sunDir.copy(sun); this.apply(); return rt;
  }
  apply() {
    const e = this.env, s = this.su; s.uTop.value = e.top; s.uMid.value = e.mid; s.uHor.value = e.hor; s.uFog.value = e.fog; s.uSunC.value = e.sunC; s.uCloud.value = e.cloud; s.uStars.value = e.stars; s.uSunI.value = e.sunI; s.uLineA.value = (1 - e.stage) * clamp(((e.clear ?? 1) - 0.5) * 2); /* no painted skyline behind the real one */ this.scene.fog.color.copy(e.fog); this.scene.fog.density = e.dens * (e.clear ?? 1); this.sun.color.copy(e.sunC); this.sun.intensity = e.sunI + this.flash * 5; this.hemi.color.copy(e.hs); this.hemi.groundColor.copy(e.hg); this.hemi.intensity = e.hemi * 1.35 + this.flash * 1.5; s.uFlash.value = this.flash;
    for (const k of FRONTS) M['f_' + k].emissiveIntensity = e.win; M.lights.uniforms.uFog.value = e.dens * (e.clear ?? 1); U.night.value = e.night; setWindows(e.win * 0.62); PROP.glow.value = 0.35 + e.night * 0.75; L.uLampK.value = e.night * 1.1 + 0.05;
  }
  weather() {
    const n = 5200, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('d', new THREE.InstancedBufferAttribute(a, 4));
    const mk = (rain) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uOff: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uAmt: { value: 0 }, uCol: { value: new THREE.Color(1, 1, 1) }, uCam: { value: new THREE.Vector3() }, uTime: U.time }, vertexShader: `attribute vec4 d; uniform vec3 uOff,uVel,uCam; uniform float uAmt,uTime; varying vec2 v; varying float vA; void main(){ v=position.xy; vec3 B=vec3(56.,30.,56.); vec3 p=mod(d.xyz*B+uOff+vec3(sin(uTime*.9+d.w*40.),0.,cos(uTime*.8+d.w*50.))*${rain ? '0.' : '.55'}-uCam,B)-B*.5; vec4 e=viewMatrix*vec4(p+uCam,1.); vec3 vv=(viewMatrix*vec4(uVel,0.)).xyz; vec3 st=vv*${rain ? '.028' : '.0085'}; vec2 ax=st.xy; float l=length(ax); vec2 dir=l>.0001?ax/l:vec2(0.,1.); vec2 nr=vec2(-dir.y,dir.x); float s=${rain ? '.007' : '(.016+.03*d.w*d.w)'}; e.xyz+=vec3(nr*position.x*s,0.)+vec3(dir*position.y*(s+l*.5),0.); vA=step(d.w,uAmt)*smoothstep(.6,2.2,-e.z)*smoothstep(28.,17.,-e.z); gl_Position=vA>0.?projectionMatrix*e:vec4(2.,2.,2.,1.); }`, fragmentShader: `uniform vec3 uCol; varying vec2 v; varying float vA; void main(){ float a=${rain ? 'max(0.,1.-abs(v.x))*max(0.,1.-abs(v.y))*.4' : 'smoothstep(1.,.15,length(v))*.85'}; gl_FragColor=vec4(uCol,a*vA); }` }); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 20; this.scene.add(q); return q; };
    this.snow = mk(false); this.rain = mk(true);
  }
  tick(dt, camVel, wind) {
    const e = this.env; for (const [m, fall, amt] of [[this.snow, -2.6 - e.wind * 2, e.snow], [this.rain, -21, e.rain]]) { m.visible = amt > 0.01; if (!m.visible) continue; const u = m.material.uniforms, w = wind * (fall < -10 ? 5 : 9); u.uOff.value.x += (w + e.wind * 3) * dt; u.uOff.value.y += fall * dt; u.uOff.value.z += e.wind * 2 * dt; for (const c of ['x', 'y', 'z']) u.uOff.value[c] %= 56 * 30; u.uVel.value.set(w, fall, 0).sub(camVel); u.uAmt.value = amt * [0.45, 0.8, 1][this.q]; u.uCam.value.copy(this.cam.position); u.uCol.value.copy(e.hs).multiplyScalar(0.55).add(new THREE.Color(0.4, 0.4, 0.42).multiplyScalar(e.hemi)); }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 3.2); this.apply(); }
  }
  // Draws everything of a group once, very small: shaders, shapes and pictures are then on the graphics card before the race needs them.
  // iOS prepares every shader for the kind of target it draws to, so the small one is of the same kind as the picture and its reflection.
  small() {
    if (!this.tiny) { const { type, format, internalFormat } = this.rt.texture; this.tiny = new THREE.WebGLRenderTarget(16, 16, { type, format, internalFormat, samples: this.rt.samples }); if (this.rt.depthTexture) this.tiny.depthTexture = new THREE.DepthTexture(16, 16, this.rt.depthTexture.type); }
    return this.tiny;
  }
  warm(...groups) {
    for (const g of groups) g.traverse((o) => { const q = o.isMesh && !o.isSkinnedMesh && o.geometry; if (!q) return; for (const a of [q.index, ...Object.values(q.attributes)]) if (a?.array?.byteLength > 6e4 && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage) a.onUpload(freed); }); // large shapes leave memory once they are on the graphics card
    const back = [], set = (o, k, v) => { if (o[k] !== v) { const w = o[k]; back.push(() => { o[k] = w; }); o[k] = v; } };
    for (const g of groups) g.traverse((o) => { if (o.isLight || !(o.isMesh || o.isPoints || o.isLine || o.isGroup || o.isLOD)) return; set(o, 'visible', true); set(o, 'frustumCulled', false); if (o.isLOD) set(o, 'autoUpdate', false); if (o.isInstancedMesh && !o.count) set(o, 'count', 1); if (o.geometry?.isInstancedBufferGeometry && !o.geometry.instanceCount) set(o.geometry, 'instanceCount', 1); });
    this.r.setRenderTarget(this.small()); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); for (const f of back.reverse()) f();
  }
  // Hands the shaders and painted pictures of a group to the graphics card without waiting for either.
  early(...groups) {
    this.r.setRenderTarget(this.small()); for (const g of groups) g.traverse((o) => { if (o.isMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); }); // while the shapes are still in memory
    for (const g of groups) { this.r.compile(g, this.cam, this.scene); g.traverse((o) => { for (const m of [o.material ?? []].flat()) for (const k of ['map', 'alphaMap', 'emissiveMap', 'normalMap', 'roughnessMap']) if (m[k]?.isTexture && m[k].image) this.r.initTexture(m[k]); }); }
    this.r.setRenderTarget(null);
  }
  // Gives back everything the graphics card holds. Vertex arrays and framebuffers first: they keep deleted buffers and pictures alive.
  free() { for (const [kind, all] of this.held) for (const o of all) this.r.getContext()['delete' + kind](o); this.r.setSize(1, 1, false); }
  shadowAt(p) { if (!this.q) { this.sun.target.position.copy(p); this.sun.position.copy(p).add(this.sunDir); this.sun.target.updateMatrixWorld(); return; } const S = this.sun.shadow, R = this.reach, c = S.camera; if (c.right !== R) { c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = 360; c.updateProjectionMatrix(); } const t = (2 * R) / S.mapSize.x; this.sun.target.position.set(Math.round(p.x / t) * t, Math.round(p.y / t) * t, Math.round(p.z / t) * t); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 170); this.sun.target.updateMatrixWorld(); }
  // The player's headlights, on in the dark months.
  headlight(m) { this.fill.position.copy(this.cam.position); this.fill.position.y += 1.2; this.fill.intensity = 16 * this.env.night; const g = m.g, n = this.env.night, f = V1.set(0, 0, -1).applyQuaternion(g.quaternion), u = V2.set(0, 1, 0).applyQuaternion(g.quaternion); this.spot.intensity = 260 * n; this.spot.position.copy(g.position).addScaledVector(f, -3.4).addScaledVector(u, 5.6); this.spot.target.position.copy(g.position).addScaledVector(f, 13).addScaledVector(u, 0.1); this.spot.target.updateMatrixWorld(); }
  mirror(y, hide, k) {
    U.hasMirror.value = 0; lean.y = null; if (y === null || y === undefined || !Q.mirror) return; const c = this.cam, m = this.mc || (this.mc = new THREE.PerspectiveCamera()); if (c.position.y < y + 0.05) return;
    m.fov = c.fov; m.aspect = c.aspect; m.near = c.near; m.far = c.far; m.updateProjectionMatrix(); const d = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion); d.y *= -1; up.y *= -1; m.position.copy(c.position); m.position.y = 2 * y - c.position.y; m.up.copy(up); m.lookAt(m.position.clone().add(d)); m.updateMatrixWorld(); m.matrixWorldInverse.copy(m.matrixWorld).invert();
    U.mirrorMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y - 0.02).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pr = m.projectionMatrix, e = pr.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; pr.elements = e; m.projectionMatrixInverse.copy(pr).invert();
    const v = hide.map((o) => o && o.visible); hide.forEach((o) => { if (o) o.visible = false; }); const sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false; this.r.setRenderTarget(this.mrt); this.r.clear(); U.mirror.value = M.dot; /* a pavement in the mirror must not read the picture being drawn */ mirrorPass(() => this.r.render(this.scene, m)); U.mirror.value = this.mrt.texture; lean.y = y; this.r.shadowMap.autoUpdate = sh; hide.forEach((o, i) => { if (o) o.visible = v[i]; }); U.hasMirror.value = k;
  }
  post() {
    this.qs = new THREE.Scene(); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qm.frustumCulled = false; this.qs.add(this.qm); const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
    this.mDown = mk(`uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 v; vec3 s(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.85,1.9,l); c/=1.+l*.06; } return c; } void main(){ gl_FragColor=vec4(s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mAo = mk(AO_FS, { d: { value: null }, pj: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, rad: { value: 1 } });
    this.mUp = mk('uniform sampler2D t,b; uniform vec2 px; varying vec2 v; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.)/16.; c+=texture2D(t,v+vec2(float(x),float(y))*px*1.2).rgb*w; } gl_FragColor=vec4(c*.92+texture2D(b,v).rgb,1.); }', { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.mOut = mk(`uniform sampler2D t,b,uNoise,fo; uniform float foK,ex,bk,sp,zm,tm,heat,slow,asp,drops,old,white; uniform vec3 tint; uniform sampler2D ao; uniform float aoK; uniform vec2 apx; varying vec2 v;
      vec3 aces(vec3 x){ mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(o*x,0.,1.); }
      void main(){ vec2 u=v, c=v-vec2(.5,.52); u-=c*zm*.45; float r=length(c*vec2(asp>1.?1.:asp,1.)); if(heat>0.){ float n=texture2D(uNoise,vec2(v.x*3.,v.y*5.-tm*.45)).g-.5; u.x+=n*.0045*heat*smoothstep(.68,.45,v.y)*smoothstep(.2,.42,v.y); }
        if(drops>.01) for(int i=0;i<2;i++){ vec2 q=vec2(v.x*asp,v.y+(1.-drops)*(i==0?.05:.16))*(i==0?6.:11.)+float(i)*3.7, id=floor(q); float h=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5), R=(.12+.26*fract(h*7.3))*smoothstep(0.,.35,drops-(h-.4)*.7); vec2 d=fract(q)-.5-(vec2(fract(h*31.),fract(h*57.))-.5)*.4; d.y*=.8; float l=length(d); if(h>.6&&l<R){ u-=d*(l/R)*.16*smoothstep(.12,.3,length(v-.5)); } } // water on the lens
        vec3 col=min(texture2D(t,u).rgb,vec3(64.)); if(sp+zm>.01){ vec3 a=col; float w=1.; float k=sp*smoothstep(.2,.8,r)*.055+zm*.12, j=zm*(fract(sin(dot(v,vec2(127.1,311.7)))*43758.5)-.5); for(int i=1;i<8;i++){ a+=min(texture2D(t,u-c*k*(float(i)+j)/3.5).rgb,vec3(64.)); w+=1.; } col=a/w; }
        if(foK>0.){ vec4 f=texture2D(fo,u); col=mix(col,f.rgb,smoothstep(.06,.4,f.a)*(1.-clamp(sp*smoothstep(.2,.8,r)+zm*2.,0.,1.))); col*=mix(1.05,.9,f.a); }
        if(aoK>0.){ vec2 c0=texture2D(ao,u).rg; float s=0.,w=0.; for(int x=0;x<AOT;x++) for(int y=0;y<AOT;y++){ vec2 q=texture2D(ao,u+(vec2(float(x),float(y))-float(AOT-1)*.5)*apx*(4./float(AOT))).rg; float k=exp(-abs(q.y-c0.y)*(900./(1.+c0.y*60.))); s+=q.x*k; w+=k; } float o=s/w; float lm=dot(col,vec3(.21,.72,.07)); col*=mix(1.,o,aoK*(1.-smoothstep(.7,2.2,lm))); }
        col+=texture2D(b,v).rgb*bk; col*=ex; col=mix(col,col*tint,.55); col=mix(vec3(dot(col,vec3(.21,.72,.07))),col,1.08+slow*.1); col+=slow*vec3(.0,.01,.03);
        col=aces(col*1.12); col=pow(col,vec3(1./2.2)); col*=1.-smoothstep(.45,1.05,r)*(.34+slow*.25); float g=fract(sin(dot(v*vec2(1871.,1013.)+fract(tm)*61.,vec2(12.9898,78.233)))*43758.5); col+=(g-.5)*.018;
        if(old>.01){ float l=dot(col,vec3(.3,.59,.11)), k=floor(tm*18.), sc=fract(sin(k*12.7)*4375.5); vec3 o=mix(vec3(.10,.07,.05),vec3(1.,.93,.76),smoothstep(-.05,1.02,l+(g-.5)*.16)); o=mix(o,o*mix(vec3(1.),col*1.5+.25,.5),.42); /* a hint of faded colour */ o*=.94+.06*fract(sin(k*7.1)*917.3); o+=smoothstep(.0016,.0,abs(v.x-sc))*.16*step(.55,fract(k*.37)); o*=1.-smoothstep(.34,.9,r)*.75; col=mix(col,o,old); } col+=white*white;
        gl_FragColor=vec4(col,1.); }`,
      { t: { value: null }, b: { value: null }, uNoise: U.noise, ex: { value: 1 }, bk: { value: 0.2 }, sp: { value: 0 }, zm: { value: 0 }, tm: U.time, heat: { value: 0 }, slow: { value: 0 }, asp: { value: 1 }, drops: { value: 0 }, old: { value: 0 }, white: { value: 0 }, fo: { value: null }, foK: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, ao: { value: null }, aoK: { value: 0 }, apx: { value: new THREE.Vector2() } });
    this.mFo = mk(FOCUS_FS, focusUniforms()); this.mFb = mk(BLUR_FS, { t: { value: null }, px: { value: new THREE.Vector2() }, size: { value: 1 } }); this.mFb.defines = { TAPS: Q.phone ? 14 : 22 }; this.mOut.defines = { AOT: Q.phone ? 3 : 4 };
  }
  // What stays sharp from here: the road ahead and the stars of these months. all: everything, for the title and the results.
  focus(T, s, secs, all) { const u = this.mFo.uniforms; u.all.value = all; if (this.fo) aim(u, T, s, secs, this.cam); }
  pass(m, rt) { this.qm.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  render(mirrorY = null, hide = [], k = 1) {
    const r = this.r; r.info.reset(); this.cam.updateMatrixWorld(); this.mirror(mirrorY, [...hide, this.snow, this.rain], k); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam);
    const n = this.bl.length; let src = this.rt; for (let i = 0; i < n; i++) { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pass(this.mDown, this.bl[i]); src = this.bl[i]; } for (let i = n - 2; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = src.texture; u.b.value = this.bl[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.bu[i]); src = this.bu[i]; }
    if (this.ao) { const a = this.mAo.uniforms, p = this.cam.projectionMatrix.elements, n = this.cam.near, f = this.cam.far; a.d.value = this.rt.depthTexture; a.pj.value.set(p[0], p[5], -(f + n) / (f - n), -2 * f * n / (f - n)); a.px.value.set(1 / this.W, 1 / this.H); this.pass(this.mAo, this.ao); }
    if (this.fo) { const u = this.mFo.uniforms, a = this.mAo.uniforms; u.t.value = this.rt.texture; u.d.value = this.rt.depthTexture; u.pj.value.copy(a.pj.value); u.px.value.set(1 / this.W, 1 / this.H); u.cm.value.copy(this.cam.matrixWorld); this.pass(this.mFo, this.fo); const b = this.mFb.uniforms; b.t.value = this.fo.texture; b.px.value.set(1 / this.fo.width, 1 / this.fo.height); b.size.value = this.H * 0.0062; this.pass(this.mFb, this.fb); }
    const u = this.mOut.uniforms, e = this.env; u.foK.value = this.fb ? 1 : 0; u.fo.value = this.fb && this.fb.texture; u.aoK.value = this.ao ? 0.85 : 0; u.ao.value = this.ao && this.ao.texture; if (this.ao) u.apx.value.set(1 / this.ao.width, 1 / this.ao.height); u.t.value = this.rt.texture; u.b.value = src.texture; u.ex.value = e.exp; u.bk.value = 0.17 * e.bloom; u.sp.value = this.fx.speed; u.zm.value = this.fx.zoom; u.heat.value = e.heat; u.slow.value = this.fx.slow; u.drops.value = this.fx.drops; u.old.value = this.fx.old || 0; u.white.value = this.fx.white || 0; u.asp.value = this.cam.aspect; this.pass(this.mOut, null);
  }
}
