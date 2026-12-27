// Shared materials, the geometry batcher and the small shader patches that make the snow, road and water.
import * as THREE from '../vendor/three.module.min.js';
import * as TX from './textures.js';
import { G as GR } from './light.js';

export const U = { time: { value: 0 }, noise: { value: null }, mirror: { value: null }, mirrorMat: { value: new THREE.Matrix4() }, cheer: { value: 0.4 }, night: { value: 0 }, cover: { value: 0.5 }, damp: { value: 0.5 }, px: { value: 900 }, hasMirror: { value: 0 } };
export const M = {};
// near: how far full detail reaches; less on a slow device
export const Q = { mirror: true, crowd: 1, near: 1, get big() { return this.level > 0 && !this.phone; }, get tex() { return this.big ? 1024 : 512; } }; // big: room for the largest pictures

// Painted fronts for far houses, ships and towers.
export const FRONTS = ['brick', 'old', 'glass', 'kontor'];
const patch = (m, fn, key) => { m.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.uniforms.uNoise = U.noise; fn(s); }; m.customProgramCacheKey = () => key; return m; };
const WPOS_V = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\n wq = instanceMatrix*wq;\n#endif\n vW=(modelMatrix*wq).xyz;'); };

export function initMaterials() {
  U.noise.value = TX.noiseTexture();
  const std = (o) => new THREE.MeshStandardMaterial(o);
  M.plain = std({ vertexColors: true, roughness: 0.82 });
  M.metal = std({ vertexColors: true, roughness: 0.32, metalness: 0.75 });
  M.gloss = std({ vertexColors: true, roughness: 0.18, metalness: 0.05 });
  M.glass = std({ color: 0x31485c, roughness: 0.06, metalness: 0.9, vertexColors: true });
  M.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  M.two = std({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  for (const k of FRONTS) {
    const t = TX.facade(k, Q.tex);
    M['f_' + k] = std({ ...t, vertexColors: true, roughness: k === 'glass' ? 0.25 : 0.85, metalness: k === 'glass' ? 0.35 : 0, emissive: 0xffffff, emissiveIntensity: 1.5 });
  }

  // Snow: soft normals, blue shade in the hollows, tiny glints that depend on the view.
  const sn = TX.snowNormal();
  M.snow = patch(std({ color: 0xf2f6ff, roughness: 0.78, vertexColors: true }), (s) => {
    s.uniforms.uSn = { value: sn }; Object.assign(s.uniforms, GR); WPOS_V(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uGC,uGN; varying vec3 vW; uniform sampler2D uSn, uNoise; uniform float uTime; vec2 gT;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n vec4 nA=texture2D(uNoise,vW.xz*.021), nB=texture2D(uNoise,vW.xz*.17); diffuseColor.rgb*=mix(vec3(.80,.87,.98),vec3(1.0),smoothstep(.3,.62,nA.r*.6+nB.g*.4)); { float tr=smoothstep(.52,.68,nA.g)*.6; vec3 c4=texture(uGC,vec3(vW.xz*.17,4.)).rgb, c3=texture(uGC,vec3(vW.xz*.3,3.)).rgb; diffuseColor.rgb*=mix(c4,c3,tr)*1.16; gT=mix(texture(uGN,vec3(vW.xz*.17,4.)).xy,texture(uGN,vec3(vW.xz*.3,3.)).xy,tr)*2.-1.; }')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 a=texture2D(uSn,vW.xz*.11).xyz*2.-1., b=texture2D(uSn,vW.xz*.6+.3).xyz*2.-1.; vec3 w=normalize(vec3((a.xy*.55+b.xy*.3),1.)); vec3 tw=normalize(vec3(w.x,1.6,w.y)); vec3 wn=inverseTransformDirection(normal,viewMatrix); wn=normalize(mix(wn,normalize(wn+vec3(tw.x+gT.x*.9,0.,tw.z-gT.y*.9)*.75),.8)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec2 c=floor(vW.xz*34.); float h=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5); vec3 vd=normalize(vViewPosition); float g=step(.992,h)*pow(max(0.,sin(h*900.+dot(vd,vec3(31.,47.,23.)))),24.); totalEmissiveRadiance+=vec3(.9,.95,1.)*g*1.1*smoothstep(38.,6.,length(vViewPosition)); }');
  }, 'snow');
  M.sn = sn; M.dot = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); M.dot.needsUpdate = true;
  M.leaf = std({ map: TX.leaves(), alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, roughness: 0.75 });
  // Moss, soil and bare rock on steep faces, for a model landscape.
  M.moss = patch(std({ color: 0xffffff, roughness: 0.95, vertexColors: true }), (s) => {
    s.uniforms.uSn = { value: sn }; WPOS_V(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uSn,uNoise; uniform float uTime; float gR;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix); vec4 a=texture2D(uNoise,vW.xz*.013), b=texture2D(uNoise,vW.xz*.11), c=texture2D(uNoise,vW.xz*.83); vec3 g=mix(vec3(.035,.075,.014),vec3(.13,.21,.035),smoothstep(.3,.72,b.r*.55+c.g*.45)); g=mix(g,vec3(.10,.062,.03),smoothstep(.52,.66,a.g*.55+b.b*.45)*.85); g=mix(g,vec3(.27,.30,.06),smoothstep(.58,.74,c.r)*.45);
          vec2 q=vec2(vW.x+vW.z,vW.y); float st=texture2D(uNoise,q*vec2(.02,.11)).r*.6+texture2D(uNoise,q*vec2(.13,.4)).g*.4; vec3 k=mix(vec3(.075,.06,.05),vec3(.30,.25,.20),smoothstep(.25,.75,st)); gR=smoothstep(.80,.62,wn.y+(b.g-.5)*.35); diffuseColor.rgb*=mix(g,k,gR); }`)
      .replace('#include <normal_fragment_maps>', '{ vec3 wn=inverseTransformDirection(normal,viewMatrix); vec2 e=texture2D(uSn,vW.xz*.45).xy+texture2D(uSn,vW.xz*1.7).xy-1., f=texture2D(uSn,vec2(vW.x+vW.z,vW.y)*.16).xy*2.-1.; normal=normalize((viewMatrix*vec4(normalize(wn+mix(vec3(e.x,0.,e.y)*.8,vec3(f.x,f.y,-f.x)*.9,gR)),0.)).xyz); }');
  }, 'moss');
  // Pavement: stone slabs, with trodden snow where snow lies and wet spots as far as the road is wet (U.damp); the spots mirror the houses.
  M.walk = patch(std({ color: 0xffffff, roughness: 0.8, vertexColors: true }), (s) => {
    Object.assign(s.uniforms, GR, { uCov: U.cover, uDamp: U.damp, uMir: U.mirror, uMirM: U.mirrorMat, uHasM: U.hasMirror }); WPOS_V(s);
    s.vertexShader = s.vertexShader.replace('varying vec3 vW;', 'varying vec3 vW; varying vec4 vM; uniform mat4 uMirM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM=uMirM*modelMatrix*vec4(position,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; varying vec3 vW; varying vec4 vM; uniform sampler2DArray uGC,uGN; uniform sampler2D uNoise,uMir; uniform float uTime,uCov,uDamp,uHasM; float gS,gW; vec2 gT;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 p=vW.xz; vec4 nA=texture2D(uNoise,p*.031), nB=texture2D(uNoise,p*.19); vec3 a=texture(uGN,vec3(p*.33,2.)).rgb, t=texture(uGN,vec3(p*.36,3.)).rgb; float c=uCov*1.5-.25+(nA.r-.5)*1.5+(nB.g-.5)*.5; gS=smoothstep(.36,.62,c+(.5-a.z)*.5+(t.z-.5)*.35); gS*=smoothstep(0.,.06,uCov); gW=(1.-gS)*uDamp*smoothstep(.45,.7,nA.b+uCov*.2);
          vec3 st=texture(uGC,vec3(p*.33,2.)).rgb*mix(.62,.95,nB.r)*mix(1.,.55,gW); vec3 sw=mix(texture(uGC,vec3(p*.36,3.)).rgb,texture(uGC,vec3(p*.21,4.)).rgb,smoothstep(.5,.75,nA.g)); sw*=mix(.66,1.,smoothstep(.2,.9,gS)); diffuseColor.rgb*=mix(st,sw,gS); gT=mix(a.xy,t.xy,gS)*2.-1.; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.8,.16,gW),.7,gS);')
      .replace('#include <normal_fragment_maps>', '{ vec3 wn=inverseTransformDirection(normal,viewMatrix); normal=normalize((viewMatrix*vec4(normalize(wn+vec3(gT.x,0.,-gT.y)*.8*(1.-gW*.8)),0.)).xyz); }')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n radiance*=mix(1.,.22,gW);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if(uHasM>0.&&gW>.01){ vec2 mu=vM.xy/vM.w+(texture2D(uNoise,vW.xz*.12).rg-.5)*.03; float fr=.05+.6*pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.2); totalEmissiveRadiance+=min(texture2D(uMir,mu).rgb,vec3(1.))*fr*gW*uHasM; }');
  }, 'walk');

  // Summer lawn, burnt yellow in places.
  M.lawn = patch(std({ color: 0xffffff, roughness: 0.96, vertexColors: true }), (s) => {
    WPOS_V(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uNoise;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 p=vW.xz; vec4 a=texture2D(uNoise,p*.013), b=texture2D(uNoise,p*.09), d=texture2D(uNoise,p*vec2(.7,.9)), e=texture2D(uNoise,p*2.7); float dry=smoothstep(.36,.62,a.r*.6+b.g*.4); vec3 k=mix(vec3(.085,.16,.03),vec3(.26,.235,.08),dry); k*=.35+.65*d.r+.75*e.g; k=mix(k,vec3(.25,.18,.11)*(.6+.8*e.r),smoothstep(.60,.70,b.b*.8+d.g*.2)*.85); diffuseColor.rgb*=k; }`);
  }, 'lawn');
  // Rough-hewn stone blocks laid in courses on any wall.
  M.stone = patch(std({ color: 0xffffff, roughness: 0.9, vertexColors: true }), (s) => {
    WPOS_V(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uNoise; vec3 gB; vec3 gG;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { gG=normalize(cross(dFdx(vW),dFdy(vW))); bool fl=abs(gG.y)>.7; float an=floor(atan(gG.x,-gG.z)*9.+.5)/9.; vec2 t=fl?vec2(1.,0.):vec2(cos(an),sin(an)); /* in steps, or the joints would tremble */ vec2 q=vec2(dot(vW.xz,t),fl?vW.z:vW.y)/vec2(1.25,.56); float r=floor(q.y); q.x+=fract(sin(r*78.2)*437.5); vec2 c=floor(q), f=fract(q); float h=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5);
          vec2 e=min(f,1.-f)*vec2(1.25,.56); float w=max(length(fwidth(vW))*.7,.012); float j=smoothstep(.0,.02+w,min(e.x,e.y)); float far=smoothstep(.05,.3,w); vec4 n=texture2D(uNoise,q*.6), m=texture2D(uNoise,q*.07); diffuseColor.rgb*=mix(.74,1.12,h)*mix(vec3(1.),vec3(1.06,.97,.86),fract(h*7.))*(.72+.5*n.r)*(.8+.4*m.g)*mix(mix(.42,1.,j),.9,far);
          gB=vec3((smoothstep(.09,.0,e.x)*sign(f.x-.5)+(n.g-.5)*1.1),smoothstep(.09,.0,e.y)*sign(f.y-.5)+(n.b-.5)*1.1,1.-far); }`)
      .replace('#include <normal_fragment_maps>', '{ vec3 t=normalize(vec3(-gG.z,0.,gG.x)+1e-5); vec3 wn=inverseTransformDirection(normal,viewMatrix); normal=normalize((viewMatrix*vec4(wn+(t*gB.x+vec3(0.,1.,0.)*gB.y)*.42*gB.z,0.)).xyz); }');
  }, 'stone');

  // Point lights that exist only as sprites: fairy lights, windows far away, lanterns, drones.
  M.lights = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.time, uPx: U.px, uFog: { value: 0.004 }, map: { value: TX.glowSprite() } },
    vertexShader: `attribute vec3 color; attribute vec2 aux; uniform float uTime,uPx,uFog; varying vec3 vC;
      void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float tw= aux.y<0. ? 1. : .72+.28*sin(uTime*(2.+fract(aux.y*7.)*5.)+aux.y*40.); float d=-p.z; vC=color*tw*exp(-d*uFog*.7); gl_Position=projectionMatrix*p; gl_PointSize=clamp(aux.x*uPx/max(d,.5),1.6,150.); }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vC; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(vC*a*2.2,a); }`,
  });
}

// The ground at both ends of a road (o.from, o.to: what the neighbour month looks like there) meets in the middle at the border.
export function roadMaterial(o) {
  const end = (e = o) => ({ value: new THREE.Vector4(e.snow ?? 0.5, e.wet ?? 0.2, e.reflect ?? 0, e.lines ?? 1) }), tint = (e = o) => ({ value: new THREE.Color(e.tint ?? 0xffffff) });
  const u = { uEnds: { value: new THREE.Vector2(...(o.ends || [-1e6, 1e6])) }, uE0: end(o.from), uE1: end(o.to), uT0: tint(o.from), uT1: tint(o.to), uSnow: { value: o.snow ?? 0.5 }, uWet: { value: o.wet ?? 0.2 }, uCobA: { value: o.cobble ? -1 : o.cobbleFrom ?? 1e6 }, uRain: { value: o.rainbow ? 1 : 0 }, uLine: { value: o.lines ?? 1 }, uBlue: { value: o.blue ? 1 : 0 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uRefl: { value: o.reflect ?? 0 } };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, normalMap: M.dot, envMapIntensity: o.reflect ? 0.25 : 0.6 });
  m.userData.u = u; if (o.rainbow) { m.transparent = true; m.envMapIntensity = 0.8; }
  return patch(m, (s) => {
    Object.assign(s.uniforms, u, GR, { uSn: { value: M.sn }, uMir: U.mirror, uMirM: U.mirrorMat, uHasM: U.hasMirror });
    WPOS_V(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rd; varying vec3 vRd; varying vec4 vM; uniform mat4 uMirM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRd=rd; vM=uMirM*modelMatrix*vec4(position,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uGC,uGN; varying vec3 vRd,vW; varying vec4 vM; uniform sampler2D uSn,uNoise,uMir; uniform float uTime,uSnow,uWet,uCobA,uRain,uLine,uBlue,uRefl,uHasM; uniform vec3 uTint,uT0,uT1; uniform vec2 uEnds; uniform vec4 uE0,uE1; float gSnow,gWet,gTr,uCob; vec3 gN;
      vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }`)
      .replace('#include <map_fragment>', `
      vec2 q=vRd.xy; vec2 de=vec2(q.y-uEnds.x,uEnds.y-q.y); vec2 we=.5*(1.-smoothstep(vec2(0.),vec2(90.),de)); vec4 kk=mix(mix(vec4(uSnow,uWet,uRefl,uLine),uE0,we.x),uE1,we.y); float kSnow=kk.x,kWet=kk.y,kRefl=kk.z,kLine=kk.w; vec3 kTint=mix(mix(uTint,uT0,we.x),uT1,we.y);
      float kRain=uRain*step(fract(sin(dot(floor(q/vec2(2.7,4.)),vec2(12.9,78.2)))*437.5)*34.,min(de.x,de.y)-2.); // glass panes appear one by one
      float ax=abs(vRd.z); vec4 nA=texture2D(uNoise,q*vec2(.045,.021)), nB=texture2D(uNoise,q*.23), nC=texture2D(uNoise,q*vec2(.35,.012));
      uCob=step(uCobA+(nC.r-.5)*3.,de.x); vec2 gu=uCob>.5?q*.45:q*.27; gN=texture(uGN,vec3(gu,uCob)).rgb; vec3 base=texture(uGC,vec3(gu,uCob)).rgb; if(uCob<.5) base=mix(base,texture(uGC,vec3(q.yx*.21+.37,0.)).rgb,.45); base*=kTint*mix(.6,1.15,smoothstep(.3,.7,nA.g));
      // packed snow at the edges, melted tyre tracks in the middle
      float lane=min(abs(abs(q.x)-2.6),abs(abs(q.x)-5.4)); float track=smoothstep(1.25,.25,lane+(nC.b-.5)*1.4);
      gSnow=clamp(smoothstep(.95-kSnow*.9,1.12-kSnow*.42,ax*.72+nA.r*.62+nB.g*.18+(.5-gN.z)*mix(.16,.42,uCob))-track*(.95-kSnow*.55)*step(ax,.93),0.,1.); gSnow=mix(gSnow,1.,smoothstep(.93,1.,ax)*smoothstep(0.,.06,kSnow)); gSnow*=(1.-kRain)*smoothstep(0.,.05,kSnow);
      gWet=clamp(kWet*1.5*smoothstep(.62-kWet*.42,.75,nA.r*.7+nA.b*.35)+kWet*.35,0.,1.)*(1.-gSnow);
      // paint
      float worn=smoothstep(.32,.5,nB.r); float dash=step(fract(q.y/9.),.45)*smoothstep(.11,.07,abs(q.x)); float edge=smoothstep(.1,.06,abs(ax*1.0-.875)*8.*.5);
      base=mix(base,vec3(.82),kLine*worn*max(dash,edge*.8)*(1.-uCob));
      base*=mix(1.,.55,gWet);
      gTr=clamp(track+smoothstep(.45,.65,nB.r)*.7,0.,1.); vec3 snowc=mix(texture(uGC,vec3(q*.17,4.)).rgb,texture(uGC,vec3(q*vec2(.33,.3),3.)).rgb*.93,gTr)*mix(vec3(.80,.86,.95),vec3(1.06),nB.g*.6+nA.r*.5); snowc*=mix(vec3(.5,.49,.48),vec3(1.),smoothstep(.15,.85,gSnow)); // grey slush where it melts
      base=mix(base,snowc,gSnow);
      if(uBlue>.5){ float bl=smoothstep(.30,.24,min(abs(q.x-vBx),1.)); base=mix(base,vec3(.02,.20,.85),bl*(.6+.4*worn)); }
      vec3 rb=vec3(0.);
      if(kRain>.5){ // glass: light runs along the seams and deep inside the panes, the colour itself stays dark and clear
        float x=clamp(vRd.z*.5+.5,0.,.9999)*6.; int bi=int(x); vec3 cs[6]; cs[0]=vec3(1.,.02,.04); cs[1]=vec3(1.,.22,.0); cs[2]=vec3(1.,.66,.02); cs[3]=vec3(.0,.62,.12); cs[4]=vec3(.02,.16,1.); cs[5]=vec3(.46,.03,.80); vec3 c=vec3(0.); for(int i=0;i<6;i++){ if(i==bi) c=cs[i]; }
        float fx=fract(x), dx=min(fx,1.-fx), pl=q.y/4., fy=fract(pl+.5*mod(float(bi),2.)), dy=min(fy,1.-fy)*4.; vec3 vd=normalize(vViewPosition); vec2 pq=q+vec2(dot(vd.xz,vec2(.9,.0)),0.)*.8;
        float vein=smoothstep(.055,.0,abs(texture2D(uNoise,pq*vec2(.10,.05)+vec2(0.,uTime*.012)).r-.5))+.6*smoothstep(.04,.0,abs(texture2D(uNoise,pq*vec2(.24,.13)+.4).g-.5)); float puls=pow(.5+.5*sin(q.y*.16-uTime*3.2+float(bi)*.7),6.);
        float core=exp(-dx*(12.-4.*puls)), line=smoothstep(.022,.008,dx), jo=smoothstep(.07,.02,dy); float cell=fract(sin(dot(vec2(floor(pl+.5*mod(float(bi),2.)),float(bi)),vec2(12.9,78.2)))*43758.5);
        rb=c*(.17+.13*cell+core*(.55+1.1*puls)+vein*.24+jo*.22)+(c*.6+.4)*line*(.75+.8*puls); base=c*.05; diffuseColor.a=clamp(.66+core*.3+vein*.12+line+jo*.2,0.,1.); }
      diffuseColor.rgb=base;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.86,.10,gWet),.74,gSnow); roughnessFactor=mix(roughnessFactor,.09,kRain);')
      .replace('#include <normal_fragment_maps>', `
      vec3 mapN=vec3(gN.xy*2.-1.,1.); mapN.xy*=normalScale*mix(1.,.12,max(gWet,gSnow*.8)); vec3 sN=texture2D(uSn,q*.16).xyz*2.-1.+texture2D(uSn,q*.7).xyz*2.-1.; mapN.xy+=sN.xy*.42*gSnow; { vec2 s4=texture(uGN,vec3(q*.17,4.)).xy, s3=texture(uGN,vec3(q*vec2(.33,.3),3.)).xy; mapN.xy+=(mix(s4,s3,gTr)*2.-1.)*gSnow*1.1; } mapN=normalize(mapN);
      normal=normalize(tbn*mix(mapN,vec3(0.,0.,1.),kRain));`)
      .replace('#include <emissivemap_fragment>', `
      totalEmissiveRadiance+=rb; if(kRain>.5){ float f5=pow(1.-max(dot(normalize(vViewPosition),normal),0.),4.); diffuseColor.a=mix(diffuseColor.a,1.,f5); }
      if(kRefl>0.&&uHasM>0.){ vec2 mu=vM.xy/vM.w+ (texture2D(uNoise,q*.12+vec2(uTime*.01,0.)).rg-.5)*mix(.09,.02,gWet); vec3 vd=normalize(vViewPosition); float fr=.10+.90*pow(1.-max(dot(vd,normal),0.),3.2); totalEmissiveRadiance+=texture2D(uMir,mu).rgb*fr*kRefl*uHasM*(gWet*.95+.05)*(1.-gSnow); }`);
    if (o.blue) { s.vertexShader = s.vertexShader.replace('varying vec4 vM;', 'varying vec4 vM; attribute float bx; varying float vBx;').replace('vRd=rd;', 'vRd=rd; vBx=bx;'); s.fragmentShader = s.fragmentShader.replace('varying vec4 vM;', 'varying vec4 vM; varying float vBx;'); } else s.fragmentShader = s.fragmentShader.replace('-vBx', '');
  }, 'road' + (o.blue ? 'b' : ''));
}

// Lake ice, harbour water and wet squares. ice: 0 = open water, 1 = frozen.
export function waterMaterial(o) {
  const u = { uIce: { value: o.ice ?? 0 }, uCol: { value: new THREE.Color(o.color ?? 0x0a1a24) }, uDeep: { value: o.wave ?? 1 }, uR: { value: o.reflect ?? 1 }, uMx: { value: o.max ?? 1e3 }, uCutA: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutB: { value: new THREE.Vector4(0, 0, 0, 0) } }; // cuts: point and direction (x, z) of the border to a month with water of its own
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, envMapIntensity: 0.3 }); m.defines.NO_LAMPS = ''; m.userData.u = u; // the mirror picture already holds the lamps
  return patch(m, (s) => {
    Object.assign(s.uniforms, u, { uSn: { value: M.sn }, uMir: U.mirror, uMirM: U.mirrorMat, uHasM: U.hasMirror }); WPOS_V(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vM; uniform mat4 uMirM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM=uMirM*modelMatrix*vec4(position,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec4 vM; uniform sampler2D uSn,uNoise,uMir; uniform float uTime,uIce,uDeep,uHasM,uR,uMx; uniform vec3 uCol; uniform vec4 uCutA,uCutB; float gS; bool cut(vec4 c){ vec2 d=vW.xz-c.xy; return dot(d,c.zw)>0.&&dot(d,d)<2e5; }')
      .replace('#include <map_fragment>', `if(cut(uCutA)||cut(uCutB)) discard; vec4 a=texture2D(uNoise,vW.xz*.008), b=texture2D(uNoise,vW.xz*.05), c=texture2D(uNoise,vW.xz*.21); 
       gS=uIce*smoothstep(.50,.62,a.r*.65+b.r*.35+c.g*.08); float cr=0.; if(uIce>.5){ vec2 g=vW.xz*.07; float n1=abs(texture2D(uNoise,g*.32).r-.5), n2=abs(texture2D(uNoise,g*.9+.4).r-.5); cr=smoothstep(.007,.0,n1)+.5*smoothstep(.009,.0,n2); }
       vec3 ic=mix(uCol*2.2+vec3(.03,.07,.09),vec3(.42,.58,.66),b.g*.35); ic+=cr*vec3(.45,.55,.6); diffuseColor.rgb=mix(uCol,ic,uIce); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.93,1.),gS);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.08,.16+c.g*.2,uIce),.8,gS);')
      .replace('#include <normal_fragment_maps>', `{ vec2 p=vW.xz; vec3 n1=texture2D(uSn,p*.035+vec2(uTime*.018,uTime*.011)).xyz*2.-1., n2=texture2D(uSn,p*.11-vec2(uTime*.03,-uTime*.02)).xyz*2.-1., n3=texture2D(uSn,p*.3).xyz*2.-1.; vec2 w=mix((n1.xy*.5+n2.xy*.4)*uDeep*.55,n3.xy*(.05+gS*.5),uIce); normal=normalize((viewMatrix*vec4(normalize(vec3(w.x,1.,w.y)),0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `if(uHasM>0.){ vec3 wn=inverseTransformDirection(normal,viewMatrix); vec2 mu=vM.xy/vM.w+wn.xz*mix(.09,.05,uIce)*vec2(1.,1.6); vec3 vd=normalize(vViewPosition); float fr=.06+.94*pow(1.-max(dot(vd,normal),0.),3.4); totalEmissiveRadiance+=min(texture2D(uMir,mu).rgb,vec3(uMx))*fr*uR*uHasM*(1.-gS)*mix(1.,.75,uIce); }`);
  }, 'water');
}

// Geometry from plain lists; uv and aux have two numbers a corner, all others three.
export function buffers(lists, index) { const g = new THREE.BufferGeometry(); for (const k in lists) g.setAttribute(k, new THREE.Float32BufferAttribute(lists[k], k === 'uv' || k === 'aux' ? 2 : 3)); if (index) g.setIndex(index); return g; }
export function points(position, color, aux) { const p = new THREE.Points(buffers({ position, color, aux }), M.lights); p.name = 'lights'; return p; }

// A list of numbers that grows, up to four at a time. A plain list of the same numbers takes twice the room and leaves a copy behind whenever it grows;
// over a year of scenery that is more than a gigabyte, too much for a phone.
export class List {
  constructor(Type = Float32Array) { this.a = new Type(1536); this.length = 0; }
  push(x, y, z, w) {
    const l = this.length, n = arguments.length; if (l + n > this.a.length) { const b = new this.a.constructor(this.a.length * 2); b.set(this.a); this.a = b; }
    const a = this.a; a[l] = x; if (n > 1) a[l + 1] = y; if (n > 2) a[l + 2] = z; if (n > 3) a[l + 3] = w; return this.length = l + n;
  }
  [Symbol.iterator]() { return this.a.subarray(0, this.length)[Symbol.iterator](); }
}
// Used lists wait here for the next month; tidyLists() lets them go once everything is built.
const POOL = {}, scratch = {}, room = (key, Type, n) => (scratch[key]?.length >= n ? scratch[key] : (scratch[key] = new Type(Math.ceil(n * 1.3))));
export function tidyLists() { for (const s of [POOL, scratch]) for (const k in s) delete s[k]; }

// ---- Geometry batcher: everything static in a month ends up in a handful of meshes.
const V = new THREE.Vector3(), N3 = new THREE.Matrix3(), C = new THREE.Color(), TMP = new THREE.Matrix4(), EU = new THREE.Euler();
const cache = new Map();
const geo = (key, make) => { if (!cache.has(key)) { let g = make(); if (g.index) g = g.toNonIndexed(); cache.set(key, g); } return cache.get(key); };
const UVS = new Set(['leaf', ...FRONTS.map((k) => 'f_' + k)]), CELL = 150;
// Long streets are cut into squares, so that what is behind the player costs nothing.
function cellsOf(o) {
  const n = o.p.length / 9, p = o.p.a; if (n < 6000) return [null]; const m = new Map();
  for (let t = 0; t < n; t++) { const k = Math.floor(p[t * 9] / CELL) * 4096 + Math.floor(p[t * 9 + 2] / CELL); (m.get(k) || m.set(k, []).get(k)).push(t); }
  return m.values();
}
// Small number formats: a phone has to hold a whole year.
function pack(o, ids, uv) {
  const nt = ids ? ids.length : o.p.length / 9, n = nt * 3, P = room('p', Float32Array, n * 3), N = room('n', Int8Array, n * 4), C = room('c', Uint16Array, n * 4), T = uv && room('t', Float32Array, n * 2), op = o.p.a, on = o.n.a, oc = o.c.a, ot = o.t.a, hf = THREE.DataUtils.toHalfFloat, one = hf(1);
  for (let t = 0, v = 0; t < nt; t++) for (let q = (ids ? ids[t] : t) * 3, e = q + 3; q < e; q++, v++) {
    for (let c = 0; c < 3; c++) { P[v * 3 + c] = op[q * 3 + c]; N[v * 4 + c] = Math.round(on[q * 3 + c] * 127); C[v * 4 + c] = hf(oc[q * 3 + c]); } N[v * 4 + 3] = 0; C[v * 4 + 3] = one; if (T) { T[v * 2] = ot[q * 2]; T[v * 2 + 1] = ot[q * 2 + 1]; }
  }
  let m = 0; const I = room('i', Uint32Array, n); const same = (a, w, v, j) => { for (let c = 0; c < w; c++) if (a[v * w + c] !== a[j * w + c]) return false; return true; }; // corners that repeat one of the last few are stored once
  for (let v = 0; v < n; v++) {
    let j = m - 1; const end = Math.max(0, m - 8);
    while (j >= end && !(same(P, 3, v, j) && same(N, 4, v, j) && same(C, 4, v, j) && (!T || same(T, 2, v, j)))) j--;
    if (j < end) { j = m++; if (j !== v) { P.copyWithin(j * 3, v * 3, v * 3 + 3); N.copyWithin(j * 4, v * 4, v * 4 + 4); C.copyWithin(j * 4, v * 4, v * 4 + 4); if (T) T.copyWithin(j * 2, v * 2, v * 2 + 2); } } I[v] = j;
  }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(I.subarray(0, n)) : I.slice(0, n), 1)); g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, m * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.slice(0, m * 4), 4, true)); g.setAttribute('color', new THREE.Float16BufferAttribute(C.slice(0, m * 4), 4)); if (T) g.setAttribute('uv', new THREE.BufferAttribute(T.slice(0, m * 2), 2)); return g;
}
// Sends only the first n entries of a list that changes while driving.
export const send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
export function freed() { this.array = null; } // once the graphics card has a shape, the copy in memory only costs space
export class Batch {
  constructor() { this.b = {}; this.m = new THREE.Matrix4(); this.pts = { p: [], c: [], a: [] }; }
  at(m) { this.m.copy(m); return this; }
  buf(mat) { return this.b[mat] || (this.b[mat] = POOL[mat]?.pop() || { p: new List(), n: new List(), c: new List(), t: new List() }); }
  local(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { TMP.makeRotationFromEuler(EU.set(rx, ry, rz, 'YXZ')); TMP.scale(V.set(sx, sy, sz)); TMP.setPosition(x, y, z); return TMP.premultiply(this.m); }
  // Add any BufferGeometry with a colour. dark = how much the foot is shaded, a cheap stand-in for ambient occlusion.
  geom(mat, g, mx, col, k = 1) {
    const o = this.buf(mat), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, vc = g.attributes.color; C.set(col); const cr = C.r * k, cg = C.g * k, cb = C.b * k; N3.getNormalMatrix(mx);
    for (let i = 0; i < P.count; i++) {
      V.fromBufferAttribute(P, i).applyMatrix4(mx); o.p.push(V.x, V.y, V.z); V.fromBufferAttribute(N, i).applyMatrix3(N3).normalize(); o.n.push(V.x, V.y, V.z);
      if (vc) o.c.push(cr * vc.getX(i), cg * vc.getY(i), cb * vc.getZ(i)); else o.c.push(cr, cg, cb);
      o.t.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0);
    }
    return this;
  }
  // Box standing on y (not centred vertically).
  box(mat, x, y, z, w, h, d, col = 0xffffff, ry = 0, k = 1, rx = 0, rz = 0) { return this.geom(mat, geo('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), this.local(x, y, z, rx, ry, rz, w, h, d), col, k); }
  cyl(mat, x, y, z, r0, r1, h, col = 0xffffff, seg = 12, k = 1, rx = 0, rz = 0) { const q = r0 ? r1 / r0 : 1, s = r0 || r1; return this.geom(mat, geo(`cyl${q.toFixed(3)}_${seg}_${r0 ? 1 : 0}`, () => new THREE.CylinderGeometry(r0 ? q : 1, r0 ? 1 : 0, 1, seg).translate(0, 0.5, 0)), this.local(x, y, z, rx, 0, rz, s, h, s), col, k); }
  cone(mat, x, y, z, r, h, col, seg = 10, k = 1) { return this.geom(mat, geo(`cone${seg}`, () => new THREE.ConeGeometry(1, 1, seg).translate(0, 0.5, 0)), this.local(x, y, z, 0, seg === 4 ? Math.PI / 4 : 0, 0, r, h, r), col, k); }
  ball(mat, x, y, z, r, col, k = 1, sy = 1, seg = 12) { return this.geom(mat, geo(`ball${seg}`, () => new THREE.SphereGeometry(1, seg, Math.max(6, seg * 0.7 | 0))), this.local(x, y, z, 0, 0, 0, r, r * sy, r), col, k); }
  torus(mat, x, y, z, r, t, col, k = 1, ry = 0, rx = 0, seg = 32) { return this.geom(mat, geo(`tor${(t / r).toFixed(3)}_${seg}`, () => new THREE.TorusGeometry(1, t / r, 8, seg)), this.local(x, y, z, rx, ry, 0, r, r, r), col, k); }
  // Gable roof: ridge along z.
  roof(mat, x, y, z, w, h, d, col, ry = 0) {
    return this.geom(mat, geo('roof', () => {
      const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0, 1, 0.5], A = [-0.5, 0, -0.5], B = [0.5, 0, -0.5], D = [0, 1, -0.5];
      const g = buffers({ position: [a, b, c, B, A, D, b, B, D, b, D, c, A, a, c, A, c, D].flat() }); g.computeVertexNormals(); return g;
    }), this.local(x, y, z, 0, ry, 0, w, h, d), col);
  }
  // Four textured walls plus a snowy roof. uv is in metres so windows keep their size everywhere.
  building(kind, x, y, z, w, h, d, col = 0xffffff, ry = 0, o = {}) {
    const o2 = this.buf('f_' + kind), tw = o.tw || 14, th = o.th || 14, off = ((x * 7 + z * 3) | 0) % 4 / 4, mx = this.local(x, y, z, 0, ry, 0).clone(); C.set(col);
    const S = [[-w / 2, d / 2, w / 2, d / 2, 0, 1], [w / 2, d / 2, w / 2, -d / 2, 1, 0], [w / 2, -d / 2, -w / 2, -d / 2, 0, -1], [-w / 2, -d / 2, -w / 2, d / 2, -1, 0]];
    S.forEach(([x0, z0, x1, z1, nx, nz], si) => {
      const L = Math.hypot(x1 - x0, z1 - z0), u1 = Math.max(1, Math.round((L / tw) * 4)) / 4, v1 = Math.max(1, Math.round((h / th) * 4)) / 4;
      const q = [[x0, 0, z0, 0, 0], [x1, 0, z1, u1, 0], [x1, h, z1, u1, v1], [x0, 0, z0, 0, 0], [x1, h, z1, u1, v1], [x0, h, z0, 0, v1]]; N3.getNormalMatrix(mx); const n = new THREE.Vector3(nx, 0, nz).applyMatrix3(N3).normalize();
      for (const p of q) { V.set(p[0], p[1], p[2]).applyMatrix4(mx); o2.p.push(V.x, V.y, V.z); o2.n.push(n.x, n.y, n.z); const s = p[1] ? 1 : 0.55; o2.c.push(C.r * s, C.g * s, C.b * s); o2.t.push(p[3] + off + si * 0.25, p[4] + (o.voff || 0)); }
    });
    if (!o.noroof) { const m0 = this.m.clone(); this.m.copy(mx); if (o.gable) { this.roof('plain', 0, h, 0, w + 0.6, o.gable, d + 0.6, 0x4a2d28); this.roof('snow', 0, h + 0.28, 0, w + 0.3, o.gable, d + 0.7, 0xffffff); } else { this.box('snow', 0, h, 0, w + 0.7, 0.55, d + 0.7); this.box('plain', 0, h - 0.35, 0, w + 0.5, 0.4, d + 0.5, 0xcfc8ba); } this.m.copy(m0); }
    return this;
  }
  light(x, y, z, size, col, k = 1, tw = -1) { V.set(x, y, z).applyMatrix4(this.m); C.set(col); this.pts.p.push(V.x, V.y, V.z); this.pts.c.push(C.r * k, C.g * k, C.b * k); this.pts.a.push(size, tw); return this; }
  // A sagging string of fairy lights between two local points.
  string(a, b, n = 14, sag = 1, cols = [0xffd28a], size = 0.22, k = 1.6) { for (let i = 0; i <= n; i++) { const t = i / n; this.light(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t, size, cols[i % cols.length], k, Math.random()); } return this; }
  build(group, shadow = true) {
    for (const k in this.b) {
      const o = this.b[k]; if (!o.p.length) continue;
      for (const ids of cellsOf(o)) { const q = pack(o, ids, UVS.has(k)); q.computeBoundingSphere(); for (const a of [q.index, ...Object.values(q.attributes)]) a.onUpload(freed); const m = new THREE.Mesh(q, M[k]); m.name = k; m.userData.cell = true; m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k !== 'glow'; group.add(m); }
    }
    if (this.pts.p.length) group.add(points(this.pts.p, this.pts.c, this.pts.a));
    for (const k in this.b) { const o = this.b[k], l = POOL[k] ||= []; for (const q in o) o[q].length = 0; l.push(o); l.sort((a, b) => a.p.a.length - b.p.a.length); }
    this.b = {}; this.pts = { p: [], c: [], a: [] }; return group;
  }
}
// A plane with its own canvas texture: signs, banners, screens.
export function sign(texture, w, h, { glow = 0, two = true, rough = 0.8 } = {}) {
  const m = glow ? new THREE.MeshBasicMaterial({ map: texture, side: two ? THREE.DoubleSide : THREE.FrontSide, transparent: true, color: new THREE.Color(glow, glow, glow) }) : new THREE.MeshStandardMaterial({ map: texture, side: two ? THREE.DoubleSide : THREE.FrontSide, roughness: rough, transparent: true, alphaTest: 0.05 });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
