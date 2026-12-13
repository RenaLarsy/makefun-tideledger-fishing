// Procedural fish: each species gets its own silhouette and markings, drawn with
// canvas paths — long pike, disc sunfish, ribbon eel, whiskered catfish, crowned leviathan.
import { clamp } from "./random.js";

function bodyPath(ctx, len, tall, pattern) {
  const L = len / 2, T = tall / 2;
  ctx.beginPath();
  if (pattern === "ribbon") {
    ctx.moveTo(-L, 0);
    ctx.bezierCurveTo(-L * 0.3, -T * 0.55, L * 0.4, -T * 0.4, L, -T * 0.12);
    ctx.bezierCurveTo(L * 0.4, T * 0.4, -L * 0.3, T * 0.55, -L, 0);
  } else if (pattern === "long") {
    ctx.moveTo(-L, 0);
    ctx.bezierCurveTo(-L * 0.2, -T * 0.8, L * 0.55, -T * 0.62, L, -T * 0.1);
    ctx.lineTo(L, T * 0.22);
    ctx.bezierCurveTo(L * 0.4, T * 0.75, -L * 0.3, T * 0.8, -L, 0);
  } else {
    ctx.moveTo(-L, 0);
    ctx.bezierCurveTo(-L * 0.35, -T, L * 0.45, -T * 0.92, L, -T * 0.08);
    ctx.bezierCurveTo(L * 0.45, T * 0.9, -L * 0.35, T, -L, 0);
  }
  ctx.closePath();
}

function tail(ctx, len, tall, sp, wag) {
  const L = len / 2, T = tall / 2;
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L + 2, 0);
  ctx.lineTo(-L - len * 0.3, -T * 1.05 + wag);
  ctx.quadraticCurveTo(-L - len * 0.16, wag * 0.4, -L - len * 0.3, T * 1.05 + wag);
  ctx.closePath(); ctx.fill();
}

