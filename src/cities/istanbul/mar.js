// March: the days before the holiday. Under the vaults of the Spice Bazaar between hills of spice and sweets, and out through the lanes behind it.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = null;
export const road = { snow: 0, wet: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(80, 40, 0, { w: 8 }); T.road(40, 0, 0, { w: 6.4 }); mark('kapi', here()); T.flags = INDOOR; T.road(130, 0, 0, { w: 6.4 }); mark('dua', here()); T.road(70, -86, 0, { bank: 0, w: 6.4 }); T.road(110, 0, 0); T.flags = 0; mark('cikis', here()); T.road(86, 60, 2, { w: 6.4 }); T.road(80, 0, 5); T.road(86, -50, 0); T.road(80, 0, -7, { w: 8 });
  const q = T.marks.kapi - L.base, e = T.marks.cikis - L.base; toys('sack', 50, [-6, -4.6]); boxes(104, [-3.6, -1.2, 1.2, 3.6]); pad(q + 6, 0, 4.6); coins(q + 40, -3, 3, 8, 8); toys('sack', q + 112, [4.4, 5.4]); star(q + 172, 4); coins(e - 90, 3, -3, 7, 8); pad(e - 20, 0, 4.6); boxes(e + 110, [-3.6, -1.2, 1.2, 3.6]); toys('sack', e + 180, [-4.6, -3.2]); coins(e + 200, 3, -3, 6); pad(e + 290, 0, 5); sight(q - 30, q + 130); sight(e - 90, e - 10);
}

export function build(c) {}
