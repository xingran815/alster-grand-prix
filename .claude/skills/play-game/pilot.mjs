// Decides what a player would press next. Runs inside the page and only reads the race;
// session.mjs turns the answer into real key presses or finger touches.
// `skill` is 'good' (drifts, tricks, dodges) or 'novice' (late, coarse steering and nothing else).
export function pilot(skill) {
  const R = G.race, T = R.track, k = R.me, last = T.len - 1, good = skill === 'good';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const want = { gas: true };
  if (R.clock < 0) { want.gas = good ? R.clock > -0.9 : R.clock > -0.1; return want; } // rocket start
  if (k.done) return {};

  const look = 14 + k.v * 0.7, bendAt = (d) => T.k[clamp(Math.floor(k.s + d), 0, last)];
  let bend = 0;
  for (let i = 0; i < 5; i++) bend += bendAt((look * i) / 4) / 5;
  const edge = T.hw[clamp(Math.floor(k.s + look), 0, last)] - 2;
  let x = clamp(bend * 220, -edge, edge) * 0.7;

  // Drive at the nearest thing worth having, then around anything in the way.
  let best = Infinity;
  for (const e of R.ents) {
    const ds = e.s - k.s, dx = Math.abs(e.x - k.x);
    if (ds < 4 || ds > 50 || dx > ds * 0.25 + 1 || e.dead || e.taken > R.t) continue;
    const cost = { pad: 0, star: 2, box: k.item ? NaN : 5, kicker: 8, coin: 14, spray: 3 }[e.type] * 3 + ds + dx * 3;
    if (cost < best) { best = cost; x = e.x; }
  }
  if (good) {
    const trouble = [...R.movers.filter((m) => m.on && !m.gone), ...R.drops];
    for (const m of trouble) {
      const ds = m.s - k.s, r = (m.r || 0.7) + 1.6;
      if (ds > 0 && ds < 12 + k.v * 0.7 && Math.abs(m.x - x) < r) x = m.x + (m.x > 0 ? -r : r);
    }
  }
  x = clamp(x, -edge, edge);

  const steer = (Math.atan2((x - k.x) * 1.1, 11 + k.v * 0.42) - k.phi) * 3.4, dead = good ? 0.22 : 0.45;
  want.left = steer < -dead; want.right = steer > dead;
  if (good) {
    const turning = Math.abs(bend) > 0.0075 && k.v > 20 && (k.drift ? k.drift * bend > 0 : steer * Math.sign(bend) > 0.3);
    const trick = k.air && !k.hop && k.trickOk && k.airT > 0.3 && k.airT < 0.55;
    want.drift = trick || (!k.air || k.hop ? turning && k.driftLv < 2 : false);
  }
  want.item = !!k.item && !k.prevItem && R.t % 3 < 0.4; // tap, up to 3 s after getting it
  return want;
}
