// June: tiny plants have turned the Bosphorus turquoise. Over the ferry pier, down the slipway and under the water with the dolphins.
import { F } from '../../track.js';

const { ICE, WET, FLOOD, BRIDGE, INDOOR } = F;

export const env = { top: 0x1c74cc, mid: 0x74c4ec, hor: 0xe4f4ec, fog: 0xc0e4e4, dens: 0.0009, sun: [55, 42], sunC: 0xfff4d8, sunI: 6.2, hemi: 0.95, hs: 0xb0e0fa, hg: 0x9cc4b8, exp: 0.98, cloud: 0.25, snow: 0, wind: 0.1, win: 0.1, bloom: 0.5 };
export const road = { snow: 0, wet: 0, lines: 0 };

export function lay(L) {
  const { T, add, pad, boxes, coins, kicker, roofs, toys, mover, star, zone, sight, mark, here } = L;
  T.road(130, 0, 0, { w: 8.5 }); T.road(80, -42, 0); T.road(60, 0, 0); mark('iskele', here()); T.flags = BRIDGE; T.leap({ ramp: 36, deg: 21, vmin: 46, g: 13, land: 90, flat: 40, fall: 0.15, dip: 3.5, drop: -2.32 });
  T.flags = FLOOD; const q = here(), y = T.pos[1]; mark('sink', q); T.road(60, 14, -10); T.road(110, 64, -2); T.road(100, -58, 0); T.road(70, 0, 12); mark('float', here()); T.level = y + 0.12;
  { const deep = T.p.flatMap((p, s) => (s >= L.base + q && p[1] < T.level - (s < L.base + q + 100 ? 2 : 1.3) ? [s] : [])); T.marks.dive = deep[0]; T.marks.rise = deep.at(-1); }
  T.road(50, 0, 2.32); T.flags = 0; T.road(60, 24, 0);
  const p = T.marks.iskele - L.base; coins(60, -4, 4, 8); boxes(150); pad(p - 60, 0, 6); pad(p - 18, 0, 6); coins(p + 46, 0, 0, 5, 11); coins(q + 70, -4, 4, 10, 8); star(q + 168, 4, 2.4); coins(q + 190, 4, -4, 8, 8); boxes(q + 250); pad(q + 290, 0, 6); sight(20, 170, 1); sight(q + 44, q + 220);
}

export function build(c) {}
