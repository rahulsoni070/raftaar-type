/* Raftaar Type: every sound is made live with the Web Audio API. No recorded audio. */
window.RT = window.RT || {};

RT.Audio = (function () {
  let ctx = null, master = null, noiseBuf = null, screechNode = null;

  function settings() { return (RT.store && RT.store.data && RT.store.data.settings) || {}; }
  function vol() { const s = settings(); return s.sound === false ? 0 : (s.volume == null ? 0.7 : s.volume); }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = vol();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  function setVolume() { if (master) master.gain.setTargetAtTime(vol(), ctx.currentTime, 0.05); }
  function now() { return ctx.currentTime; }

  function noise(loop) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = !!loop;
    s.loopStart = Math.random(); s.loopEnd = 1.9;
    return s;
  }

  function tone(freq, dur, type, gain, when, slideTo) {
    if (!ensure() || vol() === 0) return;
    const t = now() + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function burst(dur, type, freq, q, gain, when) {
    if (!ensure() || vol() === 0) return;
    const t = now() + (when || 0);
    const n = noise(false), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(master);
    n.start(t); n.stop(t + dur + 0.05);
    return f;
  }

  /* Typing sounds */
  function click() {
    const s = settings();
    if (!s.keySound) return;
    burst(0.035, "bandpass", 2600 + Math.random() * 900, 2.5, 0.18);
    tone(160 + Math.random() * 40, 0.04, "sine", 0.08);
  }
  function error() { if (settings().errorSound === false) return; tone(110, 0.09, "square", 0.06); }
  function beep(final) { tone(final ? 880 : 440, final ? 0.5 : 0.22, "triangle", 0.25); }
  function fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, "triangle", 0.18, i * 0.11)); }
  function pop() { tone(660, 0.12, "sine", 0.12, 0, 990); }
  function unlock() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, "sine", 0.14, i * 0.07)); }

  /* Engine profiles: each car sounds different. */
  const PROFILES = {
    hatch:    { cyl: 4, idle: 900,  red: 6800,  parts: [["sawtooth", 1, 0.45], ["square", 0.5, 0.2], ["sawtooth", 2, 0.12]], cut: [420, 0.5], q: 2.5, dist: 8,  noise: 0.04 },
    turbo:    { cyl: 6, idle: 950,  red: 7800,  parts: [["sawtooth", 1, 0.45], ["sawtooth", 1.5, 0.18], ["square", 3, 0.06]], cut: [650, 0.65], q: 4, dist: 12, noise: 0.05, turbo: true, pops: true },
    v8:       { cyl: 8, idle: 720,  red: 6300,  parts: [["sawtooth", 1, 0.5], ["sawtooth", 0.5, 0.5], ["triangle", 0.25, 0.45]], cut: [260, 0.32], q: 3, dist: 30, noise: 0.05, lope: true, pops: true },
    electric: { electric: true, idle: 0, red: 16000, cut: [900, 0.22], q: 6, noise: 0.015 },
    diesel:   { cyl: 4, idle: 780,  red: 4700,  parts: [["sawtooth", 1, 0.5], ["square", 0.5, 0.35], ["sawtooth", 0.25, 0.25]], cut: [300, 0.35], q: 2, dist: 35, noise: 0.03, clatter: true },
    screamer: { cyl: 4, idle: 1400, red: 12500, parts: [["square", 1, 0.35], ["sawtooth", 2, 0.22], ["sawtooth", 1, 0.3]], cut: [1100, 0.9], q: 6, dist: 6, noise: 0.03, pops: true }
  };

  function curve(amount) {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + amount) * x / (1 + amount * Math.abs(x)); }
    return c;
  }

  function Engine(profileId) {
    this.p = PROFILES[profileId] || PROFILES.hatch;
    this.rpm = this.p.idle; this.throttle = 0; this.alive = false; this.boost = 0;
  }
  Engine.prototype.start = function () {
    if (!ensure() || this.alive) return;
    const p = this.p, t = now();
    this.alive = true;
    this.out = ctx.createGain(); this.out.gain.value = 0.0001;
    this.out.gain.exponentialRampToValueAtTime(0.55, t + 0.25);
    this.filter = ctx.createBiquadFilter(); this.filter.type = "lowpass"; this.filter.Q.value = p.q;
    this.filter.connect(this.out); this.out.connect(master);
    this.oscs = [];
    this.sum = ctx.createGain(); this.sum.gain.value = 0.7;
    if (p.electric) {
      [["sine", 1, 0.35], ["triangle", 1.5, 0.15], ["square", 0.5, 0.04], ["sine", 3.02, 0.05]].forEach(([type, mul, g]) => {
        const o = ctx.createOscillator(), gg = ctx.createGain();
        o.type = type; gg.gain.value = g; o.connect(gg); gg.connect(this.sum); o.start();
        this.oscs.push([o, mul]);
      });
      this.sum.connect(this.filter);
      this.filter.type = "bandpass";
    } else {
      p.parts.forEach(([type, mul, g]) => {
        const o = ctx.createOscillator(), gg = ctx.createGain();
        o.type = type; gg.gain.value = g; o.detune.value = (Math.random() - 0.5) * 12;
        o.connect(gg); gg.connect(this.sum); o.start();
        this.oscs.push([o, mul]);
      });
      this.shaper = ctx.createWaveShaper(); this.shaper.curve = curve(p.dist);
      this.sum.connect(this.shaper); this.shaper.connect(this.filter);
      if (p.lope) {
        this.lfo = ctx.createOscillator(); this.lfo.type = "sine";
        this.lfoGain = ctx.createGain(); this.lfoGain.gain.value = 0.35;
        this.lfo.connect(this.lfoGain); this.lfoGain.connect(this.sum.gain); this.lfo.start();
      }
      if (p.clatter) {
        this.clat = noise(true);
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = 1.2;
        this.clatGain = ctx.createGain(); this.clatGain.gain.value = 0;
        this.clatLfo = ctx.createOscillator(); this.clatLfo.type = "square";
        const lg = ctx.createGain(); lg.gain.value = 0.06;
        this.clatLfo.connect(lg); lg.connect(this.clatGain.gain);
        this.clat.connect(bp); bp.connect(this.clatGain); this.clatGain.connect(this.out);
        this.clat.start(); this.clatLfo.start();
      }
      if (p.turbo) {
        this.whistle = ctx.createOscillator(); this.whistle.type = "sine";
        this.whistleGain = ctx.createGain(); this.whistleGain.gain.value = 0;
        this.whistle.connect(this.whistleGain); this.whistleGain.connect(this.out); this.whistle.start();
      }
    }
    this.air = noise(true);
    this.airF = ctx.createBiquadFilter(); this.airF.type = "lowpass"; this.airF.frequency.value = 600;
    this.airG = ctx.createGain(); this.airG.gain.value = p.noise;
    this.air.connect(this.airF); this.airF.connect(this.airG); this.airG.connect(this.out); this.air.start();
    this.set(this.p.idle, 0, true);
  };
  Engine.prototype.set = function (rpm, throttle, instant) {
    if (!this.alive) return;
    const p = this.p, t = now(), tc = instant ? 0.001 : 0.045;
    const prev = this.rpm;
    this.rpm = Math.max(p.idle, Math.min(p.red * 1.02, rpm));
    this.throttle = throttle;
    if (p.electric) {
      const base = 60 + this.rpm * 0.13;
      this.oscs.forEach(([o, mul]) => o.frequency.setTargetAtTime(base * mul, t, tc));
      this.filter.frequency.setTargetAtTime(p.cut[0] + this.rpm * p.cut[1], t, tc);
      this.out.gain.setTargetAtTime(0.12 + throttle * 0.45 + this.rpm / p.red * 0.15, t, 0.08);
    } else {
      const f = this.rpm / 60 * p.cyl / 2;
      this.oscs.forEach(([o, mul]) => o.frequency.setTargetAtTime(f * mul, t, tc));
      this.filter.frequency.setTargetAtTime(p.cut[0] + this.rpm * p.cut[1] * (0.6 + throttle * 0.6), t, tc);
      this.out.gain.setTargetAtTime(0.3 + throttle * 0.35, t, 0.06);
      if (this.lfo) this.lfo.frequency.setTargetAtTime(f / 4, t, tc);
      if (this.clatLfo) { this.clatLfo.frequency.setTargetAtTime(f, t, tc); this.clatGain.gain.setTargetAtTime(0.02 + throttle * 0.04, t, 0.05); }
      if (this.whistle) {
        this.boost += ((throttle > 0.4 && this.rpm > p.red * 0.35 ? 1 : 0) - this.boost) * 0.08;
        this.whistle.frequency.setTargetAtTime(1800 + this.rpm * 0.45, t, 0.08);
        this.whistleGain.gain.setTargetAtTime(this.boost * 0.035, t, 0.1);
      }
      if (p.pops && prev - this.rpm > p.red * 0.08 && Math.random() < 0.6) this.pop();
    }
    this.airF.frequency.setTargetAtTime(500 + this.rpm * 0.12, t, 0.05);
    this.airG.gain.setTargetAtTime(p.noise * (0.6 + throttle), t, 0.05);
  };
  Engine.prototype.pop = function () {
    if (!this.alive) return;
    burst(0.07, "lowpass", 900, 1, 0.5);
    tone(70, 0.08, "sine", 0.3);
  };
  Engine.prototype.shift = function () {
    if (!this.alive) return;
    if (this.p.turbo) { const f = burst(0.4, "bandpass", 4000, 1.5, 0.22); if (f) f.frequency.exponentialRampToValueAtTime(1500, now() + 0.35); this.boost = 0; }
    if (this.p.electric) tone(1800, 0.12, "sine", 0.04, 0, 2600);
    else if (this.p.pops) this.pop();
  };
  Engine.prototype.stop = function () {
    if (!this.alive) return;
    this.alive = false;
    const t = now();
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(0.0001, t, 0.15);
    const nodes = [...this.oscs.map(x => x[0]), this.lfo, this.clat, this.clatLfo, this.whistle, this.air].filter(Boolean);
    setTimeout(() => { nodes.forEach(n => { try { n.stop(); } catch (e) {} }); try { this.out.disconnect(); } catch (e) {} }, 900);
  };

  function engine(id) { return new Engine(id); }

  /* Tyre squeal: filtered noise that wobbles. intensity 0..1 */
  function screech(intensity) {
    if (!ensure()) return;
    const t = now();
    if (!screechNode) {
      const n = noise(true), bp = ctx.createBiquadFilter(), bp2 = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = "bandpass"; bp.frequency.value = 2300; bp.Q.value = 9;
      bp2.type = "bandpass"; bp2.frequency.value = 3400; bp2.Q.value = 12;
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 11; lg.gain.value = 260;
      lfo.connect(lg); lg.connect(bp.frequency); lg.connect(bp2.frequency);
      g.gain.value = 0;
      n.connect(bp); n.connect(bp2); bp.connect(g); bp2.connect(g); g.connect(master);
      n.start(); lfo.start();
      screechNode = { n, lfo, g };
    }
    screechNode.g.gain.setTargetAtTime(Math.max(0, intensity) * 0.6, t, intensity > 0 ? 0.03 : 0.12);
  }
  function stopAll() {
    if (screechNode) { screechNode.g.gain.setTargetAtTime(0, now(), 0.05); }
  }

  /* Short engine demo for the garage */
  function demo(profileId) {
    if (!ensure()) return null;
    const e = engine(profileId), p = e.p;
    e.start();
    const seq = [[0, p.idle, 0], [500, p.red * 0.75, 1], [900, p.idle * 1.2, 0], [1300, p.red * 0.95, 1], [1800, p.idle, 0], [2300, p.red * 0.55, 0.7], [2700, p.idle, 0]];
    seq.forEach(([ms, rpm, th]) => setTimeout(() => e.set(rpm, th), ms));
    setTimeout(() => e.stop(), 3300);
    return e;
  }

  return { ensure, setVolume, click, error, beep, fanfare, pop, unlock, engine, screech, stopAll, demo, PROFILES };
})();
