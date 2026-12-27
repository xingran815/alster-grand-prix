// The flag of Turkey, white crescent and star on red, drawn after the law that fixes its proportions: as cloth on poles and lines, and small in the hands of people.
import * as THREE from '../../../vendor/three.module.min.js';
import { U } from '../../gfx.js';
import * as TX from '../../textures.js';
import { TAU } from '../../util.js';

const RED = '#e30a17';
// The emblem for a flag that is G high, its hoist at x0 and its middle at y0
function emblem(g, x0, y0, G) {
  const disc = (x, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x0 + x * G, y0, r * G, 0, TAU); g.fill(); }; disc(0.5, 0.25, '#fff'); disc(0.5625, 0.2, RED);
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * TAU / 10, r = (i % 2 ? 0.125 * 0.382 : 0.125) * G; g.lineTo(x0 + 0.8208 * G + Math.cos(a) * r, y0 + Math.sin(a) * r); } g.fill();
}
// Small flags for the crowd: Ctx.signAtlas
export const handFlags = () => TX.atlas([0], 1, 512, 384, (g, _, w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, h); emblem(g, 0, h / 2, w / 1.5); });

/** Cloth in the wind, all in one drawing. list: { m: foot of the pole, len: its height (0: hangs from a line, m is its upper corner), w: width of the cloth }; glow: how much it shines at night */
export function cloths(c, list, glow = 0.1) {
  const g = TX.pen(768, 512); g.fillStyle = RED; g.fillRect(0, 0, 768, 512); emblem(g, 0, 256, 512); const map = TX.canvasTexture(g.canvas), mt = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow });
  mt.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; float wv(vec2 q,float o){ return (sin(q.x*8.-uTime*5.2+o+q.y*1.6)*.075+sin(q.x*15.-uTime*8.+o*2.-q.y*3.)*.02)*smoothstep(0.,.45,q.x); }')
    .replace('#include <beginnormal_vertex>', 'float o=instanceMatrix[3][0]*2.1+instanceMatrix[3][2]; float w0=wv(position.xy,o); vec3 objectNormal=normalize(vec3((w0-wv(position.xy+vec2(.02,0.),o))*50.,(w0-wv(position.xy+vec2(0.,.02),o))*50.,1.));').replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x*.96,position.y-position.x*position.x*.07+w0*.3,position.z+w0);'); };
  const I = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 18, 4).translate(0.5, -0.5, 0), mt, list.length), M = new THREE.Matrix4(); I.castShadow = true; I.name = 'bayrak';
  list.forEach(({ m, len = 0, w }, i) => { if (len) c.b.at(m).cyl('plain', 0, 0, 0, 0.018 * len ** 0.7, 0.012 * len ** 0.7, len, 0xe8e6e0, 7).ball('metal', 0, len, 0, 0.02 * len ** 0.7, 0xd8a840, 1, 1, 7); I.setMatrixAt(i, M.makeScale(w, w / 1.5, w).setPosition(0, len ? len - 0.12 : 0, 0).premultiply(m)); }); I.computeBoundingSphere(); c.g.add(I);
}
