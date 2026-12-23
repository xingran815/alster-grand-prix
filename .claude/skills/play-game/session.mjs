// One running game: a headless browser, the page's clock in our hands, and real input events.
import { createRequire } from 'node:module';
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { pilot } from './pilot.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const ORIGIN = 'http://localhost:4173'; // never contacted: every request is answered from disk below
const FRAME = 16, KEYS = { gas: 'ArrowUp', brake: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', drift: 'Space', item: 'KeyE' };
export const ACTIONS = Object.keys(KEYS);

export class Session {
  constructor(o) { this.o = o; this.held = new Set(); this.fingers = new Map(); this.problems = []; this.live = false; this.simulated = 0; }

  async open() {
    const { root, out, phone, portrait, hash } = this.o;
    mkdirSync(out, { recursive: true });
    this.browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    const size = !phone ? [1280, 720] : portrait ? [390, 844] : [844, 390];
    const ctx = await this.browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: !!phone, isMobile: !!phone, serviceWorkers: 'block' });
    const page = this.page = await ctx.newPage(), base = realpathSync(root);
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => this.problem(`exception: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') this.problem(`console: ${m.text()}`); });
    await ctx.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== ORIGIN) { this.problem(`outside request: ${url.origin}${url.pathname}`); return route.abort(); }
      let file;
      try { file = realpathSync(resolve(base, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname))); } catch { /* reported below */ }
      if (file?.startsWith(base + sep)) return route.fulfill({ path: file });
      if (url.pathname !== '/favicon.ico') this.problem(`missing file: ${url.pathname}`);
      return route.fulfill({ status: 404, body: '' });
    });
    this.cdp = await ctx.newCDPSession(page);
    await page.addInitScript(tapAudio);
    await page.clock.install();
    await page.goto(`${ORIGIN}/${hash ? '#' + hash : ''}`);
    await page.waitForFunction(() => window.ready, null, { timeout: 180000 }).catch(() => { throw new Error(`the title screen never became ready\n${this.problems.join('\n')}`); });
    await page.evaluate(() => {
      window.play = { log: [], drawing: true, races: 0 };
      const render = G.render;
      G.render = function () { if (play.drawing) render.call(this); }; // drawing is slow without a GPU
      G.hooks.push((type, d) => {
        const R = G.race, e = type === 'ev' ? d : { type, i: d.i };
        const kart = type === 'ev' ? e.id : 0;
        if (play.race !== R) { play.race = R; play.races++; }
        play.log.push({ ...e, kart, race: play.races, t: +R.clock.toFixed(2), month: R.track.sections[R.track.sectionAt(R.me.s)].id });
      });
    });
    await this.setLive(false);
    return this.state();
  }
  close() { return this.browser?.close(); }
  problem(text) { if (this.problems.length < 200 && !this.problems.includes(text)) this.problems.push(text); }

  // Stepped: time moves only when we say so. Live: real time, needed for sound.
  async setLive(on) {
    if (on) await this.page.clock.resume(); else await this.page.clock.pauseAt(await this.page.evaluate(() => Date.now() + 50));
    this.live = on;
    await this.page.evaluate((d) => { play.drawing = d; }, false);
  }
  async advance(ms) { await this.page.clock.runFor(ms); this.simulated += ms; await this.moveCss(ms); }
  // CSS runs on the browser's own clock, so move its animations along by hand.
  moveCss(ms) {
    return this.page.evaluate((ms) => {
      for (const a of document.getAnimations()) {
        const end = a.effect?.getComputedTiming().endTime ?? 0, at = (Number(a.currentTime) || 0);
        if (!a.playHeld) { a.playHeld = true; a.pause(); a.playAt = at; }
        a.playAt += ms * a.playbackRate;
        if (a.playAt >= end) a.finish(); else a.currentTime = a.playAt;
      }
    }, ms);
  }

  // ---- input
  async hold(actions) {
    const next = new Set(actions);
    if (this.o.phone) return this.touch(next);
    for (const a of this.held) if (!next.has(a)) await this.page.keyboard.up(KEYS[a]);
    for (const a of next) if (!this.held.has(a)) await this.page.keyboard.down(KEYS[a]);
    this.held = next;
  }
  // Fingers: 0 drags #stick, the others press buttons. The gas is automatic on a phone.
  async touch(next) {
    const middle = async (sel) => { const b = await this.page.locator(sel).boundingBox(); if (!b) throw new Error(`${sel} is not on the screen`); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    const send = (type, ...points) => this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const dir = (next.has('right') ? 1 : 0) - (next.has('left') ? 1 : 0);
    const wanted = [...(dir ? ['stick'] : []), ...['drift', 'item', 'brake'].filter((a) => next.has(a))];
    for (const [name, p] of this.fingers) if (!wanted.includes(name)) { await send('touchEnd', p); this.fingers.delete(name); }
    for (const name of wanted) if (!this.fingers.has(name)) {
      const p = { id: ['stick', 'drift', 'item', 'brake'].indexOf(name), ...(await middle(name === 'stick' ? '#stick' : `#btn-${name}`)) };
      this.fingers.set(name, p); await send('touchStart', ...this.fingers.values());
      if (name === 'stick') this.origin = p.x;
    }
    const thumb = this.fingers.get('stick');
    if (thumb && thumb.x !== this.origin + dir * 70) { thumb.x = this.origin + dir * 70; await send('touchMove', ...this.fingers.values()); }
  }
  async key(code) { await this.page.keyboard.press(code); await this.advance(FRAME * 4); return this.state(); }
  async tap(sel) {
    const l = this.page.locator(sel);
    if (this.o.phone) await l.tap(); else await l.click();
    await this.advance(FRAME * 4); return this.state();
  }

  // ---- playing
  async drive(actions, seconds) {
    await this.hold(actions);
    for (let left = seconds * 1000; left > 0; left -= 480) await this.advance(Math.min(480, left));
    await this.hold([]);
    return this.state();
  }
  // Plays by itself until the given number of seconds, a month id, or 'finish'.
  async auto({ until, skill = 'good', shots = false }) {
    const limit = Number(until) || 900, tick = skill === 'good' ? FRAME * 3 : FRAME * 15, due = [];
    let seen = await this.page.evaluate(() => play.log.length), why = 'time is up';
    for (let t = 0; t < limit; t += tick / 1000) {
      const now = await this.page.evaluate(([src, skill, from]) => {
        const R = G.race, me = R?.me;
        return { racing: G.screen === 'race' || G.screen === 'intro', screen: G.screen, done: me?.done, month: R && R.track.sections[R.track.sectionAt(me.s)].id, want: me && (0, eval)(`(${src})`)(skill), news: play.log.slice(from) };
      }, [pilot.toString(), skill, seen]);
      seen += now.news.length;
      if (shots) {
        for (const e of now.news.filter((e) => e.kart === 0)) {
          const wait = { month: 2.5, leap: 0.8, trick: 0.4, use: 0.3, hit: 0.3, memory: 0.1, finish: 1.5 }[e.type];
          if (wait !== undefined) due.push({ at: t + wait, name: `${e.month}-${e.type}${e.item ? '-' + e.item : ''}` });
        }
        while (due.length && due[0].at <= t) await this.shot(due.shift().name);
        due.sort((a, b) => a.at - b.at);
      }
      if (now.done && !due.length) { why = 'finished'; break; }
      if (now.month === until) { why = `reached ${until}`; break; }
      if (!now.racing && !now.done) { why = `the game is showing '${now.screen}'`; break; }
      await this.hold(Object.keys(now.want || {}).filter((a) => now.want[a] && !(this.o.phone && a === 'gas')));
      await this.advance(tick);
    }
    await this.hold([]);
    return { stopped: why, ...(await this.state()) };
  }
  // Real time with sound, measured where it leaves the page.
  async listen(seconds, skill) {
    await this.page.evaluate(() => { tap.length = 0; });
    await this.setLive(true);
    const from = await this.page.evaluate(() => play.log.length), end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      const want = await this.page.evaluate(([src, skill]) => G.race && G.screen === 'race' ? (0, eval)(`(${src})`)(skill) : {}, [pilot.toString(), skill]);
      await this.hold(Object.keys(want).filter((a) => want[a] && !(this.o.phone && a === 'gas')));
      await new Promise((r) => setTimeout(r, 40));
    }
    await this.hold([]); await this.setLive(false);
    const db = (v) => (v > 0 ? +(20 * Math.log10(v)).toFixed(1) : null);
    const { heard, events } = await this.page.evaluate((from) => ({ heard: [...tap], events: play.log.slice(from).filter((e) => e.kart === 0) }), from);
    return {
      note: heard.length ? 'one row per second, dBFS; null means silent' : 'nothing reached the speakers',
      seconds: heard.map((h) => ({ loudness: db(h.rms), peak: db(h.peak), clipped: h.clipped })),
      events: events.map((e) => `${e.t}s ${e.type}${e.item ? ' ' + e.item : ''}`), ...(await this.state()),
    };
  }

  // ---- looking
  async shot(name = 'shot') {
    await this.page.evaluate(() => { play.drawing = true; });
    await this.advance(FRAME);
    await this.page.evaluate(() => { play.drawing = false; });
    this.shots = (this.shots || 0) + 1;
    const path = join(this.o.out, `${String(this.shots).padStart(3, '0')}-${name.replace(/[^\w-]/g, '_')}.png`);
    await this.page.screenshot({ path });
    return { path, ...(await this.state()) };
  }
  async state() {
    const s = await this.page.evaluate(() => {
      const R = G.race; if (!R) return { screen: G.screen };
      const k = R.me, T = R.track, i = T.sectionAt(k.s), n = (v, d = 1) => +v.toFixed(d);
      return {
        screen: G.screen, clock: n(R.clock), month: T.sections[i].id, metres: Math.round(k.s - T.sections[i].s0), progress: `${Math.round((k.s / R.finishS) * 100)}%`,
        place: k.done ? k.finishPos : k.pos, kmh: Math.round(k.v * 3.6), across: `${n(k.x)} of ±${n(T.at(k.s).hw)}`, coins: k.coins, item: k.item,
        doing: ['air', 'drift', 'boost', 'spin', 'ice', 'star', 'santa', 'shield', 'off', 'done'].filter((q) => k[q] && k[q] !== 0),
      };
    });
    return { ...s, problems: this.problems };
  }
  // The latest race, boiled down for a verdict.
  async report() {
    const r = await this.page.evaluate(() => {
      const log = play.log.filter((e) => e.race === play.races), mine = log.filter((e) => e.kart === 0), count = {}, months = [];
      for (const e of mine) {
        if (e.type === 'month') months.push({ month: e.month, from: e.t, events: {} });
        else { count[e.type] = (count[e.type] || 0) + 1; const m = months.at(-1); if (m) m.events[e.type] = (m.events[e.type] || 0) + 1; }
      }
      const R = G.race;
      return {
        racesStarted: play.races, mine: count, months,
        leaps: mine.filter((e) => e.type === 'land' && e.big).map((e) => ({ month: e.month, air: +e.air.toFixed(2), impact: +e.impact.toFixed(1), trick: e.trick })),
        rescues: log.filter((e) => e.type === 'rescue').map((e) => ({ kart: e.kart, month: R.track.sections[R.track.sectionAt(e.s)].id, metres: Math.round(e.s - R.track.sections[R.track.sectionAt(e.s)].s0) })),
        rivalItems: log.filter((e) => e.type === 'use' && e.kart > 0).length,
        order: R?.order.map((k) => ({ kart: k.id, you: k.human, time: k.done ? +k.time.toFixed(1) : null, progress: `${Math.round((k.s / R.finishS) * 100)}%` })),
      };
    });
    const out = { ...r, now: await this.state() };
    writeFileSync(join(this.o.out, 'report.json'), JSON.stringify(out, null, 1));
    return out;
  }
}

