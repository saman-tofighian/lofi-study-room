import { STATIONS, barEvents, midiToFreq, mulberry32, swingOffset } from './music';

// موسیقیِ لوفیِ زنده با WebAudio: رودز، باس، درامِ سوینگ‌دار، ملودیِ تصادفیِ کم‌پشت،
// کراکلِ وینیل و باران. هیچ فایل صوتی‌ای لازم نیست.
const LOOKAHEAD = 0.14;

function noiseBuffer(ctx, secs, fn) {
  const len = Math.floor(ctx.sampleRate * secs);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = fn(i, len);
  }
  return b;
}

class Engine {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.stationId = 'rainy';
    this.volume = 0.6;
    this.rainVol = 0;
    this.vinylVol = 0.25;
    this.sfxOn = true;
    this.timer = 0;
  }

  ensure() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      const c = (this.ctx = new A());
      this.master = c.createGain();
      this.master.gain.value = 0.9;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
      this.analyser = c.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.master.connect(comp); comp.connect(c.destination); comp.connect(this.analyser);

      this.musicGain = c.createGain();
      this.musicGain.gain.value = 0.0001;
      this.tone = c.createBiquadFilter();
      this.tone.type = 'lowpass'; this.tone.frequency.value = 2600; this.tone.Q.value = 0.5;
      this.musicGain.connect(this.tone); this.tone.connect(this.master);

      const rev = c.createConvolver();
      rev.buffer = noiseBuffer(c, 2.4, (i, n) => (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6));
      const revGain = c.createGain();
      revGain.gain.value = 0.28;
      this.tone.connect(rev); rev.connect(revGain); revGain.connect(this.master);

      this.delay = c.createDelay(1.5);
      const fb = c.createGain(); fb.gain.value = 0.34;
      const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 1800;
      this.delay.connect(dl); dl.connect(fb); fb.connect(this.delay); dl.connect(this.musicGain);

      this.noise = noiseBuffer(c, 2, () => Math.random() * 2 - 1);

      // کراکل وینیل: خش‌خش کم + «تَق»های پراکنده
      const crack = c.createBufferSource();
      crack.buffer = noiseBuffer(c, 5, (i) => {
        let v = (Math.random() * 2 - 1) * 0.012;
        if (Math.random() < 0.00035) v += (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.6);
        return v;
      });
      crack.loop = true;
      const chp = c.createBiquadFilter(); chp.type = 'highpass'; chp.frequency.value = 900;
      this.vinylGain = c.createGain(); this.vinylGain.gain.value = this.vinylVol * 0.5;
      crack.connect(chp); chp.connect(this.vinylGain); this.vinylGain.connect(this.master);
      crack.start();

      // باران: نویزِ باند-پس + رومبلِ کم‌فرکانس
      const rain = c.createBufferSource();
      rain.buffer = noiseBuffer(c, 4, () => Math.random() * 2 - 1);
      rain.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.45;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
      this.rainGain = c.createGain(); this.rainGain.gain.value = 0.0001;
      rain.connect(bp); bp.connect(lp); lp.connect(this.rainGain);
      const rum = c.createBiquadFilter(); rum.type = 'lowpass'; rum.frequency.value = 380;
      const rumG = c.createGain(); rumG.gain.value = 0.35;
      rain.connect(rum); rum.connect(rumG); rumG.connect(this.rainGain);
      this.rainGain.connect(this.master);
      rain.start();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setVolume(v) {
    this.volume = v;
    if (this.ctx && this.playing) this.musicGain.gain.setTargetAtTime(Math.max(0.0001, v * 0.9), this.ctx.currentTime, 0.08);
  }
  setRain(v) {
    this.rainVol = v;
    if (this.ctx) this.rainGain.gain.setTargetAtTime(Math.max(0.0001, v * 0.55), this.ctx.currentTime, 0.25);
  }
  setVinyl(v) {
    this.vinylVol = v;
    if (this.ctx) this.vinylGain.gain.setTargetAtTime(v * 0.5, this.ctx.currentTime, 0.1);
  }

  play(stationId = this.stationId) {
    const c = this.ensure();
    if (!c) return;
    this.stationId = stationId;
    const st = STATIONS[stationId];
    this.tone.frequency.setTargetAtTime(st.tone, c.currentTime, 0.1);
    clearTimeout(this.timer);
    this.rnd = mulberry32(stationId.length * 977 + 13);
    this.bar = 0;
    this.step = 0;
    this.barEv = barEvents(st, 0, this.rnd);
    this.nextTime = c.currentTime + 0.12;
    this.playing = true;
    this.musicGain.gain.cancelScheduledValues(c.currentTime);
    this.musicGain.gain.setTargetAtTime(Math.max(0.0001, this.volume * 0.9), c.currentTime, 0.35);
    const loop = () => {
      if (!this.playing) return;
      this.schedule();
      this.timer = setTimeout(loop, 30);
    };
    loop();
  }

  stop() {
    if (!this.ctx) return;
    this.playing = false;
    clearTimeout(this.timer);
    this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
  }

  setStation(id) {
    this.stationId = id;
    if (this.playing) {
      const c = this.ctx;
      this.musicGain.gain.setTargetAtTime(0.0001, c.currentTime, 0.12);
      clearTimeout(this.timer);
      setTimeout(() => this.playing && this.play(id), 380);
    }
  }

  schedule() {
    const c = this.ctx;
    const st = STATIONS[this.stationId];
    const stepDur = 60 / st.bpm / 4;
    while (this.nextTime < c.currentTime + LOOKAHEAD) {
      const base = this.nextTime;
      const off = swingOffset(this.step, st.swing, stepDur);
      for (const e of this.barEv) if (e.step === this.step) this.fire(e, base + off + (Math.random() - 0.5) * 0.012, stepDur);
      this.step++;
      if (this.step === 16) {
        this.step = 0;
        this.bar++;
        this.barEv = barEvents(st, this.bar, this.rnd);
      }
      this.nextTime += stepDur;
    }
  }

  fire(e, t, sd) {
    const dur = (e.dur || 2) * sd;
    switch (e.kind) {
      case 'chord': this.rhodes(e.notes, t, dur, e.vel); break;
      case 'bass': this.bassNote(e.note, t, dur, e.vel); break;
      case 'kick': this.kick(t, e.vel); break;
      case 'snare': this.snare(t, e.vel); break;
      case 'brush': this.brush(t, e.vel); break;
      case 'hat': this.hat(t, e.vel, e.open); break;
      case 'melody': this.melody(e.note, t, dur, e.vel); break;
      default:
    }
  }

  env(g, t, a, peak, d, sus, rel, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * sus), t + a + d);
    g.gain.setValueAtTime(Math.max(0.0002, peak * sus), t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
  }

  rhodes(notes, t, dur, vel) {
    const c = this.ctx;
    notes.forEach((m, i) => {
      const t0 = t + i * 0.011;
      const f = midiToFreq(m);
      const g = c.createGain();
      this.env(g, t0, 0.006, vel * 0.1, 0.5, 0.35, 0.9, dur);
      const parts = [['sine', 1, 1], ['sine', 2, 0.28], ['triangle', 1, 0.22]];
      for (const [type, mult, amp] of parts) {
        const o = c.createOscillator();
        const og = c.createGain();
        o.type = type; o.frequency.value = f * mult; o.detune.value = (Math.random() - 0.5) * 10;
        og.gain.value = amp;
        o.connect(og); og.connect(g);
        o.start(t0); o.stop(t0 + dur + 1);
      }
      g.connect(this.musicGain);
    });
  }

  bassNote(m, t, dur, vel) {
    const c = this.ctx;
    const f = midiToFreq(m);
    const g = c.createGain();
    this.env(g, t, 0.012, vel * 0.3, 0.25, 0.5, 0.18, dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    for (const [type, amp] of [['sine', 1], ['triangle', 0.3]]) {
      const o = c.createOscillator(); const og = c.createGain();
      o.type = type; o.frequency.value = f; og.gain.value = amp;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.3);
    }
    lp.connect(g); g.connect(this.musicGain);
  }

  kick(t, vel) {
    const c = this.ctx;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.85 * vel, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + 0.32);
  }

  noiseSrc(t, dur) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loopStart = Math.random();
    s.start(t, Math.random() * 1.2, dur);
    return s;
  }

  snare(t, vel) {
    const c = this.ctx;
    const n = this.noiseSrc(t, 0.2);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    n.connect(bp); bp.connect(g); g.connect(this.musicGain);
    const o = c.createOscillator(); const og = c.createGain();
    o.type = 'triangle'; o.frequency.value = 190;
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.16 * vel, t + 0.003); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(og); og.connect(this.musicGain); o.start(t); o.stop(t + 0.12);
  }

  brush(t, vel) {
    const c = this.ctx;
    const n = this.noiseSrc(t, 0.3);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1 * vel, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    n.connect(hp); hp.connect(g); g.connect(this.musicGain);
  }

  hat(t, vel, open) {
    const c = this.ctx;
    const d = open ? 0.2 : 0.045;
    const n = this.noiseSrc(t, d + 0.02);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7200;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11 * vel, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    n.connect(hp); hp.connect(g); g.connect(this.musicGain);
  }

  melody(m, t, dur, vel) {
    const c = this.ctx;
    const f = midiToFreq(m);
    const g = c.createGain();
    this.env(g, t, 0.01, vel * 0.09, 0.3, 0.4, 0.5, dur);
    for (const [type, mult, amp] of [['triangle', 1, 1], ['sine', 2, 0.18]]) {
      const o = c.createOscillator(); const og = c.createGain();
      o.type = type; o.frequency.value = f * mult; o.detune.value = (Math.random() - 0.5) * 14; og.gain.value = amp;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.7);
    }
    g.connect(this.musicGain);
    const send = c.createGain(); send.gain.value = 0.55;
    this.delay.delayTime.value = (60 / STATIONS[this.stationId].bpm) * 0.75;
    g.connect(send); send.connect(this.delay);
  }

  getSpectrum(out) {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(out);
    return true;
  }

  // ---- افکت‌های رابط ----
  bell(kind = 'focus') {
    const c = this.ensure();
    if (!c || !this.sfxOn) return;
    const base = kind === 'focus' ? [660, 880, 1320] : [523.25, 659.25, 784];
    base.forEach((f, i) => {
      const t = c.currentTime + i * 0.16;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 1.7);
    });
  }
  click() {
    const c = this.ensure();
    if (!c || !this.sfxOn) return;
    const t = c.currentTime;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(320, t + 0.05);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.1);
  }
  purr(secs = 2.4) {
    const c = this.ensure();
    if (!c || !this.sfxOn) return;
    const t = c.currentTime;
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    const g = c.createGain(); g.gain.value = 0.0001;
    const lfo = c.createOscillator(); const lg = c.createGain();
    lfo.frequency.value = 24; lg.gain.value = 0.12;
    lfo.connect(lg); lg.connect(g.gain);
    g.gain.setTargetAtTime(0.12, t, 0.15);
    g.gain.setTargetAtTime(0.0001, t + secs - 0.5, 0.2);
    n.connect(lp); lp.connect(g); g.connect(this.master);
    n.start(t); lfo.start(t); n.stop(t + secs); lfo.stop(t + secs);
  }
}

export const lofi = new Engine();
