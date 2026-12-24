// Sound, music and the friendly voice. Everything is made live with Web Audio.
const Sound = {
  ctx: null, muted: false, beat: 0, next: 0, song: 0, playing: false,
  start() {
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : .5; this.out.connect(this.ctx.destination);
        const n = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate), d = n.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = n; setInterval(() => this.tick(), 60);
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch (e) { this.ctx = null; }
  },
  setMuted(m) { this.muted = m; if (this.ctx) this.out.gain.value = m ? 0 : .5; if (m && window.speechSynthesis) speechSynthesis.cancel(); },
  tone(f, d = .15, type = 'square', v = .15, slide = 1, at = 0) {
    if (!this.ctx || this.muted) return;
    const t = (at > 1 ? at : this.ctx.currentTime + at), o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + d);
  },
  noise(d, v, f, at = 0) {
    if (!this.ctx || this.muted) return;
    const t = (at > 1 ? at : this.ctx.currentTime + at), s = this.ctx.createBufferSource(), g = this.ctx.createGain(), q = this.ctx.createBiquadFilter();
    s.buffer = this.noiseBuf; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(q).connect(g).connect(this.out); s.start(t, Math.random() * .3, d);
  },
  burp(big) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, d = big ? 1 : .6, o = this.ctx.createOscillator(), l = this.ctx.createOscillator(), lg = this.ctx.createGain(), g = this.ctx.createGain(), q = this.ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(big ? 75 : 105, t); o.frequency.linearRampToValueAtTime(big ? 45 : 65, t + d);
    l.frequency.value = 27; lg.gain.value = 22; l.connect(lg).connect(o.frequency);
    q.type = 'lowpass'; q.Q.value = 7; q.frequency.setValueAtTime(350, t); q.frequency.linearRampToValueAtTime(800, t + d * .4); q.frequency.linearRampToValueAtTime(250, t + d);
    g.gain.setValueAtTime(.5, t); g.gain.setValueAtTime(.5, t + d * .7); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(q).connect(g).connect(this.out); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d);
  },
  fx(n) {
    const T = (...a) => this.tone(...a);
    if (n === 'part') { this.up = ((this.up || 0) + 1) % 8; T(520 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][this.up] / 12), .1, 'triangle', .22); }
    else if (n === 'boost') { T(220, .35, 'sawtooth', .12, 3.5); this.noise(.3, .2, 1800); }
    else if (n === 'screw') { T(300 + Math.random() * 200, .06, 'square', .08); }
    else if (n === 'pop') { T(200, .12, 'square', .2, 3); T(660, .15, 'triangle', .2, 1.4, .08); }
    else if (n === 'bonk') { T(160, .3, 'triangle', .5, .35); this.noise(.12, .4, 500); }
    else if (n === 'zap') { for (let i = 0; i < 7; i++) T(1400 * Math.random() + 300, .07, 'sawtooth', .14, .4, i * .045); }
    else if (n === 'fly') T(180, .8, 'triangle', .3, 3);
    else if (n === 'mimic') [523, 659, 587, 784].forEach((f, i) => T(f, .14, 'sine', .25, 1, i * .1));
    else if (n === 'punch') { this.noise(.25, .3, 900); T(400, .25, 'square', .14, .4); }
    else if (n === 'yum') { T(330, .08, 'sine', .3, 1.5); T(440, .08, 'sine', .3, 1.5, .1); }
    else if (n === 'giant') [110, 138, 165, 220].forEach((f, i) => T(f, .3, 'sawtooth', .18, 1.1, i * .12));
    else if (n === 'off') { T(500, .9, 'triangle', .35, .1); }
    else if (n === 'on') { T(200, .4, 'triangle', .3, 4); }
    else if (n === 'win') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T(f, .2, 'square', .13, 1, i * .12));
    else if (n === 'human') [392, 494, 587, 784].forEach((f, i) => T(f, .3, 'sine', .25, 1, i * .1));
    else if (n === 'no') { T(220, .13, 'square', .12); T(175, .2, 'square', .12, 1, .15); }
    else if (n === 'alert') { T(880, .1, 'square', .1); T(880, .1, 'square', .1, 1, .16); }
  },
  // A walking boogie bass line in a 12-bar pattern.
  tick() {
    const c = this.ctx; if (!c || !this.playing || this.muted || c.state !== 'running') { this.next = 0; return; }
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    const step = 60 / (132 + this.song * 4) / 2;
    while (this.next < c.currentTime + .2) {
      const b = this.beat++, bar = (b >> 3) % 12, root = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7][bar] + this.song % 5, walk = [0, 4, 7, 9, 10, 9, 7, 4][b % 8];
      const sw = b % 2 ? step * .3 : 0, at = this.next + sw;
      this.tone(65.4 * 2 ** ((root + walk) / 12), step * .9, 'triangle', .3, 1, at);
      this.noise(.04, b % 2 ? .05 : .1, 7000, at); if (b % 4 === 2) this.noise(.1, .16, 1700, at); if (b % 4 === 0) this.tone(110, .1, 'sine', .35, .4, at);
      const mel = [12, null, 16, null, null, 19, 21, null, 22, null, 21, 19, null, 16, null, null][b % 16];
      if (mel !== null && (b >> 5) % 2) this.tone(261.6 * 2 ** ((root + mel - 12) / 12), step * .8, 'square', .035, 1, at);
      this.next += step;
    }
  },
  say(text, force) {
    if (this.muted || !window.speechSynthesis) return;
    try {
      if (speechSynthesis.speaking && !force) return;
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = .95; u.pitch = 1.35; u.lang = 'en'; speechSynthesis.speak(u);
    } catch (e) { /* no voice on this device */ }
  },
};
