let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a short cheerful ascending chime when pronunciation is correct.
 */
export function playCorrectSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.09;
      const duration = idx === notes.length - 1 ? 0.26 : 0.14;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  } catch {
    // Ignore audio context errors on restricted browsers
  }
}

/**
 * Plays a gentle two-pulse descending "han-haan" sound when pronunciation needs retry.
 */
export function playWrongSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pulses = [
      { start: 0, duration: 0.14, freqStart: 246.94, freqEnd: 220 },
      { start: 0.17, duration: 0.22, freqStart: 207.65, freqEnd: 164.81 },
    ];

    pulses.forEach((pulse) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + pulse.start;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(pulse.freqStart, start);
      osc.frequency.linearRampToValueAtTime(
        pulse.freqEnd,
        start + pulse.duration
      );

      // Gentle low-pass filter so the tone is warm rather than harsh
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + pulse.duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + pulse.duration + 0.02);
    });
  } catch {
    // Ignore audio context errors on restricted browsers
  }
}
