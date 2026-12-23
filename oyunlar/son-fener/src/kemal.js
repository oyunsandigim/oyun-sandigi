// KEMAL. A real body in the room: stands still while light and eyes are on him, walks when they are not.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/jsm/libs/meshopt_decoder.module.js';
import { TH, PHS } from './player.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n, DPH = TAU / 21, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const helix = (x, z) => { const rel = mod(Math.atan2(z, x) - PHS, TAU) / DPH; return rel; };          // steps from the foot of the stair within one turn
export const stairAt = (s, r = 1.4) => { const ph = PHS + s * DPH; return V(Math.cos(ph) * r, clamp((Math.floor(s) + 1) * .2, 0, TH), Math.sin(ph) * r); };
export class Kemal {
  constructor(g) { this.g = g; this.o = new THREE.Group(); this.o.visible = false; g.scene.add(this.o); this.poses = {}; this.on = false; this.t = 0; this.hunt = null; this.stare = 0; this.cur = ''; this.sky = 1; this.dread = 0; this.hb = 0; this.nodes = {}; }
  async load(base) {
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const gl = await L.loadAsync(base + 'models/kemal.glb'); const lib = this.g.w.lib, z = this.g.w.z.k, jobs = [];
    gl.scene.updateMatrixWorld(true);
    for (const n of ['stand', 'step', 'reach', 'knock', 'salute', 'kneel']) { const o = gl.scene.getObjectByName(n); if (!o) { console.warn('pose', n); continue; } this.poses[n] = o; o.visible = false; this.o.add(o); o.traverse(m => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; jobs.push(lib.get(m.material.name, z, false).then(q => { q.vertexColors = true; q.side = THREE.DoubleSide; m.material = q; })); }); }
    await Promise.all(jobs); this.pose('stand');
  }
  pose(n) { if (this.cur === n || !this.poses[n]) return this; for (const k in this.poses) this.poses[k].visible = k === n; this.cur = n; return this; }
  face(p) { this.o.rotation.y = Math.atan2(p.x - this.o.position.x, p.z - this.o.position.z); return this; }
  put(x, y, z, pose, to) { this.o.position.set(x, y, z); if (pose) this.pose(pose); this.face(to || this.g.cam.position); this.o.visible = true; return this; }
  // --- short appearances
  lit(x, y, z, k, pose = 'stand') { this.hunt = null; this.sky = .06; this.put(x, y, z, pose); this.hold = 1; this.on = true; }
  off() { this.on = false; this.hold = 0; this.o.visible = false; this.hunt = null; }
  show(x, y, z, pose = 'stand') { this.hunt = null; this.sky = 1.5; this.put(x, y, z, pose); this.hold = 0; this.on = true; this.t = 0; }
  // --- senses
  wall(a, b, all) { // does the straight line a->b (feet level) hit a wall?
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .12), y = Math.min(a.y, b.y) + .5, R = all ? .2 : 0; for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; for (const q of this.g.p.boxes) if ((all || q.w) && !q.off && y > q.y0 && y < q.y1 && x > q.x0 - R && x < q.x1 + R && z > q.z0 - R && z < q.z1 + R) return true; } return false;
  }
  room() { const L = this.g.w.L, k = this.g.w.flick, s = this.g.p.where(); return s === 'house' ? Math.max(L.elec * k, L.oil) : s === 'machine' ? L.elec * k : s === 'tower' ? L.tower * k : s === 'lantern' ? Math.max(L.tower * k * .5, L.main) : s === 'cellar' ? (this.o.position.z < -11.9 && this.o.position.z > -15.2 && this.o.position.x > -11.5 ? L.candle : 0) : 0; }
  seen() {
    const c = this.g.cam, q = this.o.position.clone(); q.y += 1.15; const v = q.sub(c.position), l = v.length(); v.normalize(); const d = V(0, 0, -1).applyQuaternion(c.quaternion).dot(v); const h = Math.tan(c.fov * Math.PI / 360) * Math.max(1, c.aspect); if (d < Math.cos(Math.atan(h) + .10 + .25 / Math.max(.6, l))) return false;
    if (this.hunt?.mode === 'stairs') { const a = Math.atan2(this.o.position.z, this.o.position.x), b = Math.atan2(c.position.z, c.position.x); if (Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 2.0 || Math.abs(this.o.position.y - this.g.p.pos.y) > 2.6) return false; } else if (this.wall(this.g.p.pos, this.o.position)) return false;
    if (this.g.w.torch.intensity > 9 && l < 17 && d > .86) return true; return this.room() > .3 || this.g.w.flash > .15;
  }
  // --- hunting
  start(o) { Object.assign(this, { hold: 0, on: false, sky: .06, stare: 0, sd: 0, cutN: 0 }); this.close = false; this.hunt = { speed: 1.2, mode: 'walk', tire: 3.4, delay: 0, ...o }; if (o.mode === 'stairs') { this.s = o.s; const p = stairAt(this.s); this.put(p.x, p.y, p.z, 'step'); } else this.put(o.at.x, o.at.y, o.at.z, o.pose || 'stand'); this.wasSeen = false; }
  stop() { this.hunt = null; this.o.visible = false; this.dread = 0; }
  next() { // where to walk: straight at the player, or along the waypoint graph
    const a = this.o.position, b = this.g.p.pos; if (!this.wall(a, b, true)) return b; const N = this.hunt.nodes || []; if (!N.length) return b;
    if (!N.adj) { N.adj = N.map((p, i) => N.map((q, j) => i !== j && !this.wall(p, q, true) ? Math.hypot(p.x - q.x, p.z - q.z) : 0)); }
    const D = N.map(p => this.wall(p, b, true) ? 1e9 : Math.hypot(p.x - b.x, p.z - b.z)); for (let k = 0; k < N.length; k++) for (let i = 0; i < N.length; i++) for (let j = 0; j < N.length; j++) if (N.adj[i][j]) D[i] = Math.min(D[i], D[j] + N.adj[i][j]);
    let best = b, bd = 1e9; N.forEach((p, i) => { const l = Math.hypot(p.x - a.x, p.z - a.z); if (l < .12 || this.wall(a, p, true)) return; if (D[i] + l < bd) { bd = D[i] + l; best = p; } }); return best;
  }
  dist() { return Math.hypot(this.o.position.x - this.g.p.pos.x, this.o.position.z - this.g.p.pos.z) + (this.hunt?.mode === 'stairs' ? Math.max(0, Math.abs(this.o.position.y - this.g.p.pos.y) - .5) * 3 : 0); }
  update(dt, cam, flash) {
    const g = this.g, w = g.w, h = this.hunt;
    if (!h) { this.dread = Math.max(0, this.dread - dt); if (!this.on) return; this.t += dt; if (!this.hold) { this.o.visible = flash > .05; if (this.t > 1.7) { this.on = false; this.o.visible = false; } } return; }
    if (h.delay > 0) { h.delay -= dt; return; } if (g.ending) return;
    const seen = this.seen(), d = this.dist(), P = g.p.pos; this.dread += (clamp(1 - (d - 1) / 9, 0, 1) - this.dread) * Math.min(1, dt * 2);
    this.hb -= dt * (1 + this.dread * 1.6); if (this.hb < 0 && this.dread > .12) { this.hb = 1.25; g.a.play('heartbeat', { vol: .35 + this.dread * .75 }); }
    if (seen) {
      if (!this.wasSeen && d < 6 && (this.stT || 0) < performance.now()) { this.stT = performance.now() + 9000; g.a.play('swell', { offset: 3.0, vol: .8, rate: 1.15 }); g.p.shake = Math.max(g.p.shake, .25); } this.wasSeen = true;
      if (w.torch.intensity > 9 && this.room() < .3) { this.stare += dt; if (this.stare > h.tire - .5) w.tflick = .35 + .65 * Math.random(); if (this.stare > h.tire) { this.stare = 0; h.tire = 2.0 + Math.random() * 1.9; w.cut = .5 + Math.random() * .45; w.tflick = 1; this.close = d < 1.2; g.a.play('breaker_wrong', { vol: .35, rate: 1.5, lowpass: 3000 }); } } return;
    }
    this.wasSeen = false; w.tflick = 1; this.stare = Math.max(0, this.stare - dt * .5); const cut = w.cut > 0, min = cut && !this.close ? 1.05 : 0; const sp = h.speed * (cut ? 1.7 : 1);
    if (h.mode === 'stairs') { let ps = helix(P.x, P.z); const base = P.y / .2; ps += 21 * Math.round((base - ps) / 21); const ds = ps - this.s; if (Math.abs(ds) > .3 && d > min) this.s += Math.sign(ds) * Math.min(Math.abs(ds), sp * dt / .42); this.s = clamp(this.s, 0, 62); const q = stairAt(this.s); this.o.position.lerp(q, 1 - Math.exp(-dt * 14)); this.sd += sp * dt; }
    else { const n = this.next(), dx = n.x - this.o.position.x, dz = n.z - this.o.position.z, l = Math.hypot(dx, dz) || 1, st = Math.min(l, sp * dt, Math.max(0, d - min)); this.o.position.x += dx / l * st; this.o.position.z += dz / l * st; this.o.position.y = h.ground ? h.ground(this.o.position.x, this.o.position.z) : 0; this.sd += st; }
    if (this.sd > .72) { this.sd = 0; this.k = (this.k || 0) + 1; const wet = g.p.where() === 'cellar' && this.o.position.z < -4.6; g.a.play(`step_${wet ? 'water' : 'wet'}${1 + this.k % 4}`, { pos: this.o.position.clone(), vol: 1.15, rate: .86 + Math.random() * .08, reverb: .5, ref: 2 }); if (d < 5 && this.k % 5 === 0) g.a.play('breath', { pos: this.o.position.clone().add(V(0, 1.6, 0)), vol: .7 }); }
    this.face(P); this.pose(d < 3.2 ? 'reach' : this.k % 3 === 0 ? 'stand' : 'step'); if (d < .85 && (!cut || this.close) && !g.busy) h.caught?.();
  }
}
// wet prints of bare feet, and a line of salt
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
let footT;
export function trail(scene, pts, env, o = {}) {
  footT = footT || canvasTex(128, 256, x => { x.fillStyle = '#fff'; x.filter = 'blur(2.5px)'; const e = (a, b, r, s, t = 0) => { x.beginPath(); x.ellipse(a, b, r, s, t, 0, 7); x.fill(); }; e(64, 206, 25, 31); e(77, 150, 17, 46, .08); e(60, 98, 35, 32, -.2); e(34, 47, 13, 16); [[60, 37, 9], [79, 42, 8], [94, 53, 7], [106, 67, 6]].forEach(q => e(q[0], q[1], q[2], q[2] * 1.25)); x.filter = 'none'; for (let i = 0; i < 26; i++) { x.globalAlpha = Math.random() * .7; e(Math.random() * 128, Math.random() * 256, 1 + Math.random() * 3.4, 1 + Math.random() * 3); } });
  const m = new THREE.MeshStandardMaterial({ color: '#04060a', roughness: .07, metalness: 0, alphaMap: null, map: null, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, envMap: env, envMapIntensity: .5 }); m.onBeforeCompile = s => { s.uniforms.ft = { value: footT }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF; uniform sampler2D ft;').replace('#include <map_fragment>', 'float fa=texture2D(ft,vF).a; if(fa<.03) discard; diffuseColor.a=fa*.86;'); };
  const P = []; let left = 0; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(l / .36)); for (let k = 0; k < n; k++) { const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, h = Math.atan2(b.x - a.x, b.z - a.z), s = (left ^= 1) ? 1 : -1; P.push([x + Math.cos(h) * .11 * s, a.y + (b.y - a.y) * t, z - Math.sin(h) * .11 * s, h + (Math.random() - .5) * .16, s]); } }
  const g = new THREE.PlaneGeometry(.115, .27).rotateX(-Math.PI / 2).rotateY(Math.PI), im = new THREE.InstancedMesh(g, m, P.length * (o.puddle ? 1 : 1)), M = new THREE.Matrix4(), q = new THREE.Quaternion(); P.forEach((p, i) => { M.compose(V(p[0], p[1] + .006, p[2]), q.setFromAxisAngle(V(0, 1, 0), p[3]), V(p[4], 1, 1)); im.setMatrixAt(i, M); }); im.receiveShadow = true; im.frustumCulled = false; m.side = THREE.DoubleSide; scene.add(im); return im;
}
export function saltLine(scene, broken) {
  const t = canvasTex(1024, 256, x => { for (let i = 0; i < 26000; i++) { const u = Math.random(), gap = broken && u > .34 && u < .7; if (gap && Math.random() > .3) continue; const s = (gap ? 62 : 17 + 9 * Math.sin(u * 31) + (broken ? 14 * Math.abs(Math.sin(u * 9)) : 0)) * (Math.random() + Math.random() + Math.random() - 1.5); const c = 200 + Math.random() * 55 | 0; x.fillStyle = `rgba(${c},${c},${c - 8},${.55 + Math.random() * .45})`; const r = .7 + Math.random() * 2.1; x.fillRect(u * 1024, 128 + s * 1.5, r, r); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .27).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, color: '#ffffff', emissive: '#0a0a0b', depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.receiveShadow = true; m.position.set(-5, .007, 2.58); scene.add(m); return m;
}
