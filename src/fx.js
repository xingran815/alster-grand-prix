// Particles, tyre tracks, pickups, projectiles and the moving things on the road.
import * as THREE from '../vendor/three.module.min.js';
import * as TX from './textures.js';
import { U } from './gfx.js';
import { model } from './models.js';
import { makeRunner } from './people.js';
import { TAU, clamp } from './util.js';

const V = new THREE.Vector3(), MX = new THREE.Matrix4(), C = new THREE.Color();

export class Particles {
  constructor(scene, n = 1400) {
    this.n = n; this.i = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = (name, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.a = at('a', 4); this.b = at('b', 4); this.c = at('c', 4); this.d = at('d', 4); for (let i = 0; i < n; i++) this.a.setW(i, -99);
    const mk = (add) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uT: { value: 0 }, puff: { value: Particles.puff || (Particles.puff = TX.puffSprite()) }, glow: { value: Particles.glow || (Particles.glow = TX.glowSprite()) }, uL: { value: new THREE.Color(1, 1, 1) } },
      // a: origin + birth, b: velocity + life, c: colour + kind, d: size start/end, gravity, drag
      vertexShader: `attribute vec4 a,b,c,d; uniform float uT; varying vec2 v; varying vec4 vC; varying float vK; void main(){ float t=uT-a.w,l=t/b.w; vK=c.w; bool on=l>=0.&&l<1.&&${add ? 'c.w>.5' : 'c.w<.5||c.w>2.5'}; if(!on){ gl_Position=vec4(2.,2.,2.,1.); return; } float dr=(1.-exp(-d.w*t))/max(d.w,.001); vec3 p=a.xyz+b.xyz*dr; p.y+=d.z*t*t*.5; float s=mix(d.x,d.y,l); vec4 e=viewMatrix*vec4(p,1.); vec2 q=position.xy; v=q*.5+.5;
        if(c.w>.5&&c.w<1.5){ vec3 vv=(viewMatrix*vec4(b.xyz*exp(-d.w*t)+vec3(0.,d.z*t,0.),0.)).xyz; float L=length(vv.xy); vec2 dd=L>.01?vv.xy/L:vec2(0.,1.); e.xy+=dd*q.y*(s+L*.018)+vec2(-dd.y,dd.x)*q.x*s; } else { float r=a.w*37.+t*(c.w>2.5?9.:1.2)*(fract(a.w*13.)>.5?1.:-1.); vec2 k=c.w>2.5?vec2(cos(t*11.+a.w*50.),1.):vec2(1.); q*=k; e.xy+=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r))*s; }
        vC=vec4(c.rgb,(c.w<.5?smoothstep(0.,.12,l)*pow(1.-l,1.3):c.w>2.5?1.-smoothstep(.8,1.,l):1.-l*l)*smoothstep(.3,1.4,-e.z)); gl_Position=projectionMatrix*e; }`,
      fragmentShader: `uniform sampler2D puff,glow; uniform vec3 uL; varying vec2 v; varying vec4 vC; varying float vK; void main(){ if(vK<.5){ float t=texture2D(puff,v).a; gl_FragColor=vec4(vC.rgb*uL*(.7+.45*v.y),t*vC.a*.28); } else if(vK>2.5){ gl_FragColor=vec4(vC.rgb*uL*1.2,vC.a); } else { float t=texture2D(glow,v).a; gl_FragColor=vec4(vC.rgb*t*vC.a*3.4,1.); } }` });
    this.m = [false, true].map((add) => { const me = new THREE.Mesh(g, mk(add)); me.frustumCulled = false; me.renderOrder = add ? 12 : 11; scene.add(me); return me; });
  }
  // kind 0 = lit puff, 1 = streaking spark, 2 = soft glow, 3 = confetti
  add(p, v, life, col, kind, s0, s1, g = 0, drag = 1) { const i = this.i; this.i = (i + 1) % this.n; this.a.setXYZW(i, p.x, p.y, p.z, this.t); this.b.setXYZW(i, v.x, v.y, v.z, life); C.set(col); this.c.setXYZW(i, C.r, C.g, C.b, kind); this.d.setXYZW(i, s0, s1, g, drag); this.dirty = true; }
  burst(p, n, sp, life, cols, kind, s0, s1, g, drag = 1.5, up = 0.4) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random() * 1.4 - 0.4, q = sp * (0.4 + Math.random() * 0.6); V.set(Math.cos(a) * q, (u + up) * q, Math.sin(a) * q); this.add(p, V, life * (0.6 + Math.random() * 0.6), cols[i % cols.length], kind, s0, s1, g, drag); } }
  tick(t, light) { this.t = t; for (const m of this.m) { m.material.uniforms.uT.value = t; m.material.uniforms.uL.value.copy(light); } if (this.dirty) { this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = this.d.needsUpdate = true; this.dirty = false; } }
}

