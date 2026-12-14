// One quest per seed, always with a true clue, plus the Listening Pass:
// shout (E) and the echo answers with a true bearing to the quest — the
// mountain itself is the compass, at the cost of a turn and your stealth.
import { TARGET, regionAt, regionName } from "./world.js";

const QUESTS = [
  {
    kind: "relic", glyph: "$",
    title: "QUEST: Recover the Sun Relic",
    goal: "Take the Sun Relic ($) on the summit, then carry it home to the gate (>).",
    clue: "True clue: the relic glints in Region 9, past chasm, dark and storm. Rope, lantern, cloak — in that order.",
    done: "The Sun Relic is in your pack. Now get home alive.",
  },
  {
    kind: "curse", glyph: "+",
    title: "QUEST: Break the Pass Curse",
    goal: "Reach the curse shrine (+) on the summit and break it, then return to the gate (>).",
    clue: "True clue: the shrine stands in Region 9. The curse hates lantern-light, rope-knots and a warm cloak.",
    done: "The curse snaps like thin ice. The pass notices. Get home.",
  },
  {
    kind: "beast", glyph: "B",
    title: "QUEST: Drive Out the Summit Beast",
    goal: "Face the beast (B) in Region 9 and drive it from the pass, then return to the gate (>).",
    clue: "True clue: the beast dens in Region 9 and fears bright lantern-light most of all.",
    done: "The beast flees over the ridge. The summit is quiet. Get home.",
  },
];

export function questForSeed(seed) {
  return QUESTS[Math.abs(seed) % QUESTS.length];
}

const DIRS = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
export function echoBearing(from, questDone) {
  const to = questDone ? { x: 2, y: 23 } : TARGET;
  const dx = to.x - from.x, dy = to.y - from.y;
  const dist = Math.abs(dx) + Math.abs(dy);
  if (dist === 0) return "Echo: you are standing on it.";
  const dir = DIRS[Math.round(Math.atan2(dy, dx) / (Math.PI / 4) + 8) % 8];
  const height = dy < -2 ? ", higher" : dy > 2 ? ", lower" : ", level";
  const where = questDone ? "the home gate" : `Region ${regionAt(to.x, to.y)} ${regionName(regionAt(to.x, to.y))}`;
  return `Echo: ${dist} paces ${dir}${height} — toward ${where}.`;
}
