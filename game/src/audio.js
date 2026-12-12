// Synthesised sound: plucked strings, leaf rustle, soft drums. No files.
let ctx = null, muted = false, musicTimer = null, step = 0;

export function setMuted(m) { muted = m; if (m && musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.06, freq = 1200, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, (c.sampleRate * dur) | 0);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export const sfx = {
  draw: () => noise(0.08, 0.03, 2400),
  play: () => { tone(520, 0.12, 'triangle', 0.08, 220); noise(0.06, 0.025, 3000); },
  hit: () => { tone(160, 0.16, 'square', 0.07, -90); noise(0.1, 0.06, 700); },
  block: () => tone(300, 0.14, 'triangle', 0.09, -60),
  hurt: () => tone(220, 0.25, 'sawtooth', 0.06, -120),
  poison: () => tone(880, 0.2, 'sine', 0.05, -500),
  heal: () => { tone(660, 0.25, 'sine', 0.07, 240); tone(990, 0.3, 'sine', 0.05, 0, 0.09); },
  gold: () => { tone(1320, 0.12, 'sine', 0.06); tone(1760, 0.18, 'sine', 0.05, 0, 0.07); },
  pick: () => tone(740, 0.16, 'triangle', 0.08, 180),
  turn: () => tone(440, 0.12, 'triangle', 0.06, 110),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, 0, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.09, 0, i * 0.16)),
  boss: () => { tone(98, 0.9, 'sawtooth', 0.1, -20); tone(147, 0.9, 'sawtooth', 0.07, -15, 0.1); },
};

// A slow pentatonic pluck loop, quiet enough to sit under the game.
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
const MELODY = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 1];
export function startMusic() {
  if (muted || musicTimer) return;
  if (!ac()) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const n = MELODY[step % MELODY.length];
    tone(SCALE[n], 0.7, 'triangle', 0.035);
    if (step % 4 === 0) tone(SCALE[0] / 2, 1.4, 'sine', 0.045);
    if (step % 8 === 4) noise(0.25, 0.012, 5000);
    step++;
  }, 460);
}
