// Screens, the frame loop, settings and the start of everything.
import { Picture } from './render.js';
import { initMaterials, Q } from './gfx.js';
import { setAniso } from './textures.js';
import { buildCourse } from './course.js';
import { Game } from './game.js';
import { LEVELS } from './race.js';
import { MONTHS, DRIVERS } from './content.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { GameAudio } from './audio.js';
import { clamp } from './util.js';

const $ = (id) => document.getElementById(id), KEY = 'karting-city', H = new URLSearchParams(location.hash.slice(1)), pick = (v, n) => clamp(Math.floor(+v) || 0, 0, n);
let save = { v: 1, best: {}, stars: [], opts: { driver: 0, level: 'normal', sound: true } };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) save = { ...save, ...s, opts: { ...save.opts, ...s.opts } }; } catch { /* storage is off or damaged: start fresh */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: nothing is kept */ } };
const opts = save.opts; if (H.has('driver')) opts.driver = H.get('driver'); opts.driver = pick(opts.driver, 7); if (LEVELS[H.get('level')]) opts.level = H.get('level'); if (!LEVELS[opts.level]) opts.level = 'normal';
let month = Math.max(0, MONTHS.findIndex((m) => m.id === H.get('month'))), at = H.has('at') ? pick(H.get('at'), 3000) : undefined, G, pic, hud, how = {}, last = 0, wait = 0, frames = 0, spent = 0;

const audio = new GameAudio('audio/'), sound = () => { audio.set(opts.sound ? { music: 1, sfx: 1 } : { music: 0, sfx: 0 }); for (const id of ['sound', 'sound2']) { $(id).textContent = opts.sound ? 'Sound on' : 'Sound off'; $(id).setAttribute('aria-pressed', opts.sound); } };
const mute = () => { opts.sound = !opts.sound; sound(); store(); };
for (const t of ['click', 'keydown', 'pointerup']) addEventListener(t, () => audio.unlock());

const input = new Input((what) => { if (what === 'mute') mute(); else if (what === 'pause') { if ($('help').classList.contains('open') || $('facts').classList.contains('open')) sheet(null); else if (G?.screen === 'pause') resume(); else pause(); } });
function screen(s) { G.screen = s; document.body.dataset.screen = s; input.active = s === 'race' || s === 'intro'; input.clear(); if (document.activeElement !== document.body) document.activeElement.blur(); }
function sheet(id) { for (const s of ['help', 'facts']) $(s).classList.toggle('open', s === id); if (id) $(id).querySelector('.close').focus(); }

