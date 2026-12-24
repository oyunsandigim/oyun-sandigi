// First-person controller: mouse / touch / keyboard, analytic collision for house, spiral stair, lantern room and headland.
import * as THREE from 'three';
export const PHS = Math.PI + .6, DPH = 2 * Math.PI / 21, TH = 12.6, H0 = 24 * Math.PI / 180, H1 = PHS;
const TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n;
export const cellarY = (x, z) => x > -11.5 && z < -12 && z > -15 ? -3.5 : z > -4.3 ? -3.4 : z > -4.65 ? -3.525 : -3.65;
export class Player {
  constructor(cam, dom, touchUI) {
    this.cam = cam; this.pos = new THREE.Vector3(-4.6, 0, 32); this.yaw = 0; this.pitch = 0; this.vel = new THREE.Vector3(); this.keys = {}; this.enabled = false; this.eye = 1.64;
    this.boxes = []; this.doors = {}; this.ground = () => 0; this.bobT = 0; this.stepD = 0; this.onStep = null; this.sens = 1; this.move = { x: 0, y: 0 }; this.drag = null; this.shake = 0; this.lookLock = false; this.t = 0; this.groundY = 0; this.smY = 0;
    this.lx = this.ly = 0; this.mv = 6; this.big = 0; this.lockT = 0; this.locked = false; this.dom = dom; this.touch = matchMedia('(pointer:coarse)').matches;
    addEventListener('keydown', e => { if (e.repeat) return; this.keys[e.code] = 1; this.onKey?.(e.code, e); }); addEventListener('keyup', e => { this.keys[e.code] = 0; }); addEventListener('blur', () => { this.keys = {}; });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === dom; this.lx = this.ly = 0; this.drag = null; this.lockT = performance.now(); this.onLock?.(this.locked); });
    document.addEventListener('mousemove', e => { if (this.locked) this._mouse(e.movementX, e.movementY); });
    // drag-look fallback (sandboxed frames may refuse pointer lock) + touch look
    dom.addEventListener('pointerdown', e => { if (this.locked) { if (e.button === 0) this.onUse?.(true); else if (e.button === 2) this.onBack?.(); return; } if (e.pointerType === 'mouse') { this.wantLock?.(); } this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), m: 0 }; try { dom.setPointerCapture(e.pointerId); } catch {} });
    dom.addEventListener('pointermove', e => { const d = this.drag; if (!d || d.id !== e.pointerId || this.locked) return; const k = e.pointerType === 'touch' ? 2.4 : 1.6; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.m += Math.abs(dx) + Math.abs(dy); this._look(dx * k, dy * k); d.x = e.clientX; d.y = e.clientY; });
    const up = e => { const d = this.drag; if (d && d.id === e.pointerId) { if (d.m < 8 && performance.now() - d.t < 300 && !this.locked) this.onUse?.(true); this.drag = null; } this.onUse?.(false); };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up); addEventListener('mouseup', () => this.locked && this.onUse?.(false));
  }
  lock() { try { const p = this.dom.requestPointerLock?.(); p?.catch?.(() => {}); } catch {} }
  _look(dx, dy) { if (this.onDrag?.(dx, dy)) return; if (!this.enabled || this.lookLock) return; const s = .0021 * this.sens; this.lx += dx * s; this.ly += dy * s; }
  // browsers sometimes report one huge false step when they re-centre a captured pointer, or everything at once after a stall
  _mouse(dx, dy) {
    const m = Math.hypot(dx, dy), now = performance.now(); if (now - this.lockT < 90) return; const lim = 90 + this.mv * 7;
    if (m > lim && this.big < 2) { this.big++; return; } this.big = 0; this.mv += (Math.min(m, 260) - this.mv) * .25; this._look(dx, dy);
  }
  // turns are applied once per frame and never faster than a wrist can turn
  _turn(raw) {
    const cap = raw > .12 ? .35 : .16 + 20 * raw, c = v => Math.max(-cap, Math.min(cap, v)); if (this.enabled && !this.lookLock) { this.yaw -= c(this.lx); this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - c(this.ly))); } this.lx = this.ly = 0;
  }
  where(p = this.pos) {
    if (p.y < -1.68) return 'cellar'; const r = Math.hypot(p.x, p.z);
    if (r < 2.45) return p.y > 12.2 ? 'lantern' : 'tower';
    if (p.x > -3.6 && p.x < -2.1 && Math.abs(p.z) < .6 && p.y < 2) return 'house';
    if (p.x > -10.33 && p.x <= -3.2 && Math.abs(p.z) < 2.95) return 'house';
    if (p.x > -14.55 && p.x <= -10.33 && Math.abs(p.z) < 2.95) return 'machine';
    return 'out';
  }
  _tower(p, old) {
    let r = Math.hypot(p.x, p.z), ph = Math.atan2(p.z, p.x); const y = this.pos.y;
    if (y < 1 && p.x < 0 && Math.abs(p.z) < .32 && r > 1.9) return 0;           // doorway
    const top = y > 12.36; let lo = .66, hi = 2.0;
    const inHole = mod(ph - H0, TAU) < H1 - H0;
    if (top) { lo = 1.0; if (inHole) { const nearTop = mod(H1 - ph, TAU) < .8; if (!nearTop) hi = 1.2; else if (Math.hypot(old.x, old.z) < 1.3 && mod(H1 - Math.atan2(old.z, old.x), TAU) > .02) hi = 1.2; } }
    else if (y > 10.35) lo = 1.5;
    const nr = Math.min(hi, Math.max(lo, r)); if (nr !== r) { p.x *= nr / r; p.z *= nr / r; r = nr; }
    if (top && !(inHole && r > 1.3)) return TH;
    const rel = mod(ph - PHS, TAU) / DPH; let best = null;
    for (let k = 0; k < 3; k++) { const h = Math.min(TH, (rel + 21 * k + .5) * .2); if (best === null || Math.abs(h - y) < Math.abs(best - y)) best = h; }
    if (y < .5 && rel > 9.5) return 0;
    if (top && best < 12) return y; return best;
  }
  _solve(p, old) {
    const R = .25;
    for (let it = 0; it < 2; it++) for (const b of this.boxes) {
      if (b.off || p.y > b.y1 || p.y + 1.7 < b.y0) continue;
      const cx = Math.max(b.x0, Math.min(b.x1, p.x)), cz = Math.max(b.z0, Math.min(b.z1, p.z)); let dx = p.x - cx, dz = p.z - cz, d = dx * dx + dz * dz;
      if (d >= R * R) continue;
      if (d > 1e-9) { d = Math.sqrt(d); p.x = cx + dx / d * R; p.z = cz + dz / d * R; }
      else { const e = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = e.indexOf(Math.min(...e)); if (m === 0) p.x = b.x0 - R; else if (m === 1) p.x = b.x1 + R; else if (m === 2) p.z = b.z0 - R; else p.z = b.z1 + R; }
    }
    const w = this.where(p); let g;
    if (w === 'tower' || w === 'lantern') g = this._tower(p, old);
    else if (w === 'out') { const r = Math.hypot(p.x, p.z); if (r < 3.5) { p.x *= 3.5 / r; p.z *= 3.5 / r; } p.x = Math.max(-15, Math.min(9, p.x)); p.z = Math.min(34.5, Math.max(-9, p.z)); g = this.ground(p.x, p.z); if (g < -1.6) return null; if (p.z > 3.1 && p.z < 4.4 && p.x > -6 && p.x < -4) g = Math.max(g, p.z < 3.95 ? 0 : -.15); }
    else if (w === 'cellar') g = cellarY(p.x, p.z);
    else g = 0;
    if (g > this.groundY + .62) return null; return g;
  }
  update(dt, raw = dt) {
    this.t += dt; this._turn(raw); const k = this.keys; let mx = this.move.x, mz = this.move.y;
    if (this.enabled) { mx += (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); mz += (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); } else { mx = mz = 0; }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    const w = this.where(), run = (k.ShiftLeft || k.ShiftRight || this.runT) ? 1.65 : 1; const base = w === 'out' ? 2.35 : (w === 'tower' && this.pos.y > .1) ? 1.55 : w === 'cellar' && this.pos.y < -3.6 ? 1.6 : 1.75; const sp = base * run;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw); const tx = (mx * c - mz * s) * sp, tz = (-mx * s - mz * c) * sp; const a = 1 - Math.exp(-dt * 9);
    this.vel.x += (tx - this.vel.x) * a; this.vel.z += (tz - this.vel.z) * a;
    const v = Math.hypot(this.vel.x, this.vel.z);
    if (v > .01) {
      const old = this.pos.clone(); const n = Math.max(1, Math.ceil(v * dt / .08));
      for (let i = 0; i < n; i++) { const o = this.pos.clone(); const p = o.clone(); p.x += this.vel.x * dt / n; p.z += this.vel.z * dt / n; let g = this._solve(p, o); if (g === null) { p.copy(o); p.x += this.vel.x * dt / n; g = this._solve(p, o); if (g === null) { p.copy(o); p.z += this.vel.z * dt / n; g = this._solve(p, o); } if (g === null) { p.copy(o); g = this.groundY; } } this.pos.x = p.x; this.pos.z = p.z; this.groundY = g; this.pos.y = g; }
      const d = Math.hypot(this.pos.x - old.x, this.pos.z - old.z); this.stepD += d; this.bobT += d; const sl = w === 'tower' ? .62 : .78 * (run > 1 ? 1.2 : 1); if (this.stepD > sl) { this.stepD = 0; this.onStep?.(w, this.pos); }
    }
    this.smY += (this.pos.y - this.smY) * (1 - Math.exp(-dt * 11)); if (Math.abs(this.smY - this.pos.y) > 1.5) this.smY = this.pos.y;
    if (this.lookLock) return;
    const b = Math.min(1, v / 1.8), T = this.t, bob = Math.sin(this.bobT * Math.PI * 2 / 1.5) * .014 * b, br = Math.sin(T * 1.25) * .004;
    const cam = this.cam; cam.position.set(this.pos.x + Math.cos(this.yaw) * bob * .7, this.smY + this.eye + Math.abs(Math.sin(this.bobT * Math.PI * 2 / 1.5)) * .02 * b + br, this.pos.z - Math.sin(this.yaw) * bob * .7);
    const sh = this.shake, n = (f, o) => (Math.sin(T * f + o) + Math.sin(T * f * 1.73 + o * 2.1)) * .5; this.shake *= Math.exp(-dt * 1.6);
    cam.rotation.set(this.pitch + n(.7, 1) * .0025 + sh * n(31, 0) * .02, this.yaw + n(.5, 4) * .003 + sh * n(27, 2) * .02, bob * .25 + sh * n(23, 5) * .015, 'YXZ');
  }
}
