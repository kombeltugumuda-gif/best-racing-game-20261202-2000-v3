// Audio: every sound is synthesised with WebAudio — engine hum, monsoon
// rain, drift skid, countdown beeps, finish jingle. No audio files.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let engineFilter = null;
  let rainGain = null;
  let rainFilter = null;
  let skidGain = null;
  let muted = false;
  let unlocked = false;

  function unlock() {
    if (unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      unlocked = true;
      // Engine: sawtooth through a lowpass, pitch follows speed.
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      // Rain + skid share one white-noise buffer.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 900;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      noise.connect(rainFilter).connect(rainGain).connect(ctx.destination);
      noise.start();
      const skidNoise = ctx.createBufferSource();
      skidNoise.buffer = buf;
      skidNoise.loop = true;
      skidNoise.playbackRate.value = 0.7;
      const skidFilter = ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 1400;
      skidFilter.Q.value = 1.2;
      skidGain = ctx.createGain();
      skidGain.gain.value = 0;
      skidNoise.connect(skidFilter).connect(skidGain).connect(ctx.destination);
      skidNoise.start();
    } catch {
      ctx = null;
    }
  }

  function beep(freq, dur, type, vol, when = 0) {
    if (!ctx || muted) return;
    try {
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  return {
    unlock,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (ctx) ctx.resume().catch(() => {});
      return muted;
    },
    // Called every frame while racing: speed 0..1, drifting bool, rain 0..1.
    update(speed01, drifting, rain) {
      if (!ctx || muted) return;
      try {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const t = ctx.currentTime;
        engineOsc.frequency.setTargetAtTime(52 + speed01 * 165 + (drifting ? 18 : 0), t, 0.06);
        engineFilter.frequency.setTargetAtTime(380 + speed01 * 900, t, 0.08);
        engineGain.gain.setTargetAtTime(0.05 + speed01 * 0.075, t, 0.1);
        rainGain.gain.setTargetAtTime(0.02 + rain * 0.075, t, 0.3);
        skidGain.gain.setTargetAtTime(drifting ? 0.09 : 0, t, 0.05);
      } catch { /* ignore */ }
    },
    quiet() {
      if (!ctx) return;
      try {
        const t = ctx.currentTime;
        engineGain.gain.setTargetAtTime(0, t, 0.05);
        skidGain.gain.setTargetAtTime(0, t, 0.05);
      } catch { /* ignore */ }
    },
    countBeep(final) {
      beep(final ? 880 : 440, final ? 0.5 : 0.16, 'square', 0.14);
    },
    splash() {
      beep(220, 0.12, 'sine', 0.06);
    },
    finish(win) {
      const notes = win ? [523, 659, 784, 1047] : [392, 330, 262];
      notes.forEach((f, i) => beep(f, 0.22, 'triangle', 0.14, i * 0.14));
    },
  };
}
