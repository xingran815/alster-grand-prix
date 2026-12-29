// Screens, the frame loop, settings and the start of everything.
import { Picture } from './render.js';
import { initMaterials, Q } from './gfx.js';
import { setAniso } from './textures.js';
import { C, CITIES, SOON, known, travel } from './cities.js';
import { Game } from './game.js';
import { LEVELS } from './race.js';
import { Input } from './input.js';
import { Hud, TIPS, short, time } from './hud.js';
import { LANGS, collect, first, lang, speak, t } from './lang.js';
import { GameAudio } from './audio.js';
import { Check } from './check.js';
import { clamp } from './util.js';

// The key keeps the game's first name, so that saves still load.
const $ = (id) => document.getElementById(id), KEY = 'karting-city', shell = parent !== self && parent.karting || null, H = shell?.hash ?? new URLSearchParams(location.hash.slice(1)), pick = (v, n) => clamp(Math.floor(+v) || 0, 0, n);
// One city is loaded at a time. Which one is kept beside the save; another one means a new frame for the game, see shell.js.
let town = H.get('city'); try { town ||= localStorage.getItem(`${KEY}-town`); } catch { /* storage is off */ } if (!known(town)) town = Object.keys(CITIES)[0];
await travel(town).catch((e) => { console.error(e); return travel(Object.keys(CITIES)[0]); }).catch((e) => { document.body.className = ''; document.body.dataset.screen = 'load'; $('load-text').textContent = 'The game could not be loaded. Check your connection and load the page again.'; shell?.shown(self); throw e; });
const { MONTHS, DRIVERS } = C, HOME = C.id === Object.keys(CITIES)[0];
// The save holds the options and what was reached in the first city; every other city has a record of its own beside it, in the same form.
const read = (key) => { try { const s = JSON.parse(localStorage.getItem(key)); return s?.v === 1 ? s : {}; } catch { return {}; } }; // storage is off or damaged: start fresh
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private window: nothing is kept */ } };
function reached(s, finds) { // take over only what makes sense, so that a damaged save cannot block the game
  const b = { v: 1, best: {}, stars: [], eggs: [] }; for (const l in LEVELS) if (s.best?.[l] > 0) b.best[l] = +s.best[l];
  if (Array.isArray(s.stars)) b.stars = [...new Set(s.stars)].filter((i) => Number.isInteger(i) && i >= 0 && i < 12); if (Array.isArray(s.eggs)) b.eggs = finds ? finds.map((f) => f.id).filter((id) => s.eggs.includes(id)) : s.eggs.filter((id) => /^[a-z]{1,20}$/.test(id)).slice(0, 40); return b;
}
const old = read(KEY), save = { ...reached(old, HOME && C.FINDS), opts: { driver: 0, level: 'normal', sound: true } }, store = () => write(KEY, save);
if (old.opts) save.opts = { driver: old.opts.driver, level: old.opts.level, sound: old.opts.sound !== false };
const book = HOME ? save : reached(read(`${KEY}-${C.id}`), C.FINDS), log = () => write(HOME ? KEY : `${KEY}-${C.id}`, book);
const keep = (id) => { if (!book.eggs.includes(id)) { book.eggs.push(id); log(); } };
// Steering and volume in percent. They lie beside the save, which stays as it is.
const SET = { steer: [50, 150], music: [0, 100], sfx: [0, 100] }, tune = { steer: 100, music: 100, sfx: 100 };
try { const s = JSON.parse(localStorage.getItem(`${KEY}-settings`)); for (const n in SET) if (Number.isFinite(s?.[n])) tune[n] = clamp(s[n], ...SET[n]); } catch { /* as above */ }
const opts = save.opts; if (H.has('driver')) opts.driver = H.get('driver'); opts.driver = pick(opts.driver, 7); if (Object.hasOwn(LEVELS, H.get('level'))) opts.level = H.get('level'); if (!Object.hasOwn(LEVELS, opts.level)) opts.level = 'normal';
let want = null, leaving = 0, month = Math.max(0, MONTHS.findIndex((m) => m.id === H.get('month'))), at = H.has('at') ? pick(H.get('at'), 1e5) : undefined, G, pic, hud, how = {}, last = 0, wait = 0;

// Every race starts in January. Debug mode (#debug in the address, or five seconds on the name of the game) lets testers choose the month.
function debug(on) { document.body.classList.toggle('debugging', on); if (!on) { $('month').querySelector('button')?.click(); month = 0; at = undefined; } }
debug(['debug', 'month', 'at'].some((k) => H.has(k)));

