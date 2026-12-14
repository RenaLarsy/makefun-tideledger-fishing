// Interface: top bar, spot tabs, power and tension meters, catch card,
// the day ledger (log + species journal) and the tackle shop.
import { W, H, spotOf, timeOf, weatherOf, lureOf, tideOf, nextTideOf, tideFavours, tideFavouredSpot, tensionZone, fightStyleOf, strikeMultiplier, tournamentOf, masteryOf, valueOnLine, BITE_WINDOW, PERFECT_WINDOW, GOOD_WINDOW } from "./state.js";
import { SPOTS, SPECIES, LURES, UPGRADES, QUESTS, RARITY_COLOR, RARITY_ORDER } from "./species.js";
import { drawFish } from "./fish-art.js";
import { clamp } from "./random.js";

const FONT = "'Trebuchet MS','Segoe UI',system-ui,sans-serif";
export function panel(ctx, x, y, w, h, r = 16) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = "rgba(10,26,40,0.82)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.5)"; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, str, x, y, size = 17, color = "#f4ecd8", align = "left", weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, s) {
  panel(ctx, 14, 12, W - 28, 54, 14);
  text(ctx, "TIDELEDGER", 34, 39, 24, "#ffd166", "left", 800);
  text(ctx, `Day ${s.day} · ${timeOf(s).name} · ${tideOf(s).icon} ${tideOf(s).name} tide · ${weatherOf(s).name}`, 226, 39, 16.5, "#cfe6f2");
  text(ctx, `🪙 ${s.coins}`, 700, 39, 21, "#ffd166", "center", 800);
  text(ctx, `🐟 Caught ${s.catches}`, 838, 39, 19, "#f4ecd8", "center");
  text(ctx, `★ Score ${s.score}`, 1002, 39, 19, "#f4ecd8", "center");
  text(ctx, s.paused ? "❚❚ PAUSED" : "J ledger · B shop · H help", 1246, 39, 15, "#9fc3d8", "right");
  // spot tabs
  SPOTS.forEach((sp, i) => {
    const x = 14 + i * 232, active = s.spot === i;
    ctx.beginPath(); ctx.roundRect(x, 76, 220, 44, 12);
    ctx.fillStyle = active ? "rgba(255,209,102,0.94)" : "rgba(10,26,40,0.72)"; ctx.fill();
    const stars = masteryOf(s, i).stars;
    const favoured = tideFavouredSpot(s) === i;
    text(ctx, `${i + 1}  ${sp.name}${stars ? `  ${"★".repeat(stars)}` : ""}`, x + (favoured ? 96 : 110), 98, favoured ? 16.5 : 18, active ? "#243447" : "#e8f2f8", "center", 800);
    if (favoured) {
      // Tide marker on the favoured spot's tab: a wave badge, so where the
      // tide wants you is readable before any text is parsed.
      ctx.beginPath(); ctx.arc(x + 200, 98, 15, 0, 7);
      ctx.fillStyle = "#1d6f8e"; ctx.fill();
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, "🌊", x + 200, 99, 15, "#fff", "center", 800);
    }
  });
  // Second row, four chips: strike streak, tide, tournament, lure.
  // strike-streak chip: what the next landed fish will sell for
  panel(ctx, 14, 126, 272, 38, 12);
  const nextMult = strikeMultiplier(s.strikeStreak + 1, "Good");
  text(ctx, s.strikeStreak > 0
    ? `🔥 Streak ${s.strikeStreak} · next sale ×${nextMult.toFixed(2)}`
    : "🎯 Strike fast to start a streak", 150, 145, 15.5, s.strikeStreak > 0 ? "#ffb37c" : "#cfe6f2", "center", 800);
  // Tide chip: phase, the spot it favours (+15%), and what turns next.
  const tide = tideOf(s), nextTide = nextTideOf(s);
  const tideSpotShort = ["Dock", "Reeds", "Channel"][tideFavouredSpot(s)];
  panel(ctx, 294, 126, 300, 38, 12);
  text(ctx, `🌊 ${tide.name} tide → ${tideSpotShort} +15% · next ${nextTide.name}`,
    444, 145, 14.5, tideFavours(s) ? "#ffd166" : "#cfe6f2", "center", 800);
  // Lantern Tournament bar: the day's arc, always visible — earned coins
  // fill it toward the next medal and its bonus purse.
  const tour = tournamentOf(s);
  panel(ctx, 602, 126, 340, 38, 12);
  if (tour.tier) {
    text(ctx, `🏆 ${tour.tier.medal}  🪙${s.earned}/${tour.tier.goal}  (+${tour.tier.bonus})`, 772, 140, 15.5, "#ffe9b0", "center", 800);
    ctx.beginPath(); ctx.roundRect(622, 152, 300, 7, 4); ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
    ctx.beginPath(); ctx.roundRect(622, 152, 300 * tour.frac, 7, 4); ctx.fillStyle = "#ffd166"; ctx.fill();
  } else {
    text(ctx, `🏆 LANTERN CHAMPION — 🪙${s.earned}`, 772, 145, 16, "#ffd166", "center", 900);
  }
  // lure chip + next quest
  panel(ctx, 950, 126, 316, 38, 12);
  text(ctx, `Lure: ${lureOf(s).name}  (Q)`, 1108, 145, 15.5, "#ffe9b0", "center");
  const q = QUESTS.find((qq) => !s.questsDone.has(qq.id));
  if (q) {
    panel(ctx, W - 424, 76, 410, 44, 12);
    text(ctx, `Quest: ${q.text}  ·  +${q.reward}🪙`, W - 219, 98, 16.5, "#ffe9b0", "center");
  }
  // The fight meter and bite prompt own the bottom/centre while they are up,
  // so the message line steps aside instead of stacking over them.
  if (s.messageT > 0 && s.phase !== "fight" && s.phase !== "bite") {
    ctx.globalAlpha = clamp(s.messageT, 0, 1);
    panel(ctx, W / 2 - 360, H - 74, 720, 52, 14);
    text(ctx, s.message, W / 2, H - 48, 19, "#fff6dd", "center", 700);
    ctx.globalAlpha = 1;
  }
  if (s.encounterT > 0 && s.encounter) {
    // Legendary encounter banner: rarity, name and what is on the line.
    ctx.globalAlpha = clamp(s.encounterT, 0, 1);
    panel(ctx, W / 2 - 330, 172, 660, 58, 16);
    text(ctx, `✦ ${s.encounter.rarity.toUpperCase()} ENCOUNTER — ${s.encounter.name} ✦`, W / 2, 193, 21, RARITY_COLOR[s.encounter.rarity], "center", 900);
    text(ctx, `On the line: ≈ 🪙 ${valueOnLine(s, s.hooked)}  ·  land it for the tournament`, W / 2, 216, 15.5, "#ffe9b0", "center", 700);
    ctx.globalAlpha = 1;
  } else if (s.toastT > 0) {
    ctx.globalAlpha = clamp(s.toastT, 0, 1);
    panel(ctx, W / 2 - 270, 180, 540, 46, 14);
    text(ctx, s.toast, W / 2, 203, 18, "#ffd166", "center", 800);
    ctx.globalAlpha = 1;
  }
}

