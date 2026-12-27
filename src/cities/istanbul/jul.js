// July: heat. The whole city sits on the steps by the water and looks at the tower in the sea.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x3a88d4, mid: 0xb4d8ec, hor: 0xffe4a8, fog: 0xf4dcaa, dens: 0.0016, sun: [-75, 20], sunC: 0xffe8b8, sunI: 6.2, hemi: 1.0, hs: 0xcce4f8, hg: 0xe4c890, exp: 1.05, cloud: 0, snow: 0, wind: 0, win: 0.1, bloom: 0.9, heat: 2.0 };
export const road = { snow: 0, wet: 0, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(140, 0, 0, { w: 8.5 }); T.road(110, -50, 0); T.road(130, 0, 0); mark('kiz', T.len - L.base - 80); T.road(100, 40, 0); T.road(100, 0, 0); T.road(70, -30, 0);
  for (const [s, x, w] of [[90, 3.6, 3.4], [214, -3.4, 3.4], [420, 3.4, 3.4], [530, -3.4, 3.4]]) add('spray', s, x, { w }); for (const [s, x, w, l] of [[126, -3.2, 3.6, 13], [330, 3.4, 3.4, 14], [500, -3, 3.8, 14]]) add('tar', s, x, { w, l }); toys('ball', 180, [4, 6]); toys('ball', 380, [-5.6, -4]);
  coins(40, -4, 3, 6); boxes(160); coins(250, -2, 4, 7, 8); star(306, -5.6); coins(440, -4, 2, 7); boxes(556); pad(590, 0, 5); zone(8, 620, 'heat'); sight(60, 480, -1);
}

export function build(c) {}
