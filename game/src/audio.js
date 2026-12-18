// Procedural WebAudio: paper, wax and fire. No audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(dur, gain = 0.08, freq = 1200, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  draw() { noise(0.09, 0.05, 2400); },
  play() { noise(0.12, 0.09, 900); tone(220, 0.14, 'triangle', 0.1, 330); },
  resonance() { tone(660, 0.16, 'sine', 0.12); tone(990, 0.22, 'sine', 0.1, null, 0.07); },
  strike() { noise(0.2, 0.14, 500); tone(140, 0.25, 'sawtooth', 0.08, 60); },
  hurt() { tone(180, 0.2, 'square', 0.07, 90); },
  heal() { tone(523, 0.2, 'sine', 0.1); tone(784, 0.28, 'sine', 0.09, null, 0.09); },
  ward() { tone(392, 0.25, 'triangle', 0.1); tone(392, 0.25, 'triangle', 0.06, null, 0.1); },
  flare() { noise(0.6, 0.18, 700); tone(90, 0.6, 'sawtooth', 0.1, 240); },
  melt() { tone(500, 0.3, 'sine', 0.07, 120); },
  deny() { tone(160, 0.12, 'square', 0.06, 120); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.11, null, i * 0.16)); },
  click() { tone(800, 0.05, 'sine', 0.05); },
};
