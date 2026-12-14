// Boot: read seed/shot from the URL, wire keyboard turns to state, and run
// the snow animation. Screenshot mode freezes time so renders are identical.
import { newRun, move, choose, shout } from "./state.js";
import { drawAll, drawMap } from "./render.js";
import { bindKeys } from "./input.js";
import { stageShot } from "./shots.js";

const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed")) || 20261214;
const shot = params.get("shot");
let state = newRun(seed);
if (shot) stageShot(state, shot);

function refresh() { drawAll(state, shot ? 4000 : performance.now()); }
refresh();

if (!shot) {
  const loop = (t) => { drawMap(state, t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

bindKeys({
  move: (dx, dy) => { move(state, dx, dy); refresh(); },
  choose: (i) => { choose(state, i); refresh(); },
  shout: () => { shout(state); refresh(); },
  newSeed: () => { seed += 1; state = newRun(seed); refresh(); },
  retry: () => { if (state.over) { state = newRun(seed); refresh(); } },
});

// Exposed for headless playtests: the same state the player sees.
window.__mountain = { get state() { return state; }, move, choose, shout, newRun };
