// March: the marathon. The runners have a road of their own beside the lane, past the theatre of Marcellus and under the Capitol.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x2a66bc, mid: 0x86b4e4, hor: 0xf6e6cc, fog: 0xdcdcd8, dens: 0.0011, sun: [70, 27], sunC: 0xffe6bc, sunI: 5.4, hemi: 0.85, hs: 0xb4d0f4, hg: 0xb8a88c, exp: 0.98, cloud: 0.35, snow: 0, wind: 0.15, win: 0.2, bloom: 0.4 };
export const road = { snow: 0, wet: 0, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(100, 0, 0, { w: 8.5 }); T.road(100, -48, 0); T.road(80, 30, 2); T.road(120, 0, 0); T.road(100, 62, 0); T.road(70, 0, -2); T.road(90, -36, 0); T.road(110, 0, 0);
  for (let i = 0; i < 9; i++) mover(60 + i * 58, 10.6, 5.2, 'runner', { r: 0.7, len: 0.8 });
  boxes(120); coins(210, -4, 4, 8); star(372, -6.6); boxes(470); coins(560, 3, -3, 7); pad(690, 0, 5); sight(230, 420, -1);
  for (const s of [330, 338, 346, 620, 628, 636]) add('cup', s, T.hw[L.base + s] + 0.6, { side: 1, kind: 'water' }); add('five', 440, 0, { l: 56, side: -1, off: 0.78, look: 'race' }); add('cue', 60, 0, { what: 'cheerwave', strength: 0.7, bells: 1 }); add('cue', 420, 0, { what: 'cheerwave', strength: 0.6, bells: 1 });
}

export function build(c) {}