// Two flames out of the exhausts while the boost lasts.
let _fg, _fm;
export class Flame {
  constructor(body) {
    if (!_fg) { _fg = new THREE.ConeGeometry(1, 1, 14, 6, true).rotateX(Math.PI / 2).translate(0, 0, 0.5); _fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: U.time, uNoise: U.noise }, vertexShader: 'varying vec2 v; varying float f; uniform float uT; void main(){ v=uv; vec3 p=position; float l=p.z; p.xy*=.75+.4*sin(l*9.-uT*46.)*l; p.xy+=vec2(sin(uT*61.+l*5.),cos(uT*53.+l*6.))*.18*l*l; vec4 e=modelViewMatrix*vec4(p,1.); vec3 n=normalize(normalMatrix*normal); f=abs(dot(n,normalize(-e.xyz))); gl_Position=projectionMatrix*e; }', fragmentShader: 'varying vec2 v; varying float f; uniform float uT; uniform sampler2D uNoise; void main(){ float l=v.y; float n=texture2D(uNoise,vec2(v.x*2.,l*.5+uT*1.7)).g; float a=pow(f,1.5)*smoothstep(1.,.25,1.-l+(n-.5)*.5); vec3 c=mix(vec3(1.6,.32,.04),vec3(.5,.75,2.2),smoothstep(.72,1.,l)); c=mix(c,vec3(3.,2.3,1.3),smoothstep(.35,.95,f)*smoothstep(.2,.7,l)); gl_FragColor=vec4(c*a*2.2,1.); }' }); }
    this.k = 0; this.m = [-1, 1].map((s) => { const m = new THREE.Mesh(_fg, _fm); m.position.set(s * 0.24, 0.5, 1.3); m.visible = false; m.renderOrder = 12; body.add(m); return m; });
  }
  racer(on) { this.m.forEach((m, i) => m.position.set((i ? 1 : -1) * (on ? 0.04 : 0.24), on ? 0.44 : 0.5, on ? 2 : 1.3)); }
  set(on, dt) { this.k += (on - this.k) * Math.min(1, dt * 12); for (const m of this.m) { m.visible = this.k > 0.02; m.scale.set(0.15, 0.15, 0.2 + this.k * 1.15); } }
}

// Two ribbons of tyre marks behind the player and rivals.
export class Tracks {
  constructor(scene, n = 900) { this.n = n; this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 12), 3); this.c = new THREE.BufferAttribute(new Float32Array(n * 16), 4); const ix = []; for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2); g.setIndex(ix); g.setAttribute('position', this.p); g.setAttribute('color', this.c); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); this.mesh = m; this.last = new Map(); }
  add(key, a, b, alpha, col) { const l = this.last.get(key); if (!alpha) { this.last.delete(key); return; } if (l && (l.a.distanceToSquared(a) < 0.12)) return; if (l && l.a.distanceToSquared(a) < 30) { const i = this.i; this.i = (i + 1) % this.n; [l.a, l.b, a, b].forEach((q, k) => { this.p.setXYZ(i * 4 + k, q.x, q.y, q.z); this.c.setXYZW(i * 4 + k, col[0], col[1], col[2], k < 2 ? l.al : alpha); }); this.p.needsUpdate = this.c.needsUpdate = true; } this.last.set(key, { a: a.clone(), b: b.clone(), al: alpha }); }
}

