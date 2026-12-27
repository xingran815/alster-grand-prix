// December: the stalls and the carousel on Piazza Navona, over the Spanish Steps, and home to the tree on Piazza del Popolo.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { night: 1, top: 0x050a20, mid: 0x162050, hor: 0x5c3c50, fog: 0x34304c, dens: 0.0020, sun: [75, 42], sunC: 0xa8b4f4, sunI: 0.65, hemi: 0.62, hs: 0x7080dc, hg: 0xb07c4c, exp: 1.12, cloud: 0.2, stars: 0.8, snow: 0, wind: 0.05, win: 1.9, bloom: 1.0 };
export const road = { snow: 0, wet: 0.35, reflect: 0.4, cobble: true };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(70, 0, 0, { w: 7 }); T.road(60, -42, 0); mark('navona', here()); T.road(220, 0, 0, { w: 8.5 }); T.road(80, 62, 3, { w: 7 }); T.road(120, 0, 14); T.road(95, -88, 5); T.road(60, 0, 0); mark('gradini', here()); T.leap({ ramp: 26, deg: 12, vmin: 44, g: 13, land: 90, drop: -22 }); mark('spagna', here()); T.road(40, 0, 0, { w: 7.5 }); T.road(80, 70, 0); T.road(150, 0, 0); mark('popolo', here()); T.road(60, 0, 0, { w: 9 }); mark('finish', here()); T.road(210, 0, 0, { w: 9 });
  const q = T.marks.navona - L.base, g = T.marks.gradini - L.base, e = T.marks.spagna - L.base; coins(40, 3, -3, 5); boxes(q + 40); coins(q + 96, 5, -5, 9, 8); roofs(q + 70, -5.2, 2.5, 3.6, 13, [q + 82, q + 107, q + 132], 'stall', { kick: 0.3 }); pad(q + 250, 0, 5); coins(q + 320, 3, -3, 7); pad(g - 40, 0, 6); star(g + 60, 0, 4); boxes(e + 20); coins(e + 130, -4, 4, 8, 8); pad(e + 200, 0, 6); pad(e + 246, 0, 6); sight(q + 10, q + 200); sight(e + 220, e + 330);
}

export function build(c) {}
