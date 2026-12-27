// April: millions of tulips in the park above the Bosphorus. The calmest part of the year.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = null;
export const road = { snow: 0, wet: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(110, 0, 4, { w: 8 }); T.road(120, 78, 7); T.road(110, -84, 5); T.road(90, 0, 0); mark('kosk', here()); T.road(120, -72, -3); T.road(110, 80, -6); T.road(100, 0, -7);
  coins(60, -4, 4, 8); coins(180, 4, -4, 9, 8); boxes(300); star(388, 5.6); coins(440, -4, 4, 9, 8); coins(560, 4, -4, 8, 8); boxes(664); sight(60, 640, 1);
}

export function build(c) {}
