// Race simulation. Pure logic with no rendering, so it runs the same in the browser and in Node.
import { clamp, damp, lerp, rng, sign, smooth } from './util.js';
import { F } from './track.js';
import { lift, nose } from './roofs.js';
import { gain, drop, surge, egg, stepStyle, moin, near, KEYS, SLIP_V } from './style.js';

export const DT = 1 / 120;
export const ITEMS = {
  franz: { name: 'Franzbrötchen', hint: 'A sweet push: fast for a moment' },
  punsch: { name: 'Triple punch', hint: 'Three short pushes, one at a time' },
  snowball: { name: 'Snowball', hint: 'Flies to the kart ahead of you' },
  fisch: { name: 'Fischbrötchen', hint: 'Drop it. Who drives over it spins' },
  globe: { name: 'Snow globe', hint: 'Protects you from one hit' },
  horn: { name: 'Foghorn', hint: 'Blows away everyone close to you' },
  gull: { name: 'Seagull', hint: 'Steals coins from the leader' },
  star: { name: 'Christmas star', hint: 'Nothing can stop you, and you are faster' },
  ice: { name: 'Black ice', hint: 'Freezes everyone ahead of you' },
  santa: { name: 'Flying Santa', hint: 'His sleigh pulls you forward' },
};
// Weights by race position: front runners get defence, back markers get rockets.
const ODDS = [
  { fisch: 5, globe: 3, franz: 2, snowball: 1 },
  { fisch: 3, globe: 2, franz: 4, snowball: 4, horn: 1 },
  { franz: 4, snowball: 5, punsch: 2, horn: 2, globe: 1 },
  { franz: 3, snowball: 4, punsch: 3, horn: 2, star: 1 },
  { punsch: 4, snowball: 3, star: 2, horn: 1, gull: 1 },
  { punsch: 4, star: 3, gull: 2, ice: 1, santa: 1 },
  { punsch: 3, star: 4, gull: 2, ice: 2, santa: 2 },
  { star: 3, ice: 3, santa: 5, punsch: 2 },
];
// lift: how much faster a player goes who has lost touch with the middle of the field
export const LEVELS = {
  easy: { name: 'Easy', top: 0.9, band: 0.05, items: 0.5, help: true, lift: 0.16 },
  normal: { name: 'Normal', top: 0.955, band: 0.055, items: 0.8, lift: 0.13 },
  hard: { name: 'Storm', top: 0.995, band: 0.05, items: 1, lift: 0.08 },
};
const VMAX = 36, BOOST_V = 51, G = 24, KART_W = 0.95;
const DRIFT_T = [0.75, 1.75, 3.1];
const DRIFT_BOOST = [0, 0.75, 1.35, 2.2];

const ATTACK = new Set(['snowball', 'fisch', 'gull', 'horn', 'ice']);
export class Race {
  constructor(course, o = {}) {
    this.track = course.track; this.src = course.ents;
    this.level = LEVELS[o.level || 'normal']; this.r = rng(o.seed ?? 26);
    this.cruise = !!o.cruise; this.assist = o.assist ?? (this.level.help ? 0.55 : 0.3); this.spots = []; this.crowds = []; this.passed = []; this.met = new Set(); this.decked = new Set(); this.keys = [];
    this.events = []; this.t = 0; this.clock = -3.9; this.state = 'grid';
    this.startS = o.startS ?? 60; this.finishS = this.track.finishS;
    this.bananas = 0; this.rubs = []; this.shots = []; this.drops = []; this.gulls = [];
    // Fast lookup of course entities by 10 m cell.
    this.ents = this.src.map((e) => ({ ...e, s0: e.s, x0: e.x, off: 0, taken: 0, dead: false }));
    this.cells = new Map(); this.movers = []; this.zones = []; this.cues = []; this.balls = []; this.tossed = this.ents.filter((e) => e.toss); this.decks = this.ents.filter((e) => e.type === 'deck');
    for (const e of this.ents) {
      if (e.type === 'mover') this.movers.push(e);
      else if (e.type === 'zone') this.zones.push(e);
      else if (e.type === 'cue') this.cues.push(e);
      else if (e.type === 'ball') this.balls.push({ ...e, p: [0, 0, 0], v: [0, 0, 0], on: 0 });
      else if (e.type === 'spot') this.spots.push(e);
      else if (e.type === 'part') this.crowds.push(e); // these people look after themselves
      else for (let c = Math.floor((e.s - 1) / 10); c <= Math.floor((e.s + (e.l || 1)) / 10); c++) {
        if (!this.cells.has(c)) this.cells.set(c, []);
        this.cells.get(c).push(e);
      }
      if (e.type === 'five') this.crowds.push(e);
    }
    const n = this.cruise ? 1 : o.count ?? 8, slot = this.cruise ? 0 : n - 1;
    this.karts = [];
    for (let i = 0; i < n; i++) {
      const human = i === 0, g = human ? slot : i - 1;
      this.karts.push(this.make(i, human, this.startS + (n - 1 - g) * 4.2, g % 2 ? 3 : -3));
    }
    this.me = this.karts[0];
    this.rank();
  }
  make(id, human, s, x) {
    return {
      id, human, auto: false, s, x, phi: 0, v: 0, yawV: 0, h: 0, vy: 0, y: 0, air: false, airT: 0, steer: 0,
      drift: 0, driftT: 0, driftLv: 0, slip: 0, boost: 0, boostK: 1, coins: 0, item: null, uses: 0, roll: 0, rollItem: null,
      spin: 0, ice: 0, star: 0, shield: false, santa: 0, inv: 0, squash: 0, trick: 0, trickDir: 0, trickOk: false,
      draft: 0, stuck: 0, pos: 1, done: false, time: 0, off: false, bump: 0, prevDrift: false, prevItem: false,
      skill: 0.965 + (id * 0.61803 % 1) * 0.06, lane: 0, laneT: 0, useT: 0, stars: new Set(), driftN: 0, big: 0, hits: 0, top: 0,
      launch: 0, bub: 0, fallT: 0, hands: 0, handS: -99, handT: -9, side: 0, sideT: -9, rim: 0, sure: 0, reach: 0, hot: 0, wet: 0, tarT: -9,
      swing: 0, chain: 0, chainT: 0, bestChain: 0, points: 0, full: false, fahrt: 0, fahrten: 0, tricks: 0, trickT: 0, trickN: 0, trickQ: false, wob: 0, wave: 0, moinT: -9, slip60: 0, eggs: new Set(), bend: 0, deck: null,
    };
  }
  emit(type, k, d = {}) { this.events.push({ type, id: k ? k.id : -1, s: k ? k.s : d.s, x: k ? k.x : d.x, ...d }); }

