// April: the city has its birthday. Past the legions on the basalt of the old road, then up onto the aqueduct and over its missing arches.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x1c5cb8, mid: 0x78ace4, hor: 0xffe8c4, fog: 0xe4dcc8, dens: 0.0009, sun: [-75, 20], sunC: 0xffdca4, sunI: 5.8, hemi: 0.8, hs: 0xacccf6, hg: 0xa8a878, exp: 0.98, cloud: 0.5, snow: 0, wind: 0.15, win: 0.1, bloom: 0.4 };
export const road = { snow: 0, wet: 0, cobble: true, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(160, 0, 0, { w: 8.5 }); T.road(90, 44, 0); T.road(60, 0, 0); mark('arcate', here()); T.flags = BRIDGE; T.road(130, 0, 17, { w: 7 }); T.road(110, -30, 0); T.road(40, 0, 0); T.leap({ ramp: 26, deg: 14, vmin: 45, g: 13, land: 70 }); T.road(90, 34, 0); T.road(110, 0, -17); T.flags = 0; T.road(60, 0, 0, { w: 8.5 });
  const q = T.marks.arcate - L.base, e = here(); coins(50, -4, 4, 8); boxes(118); coins(190, 3, -3, 6); pad(q - 20, 0, 5); coins(q + 130, 2, -3, 8, 8); pad(q + 258, 0, 6); star(q + 330, 0, 4); boxes(e - 190, [-3.6, -1.2, 1.2, 3.6]); pad(e - 110, 0, 5); sight(10, 150); sight(q + 90, q + 220, -1);
}

export function build(c) {}
