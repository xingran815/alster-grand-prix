// The shots of the film. Times in seconds, lengths in metres.
//   month, at   where the race starts, and pre: how long it runs before the first picture     dur   length of the shot
//   pack        [seconds before the first picture, [[ahead, to the right], ...]]: puts the rivals beside the player
//   cam         where the camera is and looks: [to the right, up, ahead] of the player, or [metre, to the right, up, 'road'].
//               Without it the game's own camera films. stick: up is where the road says it is, for loops and tubes.
//   clean       no coins and presents in the way. front: colour of the lit edge on the ramp ahead. speed: slow motion, a function of the time
//   sharp       0..1, how much of the picture is in focus beyond what the game keeps sharp
const mix = (a, b, u) => a.map((v, i) => typeof v === 'number' ? v + (b[i] - v) * u : v);
const go = (a, b, la, lb, fov, fov2 = fov) => ({ u, smooth }) => { const w = smooth(u); return { p: mix(a, b, w), look: mix(la, lb, w), fov: fov + (fov2 - fov) * w }; };
const AROUND = [[7, -3.2], [13, 2.6], [-7, 3.4], [22, 0.5], [-13, -2.4], [30, -3], [38, 3]];

const TRAIL = [[-4.5, -3], [-8, 3], [-13, -2], [26, -3], [34, 2.5], [44, 0], [-18, 3]]; // for a camera in front: nobody drives through it
const HUNT = [[5, 3], [-6, -3], [12, -2], [-14, 3], [22, 2], [30, -2], [38, 2]], BEHIND = [[-13, 3.4], [-16, -3.4], [-12, -2], [-14, 3], [-22, 2], [-30, -2], [-38, 2]];
const from = (T, id) => T.sections.find((q) => q.id === id).s0;
const use = (item, at) => (me, now, G) => { me.shield = false; if (now >= at && !G.used) { G.used = G.race; me.item = item; me.uses = 1; G.race.useItem(me); } if (G.used !== G.race) G.used = null; };
const still = (p, l, fov) => { let s; return ({ t, me }) => { if (!t) s = me.s; return { p: [s + p[0], me.x + p[1], p[2], 'road'], look: [s + l[0], me.x + l[1], l[2], 'road'], fov }; }; }; // the player drives past the camera
const whole = (at, fov) => ({ T, u }) => ({ p: [from(T, 'aug') + 566, -31 + u * 5, 7, 'road'], look: [from(T, 'aug') + at, 0, 20, 'road'], fov }); // the loop from its side

const gap = (T, id) => T.gaps.find((g) => g.s0 > from(T, id));
const lip = (d, x, h, fov) => ({ T }) => ({ p: [gap(T, 'may').s0 + d, x, h, 'road'], look: [0, 0.6, 0], fov }); // the player leaps past the camera
// A flight around the player: [when, angle (0 behind, to the right), distance, height, metres it looks ahead], and the view
const around = (keys, fov) => ({ u, smooth }) => { let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++; const [a, b] = [keys[i], keys[i + 1]], q = [keys[i - 1] || a, a, b, keys[i + 2] || b], w = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0])));
  const at = (k) => { const s = (n) => (q[n + 1][k] - q[n - 1][k]) / (q[n + 1][0] - q[n - 1][0] || 1) * (b[0] - a[0]), w2 = w * w, w3 = w2 * w; return (2 * w3 - 3 * w2 + 1) * a[k] + (w3 - 2 * w2 + w) * s(1) + (3 * w2 - 2 * w3) * b[k] + (w3 - w2) * s(2); }, [y, d, h, l] = [1, 2, 3, 4].map(at);
  return { p: [Math.sin(y) * d, h, -Math.cos(y) * d], look: [0, 0.6, l], fov }; };
const JUMP = (pre, dur, cam, tall) => ({ month: 'may', at: 14, pre, dur, pack: [pre - 19.2, HUNT], sharp: 1, front: 0xffa040, clean: 1, cam, tall }); // front: the lit edge of the ramp they leave from

