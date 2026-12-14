// Screenshot scenes (?shot=cover|fight|ledger|shop): real game states, posed
// mid-action so the four frames together show the whole loop — the bobber
// dive and strike window, the fight and its telegraph, the day ledger, and
// the tackle shop. Each scene sits in the tide phase that favours its spot,
// so the tide chip and the 🌊 tab marker read in every frame. Each is a
// state the game itself reaches in play.
import { SPECIES, LURES } from "./species.js";
import { spawnAmbient, recordCatch, makeCatch, depthY, strikeMultiplier } from "./state.js";

const byId = (id) => SPECIES.find((sp) => sp.id === id);

function seedDay(s) {
  s.phase = "aim"; s.coins = 186; s.score = 412;
  // A believable day so far, strike grades and streak included: the ledger
  // shows what fast hooksets were worth, not just weights and coins.
  const plan = [
    ["sprat", 0.62, "Good", 1, "Lantern Dock", "Dawn", "Low"], ["perch", 1.84, "Perfect", 2, "Reed Maze", "Morning", "Flood"],
    ["trout", 2.41, "Late", 0, "Reed Maze", "Dawn", "Ebb"], ["koi", 3.18, "Good", 1, "Lantern Dock", "Dusk", "Low"],
    ["goby", 0.94, "Perfect", 2, "Lantern Dock", "Lantern Night", "Low"], ["pike", 4.62, "Perfect", 3, "Reed Maze", "Dusk", "Flood"],
  ];
  for (const [id, kg, grade, streak, spot, time, tide] of plan) {
    const strike = { grade, streak, mult: strikeMultiplier(streak, grade) };
    const c = makeCatch(s, byId(id), 0.9, strike);
    c.kg = kg; c.coins = Math.round(kg * c.sp.value * 1.5 * strike.mult);
    c.spot = spot; c.time = time; c.tide = tide;
    recordCatch(s, c);
  }
  s.coins = 186; s.score = 486; s.questsDone.add("first"); s.questsDone.add("five");
  s.strikeStreak = 3; s.bestStreak = 3;
  // Tournament arc mid-day: Bronze banked, Silver (600) in reach, and spot
  // mastery stars earned at the dock and reeds show on the tabs.
  s.earned = 512; s.tournamentTier = 1; s.spotCatches = [3, 4, 1];
}

function hook(s, id, x, depth, tension, surge) {
  const sp = byId(id);
  s.phase = "fight"; s.tension = tension;
  s.hooked = {
    sp, x, y: depthY(depth), depth, dir: -1, size: Math.min(196, 92 + Math.sqrt(sp.kg[1]) * 22),
    dist: (x - 300) / 38, stamina: sp.stamina * 0.55, maxStamina: sp.stamina,
    surge, surgeT: 0.5, pullPhase: 1.2, tilt: 0.3, quality: 0.88, zoneT: 4, fightT: 7,
    strike: { grade: "Perfect", streak: 4, mult: strikeMultiplier(4, "Perfect") },
    warn: surge <= 0, restT: 0, resting: false,
  };
  s.lurePos = { x, y: depthY(depth) };
}

export function applyShot(s, name) {
  seedDay(s);
  if (name === "cover") {
    // The legendary encounter: lantern night, bay mist, the Pale Leviathan
    // on the line in the Deep Channel — tension in the green, its dive tell
    // showing, the tournament bar and the coins on the line all readable
    // in one frame.
    s.spot = 2; s.timeIdx = 4; s.tideIdx = 2; s.weatherIdx = 3; s.lure = 3; s.luresOwned.add(3);
    s.gear = { rod: 1, reel: 1, line: 1 };
    spawnAmbient(s); hook(s, "levi", 905, 0.5, 0.58, 0);
    s.hooked.size = 238; s.hooked.tilt = 0.3;
    s.strikeStreak = 4; s.bestStreak = 4;
    s.encounter = byId("levi"); s.encounterT = 9;
    s.toast = ""; s.toastT = 0; s.message = ""; s.messageT = 0;
  } else if (name === "fight") {
    // The dive itself: bobber pulled under at dusk, an Ember Koi lunging at
    // the lure, and the strike needle still inside the Perfect window.
    s.spot = 0; s.timeIdx = 3; s.tideIdx = 0; s.weatherIdx = 1; s.lure = 2; s.luresOwned.add(2);
    spawnAmbient(s);
    s.phase = "bite"; s.biteFish = byId("koi"); s.biteT = 0.72;
    s.lureDepth = 0.34; s.lurePos = { x: 806, y: depthY(0.34) };
    s.ripples.push({ x: 806, age: 0.25, life: 1.4 }, { x: 806, age: 0.7, life: 1.4 });
    s.message = ""; s.messageT = 0;
  } else if (name === "ledger") {
    s.spot = 1; s.timeIdx = 1; s.tideIdx = 1; s.weatherIdx = 2;
    spawnAmbient(s); s.phase = "ledger";
    s.lurePos = { x: 760, y: depthY(0.5) };
  } else if (name === "shop") {
    s.spot = 0; s.timeIdx = 4; s.tideIdx = 0; s.weatherIdx = 3; s.coins = 342;
    s.gear = { rod: 1, reel: 0, line: 1 }; s.shopSel = 0;
    spawnAmbient(s); s.phase = "shop";
    s.lurePos = { x: 700, y: depthY(0.65) };
  }
  s.t = 12.4;
  return s;
}
export { LURES };
