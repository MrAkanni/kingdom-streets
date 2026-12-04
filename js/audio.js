// Kingdom Streetz — synthesised audio (no files needed)
import { Music } from './music.js';
export class Audio {
  constructor() { this.ctx = null; this.muted = false; this.radioOn = true; this.station = 'fm'; this.footMusic = true; this.musicVol = 0.5; this.engineOn = false; this.radioT = 0; this.noteI = 0; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8 * (this.vol ?? 1); this.master.connect(c.destination);
    // engine
    this.eGain = c.createGain(); this.eGain.gain.value = 0;
    this.eFilter = c.createBiquadFilter(); this.eFilter.type = 'lowpass'; this.eFilter.frequency.value = 500;
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o1.frequency.value = 40;
    this.o2 = c.createOscillator(); this.o2.type = 'square'; this.o2.frequency.value = 20;
    const g2 = c.createGain(); g2.gain.value = 0.35;
    this.o1.connect(this.eFilter); this.o2.connect(g2); g2.connect(this.eFilter); this.eFilter.connect(this.eGain); this.eGain.connect(this.master);
    this.o1.start(); this.o2.start();
    this.radioGain = c.createGain(); this.radioGain.gain.value = 0; this.radioGain.connect(this.master);
    // noise source for screech, city hum, footsteps
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const loop = (filterType, freq, q) => { const src = c.createBufferSource(); src.buffer = buf; src.loop = true; const f = c.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(this.master); src.start(); return g; };
    this.screechG = loop('bandpass', 1800, 6);
    this.humG = loop('lowpass', 260, 0.7);
    this.rainG = loop('highpass', 1400, 0.5); this.rainLoG = loop('lowpass', 500, 0.6);
    this.ambT = 0;
    this.music = new Music(c, this.master, buf); this.music.setVolume(this.musicVol); if (this.xmas) this.music.setChristmas(true);
  }
  noise(dur, freq, vol, type = 'bandpass', when = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + when, src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  step() { this.noise(0.08, 900 + Math.random() * 400, 0.06, 'bandpass'); }
  door() { this.noise(0.18, 300, 0.35, 'lowpass'); this.tone(120, 0.15, 'sine', 0.2); }
  screech(amount) { if (!this.ctx) return; this.screechG.gain.setTargetAtTime(Math.min(0.12, amount * 0.12), this.ctx.currentTime, 0.05); }
  ambient(dt, night, onFoot) {
    if (!this.ctx) return;
    this.humG.gain.setTargetAtTime(0.05, this.ctx.currentTime, 0.5);
    this.ambT -= dt; if (this.ambT > 0) return;
    this.ambT = 0.6 + Math.random() * 2.2;
    if (night > 0.6) { for (let k = 0; k < 3; k++) this.tone(4200 + Math.random() * 300, 0.05, 'sine', 0.015, k * 0.07); }
    else if (onFoot || Math.random() < 0.4) {
      const f = 2400 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) { const c = this.ctx, t = c.currentTime + k * 0.11, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (Math.random() < 0.5 ? 1.4 : 0.7), t + 0.08); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.025, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.1); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.12); }
    }
  }
  rain(k, inCar) { if (!this.ctx) return; const t = this.ctx.currentTime; this.rainG.gain.setTargetAtTime(k * (inCar ? 0.05 : 0.09), t, 0.4); this.rainLoG.gain.setTargetAtTime(k * (inCar ? 0.09 : 0.05), t, 0.4); }
  thunder(dist = 1) { if (!this.ctx) return; const d = 0.15 + dist * 1.2; this.noise(2.6, 90, 0.55 / (0.6 + dist), 'lowpass', d); this.noise(1.2, 160, 0.3 / (0.6 + dist), 'lowpass', d + 0.05); this.noise(0.4, 900, 0.12 / (0.6 + dist), 'bandpass', d); }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.8 * (this.vol ?? 1); }
  setMaster(v) { this.vol = v; if (this.master && !this.muted) this.master.gain.value = 0.8 * v; }
  engine(inCar, speed, throttle) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, s = Math.abs(speed);
    const f = 38 + s * 4.2 + throttle * 10;
    this.o1.frequency.setTargetAtTime(f, t, 0.08); this.o2.frequency.setTargetAtTime(f / 2, t, 0.08);
    this.eFilter.frequency.setTargetAtTime(300 + s * 40 + throttle * 300, t, 0.1);
    this.eGain.gain.setTargetAtTime(inCar ? 0.07 + Math.min(0.08, s * 0.004) : 0, t, 0.15);
  }
  tone(freq, dur, type = 'sine', vol = 0.2, when = 0, dest) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  horn() { this.tone(392, 0.4, 'square', 0.12); this.tone(494, 0.4, 'square', 0.1); }
  chime() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.18, i * 0.08)); }
  pickup() { [660, 880].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.15, i * 0.07)); }
  fail() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.18, i * 0.18)); }
  passed() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, i === 5 ? 1.2 : 0.35, 'triangle', 0.22, i * 0.14)); [262, 330, 392].forEach(f => this.tone(f, 1.8, 'sine', 0.12, 0.7)); }
  alert() { [880, 660, 880, 660].forEach((f, i) => this.tone(f, 0.14, 'square', 0.06, i * 0.15)); }
  bump() { this.tone(90, 0.25, 'sawtooth', 0.25); }
  siren(on) {
    if (!this.ctx) return;
    if (!this.sirenO) { const c = this.ctx; this.sirenO = c.createOscillator(); this.sirenO.type = 'square'; this.sirenG = c.createGain(); this.sirenG.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; this.sirenO.connect(f); f.connect(this.sirenG); this.sirenG.connect(this.master); this.sirenO.start(); }
    const t = this.ctx.currentTime; this.sirenG.gain.setTargetAtTime(on ? 0.035 : 0, t, 0.1);
    if (on) this.sirenO.frequency.setTargetAtTime(Math.sin(t * 4) > 0 ? 960 : 720, t, 0.02);
  }
  setMusicVol(v) { this.musicVol = v; if (this.music) this.music.setVolume(v); }
  radio(inCar, dt) {
    if (!this.music) return;
    this.music.setMode(inCar ? this.station : this.hymn ? 'hymn' : (this.footMusic ? 'ambient' : 'off'));
    this.music.update();
  }
}
