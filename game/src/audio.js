// Tiny synthesized sound: cast whoosh, plip, bite bell, reel clicks, catch chime.
// No audio files; everything is oscillators and filtered noise, made on first input.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
function noise(dur, freq, gain = 0.05) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start();
}
export const sfx = {
  cast: () => noise(0.35, 900, 0.04),
  plip: () => { tone(520, 0.16, "sine", 0.07, -320); noise(0.12, 1800, 0.03); },
  nibble: () => tone(880, 0.07, "triangle", 0.04),
  bite: () => { tone(1245, 0.22, "triangle", 0.1); tone(1868, 0.3, "sine", 0.06); },
  hook: () => { noise(0.2, 600, 0.06); tone(300, 0.18, "triangle", 0.07, 240); },
  perfect: () => [1319, 1760, 2349].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.08), i * 55)),
  reel: () => tone(1500 + Math.random() * 500, 0.03, "square", 0.012),
  snap: () => { noise(0.15, 2600, 0.09); tone(1400, 0.2, "sawtooth", 0.04, -1100); },
  splash: () => noise(0.4, 700, 0.07),
  catch: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.08), i * 90)),
  coin: () => { tone(1568, 0.1, "square", 0.03); setTimeout(() => tone(2093, 0.18, "square", 0.03), 70); },
  quest: () => [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.25, "sine", 0.07), i * 110)),
};
