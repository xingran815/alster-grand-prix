// September: the bonito are back. Through the fishing harbour, over nets and crates, and across the roofs of the boats.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = null;
export const road = { snow: 0, wet: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(110, 0, 0, { w: 8.5 }); T.road(90, 56, 0); T.flags = BRIDGE; T.road(150, 0, 0, { w: 8 }); mark('mendirek', here()); T.road(100, -76, 0); T.road(120, 0, 0); T.flags = 0; T.road(90, 40, 0, { w: 8.5 }); T.road(110, 0, 0);
  const q = T.marks.mendirek - L.base; toys('banana', 70, [-3, 0]); boxes(96); coins(150, 4, -3, 6); pad(200, -4.6); roofs(216, -4.6, 3, 3.6, 14, [231, 259, 287], 'container', { kick: 0.3 }); star(312, -4.6, 5); mover(q + 30, 2, 2.4, 'crate', { r: 1.2, len: 1.2, sway: 3.4 }); coins(q + 60, -4, 4, 8, 8); kicker(q + 130, 3.6, 5, 13, 2.6, 'container'); coins(q + 150, 3.6, 3.6, 4, 7); mover(q + 190, -3, 2, 'barrel', { r: 1, len: 1, sway: 3 }); boxes(q + 240); pad(q + 340, 0, 5); sight(20, 130, 1); sight(q + 20, q + 120, -1);
}

export function build(c) {}
