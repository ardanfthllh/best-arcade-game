// All of Comet Rush's sound is synthesized live with WebAudio: short oscillator
// blips and filtered noise bursts, no audio files and no network. The context is
// created lazily on the first real input (browsers block audio before a gesture),
// and every call is guarded so a headless screenshot run stays silent and safe.
export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx !== null) return ctx !== false;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) {
        ctx = false;
        return false;
      }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    } catch {
      ctx = false;
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, slideTo, when = 0) {
    if (!ensure() || !ctx || ctx.state === 'suspended') return;
    try {
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.9, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  function noise(dur, cutoff) {
    if (!ensure() || !ctx || ctx.state === 'suspended') return;
    try {
      const t0 = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.9, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  return {
    unlock() {
      if (ensure() && ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    shoot() {
      tone(720, 0.09, 'square', 240);
    },
    start() {
      tone(330, 0.1, 'triangle', 495);
      tone(495, 0.16, 'triangle', 660, 0.09);
    },
    hit() {
      noise(0.12, 1800);
      tone(180, 0.1, 'triangle', 90);
    },
    gem(combo) {
      const base = 520 + Math.min(combo, 12) * 36;
      tone(base, 0.12, 'sine', base * 1.5);
    },
    powerup() {
      tone(440, 0.1, 'sine', 660);
      tone(660, 0.12, 'sine', 990, 0.09);
    },
    waveClear() {
      tone(523, 0.14, 'triangle');
      tone(659, 0.14, 'triangle', undefined, 0.12);
      tone(784, 0.22, 'triangle', undefined, 0.24);
    },
    hurt() {
      noise(0.3, 900);
      tone(220, 0.35, 'sawtooth', 55);
    },
    over() {
      tone(392, 0.22, 'triangle', 370);
      tone(311, 0.22, 'triangle', 294, 0.2);
      tone(233, 0.5, 'triangle', 110, 0.4);
    },
  };
}