// The best moment of a race becomes a picture on the results page.
const photo = { canvas: Object.assign(document.createElement('canvas'), { width: 640, height: 360 }), best: 0, due: null, text: '' };
const MOMENT = { leap: [2, 1.1, 'Over the rooftops'], fahrt: [3, 0.7, 'Volle Fahrt'], row: [5, 0.7, 'Three roofs in one go'], goal: [6, 0.5, 'Goal!'], ...C.MOMENTS };
function moment(type, d) { const m = type === 'dive' ? MOMENT.dive : type === 'ev' && d.id === 0 && MOMENT[d.type === 'egg' ? d.name : d.type]; if (m && m[0] > Math.max(photo.best, photo.due?.[0] || 0)) photo.due = [...m]; }
function expose() { const v = $('view'); if (!v.width || !v.height) return; const a = 16 / 9, w = Math.min(v.width, v.height * a), h = w / a; photo.canvas.getContext('2d').drawImage(v, (v.width - w) / 2, (v.height - h) / 2, w, h, 0, 0, 640, 360); }
function snap(dt) {
  const q = photo.due; if (!q || (q[1] -= dt) > 0) return; photo.due = null; photo.best = q[0]; photo.text = q[2]; expose();
}
const check = new Check(), audio = Object.assign(new GameAudio('audio/'), { lean: matchMedia('(pointer: coarse)').matches }), sound = () => { const v = (n) => (opts.sound ? (tune[n] / 100) ** 1.6 : 0); /* to the ear half is half */ audio.set({ music: v('music'), sfx: v('sfx') }); for (const id of ['sound', 'sound2']) { $(id).textContent = t(opts.sound ? 'Sound on' : 'Sound off'); $(id).setAttribute('aria-pressed', opts.sound); } };
const mute = () => { opts.sound = !opts.sound; sound(); store(); };
for (const t of ['click', 'keydown', 'pointerup']) addEventListener(t, () => audio.unlock(), true);

