// Runs races without graphics: node tools/simulate.mjs [level] [seeds] [city]
import { travel } from '../src/cities.js';
import { Race, DT } from '../src/race.js';
const level = process.argv[2] || 'normal', seeds = +(process.argv[3] || 3), { buildCourse } = await travel(process.argv[4] || 'hamburg');
for (let seed = 1; seed <= seeds; seed++) {
  const c = buildCourse(), R = new Race(c, { level, seed }), T = c.track; R.me.auto = true;
  const cnt = {}, enter = []; let sec = -1, maxAir = 0, bad = '';
  while (R.t < 700 && !R.karts.every((k) => k.done)) {
    R.step({});
    const m = R.me; if (!Number.isFinite(m.s + m.x + m.y + m.v)) { bad = 'NaN'; break; }
    const i = T.sectionAt(m.s); if (i !== sec) { sec = i; enter.push(`${T.sections[i].id}@${R.clock.toFixed(0)}`); }
    if (m.air) maxAir = Math.max(maxAir, m.airT);
    for (const e of R.events) { const key = (e.id === 0 ? 'me.' : '') + e.type; cnt[key] = (cnt[key] || 0) + 1; if (e.type === 'rescue') bad += ` rescue#${e.id}@${T.sections[T.sectionAt(e.s)].id}+${(e.s - T.sections[T.sectionAt(e.s)].s0) | 0}`; if (e.type === 'land' && e.id === 0 && e.big) enter.push(`(air ${e.air.toFixed(1)}s impact ${e.impact.toFixed(0)} past ${Math.min(...T.gaps.map((g) => (e.s >= g.s1 - 2 ? e.s - g.s1 : 1e9))).toFixed(0)}m)`); }
    R.events.length = 0;
  }
  console.log(`\nseed ${seed}`, enter.join(' '));
  console.log('order', R.order.map((k) => `${k.id}:${k.time.toFixed(1)}`).join(' '), 'coins', R.me.coins, 'stars', R.me.stars.size, bad || 'ok');
  if (seed === 1) console.log(JSON.stringify(cnt));
}
