---
name: play-game
description: Play Karting City (Hamburg 2026) the way a player would, with keyboard or phone touch, and report whether it works and feels right. Use after changing the game, before sharing a build, or when asked to play, test or verify the game.
argument-hint: "[what to check, e.g. 'the May jump on a phone'; empty = full check]"
context: fork
agent: general-purpose
---
# Play the game and judge it

Check: $ARGUMENTS

If nothing is named above, do the full check. You are the tester, not the author: play, look at the pictures yourself, and report. Do not edit the game.

`play.mjs` opens the game's `index.html` in a headless browser and presses real keys or touches the real on-screen buttons. Between commands the game's time stands still, so you can look, think, and then act.

```sh
P=.claude/skills/play-game/play.mjs
node $P start                      # keyboard, 1280x720. --phone for touch, --phone --portrait for upright
node $P key Enter                  # leave the title screen (on a phone: tap "#start")
node $P auto 20                    # it drives for 20 s of game time
node $P shot                       # prints the path of a picture: open it with Read
node $P drive gas,left,drift 1.2   # you drive: gas brake left right drift item, or none
node $P state                      # month, place, speed, position on the road, item, problems
node $P report                     # events per month, leaps, rescues, results; also saved as report.json
node $P stop
```

- `auto` takes seconds, a month id (`jan` … `dec`) to drive up to, or `finish`. A whole race takes about a minute. `--shots` saves pictures at each month, leap, trick, item, hit and at the finish. `--skill novice` steers late and never drifts, like a first-time player.
- `start --hash "month=may&at=300&go=1"` begins at a point on the course. Other options: `driver`, `level=easy|normal|hard`, `seed`, `cruise=1`, `q=0|1|2` (picture quality; use `q=0` while driving, `q=2` to judge the look).
- `listen 10` plays 10 real seconds and measures the sound per second. You cannot hear it: say what was measured, never that it sounds good.
- `--session <name>` runs games side by side. Two or three at once is the limit without a GPU. `--root <dir>` plays another copy of the game.
- Needs Node 20+ and Playwright with Chromium. If `start` says it cannot find `playwright`, install it outside the repository and set `NODE_PATH`.

## Full check

Use one session each for keyboard, phone and sound.

1. **Keyboard race.** Look at the title. Start with Enter, then `auto finish --shots`, then `report`. Look at every month's picture and every leap.
2. **By hand.** Drive at least two stretches yourself with short `drive` and `shot` steps: one bend with a drift, one jump with a trick (`drift` in the air). Use an item. Drive into a wall, and stop on the road and reverse. The kart must react to what you pressed, and always be able to go on.
3. **Phone race.** `start --phone`, then the same with taps. Also look at `--portrait`. Buttons must be reachable, big enough, and not cover the kart or the text.
4. **First-time player.** `auto finish --skill novice` on `level=easy`. It must finish without being stuck.
5. **Menus.** Pause (`key Escape`, `tap "#btn-pause"`), wait with `drive none 2` and confirm the clock did not move, then resume. Restart from pause and from the results. Tap Space once in a race started by a click: it must not press a button again (`racesStarted` in the report).
6. **Sound.** After starting by click or tap, `listen` in a calm month, an exciting one and a menu. Silence, clipping or a level that never changes is a finding.

## What counts as wrong

- **Broken:** anything in `problems`, a race that does not finish, `racesStarted` higher than you started, a kart stuck, falling, or rescued (`rescues`) without having made a mistake, controls that do nothing.
- **Looks wrong:** the kart or road hidden, objects floating or cutting through each other, unreadable or overlapping text, black or missing surfaces, a scene that does not say which event of 2026 it is.
- **Feels wrong:** compare months in `report`. The user asked for a mix: calm months with room to look around, exciting ones with huge stunts (leaps of 2 s or more), items that matter, a close race that a good driver can win and a novice is not lapped in.
- **Against the brief:** months out of order (January to December), a landmark missing (Alster, Rathaus Christmas market, Miniatur Wunderland, Reeperbahn), no winter or Christmas mood.

Before you report a fault, make it happen a second time with the same `--hash` options and `seed`. The tool's own driver makes mistakes too: a wall hit by `auto` is only a finding if the road or the controls caused it.

Not measured here: real frame rate, and how it feels on a real phone. Without a GPU the browser is slow, so say these are untested.

## Report

Open with the verdict in one sentence: ready to share, or not, and why. Then findings, worst first. Each has what happened, where (month and metres), how to repeat it (exact commands), and the picture's path. Then what you played and what you did not check. Give numbers from `report` only where they support a finding. Finish with `stop` for every session you started.
