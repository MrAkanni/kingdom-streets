// Kingdom Streets — generative background score and car radio (all synthesised, public-domain melodies)
const NOTE = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * Math.pow(2, (base + (+m[3] + 1) * 12 - 69) / 12); };
const midi = f => 69 + 12 * Math.log2(f / 440), fq = m => 440 * Math.pow(2, (m - 69) / 12);

// public-domain hymn & spiritual melodies (key of C, beats)
const SONGS = [
  { name: 'When the Saints Go Marching In', bpm: 112, meter: 4, notes: [['-', 3], ['C4', 1], ['E4', 1], ['F4', 1], ['G4', 4], ['-', 1], ['C4', 1], ['E4', 1], ['F4', 1], ['G4', 4], ['-', 1], ['C4', 1], ['E4', 1], ['F4', 1], ['G4', 2], ['E4', 2], ['C4', 2], ['E4', 2], ['D4', 4], ['-', 2], ['E4', 1], ['E4', 1], ['D4', 1], ['C4', 3], ['C4', 1], ['E4', 2], ['G4', 2], ['G4', 1], ['F4', 3], ['-', 1], ['E4', 1], ['F4', 1], ['G4', 2], ['E4', 2], ['C4', 2], ['D4', 2], ['C4', 4], ['-', 1]] },
  { name: 'Joyful, Joyful, We Adore Thee', bpm: 100, meter: 4, notes: [['E4', 1], ['E4', 1], ['F4', 1], ['G4', 1], ['G4', 1], ['F4', 1], ['E4', 1], ['D4', 1], ['C4', 1], ['C4', 1], ['D4', 1], ['E4', 1], ['E4', 1.5], ['D4', .5], ['D4', 2], ['E4', 1], ['E4', 1], ['F4', 1], ['G4', 1], ['G4', 1], ['F4', 1], ['E4', 1], ['D4', 1], ['C4', 1], ['C4', 1], ['D4', 1], ['E4', 1], ['D4', 1.5], ['C4', .5], ['C4', 2], ['D4', 1], ['D4', 1], ['E4', 1], ['C4', 1], ['D4', 1], ['E4', .5], ['F4', .5], ['E4', 1], ['C4', 1], ['D4', 1], ['E4', .5], ['F4', .5], ['E4', 1], ['D4', 1], ['C4', 1], ['D4', 1], ['G3', 2], ['E4', 1], ['E4', 1], ['F4', 1], ['G4', 1], ['G4', 1], ['F4', 1], ['E4', 1], ['D4', 1], ['C4', 1], ['C4', 1], ['D4', 1], ['E4', 1], ['D4', 1.5], ['C4', .5], ['C4', 2]] },
  { name: 'Amazing Grace', bpm: 84, meter: 3, notes: [['G3', 1], ['C4', 2], ['E4', .5], ['C4', .5], ['E4', 2], ['D4', 1], ['C4', 2], ['A3', 1], ['G3', 2], ['G3', 1], ['C4', 2], ['E4', .5], ['C4', .5], ['E4', 2], ['D4', 1], ['G4', 3], ['-', 2], ['E4', 1], ['G4', 1.5], ['E4', .5], ['G4', .5], ['E4', .5], ['C4', 2], ['G3', 1], ['A3', 1.5], ['C4', .5], ['C4', .5], ['A3', .5], ['G3', 2], ['G3', 1], ['C4', 2], ['E4', .5], ['C4', .5], ['E4', 2], ['D4', 1], ['C4', 3], ['-', 3]] },
];
// Christmas carols (public domain): Joy to the World (1719/1839), Silent Night (1818)
const XMAS = [
  { name: 'Joy to the World', bpm: 100, meter: 4, notes: [['C5', 1.5], ['B4', .5], ['A4', 1.5], ['G4', .5], ['F4', 1.5], ['E4', 1], ['D4', 1], ['C4', 1.5], ['-', .5], ['G4', .5], ['A4', 1.5], ['A4', .5], ['B4', 1.5], ['B4', .5], ['C5', 3], ['C5', .5], ['C5', .5], ['B4', .5], ['A4', .5], ['G4', .5], ['G4', .75], ['F4', .25], ['E4', .5], ['C5', .5], ['C5', .5], ['B4', .5], ['A4', .5], ['G4', .5], ['G4', .75], ['F4', .25], ['E4', .5], ['E4', .5], ['E4', .5], ['E4', .5], ['E4', .25], ['F4', .25], ['G4', 1.5], ['F4', .25], ['E4', .25], ['D4', .5], ['D4', .5], ['D4', .25], ['E4', .25], ['F4', 1.5], ['E4', .25], ['D4', .25], ['C4', .5], ['C5', 1], ['A4', .5], ['G4', .75], ['F4', .25], ['E4', .5], ['F4', .5], ['E4', 1], ['D4', 1], ['C4', 2], ['-', 2]] },
  { name: 'Silent Night', bpm: 72, meter: 3, notes: [['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3], ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', .5], ['B4', 1], ['C5', 3], ['E5', 3], ['C5', 1], ['G4', 1], ['E4', 1], ['G4', 1.5], ['F4', .5], ['D4', 1], ['C4', 6]] },
];
const CHORDS = { C: [60, 64, 67], F: [53, 57, 60], G: [55, 59, 62], Am: [57, 60, 64], Dm: [50, 53, 57], Em: [52, 55, 59] };
function chordFor(note) { if (!note) return 'C'; const pc = Math.round(midi(note)) % 12; return { 0: 'C', 4: 'C', 7: 'C', 5: 'F', 9: 'F', 2: 'G', 11: 'G' }[pc] || 'C'; }

