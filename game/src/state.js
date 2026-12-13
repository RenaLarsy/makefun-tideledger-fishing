// Game state for one day on Glasswater Bay, plus the rules that read it:
// which fish are awake, what a catch is worth, and how gear changes the fight.
import { SPOTS, TIMES, WEATHERS, SPECIES, LURES, RARITY_ORDER, FIGHT_STYLES } from "./species.js";
import { makeRng, clamp } from "./random.js";

export const W = 1280, H = 720, WATER_Y = 300;
export const depthY = (d) => WATER_Y + 26 + d * (H - WATER_Y - 70);

export function createState(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, t: 0, phase: "title", // title|aim|charge|flight|sink|wait|bite|fight|caught|ledger|shop|help
    prevPhase: "aim", paused: false,
    spot: 0, timeIdx: 0, weatherIdx: 0, casts: 0, day: 1,
    coins: 40, earned: 0, score: 0, catches: 0, heaviest: 0, rareCaught: 0,
    spotsCaught: new Set(), journal: {}, log: [], questsDone: new Set(),
    gear: { rod: 0, reel: 0, line: 0 }, lure: 0, luresOwned: new Set([0]),
    power: 0, powerDir: 1, aimAngle: -0.7,
    lurePos: null, lureVel: null, lureDepth: 0.3, sinkT: 0,
    fish: [], hooked: null, tension: 0, slackT: 0, strainT: 0, reelHeld: false,
    biteFish: null, biteT: 0, nibbleT: 0, waitT: 0,
    lastCatch: null, message: "", messageT: 0, toast: "", toastT: 0,
    particles: [], ripples: [], birds: [], shake: 0, flash: 0,
    shopSel: 0, ledgerTab: "log", castQuality: "",
    // Strike streak: consecutive Perfect/Good strikes that ended in a landed
    // fish. It raises what each catch sells for; a miss or a lost fish ends it.
    strikeStreak: 0, bestStreak: 0, lastStrike: null,
  };
}

export function spotOf(s) { return SPOTS[s.spot]; }
export function timeOf(s) { return TIMES[s.timeIdx]; }
export function weatherOf(s) { return WEATHERS[s.weatherIdx]; }
export function lureOf(s) { return LURES[s.lure]; }

// The safe tension band widens with better line; the rod softens spikes.
export function tensionZone(s) {
  const half = 0.16 + s.gear.line * 0.035;
  return [0.52 - half, 0.52 + half];
}
export function reelSpeed(s) { return 0.055 + s.gear.reel * 0.02; }
export function castReach(s) { return 0.62 + s.gear.rod * 0.11; }
export function fightStyleOf(sp) { return FIGHT_STYLES[sp.style] || FIGHT_STYLES.steady; }

// The bite window is 0.9s. Strike inside the first slice for Perfect, the
// next for Good; anything later still hooks, but it is a Late strike and it
// breaks the streak. The windows are drawn on the bite prompt so the grade
// is a timing skill the player can read, not a hidden dice roll.
export const BITE_WINDOW = 0.9, PERFECT_WINDOW = 0.3, GOOD_WINDOW = 0.58;
export function gradeStrike(reactionSeconds) {
  if (reactionSeconds <= PERFECT_WINDOW) return "Perfect";
  if (reactionSeconds <= GOOD_WINDOW) return "Good";
  return "Late";
}
// Each streak step is worth +8% on the sale, capped at eight steps (×1.64).
// A Perfect strike also pays a flat ×1.15 on top: timing the dive is the
// single most rewarded moment in the loop.
export function strikeMultiplier(streak, grade) {
  const base = 1 + Math.min(streak, 8) * 0.08;
  return +(base * (grade === "Perfect" ? 1.15 : 1)).toFixed(2);
}

