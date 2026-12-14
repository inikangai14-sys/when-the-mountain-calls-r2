// Rendering: the whole nine-region pass on one canvas (elevation shading in
// ASCII glyphs), a side panel that names seed/region/quest/clue/gear at a
// glance, and an encounter bar whose four choices show their costs up front.
import { W, H, floorGlyph, regionAt, regionName, GEAR_SPOTS } from "./world.js";
import { choicesFor } from "./encounters.js";

const CW = 852 / W, CH = 536 / H;
const $ = (id) => document.getElementById(id);

function elevColor(e) {
  const stops = [[24, 44, 34], [38, 62, 48], [62, 74, 66], [92, 92, 96], [140, 148, 164], [205, 216, 232]];
  const t = Math.max(0, Math.min(0.999, e)) * (stops.length - 1);
  const i = Math.floor(t), f = t - i;
  const c = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function elevGlyphColor(e) {
  return e > 0.72 ? "#ffffff" : e > 0.5 ? "#d7e3f5" : e > 0.32 ? "#a9c6a4" : "#7fae86";
}

const TILE_STYLE = {
  peak: ["^", "#e8eefc", "#3a4666"], pine: ["T", "#57d977", null],
  river: ["~", "#54c8ff", "#103a5c"], trail: [".", "#ffd166", "rgba(255,209,102,0.13)"],
  detour: [":", "#8affa1", "rgba(138,255,161,0.10)"],
  chasm: ["X", "#ff9f43", "#2a1030"], dark: [":", "#5f7cff", "#05070f"],
  storm: ["*", "#ffffff", "#46587e"], boulder: ["O", "#ffb3ab", "#4a2020"],
  gate: [">", "#8affa1", "#12351c"], clue: ["?", "#7ee0ff", "#0e2a3a"],
  gear: ["&", "#ffd166", "#3a2c07"],
};

function label(ctx, text, gx, gy, color) {
  ctx.font = "bold 12px 'DejaVu Sans Mono', monospace";
  const w = ctx.measureText(text).width + 8;
  ctx.fillStyle = "rgba(5,8,18,0.82)";
  ctx.fillRect(gx * CW, gy * CH - 13, w, 17);
  ctx.fillStyle = color;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(text, gx * CW + 4, gy * CH - 4);
}

export function drawMap(state, timeMs) {
  const ctx = $("map").getContext("2d");
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const tile of state.world.tiles) {
    const px = tile.x * CW, py = tile.y * CH;
    ctx.fillStyle = elevColor(tile.elev);
    ctx.fillRect(px, py, CW + 1, CH + 1);
    let glyph, color;
    if (tile.kind === "floor") { glyph = floorGlyph(tile); color = elevGlyphColor(tile.elev); }
    else {
      const [g, c, bg] = TILE_STYLE[tile.kind] || [".", "#fff", null];
      glyph = g; color = c;
      if (bg) { ctx.fillStyle = bg; ctx.fillRect(px, py, CW + 1, CH + 1); }
      if (tile.kind === "target") { glyph = state.quest.glyph; color = "#ffd166"; }
    }
    ctx.font = `bold ${tile.kind === "trail" || tile.kind === "floor" ? 15 : 17}px 'DejaVu Sans Mono', monospace`;
    ctx.fillStyle = color;
    ctx.fillText(glyph, px + CW / 2, py + CH / 2 + 1);
  }
  // Region borders + names: nine regions, readable at a glance.
  ctx.strokeStyle = "rgba(255,209,102,0.35)"; ctx.lineWidth = 1.5;
  for (let i = 1; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(i * 16 * CW, 0); ctx.lineTo(i * 16 * CW, 536); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * 9 * CH); ctx.lineTo(852, i * 9 * CH); ctx.stroke();
  }
  for (let r = 1; r <= 9; r++) {
    const col = (r - 1) % 3, row = 2 - Math.floor((r - 1) / 3);
    label(ctx, `${r} ${regionName(r)}`, col * 16 + 0.25, row * 9 + 0.85,
      regionAt(state.x, state.y) === r ? "#ffd166" : "#9fb4e8");
  }
  label(ctx, "CHASM X needs ROPE", 25.2, 9.7, "#ff9f43");
  label(ctx, "DARK needs LANTERN", 0.4, 4.6, "#8fa8ff");
  label(ctx, "STORM * needs CLOAK", 24.2, 8.55, "#ffffff");
  label(ctx, state.quest.kind === "beast" ? "BEAST B" : state.quest.kind === "relic" ? "RELIC $" : "SHRINE +", 41.2, 1.7, "#ffd166");
  label(ctx, "GATE > home", 2.6, 24.7, "#8affa1");
  for (const [name, spot] of Object.entries(GEAR_SPOTS))
    if (!state.gear[name]) label(ctx, `${spot.label} &`, spot.x - 1.2, spot.y - 0.55, "#ffd166");
  if (state.world.rockslide) {
    label(ctx, "ROCKSLIDE O old trail buried", 33.4, 12.1, "#ff7b72");
    label(ctx, "DETOUR : pine ledge", 33.6, 19.6, "#8affa1");
  }
  // Creatures; the beast breathes (glyph swells) so the summit feels alive.
  for (const c of state.creatures) {
    if (!c.alive) continue;
    ctx.font = "bold 18px 'DejaVu Sans Mono', monospace";
    ctx.fillStyle = "#ff7b72";
    ctx.fillText(c.glyph, c.x * CW + CW / 2, c.y * CH + CH / 2 + 1);
  }
  if (state.quest.kind === "beast" && !state.questDone) {
    const swell = 19 + Math.round(Math.sin(timeMs / 480) * 3);
    ctx.font = `bold ${swell}px 'DejaVu Sans Mono', monospace`;
    ctx.fillStyle = "#ff5252";
    ctx.fillText("B", 44 * CW + CW / 2, 3 * CH + CH / 2 + 1);
  }
  // The one adventurer.
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(state.x * CW + CW / 2, state.y * CH + CH / 2, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "bold 17px 'DejaVu Sans Mono', monospace";
  ctx.fillStyle = "#141414";
  ctx.fillText("@", state.x * CW + CW / 2, state.y * CH + CH / 2 + 1);
  // Falling snow, seeded positions drifting with time (frozen for shots).
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "13px 'DejaVu Sans Mono', monospace";
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173) % 852 + timeMs / 28 * (1 + (i % 3) * 0.4)) % 852;
    const sy = ((i * 211) % 536 + timeMs / 16 * (1 + (i % 4) * 0.3)) % 536;
    if (sy < 300 || i % 3 === 0) ctx.fillText("*", sx, sy);
  }
}

