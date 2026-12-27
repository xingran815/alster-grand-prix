// October: thousands of students write a number with their bodies. High over them and over the river, with the castle and the great dome ahead.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x1f58ae, mid: 0x7aa4d8, hor: 0xffd8a0, fog: 0xe8d0b0, dens: 0.0007, sun: [-60, 16], sunC: 0xffcf90, sunI: 5.6, hemi: 0.8, hs: 0xb0c8f0, hg: 0xb89c74, exp: 1.0, cloud: 0.35, snow: 0, wind: 0.1, win: 0.3, bloom: 0.5 };
export const road = { snow: 0, wet: 0.05, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(110, 0, 0, { w: 8.5 }); T.road(80, 36, 4); T.flags = BRIDGE; T.road(110, 0, 12, { w: 9 }); const lip = here() + 64; T.leap({ ramp: 64, deg: 40, vmin: 57, g: 9, w: 10, land: 120, flat: 52, fall: 0.32, dip: 6, glide: 0.58, side: -1, drop: -14 }); mark('lungo', here()); T.flags = 0;
  T.road(40, 0, 0, { w: 8.5 }); T.road(90, -56, 0); T.road(140, 0, -2); T.road(80, 40, 0);
  const q = T.marks.lungo - L.base; coins(50, -4, 4, 6); boxes(100); pad(lip - 170, 0, 6); pad(lip - 100, 0, 7); pad(lip - 46, 0, 9); coins(lip + 40, 0, 0, 6, 16); star(q - 60, -3, 3.5); boxes(q + 116); coins(q + 170, 4, -4, 8); pad(q + 270, 0, 5); sight(q + 90, q + 270); sight(0, 90);
}

export function build(c) {}
