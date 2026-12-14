// Scene rendering: sky, water, dock, angler, rod and line, fish and weather.
// The bay changes with spot, time of day and weather, so where and when you fish reads at a glance.
import { W, H, WATER_Y, spotOf, timeOf, weatherOf, tideOf, depthY, fightStyleOf } from "./state.js";
import { drawFish } from "./fish-art.js";
import { clamp, lerp } from "./random.js";

export const ROD_TIP = { x: 268, y: 168 };
export { depthY };

function sky(ctx, s) {
  const time = timeOf(s);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y + 40);
  g.addColorStop(0, time.sky[0]); g.addColorStop(0.62, time.sky[1]); g.addColorStop(1, time.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 40);
  const sunX = 180 + time.sun * 920, sunY = WATER_Y - 46 - Math.sin(time.sun * Math.PI) * 168;
  if (time.id === "night") {
    ctx.fillStyle = "#f4ecd8"; ctx.beginPath(); ctx.arc(sunX, 92, 30, 0, 7); ctx.fill();
    ctx.fillStyle = time.sky[0]; ctx.beginPath(); ctx.arc(sunX + 14, 84, 26, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W, y = (i * 97) % 240;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(s.t * 1.4 + i));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, "rgba(255,236,190,0.95)"); glow.addColorStop(0.25, "rgba(255,205,140,0.5)"); glow.addColorStop(1, "rgba(255,205,140,0)");
    ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = "#fff3d0"; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  }
  // far hills, two parallax ridges
  for (const [base, amp, col] of [[WATER_Y - 58, 44, "rgba(70,90,120,0.45)"], [WATER_Y - 22, 30, "rgba(46,74,84,0.75)"]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, WATER_Y + 6);
    for (let x = 0; x <= W; x += 32) ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + base)) * amp - Math.sin(x * 0.011 + base * 2) * 9);
    ctx.lineTo(W, WATER_Y + 6); ctx.closePath(); ctx.fill();
  }
  // clouds drifting
  ctx.fillStyle = time.id === "night" ? "rgba(30,42,72,0.8)" : "rgba(255,255,255,0.75)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + s.t * (5 + i * 2)) % (W + 260)) - 130, cy = 168 + (i % 3) * 34;
    for (const [dx, dy, r] of [[0, 0, 34], [34, 6, 26], [-34, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, 7); ctx.fill();
    }
  }
  // birds
  ctx.strokeStyle = "rgba(30,40,60,0.7)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (const b of s.birds) {
    const flap = Math.sin(s.t * 9 + b.wob) * 5;
    ctx.beginPath();
    ctx.moveTo(b.x - 11, b.y + flap); ctx.quadraticCurveTo(b.x - 3, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 3, b.y - 4, b.x + 11, b.y + flap); ctx.stroke();
  }
}