function hpBar(state) {
  const full = Math.round(state.hp / state.maxHp * 12);
  return "#".repeat(full) + "-".repeat(12 - full);
}
const GEAR_NOTES = {
  rope: ["crosses CHASM (5)", "CHASM (5) waits"],
  lantern: ["lights DARK (7)", "DARK (7) waits"],
  cloak: ["tames STORM (8)", "STORM (8) waits"],
};
const SHORT = { 1: "PINEFOOT", 2: "RIVER", 3: "EMBER", 4: "WIND", 5: "CHASM", 6: "GOAT", 7: "LANTERN", 8: "STORM", 9: "SUMMIT" };

export function drawPanel(state) {
  const region = regionAt(state.x, state.y);
  const gearRows = Object.entries(GEAR_NOTES).map(([name, notes]) => {
    const have = state.gear[name];
    return `<div><span class="${have ? "green" : "red"}">${have ? "[x]" : "[ ]"} ${name.toUpperCase()}</span>` +
      `<span>${have ? notes[0] : notes[1]}</span></div>`;
  }).join("");
  const mini = [7, 8, 9, 4, 5, 6, 1, 2, 3].map((r) =>
    `<div class="${r === region ? "here" : state.visited.has(r) ? "done" : ""}">${r} ${SHORT[r]}${r === region ? " @" : ""}</div>`).join("");
  $("panel").innerHTML = `
    <div class="row"><span class="lab">SEED</span><b>${state.seed}</b>
      <span class="lab">TURN</span><b>${state.turns}</b></div>
    <div class="row"><span class="lab">REGION</span><b class="amber">${region} / 9 — ${regionName(region)}</b>
      <span class="lab">seen</span><b>${state.visited.size}/9</b></div>
    <div class="row"><span class="lab">HP</span><b class="${state.hp <= 4 ? "red" : "green"}">${state.hp}/${state.maxHp} [${hpBar(state)}]</b>
      <span class="lab">RATIONS</span><b class="amber">${state.rations}</b></div>
    <div id="questbox"><div class="q">${state.quest.title}${state.questDone ? " — DONE, get home" : ""}</div>
      <div>${state.quest.goal}</div><div class="cyan">${state.quest.clue}</div></div>
    <div class="lab">GEAR — found in the pass, gates the danger</div>
    <div id="gear">${gearRows}</div>
    <div id="minimap">${mini}</div>
    <div class="cyan">${state.echo}</div>
    <div class="lab" style="font-size:13px">@ you · ^ peak · T pine · ~ river · X chasm · O boulder · &amp; gear · ? clue stone · c/g/w/m creatures · shading .,:;-=+*# = height</div>
    <div id="log">${state.log.map((l) => `<div>&gt; ${l}</div>`).join("")}</div>`;
}

