// Pictures of light thrown onto a landmark, as at the Festival of Lights: painted here stroke by stroke, then projected from the front.
import * as THREE from '../../../vendor/three.module.min.js';
import { U } from '../../gfx.js';
import * as TX from '../../textures.js';
import { rng, TAU, clamp, lerp } from '../../util.js';

const W = 1024, H = 512, mix = (a, b, t) => a.map((q, i) => lerp(q, b[i], t)), css = (c) => `rgb(${c.map((q) => clamp(Math.round(q), 0, 255)).join()})`;
const ramp = (l, t) => { const q = clamp(t, 0, 0.9999) * (l.length - 1), i = Math.floor(q); return mix(l[i], l[i + 1], q - i); };
const inHeart = (x, y) => { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y < 0; }; // about 1.2 wide, y up
/** Covers a picture with brush strokes. at(x, y) gives [colour, direction] for x from -1 to 1 and y from 0 (ground) to 1. */
function paint(g, y0, r, at, n = 9000) {
  g.save(); g.beginPath(); g.rect(0, y0, W, H); g.clip(); g.lineCap = 'round'; const [c0] = at(0, 0.5); g.fillStyle = css(mix(c0, [0, 0, 0], 0.6)); g.fillRect(0, y0, W, H);
  for (let i = 0; i < n; i++) { const f = i / n, x = r() * W, y = r() * H, [c, a] = at((x / W) * 2 - 1, 1 - y / H), l = lerp(26, 9, f) * (0.7 + r() * 0.6), k = 0.78 + r() * 0.44; g.strokeStyle = css(c.map((q) => q * k)); g.lineWidth = lerp(8, 2.6, f); g.beginPath(); const dx = Math.cos(a) * l, dy = -Math.sin(a) * l; g.moveTo(x - dx / 2, y0 + y - dy / 2); g.quadraticCurveTo(x + dy * 0.16, y0 + y - dx * 0.16, x + dx / 2, y0 + y + dy / 2); g.stroke(); } g.restore();
}
const heart = (g, x, y, s, col, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); g.moveTo(0, 0.95); g.bezierCurveTo(-1.5, -0.1, -0.9, -1.1, 0, -0.42); g.bezierCurveTo(0.9, -1.1, 1.5, -0.1, 0, 0.95); g.fillStyle = col; g.fill(); g.restore(); };
const flower = (g, x, y, s, c1, c2, r) => { // petals that shade from a deep throat to a light rim, with fine veins
  const n = 5 + Math.floor(r() * 4), a0 = r() * TAU; for (const [k, c, e, u] of [[1, c1, c2, 0], [0.62, c2, c1, 0.4]]) for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate(a0 + u + ((i + (r() - 0.5) * 0.25) / n) * TAU); g.scale(s * k, s * k); const q = g.createRadialGradient(0.1, 0, 0.05, 0.4, 0, 0.75); q.addColorStop(0, e); q.addColorStop(0.35, c); q.addColorStop(0.8, c); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.strokeStyle = 'rgba(40,0,50,.5)'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(0.08, 0); g.bezierCurveTo(0.3, -0.42, 0.8, -0.4, 1, -0.06); g.quadraticCurveTo(0.94, 0, 1, 0.06); g.bezierCurveTo(0.8, 0.4, 0.3, 0.42, 0.08, 0); g.fill(); g.stroke(); g.lineWidth = 0.018; for (const v of [-0.16, 0, 0.16]) { g.beginPath(); g.moveTo(0.2, v * 0.3); g.quadraticCurveTo(0.5, v, 0.82, v * 1.1); g.stroke(); } g.restore(); }
  for (let i = 0; i < 9; i++) { const a = r() * TAU, q = r() * s * 0.16; g.fillStyle = i % 3 ? '#ffe89a' : '#c86a10'; g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, s * 0.06, 0, TAU); g.fill(); }
};
// The four pictures. The columns stand at x = ±.17, ±.4 and ±.63 of the half width, the beam begins at y = .53.
const COLS = [-0.626, -0.4, -0.174, 0.174, 0.4, 0.626];
const PICTURES = [
  (g, y0, r) => { // a warm evening sky over the beam, tree trunks on the columns, a crown full of hearts
    paint(g, y0, r, (x, y) => { const c = COLS.reduce((m, q) => Math.min(m, Math.abs(x - q)), 9); return y < 0.54 && c < 0.05 ? [ramp([[90, 20, 70], [220, 60, 90], [255, 150, 60]], y * 1.8 + c * 4), Math.PI / 2 + Math.sin(y * 30 + x * 9) * 0.35] : [ramp([[255, 70, 60], [255, 40, 120], [190, 30, 190], [60, 30, 190]], Math.hypot(x, (y - 0.5) * 1.5) * 1.05), Math.atan2(y - 0.5, x) + Math.PI / 2]; });
    for (let i = 0; i < 260; i++) { const a = r() * TAU, q = Math.sqrt(r()), x = W / 2 + Math.cos(a) * q * 480, y = y0 + 175 + Math.sin(a) * q * 150; heart(g, x, y, 7 + r() * r() * 26, css(ramp([[255, 240, 190], [255, 180, 60], [255, 60, 80], [255, 120, 200]], r())), (r() - 0.5) * 0.9); }
  },
  (g, y0, r) => { // a night of swirls and golden stars
    const S = Array.from({ length: 11 }, () => [r() * 2 - 1, 0.2 + r() * 0.75, 0.05 + r() * 0.09, r() < 0.5 ? 1 : -1]);
    paint(g, y0, r, (x, y) => { let a = Math.sin(x * 4 + y * 3) * 0.7, k = 0; for (const [u, v, q, s] of S) { const d = Math.hypot(x - u, (y - v) * 1.1), w = Math.exp(-(d * d) / (q * q * 5)); a = lerp(a, Math.atan2((y - v) * 1.1, x - u) + s * 1.4, w); k = Math.max(k, Math.exp(-(d * d) / (q * q)) * 1.1, Math.max(0, Math.cos(d / q * 5)) * w * 0.55); } const b = ramp([[8, 30, 130], [20, 90, 220], [40, 170, 230]], 0.5 + 0.5 * Math.sin(a * 3 + y * 9)); return [mix(b, [255, 214, 80], clamp(k, 0, 1)), a]; }, 12000);
  },
  (g, y0, r) => { // a garden: stems up the columns, blossoms over the beam
    paint(g, y0, r, (x, y) => [ramp([[10, 90, 80], [16, 150, 110], [30, 90, 190], [60, 40, 160]], y + Math.sin(x * 9) * 0.1), Math.PI / 2 + Math.sin(x * 14 + y * 8) * 0.7], 7000);
    for (const c of COLS) for (let k = 0; k < 3; k++) { g.strokeStyle = ['#b8f060', '#60d048', '#e8ff90'][k]; g.lineWidth = 6 - k; g.beginPath(); for (let y = 0; y <= 1; y += 0.04) { const x = W / 2 + c * W / 2 + Math.sin(y * 16 + k * 2.1) * 13; g.lineTo(x, y0 + H - y * 270); } g.stroke(); for (let i = 0; i < 9; i++) flower(g, W / 2 + c * W / 2 + (r() - 0.5) * 46, y0 + H - 14 - r() * 250, 9 + r() * 10, ['#ff5fa8', '#ffb030', '#ff5040', '#c878ff'][Math.floor(r() * 4)], '#fff2c8', r); }
    for (let i = 0; i < 190; i++) flower(g, r() * W, y0 + 250 - Math.sqrt(r()) * 245, 14 + r() * 26, ['#ff4a90', '#ff9020', '#ff3838', '#b060ff', '#ffd840', '#40c8ff'][Math.floor(r() * 6)], ['#ffd0e4', '#fff0b0', '#ffe0ff'][Math.floor(r() * 3)], r);
  },
  (g, y0, r) => { // ribbons in all colours, a great heart in the middle
    const R = [[255, 40, 60], [255, 140, 20], [255, 230, 40], [40, 210, 90], [30, 140, 255], [150, 60, 240], [255, 60, 170], [255, 40, 60]];
    paint(g, y0, r, (x, y) => { const h = inHeart(x * 2.6, (y - 0.56) * 3.1), w = y * 1.6 + Math.sin(x * 5) * 0.16 + Math.sin(x * 11 + y * 4) * 0.05, c = ramp(R, ((w % 1) + 1) % 1); return h ? [mix([255, 250, 240], [255, 90, 120], clamp(Math.hypot(x * 2.4, (y - 0.6) * 2.6), 0, 1)), Math.PI / 2 + x * 2] : [c, Math.cos(x * 5) * 0.75]; }, 11000);
  },
];
let SHEETS = null; // two pictures of 1024 x 1024 hold the four
const sheets = () => (SHEETS ??= [0, 1].map((k) => { const g = TX.pen(W, H * 2), r = rng(90 + k); for (const j of [0, 1]) PICTURES[k * 2 + j](g, j * H, r); return TX.canvasTexture(g.canvas); }));

