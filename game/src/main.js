// Tideledger — a day of fishing on Glasswater Bay.
// Cast with timing, sink to the depth fish are feeding at, strike the bite,
// then read the tension: hold to reel, release through surges, land the fish.
import { W, H, WATER_Y, createState, spawnAmbient, rollSpecies, makeCatch, recordCatch, say, toast, tensionZone, reelSpeed, castReach, spotOf, timeOf, weatherOf, tideOf, nextTideOf, tideFavours, fightStyleOf, gradeStrike, strikeMultiplier, BITE_WINDOW } from "./state.js";
import { SPECIES, LURES, UPGRADES, QUESTS, RARITY_ORDER, TOURNAMENT } from "./species.js";
import { drawScene, depthY } from "./render.js";
import { drawTopBar, drawPowerMeter, drawTensionMeter, drawBitePrompt, drawDepthGauge, drawTitle, drawHelp, drawCatchCard, drawLedger, drawShop } from "./hud.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { applyShot } from "./shots.js";
import { clamp } from "./random.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get("seed") || "20261213", 10) || 20261213;
const s = createState(seed);
spawnAmbient(s);
if (params.get("shot")) { applyShot(s, params.get("shot")); s.shotMode = true; }
window.__tideledger = s;

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
}
addEventListener("resize", fit); fit();

function splash(x, n = 22, color = "rgba(230,248,255,0.95)") {
  for (let i = 0; i < n; i++) s.particles.push({
    x, y: WATER_Y + 2, vx: s.rng.range(-70, 70), vy: s.rng.range(-190, -40),
    r: s.rng.range(1.6, 4.2), age: 0, life: s.rng.range(0.4, 0.85), color, grav: 520,
  });
  s.ripples.push({ x, age: 0, life: 1.4 });
}
function bubbles(x, y, n = 10) {
  for (let i = 0; i < n; i++) s.particles.push({
    x: x + s.rng.range(-16, 16), y: y + s.rng.range(-8, 8), vx: s.rng.range(-9, 9), vy: s.rng.range(-52, -22),
    r: s.rng.range(1.4, 3.6), age: 0, life: s.rng.range(0.6, 1.3), color: "rgba(210,240,255,0.8)", grav: -30,
  });
}

// Crossing a tournament tier pays its bonus purse immediately and lights
// the next medal on the bar.
function checkTournament() {
  while (s.tournamentTier < TOURNAMENT.length && s.earned >= TOURNAMENT[s.tournamentTier].goal) {
    const tier = TOURNAMENT[s.tournamentTier];
    s.coins += tier.bonus; s.tournamentTier++;
    toast(s, `🏆 ${tier.medal} medal! Tournament purse +🪙 ${tier.bonus}`);
    sfx.quest(); s.flash = 0.9;
  }
}
function checkQuests() {
  const progress = {
    catches: s.catches, heaviest: s.heaviest, rare: s.rareCaught,
    spots: s.spotsCaught.size, earned: s.earned,
  };
  for (const q of QUESTS) {
    if (!s.questsDone.has(q.id) && progress[q.kind] >= q.target) {
      s.questsDone.add(q.id); s.coins += q.reward;
      toast(s, `★ Quest complete: ${q.text}  +🪙 ${q.reward}`); sfx.quest();
    }
  }
}

function advanceClock() {
  s.timeIdx++;
  if (s.timeIdx >= 5) { s.timeIdx = 0; s.day++; toast(s, `🌅 Day ${s.day} on Glasswater Bay`); }
  // The tide turns with the clock: Low → Flood → High → Ebb, one phase per
  // cast, each favouring a different spot. Announce the turn when the
  // angler is free to act on it (not over the catch card).
  s.tideIdx = (s.tideIdx + 1) % 4;
  if (s.rng.chance(0.42)) s.weatherIdx = s.rng.int(0, 3);
  spawnAmbient(s);
  if (s.phase === "aim") {
    const tide = tideOf(s);
    say(s, `${tide.icon} Tide turns: ${tide.note} Next: ${nextTideOf(s).name}.`, 4.2);
  }
}