export function drawPowerMeter(ctx, s) {
  const x = W / 2 - 240, y = H - 150, w = 480;
  panel(ctx, x - 18, y - 44, w + 36, 92, 16);
  text(ctx, "CAST POWER — release in the gold!", W / 2, y - 22, 19, "#ffe9b0", "center", 800);
  ctx.beginPath(); ctx.roundRect(x, y, w, 26, 13); ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#57b8c9"); grad.addColorStop(0.72, "#ffd166"); grad.addColorStop(1, "#e4572e");
  ctx.beginPath(); ctx.roundRect(x, y, w * clamp(s.power, 0, 1), 26, 13); ctx.fillStyle = grad; ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(x + w * 0.72 - 2, y - 5, 4, 36);
  ctx.fillRect(x + w * 0.9 - 2, y - 5, 4, 36);
}

export function drawTensionMeter(ctx, s) {
  const h = s.hooked; if (!h) return;
  const x = W / 2 - 300, y = H - 104, w = 600, [lo, hi] = tensionZone(s);
  const style = fightStyleOf(h.sp);
  panel(ctx, x - 20, y - 86, w + 40, 146, 16);
  const label = h.surge > 0 ? "⚠ IT SURGES — ease off!"
    : h.warn ? `⚠ ${style.tell}…`
    : h.resting ? "It rests after the dash — reel hard, now!"
    : s.tension > hi ? "TOO TIGHT — release!"
    : s.tension < lo ? "TOO SLACK — hold to reel!"
    : "Perfect tension — keep it there!";
  text(ctx, `${h.sp.name} · ${label}`, W / 2, y - 62, 19, h.surge > 0 || h.warn ? "#ff9d8a" : h.resting ? "#a8e6a1" : "#ffe9b0", "center", 800);
  const strikeNote = h.strike ? ` · ${h.strike.grade} strike ×${h.strike.mult.toFixed(2)}` : "";
  text(ctx, `${style.icon} ${style.label}${strikeNote} · on the line ≈ 🪙 ${valueOnLine(s, h)}`, W / 2, y - 36, 15.5, "#cfe6f2", "center", 700);
  ctx.beginPath(); ctx.roundRect(x, y, w, 30, 15); ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + w * lo, y, w * (hi - lo), 30, 8); ctx.fillStyle = "rgba(110,220,140,0.85)"; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + w * 0.9, y, w * 0.1, 30, 8); ctx.fillStyle = "rgba(228,87,46,0.9)"; ctx.fill();
  const nx = x + w * clamp(s.tension, 0, 1);
  ctx.fillStyle = "#fff"; ctx.beginPath();
  ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 24); ctx.lineTo(nx + 9, y - 24); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y - 6, 5, 42);
  // fish stamina + distance
  text(ctx, "Fish stamina", x, y + 46, 15, "#cfe6f2");
  ctx.beginPath(); ctx.roundRect(x + 112, y + 38, 220, 14, 7); ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + 112, y + 38, 220 * clamp(h.stamina / h.maxStamina, 0, 1), 14, 7); ctx.fillStyle = "#6db3f2"; ctx.fill();
  text(ctx, `Distance ${Math.max(0, h.dist).toFixed(1)} m`, x + w, y + 46, 16, "#ffe9b0", "right", 700);
}