export function drawEncounter(state) {
  const box = $("encounter");
  if (state.encounter) {
    const c = state.encounter;
    const cards = choicesFor(c.id).map((ch, i) =>
      `<div class="choice"><span class="k">[${i + 1}]</span> ${ch.label}` +
      `<div class="cost">cost: ${ch.cost}</div><div class="gain">${ch.gain}</div></div>`).join("");
    box.innerHTML = `<div class="title">ENCOUNTER — ${c.name} (${c.glyph}) blocks the trail. Choose 1-4: every option costs something different.</div>
      <div id="choices">${cards}</div>`;
  } else if (state.over) {
    box.innerHTML = `<div class="title">The run is over. Press R for a new seed, Enter to retry this seed.</div>`;
  } else {
    box.innerHTML = `<div class="title">Trail quiet. Step into a creature (c/g/w/m) and it stops you: four choices, four different costs —</div>
      <div id="choices">
        <div class="choice"><span class="k">HP</span> fight<div class="cost">bleed now</div><div class="gain">meat + clear trail</div></div>
        <div class="choice"><span class="k">RATIONS</span> feed<div class="cost">hunger later</div><div class="gain">pass unhurt</div></div>
        <div class="choice"><span class="k">TURNS</span> slip past<div class="cost">time + position</div><div class="gain">it waits for your return</div></div>
        <div class="choice"><span class="k">GEAR</span> use what you carry<div class="cost">needs the right item</div><div class="gain">free — if you found it</div></div>
      </div>`;
  }
}

export function drawOverlays(state) {
  const banner = $("banner");
  banner.style.display = state.banner ? "block" : "none";
  banner.textContent = state.banner || "";
  const out = $("outcome");
  if (!state.over) { out.style.display = "none"; return; }
  const region = regionAt(state.x, state.y);
  const stats = `Seed ${state.seed} · Turns ${state.turns} · Regions seen ${state.visited.size}/9 · ` +
    `Encounters settled ${state.encountersResolved} · Rations left ${state.rations}`;
  out.className = state.over === "win" ? "win" : "";
  out.style.display = "block";
  out.innerHTML = state.over === "win"
    ? `<h2 class="green">THE PASS LETS YOU GO — WIN</h2>
       <p>${state.quest.title.replace("QUEST: ", "")}: done, and you carried the story home through the changed pass.</p>
       <p>Death ends a run the other way: at HP 0 the mountain keeps you, outcome shown the same.</p>
       <div class="stats">${stats}<br>HP ${state.hp}/${state.maxHp} · Press R for a new seed</div>`
    : `<h2 class="red">THE MOUNTAIN KEEPS YOU — DEATH</h2>
       <p>HP 0 in Region ${region} (${regionName(region)}), ended by ${state.deathCause}. Death ends the run.</p>
       <p>${state.quest.title} — ${state.questDone ? "quest DONE, but the changed pass claimed you on the way home." : "quest unfinished; the clue was true, the gear was there."}</p>
       <div class="stats">${stats}<br>Press R for a new seed · Enter to retry seed ${state.seed}</div>`;
}

export function drawAll(state, timeMs) {
  drawMap(state, timeMs);
  drawPanel(state);
  drawEncounter(state);
  drawOverlays(state);
}
