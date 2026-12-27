// Evening light of Istanbul: lamps at the foot of every storey of a mosque or tower, and lamps mirrored in wet ground.
import * as THREE from '../../../vendor/three.module.min.js';
import { U, buffers } from '../../gfx.js';

const LEAD = 'diffuseColor.rgb=alb;'; let told = false;
/* Lights a landmark the way the city does: each storey has lamps of its own at its foot, so walls glow below and fade upwards, one side stays cool.
   tiers: heights of those feet; towers: [x, z, radius, [height of the lamps on the roof beside it, heights of its balconies]]. Most of the light comes from the right and the front. */
export function floodlit(group, { tiers, towers = [], k = 2.1, reach }) {
  const four = (l, w) => new THREE.Vector4(...[0, 1, 2, 3].map((i) => l[i] ?? w)), u = { uTier: { value: four(tiers, 1e4) }, uRing: { value: [0, 1, 2, 3].map((i) => four(towers[i]?.[3] || [], 1e4)) }, uTow: { value: [0, 1, 2, 3].map((i) => new THREE.Vector3(...(towers[i] || [1e4, 0, 0]).slice(0, 3))) }, uKey: { value: new THREE.Vector4(0.45, 0.9, k, reach) } };
  group.traverse((o) => {
    const m = o.isMesh && o.material; if (!m || m.userData.flood === undefined || m.userData.lit) return; m.userData.lit = true; const old = m.onBeforeCompile; m.customProgramCacheKey = () => 'bldlit';
    m.onBeforeCompile = (s) => {
      old(s); Object.assign(s.uniforms, u); const a = s.fragmentShader.indexOf('vec2 H=normalize(vWN.xz+1e-4)'), b = s.fragmentShader.indexOf('totalEmissiveRadiance+=diffuseColor.rgb*E*bAo'); if (a < 0 || b < a || !s.fragmentShader.includes(LEAD)) { if (!told) console.warn('istanbul: the shader in src/buildings.js has changed, no light of its own for the landmarks'); told = true; return; }
      s.fragmentShader = (s.fragmentShader.slice(0, a) + `vec2 H=normalize(vWN.xz+1e-4); float y=vLP.y, foot=0., ring=0.; bool tw=false; vec4 rg=uTier; for(int i=0;i<4;i++) if(distance(vLP.xz,uTow[i].xy)<uTow[i].z){ tw=true; rg=uRing[i]; }
        for(int i=0;i<4;i++){ float t=rg[i]; if(y>t-.1&&t>foot) foot=t; if(tw&&i>0) ring+=exp(-abs(y-t-.7)*.95); }
        float h=max(y-foot,0.), near=exp(-h/uKey.w)*(tw?1.:.55+.45*exp(-h*.5)), sd=.5+.5*dot(H,normalize(uKey.xy)), up=max(0.,dot(N,normalize(vec3(H.x,-.8,H.y)))), fan=mix(1.,.25+1.7*pow(.5+.5*cos((vLP.x+vLP.z)*(tw?0.:1.05)),2.),tw?0.:exp(-h*.14)*.85);
        E=vec3(1.,.60,.30)*uNight*.10*exp(-y*.05); E+=uNight*uKey.z*mix(vec3(1.,.42,.13),vec3(1.,.58,.23),near)*(near*(.12+up)*fan*mix(.24,1.45,sd*sd)*(tw?1.:1.+1.1*exp(-y*.22))+.05)+uNight*vec3(1.,.72,.40)*ring*1.1;
        E+=uNight*uKey.z*vec3(1.,.55,.22)*smoothstep(.96,.25,N.y)*step(.03,N.y)*exp(-h*.16)*.6*mix(.4,1.2,sd); // what spills over the edges of the domes
        if(mt==32) totalEmissiveRadiance=bEm*=vec3(1.8,.86,.3);
      ` + s.fragmentShader.slice(b)).replace('#include <common>', '#include <common>\nuniform vec4 uTier,uRing[4],uKey; uniform vec3 uTow[4];')
        // lead instead of copper, and blocks of stone that differ
        .replace(LEAD, `if(mt==7){ float q=dot(alb,vec3(.3,.5,.2)); alb=vec3(.300,.285,.265)*mix(.72,1.18,mac)*mix(.75,1.1,smoothstep(.02,.22,q)); bRough=.55; bMetal=0.; }
        else if(mt==3||mt==0||mt==4) alb*=.68*mix(vec3(.72,.70,.68),vec3(1.08,1.01,.92),smoothstep(.28,.68,texture2D(uNoise,vec2(vLP.x+vLP.z,vLP.y*1.7)*.05).g*.6+texture2D(uNoise,vec2(vLP.x-vLP.z,vLP.y*2.)*.17).r*.4));
        diffuseColor.rgb=alb;`);
    }; m.needsUpdate = true;
  });
}

/* Lamps mirrored in a wet road or in calm water: soft columns that stretch towards the driver. list: [x, y, z, height of the ground, colour, strength, width]
   Each column lies on the ground between the points where a lower and a higher lamp would be mirrored. */
export function columns(c, list) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 4), C = new THREE.Color(); list.forEach(([x, y, z, gy, col, k, w], i) => { C.set(col).multiplyScalar(k); a.set([x, y - gy, z, gy], i * 4); b.set([C.r, C.g, C.b, w], i * 4); });
  const q = buffers({ position: [-1, 0, 0, 1, 0, 0, 1, 0.33, 0, -1, 0.33, 0, 1, 0.66, 0, -1, 0.66, 0, 1, 1, 0, -1, 1, 0] }, [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5, 5, 4, 6, 5, 6, 7]); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uT: U.time, uNo: U.noise },
    vertexShader: `attribute vec4 a,b; varying vec2 v; varying vec3 vC,vP; void main(){ float ch=max(cameraPosition.y-a.w,.2), hv=a.y*mix(.12,2.7,position.y*position.y), r=ch/(ch+hv); vec2 L=a.xz, E=cameraPosition.xz, d=L-E; float l=max(length(d),.1); d/=l; vec2 p=mix(E,L,r)+vec2(-d.y,d.x)*position.x*b.w*(.55+.45*r); vP=vec3(p.x,a.w+.025,p.y); v=position.xy; vC=b.rgb*smoothstep(.6,1.6,cameraPosition.y-a.w)*smoothstep(170.,70.,l)*smoothstep(3.,9.,l); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `uniform sampler2D uNo; uniform float uT; varying vec2 v; varying vec3 vC,vP; void main(){ float n=texture2D(uNo,vP.xz*.35).r*.6+texture2D(uNo,vP.xz*1.7+uT*.01).g*.4, x=v.x+(n-.5)*.5, y=v.y; float e=exp(-x*x*5.5)*smoothstep(1.,.7,abs(v.x))*smoothstep(0.,.18,y)*pow(1.-y,1.3)*2.1; gl_FragColor=vec4(vC*e*(.35+1.15*smoothstep(.34,.62,n)),1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; o.name = 'columns'; c.g.add(o); c.unmirrored.push(o);
}