// Depth gauge while waiting: where the lure hangs vs where this spot's fish feed.
export function drawDepthGauge(ctx, s) {
  const x = W - 86, y0 = 210, y1 = 560;
  panel(ctx, x - 34, y0 - 44, 96, y1 - y0 + 98, 14);
  text(ctx, `${tideOf(s).icon} DEPTH`, x + 14, y0 - 24, 13, "#ffe9b0", "center", 800);
  ctx.beginPath(); ctx.roundRect(x, y0, 16, y1 - y0, 8);
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
  // The green feeding band rides the tide's depth shift with the fish.
  const shift = tideOf(s).depthShift;
  const dLo = clamp(SPOTS[s.spot].depth[0] + shift, 0, 1), dHi = clamp(SPOTS[s.spot].depth[1] + shift, 0, 1);
  ctx.beginPath(); ctx.roundRect(x, y0 + dLo * (y1 - y0), 16, Math.max(8, (dHi - dLo) * (y1 - y0)), 8);
  ctx.fillStyle = "rgba(110,220,140,0.55)"; ctx.fill();
  const ly = y0 + s.lureDepth * (y1 - y0);
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(x + 8, ly, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = "#243447"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `${(s.lureDepth * 9).toFixed(1)}m`, x + 14, y1 + 22, 15, "#ffe9b0", "center", 800);
  text(ctx, "W/S", x + 14, y1 + 42, 12, "#9fc3d8", "center");
}

export function drawBitePrompt(ctx, s) {
  const pulse = 1 + Math.sin(s.t * 18) * 0.05;
  const elapsed = clamp(BITE_WINDOW - s.biteT, 0, BITE_WINDOW);
  ctx.save(); ctx.translate(W / 2, 216); ctx.scale(pulse, pulse);
  panel(ctx, -270, -52, 540, 104, 18);
  text(ctx, "❗ BITE!  STRIKE — SPACE / click!", 0, -26, 28, "#ffd166", "center", 900);
  // Timing bar: the needle sweeps Perfect (gold) → Good (green) → Late (red).
  // Strike in the gold to build the streak that raises the sale price.
  const bx = -230, bw = 460, by = 2;
  const zones = [
    [0, PERFECT_WINDOW / BITE_WINDOW, "#ffd166", "PERFECT"],
    [PERFECT_WINDOW / BITE_WINDOW, GOOD_WINDOW / BITE_WINDOW, "#6fdc8c", "GOOD"],
    [GOOD_WINDOW / BITE_WINDOW, 1, "#e4572e", "LATE"],
  ];
  for (const [a, b, col, name] of zones) {
    ctx.beginPath(); ctx.roundRect(bx + bw * a + 1, by, bw * (b - a) - 2, 18, 6);
    ctx.fillStyle = col; ctx.fill();
    text(ctx, name, bx + bw * (a + b) / 2, by + 34, 13.5, col, "center", 900);
  }
  const nx = bx + bw * (elapsed / BITE_WINDOW);
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.moveTo(nx, by - 4); ctx.lineTo(nx - 8, by - 18); ctx.lineTo(nx + 8, by - 18); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, by - 4, 4, 26);
  ctx.restore();
}