function startCast() {
  s.phase = "charge"; s.power = 0; s.powerDir = 1; s.hooked = null; s.lurePos = null;
}
function releaseCast() {
  const p = s.power;
  s.casts++;
  const reach = castReach(s);
  const targetX = clamp(400 + p * reach * 780, 420, 1235);
  s.castQuality = p >= 0.72 && p <= 0.9 ? "gold" : p > 0.97 ? "overshot" : p < 0.35 ? "short" : "fair";
  s.lurePos = { x: s.rodTip ? s.rodTip.x : 388, y: 168 };
  s.lureVel = { x: (targetX - s.lurePos.x) / 0.85, y: -330 - p * 130 };
  s.castTargetX = targetX;
  s.phase = "flight"; sfx.cast();
  statusEl.textContent = `Cast away, power ${Math.round(p * 100)} percent.`;
}
function landLure() {
  s.lurePos.y = WATER_Y + 4;
  splash(s.lurePos.x, s.castQuality === "gold" ? 26 : 16);
  sfx.plip();
  s.phase = "wait"; s.sinkT = 0;
  s.lureDepth = 0.12;
  const base = s.castQuality === "gold" ? 0.72 : s.castQuality === "overshot" ? 1.7 : s.castQuality === "short" ? 1.35 : 1;
  // Tide bite rate, and a further push at the spot the tide favours.
  s.waitT = s.rng.range(2.2, 5.2) * base / (weatherOf(s).bite * tideOf(s).bite * (tideFavours(s) ? 1.35 : 1));
  s.nibbleT = s.rng.range(0.9, 1.8);
  say(s, s.castQuality === "gold" ? "Perfect cast! Now sink the lure to where fish are feeding (W/S)."
    : s.castQuality === "overshot" ? "Overshot into the snags — bites will be slow. Sink with W/S."
    : s.castQuality === "short" ? "Short cast, close to the dock. Sink with W/S, or reel in with R."
    : "Lure down. Move it with W/S to the depth the cruising fish hold.", 4.2);
}

function beginBite() {
  const sp = rollSpecies(s, s.lureDepth);
  if (!sp) { // nothing feeding at this depth: a long, honest wait
    s.waitT = s.rng.range(3, 6); s.nibbleT = 1.4;
    say(s, `Nothing feeds at this depth at ${spotOf(s).name} in the ${timeOf(s).name.toLowerCase()} — try another depth or spot.`, 4);
    return;
  }
  s.biteFish = sp; s.phase = "bite"; s.biteT = BITE_WINDOW;
  splash(s.lurePos.x, 18); sfx.bite(); s.shake = 5;
  statusEl.textContent = "Bite! Strike now!";
}
function strike() {
  const sp = s.biteFish;
  const size = 62 + Math.sqrt((sp.kg[0] + sp.kg[1]) / 2) * 26;
  // Grade the hookset by reaction time. Perfect/Good build the streak that
  // raises the sale price; Late still hooks, but the streak is gone.
  const grade = gradeStrike(BITE_WINDOW - s.biteT);
  s.strikeStreak = grade === "Late" ? 0 : s.strikeStreak + 1;
  s.bestStreak = Math.max(s.bestStreak, s.strikeStreak);
  const strikeInfo = { grade, streak: s.strikeStreak, mult: strikeMultiplier(s.strikeStreak, grade) };
  s.lastStrike = strikeInfo;
  const style = fightStyleOf(sp);
  s.hooked = {
    sp, x: s.lurePos.x, y: depthY(s.lureDepth), depth: s.lureDepth, dir: -1, size,
    dist: Math.max(4, (s.lurePos.x - 300) / 38),
    stamina: sp.stamina, maxStamina: sp.stamina,
    surge: 0, surgeT: s.rng.range(2.2, 4), pullPhase: s.rng.range(0, 6),
    tilt: 0, quality: 1, zoneT: 0, fightT: 0,
    strike: strikeInfo, warn: false, restT: 0, resting: false,
  };
  s.phase = "fight"; s.tension = 0.42; s.slackT = 0; s.strainT = 0;
  // Epic and Legendary hookups are encounters: a banner names the fish and
  // the coins riding on the line for the first seconds of the fight.
  if (RARITY_ORDER[sp.rarity] >= 3) { s.encounter = sp; s.encounterT = 6; }
  else { s.encounter = null; s.encounterT = 0; }
  splash(s.lurePos.x, 30); bubbles(s.lurePos.x, depthY(s.lureDepth), 14);
  if (grade === "Perfect") { sfx.perfect(); s.flash = 0.85; } else { sfx.hook(); s.flash = 0.5; }
  s.shake = 7;
  toast(s, grade === "Perfect" ? `✦ PERFECT STRIKE! Streak ${s.strikeStreak} · sale ×${strikeInfo.mult.toFixed(2)}`
    : grade === "Good" ? `Good strike · streak ${s.strikeStreak} · sale ×${strikeInfo.mult.toFixed(2)}`
    : "Late strike — streak lost. Strike on the dive, not after it.");
  say(s, `Hooked! A ${style.label.toLowerCase()} — ${style.hint}`, 3.8);
  statusEl.textContent = `${grade} strike. Fish hooked: a ${style.label}. Keep tension in the green zone.`;
}
function endFight(kind) {
  const h = s.hooked;
  if (kind === "caught") {
    const quality = h.fightT > 0 ? clamp(h.zoneT / h.fightT, 0, 1) : 1;
    const c = makeCatch(s, h.sp, quality, h.strike);
    s.lastCatch = c; recordCatch(s, c); checkQuests(); checkTournament();
    s.phase = "caught"; splash(360, 36); sfx.catch(); sfx.splash(); s.flash = 0.7;
    statusEl.textContent = `Caught ${c.sp.name}, ${c.kg} kilograms, sold for ${c.coins} coins.`;
  } else {
    s.phase = "aim";
    const lostStreak = s.strikeStreak;
    s.strikeStreak = 0; // a miss or a lost fish ends the streak, every time
    const streakNote = lostStreak > 1 ? ` Streak of ${lostStreak} gone.` : "";
    if (kind === "snap") { sfx.snap(); say(s, `💥 The line snapped! Ease off when it surges — or buy stronger line (B).${streakNote}`, 4.4); }
    if (kind === "slack") { sfx.splash(); say(s, `It shook free in the slack. Keep some tension on, always.${streakNote}`, 4.2); }
    if (kind === "missed") { say(s, `Too slow — it spat the hook. Strike the moment the bobber dives.${streakNote}`, 4.2); }
    statusEl.textContent = "The fish got away.";
  }
  s.hooked = null; s.lurePos = null; s.reelHeld = false;
  advanceClock();
}