/** Throws the pictures onto a landmark. o: { w, h } its size in its own metres, k strength, hold: seconds for each picture, first: which comes first, plain: height above which only a pale green light falls. */
export function project(c, land, o) {
  land.lod.levels[0].object.material.userData.flood.value.set(0.05, 0.05, 0.09, 40); /* the floodlights are off, else the pictures pale */ const [a, b] = sheets(), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { a: { value: a }, b: { value: b }, uT: U.time, uK: { value: new THREE.Vector4(o.w, o.h, o.k ?? 1, o.hold ?? 6) }, uO: { value: o.first ?? 0 }, uP: { value: o.plain ?? 1e4 } },
    vertexShader: 'varying vec3 p,n; varying float f; void main(){ p=position; n=normal; vec4 q=modelViewMatrix*vec4(position,1.); f=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: `uniform sampler2D a,b; uniform float uT,uO,uP; uniform vec4 uK; varying vec3 p,n; varying float f;
      vec3 pic(float i,vec2 u){ i=mod(i,4.); vec2 q=vec2(u.x,(1.-mod(i,2.)+clamp(u.y,.004,.996))*.5); return i<1.5?texture2D(a,q).rgb:texture2D(b,q).rgb; }
      void main(){ vec2 u=vec2(p.x/uK.x+.5,p.y/uK.y); if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) discard; vec3 N=normalize(n); float k=smoothstep(-.05,.75,N.z)+.10*(1.-abs(N.y))*step(N.z,.3);
        float t=uT/uK.w+uO, i=floor(t), e=fract(t), s=smoothstep(.0,.16,e); vec2 w=u+vec2(sin(u.y*9.+uT*.8),cos(u.x*11.+uT*.7))*.0045; float edge=u.y*.55+.45*abs(u.x-.5)*2.; float cut=smoothstep(edge-.12,edge+.12,s*1.3-.12);
        vec3 col=mix(pic(i+3.,w),pic(i,w),cut)+vec3(1.,.9,.7)*exp(-pow((s*1.3-.12-edge)*14.,2.))*step(e,.17); col*=.82+.18*sin(uT*1.6+u.x*14.-u.y*6.); if(p.y>uP) col=vec3(.42,.86,.66); gl_FragColor=vec4(col*col*k*uK.z,.72*min(1.,k*1.6)); }` });
  land.lod.levels.forEach(({ object: q }) => { const s = new THREE.Mesh(q.geometry, m); s.name = 'light'; s.renderOrder = 1; q.add(s); }); return m;
}
