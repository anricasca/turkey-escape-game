// Sound only: every effect is synthesised with WebAudio, so the game ships no audio files
// and loads nothing from the network. A tiny plucked melody loops while the turkey runs.
// Audio starts on the first user gesture; until then every call is a safe no-op.
export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = 0;
  let noteIndex = 0;
  const MELODY = [392, 330, 262, 330, 392, 494, 440, 330, 294, 330, 392, 0, 330, 262];

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type, gainValue, when) {
    const ctx = ensure();
    if (!ctx || muted || !freq) return;
    const start = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue || 0.12, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function gobble() {
    tone(520, 0.09, 'square', 0.07, 0);
    tone(420, 0.09, 'square', 0.07, 0.1);
    tone(340, 0.14, 'square', 0.06, 0.2);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    jump() { tone(280, 0.16, 'sine', 0.08); tone(420, 0.12, 'sine', 0.05, 0.05); },
    pickup(golden) {
      if (golden) { tone(660, 0.1, 'sine', 0.1); tone(880, 0.16, 'sine', 0.1, 0.07); }
      else tone(740, 0.1, 'sine', 0.09);
    },
    dodge() { tone(520, 0.07, 'triangle', 0.05); },
    hit() { tone(180, 0.25, 'sawtooth', 0.14); tone(120, 0.3, 'sawtooth', 0.12, 0.08); },
    hide() { tone(300, 0.2, 'sine', 0.06); tone(240, 0.2, 'sine', 0.06, 0.12); },
    caught() {
      tone(392, 0.25, 'sawtooth', 0.12, 0);
      tone(330, 0.25, 'sawtooth', 0.12, 0.25);
      tone(262, 0.25, 'sawtooth', 0.12, 0.5);
      tone(196, 0.6, 'sawtooth', 0.12, 0.75);
    },
    escaped() {
      [523, 659, 784, 1047].forEach((freq, index) => tone(freq, 0.3, 'triangle', 0.12, index * 0.13));
    },
    start() { gobble(); },
    /** Advance the background melody; call once a frame with the elapsed seconds. */
    music(dt, running) {
      if (!running) return;
      musicTimer -= dt;
      if (musicTimer > 0) return;
      musicTimer = 0.22;
      const freq = MELODY[noteIndex % MELODY.length];
      noteIndex += 1;
      tone(freq, 0.18, 'triangle', 0.035);
    },
  };
}
