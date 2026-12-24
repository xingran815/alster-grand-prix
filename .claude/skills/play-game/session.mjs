// One running game: a headless browser, the page's clock in our hands, and real input events.
import { createRequire } from 'node:module';
import { realpathSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { oddDriver, random, special, watcher } from './odd.mjs';
import { pilot } from './pilot.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const ORIGIN = 'http://localhost:4173'; // never contacted: every request is answered from disk below
const EPOCH = Date.UTC(2026, 11, 24, 18), FRAME = 16, KEYS = { gas: 'ArrowUp', brake: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', drift: 'Space', item: 'KeyE', look: 'KeyC' };
export const ACTIONS = Object.keys(KEYS);

export class Session {
  constructor(o) { this.o = o; this.held = new Set(); this.fingers = new Map(); this.problems = []; }

  async open() {
    const { root, phone, portrait, hash } = this.o;
    this.browser = await chromium.launch({
      // The game must work from its own files. Routes catch ordinary requests; the dead proxy and the flag stop sockets and WebRTC.
      proxy: { server: 'http://127.0.0.1:9', bypass: '<-loopback>' },
      args: ['--autoplay-policy=no-user-gesture-required', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp'],
    });
    const size = !phone ? [1280, 720] : portrait ? [390, 844] : [844, 390];
    const ctx = await this.browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: !!phone, isMobile: !!phone, serviceWorkers: 'block' });
    const page = this.page = await ctx.newPage(), base = realpathSync(root);
    page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => this.problem(`exception: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') this.problem(`console: ${m.text()}`); });
    await ctx.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== ORIGIN) { this.problem(`outside request: ${url.origin}${url.pathname}`); return route.abort(); }
      let file;
      try { file = realpathSync(resolve(base, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname))); } catch { /* reported below */ }
      const hidden = file?.slice(base.length).split(sep).some((part) => part.startsWith('.')); // .git and friends
      if (file?.startsWith(base + sep) && !hidden && statSync(file).isFile()) return route.fulfill({ path: file });
      if (url.pathname !== '/favicon.ico') this.problem(`missing file: ${url.pathname}`);
      return route.fulfill({ status: 404, body: '' });
    });
    this.cdp = await ctx.newCDPSession(page);
    await page.addInitScript(tapAudio);
    await page.clock.install({ time: EPOCH });
    await page.goto(`${ORIGIN}/${hash ? '#' + hash : ''}`);
    for (let wait = 90, trouble = 0; !(await page.evaluate(() => window.ready)); wait--) {
      if (this.problems.some((p) => /^(exception|missing)/.test(p))) trouble++; // say so soon, not after 90 seconds
      if (!wait || trouble > 10) throw new Error(`the title screen never became ready\n${this.problems.join('\n')}`);
      await new Promise((r) => setTimeout(r, 1000));
    }
    await page.evaluate(() => {
      window.play = { log: [], drawing: true, races: 0 };
      const render = G.render;
      G.render = function () { if (play.drawing) render.call(this); }; // drawing is slow without a GPU
      const copy = CanvasRenderingContext2D.prototype.drawImage; // the photo on the results page is copied from the game's picture: draw that first
      CanvasRenderingContext2D.prototype.drawImage = function (from, ...rest) { if (from?.id === 'view') render.call(G); copy.call(this, from, ...rest); };
      G.hooks.push((type, d) => {
        const R = G.race, e = type === 'ev' ? d : { type, i: d.i };
        const kart = type === 'ev' ? e.id : 0;
        if (play.race !== R) { play.race = R; play.races++; }
        play.log.push({ ...e, kart, screen: G.screen, at: performance.now(), race: play.races, t: +R.clock.toFixed(2), month: R.track.sections[R.track.sectionAt(R.me.s)].id });
      });
      // CSS runs on the browser's own clock: hold its animations and move them with the page's clock.
      let last = performance.now();
      const css = () => {
        requestAnimationFrame(css);
        const ms = performance.now() - last; last += ms;
        for (const a of document.getAnimations()) {
          if (a.playAt === undefined) { if (a.playState !== 'running') continue; a.playAt = Number(a.currentTime) || 0; a.pause(); continue; }
          a.playAt += ms * a.playbackRate;
          if (a.playAt >= a.effect.getComputedTiming().endTime) a.finish(); else a.currentTime = a.playAt;
        }
      };
      requestAnimationFrame(css);
    });
    await page.evaluate(`window.pilot = ${pilot}; window.special = ${special}; window.watcher = ${watcher};`);
    await page.evaluate(watchGame);
    await page.clock.pauseAt(EPOCH + 600000); // always the same moment, so that a seed gives the same race
    await page.evaluate(() => { play.drawing = false; });
  }
  close() { return this.browser?.close(); }
  problem(text) { text = text.slice(0, 300); if (this.problems.length < 200 && !this.problems.includes(text)) this.problems.push(text); }

  // Stepped: time moves only when we say so. Live: real time, needed for sound.
  async setLive(on) {
    if (on) await this.page.clock.resume(); else await this.page.clock.pauseAt(await this.page.evaluate(() => Date.now() + 50));
  }
  async advance(ms) { if (this.cancelled) throw new Error('interrupted'); await this.page.clock.runFor(ms); }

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
  async key(code) {
    await this.page.keyboard.down(code);
    try { await this.advance(FRAME * 4); } finally { await this.page.keyboard.up(code); }
    await this.advance(FRAME); return this.state();
  }
  async tap(sel) {
    const l = this.page.locator(sel);
    if (this.o.phone) await l.tap(); else await l.click();
    await this.advance(FRAME * 4); return this.state();
  }

  // ---- playing
  async drive(actions, seconds, shot) {
    try {
      await this.hold(actions);
      for (let left = seconds * 1000; left > 0; left -= 480) await this.advance(Math.min(480, left));
      if (shot) return await this.shot(actions.join('-') || 'coasting');
      return await this.state();
    } finally { await this.hold([]); await this.advance(FRAME); } // so that the next drive is a new press
  }
  // One key again and again, about seven times a second, as impatient children do. Says how long each screen was shown.
  async mash(action, seconds) {
    const seen = [];
    for (let t = 0; t < seconds; t += FRAME * 9 / 1000) {
      await this.hold([action]); await this.advance(FRAME * 4); await this.hold([]); await this.advance(FRAME * 5);
      const now = await this.page.evaluate(() => G.screen); if (seen.at(-1)?.screen !== now) seen.push({ screen: now, seconds: 0 }); seen.at(-1).seconds = +(seen.at(-1).seconds + FRAME * 9 / 1000).toFixed(1);
    }
    return { screens: seen, ...(await this.state()) };
  }
  async resize(size) {
    const [width, height] = size.split('x').map(Number);
    await this.page.evaluate(() => document.fullscreenElement && document.exitFullscreen()); // a phone race is fullscreen, which has no other size
    await this.page.setViewportSize({ width, height }); await this.advance(FRAME * 4); return this.state();
  }
  // As when the player switches to another tab or app, and comes back.
  async hide(hidden) {
    await this.page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
      Object.defineProperty(document, 'visibilityState', { value: hidden ? 'hidden' : 'visible', configurable: true });
      if (hidden) window.dispatchEvent(new Event('blur'));
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await this.advance(FRAME * 4); return this.state();
  }
  // Plays wrong on purpose. The same seed after the same start, with a seed in its hash, does the same again. Menu tricks come in between.
  async chaos(seconds, seed = 1) {
    const r = random(seed), drive = oddDriver(r), view = this.page.viewportSize(), tick = FRAME * 3;
    const say = (what) => this.page.evaluate((w) => { play.doing = w; }, what);
    const press = (code) => this.page.keyboard.press(code);
    const tricks = {
      'pause and go on': async () => { await press('Escape'); await this.advance(500); await press('Escape'); },
      'pause twice at once': async () => { await press('Escape'); await press('KeyP'); },
      'keys while paused': async () => { await press('Escape'); for (const c of this.o.phone ? ['KeyM', 'KeyM'] : ['ArrowUp', 'KeyE', 'KeyC', 'KeyM', 'KeyM']) await press(c); await this.advance(300); await press('Escape'); },
      'turn the window': async () => { await this.resize(`${view.height}x${view.width}`); await this.advance(400); await this.resize(`${view.width}x${view.height}`); },
      'tiny window': async () => { await this.resize('320x200'); await this.advance(400); await this.resize(`${view.width}x${view.height}`); },
      'other tab': async () => { await this.hide(true); await this.advance(1000); await this.hide(false); },
      'restart': async () => { await press('Escape'); await this.tap('#restart'); },
      'quit and start again': async () => { await press('Escape'); await this.tap('#quit'); await this.advance(300); await this.tap(r() < 0.3 ? '#cruise' : '#start'); },
    };
    let way = '';
    try {
      for (let t = 0; t < seconds; t += tick / 1000) {
        const now = await this.page.evaluate(() => ({ screen: G.screen, near: !!G.race && special(G.race), want: G.race && pilot('good') }));
        const go = { pause: '#resume', results: '#again', title: '#start' }[now.screen];
        if (go) { await this.hold([]); await this.advance(1700); await this.tap(go); continue; } // the results ignore early presses
        const d = drive(tick / 1000, now.near); if (d.way !== way) { way = d.way; await say(way); }
        if (d.want === 'pilot') await this.steer(now.want); else await this.hold(d.want);
        await this.advance(tick);
        if (r() < tick / 1000 * (now.near ? 0.25 : 0.06) && await this.page.evaluate(() => G.screen === 'race' || G.screen === 'intro')) {
          const names = Object.keys(tricks), name = names[Math.floor(r() * (t > seconds / 2 ? names.length : names.length - 2))]; // new races only later on
          await say(name); await tricks[name](); await this.hold([]); await say(way);
        }
      }
    } finally {
      await this.hold([]); await this.page.setViewportSize(view);
      await this.page.evaluate(() => { delete document.hidden; delete document.visibilityState; play.doing = ''; });
    }
    return { found: await this.found(), ...(await this.state()) };
  }
  found() { return this.page.evaluate(() => play.found); }
  // Presses what the pilot wants. On a phone the gas is automatic.
  async steer(want) { await this.hold(ACTIONS.filter((a) => want?.[a] && !(this.o.phone && a === 'gas'))); }
  // Plays by itself until the given number of seconds, a month id, or 'finish'.
  async auto({ until, skill = 'good', shots = false }) {
    const limit = Number(until) || 900, tick = skill === 'novice' ? FRAME * 15 : FRAME * 3, due = [];
    let seen = 0, begin, home, why = 'time is up';
    try {
      for (let t = 0; t < limit; t += tick / 1000) {
        const now = await this.page.evaluate(([skill, from, until]) => {
          const R = G.race, me = R?.me, racing = G.screen === 'race' || G.screen === 'intro';
          return { at: performance.now(), racing, screen: G.screen, done: me?.done && G.screen !== 'title', allDone: R?.karts.every((k) => k.done), month: R && R.track.sectionAt(me.s), goal: R && R.track.sections.findIndex((m) => m.id === until), want: racing && me && pilot(skill), news: play.log.slice(from) };
        }, [skill, seen, until]);
        seen += now.news.length; begin ??= now.at;
        if (shots) {
          for (const e of now.news) {
            const wait = { month: 2.5, leap: 0.8, trick: 0.4, use: 0.3, hit: 0.3, memory: 0.1, finish: 1.5 }[e.type], at = e.at + wait * 1000;
            if (e.kart === 0 && at >= begin) due.push({ at, name: `${e.month}-${e.type}${e.item ? '-' + e.item : ''}` }); // NaN when no picture is wanted
          }
          due.sort((a, b) => a.at - b.at);
          while (due[0]?.at <= now.at) await this.shot(due.shift().name);
        }
        if (now.done) home ??= t;
        if (now.done && !due.length && (now.allDone || t - home > 20)) { why = 'finished'; break; } // let the rivals come in
        if (!now.racing && !now.done) { why = `the game is showing '${now.screen}'`; break; }
        if (now.goal >= 0 && now.month >= now.goal) { why = now.month > now.goal ? `${until} is already behind you` : `reached ${until}`; break; }
        await this.steer(now.want);
        await this.advance(tick);
      }
    } finally { await this.hold([]); }
    return { stopped: why, ...(await this.state()) };
  }
  // Real time with sound, measured where it leaves the page.
  async listen(seconds, skill) {
    // The sound clock never stops, so give the music two seconds to catch up with the game before measuring.
    let from; const begin = Date.now() + 2000, end = begin + seconds * 1000;
    try {
      await this.setLive(true);
      while (Date.now() < end && !this.cancelled) {
        if (from === undefined && Date.now() > begin) from = await this.page.evaluate(() => { tap.length = 0; return play.log.length; });
        await this.steer(await this.page.evaluate((skill) => G.race && G.screen === 'race' && pilot(skill), skill));
        await new Promise((r) => setTimeout(r, 40));
      }
    } finally { await this.hold([]); await this.setLive(false); }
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
    await this.page.evaluate(() => { if (G.screen === 'pause') G.render(); play.drawing = false; }); // a paused game does not redraw itself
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
        doing: ['air', 'drift', 'boost', 'spin', 'ice', 'star', 'santa', 'shield', 'off', 'done'].filter((q) => k[q]),
      };
    });
    const found = Object.keys(await this.found());
    return { ...s, ...(found.length && { impossible: found }), problems: this.problems };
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
        racesStarted: new Set(play.log.filter((e) => e.screen !== 'title').map((e) => e.race)).size, // the title screen has a race of its own behind it
        mine: count, months,
        leaps: mine.filter((e) => e.type === 'land' && e.big).map((e) => ({ month: e.month, air: +e.air.toFixed(2), impact: +e.impact.toFixed(1), trick: e.trick })),
        rescues: log.filter((e) => e.type === 'rescue').map((e) => { const m = R.track.sections[R.track.sectionAt(e.s)]; return { kart: e.kart, month: m.id, metres: Math.round(e.s - m.s0) }; }),
        rivalItems: log.filter((e) => e.type === 'use' && e.kart > 0).length,
        order: R?.order.map((k) => ({ kart: k.id, you: k.human, time: k.done ? +k.time.toFixed(1) : null, progress: `${Math.round((k.s / R.finishS) * 100)}%` })),
      };
    });
    const out = { ...r, impossible: await this.found(), now: await this.state() };
    writeFileSync(join(this.o.out, 'report.json'), JSON.stringify(out, null, 1));
    return out;
  }
}

// Runs in the page: checks the race and what is shown of it after every frame.
function watchGame() {
  const found = play.found = {}, events = [], look = watcher(found); G.hooks.push((type, d) => { if (type === 'ev') events.push(d); });
  const bad = (rule, more) => { const R = G.race, k = R.me, m = R.track.sections[R.track.sectionAt(Math.max(0, k.s))], f = found[rule] ||= { times: 0, first: `${m.id} ${Math.round(k.s - m.s0)} m, clock ${R.clock.toFixed(2)}, holding ${[...held].join('+') || 'nothing'}, ${more}` }; f.times++; };
  const update = G.update; let held = new Set(), paused, late = 0, shown = 0;
  G.update = function (dt, input) {
    held = new Set(['gas', 'brake', 'drift', 'item'].filter((a) => input[a])); if (Math.abs(input.steer) > 0.1) held.add(input.steer < 0 ? 'left' : 'right');
    const out = update.call(this, dt, input), R = G.race, k = R.me, T = R.track, cam = G.pic.cam.position;
    look(R, held, events.splice(0)); for (const f of Object.values(found)) f.how ||= play.doing || 'by hand';
    if (![cam.x, cam.y, cam.z, G.pic.cam.fov].every(Number.isFinite)) bad('broken camera', '');
    else {
      const p = T.at(k.s).p, far = Math.hypot(cam.x - p[0], cam.y - k.y, cam.z - p[2]);
      if (far > 30) bad('camera far from the kart', `${far.toFixed(0)} m`);
      if (!(T.fl[Math.max(0, Math.floor(k.s))] & 3) && cam.y < p[1] - 0.5 && !(k.s > T.marks.sink && k.s < T.marks.float)) bad('camera under the road', `${(cam.y - p[1]).toFixed(1)} m`);
    }
    if (++shown % 20 === 0 && G.screen === 'race' && !k.done && document.querySelector('#place b')) { late = +document.querySelector('#place b').textContent === k.pos ? 0 : late + 1; if (late === 6) bad('wrong place on the display', `shows ${document.querySelector('#place b').textContent}, is ${k.pos}`); }
    return out;
  };
  const frame = () => { requestAnimationFrame(frame); const R = G.race; if (!R) return; if (G.screen === 'pause') { if (paused?.R === R && paused.t !== R.t) bad('time goes on during a pause', ''); paused = { R, t: R.t }; } else paused = null; };
  requestAnimationFrame(frame);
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
