#!/usr/bin/env node
// Command line for playing the game. `start` leaves a browser running; the other commands talk to it.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, openSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const HELP = `node play.mjs <command>
  start [--phone [--portrait]] [--hash "month=may&at=300"] [--root dir]   open the game, stop at the title screen
  key <code>                 press a key once, e.g. Enter, Escape, KeyC
  tap <css selector>         click or tap a button, e.g. "#btn-pause"
  drive <actions> <seconds> [--shot]  hold actions, e.g. "gas,left,drift" 1.5   (gas brake left right drift item look, or none)
  auto <seconds|month|finish> [--skill good|novice|curious] [--shots]           play by itself with real input
  listen <seconds> [--skill good|novice|curious]                                same, in real time, and measure the sound
  mash <action> <seconds>    press one key again and again, and list which screens that led to
  chaos <seconds> [--seed n]            play wrong on purpose and check every frame for impossible states
  simulate [races] [--seed n]           the same for the driving rules alone: many races, no browser, up to a minute; only for code you trust
  resize <width>x<height> | hide | show change the window; go to another tab and come back
  shot [name]                save a picture and print its path
  state | report | stop
Every command takes --session <name> to run several games side by side.`;
const fail = (text) => { console.error(text); process.exit(1); };
const options = () => parseArgs({
  allowPositionals: true,
  options: { session: { type: 'string', default: 'main' }, phone: { type: 'boolean' }, portrait: { type: 'boolean' }, shot: { type: 'boolean' }, shots: { type: 'boolean' }, hash: { type: 'string' }, root: { type: 'string' }, skill: { type: 'string', default: 'good' }, seed: { type: 'string', default: '1' }, help: { type: 'boolean' } },
});
let parsed; try { parsed = options(); } catch (e) { fail(e.message); }
const { values: o, positionals: [cmd, ...args] } = parsed;
if (!/^[\w-]{1,30}$/.test(o.session)) fail('--session takes letters, digits, - and _');
if (!['good', 'novice', 'curious'].includes(o.skill)) fail('--skill is good, novice or curious');
if (!/^\d{1,9}$/.test(o.seed)) fail('--seed is a whole number');
const uid = process.getuid?.(), home = join(tmpdir(), `karting-play-${uid ?? 'user'}`), sock = join(home, `${o.session}.sock`);

// The folder name can be guessed, so make sure nobody else made it first.
try { mkdirSync(home, { mode: 0o700 }); } catch (e) { if (e.code !== 'EEXIST') throw e; }
const dir = lstatSync(home);
if (!dir.isDirectory() || (uid !== undefined && (dir.uid !== uid || dir.mode & 0o077))) fail(`${home} is not a private folder of yours`);

const ask = (cmd, args = []) => new Promise((done, bad) => {
  const req = http.request({ socketPath: sock, method: 'POST', agent: false }, (res) => {
    let body = ''; res.on('data', (d) => { body += d; }); res.on('end', () => (res.statusCode === 200 ? done(JSON.parse(body)) : bad(new Error(body))));
  });
  req.on('error', bad); req.end(JSON.stringify([cmd, args]));
});
const running = () => ask('state').then(() => true, () => false);

if (cmd === 'serve') await serve(); // internal: the process that `start` leaves behind
else if (!cmd || o.help) console.log(HELP);
else if (cmd === 'start') await start();
else if (cmd === 'simulate') {
  const { simulate } = await import('./odd.mjs');
  console.log(JSON.stringify(await simulate({ root: gameRoot(), races: Number(args[0]) || 50, seed: Number(o.seed) }), null, 1));
} else {
  const call = {
    key: () => args, tap: () => args, shot: () => args, state: () => [], report: () => [], stop: () => [], resize: () => args, mash: () => [args[0], Number(args[1])], hide: () => [], show: () => [], chaos: () => [Number(args[0]), Number(o.seed)],
    drive: () => [args[0] === 'none' ? [] : (args[0] || '').split(','), Number(args[1]), o.shot],
    auto: () => [{ until: args[0], skill: o.skill, shots: o.shots }], listen: () => [Number(args[0]), o.skill],
  }[cmd];
  if (!call) fail(HELP);
  await ask(cmd, call()).then((r) => console.log(JSON.stringify(r, null, 1)), (e) => fail(/ENOENT|ECONNREFUSED/.test(e.code) ? 'No game is running. Use: start' : e.message));
}

function gameRoot() { return resolve(o.root || fileURLToPath(new URL('../../..', import.meta.url))); }
async function start() {
  await ask('stop').catch(() => {}); // also ends one whose page has crashed
  rmSync(sock, { force: true });
  const out = join(home, `${o.session}-${new Date().toISOString().slice(0, 19).replace(/\D/g, '')}`); mkdirSync(out);
  const root = gameRoot();
  if (!existsSync(join(root, 'index.html'))) fail(`There is no index.html in ${root}`);
  const log = openSync(join(out, 'session.log'), 'a');
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'serve', JSON.stringify({ root, out, phone: o.phone || o.portrait, portrait: o.portrait, hash: o.hash }), '--session', o.session], { detached: true, stdio: ['ignore', log, log] });
  let dead = false; child.on('exit', () => { dead = true; }); child.unref();
  while (!dead && !(await running())) await new Promise((r) => setTimeout(r, 300));
  if (dead) fail(`The game did not open:\n${readFileSync(join(out, 'session.log'), 'utf8')}`);
  console.log(JSON.stringify({ pictures: out, ...(await ask('state')) }, null, 1));
}
async function serve() {
  const { Session, ACTIONS } = await import('./session.mjs'), s = new Session(JSON.parse(args[0]));
  await s.open().catch((e) => { console.error(e.message); process.exit(1); });
  const run = {
    hide: () => s.hide(true), show: () => s.hide(false),
    resize: (size) => { if (!/^\d{2,4}x\d{2,4}$/.test(size)) throw new Error('resize takes a size such as 390x844'); return s.resize(size); },
    mash: (action, sec) => { if (!ACTIONS.includes(action) || !(sec > 0)) throw new Error(`mash takes one of ${ACTIONS.join(', ')} and seconds`); return s.mash(action, sec); },
    chaos: (sec, seed) => { if (!(sec > 0)) throw new Error('chaos takes seconds'); return s.chaos(sec, seed); },
    key: (code) => s.key(code), tap: (sel) => s.tap(sel), shot: (name) => s.shot(name), state: () => s.state(), report: () => s.report(),
    drive: (actions, sec, shot) => { const odd = actions.filter((a) => !ACTIONS.includes(a)); if (odd.length || !(sec >= 0.05)) throw new Error(`drive takes actions (${ACTIONS.join(', ')}) and at least 0.05 seconds`); return s.drive(actions, sec, shot); },
    auto: (a) => { if (!/^(\d*\.?\d+|finish|jan|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/.test(a.until) || Number(a.until) === 0) throw new Error('auto takes seconds, a month such as may, or finish'); return s.auto(a); },
    listen: (sec, skill) => { if (!(sec >= 2)) throw new Error('listen takes 2 seconds or more'); return s.listen(sec, skill); },
  };
  let queue = Promise.resolve(), idle;
  const quit = async () => { await s.close(); rmSync(sock, { force: true }); process.exit(0); };
  const server = http.createServer((req, res) => {
    clearTimeout(idle); idle = setTimeout(quit, 30 * 60 * 1000); // forgotten games close themselves
    let body = ''; req.on('data', (d) => { body += d; }); req.on('end', () => {
      queue = queue.then(async () => {
        if (res.destroyed) return; // the caller gave up while waiting
        const [cmd, args] = JSON.parse(body);
        if (cmd === 'stop') { await s.close(); rmSync(sock, { force: true }); return res.end('{"stopped":true}', () => process.exit(0)); }
        s.cancelled = false; res.on('close', () => { if (!res.writableFinished) s.cancelled = true; });
        try { res.end(JSON.stringify(await run[cmd](...args))); } catch (e) { res.statusCode = 500; res.end(e.message.split('\nCall log')[0].replace(/^locator\.(click|tap): Timeout.*/, 'no such button on the screen')); }
      });
    });
  });
  idle = setTimeout(quit, 30 * 60 * 1000); server.listen(sock); process.on('SIGTERM', quit);
}