export function drawTitle(ctx, s) {
  ctx.fillStyle = "rgba(6,18,32,0.42)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 420, 92, 840, 492, 24);
  text(ctx, "TIDELEDGER", W / 2, 156, 64, "#ffd166", "center", 900);
  text(ctx, "a day of fishing on Glasswater Bay", W / 2, 204, 24, "#cfe6f2", "center");
  const lines = [
    "🎣  Hold SPACE / mouse to charge the cast, release in the gold.",
    "🪱  Sink the lure with W/S or mouse — match the depth fish feed at.",
    "❗  When the bobber dives, strike in the gold for a Perfect hookset:",
    "      streaks of fast strikes raise what every catch sells for.",
    "🎣  Then hold & release to keep tension in the green. Steady pullers,",
    "      dash-and-rest fish and deep divers each surge their own way —",
    "      read the tell above the fish before the surge lands.",
    "🌅  Spots, time of day and weather change who is hungry. Sell the",
    "      day in the ledger (J), upgrade gear in the shop (B).",
    "🌊  The tide turns every cast — Low, Flood, High, Ebb — favouring a",
    "      spot (+15%), shifting feeding depth and moving the waterline.",
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2 - 330, 240 + i * 29, 19, "#f4ecd8"));
  const pulse = 0.75 + Math.sin(s.t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, "Press SPACE or click to start fishing", W / 2, 548, 25, "#ffd166", "center", 900);
  ctx.globalAlpha = 1;
}

export function drawHelp(ctx, s) {
  ctx.fillStyle = "rgba(6,18,32,0.55)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 430, 80, 860, 560, 22);
  text(ctx, "How to fish Glasswater Bay", W / 2, 126, 32, "#ffd166", "center", 900);
  const rows = [
    ["Cast", "Hold SPACE / mouse / touch, release in the gold band. Too weak plops short; full power overshoots into snags."],
    ["Depth", "While waiting, W/S, ↑/↓ or mouse Y moves the lure. Watch cruising fish: their depth is the hint."],
    ["Bite", "Nibbles tease first. On the dive (❗) the needle sweeps Perfect → Good → Late: strike in the gold."],
    ["Streak", "Perfect/Good strikes build a streak (+8% sale each, Perfect ×1.15 more). Late, a miss or a lost fish ends it."],
    ["Fight", "Hold to reel (tension rises), release to give line. Green zone tires the fish and gains metres."],
    ["Styles", "Steady pullers surge long; dash-and-rest fish burst then rest (reel hard!); deep divers pull harder deep."],
    ["Surges", "Every surge is telegraphed ¾s ahead — read the tell, ease off, or the line snaps. Slack shakes it free."],
    ["Spots", "1 Lantern Dock (shallows) · 2 Reed Maze (mid) · 3 Deep Channel (heavy fish, deep lure)."],
    ["Day", "Each cast moves time on: dawn → morning → noon → dusk → lantern night. Weather rolls in too."],
    ["Tide", "Low → Flood → High → Ebb, one phase per cast. Each favours a spot (🌊 tab, faster bites, +15% sale), shifts feeding depth, and moves the waterline — move with it."],
    ["Tournament", "Every coin earned fills the Lantern Tournament bar: Bronze 250, Silver 600, Gold 1200 — each pays a purse."],
    ["Mastery", "Landing fish at a spot earns mastery stars there (+5/12/22% sale). Epic/Legendary hookups are encounters."],
    ["Ledger/Shop", "J: catch log + species journal. B: rods, reels, line, lures. Q swaps lure. P pause, M mute."],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 390, 168 + i * 34, 18.5, "#ffd166", "left", 800);
    text(ctx, v, W / 2 - 252, 168 + i * 34, 15.5, "#f4ecd8");
  });
  text(ctx, "Press H or SPACE to return to the water", W / 2, 612, 19, "#9fc3d8", "center");
}

