// Deterministic screenshot states (?shot=cover|gear|return|end&seed=N):
// real game states reached by staging the same run the player would play,
// so each screenshot shows a required system instead of a title screen.
import { triggerRockslide } from "./world.js";
import { echoBearing } from "./quests.js";

export function stageShot(state, shot) {
  if (shot === "cover") {
    // Mid-pass, rope in hand, a wolf demanding a tactical choice.
    state.x = 21; state.y = 13;
    state.hp = 10; state.rations = 4; state.turns = 41;
    state.gear.rope = true;
    state.visited = new Set([1, 2, 3, 6, 5]);
    state.encounter = state.creatures.find((c) => c.id === "wolf");
    state.echo = echoBearing(state, false);
    state.log = [
      "You take the ROPE. Gear opens the pass.",
      "A lean pass wolf blocks the trail, ribs showing, teeth bared.",
    ];
  } else if (shot === "gear") {
    // At the dark hollow's mouth without the lantern: gating made visible.
    state.x = 5; state.y = 10;
    state.hp = 9; state.rations = 3; state.turns = 63;
    state.gear.rope = true;
    state.visited = new Set([1, 2, 3, 6, 5, 4]);
    state.banner = "DARK HOLLOW: no LANTERN, no way through. The lantern cache (&) waits in Region 4, below.";
    state.echo = echoBearing(state, false);
    state.log = [
      "You crossed the chasm on your rope.",
      "Darkness with teeth. You need lantern-light to enter.",
    ];
  } else if (shot === "return") {
    // Quest done; the rockslide has buried the old trail home.
    state.x = 36; state.y = 13;
    state.hp = 7; state.rations = 2; state.turns = 118;
    state.gear = { rope: true, lantern: true, cloak: true };
    state.questDone = true;
    triggerRockslide(state.world);
    state.visited = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    state.creatures.forEach((c) => { if (c.id !== "wolf") c.alive = false; });
    state.banner = "THE PASS HAS CHANGED: a rockslide buries the Region 6 trail. " +
      "The pine-ledge DETOUR (south) is your only way home.";
    state.echo = echoBearing(state, true);
    state.log = [
      state.quest.done,
      "Boulders bury the old trail. The detour ledge runs south.",
    ];
  } else if (shot === "end") {
    // Death ends the run, with the outcome and the run's story shown.
    state.x = 29; state.y = 3;
    state.hp = 0; state.rations = 1; state.turns = 121;
    state.gear = { rope: true, lantern: true, cloak: false };
    state.questDone = true;
    triggerRockslide(state.world);
    state.visited = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    state.encountersResolved = 4;
    state.over = "death";
    state.deathCause = "the storm ridge, uncloaked";
    state.echo = echoBearing(state, true);
    state.log = ["The storm ridge tears at you without a cloak (-1 HP)."];
  }
  return state;
}
