// August: a warm night, and white flakes fall on the square before Santa Maria Maggiore. The quiet part of the summer.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 0.9, top: 0x0a1438, mid: 0x2a2f6c, hor: 0xa8607c, fog: 0x4c3c60, dens: 0.0016, sun: [-100, 40], sunC: 0xa8b0f4, sunI: 0.6, hemi: 0.62, hs: 0x7480dc, hg: 0xa07850, exp: 1.1, cloud: 0.15, stars: 0.8, snow: 0, wind: 0.05, win: 1.7, bloom: 1.0 };
export const road = { snow: 0, wet: 0.2, cobble: true, reflect: 0.2 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(120, 0, 5, { w: 8 }); T.road(90, -46, 4); T.road(60, 0, 1); mark('neve', here()); T.road(150, 0, 0, { w: 9.5 }); T.road(100, 58, 0, { w: 8 }); T.road(110, 0, -4);
  const q = T.marks.neve - L.base; coins(60, -4, 4, 7); coins(170, 3, -3, 6); star(q + 76, -5); coins(q + 90, -4, 5, 7, 8); boxes(q + 190); coins(q + 270, 3, -3, 6); sight(q - 90, q + 130, -1);
}

export function build(c) {}
