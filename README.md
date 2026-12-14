# When the Mountain Calls — ASCII Roguelike

![make.fun bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)
![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/inikangai14-sys/when-the-mountain-calls-r2/rank.svg)
![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/inikangai14-sys/when-the-mountain-calls-r2/reward.svg)

An original desktop-browser ASCII roguelike built for the
[make.fun bounty](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kit).
One adventurer (`@`) crosses a seeded mountain pass of **nine connected regions**,
one keyboard turn at a time. Each seed sets exactly one quest — recover a relic,
break a curse, or drive out a beast — with a true clue, gear that gates the
danger, and a pass that changes on the way back. Death ends the run and the
outcome is shown.

![Cover: gameplay, quest panel and a wolf encounter with four priced choices](screenshots/1-cover-encounter.jpg)
![Gear gating: the dark hollow refuses entry without a lantern](screenshots/2-gear-gate.jpg)
![The changed pass: rockslide and pine-ledge detour](screenshots/3-changed-pass.jpg)
![Death outcome with the run summary](screenshots/4-death-outcome.jpg)

## How to play

- **WASD / arrow keys** — move one turn. **1–4** — answer an encounter.
  **E** — shout; the Listening Pass echoes back a true bearing to your quest.
  **R** — new seed. **Enter** — retry after an ending.
- Ordinary creatures (crow, goat, wolf, marmot) stop you on the trail with
  **four choices priced in different resources**: fight (HP), feed (rations),
  slip past (turns + position — it waits for your return), or use the gear
  you carry (free, if you found the right piece).
- Gear found in the pass gates the danger: **rope** crosses the chasm
  (Region 5), **lantern** lights the dark hollow (Region 7), **cloak** tames
  the storm ridge (Region 8) — without it, every storm step on the summit
  trail costs 1 HP and the ridge warns you by banner.
- Finish the quest on the summit, then get home: a rockslide buries the old
  trail and the pine-ledge detour is the only way back. Reach the gate (`>`)
  to win; at HP 0 the mountain keeps you.

## Run it

Static files, no build step, no network requests. Serve `game/` with any
static server, or `node serve.ts` and open http://localhost:8137/.
Add `?seed=N` for a specific pass; `?shot=cover|gear|return|end` renders the
deterministic screenshot states in `shots.json`.

## Structure

- `game/src/rng.js` — seeded RNG and elevation noise
- `game/src/world.js` — nine regions, trail, gear gates, rockslide
- `game/src/quests.js` — one quest per seed, true clue, echo bearing
- `game/src/encounters.js` — creature choice tables and their costs
- `game/src/state.js` — turn rules: movement, gating, hunger, endings
- `game/src/render.js` — ASCII map with elevation shading, panel, prompt
- `game/src/input.js`, `game/src/shots.js`, `game/src/main.js` — keys, screenshot states, boot
- `main.ts` — writes `dossier.json` with the kit library in `vendor/`

## Credits

All ASCII art is original and drawn in code; no external assets are used.
Snow falls, the summit beast breathes, and the mountain answers when called.
MIT licensed.
