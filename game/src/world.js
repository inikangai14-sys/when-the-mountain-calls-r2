// The pass itself: nine connected regions (3x3) carved by one winding trail.
// Gear gates sit ON that trail: a chasm (rope), a dark hollow (lantern) and a
// storm ridge (cloak). After the quest, a rockslide buries the trail in
// region 6 and the pine-ledge detour becomes the only way home.
import { makeRng, makeNoise } from "./rng.js";

export const W = 48, H = 27;
export const REGION_NAMES = [
  "7 LANTERN HOLLOW", "8 STORM RIDGE", "9 THE SUMMIT",
  "4 WIND STAIR", "5 CHASM FIELD", "6 GOAT LEDGES",
  "1 PINEFOOT", "2 RIVER BEND", "3 EMBER SLOPES",
];
export function regionAt(x, y) {
  const col = Math.min(2, Math.floor(x / 16));
  const row = Math.min(2, Math.floor(y / 9)); // 0 = summit row
  return (2 - row) * 3 + col + 1;
}
export function regionName(n) {
  return REGION_NAMES.find((s) => s.startsWith(n + " ")).slice(2);
}

const TRAIL = [
  [2, 23], [9, 22], [16, 21], [24, 22], [31, 21], [39, 20], [43, 17],
  [43, 13], [38, 12], [31, 13], [24, 13], [17, 13], [10, 12], [6, 10],
  [5, 6], [7, 4], [13, 3], [20, 3], [27, 3], [34, 3], [40, 3], [44, 3],
];
const DETOUR = [[43, 17], [43, 18], [38, 18], [34, 17], [34, 15], [34, 13]];

export const START = { x: 2, y: 23 };
export const TARGET = { x: 44, y: 3 };
export const GEAR_SPOTS = {
  rope: { x: 38, y: 11, glyph: "&", label: "ROPE" },
  lantern: { x: 8, y: 10, glyph: "&", label: "LANTERN" },
  cloak: { x: 11, y: 2, glyph: "&", label: "CLOAK" },
};
export const CLUE_STONE = { x: 9, y: 21 };

function carve(tiles, points, kind) {
  for (let i = 0; i < points.length - 1; i++) {
    let [x, y] = points[i];
    const [tx, ty] = points[i + 1];
    while (x !== tx || y !== ty) {
      tiles[y * W + x].kind = kind;
      if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y);
    }
    tiles[ty * W + tx].kind = kind;
  }
}

export function buildWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const noise = makeNoise(rng, W, H, 6);
  const fine = makeNoise(rng, W, H, 3);
  const tiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const elev = (H - 1 - y) / (H - 1) * 0.72 + noise(x, y) * 0.34 + fine(x, y) * 0.1 - 0.08;
    let kind = "floor";
    if (elev > 0.86 && fine(x, y) > 0.55) kind = "peak";
    else if (elev < 0.42 && fine(x, y) > 0.62) kind = "pine";
    tiles.push({ x, y, elev, kind, region: regionAt(x, y) });
  }
  // A river down region 2/3; the trail bridges it.
  for (let y = 15; y < H; y++) {
    const x = 30 + Math.round(Math.sin(y * 0.8) * 1.4);
    if (tiles[y * W + x].kind === "floor") tiles[y * W + x].kind = "river";
  }
  // Ridge walls close the shortcuts: the only way north is the trail, so the
  // gear gates on it cannot simply be walked around.
  for (let x = 0; x <= 31; x++) tiles[18 * W + x].kind = "peak";
  for (let x = 16; x < W; x++) tiles[9 * W + x].kind = "peak";
  carve(tiles, DETOUR, "detour");
  carve(tiles, TRAIL, "trail");
  const set = (x, y, kind) => { tiles[y * W + x].kind = kind; };
  // Gear gates, each labelled on the map and each with its gear before it.
  for (let y = 9; y <= 17; y++) set(24, y, "chasm");           // needs rope
  for (let y = 0; y <= 7; y++) for (let x = 0; x <= 15; x++)  // needs lantern
    if (tiles[y * W + x].kind !== "peak") set(x, y, "dark");
  for (let y = 0; y <= 8; y++) for (let x = 28; x <= 31; x++) // storm: cloak
    // The trail itself (y=3, x=28-31) is storm too, so the summit road
    // cannot slip past the gate on carved trail tiles.
    if (tiles[y * W + x].kind === "floor" || tiles[y * W + x].kind === "trail")
      set(x, y, "storm");
  set(START.x, START.y, "gate");
  set(TARGET.x, TARGET.y, "target");
  set(CLUE_STONE.x, CLUE_STONE.y, "clue");
  for (const g of Object.values(GEAR_SPOTS)) set(g.x, g.y, "gear");
  // Keep every named spot reachable: clear a small apron around each.
  for (const p of [START, TARGET, CLUE_STONE, ...Object.values(GEAR_SPOTS)])
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const t = tiles[(p.y + dy) * W + p.x + dx];
      if (t && (t.kind === "peak" || t.kind === "pine")) t.kind = "floor";
    }
  return { tiles, rockslide: false };
}

export function tileAt(world, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return null;
  return world.tiles[y * W + x];
}

// The pass changes on the way back: boulders bury the region-6 trail.
export function triggerRockslide(world) {
  world.rockslide = true;
  for (const [x, y] of [[43, 14], [43, 15], [43, 16], [42, 15], [44, 15]])
    world.tiles[y * W + x].kind = "boulder";
}

export const BLOCKED = new Set(["peak", "pine", "river", "boulder"]);
export const ELEV_GLYPHS = ".,:;-=+*#"; // low meadow -> summit snow, by height
export function floorGlyph(tile) {
  const i = Math.max(0, Math.min(ELEV_GLYPHS.length - 1, Math.floor(tile.elev * ELEV_GLYPHS.length)));
  return ELEV_GLYPHS[i];
}
