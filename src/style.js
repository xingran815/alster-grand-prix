// Driving with style: every neat thing fills the ring, a full ring turns the next boost into "Volle Fahrt". Also the greeting
// and the hidden finds, which ask for the opposite: slow down, look around, be polite. Pure logic, called by race.js.
import { clamp, sign } from './util.js';
import { F } from './track.js';
import { C } from './cities.js';

const FAHRT = 4;
export const KEYS = 8, SLIP_V = 142 / 3.6;
const GAIN = { drift: [0, 7, 13, 22], trick: 11, near: 6, smash: 4, five: 9, draft: 7, blue: 7, goal: 25, deck: 7, moin: 5, coin: 1.2, star: 14, key: 2, melody: 20, slip: 22, cool: 3 };
const HOLD = 3.2; // seconds without anything neat until the chain ends

export const chainOf = (n) => (n >= 8 ? 2 : n >= 4 ? 1.5 : 1);
export function gain(R, k, why, lv = 1) {
  if (k !== R.me || k.done || k.calm || R.state !== 'race') return;
  const g = GAIN[why], base = Array.isArray(g) ? g[lv] : g * lv, again = k.lastWhy === why && R.t - k.lastT < 1.2 && why !== 'key' && why !== 'smash';
  k.chain++; k.chainT = HOLD; k.bestChain = Math.max(k.bestChain, k.chain); const n = base * chainOf(k.chain) * (again ? 0.5 : 1);
  k.lastWhy = why; k.lastT = R.t; k.points += n; if (k.fahrt <= 0) k.swing = Math.min(100, k.swing + n);
  R.emit('swing', k, { why, n: Math.round(k.swing), chain: k.chain, add: n }); if (k.swing >= 100 && !k.full && k.fahrt <= 0) { k.full = true; R.emit('full', k); }
}
export function drop(R, k) { if (k.chain > 3) R.emit('chainEnd', k, { chain: k.chain }); k.chain = 0; k.chainT = 0; }
// A boost earned by driving sets off the surge once the ring is full.
export function surge(R, k, why) {
  if (!k.full || !(why === 'drift' || why === 'trick' || why === 'pad' || why === 'goal')) return;
  k.full = false; k.fahrt = FAHRT; k.fahrten++; R.emit('fahrt', k, { t: FAHRT });
}
export function egg(R, name, d = {}) { const k = R.me; if (k.eggs.has(name) || !C.FINDS.some((f) => f.id === name)) return; k.eggs.add(name); R.emit('egg', k, { name, ...d }); }

export function stepStyle(R, dt) {
  const k = R.me, T = R.track; if (R.state !== 'race') return; const o = k.f, at = Math.floor(clamp(k.s, 0, T.len - 1));
  if (k.fahrt > 0) { k.fahrt = Math.max(0, k.fahrt - dt); k.swing = (k.fahrt / FAHRT) * 100; if (!k.fahrt) R.emit('fahrtEnd', k); }
  if (k.chain && k.chainT > 0 && T.pace[at] > 0.85 && !(o.fl & (F.STICK | F.GAP)) && !k.calm) { k.chainT -= dt; if (k.chainT <= 0) drop(R, k); } // the clock rests where there is something to see
  if (k.slip60 > 0) { k.slip60 = Math.max(0, k.slip60 - dt); if (!k.slip60) R.emit('slipEnd', k); }
  // --- finds that ask for patience
  if (k.s < R.startS + 12 && R.startS < 100) { k.idle = k.v < 1.5 ? (k.idle || 0) + dt : k.idle || 0; if (k.idle > 4.5) egg(R, 'late'); }
  for (const e of R.spots) {
    if (k.s < e.s || k.s > e.s + e.l) continue;
    if (e.how === 'slow') { e.t = k.v < 6.5 && !k.air ? (e.t || 0) + dt : Math.max(0, (e.t || 0) - dt); if (e.t > (e.hold || 1.6)) egg(R, e.name, { i: e.i }); }
  }
}

// "Moin": what the item button does with empty hands. Rivals nod and lend their slipstream, rows of people wave back.
export function moin(R, k) {
  const now = R.t; if (now - (k.usedT ?? -9) < 0.5 || now < k.hush) return; const twice = now - k.moinT < 1; k.moinT = now; k.wave = 0.9;
  const o = k.f, T = R.track;
  if (twice) { k.hush = now + 3; R.emit('gesabbel', k); return; }
  if (k.calm) { R.emit('moin', k, { to: 'march' }); return; }
  const q = R.karts.filter((b) => b !== k && b.s - k.s > -8 && b.s - k.s < 18 && Math.abs(b.x - k.x) < 9).sort((a, b) => Math.abs(a.s - k.s) - Math.abs(b.s - k.s)).find((b) => now - (b.metT ?? -99) > 20);
  if (q) {
    q.metT = now; q.wave = 1.1; R.met.add(q.id); R.emit('moin', k, { to: 'kart', who: q.id }); R.boost(k, 0.6, 0.92, 'moin'); R.boost(q, 0.6, 0.92, 'moin'); gain(R, k, 'moin'); if (R.met.size === 7) egg(R, 'everyone'); R.emit('greeted', k, { who: q.id }); return;
  }
  const spot = R.spots.find((e) => e.how === 'moin' && k.s > e.s && k.s < e.s + e.l); if (spot) { R.emit('moin', k, { to: 'spot' }); egg(R, spot.name, { i: spot.i }); return; }
  if (o.fl & F.STICK && o.u[1] < -0.2 && T.tubes.some((t) => k.s >= t.s0 && k.s < t.s1)) { R.emit('moin', k, { to: 'spot' }); egg(R, 'rat'); return; }
  const crowd = R.crowdAt(k.s); R.emit('moin', k, { to: crowd ? 'crowd' : 'none' }); if (crowd && now - (k.crowdT ?? -9) > 6) { k.crowdT = now; gain(R, k, 'moin'); }
}

// Someone overtaken, or overtaking, with a hand's breadth between the two.
export function near(R, a, b, j) {
  const ds = b.s - a.s, was = R.passed[j]; R.passed[j] = ds; if (was === undefined || was * ds > 0 || Math.abs(was - ds) > 3) return;
  const dx = Math.abs(b.x - a.x); if (dx < 1.6 || dx > 2.9 || Math.abs(a.v - b.v) < 2.5 || a.air || R.t - (b.nearT ?? -9) < 4) return; b.nearT = R.t; R.emit('near', a, { who: j, side: sign(b.x - a.x) }); gain(R, a, 'near');
}
