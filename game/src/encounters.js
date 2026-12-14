// Ordinary encounters are the heart of the game: every creature on the trail
// stops you with four live choices whose costs land on different resources —
// HP, rations, turns+position, or the gear you happen to carry. No choice is
// free, none is strictly best, and slipping past leaves the creature waiting
// for your return journey.
export const CREATURES = [
  { id: "crow", glyph: "c", name: "Trail Crow", x: 24, y: 22, region: 2,
    intro: "A bold crow hops on the trail, eyeing your ration pouch." },
  { id: "goat", glyph: "g", name: "Ledge Goat", x: 39, y: 20, region: 3,
    intro: "A ledge goat plants itself on the narrow trail, horns down." },
  { id: "wolf", glyph: "w", name: "Pass Wolf", x: 19, y: 13, region: 5,
    intro: "A lean pass wolf blocks the trail, ribs showing, teeth bared." },
  { id: "marmot", glyph: "m", name: "Sentry Marmot", x: 20, y: 3, region: 8,
    intro: "A sentry marmot whistles from the storm ridge — everything heard that." },
];

const CHOICES = {
  crow: [
    { label: "Swat it with your staff", cost: "-1 HP, scratched hands", gain: "path clear, keep rations", effect: "fight1" },
    { label: "Toss it a ration", cost: "-1 ration", gain: "safe, and it follows you: +1 echo free", effect: "feedEcho" },
    { label: "Guard the pouch, edge past", cost: "+3 turns (hunger ticks)", gain: "no loss — crow stays for your return", effect: "slipTurns" },
    { label: "Flash your lantern at it", cost: "needs LANTERN", gain: "free scare; without it, it steals 1 ration", effect: "gearLantern" },
  ],
  goat: [
    { label: "Shoulder past the horns", cost: "-3 HP", gain: "path clear, +1 ration (goat meat)", effect: "fight3" },
    { label: "Feed it from your pack", cost: "-1 ration", gain: "it ambles off, path clear", effect: "feed" },
    { label: "Climb the scree around it", cost: "-1 HP, +2 turns, land beyond it", gain: "rations kept — goat stays put", effect: "slipHp" },
    { label: "Wave your cloak like a banner", cost: "needs CLOAK", gain: "free scare; without it, -2 HP headbutt", effect: "gearCloak" },
  ],
  wolf: [
    { label: "Fight it off with your staff", cost: "-4 HP", gain: "path clear, +2 rations (wolf meat)", effect: "fight4" },
    { label: "Throw it your rations", cost: "-2 rations", gain: "it eats, you pass unhurt", effect: "feed2" },
    { label: "Slip past through the scree", cost: "-1 HP, +3 turns, land beyond it", gain: "rations kept — wolf waits for your return", effect: "slipHpTurns" },
    { label: "Swing your rope in wide loops", cost: "needs ROPE", gain: "free scare; without it, -3 HP bite", effect: "gearRope" },
  ],
  marmot: [
    { label: "Rush it before it whistles", cost: "-2 HP, twisted ankle", gain: "path clear, storm stays calm", effect: "fight2" },
    { label: "Bribe it with a ration", cost: "-1 ration", gain: "it naps; +1 HP from the rest stop", effect: "feedRest" },
    { label: "Wait out its watch in the rocks", cost: "+4 turns (hunger ticks)", gain: "no loss — marmot stays for your return", effect: "slipTurns4" },
    { label: "Hide inside your cloak", cost: "needs CLOAK", gain: "free pass; without it, storm costs -2 HP", effect: "gearCloakStorm" },
  ],
  beast: [
    { label: "Fight the beast head-on", cost: "-5 HP", gain: "driven out for good", effect: "beastFight" },
    { label: "Offer your whole pack", cost: "-3 rations", gain: "it gorges and lumbers away", effect: "beastFeed" },
    { label: "Blind it with lantern-light", cost: "needs LANTERN", gain: "free — the clue was true", effect: "beastLantern" },
    { label: "Back away down the trail", cost: "+2 turns, quest unfinished", gain: "live to try another way", effect: "beastFlee" },
  ],
};

export function choicesFor(creatureId) {
  return CHOICES[creatureId];
}

// Apply one choice. Returns a log line; mutates state through its helpers.
export function resolveChoice(state, creature, choice, helpers) {
  const { hurt, feed, slipPast, clearCreature, spendTurns } = helpers;
  const has = (gear) => state.gear[gear];
  switch (choice.effect) {
    case "fight1": hurt(1); clearCreature(creature); return "You swat the crow off. It keeps its dignity, you keep your food.";
    case "fight2": hurt(2); clearCreature(creature); return "You rush the marmot. No whistle — just a twisted ankle.";
    case "fight3": hurt(3); state.rations += 1; clearCreature(creature); return "Horns, dust, victory. Goat meat for the pack (+1 ration).";
    case "fight4": hurt(4); state.rations += 2; clearCreature(creature); return "A hard fight. The wolf will not trouble the pass again (+2 rations).";
    case "feed": feed(1); clearCreature(creature); return "It eats from your hand and ambles off the trail.";
    case "feed2": feed(2); clearCreature(creature); return "The wolf falls on the food. You walk past, unhurried and unhurt.";
    case "feedEcho": feed(1); state.echoCredit += 1; clearCreature(creature); return "The crow eats, then follows you — it will answer one shout for free.";
    case "feedRest": feed(1); state.hp = Math.min(state.maxHp, state.hp + 1); clearCreature(creature); return "A quiet bribe, a short rest (+1 HP), a sleeping marmot.";
    case "slipTurns": spendTurns(3); slipPast(creature); return "You edge past, pouch guarded. It watches you go — and will wait.";
    case "slipTurns4": spendTurns(4); slipPast(creature); return "You wait out its watch in the rocks. It stays on duty behind you.";
    case "slipHp": hurt(1); spendTurns(2); slipPast(creature); return "Scree bites your hands, but you land beyond it. It stays put.";
    case "slipHpTurns": hurt(1); spendTurns(3); slipPast(creature); return "You slip through the scree, bleeding a little. The wolf will remember you.";
    case "gearLantern":
      if (has("lantern")) { clearCreature(creature); return "Lantern-light flares. The crow flees, gear earning its keep."; }
      feed(1); return "No lantern to flash — the crow snatches a ration and is gone.";
    case "gearCloak":
      if (has("cloak")) { clearCreature(creature); return "Your cloak billows like a banner. The goat bolts."; }
      hurt(2); return "No cloak to wave. The headbutt teaches you why gear matters.";
    case "gearCloakStorm":
      if (has("cloak")) { slipPast(creature); return "Cloaked, you are just another rock. The marmot never whistles."; }
      hurt(2); slipPast(creature); return "No cloak: the storm finds you while you creep past (-2 HP).";
    case "gearRope":
      if (has("rope")) { clearCreature(creature); return "Rope loops whistle overhead. The wolf decides you are not food."; }
      hurt(3); return "No rope to swing. The bite is the tuition.";
    case "beastFight": hurt(5); return "staffAgainstBeast";
    case "beastFeed": feed(3); return "packAgainstBeast";
    case "beastLantern":
      if (has("lantern")) return "lanternAgainstBeast";
      hurt(3); return "noLanternAgainstBeast";
    case "beastFlee": spendTurns(2); return "fleeBeast";
    default: return "Nothing happens.";
  }
}