export const SHOTS = {
  // the first seconds
  leapHook: { month: 'aug', at: 14, pre: 20, dur: 1.95, pack: [5.2, AROUND], sharp: 1, clean: 1, cam: go([4.4, 0, 1.4], [4.2, 0.9, -2], [0, 0.6, 0.6], [0, 0.5, 0.8], 58) },
  loopHook: { month: 'aug', at: 14, pre: 14.3, dur: 1.0, stick: 1, pack: [2.5, [[4, -2.6], [7, 2.4], [-6, 2.6], [-9, -2], [12, -1], [17, 2], [-14, 0]]], sharp: 1, blur: 0, clean: 1, cam: go([-3, 3.4, -8], [-2, 3.8, -8.6], [0.6, 1, 6], [0.4, 1.4, 6], 66) },
  diveHook: { month: 'oct', at: 14, pre: 18.62, dur: 1.0, pack: [2, [[8, -3], [13, 2.6], [-26, 3.4], [22, 0.5], [-34, -2.4], [30, -3], [38, 3]]], sharp: 0.4, clean: 1, cam: go([-2.2, 1.7, -5.6], [-1.6, 1.5, -5.2], [0.2, 0.9, 5], [0.2, 0.9, 5], 58) },
  // the year
  grid: { month: 'jan', clock: -4.7, pre: 0.2, dur: 2.95 },
  start: { month: 'jan', clock: -0.35, pre: 0.2, dur: 1.0, sharp: 1, cam: still([31, -2.6, 0.6], [6, -2.4, 0.9], 40) },
  storm: { month: 'jan', at: 20, pre: 3.3, dur: 2, pack: [3.1, TRAIL], sharp: 0.4, clean: 1, cam: go([-2.6, 0.75, 4.2], [-1.2, 1.3, 5.6], [0.5, 0.8, 0], [0, 0.9, -2], 50) },
  alster: { month: 'jan', at: 14, pre: 9.5, dur: 4.15, pack: [2, AROUND], sharp: 1, cam: go([-6, 4.6, -9], [-1.5, 2.6, -7], [2, 0.5, 10], [1, 1.2, 14], 56) },
  kiez: { month: 'mar', at: 14, pre: 1.6, dur: 2.55, pack: [1.4, AROUND], sharp: 0.7 },
  jump88: { month: 'mar', at: 14, pre: 12.45, dur: 5.05, speed: () => 1.08, pack: [4.4, AROUND], sharp: 0.8, clean: 1, cam: go([-1.5, 0.7, -4.6], [2.3, 2, -4.6], [0, 1.1, 6], [-0.3, 0.2, 6], 66) },
  marathon: { month: 'apr', at: 14, pre: 2, dur: 2.55, pack: [1.8, TRAIL], sharp: 0.7, cam: go([2.8, 0.8, 4], [2.2, 1.2, 6], [-0.6, 0.8, -1], [0, 0.8, -2], 52) },
  stadium: { month: 'may', at: 14, pre: 5.42, dur: 3.5, pack: [4.22, AROUND], sharp: 1, clean: 1 },
  launch: JUMP(23.65, 1.75, lip(12, -3.6, 1.2, 50)),
  flight: JUMP(25.6, 2.65, go([-4.4, -1.2, 2.6], [-3.4, 1.6, -4.8], [0, 0.3, 0.6], [0.6, 0.6, 5], 58), go([-4.8, -1.2, 2], [-3.2, 1.7, -5], [0, 0.3, 0.1], [0, 0.7, 2.6], 60)),
  landing: JUMP(28.52, 2.65, go([-1.8, 3, -6.2], [0.3, 1.5, -5.2], [0.2, -0.4, 7], [0, 0.9, 7], 68)),
  heat: { month: 'jun', at: 14, pre: 2, dur: 1.95, clean: 1, pack: [1.8, AROUND], sharp: 0.5 },
  tunnel: { month: 'jun', at: 14, pre: 11.4, dur: 1.95, clean: 1, stick: 1, pack: [2.5, AROUND], sharp: 0.5 },
  trucks: { month: 'jul', at: 14, pre: 5.45, dur: 1.95, pack: [3.45, TRAIL], sharp: 1, clean: 1, cam: go([2.2, 0.8, 4.6], [1.9, 0.8, 4.8], [-0.4, 0.4, -2], [-0.4, 0.4, -2], 62) },
  pride: { month: 'aug', at: 14, pre: 0.85, dur: 1.95, pack: [0.85, AROUND], sharp: 0.7 },
  loop: { month: 'aug', at: 14, pre: 12.75, dur: 3.85, stick: 1, pack: [2.45, AROUND], sharp: 1 },
  balloons: { month: 'aug', at: 14, pre: 17.72, dur: 5.75, speed: () => 1.06, pack: [2.95, AROUND], sharp: 1, clean: 1, cam: around([[0, 0.35, 5.2, 1.5, 4], [0.08, 0.85, 5, 0.4, 2], [0.2, 1.05, 5, -0.8, 1], [0.42, 1.5, 5, 0.3, 0.4], [0.6, 1.7, 5.4, 1.6, 0.2], [0.8, 0.7, 7, 3.4, 3], [1, 0, 5.4, 2, 6]], 62) },
  surge: { month: 'oct', at: 14, pre: 14.9, dur: 3.4, speed: () => 1.2, pack: [2.8, AROUND], sharp: 1, clean: 1, cam: around([[0, -0.4, 5.2, -0.6, 2], [0.35, -1.35, 5.2, 0.2, 0.4], [0.65, -1, 6, 1.6, 1], [1, 0, 5.6, 2.2, 6]], 62) },
  festival: { month: 'sep', at: 14, pre: 3.98, dur: 1.95, pack: [1.93, TRAIL], sharp: 0.7, clean: 1, cam: go([2.2, 1.2, 4], [-1.7, 1.5, 5], [0, 0.2, -1], [0, 0.1, -2], 56) },
  dive: { month: 'oct', at: 14, pre: 17.43, dur: 4.2, clean: 1, pack: [2.5, [[9, -3], [16, 2.6], [-20, 3.4], [24, 0.5], [-26, -2.4], [32, -3], [40, 3]]], sharp: 0.4 },
  shrink: { month: 'nov', at: 14, pre: 7.98, dur: 3.4, pack: [2.5, AROUND], sharp: 0.5 },
  giants: { month: 'nov', at: 14, pre: 16.4, dur: 4.05, speed: () => 1.1, pack: [4.06, [[16, -3], [23, 2.6], [-40, 3.4], [30, 0.5], [-48, -2.4], [37, -3], [45, 3]]], sharp: 1, clean: 1, cam: around([[0, 0, 5.4, 1.4, 5], [0.3, 0.35, 5.6, -0.7, 3], [0.52, 1.15, 5.6, 0.5, 1], [0.7, 0.75, 6.2, 2, 3], [0.88, 0, 5.8, 2, 6], [1, 0, 5.6, 1.8, 6]], 66) },
  market: { month: 'dec', at: 14, pre: 16.25, dur: 2.55, pack: [2, AROUND], sharp: 0.9, blur: 0.4, items: 1, act: use('santa', -0.7), cam: go([-2.6, 1.7, -6], [-1.2, 2.6, -7.6], [0.4, 2, 8], [0, 2.4, 9], 60) },
  finish: { month: 'dec', at: 14, pre: 21.63, dur: 3.4, pack: [3, BEHIND], sharp: 1 },
  end: { month: 'dec', at: 14, pre: 27, dur: 6.9, pack: [8, BEHIND], sharp: 1, cam: ({ T, u, smooth }) => ({ p: [T.marks.finish + 30, -2.5 + 2.5 * smooth(u), 2.4 + 8 * smooth(u), 'road'], look: [T.marks.finish + 150, 0, 15 + 3 * smooth(u), 'road'], fov: 60 }) },
};
