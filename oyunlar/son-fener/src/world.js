// Loads baked geometry, light state (four baked groups per atlas), torch, lightning, reflection probes.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/jsm/libs/meshopt_decoder.module.js';
import { MatLib, Zone, G } from './materials.js';
export { G };
const C = (r, g, b) => new THREE.Color(r, g, b);
const COL = { moon: C(.42, .62, 1), flash: C(.75, .86, 1.15), oil: C(1, .56, .2), elec: C(1, .7, .38), fire: C(1, .33, .08), main: C(1, .9, .7), dawn: C(1, .72, .5) };
export class World {
  constructor(renderer, scene, camera, q, base) {
    Object.assign(this, { r: renderer, scene, camera, q, base }); this.lib = new MatLib(renderer, base, q); this.nodes = {}; this.z = { house: new Zone('house'), tower: new Zone('tower'), ext: new Zone('ext'), cellar: new Zone('cellar'), k: new Zone('k') }; this.z.ext.u.uExt.value = 1; this.z.ext.u.uWet.value = 1;
    this.L = { oil: 0, elec: 0, fire: 0, tower: 0, main: 0, moon: 1, dawn: 0, candle: 1, cel: 0 }; this.T = { ...this.L }; this.rate = { oil: 1.2, elec: 5, tower: 5, main: .8, fire: 1, moon: .3, dawn: .3, candle: 2.5, cel: 5 }; this.cut = 0; this.tflick = 1; this.kz = ''; this.flick = 1; this.flash = 0; this.nextL = 9; this.roots = {}; this.onThunder = null; this.strikeQ = [];
    this.torch = new THREE.SpotLight('#ffe9cf', 0, 30, .5, .75, 2); this.torch.castShadow = q.shadow > 0; if (q.shadow) { this.torch.shadow.mapSize.set(q.shadow, q.shadow); this.torch.shadow.camera.near = .12; this.torch.shadow.camera.far = 18; this.torch.shadow.bias = -.0012; this.torch.shadow.normalBias = .012; this.torch.shadow.radius = 3; this.torch.map = this._cookie(); }
    scene.add(this.torch, this.torch.target); this.torchOn = false; this.tq = new THREE.Quaternion();
    this.bounce = new THREE.PointLight('#ffdcb8', 0, 6, 2); scene.add(this.bounce);
  }
  _cookie() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); const g = x.createRadialGradient(128, 128, 0, 128, 128, 126); [[0, 1], [.16, .95], [.24, .62], [.34, .5], [.42, .56], [.6, .3], [.85, .12], [1, 0]].forEach(([s, v]) => g.addColorStop(s, `rgb(${v * 255 | 0},${v * 250 | 0},${v * 240 | 0})`)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { x.globalAlpha = .05; x.fillStyle = i % 2 ? '#000' : '#fff'; x.beginPath(); x.ellipse(128 + (Math.random() - .5) * 150, 128 + (Math.random() - .5) * 150, 10 + Math.random() * 30, 6 + Math.random() * 14, Math.random() * 3, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  async load(progress) {
    await this.lib.init(); const [ranges, lv] = await Promise.all([fetch(this.base + 'lm/ranges.json').then(r => r.json()), fetch(this.base + 'level.json').then(r => r.json())]); this.level = lv;
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); let done = 0; const total = 15; const tick = () => progress(++done / total);
    for (const at of ['house', 'tower', 'ext', 'cellar', 'extra']) {
      const z = this.z[at === 'extra' ? 'k' : at]; const g = await L.loadAsync(`${this.base}models/${at}.glb`); tick();
      if (at !== 'extra') await this.lib.lightmap(z, at, at === 'house' ? ['s', 'o', 'e', 'f'] : at === 'tower' || at === 'cellar' ? ['s', 'o', 'e'] : ['s'], ranges, at === 'cellar' ? 1024 : this.q.lmSize); tick();
      const jobs = []; const seen = new Map();
      g.scene.traverse(o => {
        const nm = o.userData.name || o.name; if (nm && !this.nodes[nm]) this.nodes[nm] = o;
        if (o.isMesh) jobs.push((async () => { const own = o.material.name; const m = await this.lib.get(own, z, at !== 'extra' && !!o.geometry.attributes.uv1); o.material = m; const s = this.lib.json.special[m.name]; const em = s?.kind === 'emissive'; if (em) o.material = m.clone(), o.material.userData.on = m.color.clone(); const gl = s && s.kind !== 'flat'; o.castShadow = !gl && !(at === 'ext' && own === 'plaster_ext') && !(at === 'house' && own === 'concrete'); o.receiveShadow = !gl; if (gl && !em) o.renderOrder = 5; })());
      });
      await Promise.all(jobs); this.roots[at] = g.scene; this.scene.add(g.scene); tick();
    }
    const set = (z, arr) => arr.forEach(([p, w, g], i) => { z.u.uVP.value[i].set(p[0], p[1], p[2], w); z.u.uVG.value[i] = g; });
    const f = (a, g) => a.map(([p, w]) => [p, w, g]); set(this.z.house, [...f(lv.lights.house.o, 1), ...f(lv.lights.house.e, 2), ...f(lv.lights.house.f, 3)]); set(this.z.tower, [...f(lv.lights.tower.o, 1), ...f(lv.lights.tower.e, 2)]); set(this.z.cellar, [...f(lv.lights.cellar.o, 1), ...f(lv.lights.cellar.e, 2)]);
    this.pm = new THREE.PMREMGenerator(this.r);
  }
  node(n) { return this.nodes[n] || (n.endsWith('_s0') ? this.nodes[n.slice(0, -3) + '.body'] : undefined); }
  em(n, k) { const o = this.nodes[n]; if (!o) return; o.traverse(m => { if (m.isMesh && m.material.userData.on) m.material.color.copy(m.material.userData.on).multiplyScalar(k); }); }
  // reflection probe captured from the live scene
  probe(zone, x, y, z, hide = []) {
    const rt = new THREE.WebGLCubeRenderTarget(this.q.env, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); const cc = new THREE.CubeCamera(.05, 400, rt); cc.position.set(x, y, z); this.scene.add(cc); cc.updateMatrixWorld();
    const t = this.torch.intensity, v = this.torch.visible; this.torch.intensity = 0; hide.forEach(h => h && (h.visible = false)); const f = this.flash; this.flash = 0; this._apply(0, 0); cc.update(this.r, this.scene); this.flash = f; hide.forEach(h => h && (h.visible = true)); this.torch.intensity = t; this.scene.remove(cc);
    const e = this.pm.fromCubemap(rt.texture); const zz = this.z[zone]; const old = zz.envRT; zz.setEnv(e.texture); zz.envRT = e; rt.dispose(); old?.dispose(); zz.envRef = this._lum(zone);
  }
  _lum(zone) { const L = this.L; return zone === 'house' ? L.oil * .5 + L.elec * 1.5 + L.fire * .3 + L.moon * .05 + L.dawn : zone === 'tower' ? L.tower + L.main * 4 + L.moon * .05 + L.dawn : zone === 'cellar' ? .03 + L.candle * .5 + L.cel : .1 + L.dawn; }
  // bodies without a lightmap borrow the lamps and reflections of the room they stand in
  setK(z) { const k = this.z.k, s = this.z[z]; if (this.kz !== z || k.env !== s.env) { this.kz = z; if (k.env !== s.env) k.setEnv(s.env); for (const n of ['uGrp', 'uVP', 'uVG']) k.u[n].value = s.u[n].value; } k.u.uEnvI.value = s.u.uEnvI.value * (z === 'ext' ? .5 : .8); }
  strike(power = 1, near = .5) { this.strikeQ.push({ t: 0, p: power }); this.onThunder?.(near); }
  _apply(t, dt) {
    const L = this.L, h = this.z.house.u.uGrp.value, w = this.z.tower.u.uGrp.value, e = this.z.ext.u.uGrp.value; const fl = this.flash;
    const n = Math.sin(t * 11.3) * .5 + Math.sin(t * 17.9 + 1) * .3 + Math.sin(t * 5.1) * .4; const oil = L.oil * (1 + n * .05), fire = L.fire * (1 + n * .14 + Math.sin(t * 29) * .05), el = L.elec * this.flick, tw = L.tower * this.flick;
    const sky = (c, k, m) => c.set(COL.moon.r * m * L.moon + COL.flash.r * fl * k + COL.dawn.r * L.dawn * 7, COL.moon.g * m * L.moon + COL.flash.g * fl * k + COL.dawn.g * L.dawn * 7, COL.moon.b * m * L.moon + COL.flash.b * fl * k + COL.dawn.b * L.dawn * 7);
    sky(h[0], 1.7, .32); sky(w[0], 1.6, .3); sky(e[0], 1.2, .13); h[1].copy(COL.oil).multiplyScalar(oil * 1.5); h[2].copy(COL.elec).multiplyScalar(el); h[2].r += .62 * L.dawn; h[2].g += .47 * L.dawn; h[2].b += .37 * L.dawn; h[3].copy(COL.fire).multiplyScalar(fire * 1.6);
    w[1].copy(COL.main).multiplyScalar(L.main * (this.mainPulse ?? 1)); w[2].copy(COL.elec).multiplyScalar(tw * 1.15); w[3].setRGB(0, 0, 0); const cl = this.z.cellar.u.uGrp.value; sky(cl[0], 1.1, .22); cl[1].copy(COL.oil).multiplyScalar(L.candle * 1.9 * (1 + n * .09 + Math.sin(t * 23) * .04)); cl[2].copy(COL.elec).multiplyScalar(L.cel * this.flick);
    for (const k of ['house', 'tower', 'ext', 'cellar']) { const z = this.z[k]; z.u.uEnvI.value = (z.envRef ? Math.min(3, this._lum(k) / z.envRef) : 1) * (1 + (k === 'ext' ? fl * 8 : fl * 1.2)); }
    this.em('oil_lamp.flame', oil); this.em('pendant.bulb', el * 1.2 + .0003); this.em('pendant2.bulb', el * 1.2 + .0003); this.em('pendant3.bulb', L.cel * this.flick * 1.2 + .0003); for (const f of this.flames || (this.flames = Object.keys(this.nodes).filter(k => k.startsWith('candle.')).map(k => this.nodes[k]))) { const q = Math.sin(t * 9 + f.position.x * 40) * .1 + Math.sin(t * 17 + f.position.z * 31) * .06; f.visible = L.candle > .04; f.scale.set(1 + q * .3, (1 + q) * Math.min(1, L.candle + .15), 1 + q * .3); } this.em('stove.embers', .12 + fire); for (let i = 0; i < 4; i++) this.em(`bulk${i}.bulb`, tw * 1.2 + .0003); this.em('lens.filament', L.main * 14 + .002);
    const ff = this.node('oil_lamp.flame'); if (ff) { ff.visible = L.oil > .02; ff.scale.set(1 + n * .05, 1 + n * .09, 1 + n * .05); }
    G.uFlash.value = fl; G.uTime.value = t;
  }
  update(dt, t, outside) {
    for (const k in this.T) { const d = this.T[k] - this.L[k]; this.L[k] += d * (1 - Math.exp(-dt * this.rate[k])); }
    this.nextL -= dt; if (this.nextL < 0 && this.storm !== 0) { this.nextL = 9 + Math.random() * 17; const near = Math.random(); this.strike(.35 + near * .75, near); }
    let f = 0; this.strikeQ = this.strikeQ.filter(s => { s.t += dt; const x = s.t; const p = Math.exp(-x * 16) + .75 * Math.exp(-Math.pow((x - .16) * 22, 2)) + .9 * (x > .27 ? Math.exp(-(x - .27) * 6.5) : 0); f += p * s.p * (.85 + .15 * Math.sin(x * 160)); return s.t < 1.6; }); this.flash = Math.min(1.3, f);
    // failing wiring flicker
    this.flickT = (this.flickT ?? 0) - dt; if (this.flickT < 0) { this.flickT = Math.random() < .12 ? .05 + Math.random() * .08 : .6 + Math.random() * 5; this.flickV = this.flickT < .2 ? .35 + Math.random() * .4 : .96 + Math.random() * .06; } this.flick += ((this.flickForce ?? this.flickV ?? 1) - this.flick) * Math.min(1, dt * 28);
    this._apply(t, dt);
    const c = this.camera; this.tq.slerp(c.quaternion, 1 - Math.exp(-dt * 13)); const off = new THREE.Vector3(.16, -.17, -.05).applyQuaternion(c.quaternion); this.torch.position.copy(c.position).add(off); this.torch.target.position.copy(c.position).add(new THREE.Vector3(-.01, .01, -4).applyQuaternion(this.tq));
    if (this.cut > 0) this.cut -= dt; const ti = this.torchOn && this.cut <= 0 ? (outside ? 130 : 62) * (1 + .02 * Math.sin(t * 40)) * this.tflick : 0; this.torch.intensity += (ti - this.torch.intensity) * Math.min(1, dt * (this.cut > 0 ? 45 : 20)); this.lit = this.torch.intensity > .02; this.shN = (this.shN || 0) + 1; if (this.q.shadow && this.lit && this.shN % (this.shEvery || 1) === 0) this.r.shadowMap.needsUpdate = true;
    this.bounce.position.copy(c.position).add(new THREE.Vector3(0, -.2, -1.1).applyQuaternion(this.tq)); this.bounce.intensity = this.torch.intensity * (outside ? .001 : .007);
  }
}
