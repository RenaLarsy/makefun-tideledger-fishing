// Screenshot scenes (?shot=cover|fight|ledger|shop): real game states, posed mid-action
// so each frame shows the water, the line, the fish and what the day was worth.
import { SPECIES, LURES } from "./species.js";
import { spawnAmbient, recordCatch, makeCatch, depthY } from "./state.js";

const byId = (id) => SPECIES.find((sp) => sp.id === id);

function seedDay(s) {
  s.phase = "aim"; s.coins = 186; s.score = 412;
  const plan = [["sprat", 0.62], ["perch", 1.84], ["trout", 2.41], ["koi", 3.18], ["goby", 0.94], ["pike", 4.62]];
  for (const [id, kg] of plan) {
    const c = makeCatch(s, byId(id), 0.9);
    c.kg = kg; c.coins = Math.round(kg * c.sp.value * 1.5);
    recordCatch(s, c);
  }
  s.coins = 186; s.score = 486; s.questsDone.add("first"); s.questsDone.add("five");
}

function hook(s, id, x, depth, tension, surge) {
  const sp = byId(id);
  s.phase = "fight"; s.tension = tension;
  s.hooked = {
    sp, x, y: depthY(depth), depth, dir: -1, size: Math.min(196, 92 + Math.sqrt(sp.kg[1]) * 22),
    dist: (x - 300) / 38, stamina: sp.stamina * 0.55, maxStamina: sp.stamina,
    surge, surgeT: 2.4, pullPhase: 1.2, tilt: -0.18, quality: 0.88, zoneT: 4, fightT: 7,
  };
  s.lurePos = { x, y: depthY(depth) };
}

export function applyShot(s, name) {
  seedDay(s);
  if (name === "cover") {
    s.spot = 0; s.timeIdx = 3; s.weatherIdx = 1; s.lure = 2; s.luresOwned.add(2);
    spawnAmbient(s); hook(s, "koi", 830, 0.34, 0.55, 0);
    s.message = "Ember Koi on! Keep the tension in the green…"; s.messageT = 9;
  } else if (name === "fight") {
    s.spot = 2; s.timeIdx = 2; s.weatherIdx = 0; s.lure = 3; s.luresOwned.add(3);
    s.gear = { rod: 1, reel: 1, line: 1 };
    spawnAmbient(s); hook(s, "sturgeon", 880, 0.4, 0.8, 0.9);
    s.message = "It surges for the channel — ease off the reel!"; s.messageT = 9;
  } else if (name === "ledger") {
    s.spot = 1; s.timeIdx = 1; s.weatherIdx = 2;
    spawnAmbient(s); s.phase = "ledger";
    s.lurePos = { x: 760, y: depthY(0.5) };
  } else if (name === "shop") {
    s.spot = 0; s.timeIdx = 4; s.weatherIdx = 3; s.coins = 342;
    s.gear = { rod: 1, reel: 0, line: 1 }; s.shopSel = 0;
    spawnAmbient(s); s.phase = "shop";
    s.lurePos = { x: 700, y: depthY(0.65) };
  }
  s.t = 12.4;
  return s;
}
export { LURES };