function water(ctx, s) {
  const time = timeOf(s), spot = spotOf(s);
  // The tide moves the waterline itself: high water climbs the dock posts,
  // low water drops away and leaves a wet shore band showing.
  const surfaceY = WATER_Y + tideOf(s).waterOffset;
  s.surfaceY = surfaceY;
  const deep = ["#1d6f8e", "#175e63", "#0e3550"][spot.hue];
  const shallow = ["#57b8c9", "#4fae9b", "#2c6e8f"][spot.hue];
  if (tideOf(s).waterOffset > 0) {
    ctx.fillStyle = "rgba(196,170,120,0.85)";
    ctx.fillRect(0, WATER_Y - 4, W, tideOf(s).waterOffset + 4);
    ctx.fillStyle = "rgba(120,96,64,0.55)";
    ctx.fillRect(0, surfaceY - 5, W, 5);
  }
  const g = ctx.createLinearGradient(0, surfaceY, 0, H);
  g.addColorStop(0, shallow); g.addColorStop(0.35, deep); g.addColorStop(1, "#08263d");
  ctx.fillStyle = g; ctx.fillRect(0, surfaceY, W, H - surfaceY);
  // sun glitter path
  const sunX = 180 + time.sun * 920;
  ctx.fillStyle = time.id === "night" ? "rgba(220,230,255,0.16)" : "rgba(255,230,170,0.28)";
  for (let i = 0; i < 46; i++) {
    const y = surfaceY + 8 + i * 9, spread = 26 + i * 5.2;
    const x = sunX + Math.sin(i * 7.3 + s.t * 1.7) * spread * 0.55;
    ctx.fillRect(x - spread * 0.28, y, spread * 0.56, 2.4);
  }
  // god rays
  ctx.save(); ctx.globalAlpha = 0.1 * time.light; ctx.fillStyle = "#dff6ff";
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(s.t * 0.4 + i) * 22;
    ctx.beginPath(); ctx.moveTo(x, surfaceY); ctx.lineTo(x + 46, surfaceY); ctx.lineTo(x + 150, H); ctx.lineTo(x + 40, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // drifting plankton motes + rising bubble columns: the water is inhabited
  // even between fish, and the columns mark the deep spots at a glance.
  ctx.fillStyle = "rgba(220,245,255,0.5)";
  for (let i = 0; i < 70; i++) {
    const x = ((i * 179 + s.t * (6 + (i % 5) * 3)) % W), y = surfaceY + 24 + ((i * 83) % 330) + Math.sin(s.t + i) * 5;
    ctx.globalAlpha = 0.18 + 0.3 * Math.abs(Math.sin(s.t * 0.8 + i * 2.1));
    ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3) * 0.7, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(210,240,255,0.55)"; ctx.lineWidth = 1.3;
  for (const bx of [520, 880, 1140]) for (let i = 0; i < 6; i++) {
    const y = H - 30 - ((s.t * 34 + i * 58 + bx) % 330);
    ctx.beginPath(); ctx.arc(bx + Math.sin(s.t * 2 + i * 2.4) * 7, y, 2 + (i % 3), 0, 7); ctx.stroke();
  }
  // surface wave line
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = surfaceY + Math.sin(x * 0.028 + s.t * 2.2) * 3 + Math.sin(x * 0.009 - s.t) * 2;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // floor: sand, rocks, kelp
  ctx.fillStyle = "rgba(214,192,140,0.5)";
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 16 - Math.abs(Math.sin(x * 0.006)) * 22);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(46,130,90,0.8)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const x = 330 + i * 58 + ((i * 37) % 23), sway = Math.sin(s.t * 1.3 + i * 1.7) * 12, hh = 46 + (i % 4) * 22;
    ctx.beginPath(); ctx.moveTo(x, H - 8);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hh * 0.6, x + sway, H - hh); ctx.stroke();
  }
  ctx.fillStyle = "rgba(90,104,118,0.9)";
  for (let i = 0; i < 9; i++) {
    const x = 360 + i * 104 + ((i * 53) % 31);
    ctx.beginPath(); ctx.ellipse(x, H - 14, 26 + (i % 3) * 9, 13, 0, Math.PI, 7); ctx.fill();
  }
  // spot dressing
  if (spot.id === "reeds") {
    for (let i = 0; i < 26; i++) {
      const x = 560 + i * 27 + ((i * 41) % 17), sway = Math.sin(s.t * 1.6 + i) * 7, hh = 120 + (i % 5) * 26;
      ctx.strokeStyle = i % 3 ? "#3f7d4e" : "#5da463"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, surfaceY + 26); ctx.quadraticCurveTo(x + sway * 0.5, surfaceY - hh * 0.5, x + sway, surfaceY - hh); ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = "#7a4a2b"; ctx.beginPath(); ctx.ellipse(x + sway, surfaceY - hh - 8, 5, 15, sway * 0.02, 0, 7); ctx.fill(); }
    }
  }
  if (spot.id === "channel") {
    for (const bx of [760, 1060]) { // channel buoys
      const bob = Math.sin(s.t * 2 + bx) * 4;
      ctx.fillStyle = "#d9534f"; ctx.beginPath(); ctx.moveTo(bx - 15, surfaceY + 4 + bob); ctx.lineTo(bx + 15, surfaceY + 4 + bob); ctx.lineTo(bx, surfaceY - 34 + bob); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillRect(bx - 8, surfaceY - 16 + bob, 16, 6);
      const blink = (Math.sin(s.t * 3.4 + bx) > 0.55);
      if (blink) { ctx.fillStyle = "rgba(255,90,80,0.9)"; ctx.beginPath(); ctx.arc(bx, surfaceY - 38 + bob, 5, 0, 7); ctx.fill(); }
    }
  }
}

