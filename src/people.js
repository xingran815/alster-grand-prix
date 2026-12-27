// People: crowds beside the road and runners on it. Scanned bodies in winter clothes, moved on the GPU.
// Every person is a row in a small data texture; a mesh per body and level of detail only lists who to draw.
import { bytes, clamp } from './util.js';
import { casts } from './lean.js';
import { pen, once } from './textures.js';
import * as THREE from '../vendor/three.module.min.js';
import { U, Q, buffers, send } from './gfx.js';
import { moves, held, pivot, PIVOTS } from './moves.js';

const S = {}, V = new THREE.Vector3(), C = new THREE.Color(), H = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ROWW = 128, TX = 7, GROUPS = 48; // people per row of the data texture, texels per person
const REACH = [[0, 9, 24, 140], [7, 18, 36, 260], [9.5, 24, 44, 420]], TRIS = [70e3, 220e3, 380e3]; // per quality: how far each level of detail goes, and the most triangles

async function image(url, half, srgb) {
  let t; try {
    const b = await (await fetch(url)).blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }; let im = await createImageBitmap(b, o);
    if (half) { const s = await createImageBitmap(im, { ...o, imageOrientation: 'none', resizeWidth: im.width / 2, resizeHeight: im.height / 2, resizeQuality: 'high' }); im.close(); im = s; }
    t = once(new THREE.Texture(im)); t.flipY = false;
  } catch (e) { t = await new THREE.TextureLoader().loadAsync(url); }
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let loading;
// The player as people see them: place and how thrilling the ride is just now (0..1.3); level direction, speed, joy after a goal (0..1).
export const PLAYER = { p: { value: new THREE.Vector4(0, -1e4, 0, 0) }, d: { value: new THREE.Vector4(0, 1, 0, 0) } };
export function loadPeople(base = 'assets/people/') { return loading || (loading = load(base)); }
async function load(base) {
  const q0 = !Q.big, [J, bin, photo, photoN, cloth, far, farN] = await Promise.all([fetch(base + 'people.json').then((r) => r.json()), bytes(base + 'people.bin').then((b) => b.buffer), image(base + 'photo.webp', q0, true), image(base + 'photo_n.jpg', q0), image(base + 'cloth.jpg', q0), image(base + 'far.webp', q0, true), image(base + 'far_n.jpg', q0)]);
  const b = J.bin, n = b.verts, dv = new DataView(bin), pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), jo = new Uint8Array(n * 4), we = new Uint8Array(n * 4), mi = new Uint8Array(n * 4), u8 = new Uint8Array(bin);
  for (let i = 0, o = 0; i < n; i++, o += b.stride) { for (let k = 0; k < 3; k++) { pos[i * 4 + k] = dv.getInt16(o + k * 2, true); nor[i * 4 + k] = dv.getInt8(o + 8 + k); } uv[i * 2] = dv.getUint16(o + 12, true); uv[i * 2 + 1] = dv.getUint16(o + 14, true); for (let k = 0; k < 4; k++) { jo[i * 4 + k] = u8[o + 16 + k]; we[i * 4 + k] = u8[o + 20 + k]; mi[i * 4 + k] = u8[o + 24 + k]; } }
  const index = new Uint16Array(bin, b.index, b.nindex);
  S.geo = ([v0, vn, i0, ni]) => { const g = new THREE.BufferGeometry(), at = (name, a, w, norm) => g.setAttribute(name, new THREE.BufferAttribute(a.slice(v0 * w, (v0 + vn) * w), w, norm)); at('position', pos, 4, false); at('normal', nor, 4, true); at('uv', uv, 2, true); at('aJ', jo, 4, false); at('aW', we, 4, true); at('aM', mi, 4, false); g.setIndex(new THREE.BufferAttribute(index.slice(i0, i0 + ni), 1)); g.userData.tris = ni / 3; return g; };
  const mv = moves(J, new Int16Array(bin, b.anim, b.frames * J.bones * 8)), an = new THREE.DataTexture(mv.data, J.bones * 2, mv.frames, THREE.RGBAIntegerFormat, THREE.ShortType); an.internalFormat = 'RGBA16I'; an.minFilter = an.magFilter = THREE.NearestFilter; an.needsUpdate = true;
  S.u = { pAnim: { value: an }, pPhoto: { value: photo }, pPhotoN: { value: photoN }, pCloth: { value: cloth }, pFar: { value: far }, pFarN: { value: farN }, pDigits: { value: digits() }, uTime: U.time, uCheer: U.cheer, uNight: U.night, uP: PLAYER.p, uD: PLAYER.d, pG: { value: new Float32Array(GROUPS * 4) }, pJ: { value: PIVOTS }, pRun: { value: ['m', 'f'].flatMap((k) => J.anims[k].run) } };
  S.J = J; S.cast = J.cast.map((c, i) => ({ ...c, i, geo: c.lod.map((l) => S.geo(l)) })); S.stand = S.cast.filter((c) => !c.run); S.runners = S.cast.filter((c) => c.run); S.u.pSk = { value: S.cast.map((c) => cheek(c.geo[0])) }; S.props = {}; for (const k in J.props) S.props[k] = S.geo(J.props[k]); for (const x of 'mf') { S.props['cup_' + x] = inHand(J, mv.data, x, 'cup', new THREE.CylinderGeometry(0.044, 0.034, 0.12, 12).translate(0, 0.03, 0)); S.props['bell_' + x] = inHand(J, mv.data, x, 'ring', new THREE.CylinderGeometry(0.035, 0.085, 0.15, 12).translate(0, 0.05, 0.03)); S.props['bag_' + x] = inHand(J, mv.data, x, 'bag', new THREE.SphereGeometry(1, 12, 8).scale(0.31, 0.11, 0.19).translate(0.17, 0.09, 0.05)); }
  pivot(mv.data, J.bones); an.needsUpdate = true;
}
function inHand(J, data, sex, clip, g) { // a small thing of one colour, held in the right hand
  g = g.toNonIndexed(); const n = g.attributes.position.count, h = held(J, data, sex, clip, g.attributes.position.array, g.attributes.normal.array), o = new THREE.BufferGeometry(), at = (k, a, w, norm) => o.setAttribute(k, new THREE.BufferAttribute(a, w, norm)), four = (l, k) => Int16Array.from({ length: n * 4 }, (_, i) => (i % 4 < 3 ? Math.round(l[(i >> 2) * 3 + (i % 4)] * k) : 0));
  at('position', four(h.P, 12000), 4, false); at('normal', new Int8Array(four(h.N, 127)), 4, true); at('uv', new Uint16Array(n * 2), 2, true); at('aJ', Uint8Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 16)), 4, false); at('aW', Uint8Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 255)), 4, true); at('aM', Uint8Array.from({ length: n * 4 }, (_, i) => [255, 255, 15, 0][i % 4]), 4, false); o.setIndex(Array.from({ length: n }, (_, i) => i)); o.userData.tris = n / 3; return o;
}
// Spot on the cheek in the photo: bare arms and legs take their colour from it.
function cheek(g) { const p = g.attributes.position, m = g.attributes.aM, j = g.attributes.aJ, uv = g.attributes.uv; let top = 0, best = 1e9, k = 0; for (let i = 0; i < p.count; i++) if (j.getX(i) === 5 && m.getZ(i) === 0) top = Math.max(top, p.getY(i) / 12000); top = Math.min(top, 1.8); for (let i = 0; i < p.count; i++) if (m.getZ(i) === 0 && j.getX(i) === 5) { const d = Math.hypot(p.getX(i) / 12000 - 0.045, p.getY(i) / 12000 - top + 0.15, p.getZ(i) / 12000 - 0.09); if (d < best) { best = d; k = i; } } return new THREE.Vector2(uv.getX(k), uv.getY(k)); }
const SUMMER = [16, 17, 18, 19, 3, 16, 6, 17, 10, 2, 19, 8, 18, 17, 9, 19]; // who can go without a coat, by their place in the cast
function digits() { const g = pen(512, 64); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#15171c'; g.font = '700 62px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) g.fillText(i, i * 51.2 + 25.6, 35); const t = new THREE.CanvasTexture(g.canvas); t.anisotropy = 4; return t; }

// ---- Shaders
const ROW = `vec4 pRow(int k){ int i=int(aId+.5); return texelFetch(pData,ivec2((i%${ROWW})*${TX}+k,i/${ROWW}),0); }`;
const SHORTS = '\n#define SHORTS(c,s) (c>15.5||fract(s*29.)<.6?.50:.0)\n'; // up to where the legs are bare in summer
// People give way and look up. MOVE finds where somebody stands now, EYES how much they notice the player.
// F: what they do (0 on their own, 1 step off the road, 2 act when told, 3 raise a light, 4 hold out a hand, 5 on the tiers, 6 quiet tiers, 7 runner), their group, their way off the road
const MOVE = `uniform vec4 pG[${GROUPS}],uP,uD; float pAng(float a,float b,float k){ return a+(mod(b-a+3.14159,6.28318)-3.14159)*k; }
void move(vec4 B,vec4 E,vec4 F,float seed,inout vec3 pos,inout float yaw,out float q,out float way){ q=0.; way=0.; if(F.x<.5||F.x>1.5) return; vec4 G=pG[int(F.y+.5)]; float s1=fract(seed*91.7), yr=atan(F.z,F.w); q=clamp(G.x*1.2-.2*s1,0.,1.); float u=mix(q,q*q*(3.-2.*q),.5); way=u*length(F.zw);
  pos+=vec3(F.z,0.,F.w)*u+vec3(sin(yaw),0.,cos(yaw))*G.z*E.z; pos.y+=G.w*smoothstep(.80,.92,q); yaw=pAng(pAng(yaw,yr+1.5708*(1.-G.y),smoothstep(0.,.12,q)),yr+3.14159,smoothstep(.86,1.,q)); }
// x: turns to the player, y: joins in, z: leans back. p: from the person across to the line of the kart
vec3 eyes(vec3 pos,float seed,float md,float walks,out vec2 to,out vec2 p){ to=uP.xz-pos.xz; float al=-dot(to,uD.xy), j=(fract(seed*17.3)-.5)*12.; p=to+uD.xy*al; float la=length(p), h=fract(seed*43.7)*.9; if(abs(uP.y-pos.y)>9.) return vec3(0.);
  float n=smoothstep(54.,28.,al+j)*smoothstep(-15.,-5.,al)*smoothstep(26.,14.,la), k=n*smoothstep(h,h+.2,uP.w)*step(walks,.01); if(md==3.) k=smoothstep(40.,20.,al+j*.8)*smoothstep(-14.,-4.,al)*smoothstep(30.,22.,la); else if(md==4.||md==1.) k=smoothstep(48.,26.,al+j*.6)*smoothstep(-18.,-7.,al); else if(md==7.) k=smoothstep(15.,8.,al)*smoothstep(-6.,-2.,al)*smoothstep(5.,3.6,la);
  return vec3(n,k,smoothstep(3.,1.3,la)*smoothstep(11.,3.,al)*smoothstep(-7.,-1.,al)*min(1.,uD.z/14.)*(md==4.||md==1.?.45:1.)); }`;
const VERT_PARS = (w) => SHORTS + `
attribute vec4 aJ,aW,aM; attribute float aId; uniform sampler2D pData; uniform highp isampler2D pAnim; uniform float uTime,uCheer;
varying vec2 vU; varying vec3 vRest; flat varying vec4 vCo,vHa; flat varying vec3 vFw; varying vec3 vM; flat varying float vPart;
#ifdef PROP
flat varying vec2 pCell; uniform vec2 pGrid;
#endif
${ROW}
${MOVE}
const float TW[28]=float[28](0.,.12,.24,.36,.55,.68,.36,.36,.36,.36,.36,.36,.36,.36,.36,.36,.36,.36,.36,.36,0.,0.,0.,0.,0.,0.,0.,0.);
uniform vec4 pRun[2]; uniform vec3 pJ[28]; float gTw=0.;
vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void pose(vec3 cl,float t,vec3 P,vec3 N,out vec3 oP,out vec3 oN){ // cl: first frame, frames, frames a second
  float f=mod(t*cl.z,cl.y); int a=int(f), b=a+1>=int(cl.y+.5)?0:a+1; float k=f-float(a); int f0=int(cl.x+.5); a+=f0; b+=f0; oP=vec3(0.); oN=vec3(0.); float s=0., tw=0.;
  for(int i=0;i<${w};i++){ float w=aW[i]; if(w<=0.) continue; int j=int(aJ[i]+.5)*2; vec4 q=vec4(texelFetch(pAnim,ivec2(j,a),0)), r=vec4(texelFetch(pAnim,ivec2(j,b),0)); if(dot(q,r)<0.) r=-r; q=normalize(mix(q,r,k)); vec3 p=mix(vec3(texelFetch(pAnim,ivec2(j+1,a),0).xyz),vec3(texelFetch(pAnim,ivec2(j+1,b),0).xyz),k)/8191.; oP+=w*(qr(q,P-pJ[j>>1])+p); oN+=w*qr(q,N); s+=w; tw+=w*TW[j>>1]; }
  oP/=s; tw*=gTw/s; float cw=cos(tw), sw=sin(tw); oP.xz=vec2(cw*oP.x+sw*oP.z,cw*oP.z-sw*oP.x); oN.xz=vec2(cw*oN.x+sw*oN.z,cw*oN.z-sw*oN.x); oN=normalize(oN); }
void person(out vec3 oP,out vec3 oN){
  vec4 A=pRow(0),B=pRow(1),D=pRow(4),E=pRow(5); vCo=pRow(2); vHa=pRow(3); vPart=floor(aM.z+.5); vU=uv; vM=vec3(aM.xy/255.,0.);
  vec3 P=position/12000., N=normal; vRest=P; if(vCo.w>5.){ float ci=floor(vCo.w-10.), nk=ci<8.||ci==17.||ci==19.?1.47:1.54; if(vPart==1.){ P-=N*mix(.028,.020,step(.27,abs(P.x))); if(P.y>nk&&abs(P.x)<.16) P.y=nk+(P.y-nk)*.12; } else if(vPart==4.&&P.y<.50&&P.y>.10&&SHORTS(ci,vHa.w)>.4){ float q=sign(P.x)*.105, w=mix(.78,.62,smoothstep(.36,.12,P.y)); P.x=q+(P.x-q)*w; P.z*=w; } else if(vPart==3.||vPart==8.) P=vec3(0.,1.2,0.); } /* summer: a thin shirt or dress, no scarf */ float seed=vHa.w;
  // nobody is quite like the next: face, build
  vec3 h=fract(seed*vec3(13.7,29.3,47.9))-.5; float hd=aJ.x==5.?aW.x:0.; if(vPart<9.5){ vec3 c=vec3(0.,1.60,.03); P=c+(P-c)*(1.+hd*h*vec3(.13,.10,.10)); P+=N*(1.-hd)*(vPart==1.?h.x*.016+.002:0.); }
  float t=uTime+vCo.w*97., e=B.w*(.35+uCheer)*(.62+.38*sin(uTime*.45+vCo.w*50.)), k=smoothstep(.49,.53,e); if(B.w<-1.5) k=1.; else if(B.w<0.) k=smoothstep(.60,.70,sin(uTime*.23+vCo.w*60.));
  vec4 F=pRow(6); float yaw=B.x, md=F.x, q, way; vec3 pos=A.xyz; move(B,E,F,seed,pos,yaw,q,way);
  vec2 to,sd; vec3 ey=eyes((modelMatrix*vec4(pos,1.)).xyz,seed,md,E.w,to,sd);
  float ts=B.w<-2.5?-3.-B.w:t*B.z; vec4 c1=vec4(D.xyz,ts), c2=vec4(E.xy,D.w,ts); if(B.w<-2.5) k=0.;
  if(md==1.){ // off the road at a run, the steps follow the way covered; there a hand held out
    float go=smoothstep(0.,.1,q)*smoothstep(1.,.9,q); vec4 rn=pRun[A.w>7.5?0:1]; rn.w=way/(rn.w*B.y); c1.w=pG[int(F.y+.5)].z+vCo.w*9.; if(q<.5){ c2=rn; k=go; } else { c1=rn; k=1.-go; } }
  else if(md==2.){ float g=pG[int(F.y+.5)].x; k=smoothstep(0.,.08,g)*smoothstep(1.,.92,g); c2.w=g*(E.y-1.)/D.w; } else k=max(k,ey.y);
  if(ey.x>0.){ vec2 td=to+sd/max(length(sd),.1)*3.; float a=atan(td.x,td.y)-yaw-atan(modelMatrix[2].x,modelMatrix[2].z); a=mod(a+3.14159,6.28318)-3.14159; gTw=clamp(a,-1.8,1.8)*(1.-smoothstep(2.,2.8,abs(a)))*ey.x*(md==1.?smoothstep(.95,1.,q):1.); }
  if(k<=.001) pose(c1.xyz,c1.w,P,N,oP,oN); else if(k>=.999) pose(c2.xyz,c2.w,P,N,oP,oN); else { vec3 p2,n2; pose(c1.xyz,c1.w,P,N,oP,oN); pose(c2.xyz,c2.w,P,N,p2,n2); oP=mix(oP,p2,k); oN=normalize(mix(oN,n2,k)); }
#ifdef PROP
  if(md==4.&&F.y>-.5&&pG[int(F.y+.5)].x>.5) pos.y-=99.; /* handed over */
  if(E.w<-.5){ float z=mix(.62,1.12,fract(seed*37.)), up=mix(-.22,.20,fract(seed*53.)); if(vPart==11.){ vec2 k=vU-.5; oP.x-=k.x*(1.-z*mix(.85,1.25,fract(seed*71.))); oP.y-=k.y*.72*(1.-z)-up; } else if(oP.y>1.75) oP.y+=up; }
#endif
  float go=0.; if(E.w>0.){ float L=max(E.z,.5), s=mod(t*B.z*E.w,2.*L); go=s<L?s:2.*L-s; yaw+=3.14159*(s<.5?1.-(.5+s):s<L-.5?0.:s<L+.5?(s-L+.5):s<2.*L-.5?1.:1.-(s-2.*L+.5)); }
  float c=cos(yaw), s=sin(yaw), c0=cos(B.x), s0=sin(B.x); mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c); oP=R*oP*B.y+pos+vec3(s0,0.,c0)*go; if(ey.z>0.) oP.xz-=sd/max(length(sd),.1)*ey.z*.34*pow(max(0.,oP.y-pos.y)/1.7,1.5); oN=R*oN; vFw=vec3(s,0.,c); vM.z=position.y/12000.;
#ifdef PROP
  float si=max(0.,-E.w-1.); pCell=vec2(mod(si,pGrid.x)/pGrid.x,1.-(floor(si/pGrid.x)+1.)/pGrid.y);
#endif
}`;
const FRAG_PARS = SHORTS + `
varying vec2 vU; varying vec3 vRest; flat varying vec4 vCo,vHa; flat varying vec3 vFw; varying vec3 vM; flat varying float vPart; uniform sampler2D pPhoto,pPhotoN,pCloth,pDigits; uniform vec2 pSk[20]; uniform float uNight; float pRough,pSkin,pSheen; vec3 pN;
mat3 pTan(vec3 e,vec3 n,vec2 u){ vec3 q0=dFdx(e),q1=dFdy(e); vec2 s0=dFdx(u),s1=dFdy(u); vec3 a=cross(q1,n),b=cross(n,q0); vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); float k=d<1e-20?0.:inversesqrt(d); return mat3(T*k,B*k,n); }`;
const ALBEDO = `
  vec3 vm=clamp(vM,vec3(0.),vec3(1.,1.,3.)); vec2 gx=dFdx(vU), gy=dFdy(vU); float pt=floor(vPart+.5); pSkin=0.; pSheen=0.; pRough=.85; pN=vec3(0.,0.,1.); vec3 al; float seed=vHa.w;
  if(pt==0.||pt==4.||pt==5.||pt==6.||pt==7.||pt==9.){ vec4 c=textureGrad(pPhoto,vU,gx,gy), n=textureGrad(pPhotoN,vU,gx,gy); al=c.rgb; pN=vec3(n.xy*2.-1.,0.); float lu=dot(al,vec3(.3,.6,.1));
    if(pt==0.){ pSkin=1.; al*=mix(vec3(.90,.86,.84),vec3(1.06,1.03,1.02),fract(seed*7.3)); al=mix(al,al*vec3(1.10,.90,.88),.5*fract(seed*3.1)); pRough=.62-n.b*.34; }
    else if(pt==5.){ if(c.a<.42) discard; al*=mix(.55,1.15,fract(seed*5.7)); pRough=.55; }
    else if(pt==7.){ pRough=.12; al*=.9; }
    else if(pt==6.){ al=(fract(seed*17.)<.6?vec3(.018,.019,.022):vHa.rgb*.6)*clamp(lu*2.6,.35,1.4); pRough=.9; pN*=.6; pSheen=.5; }
    else if(pt==9.){ float l=mix(1.,clamp(lu*3.2+.55,.45,1.25),.14); bool top=vRest.y>.885; if(top){ al=vCo.rgb*l; al=mix(al,vHa.rgb*l,step(abs(abs(vRest.x)-.19+.25*(vRest.y-1.3)),.012)*step(1.1,vRest.y)); } else al=(fract(seed*19.)<.75?vec3(.016,.017,.022):vHa.rgb*.35)*l; pRough=.6; pSheen=.25; pN*=.8;
      vec2 b=(vRest.xy-vec2(0.,1.27))/vec2(.115,.085); if(top&&vRest.z>.02&&abs(b.x)<1.&&abs(b.y)<1.){ al=vec3(.82); pRough=.5; if(b.y>.62) al=vHa.rgb; vec2 q=vec2((b.x*.5+.5)*1.12-.06,(b.y*.5+.5)/.62-.12); float k=floor(q.x*4.); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ float d=floor(fract(seed*pow(10.,k)*3.17)*10.); al*=texture2D(pDigits,vec2((d+fract(q.x*4.)*.8+.1)/10.,q.y)).rgb; } } }
    else { al*=mix(vec3(.55,.56,.60),vec3(1.05),fract(seed*11.)); pRough=.88; pSheen=.15; }
  } else { vec4 c=textureGrad(pCloth,vU,gx,gy); vec2 n=c.xy*2.-1.; float l=c.b*2.; pN=vec3(n,0.); l=mix(l,l*l,.35);
    if(pt==1.){ al=vCo.rgb*(.82+.36*fract(seed*23.))*(fract(seed*61.)<.35?.5:1.)*l*mix(.12,1.,vm.y); if(vU.y>.75){ pRough=.54; pSheen=.12; } else if(vU.y>.5){ pRough=.95; pSheen=.7; } else { pRough=.74; pSheen=.2; } }
    else if(pt==2.){ al=vHa.rgb*l; pRough=.95; pSheen=.8; }
    else if(pt==3.){ vec3 k=fract(seed*31.)<.45?vHa.rgb:fract(seed*31.)<.75?mix(vCo.rgb,vec3(.55,.5,.42),.7):vec3(.09,.09,.10); if(fract(seed*41.)<.35) k=mix(k,vec3(.62,.6,.54),step(.5,fract(vU.y*48.))); al=k*l; pRough=.95; pSheen=.8; }
    else { al=vm.y<.5?vec3(.02,.019,.018)*l:mix(vec3(.30,.22,.15),vec3(.42,.38,.33),fract(seed*9.))*l; pRough=vm.y<.5?.35:.95; pSheen=vm.y<.5?0.:.8; } }
  if(vCo.w>5.&&pt>.5&&pt<9.5){ float ax=abs(vRest.x), y=vRest.y; vec4 c=textureGrad(pCloth,vU,gx,gy); float hem=SHORTS(floor(vCo.w-10.),seed); bool leg=(pt==4.||pt==9.)&&ax<.3&&y<hem&&y>.10;
    if(pt==6.||(pt==1.||pt==9.||pt==4.)&&ax>.335+.05*fract(seed*83.)&&y<1.42||leg){ al=textureLod(pPhoto,pSk[int(vCo.w-9.5)],3.).rgb*mix(.86,1.,vm.x); al=mix(vec3(dot(al,vec3(.3,.6,.1))),al,.78); pSkin=.6; pRough=.55; pSheen=0.; pN*=.12; }
    else if(pt==1.||pt==9.&&y>.885){ float l=pt==1.?mix(1.,c.b*2.,.35):1.; al=vCo.rgb*l; float w=fract(seed*61.); if(w<.22) al=mix(al,vec3(.85),step(.5,fract(y*15.))); else if(w<.36) al=mix(al,vHa.rgb,step(.62,fract(y*24.+sin(vRest.x*70.)*.5)*fract(ax*19.+.3)*1.7)); pRough=.9; pSheen=.2; }
    else if((pt==4.||pt==9.)&&y>.13){ float w=fract(seed*37.); al=(w<.4?vec3(.10,.17,.30):w<.7?vec3(.62,.54,.40):w<.85?vec3(.75):vCo.rgb*.5)*(.75+.5*c.b); pRough=.9; pSheen=.2; }
    else if(pt==2.){ al=vHa.rgb*(.72+.28*step(.35,fract(vRest.y*110.)))*c.b*2.; pSheen=0.; } }
  #ifdef PROP
  pN=vec3(0.,0.,1.); pSheen=0.; if(pt==10.){ al=vec3(.42,.29,.17)*(.8+.3*sin(vRest.y*160.+sin(vRest.x*300.))); pRough=.8; }
  else if(pt==12.){ al=mix(vec3(.45,.03,.03),vec3(.03,.07,.20),step(.5,fract(seed*3.))); float r=fract(vU.x*6.); al=mix(al,vec3(.8,.76,.66),step(abs(vU.y-.55),.10)*step(.3,r)); pRough=.22; }
  else if(pt==13.){ al=vec3(.10,.015,.012); pRough=.1; }
  else if(pt==14.){ float r=floor(vU.x*10.); al=mix(vec3(.9,.55,.12),mix(vHa.rgb,vec3(.9,.8,.5),.3),step(.5,fract(r*.5))); pRough=.8; }
  else if(pt==15.){ al=vHa.rgb; pRough=.3; }
  else if(pt==11.){ al=vm.y>.5?texture2D(pSigns,(vU*.985+.0075)/pGrid+pCell).rgb:vec3(.44,.33,.21); pRough=.85; }
  #endif
  if(pt==1.||pt==2.||pt==3.) al=mix(vec3(dot(al,vec3(.25,.65,.1))),al,.86);
  float ao=vm.x*vm.x; diffuseColor.rgb=al*mix(.62,1.,ao);`;
function person(o) { // o: weights, prop, signs
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: o.lod === 0 || o.prop ? THREE.DoubleSide : THREE.FrontSide }), def = (o.prop ? '#define PROP\n' : '') ;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, S.u, o.u);
    s.vertexShader = def + s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS(o.w)).replace('#include <beginnormal_vertex>', 'vec3 pP,pNo; person(pP,pNo); vec3 objectNormal=pNo;').replace('#include <begin_vertex>', 'vec3 transformed=pP;');
    let f = s.fragmentShader.replace('#include <common>', def + '#include <common>\n' + FRAG_PARS + (o.prop ? '\nflat varying vec2 pCell; uniform vec2 pGrid; uniform sampler2D pSigns;' : '')).replace('#include <map_fragment>', ALBEDO).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=pRough;')
      .replace('#include <normal_fragment_maps>', `if(pt<9.5&&(pN.x!=0.||pN.y!=0.)){ vec2 q=pN.xy*${o.w > 2 ? '1.15' : '.9'}; normal=normalize(pTan(-vViewPosition,normal,vU)*vec3(q,sqrt(max(.05,1.-dot(q,q))))); }`);
    s.fragmentShader = light(f, o.prop ? 'if(pt==14.) totalEmissiveRadiance+=al*vec3(1.6,1.05,.5)*(.25+1.6*uNight); if(pt==11.&&vM.y>.5) totalEmissiveRadiance+=al*(.10+.22*uNight);' : '');
  }; m.customProgramCacheKey = () => 'person' + o.w + (o.prop || ''); return m;
}
// Light on people, near and far alike: skin lets light bleed round the edge, wool glows at grazing angles, street lamps shine down from the road.
const light = (f, extra) => f.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directSpecular += irradiance *', 'reflectedLight.directSpecular += dotNL * directLight.color *').replace('vec3 irradiance = dotNL * directLight.color;', 'float rNL=dot(geometryNormal,directLight.direction); vec3 irradiance=mix(vec3(dotNL),clamp((rNL+vec3(.42,.16,.10))/(1.+vec3(.42,.16,.10)),0.,1.),pSkin)*directLight.color;'))
  .replace('#include <emissivemap_fragment>', `{ vec3 wn=inverseTransformDirection(normal,viewMatrix); vec3 lw=normalize(vFw*.75+vec3(.25,.95,.1)); float d=clamp(dot(wn,lw)*.62+.38,0.,1.); float hy=smoothstep(-.2,1.3,vM.z); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.42)*uNight*ao*mix(.45,1.,hy)*(.07+.86*d*d)*mix(vec3(1.),vec3(1.12,.94,.86),pSkin); ${extra} }`)
  .replace('#include <aomap_fragment>', '{ float hy=mix(.55,1.,smoothstep(-.1,1.2,vM.z)), a=ao*hy; reflectedLight.indirectDiffuse*=a; reflectedLight.indirectSpecular*=a; float fz=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.); reflectedLight.indirectDiffuse+=reflectedLight.indirectDiffuse*fz*pSheen*1.6; reflectedLight.directDiffuse*=1.+fz*pSheen*.8; }');
