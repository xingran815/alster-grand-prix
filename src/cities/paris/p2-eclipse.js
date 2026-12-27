// The light of an eclipse: while the player is under water the low sun moves ahead of the road, and the moon covers nine tenths of it. Then the day comes back.
import * as THREE from '../../../vendor/three.module.min.js';
import { M, U } from '../../gfx.js';
import { L as LAMPS } from '../../light.js';
import { setWindows } from '../../buildings.js';
import { S as PROP } from '../../models.js';
import { lerp, smooth } from '../../util.js';

const COLS = ['top', 'mid', 'hor', 'fog', 'sunC', 'hs', 'hg'], NUMS = ['dens', 'sunI', 'hemi', 'exp', 'cloud', 'stars', 'win', 'bloom', 'night'];
const parse = (e) => { const o = {}; for (const k of COLS) o[k] = new THREE.Color(e[k]); for (const k of NUMS) o[k] = e[k] || 0; return o; };
/** env: the light of the stretch (its `sun` is moved), dim: the light at the greatest eclipse, from / full / back / end: metres of the stretch; suns: [before, after] */
export function eclipse(c, env, dim, { from, back, end, suns }) {
  const A = parse(env), B = parse(dim), T = new THREE.Color(), uk = { value: 0 }, uS = { value: new THREE.Vector3(0, 1, 0) }; let was = false, last = -1;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: uk, uT: U.time, uS: uS }, vertexShader: 'uniform vec3 uS; varying vec2 v; void main(){ v=position.xy; vec3 r=normalize(cross(vec3(0.,1.,0.),uS)), u=cross(uS,r); vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uS*10.+(r*-v.x+u*v.y)*3.),1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec2 v; uniform float uK,uT; void main(){ vec2 p=v*9.; float r=length(p), s=smoothstep(1.02,.98,r); vec2 m=p-vec2(mix(2.1,.24,uK),mix(1.0,.14,uK)); float c=s*smoothstep(.96,1.,length(m)); float a=atan(p.y,p.x); float ray=.7+.3*sin(a*7.+uT*.2)*sin(a*11.-uT*.13); float halo=exp(-max(r-.9,0.)*1.5)*.5*ray+exp(-r*.55)*.35; vec3 col=mix(vec3(1.,.82,.50),vec3(1.,.90,.74),uK); gl_FragColor=vec4(col*(c*9.+halo*mix(1.6,.8,uK)*mix(1.,dot(m,m)<.9?.25:1.,uK))*smoothstep(9.,6.,r),1.); }` }));
  q.frustumCulled = false; q.renderOrder = -5; q.visible = false; c.g.add(q);
  c.anims.push((t, dt, s) => {
    env.sun[0] = s > from && s < end + 400 ? suns[1][0] : suns[0][0]; env.sun[1] = s > from && s < end + 400 ? suns[1][1] : suns[0][1]; const on = s > c.mark('rise') - 2 && s < end; if (!on) { q.visible = false; if (!was) return; was = false; }
    if (s === last) return; last = s; const e = c.sky, own = s > c.len - c.T.blend.before /* there the picture is mixed anew for each metre */, k = on ? 1 - smooth((s - back) / (end - back)) : 0, scene = c.g.parent; if (!scene || !e.sunDir) return; if (on) was = true;
    for (const n of COLS) e[n].copy(T.copy(own ? e[n] : A[n]).lerp(B[n], k)); for (const n of NUMS) e[n] = lerp(own ? e[n] : A[n], B[n], k);
    scene.fog.color.copy(e.fog); scene.fog.density = e.dens; for (const o of scene.children) if (o.isDirectionalLight) { o.color.copy(e.sunC); o.intensity = e.sunI; } else if (o.isHemisphereLight) { o.color.copy(e.hs); o.groundColor.copy(e.hg); o.intensity = e.hemi * 1.35; } else if (o.material?.uniforms?.uSunI) { const u = o.material.uniforms; u.uSunI.value = lerp(A.sunI, 0.22, Math.min(1, k * 3)); u.uCloud.value = e.cloud; u.uStars.value = e.stars; }
    M.lights.uniforms.uFog.value = e.dens; U.night.value = e.night; setWindows(e.win * 0.62); PROP.glow.value = 0.35 + e.night * 0.75; LAMPS.uLampK.value = e.night * 1.1 + 0.05;
    q.visible = on; uk.value = k; uS.value.copy(e.sunDir);
  });
}
