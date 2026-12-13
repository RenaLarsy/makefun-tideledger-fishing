// Interface: top bar, spot tabs, power and tension meters, catch card,
// the day ledger (log + species journal) and the tackle shop.
import { W, H, spotOf, timeOf, weatherOf, lureOf, tensionZone } from "./state.js";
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
  text(ctx, `Day ${s.day} · ${timeOf(s).name} · ${weatherOf(s).name}`, 226, 39, 18, "#cfe6f2");
  text(ctx, `🪙 ${s.coins}`, 700, 39, 21, "#ffd166", "center", 800);
  text(ctx, `🐟 Caught ${s.catches}`, 838, 39, 19, "#f4ecd8", "center");
  text(ctx, `★ Score ${s.score}`, 1002, 39, 19, "#f4ecd8", "center");
  text(ctx, s.paused ? "❚❚ PAUSED" : "J ledger · B shop · H help", 1246, 39, 15, "#9fc3d8", "right");
  // spot tabs
  SPOTS.forEach((sp, i) => {
    const x = 14 + i * 232, active = s.spot === i;
    ctx.beginPath(); ctx.roundRect(x, 76, 220, 44, 12);
    ctx.fillStyle = active ? "rgba(255,209,102,0.94)" : "rgba(10,26,40,0.72)"; ctx.fill();
    text(ctx, `${i + 1}  ${sp.name}`, x + 110, 98, 18, active ? "#243447" : "#e8f2f8", "center", 800);
  });
  // lure chip + next quest
  panel(ctx, W - 424, 128, 410, 40, 12);
  text(ctx, `Lure: ${lureOf(s).name}  (Q to swap)`, W - 219, 148, 16, "#ffe9b0", "center");
  const q = QUESTS.find((qq) => !s.questsDone.has(qq.id));
  if (q) {
    panel(ctx, W - 424, 76, 410, 44, 12);
    text(ctx, `Quest: ${q.text}  ·  +${q.reward}🪙`, W - 219, 98, 16.5, "#ffe9b0", "center");
  }
  if (s.messageT > 0) {
    ctx.globalAlpha = clamp(s.messageT, 0, 1);
    panel(ctx, W / 2 - 360, H - 74, 720, 52, 14);
    text(ctx, s.message, W / 2, H - 48, 19, "#fff6dd", "center", 700);
    ctx.globalAlpha = 1;
  }
  if (s.toastT > 0) {
    ctx.globalAlpha = clamp(s.toastT, 0, 1);
    panel(ctx, W / 2 - 300, 132, 600, 46, 14);
    text(ctx, s.toast, W / 2, 155, 19, "#ffd166", "center", 800);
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
  const x = W / 2 - 300, y = H - 128, w = 600, [lo, hi] = tensionZone(s);
  panel(ctx, x - 20, y - 58, w + 40, 118, 16);
  const label = h.surge > 0 ? "⚠ IT SURGES — ease off!" : s.tension > hi ? "TOO TIGHT — release!" : s.tension < lo ? "TOO SLACK — hold to reel!" : "Perfect tension — keep it there!";
  text(ctx, `${h.sp.name} · ${label}`, W / 2, y - 34, 20, h.surge > 0 ? "#ff9d8a" : "#ffe9b0", "center", 800);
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
  panel(ctx, x - 34, y0 - 44, 96, y1 - y0 + 84, 14);
  text(ctx, "DEPTH", x + 14, y0 - 24, 14, "#ffe9b0", "center", 800);
  ctx.beginPath(); ctx.roundRect(x, y0, 16, y1 - y0, 8);
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
  const [dLo, dHi] = SPOTS[s.spot].depth;
  ctx.beginPath(); ctx.roundRect(x, y0 + dLo * (y1 - y0), 16, (dHi - dLo) * (y1 - y0), 8);
  ctx.fillStyle = "rgba(110,220,140,0.55)"; ctx.fill();
  const ly = y0 + s.lureDepth * (y1 - y0);
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(x + 8, ly, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = "#243447"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `${(s.lureDepth * 9).toFixed(1)}m`, x + 14, y1 + 24, 15, "#ffe9b0", "center", 800);
  text(ctx, "W/S", x + 14, y1 + 44 - 84 + 84, 12, "#9fc3d8", "center");
}

export function drawBitePrompt(ctx, s) {
  const pulse = 1 + Math.sin(s.t * 18) * 0.07;
  ctx.save(); ctx.translate(W / 2, 210); ctx.scale(pulse, pulse);
  panel(ctx, -190, -40, 380, 80, 18);
  text(ctx, "❗ BITE!  Press SPACE / click!", 0, 0, 27, "#ffd166", "center", 900);
  ctx.restore();
}

export function drawTitle(ctx, s) {
  ctx.fillStyle = "rgba(6,18,32,0.42)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 420, 108, 840, 452, 24);
  text(ctx, "TIDELEDGER", W / 2, 178, 64, "#ffd166", "center", 900);
  text(ctx, "a day of fishing on Glasswater Bay", W / 2, 228, 24, "#cfe6f2", "center");
  const lines = [
    "🎣  Hold SPACE / mouse to charge the cast, release in the gold.",
    "🪱  Sink the lure with W/S or mouse — match the depth fish feed at.",
    "❗  When the bobber dives, strike fast. Then hold & release to keep",
    "      line tension in the green while the fish surges and tires.",
    "🌅  Spots, time of day and weather change who is hungry. Sell the",
    "      day in the ledger (J), upgrade gear in the shop (B).",
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2 - 330, 282 + i * 34, 19.5, "#f4ecd8"));
  const pulse = 0.75 + Math.sin(s.t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, "Press SPACE or click to start fishing", W / 2, 522, 25, "#ffd166", "center", 900);
  ctx.globalAlpha = 1;
}