function markings(ctx, len, tall, sp, t) {
  const L = len / 2, T = tall / 2;
  ctx.save(); bodyPath(ctx, len, tall, sp.pattern); ctx.clip();
  if (sp.pattern === "stripes" || sp.pattern === "bands") {
    ctx.fillStyle = sp.fin; ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = -L * 0.5 + i * len * 0.19;
      ctx.beginPath(); ctx.ellipse(x, 0, len * 0.045, T * 1.05, 0.25, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === "speckle" || sp.pattern === "dots") {
    ctx.fillStyle = sp.pattern === "dots" ? "#ffd166" : sp.fin;
    for (let i = 0; i < 26; i++) {
      const x = -L + ((i * 37) % 100) / 100 * len, y = Math.sin(i * 12.9) * T * 0.62;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 7); ctx.fill();
    }
    if (sp.pattern === "dots") { // the lantern glow
      const g = ctx.createRadialGradient(L * 0.45, -T * 0.2, 1, L * 0.45, -T * 0.2, len * 0.34);
      g.addColorStop(0, "rgba(255,209,102,0.85)"); g.addColorStop(1, "rgba(255,209,102,0)");
      ctx.fillStyle = g; ctx.fillRect(-L, -T, len, tall);
    }
  } else if (sp.pattern === "patches") {
    ctx.fillStyle = sp.fin;
    [[-0.35, -0.3, 0.24], [0.12, 0.25, 0.3], [0.55, -0.35, 0.2], [-0.05, -0.55, 0.18]].forEach(([fx, fy, r]) => {
      ctx.beginPath(); ctx.ellipse(fx * len, fy * tall, r * len * 0.5, r * tall * 0.7, 0.4, 0, 7); ctx.fill();
    });
  } else if (sp.pattern === "plates") {
    ctx.strokeStyle = sp.fin; ctx.lineWidth = 2; ctx.globalAlpha = 0.7;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-L * 0.6 + i * len * 0.2, 0, T * 0.95, -1.1, 1.1); ctx.stroke();
    }
  } else if (sp.pattern === "shine" || sp.pattern === "ribbon") {
    const g = ctx.createLinearGradient(0, -T, 0, T);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.45, "rgba(255,255,255,0.75)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(-L, -T, len, tall);
  } else if (sp.pattern === "disc") {
    ctx.strokeStyle = sp.fin; ctx.lineWidth = 3; ctx.globalAlpha = 0.65;
    for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, L * i / 3.4, T * i / 3.4, 0, 0, 7); ctx.stroke(); }
  } else if (sp.pattern === "crown") {
    ctx.fillStyle = "rgba(159,180,192,0.6)";
    for (let i = 0; i < 7; i++) {
      const x = -L * 0.55 + i * len * 0.16;
      ctx.beginPath(); ctx.moveTo(x, -T * 0.82); ctx.lineTo(x + 5, -T * 1.28); ctx.lineTo(x + 11, -T * 0.8); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

// Draw one fish centred at (x,y), facing dir (+1 right). size = body length px.
export function drawFish(ctx, sp, x, y, size, dir, t, opts = {}) {
  const tallRatio = sp.pattern === "disc" ? 0.92 : sp.pattern === "ribbon" ? 0.2 : sp.pattern === "long" ? 0.3 : 0.44;
  const tall = size * tallRatio;
  const wag = Math.sin(t * (opts.thrash ? 22 : 6) + (opts.wob || 0)) * size * (opts.thrash ? 0.09 : 0.045);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(clamp((opts.tilt || 0) * dir, -0.9, 0.9) + Math.sin(t * 3 + (opts.wob || 0)) * 0.03);
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 26; }
  tail(ctx, size, tall, sp, wag);
  // dorsal fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-size * 0.18, -tall * 0.42);
  ctx.quadraticCurveTo(size * 0.02, -tall * 0.95, size * 0.24, -tall * 0.4);
  ctx.quadraticCurveTo(0, -tall * 0.55, -size * 0.18, -tall * 0.42);
  ctx.fill();
  // body with belly gradient
  const g = ctx.createLinearGradient(0, -tall / 2, 0, tall / 2);
  g.addColorStop(0, sp.body); g.addColorStop(0.62, sp.body); g.addColorStop(1, sp.belly);
  bodyPath(ctx, size, tall, sp.pattern);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  markings(ctx, size, tall, sp, t);
  // pectoral fin, flapping
  ctx.fillStyle = sp.fin; ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(size * 0.16, tall * 0.22, size * 0.13, tall * 0.2, 0.7 + Math.sin(t * 8) * 0.25, 0, 7);
  ctx.fill(); ctx.globalAlpha = 1;
  // gill curve
  ctx.strokeStyle = "rgba(20,30,40,0.35)"; ctx.lineWidth = Math.max(1, size * 0.02);
  ctx.beginPath(); ctx.arc(size * 0.3, 0, tall * 0.42, -1.15, 1.15); ctx.stroke();
  // whiskers for the catfish
  if (sp.pattern === "whiskers") {
    ctx.strokeStyle = sp.belly; ctx.lineWidth = Math.max(1.4, size * 0.022);
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(size * 0.46, tall * 0.12 * sgn);
      ctx.quadraticCurveTo(size * 0.66, tall * 0.3 * sgn, size * 0.8, tall * 0.12 * sgn + Math.sin(t * 4) * 3); ctx.stroke();
    }
  }
  // eye + mouth
  const ex = size * 0.36, ey = -tall * 0.14, er = Math.max(2, size * 0.045);
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex, ey, er * 1.35, 0, 7); ctx.fill();
  ctx.fillStyle = "#14202c"; ctx.beginPath(); ctx.arc(ex + er * 0.3, ey, er, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex + er * 0.55, ey - er * 0.4, er * 0.35, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,40,0.55)"; ctx.lineWidth = Math.max(1.2, size * 0.02);
  ctx.beginPath();
  if (opts.openMouth) { ctx.ellipse(size * 0.47, tall * 0.08, size * 0.045, tall * 0.13, 0, 0, 7); ctx.stroke(); }
  else { ctx.arc(size * 0.44, tall * 0.1, size * 0.05, 0.4, 2.2); ctx.stroke(); }
  ctx.restore();
}
