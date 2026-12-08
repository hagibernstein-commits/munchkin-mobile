// Lightweight Web Audio API sound synthesizer (no external audio files)
let audioCtx = null;
let muted = false;

export function setMuted(m) {
  muted = !!m;
}

export function isMuted() {
  return muted;
}

function getCtx() {
  if (muted) return null;
  if (!audioCtx && typeof window !== 'undefined') {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq, dur, type = 'triangle', vol = 0.12, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur);
}

export const sfx = {
  tap: () => tone(520, 0.05, 'sine', 0.06),
  flip: () => { tone(320, 0.07, 'triangle', 0.09); tone(480, 0.08, 'triangle', 0.08, 0.05); },
  dice: () => {
    for (let i = 0; i < 5; i++) tone(240 + (i % 3) * 90, 0.04, 'square', 0.05, i * 0.05);
  },
  win: () => {
    tone(523, 0.12, 'triangle', 0.12, 0);
    tone(659, 0.12, 'triangle', 0.12, 0.1);
    tone(784, 0.22, 'triangle', 0.14, 0.2);
  },
  curse: () => {
    tone(220, 0.18, 'sawtooth', 0.09, 0);
    tone(150, 0.25, 'sawtooth', 0.09, 0.12);
  },
  victory: () => {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.12));
  }
};
