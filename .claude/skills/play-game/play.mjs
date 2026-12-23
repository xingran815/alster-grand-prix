#!/usr/bin/env node
// Command line for playing the game. `start` leaves a browser running; the other commands talk to it.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const HELP = `node play.mjs <command>
  start [--phone [--portrait]] [--hash "month=may&at=300"] [--root dir]   open the game, stop at the title screen
  key <code>                 press a key once, e.g. Enter, Escape, KeyC
  tap <css selector>         click or tap a button, e.g. "#btn-pause"
  drive <actions> <seconds>  hold actions, e.g. "gas,left,drift" 1.5   (gas brake left right drift item, or none)
  auto <seconds|month|finish> [--skill good|novice] [--shots]           play by itself with real input
  listen <seconds> [--skill good|novice]                                same, in real time, and measure the sound
  shot [name]                save a picture and print its path
  state | report | stop
Every command takes --session <name> to run several games side by side.`;
const { values: o, positionals: [cmd, ...args] } = parseArgs({
  allowPositionals: true,
  options: { session: { type: 'string', default: 'main' }, phone: { type: 'boolean' }, portrait: { type: 'boolean' }, shots: { type: 'boolean' }, hash: { type: 'string' }, root: { type: 'string' }, skill: { type: 'string', default: 'good' }, help: { type: 'boolean' } },
});
const fail = (text) => { console.error(text); process.exit(1); };
if (!/^[\w-]{1,30}$/.test(o.session)) fail('--session takes letters, digits, - and _');
if (!['good', 'novice'].includes(o.skill)) fail('--skill is good or novice');
const home = join(tmpdir(), `karting-play-${process.getuid?.() ?? 'user'}`), out = join(home, o.session), sock = join(home, `${o.session}.sock`);

const ask = (cmd, args = []) => new Promise((done, bad) => {
  const req = http.request({ socketPath: sock, method: 'POST' }, (res) => {
    let body = ''; res.on('data', (d) => { body += d; }); res.on('end', () => (res.statusCode === 200 ? done(JSON.parse(body)) : bad(new Error(body))));
  });
  req.on('error', bad); req.end(JSON.stringify([cmd, args]));
});
const running = () => ask('state').then(() => true, () => false);

if (cmd === 'serve') await serve(); // internal: the process that `start` leaves behind
else if (!cmd || o.help) console.log(HELP);
else if (cmd === 'start') await start();
else {
  const call = {
    key: () => args, tap: () => args, shot: () => args, state: () => [], report: () => [], stop: () => [],
    drive: () => [args[0] === 'none' ? [] : (args[0] || '').split(','), Number(args[1])],
    auto: () => [{ until: args[0], skill: o.skill, shots: o.shots }], listen: () => [Number(args[0]), o.skill],
  }[cmd];
  if (!call) fail(HELP);
  await ask(cmd, call()).then((r) => console.log(JSON.stringify(r, null, 1)), (e) => fail(/ENOENT|ECONNREFUSED/.test(e.code) ? 'No game is running. Use: start' : e.message));
}

async function start() {
  if (await running()) await ask('stop');
  rmSync(out, { recursive: true, force: true }); rmSync(sock, { force: true });
  mkdirSync(home, { recursive: true, mode: 0o700 }); mkdirSync(out);
  const root = resolve(o.root || fileURLToPath(new URL('../../..', import.meta.url)));
  if (!existsSync(join(root, 'index.html'))) fail(`There is no index.html in ${root}`);
  const log = openSync(join(out, 'session.log'), 'a');
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'serve', JSON.stringify({ root, out, phone: o.phone, portrait: o.portrait, hash: o.hash }), '--session', o.session], { detached: true, stdio: ['ignore', log, log] });
  let dead = false; child.on('exit', () => { dead = true; }); child.unref();
  while (!dead && !(await running())) await new Promise((r) => setTimeout(r, 300));
  if (dead) fail(`The game did not open:\n${readFileSync(join(out, 'session.log'), 'utf8')}`);
  console.log(JSON.stringify({ pictures: out, ...(await ask('state')) }, null, 1));
}
async function serve() {
  const { Session, ACTIONS } = await import('./session.mjs'), s = new Session(JSON.parse(args[0]));
  await s.open().catch((e) => { console.error(e.message); process.exit(1); });
  const run = {
    key: (code) => s.key(code), tap: (sel) => s.tap(sel), shot: (name) => s.shot(name), state: () => s.state(), report: () => s.report(),
    drive: (actions, sec) => { const odd = actions.filter((a) => !ACTIONS.includes(a)); if (odd.length || !(sec > 0)) throw new Error(`drive takes ${ACTIONS.join(', ')} and seconds`); return s.drive(actions, sec); },
    auto: (a) => { if (!a.until) throw new Error('auto takes seconds, a month such as may, or finish'); return s.auto(a); },
    listen: (sec, skill) => { if (!(sec > 0)) throw new Error('listen takes seconds'); return s.listen(sec, skill); },
    stop: () => ({ stopped: true }),
  };
  let queue = Promise.resolve(), idle;
  const quit = async () => { await s.close(); rmSync(sock, { force: true }); process.exit(0); };
  const server = http.createServer((req, res) => {
    clearTimeout(idle); idle = setTimeout(quit, 30 * 60 * 1000); // forgotten games close themselves
    let body = ''; req.on('data', (d) => { body += d; }); req.on('end', () => {
      queue = queue.then(async () => {
        const [cmd, args] = JSON.parse(body);
        try { res.end(JSON.stringify(await run[cmd](...args))); } catch (e) { res.statusCode = 500; res.end(e.message); }
        if (cmd === 'stop') await quit();
      });
    });
  });
  server.listen(sock); process.on('SIGTERM', quit);
}