export class Things {
  constructor(scene, course) {
    this.T = course.track; this.scene = scene; this.course = course; this.root = new THREE.Group(); scene.add(this.root); this.view = new Map();
    // presents, coins and stars are instanced
    this.inst = {}; for (const [k, n] of [['box', 90], ['coin', 160], ['star', 4]]) this.inst[k] = model(k, { lod: 1, snow: false, lights: false }).children.map((m) => { const I = new THREE.InstancedMesh(m.geometry, m.material, n); I.frustumCulled = false; I.castShadow = true; I.name = k; this.root.add(I); return I; });
    this.halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TX.glowSprite(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 100); this.halo.frustumCulled = false; this.root.add(this.halo);
    const plain = (name, o) => () => model(name, o); // things that need no parts of their own
    this.proto = { plough: plain('plough'), float: plain('schlager'), taxi: plain('taxi'), barrel: plain('barrel'), crate: plain('crate'), snowball: plain('snowball', { snow: false }), fisch: plain('fisch', { snow: false }), gull: plain('gull'), sleigh: plain('runners'), runner: (e) => { const r = makeRunner(e.seed * 97); r.g.run = r.update; return r.g; } };
  }
  sync(race, cam, t, dt) {
    const T = this.T, lo = race.me.s - 25, hi = race.me.s + 260; const n = { box: 0, coin: 0, star: 0 }; let h = 0;
    for (const e of race.ents) {
      if (e.s > hi) break; if (e.s < lo || !(e.type in n)) continue; if (e.dead || (e.type === 'box' && e.taken > race.t) || (e.toss && e.born === undefined)) continue; const o = T.at(e.s, this._o || (this._o = {})); const y = e.type === 'box' ? 1.0 + Math.sin(t * 2.4 + e.x) * 0.1 : e.type === 'coin' ? 0.75 + (o.fl & 1 ? 2.2 : 0) + (e.on || 0) : 1.5 + e.h; const I = this.inst[e.type]; if (n[e.type] >= 160) continue; const u = e.toss ? Math.min(1, (race.t - e.born) / 0.8) : 1;
      V.set(o.p[0] + o.r[0] * e.x + o.u[0] * y, o.p[1] + o.r[1] * e.x + o.u[1] * y, o.p[2] + o.r[2] * e.x + o.u[2] * y); if (u < 1) { const a = T.world(e.toss.s, e.toss.x, 3.1); V.set(a[0] + (V.x - a[0]) * u, a[1] + (V.y - a[1]) * u + 6.8 * u * (1 - u), a[2] + (V.z - a[2]) * u); } const q = V.clone(); MX.makeBasis(new THREE.Vector3(...o.r), new THREE.Vector3(...o.u), new THREE.Vector3(-o.t[0], -o.t[1], -o.t[2])); MX.multiply(new THREE.Matrix4().makeRotationY(t * (e.type === 'coin' ? 3.4 : 1.4) + e.s * 0.2)); if (e.type === 'box') MX.multiply(new THREE.Matrix4().makeRotationX(0.32)); const pop = e.type === 'box' ? clamp((race.t - e.taken) * 4) || 1 : 1, sc = (e.type === 'box' ? 1.12 : e.type === 'coin' ? 1 : 1.25) * pop; MX.scale(new THREE.Vector3(sc, sc, sc)); MX.setPosition(q); for (const m of I) m.setMatrixAt(n[e.type], MX); n[e.type]++;
      if (e.type !== 'coin' && h < 100) { MX.makeRotationFromQuaternion(cam.quaternion); const z = e.type === 'star' ? 6.5 + Math.sin(t * 5) * 0.8 : 3.6; MX.scale(new THREE.Vector3(z, z, z)); MX.setPosition(q); this.halo.setMatrixAt(h, MX); this.halo.setColorAt(h, C.set(e.type === 'star' ? 0xffb030 : 0xff7a40).multiplyScalar(e.type === 'star' ? 1.1 : 0.42)); h++; }
    }
    for (const k in n) for (const m of this.inst[k]) { m.count = n[k]; m.instanceMatrix.needsUpdate = true; } this.halo.count = h; this.halo.instanceMatrix.needsUpdate = true; if (this.halo.instanceColor) this.halo.instanceColor.needsUpdate = true;
    // everything that moves on its own
    const live = new Set(), put = (key, kind, s, x, y, ry, e) => { live.add(key); let v = this.view.get(key); if (!v) { v = this.proto[kind](e || {}); this.root.add(v); this.view.set(key, v); } const vis = s > lo && s < hi + 60; v.visible = vis; if (!vis) return v; const o = T.at(s, this._p || (this._p = {})); MX.makeBasis(new THREE.Vector3(...o.r), new THREE.Vector3(...o.u), new THREE.Vector3(-o.t[0], -o.t[1], -o.t[2])); v.quaternion.setFromRotationMatrix(MX); if (ry) v.rotateY(ry); v.position.set(o.p[0] + o.r[0] * x + o.u[0] * y, o.p[1] + o.r[1] * x + o.u[1] * y, o.p[2] + o.r[2] * x + o.u[2] * y); return v; };
    race.movers.forEach((m) => { if (m.gone) return; const fl = m.kind === 'barrel' || m.kind === 'crate', v = put(m, m.kind === 'truck' ? 'float' : m.kind, m.s, m.x, fl ? 0.25 + Math.sin(t * 1.8 + m.seed * 9) * 0.16 : 0, fl ? t * 0.3 : m.kind === 'runner' ? Math.PI : 0, m); if (fl) v.rotateZ(Math.sin(t * 1.4 + m.seed * 5) * 0.25); if (v.run && v.visible) v.run(dt, m.v || 3.2, race.me.x > m.x ? -1 : 1); });
    race.shots.forEach((p) => { const v = put(p, 'snowball', p.s, p.x, 0, 0); v.children[0].rotation.x = -t * 14; }); race.drops.forEach((p) => put(p, 'fisch', p.s, p.x, Math.max(0, 0.9 - p.age * 3), p.x * 3)); race.gulls.forEach((p) => { const v = put(p, 'gull', p.s, p.x, p.near ? 5 - (p.age - p.near) * 4.6 : 6 + Math.sin(t * 2) * 0.5, 0); v.scale.setScalar(1.7); v.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 13) * 0.6; }); }); race.karts.forEach((k) => { if (k.santa > 0) put('sl' + k.id, 'sleigh', k.s + 1.4, k.x, 0.9 + Math.sin(t * 3) * 0.2, -k.phi); });
    for (const [k, v] of this.view) if (!live.has(k)) { this.root.remove(v); this.view.delete(k); }
  }
  clear() { for (const v of this.view.values()) this.root.remove(v); this.view.clear(); }
}
