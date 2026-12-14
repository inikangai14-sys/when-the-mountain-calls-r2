// Run state and turn rules: movement, gear gating, hunger, the echo shout,
// the changed pass on the way back, and how a run ends (death or home).
import { buildWorld, tileAt, triggerRockslide, BLOCKED, START, GEAR_SPOTS, regionAt } from "./world.js";
import { questForSeed, echoBearing } from "./quests.js";
import { CREATURES, choicesFor, resolveChoice } from "./encounters.js";

export function newRun(seed) {
  const quest = questForSeed(seed);
  return {
    seed, quest, world: buildWorld(seed),
    x: START.x, y: START.y, hp: 12, maxHp: 12, rations: 5, turns: 0,
    gear: { rope: false, lantern: false, cloak: false },
    creatures: CREATURES.map((c) => ({ ...c, alive: true })),
    encounter: null, questDone: false, over: null, // "death" | "win"
    visited: new Set([1]), encountersResolved: 0, echoCredit: 0,
    echo: "Echo: shout with E and the mountain answers a true bearing.",
    log: ["You step onto the pass. The mountain is listening."],
    banner: null, stormSteps: 0, deathCause: "",
  };
}

function say(state, line) {
  state.log.push(line);
  if (state.log.length > 4) state.log.shift();
}
function hurt(state, n, cause) {
  state.hp -= n;
  if (state.hp <= 0 && !state.over) {
    state.hp = 0; state.over = "death";
    state.deathCause = cause || "the pass";
  }
}
function spendTurns(state, n) {
  for (let i = 0; i < n; i++) tick(state);
}
function tick(state) {
  state.turns += 1;
  if (state.turns % 16 === 0 && !state.over) {
    if (state.rations > 0) { state.rations -= 1; say(state, "You eat a ration on the trail (-1)."); }
    else { hurt(state, 1, "hunger on the high trail"); say(state, "No rations left. Hunger bites (-1 HP)."); }
  }
}

export function shout(state) {
  if (state.over || state.encounter) return;
  if (state.echoCredit > 0) state.echoCredit -= 1;
  else spendTurns(state, 1);
  state.echo = echoBearing(state, state.questDone);
  say(state, "You shout. The echo comes back true.");
}

function finishQuest(state, line) {
  state.questDone = true;
  triggerRockslide(state.world);
  state.banner = "THE PASS HAS CHANGED: a rockslide buries the Region 6 trail. " +
    "The pine-ledge DETOUR (south) is your only way home.";
  say(state, line);
  say(state, "Somewhere below, rock grinds on rock. The way back is not the way up.");
}

export function move(state, dx, dy) {
  if (state.over || state.encounter) return;
  const nx = state.x + dx, ny = state.y + dy;
  const tile = tileAt(state.world, nx, ny);
  if (!tile) return;
  const creature = state.creatures.find((c) => c.alive && c.x === nx && c.y === ny);
  if (creature) {
    state.encounter = creature;
    say(state, creature.intro);
    return;
  }
  if (tile.kind === "target" && state.quest.kind === "beast" && !state.questDone) {
    state.encounter = { id: "beast", glyph: "B", name: "Summit Beast", x: nx, y: ny,
      intro: "The summit beast rises, breathing slow clouds. The clue said it fears lantern-light." };
    return;
  }
  if (BLOCKED.has(tile.kind)) {
    say(state, tile.kind === "boulder"
      ? "Boulders bury the old trail. The detour ledge runs south."
      : "That way is impassable. The trail is the honest route.");
    return;
  }
  if (tile.kind === "chasm" && !state.gear.rope) {
    state.banner = "CHASM: no ROPE, no crossing. The rope cache (&) waits in Region 6, east of here.";
    say(state, "The chasm drops away. Without a rope, the far side is a rumour.");
    return;
  }
  if (tile.kind === "dark" && !state.gear.lantern) {
    state.banner = "DARK HOLLOW: no LANTERN, no way through. The lantern cache (&) waits in Region 4, below.";
    say(state, "Darkness with teeth. You need lantern-light to enter.");
    return;
  }
  state.banner = null;
  state.x = nx; state.y = ny;
  spendTurns(state, 1);
  state.visited.add(regionAt(nx, ny));
  if (tile.kind === "storm" && !state.gear.cloak) {
    // Every uncloaked storm step bites: the four trail tiles of the
    // ridge cost 4 HP to force, so the cloak cache is the honest route.
    state.stormSteps += 1;
    state.banner = "STORM RIDGE: no CLOAK, every step costs -1 HP. " +
      "The cloak cache (&) waits in Region 7, west of here.";
    hurt(state, 1, "the storm ridge, uncloaked");
    say(state, "The storm ridge tears at you without a cloak (-1 HP).");
  }
  if (tile.kind === "gear") {
    for (const [name, spot] of Object.entries(GEAR_SPOTS))
      if (spot.x === nx && spot.y === ny && !state.gear[name]) {
        state.gear[name] = true;
        say(state, `You take the ${name.toUpperCase()}. Gear opens the pass.`);
      }
  }
  if (tile.kind === "clue") say(state, state.quest.clue);
  if (tile.kind === "target" && !state.questDone && state.quest.kind !== "beast")
    finishQuest(state, state.quest.done);
  if (tile.kind === "gate" && state.questDone && !state.over) state.over = "win";
  else if (tile.kind === "gate" && !state.questDone && state.turns > 1)
    say(state, "The home gate. Not yet — the quest comes first.");
}

export function choose(state, index) {
  const creature = state.encounter;
  if (!creature || state.over) return;
  const choice = choicesFor(creature.id)[index];
  if (!choice) return;
  const helpers = {
    hurt: (n) => hurt(state, n, creature.name),
    feed: (n) => { state.rations = Math.max(0, state.rations - n); },
    spendTurns: (n) => spendTurns(state, n),
    clearCreature: (c) => { c.alive = false; },
    slipPast: (c) => {
      const dx = Math.sign(c.x - state.x), dy = Math.sign(c.y - state.y);
      const beyond = tileAt(state.world, c.x + dx, c.y + dy);
      if (beyond && !BLOCKED.has(beyond.kind)) { state.x = c.x + dx; state.y = c.y + dy; }
      else { state.x = c.x; state.y = c.y; }
      state.visited.add(regionAt(state.x, state.y));
    },
  };
  const result = resolveChoice(state, creature, choice, helpers);
  state.encounter = null;
  state.encountersResolved += 1;
  spendTurns(state, 1);
  if (creature.id === "beast") {
    if (result === "fleeBeast") say(state, "You back away. The beast keeps the summit — for now.");
    else if (result === "noLanternAgainstBeast") {
      say(state, "No lantern! The beast lunges in the gloom (-3 HP).");
      state.x -= 1;
    } else {
      const lines = {
        staffAgainstBeast: "Bloodied, you drive it over the ridge.",
        packAgainstBeast: "It gorges on your pack and lumbers away.",
        lanternAgainstBeast: "Lantern-light in its eyes — it flees, as the clue promised.",
      };
      state.x = creature.x; state.y = creature.y;
      if (!state.over) finishQuest(state, lines[result] + " " + state.quest.done);
    }
    return;
  }
  say(state, result);
}
