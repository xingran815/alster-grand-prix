// January: the storm has gone, the Tiber runs high. Along the embankment and past the island in the river; a fallen umbrella pine is the ramp.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = null;
export const road = { snow: 0, wet: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(150, 0, 0, { w: 8 }); T.road(110, 38, 0); T.road(60, 0, 0);
  T.flags = WET; T.road(90, 0, -5); mark('banchina', here()); T.flags = FLOOD; T.road(120, -34, 0); T.flags = WET; T.road(80, 0, 5); T.flags = 0;
  T.road(90, -40, 0); T.road(70, 0, 0);
  const q = T.marks.banchina - L.base; boxes(96); coins(170, -4, 4, 7); kicker(282, 3.4, 5.4, 15, 3, 'stall'); star(306, 3.4, 4.6); coins(q + 10, 4, -4, 8); mover(q + 84, 0, 2, 'crate', { r: 1.2, len: 1.2, sway: 4 }); pad(q + 140, 0, 5); boxes(q + 262); sight(60, 250, -1); sight(q, q + 110, -1);
}

export function build(c) {}
