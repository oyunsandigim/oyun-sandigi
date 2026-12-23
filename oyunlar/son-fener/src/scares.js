// The house is not empty. Each beat plays once per playthrough (flags live in S.sc and are saved with the checkpoint).
import * as THREE from 'three';
import { TH, PHS } from './player.js';
import { stairAt } from './kemal.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), wait = s => new Promise(r => setTimeout(r, s * 1000)), DPH = Math.PI * 2 / 21;
const S_ = g => g.S.sc;
export class Scares {
  constructor(game) { this.g = game; game.S.sc = game.S.sc || {}; this.t = 0; this.idle = 0; this.echoN = 0; }
  once(k) { const s = this.g.S.sc; if (s[k]) return false; s[k] = 1; return true; }
  look(p, lim) { const c = this.g.cam; return V(0, 0, -1).applyQuaternion(c.quaternion).dot(p.clone().sub(c.position).normalize()) > lim; }
  behind(d = 1.6, y = 1.5) { const c = this.g.cam, f = V(0, 0, -1).applyQuaternion(c.quaternion); f.y = 0; f.normalize(); return V(c.position.x - f.x * d, this.g.p.pos.y + y, c.position.z - f.z * d); }
  // the first word of the tape, slowed down, right behind the player
  whisper(vol = .8, rate = .8, lowpass = 1500) { const h = this.g.a.play('y1', { offset: 1.0, vol, rate, lowpass, reverb: .9, pos: this.behind(), fadeIn: .12 }); setTimeout(() => h?.stop?.(.35), 1150 / rate); }
  async steps(kind, from, to, n, gap, vol = .7) { for (let i = 0; i < n; i++) { this.g.a.play(`step_${kind}${1 + (i * 3) % 4}`, { pos: from.clone().lerp(to, i / Math.max(1, n - 1)), vol, rate: .84 + Math.random() * .06, reverb: .5 }); await wait(gap * (.9 + Math.random() * .25)); } }
  async knocks(pos) { this.g.a.play('knock3', { pos, vol: 1.7, reverb: .5, ref: 3 }); await wait(3.2); if (!this.g.S.rules) this.g.ui.toast('Kapının yanında bir kâğıt asılı.', 4); }
  // opening the front door from inside: the second rule
  frontDoor() {
    const g = this.g, S = g.S, a = g.a, ui = g.ui; if (S.step >= 12) return ui.toast('Rüzgâr kapıyı bırakmıyor. Dışarıda yağmurun içinde biri var.', 4);
    if (g.frontOpen) { g.frontOpen = false; g.p.doors.ext.off = false; a.play('door_heavy', { pos: V(-5, 1, 3), rate: 1.1 }); g.anim(.7, k => g.pose('door.leaf', 1.75 * (1 - k), 'y')); return; }
    if (S.sc.shut) { a.play('door_locked', { pos: V(-5, 1, 2.9) }); ui.toast(S.sc.pull ? 'Açılmıyor.' : 'Açılmıyor. Dışarıdan biri tutuyor.'); S.sc.pull = 1; return; }
    if (!S.sc.knock) return ui.toast('Dışarı çıkmanın sırası değil. Fırtına kapıyı zorluyor.'); if (S.sc.opened) return ui.toast('Bir daha açmam.');
    S.sc.opened = 1; g.lockdo(async () => { a.play('door_heavy', { pos: V(-5, 1, 3) }); await g.swing('door.leaf', 1.5, 1.6); await wait(1.6); g.salt[0].visible = false; g.salt[1].visible = true; ui.toast('Kimse yok. Ama eşikteki tuz dağılmış.', 4); await wait(2.4); this.whisper(.9, .8, 1800); await wait(1.6); a.play('door_heavy', { pos: V(-5, 1, 3), rate: 1.25, vol: 1.5 }); await g.anim(.22, k => g.pose('door.leaf', 1.5 * (1 - k), 'y')); g.p.shake = .5; await wait(.7); });
  }
  async closeBehind() { const g = this.g; g.a.play('door_heavy', { pos: V(-5, 1, 3), vol: .9, rate: .9, lowpass: 2600 }); g.p.doors.ext.off = false; await g.anim(2.2, k => g.pose('door.leaf', 1.75 * (1 - k), 'y'), x => x * x); g.frontOpen = false; g.p.shake = .2; if (!g.S.rules) g.ui.toast('Kapı kendi kendine kapandı.', 3); }
  update(dt) {
    const g = this.g, S = g.S, p = g.p.pos, a = g.a, w = g.w; if (!g.p.enabled || g.ending || g.busy) return; const at = g.p.where(); this.t += dt;
    // 0. the front door closes by itself once you are in the room
    if (S.step >= 2 && S.step < 12 && !S.sc.closed && !S.sc.shut && at === 'house' && (p.x < -6.3 || p.z < .6) && this.once('closed')) this.closeBehind();
    if (S.step >= 12) return this.late(dt, at);
    // 1. someone walks in the machine room while the lamp is being lit in the dark house
    if (S.step === 2 && S.oil && !S.tape1 && at === 'house') { this.idle += dt; if (this.idle > 7 && this.once('steps')) this.steps('wet', V(-13.4, .1, -.6), V(-10.9, .1, 1.2), 4, .85, .9); }
    // 2. three knocks on the front door after the tape
    if (S.tape1 && !S.gen && !S.sc.shut && at === 'house') { this.k = (this.k || 0) + dt; if (this.k > 5 && !g.frontOpen && this.once('knock')) this.knocks(V(-5, 1.3, 2.9)); }
    // 3. the front door slams and the lamp dies as soon as the player is in the machine room
    if (S.tape1 && !S.gen && p.x < -11.0 && this.once('shut')) this.slam();
    // 4. the lights are back. So is somebody else.
    if (S.step >= 4 && S.step < 6 && S.gen && !S.sc.lights) { const q = V(-8.75, 1.3, 1.3); if ((at === 'machine' && this.look(q, .9) && p.distanceTo(q) > 2.4 && Math.abs((1.2 - p.z) / (p.x + 10.3)) < 1.2) || at === 'house') { if (at === 'machine' && this.once('lights')) this.inRoom(q); } }
    if (S.step === 5 && at === 'house' && !S.sc.window) { const q = V(-5.4, 1.62, -3.3); if (p.distanceTo(q) < 4.6 && this.look(q, .82)) { this.wn = (this.wn || 0) + dt; if (this.wn > .7 && this.once('window')) { g.fig.show(-5.2, .06, -3.92, 'grab'); g.fig.acts.grab.time = .12; g.fig.scream(1.3); w.cut = 1.5; const u = w.z.k.u.uFc; u.value = 1.7; setTimeout(() => { u.value = 0; }, 1500); w.strikeQ = []; w.strike(1.3, 1); a.play('sting', { vol: 1 }); a.play('door_locked', { pos: q, vol: 2, rate: .55, ref: 3 }); g.p.shake = .7; } } }
    // 5. stairs: an echo that is one step too many, then the dark
    if (S.step >= 6 && S.step < 8 && at === 'tower') { if (p.y > 5.4 && p.y < 10 && this.once('stairs')) this.stairs(); }
    // 6. his voice when you reach the lamp
    if (S.step === 9 && at === 'lantern' && !g.busy && g.p.enabled) { this.gl = (this.gl || 0) + dt; if (this.gl > 2.4 && this.once('glass')) { this.atGlass(); a.play('swell', { offset: 3.0, vol: .7 }); a.play('step_wet2', { pos: V(0, TH, -3.2), vol: 1.2, delay: 1.9 }); a.play('step_wet3', { pos: V(-1.5, TH, -2.8), vol: 1, delay: 2.6 }); } }
    if (S.step >= 6 && S.step < 8 && at === 'lantern') { this.l = (this.l || 0) + dt; if (this.l > 2.6 && this.once('name')) { this.whisper(1.1, .78, 1900); a.play('heartbeat', { vol: .5, delay: 1.3 }); a.play('heartbeat', { vol: .4, delay: 2.2 }); } }
  }
  onStep(w) { if (w === 'cellar' && this.g.S.step === 12 && !this.g.fig.hunt && this.g.p.pos.y < -3.6) { if (++this.echoN % 3 === 0) { const q = this.behind(2.6, .1); this.g.a.play(`step_water${1 + this.echoN % 4}`, { delay: .34, vol: .55, rate: .82, reverb: .6, pos: q }); } return; } const y = this.g.p.pos.y; if (w !== 'tower' || y < 1.6 || y > 12 || this.g.S.step < 6 || this.g.S.step > 7) return; if (++this.echoN % 2) return; const pos = this.g.p.pos, ph = Math.atan2(pos.z, pos.x) - DPH * 6; this.g.a.play(`step_stone${1 + this.echoN % 4}`, { delay: .33, vol: .5, rate: .82, reverb: .7, pos: V(Math.cos(ph) * 1.4, y - 1.2, Math.sin(ph) * 1.4) }); }
  onFreq(f) { if (!this.g.S.radio && Math.abs(f - 1983) < 9 && this.once('radio83')) { this.whisper(1.3, .86, 2400); this.g.w.flickForce = .2; setTimeout(() => this.g.w.flickForce = undefined, 260); } }
  async slam() { // the door bursts open, the lamp dies, and something has walked in
    const g = this.g, a = g.a, w = g.w; S_(g).shut = 1; a.play('door_heavy', { pos: V(-5, 1, 3), vol: 2.4, rate: 1.22, ref: 5, reverb: .8 }); a.play('step_wood1', { pos: V(-5, 1, 3), vol: 3, rate: .5, ref: 5, reverb: .8, delay: .1 });
    g.frontOpen = true; g.anim(.2, k => g.pose('door.leaf', 1.75 * k, 'y')); g.p.shake = .8; g.p.doors.ext.off = false; w.rate.oil = 7; w.T.oil = 0; w.T.fire = .08; const lit = w.torchOn; await wait(.25); w.torchOn = false; a.music?.('mus_tension', { fade: 5, vol: .35 }); g.salt[0].visible = false; g.salt[1].visible = true; g.tr1.visible = true;
    await wait(1.3); this.steps('wet', V(-5.2, .1, 2), V(-8.6, .1, 1.3), 6, .62, 1.3); await wait(2.6); if (lit) { w.torchOn = true; await wait(.09); w.torchOn = false; await wait(.3); w.torchOn = true; } else g.ui.toast(g.p.touch ? 'El feneri: Fener düğmesi' : 'El feneri: F'); await wait(2.4); g.ui.toast('Kapı açıldı. Biri içeri girdi.', 3.5); w.rate.oil = 1.2;
  }
  async inRoom(q) {
    const g = this.g, w = g.w, a = g.a; w.flickForce = 0; a.play('breaker_wrong', { vol: .5, rate: .7, lowpass: 2500 }); await wait(.42); g.fig.lit(q.x, 0, q.z, .06); w.flickForce = .5; a.play('hull_scrape', { vol: .5, rate: .55, lowpass: 700, reverb: .8 }).stop?.(1.6);
    await wait(.38); w.flickForce = 0; await wait(.3); g.fig.off(); await wait(.5); a.play('step_wet2', { vol: 1.2, pos: this.behind(-1.2, .1) }); await wait(.42);
    if (g.p.enabled && !g.busy) { g.busy = true; g.p.enabled = false; g.p.lookLock = true; const c = g.cam.position.clone(), f = V(q.x - c.x, 0, q.z - c.z).normalize(); w.flickForce = .5; await g.maul(c, f, g.p.pos.y, .62, { keep: 1, dark: 1, vol: 1.3 }); g.p.lookLock = false; g.p.enabled = true; g.busy = false; w.flickForce = 0; await wait(.35); }
    a.play('heartbeat', { vol: .9 }); a.play('heartbeat', { vol: .7, delay: .85 }); w.flickForce = .8; await wait(.12); w.flickForce = .1; await wait(.15); w.flickForce = undefined;
  }
  async stairs() {
    const g = this.g, w = g.w, a = g.a, p = g.p.pos; w.rate.tower = 30; w.flickForce = .15; await wait(.18); w.flickForce = .9; await wait(.12); w.flickForce = undefined; w.T.tower = 0; const lit = w.torchOn; w.torchOn = false; a.play('breaker_on', { vol: .8, rate: .7, pos: V(-3.4, 1, 0), ref: 5, reverb: .9 }); a.play('door_heavy', { pos: V(-3.4, 1, 0), ref: 6, vol: 1.5, rate: .92, reverb: .9, delay: .35 });
    await wait(1.5); const at = o => { const ph = Math.atan2(p.z, p.x) + DPH * o; return V(Math.cos(ph) * 1.35, p.y + o * .2, Math.sin(ph) * 1.35); };
    for (let i = 0; i < 6; i++) { a.play(`step_stone${1 + i % 4}`, { pos: at(-11 + i * 1.8), vol: 1.1, rate: .8, reverb: .7 }); await wait(.55 - i * .03); }
    await wait(.5); const f = at(5.2), y = Math.min(TH, f.y); w.T.tower = 1; g.fig.lit(f.x, y + .02, f.z, .05); w.flickForce = .55; await wait(.4); w.flickForce = 0; await wait(.45); { const n = at(2.9); g.fig.lit(n.x, Math.min(TH, n.y) + .02, n.z, .05, 'scream'); g.fig.acts.scream.time = .5; } g.fig.scream(1.5); a.play('sting', { vol: .8 }); g.p.shake = .7; w.flickForce = .7; await wait(.36); w.flickForce = 0; await wait(.3); g.fig.off(); w.flickForce = undefined; w.torchOn = lit; w.rate.tower = 5; a.play('heartbeat', { vol: 1 }); a.play('heartbeat', { vol: .8, delay: .8 }); a.play('heartbeat', { vol: .6, delay: 1.65 });
  }
  afterWheel() { const g = this.g; setTimeout(() => { if (!g.S.valve) { this.steps('water', V(-12.2, -3.6, -9), V(-12.2, -3.6, -13), 4, .8, 1.3); } }, 1800); }
  // ---- after the lamp has died
  late(dt, at) {
    const g = this.g, S = g.S, p = g.p.pos, a = g.a, w = g.w, K = g.fig, s = S.sc;
    if (S.step === 12) {
      // on the way down he stands on the stair below, looking up
      if (at === 'tower' && p.y < 9.4 && p.y > 4 && !s.below) { s.below = 1; const st = Math.max(2, p.y / .2 - 8), q = stairAt(st, 1.35); K.lit(q.x, q.y, q.z, 0, 'stand'); this.bl = { t: 0, n: 0 }; a.play('breath', { pos: q.clone().add(V(0, 1.6, 0)), vol: 1.2 }); }
      if (this.bl) { this.bl.t += dt; const d = K.o.position.distanceTo(p), vis = this.look(K.o.position.clone().add(V(0, 1.2, 0)), .8) && w.torch.intensity > 9; if (vis) this.bl.n += dt; if (this.bl.n > 1.5 || d < 1.5 || this.bl.t > 14) { this.bl = null; const s0 = K.o.position.y / .2, s1 = Math.max(s0 + .5, p.y / .2 - 4.2); K.scream(1.5); a.play('sting', { vol: .7 }); g.p.shake = .5; K.rush(k => { const s = s0 + (s1 - s0) * k, q = stairAt(s, 1.35); return { x: q.x, y: (s + .6) * .2, z: q.z }; }, Math.max(.5, (s1 - s0) * .42 / 2.6), 2.6).then(() => { w.cut = 1.2; a.play('breaker_wrong', { vol: .5, rate: 1.4 }); setTimeout(() => K.off(), 120); }); this.steps('wet', V(1.2, p.y - 2, 0), V(-1.2, .2, 0), 7, .3, 1.4); } else K.face(g.cam.position); }
      if (at === 'house' && !s.open2) { s.open2 = 1; w.strike(1.1, .9); g.ui.toast('Kapı ardına kadar açık. İzler makine dairesine gidiyor.', 4.5); }
      if (at === 'machine' && !s.hatch2) { s.hatch2 = 1; a.play('breath', { pos: V(-12.2, -.6, .8), vol: 1.4, reverb: .9 }); }
      if (at === 'cellar') {
        if (p.z < -3.4 && !S.sealed) { S.sealed = 1; a.play('hatch_open', { pos: V(-12.2, -1.3, 1), offset: 1.9, vol: 2.2, ref: 4 }); g.p.shake = .5; setTimeout(() => g.ui.toast('Kapak. Biri üstümüze kapattı.', 3.5), 1200); }
        // far down the tunnel, only as long as the torch is on him
        if (p.z < -4.8 && p.z > -9 && !s.far) { if (this.look(V(-12.2, -2.4, -15.5), .93)) { s.far = 1; K.lit(-12.2, -3.65, -15.7, 0, 'stand'); this.fr = 0; } }
        if (this.fr !== undefined) { this.fr += dt; if (this.fr > 1.5 || p.z < -10.5) { this.fr = undefined; const z0 = K.o.position.z, sec = Math.max(.7, (p.z - 1.9 - z0) / 3.9); K.scream(1.7); a.play('sting', { vol: .8, delay: sec * .45 }); K.rush(k => ({ x: -12.2 + (p.x + 12.2) * k, y: -3.65, z: z0 + (p.z - 1.75 - z0) * k }), sec, 3.9).then(() => { w.cut = 1.1; g.p.shake = 1; a.play('breaker_wrong', { vol: .6, rate: 1.4 }); K.scream(1.4, 1.15); setTimeout(() => K.off(), 130); setTimeout(() => this.steps('water', V(-12.2, -3.6, -9), V(-12.2, -3.6, -15), 6, .26, 1.3), 900); }); } }
        // the shape beyond the sea gate
        if (S.wheel && p.x > -9.8 && p.z < -18 && !s.gate && this.look(V(-8.9, -2.4, -27), .9)) { s.gate = 1; w.strikeQ = []; w.strike(1.2, 1); K.show(-8.85, -3.7, -28.4); }
      }
    }
  }
  // on the gallery, outside the glass, wherever the player happens to look
  atGlass() { const c = this.g.cam, d = V(0, 0, -1).applyQuaternion(c.quaternion); d.y = 0; d.normalize(); const p = c.position, b = p.x * d.x + p.z * d.z, r = 3.15, t = -b + Math.sqrt(Math.max(0, b * b - (p.x * p.x + p.z * p.z - r * r))); this.g.fig.show(p.x + d.x * t, TH, p.z + d.z * t, 'scream'); this.g.fig.acts.scream.time = .5; this.g.fig.scream(.9, .95); this.g.a.play('door_locked', { vol: 1.6, rate: .6 }); this.g.p.shake = .6; this.g.w.strikeQ = []; this.g.w.strike(1.3, 1); }
}