function dockAndAngler(ctx, s) {
  const night = timeOf(s).id === "night" || timeOf(s).id === "dusk";
  // posts + planks
  ctx.fillStyle = "#5d4230";
  for (const x of [36, 128, 220, 296]) ctx.fillRect(x, WATER_Y - 6, 15, 120);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? "#8a6547" : "#7a583d";
    ctx.fillRect(8 + i * 38, WATER_Y - 22, 35, 15);
  }
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(8, WATER_Y - 9, 342, 4);
  // Tide gauge nailed to the end post: four marks, Low to High, with the
  // current waterline lit — the cycle is visible in the scene, not just HUD.
  ctx.fillStyle = "rgba(244,236,216,0.9)"; ctx.fillRect(300, WATER_Y - 34, 9, 64);
  for (let i = 0; i < 4; i++) {
    const my = WATER_Y - 26 + i * 14;
    ctx.fillStyle = "#31435c"; ctx.fillRect(301, my, i % 2 ? 4 : 7, 2);
  }
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(298, WATER_Y + tideOf(s).waterOffset - 2, 13, 4);
  // lantern posts with warm glow
  for (const x of [52, 318]) {
    ctx.fillStyle = "#4a3527"; ctx.fillRect(x, WATER_Y - 118, 7, 98);
    if (night) {
      const g = ctx.createRadialGradient(x + 3, WATER_Y - 128, 2, x + 3, WATER_Y - 128, 74);
      g.addColorStop(0, "rgba(255,190,90,0.85)"); g.addColorStop(1, "rgba(255,190,90,0)");
      ctx.fillStyle = g; ctx.fillRect(x - 74, WATER_Y - 202, 156, 156);
    }
    ctx.fillStyle = night ? "#ffcf7d" : "#c9b48a";
    ctx.beginPath(); ctx.roundRect(x - 8, WATER_Y - 142, 23, 27, 5); ctx.fill();
    ctx.strokeStyle = "#4a3527"; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // bucket + tackle box
  ctx.fillStyle = "#3e7cb1"; ctx.beginPath(); ctx.moveTo(96, WATER_Y - 52); ctx.lineTo(132, WATER_Y - 52); ctx.lineTo(127, WATER_Y - 22); ctx.lineTo(101, WATER_Y - 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b84a39"; ctx.beginPath(); ctx.roundRect(140, WATER_Y - 46, 46, 24, 4); ctx.fill();
  ctx.fillStyle = "#8f3527"; ctx.fillRect(140, WATER_Y - 46, 46, 7);

  // angler: seated, hat, coat; leans into the fight
  const lean = s.phase === "fight" ? clamp(s.tension, 0, 1) * 0.16 : s.phase === "charge" ? -0.1 - s.power * 0.12 : 0.03;
  const ax = 238, ay = WATER_Y - 22;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(lean);
  ctx.strokeStyle = "#31435c"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(26, -12); ctx.lineTo(30, 0); ctx.stroke(); // leg
  ctx.beginPath(); ctx.moveTo(-4, -34); ctx.lineTo(14, -8); ctx.lineTo(8, 2); ctx.stroke();
  ctx.fillStyle = "#e0a458"; // coat
  ctx.beginPath(); ctx.moveTo(-15, -36); ctx.quadraticCurveTo(-19, -78, -4, -92); ctx.quadraticCurveTo(14, -96, 17, -74); ctx.quadraticCurveTo(18, -48, 12, -34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c9853f"; ctx.fillRect(-14, -46, 28, 6); // belt
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(4, -104, 13, 0, 7); ctx.fill(); // head
  ctx.fillStyle = "#31435c"; ctx.beginPath(); ctx.ellipse(4, -114, 23, 6, -0.06, 0, 7); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.ellipse(4, -118, 13, 9, 0, Math.PI, 7); ctx.fill();
  ctx.fillStyle = "#14202c"; ctx.beginPath(); ctx.arc(11, -104, 1.9, 0, 7); ctx.fill();
  ctx.strokeStyle = "#e0a458"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(8, -82); ctx.lineTo(30, -66); ctx.stroke(); // front arm to rod
  ctx.beginPath(); ctx.moveTo(2, -78); ctx.lineTo(20, -56); ctx.stroke();
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(30, -66, 6, 0, 7); ctx.fill();
  ctx.restore();

  // rod: bends with tension / charge; tip is where the line leaves
  const bend = s.phase === "fight" ? clamp(s.tension, 0, 1.2) * 64 : s.phase === "charge" ? -s.power * 46 : Math.sin(s.t * 1.6) * 3;
  const hand = { x: ax + 30 + lean * 60, y: ay - 66 };
  const tip = { x: ROD_TIP.x + 120 - bend * 0.35, y: ROD_TIP.y + bend };
  s.rodTip = tip;
  ctx.strokeStyle = "#5d4230"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(hand.x - 16, hand.y + 14);
  ctx.quadraticCurveTo(lerp(hand.x, tip.x, 0.55), lerp(hand.y, tip.y, 0.55) - bend * 0.32, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = "#c9a227"; ctx.beginPath(); ctx.arc(hand.x - 4, hand.y + 8, 8, 0, 7); ctx.fill(); // reel
  ctx.strokeStyle = "#8a6d1a"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(hand.x - 4, hand.y + 8, 5, s.t * (s.reelHeld ? 14 : 1), s.t * (s.reelHeld ? 14 : 1) + 4); ctx.stroke();
  return tip;
}

function lineAndLure(ctx, s, tip) {
  const target = s.hooked ? { x: s.hooked.x, y: s.hooked.y } : s.lurePos;
  if (!target) { // lure dangling at rest
    const dx = tip.x + Math.sin(s.t * 1.8) * 5, dy = tip.y + 42;
    ctx.strokeStyle = "rgba(240,248,255,0.85)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(dx, dy); ctx.stroke();
    drawLure(ctx, s, dx, dy, 0.6);
    return;
  }
  const taut = s.phase === "fight" ? clamp(s.tension, 0, 1) : 0.25;
  const sag = (1 - taut) * 46;
  ctx.strokeStyle = s.phase === "fight" && s.tension > 0.86 ? "rgba(255,120,110,0.95)" : "rgba(240,248,255,0.9)";
  ctx.lineWidth = s.phase === "fight" ? 2.1 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag, target.x, target.y);
  ctx.stroke();
  if (!s.hooked && s.lurePos) drawLure(ctx, s, target.x, target.y, 1);
  if (s.phase === "wait" || s.phase === "bite") { // bobber on the surface above the lure
    const diving = s.phase === "bite";
    // On the bite the bobber is pulled under: half-sunk, ringed with splash
    // ripples, so the dive reads in a single still frame.
    const surfaceY = s.surfaceY ?? WATER_Y;
    const bx = target.x, by = surfaceY + Math.sin(s.t * 3) * 2.5 + (diving ? 13 + Math.sin(s.t * 30) * 3 : 0);
    ctx.strokeStyle = "rgba(240,248,255,0.55)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(target.x, target.y); ctx.stroke();
    if (diving) {
      for (let i = 0; i < 3; i++) {
        const rr = 16 + i * 17 + Math.sin(s.t * 9 + i * 2) * 3;
        ctx.strokeStyle = `rgba(255,255,255,${0.75 - i * 0.2})`; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(bx, surfaceY + 3, rr, rr * 0.22, 0, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = "rgba(230,248,255,0.95)";
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.32, d = 20 + ((i * 13) % 17);
        ctx.beginPath(); ctx.arc(bx + Math.cos(a) * d, surfaceY - 4 + Math.sin(a) * d * 0.8, 2.6, 0, 7); ctx.fill();
      }
    }
    ctx.fillStyle = "#e4572e"; ctx.beginPath(); ctx.arc(bx, by - 3, 8, Math.PI, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx, by - 3, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "rgba(20,40,60,0.6)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(bx, by - 3, 8, 0, 7); ctx.stroke();
  }
}

function drawLure(ctx, s, x, y, scale) {
  const kind = s.lure;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.rotate(Math.sin(s.t * 5) * 0.3);
  if (kind === 1) { ctx.fillStyle = "#d9a441"; ctx.beginPath(); ctx.ellipse(0, 0, 5, 11, 0.5, 0, 7); ctx.fill(); }
  else if (kind === 2) {
    ctx.fillStyle = "#f4e3f0"; for (const a of [-0.7, 0.7]) { ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, -8, 5, 10, 0, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = "#8a5a7a"; ctx.beginPath(); ctx.ellipse(0, 0, 3.4, 8, 0, 0, 7); ctx.fill();
  } else if (kind === 3) { ctx.fillStyle = "#c9a227"; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.fillStyle = "#8a6d1a"; ctx.fillRect(-8, 2, 16, 3); }
  else { ctx.fillStyle = "#e8d9b0"; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fill(); }
  ctx.strokeStyle = "#dfe8ee"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(2, 10, 5, 0.4, 4.4); ctx.stroke(); // hook
  ctx.restore();
}

function weatherFx(ctx, s) {
  const w = weatherOf(s);
  if (w.id === "rain") {
    ctx.strokeStyle = "rgba(200,225,245,0.55)"; ctx.lineWidth = 1.6;
    for (let i = 0; i < 110; i++) {
      const x = (i * 137 + s.t * 260) % W, y = (i * 89 + s.t * 640) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 15); ctx.stroke();
    }
  }
  if (w.id === "mist") {
    for (let i = 0; i < 7; i++) {
      const y = 120 + i * 66, x = Math.sin(s.t * 0.16 + i * 2) * 90;
      const g = ctx.createLinearGradient(0, y - 34, 0, y + 34);
      g.addColorStop(0, "rgba(235,242,248,0)"); g.addColorStop(0.5, "rgba(235,242,248,0.34)"); g.addColorStop(1, "rgba(235,242,248,0)");
      ctx.fillStyle = g; ctx.fillRect(x - 120, y - 34, W + 240, 68);
    }
  }
  // ripples + particles
  for (const r of s.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r.age / r.life)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, (s.surfaceY ?? WATER_Y) + 3, 8 + r.age * 66, 3 + r.age * 13, 0, 0, 7); ctx.stroke();
  }
  for (const p of s.particles) {
    ctx.fillStyle = p.color; ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, s) {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  sky(ctx, s);
  water(ctx, s);
  // ambient fish under the surface, dimmer with depth
  for (const f of s.fish) {
    if (s.hooked && f === s.hooked.fish) continue;
    ctx.save(); ctx.globalAlpha = 0.92 - f.depth * 0.34;
    drawFish(ctx, f.sp, f.x, depthY(f.depth) + Math.sin(s.t * 1.7 + f.wob) * 7, f.size, f.dir, s.t, { wob: f.wob, openMouth: f.state === "approach" });
    ctx.restore();
  }
  const tip = dockAndAngler(ctx, s);
  lineAndLure(ctx, s, tip);
  if (s.phase === "bite" && s.biteFish && s.lurePos) {
    // The fish itself, lunging up at the lure with its mouth open: the bite
    // is a fish taking the bait, not just a prompt over empty water.
    const sp = s.biteFish;
    const size = Math.min(210, 96 + Math.sqrt(sp.kg[1]) * 24);
    drawFish(ctx, sp, s.lurePos.x + size * 0.42, s.lurePos.y + 16, size, -1, s.t,
      { thrash: true, tilt: -0.34, openMouth: true, glow: "rgba(255,209,102,0.85)" });
  }
  if (s.hooked) {
    const h = s.hooked;
    if (h.sp.rarity === "Legendary" || h.sp.rarity === "Epic") {
      // Encounter aura: slow gold rings breathing out from a rare fish, so
      // the moment reads as an event before any text is parsed.
      for (let i = 0; i < 3; i++) {
        const ph = (s.t * 0.45 + i / 3) % 1;
        ctx.strokeStyle = `rgba(255,209,102,${0.55 * (1 - ph)})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(h.x, h.y, h.size * (0.45 + ph * 0.75), h.size * (0.26 + ph * 0.42), 0, 0, 7); ctx.stroke();
      }
    }
    drawFish(ctx, h.sp, h.x, h.y, h.size, h.dir, s.t, { thrash: true, tilt: h.tilt, openMouth: true, glow: h.surge > 0 ? "rgba(255,120,90,0.8)" : h.sp.rarity === "Legendary" ? "rgba(255,209,102,0.95)" : null });
    if (h.warn || h.resting) {
      // Telegraph ring + style icon above the fish, ¾s before the surge:
      // the tell is in the water where the eye already is, not only in text.
      const style = fightStyleOf(h.sp);
      const pulse = 1 + Math.sin(s.t * 14) * 0.12;
      ctx.save();
      ctx.strokeStyle = h.resting ? "rgba(140,230,160,0.9)" : "rgba(255,150,110,0.95)";
      ctx.lineWidth = 3.4; ctx.setLineDash([9, 7]);
      ctx.beginPath(); ctx.ellipse(h.x, h.y, h.size * 0.62 * pulse, h.size * 0.34 * pulse, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = h.resting ? "rgba(24,70,44,0.88)" : "rgba(96,36,24,0.9)";
      ctx.beginPath(); ctx.roundRect(h.x - 52, h.y - h.size * 0.34 - 46, 104, 34, 10); ctx.fill();
      ctx.font = "800 17px 'Trebuchet MS',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff3e0";
      const tellWord = h.sp.style === "dasher" ? "dash!" : h.sp.style === "diver" ? "dive!" : "pull!";
      ctx.fillText(h.resting ? "💤 resting" : `${style.icon} ${tellWord}`, h.x, h.y - h.size * 0.34 - 29);
      ctx.restore();
    }
  }
  weatherFx(ctx, s);
  ctx.restore();
  if (s.flash > 0) { ctx.fillStyle = `rgba(255,244,214,${s.flash * 0.35})`; ctx.fillRect(0, 0, W, H); }
}