const input = new Input((what) => { if (what === 'mute') mute(); else if (what === 'pause' && !$('lost').classList.contains('open')) { if (SHEETS.some((s) => $(s).classList.contains('open'))) sheet(null); else if (G?.screen === 'pause') resume(); else pause(); } });
// A finger that lifts on the menu button it came down on has pressed it. iOS sometimes leaves out the click.
let press = null, tapped = -1e9; // in input time, so that slow handlers do not matter
addEventListener('pointerdown', (e) => { press = e.pointerType === 'touch' ? e.target.closest?.('button') : null; if (press?.closest('#hud, #touch, #btn-pause')) press = null; }, true);
addEventListener('pointercancel', () => { press = null; }, true); // it became a scroll
addEventListener('pointerup', (e) => { const b = press; press = null; if (b && document.elementFromPoint(e.clientX, e.clientY)?.closest('button') === b) { tapped = e.timeStamp; b.click(); } }, true);
for (const t of ['mousedown', 'click']) addEventListener(t, (e) => { if (e.isTrusted && e.detail && e.timeStamp - tapped < 600) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // the tap must not reach a slider that has just opened under the finger
// Space and Enter also drive. Held or hammered across a change of screen they must not press the button that has just appeared:
// the results take them only after a pause in pressing.
let shown = 0, struck = -1e4; const keyed = new Set(), PRESS = ['Space', 'Enter', 'NumpadEnter'];
addEventListener('keydown', (e) => { if (!PRESS.includes(e.code)) return; const now = performance.now(), end = G?.screen === 'results' && !document.querySelector('.sheet.open'), mash = end && now - struck < 700; struck = now; if (input.active) return; if (e.repeat || mash || now - shown < (end ? 1600 : 250)) { e.preventDefault(); e.stopImmediatePropagation(); } else keyed.add(e.code); }, true);
addEventListener('keyup', (e) => { if (PRESS.includes(e.code) && !keyed.delete(e.code)) e.preventDefault(); }, true);
function screen(s) { shown = performance.now(); keyed.clear(); if (G) G.screen = s; document.body.dataset.screen = s; input.active = s === 'race' || s === 'intro'; input.clear(); if (document.activeElement !== document.body) document.activeElement.blur(); }
// The credit files as they lie beside the pictures and sounds, with their links.
const CREDITS = ['audio/CREDITS.md', ...C.CREDITS, ...['buildings', 'people', 'props', 'ground'].map((d) => `assets/${d}/CREDITS.md`), 'audio/LICENSE-soundfont.txt', 'assets/fonts/LICENSE.txt', 'vendor/three-LICENSE.txt', 'vendor/meshoptimizer-LICENSE.txt'];
async function credits() {
  sheet('credits'); const box = $('credits-body'); if (box.firstChild && !box.textContent.includes(MISSING)) return;
  const texts = await Promise.all(CREDITS.map((f) => fetch(f).then((r) => (r.ok ? r.text() : `${f} ${MISSING}`)).catch(() => `${f} ${MISSING}`)));
  box.replaceChildren(...texts.flatMap((text) => text.split(/\n\s*\n|\n(?=[-#] )|(?<=^#[^\n]*)\n/m).filter((s) => s.trim()).map((part) => {
    const e = document.createElement(part.startsWith('#') ? 'h3' : 'p'); let at = 0; part = part.replace(/^(#+|-) /, '');
    for (const m of part.matchAll(/\[([^\]]+)\]\((https:[^)\s]+)\)|https:\/\/[^\s,;)>]*[^\s,;)>.]/g)) { const a = document.createElement('a'); a.textContent = m[1] || m[0]; a.href = m[2] || m[0]; a.target = '_blank'; a.rel = 'noopener noreferrer'; e.append(part.slice(at, m.index), a); at = m.index + m[0].length; }
    e.append(part.slice(at)); return e;
  })));
}
const MISSING = 'is missing here.';
const SHEETS = ['settings', 'help', 'facts', 'finds', 'credits', 'check'];
function sheet(id) { for (const s of ['title', 'pause', 'results']) $(s).inert = !!id; /* no Tab to what lies behind */ for (const s of SHEETS) $(s).classList.toggle('open', s === id); if (id) { $(id).firstElementChild.scrollTop = 0; $(id).querySelector('.close').focus({ preventScroll: true }); } else if (G?.screen === 'results') $('again').focus(); else if (G?.screen === 'pause') $('resume').focus(); }

function best() { const b = !leaving && book.best[opts.level]; $('best').textContent = b ? t('Best time on this level: {time}', { time: time(b) }) : ''; }
const view = () => { G.start({ month: MONTHS.length - 1, at: (G.T.marks.home ?? G.T.marks.finish + 78) - G.T.sections.at(-1).s0, driver: opts.driver, level: opts.level, seed: 3 }); for (const k of G.race.karts) k.v = 0; G.cam.mode = 'orbit'; };
function title() {
  screen('title'); if (window.ready) view(); audio.menu(); best();
  [...$('month').querySelectorAll('button')].forEach((e, i) => e.classList.toggle('star', MONTHS[i].cal.some((m) => book.stars.includes(m)))); // an old star of February counts for the winter
}
function race(cruise = false) {
  if (input.isTouch) full(); if (leaving) { if (shell) shell.want = { cruise }; return; } if (!window.ready) { want = { cruise }; screen('load'); return; } // it begins as soon as the city is there
  check.clear(); how = { cruise }; const whole = !month && !at; G.start({ month, at: whole ? undefined : at ?? 14, driver: opts.driver, level: opts.level, cruise, seed: +H.get('seed') || (Math.random() * 1e6) | 0 }); if (whole) G.race.clock = -6.6;
  at = undefined; how.full = whole; photo.best = 0; photo.due = null; hud.veteran = [save, book].some((b) => Object.keys(b.best).length); hud.start(G); audio.month(G.sec); screen(whole ? 'intro' : 'race'); wait = 0;
}
// The whole page, so that it stays when the city changes
function full() { const d = shell ? parent.document : document; if (d.documentElement.requestFullscreen && !d.fullscreenElement) d.documentElement.requestFullscreen().catch(() => {}); }
function pause() { if (G?.screen !== 'race' && G?.screen !== 'intro') return; screen('pause'); audio.pause(true); $('resume').focus(); }
function resume() { screen(G.race.state === 'grid' ? 'intro' : 'race'); audio.pause(false); last = 0; }
function finish() {
  const me = G.race.me, best = how.full && !how.cruise && !(book.best[opts.level] <= me.time); if (best) book.best[opts.level] = Math.round(me.time * 10) / 10; log();
  hud.results(G, best); hud.style(G, photo.best ? photo : null); G.cam.mode = 'orbit'; screen('results'); $('results').firstElementChild.scrollTop = 0; $('again').focus({ preventScroll: true }); if (check.on) report();
}
function report() { check.show(MONTHS.map((_, i) => short(i)), pic); sheet('check'); }

// Radio buttons of the title screen.
function choice(id, list, now, set) {
  const box = $(id); box.setAttribute('role', 'radiogroup'); list.forEach(([label, color], i) => { const b = document.createElement('button'); b.textContent = label; b.type = 'button'; b.setAttribute('role', 'radio'); if (color) b.style.setProperty('--c', '#' + color.toString(16).padStart(6, '0')); b.addEventListener('click', () => { mark(i); set(i); audio.ui('move'); }); box.append(b); });
  const all = [...box.querySelectorAll('button')], mark = (n) => all.forEach((b, i) => b.setAttribute('aria-checked', i === n)); mark(now);
  box.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.code]; if (!d) return; e.preventDefault(); const b = all[(all.indexOf(document.activeElement) + d + all.length) % all.length]; b.focus(); b.click(); });
}
function sliders() {
  for (const n in SET) {
    const e = $(`set-${n}`), show = () => { e.value = tune[n]; e.style.setProperty('--p', `${((tune[n] - SET[n][0]) / (SET[n][1] - SET[n][0])) * 100}%`); e.nextElementSibling.textContent = `${tune[n]} %`; };
    const set = (v) => { tune[n] = v; show(); input.sense = tune.steer / 100; if (n !== 'steer') sound(); }; set(tune[n]);
    e.addEventListener('input', () => { if (n !== 'steer' && !opts.sound) { opts.sound = true; store(); } set(+e.value); });
    e.addEventListener('change', () => { if (n === 'sfx') audio.ui('select'); try { localStorage.setItem(`${KEY}-settings`, JSON.stringify(tune)); } catch { /* private window */ } });
  }
}
// Texts that change while the game runs. The rest of the page changes with speak().
function words() {
  [...$('city').querySelectorAll('button')].forEach((b, i) => { b.textContent = t(Object.values(CITIES)[i]); }); [...$('level').querySelectorAll('button')].forEach((b, i) => { b.textContent = t(Object.values(LEVELS)[i].name); }); [...$('month').querySelectorAll('button')].forEach((b, i) => { b.textContent = short(i); });
  poster(leaving ? leaving.id : C.id); $('show-lang').lastChild.data = LANGS[lang()]; hud.spell(); sound(); if (document.body.dataset.screen === 'title') best();
}
function languages() {
  const box = $('langs'), all = Object.keys(LANGS); choice('langs', all.map((l) => [LANGS[l]]), all.indexOf(lang()), async (i) => { const l = all[i]; if (await speak(l)) { words(); try { localStorage.setItem(`${KEY}-lang`, l); } catch { /* private window */ } } [...box.querySelectorAll('button')].forEach((b, n) => b.setAttribute('aria-checked', all[n] === lang())); });
  [...box.querySelectorAll('button')].forEach((b, i) => { b.lang = all[i] === 'zh' ? 'zh-CN' : all[i]; });
}
// Another city: its picture comes at once, the game itself after a moment, in case the player is still choosing.
const poster = (id) => { $('poster').style.backgroundImage = `url("assets/cities/${id}/poster.webp")`; $('town').textContent = `${t(CITIES[id] ?? SOON[id])} 2026`; };
function move(id) {
  if (id === (leaving ? leaving.id : C.id)) return; clearTimeout(leaving?.timer); try { localStorage.setItem(`${KEY}-town`, id); } catch { H.set('city', id); } if (H.get('city')) { H.set('city', id); (shell ? parent : self).history.replaceState(null, '', `#${H}`); }
  document.body.classList.remove('ready'); $('best').textContent = ''; poster(id); audio.out?.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.08); leaving = { id, timer: setTimeout(anew, 300) };
}
/** Loads the game again, in a new frame or as a new page. */
function anew() { if (!shell) { location.reload(); return; } shell.heard = !!audio.out; shell.want ||= want; shell.open(); }
function menus() {
  const all = Object.keys(CITIES); $('city').hidden = all.length < 2; choice('city', all.map((id) => [t(CITIES[id])]), all.indexOf(C.id), (i) => { if (shell) shell.keys = document.activeElement.matches(':focus-visible'); move(all[i]); }); [...$('city').querySelectorAll('button')].forEach((b, i) => { b.style.backgroundImage = `url("assets/cities/${all[i]}/card.webp")`; });
  const lv = Object.keys(LEVELS); choice('driver', DRIVERS.map((d) => [d.name, d.body]), opts.driver, (i) => { opts.driver = i; store(); title(); }); choice('level', lv.map((l) => [t(LEVELS[l].name)]), lv.indexOf(opts.level), (i) => { opts.level = lv[i]; store(); title(); }); choice('month', MONTHS.map((_, i) => [short(i)]), month, (i) => { month = i; at = undefined; });
  const on = (id, fn) => $(id).addEventListener('click', () => { audio.ui('select'); fn(); });
  on('start', () => race()); on('cruise', () => race(true)); on('sound', mute); on('sound2', mute); on('check-on', () => { check.on = !check.on; $('check-on').textContent = `Performance check ${check.on ? 'on' : 'off'}`; $('check-on').setAttribute('aria-pressed', check.on); document.body.classList.toggle('checking', check.on); }); for (const id of ['check-now', 'check-end']) on(id, report); on('show-help', () => sheet('help')); for (const id of ['show-set', 'set2', 'show-lang']) on(id, () => sheet('settings')); sliders(); languages(); for (const id of ['show-finds', 'res-finds']) on(id, () => { hud.finds(); sheet('finds'); }); let taps = [], hold; const h1 = document.querySelector('h1'); h1.addEventListener('pointerdown', () => { clearTimeout(hold); hold = setTimeout(() => { audio.ui('select'); debug(!document.body.classList.contains('debugging')); }, 5000); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) h1.addEventListener(e, () => clearTimeout(hold)); h1.addEventListener('click', (e) => { if (!window.ready) return; taps = [...taps.filter((t) => e.timeStamp - t < 4000), e.timeStamp]; if (taps.length < 5) return; taps = []; G.bread = !G.bread; if (G.bread) { hud.found.add('bread'); keep('bread'); } audio.ui('select'); title(); }); for (const id of ['show-year', 'res-year']) on(id, () => sheet('facts')); on('show-credits', credits); on('reload', anew); on('resume', resume); on('restart', () => race(how.cruise)); on('again', () => { if (performance.now() - shown > 700) race(how.cruise); }); on('quit', title); on('menu', title); for (const b of document.querySelectorAll('.close')) b.addEventListener('click', () => sheet(null));
  addEventListener('keydown', (e) => { if (e.code === 'Enter' && !e.repeat && document.body.dataset.screen === 'title' && (document.activeElement === document.body || document.activeElement.matches('[aria-checked=true]')) && !document.querySelector('.sheet.open')) { audio.ui('select'); e.stopImmediatePropagation(); race(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}

// The number of pixels follows the pace: fewer at once when pictures come late, more again when it has been calm. The sharp picture itself
// goes only when fewer pixels are not enough, and comes back later. When the browser holds the pace at 30 pictures a second (low power mode)
// or at 50, or when the shapes are the work and not the pixels, fewer pixels change nothing: then the first size comes back.
const pace = { n: 0, t: 0, cuts: 0, limit: 19, good: 0, top: 1, first: 1, late: 0, slow: 0, best: 0, rest: 10, calm: 0, wait: 8, fast: false, slip: 0, falls: 0, from: null, stay: 0, again: 20 };
function fall(size) { const p = pace; p.calm = p.cuts = p.slow = 0; p.from = null; p.limit = 19; if (++p.falls > 1 || Q.phone) p.best = pic.q - 1; /* back and forth is worse than staying, and a phone that climbs in the June tunnel stutters into July */ pic.quality(pic.q - 1); size(p.first); }
function ease(dt) {
  if (G.screen !== 'race' || H.has('q') || audio.busy /* unpacking sound says nothing about the picture */) { pace.n = pace.t = pace.late = 0; return; } const p = pace; if (dt > 0.05 && ++p.late < 3) return; if (dt <= 0.05) p.late = 0; /* a single hitch says nothing */ p.n++; p.t += Math.min(dt, 0.3); if (p.t < 1) return;
  const ms = (p.t / p.n) * 1000, low = Q.phone ? (pic.q ? 0.58 : 0.5) : 0.6, size = (v) => { if (Math.abs(v - pic.scale) > 0.01) { pic.scale = v; pic.resize(); } Q.near = clamp(v / 0.8, 0.6, 1) * (Q.phone ? 0.9 : 1); }; p.n = p.t = 0;
  if (ms > p.limit) {
    const f = p.from; if (f && pic.scale < f.v * 0.82) { p.from = null; if (ms > f.ms * 0.9 && ms > 17.4) { // a third of the pixels gone and nothing won
      p.good = p.cuts = 0; if (pic.q && ms > 24) return fall(size); p.limit = ms * 1.2; size(f.v); return;
    } }
    if (p.good < 0) { p.top = Math.max(low, pic.scale * 0.94); p.wait *= 4; } p.good = 0; if (ms < 23 && !p.slip++) return; /* a new size costs a pause itself: not for one uneven second */ p.slip = 0; p.cuts++; const held = !p.fast && (Math.abs(ms / 33.4 - 1) < 0.04 || Math.abs(ms / 20 - 1) < 0.03);
    if (p.cuts > 2 && held) { p.limit = ms * 1.15; p.cuts = p.slow = 0; size(p.first); } // two cuts changed nothing
    else if (pic.scale > low + 0.01) { p.from ||= { v: pic.scale, ms }; size(Math.max(low, pic.scale * clamp(Math.sqrt(16 / ms), 0.72, 0.9))); } else if (pic.q && ms > (Q.phone ? 25 : 28) && (p.slow += ms > 45 ? 2 : 1) > (Q.phone ? 1 : 3)) fall(size);
  } else {
    p.cuts = p.slip = 0; p.from = null; p.slow = Math.max(0, p.slow - 1); if (p.limit > 22 && ms > 22 && ++p.stay > p.again) { p.limit = 19; p.stay = 0; p.again *= 2; } /* fewer pixels won nothing back then, but the place is another by now */ if (ms > 17.4) return; p.limit = 19; p.fast = true; p.good++; p.calm++; p.top = Math.min(1, p.top + 0.012);
    if (pic.q < p.best && p.calm > p.rest) { p.good = p.calm = 0; p.rest *= 2; pic.quality(p.best); size(low); } else if (p.good > p.wait && pic.scale < p.top - 0.02) { p.good = -2; size(Math.min(p.top, pic.scale * 1.1)); }
  }
}
function loop(now) {
  requestAnimationFrame(loop); const dt = last ? Math.max(0, (now - last) / 1000) : 0.016; last = now;
  if (leaving || lost.now) return; if (!input.active && !document.querySelector('.sheet.open') && input.press()) $({ title: 'start', results: 'again', pause: 'resume' }[G.screen])?.click(); if (G.screen === 'pause' || G.screen === 'load') return;
  const real = Math.min(dt, 0.05);
  if (G.screen === 'title') G.draw(real, real);
  else {
    const inp = input.read(real, G.race.clock); G.lookBack = inp.look; G.update(real, inp); if (G.screen === 'intro' && G.race.state === 'race') { G.screen = 'race'; document.body.dataset.screen = 'race'; }
    hud.frame(G, () => audio.ui('count'), real); if (G.race.me.done) { wait += real; if (G.screen === 'race' && wait > 2.8) finish(); else if (G.screen === 'results' && Math.floor(wait) !== Math.floor(wait - real)) hud.table(G); }
  }
  audio.frame(G, real); G.render(); if (G.screen === 'race') snap(real); if (G.screen === 'race' && !G.race.me.done) check.add(G.sec, dt * 1000, performance.now() - now, pic.W, pic.H); ease(dt);
}
// For this visit only: whether a load is under way, and whether to take the light version because the last load ran out of memory.
const note = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch { return null; } };
function lost() {
  if (lost.now) return;
  const again = note('light'); note('light', '1'); if (window.ready) { pause(); $('lost').classList.add('open'); $('reload').focus(); return; }
  lost.now = true; if (!again && note('light')) anew(); else { screen('load'); $('load-text').textContent = t('Your device ran out of graphics memory. Close other tabs and apps, then load the page again.'); }
}
async function start() {
  addEventListener('karting-lost', lost); collect(document.body); let kept = H.get('lang'); try { kept ||= localStorage.getItem(`${KEY}-lang`); } catch { /* storage is off */ } await speak(first(kept));
  hud = new Hud(); hud.found = new Set(book.eggs); try { const k = JSON.parse(localStorage.getItem(`${KEY}-items`)); if (Array.isArray(k)) hud.known = new Set(k.filter((n) => typeof n === 'string')); } catch { /* as with the settings */ } hud.learnt = (k) => { try { localStorage.setItem(`${KEY}-items`, JSON.stringify(k)); } catch { /* private window */ } };
  document.body.classList.toggle('low', innerHeight < 460); menus(); words(); title(); document.body.classList.remove('new'); if (shell) { requestAnimationFrame(() => setTimeout(() => { shell.shown(self); const w = shell.want; shell.want = null; if (w) race(w.cruise); else if (shell.keys) $('city').querySelector('[aria-checked=true]').focus(); })); if (shell.heard) audio.unlock(); }
  // The next city or page needs the memory at once: hand it back instead of waiting for the browser to tidy up.
  const leave = window.leave = () => { if (leave.done) return pace; leave.done = lost.now = true; note('loading', ''); audio.ctx?.close().catch(() => {}); audio.files.clear(); if (pic) { pic.free(); pic.r.getContext().getExtension('WEBGL_lose_context')?.loseContext(); } return pace; }; // any object of this frame: once it is gone, the frame is
  addEventListener('pagehide', (e) => { if (leave.done) return; note('loading', ''); if (e.persisted && !Q.phone) return; note('left', String(Date.now())); leave(); });
  addEventListener('pageshow', (e) => { if (e.persisted && lost.now) anew(); });
  if (Q.phone = audio.lean) { const ago = Date.now() - note('left'), hold = (H.has('wait') ? pick(H.get('wait'), 60) : 3) * 1000; Q.tiny = !!note('left'); if (ago >= 0 && ago < hold) await new Promise((r) => setTimeout(r, hold - ago)); if (shell && !(await shell.gone)) Q.tiny = true; if (lost.now) return; } // loaded again: Safari keeps the old page's memory as long as the tab lives, so this time with smaller pictures, and also where the city before can't be shown to have gone
  if (note('loading')) note('light', '1'); note('loading', '1'); const light = note('light');
  if (!window.DecompressionStream) throw new Error('no DecompressionStream');
  const tips = TIPS(Q.phone), t0 = performance.now(), bar = (p) => { document.body.style.setProperty('--p', `${p}%`); if (!lost.now) $('load-text').textContent = tips[Math.floor((performance.now() - t0) / 3500) % tips.length]; return new Promise((r) => { if (!lost.now) setTimeout(r); }); }; // without its picture the load stops here
  const small = Q.phone; Q.level = H.has('q') ? pick(H.get('q'), 2) : (small ? 1 : 2) - (light ? 1 : 0); Q.crowd = [0.45, 0.75, 1][Q.level];
  Q.tiny ||= small && !!light; pic = new Picture($('view')); if (small) { pic.scale = pace.first = Q.level ? 0.75 : 1; Q.near = 0.9; } setAniso(small ? 4 : Q.level ? 8 : 2); pace.best = Q.level; initMaterials(); await Game.files((p) => bar(p * 45)); pic.init();
  G = new Game(pic, C.buildCourse()); G.hooks.push((type, d) => { if (type === 'ev') { hud.event(d); if (d.type === 'egg') keep(d.name); if (d.type === 'memory' && d.id === 0 && !book.stars.includes(MONTHS[d.month].cal[0])) { book.stars.push(MONTHS[d.month].cal[0]); log(); } } if (G.screen === 'race') moment(type, d); if (window.ready && G.screen !== 'title') audio.on(type, d); });
  window.G = G; await G.load((p) => bar(45 + p * 55), view); G.render(); expose(); /* the first photo costs a phone a second: not in the race */
  const resize = () => { document.body.classList.toggle('low', innerHeight < 460); pic.resize(); if (G.screen === 'pause') G.render(); }; addEventListener('resize', resize); resize(); G.screen = document.body.dataset.screen; window.ready = 1; note('loading', ''); if (leaving) return; document.body.classList.add('ready'); if (H.has('go')) { H.delete('go'); race(H.has('cruise')); } else if (want) race(want.cruise); else view(); if (Q.phone) audio.early(); requestAnimationFrame(loop);
}
start().catch((e) => { console.error(e); note('loading', ''); if (lost.now || pic?.r.getContext().isContextLost()) return; screen('load'); $('load-text').textContent = t('The game could not start. It needs a current browser: Chrome, Edge, Firefox, or Safari from iOS 16.4 or macOS 13.3. If yours is current, check your connection and load the page again.'); });