// Which species are feeding here, now, at this lure depth — and how keenly.
export function feedingFish(s, depth) {
  const spot = spotOf(s).id, time = timeOf(s).id, weather = weatherOf(s);
  const out = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spot)) continue;
    const awake = sp.times.includes(time) || (weather.id === "mist" && sp.times.includes("mist"));
    if (!awake) continue;
    const depthFit = 1 - Math.min(1, Math.abs(sp.depth - depth) * 1.7);
    if (depthFit < 0.18) continue;
    const rarityWeight = [10, 5.5, 2.6, 1.1, 0.32][RARITY_ORDER[sp.rarity]];
    const mistBonus = weather.id === "mist" && RARITY_ORDER[sp.rarity] >= 3 ? 2.4 : 1;
    out.push({ sp, weight: rarityWeight * depthFit * lureOf(s).attract * weather.bite * mistBonus });
  }
  return out;
}

export function rollSpecies(s, depth) {
  const pool = feedingFish(s, depth);
  if (!pool.length) return null;
  let total = 0; for (const p of pool) total += p.weight;
  let r = s.rng.next() * total;
  for (const p of pool) { r -= p.weight; if (r <= 0) return p.sp; }
  return pool[pool.length - 1].sp;
}

// A catch: weight skewed small, value from species rate, a clean-fight bonus
// for time spent in the green, and the strike-streak multiplier the hookset
// earned. `strike` is { grade, streak, mult } from the moment of the strike.
export function makeCatch(s, sp, fightQuality, strike = null) {
  const skew = Math.pow(s.rng.next(), 1.6);
  const kg = +(sp.kg[0] + skew * (sp.kg[1] - sp.kg[0])).toFixed(2);
  const clean = fightQuality > 0.85 ? 1.5 : fightQuality > 0.6 ? 1.2 : 1;
  const strikeMult = strike ? strike.mult : 1;
  const coins = Math.max(2, Math.round(kg * sp.value * clean * strikeMult));
  const isRecord = !s.journal[sp.id] || kg > s.journal[sp.id].best;
  return {
    sp, kg, coins, clean, isRecord, spot: spotOf(s).name, time: timeOf(s).name,
    strikeGrade: strike ? strike.grade : null, strikeMult, streak: strike ? strike.streak : 0,
  };
}

export function recordCatch(s, c) {
  s.catches++; s.coins += c.coins; s.earned += c.coins;
  s.score += Math.round(c.coins * (1 + RARITY_ORDER[c.sp.rarity] * 0.5));
  s.heaviest = Math.max(s.heaviest, c.kg);
  if (RARITY_ORDER[c.sp.rarity] >= 2) s.rareCaught++;
  s.spotsCaught.add(s.spot);
  const j = s.journal[c.sp.id] || { count: 0, best: 0 };
  j.count++; j.best = Math.max(j.best, c.kg); s.journal[c.sp.id] = j;
  s.log.unshift(c);
}

// Ambient fish that cruise the bay whether or not they bite: the water feels alive,
// and their depth hints at where to sink the lure.
export function spawnAmbient(s) {
  s.fish = [];
  const pool = feedingFish(s, 0.5).concat(feedingFish(s, 0.85));
  const seen = new Set(); const kinds = [];
  for (const p of pool) if (!seen.has(p.sp.id)) { seen.add(p.sp.id); kinds.push(p.sp); }
  const fallback = SPECIES.filter((sp) => sp.spots.includes(spotOf(s).id));
  const list = kinds.length ? kinds : fallback;
  for (let i = 0; i < 9; i++) {
    const sp = list[i % list.length];
    s.fish.push({
      sp, x: s.rng.range(330, 1220), depth: clamp(sp.depth + s.rng.range(-0.12, 0.12), 0.06, 0.97),
      dir: s.rng.chance(0.5) ? 1 : -1, speed: s.rng.range(14, 34) * (1.2 - sp.strength * 0.3),
      size: 26 + Math.sqrt((sp.kg[0] + sp.kg[1]) / 2) * 13, wob: s.rng.range(0, 9), state: "cruise",
    });
  }
}

export function say(s, text, dur = 3.2) { s.message = text; s.messageT = dur; }
export function toast(s, text) { s.toast = text; s.toastT = 4; }