export function drawCatchCard(ctx, s) {
  const c = s.lastCatch; if (!c) return;
  ctx.fillStyle = "rgba(6,18,32,0.38)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 96, 720, 536, 24);
  text(ctx, c.isRecord ? "✦ NEW RECORD ✦" : "CAUGHT!", W / 2, 168, 30, "#ffd166", "center", 900);
  // water window with the fish, big
  ctx.save();
  ctx.beginPath(); ctx.roundRect(W / 2 - 310, 196, 620, 190, 16); ctx.clip();
  const g = ctx.createLinearGradient(0, 196, 0, 386);
  g.addColorStop(0, "#57b8c9"); g.addColorStop(1, "#0e3550");
  ctx.fillStyle = g; ctx.fillRect(W / 2 - 310, 196, 620, 190);
  for (let i = 0; i < 14; i++) { ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.beginPath(); ctx.arc(W / 2 - 280 + (i * 47) % 560, 220 + ((i * 61 + s.t * 30) % 150), 2.4, 0, 7); ctx.fill(); }
  drawFish(ctx, c.sp, W / 2, 292 + Math.sin(s.t * 3) * 6, 340, 1, s.t, { openMouth: true, glow: RARITY_COLOR[c.sp.rarity] });
  ctx.restore();
  text(ctx, c.sp.name, W / 2, 424, 36, RARITY_COLOR[c.sp.rarity], "center", 900);
  text(ctx, `${c.sp.rarity} · ${c.kg.toFixed(2)} kg · ${c.spot} at ${c.time.toLowerCase()}${c.tide ? ` · 🌊 ${c.tide} tide` : ""}`, W / 2, 458, 20, "#cfe6f2", "center");
  // Valuation breakdown: every multiplier that built the price, priced —
  // clean fight, strike streak, mastery and the tide's +15% included.
  const rows = c.breakdown && c.breakdown.length ? c.breakdown : [[`${c.kg.toFixed(2)} kg`, c.coins]];
  rows.forEach(([label, amt], i) => {
    const y = 484 + i * 23;
    text(ctx, label, W / 2 - 250, y, 16, "#cfe6f2", "left", 600);
    text(ctx, `${i === 0 ? "" : "+"}🪙 ${amt}`, W / 2 + 250, y, 16, "#ffd166", "right", 800);
  });
  const totalY = 484 + rows.length * 23 + 8;
  text(ctx, `Sold for 🪙 ${c.coins}   ·   Day: ${s.catches} fish, 🪙 ${s.earned} earned`, W / 2, totalY, 19, "#ffe9b0", "center", 800);
  text(ctx, "SPACE / click to cast again · J ledger · B shop", W / 2, totalY + 30, 16, "#9fc3d8", "center");
}

