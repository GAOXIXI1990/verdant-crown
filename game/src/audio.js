// Tiny synthesized sound effects — no audio files, everything is WebAudio.
let ctx = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  draw() { tone(520, 0.09, 'triangle', 0.05, 760); },
  play() { tone(340, 0.14, 'triangle', 0.1, 520); },
  hit() { tone(190, 0.22, 'sawtooth', 0.1, 70); tone(90, 0.26, 'sine', 0.16, 45); },
  shield() { tone(660, 0.18, 'sine', 0.09, 880); },
  heal() { tone(523, 0.16, 'sine', 0.08); tone(659, 0.16, 'sine', 0.08, null, 0.09); tone(784, 0.24, 'sine', 0.08, null, 0.18); },
  poison() { tone(880, 0.3, 'sine', 0.07, 320); },
  denied() { tone(160, 0.14, 'square', 0.05, 120); },
  turn() { tone(440, 0.12, 'triangle', 0.07, 587); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, null, i * 0.15)); },
};