export function drawHelp(ctx, s) {
  ctx.fillStyle = "rgba(6,18,32,0.55)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 430, 92, 860, 536, 22);
  text(ctx, "How to fish Glasswater Bay", W / 2, 140, 32, "#ffd166", "center", 900);
  const rows = [
    ["Cast", "Hold SPACE / mouse / touch, release in the gold band. Too weak plops short; full power overshoots into snags."],
    ["Depth", "While waiting, W/S, ↑/↓ or mouse Y moves the lure. Watch cruising fish: their depth is the hint."],
    ["Bite", "Nibbles tease first. On the big dive (❗), strike within a heartbeat or it spits the hook."],
    ["Fight", "Hold to reel (tension rises), release to give line. Green zone tires the fish and gains metres."],
    ["Surges", "A hooked fish telegraphs a surge — ease off, or the line snaps. Long slack lets it shake free."],
    ["Spots", "1 Lantern Dock (shallows) · 2 Reed Maze (mid) · 3 Deep Channel (heavy fish, deep lure)."],
    ["Day", "Each cast moves time on: dawn → morning → noon → dusk → lantern night. Weather rolls in too."],
    ["Ledger/Shop", "J: catch log + species journal. B: rods, reels, line, lures. Q swaps lure. P pause, M mute."],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 390, 196 + i * 50, 19, "#ffd166", "left", 800);
    text(ctx, v, W / 2 - 252, 196 + i * 50, 17.5, "#f4ecd8");
  });
  text(ctx, "Press H or SPACE to return to the water", W / 2, 606, 19, "#9fc3d8", "center");
}

export function drawCatchCard(ctx, s) {
  const c = s.lastCatch; if (!c) return;
  ctx.fillStyle = "rgba(6,18,32,0.38)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 120, 720, 440, 24);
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
  text(ctx, `${c.sp.rarity} · ${c.kg.toFixed(2)} kg · ${c.spot} at ${c.time.toLowerCase()}`, W / 2, 462, 20, "#cfe6f2", "center");
  text(ctx, `Sold for 🪙 ${c.coins}${c.clean > 1 ? `  (clean-fight bonus ×${c.clean})` : ""}   ·   Day total: ${s.catches} fish, 🪙 ${s.earned} earned`, W / 2, 498, 19, "#ffe9b0", "center", 700);
  text(ctx, "SPACE / click to cast again · J ledger · B shop", W / 2, 536, 17, "#9fc3d8", "center");
}

export function drawLedger(ctx, s) {
  ctx.fillStyle = "rgba(6,18,32,0.6)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 90, 84, W - 180, H - 150, 22);
  text(ctx, `📒 Day ${s.day} Ledger — what the day was worth`, W / 2, 128, 30, "#ffd166", "center", 900);
  text(ctx, `${s.catches} fish landed · 🪙 ${s.earned} earned · heaviest ${s.heaviest.toFixed(2)} kg · score ★ ${s.score} · purse 🪙 ${s.coins}`, W / 2, 164, 19, "#cfe6f2", "center");
  // left: catch log
  text(ctx, "Catch log", 150, 206, 21, "#ffe9b0", "left", 800);
  if (!s.log.length) text(ctx, "Nothing yet — the bay is waiting.", 150, 242, 17, "#9fc3d8");
  s.log.slice(0, 9).forEach((c, i) => {
    const y = 240 + i * 40;
    drawFish(ctx, c.sp, 196, y, 74, 1, s.t + i, {});
    text(ctx, `${c.sp.name}`, 248, y - 8, 17.5, RARITY_COLOR[c.sp.rarity], "left", 700);
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.spot} · ${c.time}`, 248, y + 13, 14.5, "#9fc3d8");
    text(ctx, `🪙 ${c.coins}`, 640, y, 18, "#ffd166", "right", 800);
  });
  // right: species journal
  text(ctx, `Species journal  ${Object.keys(s.journal).length}/${SPECIES.length}`, 700, 206, 21, "#ffe9b0", "left", 800);
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 700 + col * 262, y = 244 + row * 62, j = s.journal[sp.id];
    ctx.beginPath(); ctx.roundRect(x, y - 26, 248, 54, 10);
    ctx.fillStyle = j ? "rgba(255,209,102,0.13)" : "rgba(255,255,255,0.05)"; ctx.fill();
    if (j) drawFish(ctx, sp, x + 44, y, 66, 1, s.t + i * 2, {});
    else text(ctx, "?", x + 44, y, 26, "#5d7d94", "center", 900);
    text(ctx, j ? sp.name : "Undiscovered", x + 88, y - 9, 15, j ? RARITY_COLOR[sp.rarity] : "#5d7d94", "left", 700);
    text(ctx, j ? `${sp.rarity} · ×${j.count} · best ${j.best.toFixed(2)}kg` : `${sp.rarity} · ${sp.spots.join("/")}`, x + 88, y + 12, 12.5, "#9fc3d8");
  });
  // quests row
  const done = QUESTS.filter((q) => s.questsDone.has(q.id)).length;
  text(ctx, `Quests complete: ${done}/${QUESTS.length}   ·   Press J / SPACE to return`, W / 2, H - 96, 17, "#9fc3d8", "center");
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
