// audio.js — WebAudio synth only. No files, no network.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g); g.connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  init() { ensure(); },
  click() { tone(660, 0.06, 'triangle', 0.06); },
  play() { tone(440, 0.09, 'triangle', 0.1, 660); },
  hit() { tone(160, 0.14, 'square', 0.12, 70); tone(90, 0.16, 'sine', 0.14, 50); },
  ward() { tone(320, 0.12, 'sine', 0.1, 420); },
  scorch() { tone(220, 0.2, 'sawtooth', 0.05, 110); },
  draw() { tone(520, 0.05, 'triangle', 0.05, 700); },
  bell() { tone(196, 1.4, 'sine', 0.2); tone(294, 1.1, 'sine', 0.12); tone(392, 0.8, 'sine', 0.08); tone(98, 1.6, 'sine', 0.16); },
  victory() { tone(392, 0.3, 'triangle', 0.12); tone(523, 0.3, 'triangle', 0.12, null, 0.14); tone(659, 0.5, 'triangle', 0.14, null, 0.28); },
  defeat() { tone(196, 0.8, 'sine', 0.16, 98); tone(147, 1.0, 'sine', 0.12, 73, 0.2); },
  coin() { tone(880, 0.08, 'square', 0.06); tone(1320, 0.12, 'square', 0.05, null, 0.07); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