  // Height of any partial ramp under the kart, plus its slope.
  ground(s, x, h = 0) {
    const list = this.cells.get(Math.floor(s / 10));
    if (list) for (const e of list) {
      if (s < e.s || s > e.s + e.l || Math.abs(x - e.x) > (e.w / 2)) continue;
      if (e.type === 'deck') { if (h > e.h - 0.7) { return { h: nose(e, s - e.s), sl: e.kick * Math.max(0, s - e.s - e.l + 5) / 5, deck: e }; } continue; } // a roof: only from above. Its last metres lift the nose
      if (e.type !== 'kicker') continue;
      const t = (s - e.s) / e.l, top = lift(e, t); if (top > h + 0.9) continue; // from the side a ramp is a wall, see touch()
      return { h: top, sl: (e.h / e.l) * (e.flat ? 1.15 - 0.45 * t * t : 3.2 * t - 1.8 * t * t) };
    }
    return null;
  }
  step(input) {
    const dt = DT;
    this.t += dt; this.clock += dt;
    if (this.state === 'grid' && this.clock >= 0) { this.state = 'race'; this.emit('go', null); this.launchAll(); }
    for (const m of this.movers) this.stepMover(m, dt);
    // A tail wind for a player far behind: it starts 25 m behind the fourth kart, is full at 130 m, and is gone before the field is reached.
    { const me = this.me, on = this.state === 'race' && !me.auto && !me.done, s4 = this.order?.[3]?.s ?? me.s; this.lift = damp(this.lift || 0, on ? this.level.lift * smooth((s4 - me.s - 25) / 105) : 0, 1.5, dt); }
    for (const k of this.karts) {
      const human = k.human && !k.auto && !k.done;
      const inp = human ? input : this.brain(k, dt);
      this.stepKart(k, inp, dt, human);
    }
    this.collide(dt); this.stepItems(dt); this.stepShow(dt); stepStyle(this, dt); this.rank();
  }
  launchAll() {
    for (const k of this.karts) {
      // Holding the throttle for the right moment on "1" earns a rocket start.
      const good = k.human ? k.launch > 0.15 && k.launch < 1.15 : this.r() < 0.35;
      if (good) { this.boost(k, 1.1, 1, 'start'); k.v = 14; }
      k.launch = 0;
    }
  }
  boost(k, t, mul = 1, why = '') {
    k.boost = Math.max(k.boost, t); k.boostK = mul; this.emit('boost', k, { why, t }); surge(this, k, why);
  }
  stepMover(m, dt) {
    if (this.state !== 'race') return;
    const me = this.me;
    // Movers wait until the player is near, so the scene is there to be seen.
    if (!m.on) { if (me.s > m.s0 - 330 && me.s < m.s0 + 200) m.on = true; else return; }
    m.age = (m.age || 0) + dt;
    if (m.s - m.s0 < (m.range || 260)) m.s += m.v * dt;
    if (m.sway) m.x = m.x0 + Math.sin(m.age * 0.9 + m.seed * 6) * m.sway;
    m.hit = Math.max(0, (m.hit || 0) - dt);
  }
  stepKart(k, inp, dt, human) {
    const T = this.track, o = T.at(k.s, k.f || (k.f = {}));
    let st = clamp(inp.steer || 0, -1, 1), gas = clamp(inp.gas ?? 1), brake = clamp(inp.brake || 0);
    for (const c of ['boost', 'star', 'ice', 'inv', 'santa', 'squash', 'bump', 'spin', 'draft2', 'sure', 'reach', 'wet', 'wob', 'wave']) if (k[c] > 0) k[c] = Math.max(0, k[c] - dt);
    if (this.state === 'grid') {
      if (gas > 0.5 && this.clock > -1.6) k.launch += dt; else if (gas < 0.5) k.launch = 0;
      k.y = o.p[1]; k.rev = gas; return;
    }
    if (!k.done) k.time += dt;
    const stick = !!(o.fl & F.STICK), gap = !!(o.fl & F.GAP);
    const slick = !!(o.fl & F.ICE), flood = !!(o.fl & F.FLOOD) && k.sure <= 0;
    if (k.santa > 0) { st = clamp((-k.x * 0.12 - k.phi * 2.2), -1, 1); gas = 1; brake = 0; }
    if (k.spin > 0 || k.ice > 0) { gas = 0; brake = 0; st *= k.ice > 0 ? 0.3 : 0; }

    // --- speed
    const edge = Math.abs(k.x) > o.hw - 1.2, away = human && !stick && !gap && Math.abs(k.x) > o.hw - 3 && st * k.x < -0.05; // steering away from the edge: nothing may hold the kart there
    const row = this.t < k.sideT && k.x * k.side > 0; k.rim = damp(k.rim, row ? 0.4 : 0, 6, dt); // along a row of hands the edge is as good as the road
    k.off = edge && !k.air && !stick && !row;
    const pace = T.pace[Math.floor(clamp(k.s, 0, T.len - 1))]; // unhurried where there is something to see
    let vmax = (VMAX + k.coins * 0.22) * (human ? 1 + this.lift : k.perf ?? 1) * (k.cls || 1) * pace;
    if (k.star > 0) vmax *= 1.17;
    if (k.off && k.star <= 0 && k.santa <= 0) vmax *= 0.8;
    if (flood && k.star <= 0) vmax *= 0.955;
    if (o.fl & F.TURF && k.star <= 0) vmax *= 0.86; // grass is slow, so that hairpins can be driven without a drift
    if (k.star <= 0) { if (k.hot > 0.6) vmax *= 1 - 0.22 * (k.hot - 0.35); if (this.t < k.tarT) vmax *= 0.92; } // an overheated engine and soft tar
    if (k.draft > 0.8) vmax *= 1.07;
    let acc = 19 * gas * Math.max(0, 1 - k.v / vmax) + (gas ? 2.2 : 0);
    if (k.boost > 0) { vmax = Math.max(vmax, BOOST_V * k.boostK * (k.cls || 1) * (0.4 + 0.6 * pace)); acc = 62 * clamp((vmax - k.v) / 9); }
    if (k.fahrt > 0) { vmax = Math.max(vmax, 55 * (0.4 + 0.6 * pace)); acc = 66 * clamp((vmax - k.v) / 9); }
    if (k.santa > 0) { vmax = 60; acc = 70 * clamp((vmax - k.v) / 9); }
    if (!k.air) {
      if (k.v > vmax) acc -= (k.v - vmax) * 1.5;
      if (!gas && k.boost <= 0) acc -= 5 + k.v * 0.12;
      if (brake) acc -= k.v > 0.5 ? 40 * brake : 9 * brake;
      if (k.spin > 0) acc -= k.v * 1.9;
      if (k.ice > 0) acc -= k.v * 0.75;
      if (!stick) acc -= o.sl * 6.5;
      if (Math.abs(st) > 0.6 && !k.drift) acc -= 1.6 * Math.abs(st);
      k.v += acc * dt;
    } else if (k.boost > 0) k.v += clamp((BOOST_V * (k.cls || 1) - k.v) / 9) * 20 * dt;
    k.v = clamp(k.v, brake ? -7 : 0, 68);
    if (k.s > T.marks.sink + 5 && k.s < T.marks.dive + 3 && k.v < 8) k.v = Math.min(8, Math.max(0, k.v) + (24 + 40 * brake) * dt); // the flood pulls karts under: nobody stops half in the water
    k.top = Math.max(k.top, k.v);

    // --- steering and drifting
    k.steer = damp(k.steer, st, Math.abs(st) > Math.abs(k.steer) ? 9 : 13, dt);
    const press = !!inp.drift && !k.prevDrift, own = !!inp.drift || k.prevDrift; k.prevDrift = !!inp.drift;
    if (press && !k.air && !stick && k.spin <= 0 && k.v > 13) { k.vy = 3.4; k.air = true; k.hop = true; k.airT = 0; k.y = this.floorY(k, o); this.emit('hop', k); }
    if (press && k.air && k.airT > 0.12 && !k.hop) { if (!k.trick) this.trick(k, st); else if (k.trickT > 0.45) k.trickQ = true; } // pressed a little early: the next one follows on
    if (k.trick) { k.trickT += dt / (k.big ? 0.62 : 0.5); if (k.trickT >= 1) { k.trick = 0; k.tricks++; gain(this, k, 'trick'); if (k.trickQ) this.trick(k, st); } }
    if (human && this.level.help && k.air && !k.hop && !k.tricks && !k.trick && k.airT > (k.big ? 0.4 : 0.15)) this.trick(k, st); // Easy: one trick for each jump comes by itself
    // Easy: a long bend turns into a drift without a button, until the player steers the other way. Whoever uses the button lets go for the boost as usual.
    if (own) k.selfDrift = false; k.bend = human && !own && this.level.help && !stick && Math.abs(st) > 0.5 && Math.abs(o.k) > 0.006 && o.k * st > 0 ? k.bend + dt : 0; const slide = !!inp.drift || k.bend > 0.7 || (k.selfDrift && st * k.drift > 0.25); k.selfDrift = slide && !inp.drift;
    if (slide && !k.drift && !k.air && Math.abs(k.steer) > 0.25 && k.v > 14 && k.spin <= 0) {
      k.drift = sign(k.steer); k.driftT = 0; k.driftLv = 0; this.emit('driftStart', k);
    }
    if (k.drift) {
      const into = k.steer * k.drift;
      if (!k.air) k.driftT += dt * (0.72 + 0.55 * Math.max(0, into));
      let lv = 0; for (const t of DRIFT_T) if (k.driftT > t) lv++;
      if (lv > k.driftLv) { k.driftLv = lv; this.emit('driftLevel', k, { lv }); }
      if (!slide || k.v < 11 || k.spin > 0) {
        if (k.driftLv && k.spin <= 0) { this.boost(k, DRIFT_BOOST[k.driftLv], 1, 'drift'); k.driftN++; gain(this, k, 'drift', k.driftLv); }
        this.emit('driftEnd', k, { lv: k.driftLv, t: k.driftT, spun: k.spin > 0 }); k.drift = 0; k.driftT = 0; k.driftLv = 0;
      }
    }
    const vv = Math.max(0, k.v), bite = clamp(vv / 9);
    let yaw;
    if (k.drift && !away) yaw = k.drift * (0.62 + 0.62 * k.steer * k.drift) * 1.16 * (0.75 + 0.25 * (36 / Math.max(28, vv)));
    else yaw = k.steer * bite * lerp(1.7, 0.86, clamp((vv - 8) / 30)) * (vv > 42 ? 42 / vv : 1) * (human ? inp.turn ?? 1 : 1);
    if (k.v < 0) yaw = -k.steer * 0.9; else if (away && k.v > 0) yaw += k.steer * 0.9 * (1 - bite);
    const grip = k.air ? 2.2 : slick ? 3.4 : flood ? 5 : this.t < k.tarT ? 5.5 : 11;
    if (k.air) yaw *= k.big ? 0.12 : 0.35; // in a leap left and right choose the trick, the flight itself holds its line
    k.yawV = damp(k.yawV, yaw, grip, dt);
    // Path following help: straight ahead means "along the road" in proportion to the assist.
    const sdot = (k.v * (k.big ? 1 : Math.cos(k.phi))) / Math.max(0.35, 1 - o.k * k.x);
    const help = stick || gap || away ? 1 : human ? this.assist : 1;
    k.phi += (k.yawV - o.k * sdot * (1 - help)) * dt;
    if (stick || gap) k.phi = damp(k.phi, 0, 2.2, dt);
    else if (!k.drift && human && Math.abs(st) < 0.1) k.phi = damp(k.phi, 0, this.assist * 2.4, dt);
    if (human && this.level.help && !k.drift && !stick && Math.abs(k.x) > o.hw - 2.4 && k.phi * k.x > 0) k.phi = damp(k.phi, 0, 6, dt); // Easy: the edge pushes back gently
    k.phi = clamp(k.phi, -1.15, 1.15);
    k.slip = damp(k.slip, k.drift ? k.drift * (0.42 + 0.2 * k.steer * k.drift) : k.yawV * (slick ? 0.35 : 0.1), 9, dt);
    k.calm = false; k.gust = 0; let warm = false;
    for (const z of this.zones) {
      if (z.kind === 'demo' && k.s > z.s && k.s < z.s + z.l) k.calm = true; // nobody throws anything at the march
      if (z.kind === 'gust' && k.s > z.s && k.s < z.s + z.l && !stick && !gap) {
        const g = Math.sin(this.t * 0.9 + z.seed * 9); k.gust = g * Math.abs(g); k.x += k.gust * (k.air ? 2.6 : 1.5) * dt;
      }
      if (z.kind === 'heat' && k.s > z.s && k.s < z.s + z.l) warm = true;
      if (z.kind === 'blueline' && k.s > z.s && k.s < z.s + z.l) this.blueLine(k, dt);
    }
    this.heat(k, warm, dt);
    const was = k.s; k.s += sdot * dt * (k.air && !stick ? this.airMap(k, o) : 1);
    k.x += k.v * Math.sin(k.phi) * dt;
    if (k.v < 0 && (k.s < 24 || T.fl[Math.floor(k.s)] & F.GAP)) { k.s = was; k.v = 0; } // backwards the course ends before the start and in front of a leap

    // --- vertical
    const o2 = T.at(k.s, k.f2 || (k.f2 = {}));
    this.vertical(k, o2, dt);
    this.walls(k, o2, dt);
    this.touch(k, dt, human);

    // --- items
    if (k.roll > 0) { k.roll -= dt; if (k.roll <= 0) { k.item = k.rollItem; k.uses = k.item === 'punsch' ? 3 : 1; this.emit('itemReady', k, { item: k.item }); } }
    const use = !!inp.item && !k.prevItem; k.prevItem = !!inp.item;
    if (use && !k.item && k.roll <= 0 && human) moin(this, k);
    else if (use && k.item && !(k.calm && ATTACK.has(k.item)) && k.spin <= 0 && k.ice <= 0) this.useItem(k, !!inp.back);

    // --- lost or stuck: put the kart back on the road
    if (gas > 0.5 && !brake && Math.abs(k.v) < 2.5 && k.spin <= 0 && k.ice <= 0) k.stuck += dt; else k.stuck = 0;
    if (k.stuck > 2.2 || k.fallT > 0.9) this.rescue(k);
    if (!k.done && k.s >= this.finishS) {
      k.done = true; k.finishPos = this.karts.filter((q) => q.done).length; k.pos = k.finishPos;
      k.fahrt = k.boost = k.santa = 0; k.full = false; this.emit('finish', k, { place: k.finishPos });
      if (k.human) this.state = 'done';
    }
  }
  airMap(k, o) { const m = Math.sqrt((1 + o.sl * o.sl) / (1 + (k.lsl || 0) ** 2)); return k.glide && !(o.fl & F.GAP) ? lerp(1, m, clamp(k.h / k.glide.dip)) : m; }
  floorY(k, o) { const g = this.ground(k.s, k.x, k.h); return o.p[1] + o.r[1] * k.x + (g ? g.h : 0); }
  vertical(k, o, dt) {
    const T = this.track, stick = o.fl & F.STICK, gap = o.fl & F.GAP;
    if (stick) {
      if (k.air) this.land(k, 0);
      k.h = 0; k.air = false; k.y = o.p[1]; k.vy = 0; k.wasStick = true; return;
    }
    if (k.wasStick) { k.wasStick = false; k.y = o.p[1] + o.r[1] * k.x; k.vy = 0; }
    const g = gap ? null : this.ground(k.s, k.x, k.h);
    const fy = o.p[1] + o.r[1] * k.x + (g ? g.h : 0);
    if (!k.air) {
      const sl = o.sl + (k.gsl || 0);
      if (gap) {
        k.air = true; k.vy = 0;
      } else {
        if (g?.deck && k.deck !== g.deck) k.vyG = 0; // up a ramp and onto the roof: the wheels stay down
        const dropped = k.y + (k.vyG || 0) * dt - 0.5 * G * dt * dt;
        if (dropped > fy + 0.045 && k.v > 8) {
          k.air = true; k.airT = 0; k.hop = false; k.big = 0; k.lsl = o.sl; k.vy = k.vyG || 0; k.trickOk = k.vy > 4.6;
          if (k.vy > 3) this.emit('jump', k);
        } else { k.vyG = Math.min((fy - k.y) / dt, (o.sl + (g ? g.sl : 0)) * k.v + 3); if (k.vyG < -40) k.vyG = 0; /* a step onto a ramp from the side is no climb */ k.y = fy; k.h = g ? g.h : 0; this.onDeck(k, g); }
      }
    }
    if (gap && k.air && !k.big) { // rolled or hopped over the lip: still a full leap
      k.big = 1; k.hop = false; k.airT = 0; k.lsl = o.sl; k.v = Math.max(k.v, o.vmin * (o.vmin > 52 ? 0.998 : 0.985)); k.vy = Math.max(k.vy, k.v * Math.sin(Math.atan(o.sl))); k.trickOk = true; this.emit('leap', k);
      const g = T.gaps.find((q) => k.s < q.s1); k.glide = g.dip ? g : null;
    }
    if (k.air) {
      k.airT += dt; const i = Math.floor(k.s), sl = T.t[i][1];
      // On the line of the course, then down onto the road like an aircraft: fast and slow karts alike.
      if (k.glide) k.vy = sl * k.v * this.airMap(k, o) + (gap ? (T.p[i][1] + sl * (k.s - i) - k.y) * 2 : -3.5 - k.h * 1.2);
      else k.vy -= (gap || k.big ? (k.g = o.g || k.g || 13) : k.hop ? 26 : 19) * dt;
      k.y += k.vy * dt;
      if (!gap && k.y <= fy) {
        k.y = fy; k.air = false; k.h = g ? g.h : 0; k.vyG = o.sl * k.v; this.land(k, -k.vy + o.sl * k.v); this.onDeck(k, g);
      } else k.h = k.y - (o.p[1] + o.r[1] * k.x);
      if (gap && k.y < o.p[1] - 7) k.fallT += dt; else k.fallT = 0;
    } else k.fallT = 0;
  }
  land(k, impact) {
    const big = k.big, t = k.airT;
    if (!k.hop) {
      // A trick that is nearly round still counts. One that is not costs the boost and the chain, except on Easy and for rivals.
      let n = k.tricks; const cut = k.trick > 0; if (cut && (k.trickT > 0.55 || !k.human || k.auto || this.level.help)) { n++; gain(this, k, 'trick'); } else if (cut) { n = 0; k.wob = 0.6; drop(this, k); this.emit('sloppy', k); }
      this.emit('land', k, { impact, big, air: t, trick: n > 0, n }); if (n) this.boost(k, big ? [1.7, 2, 2.3][Math.min(n, 3) - 1] : 0.7 + 0.2 * Math.min(n, 3), 1, 'trick');
      if (big && n && k === this.me && Math.abs(k.x) < 1.3) for (const e of this.spots) if (e.how === 'land' && Math.abs(k.s - e.s) < e.l) egg(this, e.name, { i: e.i });
      k.squash = 0.35;
    }
    k.hop = false; k.big = 0; k.trick = 0; k.tricks = 0; k.trickN = 0; k.trickQ = false; k.trickOk = false; k.airT = 0; k.vy = 0; k.glide = null;
  }
  trick(k, st) {
    if (!k.trickOk) return;
    // Straight on a somersault, to a side a roll; the same side twice makes the second one a spin.
    const dir = Math.abs(st) > 0.3 ? sign(st) : 0; k.trickSpin = !!dir && dir === k.trickDir && k.trickN > 0 && !k.trickSpin; k.trick = 1; k.trickT = 0; k.trickQ = false; k.trickDir = dir; k.trickN++; this.emit('trick', k, { dir, n: k.trickN });
  }
  // Roofs of trucks, containers and stalls. All of a row in one go is a find of its own.
  onDeck(k, g) {
    const e = g && g.deck; if (!e) { if (k.deck && !k.air) { k.deck = null; if (k === this.me && k.h < 0.5) this.decked.clear(); } return; }
    if (k.deck === e) return; k.deck = e; if (k !== this.me) return; this.decked.add(e.i); this.emit('deck', k, { kind: e.skin, n: this.decked.size }); gain(this, k, 'deck');
    if (e.last && this.decked.size >= e.last) { this.emit('row', k, { i: e.i, kind: e.skin }); if (e.find) egg(this, e.find, { i: e.i }); }
  }
  crowdAt(s) { return this.crowds.some((e) => s > e.s - 25 && s < e.s + (e.l || 1) + 10); }
  // Between a ramp or roof and the edge of the road: too narrow for a kart?
  shut(e, sd) { e.free ??= [-1, 1].map((q) => { let m = 9; for (let s = e.s; s <= e.s + e.l; s++) m = Math.min(m, this.track.at(s, {}).hw - 0.35 - q * e.x - e.w / 2 - 0.75); return m; }); return e.free[sd > 0 ? 1 : 0] < 1; }
  walls(k, o, dt) {
    const lim = o.hw - 0.35 - k.rim;
    if (Math.abs(k.x) > lim) {
      const sd = sign(k.x), hard = Math.abs(k.v * Math.sin(k.phi));
      k.x = sd * lim; if (k.big) { k.phi *= -0.22; return; } // nothing to hit up here, and the leap keeps its speed
      if (k.phi * sd > 0) {
        if (hard > 3 && k.bump <= 0) { this.emit('wall', k, { side: sd, hard }); k.bump = 0.35; if (!(k.human && this.level.help)) k.v *= 1 - Math.min(0.3, hard * 0.016); }
        k.phi *= -0.22; k.yawV *= 0.3; k.v *= 1 - 0.5 * dt; if (hard > 6) drop(this, k);
      }
    }
  }
  // The heatwave: an engine boils over after about 3 s without water. Any spray cools it, and so does the tunnel.
  heat(k, warm, dt) {
    const was = k.hot; if (warm) { if (k.wet <= 0) k.hot = Math.min(1, was + dt / 4.6); if (was < 0.6 && k.hot >= 0.6) this.emit('overheat', k, { strength: 0.7 }); }
    else if (was > 0) { if (was > 0.25 && k.warm) this.emit('cool', k, { why: 'shade', strength: was }); k.hot = Math.max(0, was - dt); }
    k.warm = warm;
  }
  blueLine(k, dt) {
    const on = Math.abs(k.x - this.blueX(k.s)) < 1.15 && !k.air;
    k.blue = clamp((k.blue || 0) + (on ? dt / 1.7 : -dt * 0.8));
    if (k.blue >= 1) { k.blue = 0; this.boost(k, 0.9, 0.95, 'blue'); gain(this, k, 'blue'); }
  }
  // The marathon's blue line cuts the corners, as the shortest route does.
  blueX(s) {
    let a = 0; const T = this.track;
    for (let d = -45; d <= 45; d += 15) a += T.k[clamp(Math.floor(s + d), 0, T.len - 1)] || 0;
    return clamp((a / 7) * 330, -5, 5);
  }
  touch(k, dt, human) {
    const T = this.track, list = this.cells.get(Math.floor(k.s / 10)) || [];
    for (const e of list) {
      const ds = k.s - e.s, dx = Math.abs(k.x - e.x);
      if (e.type === 'pad') {
        if (!k.air && ds > 0 && ds < e.l && dx < e.w / 2 + 0.4 && !(k.padT > this.t)) { k.padT = this.t + 0.5; this.boost(k, 1.15, 1, 'pad'); }
      } else if (e.type === 'coin') {
        if (!e.dead && (!e.toss || this.t - e.born > 0.75) && Math.abs(ds) < 1.5 && dx < 1.5 && (e.on ? Math.abs(k.h - e.on) < 2.2 : k.h < 6.5) && !this.cruiseGhost) { e.dead = true; if (k.coins < 10) k.coins++; else gain(this, k, 'coin'); this.emit('coin', k, { i: e.i, n: k.coins }); }
      } else if (e.type === 'five') {
        if (ds < 0 || ds > e.l || k.x * e.side < 0) continue; k.side = e.side; k.sideT = this.t + 0.1;
        if (T.hw[Math.floor(k.s)] - Math.abs(k.x) < 2.4 && !k.air && k.v > 8 && Math.abs(k.s - k.handS) > 6) this.clap(k, e.side);
      } else if (e.type === 'cup') {
        if (e.dead || Math.abs(ds) > 1.6 || dx > 2.6 || k.h > 1.2) continue; e.dead = true; this.emit('cup', k, { i: e.i, kind: e.kind, strength: 0.7 });
        if (e.kind === 'sandbag') k.sure = 9; else this.boost(k, 0.6, 0.95, 'cup'); // the weight holds the kart on its line in the water
      } else if (e.type === 'spray') {
        if (Math.abs(ds) > 1.6 || dx > e.w || k.h > 2.5 || k.wet > 1) continue; const h = k.hot; k.hot = 0; k.wet = 1.6; this.emit('cool', k, { i: e.i, why: 'water', strength: clamp(0.4 + h * 0.8) }); this.boost(k, 0.45 + h * 0.5, 0.94, 'cool'); gain(this, k, 'cool');
      } else if (e.type === 'tar') {
        if (ds > 0 && ds < e.l && dx < e.w && !k.air) k.tarT = this.t + 0.06;
      } else if (e.type === 'star') {
        if (k.human && !e.dead && Math.abs(ds) < 2 && dx < 1.8 && k.h > e.h - 3.6) { e.dead = true; k.stars.add(this.track.sectionAt(e.s)); this.emit('memory', k, { i: e.i, month: this.track.sectionAt(e.s) }); this.boost(k, 0.7, 1, 'star'); gain(this, k, 'star'); }
      } else if (e.type === 'kicker') {
        if (ds < 0 || ds > e.l || dx > e.w / 2 + 0.75) continue; const sd = sign(k.x - e.x || 1);
        if (lift(e, ds / e.l) < k.h + 0.9) { if (dx > e.w / 2 - 0.2 && this.shut(e, sd)) k.x -= sd * Math.min(dx - e.w / 2 + 0.2, 6 * dt); continue; } // no room beside it: up the ramp
        const out = e.w / 2 + 0.75; k.x = e.x + sd * Math.min(out, Math.max(dx, e.w / 2 + 0.01) + 6 * dt);
        if (k.phi * sd < 0) { if (k.bump <= 0 && !k.air) this.emit('wall', k, { hard: 3, side: -sd }); k.bump = 0.35; k.phi *= -0.2; }
      } else if (e.type === 'deck') {
        // From the road a roof is a wall: slide along its side.
        if (ds < 0 || ds > e.l || dx > e.w / 2 + 0.75) continue; let sd = sign(k.x - e.x || 1); const shut = this.shut(e, sd);
        if (k.h > e.h - 0.7) { if (shut && dx > e.w / 2 - 0.2) k.x -= sd * Math.min(dx - e.w / 2 + 0.2, 12 * dt); continue; }
        if (ds < 1.2 && (dx < e.w / 2 || shut) && k.v > 0) { // into its front: off to the side with room, and on
          if (k.bump <= 0) { this.emit('wall', k, { hard: 8, side: -sd }); k.v *= 0.35; k.bump = 0.5; }
          if (shut) sd = -sd; k.s = e.s - 0.02; k.x += sd * 12 * dt; k.v = Math.min(k.v, 12); if (k.phi * sd < 0) k.phi = 0;
        } else { k.x = e.x + sd * Math.min(e.w / 2 + 0.75, dx + 12 * dt); if (k.phi * sd < 0) { if (k.bump <= 0) this.emit('wall', k, { hard: 3, side: -sd }); k.bump = 0.35; k.phi *= -0.2; } }
      } else if (e.type === 'toy') {
        if (e.dead || Math.abs(ds) > 1.5 || dx > 1.3 || k.h > 2.6 || k.h < -1 || (e.egg && k !== this.me)) continue; e.dead = true; this.emit('smash', k, { i: e.i, kind: e.kind, side: sign(e.x - k.x), v: k.v }); gain(this, k, 'smash');
        if (e.egg && ++this.bananas === 3) egg(this, 'bananas', { i: e.i });
      } else if (e.type === 'key') {
        if (k !== this.me || e.dead || Math.abs(ds) > 1.4 || dx > e.w / 2 + 0.5 || k.air) continue; e.dead = true; const n = this.keys.push(e.n) - 1; this.emit('note', k, { n: e.n, i: e.i }); gain(this, k, 'key'); if (n === KEYS - 1) { this.emit('melody', k); this.boost(k, 1.2, 1, 'melody'); gain(this, k, 'melody'); egg(this, 'melody'); }
      } else if (e.type === 'camera') { // a speed camera with a sense of history
        if (k !== this.me || e.dead || ds < 0) continue; e.dead = true; const kmh = Math.round(k.v * 3.6); if (k.v < SLIP_V) { this.emit('measured', k, { i: e.i, kmh }); continue; }
        k.slip60 = 9; this.emit('slip', k, { i: e.i, kmh }); this.boost(k, 1, 1, 'slip'); gain(this, k, 'slip'); egg(this, 'slip');
      } else if (e.type === 'button') {
        if (k !== this.me || e.dead || Math.abs(ds) > 1.5 || dx > 1.7 || k.h > 1) continue; e.dead = true; egg(this, 'button', { i: e.i });
      } else if (e.type === 'box') {
        if (e.taken > this.t || Math.abs(ds) > 1.5 || dx > 1.45 || k.h > 3) continue;
        e.taken = this.t + 1.4; this.emit('box', k, { i: e.i });
        if (!k.item && k.roll <= 0) {
          const o = ODDS[clamp(this.cruise ? 2 : k.pos - 1 + (8 - this.karts.length), 0, 7)];
          let sum = 0; for (const n in o) sum += o[n];
          let q = this.r() * sum, got = 'franz'; for (const n in o) { q -= o[n]; if (q <= 0) { got = n; break; } }
          k.rollItem = got; k.roll = k.human ? 1.25 : 1.6; k.useT = 1.5 + this.r() * 5; this.emit('roll', k);
        }
      }
    }
    for (const d of this.drops) {
      if (d.dead || Math.abs(k.s - d.s) > 1.3 || Math.abs(k.x - d.x) > 1.25 || k.h > 1.4 || (d.by === k.id && d.age < 0.8)) continue;
      d.dead = true; this.hit(k, 'fisch', d.by);
    }
    for (const m of this.movers) {
      if (m.kind === 'runner' && m.on && k.human && !m.met && Math.abs(k.s - m.s) < 0.8 && Math.abs(k.x - m.x) < 2.7 && !k.air) { m.met = true; this.clap(k, sign(m.x - k.x)); this.boost(k, 0.4, 0.92, 'five'); }
      if (!m.on || Math.abs(k.s - m.s) > m.len / 2 + 0.9 || Math.abs(k.x - m.x) > m.r + 0.7 || k.h > 3 || m.gone) continue;
      if (k.star > 0 || k.santa > 0) { if (m.r < 1.5) m.gone = true; if (!(m.smashT > this.t)) { m.smashT = this.t + 0.8; this.emit('smash', k, { s: m.s, x: m.x }); } if (m.r < 1.5) continue; }
      const side = sign(k.x - m.x || 1), rear = k.s - m.s + m.len / 2 < 0.4 && Math.abs(k.x - m.x) < m.r; // ran into its back, or along its side
      if (m.hit <= 0 && (rear || k.phi * side < 0)) { m.hit = rear ? 1.2 : 0.5; this.emit('wall', k, { hard: rear ? 9 : 4, side: -side, thing: m.kind }); k.v = rear ? Math.min(k.v, m.v * 0.7) : k.v * 0.92; } // one bang, then the way past it is free
      if (rear) { k.s = Math.min(k.s, m.s - m.len / 2 - 0.9); k.x += side * 14 * dt; } else { k.x = m.x + side * (m.r + 0.7); if (k.phi * side < 0) k.phi *= -0.2; }
    }
  }
  // A hand touched in passing. Six in a row give a push.
  clap(k, side) {
    k.hands = this.t - k.handT < 2 ? k.hands + 1 : 1; k.handS = k.s; k.handT = this.t; k.side = side; k.reach = 0.35; this.emit('highfive', k, { n: k.hands, side, strength: clamp(0.35 + k.v / 90 + k.hands * 0.02) });
    if (k.hands % 6 === 0) { this.boost(k, 0.45, 0.92, 'five'); gain(this, k, 'five'); }
  }
  stepShow(dt) {
    const me = this.me; if (this.state === 'grid') return;
    for (const e of this.cues) if (!e.dead && me.s >= e.s) { e.dead = true; if (me.s < e.s + 40) this.emit(e.what, me, { s: e.s, x: 0, i: e.i, strength: e.strength, quiet: !!e.quiet }); }
    for (const e of this.tossed) if (e.born === undefined && me.s > e.toss.at) e.born = this.t;
    for (const b of this.balls) this.stepBall(b, dt);
  }
  // The ball moves over the pitch, not along the road. on: 1 lies ready, 2 on its way, 3 in the net
  stepBall(b, dt) {
    const T = this.track, me = this.me, p = b.p, v = b.v, R = 0.8;
    if (!b.on) { if (me.s < b.s - 120 || me.s > b.s) return; b.on = 1; T.world(b.s, b.x, 13, p); v[0] = v[1] = v[2] = 0; } // comes down from the stands
    const g = b.goal, d = b.dir, was = (p[0] - g[0]) * d[0] + (p[2] - g[2]) * d[1]; v[1] -= 16 * dt; for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
    if (p[1] < g[1] + R) { p[1] = g[1] + R; v[1] = Math.abs(v[1]) > 1.2 ? Math.abs(v[1]) * 0.55 : 0; if (b.on > 1) { v[0] *= 0.86; v[2] *= 0.86; } }
    if (b.on === 1) for (const k of this.karts) {
      if (Math.abs(k.s - b.s) > 6) continue; const q = T.world(k.s, k.x, 0.6 + k.h, b.q || (b.q = [0, 0, 0])), dx = p[0] - q[0], dz = p[2] - q[2]; if (dx * dx + dz * dz > 3.4 || Math.abs(p[1] - q[1]) > 2.2) continue;
      if (!k.human) { v[1] = 9; continue; } // rivals only make it hop
      const o = T.at(k.s, k.f), side = clamp((dx * o.r[0] + dz * o.r[2]) / 1.5, -1, 1) * 3.6, tx = g[0] - d[1] * side - p[0], tz = g[2] + d[0] * side - p[2], L = Math.hypot(tx, tz), sp = Math.max(30, k.v * 1.25), t = L / sp; // hit in the middle it flies straight into the goal
      v[0] = tx / t; v[2] = tz / t; v[1] = Math.min(15, 8 * t + 0.6 / t); b.on = 2; this.emit('kick', k, { strength: clamp(k.v / 45) });
    }
    const now = (p[0] - g[0]) * d[0] + (p[2] - g[2]) * d[1], wide = Math.abs((p[2] - g[2]) * d[0] - (p[0] - g[0]) * d[1]);
    if (b.on === 2 && was < 0 && now >= 0 && wide < 3.4 && p[1] < g[1] + 2.4) { b.on = 3; v[0] *= 0.12; v[2] *= 0.12; if (me.coins < 10) me.coins++; this.boost(me, 0.7, 1, 'goal'); gain(this, me, 'goal'); this.emit('goal', me, { strength: 1 }); }
    if (b.on === 3 && now > 1.1) { v[0] = v[2] = 0; }
  }
  // --- getting hit and hitting
  hit(k, why, by = -1) {
    if (k.inv > 0 || k.star > 0 || k.santa > 0 || k.fahrt > 0 || k.done || k.calm || k.big) { if (!(k.blockT > this.t)) { k.blockT = this.t + 0.6; this.emit('blocked', k); } return false; } // nobody is thrown out of a big leap
    if (k.shield) { k.shield = false; k.inv = 0.8; this.emit('shieldPop', k); return false; }
    if (why === 'ice') { k.ice = clamp(1.1 + k.pos * -0.06 + 0.8, 1, 1.9); k.inv = k.ice + 1; this.emit('frozen', k); }
    else {
      k.spin = 1.05; k.spinDir = this.r() < 0.5 ? -1 : 1; k.v *= why === 'fisch' ? 0.55 : 0.4; k.inv = 2.4;
      const lose = Math.min(k.coins, 2); k.coins -= lose; this.emit('hit', k, { why, by, lose });
    }
    drop(this, k); k.drift = 0; k.driftT = 0; k.driftLv = 0; k.boost = 0; k.hits++;
    return true;
  }
  useItem(k, back) {
    const it = k.item; k.usedT = this.t; k.uses--; if (k.uses <= 0) k.item = null;
    this.emit('use', k, { item: it });
    if (it === 'franz') this.boost(k, 1.7, 1.04, 'item');
    else if (it === 'punsch') this.boost(k, 1.05, 1, 'item');
    else if (it === 'fisch') this.drops.push({ kind: 'fisch', s: k.s - 2.6, x: k.x, age: 0, by: k.id });
    else if (it === 'globe') k.shield = true;
    else if (it === 'star') { k.star = 7; k.ice = 0; }
    else if (it === 'santa') { k.santa = 5.5; k.drift = 0; }
    else if (it === 'snowball') {
      const tgt = back ? null : this.karts.filter((q) => q !== k && q.s > k.s && !q.done).sort((a, b) => a.s - b.s)[0];
      this.shots.push({ s: k.s + (back ? -2.5 : 2.5), x: k.x, v: back ? -30 : k.v + 24, by: k.id, tgt: tgt ? tgt.id : -1, age: 0 });
    } else if (it === 'horn') {
      for (const q of this.karts) if (q !== k && Math.abs(q.s - k.s) < 26) this.hit(q, 'horn', k.id);
      for (const d of this.drops) if (Math.abs(d.s - k.s) < 26) d.dead = true;
      for (const d of this.shots) if (Math.abs(d.s - k.s) < 26) d.dead = true;
    } else if (it === 'ice') { for (const q of this.karts) if (q.pos < k.pos) this.hit(q, 'ice', k.id); }
    else if (it === 'gull') {
      const lead = this.karts.filter((q) => !q.done && q !== k).sort((a, b) => b.s - a.s)[0];
      if (lead) this.gulls.push({ tgt: lead.id, by: k.id, s: k.s, x: k.x, age: 0 });
    }
  }
  stepItems(dt) {
    for (const p of this.shots) {
      p.age += dt;
      const o = this.track.at(p.s, p.f || (p.f = {}));
      if (p.tgt >= 0) { const q = this.karts[p.tgt]; if (q.s > p.s - 2) { p.x = damp(p.x, q.x, clamp(60 / Math.max(4, q.s - p.s), 0.6, 9), dt); p.v = Math.max(p.v, q.v + 16); } }
      p.s += p.v * dt; p.x = clamp(p.x, -o.hw + 0.6, o.hw - 0.6);
      for (const k of this.karts) if ((k.id !== p.by || p.age > 0.7) && Math.abs(k.s - p.s) < 1.7 && Math.abs(k.x - p.x) < 1.4 && k.h < 5) { p.dead = true; this.hit(k, 'snowball', p.by); this.emit('splat', k); }
      if (p.age > 7) p.dead = true;
    }
    for (const d of this.drops) { d.age += dt; if (d.age > 45) d.dead = true; }
    for (const g of this.gulls) {
      const q = this.karts[g.tgt], th = this.karts[g.by]; g.age += dt;
      const gap = q.s - g.s; g.s += Math.max(q.v + 20, gap * 0.9) * dt * (gap > 0 ? 1 : 0); g.x = damp(g.x, q.x, 2, dt); if (gap < 3) g.s = q.s;
      if (gap < 3 && !g.near) { g.near = g.age; this.emit('gullNear', q); }
      if (g.near && g.age - g.near > 0.9) {
        g.dead = true;
        if (this.hit(q, 'gull', g.by)) { const loot = Math.min(3, q.coins); q.coins -= loot; th.coins = Math.min(10, th.coins + loot + 1); if (q.item && !th.item) { th.item = q.item; th.uses = q.uses; } q.item = null; q.roll = 0; }
      }
      if (g.age > 25) g.dead = true;
    }
    for (const n of ['shots', 'drops', 'gulls']) if (this[n].some((p) => p.dead)) this[n] = this[n].filter((p) => !p.dead);
  }
  collide(dt) {
    const K = this.karts;
    for (let i = 0; i < K.length; i++) {
      const a = K[i]; a.drafting = false; if (a.shove) { a.x += a.shove * dt; a.shove *= 1 - 4 * dt; }
      for (let j = 0; j < K.length; j++) {
        if (i === j) continue; const b = K[j], ds = b.s - a.s; if (!i && !a.done) near(this, a, b, j);
        if (ds > 3 && ds < 17 && Math.abs(b.x - a.x) < 1.5 && a.v > 26 && b.v > 22 && !a.air) a.drafting = true;
        if (j <= i || Math.abs(ds) > (a.s > this.track.small[0] && a.s < this.track.small[1] ? 3.4 : 2.1) || /* racing cars are longer */ Math.abs(a.h - b.h) > 1.4) continue;
        const dx = b.x - a.x; if (Math.abs(dx) > KART_W * 2 - 0.25) continue;
        if (a.star > 0 && b.star <= 0) { this.hit(b, 'star', a.id); continue; }
        if (b.star > 0 && a.star <= 0) { this.hit(a, 'star', b.id); continue; }
        if (a.fahrt > 0 || b.fahrt > 0) { const q = a.fahrt > 0 ? b : a, me = q === b ? a : b; if (!q.shove || Math.abs(q.shove) < 3) { q.shove = 9 * sign(q.x - me.x || 1); this.emit('kartBump', q, { other: me.id, hard: 3 }); } continue; } // swept aside, nobody spins
        const push = (KART_W * 2 - 0.2 - Math.abs(dx)) * 0.5 * sign(dx || i - j);
        a.x -= push * 0.35; b.x += push * 0.35;
        const dv = a.v - b.v; if (ds > 1 && dv > 0) { a.v -= dv * 0.25; b.v += dv * 0.2; } else if (ds < -1 && dv < 0) { b.v += dv * 0.25; a.v -= dv * 0.2; }
        // One bump for each contact, however long the two rub along each other; another only for a hard knock.
        const c = i * 8 + j, q = this.rubs[c] || (this.rubs[c] = { t: -9, e: -9 }); if (this.t - q.t > 0.6 || (Math.abs(dv) > 7 && this.t - q.e > 0.8)) { q.e = this.t; this.emit('kartBump', a, { other: b.id, hard: Math.abs(dv) + 2 }); a.shove = -3.5 * sign(push); b.shove = -a.shove; } q.t = this.t;
      }
      if (a.drafting) { a.draft = Math.min(2, a.draft + dt); if (a.draft > 1.5 && a.boost <= 0) { this.boost(a, 0.7, 0.95, 'draft'); gain(this, a, 'draft'); a.draft = 0; } } else a.draft = Math.max(0, a.draft - dt * 2);
    }
  }
  rank() {
    const l = [...this.karts].sort((a, b) => (b.done - a.done) || (a.done ? a.finishPos - b.finishPos : b.s - a.s));
    l.forEach((k, i) => { if (!k.done) k.pos = i + 1; });
    this.order = l;
  }
  rescue(k) {
    const T = this.track; let s = k.s;
    for (const g of T.gaps) if (s >= g.s0 - 5 && s < g.s1 + 4) s = g.s1 + 6;
    Object.assign(k, { s, x: clamp(k.x, -3, 3), phi: 0, v: 14, vy: 0, vyG: 0, air: false, h: 0, stuck: 0, fallT: 0, spin: 0, inv: 2, big: 0, drift: 0, trick: 0, tricks: 0, trickN: 0, trickQ: false, trickOk: false, hop: false, glide: null });
    k.y = T.at(k.s, {}).p[1]; this.emit('rescue', k);
  }
  warp(s) { // practice and testing: put the whole field at a point on the course
    this.karts.forEach((k, i) => Object.assign(k, { s: s - i * 4, x: (i % 2 ? 1 : -1) * 2.4 * (i > 0), phi: 0, v: 26, vy: 0, vyG: 0, air: false, h: 0, big: 0, y: this.track.at(s - i * 4, {}).p[1] }));
  }
  // --- driver for rivals, the finish lap and automatic tests
  brain(k, dt) {
    const T = this.track, inp = k.inp || (k.inp = {});
    if (this.state === 'grid') { inp.gas = this.clock > -0.6 ? 1 : 0; inp.steer = 0; return inp; }
    const look = 16 + k.v * 0.75, n = T.len - 1, i = clamp(Math.floor(k.s), 0, n);
    let kk = 0; for (let d = 0; d < 5; d++) kk += T.k[clamp(Math.floor(k.s + (look * d) / 4), 0, n)]; kk /= 5;
    const hw = T.hw[clamp(Math.floor(k.s + look), 0, n)] - 2;
    k.laneT -= dt; if (k.laneT <= 0) { k.laneT = 1.5 + this.r() * 3; k.lane = (this.r() * 2 - 1) * (k.auto ? 1 : 3.2); }
    let tx = clamp(kk * 260, -hw, hw) * 0.8 + k.lane;
    // Aim for pads, boxes and coins; swerve around trouble.
    let best = 1e9;
    for (let c = Math.floor(k.s / 10); c < Math.floor((k.s + 55) / 10); c++) for (const e of this.cells.get(c) || []) {
      const ds = e.s - k.s; if (ds < 3 || Math.abs(e.x - k.x) > ds * 0.3 + 1) continue;
      const want = e.type === 'pad' ? 0 : e.type === 'box' && !k.item && e.taken < this.t ? 4 : e.type === 'kicker' && (k.id % 2 || k.auto) ? 6 : e.type === 'star' && k.auto && !e.dead ? 1 : e.type === 'coin' && !e.dead && k.auto ? 14 : e.type === 'spray' && k.hot > 0.15 ? 2 : e.type === 'deck' && k.h > e.h - 0.7 ? 0 : (e.type === 'key' || e.type === 'toy' || e.type === 'button') && k.auto && !e.dead ? 8 : -1;
      if (want >= 0 && ds + want * 3 + Math.abs(e.x - k.x) * 3 < best) { best = ds + want * 3 + Math.abs(e.x - k.x) * 3; tx = e.x + (e.type === 'pad' || e.type === 'kicker' || e.type === 'deck' ? clamp(k.lane, -1, 1) * 0.6 : e.type === 'spray' ? clamp(k.lane, -2, 2) * 0.8 : 0); }
    }
    const avoid = (s, x, r, l = 0) => { const ds = s - k.s; if (ds > -l && ds < l + 14 + k.v * 0.7 && Math.abs(x - tx) < r + 1.5) tx = x + (r + 2) * (Math.abs(x + (r + 2)) < hw + 1 && (k.x > x || x < -hw + r + 1) ? 1 : -1); };
    for (const e of this.decks) if (k.h < e.h - 0.7 && !(this.ground(k.s, k.x, k.h) && Math.abs(k.x - e.x) < e.w / 2)) avoid(e.s + e.l / 2, e.x, e.w / 2, e.l / 2);
    if (k.star <= 0) { for (const m of this.movers) if (m.on && !m.gone) avoid(m.s, m.x, m.r, m.len / 2); for (const d of this.drops) avoid(d.s, d.x, 0.7); }
    // Rivals keep a kart's width from each other and stay out of the space right behind the player, where the camera is.
    if (!k.human) for (const q of this.karts) { const ds = q.s - k.s; if (q === k || ds < -3 || ds > (q.human ? 13 : 8) || Math.abs(q.x - tx) > 2.9) continue; const a = q.x + 3 * sign(k.x - q.x), b = q.x - 3 * sign(k.x - q.x); tx = Math.abs(a) < hw + 0.6 ? a : b; }
    tx = clamp(tx, -hw - 0.4, hw + 0.4);
    const want = Math.atan2((tx - k.x) * 1.15, 11 + k.v * 0.42);
    inp.steer = clamp((want - k.phi) * 3.4, -1, 1); inp.brake = 0; inp.gas = 1;
    // Long bends: rivals bank mini boosts as a skilled player would.
    const bend = Math.abs(kk) > 0.0085;
    k.aiDrift = bend && k.v > 24 ? (k.aiDrift || 0) + dt : 0;
    inp.drift = k.big && k.airT > 0.4 && k.airT < 0.5; if (!k.big && k.trickOk && k.airT > 0.2 && k.airT < 0.3 && k.id % 3) inp.drift = true;
    if (k.aiDrift > 1.5 && !(k.aiB > this.t)) { k.aiB = this.t + 2.4; this.boost(k, 0.55, 0.94, 'drift'); }
    // Pace: a gentle elastic band around the player keeps the race close without cheating at the line.
    if (!k.human) {
      const gap = this.me.s - k.s, L = this.level;
      const spread = (4 - k.id) * 9;
      k.perf = L.top * k.skill + clamp((gap + spread) / 260, -1, 1.2) * L.band; if (Math.abs(this.me.x - k.x) < 2.6 && Math.abs(gap) < 10) k.perf *= gap > 1 ? 0.94 : gap < -1 ? 1.03 : 1;
    } else k.perf = 1;
    inp.item = false;
    if (k.item) {
      k.useT -= dt * this.level.items;
      const ahead = this.karts.some((q) => q !== k && q.s > k.s && q.s - k.s < 60), near = this.karts.some((q) => q !== k && Math.abs(q.s - k.s) < 22), behind = this.karts.some((q) => q !== k && k.s - q.s > 3 && k.s - q.s < 25);
      const ok = { snowball: ahead, horn: near, fisch: behind, franz: Math.abs(kk) < 0.006, punsch: Math.abs(kk) < 0.007 }[k.item] ?? true;
      if (k.useT <= 0 && ok && !k.prevItem) { inp.item = true; k.useT = k.item === 'punsch' ? 1.4 : 2; }
      if (k.useT < -12) inp.item = !k.prevItem;
    }
    // After the finish: roll out in two rows on the square, between the crowd.
    if (k.done) { const d = T.finishS + 92 - k.finishPos * 5 - k.s; inp.steer = clamp((Math.atan2((k.finishPos % 2 ? -2.6 : 2.6) - k.x, 14) - k.phi) * 3, -1, 1); inp.drift = false; inp.gas = d > 0 && k.v < Math.min(14, d) ? 0.6 : 0; inp.brake = d < 0 || k.v * k.v > d * 36 ? +(k.v > 0.6) : 0; inp.item = false; }
    return inp;
  }
}
