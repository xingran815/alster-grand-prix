// July: heat. The whole city sits on the steps by the water and looks at the tower in the sea.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = null;
export const road = { snow: 0, wet: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(140, 0, 0, { w: 8.5 }); T.road(110, -50, 0); T.road(160, 0, 0); mark('kiz', T.len - L.base - 80); T.road(100, 40, 0); T.road(120, 0, 0); T.road(80, -30, 0);
  for (const [s, x, w] of [[90, 3.6, 3.4], [214, -3.4, 3.4], [420, 3.4, 3.4], [560, -3.4, 3.4]]) add('spray', s, x, { w }); for (const [s, x, w, l] of [[126, -3.2, 3.6, 13], [330, 3.4, 3.4, 14], [500, -3, 3.8, 14]]) add('tar', s, x, { w, l }); toys('ball', 180, [4, 6]); toys('ball', 380, [-5.6, -4]);
  coins(40, -4, 3, 6); boxes(160); coins(250, -2, 4, 7, 8); star(326, -5.6); coins(440, -4, 2, 7); boxes(590); pad(660, 0, 5); zone(8, 690, 'heat'); sight(60, 480, -1);
}

export function build(c) {}
