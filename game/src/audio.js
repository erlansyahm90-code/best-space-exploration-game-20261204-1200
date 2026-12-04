// LASTLIGHT SURVEY — audio.js
// All sound is synthesized live with WebAudio: no audio files, no network.
// A low engine hum, scan beeps that rise with progress, a discovery chime,
// a soft thunk for docking and a low alarm when the hull is hurting.

export function createAudio() {
  const api = {
    enabled: true,
    ctx: null,
    humNodes: null,
    ensure() {
      if (!api.ctx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        api.ctx = new Ctor();
      }
      if (api.ctx.state === 'suspended') api.ctx.resume();
      return api.ctx;
    },
    toggle() {
      api.enabled = !api.enabled;
      if (!api.enabled) api.stopHum();
      return api.enabled;
    },
    // One short oscillator blip: freq in Hz, seconds long, gain 0..1.
    blip(freq, seconds, gain, type = 'sine') {
      if (!api.enabled) return;
      const ctx = api.ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      osc.connect(amp).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    },
    click() { api.blip(660, 0.07, 0.12, 'triangle'); },
    select() { api.blip(520, 0.09, 0.12, 'triangle'); api.blip(780, 0.12, 0.08, 'sine'); },
    scanTick(progress) {
      // The scan answers: pitch climbs as the sweep fills.
      api.blip(300 + progress * 500, 0.06, 0.07, 'square');
    },
    discovery() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => api.blip(f, 0.35, 0.14, 'sine'), i * 90);
      });
    },
    dock() {
      api.blip(220, 0.25, 0.16, 'triangle');
      setTimeout(() => api.blip(330, 0.3, 0.12, 'triangle'), 120);
    },
    alarm() { api.blip(180, 0.4, 0.18, 'sawtooth'); },
    win() {
      [392, 523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => api.blip(f, 0.5, 0.13, 'sine'), i * 130);
      });
    },
    startHum() {
      if (!api.enabled) return;
      const ctx = api.ensure();
      if (!ctx || api.humNodes) return;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      osc2.type = 'sine';
      osc2.frequency.value = 110.5;
      amp.gain.value = 0.035;
      osc.connect(amp);
      osc2.connect(amp);
      amp.connect(ctx.destination);
      osc.start();
      osc2.start();
      api.humNodes = { osc, osc2, amp };
    },
    stopHum() {
      if (!api.humNodes) return;
      const { osc, osc2 } = api.humNodes;
      try { osc.stop(); osc2.stop(); } catch { /* already stopped */ }
      api.humNodes = null;
    },
  };
  return api;
}