export function drawLedger(ctx, s) {
  ctx.fillStyle = "rgba(6,18,32,0.6)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 90, 84, W - 180, H - 150, 22);
  text(ctx, `📒 Day ${s.day} Ledger — what the day was worth`, W / 2, 128, 30, "#ffd166", "center", 900);
  text(ctx, `${s.catches} fish landed · 🪙 ${s.earned} earned · heaviest ${s.heaviest.toFixed(2)} kg · best strike streak 🔥 ${s.bestStreak} · score ★ ${s.score}`, W / 2, 160, 19, "#cfe6f2", "center");
  text(ctx, `${tideOf(s).icon} ${tideOf(s).name} tide now — favours ${SPOTS[tideFavouredSpot(s)].name} (+15% sale, faster bites) · next ${nextTideOf(s).name} tide`, W / 2, 186, 16.5, "#ffd166", "center", 700);
  // left: catch log
  text(ctx, "Catch log", 150, 216, 21, "#ffe9b0", "left", 800);
  if (!s.log.length) text(ctx, "Nothing yet — the bay is waiting.", 150, 252, 17, "#9fc3d8");
  s.log.slice(0, 9).forEach((c, i) => {
    const y = 250 + i * 40;
    drawFish(ctx, c.sp, 196, y, 74, 1, s.t + i, {});
    text(ctx, `${c.sp.name}`, 248, y - 8, 17.5, RARITY_COLOR[c.sp.rarity], "left", 700);
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.spot} · ${c.time}${c.tide ? ` · 🌊 ${c.tide}` : ""}${c.strikeGrade ? ` · ${c.strikeGrade} ×${c.strikeMult.toFixed(2)}` : ""}`, 248, y + 13, 14.5, "#9fc3d8");
    text(ctx, `🪙 ${c.coins}`, 640, y, 18, "#ffd166", "right", 800);
  });
  // right: species journal
  text(ctx, `Species journal  ${Object.keys(s.journal).length}/${SPECIES.length}`, 700, 216, 21, "#ffe9b0", "left", 800);
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 700 + col * 262, y = 252 + row * 60, j = s.journal[sp.id];
    ctx.beginPath(); ctx.roundRect(x, y - 26, 248, 54, 10);
    ctx.fillStyle = j ? "rgba(255,209,102,0.13)" : "rgba(255,255,255,0.05)"; ctx.fill();
    if (j) drawFish(ctx, sp, x + 44, y, 66, 1, s.t + i * 2, {});
    else text(ctx, "?", x + 44, y, 26, "#5d7d94", "center", 900);
    text(ctx, j ? sp.name : "Undiscovered", x + 88, y - 9, 15, j ? RARITY_COLOR[sp.rarity] : "#5d7d94", "left", 700);
    text(ctx, j ? `${sp.rarity} · ×${j.count} · best ${j.best.toFixed(2)}kg` : `${sp.rarity} · ${sp.spots.join("/")}`, x + 88, y + 12, 12.5, "#9fc3d8");
  });
  // quests row
  const done = QUESTS.filter((q) => s.questsDone.has(q.id)).length;
  const tour = tournamentOf(s);
  const masteryLine = SPOTS.map((sp, i) => `${sp.name} ${"★".repeat(masteryOf(s, i).stars) || "—"}`).join("  ·  ");
  text(ctx, tour.tier
    ? `🏆 Lantern Tournament: 🪙${s.earned}/${tour.tier.goal} to ${tour.tier.medal} (+${tour.tier.bonus})   ·   Mastery: ${masteryLine}`
    : `🏆 LANTERN CHAMPION 🪙${s.earned}   ·   Mastery: ${masteryLine}`, W / 2, H - 118, 16.5, "#ffe9b0", "center", 700);
  text(ctx, `Quests complete: ${done}/${QUESTS.length}   ·   Press J / SPACE to return`, W / 2, H - 92, 17, "#9fc3d8", "center");
}

export function drawShop(ctx, s) {
  ctx.fillStyle = "rgba(6,18,32,0.6)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 130, 84, W - 260, H - 150, 22);
  text(ctx, "🛒 Tackle Shop", W / 2, 128, 32, "#ffd166", "center", 900);
  text(ctx, `Purse 🪙 ${s.coins} · gear changes the cast, the fight and the safe zone`, W / 2, 164, 18, "#cfe6f2", "center");
  const rows = [];
  for (const up of UPGRADES) rows.push({ kind: "gear", up });
  for (const lu of LURES) rows.push({ kind: "lure", lu });
  rows.forEach((row, i) => {
    const y = 212 + i * 56, sel = s.shopSel === i;
    ctx.beginPath(); ctx.roundRect(190, y - 24, W - 380, 50, 12);
    ctx.fillStyle = sel ? "rgba(255,209,102,0.22)" : "rgba(255,255,255,0.05)"; ctx.fill();
    if (sel) { ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.stroke(); }
    if (row.kind === "gear") {
      const lvl = s.gear[row.up.id], maxed = lvl >= 3;
      text(ctx, `${row.up.name}: ${row.up.tiers[lvl]} ${"●".repeat(lvl)}${"○".repeat(3 - lvl)}`, 220, y - 7, 19, "#f4ecd8", "left", 800);
      text(ctx, row.up.note, 220, y + 14, 14.5, "#9fc3d8");
      text(ctx, maxed ? "MAX" : `Upgrade 🪙 ${row.up.costs[lvl + 1]}`, W - 220, y, 19, maxed ? "#7fd08a" : "#ffd166", "right", 800);
    } else {
      const owned = s.luresOwned.has(LURES.indexOf(row.lu)), equipped = s.lure === LURES.indexOf(row.lu);
      text(ctx, `Lure: ${row.lu.name}${equipped ? "  ✓ equipped" : ""}`, 220, y - 7, 19, "#f4ecd8", "left", 800);
      text(ctx, row.lu.note, 220, y + 14, 14.5, "#9fc3d8");
      text(ctx, owned ? (equipped ? "EQUIPPED" : "Equip") : `Buy 🪙 ${row.lu.cost}`, W - 220, y, 19, owned ? "#7fd08a" : "#ffd166", "right", 800);
    }
  });
  text(ctx, "↑/↓ choose · ENTER buy/equip · B / ESC back to the water", W / 2, H - 96, 17, "#9fc3d8", "center");
}

export { RARITY_ORDER };