// Runs in the page before the game: meters whatever is connected to the speakers.
function tapAudio() {
  window.tap = [];
  const connect = AudioNode.prototype.connect, meters = new WeakMap();
  const code = `registerProcessor('tap', class extends AudioWorkletProcessor {
    constructor() { super(); this.n = this.sum = this.peak = this.clipped = 0; }
    process([input]) {
      for (let i = 0; i < 128; i++) {
        let loud = 0;
        for (const ch of input) loud = Math.max(loud, Math.abs(ch[i]));
        this.sum += loud * loud; this.peak = Math.max(this.peak, loud); if (loud >= 1) this.clipped++;
      }
      if ((this.n += 128) >= sampleRate) { this.port.postMessage({ rms: Math.sqrt(this.sum / this.n), peak: this.peak, clipped: this.clipped }); this.n = this.sum = this.peak = this.clipped = 0; }
      return true;
    }
  })`;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode && to.context instanceof AudioContext) {
      const ctx = to.context;
      if (!meters.has(ctx)) {
        const bus = ctx.createGain(); meters.set(ctx, bus);
        ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))).then(() => {
          const node = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 1 });
          node.port.onmessage = (e) => window.tap.push(e.data);
          connect.call(bus, node); connect.call(node, to); // its output is silence; connecting keeps it running
        });
      }
      connect.call(this, meters.get(ctx));
    }
    return connect.call(this, to, ...rest);
  };
}