function updateFight(dt) {
  const h = s.hooked, [lo, hi] = tensionZone(s);
  const style = fightStyleOf(h.sp);
  h.fightT += dt;
  h.surgeT -= dt;
  // Surge rhythm comes from the species' fight style: steady pullers surge
  // long and often, dashers burst and rest, divers sound deep. The 0.75s
  // before a surge is the telegraph — the fish shows its tell (hud + ring).
  if (h.surgeT <= 0 && h.surge <= 0) {
    h.surge = s.rng.range(style.surge[0], style.surge[1]);
    h.surgeT = s.rng.range(style.rest[0], style.rest[1]) / (0.7 + h.sp.strength * 0.4);
    splash(h.x, 20); sfx.splash();
  }
  if (h.surge > 0) {
    h.surge -= dt;
    if (h.surge <= 0 && h.sp.style === "dasher") h.restT = 1.7; // spent after the dash
  }
  h.restT = Math.max(0, (h.restT || 0) - dt);
  h.resting = h.restT > 0;
  h.warn = h.surge <= 0 && h.surgeT <= 0.75 && !h.resting;
  const sway = h.sp.style === "steady" ? 0.05 : h.sp.style === "dasher" ? 0.13 : 0.08;
  const basePull = h.sp.style === "steady" ? 0.21 : 0.15;
  const depthGrip = h.sp.style === "diver" ? 0.72 + h.depth * 0.62 : 1;
  const surgePull = h.surge > 0 ? h.sp.strength * 0.42 * style.pull * depthGrip : 0;
  const pull = h.sp.strength * (basePull + sway * Math.sin(s.t * 2.1 + h.pullPhase)) * (h.resting ? 0.35 : 1) + surgePull;
  const rodSoft = 1 - s.gear.rod * 0.13;
  if (s.reelHeld) {
    s.tension += (0.34 * rodSoft + pull * 0.55) * dt;
    if (Math.random() < dt * 9) sfx.reel();
  } else {
    s.tension -= 0.42 * dt;
    s.tension += pull * 0.32 * dt;
  }
  s.tension = clamp(s.tension, 0, 1.15);
  const inZone = s.tension >= lo && s.tension <= hi;
  if (inZone) {
    h.zoneT += dt;
    // A resting dasher tires fast and gives metres; a deep diver barely
    // gives line until it is worked back up toward its home depth.
    h.stamina -= dt * (7.5 + s.gear.reel * 1.6) * (h.resting ? 1.8 : 1);
    const give = h.surge > 0 ? 0.25 : h.resting ? 1.65 : h.sp.style === "diver" ? clamp(1.25 - h.depth * 0.55, 0.55, 1.1) : 1;
    if (s.reelHeld) h.dist -= reelSpeed(s) * 38 * dt * give;
  } else if (s.tension > hi) {
    h.quality -= dt * 0.05;
    if (s.reelHeld) h.dist -= reelSpeed(s) * 14 * dt;
  } else {
    h.stamina -= dt * 1.6;
    h.dist += dt * (h.surge > 0 ? 1.5 : 0.35) * h.sp.strength;
  }
  if (s.tension > 0.92) { s.strainT += dt; s.shake = Math.max(s.shake, 4); } else s.strainT = Math.max(0, s.strainT - dt * 1.6);
  if (s.tension < 0.16) s.slackT += dt; else s.slackT = Math.max(0, s.slackT - dt * 1.4);
  if (s.strainT > 0.85) return endFight("snap");
  if (s.slackT > 2.6) return endFight("slack");
  h.dist = clamp(h.dist, 0, 30);
  const targetX = 300 + h.dist * 38;
  h.x += (targetX - h.x) * Math.min(1, dt * 3.2) + (h.surge > 0 ? 46 * dt : 0);
  const jump = h.sp.style !== "diver" && h.dist < 7 && Math.sin(s.t * 2.6 + h.pullPhase) > 0.86;
  if (h.sp.style === "diver") {
    // Divers sound toward the floor on a surge and only drift back up when
    // the line stays in the green — depth itself becomes the fight.
    const target = h.surge > 0 ? 0.94 : h.sp.depth;
    const rate = h.surge > 0 ? 0.34 : inZone ? 0.16 : 0.05;
    h.depth = clamp(h.depth + clamp(target - h.depth, -rate * dt, rate * dt), 0.05, 0.97);
  } else {
    h.depth = clamp(h.depth + Math.sin(s.t * 1.8 + h.pullPhase) * 0.05 * dt * 4, 0.05, 0.96);
  }
  h.y = jump ? WATER_Y - 26 - Math.sin(s.t * 9) * 12 : depthY(h.depth);
  h.tilt = h.surge > 0 ? (h.sp.style === "diver" ? 0.42 : 0.22) : h.warn ? 0.3 : -0.12 + Math.sin(s.t * 3) * 0.08;
  if (jump && Math.random() < dt * 6) splash(h.x, 16);
  if (Math.random() < dt * 5) bubbles(h.x, h.y, 3);
  if (h.dist <= 1.1 || h.stamina <= 0) endFight("caught");
}

