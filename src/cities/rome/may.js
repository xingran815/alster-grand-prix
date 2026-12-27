// May: the last day of the great bicycle race. The city wears pink; a sprint down the Corso to the white monument.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x1a56b4, mid: 0x6aa4e2, hor: 0xffdcc0, fog: 0xe0d0c8, dens: 0.0008, sun: [105, 19], sunC: 0xffcc98, sunI: 6.0, hemi: 0.78, hs: 0xb0c8f6, hg: 0xc8a894, exp: 0.97, cloud: 0.3, snow: 0, wind: 0.1, win: 0.2, bloom: 0.45 };
export const road = { snow: 0, wet: 0, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(90, 0, 0, { w: 8 }); T.road(80, 58, 0, { bank: 0.6 }); T.road(90, 0, 0); T.road(80, -64, 0, { bank: 0.6 }); T.road(60, 0, 0); T.road(78, -46, 0, { bank: 0.6 }); mark('corso', here()); T.road(250, 0, 0, { w: 8 }); T.road(80, -52, 0, { bank: 0.4, w: 7 }); T.road(24, 0, 0);
  const q = T.marks.corso - L.base; boxes(66); pad(180, 0, 5); coins(262, 4, -4, 6); star(360, 5.6); boxes(q + 30); pad(q + 80, -3.5); pad(q + 122, 3.5); pad(q + 164, 0, 5); coins(q + 178, 0, 0, 6, 8); sight(q + 120, q + 300, 1);
  for (const [a, l] of [[20, 50], [q + 40, 170]]) for (const side of [-1, 1]) add('five', a, 0, { l, side, off: 0.78, look: 'race' }); for (const s of [10, 200, q + 20, q + 120]) add('cue', s, 0, { what: 'cheerwave', strength: 0.9, bells: 1 });
}

export function build(c) {}