function title() {
  G.start({ month: 11, at: 940, driver: opts.driver, level: opts.level, seed: 3 }); for (const k of G.race.karts) k.v = 0; G.cam.mode = 'orbit'; screen('title'); audio.menu();
  const b = save.best[opts.level]; $('best').textContent = b ? `Best time on this level: ${Math.floor(b / 60)}:${(b % 60).toFixed(1).padStart(4, '0')}` : '';
  [...$('month').children].forEach((e, i) => e.classList.toggle('star', save.stars.includes(i)));
}
function race(cruise = false) {
  how = { cruise }; const full = !month && !at; G.start({ month, at: full ? undefined : at ?? 14, driver: opts.driver, level: opts.level, cruise, seed: +H.get('seed') || (Math.random() * 1e6) | 0 }); if (full) G.race.clock = -6.6;
  at = undefined; how.full = full; hud.start(G); hud.card({ i: G.sec, k: Math.max(0, G.card) }); audio.month(G.sec); screen(full ? 'intro' : 'race'); wait = 0;
  if (input.isTouch && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
}
function pause() { if (G?.screen !== 'race' && G?.screen !== 'intro') return; screen('pause'); audio.pause(true); $('resume').focus(); }
function resume() { screen(G.race.state === 'grid' ? 'intro' : 'race'); audio.pause(false); last = 0; }
function finish() {
  const me = G.race.me, best = how.full && !how.cruise && !(save.best[opts.level] <= me.time); if (best) save.best[opts.level] = Math.round(me.time * 10) / 10; store();
  hud.results(G, best); G.cam.mode = 'orbit'; screen('results'); $('again').focus();
}

// Radio buttons of the title screen.
function choice(id, list, now, set) {
  const box = $(id); box.setAttribute('role', 'radiogroup'); list.forEach(([label, color], i) => { const b = document.createElement('button'); b.textContent = label; b.type = 'button'; b.setAttribute('role', 'radio'); if (color) b.style.setProperty('--c', '#' + color.toString(16).padStart(6, '0')); b.addEventListener('click', () => { mark(i); set(i); audio.ui('move'); }); box.append(b); });
  const all = [...box.querySelectorAll('button')], mark = (n) => all.forEach((b, i) => b.setAttribute('aria-checked', i === n)); mark(now);
}
function menus() {
  const lv = Object.keys(LEVELS); choice('driver', DRIVERS.map((d) => [d.name, d.body]), opts.driver, (i) => { opts.driver = i; store(); title(); }); choice('level', lv.map((l) => [LEVELS[l].name]), lv.indexOf(opts.level), (i) => { opts.level = lv[i]; store(); title(); }); choice('month', MONTHS.map((m) => [m.name.slice(0, 3)]), month, (i) => { month = i; at = undefined; });
  const on = (id, fn) => $(id).addEventListener('click', () => { audio.ui('select'); fn(); });
  on('start', () => race()); on('cruise', () => race(true)); on('sound', mute); on('sound2', mute); on('show-help', () => sheet('help')); on('show-year', () => sheet('facts')); on('resume', resume); on('restart', () => race(how.cruise)); on('again', () => race(how.cruise)); on('quit', title); on('menu', title); for (const b of document.querySelectorAll('.close')) b.addEventListener('click', () => sheet(null));
  addEventListener('keydown', (e) => { if (e.code === 'Enter' && !e.repeat && G.screen === 'title' && document.activeElement === document.body) { audio.ui('select'); e.stopImmediatePropagation(); race(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}

// Slow computers get fewer pixels first, then simpler effects.
function ease(dt) {
  if (dt > 0.3 || H.has('q')) return; frames++; spent += dt; if (spent < 2.5) return; const ms = (spent / frames) * 1000; frames = spent = 0;
  if (ms > 24) { if (pic.scale > 0.7) { pic.scale -= 0.15; pic.resize(); } else if (pic.q > 0) { pic.scale = 1; pic.quality(pic.q - 1); } }
}
function loop(now) {
  requestAnimationFrame(loop); const dt = last ? Math.max(0, (now - last) / 1000) : 0.016; last = now; if (G.screen === 'pause') return;
  const real = Math.min(dt, 0.05);
  if (G.screen === 'title') G.draw(real, real);
  else {
    const inp = input.read(real, G.race.clock); G.lookBack = inp.look; G.update(real, inp); if (G.screen === 'intro' && G.race.state === 'race') { G.screen = 'race'; document.body.dataset.screen = 'race'; }
    hud.frame(G, real, () => audio.ui('count')); if (G.race.me.done) { wait += real; if (G.screen === 'race' && wait > 2.8) finish(); else if (G.screen === 'results' && Math.floor(wait) !== Math.floor(wait - real)) hud.table(G); }
  }
  audio.frame(G, real); G.render(); ease(dt);
}
async function start() {
  const text = $('load-text'), bar = (p, t) => { $('load').style.setProperty('--p', `${p}%`); if (t) text.textContent = t; return new Promise((r) => setTimeout(r)); };
  const small = matchMedia('(pointer: coarse)').matches; Q.level = H.has('q') ? pick(H.get('q'), 2) : small ? 0 : 2; Q.crowd = [0.45, 0.75, 1][Q.level]; Q.tex = Q.level ? 1024 : 512;
  document.body.classList.toggle('low', innerHeight < 460); pic = new Picture($('view')); setAniso(Q.level ? 8 : 2); initMaterials(); await Game.files((p) => bar(p * 45, 'Opening the calendar')); pic.init();
  G = new Game(pic, buildCourse()); G.hooks.push((type, d) => { if (type === 'card' && G.screen !== 'title') hud.card(d); if (type === 'ev') { hud.event(d); if (d.type === 'memory' && d.id === 0 && !save.stars.includes(d.month)) { save.stars.push(d.month); store(); } } if (G.screen !== 'title') audio.on(type, d); });
  await G.load((p, name) => bar(45 + p * 45, name)); hud = new Hud(); menus(); sound();
  // Compile every month's shaders now, so that no month makes the race stutter.
  for (let i = 0; i < 12; i++) { G.world.show(G.T.sections[i].s0 + 200); pic.r.compile(pic.scene, pic.cam); await bar(90 + i * 0.9, 'Lighting the lamps'); }
  addEventListener('resize', () => { document.body.classList.toggle('low', innerHeight < 460); pic.resize(); if (G.screen === 'pause') G.render(); }); window.G = G; title(); if (H.has('go')) race(H.has('cruise')); window.ready = 1; requestAnimationFrame(loop);
}
start().catch((e) => { console.error(e); $('load-text').textContent = 'The game could not start. It needs a browser with WebGL 2: please try a current Chrome, Edge, Firefox or Safari.'; });
