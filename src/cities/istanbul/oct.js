// October: the old tower shines in red and white. Up through the steep lanes, round and round the tower, and off over the roofs.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 1, top: 0x040a24, mid: 0x142050, hor: 0x7c4458, fog: 0x3a3050, dens: 0.0014, sun: [-120, 45], sunC: 0xa0acf4, sunI: 0.6, hemi: 0.6, hs: 0x6c7cdc, hg: 0x9c5c4c, exp: 1.12, cloud: 0.25, stars: 0.7, snow: 0, wind: 0.05, win: 2.0, bloom: 1.05 };
export const road = { snow: 0, wet: 0.4, reflect: 0.4, cobble: true };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(90, 0, 4, { w: 7 }); T.road(74, -58, 4); T.road(60, 0, 5); T.road(66, 50, 3, { w: 6.6 }); mark('meydan', here()); T.road(50, 0, 0); mark('sarmal', here()); T.flags = BRIDGE; T.road(330, 540, 32, { bank: 1.1, w: 7, ease: 0.05 }); const lip = here() + 60; T.leap({ ramp: 60, deg: 38, vmin: 55, g: 9, w: 9, land: 120, flat: 52, fall: 0.32, dip: 6, glide: 0.58, side: 1, drop: -48 }); mark('inis', here()); T.flags = 0; T.road(50, 0, 0, { w: 8.5 }); T.road(90, 46, 0); T.road(70, 0, 0);
  const q = T.marks.sarmal - L.base, e = T.marks.inis - L.base; coins(50, -3, 3, 7); boxes(120, [-3.6, -1.2, 1.2, 3.6]); pad(200, 0, 5); coins(228, 3, -3, 6); pad(q + 10, 0, 6); coins(q + 60, -4, -4, 10, 9); boxes(q + 170, [-4, -1.3, 1.3, 4]); pad(q + 206, 0, 6); coins(q + 256, 4, 4, 7, 9); pad(lip - 46, 0, 8); coins(lip + 40, 0, 0, 6, 16); star(e - 60, -3, 3.5); coins(e + 90, 4, -4, 7); sight(q - 90, q + 60);
}

export function build(c) {}
