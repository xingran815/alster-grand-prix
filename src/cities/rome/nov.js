// November: at dusk the starlings draw their shapes over the roofs, and everybody walks under umbrellas. Slow and wide.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 0.6, top: 0x1c2c6c, mid: 0x7c5c94, hor: 0xffa060, fog: 0xb47c70, dens: 0.0016, sun: [-20, 5], sunC: 0xff9450, sunI: 2.6, hemi: 0.75, hs: 0x9494dc, hg: 0xa07060, exp: 1.05, cloud: 0.3, snow: 0, wind: 0.1, win: 1.7, bloom: 0.85 };
export const road = { snow: 0, wet: 0.8, reflect: 0.6, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.flags = WET; T.road(120, 0, 2, { w: 8 }); T.road(110, -58, 4); T.road(150, 0, 0); T.road(110, 66, -3); T.road(90, 0, -3); T.road(80, -30, 0); T.flags = 0;
  coins(70, -4, 4, 8); boxes(150); coins(250, 3, -5, 8, 8); star(330, -5.4); coins(420, 4, -2, 7, 8); add('camera', 300, 0); boxes(560); pad(610, 0, 5); sight(90, 480);
}

export function build(c) {}
