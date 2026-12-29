// Ties simulation, picture and sound together for one race.
import * as THREE from '../vendor/three.module.min.js';
import { aimShadows } from './lean.js';
import { U, Q, tidyLists } from './gfx.js';
import { World } from './world.js';
import { C, trait } from './cities.js';
import { makeKart, poseKart, loadModels, festive, S as PROP } from './models.js';
import { loadPeople } from './people.js';
import { loadBuildings, setSnow } from './buildings.js';
import { loadGround } from './light.js';
import { egg } from './style.js';
import { Finds, bread } from './finds.js';
import { Show } from './show.js';
import { flight, lens, pace, ride, shine, show, tempo } from './leaps.js';
import { sweat, hiss, boil } from './heat.js';
import { Particles, Tracks, Things, Flame } from './fx.js';
import { Race, DT } from './race.js';
import { F } from './track.js';
import { clamp, damp, lerp, smooth } from './util.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const POSE = ['s', 'x', 'h', 'y', 'phi', 'slip'];
// Weather that changes within a stretch: [mark, second weather, metres before and after the mark over which it changes]
const DRIFT_COL = [0xffc890, 0x4aa8ff, 0xff8a20, 0xd860ff];

export class Game {
  constructor(pic, course) { this.inWater = false; this.pic = pic; this.course = course; this.T = course.track; this.world = new World(course, pic.scene); this.karts = []; this.t = 0; this.acc = 0; this.hooks = []; this.cam = { yaw: 0, dist: 5.4, shake: 0, roll: 0, fov: 66, p: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), mode: 'chase' }; this.light = new THREE.Color(1, 1, 1); this.slow = this.clear = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.shake = this.calm ? 0.3 : 1; }
  async load(step, begin) {
    this.parts = new Particles(this.pic.scene); this.tracks = new Tracks(this.pic.scene); this.things = new Things(this.pic.scene, this.course); this.show = new Show(this.pic.scene, this.course, this.parts); this.finds = new Finds(this.pic.scene, this.course, this.parts); const n = this.T.sections.length, clock = this.clock = { build: [], ready: [], warm: [] };
    const bl = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false, alphaMap: blob(), polygonOffset: true, polygonOffsetFactor: -5 })); this.blob = bl; bl.visible = false;
    // December first, because the title stands there. begin() has to start a race on it.
    for (const i of [n - 1, ...Array(n - 1).keys()]) {
      await step((i + 1) % n / n * 0.7); let t = performance.now(); this.world.build(i); clock.build.push(performance.now() - t); t = performance.now();
      if (i === n - 1) { begin(); for (let s = 0; s < this.T.len; s += 4) this.air(s); if (this.T.marks.dive) this.air(this.T.marks.dive); clock.sky = performance.now() - t; t = performance.now(); } this.warm(i, true); clock.ready.push(performance.now() - t);
    }
    tidyLists(); const t = performance.now(), P = this.pic.r.info.programs; for (let k = 0; k < P.length; k = P.filter((p) => p.isReady()).length) { if (performance.now() - t > 3e4) break; await step(0.7 + 0.2 * k / P.length); } clock.wait = performance.now() - t;
    for (let i = 0; i < n; i++) { await step(0.9 + 0.1 * i / n); const t = performance.now(); this.warm(i); clock.warm.push(performance.now() - t); }
  }
  // Shows a month once, very small: it moves to the graphics card, leaves memory, and does not make the race stutter later.
  // With early set it only hands over the shaders, which the browser can then prepare while the next months are built.
  warm(i, early) {
    const W = this.world, m = this.T.sections[i].s0 + 200, rest = i ? [] : this.pic.scene.children.filter((o) => !W.sec.some((c) => c?.g === o));
    W.show(m); this.air(m); this.pic.shadowAt(V.set(...this.T.p[m])); if (early) this.pic.early(W.sec[i].g, ...rest); else { if (!i) this.karts.forEach((k) => k.race(true)); this.pic.warm(W.sec[i].g, ...rest); if (!i) { this.karts.forEach((k) => k.race(false)); this.pic.warm(...rest); } } // the racing cars too
  }
  // Files that every month needs. Call it once, before load().
  static files(step = () => {}) { let n = 0; const all = [loadGround(), loadBuildings(), loadPeople(), loadModels()]; return Promise.all(all.map((p) => p.then(() => step(++n / all.length)))); }
  start(o) {
    this.opt = o; this.fly = 0; this.own = false; this.old = this.karts.flatMap((k) => [k, k.near, k.far].filter(Boolean)); for (const k of this.old) this.pic.scene.remove(k.g, k.shadow || k.g); this.things.clear(); this.show.reset(this.world); this.finds.reset(); this.race = new Race(this.course, o); const order = [o.driver || 0]; for (let i = 0; i < 8; i++) if (i !== order[0]) order.push(i); this.order = order; this.karts = this.race.karts.map((k, i) => { const mk = (lod) => { const q = makeKart(C.DRIVERS[order[i]], lod); q.g.visible = false; q.flame = new Flame(q.body); this.pic.scene.add(q.g); if (this.bread) bread(q); return q; }, m = mk(i ? 1 : 0); m.near = i && Q.level ? mk(0) : null; k.name = C.DRIVERS[order[i]].name; k.def = order[i]; m.shadow = this.blob.clone(); m.shadow.visible = true; this.pic.scene.add(m.shadow); return m; });
    if (o.month || o.at) { this.race.warp(this.T.sections[o.month || 0].s0 + (o.at ?? 14)); this.race.state = 'race'; this.race.clock = 0; this.race.me.time = 0; } this.sec = -1; this.inWater = false; this.clear = 0; this.acc = 0; this.t = 0; this.card = -1; this.enter(this.T.sectionAt(this.race.me.s), true); this.cam.mode = 'chase'; this.leap = {}; this.camera(0, true); this.slow = this.stop = this.calmSky = 0; this.finished = 0; this.hello = 0;
  }
  enter(i, cut) {
    if (i === this.sec) return; this.sec = i; if (this.inWunder) { this.inWunder = false; if (!cut) this.emit('grow'); } this.emit('month', { i }); this.card = -1;
  }
  // Light, weather and snow at s: they change over around the start of a month (T.blend) and at the gates.
  air(s) {
    const S = this.T.sections, B = this.T.blend, i = this.T.sectionAt(s), id = (k) => S[k].id, head = (k) => { const t = this.T.t[S[k].s0 + 20]; return Math.atan2(t[0], t[2]); }, snow = (k) => ((s > this.T.small[0] && k === this.T.small[2]) || (s > this.T.marks.dive && s < this.T.marks.rise) ? 0 : C.SCENES[id(k)].road.snow || 0), wet = (k) => C.SCENES[id(k)].road.wet ?? 0.2;
    let b = i; if (S[i + 1] && s > S[i + 1].s0 - B.before) b = i + 1; const a = b > i ? i : i && s < S[i].s0 + B.after ? i - 1 : i, w = a < b ? smooth((s - S[b].s0 + B.before) / (B.before + B.after)) : 0;
    const sn = lerp(snow(a), snow(b), w); setSnow(clamp(sn * 1.8)); PROP.snow.value = clamp(sn * 1.6); U.cover.value = clamp(sn * 1.5); U.damp.value = clamp(lerp(wet(a), wet(b), w) * 1.3); festive(trait(id(i)).xmas !== false); const g = C.GATES[id(a)], M = this.T.marks, gate = !g ? -1e3 : g.until && s > (M[g.at] + M[g.until]) / 2 ? M[g.until] - s : s - M[g.at];
    if (a < b) this.pic.blend(gate > 0 ? g.light : id(a), id(b), w, head(a), head(b)); else if (g?.night && gate > 40) { const [n0, n1] = this.world.sec[a]?.dusk || [0, 1], q = s - S[a].s0; this.pic.blend(g.light, g.night, smooth((q - n0) / 70) * (1 - smooth((q - n1) / 60)), head(a)); } else this.pic.blend(id(a), gate > -100 ? g.light : id(a), g ? smooth((gate + g.before) / (g.before + g.after)) : 0, head(a)); this.pic.fx.zoom = a === this.T.small[2] ? smooth((gate + 20) / 15) * (1 - smooth((gate + 4) / 22)) * 0.55 : 0; /* the world grows around the player */
  }
  emit(type, d = {}) { for (const h of this.hooks) h(type, d); }
  // dt in real seconds. Long frames are cut, never skipped.
  update(dt, input) {
    if (this.hello > 0 && (this.hello -= dt) <= 0) { const n = this.race.met.size; for (const k of this.race.karts) k.wave = 1.8; this.show.hype = 1; this.emit('ev', { type: 'moinAll', id: 0, n, s: this.race.me.s, x: this.race.me.x }); } // the square answers
    const R = this.race, me = R.me; dt = Math.min(dt, 0.05); const gap = me.big && me.air && this.T.gaps.find((g) => me.s > g.s0 - 6 && me.s < g.s1); this.gap = gap; this.fly = gap ? clamp((me.s - gap.s0) / (gap.s1 - gap.s0), 0.01, 1) : 0; /* how far across a gap */ this.flown = gap ? me.s - gap.s0 : me.big ? this.flown : 0; this.own = !!gap && this.T.sectionAt(gap.s0) === this.T.small[2]; /* the leap in the model world has a flight of its own */ const high = !!gap?.high, run = this.own ? pace(this.fly) : high ? tempo(this.fly) : 1; this.slow = this.own || high ? damp(this.slow, Math.min(1, (1 - run) * 1.6), 9, dt) : damp(this.slow, this.fly > 0.14 && this.fly < 0.6 ? 1 : 0, 6, dt); this.stop = Math.max(0, (this.stop || 0) - dt); this.taught = damp(this.taught ?? 1, this.teach ?? 1, 9, dt); const sp = this.taught * (this.stop ? 0.12 : this.own || high || gap?.dip ? run : lerp(1, 0.5, this.slow)); /* a heavy landing holds the picture for a moment */ this.acc += dt * sp; this.simDt = dt * sp;
    while (this.acc >= DT) { if (this.acc < DT * 2) this.keep(R); R.step(input); this.acc -= DT; for (const e of R.events) this.react(e); R.events.length = 0; }
    this.clear = damp(this.clear, me.air && !me.hop && !(this.T.at(me.s, {}).fl & F.STICK) ? 1 : 0, 9, dt); /* time to look around: no blur in the air */ this.t += dt * sp; const back = this.between(R, this.acc / DT); this.draw(dt * sp, dt); back(); return R;
  }
  // The race runs in fixed steps, the picture does not: show everybody between the last two steps.
  // Where a driver's head is on the screen, or null.
  screenOf(i) { const m = this.karts[i]; if (!m || !m.g.visible) return null; V.copy(m.g.position).addScaledVector(this.cam.up, 1.55).project(this.pic.cam); return V.z > 1 || Math.abs(V.x) > 1 || Math.abs(V.y) > 1 ? null : [(V.x + 1) / 2 * this.pic.w + 14, (1 - V.y) / 2 * this.pic.h - 44]; }
  keep(R) { for (const l of [R.karts, R.movers, R.shots]) for (const k of l) { const o = k.was || (k.was = {}); for (const p of POSE) o[p] = k[p]; } }
  between(R, a) {
    const l = [...R.karts, ...R.movers, ...R.shots].filter((k) => k.was && Math.abs(k.s - k.was.s) < 3), now = l.map((k) => POSE.map((p) => k[p])); for (const k of l) for (const p of POSE) if (k[p] !== undefined && k.was[p] !== undefined) k[p] = lerp(k.was[p], k[p], a);
    return () => l.forEach((k, i) => POSE.forEach((p, j) => { if (now[i][j] !== undefined) k[p] = now[i][j]; }));
  }
  draw(dt, real) {
    const R = this.race, me = R.me, T = this.T; U.time.value = this.t; const i = T.sectionAt(Math.min(me.s, T.len - 1)); this.world.show(me.s); this.enter(i); this.air(me.s); const c = this.world.sec[i], ls = me.s - T.sections[i].s0;
    if (i === T.small[2]) { const inn = me.s > T.small[0] - 4; if (inn !== this.inWunder) { this.inWunder = inn; this.emit(inn ? 'shrink' : 'grow'); } }
    const cards = C.MONTHS[i].cards; let ci = 0; cards.forEach((q, k) => { if (ls >= q.at) ci = k; }); if (ci !== this.card) { this.card = ci; this.emit('card', { i, k: ci }); }
    { const high = T.gaps.filter((q) => q.high), g = high.find((q) => me.s < q.s1 + 400) ?? high[0], v = g ? (me.s - g.s0) / (g.s1 - g.s0) : -1; this.pic.env.clear = lerp(1, 0.28, smooth((v - 0.02) / 0.2) * smooth((1.25 - v) / 0.3)); this.pic.env.sunDir = this.pic.sunDir; this.world.sky = this.pic.env; shine(this, c); } /* clear air high above the city */
    this.world.update(this.t, dt, me.s); this.light.copy(this.pic.env.hs).multiplyScalar(0.45 * this.pic.env.hemi).add(new THREE.Color(0.35, 0.35, 0.36).multiplyScalar(0.6 + Math.min(2, this.pic.env.sunI) * 0.35)); this.parts.tick(this.t, this.light);
    R.karts.forEach((k, n) => { this.detail(k, n); const m = this.karts[n]; const vis = Math.abs(k.s - me.s) < 320 && this.world.on.includes(T.sectionAt(Math.min(k.s, T.len - 1))); m.g.visible = vis; m.shadow.visible = vis; if (!vis) return; if (n && (this.cam.fly > 0.2 || this.leap.k > 0.2)) { const e = this.pic.cam.position; O.copy(this.karts[0].g.position).sub(e); W.copy(m.g.position).sub(e); const t = W.dot(O) / O.lengthSq(); if (W.length() < 4.6 || (t > 0 && t < 0.95 && W.addScaledVector(O, -t).length() < 2)) m.g.visible = false; } /* nobody flies into the camera */ this.model(k, m); if (n && Math.abs(k.s - me.s) < 14) m.glance = damp(m.glance || 0, clamp((k.x - me.x) * 0.2, -0.7, 0.7) * (Math.sin(this.t * 0.7 + n) > 0.3 ? 1 : 0), 4, dt); poseKart(m, k, T, dt, this.t); m.flame.set(k.fahrt > 0 ? 1.7 : k.boost > 0 || k.santa > 0 ? 1 : 0, dt); this.under(k, m); this.trail(k, m, dt); });
    this.show.update(this, dt); this.finds.update(this, dt); this.things.sync(R, this.pic.cam, this.t, dt); U.cheer.value = 0.45 + 0.25 * Math.sin(this.t * 0.5) + (this.finished ? 0.8 : 0);
    this.calmSky = Math.max(0, this.calmSky - (real || dt)); if (this.pic.env.storm && !this.calmSky && Math.random() < dt * 0.22) { this.calmSky = 1.5; /* never a flicker */ this.pic.flash = 1; this.emit('thunder'); }
    if (this.own) show(this, dt); ride(this, dt); this.camera(dt, false, real); lens(this, real || dt); const eye = this.pic.cam.position, wet = me.s > T.marks.dive && me.s < T.marks.rise;
    if (wet !== this.inWater) { this.inWater = wet; this.emit(wet ? 'dive' : 'surface'); this.pic.fx.drops = wet ? 0.5 : 1; this.cam.shake = Math.max(this.cam.shake, 0.7); const d = this.pic.cam.getWorldDirection(W), r = () => Math.random() - 0.5; for (let i = 0; i < 70; i++) this.parts.add(V.copy(eye).addScaledVector(d, 3 + Math.random() * 5).add(O.set(r() * 6, r() * 3, r() * 6)), O.set(r() * 5, wet ? 2 : 4 * Math.random(), r() * 5), 0.5 + Math.random() * 0.4, 0xd8fff6, wet ? 2 : 0, 0.05, wet ? 0.12 : 0.22, wet ? 2 : -9, 1); }
    const fx = this.pic.fx; fx.white = Math.max(0, (fx.white || 0) - (real || dt) * 1.6); fx.speed = damp(fx.speed, (me.fahrt > 0 ? 1.1 : me.boost > 0 ? 0.75 : 0) + clamp((me.v - 40) / 30) * 0.5, 6, real || dt) * (1 - this.clear); fx.slow = this.slow; fx.drops = Math.max(0, (fx.drops || 0) - dt * 0.5); this.pic.tick(dt, this.camV || V.set(0, 0, 0), Math.sin(this.t * 0.9) * this.pic.env.wind); this.pic.shadowAt(this.karts[0].g.position); this.pic.headlight(this.karts[0]); this.pic.focus(T, me.s, this.world.on.map((q) => this.world.sec[q]), Math.max(this.cam.mode === 'orbit' ? 0.4 : 0, this.clear)); aimShadows(this.pic.cam, this.pic.sun); this.world.lod(this.pic.cam.position, this.pic.cam, me.s);
  }
  render() { const [y, hide, k] = this.world.mirror(this.race.me.s); this.pic.render(y, [...hide, this.tracks.mesh], k);
    if (this.old) { for (const k of this.old) k.g.traverse((o) => { if (o.skeleton) o.skeleton.dispose(); if (o.material?.type === 'MeshStandardMaterial' && !o.material.userData.shared) o.material.dispose(); }); this.old = null; } // the last race's bones and paint, once the new karts have taken over their shaders
  }
  // Inside Miniatur Wunderland everybody drives a racing car.
  model(k, m) {
    const on = k.s > this.T.small[0] && k.s < this.T.small[1]; if (on !== m.car) { m.race(on); m.flame.racer(on); } if (on === !!k.car) return; k.car = on; if (Math.abs(k.s - this.race.me.s) < 60 && this.t > 0.1) this.parts.burst(V.copy(m.g.position).setY(m.g.position.y + 0.6), k.human ? 40 : 14, 7, 0.7, [0xffffff, 0xffe9a0, C.DRIVERS[k.def].body], 1, 0.05, 0.01, -5);
  }
  // Rivals next to the player get the full model.
  detail(k, n) {
    const m = this.karts[n], q = m.near || m.far; if (!q) return; const d = k.s - this.race.me.s, close = d > -9 && d < (m.far ? 14 : 12); if (close === !!m.far) return;
    q.shadow = m.shadow; q.near = m.far ? m : null; q.far = m.far ? null : m; q.glance = m.glance; m.near = m.far = null; m.g.visible = false; this.karts[n] = q;
  }
  under(k, m) { const f = m.f; if (f.fl & F.GAP) { m.shadow.visible = false; return; } const g = this.race.ground(k.s, k.x, k.h), h = Math.max(0, k.h - (g ? g.h : 0)); m.shadow.position.set(f.p[0] + f.r[0] * k.x + f.u[0] * 0.05, f.p[1] + f.r[1] * k.x + f.u[1] * 0.05 + (g ? g.h : 0), f.p[2] + f.r[2] * k.x + f.u[2] * 0.05); m.shadow.quaternion.copy(m.g.quaternion); const s = 1 + h * (k.glide ? 0.09 : 0.14); m.shadow.scale.set(s, 1, s); m.shadow.material.opacity = k.glide ? 0.85 : 0.42; /* the long way down needs a mark to aim for */ m.shadow.visible = h < 7; }
  wheel(m, i, o) { return m.wheels[i].h.getWorldPosition(o); }
  trail(k, m, dt) {
    const near = Math.abs(k.s - this.race.me.s) < 60, f = m.f, me = k.human; if (!near) return; m.g.updateMatrixWorld(true); const v = Math.max(0, k.v), { dry: hot } = trait(this.T.sections[this.sec].id), dry = hot || (f.fl & (F.INDOOR | F.STICK | F.RAINBOW)), wet = f.fl & (F.WET | F.FLOOD), back = W.set(f.t[0], f.t[1], f.t[2]).clone(), rate = (me ? 1 : 0.4) * [0.5, 0.8, 1][this.pic.q];
    m.em = (m.em || 0) + dt; const tick = m.em > 0.024; if (tick) m.em = 0; if (!tick) return; const p = new THREE.Vector3();
    if (k.s > this.T.marks.sink && k.s < this.T.marks.float && Math.abs(k.y - this.T.level + 1) < 1.5) for (let q = 0; q < 18; q++) { p.set((Math.random() - 0.5) * 2.4, 0, (Math.random() - 0.5) * 2.6).applyMatrix4(m.body.matrixWorld); p.y = this.T.level + 0.1; const drop = q % 3 === 0; V.set(-back.x * v * 0.7 + (Math.random() - 0.5) * 8, 2 + Math.random() * 6, -back.z * v * 0.7 + (Math.random() - 0.5) * 8); if (drop) this.parts.add(p, V, 0.6, 0x9ab8bc, 1, 0.03, 0.02, -13, 0.8); else this.parts.add(p, V, 0.65, 0xf4ffff, 0, 0.35, 1.5, -11, 0.8); } // foam where it breaks the surface
    if (k.y < this.T.level - 1.6 && k.s > this.T.marks.sink && k.s < this.T.marks.float) { for (let q = 0; q < 2; q++) { p.set((Math.random() - 0.5) * 1.3, 0.3 + Math.random() * 0.5, 1).applyMatrix4(m.body.matrixWorld); this.parts.add(p, V.set(back.x * v * 0.5 + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2.5, back.z * v * 0.5 + (Math.random() - 0.5) * 2), 0.8, 0xc8fff4, 2, 0.05 + Math.random() * 0.08, 0.16, 3, 1.2); } } // bubbles
    else if (!k.air && v > 9) for (const w of [2, 3]) { this.wheel(m, w, p); p.y -= 0.2; if (Math.random() > rate * (k.drift ? 1.6 : 0.62) * clamp(v / 26)) continue; const side = k.drift ? -k.drift : 0, r = Math.random; V.set(back.x * v * 0.42 + f.r[0] * (side * 4 + (r() - 0.5) * 3), 1.4 + r() * (f.fl & F.FLOOD ? 5 : 2.2) + (k.drift ? 0.8 : 0), back.z * v * 0.42 + f.r[2] * (side * 4 + (r() - 0.5) * 3)); if (f.fl & F.FLOOD || (wet && r() < 0.6)) this.parts.add(p, V, 0.55, 0xa8c4d4, 0, 0.16, 0.95, -9, 0.8); else if (!dry) this.parts.add(p, V, 0.62, 0xe8f0ff, 0, 0.12, k.drift ? 1.5 : 1.15, -2.5, 1.6); else if (k.drift || (hot && k.warm)) this.parts.add(p, V, 0.6, hot ? 0xd8c090 : 0xb8bcc8, 0, 0.2, 1, 0.4, 2); }
    if (k.drift && !k.air) { const c = DRIFT_COL[k.driftLv]; for (const w of [2, 3]) { this.wheel(m, w, p); p.y -= 0.22; for (let q = 0; q < (k.driftLv ? 2 : 1); q++) { V.set(back.x * v * 0.55 + (Math.random() - 0.5) * 6, 1 + Math.random() * 3.6, back.z * v * 0.55 + (Math.random() - 0.5) * 6); this.parts.add(p, V, 0.24 + Math.random() * 0.18, c, 1, k.driftLv ? 0.035 : 0.022, 0.008, -16, 0.6); } if (k.driftLv) this.parts.add(p, V.set(back.x * v, 0, back.z * v), 0.07, c, 2, 0.34 + k.driftLv * 0.08, 0.2, 0, 0); } }
    if (k.hot > 0.35 || k.wet > 0) sweat(this.parts, k, m, back, v);
    if (k.boost > 0 && Math.random() < 0.7) { p.set((Math.random() - 0.5) * 0.6, 0.45, 1.4).applyMatrix4(m.body.matrixWorld); V.set(back.x * v * 0.5 + (Math.random() - 0.5) * 3, Math.random() * 2.5, back.z * v * 0.5 + (Math.random() - 0.5) * 3); this.parts.add(p, V, 0.3, 0xffa040, 1, 0.018, 0.006, -6, 0.6); }
    if (k.star > 0) { p.copy(m.g.position).add(V.set((Math.random() - 0.5) * 1.6, Math.random() * 1.5, (Math.random() - 0.5) * 1.6)); this.parts.add(p, V.set(back.x * v * 0.6, 1, back.z * v * 0.6), 0.6, [0xffe060, 0xff60a0, 0x60d0ff, 0x80ff80][(Math.random() * 4) | 0], 2, 0.24, 0.02, 0, 1); }
    if (k.santa > 0) { p.copy(m.g.position); this.parts.add(p, V.set(back.x * v * 0.7 + (Math.random() - 0.5) * 3, 1, back.z * v * 0.7 + (Math.random() - 0.5) * 3), 0.9, 0xffe0a0, 2, 0.2, 0.02, -2, 1); }
    if (k.big && k.air && me) for (let q = 0; q < 3; q++) { const a = Math.random() * 6.283, d = 2.6 + Math.random() * 4; p.copy(m.g.position).addScaledVector(back, 14); p.x += f.r[0] * Math.cos(a) * d; p.y += Math.sin(a) * d + 0.6; p.z += f.r[2] * Math.cos(a) * d; this.parts.add(p, V.set(-back.x * 26, 0, -back.z * 26), 0.55, 0xdfeaff, 1, 0.02, 0.012, 0, 0); } // the wind
    if (k.big && k.air && !(me && this.own)) { for (const s of [-1, 1]) { p.set(s * 0.85, 0.3, 0.8).applyMatrix4(m.body.matrixWorld); this.parts.add(p, V.set(0, 0, 0), 0.16, 0xbcd8ff, 2, 0.07, 0.01, 0, 0); } }
    const tar = this.race.t < k.tarT, al = tar ? 0.9 : k.air || (f.fl & (F.STICK | F.RAINBOW | F.FLOOD)) ? 0 : k.drift ? 0.5 : dry ? 0 : 0.3; for (const w of [2, 3]) { this.wheel(m, w, p); const a = p.clone(), y = k.y + 0.03; a.y = f.p[1] + f.r[1] * k.x + 0.035; const b = a.clone(); a.x -= f.r[0] * 0.13; a.z -= f.r[2] * 0.13; b.x += f.r[0] * 0.13; b.z += f.r[2] * 0.13; this.tracks.add(k.id * 2 + w, a, b, f.fl & F.ICE ? al * 0.45 : al, f.fl & F.ICE ? [0.6, 0.7, 0.76] : dry ? [0.02, 0.02, 0.02] : [0.012, 0.014, 0.02]); }
  }
  camera(dt, cut, real) {
    const R = this.race, k = R.me, m = this.karts[0], c = this.cam, T = this.T, cam = this.pic.cam, f = T.at(k.s, {}); if (cut) { poseKart(m, k, T, 0.016, this.t); }
    const land = this.pic.cam.aspect > 1, big = this.own ? 0 : this.slow, fl = this.own && !this.calm && !this.lookBack ? flight(clamp((k.s - this.gap.s0) / (this.gap.s1 - this.gap.s0), 0.01, 1)) : null, stick = f.fl & F.STICK; if (c.mode === 'orbit') { c.oa = (c.oa || 0) + (real || dt) * 0.24; const o = m.g.position; cam.position.set(o.x + Math.sin(c.oa) * 7.4, o.y + 2.4 + Math.sin(c.oa * 0.7) * 0.8, o.z + Math.cos(c.oa) * 7.4); cam.up.set(0, 1, 0); cam.lookAt(o.x, o.y + 1.1, o.z); if (this.screen === 'title') cam.rotateX(-0.2); if (land) cam.rotateY(this.screen === 'title' ? 0.1 : -0.16); /* beside what lies in front of the picture */ cam.fov = damp(cam.fov, land ? 52 : 70, 2, dt); cam.updateProjectionMatrix(); this.camV = V.set(0, 0, 0); return; }
    // ride behind the direction of travel, not the nose, so drifts show the side of the kart
    c.yaw = cut ? k.phi : damp(c.yaw, (k.phi * 0.72 + k.slip * 0.22) * lerp(0.2, 1, clamp(k.v / 9)) + (this.lookBack ? Math.PI : 0), this.lookBack ? 30 : 7, real || dt); /* also while time stands still */ const at = Math.floor(clamp(k.s, 0, T.len - 1)); const see = (1 - T.pace[at]) / 0.28; c.see = cut ? see : damp(c.see, see, 4, dt); c.side = cut ? T.side[at] : damp(c.side, T.side[at], 4, dt); /* a sight: more of an overview */ const boost = clamp(k.boost > 0 ? 1 : 0), vk = clamp(k.v / 50); c.bk = cut ? 0 : damp(c.bk || 0, boost, 5, dt); const dist = (land ? 5.1 : 5.9) + c.bk * 0.9 + big * 1.1 + (k.air && !k.hop ? 0.8 : 0) + c.see * 0.7, hgt = (land ? 2.05 : 2.5) + big * 0.9 + (k.air && !k.hop && !k.big ? 0.4 : 0) + c.see * 1.1; c.dist = cut ? dist : damp(c.dist, dist, 4, dt); c.h = cut ? hgt : damp(c.h, hgt, 4, dt);
    // over a gap the camera swings out to the side, tilts, and is back behind the kart in time for the landing; in the model world it flies a path of its own (src/leaps.js)
    const swing = this.calm || this.own || this.gap?.dip ? 0 : Math.sin(Math.PI * clamp((this.fly - 0.06) / 0.8)) ** 2 * (T.gaps.findIndex((g) => k.s < g.s1) % 2 ? -1 : 1); c.swing = cut ? 0 : damp(c.swing || 0, swing, 7, dt);
    const w = fl ? fl.w : 0, far = land ? 1 : 1.25; c.fly = cut ? 0 : damp(c.fly || 0, w, 14, real || dt); if (fl) c.fk = fl; c.kick = cut ? 0 : Math.max(0, (c.kick || 0) - dt * 1.7); const yaw = (c.yaw + c.swing * 0.62) * (1 - c.fly) + (c.fk ? c.fk.yaw * c.fly : 0); const D = c.fk ? lerp(c.dist, c.fk.dist * far, c.fly) : c.dist, H = c.fk ? lerp(c.h, c.fk.h, c.fly) : c.h; const lip = T.gaps.find((g) => k.s > g.s0 - 60 && k.s < g.s0 && T.sectionAt(g.s0) === T.small[2]); c.run = cut ? 0 : damp(c.run || 0, lip && !this.calm ? smooth((k.s - lip.s0 + 60) / 55) : 0, 6, dt); /* the ramp: closer and lower, then off */
    const base = T.at(k.s, c.fr || (c.fr = {})), up = W.set(...base.u); if (!stick) up.lerp(UP, 0.72).normalize(); c.up.lerp(up, cut ? 1 : 1 - Math.exp(-(stick ? 16 : 5) * dt)).normalize(); const fw = new THREE.Vector3(...base.t).multiplyScalar(Math.cos(yaw)).addScaledVector(V.set(...base.r), Math.sin(yaw)); if (!stick) { const sl = k.big ? clamp(k.vy / Math.max(20, k.v), -0.42, 0.3) * 0.7 * (this.lookBack ? -1 : 1) : fw.y * 0.85; c.py = cut ? sl : damp(c.py || 0, sl, this.lookBack ? 30 : 4, real || dt); fw.y = c.py * (1 - c.fly); } else c.py = fw.y; fw.normalize();
    const o = m.g.position; const want = V.copy(o).addScaledVector(fw, -D + c.run * 0.7).addScaledVector(c.up, H - c.run * 0.75); c.p.copy(want); const q = R.state === 'grid' ? smooth((-3.1 - R.clock) / 3.4) : 0; if (q) c.p.copy(o).addScaledVector(fw, -c.dist * Math.cos(q * 2.7) * (1 + q * 0.7)).addScaledVector(V.set(...base.r), Math.sin(q * 2.7) * 5.5).addScaledVector(c.up, c.h - q * 0.9); /* swing round from the front of the grid */ if (!stick && !(f.fl & F.GAP)) {
      const b = T.at(k.s - c.dist, c.fb || (c.fb = {})), x = (c.p.x - b.p[0]) * b.r[0] + (c.p.z - b.p[2]) * b.r[2], over = x - clamp(x, -b.hw, b.hw); c.p.y = Math.max(c.p.y, b.p[1] + 0.8);
      if (k.s > T.marks.sink && k.s < T.marks.float) { const wet = k.s > T.marks.dive && k.s < T.marks.rise, y = T.level + (wet ? -0.35 : 0.35); c.p.y = wet ? Math.min(c.p.y, y) : Math.max(y, lerp(c.p.y, y, smooth((T.level - f.p[1] + 0.3) / (k.s < T.marks.dive ? 2.3 : 1.6)))); } // through the surface together with the kart
      if (!q) { c.p.x -= b.r[0] * over; c.p.z -= b.r[2] * over; } // stays over the road: a snowbank or a crowd must not hide the kart
    }
    const bore = stick && T.tubes?.find((b) => k.s >= b.s0 && k.s < b.s1); if (bore) { // the road winds: beside the edge the camera would leave the tube
      const x = (c.p.x - bore.o[0]) * bore.r[0] + (c.p.z - bore.o[2]) * bore.r[1], y = c.p.y - bore.o[1] - bore.R, d = Math.hypot(x, y), pull = Math.max(0, 1 - (bore.R - 1) / d) * smooth(clamp(Math.min(k.s - bore.s0, bore.s1 - k.s) / 15)); c.p.x -= bore.r[0] * x * pull; c.p.z -= bore.r[1] * x * pull; c.p.y -= y * pull;
    }
    c.shake = Math.max(0, c.shake - dt * 2.6); const sh = (c.shake * c.shake * 0.42 + (k.boost > 0 ? 0.018 : 0) + (k.off ? 0.03 : 0) + (k.s > 0 && !k.air ? vk * 0.004 : 0)) * this.shake, t = this.t * 38; const prev = cam.position.clone(); cam.position.copy(c.p); cam.position.x += Math.sin(t * 1.1) * sh; cam.position.y += Math.sin(t * 1.37 + 1) * sh; cam.position.z += Math.sin(t * 0.93 + 2) * sh; if (dt > 0 && !cut) this.camV = (this.camV || new THREE.Vector3()).copy(cam.position).sub(prev).divideScalar(dt).clampLength(0, 80);
    const look = o.clone().addScaledVector(fw, lerp(5.5 + vk * 4, 4, c.fly)).addScaledVector(c.up, lerp(1.05 - big * 0.8 + c.see * 0.9, 0.6, c.fly)); look.addScaledVector(new THREE.Vector3(...base.r), (clamp(base.k * 170 + k.yawV * 0.9, -2.6, 2.6) + c.side * 1.6) * (1 - c.fly)); if (q) look.lerp(V.copy(o).addScaledVector(c.up, 0.9), smooth(q * 2)); cam.up.copy(c.up); cam.lookAt(look); c.roll = cut ? 0 : damp(c.roll, clamp(-k.yawV * k.v * 0.0016, -0.07, 0.07), 4, dt); cam.rotateZ(c.roll + c.swing * 0.13 + (c.fk ? c.fk.roll * c.fly : 0));
    const fov = lerp((land ? 63 : 80) + vk * 9 + c.bk * 13 + big * 10 - c.run * 9, (land ? 58 : 76) + (c.fk ? c.fk.fov : 0), c.fly) + (this.calm ? 0 : c.kick * 12); cam.fov = cut ? fov : damp(cam.fov, fov, 5, dt); cam.updateProjectionMatrix();
  }
  react(e) {
    const k = e.id >= 0 ? this.race.karts[e.id] : null, m = k ? this.karts[e.id] : null, me = k && k.human, near = k && Math.abs(k.s - this.race.me.s) < 70, p = m ? m.g.position.clone() : null; if (p) p.y += 0.5; const c = this.cam;
    if (me && e.type === 'leap') { // off the lip: fire on both sides
      c.shake = Math.max(c.shake, 0.8); c.kick = 1; const f = this.T.at(e.s, {}); for (const sd of [-1, 1]) for (let i = 0; i < 34; i++) { const x = sd * (f.hw - 0.4), r = Math.random; V.set(f.p[0] + f.r[0] * x, f.p[1] + 0.3, f.p[2] + f.r[2] * x); this.parts.add(V, W.set(f.t[0] * 50 + (r() - 0.5) * 6, 7 + r() * 17, f.t[2] * 50 + (r() - 0.5) * 6), 0.5 + r() * 0.5, [0xffe0a0, 0xffa040, 0xff5a20][i % 3], i % 2 ? 2 : 1, i % 2 ? 0.3 : 0.05, i % 2 ? 0.6 : 0.01, -9, 0.6); }
    }
    if (me && e.type === 'land' && e.big) { c.kick = 1; if (this.sec === this.T.small[2]) this.stop = 0.09; for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; this.parts.add(p, V.set(Math.cos(a) * 22, 1, Math.sin(a) * 22), 0.55, 0xffe8c0, i % 2 ? 0 : 1, i % 2 ? 0.5 : 0.05, i % 2 ? 2.4 : 0.01, 0, 1.6); } }
    if (near) switch (e.type) {
      case 'coin': this.parts.burst(p, 7, 5, 0.4, [0xffd040, 0xffe8a0], 1, 0.03, 0.01, -8); break;
      case 'memory': this.parts.burst(p, 60, 13, 1.1, [0xffd040, 0xffffff, 0xff9040], 1, 0.05, 0.01, -6); break;
      case 'box': this.parts.burst(p, 34, 9, 0.9, [0xc8241e, 0xffd878, 0xffffff, 0x2f8a4a], 3, 0.1, 0.07, -11); this.parts.burst(p, 8, 5, 0.35, [0xffc060], 2, 0.6, 0.1, 0); break;
      case 'land': if (e.big || e.impact > 7) { const n = e.big ? 60 : 16; p.y -= 0.4; const { dusty } = trait(this.T.sections[this.sec].id); this.parts.burst(p, n, e.big ? 13 : 7, 0.9, [dusty ? 0xd8cce8 : 0xf4f8ff], 0, 0.4, e.big ? 2.8 : 1.5, -3, 2, 0.1); if (e.big) this.parts.burst(p, 30, 16, 0.5, [0xffd080, 0xff9040], 1, 0.05, 0.01, -14); } if (me) c.shake = Math.max(c.shake, e.big ? 1.25 : clamp(e.impact / 22, 0.1, 0.6)); break;
      case 'wall': this.parts.burst(p, 14, 7, 0.5, [0xffd080, 0xffffff], 1, 0.03, 0.01, -12); if (me) c.shake = Math.max(c.shake, 0.55); break;
      case 'kartBump': this.parts.burst(p, 8, 5, 0.3, [0xffe0a0], 1, 0.025, 0.01, -9); if (me) c.shake = Math.max(c.shake, 0.3); break;
      case 'hit': this.parts.burst(p, 26, 9, 0.8, [0xffffff, 0xffe080], 0, 0.3, 1.4, -3); if (me) c.shake = 0.95; break;
      case 'cool': hiss(this.parts, p, e); if (me && e.why === 'water') { this.pic.fx.drops = 1; c.shake = Math.max(c.shake, 0.2); } break;
      case 'overheat': boil(this.parts, p); if (me) c.shake = Math.max(c.shake, 0.4); break;
      case 'splat': this.parts.burst(p, 40, 10, 0.9, [0xffffff], 0, 0.3, 1.1, -9); break;
      case 'frozen': this.parts.burst(p, 30, 7, 0.8, [0xa0d8ff, 0xffffff], 1, 0.04, 0.01, -4); break;
      case 'shieldPop': this.parts.burst(p, 40, 8, 0.8, [0xd8f0ff, 0xffffff], 1, 0.04, 0.01, -6); break;
      case 'boost': if (me && e.why !== 'blue') c.shake = Math.max(c.shake, 0.28); if (e.why === 'drift' || e.why === 'trick') this.parts.burst(p, 12, 8, 0.3, [0xffa040, 0xffe0a0], 1, 0.04, 0.01, 0); break;
      case 'use': if (e.item === 'horn') for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283; this.parts.add(p, V.set(Math.cos(a) * 30, 1.5, Math.sin(a) * 30), 0.6, 0xe8f0ff, 0, 0.6, 3, 0, 1.4); } break;
      case 'finish': if (me) { for (let i = 0; i < 5; i++) this.parts.burst(p.clone().add(V.set((i - 2) * 4, 5, 0)), 60, 12, 3.4, [0xd8322a, 0xffd040, 0x2f8a4a, 0xffffff, 0x3a80d8], 3, 0.13, 0.1, -3.4, 1.6); this.finished = 1; } break;
    }
    this.show.react(e, this); this.finds.react(e, this); this.emit('ev', e); if (e.type === 'finish' && me) this.hello = 1.7; if (e.type === 'greeted' && C.WORDS.driver && [k, this.race.karts[e.who]].some((q) => q.name === C.WORDS.driver)) { this.race.karts[e.who].mors = 2; egg(this.race, 'mors'); }
  }
}
function blob() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.55, '#aaa'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
