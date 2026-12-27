// December: lights over the shopping streets, the tunnel under the sea, and home to the great station on the water.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 1, top: 0x060c28, mid: 0x1c2858, hor: 0x644460, fog: 0x3c3858, dens: 0.0026, sun: [60, 40], sunC: 0xa8b8f4, sunI: 0.7, hemi: 0.68, hs: 0x7888dc, hg: 0xb07c58, exp: 1.12, cloud: 0.6, stars: 0.3, snow: 0.25, wind: 0.08, win: 2.0, bloom: 1.0 };
export const road = { snow: 0, wet: 0.7, reflect: 0.6 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(90, 0, 0, { w: 8 }); T.road(80, 56, 0); T.road(90, 0, 0); T.road(76, -50, -6); T.road(110, 0, -28, { w: 6.4 }); mark('tunel', here()); T.flags = INDOOR; T.road(50, 0, -4, { w: 6 }); T.tube(140, 1, 8, -1); T.road(90, 44, 0); T.road(100, 0, 14, { w: 7 }); mark('ray', here()); T.flags = 0; T.road(80, -46, 4, { w: 8.5 }); T.road(80, 0, 0); mark('gar', here()); T.road(50, 0, 0, { w: 9 }); mark('finish', here()); T.road(210, 0, 0, { w: 9 });
  const q = T.marks.tunel - L.base, r = T.marks.ray - L.base; toys('parcel', 60, [-5.4, -3.8]); coins(80, -4, 4, 7); boxes(170); coins(240, 3, -3, 8, 8); toys('parcel', 310, [4.4, 6]); boxes(340); pad(q - 40, 0, 5); pad(q + 40, 0, 5); coins(q + 80, 0, 0, 7, 12); star(q + 128, 0); boxes(q + 224, [-3.6, -1.2, 1.2, 3.6]); coins(q + 262, 3, -3, 7, 8); pad(r - 60, 0, 5); coins(r + 30, -4, 4, 7); pad(r + 130, 0, 6); sight(20, 330); sight(r + 60, r + 200);
}

export function build(c) {}
