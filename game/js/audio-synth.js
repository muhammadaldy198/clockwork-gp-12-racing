// audio-synth.js — every sound is synthesised: engine, drift squeal,
// scrape, start beeps and the finish fanfare. No audio files, no network.
export function makeAudio() {
  let ctx = null, engine = null, engineGain = null;
  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator();
      engine.type = "sawtooth";
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 900;
      engine.connect(filter).connect(engineGain).connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  }
  function beep(freq, dur, gain) {
    if (!ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.06, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    unlock() { if (ensure() && ctx.state === "suspended") ctx.resume(); },
    engine(speedRatio, drifting) {
      if (!ctx || !engine) return;
      engine.frequency.value = 55 + speedRatio * 210 + (drifting ? 38 : 0);
      engineGain.gain.value = 0.015 + speedRatio * 0.05;
    },
    silence() { if (engineGain) engineGain.gain.value = 0; },
    countBeep(final) { beep(final ? 880 : 440, final ? 0.5 : 0.18, 0.08); },
    scrape() { beep(1900 + Math.random() * 600, 0.05, 0.02); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => beep(f, 0.32, 0.07), i * 140)); },
  };
}