function update(dt) {
  s.t += dt;
  s.messageT = Math.max(0, s.messageT - dt);
  s.toastT = Math.max(0, s.toastT - dt);
  s.encounterT = Math.max(0, s.encounterT - dt);
  s.shake = Math.max(0, s.shake - dt * 26);
  s.flash = Math.max(0, s.flash - dt * 1.8);
  for (const b of s.birds) { b.x += b.vx * dt; b.y += Math.sin(s.t * 2 + b.wob) * 9 * dt; }
  s.birds = s.birds.filter((b) => b.x < W + 60);
  if (s.rng.chance(dt * 0.14) && timeOf(s).id !== "night")
    s.birds.push({ x: -40, y: s.rng.range(70, 190), vx: s.rng.range(36, 62), wob: s.rng.range(0, 9) });
  for (const f of s.fish) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1245) f.dir = -1;
    if (f.x < 355) f.dir = 1;
    f.state = "cruise";
    if ((s.phase === "wait" || s.phase === "bite") && s.lurePos) {
      const dx = s.lurePos.x - f.x, dy = Math.abs(f.depth - s.lureDepth);
      if (Math.abs(dx) < 190 && dy < 0.22) { f.state = "approach"; f.x += Math.sign(dx) * 26 * dt; f.dir = dx > 0 ? 1 : -1; }
    }
  }
  for (const p of s.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; }
  s.particles = s.particles.filter((p) => p.age < p.life);
  for (const r of s.ripples) r.age += dt;
  s.ripples = s.ripples.filter((r) => r.age < r.life);

  if (s.shotMode) return; // posed screenshot scene: water moves, the moment holds
  if (s.phase === "charge") {
    s.power += s.powerDir * dt * 0.92;
    if (s.power >= 1) { s.power = 1; s.powerDir = -1; }
    if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
  } else if (s.phase === "flight") {
    s.lureVel.y += 620 * dt;
    s.lurePos.x += s.lureVel.x * dt;
    s.lurePos.y += s.lureVel.y * dt;
    if (s.lurePos.y >= WATER_Y && s.lureVel.y > 0) landLure();
  } else if (s.phase === "wait") {
    const target = clamp(s.lureDepth + (keys.down ? 0.42 : 0) * dt - (keys.up ? 0.42 : 0) * dt, 0.05, 0.98);
    s.lureDepth = target;
    if (pointer.y !== null && pointer.over) {
      const want = clamp((pointer.y - WATER_Y - 26) / (H - WATER_Y - 70), 0.05, 0.98);
      s.lureDepth += clamp(want - s.lureDepth, -dt * 0.5, dt * 0.5);
    }
    s.lurePos.y = depthY(s.lureDepth);
    s.waitT -= dt; s.nibbleT -= dt;
    if (s.nibbleT <= 0 && s.waitT > 0.7) {
      s.nibbleT = s.rng.range(0.8, 1.9);
      s.ripples.push({ x: s.lurePos.x + s.rng.range(-14, 14), age: 0, life: 1.1 });
      sfx.nibble();
      if (s.rng.chance(0.4)) say(s, "A nibble… not yet. Wait for the dive.", 1.6);
    }
    if (s.waitT <= 0) beginBite();
  } else if (s.phase === "bite") {
    s.biteT -= dt;
    if (s.biteT <= 0) { s.biteFish = null; endFight("missed"); }
  } else if (s.phase === "fight") {
    updateFight(dt);
  }
}

