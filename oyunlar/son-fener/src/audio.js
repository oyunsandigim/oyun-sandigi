// SON FENER — audio engine (WebAudio). No dependencies.
// AudioSys owns the weather/ambience beds (see BEDS): they start on unlock() and are mixed by setSpace().
// Everything else (generator, stove, static, lens…) is started by the game with loop().

const PAD = 0.15;                       // loop files carry 0.15 s of wrapped audio in front (mp3-gap-proof loops)
const LOOPS = new Set(['rain_out', 'rain_roof', 'wind_out', 'wind_in', 'sea', 'generator_loop', 'stove', 'radio_static',
  'tower_wind', 'lens_turn', 'room_tone', 'mus_menu', 'mus_explore', 'mus_tension', 'mus_dread', 'cellar']);
const BEDS = ['rain_out', 'rain_roof', 'wind_out', 'wind_in', 'sea', 'tower_wind', 'room_tone', 'cellar'];
const OUTSIDE_BEDS = new Set(['rain_out', 'wind_out', 'sea']);         // these go through the wall/door low-pass
const OUTDOOR = /^(thunder|wave_crash|ship_horn|hull_scrape)/;        // one-shots muffled when the player is inside
const VOICES = ['y1', 'y2', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'k1', 'y3', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12', 'c13', 'c14', 'k2', 'k3', 'k4', 'k5'];
const SHOTS = ['thunder1', 'thunder2', 'thunder3', 'wave_crash1', 'wave_crash2',
  ...['wood', 'stone', 'iron', 'grass'].flatMap(s => [1, 2, 3, 4].map(i => `step_${s}${i}`)),
  'door_open', 'door_heavy', 'door_locked', 'key_pick', 'key_turn', 'match_strike', 'lamp_light', 'pour_fuel', 'breaker_on',
  'breaker_wrong', 'gen_start', 'gen_fail', 'tape_click', 'dial_tick', 'wheel_tick', 'lock_open', 'paper', 'crank', 'bulb_fit',
  'knife_switch', 'lamp_ignite', 'ship_horn_far', 'ship_horn_near', 'hull_scrape', 'heartbeat', 'ui_soft', 'clock_tick', 'fade_whoosh',
  ...['wet', 'water'].flatMap(s => [1, 2, 3, 4].map(i => `step_${s}${i}`)), 'drip1', 'drip2', 'drip3', 'knock3', 'hatch_open', 'valve', 'sting', 'swell', 'breath', 'water_rise'];
const MUSIC = ['mus_menu', 'mus_explore', 'mus_tension', 'mus_reveal', 'mus_end_a', 'mus_end_b', 'mus_dread'];

// bed volumes, low-pass of outdoor sound (Hz), gain of outdoor one-shots, reverb return
const SPACES = {
  out:     { mix: { rain_out: 1.0, wind_out: 1.0, sea: 0.90 }, lp: 20000, og: 1.0, wet: 0.35 },
  house:   { mix: { rain_out: 0.20, rain_roof: 0.58, wind_out: 0.16, wind_in: 0.70, sea: 0.24, room_tone: 1.0 }, lp: 620, og: 0.60, wet: 0.55 },
  machine: { mix: { rain_out: 0.18, rain_roof: 0.48, wind_out: 0.16, wind_in: 0.52, sea: 0.18, room_tone: 1.0 }, lp: 560, og: 0.55, wet: 0.65 },
  tower:   { mix: { rain_out: 0.18, rain_roof: 0.12, wind_out: 0.25, wind_in: 0.35, sea: 0.35, tower_wind: 0.90, room_tone: 0.6 }, lp: 430, og: 0.55, wet: 0.95 },
  cellar:  { mix: { sea: 0.30, room_tone: 0.5, cellar: 1.0, tower_wind: 0.22 }, lp: 240, og: 0.35, wet: 1.0 },
  lantern: { mix: { rain_out: 0.40, rain_roof: 0.75, wind_out: 0.66, wind_in: 0.75, sea: 0.52, tower_wind: 0.28 }, lp: 2400, og: 0.85, wet: 0.60 },
};
// rt60, first-reflection spacing, high cut, density of early taps
const IRS = {
  out: [1.6, 0.070, 1800, 5], house: [0.50, 0.010, 5200, 9], machine: [0.85, 0.010, 6500, 9], tower: [2.7, 0.013, 5000, 13], cellar: [3.1, 0.011, 2600, 12], lantern: [0.95, 0.008, 9000, 10],
};
const SURF = { wood: 'wood', stone: 'stone', iron: 'iron', metal: 'iron', grass: 'grass', mud: 'grass', dirt: 'grass', path: 'stone', rock: 'stone', concrete: 'stone', gravel: 'stone', water: 'water' };
const STEP_VOL = { wood: 0.50, stone: 0.60, iron: 0.42, grass: 0.62, water: 0.55 };

const HEAVY = new Set([...VOICES, ...MUSIC]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d) => (Number.isFinite(v) ? v : d);

export class AudioSys {
  static names = { voices: VOICES, shots: SHOTS, music: MUSIC, loops: [...LOOPS].filter(n => !n.startsWith('mus_')), beds: BEDS };

  // lite (phones): one reverb instead of six, plain stereo panning, only audible beds run, music and speech are unpacked
  // when needed and dropped afterwards, bigger output buffer. The full graph is too much for a phone's audio thread: it stutters.
  constructor(base = 'assets/audio/', lite = false) {
    this.lite = lite; this.raw = new Map();
    this.base = base.endsWith('/') ? base : base + '/';
    this.ctx = null; this.buf = new Map(); this.pending = new Map(); this.durations = {};
    this.space = 'out'; this.door = 0; this.beds = {}; this.bedMul = {}; this.master = 1;
    this.cur = null; this._want = null; this._lastStep = {}; this._foot = 1; this._voices = new Set(); this._ready = null;
    this._musicTok = 0; this._bedOff = {};
  }
  get unlocked() { return !!this.ctx && this.ctx.state === 'running'; }
  get time() { return this.ctx ? this.ctx.currentTime : 0; }

  // ---------- loading ----------
  async _bytes(file) {
    const url = new URL(this.base + file, document.baseURI).href;
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + file); return await r.arrayBuffer(); } catch (e) {
      return await new Promise((ok, no) => {      // file:// etc.
        const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer';
        x.onload = () => (x.response && x.response.byteLength ? ok(x.response) : no(e)); x.onerror = () => no(e); x.send();
      });
    }
  }
  _decoder(name) {
    if (this.lite && (LOOPS.has(name) || HEAVY.has(name) && name.startsWith('mus_'))) {   // long beds and music: a third less memory
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (this._off32 === undefined) try { this._off32 = new O(2, 64, 32000); } catch { this._off32 = null; }
      if (this._off32) return this._off32;
    }
    if (this.ctx) return this.ctx;
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    return (this._off ||= new O(2, 64, 44100));
  }
  async _meta() {
    return (this._ready ||= this._bytes('durations.json').then(b => { this.durations = JSON.parse(new TextDecoder().decode(b)); }).catch(() => {}));
  }
  load(name) {
    if (this.buf.has(name)) return Promise.resolve(this.buf.get(name));
    if (!this.pending.has(name)) {
      this.pending.set(name, (async () => {
        try {
          const [b0] = await Promise.all([this.raw.get(name) || this._bytes(name + '.mp3'), this._meta()]); let b = b0;
          if (this.lite && HEAVY.has(name)) { this.raw.set(name, b0); b = b0.slice(0); }   // decoding empties its input
          const a = await new Promise((ok, no) => { const p = this._decoder(name).decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); });
          this.buf.set(name, a); return a;
        } catch (e) { console.warn('[audio]', name, e && e.message); return null; } finally { this.pending.delete(name); }
      })());
    }
    return this.pending.get(name);
  }
  /** preload(names?, onProgress(done,total,name)) — works before unlock(). Without names: everything. */
  async preload(names, onProgress) {
    const list = names && names.length ? [...new Set(names)] : [...SHOTS, ...LOOPS, ...VOICES, ...MUSIC.filter(m => !LOOPS.has(m))];
    let done = 0, i = 0;
    const work = async () => { while (i < list.length) { const n = list[i++]; if (this.lite && HEAVY.has(n)) { if (!this.raw.has(n)) await this._bytes(n + '.mp3').then(b => this.raw.set(n, b), () => {}); } else await this.load(n); onProgress && onProgress(++done, list.length, n); } };
    await Promise.all(Array.from({ length: this.lite ? 2 : 5 }, work));
  }
  duration(name) { return this.durations[name] || (this.buf.get(name) ? this.buf.get(name).duration - (LOOPS.has(name) ? 0.35 : 0) : 0); }

  // ---------- graph ----------
  /** call from a click / key / touch handler */
  async unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      this.ctx = new C({ latencyHint: this.lite ? 0.1 : 'interactive' }); this._build();
    }
    if (this.ctx.state !== 'running') { try { await this.ctx.resume(); } catch { /* needs a gesture */ } }
    if (this.lite) this._apply(1.5); else for (const n of BEDS) this._startBed(n);
    if (this._want) { const w = this._want; this._want = null; this.music(w[0], w[1]); }
    return this.ctx.state === 'running';
  }
  _g(v = 1, to) { const g = this.ctx.createGain(); g.gain.value = v; to && g.connect(to); return g; }
  _build() {
    const c = this.ctx;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -7; lim.knee.value = 4; lim.ratio.value = 16; lim.attack.value = 0.003; lim.release.value = 0.22; lim.connect(c.destination);
    this.out = this._g(0.0001, lim); this._to(this.out.gain, 0.8 * this.master, 0.6);   // 0.8 ≈ undoes the compressor's make-up gain
    this.duckAmb = this._g(1, this.out); this.duckSfx = this._g(1, this.out); this.duckMus = this._g(1, this.out);
    this.bus = { amb: this._g(1, this.duckAmb), sfx: this._g(1, this.duckSfx), voice: this._g(1, this.out), music: this._g(1, this.duckMus) };
    // outdoors → through walls
    this.wall = c.createBiquadFilter(); this.wall.type = 'lowpass'; this.wall.Q.value = 0.4;
    this.wall2 = c.createBiquadFilter(); this.wall2.type = 'lowpass'; this.wall2.Q.value = 0.4;
    this.wall.connect(this.wall2); this.wall2.connect(this.bus.amb);
    this.outShot = this._g(1, this.wall);
    // one convolver per space, cross-faded returns
    this.send = this._g(1); this.rooms = {};
    if (!this.lite) for (const k in IRS) { const v = c.createConvolver(); v.normalize = false; v.buffer = this._ir(...IRS[k]); const g = this._g(0, this.duckSfx); this.send.connect(v); v.connect(g); this.rooms[k] = g; }
    this._apply(0.05);
  }
  /** lite: a single convolver for the room the player is in; the old one is unplugged once it has faded */
  _room(k, t) {
    if (this._roomK === k) return; this._roomK = k; const c = this.ctx, old = this.rooms;
    for (const n in old) { const { g, v } = old[n]; this._to(g.gain, 0, t); setTimeout(() => { try { this.send.disconnect(v); } catch { /* */ } v.disconnect(); g.disconnect(); }, t * 1500 + 200); }
    const v = c.createConvolver(), g = this._g(0, this.duckSfx), p = IRS[k]; v.normalize = false; v.buffer = (this._irs ||= {})[k] ||= this._ir(Math.min(p[0], 1.5), p[1], p[2], p[3]); this.send.connect(v); v.connect(g); this._to(g.gain, SPACES[k].wet, t); this.rooms = { [k]: { g, v } };
  }
  _ir(rt, size, hf, early) {
    const c = this.ctx, sr = c.sampleRate, n = Math.ceil(sr * rt * 1.1), b = c.createBuffer(2, n, sr);
    let s = 1234567 + Math.round(rt * 1000); const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let l1 = 0, l2 = 0, lo = 0, e = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, k = Math.exp(-6.9 * t / rt), w = rnd() * k * (1 - 0.9 * Math.exp(-t / (size * 0.8)));
        const cut = 250 + (hf - 250) * Math.exp(-3.2 * t / rt), a = 1 - Math.exp(-6.2832 * cut / sr);   // highs die first
        l1 += a * (w - l1); l2 += a * (l1 - l2); lo += 0.004 * (l2 - lo); d[i] = l2 - lo * 0.7;
      }
      for (let k = 0; k < early; k++) { const i = Math.floor(sr * size * (0.45 + k * 0.6 + Math.abs(rnd()) * 0.5)); if (i < n) d[i] += rnd() * 0.10 * Math.pow(0.85, k); }
      for (let i = 0; i < n; i++) e += d[i] * d[i];
      e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e;
    }
    return b;
  }
  _to(param, v, t = 0.1) {
    const n = this.ctx.currentTime; v = fin(v, 0);
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(n); else { const x = param.value; param.cancelScheduledValues(n); param.setValueAtTime(x, n); }
    if (t <= 0) param.setValueAtTime(v, n); else param.setTargetAtTime(v, n, t / 4);
  }
  _panner(pos, o = {}) {
    const p = this.ctx.createPanner(); p.panningModel = this.lite || o.hrtf === false ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse';
    p.refDistance = o.ref ?? 2; p.rolloffFactor = o.rolloff ?? 1; p.maxDistance = o.max ?? 5000; this._pos(p, pos); return p;
  }
  _pos(p, v) {
    if (p.positionX) { p.positionX.value = fin(v.x, 0); p.positionY.value = fin(v.y, 0); p.positionZ.value = fin(v.z, 0); } else p.setPosition(v.x, v.y, v.z);
  }

  // ---------- playback core ----------
  _start(name, buffer, { vol = 1, rate = 1, pan = 0, delay = 0, pos = null, ref, rolloff, hrtf, reverb, lowpass, loop = false, bus, fadeIn = 0, offset = 0, onEnd } = {}) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = buffer; src.playbackRate.value = rate;
    const g = this._g(fadeIn > 0 ? 0 : vol), dest = bus || (OUTDOOR.test(name) ? this.outShot : this.bus.sfx);
    let node = src, lp = null, pn = null;
    if (loop) { const L = this.durations[name] || buffer.duration - 0.35; src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + L; offset = PAD + (offset % L); }
    if (!this.lite || lowpass) { lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lowpass || 21000; lp.Q.value = 0.3; node.connect(lp); node = lp; }
    node.connect(g); node = g; let lastV = vol;
    if (pos) { pn = this._panner(pos, { ref, rolloff, hrtf }); if (this.lite) { const m = this._g(1.55); node.connect(m); node = m; } node.connect(pn); node = pn; }   // plain panning is 4 dB quieter than HRTF
    else if (pan) { const s = c.createStereoPanner ? c.createStereoPanner() : null; if (s) { s.pan.value = clamp(pan, -1, 1); node.connect(s); node = s; } }
    node.connect(dest);
    const w = reverb ?? (bus && bus !== this.bus.sfx ? 0 : pos ? 0.28 : 0.16);
    let sg = null; if (w > 0) { sg = this._g(w, this.send); node.connect(sg); }
    const t0 = c.currentTime + Math.max(0, delay); src.start(t0, offset);
    if (fadeIn > 0) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + fadeIn); }
    const h = {
      name, duration: buffer.duration / rate, source: src, gain: g, ended: false,
      setVolume: (v, fade = 0.15) => { if (this.lite && Math.abs(v - lastV) < 0.004 && (v > 0 || lastV === 0)) return h; lastV = v; if (!h.ended) this._to(g.gain, v, fade); return h; },
      setRate: (r, fade = 0.15) => { if (!h.ended) this._to(src.playbackRate, r, fade); return h; },
      setLowpass: (hz, fade = 0.15) => { if (!h.ended && lp) this._to(lp.frequency, clamp(hz, 20, 21000), fade); return h; },
      setPosition: p => { if (pn) this._pos(pn, p); return h; },
      stop: (fade = 0.08) => { if (h.ended || h.stopping) return; h.stopping = true; this._to(g.gain, 0, fade); try { src.stop(c.currentTime + fade * 1.6 + 0.02); } catch { /* */ } },
    };
    src.onended = () => { h.ended = true; for (const n of [src, lp, g, pn, sg]) n && n.disconnect(); if (this.lite && HEAVY.has(name) && !(this.cur && this.cur.name === name && this.cur.h !== h && !this.cur.h.ended)) this.buf.delete(name); onEnd && onEnd(); };
    return h;
  }
  /** same handle shape, usable before the file has finished loading */
  _lazy(name, opts) {
    const calls = []; let real = null, dead = false; const asked = performance.now();
    const h = { name, get duration() { return real ? real.duration : 0; }, get ended() { return dead || !!(real && real.ended); } };
    for (const m of ['setVolume', 'setRate', 'setLowpass', 'setPosition']) h[m] = (...a) => { if (real) real[m](...a); else calls.push([m, a]); return h; };
    h.stop = f => { if (real) real.stop(f); else dead = true; };
    this.load(name).then(b => {
      if (dead) return;
      if (!b || (!opts.loop && !opts.must && performance.now() - asked > 1200)) { dead = true; if (opts.onEnd) setTimeout(opts.onEnd, !b && opts.must ? 4500 : 0); return; }   // too late for a one-shot / missing voice keeps its subtitle time
      real = this._start(name, b, opts); for (const [m, a] of calls) real[m](...a);
    });
    return h;
  }
  _dead(name) { const h = { name, duration: this.duration(name), ended: true, stop() {} }; for (const m of ['setVolume', 'setRate', 'setLowpass', 'setPosition']) h[m] = () => h; return h; }
  _go(name, o) { if (!this.ctx) return this._dead(name); const b = this.buf.get(name); return b ? this._start(name, b, o) : this._lazy(name, o); }

  /** one-shot. opts: vol, rate, pan(-1..1), delay(s), pos{x,y,z}, ref (distance of full level, default 2 m), rolloff, reverb(send 0..1), lowpass(Hz), onEnd */
  play(name, opts = {}) { return this._go(name, { ...opts, loop: false }); }
  /** looping source. opts as play() plus fade (fade-in s). → handle {setVolume(v,fade), setRate(r,fade), setLowpass(hz,fade), setPosition(p), stop(fade)} */
  loop(name, opts = {}) { return this._go(name, { vol: 1, reverb: 0.12, ...opts, fadeIn: opts.fade ?? 0.4, loop: true }); }

  /** dialogue. opts: vol, pos, onEnd, reverb. Ducks music/ambience. → {duration, stop(fade)} */
  voice(name, { vol = 1, pos = null, ref = 5, onEnd, reverb, delay = 0 } = {}) {
    if (!this.ctx) { const t = setTimeout(() => onEnd && onEnd(), (this.duration(name) + delay) * 1000); return { name, duration: this.duration(name), stop: () => clearTimeout(t) }; }
    const v = { name }; this._voices.add(v); this._duck();
    let fired = false;
    const end = () => { if (fired) return; fired = true; this._voices.delete(v); this._duck(); onEnd && !v.cut && onEnd(); };
    const h = this._go(name, { vol, pos, ref, rolloff: 0.5, delay, bus: this.bus.voice, reverb: reverb ?? (pos ? 0.14 : 0.05), onEnd: end, must: true });
    return { name, duration: this.duration(name), handle: h, stop: (fade = 0.15) => { v.cut = true; h.stop(fade); setTimeout(end, fade * 1000 + 50); } };
  }
  _duck() {
    if (!this.ctx) return; const on = this._voices.size > 0, t = on ? 0.35 : 1.6;
    this._to(this.duckMus.gain, on ? 0.38 : 1, t); this._to(this.duckAmb.gain, on ? 0.50 : 1, t); this._to(this.duckSfx.gain, on ? 0.75 : 1, t);
  }

  /** cross-fade to a cue; music(null) fades out. Same cue again only changes volume. Before unlock() it is remembered. */
  music(name, { fade = 3, vol = 1, onEnd } = {}) {
    if (!this.ctx) { this._want = name ? [name, { fade, vol, onEnd }] : null; return; }
    if (this.cur && name === this.cur.name && !this.cur.h.ended) { this.cur.h.setVolume(vol, fade); return this.cur.h; }
    if (this.cur) { this.cur.h.stop(fade); this.cur = null; }
    if (!name) return;
    const h = this._go(name, { vol, fadeIn: LOOPS.has(name) ? Math.max(0.05, fade) : Math.min(fade, 0.3), loop: LOOPS.has(name), bus: this.bus.music, reverb: 0, must: true, onEnd });
    this.cur = { name, h }; return h;
  }

  // ---------- space ----------
  async _startBed(n) {
    if (this.beds[n]) return; this.beds[n] = 'loading';
    const b = await this.load(n); if (!b) { delete this.beds[n]; return; }
    this.beds[n] = this._start(n, b, { vol: 0, loop: true, reverb: 0, bus: OUTSIDE_BEDS.has(n) ? this.wall : this.bus.amb, offset: Math.random() * b.duration });
    this._apply(1.5);
  }
  /** space: out|house|machine|tower|lantern; crossfade seconds; door 0..1 = how open the way to the storm is */
  setSpace(space, crossfade = 1.5, door = this.door) {
    if (!SPACES[space]) return; if (space === this.space && Math.abs(door - this.door) < 0.004) return;
    this.space = space; this.door = clamp(door, 0, 1); this._apply(crossfade);
  }
  setDoor(v, fade = 0.12) { v = clamp(v, 0, 1); if (Math.abs(v - this.door) < 0.004) return; this.door = v; this._apply(fade); }
  /** story-driven multiplier of one bed, e.g. setBed('rain_out', 0.2, 8) when the storm calms */
  setBed(name, mul, fade = 2) { this.bedMul[name] = mul; if (this.ctx) this._apply(fade); }
  _apply(t) {
    if (!this.ctx) return; const s = SPACES[this.space], o = SPACES.out, d = this.space === 'out' ? 0 : this.door * 0.65;
    for (const n of BEDS) {
      const h = this.beds[n], v = lerp(s.mix[n] || 0, o.mix[n] || 0, d) * (this.bedMul[n] ?? 1); if (h && h.setVolume) h.setVolume(v, t);
      if (!this.lite) continue; clearTimeout(this._bedOff[n]);
      if (v > 0) { if (!h) this._startBed(n); } else if (h && h.stop) this._bedOff[n] = setTimeout(() => { if (this.beds[n] === h) { delete this.beds[n]; h.stop(0.1); } }, t * 1500 + 1500);
    }
    const lp = Math.exp(lerp(Math.log(s.lp), Math.log(o.lp), d)); this._to(this.wall.frequency, lp, t); this._to(this.wall2.frequency, Math.min(20000, lp * 1.6), t);
    this._to(this.outShot.gain, lerp(s.og, 1, d), t);
    if (this.lite) this._room(this.space, t); else for (const k in this.rooms) this._to(this.rooms[k].gain, k === this.space ? s.wet : 0, t);
  }
  setListener(pos, fwd, up = { x: 0, y: 1, z: 0 }) {
    if (!this.ctx) return; const l = this.ctx.listener;
    if (this.lite && l.positionX) {   // plain values, and only when something moved: automation makes every panner work per sample
      const a = [pos.x, pos.y, pos.z, fwd.x, fwd.y, fwd.z, up.x, up.y, up.z].map(v => fin(v, 0)), o = this._lis; if (o && a.every((v, i) => Math.abs(v - o[i]) < 0.012)) return; this._lis = a;
      l.positionX.value = a[0]; l.positionY.value = a[1]; l.positionZ.value = a[2]; l.forwardX.value = a[3]; l.forwardY.value = a[4]; l.forwardZ.value = a[5]; l.upX.value = a[6]; l.upY.value = a[7]; l.upZ.value = a[8]; return;
    }
    if (l.positionX) {
      const t = this.ctx.currentTime, k = 0.02, s = (p, v) => p.setTargetAtTime(fin(v, 0), t, k);
      s(l.positionX, pos.x); s(l.positionY, pos.y); s(l.positionZ, pos.z);
      s(l.forwardX, fwd.x); s(l.forwardY, fwd.y); s(l.forwardZ, fwd.z); s(l.upX, up.x); s(l.upY, up.y); s(l.upZ, up.z);
    } else { l.setPosition(pos.x, pos.y, pos.z); l.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z); }
  }
  /** footstep; surface: wood|stone|iron|grass (+ aliases metal, concrete, gravel, mud…). opts.vol multiplies */
  step(surface = 'stone', { vol = 1 } = {}) {
    const s = SURF[surface] || 'stone'; let k; do k = 1 + Math.floor(Math.random() * 4); while (k === this._lastStep[s]);
    this._lastStep[s] = k; this._foot = -this._foot;
    return this.play(`step_${s}${k}`, { vol: STEP_VOL[s] * vol * (0.85 + Math.random() * 0.3), rate: 0.94 + Math.random() * 0.12, pan: this._foot * 0.12, reverb: 0.22 });
  }

  // ---------- global ----------
  setMaster(v, fade = 0.2) { this.master = clamp(v, 0, 1.5); if (this.ctx) this._to(this.out.gain, 0.8 * this.master, fade); }
  setBus(name, v, fade = 0.3) { if (this.ctx && this.bus[name]) this._to(this.bus[name].gain, v, fade); }     // amb|sfx|voice|music
  suspend() { return this.ctx && this.ctx.state === 'running' ? this.ctx.suspend() : Promise.resolve(); }
  resume() { return this.ctx && this.ctx.state !== 'running' ? this.ctx.resume() : Promise.resolve(); }
}
export default AudioSys;
