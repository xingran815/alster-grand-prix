// Drives the race on autopilot without graphics, calling the sound the way the game does.
import { buildCourse } from '../src/course.js';
import { Race, DT } from '../src/race.js';
import { MONTHS } from '../src/content.js';
import { damp, lerp } from '../src/util.js';

export class Ride {
  constructor(audio, { month = 0, seed = 3 } = {}) {
    const course = buildCourse(), T = course.track; this.audio = audio; this.T = T; this.slow = 0; this.sec = -1; this.card = -1; this.acc = 0;
    this.race = new Race(course, { seed }); this.race.me.auto = true;
    this.karts = this.race.karts.map(() => ({ g: { position: { x: 0, y: 0, z: 0 } } })); this.pic = { cam: { matrixWorld: { elements: new Array(16).fill(0) } } };
    if (month) { this.race.warp(T.sections[month].s0 + 14); this.race.state = 'race'; this.race.clock = 0; }
    this.count = 4; this.place();
  }
  place() {
    const { T, race: R } = this, p = [0, 0, 0], e = this.pic.cam.matrixWorld.elements;
    R.karts.forEach((k, i) => { T.world(k.s, k.x, k.h, p); Object.assign(this.karts[i].g.position, { x: p[0], y: p[1], z: p[2] }); });
    const r = T.at(R.me.s, {}).r; T.world(Math.max(0, R.me.s - 5), R.me.x, 2, p); for (let c = 0; c < 3; c++) { e[c] = r[c]; e[12 + c] = p[c]; }
  }
  step(dt) {
    const { race: R, T, audio: A } = this, me = R.me;
    this.slow = damp(this.slow, me.big && me.airT > 0.12 && me.airT < 1.25 ? 1 : 0, 5, dt); this.acc += dt * lerp(1, 0.62, this.slow);
    while (this.acc >= DT) { R.step({}); this.acc -= DT; for (const e of R.events) A.on('ev', e); R.events.length = 0; }
    const c = Math.ceil(-R.clock); if (R.state === 'grid' && c < this.count && c > 0) { this.count = c; A.ui('count'); }
    const i = T.sectionAt(Math.min(me.s, T.len - 1)), ls = me.s - T.sections[i].s0;
    if (i !== this.sec) { this.sec = i; this.card = -1; this.small = false; A.on('month', { i }); }
    if (MONTHS[i].id === 'nov') { const inn = me.s > T.marks.shrink - 4; if (inn !== this.small) { this.small = inn; A.on(inn ? 'shrink' : 'grow'); } }
    const wet = me.s > T.marks.dive && me.s < T.marks.rise; if (wet !== !!this.wet) { this.wet = wet; A.on(wet ? 'dive' : 'surface'); }
    let k = 0; MONTHS[i].cards.forEach((q, n) => { if (ls >= q.at) k = n; }); if (k !== this.card) { this.card = k; A.on('card', { i, k }); }
    this.place(); A.frame(this, dt);
  }
}
