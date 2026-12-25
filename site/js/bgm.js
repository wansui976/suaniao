// background music for 蒜鸟出动, all synthesised, no samples.
// A campus soundtrack, not a "Chinese" one: lo-fi for the title, an indie-pop walk with a whistle,
// a night-time ambient piece, Wuhan-style punk for the rampage, a drop-D riff for the boss, a 12/8 dusk song.
// Use: import { bgm } from './bgm.js'; bgm(Snd);  (replaces Snd.prototype.music, keeps the theme names)
const mf = m => 440 * 2 ** ((m - 69) / 12), hash = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

export function bgm(Snd) {
  const P = Snd.prototype;

  // ---- shared rig: dry bus, two pans, reverb, guitar drive bus, vinyl hiss
  P.rig = function () {
    if (this.mx) return this.mx; const c = this.c, sr = c.sampleRate, M = {};
    M.dry = c.createGain(); M.dry.connect(this.mus);
    const pan = v => { const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = v; p.connect(M.dry); return p; };
    M.L = pan(-.42); M.R = pan(.42);
    const n = Math.floor(sr * 2.4), ir = c.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l += (w - l) * (.25 + .7 * Math.exp(-i / sr * 2)); d[i] = (i < sr * .012 ? 0 : l) * Math.exp(-i / sr * 2.7); } }
    const rv = c.createConvolver(); rv.buffer = ir; M.rvg = c.createGain(); M.rvg.gain.value = .55; rv.connect(M.rvg); M.rvg.connect(this.mus); M.wet = c.createGain(); M.wet.connect(rv);
    // guitar: everything sent to M.gi is overdriven together, like one amp
    M.gi = c.createGain(); const hp = c.createBiquadFilter(), sh = c.createWaveShaper(), mid = c.createBiquadFilter(), lp = c.createBiquadFilter(), cab = c.createBiquadFilter(), go = c.createGain(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 7) / Math.tanh(7); }
    sh.curve = cv; sh.oversample = '2x'; hp.type = 'highpass'; hp.frequency.value = 110; mid.type = 'peaking'; mid.frequency.value = 1700; mid.Q.value = .9; mid.gain.value = 4; lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = .4; cab.type = 'peaking'; cab.frequency.value = 520; cab.Q.value = 1.2; cab.gain.value = -5; go.gain.value = .16;
    M.gi.connect(hp); hp.connect(sh); sh.connect(mid); mid.connect(cab); cab.connect(lp); lp.connect(go); go.connect(M.dry); const gw = c.createGain(); gw.gain.value = .25; go.connect(gw); gw.connect(M.wet);
    // vinyl hiss and crackle for the lo-fi title
    const vb = c.createBuffer(1, sr * 3, sr), vd = vb.getChannelData(0); for (let i = 0; i < vd.length; i++) vd[i] = (Math.random() * 2 - 1) * .012 + (Math.random() < 6 / sr ? (Math.random() * 2 - 1) * .6 : 0);
    const vs = c.createBufferSource(), vf = c.createBiquadFilter(); vs.buffer = vb; vs.loop = true; vf.type = 'bandpass'; vf.frequency.value = 3000; vf.Q.value = .4; M.vin = c.createGain(); M.vin.gain.value = 0; vs.connect(vf); vf.connect(M.vin); M.vin.connect(M.dry); vs.start();
    M.ks = {}; return this.mx = M;
  };
  // small envelope helper: gain node opened at t, closed at t + d
  P.env = function (t, d, g, a = .005, r = .08, out) { const e = this.c.createGain(); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(g, t + a); e.gain.setValueAtTime(g, t + Math.max(a, d - r)); e.gain.exponentialRampToValueAtTime(.0001, t + d); e.connect(out); return e; };
  P.osc = function (t, d, f, type, to, det = 0) { const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; if (to) o.connect(to); o.start(t); o.stop(t + d + .05); return o; };
  P.send = function (node, k) { if (k > 0) { const s = this.c.createGain(); s.gain.value = k; node.connect(s); s.connect(this.mx.wet); } };

  // ---- drums
  P.kick = function (t, k = 1) { this.tone(t, .32, 150, 42, .85 * k, 'sine', this.mx.dry); this.noise(t, .018, 4000, 1500, .12 * k, .7, 'lowpass', this.mx.dry); };
  P.snare = function (t, k = 1, wet = .25) { const o = this.mx.dry; this.tone(t, .09, 210, 160, .30 * k, 'triangle', o); this.noise(t, .17, 2600, 1400, .34 * k, .6, 'bandpass', o); this.noise(t, .12, 7000, 5000, .10 * k, .7, 'highpass', o); if (wet) this.noise(t, .22, 2200, 1500, .25 * k * wet, .6, 'bandpass', this.mx.wet); };
  P.rim = function (t, k = 1) { this.tone(t, .03, 1750, 1500, .10 * k, 'sine', this.mx.L); this.noise(t, .035, 3300, 2600, .16 * k, 3, 'bandpass', this.mx.L); this.noise(t, .1, 2600, 2000, .05 * k, 2, 'bandpass', this.mx.wet); };
  P.hat = function (t, k = 1, open = 0) { this.noise(t, open ? .24 : .045, 9000, 7000, .09 * k, .7, 'highpass', this.mx.R); };
  P.shaker = function (t, k = 1) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), e = this.env(t, .07, .07 * k, .025, .045, this.mx.L); s.buffer = this.nb; f.type = 'bandpass'; f.frequency.value = 6500; f.Q.value = 1.5; s.connect(f); f.connect(e); s.start(t, Math.random()); s.stop(t + .1); };
  P.cymbal = function (t, k = 1) { this.noise(t, 1.8, 9000, 4000, .16 * k, .5, 'highpass', this.mx.dry); this.noise(t, 1.2, 5200, 3000, .07 * k, 1.2, 'bandpass', this.mx.wet); };
  P.tom = function (t, f, k = 1) { this.tone(t, .38, f * 1.6, f, .45 * k, 'sine', this.mx.dry); this.noise(t, .05, 1200, 300, .1 * k, .7, 'lowpass', this.mx.dry); };
  P.brush = function (t, d, k = 1) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), e = this.env(t, d, .05 * k, d * .5, d * .45, this.mx.dry); s.buffer = this.nb; f.type = 'bandpass'; f.frequency.value = 4200; f.Q.value = .6; s.connect(f); f.connect(e); s.start(t, Math.random()); s.stop(t + d + .05); };

  // ---- pitched voices (m is a MIDI note number)
  P.bass = function (t, d, m, g = .3, bright = 600, type = 'triangle') { const c = this.c, f = c.createBiquadFilter(), e = this.env(t, d, g, .006, .06, this.mx.dry); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(bright * 2.2, t); f.frequency.exponentialRampToValueAtTime(bright, t + .12); f.connect(e); this.osc(t, d, mf(m), type, f); this.osc(t, d, mf(m), 'sine', e); };
  // Karplus-Strong string, rendered once per note and kept
  P.string = function (m, b) { const k = m + '|' + b, K = this.mx.ks; if (K[k]) return K[k]; const c = this.c, sr = c.sampleRate, f = mf(m), N = Math.max(2, Math.round(sr / f - .5)), L = Math.floor(sr * (b < .5 ? 2.6 : 1.8)), buf = c.createBuffer(1, L, sr), d = buf.getChannelData(0); let lp = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * b; d[i] = lp; } const rho = .9965 - .002 * b; for (let i = N; i < L; i++) d[i] = rho * .5 * (d[i - N] + (d[i - N - 1] || 0)); let pk = 0; for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < L; i++) d[i] /= pk || 1; return K[k] = { buf, rate: f / (sr / (N + .5)) }; };
  P.pluck = function (t, m, g = .2, b = .5, out, d = 1.6, wet = .2) { const c = this.c, S = this.string(m, b), s = c.createBufferSource(), e = this.env(t, Math.min(d, S.buf.duration), g, .002, .25, out || this.mx.R); s.buffer = S.buf; s.playbackRate.value = S.rate; s.connect(e); s.start(t); s.stop(t + d + .05); this.send(e, wet); };
  // electric piano: sine body, a tine that rings briefly, a little tremolo
  P.ep = function (t, d, m, g = .1, out) { const c = this.c, f = mf(m), e = this.env(t, d, g, .004, .35, out || this.mx.L), tr = c.createGain(), l = c.createOscillator(), lg = c.createGain(), tine = c.createGain(); tr.gain.value = 1; l.frequency.value = 4.6; lg.gain.value = .12; l.connect(lg); lg.connect(tr.gain); l.start(t); l.stop(t + d + .05); tr.connect(e); e.gain.exponentialRampToValueAtTime(g * .45, t + Math.min(d * .8, 1.2)); this.osc(t, d, f, 'sine', tr); this.osc(t, d, f * 2.001, 'sine', tine); tine.connect(tr); tine.gain.setValueAtTime(.35, t); tine.gain.exponentialRampToValueAtTime(.01, t + .4); this.tone(t, .05, f * 7.03, f * 7, g * .12, 'sine', e); this.send(e, .3); };
  P.chord = function (t, d, ms, g, roll = .014, fn = 'ep', out) { ms.forEach((m, j) => this[fn](t + j * roll, d - j * roll, m, g, out)); };
  // a sung or blown line: whistle, melodica, gang vocal. ty: oscillator, F/Q: formant, vib: depth, from: note slid from
  P.blow = function (t, d, m, g, o = {}) { const c = this.c, f = mf(m), out = o.out || this.mx.dry, e = this.env(t, d, g, o.a ?? .04, o.r ?? .12, out), l = c.createOscillator(), lg = c.createGain(), mix = c.createGain(); l.frequency.value = o.rate ?? 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * (o.vib ?? .01), t + Math.min(.35, d * .7)); l.connect(lg); l.start(t); l.stop(t + d + .05); for (const [ty, det, k] of o.osc || [['sine', 0, 1]]) { const v = this.osc(t, d, f, ty, null, det); if (o.from) { v.frequency.setValueAtTime(mf(o.from), t); v.frequency.exponentialRampToValueAtTime(f, t + .09); } lg.connect(v.frequency); const a = c.createGain(); a.gain.value = k; v.connect(a); a.connect(mix); } if (o.F) for (const [F, Q, G] of o.F) { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.frequency.value = F; b.Q.value = Q; bg.gain.value = G; mix.connect(b); b.connect(bg); bg.connect(e); } else mix.connect(e); if (o.breath) this.noise(t, Math.min(.25, d), f * 2, f * 1.5, g * o.breath, 2, 'bandpass', out); this.send(e, o.wet ?? .3); };
  P.whistle = function (t, d, m, g = .07, from) { this.blow(t, d, m, g, { osc: [['sine', 0, 1]], vib: .007, rate: 5.8, breath: .25, from, out: this.mx.L, wet: .35 }); };
  P.melodica = function (t, d, m, g = .06, from) { this.blow(t, d, m, g, { osc: [['square', 0, .6], ['sawtooth', 4, .5]], F: [[1100, .7, 1.4], [2600, 2, .5]], vib: .004, rate: 4.8, a: .07, breath: .12, from, wet: .4 }); };
  P.gang = function (t, d, m, g = .05) { this.blow(t, d, m, g, { osc: [['sawtooth', -14, .5], ['sawtooth', 9, .5], ['sawtooth', 22, .4], ['sawtooth', -1, .5]], F: [[520, 5, 2.4], [880, 6, 1.6], [2500, 8, .4]], vib: .012, rate: 6.2, a: .05, r: .2, wet: .35 }); };
  P.glock = function (t, m, g = .05, d = 2.2, out) { const f = mf(m), o = out || this.mx.R; this.tone(t, d, f, f, g, 'sine', o); this.tone(t, d * .5, f * 4.01, f * 4, g * .25, 'sine', o); this.tone(t, d * .25, f * 9.2, f * 9.2, g * .08, 'sine', o); this.tone(t, d, f, f, g * .9, 'sine', this.mx.wet); };
  P.pad = function (t, d, ms, g = .04, cut = 900) { const c = this.c, f = c.createBiquadFilter(), e = this.env(t, d, g, Math.min(1.6, d * .4), Math.min(2, d * .45), this.mx.dry); f.type = 'lowpass'; f.frequency.setValueAtTime(cut * .5, t); f.frequency.linearRampToValueAtTime(cut, t + d * .5); f.frequency.linearRampToValueAtTime(cut * .6, t + d); f.connect(e); for (const m of ms) for (const det of [-8, 7]) this.osc(t, d, mf(m), 'sawtooth', f, det); this.send(e, .9); };
  // power chord into the shared amp. mute: palm-muted
  P.power = function (t, d, m, g = .5, mute = 0, ivs = [0, 7, 12]) { const c = this.c, f = c.createBiquadFilter(), e = this.env(t, d, g, .003, mute ? .03 : .06, this.mx.gi); f.type = 'lowpass'; f.Q.value = .7; f.frequency.setValueAtTime(mute ? 900 : 4800, t); if (mute) f.frequency.exponentialRampToValueAtTime(320, t + d); f.connect(e); ivs.forEach((iv, j) => { for (const det of j ? [4] : [-9, 8]) this.osc(t, d, mf(m + iv), 'sawtooth', f, det); }); };
  P.stab = function (t, d, ms, g = .05) { const c = this.c, f = c.createBiquadFilter(), e = this.env(t, d, g, .01, .12, this.mx.dry); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3400, t + .05); f.frequency.exponentialRampToValueAtTime(900, t + d); f.connect(e); for (const m of ms) for (const det of [-10, 10]) this.osc(t, d, mf(m), 'sawtooth', f, det); this.send(e, .5); };
  P.arp = function (t, d, m, g = .04, out) { const c = this.c, f = c.createBiquadFilter(), e = this.env(t, d, g, .003, .05, out || this.mx.R); f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + d); f.connect(e); this.osc(t, d, mf(m), 'square', f); this.send(e, .35); };
  P.cricket = function (t, k = 1) { for (let i = 0; i < 3; i++) this.tone(t + i * .045, .03, 4700, 4600, .012 * k, 'sine', this.mx.R); };
  P.bike = function (t) { for (let i = 0; i < 4; i++) { const u = t + i * .07; this.tone(u, .5, 2350, 2340, .035, 'sine', this.mx.R); this.tone(u, .3, 3410, 3400, .018, 'sine', this.mx.R); } };

  // ---- the songs. steps: per bar, div: steps per beat, play(t, s, b, sp, i): s step in bar, b bar index, sp step length
  const sq = (L, s, f) => { for (const [a, m, d] of L) if (a === s) f(m, d); };
  const SONG = {
    none: { bpm: 90, div: 4, steps: 16, vol: 0 },
    // lo-fi: F major, swung 16ths, Rhodes and upright bass, vinyl
    title: { bpm: 80, div: 4, steps: 16, vol: .17, swing: .3, vinyl: 1, play(t, s, b, sp) {
      const H = [[46, [62, 65, 69, 72]], [45, [60, 64, 67, 72]], [43, [58, 62, 65, 69]], [48, [58, 62, 64, 69]], [41, [57, 60, 64, 67]], [50, [60, 64, 65, 69]], [43, [58, 62, 65, 70]], [48, [58, 61, 64, 67]]], k = b % 8, [r, ch] = H[k], nr = H[(k + 1) % 8][0], sec = b % 16 >> 3, beat = sp * 4;
      if (s === 0) this.chord(t, beat * 1.7, ch, .07); if (s === 7) this.chord(t, beat * .4, ch.slice(1), .035, .008); if (s === 10) this.chord(t, beat * 1.4, ch, .05, .02);
      sq([[0, r, 5], [6, r + 7, 2], [10, r + 12, 2], [14, nr + (nr > r ? -1 : 1), 2]], s, (m, d) => this.bass(t, sp * d * .95, m - 12, .30, 380));
      const drop = b % 16 === 15 && s >= 8; if (!drop) { if (s === 0 || s === 10 || (s === 7 && b % 2)) this.kick(t, .7); if (s === 4 || s === 12) this.snare(t, .55, .35); if (s % 2 === 0) this.hat(t, s % 4 ? .45 : .7); else if (hash(b * 16 + s) > .7) this.hat(t, .25); }
      if (sec) sq([[[0, 74, 3], [3, 77, 1], [4, 76, 4], [10, 72, 2], [12, 69, 4]], [[0, 72, 2], [2, 74, 2], [4, 76, 6], [12, 79, 2], [14, 77, 2]], [[0, 74, 4], [6, 72, 2], [8, 70, 4], [12, 69, 4]], [[0, 67, 2], [2, 69, 2], [4, 70, 2], [6, 72, 4], [12, 76, 4]], [[0, 77, 6], [8, 76, 2], [10, 72, 2], [12, 69, 4]], [[0, 72, 3], [3, 74, 1], [4, 76, 4], [8, 77, 2], [10, 76, 2], [12, 74, 4]], [[0, 70, 2], [2, 72, 2], [4, 74, 6], [12, 77, 2], [14, 74, 2]], [[0, 73, 4], [4, 72, 4], [8, 70, 4], [12, 67, 4]]][k], s, (m, d) => this.glock(t, m + 12, .045, sp * d * 2.2, this.mx.R));
    } },
    // indie pop walk: A major, plucked guitar, cross-stick, a whistled tune; a bike bell now and then
    walk: { bpm: 104, div: 4, steps: 16, vol: .19, play(t, s, b, sp) {
      const H = [[45, [57, 64, 69, 73, 76]], [44, [56, 59, 64, 68, 71]], [42, [54, 57, 61, 64, 69]], [38, [57, 61, 64, 66, 69]], [45, [57, 64, 69, 73, 76]], [43, [55, 59, 62, 67, 71]], [38, [54, 57, 62, 66, 69]], [40, s < 8 ? [59, 64, 69, 71, 74] : [59, 64, 68, 71, 74]]], k = b % 8, [r, ch] = H[k], nr = H[(k + 1) % 8][0], sec = b % 16 >> 3;
      this.pluck(t, ch[[0, 2, 1, 3, 2, 4, 3, 2, 0, 2, 1, 3, 4, 3, 2, 1][s]] , s % 4 ? .07 : .1, .55, this.mx.R, sp * 3);
      if (s === 0 || s === 8) ch.forEach((m, j) => this.pluck(t + j * .012, m - 12 + (j > 2 ? 12 : 0), .05, .3, this.mx.L, sp * 7, .25));
      sq([[0, r, 3], [3, r, 1], [6, r + 7, 2], [8, r, 2], [10, r + 12, 1], [12, r + 7, 2], [14, nr + (nr > r ? -2 : 2), 2]], s, (m, d) => this.bass(t, sp * d * .9, m, .26, 520));
      if (s === 0 || s === 8 || (sec && (s === 6 || s === 11))) this.kick(t, .75); if (s === 4 || s === 12) (sec ? this.snare(t, .5, .2) : this.rim(t, 1)); this.shaker(t, s % 2 ? .6 : 1); if (s % 4 === 2) this.hat(t, .4);
      if (k === 7 && s >= 12) this.tom(t, [196, 165, 147, 123][s - 12], .55); if (b % 8 === 0 && s === 0 && sec === 0) this.cymbal(t, .4);
      if (sec) sq([[[0, 76, 2], [2, 78, 2], [4, 81, 4], [10, 80, 2], [12, 78, 4]], [[0, 76, 6], [8, 71, 2], [10, 73, 2], [12, 76, 4]], [[0, 73, 2], [2, 76, 2], [4, 78, 6], [12, 76, 2], [14, 73, 2]], [[0, 73, 4], [4, 71, 4], [8, 69, 8]], [[0, 81, 2], [2, 83, 2], [4, 85, 4], [10, 83, 2], [12, 81, 4]], [[0, 83, 4], [4, 79, 2], [6, 81, 2], [8, 83, 4], [12, 86, 4]], [[0, 85, 6], [8, 81, 2], [10, 78, 2], [12, 81, 4]], [[0, 83, 8], [8, 80, 4], [12, 76, 4]]][k], s, (m, d) => this.whistle(t, sp * d * .92, m, .075));
      if (b % 16 === 7 && s === 10) this.bike(t);
    } },
    // night ambient: E major, slow pad, music-box notes, crickets
    calm: { bpm: 70, div: 4, steps: 16, vol: .14, play(t, s, b, sp) {
      const H = [[40, [56, 59, 63, 66]], [37, [56, 59, 64, 66]], [45, [56, 59, 61, 64]], [35, [54, 59, 61, 64]]], k = (b >> 1) % 4, [r, ch] = H[k];
      if (s === 0 && b % 2 === 0) { this.pad(t, sp * 34, ch, .028, 1100); this.bass(t, sp * 30, r - 12, .16, 200, 'sine'); }
      if ([0, 3, 6, 10, 13].includes(s) && hash(b * 16 + s) > .35) { const m = ch[Math.floor(hash(b * 7 + s) * 4)] + (hash(b + s * 3) > .5 ? 24 : 12); this.glock(t, m, .03, 2.6); }
      if (s === 8 && b % 4 === 3) this.ep(t, sp * 10, ch[3] + 12, .035, this.mx.L);
      if (hash(b * 31 + s) > .93) this.cricket(t, .8);
    } },
    // rampage: Wuhan-style punk, E, 176 bpm, verse then a "whoa-oh" chorus
    rage: { bpm: 176, div: 4, steps: 16, vol: .21, play(t, s, b, sp) {
      const V = [[40, 40, 40, 40, 43, 43, 45, 45], [40, 40, 40, 40, 47, 47, 45, 43], [48, 48, 48, 48, 47, 47, 45, 45], [43, 43, 45, 45, 47, 47, 47, 47]], C = [[45, 45, 45, 45, 48, 48, 48, 48], [43, 43, 43, 43, 50, 50, 50, 50], [45, 45, 45, 45, 48, 48, 47, 47], [40, 40, 40, 40, 40, 0, 0, 0]], u = b % 16, ch = u >= 8, row = (ch ? C : V)[u % 4], e = s >> 1, m = row[e];
      const stop = ch ? u === 15 : u === 7 && e >= 6;
      if (s % 2 === 0 && m && !(u === 7 && e >= 6)) { const pm = !ch && e % 2 === 1, last = ch && e > 0 && row[e - 1] === m; if (!ch || !last) { let n = 1; if (ch) while (row[e + n] === m && e + n < 8) n++; this.power(t, sp * 2 * n * .96, m, ch ? .55 : .5, pm); } this.bass(t, sp * 1.8, m - 12, .32, 900, 'sawtooth'); }
      if (!stop) { if (ch) { if (s % 4 === 0) this.kick(t, .9); if (s % 4 === 2) this.snare(t, .75, .15); if (s % 2 === 0) this.hat(t, .6, s % 4 === 2); } else { if (s === 0 || s === 6 || s === 8 || s === 11) this.kick(t, .95); if (s === 4 || s === 12) this.snare(t, .85, .2); if (s % 2 === 0) this.hat(t, .7); } }
      else if (u === 15 || s >= 12) { if (s === 8 || s === 10) this.snare(t, .8); if (s >= 12) this.tom(t, [200, 170, 130, 100][s - 12], .7); }
      if (s === 0 && (u === 0 || u === 8 || u === 12)) this.cymbal(t, .8);
      if (ch) sq([[[0, 64, 6], [6, 67, 2], [8, 69, 8]], [[0, 67, 6], [6, 66, 2], [8, 62, 8]], [[0, 64, 6], [6, 67, 2], [8, 72, 4], [12, 71, 4]], [[0, 64, 8]]][u % 4], s, (n, d) => this.gang(t, sp * d * .9, n, .05));
    } },
    // boss: drop D, 150 bpm, phrygian chugs, brass stabs, then a half-time breakdown under a synth arpeggio
    boss: { bpm: 150, div: 4, steps: 16, vol: .21, play(t, s, b, sp) {
      const A = [[0, 38, 3, 0], [3, 38, 1, 1], [4, 38, 1, 1], [6, 38, 1, 1], [7, 38, 1, 1], [8, 41, 2, 0], [10, 38, 1, 1], [11, 38, 1, 1], [12, 39, 4, 0]], B = [[0, 38, 3, 0], [3, 38, 1, 1], [4, 38, 1, 1], [6, 38, 1, 1], [7, 38, 1, 1], [8, 44, 2, 0], [10, 43, 2, 0], [12, 41, 2, 0], [14, 39, 2, 0]], Cc = [[0, 38, 2, 0], [2, 38, 2, 1], [4, 46, 4, 0], [8, 45, 4, 0], [12, 44, 2, 0], [14, 39, 2, 0]], H1 = [[0, 38, 8, 0], [8, 39, 6, 0], [14, 38, 1, 1], [15, 38, 1, 1]], H2 = [[0, 38, 8, 0], [8, 44, 4, 0], [12, 43, 4, 0]];
      const u = b % 16, half = u >= 8, row = half ? [H1, H2, H1, Cc][u % 4] : [A, B, A, Cc][u % 4];
      sq(row.map(([a, m, d, pm]) => [a, [m, pm], d]), s, ([m, pm], d) => { this.power(t, sp * d * .95, m, .55, pm, m === 38 && !pm ? [0, 7, 12, 19] : [0, 7, 12]); this.bass(t, sp * d * .9, m - 12, .34, 700, 'sawtooth'); if (!half && pm) this.kick(t, .7); });
      if (half) { if (s === 0 || (s === 6 && u % 2)) this.kick(t, 1); if (s === 8) this.snare(t, 1, .45); if (s % 4 === 0) this.hat(t, .7, 1); const ar = u % 2 ? [75, 79, 82, 79] : [74, 77, 81, 77]; this.arp(t, sp * .9, ar[s % 4] + (s >= 8 ? 12 : 0), .035); }
      else { if (s === 0) this.kick(t, 1); if (s === 4 || s === 12) this.snare(t, .9, .25); if (s % 2 === 0) this.hat(t, .6); if (s === 0 && u % 2 === 0) this.stab(t, sp * 3, u % 4 === 2 ? [63, 67, 70] : [62, 65, 69], .045); if (s === 12 && u % 4 === 3) this.stab(t, sp * 4, [63, 66, 70], .045); }
      if (s === 0 && (u === 0 || u === 8)) this.cymbal(t, 1); if (u === 7 && s >= 8) this.tom(t, [220, 190, 165, 140, 120, 105, 92, 80][s - 8], .7);
    } },
    // dusk and the endings: D major in 12/8, nylon guitar picking, a melodica, brushes
    dusk: { bpm: 64, div: 3, steps: 12, vol: 1.0, play(t, s, b, sp) {
      const H = [[38, [57, 61, 66]], [37, [56, 59, 64]], [42, [57, 61, 64]], [35, [54, 57, 62]], [43, [59, 62, 66]], [42, [57, 61, 64]], [40, [55, 59, 62]], [45, s < 6 ? [55, 62, 64] : [55, 61, 64]]], k = b % 8, [r, ch] = H[k], sec = b % 16 >> 3;
      const pat = [-1, 0, 1, 2, 1, 0, -2, 0, 1, 2, 1, 0][s], m = pat === -1 ? r : pat === -2 ? r + 7 : ch[pat]; this.pluck(t, m, pat < 0 ? .16 : .085, .35, pat < 0 ? this.mx.dry : this.mx.R, sp * 9, .3);
      if (s === 0 || s === 6) this.kick(t, .3); if (s === 3 || s === 9) this.brush(t, sp * 2.2, .9);
      if (sec) { let pv; for (const [a, n, d] of [[[0, 73, 5], [5, 74, 1], [6, 76, 3], [9, 73, 3]], [[0, 71, 6], [6, 73, 3], [9, 76, 3]], [[0, 78, 6], [6, 76, 3], [9, 73, 3]], [[0, 74, 9], [9, 73, 1], [10, 71, 2]], [[0, 71, 3], [3, 74, 3], [6, 78, 6]], [[0, 76, 6], [6, 73, 3], [9, 69, 3]], [[0, 71, 5], [5, 69, 1], [6, 67, 3], [9, 66, 3]], [[0, 69, 6], [6, 64, 3], [9, 67, 3]]][k]) { if (a === s) this.melodica(t, sp * d * .95, n, .055, pv && d > 2 && Math.abs(pv - n) <= 2 ? pv : 0); pv = n; } }
      else if (s === 0 && k % 2 === 0) this.pad(t, sp * 24, ch.map(n => n + 12), .012, 700);
    } },
  };
  Snd.SONGS = SONG;

  /** theme: title, walk, calm, rage, boss, dusk, none */
  P.music = function (name) {
    if (!this.c || this.c.state !== 'running') return; const c = this.c, M = this.rig(), th = SONG[name] || SONG.none;
    if (this.th !== name) { this.th = name; this.bar = 0; this.next = Math.max(this.next, c.currentTime + .1); this.mus.gain.setTargetAtTime(th.vol, c.currentTime, .5); M.vin.gain.setTargetAtTime(th.vinyl ? 1 : 0, c.currentTime, .6); }
    if (this.next < c.currentTime - .5) this.next = c.currentTime + .05; const sp = 60 / th.bpm / th.div;
    while (this.next < c.currentTime + .25) { const i = this.bar++, t = this.next; this.next += sp; if (!th.play) continue; const s = i % th.steps, b = Math.floor(i / th.steps); th.play.call(this, t + (th.swing && s % 2 ? sp * th.swing : 0), s, b, sp, i); }
  };
}
