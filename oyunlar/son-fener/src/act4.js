// The second half of the night: the lamp dies, the hatch opens, and the man who knocked is let in or not.
import * as THREE from 'three';
import { TH, PHS } from './player.js';
import { G } from './materials.js';
import { Kemal, trail, saltLine, stairAt } from './kemal.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), wait = s => new Promise(r => setTimeout(r, s * 1000)), lerp = (a, b, t) => a + (b - a) * t;
const F0 = -3.4, F1 = -3.65, HATCH = V(-12.2, 0, .72), DOOR = V(-5, 1.3, 2.9), GEN = V(-12.55, .9, -1.4);
const HOUSE = [[-5, 1.7], [-6.1, 1.25], [-8.9, 1.2], [-10.32, 1.2], [-11.2, 1.25], [-11.3, -.3], [-12.6, -.6], [-13.4, .5], [-5.2, .2], [-4.2, 0], [-2.8, 0], [-5.4, -1.3]].map(p => V(p[0], 0, p[1]));
const CELLAR = [[-12.2, .2], [-12.2, -1.2], [-12.2, -13.5], [-12.2, -15.6], [-12.2, -16.75], [-8.9, -16.75], [-8.9, -18], [-8.9, -26], [-11.0, -13.5]].map(p => V(p[0], F1, p[1]));
export const Act4 = {
  // ---------- static things of the new act ----------
  boxes4() {
    const B = this.p.boxes; for (let i = 0; i < 10; i++) B[i].w = 1; // house walls stop sight
    const c = (x0, x1, z0, z1, w = 1) => B.push({ x0, x1, z0, z1, y0: -4, y1: -1.3, w }), W = -12.95, E = -11.45, w2 = -9.65, e2 = -8.15;
    c(-14.6, -14.2, -2, 3); c(-9.6, -9.2, -2, 3); c(-14.6, -9.2, 2.4, 2.8); c(-14.6, W, -1.7, -1.4); c(E, -9.2, -1.7, -1.4);
    c(W - .4, W, -17.9, -1.4); c(E - .02, E + .02, -12.7, -1.4); c(E - .02, E + .02, -16, -14.3); c(-8.75, -8.4, -15, -12); c(E, -8.4, -12.1, -11.8); c(E, -8.4, -15.2, -14.9);
    c(e2, e2 + .4, -27.4, -15.6); c(E, e2 + .4, -16, -15.7); c(W - .4, w2, -17.8, -17.5); c(w2 - .4, w2, -27.4, -17.5); c(w2 - .4, e2 + .4, -27.2, -26.78);
    c(-14.05, -13.35, -1.3, .2, 0); c(-10.5, -9.6, 1.6, 2.4, 0); c(-10.35, -9.6, -.45, 1.15, 0); c(-10.75, -9.6, -1.4, -.5, 0); c(-12.52, -11.88, 1.05, 1.95, 0); c(-11.05, -8.75, -14.9, -13.76, 0); c(-10.15, -8.94, -13.0, -12.1, 0);
    this.p.doors.hatch = { x0: -12.62, x1: -11.78, z0: .3, z1: 1.14, y0: -1, y1: 2, off: true }; B.push(this.p.doors.hatch);
  },
  async load4(base) {
    await this.fig.load(base); const w = this.w, env = w.z.house.env; this.salt = [saltLine(this.scene, false), saltLine(this.scene, true)]; this.salt[1].visible = false;
    this.tr1 = trail(this.scene, [V(-5, .0, 2.4), V(-5.4, 0, 1.7), V(-6.4, 0, 1.25), V(-8.7, 0, 1.3)], env); this.tr2 = trail(this.scene, [V(-4.9, 0, 2.5), V(-5.7, 0, 1.45), V(-7.4, 0, 1.18), V(-10.3, 0, 1.2), V(-11.2, 0, 1.3), V(-12.05, 0, 1.3)], env); this.tr1.visible = this.tr2.visible = false;
    // still water in the tunnel; it rises when the valve is opened
    const pg = new THREE.PlaneGeometry(4.9, 22.4, 1, 1).rotateX(-Math.PI / 2), m = new THREE.MeshStandardMaterial({ color: '#05090a', roughness: .04, metalness: 0, transparent: true, opacity: .8, envMap: w.z.cellar.env, envMapIntensity: .8 });
    m.onBeforeCompile = s => { s.uniforms.uT = (this.wt = this.wt || { value: 0 }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWq=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWq; uniform float uT; vec2 wv(vec2 p,float t){ vec2 g=vec2(0.); float a=1.; for(int i=0;i<5;i++){ float f=float(i); vec2 d=vec2(cos(f*2.4+.4),sin(f*2.4+.4)); float k=3.+f*3.7; g+=d*cos(dot(p,d)*k+t*(1.1+.35*f))*a; a*=.72; } return g; }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 g=wv(vWq.xz,uT)*.020; normal=normalize(normal+(viewMatrix*vec4(-g.x,0.,-g.y,0.)).xyz); }`); };
    this.water = new THREE.Mesh(pg, m); this.water.position.set(-10.55, -3.52, -15.8); this.water.receiveShadow = true; this.scene.add(this.water); this.hatchParts(false); this.hide4();
    for (const k of ['valve.wheel']) { const o = this.n(k); if (o) o.visible = false; } const hp = this.n('hatch.hole'); if (hp) hp.traverse(q => { if (q.isMesh) q.material = new THREE.MeshBasicMaterial({ color: '#000000' }); });
  },
  hatchParts(open, k = open ? 1 : 0) { const l = this.n('hatch.lid'), h = this.n('hatch.hole'), r = this.n('hatch.rails'); if (h) h.visible = false; G.uHatch.value = k > .02 ? 1 : 0; if (r) r.visible = k > .02; if (l) { l.rotation.set(0, 0, k * 1.78); } this.p.doors.hatch.off = k < .02; },
  // only what can be seen from here is drawn
  hide4() {
    const at = this.space, w = this.w, p = this.p.pos, R = w.roots, inC = at === 'cellar', open = G.uHatch.value > .5, store = inC && p.z > -3, gr = this.grass || (this.grass = ['near', 'far'].map(k => { let o = null; this.extGroup?.traverse(q => { if (q.name === 'grass.' + k) o = q; }); return o; }));
    R.house.visible = !inC || (store && open); R.extra.visible = !inC || store; R.tower.visible = R.ext.visible = !inC; R.cellar.visible = inC || ((at === 'machine' || at === 'house') && open); this.water.visible = inC; if (this.extGroup) this.extGroup.visible = !inC;
    const out = at === 'out' || at === undefined, door = at === 'house' && this.frontOpen && Math.hypot(p.x + 5, p.z - 2.9) < 4.5; if (gr[0]) gr[0].visible = (out && !this.guiding) || door; if (gr[1]) gr[1].visible = out || at === 'house' || at === 'lantern';
  },
  thin(k) { this.hide4(); for (const g of this.grass) if (g) { const q = g.geometry; q.userData.n ||= q.instanceCount; q.instanceCount = Math.round(q.userData.n * k); } },
  under() { return this.p.pos.y < -2.4; },
  // ---------- interactables ----------
  interact4() {
    const S = this.S, ui = this.ui, a = this.a, on = o => this.on(o), U = () => this.under(), H = () => S.step >= 2 && !U();
    on({ id: 'rules', pos: V(-4.2, 1.5, 2.72), r: 2.1, label: 'Kâğıdı oku', when: () => H() && !this.ending, use: () => { a.play('paper'); S.rules = 1; ui.document('assets/img/hero_rules.webp', 'Dedemin el yazısı. Çiviyle kapının yanına çakılmış.\n\nKırk üç yıl, her 14 Aralık gecesi buna uymuş.'); } });
    on({ id: 'salt', pos: V(-5, .1, 2.45), r: 2.0, label: 'Eşikteki tuza bak', when: () => H() && !this.p.doors.ext.off && !this.choice && !this.ending, use: () => ui.toast(this.salt[1].visible ? 'Tuz dağılmış. İçeri doğru.' : 'Eşik boyunca çekilmiş bir tuz çizgisi. Taze.') });
    on({ id: 'print', pos: V(-7.2, .02, 1.25), r: 2.2, label: 'İzlere bak', when: () => H() && (this.tr1.visible || this.tr2.visible) && !this.ending, use: () => ui.toast(this.tr2.visible ? 'Izgaraya kadar gidiyor. Aşağı inmiş.' : 'Çıplak ayak. Islak. İçeri girmiş… Çıkan iz yok.', 4) });
    // hatch
    on({ id: 'hatch', pos: () => V(HATCH.x, .1, HATCH.z), r: 2.3, label: () => S.step < 12 && !this.choice ? 'Kapağa bak' : S.hatch ? 'Kapağı aç' : 'Aşağı in', when: () => H() && !(S.step === 13 && !S.hatch) && !this.ending, use: () => {
      if (S.step < 12 && !this.choice) { a.play('door_locked', { pos: HATCH, rate: .7 }); ui.toast('Mahzen kapağı. Alttan bir şey bastırıyor gibi, kalkmıyor.'); return; }
      if (S.step === 13 || S.step === 14) return ui.toast('Hayır. Bir daha inmem.'); this.goDown(); } });
    on({ id: 'lid', pos: () => V(HATCH.x - .5, .45, HATCH.z), r: 2.4, hold: 1.1, label: 'Kapağı kapat (basılı tut)', when: () => H() && S.step === 13 && !S.hatch, use: () => this.closeHatch() });
    on({ id: 'up', pos: V(-12.2, F0 + 1.5, 1.45), r: 2.0, label: () => S.valve || !S.sealed ? 'Yukarı çık' : 'Kapağı it', when: U, use: () => { if (S.sealed && !S.valve) { a.play('door_locked', { rate: .6, vol: 1.4 }); a.play('step_wood1', { rate: .55, vol: 1.2, delay: .7 }); ui.toast('Kalkmıyor. Üstünde biri duruyor.'); return; } this.goUp(); } });
    on({ id: 'tally', pos: V(-11.0, -2.2, 2.33), r: 2.2, label: 'Çiziklere bak', when: U, use: () => ui.toast('Kırk üç çizik. Her yıl bir tane. Son çiziğin tebeşiri hâlâ yerde.', 4) });
    on({ id: 'tape3', pos: () => this.wp('tape3.body', V(-9.62, -2.75, -12.6)), r: 2.0, label: 'Teybi çalıştır', when: () => U() && !S.tape3, use: () => this.tape3() });
    on({ id: 'wheel', pos: () => this.wp('vwheel.item', V(-9.28, -2.8, -12.8)), r: 2.0, label: 'Vana kolunu al', when: () => U() && S.tape3 && !S.wheel, use: () => { S.wheel = 1; a.play('bulb_fit', { rate: .7 }); this.hide('vwheel'); ui.items(this.inv()); ui.objective('Kırmızı boruyu denize doğru izle, vanayı aç'); this.sc.afterWheel(); } });
    on({ id: 'ring', pos: () => this.wp('ringbox.item', V(-9.86, -2.8, -12.8)), r: 2.0, label: 'Yüzüğü al', when: () => U() && !S.ring, use: () => { S.ring = 1; a.play('key_pick', { rate: 1.3 }); this.hide('ringbox'); ui.items(this.inv()); ui.toast('İçine kazınmış: N. ile K. 1983. Yüzüğü o gece cebindeymiş.', 5); if (this.choice) ui.objective('Yukarı çık. Kapıyı aç, yüzüğü ver'); } });
    on({ id: 'names', pos: V(-8.8, -2.42, -12.95), r: 2.3, label: 'Listeyi oku', when: U, use: () => { a.play('paper'); S.names = 1; ui.document('assets/img/cel_names.webp', 'Nurhayat’ın yirmi üç adamı.\nYirmi ikisinin yanında bir işaret.\n\nYirmi üçüncü: Kemal Aras. “Denizde değildi.”'); } });
    on({ id: 'log3', pos: () => this.wp('log3.page', V(-9.88, -2.83, -12.62)), r: 2.0, label: 'Yırtık sayfayı oku', when: () => U() && !!S.tape3, use: () => { a.play('paper'); S.log3 = 1; ui.document('assets/img/cel_log.webp', 'Seyir defterinin yırtılmış sayfası.\n\n“Açarsam herkes öğrenir. Bekledim. Yine çaldı.\nÜşüyorum dedi.”'); } });
    on({ id: 'photok', pos: V(-8.8, -2.36, -13.36), r: 2.3, label: 'Fotoğrafa bak', when: U, use: () => { a.play('paper', { vol: .4 }); ui.document('assets/img/hero_photo_k.webp', 'Kemal ile Nermin. Anneannem.\n\n“Bahara nikâh.”'); } });
    on({ id: 'grave', pos: V(-10.0, -3.3, -13.85), r: 2.4, label: () => !S.grave ? 'Tuz yığınına bak' : S.salt ? 'Tuz yığını' : 'Bir avuç tuz al', when: () => U() && !(S.grave && S.salt), use: () => { if (!S.grave) { S.grave = 1; return ui.toast('İnsan boyunda bir çukur. Tuz içeriden dışarı dökülmüş. Boş.', 4); } S.salt = 1; a.play('step_grass2', { rate: .8, vol: .8 }); ui.items(this.inv()); ui.toast('Tuz onu bir kere durdurur.', 4); } });
    on({ id: 'valve', pos: V(-9.42, -2.42, -25.4), r: 1.9, label: () => S.wheel === 2 ? 'Vanayı çevir (basılı tut)' : S.wheel ? 'Kolu tak' : 'Vananın kolu yok', hold: 4.6, spin: 'valve.wheel', stem: 'x', rate: 3.4, can: () => S.wheel === 2, when: () => U() && !S.valve, holdStart: () => { this.vs = a.play('valve', { pos: V(-9.4, -2.4, -25.4), vol: 1.1 }); }, holdEnd: () => this.vs?.stop?.(.2), use: () => { if (S.wheel === 2) return this.chase(); if (!S.wheel) return ui.toast('Kolu sökülmüş. Dedem saklamış olmalı.'); S.wheel = 2; a.play('bulb_fit', { rate: .6 }); const o = this.n('valve.wheel'); if (o) o.visible = true; ui.items(this.inv()); } });
    on({ id: 'gate', pos: V(-8.8, -2.4, -26.8), r: 1.7, label: 'Parmaklığa bak', when: () => U() && !S.valve, use: () => ui.toast('Deniz kapısı. Kilidi dışarıdan zorlanmış, sonra içeriden kaynatılmış.', 4) });
    // the third way
    on({ id: 'doorC', pos: V(-5, 1.05, 2.7), r: 1.9, label: () => S.ring ? 'KAPIYI AÇ' : 'Kapıyı dinle', when: () => this.choice && H(), use: () => { if (S.ring) return this.endC(); S.asked = 1; a.play('knock3', { pos: DOOR, vol: 1.1 }); this.kvoice('k4', 'Üşüyorum.', DOOR); ui.toast('Elim boş. Ona geri verecek bir şeyim olmalı. Aşağıda, mumların yanında bir yüzük kutusu vardı.', 6); ui.objective('Mahzenden yüzüğü getir ya da ışık için kuleye dön'); } });
  },
  kvoice(n, txt, pos, o = {}) { const h = this.a.play(n, { pos: pos || this.sc.behind(1.1, 1.55), vol: 1.5, reverb: .4, ref: 2.5, ...o }); this.say('', txt, 3); return h; },
  restore4(tag) {
    const S = this.S, w = this.w; const late = ['down', 'cellar', 'up', 'again'].includes(tag); if (S.sc.opened || S.sc.shut) { this.salt[0].visible = false; this.salt[1].visible = true; } this.tr1.visible = !!S.sc.shut && !late && tag !== 'choice';
    if (late) { S.oilback = 0; queueMicrotask(() => { w.T.oil = 0; w.T.fire = .05; }); this.openFront(true); this.tr2.visible = true; this.hatchParts(!S.hatch); w.torchOn = true; const lv = this.n('lampswitch.lever'); if (lv && !S.lamp) queueMicrotask(() => this.pose('lampswitch.lever', lv.userData.off, 'x')); }
    if (tag === 'choice') { queueMicrotask(() => { w.T.oil = 0; }); this.hatchParts(false); if (!S.gen) { S.gen = 1; S.br = [1, 1, 1, 1, 0]; } S.lamp = 1; }
    if (S.wheel) this.hide('vwheel'); if (S.ring) this.hide('ringbox'); if (S.wheel === 2 || S.valve) { const o = this.n('valve.wheel'); if (o) o.visible = true; }
  },
  // ---------- being caught ----------
  // he is on you: one second of him, then the screen says it
  async caught() {
    if (this.dead || this.ending) return; if (this.S.salt) return this.saltThrow(); this.dead = 1; this.busy = true; if (this.station) { this.station.lock = false; this.station.exit?.(); this.station = null; this.ui.station(null); this.p.onDrag = null; this.setFov(this.fov); } const { a, w, p, ui } = this, K = this.fig; p.enabled = false; p.lookLock = true; if (ui.docClose) ui.docClose(); ui.prompt(null);
    K.hunt = null; const c = this.cam.position.clone(), f = V(K.o.position.x - c.x, 0, K.o.position.z - c.z); if (f.length() < .05) f.set(0, 0, -1).applyQuaternion(this.cam.quaternion).setY(0); f.normalize(); await this.maul(c, f, p.pos.y, 1.25);
    ui.fadeColor('#000'); ui.fade(1, .03); w.tflick = 1; w.z.k.u.uFc.value = 0; K.stop(); a.play('water_rise', { vol: .8, lowpass: 900 }); a.music?.(null, { fade: .4 }); this.S.deaths = (this.S.deaths || 0) + 1; this.setFov(this.fov); if (!p.touch) document.exitPointerLock?.(); await wait(.75);
    const v = setTimeout(() => this.kvoice('k2', 'Neden açmadın?'), 900); const again = await ui.lost(this.S.deaths === 1 ? 'Işığı yüzüne tut, yavaşlar. Sonra kaç.' : this.under() ? 'Merdivene kadar durmadan koş. Mahzendeki tuz onu bir kere durdurur.' : 'Işığı yüzüne tut, yavaşlar. Fener yorulunca kaç.'); clearTimeout(v); if (!again) { location.reload(); return; }
    if (!p.touch) p.lock?.(); ui.subtitle(); await this.respawn(); p.lookLock = false; this.busy = false; this.dead = 0; p.enabled = true; await ui.fade(0, 1.1);
  },
  // the face, right here; used when he catches you and for the closest frights
  async maul(c, f, y, sec, o = {}) {
    const { a, w, p, cam } = this, K = this.fig, u = w.z.k.u.uFc, q0 = cam.quaternion.clone(), q1 = new THREE.Quaternion(), m = new THREE.Matrix4(), hd = V(0, 0, 0), sd = V(-f.z, 0, f.x); K.rushF = null; K.on = true; K.hold = 1; K.sky = .06; K.put(c.x + f.x * 1.15, y - .02, c.z + f.z * 1.15, 'grab', c); a.play('scream', { vol: o.vol ?? 1.5 }); a.play('sting', { vol: 1.1, rate: 1.1 }); w.cut = 0; const lit = w.torchOn; if (!o.dark) w.torchOn = true; const fov = cam.fov;
    await this.anim(sec, k => { const t = k * sec, near = 1.15 - .49 * Math.min(1, t / .16) - .13 * k, turn = Math.min(1, t / .11), j = .030 * (1 - k * .4); K.o.position.set(c.x + f.x * near, y - .02, c.z + f.z * near); K.face(c);
      cam.position.set(c.x - f.x * .06 * turn + (Math.random() - .5) * j, c.y - .03 + (Math.random() - .5) * j, c.z - f.z * .06 * turn + (Math.random() - .5) * j); hd.set(c.x + f.x * near + sd.x * .02, y + 1.60, c.z + f.z * near); cam.quaternion.setFromRotationMatrix(m.lookAt(cam.position, hd, V(0, 1, 0))); q1.copy(cam.quaternion); cam.quaternion.slerpQuaternions(q0, q1, turn); cam.rotateZ(Math.sin(t * 31) * .035); cam.fov = fov - 10 * Math.min(1, t / .2); cam.updateProjectionMatrix();
      const dark = Math.random() < (t < .22 ? 0 : .22); w.tflick = dark ? .1 : .8; u.value = dark ? .05 : .20; }, x => x);
    u.value = 0; w.tflick = 1; w.torchOn = lit || !o.dark; cam.fov = fov; cam.updateProjectionMatrix(); if (o.keep) { K.off(); cam.position.copy(c); cam.quaternion.copy(q0); }
  },
  // a handful of salt, thrown at arm's length: he is driven back, once
  saltThrow() {
    const { S, a, w, ui, p } = this, K = this.fig, h = K.hunt; S.salt = 0; ui.items(this.inv()); const c = this.cam.position, q = K.o.position; const yaw = Math.atan2(-(q.x - c.x), -(q.z - c.z)), y0 = p.yaw, d = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0)); K.pose('scream', .08); K.scream(1.3, 1.1); h.delay = 2.6; w.cut = 0; w.torchOn = true; w.tflick = 1; a.play('sting', { vol: .75, rate: 1.15 }); a.play('step_grass1', { vol: 1.6, rate: 1.4 }); p.shake = .7; const u = w.z.k.u.uFc;
    this.anim(.28, k => { p.yaw = y0 + d * k; p.pitch *= 1 - k * .5; u.value = .3; }); this.puff(V(q.x, c.y - .1, q.z), V(q.x - c.x, 0, q.z - c.z).normalize());
    setTimeout(() => { w.cut = .5; a.play('breath', { pos: q.clone(), vol: 1.6, rate: .7 }); setTimeout(() => { u.value = 0; if (!K.hunt) return; K.stare = 0; K.close = false; if (h.mode === 'stairs') { K.s = Math.max(0, K.s - 16); const r = stairAt(K.s); K.o.position.copy(r); } else { const T = o => o.x < -11.45 ? -o.z : o.z > -15.2 ? 13.5 : o.z > -17.4 ? 28 + o.x : 2.35 - o.z, below = this.under(), far = (h.nodes || []).filter(n => below ? T(n) > T(p.pos) + 2 : n.distanceTo(p.pos) > 4).sort((m, n) => m.distanceTo(p.pos) - n.distanceTo(p.pos))[0]; if (far) { K.o.position.x = far.x; K.o.position.z = far.z; } } K.v = 0; K.pose('stand', 0); ui.toast('Tuz bitti.', 2.5); }, 220); }, 620);
  },
  puff(at, dir) {
    const n = 260, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { P.set([at.x - dir.x * .5, at.y - .15, at.z - dir.z * .5], i * 3); const s = .6 + Math.random() * 2.4; v.push(dir.x * s + (Math.random() - .5) * 1.5, .5 + Math.random() * 1.5, dir.z * s + (Math.random() - .5) * 1.5); } g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#8f8f8a', size: .012, transparent: true, opacity: .9, depthWrite: false })); m.frustumCulled = false; this.scene.add(m); let l = 0; this.anim(1.3, k => { const dt = (k - l) * 1.3; l = k; for (let i = 0; i < n; i++) { v[i * 3 + 1] -= 6 * dt; for (let j = 0; j < 3; j++) P[i * 3 + j] += v[i * 3 + j] * dt; } g.attributes.position.needsUpdate = true; m.material.opacity = .9 * (1 - k); }, x => x).then(() => { this.scene.remove(m); g.dispose(); m.material.dispose(); });
  },
  place(x, y, z, yaw) { const p = this.p; p.pos.set(x, y, z); p.smY = p.groundY = y; p.yaw = yaw; p.pitch = 0; p.vel.set(0, 0, 0); this.w.tq.setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ')); },
  async respawn() {
    const S = this.S; this.a.music?.('mus_dread', { fade: 2, vol: .5 }); this.w.torchOn = true;
    if (this.under()) { if (S.valve) { this.place(-8.9, F1, -24.2, Math.PI); this.hunter('cellar', V(-8.9, F1, -26.5), { delay: 2.4, run: Math.max(1.65, 2.3 - .2 * (S.deaths || 1)), tire: 2.4 }); } else this.place(-12.2, F0, .3, 0); }
    else if (S.step >= 14) { this.place(-4.3, 0, 0, -Math.PI / 2); this.stairHunt = 0; } else { this.place(-12.9, 0, .1, .4); if (S.gen) this.hunter('house', V(-5, 0, 2.2), { delay: 7, speed: .58 }); else this.hseen = 0; }
  },
  hunter(where, at, o) { this.fig.start({ at, nodes: where === 'house' ? HOUSE : CELLAR, ground: where === 'house' ? () => 0 : (x, z) => (x > -11.5 && z < -12 && z > -15 ? -3.5 : z > -4.3 ? F0 : F1), caught: () => this.caught(), ...o }); },
  // ---------- the lamp dies ----------
  async fall() {
    const { S, a, w, ui } = this; return this.lockdo(async () => {
      await wait(.9); w.flickForce = .3; a.play('breaker_wrong', { vol: .8 }); await wait(.35); w.flickForce = .9; await wait(.2); w.flickForce = 0; w.rate.main = 5; w.T.main = 0; this.killPower(); a.play('knife_switch', { rate: .6 }); w.torchOn = false; a.music?.(null, { fade: .6 }); this.turnLoop?.stop?.(2.5); await wait(2.3);
      await this.voice('c7', 'RIZA KAPTAN', ['Fener! Işık gitti!', 'Yine mi…']); await wait(1.2); a.play('door_heavy', { pos: V(-5, 1, 3), vol: 1.3, ref: 7, reverb: .9, lowpass: 900 }); await wait(1.3); a.music?.('mus_dread', { fade: 6, vol: .5 });
      for (let i = 0; i < 4; i++) { a.play(`step_wet${1 + i}`, { pos: V(1.2, 1 + i * .4, 0), vol: 1.2, ref: 5, reverb: .95, rate: .82 }); await wait(.75); }
      w.rate.main = .8; w.flickForce = undefined; S.step = 12; this.w.T.oil = 0; this.w.T.fire = .05; this.openFront(true); this.tr1.visible = false; this.tr2.visible = true; this.salt[0].visible = false; this.salt[1].visible = true; this.hatchParts(true); ui.objective('Işık söndü. Makine dairesine in, jeneratörü çalıştır'); this.save('down'); if (!w.torchOn) ui.toast(this.p.touch ? 'El feneri: Fener düğmesi' : 'El feneri: F');
    }, true);
  },
  killPower() { const S = this.S; S.gen = 0; S.br = [0, 0, 0, 0, 0]; S.lamp = 0; this.genLoop?.stop?.(1.5); this.applyPower(); const lv = this.n('lampswitch.lever'); if (lv) this.pose('lampswitch.lever', lv.userData.off, 'x'); },
  openFront(o) { this.pose('door.leaf', o ? 1.75 : 0, 'y'); this.p.doors.ext.off = false; this.frontOpen = o; },
  // ---------- down and up ----------
  async goDown() {
    const { S, a, ui } = this; if (S.step === 10 || this.choice) { this.hatchParts(true); } this.lockdo(async () => {
      a.play('step_wood2', { vol: 1 }); ui.fadeColor('#000'); await ui.fade(1, .7); for (let i = 0; i < 4; i++) { a.play(`step_wood${1 + i % 4}`, { vol: .8, rate: .8 }); await wait(.42); } this.fig.stop(); this.place(-12.2, F0, .45, 0); this.w.T.cel = this.w.L.cel = S.gen ? 1 : 0; this.w.T.candle = this.w.L.candle = S.valve && !this.choice ? 0 : 1; this.water.position.y = -3.52; a.setSpace?.('cellar', 1); await wait(.5); if (S.step === 12) { ui.objective('Kırmızı boruyu izle, yakıt vanasını bul'); this.save('cellar'); } else if (this.choice) ui.objective('Mumların yanındaki yüzüğü al'); await ui.fade(0, 1.4); if (!this.w.torchOn) ui.toast(this.p.touch ? 'El feneri: Fener düğmesi' : 'El feneri: F'); });
  },
  async goUp() {
    const { S, a, ui } = this, chased = S.step === 12 && S.valve; this.fig.stop(); this.lockdo(async () => {
      ui.fadeColor('#000'); ui.fade(1, .35); for (let i = 0; i < 4; i++) { a.play(`step_wood${1 + i % 4}`, { vol: 1, rate: chased ? 1.15 : .85 }); await wait(chased ? .24 : .42); } this.place(-12.2, 0, -.35, chased ? Math.PI : 0); a.setSpace?.('machine', .5); this.hatchParts(true); this.w.T.candle = this.w.L.candle = 1; if (chased) { S.step = 13; ui.objective('Kapağı kapat'); this.lidT = 0; a.play('step_water2', { pos: V(-12.2, -1.5, 1), vol: 1.4 }); } if (this.choice && S.ring) ui.objective('Kapıyı aç, yüzüğü ver'); await ui.fade(0, .5); });
  },
  async closeHatch() {
    const { S, a, ui } = this; S.hatch = 1; this.lockdo(async () => {
      a.play('hatch_open', { pos: HATCH, offset: 1.2, vol: 1.5 }); await this.anim(.7, k => this.hatchParts(true, 1 - k), x => x * x); this.hatchParts(false); this.p.shake = .7; await wait(1.6); const kn = (k) => this.anim(.22, q => { const l = this.n('hatch.lid'); if (l) l.rotation.z = Math.sin(q * Math.PI) * .07 * k; }); a.play('knock3', { pos: HATCH, vol: 2.2, rate: .92, ref: 3 }); for (const [t, k] of [[.02, 1], [.93, 1.1], [.95, 1.4]]) { await wait(t); this.p.shake = .5; kn(k); } await wait(1.4); ui.objective('Jeneratörü çalıştır, şalterleri kaldır: TELSİZ, EV, KULE'); this.save('up'); this.hseen = 0; });
  },
  // ---------- the tape in the cellar ----------
  async tape3() {
    const { S, a, ui, w } = this; S.tape3 = 1; this.lockdo(async () => {
      a.play('tape_click'); a.music?.(null, { fade: 3 }); this.reels3 = 1; await wait(.6); ui.objective(null); await this.voice('y3', 'YUSUF (kaset)', ['Kemal boğulmadı. Yüzdü… Buraya kadar çıktı.', 'Kapıyı çaldı. Üç kere. Açmadım.', 'Sabah eşikte buldum. Donmuştu.', 'Kırk üç yıldır, her on dört Aralık gecesi, o kapı çalıyor.', 'Ben açamadım Deniz… Açamadım.']); this.reels3 = 0; a.play('tape_click'); await wait(1.3); w.T.candle = .25; a.play('swell', { vol: .7 }); await wait(2.2); this.kvoice('k4', 'Üşüyorum.'); await wait(1.6); w.T.candle = 1; a.music?.('mus_dread', { fade: 5, vol: .5 }); ui.objective('Vananın kolunu al'); this.save('cellar'); }, true);
  },
  // ---------- the valve, and what comes with the water ----------
  async chase() {
    const { S, a, ui, w, p } = this; S.valve = 1; await this.lockdo(async () => {
      ui.toast('Mazot akıyor.', 2.5); a.play('water_rise', { vol: .55 }); await wait(1.5); a.play('knock3', { pos: V(-8.9, -2.4, -26.9), vol: 2.4, rate: 1.05, ref: 3 }); await wait(2.7); w.T.candle = 0; w.cut = .7; a.play('breaker_wrong', { vol: .5, rate: 1.4 }); await wait(.75);
      this.fig.show(-8.75, F1 - .05, -27.35, 'scream'); this.fig.acts.scream.time = .45; this.fig.scream(1.6); w.strikeQ = []; w.strike(1.3, 1); a.play('sting', { vol: .9 }); p.shake = .8; const y0 = p.yaw; this.anim(.35, k => { const t = Math.atan2(-(-8.75 - p.pos.x), -(-27.35 - p.pos.z)); let d = Math.atan2(Math.sin(t - y0), Math.cos(t - y0)); p.yaw = y0 + d * k; p.pitch = -.02; }); await wait(1.15); a.play('door_heavy', { pos: V(-8.9, -2.4, -27), rate: .75, vol: 1.6 }); ui.objective('KAÇ! Merdivene koş.'); ui.toast(p.touch ? 'Koşmak için çubuğu sonuna kadar it' : 'Shift: koş', 3.5); a.music?.('mus_tension', { fade: .6, vol: .9 }); this.rise = 1; w.torchOn = true;
    }, true); if (!S.valve || this.dead) return; this.hunter('cellar', V(-8.9, F1, -26.55), { delay: .9, run: 2.42, tire: 2.2 });
  },
  // ---------- per frame ----------
  update4(dt, t) {
    this.hide4(); const S = this.S, p = this.p.pos, w = this.w, a = this.a, K = this.fig, at = this.space; w.setK(at === 'cellar' ? 'cellar' : K.sky > 1 ? 'ext' : at === 'tower' || at === 'lantern' ? 'tower' : at === 'out' ? 'ext' : 'house'); w.z.k.u.uSky.value = K.on || K.hunt ? K.sky : .06; if (this.wt) this.wt.value = t;
    if (this.reels3) for (const k of ['tape3.reel_l', 'tape3.reel_r']) this.n(k)?.rotateY(-dt * 2.4); if (this.rise && this.under()) this.water.position.y = Math.min(-3.18, this.water.position.y + dt * .012);
    if (at === 'cellar') { this.dr = (this.dr ?? 1) - dt; if (this.dr < 0) { this.dr = .5 + Math.random() * 3.5; a.play('drip' + (1 + Math.random() * 3 | 0), { pos: V(p.x + (Math.random() - .5) * 3, -3.4, p.z - 5 + Math.random() * 8), vol: .3 + Math.random() * .5, rate: .8 + Math.random() * .5 }); } }
    if (!this.p.enabled || this.busy || this.ending) return;
    // he does not wait below for ever
    if (S.step === 13 && !S.hatch && !this.under()) { this.lidT = (this.lidT || 0) + dt; if (this.lidT > 9 && !K.hunt) this.hunter('house', V(HATCH.x, 0, HATCH.z + .5), { speed: .95 }); }
    // the engine runs, the house is still dark: he comes in through the front door
    if (S.step === 13 && S.gen && !w.T.elec && !K.hunt && S.hatch) { this.hseen = (this.hseen || 0) + dt; if (this.hseen > 2.5) { a.play('knock3', { pos: DOOR, vol: 1.6, offset: 1.7 }); this.hunter('house', V(-5, 0, 2.3), { speed: .56, delay: 1.5, tire: 3.2 }); } }
    if (S.step === 13 && w.T.elec && K.hunt && !this.burn) { this.burn = 1; const h = K.hunt; K.hunt = null; w.flickForce = 1.5; (async () => { await wait(.25); w.flickForce = .1; await wait(.18); w.flickForce = 1.2; await wait(.16); K.stop(); w.flickForce = undefined; a.play('swell', { offset: 3.2, vol: .7 }); })(); }
    if (S.step === 13 && S.gen && S.br[0] && S.br[1] && S.br[2]) { S.step = 14; this.ui.objective('Kuleye çık, feneri yeniden yak'); this.save('again'); if (K.hunt) K.stop(); this.stairHunt = 0; }
    // last climb
    if (S.step === 14 && at === 'tower' && p.y > 2.8 && !this.stairHunt) { this.stairHunt = 1; w.flickForce = .2; w.rate.tower = 9; (async () => { await wait(.4); w.flickForce = undefined; w.T.tower = 0; if (!w.torchOn) w.torchOn = true; a.play('door_heavy', { pos: V(-3.4, 1, 0), vol: 1.6, ref: 6, reverb: .9 }); await wait(1.2); if (this.S.step === 14 && !this.S.lamp && !this.dead && this.space === 'tower') K.start({ mode: 'stairs', s: Math.max(1, this.p.pos.y / .2 - 13), run: 1.95, tire: 2.4, caught: () => this.caught() }); })(); }
    if (S.step === 14 && at === 'lantern' && K.hunt) { K.hunt.run = 0; K.hunt.speed = Math.min(K.hunt.speed, .5); }
  },
  // ---------- light again ----------
  async relight() {
    const { S, a, ui, w } = this, K = this.fig; if (!(S.gen && S.br[2])) { a.play('knife_switch'); return ui.toast('Akım yok. Önce jeneratör.'); }
    this.lockdo(async () => {
      const lv = this.n('lampswitch.lever'); a.play('knife_switch'); if (lv) this.anim(.22, k => this.pose('lampswitch.lever', lerp(lv.userData.off, 0, k), 'x')); await wait(.35); a.play('lamp_ignite'); S.lamp = 1; w.T.main = 1; w.T.tower = 1; w.torchOn = false; this.p.shake = .6; if (K.hunt) { K.hunt.delay = 99; await wait(.5); a.play('sting', { vol: .35, rate: .7 }); } K.stop(); this.turnLoop = a.loop('lens_turn', { vol: .5 }); a.music?.('mus_reveal', { fade: 3, vol: .55 }); await wait(2); const n = a.play('radio_static', { vol: .3 }); setTimeout(() => n?.stop?.(.3), S.told ? 11000 : 5600); await this.voice('c11', 'RIZA KAPTAN', ['Işık geri geldi! Son kayaya geliyoruz fener.', 'Bizimle kal!']); if (S.told) { await wait(.5); await this.voice('c12', 'RIZA KAPTAN', ['Battık demiştin evlat…', 'Işığı söndürme de, batmayalım.']); }
      this.openFront(false); this.tr2.visible = false; await this.finale();
    });
  },
  async finale() {
    const { S, a, ui, w } = this; this.fig.stop(); a.play('knock3', { pos: V(-5, 1, 3), vol: 2.6, ref: 9, reverb: .8, lowpass: 1500 }); await wait(3.4); this.kvoice('k3', 'Kapıyı aç.'); await wait(3); this.choice = true; S.step = 10; S.br[3] = 1; if (!S.oilback) w.T.oil = 0; this.save('choice'); ui.objective(S.ring ? 'Karar ver. Mercekte ışığı tut, şalterden söndür ya da in ve kapıyı aç' : 'Karar ver. Mercekte ışığı tut, şalterden söndür. Ya da aşağıda, kapıda bekleyene git'); ui.toast('Işık yanarsa Nurhayat kurtulur, Nermin onunla evlenir. Ben hiç doğmam.', 7); this.beat = a.loop('heartbeat', { vol: .4 });
  },
  // ---------- third ending: open the door ----------
  async endC() {
    const { S, a, ui, w, p, cam } = this, K = this.fig; this.choice = false; this.ending = 'C'; p.enabled = false; p.lookLock = true; S.step = 11; ui.objective(null); this.beat?.stop?.(1); a.music?.(null, { fade: 2 }); ui.prompt(null); w.flickForce = undefined;
    const c0 = cam.position.clone(), q0 = cam.quaternion.clone(), to = V(-5.05, 1.6, 1.35), m = new THREE.Matrix4(), q1 = new THREE.Quaternion(), see = V(-5, 1.5, 3.6); q1.setFromRotationMatrix(m.lookAt(to, see, V(0, 1, 0))); await this.anim(1.6, k => { cam.position.lerpVectors(c0, to, k); cam.quaternion.slerpQuaternions(q0, q1, k); }); await wait(.8);
    w.rate.elec = 2; w.T.elec = .55; a.play('key_turn', { vol: .7 }); await wait(1); K.hunt = null; K.sky = .5; K.on = true; K.hold = 1; K.put(-5, 0, 3.62, 'knock', to); a.play('door_heavy', { pos: DOOR, vol: 1 }); a.setSpace?.('house', 2); this.p.doors.ext.off = true; await this.swing('door.leaf', 1.75, 3.2); this.frontOpen = true; await wait(1.8); w.strike(.7, .4); await wait(.3); w.flickForce = .15; await wait(.3); K.pose('stand', .8); w.flickForce = undefined; await wait(1.6);
    this.kvoice('k4', 'Üşüyorum.', V(-5, 1.6, 3.5), { rate: 1.05 }); a.music?.('mus_end_a', { fade: 6, vol: .55 }); await wait(3.6); if (await ui.choice(['Yüzüğü uzat.', '“İçeri gel Kemal.”'])) { this.say('SEN', 'İçeri gel Kemal. Kırk üç yıldır açık olmalıydı bu kapı.', 4.5); await wait(4.6); this.say('', 'Kıpırdamıyor. Elindeki kutuya bakıyor.', 3.5); await wait(3.6); } a.play('key_pick', { vol: .6 }); S.ring = 0; ui.items([]); this.say('SEN', 'Bu senin. Dedem saklamış. Kapıyı açmadı, ben açıyorum.', 5); await wait(5); this.kvoice('k5', 'Nermin… bekledi mi?', V(-5, 1.6, 3.5), { rate: 1.05 }); await wait(4);
    const c = await ui.choice(['“Bekledi. Ömrü boyunca denize baktı.”', '“Beklemedi. Ama adını hiç unutmadı.”']); await wait(.6); this.say('SEN', c ? 'Beklemedi. Ama adını hiç unutmadı. Şimdi ben de biliyorum: Kemal Aras.' : 'Bekledi. Ömrü boyunca denize baktı. Adını biliyorum: Kemal Aras.', 5.5); await wait(5.8);
    w.flickForce = .1; await wait(.22); K.pose('salute', .9); w.flickForce = undefined; this.storm = this.storm ?? 1; this.stormT = .25; await wait(3); a.play('fade_whoosh', { vol: .5 }); const e = this.e4 = V(-5, 0, 3.62); // the beam passes and the step is empty
    w.strike(1.2, .1); await wait(.12); K.off(); await wait(2.4); this.say('', 'Eşikte yalnızca su kaldı. Bir de şapka.', 4); await wait(4.4); await this.voice('c8', 'RIZA KAPTAN', ['Biz biliyorduk evlat. Kırk üç yıldır aynı gece.', 'Biri söylesin istedik, o kadar.']); await wait(1); a.play('ship_horn_far', { vol: .8 }); await wait(2.5); ui.fadeColor('#fff6e8'); await ui.fade(1, 4); this.dawn(); await wait(1);
    this.leaveNow(V(-5, 0, 1)); const A = V(-7.4, 1.65, 1.5), B = V(-5.6, 1.6, 1.2), L = V(-5, 1.35, 6); this.cut(A, V(-5, 1.2, 3.4), 56); await ui.fade(0, 4); await this.anim(10, k => { cam.position.lerpVectors(A, B, k); cam.lookAt(V(-5, 1.2, 3.4).lerp(L, k)); }); await wait(1.5); ui.document('assets/img/cel_names.webp', 'Liste artık tamam.\n\nYirmi üçüncü isim, kırk üç yıl sonra mezar taşına yazıldı.\nNermin’in yanına.'); await new Promise(r => { const f = ui.docClose; ui.docClose = () => { f(); r(); }; setTimeout(() => ui.docClose?.(), 13000); });
    ui.fadeColor('#000'); await ui.fade(1, 3); await ui.titleCard('Nurhayat o gece battı.', 'Bunu kimse değiştiremez.\nAma artık herkes nasıl battığını biliyor.', 7); await ui.titleCard('15 Aralık 2026', 'Kırlangıç Burnu’nda o geceden beri\nkapı bir daha çalmadı.', 7); this.credits('C');
  },
};
