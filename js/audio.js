// Sound effects and the robot voice are files in audio/ (made by the scripts in tools/).
// The music is played live from the tunes below. If files cannot load, simple beeps and the device's own voice stand in.
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '');
/* Tunes: 8 eighth-notes to a bar. Numbers are notes of the scale (8 is the high "do", a=10, b=11, c=12), - is a rest.
   ch: the chord for each bar. A is played twice, then B, then A again. */
const TUNES = [
  { key: 0, bpm: 148, lead: 'whistle', A: ['1-3-5-35', '6-6-5---', '4-6-8-64', '5-3-1---', '2-4-5-42', '3-5-8-5-', '7-5-4-2-', '1-3-1---'], a: [1, 4, 4, 1, 5, 1, 5, 1], B: ['8-8-6-4-', '6-8-6---', '5-8-5-3-', '5-3-1---', '4-6-8-6-', '5-8-a-8-', '9-7-5-7-', '8---8---'], b: [4, 4, 1, 1, 4, 1, 5, 1] },
  { key: 5, bpm: 156, lead: 'glock', A: ['5-5-3-5-', '8---5---', '6-6-4-6-', '5---3---', '5-5-3-5-', '8-9-a---', '9-7-5-7-', '8-------'], a: [1, 1, 4, 1, 1, 1, 5, 1], B: ['a-a-8-a-', '6-8-6---', '9-9-7-9-', '5-7-5---', 'a-8-5-8-', '6-8-4-6-', '5-7-9-7-', '8-5-8---'], b: [1, 4, 5, 5, 1, 4, 5, 1] },
  { key: 7, bpm: 142, lead: 'whistle', A: ['3--21-3-', '5---5---', '6--54-6-', '8---8---', '7--65-7-', '9---7---', '8-5-3-5-', '1---1---'], a: [1, 1, 4, 4, 5, 5, 1, 1], B: ['6-8-6-8-', 'a---8---', '5-8-5-8-', 'a---8---', '4-6-8-6-', '5-8-5-3-', '2-5-7-5-', '8-9-8---'], b: [6, 6, 1, 1, 4, 1, 5, 1] },
  { key: 2, bpm: 152, lead: 'glock', A: ['1-1-5-5-', '6-8-5---', '4-4-1-1-', '5-3-1---', '8-7-6-8-', '5-3-5-8-', '7-9-5-7-', '8---5-8-'], a: [1, 1, 4, 1, 4, 1, 5, 1], B: ['3-5-8-5-', '7-5-9---', '6-8-a-8-', '6-4-8---', '5-8-a-8-', '9-7-5-7-', '4-6-5-7-', '8-5-1---'], b: [1, 5, 6, 4, 1, 5, 5, 1] },
  { key: 9, bpm: 160, lead: 'whistle', A: ['5--55-3-', '5-8-5---', '6--66-4-', '6-8-6---', '5--55-3-', '8-a-8---', '9--87-5-', '8---1---'], a: [1, 1, 4, 4, 1, 1, 5, 1], B: ['4-6-8---', '6-8-b---', '3-5-8---', '5-8-a---', '4-6-8-6-', '5-3-5-8-', '9-9-7-7-', '8-8-8---'], b: [4, 4, 1, 1, 4, 1, 5, 1] },
  // 5: tip-toe music for bosses. 6: party.
  { key: 9, bpm: 138, lead: 'tuba', minor: true, A: ['1-1-3-1-', '5-5-3---', '4-4-6-4-', '3-1-1---', '1-1-3-5-', '8-8-5---', '7-5-4-2-', '1---1---'], a: [1, 1, 4, 1, 1, 1, 5, 1], B: ['6-8-6-4-', '5-3-5---', '6-8-6-4-', '5-7-9---', '8-6-4-6-', '5-3-1-3-', '5-7-9-7-', '8-5-1---'], b: [4, 1, 4, 5, 4, 1, 5, 1] },
  { key: 0, bpm: 168, lead: 'glock', A: ['1-3-5-8-', '8-6-8---', '5-8-a-8-', '9-7-5---', '1-3-5-8-', '8-6-8-a-', '9-5-7-9-', '8---8---'], a: [1, 4, 1, 5, 1, 4, 5, 1], B: ['a-8-5-8-', 'a-8-a---', '6-8-b-8-', '6-8-6---', '5-8-a-8-', '4-6-8-6-', '9-9-7-5-', '8-a-c---'], b: [1, 1, 4, 4, 1, 4, 5, 1] },
];
const Music = {
  // Instruments are drawn once into small buffers, then played faster or slower for each note.
  make(c) {
    const S = c.sampleRate, buf = (d, f) => { const b = c.createBuffer(1, S * d | 0, S), x = b.getChannelData(0); f(x); return b; };
    const pluck = (hz, d, damp, soft) => buf(d, x => { // a real plucked-string model
      const n = Math.round(S / hz), l = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { p += ((Math.random() * 2 - 1) - p) * soft; l[i] = p; }
      for (let i = 0; i < x.length; i++) { const k = i % n; x[i] = l[k]; l[k] = (l[k] + l[(k + 1) % n]) * .5 * damp; } let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, (x.length - i) / 800) / m;
    });
    const additive = (hz, d, f) => buf(d, x => { for (let i = 0; i < x.length; i++) x[i] = f(i / S, 2 * Math.PI * hz) * Math.min(1, i / 60) * Math.min(1, (x.length - i) / 800); });
    const burst = (d, k, lp) => buf(d, x => { let p = 0; for (let i = 0; i < x.length; i++) { const t = i / S; p += ((Math.random() * 2 - 1) - p) * lp; x[i] = p * k(t); } });
    this.i = {
      uke: [261.63, pluck(261.63, .7, .993, .55)], bass: [65.41, pluck(65.41, .7, .994, .16)],
      glock: [1046.5, additive(1046.5, 1, (t, w) => (Math.sin(w * t) * Math.exp(-t * 5) + .3 * Math.sin(w * 2.76 * t) * Math.exp(-t * 11) + .1 * Math.sin(w * 5.4 * t) * Math.exp(-t * 22)) * .7)],
      whistle: [1046.5, additive(1046.5, 1.2, (t, w) => Math.sin(w * t + Math.min(1, t * 5) * .09 * Math.sin(36 * t) * 6) * Math.min(1, t * 40) * Math.exp(-t * 1.2) * .6 + (Math.random() - .5) * .05 * Math.exp(-t * 6))],
      tuba: [130.81, additive(130.81, .8, (t, w) => (Math.sin(w * t) + .5 * Math.sin(2 * w * t) + .28 * Math.sin(3 * w * t) + .12 * Math.sin(4 * w * t)) * Math.min(1, t * 45) * Math.exp(-t * 4) * .5)],
      clap: [1, burst(.16, t => (t < .03 ? (t % .01 < .004 ? 1 : .25) : Math.exp(-(t - .03) * 40)), .75)], shake: [1, burst(.06, t => Math.sin(Math.min(1, t * 60) * 1.57) * Math.exp(-t * 60), 1)],
      kick: [1, additive(1, .22, t => Math.sin(2 * Math.PI * (48 * t + 5.5 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 15))],
    };
  },
  note(c, out, ins, hz, at, v, d) {
    const [base, b] = this.i[ins], s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = base === 1 ? 1 : hz / base;
    g.gain.setValueAtTime(v, at); if (d) { g.gain.setValueAtTime(v, at + d); g.gain.exponentialRampToValueAtTime(.001, at + d + .08); } s.connect(g).connect(out); s.start(at); if (d) s.stop(at + d + .1);
  },
  hz(T, deg, oct) { const sc = T.minor ? [0, 2, 3, 5, 7, 8, 11] : [0, 2, 4, 5, 7, 9, 11], n = deg - 1; return 261.63 * 2 ** ((T.key > 6 ? T.key - 12 : T.key) / 12 + sc[(n % 7 + 7) % 7] / 12 + Math.floor(n / 7) + oct); },
  // Plays one eighth-note step; returns how long it lasts.
  step(c, out, T, n, at) {
    const e = 60 / T.bpm / 2, form = 'AABA', bars = 8, k = n % (bars * 8 * 4), part = form[k / 64 | 0], bar = (k % 64) >> 3, q = k % 8, swing = q % 2 ? e * .22 : 0, t = at + swing, turn = (n / 256 | 0) % 2, chord = T[part.toLowerCase()][bar], H = (d, o) => this.hz(T, d, o);
    if (q % 4 === 0) this.note(c, out, 'bass', H(q ? chord + 4 - (chord > 3 ? 7 : 0) : chord, -2), t, .62, e * 1.7);
    if (q % 4 === 0) this.note(c, out, 'kick', 1, t, .5); if (q % 4 === 2) { for (let i = 0; i < 3; i++) this.note(c, out, 'uke', H(chord + i * 2 - (chord + i * 2 > 7 ? 7 : 0), 0), t + i * .009, .2, e * 1.2); this.note(c, out, 'clap', 1, t, .17); }
    if (q % 4 === 3) for (let i = 0; i < 3; i++) this.note(c, out, 'uke', H(chord + i * 2 - (chord + i * 2 > 7 ? 7 : 0), 0), t + i * .006, .1, e * .5);
    this.note(c, out, 'shake', 1, t, q % 2 ? .1 : .05);
    const ch = T[part][bar][q]; if (ch !== '-') {
      const d = parseInt(ch, 16); let len = 1; while (q + len < 8 && T[part][bar][q + len] === '-') len++;
      const lead = turn && T.lead !== 'tuba' ? (T.lead === 'glock' ? 'whistle' : 'glock') : T.lead; this.note(c, out, lead, H(d, lead === 'tuba' ? -1 : 1), t, lead === 'whistle' ? .2 : lead === 'tuba' ? .4 : .27, lead === 'glock' ? 0 : e * Math.min(len, 3) * .85);
      if (part === 'B' || k >= 64) this.note(c, out, 'glock', H(d + (part === 'B' ? -2 : 2), 1), t, .07);
    }
    if (bar === 7 && q > 3 && part !== 'B') this.note(c, out, 'uke', H([5, 6, 7, 8][q - 4], 0), t, .16, e); // little run back to the start
    return e;
  },
};
const Sound = {
  ctx: null, muted: false, next: 0, n: 0, song: 0, tune: -1, playing: false, bufs: {}, have: null, talking: null,
  start() {
    try {
      if (!this.ctx) {
        const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination);
        this.out = g(this.muted ? 0 : .9, comp); this.sfx = g(.75, this.out); this.music = g(.42, this.out); this.voice = g(1.15, this.out);
        Music.make(c); setInterval(() => this.tick(), 60); this.load();
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch (e) { this.ctx = null; }
  },
  async load() {
    try { const l = await (await fetch('audio/list.json')).json(); this.have = new Set([...l.sfx.map(n => 'sfx/' + n), ...l.voice.map(n => 'voice/' + n)]); await Promise.all(l.sfx.map(n => this.get('sfx/' + n))); } catch (e) { this.have = this.have || new Set(); }
    if (this.waiting) { const w = this.waiting; this.waiting = null; if (performance.now() - w.t < 4000) this.say(w.text, true); }
  },
  get(n) { return this.bufs[n] ??= fetch('audio/' + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => this.ctx.decodeAudioData(a)).then(b => (this.bufs[n] = b)).catch(() => { delete this.bufs[n]; return null; }); },
  setMuted(m) { this.muted = m; if (this.ctx) this.out.gain.value = m ? 0 : .9; if (m) this.hush(); },
  hush() { this.want = null; try { this.talking?.stop(); } catch (e) { /* already over */ } this.talking = null; window.speechSynthesis?.cancel(); },
  play(name, v = 1, rate = 1, loop = false) {
    const b = this.bufs['sfx/' + name]; if (!this.ctx || this.muted || !(b instanceof AudioBuffer)) return null;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.loop = loop; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(this.sfx); s.start(); return { s, g };
  },
  tone(f, d = .15, type = 'square', v = .15, slide = 1, at = 0) {
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(this.sfx); o.start(t); o.stop(t + d);
  },
  burp(big) { this.play(big ? 'bigburp' : pick(['burp1', 'burp2', 'burp3']), 1.15, rnd(.92, 1.1)) || this.tone(big ? 70 : 100, .6, 'sawtooth', .4, .5); },
  fx(n) {
    const j = rnd(.94, 1.06), P = (...a) => this.play(...a), t = performance.now(); this.lastFx ??= {}; if (t - (this.lastFx[n] || 0) < 35) return; this.lastFx[n] = t;
    if (n === 'part') { this.up = ((this.up || 0) + 1) % 8; P('part', .5, 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][this.up] / 12) * .8) || this.tone(620, .1, 'triangle', .2); }
    else if (n === 'screw') { if (t - (this.lastScrew || 0) > 260) { this.lastScrew = t; P('screw', .5, j); } }
    else if (n === 'win') P('tada', .8); else if (n === 'human') P('chime', .8); else if (n === 'giggle') P(pick(['giggle1', 'giggle2']), .7, j);
    else if (n === 'fly') this.propeller(true); else if (n === 'mimic') P('chime', .6, 1.3);
    else P(n, { bonk: 1, clang: 1.1, zap: .9, alert: .5, no: .6, splat: .3, boost: .75, veg: .9, cheer: .9, kaboom: 1.2, cry: .4 }[n] || .8, j) || this.tone(300, .2, 'triangle', .25, .6);
  },
  // Spins up, whirs while you fly, then winds down.
  propeller(on) {
    if (on && !this.prop) { this.play('propup', .8); const p = this.prop = this.play('proploop', .001, 1, true); if (p) { const t = this.ctx.currentTime; p.g.gain.setValueAtTime(.001, t); p.g.gain.setValueAtTime(.001, t + .7); p.g.gain.linearRampToValueAtTime(.7, t + .9); } }
    else if (!on && this.prop) { const { s, g } = this.prop, t = this.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.4, t); g.gain.linearRampToValueAtTime(0, t + .15); s.stop(t + .2); this.play('propdown', .6); this.prop = null; }
  },
  tick() {
    const c = this.ctx; if (!c || !this.playing || this.muted || c.state !== 'running') { this.next = 0; return; }
    if (this.tune !== this.song) { this.tune = this.song; this.n = 0; } if (this.next < c.currentTime) this.next = c.currentTime + .06;
    while (this.next < c.currentTime + .22) this.next += Music.step(c, this.music, TUNES[this.song % TUNES.length], this.n++, this.next);
  },
  duck(on) { if (this.ctx) this.music.gain.setTargetAtTime(on ? .17 : .42, this.ctx.currentTime, on ? .05 : .3); },
  async say(text, force) {
    if (this.muted || !this.ctx) return; if (!this.have) { this.waiting = { text, t: performance.now() }; return; }
    if ((this.talking || this.want) && !force) return; this.hush(); const n = 'voice/' + slug(text), me = this.want = {};
    if (this.have.has(n)) {
      const b = await this.get(n); if (this.want !== me || this.muted) return; this.want = null;
      if (b) { const s = this.talking = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.voice); this.duck(true); s.onended = () => { if (this.talking === s) { this.talking = null; this.duck(false); } }; s.start(); return; }
    }
    this.want = null; (this.missing ??= new Set()).add(text);
    try { const u = new SpeechSynthesisUtterance(text); u.rate = .9; u.pitch = .2; u.lang = 'en'; speechSynthesis.speak(u); } catch (e) { /* no voice on this device */ }
  },
};
