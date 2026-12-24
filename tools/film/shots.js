// The shots of the film. Times in seconds, lengths in metres.
//   month, at   where the race starts, and pre: how long it runs before the first picture     dur   length of the shot
//   pack        [seconds before the first picture, [[ahead, to the right], ...]]: puts the rivals beside the player
//   cam         where the camera is and looks: [to the right, up, ahead] of the player, or [metre, to the right, up, 'road'].
//               Without it the game's own camera films. stick: up is where the road says it is, for loops and tubes.
//   sharp       0..1, how much of the picture is in focus beyond what the game keeps sharp
const mix = (a, b, u) => a.map((v, i) => typeof v === 'number' ? v + (b[i] - v) * u : v);
const go = (a, b, la, lb, fov, fov2 = fov) => ({ u, smooth }) => { const w = smooth(u); return { p: mix(a, b, w), look: mix(la, lb, w), fov: fov + (fov2 - fov) * w }; };
const AROUND = [[7, -3.2], [13, 2.6], [-7, 3.4], [22, 0.5], [-13, -2.4], [30, -3], [38, 3]];

const TRAIL = [[-4.5, -3], [-8, 3], [-13, -2], [26, -3], [34, 2.5], [44, 0], [-18, 3]]; // for a camera in front: nobody drives through it
const HUNT = [[5, 3], [-6, -3], [12, -2], [-14, 3], [22, 2], [30, -2], [38, 2]], BEHIND = [[-13, 3.4], [-16, -3.4], [-12, -2], [-14, 3], [-22, 2], [-30, -2], [-38, 2]];
const from = (T, id) => T.sections.find((q) => q.id === id).s0;
const use = (item, at) => (me, now, G) => { me.shield = false; if (now >= at && !G.used) { G.used = G.race; me.item = item; me.uses = 1; G.race.useItem(me); } if (G.used !== G.race) G.used = null; };
const whole = (at, fov) => ({ T, u }) => ({ p: [from(T, 'aug') + 566, -31 + u * 5, 7, 'road'], look: [from(T, 'aug') + at, 0, 20, 'road'], fov }); // the loop from its side

export const SHOTS = {
  // the first seconds
  leapHook: { month: 'may', at: 14, pre: 24.72, dur: 1.95, pack: [4, HUNT], sharp: 1, blur: 0.3, cam: go([-2.9, -0.5, -2.1], [-2.6, -1.2, -3.5], [0.5, 0.9, 0.9], [0.7, 1.2, 2], 60) },
  loopHook: { month: 'aug', at: 14, pre: 13.9, dur: 1.0, pack: [2.5, [[4, -2], [9, 2], [15, -1], [-5, 2], [20, 3], [26, 0], [-9, -2]]], sharp: 1, blur: 0, cam: whole(578, 64), tall: whole(589, 70) },
  diveHook: { month: 'oct', at: 14, pre: 18.05, dur: 1.0, pack: [2, AROUND], sharp: 0.3 },
  // the year
  grid: { month: 'jan', clock: -4.7, pre: 0.2, dur: 2.95 },
  storm: { month: 'jan', at: 20, pre: 2, dur: 2, pack: [1.8, TRAIL], sharp: 0.4, cam: go([-2.6, 0.75, 4.2], [-1.2, 1.3, 5.6], [0.5, 0.8, 0], [0, 0.9, -2], 50) },
  alster: { month: 'jan', at: 14, pre: 9.5, dur: 4.15, pack: [2, AROUND], sharp: 1, cam: go([-6, 4.6, -9], [-1.5, 2.6, -7], [2, 0.5, 10], [1, 1.2, 14], 56) },
  kiez: { month: 'mar', at: 14, pre: 1.6, dur: 2.55, pack: [1.4, AROUND], sharp: 0.7 },
  jump88: { month: 'mar', at: 14, pre: 11.78, dur: 3.05, pack: [4, AROUND], sharp: 0.6 },
  marathon: { month: 'apr', at: 14, pre: 2, dur: 2.55, pack: [1.8, TRAIL], sharp: 0.7, cam: go([2.8, 0.8, 4], [2.2, 1.2, 6], [-0.6, 0.8, -1], [0, 0.8, -2], 52) },
  stadium: { month: 'may', at: 14, pre: 5.42, dur: 3.5, pack: [4.22, AROUND], sharp: 1 },
  leap: { month: 'may', at: 14, pre: 23.46, dur: 3.5, pack: [4.2, HUNT], sharp: 1 },
  heat: { month: 'jun', at: 14, pre: 2, dur: 1.95, pack: [1.8, AROUND], sharp: 0.5 },
  tunnel: { month: 'jun', at: 14, pre: 11.4, dur: 1.95, stick: 1, pack: [2.5, AROUND], sharp: 0.5 },
  trucks: { month: 'jul', at: 14, pre: 12.9, dur: 1.95, pack: [3.4, AROUND], sharp: 1 },
  pride: { month: 'aug', at: 14, pre: 0.85, dur: 1.95, pack: [0.85, AROUND], sharp: 0.7 },
  loop: { month: 'aug', at: 14, pre: 13.3, dur: 3.85, stick: 1, pack: [3, AROUND], sharp: 1 },
  festival: { month: 'sep', at: 14, pre: 3.4, dur: 1.95, pack: [2, TRAIL], sharp: 0.7, cam: go([2.2, 0.7, 4.2], [-0.6, 1.0, 5.2], [0, 0.9, -1], [0, 0.9, -2], 56) },
  dive: { month: 'oct', at: 14, pre: 17.43, dur: 4.2, pack: [2.5, [[9, -3], [16, 2.6], [-12, 3.4], [24, 0.5], [-17, -2.4], [32, -3], [40, 3]]], sharp: 0.4 },
  shrink: { month: 'nov', at: 14, pre: 7.98, dur: 3.4, pack: [2.5, AROUND], sharp: 0.5 },
  giants: { month: 'nov', at: 14, pre: 15.73, dur: 2.55, pack: [3.9, AROUND], sharp: 1, tall: () => ({ p: [2.6, 1.9, -7.5], look: [-3.4, 1.9, 3], fov: 62 }) },
  market: { month: 'dec', at: 14, pre: 17.8, dur: 2.55, pack: [2, AROUND], sharp: 0.9, blur: 0.4, items: 1, act: use('santa', -0.7), cam: go([3.4, 2.4, -8.5], [1.4, 3.4, -10], [-0.4, 2, 8], [0, 2.4, 9], 60) },
  finish: { month: 'dec', at: 14, pre: 21.63, dur: 3.4, pack: [3, BEHIND], sharp: 1 },
  end: { month: 'dec', at: 14, pre: 27, dur: 6.9, pack: [8, BEHIND], sharp: 1, cam: ({ T, u, smooth }) => ({ p: [T.marks.finish + 30, -2.5 + 2.5 * smooth(u), 2.4 + 8 * smooth(u), 'road'], look: [T.marks.finish + 150, 0, 15 + 3 * smooth(u), 'road'], fov: 60 }) },
};