function shadowMat() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, S.u, m.userData.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS(2)).replace('#include <begin_vertex>', 'vec3 pP,pNo; person(pP,pNo); vec3 transformed=pP;'); }; m.customProgramCacheKey = () => 'personshadow'; return m; }
// Far away: flat pictures taken from eight sides, still lit by their stored normals.
function farMat(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9 }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, S.u, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aId; uniform sampler2D pData; uniform float uTime,uCheer; varying vec2 vU; flat varying vec4 vCo,vHa; flat varying vec3 vFw,vR,vT; varying vec3 vM;\n${ROW}\n${MOVE}`)
      .replace('#include <beginnormal_vertex>', `vec4 A=pRow(0),B=pRow(1); vCo=pRow(2); vHa=pRow(3); vec4 E=pRow(5),F=pRow(6); vec3 pos=A.xyz; float yaw=B.x,q,way; move(B,E,F,vHa.w,pos,yaw,q,way); vec2 kt,sd; vec3 ey=eyes(pos,vHa.w,F.x,E.w,kt,sd); vec3 to=cameraPosition-(modelMatrix*vec4(pos,1.)).xyz; to.y=0.; to=normalize(to); vec3 rt=vec3(to.z,0.,-to.x); vR=rt; vT=to; vFw=vec3(sin(yaw),0.,cos(yaw)); float an=atan(to.x,to.z)-yaw; float dir=mod(floor(an/.785398+.5),8.);
        float e=B.w*(.35+uCheer)*(.62+.38*sin(uTime*.45+vCo.w*50.)); float ps=E.w<-.5?3.:((e>.5||B.w<-1.5)?1.+step(0.,sin(uTime*2.4+vCo.w*70.)):0.); float hop=ps>0.&&ps<3.?abs(sin(uTime*3.+vCo.w*30.))*.05:0.;
        if(F.x>4.5){ vec2 w2=pos.xz-uP.xz; float al=dot(w2,uD.xy)+(fract(vHa.w*17.3)-.5)*7., w=smoothstep(30.,14.,al)*smoothstep(-16.,-2.,al)*step(dot(w2,w2),22500.)*min(1.,uD.z/8.); if(F.x>5.5){ if(w>.35+.4*fract(vHa.w*9.1)) ps=3.; } else { if(w>.3) ps=3.; hop+=w*.32+uD.w*.38*abs(sin(uTime*(6.+2.*fract(vHa.w*31.))+vCo.w*40.)); if(uD.w>.2) ps=1.+step(0.,sin(uTime*5.+vCo.w*70.)); } } // the wave runs along with the kart
        else if(ps<.5&&ey.y>.5) ps=F.x>2.5&&F.x<3.5?3.:1.+step(0.,sin(uTime*2.4+vCo.w*70.)); vec3 objectNormal=vec3(0.,1.,0.);`)
      .replace('#include <begin_vertex>', 'vec3 transformed=pos+(rt*position.x*1.2+vec3(0.,position.y*2.4-.05+hop,0.))*B.y; float cl=A.w*32.+ps*8.+dir; vU=(vec2(mod(cl,32.),15.-floor(cl/32.))+vec2(position.x+.5,position.y))/vec2(32.,16.); vM=vec3(1.,1.,position.y*2.4);');
    s.fragmentShader = light(s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU; flat varying vec4 vCo,vHa; flat varying vec3 vFw,vR,vT; varying vec3 vM; uniform sampler2D pFar,pFarN; uniform float uNight; float pSkin,pSheen;')
      .replace('#include <map_fragment>', 'vec4 c=texture2D(pFar,vU); if(c.a<.4) discard; c.rgb/=c.a; vec4 n=texture2D(pFarN,vU); float cm=clamp(n.b*2.-1.,0.,1.), hm=clamp(1.-n.b*2.,0.,1.), ao=1.; pSkin=0.; pSheen=.3; float seed=vHa.w; vec3 al=c.rgb; al=mix(al,vCo.rgb*(.82+.36*fract(seed*23.))*(fract(seed*61.)<.35?.5:1.)*c.g*2.,cm); al=mix(al,vHa.rgb*c.g*2.,hm); diffuseColor.rgb=al;')
      .replace('#include <normal_fragment_maps>', 'vec2 q=n.xy*2.-1.; normal=normalize((viewMatrix*vec4(vR*q.x+vec3(0.,1.,0.)*q.y+vT*sqrt(max(.03,1.-dot(q,q))),0.)).xyz);'), '');
  }; m.customProgramCacheKey = () => 'personfar'; return m;
}
function footMat(u) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: u, vertexShader: `attribute float aId; uniform sampler2D pData; varying vec2 v; varying float vF; ${ROW} ${MOVE} void main(){ vec4 A=pRow(0),B=pRow(1); float yaw=B.x,q,way; move(B,pRow(5),pRow(6),pRow(3).w,A.xyz,yaw,q,way); v=position.xz*2.; float c=cos(yaw),s=sin(yaw); vec3 p=vec3(position.x*.95,0.,position.z*.75)*B.y; p=vec3(c*p.x+s*p.z,.025,-s*p.x+c*p.z)+A.xyz; vec4 e=modelViewMatrix*vec4(p,1.); vF=smoothstep(34.,16.,-e.z); gl_Position=projectionMatrix*e; }`, fragmentShader: 'varying vec2 v; varying float vF; void main(){ float r=length(v); float f=max(smoothstep(.62,.05,length((v-vec2(.26,.1))*vec2(1.5,1.))),smoothstep(.62,.05,length((v+vec2(.26,-.1))*vec2(1.5,1.)))); gl_FragColor=vec4(0.,0.,0.,(smoothstep(1.,.1,r)*.34+f*.36)*vF); }' }); }
const listGeo = (g, cap) => { const o = new THREE.InstancedBufferGeometry(); o.index = g.index; for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); const a = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); a.setUsage(THREE.DynamicDrawUsage); o.setAttribute('aId', a); o.instanceCount = 0; o.userData.tris = g.userData.tris; return o; };
const dataTex = (rows) => { const t = new THREE.DataTexture(new Float32Array(ROWW * TX * rows * 4), ROWW * TX, rows, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
const quad = () => { const g = buffers({ position: [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], normal: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1] }, [0, 1, 2, 0, 2, 3]); g.userData.tris = 2; return g; };
const flat = () => { const g = buffers({ position: [-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5] }, [0, 1, 2, 0, 2, 3]); g.userData.tris = 2; return g; };
const add = (group, g, m, name) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = name; o.receiveShadow = true; group.add(o); return o; };

const ACT = { still: ['idle', 'idle2', 'idle', 'talk', 'listen', 'talk'], calm: ['clap', 'idle', 'clap', 'idle2', 'clap2', 'talk'], loud: ['cheer', 'jump', 'fist', 'wave', 'cheer', 'clap2', 'jump'], dance: ['dance', 'dance2', 'cheer', 'jump'] }, HELLO = ['wave', 'clap', 'wave', 'cheer', 'clap2'];
function setRow(a, o, r) { // r: x y z yaw scale rate cast coat hat amp calm loud phase seed travel sign
  const cl = (n) => S.J.anims[r.key][n] || S.J.anims[r.key].idle, p = cl(r.calm), q = cl(r.loud); a.set([r.x, r.y, r.z, r.cast, r.yaw, r.scale, r.rate, r.amp, r.coat.r, r.coat.g, r.coat.b, r.phase, r.hat.r, r.hat.g, r.hat.b, r.seed, p[0], p[1], p[2], q[2], q[0], q[1], r.pace ?? r.travel ?? 0, r.sign >= 0 ? -1 - r.sign : r.travel > 0 ? p[3] * r.scale : 0, r.mode || 0, r.group ?? 0, r.way ? r.way[0] : 0, r.way ? r.way[1] : 0], o);
}
export class Crowd {
  constructor() { this.p = []; this.G = new Float32Array(GROUPS * 4); } // G: how far each group is with what it does, see MOVE
  /** Put a person at a matrix (facing +z). amp 0 stands and talks, about 1 claps and cheers with U.cheer, 1.4 and more dances.
   *  opts: kind 'idle' | 'talk' | 'mug' | 'lantern' | 'cup' | 'bell' | 'bag' | 'walk' | 'run', travel (metres walked to and fro along +z, default 10), cast (index), summer (bare arms, no coat or scarf); calm, loud (names of movements), low (sits or lies: no flat picture far away), mode, group, way (see MOVE). */
  add(mx, coat, hat, amp = 1, sign = -1, opts = {}) { const e = mx.elements, k = this.p.length; this.p.push({ x: e[12], y: e[13], z: e[14], yaw: Math.atan2(e[8], e[10]), scale: Math.hypot(e[0], e[1], e[2]), coat: new THREE.Color(coat), hat: new THREE.Color(hat), amp, sign, o: opts, phase: (k * 0.618034) % 1, seed: 0.05 + 0.9 * H(k + 1) }); }
  build(group, atlas) {
    if (!this.p.length) return;
    const N = this.p.length, T = dataTex(Math.ceil(N / ROWW)), u = { pData: { value: T }, pG: { value: this.G } }, by = S.cast.map(() => []), n = S.stand.length, hold = { sign: [[], []], mug: [[], []], lantern: [[], []], cup: [[], []], bell: [[], []], bag: [[], []] }; group = this.g = group.add(new THREE.Group()).children.at(-1); group.name = 'crowd';
    this.p.forEach((q, i) => {
      const c = q.o.cast ?? (q.o.summer ? SUMMER[Math.floor(H(i + 77) * SUMMER.length)] : (i * 7 + Math.floor(H(i + 77) * 3)) % n), w = S.cast[c], m = w.sex === 'm', kind = q.o.kind || (q.sign >= 0 ? 'sign' : ''), pick = (l) => l[Math.floor(H(i * 3 + 5) * l.length)], r = { ...q, cast: c, key: w.sex, rate: 0.9 + 0.2 * H(i + 9) }; if (w.run) r.cast = m ? 9 : 3; if (q.o.summer) r.phase = 10 + c + r.phase * 0.98;
      r.mode = q.o.mode || (kind === 'lantern' ? 3 : 0); r.group = q.o.group ?? -1; r.way = q.o.way; r.pace = 0;
      if (q.o.calm) { r.calm = q.o.calm; r.loud = q.o.loud; r.amp = 0; if (q.o.calm === 'march') r.pace = S.J.anims[w.sex].stroll[3] * r.scale; if (q.o.travel) r.travel = q.o.travel; } // told by show.js what to do
      else if (kind === 'sign' || kind === 'lantern') { r.calm = 'sign'; r.loud = 'lift'; r.amp = 0; } else if (kind === 'mug') { r.calm = H(i + 21) < 0.35 ? 'drink' : 'mug'; r.loud = 'toast'; r.amp = 0; } else if (kind === 'walk') { r.calm = r.loud = H(i + 3) < 0.5 ? 'walk' : 'stroll'; r.amp = 0; r.travel = q.o.travel ?? 10; } else if (kind === 'run') { r.calm = r.loud = 'run'; r.amp = 0; r.travel = q.o.travel ?? 30; }
      else if (kind === 'idle' || kind === 'talk') { r.calm = kind === 'talk' ? pick(['talk', 'listen', 'talk']) : pick(['idle', 'idle2']); r.loud = pick(HELLO); r.amp = 0; } else if (q.amp >= 1.4) { r.calm = pick(['clap', 'dance']); r.loud = pick(ACT.dance); } else if (q.amp < 0.2) { r.calm = pick(ACT.still); r.loud = pick(HELLO); r.amp = 0; } else { r.calm = pick(ACT.calm); r.loud = pick(ACT.loud); }
      q.c = c; q.kind = kind; by[c].push(i); if (hold[kind]) hold[kind][m ? 0 : 1].push(i); if (kind !== 'sign') r.sign = -1; setRow(T.image.data, ((i / ROWW | 0) * ROWW + i % ROWW) * TX * 4, r);
    });
    const near = person({ w: 4, lod: 0, u }), mid = person({ w: 2, lod: 1, u }), dep = shadowMat(); dep.userData.u = u;
    this.L = by.map((ids, c) => { if (!ids.length) return null; return S.cast[c].geo.map((g, l) => { const G = listGeo(g, ids.length), o = add(group, G, l ? mid : near, 'crowd'); if (l < 2) { /* one step simpler in the wet road */ o.frustumCulled = true; o.userData.all = true; const q = listGeo(S.cast[c].geo[l + 1], 1); q.setAttribute('aId', G.attributes.aId); Object.defineProperty(q, 'instanceCount', { get: () => G.instanceCount, set() {} }); G.userData.low = { g: q, m: mid }; } if (l === 2) { o.castShadow = true; o.customDepthMaterial = dep; o.onBeforeShadow = () => { G.instanceCount = G.userData.all || 0; }; o.onAfterShadow = () => { G.instanceCount = G.userData.main || 0; }; } return o; }); });
    this.far = add(group, listGeo(quad(), N), farMat(u), 'crowdfar'); this.foot = add(group, listGeo(flat(), N), footMat(u), 'crowdfoot'); this.foot.renderOrder = 1; this.foot.receiveShadow = false;
    const pu = { ...u, pSigns: { value: atlas ? atlas.t : S.u.pDigits.value }, pGrid: { value: new THREE.Vector2(atlas ? atlas.cols : 1, atlas ? atlas.rows : 1) } }, pm = person({ w: 1, prop: 'prop', u: pu }); this.H = [];
    for (const k in hold) hold[k].forEach((ids, s) => { if (ids.length && (k !== 'sign' || atlas)) this.H.push({ ids, k, me: add(group, listGeo(S.props[k + '_' + 'mf'[s]], ids.length), pm, 'crowd' + k) }); });
    this.at = new THREE.Vector3(1e9); this.pv = new THREE.Vector3();
  }
  /** Sort people by distance; those behind the camera cost nothing. */
  lod(cam) {
    if (!this.L) return; const p = cam.position; cam.getWorldDirection(V); if (this.at.distanceToSquared(p) < 0.36 && this.pv.distanceToSquared(V) < 0.002) return; this.at.copy(p); this.pv.copy(V);
    const q = Q.level ?? 1, R = REACH[q], n = this.p.length, D = this.D || (this.D = new Float32Array(n)), half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + 0.1, side = Math.hypot(V.x, V.z) > 0.9 && half < 1.38 ? Math.cos(half) : 0.18, hist = new Uint16Array(64), fx = V.x, fz = V.z;
    for (let i = 0; i < n; i++) { const o = this.p[i], dx = o.x - p.x, dy = o.y - p.y, dz = o.z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); const e = d * (o.worth ?? 1) / Q.near; D[i] = d > 5 && dx * fx + dz * fz < d * 0.18 ? -e : e; if (D[i] > 0 && e < 64) hist[e | 0]++; if (D[i] > 0 && d > 9 && dx * fx + dz * fz < d * side - 3) D[i] = -e; }
    let k = 1; for (let t = 0; t < 12; t++) { let tri = 0; for (let d = 0; d < 64; d++) tri += hist[d] * (d < R[0] * k ? 4200 : d < R[1] * k ? 1450 : d < R[2] * k ? 450 : 2); if (tri < TRIS[q]) break; k *= 0.9; }
    const a = R[0] * k, b = R[1] * k, c = R[2] * k, put = (o, i) => { const g = o.geometry; g.attributes.aId.array[g.instanceCount++] = i; }; const all = [this.far, this.foot]; for (const l of this.L) if (l) all.push(...l); for (const h of this.H) all.push(h.me); for (const o of all) o.geometry.instanceCount = 0;
    for (let i = 0; i < n; i++) { const d = D[i], o = this.p[i]; if (d <= 0) continue; if (d < (o.o.low ? c * 2 : c)) { if (o.kind !== 'walk' && o.kind !== 'run') put(this.foot, i); put(this.L[o.c][d < a ? 0 : d < b ? 1 : 2], i); } else if (d < R[3] && !o.o.low) put(this.far, i); }
    for (const l of this.L) if (l) { const g = l[2].geometry; g.userData.main = g.userData.all = g.instanceCount; }
    if (q > 0) for (let j = 0; j < n; j++) { const d = Math.abs(D[j]); if (d < b && (D[j] > 0 || (d < 26 && casts(this.p[j].x, this.p[j].y, this.p[j].z, 2 * this.p[j].scale)))) { const g = this.L[this.p[j].c][2].geometry; g.attributes.aId.array[g.userData.all++] = j; } } // the simplest bodies cast the shadows of the near ones
    for (const h of this.H) { const far = h.k === 'sign' ? R[3] * 0.6 : c; for (const i of h.ids) if (D[i] > 0 && D[i] < far) put(h.me, i); }
    for (const o of all) { const g = o.geometry, k = Math.max(g.instanceCount, g.userData.all || 0); o.visible = k > 0; if (k) send(g.attributes.aId, k); }
  }
  /** What is drawn now, for tests. */
  stats() { let tris = 0, draws = 0, near = 0; if (this.L) for (const o of this.g.children) { const g = o.geometry; if (o.visible && g.instanceCount) { tris += g.instanceCount * g.userData.tris; draws++; } } if (this.L) for (const l of this.L) if (l) near += l[0].geometry.instanceCount + l[1].geometry.instanceCount; return { people: this.p.length, near, tris, draws }; }
}

/** Thousands on the tiers of a stadium: always the flat pictures, one draw per block. list: {g: block, x, y, z, yaw, scale, coat, hat (Colors), amp, sign: arms raised}. */
export function tiers(group, list, quiet) {
  const N = list.length, T = dataTex(Math.ceil(N / ROWW)), m = farMat({ pData: { value: T } }), by = new Map(), n = S.stand.length;
  list.forEach((q, i) => { const c = (i * 7 + Math.floor(H(i + 77) * 3)) % n; setRow(T.image.data, i * TX * 4, { ...q, cast: c, key: S.stand[c].sex, rate: 1, calm: 'idle', loud: 'cheer', phase: (i * 0.618034) % 1, seed: 0.05 + 0.9 * H(i + 1), sign: q.sign ? 0 : -1, mode: quiet ? 6 : 5 }); (by.get(q.g) || by.set(q.g, []).get(q.g)).push(i); });
  for (const ids of by.values()) { const g = listGeo(quad(), ids.length), b = new THREE.Box3(); g.attributes.aId.array.set(ids); g.instanceCount = ids.length; for (const i of ids) b.expandByPoint(V.set(list[i].x, list[i].y + 1, list[i].z)); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 2; add(group, g, m, 'tiers').frustumCulled = true; }
}
// ---- A runner on the road: one body, three levels of detail, its own row of data. Move and turn `g`; update() moves the legs to the speed.
let pool; const RUNC = [0xd8362a, 0x1f6fb8, 0xf0c22a, 0x2a9a5a, 0xe8e8e4, 0xe0641e, 0x7a2a8a, 0x1a1c22];
export function makeRunner(seed = 1) {
  const g = new THREE.Group(); g.name = 'runner';
  if (!pool) { const T = dataTex(2), u = { pData: { value: T } }, dep = shadowMat(); dep.userData.u = u; pool = { T, u, n: 0, near: person({ w: 4, lod: 0, u }), mid: person({ w: 2, lod: 1, u }), dep, foot: footMat(u) }; }
  const id = pool.n++ % (ROWW * 2), c = S.runners[Math.floor(H(seed * 3 + 1) * S.runners.length)], r = { x: 0, y: 0, z: 0, yaw: 0, scale: 0.94 + 0.1 * H(seed + 4), rate: 0, cast: 0, coat: C.set(RUNC[Math.floor(H(seed + 2) * RUNC.length)]).clone(), hat: C.set(RUNC[Math.floor(H(seed + 8) * RUNC.length)]).clone(), amp: 0, calm: 'run', loud: 'run', phase: 0, seed: 0.05 + 0.9 * H(seed + 5), key: c.sex + 'r', sign: -1, mode: 7 }, o = id * TX * 4, a = pool.T.image.data, clips = S.J.anims[r.key];
  const mk = (geo, m, l) => { const G = listGeo(geo, 1); G.attributes.aId.array[0] = id; G.instanceCount = 1; const x = new THREE.Mesh(G, m); x.frustumCulled = false; x.receiveShadow = true; x.name = 'runner'; if (l < 2) { x.castShadow = true; x.customDepthMaterial = pool.dep; } return x; };
  const L = new THREE.LOD(); L.addLevel(mk(c.geo[0], pool.near, 0), 0); L.addLevel(mk(c.geo[1], pool.mid, 1), 10); L.addLevel(mk(c.geo[2], pool.mid, 2), 24); L.addLevel(new THREE.Object3D(), 220); const f = mk(flat(), pool.foot, 3); f.receiveShadow = false; g.add(L, f);
  let t = H(seed + 6) * 3;
  const update = (dt, speed = 3.2, side = 1) => {   // the row holds a plain frame number here instead of a clock
    const n = clips[speed > 2 ? 'runf' : 'run']; r.calm = speed > 2 ? 'runf' : 'run'; r.loud = speed > 2 ? side > 0 ? 'fiveL' : 'fiveR' : 'run'; t += dt * clamp(speed / (n[3] * r.scale), 0.7, 1.4); setRow(a, o, r); a[o + 7] = -3 - ((t * n[2]) % n[1]); a[o + 18] = a[o + 19] = 1; a[o + 23] = 0; pool.T.needsUpdate = true;
  };
  update(0); return { g, update };
}
// Movements of a city's own, for example riders on a scooter. rig(): what the crowd's bodies are made of; clips[sex][name] = [first
// row, rows, rows per second, metres per second]. addRows(rows): puts new rows (bones * 8 numbers each) behind the others and returns
// the number of the first; then name them in clips. Call it while a city is being built, once per name.
export const rig = () => ({ rows: S.u.pAnim.value.image.data, bones: S.J.bones, pivots: PIVOTS, clips: S.J.anims, cast: S.cast });
export function addRows(rows) {
  const old = S.u.pAnim.value, im = old.image, all = new Int16Array(im.data.length + rows.length); all.set(im.data); all.set(rows, im.data.length);
  const t = old.clone(); t.source = new THREE.Source({ data: all, width: im.width, height: all.length / im.width / 4 }); t.needsUpdate = true; S.u.pAnim.value = t; old.dispose(); return im.height;
}
export const _build = { S, person, setRow, dataTex, listGeo }; // for the tool that draws the far pictures (dev/people.html?bake=1)
