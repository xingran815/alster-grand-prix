// March: the days before the holiday. Under the vaults of the Spice Bazaar between hills of spice and sweets, and out through the lanes behind it.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x4078bc, mid: 0x9cbcdc, hor: 0xf4e4c8, fog: 0xd8d4c8, dens: 0.0016, sun: [60, 30], sunC: 0xffe8c4, sunI: 4.4, hemi: 0.9, hs: 0xb8d0f0, hg: 0xb09878, exp: 1.0, cloud: 0.55, snow: 0, wind: 0.2, win: 0.8, bloom: 0.55 };
export const road = { snow: 0, wet: 0.2, cobble: true };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(76, 40, 0, { w: 8 }); T.road(24, 0, 0, { w: 6.4 }); mark('kapi', here()); T.flags = INDOOR; T.road(130, 0, 0, { w: 6.4 }); mark('dua', here()); T.road(70, -86, 0, { bank: 0, w: 6.4 }); T.road(110, 0, 0); T.flags = 0; mark('cikis', here()); T.road(86, 60, 2, { w: 6.4 }); T.road(50, 0, 5); T.road(86, -50, 0); T.road(80, 0, -7, { w: 8 });
  const q = T.marks.kapi - L.base, e = T.marks.cikis - L.base; toys('sack', 50, [-6, -4.6]); boxes(88, [-3.6, -1.2, 1.2, 3.6]); pad(q + 6, 0, 4.6); coins(q + 40, -3, 3, 8, 8); toys('sack', q + 112, [4.4, 5.4]); star(q + 172, 4); coins(e - 90, 3, -3, 7, 8); pad(e - 20, 0, 4.6); boxes(e + 110, [-3.6, -1.2, 1.2, 3.6]); toys('sack', e + 180, [-4.6, -3.2]); coins(e + 180, 3, -3, 6); pad(e + 262, 0, 5); sight(q - 30, q + 130); sight(e - 90, e - 10);
}

export function build(c) {}