export class Music {
  constructor(ctx, dest, noiseBuf) {
    this.ctx = ctx; this.noise = noiseBuf;
    this.out = ctx.createGain(); this.out.gain.value = 0.5; this.out.connect(dest);
    this.mode = 'off'; this.next = 0; this.step = 0; this.song = 0; this.ni = 0; this.noteLeft = 0; this.amb = { t: 0, chord: 0 };
    this.verb = this.makeVerb(); this.verb.connect(this.out);
    this.songs = SONGS;
  }
  makeVerb() {
    const c = this.ctx, len = c.sampleRate * 2.2, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const cv = c.createConvolver(); cv.buffer = buf; const g = c.createGain(); g.gain.value = 0.35; cv.connect(g);
    this.verbIn = cv; return g;
  }
  setChristmas(on) { this.songs = on ? [...XMAS, ...SONGS] : SONGS; }
  setVolume(v) { this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2); }
  setMode(m) { if (m === this.mode) return; this.mode = m; this.next = this.ctx.currentTime + 0.1; this.step = 0; this.ni = 0; this.noteLeft = 0; }
  voice(freq, t, dur, { type = 'triangle', vol = 0.1, attack = 0.01, release = 0.25, cutoff = 4000, verb = 0.3, detune = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = type; o.frequency.value = freq; o.detune.value = detune; f.type = 'lowpass'; f.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, dur - release)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    o.connect(f); f.connect(g); g.connect(this.out); if (verb) { const s = c.createGain(); s.gain.value = verb; g.connect(s); s.connect(this.verbIn); }
    o.start(t); o.stop(t + dur + release + 0.05);
  }
  kick(t, v = 0.5) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.32); }
  hit(t, freq, dur, v, type) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  update() {
    if (this.mode === 'off' || !this.ctx) return;
    const c = this.ctx; if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.25) {
      if (this.mode === 'ambient') this.ambientStep(this.next);
      else if (this.mode === 'fm' || this.mode === 'hymn') this.fmStep(this.next);
      else if (this.mode === 'chill') this.chillStep(this.next);
    }
  }
  // gentle generative pads + bell arpeggios for walking around
  ambientStep(t) {
    const prog = ['C', 'G', 'Am', 'F', 'C', 'Em', 'F', 'G'];
    const len = 0.5; // eighth-ish grid
    if (this.step % 16 === 0) {
      const ch = CHORDS[prog[(this.step / 16) % prog.length]];
      for (const m of ch) this.voice(fq(m - 12), t, 7.6, { type: 'sawtooth', vol: 0.016, attack: 1.8, release: 2, cutoff: 900, verb: 0.6, detune: (Math.random() - 0.5) * 12 });
      this.voice(fq(ch[0] - 24), t, 7.6, { type: 'sine', vol: 0.05, attack: 1, release: 1.5, cutoff: 400, verb: 0.2 });
      this.amb.chord = ch;
    }
    if (this.amb.chord && Math.random() < 0.42) { const m = this.amb.chord[Math.floor(Math.random() * 3)] + (Math.random() < 0.5 ? 12 : 0); this.voice(fq(m), t, 0.4, { type: 'sine', vol: 0.03, attack: 0.005, release: 1.2, verb: 0.8 }); }
    this.step++; this.next = t + len;
  }
  // "Kingdom FM": upbeat gospel band playing PD hymns
  fmStep(t) {
    const S = this.songs[this.song % this.songs.length], beat = 60 / S.bpm, sixteenth = beat / 4, meter = S.meter;
    const b = this.step % (meter * 4);
    const drums = this.mode === 'fm';
    if (drums && (b === 0 || (meter === 4 && b === 8))) this.kick(t, 0.45);
    if (drums && ((meter === 4 && (b === 4 || b === 12)) || (meter === 3 && (b === 4 || b === 8)))) this.hit(t, 1800, 0.16, 0.22, 'bandpass');
    if (drums && b % 2 === 0) this.hit(t, 8000, 0.04, b % 4 === 2 ? 0.07 : 0.04, 'highpass');
    if (this.noteLeft <= 0) {
      if (this.ni >= S.notes.length) { this.song++; this.ni = 0; this.step = 0; this.next = t + beat * 2; this.onSong && this.onSong(this.songs[this.song % this.songs.length].name); return; }
      const [n, d] = S.notes[this.ni++]; this.noteLeft = Math.round(d * 4);
      if (n !== '-') {
        const f = NOTE(n); this.cur = n;
        this.voice(f, t, d * beat * 0.92, { type: 'triangle', vol: 0.11, attack: 0.02, release: 0.2, cutoff: 3000, verb: 0.35 });
        this.voice(f * 2, t, d * beat * 0.5, { type: 'sine', vol: 0.025, attack: 0.01, release: 0.2, verb: 0.3 });
      }
    }
    if (b % (meter === 3 ? 4 : 8) === 0) {
      const ch = CHORDS[chordFor(this.cur ? NOTE(this.cur) : null)];
      this.voice(fq(ch[0] - 24), t, beat * 0.9, { type: 'triangle', vol: 0.12, cutoff: 600, verb: 0.05 });
      for (const m of ch) this.voice(fq(m - 12), t + sixteenth * 2, beat * 0.45, { type: 'square', vol: 0.012, cutoff: 1400, verb: 0.3 });
    }
    this.noteLeft--; this.step++; this.next = t + sixteenth;
  }
  // "Psalm Chill": lo-fi worship beat with jazzy chords
  chillStep(t) {
    const beat = 60 / 76, s16 = beat / 4, b = this.step % 64;
    const prog = [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]];
    const ch = prog[Math.floor(this.step / 16) % 4];
    if (b % 16 === 0) { for (const m of ch) this.voice(fq(m - 12), t, beat * 3.8, { type: 'sine', vol: 0.03, attack: 0.03, release: 0.8, cutoff: 1800, verb: 0.5, detune: (Math.random() - 0.5) * 8 }); this.voice(fq(ch[0] - 24), t, beat * 1.8, { type: 'sine', vol: 0.09, cutoff: 300, verb: 0 }); }
    if (b % 16 === 10) this.voice(fq(ch[0] - 24), t, beat, { type: 'sine', vol: 0.07, cutoff: 300, verb: 0 });
    const k = b % 16; if (k === 0 || k === 7 || k === 10) this.kick(t, 0.32); if (k === 4 || k === 12) this.hit(t, 1500, 0.2, 0.12, 'bandpass'); if (k % 2 === 0) this.hit(t + (k % 4 === 2 ? s16 * 0.25 : 0), 9000, 0.03, 0.025, 'highpass');
    if (Math.random() < 0.18 && k % 2 === 0) { const pent = [0, 2, 4, 7, 9], m = 72 + pent[Math.floor(Math.random() * 5)] - (Math.random() < 0.3 ? 12 : 0); this.voice(fq(m), t, beat * (Math.random() < 0.5 ? 0.5 : 1), { type: 'triangle', vol: 0.035, attack: 0.01, release: 0.5, cutoff: 2400, verb: 0.6 }); }
    this.step++; this.next = t + s16;
  }
}
export const STATIONS = [{ id: 'fm', name: 'Kingdom FM', sub: 'Gospel hymns' }, { id: 'chill', name: 'Psalm Chill', sub: 'Lo-fi worship beats' }, { id: 'off', name: 'Radio off', sub: '' }];
