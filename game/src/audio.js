// Tiny original WebAudio score: no samples, no network.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;
  let ambient = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.22;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, gain, at = 0) {
    const audio = ensure();
    if (!audio || muted) return;
    const t = audio.currentTime + at;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    resume() {
      const audio = ensure();
      audio?.resume();
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.22;
    },
    plant() {
      tone(320, 0.12, "triangle", 0.15);
      tone(480, 0.16, "sine", 0.08, 0.05);
    },
    water() {
      tone(220, 0.2, "sine", 0.08);
      tone(180, 0.28, "triangle", 0.06, 0.04);
    },
    harvest() {
      tone(520, 0.1, "square", 0.06);
      tone(780, 0.18, "triangle", 0.08, 0.06);
    },
    rest() {
      tone(196, 0.3, "sine", 0.1);
      tone(247, 0.35, "sine", 0.08, 0.12);
      tone(294, 0.45, "triangle", 0.06, 0.24);
    },
    click() {
      tone(600, 0.06, "square", 0.04);
    },
    win() {
      tone(392, 0.2, "triangle", 0.1);
      tone(523, 0.25, "triangle", 0.1, 0.12);
      tone(659, 0.4, "sine", 0.1, 0.24);
    },
    startAmbient() {
      const audio = ensure();
      if (!audio || ambient) return;
      const osc = audio.createOscillator();
      const g = audio.createGain();
      osc.type = "sine";
      osc.frequency.value = 110;
      g.gain.value = 0.03;
      const lfo = audio.createOscillator();
      const lg = audio.createGain();
      lfo.frequency.value = 0.08;
      lg.gain.value = 8;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      osc.connect(g);
      g.connect(master);
      osc.start();
      lfo.start();
      ambient = { osc, lfo, g };
    },
  };
}
