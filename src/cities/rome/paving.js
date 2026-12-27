// Pavements without white stains. The shared paving ('walk' in src/gfx.js) mixes in trodden snow and mirror-smooth wet spots by noise alone, even where
// no snow lies and the sun shines, and the spots show the bare sky. Here snow needs snow, the spots come and go with the wetness of the road, and
// they show the houses, from the mirror picture of the road.
import { M, U } from '../../gfx.js';
import { C } from '../../cities.js';
import { lerp, smooth } from '../../util.js';

const damp = { value: 0 };
function patch(m) {
  const was = m.onBeforeCompile; m.userData.damp = damp; m.customProgramCacheKey = () => 'walk-damp'; m.needsUpdate = true;
  m.onBeforeCompile = (s) => {
    was(s); Object.assign(s.uniforms, { uDamp: damp, uMir: U.mirror, uMirM: U.mirrorMat, uHasM: U.hasMirror });
    s.vertexShader = s.vertexShader.replace('varying vec3 vW;', 'varying vec3 vW; varying vec4 vM; uniform mat4 uMirM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM=uMirM*modelMatrix*vec4(position,1.);');
    s.fragmentShader = s.fragmentShader.replace('uniform float uTime,uCov;', 'uniform float uTime,uCov,uDamp,uHasM; uniform sampler2D uMir; varying vec4 vM;')
      .replace('gW=(1.-gS)*', 'gS*=smoothstep(0.,.06,uCov); gW=(1.-gS)*uDamp*')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n radiance*=mix(1.,.22,gW);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if(uHasM>0.&&gW>.01){ vec2 mu=vM.xy/vM.w+(texture2D(uNoise,vW.xz*.12).rg-.5)*.03; float fr=.05+.6*pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.2); totalEmissiveRadiance+=min(texture2D(uMir,mu).rgb,vec3(1.))*fr*gW*uHasM; }');
  };
}
/** Call it in build(c) of every stretch. */
export function paving(c) {
  if (!M.walk.userData.damp) patch(M.walk);
  const S = c.T.sections, wet = (i) => Math.min(1, (C.SCENES[S[i]?.id]?.road.wet ?? 0) * 1.3), own = wet(c.i), prev = wet(c.i - 1), next = wet(c.i + 1), near = (d) => 0.5 * (1 - smooth(d / 60));
  c.anims.push((t, dt, s) => { if (s >= 0 && s < c.len) damp.value = lerp(lerp(own, prev, near(s)), next, near(c.len - s)); });
}
