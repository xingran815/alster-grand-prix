// Decides what a player would press next. Runs inside the page and only reads the race;
// session.mjs turns the answer into real key presses or finger touches.
// `skill` is 'good' (drifts, tricks, dodges), 'novice' (late, coarse steering and nothing else)
// or 'curious' (good, and goes after the hidden finds).
export function pilot(skill) {
  const R = G.race, T = R.track, k = R.me, last = T.len - 1, good = skill !== 'novice', curious = skill === 'curious';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const want = { gas: true };
  if (R.clock < 0 && curious) return {}; // see 'No rush'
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
  // What the hints of the finds ask for: be late, slow down, say Moin, hit the odd things on the road.
  const missing = (name) => curious && !k.eggs.has(name);
  let slow = false, greet = false, keep = false;
  if (curious) {
    if (missing('late') && k.s < R.startS + 12 && R.startS < 100) return {};
    const odd = R.ents.filter((e) => !e.dead && ((e.egg && missing('bananas')) || (e.type === 'key' && missing('melody')) || (e.type === 'button' && missing('button')) || (e.find && missing(e.find)) || (e.type === 'deck' && e.s < k.s && e.s + e.l > k.s && k.h > 1)));
    const next = odd.filter((e) => e.s + (e.l || 0) > k.s + 1 && e.s < k.s + (e.type === 'deck' ? 60 : 35)).sort((a, b) => a.s - b.s)[0];
    if (next) x = next.x;
    const land = R.spots.find((e) => e.how === 'land' && missing(e.name)); if (land && k.s > land.s - 260 && k.s < land.s + land.l) x = 0;
    slow = R.spots.some((e) => e.how === 'slow' && missing(e.name) && k.s > e.s - k.v * k.v / 14 && k.s < e.s + e.l && k.v > 5);
    if (slow) x = edge; // around the boost pads
    if (next?.type === 'key' && k.v > 26) want.gas = false;
    const camera = R.ents.find((e) => e.type === 'camera' && !e.dead); // wants 142 km/h: save a boost for it
    keep = missing('slip') && ['franz', 'punsch', 'star'].includes(k.item) && k.s < camera?.s - 35 && k.s > camera.s - 300;
    const friend = R.karts.some((b) => b !== k && !R.met.has(b.id) && b.s - k.s > -8 && b.s - k.s < 18 && Math.abs(b.x - k.x) < 9);
    greet = friend || (missing('swan') && R.spots.some((e) => e.name === 'swan' && k.s > e.s && k.s < e.s + e.l)) || (missing('rat') && k.f.u[1] < -0.3);
  }
  x = clamp(x, -edge, edge);

  const steer = (Math.atan2((x - k.x) * 1.1, 11 + k.v * 0.42) - k.phi) * 3.4, dead = good ? 0.22 : 0.45;
  want.left = steer < -dead; want.right = steer > dead;
  if (good) {
    const turning = Math.abs(bend) > 0.0075 && k.v > 20 && (k.drift ? k.drift * bend > 0 : steer * Math.sign(bend) > 0.3);
    const trick = k.air && !k.hop && k.trickOk && k.airT > 0.3 && k.airT < 0.55;
    want.drift = trick || (!k.air || k.hop ? turning && k.driftLv < 2 : false);
  }
  if (slow) { want.gas = false; want.brake = true; want.drift = false; }
  if (greet && !k.item && !(k.roll > 0) && R.t - k.moinT > 1.2) { want.item = !k.prevItem; return want; }
  want.item = !!k.item && !keep && !k.prevItem && R.t % 3 < 0.4; // tap, up to 3 s after getting it
  return want;
}
