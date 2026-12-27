// April: millions of tulips in the park above the Bosphorus. The calmest part of the year.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x2468c4, mid: 0x86bcec, hor: 0xf4f0dc, fog: 0xd8e4e4, dens: 0.0010, sun: [-80, 32], sunC: 0xfff0cc, sunI: 5.6, hemi: 0.9, hs: 0xb4d4f8, hg: 0x9cac74, exp: 0.98, cloud: 0.4, snow: 0, wind: 0.12, win: 0.1, bloom: 0.45 };
export const road = { snow: 0, wet: 0, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(110, 0, 4, { w: 8 }); T.road(120, 78, 7); T.road(110, -84, 5); T.road(70, 0, 0); mark('kosk', here()); T.road(120, -72, -3); T.road(110, 80, -6); T.road(80, 0, -7);
  coins(60, -4, 4, 8); coins(180, 4, -4, 9, 8); boxes(300); star(388, 5.6); coins(440, -4, 4, 9, 8); coins(560, 4, -4, 8, 8); boxes(640); sight(60, 600, 1);
}

export function build(c) {}