// ---------- input ----------
const keys = { up: false, down: false };
const pointer = { x: null, y: null, over: false, down: false };
let pressHeld = false;

function press() {
  if (s.paused) { s.paused = false; return; }
  if (s.phase === "title") { s.phase = "aim"; say(s, "Hold SPACE or press-and-hold to charge your cast. Release in the gold!", 4.4); return; }
  if (s.phase === "help" || s.phase === "ledger" || s.phase === "shop") { s.phase = s.prevPhase === "caught" ? "aim" : (s.prevPhase || "aim"); return; }
  if (s.phase === "caught") { s.phase = "aim"; return; }
  if (s.phase === "aim") { startCast(); pressHeld = true; return; }
  if (s.phase === "bite") { strike(); pressHeld = true; s.reelHeld = true; return; }
  if (s.phase === "fight") { s.reelHeld = true; pressHeld = true; }
}
function release() {
  if (s.phase === "charge" && pressHeld) releaseCast();
  pressHeld = false; s.reelHeld = false;
}
function togglePanel(name) {
  if (s.phase === name) { s.phase = s.prevPhase === "caught" ? "aim" : (s.prevPhase || "aim"); return; }
  if (["fight", "bite", "flight", "charge"].includes(s.phase)) return;
  s.prevPhase = s.phase; s.phase = name;
}
function buySelected() {
  const rows = [...UPGRADES.map((up) => ({ kind: "gear", up })), ...LURES.map((lu, i) => ({ kind: "lure", lu, i }))];
  const row = rows[s.shopSel]; if (!row) return;
  if (row.kind === "gear") {
    const lvl = s.gear[row.up.id];
    if (lvl >= 3) return say(s, "Already the best on the bay.", 2.4);
    const cost = row.up.costs[lvl + 1];
    if (s.coins < cost) return say(s, `Need 🪙 ${cost} — land a few more fish first.`, 2.6);
    s.coins -= cost; s.gear[row.up.id]++; sfx.coin();
    toast(s, `${row.up.name} upgraded: ${row.up.tiers[lvl + 1]}`);
  } else {
    if (!s.luresOwned.has(row.i)) {
      if (s.coins < row.lu.cost) return say(s, `Need 🪙 ${row.lu.cost} for the ${row.lu.name}.`, 2.6);
      s.coins -= row.lu.cost; s.luresOwned.add(row.i); sfx.coin();
    }
    s.lure = row.i; toast(s, `Lure equipped: ${row.lu.name}`);
  }
}
function setSpot(i) {
  if (!["aim", "title", "caught"].includes(s.phase) || s.spot === i) return;
  s.spot = i; spawnAmbient(s); s.lurePos = null;
  say(s, tideFavours(s)
    ? `${spotOf(s).name} — ${tideOf(s).icon} ${tideOf(s).name} tide favours this spot: faster bites, +15% sale.`
    : `${spotOf(s).name} — ${spotOf(s).blurb}`, 4);
  statusEl.textContent = `Moved to ${spotOf(s).name}.`;
}

addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === "arrowup" || k === "w") { keys.up = true; if (s.phase === "shop") s.shopSel = (s.shopSel + 6) % 7; }
  if (k === "arrowdown" || k === "s") { keys.down = true; if (s.phase === "shop") s.shopSel = (s.shopSel + 1) % 7; }
  if (k === " " || k === "enter") {
    e.preventDefault();
    if (s.phase === "shop" && k === "enter") buySelected(); else press();
  }
  if (k === "1" || k === "2" || k === "3") setSpot(+k - 1);
  if (k === "j" || k === "l") togglePanel("ledger");
  if (k === "b") togglePanel("shop");
  if (k === "h") togglePanel("help");
  if (k === "escape" && ["ledger", "shop", "help"].includes(s.phase)) togglePanel(s.phase);
  if (k === "p") s.paused = !s.paused;
  if (k === "m") { setMuted(!isMuted()); say(s, isMuted() ? "Sound off." : "Sound on.", 1.8); }
  if (k === "q" && ["aim", "wait"].includes(s.phase)) {
    const owned = [...s.luresOwned].sort((a, b) => a - b);
    s.lure = owned[(owned.indexOf(s.lure) + 1) % owned.length];
    say(s, `Lure: ${LURES[s.lure].name} — ${LURES[s.lure].note}`, 3);
  }
  if (k === "r" && s.phase === "wait") { s.phase = "aim"; s.lurePos = null; say(s, "Reeled in. Cast again when ready.", 2.6); }
});
addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (k === "arrowup" || k === "w") keys.up = false;
  if (k === "arrowdown" || k === "s") keys.down = false;
  if (k === " ") release();
});
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener("pointerdown", (e) => {
  const p = toGame(e); pointer.down = true;
  if (p.y >= 76 && p.y <= 120 && p.x < 710 && ["aim", "title", "caught"].includes(s.phase)) {
    setSpot(clamp(Math.floor((p.x - 14) / 232), 0, 2)); return;
  }
  if (s.phase === "shop") {
    const row = Math.floor((p.y - 188) / 56);
    if (row >= 0 && row < 7) { if (s.shopSel === row) buySelected(); else s.shopSel = row; }
    return;
  }
  press();
});
addEventListener("pointerup", () => { pointer.down = false; release(); });
canvas.addEventListener("pointermove", (e) => { const p = toGame(e); pointer.x = p.x; pointer.y = p.y; pointer.over = true; });
canvas.addEventListener("pointerleave", () => { pointer.over = false; });

function draw() {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  drawScene(ctx, s);
  drawTopBar(ctx, s);
  if (s.phase === "charge") drawPowerMeter(ctx, s);
  if (s.phase === "fight") drawTensionMeter(ctx, s);
  if (s.phase === "bite") drawBitePrompt(ctx, s);
  if (s.phase === "wait" || s.phase === "bite") drawDepthGauge(ctx, s);
  if (s.phase === "aim") {
    ctx.font = "700 19px 'Trebuchet MS',sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(10,26,40,0.72)";
    ctx.beginPath(); ctx.roundRect(W / 2 - 330, H - 66, 660, 44, 13); ctx.fill();
    ctx.fillStyle = "#ffe9b0";
    ctx.fillText(`Hold SPACE / mouse to cast at ${spotOf(s).name} · ${tideOf(s).name} tide${tideFavours(s) ? " favours here 🌊" : ""} · ${timeOf(s).name}`, W / 2, H - 43);
  }
  if (s.phase === "title") drawTitle(ctx, s);
  if (s.phase === "help") drawHelp(ctx, s);
  if (s.phase === "caught") drawCatchCard(ctx, s);
  if (s.phase === "ledger") drawLedger(ctx, s);
  if (s.phase === "shop") drawShop(ctx, s);
  if (s.paused) {
    ctx.fillStyle = "rgba(6,18,32,0.5)"; ctx.fillRect(0, 0, W, H);
    ctx.font = "900 52px 'Trebuchet MS',sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffd166";
    ctx.fillText("PAUSED — press P", W / 2, H / 2);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!s.paused) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
export { SPECIES };
