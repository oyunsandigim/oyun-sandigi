// Story, puzzles, interactions.
import * as THREE from 'three';
import { TH, PHS, H0 } from './player.js';
import { Kemal } from './kemal.js';
import { Act4 } from './act4.js';
import { Scares } from './scares.js';
import { Goals } from './goals.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), wait = s => new Promise(r => setTimeout(r, s * 1000)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2, AX = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) }, Q1 = new THREE.Quaternion();
export class Game {
  constructor(o) {
    Object.assign(this, o); // w (world), p (player), ui, a (audio), ext, post, cam, scene
    this.S = { step: 0, key: 0, matches: 0, can: 0, bulb: 0, cassette: 0, fuel: 0, gen: 0, br: [1, 1, 0, 1, 0], radio: 0, code: [0, 0, 0, 0], tower: 0, fit: 0, crank: 0, lamp: 0, oil: 0, tape1: 0 };
    this.its = []; this.anims = new Set(); this.station = null; this.hold = 0; this.busy = false; this.beamYaw = -1.2; this.beamVel = 0; this.sunk = false; this.exposure = 1.9; this.ex = 1.9; this.t = 0; this.speed = { x: 0 }; this.tuned = 0; this.freq = 1860; this.lp = {};
    this.fig = new Kemal(this); this.sc = new Scares(this); this.boxes(); this.boxes4(); this.interact(); this.interact4(); this.input();
  }
  // ---- helpers ----
  n(name) { return this.w.node(name); }
  // absolute pose of a moving part: placement yaw first, then the part's own axis
  pose(name, ang, axis) { const o = this.n(name); if (!o) return; const u = o.userData; (u.a = ang); o.quaternion.setFromAxisAngle(AX.y, (u.ry || 0) * Math.PI / 180).multiply(Q1.setFromAxisAngle(AX[axis || u.axis || 'y'] || AX.y, ang)); return o; }
  prep() { for (const k of ['lens.bulb', 'lens.bulb_glass', 'lens.filament']) { const o = this.n(k); if (o) o.visible = !!this.S.fit; } const c = this.n('lens.carriage'), d = this.n('lens.door'); if (c && d && d.parent !== c) { c.updateMatrixWorld(true); c.attach(d); } this.hide('cassette'); }
  wp(name, fb) { const o = this.n(name); if (!o) return fb; const b = new THREE.Box3().setFromObject(o); return b.isEmpty() ? fb : b.getCenter(V(0, 0, 0)); }
  anim(sec, f, ease = x => x * x * (3 - 2 * x)) { return new Promise(res => { const a = { t: 0, sec, f: k => f(ease(k)), res }; this.anims.add(a); }); }
  say(who, txt, sec) { this.ui.subtitle(who, txt, sec); }
  async voice(name, who, parts) { // parts: [[text, weight]...]
    const v = this.a.voice(name, { pos: null }); const d = v?.duration || 4; const tot = parts.reduce((s, p) => s + p.length, 0); for (const p of parts) { const s = d * p.length / tot; this.say(who, p, s + .5); await wait(s); } }
  save(tag) { try { localStorage.setItem('sonfener1', JSON.stringify({ S: this.S, tag })); } catch {} }
  boxes() {
    const B = this.p.boxes, b = (x0, x1, z0, z1, y0 = -1, y1 = 5, id) => { const o = { x0, x1, z0, z1, y0, y1 }; B.push(o); if (id) this.p.doors[id] = o; };
    b(-14.6, -2.9, -3.15, -2.75); b(-14.6, -5.5, 2.75, 3.12); b(-4.5, -2.9, 2.75, 3.12); b(-14.6, -14.2, -3, 3); b(-10.45, -10.2, -2.8, .76); b(-10.45, -10.2, 1.64, 2.8); b(-3.6, -3.2, -2.8, -.46); b(-3.6, -3.2, .46, 2.8); b(-3.3, -2.0, -1.4, -.5); b(-3.3, -2.0, .5, 1.4);
    b(-5.5, -4.5, 2.85, 3.05, -1, 3, 'ext'); b(-3.6, -3.3, -.48, .48, -1, 3, 'tower');
    // furniture
    b(-7.88, -6.52, -.38, .48); b(-6.15, -4.7, -2.75, -2.06); b(-10.1, -9.25, -2.0, -1.2); b(-10.1, -9.45, -.95, -.15); b(-8.5, -6.5, 1.78, 2.75); b(-4.1, -3.6, -2.3, -1.2); b(-7.6, -7.1, .55, 1.05); b(-9.25, -8.85, -2.65, -2.25);
    b(-13.45, -11.6, -2.0, -1.1); b(-13.3, -11.5, 2.0, 2.75); b(-14.1, -13.4, -2.65, -1.95); b(-11.1, -10.6, 2.1, 2.6); b(-11.3, -10.6, -2.5, -1.9); b(-14, -13.2, 1.85, 2.6); b(-4.35, -3.95, 3.35, 3.75, -1, 1); b(-.36, .24, -1.36, -.66, 12, 16);
  }
  on(o) { o.r = o.r || 1.75; this.its.push(o); return o; }
  // ---- interactables ----
  interact() {
    const S = this.S, ui = this.ui, a = this.a, on = o => this.on(o); const T = .8;
    on({ id: 'door', pos: V(-5, 1.05, 3.0), label: () => S.key ? 'Kapıyı aç' : 'Kapıyı dene', when: () => S.step < 2, use: async () => {
      if (!S.key) { S.tried = 1; a.play('door_locked'); ui.toast('Kilitli. Dedem anahtarı hep fırtına fenerinin dibine saklardı.'); return; }
      this.lockdo(async () => { a.play('key_turn'); await wait(.9); a.play('door_heavy', { pos: V(-5, 1, 3) }); this.p.doors.ext.off = true; a.setSpace?.('house', 2); await this.swing('door.leaf', 1.75, 1.8); this.frontOpen = true; S.step = 2; ui.items(this.inv()); ui.objective('Bir ışık bul'); this.save('house'); await wait(1); if (!this.w.torchOn) ui.toast(this.p.touch ? 'El feneri: Fener düğmesi' : 'El feneri: F'); }); } });
    on({ id: 'doorin', pos: V(-5, 1.05, 2.7), label: () => this.frontOpen ? 'Kapıyı kapat' : 'Kapıyı aç', when: () => S.step >= 2 && (S.sc.closed || S.sc.shut) && !this.choice && !this.ending && this.p.pos.y < 2, use: () => this.sc.frontDoor() });
    on({ id: 'key', r: 2.4, pos: () => this.wp('key_s0', V(-4.12, 0, 3.62)), label: 'Anahtarı al', when: () => !S.key, use: () => { S.key = 1; a.play('key_pick'); this.hide('key'); ui.items(this.inv()); ui.toast('Paslı bir anahtar. Üstünde “FENER” yazıyor.'); ui.objective('Fener evine gir'); } });
    on({ id: 'letter', pos: V(-7.3, T, .28), label: 'Mektubu oku', when: () => S.step >= 2, use: () => { a.play('paper'); S.letter = 1; ui.document('assets/img/hero_letter.webp', 'Deniz,\nBu anahtar artık senin. 14 Aralık gecesi fenerde ol. Saat ikiyi on yedi geçeyi unutma.\nIşığı yak.\n— Deden Yusuf'); } });
    on({ id: 'news', pos: V(-6.78, T, -.16), label: 'Gazeteye bak', when: () => S.step >= 2, use: () => { a.play('paper'); S.news = 1; ui.document('assets/img/hero_news.webp', '16 Aralık 1983\n\nNURHAYAT FACİASI: 23 KAYIP\nFener bekçisi: “Uyuyakalmışım.”\n\nFener bekçisi: Yusuf Karaca. Dedem.'); } });
    on({ id: 'matches', pos: V(-7.62, T, .12), label: 'Kibriti al', when: () => S.step >= 2 && !S.matches, use: () => { S.matches = 1; a.play('key_pick', { rate: 1.5 }); this.hide('matchbox'); ui.items(this.inv()); } });
    on({ id: 'oil', pos: V(-7.45, 1.0, -.12), label: () => S.matches ? 'Gaz lambasını yak' : 'Gaz lambası (kibrit lazım)', when: () => S.step >= 2 && !S.oil, use: () => { if (!S.matches) return ui.toast('Kibrit buralarda olmalı.'); this.lockdo(async () => { a.play('match_strike'); await wait(1.1); a.play('lamp_light'); S.oil = 1; ui.items(this.inv()); this.w.T.oil = 1; this.w.T.fire = .45; a.music?.('mus_explore', { fade: 6, vol: .5 }); await wait(1.4); ui.objective('Teybi dinle'); this.save('lamp'); this.probeHouse(); }); } });
    on({ id: 'tape', pos: V(-6.95, T, .12), label: 'Teybi çalıştır', when: () => S.oil && !S.tape1, use: () => { S.tape1 = 1; this.lockdo(async () => { a.play('tape_click', { pos: V(-6.95, .8, .12) }); this.press('tape.key_play'); this.reels = 1; await wait(.5); await this.voice('y1', 'YUSUF (kaset)', ['Deniz… Bunu dinliyorsan ben gitmişim demektir.', 'Bu gece feneri yak. Telsizi aç.', 'Gerisini… o anlatacak.']); this.reels = 0; a.play('tape_click'); await wait(.8); this.w.strike(1, .9); await wait(.7); const st = a.play('radio_static', { vol: .5, pos: V(-5.7, 1, -2.4) }); this.pilot = 1; ui.toast('Telsiz… Bir an yandı. Oysa elektrik yok.', 4.5); await wait(2.2); this.pilot = 0; st?.stop?.(.2); ui.objective('Makine dairesindeki jeneratörü çalıştır'); this.save('tape1'); }, true); } });
    on({ id: 'log', pos: V(-5.12, T + .05, -2.28), label: 'Seyir defterini oku', when: () => S.step >= 2 && !this.ending, use: () => { a.play('paper'); S.log = 1; ui.document('assets/img/hero_log_page.webp', 'Son satır yarım kalmış:\n\n“14 Aralık 1983. Rüzgâr KB 9. Nurhayat 01.40’ta telsizde. Saat 02.17 —”\n\nSonraki sayfa yırtılmış.'); } });
    on({ id: 'photo', pos: () => this.wp('photo_s0', V(-3.86, 1.06, -1.55)), label: 'Fotoğrafa bak', when: () => S.step >= 2 && !this.ending, use: () => { a.play('paper', { vol: .4 }); ui.document('assets/img/hero_photo_a.webp', 'Dedem Yusuf, anneannem Nermin, annem.\n\nArkasında dedemin el yazısı: “Hak etmediğim her şey.”'); } });
    on({ id: 'clock', pos: V(-3.68, 1.72, 1.35), label: 'Saate bak', when: () => S.step >= 2 && this.p.pos.y > -1, r: 2.2, use: () => ui.toast('Durmuş. İkiyi on yedi geçe.') });
    on({ id: 'cal', pos: V(-7.93, 1.6, -2.7), label: 'Takvime bak', when: () => S.step >= 2, use: () => ui.toast('Aralık 1983. Günler on dördüne kadar çizilmiş, sonrası boş.') });
    on({ id: 'chart', pos: V(-10.15, 1.62, -.35), label: 'Haritaya bak', when: () => S.step >= 2, use: () => { a.play('paper'); ui.document('assets/img/furn_chart.webp', 'Kırlangıç Burnu ve önündeki kayalıklar. Kurşun kalemle çizilmiş rota, son kayanın önünde bitiyor.'); } });
    // machine room
    const gen = V(-12.55, .9, -1.4);
    on({ id: 'card', pos: () => this.wp('card', V(-14.05, 1.0, .95)), label: 'Çalıştırma talimatı', when: () => S.step >= 2, use: () => { a.play('paper'); ui.document('assets/img/mach_card.webp', '1. Yakıtı doldur\n2. Şalterleri indir\n3. Kolu çevir\n4. Voltmetre 220’ye gelince sırayla kaldır: TELSİZ – EV – KULE\n\nFENER’i en son, yukarıdan ver.\nSİREN bozuk, DOKUNMA!'); } });
    on({ id: 'can', r: 2.4, pos: V(-10.85, .3, 2.35), label: 'Mazot bidonunu al', when: () => S.step >= 2 && !S.can && !S.fuel, use: () => { S.can = 1; a.play('bulb_fit', { rate: .6 }); this.hide('jerrycan'); ui.items(this.inv()); } });
    on({ id: 'bulbc', r: 2.4, pos: V(-10.95, .3, -2.2), label: 'Yedek ampulü al', when: () => S.step >= 2 && !S.bulb, use: () => { S.bulb = 1; a.play('bulb_fit', { vol: .6 }); this.hide('sparebulb'); ui.items(this.inv()); ui.toast('1000 vatlık fener ampulü. Yukarıda lazım olabilir.'); if (S.step >= 6) ui.objective('Kuleye çık, feneri yak'); } });
    on({ id: 'fuel', pos: () => this.wp('generator.cap', V(-12.2, 1.2, -1.5)), label: () => S.can ? 'Yakıt doldur (basılı tut)' : 'Yakıt deposu boş', hold: 3.2, when: () => S.step >= 2 && !S.fuel, can: () => S.can, holdStart: () => this.pour = a.play('pour_fuel', { pos: gen }), holdEnd: () => this.pour?.stop?.(.2), use: () => { if (!S.can) return ui.toast('Mazot bidonu bulmalıyım.'); S.fuel = 1; S.can = 0; ui.items(this.inv()); ui.toast('Depo doldu.'); } });
    on({ id: 'crankg', pos: () => this.wp('generator.lever', V(-13.3, .8, -1.3)), label: 'Kolu çevir (basılı tut)', hold: 2.6, when: () => S.step >= 2 && !S.gen && this.p.pos.y > -1, spin: 'generator.lever', use: () => this.startGen() });
    on({ id: 'panel', pos: V(-14.1, 1.5, .35), label: 'Şalter panosu', when: () => S.step >= 2, use: () => this.panel() });
    // radio
    on({ id: 'radio', pos: V(-5.72, .92, -2.3), label: () => S.br[1] && S.gen ? 'Telsizi ayarla' : 'Telsizde elektrik yok', when: () => S.step >= 2 && !S.radio, use: () => { if (!(S.br[1] && S.gen)) { a.play('dial_tick'); return; } this.radioStation(); } });
    // tower
    on({ id: 'lock', pos: () => this.wp('padlock_s0', V(-3.62, 1.02, .3)), label: 'Şifreli kilit', when: () => S.step >= 2 && !S.tower, use: () => this.lockStation() });
    on({ id: 'bulbfit', pos: V(0, TH + 1.75, 0), r: 2.0, label: () => S.bulb ? 'Yeni ampulü tak' : 'Ampul patlamış', when: () => S.tower && !S.fit && this.p.pos.y > 12, use: () => { if (!S.bulb) { ui.toast('Yedek ampul makine dairesindeki sandıkta olmalı.'); ui.objective('Makine dairesinden yedek ampulü al'); return; } this.lockdo(async () => { a.play('bulb_fit'); await wait(1); S.fit = 1; S.bulb = 0; this.prep(); ui.items(this.inv()); ui.objective('Saat mekanizmasını kur, sonra lambayı yak'); }); } });
    on({ id: 'crank', pos: () => this.wp('clockwork.crank', V(-.15, TH + 1, -1)), label: 'Mekanizmayı kur (basılı tut)', hold: 4, when: () => S.fit && !S.crank, spin: 'clockwork.crank', holdStart: () => this.cr = a.play('crank'), holdEnd: () => this.cr?.stop?.(.1), use: () => { S.crank = 1; this.turnLoop = a.loop('lens_turn', { vol: .5 }); ui.toast('Mercek dönmeye başladı.'); } });
    on({ id: 'switch', pos: () => this.wp('lampswitch.lever', V(-.75, TH + 1.1, -.75)), label: () => this.choice ? 'IŞIĞI SÖNDÜR' : 'Feneri yak', when: () => (S.crank && !S.lamp && !this.ending) || this.choice, use: () => this.choice ? this.endB() : S.step >= 12 ? this.relight() : this.ignite() });
    on({ id: 'aim', pos: V(.55, TH + 1.3, -.85), label: () => this.choice ? 'IŞIĞI TUT' : 'Işığı yönlendir', r: 1.9, when: () => S.lamp && !this.guiding && (this.choice || S.step === 8), use: () => this.choice ? this.endA() : this.guide(0) });
    on({ id: 'cass', r: 2.4, pos: () => this.wp('cassette_s0', V(-.35, TH + .2, -1.1)), label: 'Kaseti teybe tak', when: () => S.step === 9, use: () => this.tape2() });
  }
  inv() { const S = this.S; return [S.key && S.step < 2 && 'Anahtar', S.matches && !S.oil && 'Kibrit', S.can && 'Mazot bidonu', S.bulb && 'Fener ampulü', S.wheel === 1 && 'Vana kolu', S.ring && 'Kemal’in yüzüğü', S.salt && 'Bir avuç tuz'].filter(Boolean); }
  hide(prop) { for (const k in this.w.nodes) if (k.startsWith(prop + '_s') || k.startsWith(prop + '.')) this.w.nodes[k].visible = false; }
  async lockdo(f, free) { if (this.busy) return; this.busy = true; if (!free) this.p.enabled = false; try { await f(); } catch (e) { console.error(e); } this.busy = false; if (!this.station && !this.ending) this.p.enabled = true; }
  async swing(name, ang, sec) { if (!this.n(name)) return; await this.anim(sec, k => this.pose(name, ang * k, 'y'), x => 1 - Math.pow(1 - x, 2.4)); }
  press(n) { const o = this.n(n); if (o) { const y = o.position.y; this.anim(.15, k => o.position.y = y - .004 * k); } }
  probeHouse() { setTimeout(() => this.w.probe('house', -6.9, 1.5, .9, []), 900); }
  // ---- stations: camera flies to a fixed close-up ----
  enter(st) {
    this.station = st; this.p.enabled = false; this.p.lookLock = true; this.ui.station(st.hint); document.querySelector('#back').classList.add('on'); this.ui.prompt(null); st.from = { p: this.cam.position.clone(), q: this.cam.quaternion.clone(), f: this.cam.fov }; st.k = 0; const m = new THREE.Matrix4().lookAt(st.pos, st.target, V(0, 1, 0)); st.q = new THREE.Quaternion().setFromRotationMatrix(m); this.p.onDrag = (dx, dy) => { st.drag?.(dx, dy); return true; };
  }
  async leave() { const st = this.station; if (!st || st.lock) return; this.station = null; this.ui.station(null); st.exit?.(); this.p.onDrag = null; const a = this.cam.position.clone(), q = this.cam.quaternion.clone(), f0 = this.cam.fov; const tp = V(this.p.pos.x, this.p.smY + this.p.eye, this.p.pos.z), tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.p.pitch, this.p.yaw, 0, 'YXZ')); await this.anim(.55, k => { this.cam.position.lerpVectors(a, tp, k); this.cam.quaternion.slerpQuaternions(q, tq, k); this.setFov(lerp(f0, this.fov, k)); }); this.p.lookLock = false; this.p.enabled = true; }
  setFov(f) { this.cam.fov = f; this.cam.updateProjectionMatrix(); }
  // --- breaker panel
  panel() {
    const S = this.S, names = ['EV', 'TELSİZ', 'KULE', 'FENER', 'SİREN']; this.sel = this.sel ?? 1; const ps = names.map((_, i) => this.wp('breaker.s' + i, V(-14.05, 1.5, .1 + i * .12)));
    const c = ps.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(.2);
    this.enter({ pos: V(c.x + .78, c.y + .06, c.z), target: V(c.x, c.y + .02, c.z), fov: 50, hint: 'Şalter seç: A / D veya kaydır.  Kaldır / indir: E veya dokun', ps, names, acc: 0,
      drag: (dx) => { const st = this.station; st.acc += dx; if (Math.abs(st.acc) > 45) { this.sel = clamp(this.sel + Math.sign(st.acc), 0, 4); st.acc = 0; this.a.play('dial_tick', { vol: .4 }); } },
      key: k => { if (k === 'KeyA' || k === 'ArrowLeft') this.sel = Math.max(0, this.sel - 1); if (k === 'KeyD' || k === 'ArrowRight') this.sel = Math.min(4, this.sel + 1); },
      mark: () => [ps[this.sel], names[this.sel] + (S.br[this.sel] ? '  (açık)' : '  (kapalı)')], use: () => this.flip(this.sel) });
  }
  flip(i) {
    const S = this.S, a = this.a, ui = this.ui; const up = !S.br[i];
    if (up && S.gen) {
      if (i === 4) { a.play('breaker_wrong'); this.w.flickForce = .1; this.spark = 1; this.stall('SİREN kısa devre yaptı. Motor durdu, şalterler attı.'); return; }
      if (i === 3) { a.play('breaker_wrong', { vol: .5 }); ui.toast('FENER hattı yukarıdan verilir.'); return; }
      const order = [1, 0, 2], ex = order.find(j => !S.br[j]); if (i !== ex) { a.play('breaker_wrong'); this.stall('Sıra yanlış. Motor boğuldu.'); return; }
    }
    S.br[i] = up ? 1 : 0; a.play('breaker_on', { rate: up ? 1 : .85 }); this.applyPower();
    if (S.gen && S.br[0] && S.br[1] && S.br[2] && S.step < 4) { S.step = 4; ui.objective('Telsizi ayarla: 2182 kHz, tehlike frekansı'); this.save('power'); this.probeHouse(); setTimeout(() => this.w.probe('tower', 1.3, 2.4, .8), 1500); }
    else if (S.gen && i === 1 && up) ui.toast('Telsiz ısınıyor…');
  }
  stall(msg) { const S = this.S; S.gen = 0; S.br = [0, 0, 0, 0, 0]; this.genLoop?.stop?.(.5); this.applyPower(); this.ui.toast(msg, 4); setTimeout(() => this.w.flickForce = undefined, 600); }
  applyPower() { const S = this.S, g = S.gen; this.w.T.elec = g && S.br[0] ? 1 : 0; this.w.T.tower = g && S.br[2] ? 1 : 0; this.pilot = g && S.br[1] ? 1 : 0; }
  startGen() {
    const S = this.S, a = this.a, ui = this.ui, pos = V(-12.55, .9, -1.4);
    if (!S.fuel) { a.play('gen_fail', { pos }); return ui.toast('Dönüyor ama ateşlemiyor. Depo boş.'); }
    if (S.step === 12 && !S.valve) { a.play('gen_fail', { pos }); ui.toast('Dönüyor ama yakıt gelmiyor. Kırmızı boru döşemenin altına iniyor.', 4.5); S.dry = 1; ui.objective('Açık kapaktan aşağı in, yakıt vanasını aç'); return; }
    if (S.br.some(x => x)) { a.play('gen_fail', { pos }); return ui.toast('Yük altında çalışmıyor. Önce bütün şalterler inmeli.'); }
    this.lockdo(async () => { a.play('gen_start', { pos }); await wait(3.9); S.gen = 1; this.genLoop = a.loop('generator_loop', { pos, vol: .7 }); this.p.shake = .5; await wait(.6); ui.objective('Şalterleri talimattaki sırayla kaldır'); if (S.step < 3) S.step = 3; this.hseen = 0; });
  }
  // --- radio
  radioStation() {
    const a = this.a, S = this.S; const d = this.wp('radio.dial', V(-5.72, .93, -2.3)); const st0 = this.noise = a.loop('radio_static', { vol: .55 }); this.lockT = 0;
    this.enter({ pos: V(d.x + .02, d.y + .03, d.z + .47), target: V(d.x + .01, d.y - .045, d.z), fov: 48, hint: 'Frekansı çevir: fare / kaydır veya A – D', drag: dx => { this.freq = clamp(this.freq + dx * .55, 1600, 4000); this.sc.onFreq(this.freq); if (Math.abs(this.freq - (this.lf || 0)) > 14) { this.lf = this.freq; a.play('dial_tick', { vol: .25, rate: .9 + Math.random() * .2 }); } },
      tick: dt => { const k = this.p.keys; const v = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); if (v) { this.freq = clamp(this.freq + v * dt * 130, 1600, 4000); this.sc.onFreq(this.freq); } const e = Math.abs(this.freq - 2182), q = clamp(1 - e / 90, 0, 1); this.tuned = q; st0?.setVolume?.(.55 - .38 * q, .08); this.ui.station(`${Math.round(this.freq)} kHz`); if (e < 9 && !S.radio) { this.lockT += dt; if (this.lockT > .8) { S.radio = 1; this.radioTalk(); } } else this.lockT = 0; }, exit: () => { if (!S.radio) st0?.stop?.(.4); } });
  }
  async radioTalk() {
    const ui = this.ui, S = this.S, a = this.a, st = this.station; st.lock = true; this.freq = 2182; st.tick = () => {}; ui.station(null); a.play('ui_soft'); a.music?.('mus_tension', { fade: 5, vol: .28 });
    await wait(.7); await this.voice('c1', 'TELSİZ', ['Mayday, mayday! Burası Nurhayat!', 'Kırlangıç Feneri, beni duyan var mı?']); await wait(.6);
    const c0 = await ui.choice(['Burası Kırlangıç Feneri. Sizi duyuyorum.', 'Nurhayat mı? Bu bir şakaysa hiç komik değil.']); a.play('tape_click', { vol: .5 }); await wait(.8);
    if (c0) await this.voice('c9', 'RIZA KAPTAN', ['Şaka mı? Su alıyoruz evlat!', 'Işığını göremiyorum!']); else await this.voice('c2', 'RIZA KAPTAN', ['Fener, ışığını göremiyorum!', 'Yirmi üç canız burada!']); await wait(.5);
    const c = await ui.choice(['Kaptan… Orada hangi yıldasınız?', 'Nurhayat kırk üç yıl önce battı.']); a.play('tape_click', { vol: .5 }); await wait(1.1);
    S.told = c; if (c) await this.voice('c10', 'RIZA KAPTAN', ['Battı mı? Biz daha buradayız evlat!', 'Sene bin dokuz yüz seksen üç… Sen kimsin?']); else await this.voice('c3', 'RIZA KAPTAN', ['Hangi yıl mı?', 'Bin dokuz yüz seksen üç evlat… Sen kimsin?']); await wait(.5); this.w.strike(1.1, 1); this.w.flickForce = .25; await wait(.5); this.w.flickForce = undefined; this.noise?.setVolume?.(.08, 1);
    st.lock = false; await this.leave(); this.p.enabled = false; await wait(1.1); this.fig.show(-5.42, .06, -3.62); this.w.strike(1.25, 1); await wait(1.3); this.p.enabled = true; this.noise?.stop?.(2); a.music?.('mus_explore', { fade: 6, vol: .5 }); S.step = 5; ui.objective('Feneri yak. Kule kapısı dört haneli bir kilitle kapalı'); if (!S.log) setTimeout(() => ui.toast('Seyir defterinde o geceye dair bir şey olmalı.', 5), 6000); this.save('radio');
  }
  // --- padlock
  lockStation() {
    const S = this.S, a = this.a; let sel = 0; const ps = [0, 1, 2, 3].map(i => this.wp('padlock.w' + i, V(-3.66, 1, .3 - i * .015))); const c = ps.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(.25); const turn = (i, d) => { S.code[i] = (S.code[i] + d + 10) % 10; a.play('wheel_tick'); };
    this.enter({ pos: V(c.x - .27, c.y + .05, c.z), target: V(c.x, c.y + .004, c.z), fov: 40, hint: 'Çark seç: A / D veya yana kaydır.  Çevir: W / S, dikey kaydır veya dokun', ax: 0, ay: 0,
      drag: (dx, dy) => { const s = this.station; if (Math.abs(dx) > Math.abs(dy)) s.ax += dx; else s.ay += dy; if (Math.abs(s.ax) > 48) { sel = clamp(sel + Math.sign(s.ax), 0, 3); s.ax = s.ay = 0; } if (Math.abs(s.ay) > 26) { turn(sel, s.ay > 0 ? 1 : -1); s.ay = 0; s.ax = 0; check(); } },
      key: k => { if (k === 'KeyA' || k === 'ArrowLeft') sel = Math.max(0, sel - 1); if (k === 'KeyD' || k === 'ArrowRight') sel = Math.min(3, sel + 1); if (k === 'KeyW' || k === 'ArrowUp') turn(sel, 1); if (k === 'KeyS' || k === 'ArrowDown') turn(sel, -1); check(); },
      mark: () => [ps[sel], S.code.join(' ')], use: () => { turn(sel, 1); check(); } });
    const check = () => { if (S.code.join('') === '0217' && !S.tower) { S.tower = 1; const st = this.station; st.lock = true; this.lockdo(async () => { await wait(.4); a.play('lock_open'); const sh = this.n('padlock.shackle'); if (sh) await this.anim(.25, k => sh.position.y += .0016 * k); await wait(.6); st.lock = false; await this.leave(); this.hide('padlock'); a.play('door_heavy', { pos: V(-3.4, 1, 0) }); this.p.doors.tower.off = true; await this.swing('doort.leaf', 1.62, 2.2); S.step = Math.max(S.step, 6); this.ui.objective(S.bulb ? 'Kuleye çık, feneri yak' : 'Kuleye çık. Yukarıda yedek ampul gerekebilir: makine dairesindeki sandık'); this.save('tower'); }); } };
  }
  // --- lamp
  ignite() {
    const S = this.S, a = this.a, ui = this.ui;
    this.lockdo(async () => {
      if (!S.fit) return; const lv = this.n('lampswitch.lever'); a.play('knife_switch'); if (lv) this.anim(.22, k => this.pose('lampswitch.lever', lerp(lv.userData.off, 0, k), 'x'));
      this.w.flickForce = .15; await wait(.35); a.play('lamp_ignite'); S.lamp = 1; this.w.T.main = 1; this.w.torchOn = false; this.p.shake = .5; await wait(1.2); this.w.flickForce = undefined; a.music?.('mus_tension', { fade: 4, vol: .55 }); this.w.probe('tower', 1.15, 14.35, 1.0);
      await wait(1.6); await this.voice('c4', 'RIZA KAPTAN', ['Işığı gördüm! Allah razı olsun fener!', 'Geçir bizi buradan!']); S.step = 8; ui.objective('Mercekten ışığı yönlendir, kayalıkları göster'); this.save('lit');
    });
  }
  // --- guiding the ship. Reefs come from the exterior module.
  startShip() { const R = this.reefs; this.path = new THREE.CatmullRomCurve3([V(430, 0, -420), V(R[0].x + 38, 0, R[0].z - 60), V((R[0].x + R[1].x) / 2, 0, Math.min(R[0].z, R[1].z) - 45), V(R[1].x - 5, 0, R[1].z - 62), V((R[1].x + R[2].x) / 2, 0, Math.min(R[1].z, R[2].z) - 52), V(R[2].x - 25, 0, R[2].z - 66), V(-520, 0, -210)]); this.shipS = this.shipS ?? .03; if (this.ship) this.ship.visible = true; }
  reefS(i) { let b = 0, bd = 1e9; for (let s = 0; s <= 1; s += .004) { const p = this.path.getPointAt(s), d = Math.hypot(p.x - this.reefs[i].x, p.z - this.reefs[i].z); if (d < bd) { bd = d; b = s; } } return b; }
  guide(from) {
    const ui = this.ui, a = this.a, S = this.S; this.startShip(); this.guiding = true; this.gi = from; this.seen = [0, 0, 0]; if (from) this.seen = [1, 1, 0]; this.rs = [0, 1, 2].map(i => this.reefS(i)); this.shipV = .0; this.miss = 0; const last = from === 2;
    if (!from) { this.shipS = this.rs[0] - .21; } else this.shipS = Math.max(this.shipS, this.rs[2] - .17); this.shipV = 1; this.pitchV = -.02; this.glow = 0;
    this.saySeq = !from ? [[1, 'Işığı kayalıklara tut fener! Nerede olduklarını göreyim!'], [9, 'Rota iki-altmış. Yavaş yol. Gözüm ışığında.']] : [[1, 'Son kaya! Kurt Dişi! Orada olduğunu biliyorum, göremiyorum!']];
    this.enter({ pos: V(0, 14.5, -2.8), target: V(0, 14, -40), fov: 46, free: true, hint: 'Işığı çevir: fare / kaydır veya A – D.  Karanlıktaki kayaları bul, ışığı üstünde tut', drag: (dx, dy) => { this.beamVel += dx * .00062; this.pitchV = clamp(this.pitchV - dy * .0007, -.16, .1); }, tick: dt => this.guideTick(dt) }); this.station.lock = true; document.querySelector('#back').classList.remove('on'); document.querySelector('#bars').classList.add('on');
  }
  guideTick(dt) {
    const k = this.p.keys, st = this.station; const v = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); this.beamVel += v * dt * .55; this.beamVel *= Math.exp(-dt * 3.2); this.beamVel += Math.sin(this.t * .37) * .006 * dt; this.beamYaw = clamp(this.beamYaw + this.beamVel * dt * 3.2, -Math.PI - .15, .15);
    const c = Math.cos(this.beamYaw), s = Math.sin(this.beamYaw); const O = this.gOff || [1.4, 5.2, 16.7]; st.pos.set(c * O[0] - s * O[1], O[2], s * O[0] + c * O[1]); st.target.set(c * 230, 2 + 200 * this.pitchV, s * 230); st.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(st.pos, st.target, V(0, 1, 0)));
    const i = this.gi, R = this.reefs[i]; if (!R) return; const ang = Math.atan2(R.z, R.x); let d = Math.atan2(Math.sin(ang - this.beamYaw), Math.cos(ang - this.beamYaw)); const hit = Math.abs(d) < .05; const pre = this.seen[i];
    this.seen[i] = clamp(this.seen[i] + (hit ? dt / 3.4 : -dt * .04), 0, 1); this.ui.station(hit ? 'Kayalık aydınlandı, ışığı tut… %' + Math.round(this.seen[i] * 100) : (d > 0 ? 'Kayalık sağda, dalgaların kırıldığı yer' : 'Kayalık solda, dalgaların kırıldığı yer'));
    if (hit && !this.hitP) this.a.play('ui_soft', { vol: .4 }); this.hitP = hit;
    this.saySeq.forEach(q => { if (q[0] > 0) { q[0] -= dt; if (q[0] <= 0) this.say('RIZA KAPTAN', q[1], 5); } });
    const near = this.rs[i] - .035; const slow = this.seen[i] < 1 ? clamp((near - this.shipS) / .06, .12, 1) : 1.25; this.shipS += dt * .0062 * slow * this.shipV;
    if (this.seen[i] >= 1 && pre < 1) { this.a.play('ship_horn_far', { vol: .9 }); this.say('RIZA KAPTAN', ['Gördüm! İskele alabanda!', 'Tamam, onu da gördüm. Dümen ortada!', 'Kurt Dişi… Gördüm! Allahım, gördüm!'][i], 4); this.gi++; if (this.gi === 2 && !this.lastReef) return this.midPause(); if (this.gi === 3) return this.finishA(); }
    if (this.shipS >= near && this.seen[i] < 1) { this.miss += dt; if (this.miss > 1 && !this.warned) { this.warned = 1; this.a.play('ship_horn_near'); this.say('RIZA KAPTAN', 'Fener, üstüne gidiyoruz! Neredesin!', 4); } if (this.miss > 14) { this.miss = 0; this.warned = 0; this.shipS -= .05; this.a.play('hull_scrape', { vol: .8 }); this.p.shake = 1; this.w.strike(1.2, 1); this.say('RIZA KAPTAN', 'Sıyırdık! Tornistan! Işığı oraya tut!', 4); } }
  }
  midPause() { this.ui.station(null); this.station.tick = dt => { this.shipS += dt * .002; }; this.lockdo(async () => { const ui = this.ui; await wait(3.6); await this.voice('k1', 'KEMAL, İKİNCİ KAPTAN', ['Fenerci… Nermin’e söyle, sabaha iskeledeyim.', 'Yüzüğü aldım.']); await wait(.8); ui.toast('Nermin. Anneannem.', 4); await wait(3.4); this.guiding = false; document.querySelector('#bars').classList.remove('on'); this.station.lock = false; await this.leave(); this.S.step = 9; const c = this.n('cassette_s0'); if (c) c.visible = true; ui.objective('Mekanizmanın dibinde bir kaset duruyor'); this.save('mid'); }); }
  tape2() { this.S.step = 10; this.lockdo(async () => { const a = this.a, ui = this.ui; this.hide('cassette'); a.play('tape_click'); a.music?.('mus_reveal', { fade: 3, vol: .6 }); await wait(1.2); ui.objective(null); await this.voice('y2', 'YUSUF (kaset)', ['O gece uyumadım Deniz. Lambayı ben söndürdüm.', 'Nermin’i seviyordum… Kemal o gemideydi.', 'Ama asıl günahım o değil.', 'Asıl günahım… aşağıda. Kapağın altında.']); a.play('tape_click'); this.busy = false; await this.fall(); }, true); }
  // ---- endings ----
  endA() { this.choice = false; this.beat?.stop?.(1); this.save('choice'); this.S.step = 11; this.lastReef = true; this.ui.objective(null); this.guide(2); }
  async finishA() {
    const { ui, a, w } = this; this.ending = 'A'; this.station.tick = dt => { this.shipS += dt * .007; }; ui.station(null); a.music?.('mus_end_a', { fade: 3, vol: .8 }); await wait(4.5);
    await this.voice('c5', 'RIZA KAPTAN', ['Geçtik! Geçtik fener!', 'Adını söyle, adını bilelim!']); const c = await ui.choice(['“Deniz.”', '(Sus.)']); if (c === 0) { this.say('SEN', 'Deniz.', 2.5); await wait(2.6); await this.voice('c13', 'RIZA KAPTAN', ['Deniz…', 'Kızım olursa, adını Deniz koyacağım.']); } else { await wait(1.5); await this.voice('c14', 'RIZA KAPTAN', ['Sağ ol fener. Her kimsen.']); }
    this.guiding = false; this.station = null; this.ui.station(null); this.p.lookLock = true; this.w.torchOn = false; this.cut(V(-.55, TH + 1.62, -1.5), V(-2.2, TH + 1.55, -2.6), 52); this.fig.sky = 1; this.fig.on = this.fig.hold = 1; { const q = V(-2.2, 0, -2.6).normalize().multiplyScalar(3.0); this.fig.put(q.x, TH, q.z, 'salute'); } await wait(3.4); this.say('', 'Artık üşümüyor.', 3); await wait(2.2);
    a.play('fade_whoosh'); ui.fadeColor('#fff6e8'); await ui.fade(1, 4); this.fig.off(); this.dawn(); await wait(1.2);
    this.leaveNow(V(-6.6, 0, .9)); const ph = this.wp('photo_s0', V(-3.86, 1, -1.55)); await this.swapPhoto('hero_photo_b.webp'); this.cut(V(-5.6, 1.62, .2), V(-3.9, 1.15, -1.5), 46); await ui.fade(0, 4); const from = this.cam.position.clone(), to = V(ph.x - .31, ph.y + .06, ph.z + .07); const tg = V(-3.9, 1.15, -1.5);
    await this.anim(9, k => { this.cam.position.lerpVectors(from, to, k); this.cam.lookAt(tg.clone().lerp(ph, k)); }); await wait(4.5);
    ui.fadeColor('#000'); await ui.fade(1, 3); await ui.titleCard('Nurhayat, 15 Aralık 1983 sabahı limana girdi.', 'Yirmi üç kişi iskeleye indi.\nNermin, Kemal’i orada bekliyordu.', 7); await ui.titleCard('Kırlangıç Burnu Feneri’nin son bekçisi bilinmiyor.', 'Seyir defterinde yalnızca bir isim var: Deniz.', 7); this.credits('A');
  }
  async endB() {
    const { ui, a, w } = this; this.choice = false; this.beat?.stop?.(1); this.ending = 'B'; this.p.enabled = false; this.S.step = 11; ui.objective(null); this.save('choice'); a.play('knife_switch'); const lv = this.n('lampswitch.lever'); if (lv) this.anim(.25, k => this.pose('lampswitch.lever', lerp(0, lv.userData.off, k), 'x')); w.rate.main = 3; w.T.main = 0; this.S.lamp = 0; a.music?.(null, { fade: 1 }); this.turnLoop?.stop?.(2); await wait(2.2);
    await this.voice('c6', 'RIZA KAPTAN', ['Fener? Fener!', 'Karanlık… kayalar!']); a.play('hull_scrape', { vol: 1 }); this.p.shake = 1.4; w.strike(1.3, .8); await wait(3.2); a.play('ship_horn_far', { rate: .8, vol: .6 }); await ui.fade(1, 3.5); a.music?.('mus_end_b', { fade: 2, vol: .8 }); await wait(1.5);
    this.leaveNow(V(-5.3, 0, -1.2)); w.T.oil = w.L.oil = .8; w.T.elec = w.L.elec = 0; w.T.fire = w.L.fire = .3; if (this.ship) this.ship.visible = false; const lg = this.wp('logbook_s0', V(-5.12, .8, -2.28)); this.cut(V(lg.x - .55, 1.5, lg.z + .95), lg, 42); this.clockRun = 1; a.loop('clock_tick', { vol: .7, pos: V(-3.7, 1.7, 1.35) }); await ui.fade(0, 3.5); const f = this.cam.position.clone(), t = V(lg.x + .1, 1.3, lg.z + .3);
    await this.anim(6, k => { this.cam.position.lerpVectors(f, t, k); this.cam.lookAt(lg); }); ui.document('assets/img/hero_log_page_b.webp', 'Son satır artık yarım değil.\nBir satır daha var.\n\nVe el yazısı senin.'); await new Promise(r => { const c = ui.docClose; ui.docClose = () => { c(); r(); }; setTimeout(() => ui.docClose?.(), 14000); });
    const win = V(-5.4, 1.62, -3.3); await this.anim(2.6, k => { this.cam.lookAt(lg.clone().lerp(win, k)); }); await wait(.9); this.fig.show(-5.2, .06, -3.92, 'grab'); w.strikeQ = []; w.strike(1.3, 1); a.play('hull_scrape', { vol: .8, rate: .5, lowpass: 900 }).stop?.(2.5); await wait(1.9); this.fig.off(); await wait(1.2); a.play('knock3', { pos: V(-5, 1.3, 2.9), vol: 2.2, reverb: .6 }); await wait(3.4); { const c = this.cam.position.clone(), at = V(c.x - .15, 0, c.z + .92); w.T.oil = .35; w.z.k.u.uFc.value = .1; this.fig.sky = .06; this.fig.on = this.fig.hold = 1; this.fig.put(at.x, 0, at.z, 'stand'); const s = win.clone(), e = V(at.x, 1.62, at.z); await this.anim(1.5, k => { const g = (k * 1.02), an = Math.atan2(s.x - c.x, s.z - c.z), bn = Math.atan2(e.x - c.x, e.z - c.z); let d = Math.atan2(Math.sin(bn - an), Math.cos(bn - an)); const y = an + d * g; this.cam.lookAt(c.x + Math.sin(y), lerp(win.y, c.y + (1.52 - c.y) * 1.65, k), c.z + Math.cos(y)); }); w.T.oil = w.L.oil = 1; w.z.k.u.uFc.value = .4; a.play('sting', { vol: 1 }); a.play('scream', { vol: 1.5 }); this.fig.pose('grab', 0); this.fig.acts.grab.time = .14; await wait(.8); w.z.k.u.uFc.value = 0; } ui.fadeColor('#000'); await ui.fade(1, .04); this.fig.off(); await wait(1.4); this.kvoice('k2', 'Neden açmadın?'); await wait(4.2); await ui.titleCard('14 Aralık 1983, 02.17', 'Nurhayat, Kurt Dişi kayalığında battı.\nYirmi üç kişi.', 7); await ui.titleCard('Fener bekçisi uyuyakalmıştı.', 'Sen hayattasın.\nVe kapı her 14 Aralık’ta çalıyor.', 7); this.credits('B');
  }
  cut(p, t, f) { this.p.lookLock = true; this.cam.position.copy(p); this.cam.lookAt(t); this.setFov(f); }
  leaveNow(pos) { this.station = null; this.guiding = false; this.p.onDrag = null; document.querySelector('#bars').classList.add('on'); this.p.pos.copy(pos); this.p.smY = this.p.groundY = 0; this.p.enabled = false; this.w.torchOn = false; }
  async swapPhoto(f) { const o = this.n('photo_s0') || this.w.roots.house; const t = await this.w.lib.image(f); this.w.roots.house.traverse(m => { if (m.isMesh && m.material.name === 'img:hero_photo_a.webp') { m.material.map = t; m.material.needsUpdate = true; } }); }
  dawn() { const w = this.w; w.storm = 0; this.stormT = 0; this.dawnT = 1; w.T.dawn = w.L.dawn = 1; w.T.moon = w.L.moon = 0; w.T.elec = w.L.elec = 0; w.T.oil = w.L.oil = 0; w.T.tower = w.L.tower = 0; w.T.fire = w.L.fire = .15; w.T.main = w.L.main = 0; this.S.lamp = 0; if (this.ship) this.ship.visible = false; this.genLoop?.stop?.(.5); this.turnLoop?.stop?.(1); for (const [b, m] of [['rain_out', 0], ['rain_roof', 0], ['wind_out', .12], ['wind_in', .1], ['tower_wind', .1], ['sea', .7]]) this.a.setBed?.(b, m, 3); this.dawnSnap = true; }
  async credits(e) { try { localStorage.setItem('sonfener_end' + e, '1'); } catch {} let n = 0; try { n = ['A', 'B', 'C'].filter(k => localStorage.getItem('sonfener_end' + k)).length; } catch {} await this.ui.titleCard('Son Fener', { A: 'Son: Işık', B: 'Son: Karanlık', C: 'Son: Kapı' }[e] + `\n${n} / 3 son görüldü`, 6); const c = await this.ui.choice(['Seçime dön, başka bir son dene', 'Ana menü']); try { if (c === 0) sessionStorage.setItem('sonfener_go', 'choice'); } catch {} location.reload(); }
  // ---- resume from a checkpoint ----
  restore(d) {
    queueMicrotask(() => { for (const k of ['lens.bulb', 'lens.bulb_glass', 'lens.filament']) { const o = this.n(k); if (o) o.visible = !!this.S.fit; } });
    const S = Object.assign(this.S, d.S), w = this.w, p = this.p; const at = { house: [-5, 0, 1.6, 0], lamp: [-6.2, 0, 1.2, .7], tape1: [-6.2, 0, 1.2, .7], power: [-12.8, 0, .4, 1.5], radio: [-5.4, 0, -1.2, 0], tower: [-4.4, 0, 0, -1.57], lit: [-.9, TH, -1.0, -.6], mid: [-.2, TH, -1.35, 0], choice: [-.2, TH, -1.35, 0], down: [-.2, TH, -1.35, 0], cellar: [-12.2, -3.4, .3, 0], up: [-12.9, 0, .1, .4], again: [-12.9, 0, .1, .4] }[d.tag] || [-4.6, 0, 32, 0];
    if (S.step >= 2) { p.doors.ext.off = true; this.pose('door.leaf', 1.75, 'y'); this.hide('key'); } S.sc = S.sc || {}; this.frontOpen = S.step >= 2; if (S.sc.closed || S.sc.shut) { p.doors.ext.off = false; this.pose('door.leaf', 0, 'y'); this.frontOpen = false; } this.restore4(d.tag); if (S.matches) this.hide('matchbox'); if (S.oil) { w.T.oil = S.sc.shut ? 0 : 1; w.T.fire = S.sc.shut ? .08 : .45; } if (S.can || S.fuel) this.hide('jerrycan'); if (S.bulb || S.fit) this.hide('sparebulb');
    if (S.gen) { this.genLoop = this.a.loop('generator_loop', { pos: V(-12.55, .9, -1.4), vol: .7 }); this.applyPower(); } if (S.tower) { this.hide('padlock'); p.doors.tower.off = true; this.pose('doort.leaf', 1.62, 'y'); } if (S.crank) this.turnLoop = this.a.loop('lens_turn', { vol: .5 }); if (S.lamp) { w.T.main = 1; this.pose('lampswitch.lever', 0, 'x'); }
    p.pos.set(at[0], at[1], at[2]); p.smY = p.groundY = at[1]; p.yaw = at[3]; if (d.tag === 'mid') { const c = this.n('cassette_s0'); if (c) c.visible = true; this.startShip(); this.shipS = this.reefS(2) - .19; } if (d.tag === 'choice') { this.choice = true; S.step = 10; this.ending = null; this.startShip(); this.shipS = this.reefS(2) - .19; this.beat = this.a.loop('heartbeat', { vol: .4 }); }
    const ob = { house: 'Bir ışık bul', lamp: 'Teybi dinle', tape1: 'Makine dairesindeki jeneratörü çalıştır', power: 'Telsizi ayarla: 2182 kHz, tehlike frekansı', radio: 'Feneri yak. Kule kapısı dört haneli bir kilitle kapalı', tower: 'Kuleye çık, feneri yak', lit: 'Mercekten ışığı yönlendir, kayalıkları göster', mid: 'Mekanizmanın dibinde bir kaset duruyor', choice: S.ring ? 'Karar ver. Mercekte ışığı tut, şalterden söndür ya da in ve kapıyı aç' : 'Karar ver. Mercekte ışığı tut, şalterden söndür. Ya da aşağıda, kapıda bekleyene git', down: 'Işık söndü. Makine dairesine in, jeneratörü çalıştır', cellar: S.wheel ? 'Kırmızı boruyu denize doğru izle, vanayı aç' : 'Kırmızı boruyu izle, yakıt vanasını bul', up: 'Jeneratörü çalıştır, şalterleri kaldır: TELSİZ, EV, KULE', again: 'Kuleye çık, feneri yeniden yak' }[d.tag]; this.ui.objective(ob); this.ui.items(this.inv()); this.a.music?.(['down', 'cellar', 'up', 'again'].includes(d.tag) ? 'mus_dread' : d.tag === 'choice' ? 'mus_reveal' : S.lamp ? 'mus_tension' : 'mus_explore', { fade: 3, vol: .5 });
  }
  input() {
    const p = this.p; p.onKey = c => { if (!this.started) return; if (this.ui.docClose && ['KeyE', 'KeyQ', 'Escape', 'Backspace', 'Space', 'Enter'].includes(c)) { this.ui.docClose(); return; } if (this.ui.choosing) return; const st = this.station; if (st) { if (c === 'KeyQ' || c === 'Escape' || c === 'Backspace') this.leave(); else if (c === 'KeyE' || c === 'Space' || c === 'Enter') st.use?.(); else st.key?.(c); return; } if (c === 'KeyE' || c === 'Enter') this.useDown(true); if (c === 'KeyF') this.torch(); }; addEventListener('keyup', e => { if (e.code === 'KeyE' || e.code === 'Enter') this.useDown(false); });
    // a captured mouse cannot reach the buttons: Q, the right button and (on papers) any click do their work
    p.onBack = () => { if (!this.started || this.ui.choosing) return; if (this.ui.docClose) this.ui.docClose(); else this.leave(); };
    p.onUse = d => { if (!this.started) return; if (this.ui.docClose) { if (d && performance.now() - this.ui.docT > 350) this.ui.docClose(); return; } if (this.ui.choosing) return; if (this.station) { if (d) this.station.use?.(); return; } this.useDown(d); };
    p.onStep = w => { const y = p.pos.y; this.sc.onStep(w); this.a.step(w === 'out' ? (p.pos.z < 4.5 || Math.abs(p.pos.x + 4.8) < 1.1 ? 'stone' : 'grass') : w === 'house' ? 'wood' : w === 'lantern' ? 'iron' : w === 'cellar' && p.pos.y < -3.6 ? 'water' : 'stone'); };
  }
  torch() { this.w.torchOn = !this.w.torchOn; this.a.play('tape_click', { vol: .5, rate: 1.6 }); }
  useDown(d) { this.using = d; const c = this.cur; if (!d) { if (this.hold > 0) this.cur?.holdEnd?.(); this.hold = 0; return; } if (!c || this.busy) return; if (c.hold && (!c.can || c.can())) { this.hold = .001; c.holdStart?.(); } else c.use(); }
  // ---- frame ----
  update(dt, t) {
    this.t = t; for (const a of this.anims) { a.t += dt; const k = Math.min(1, a.t / a.sec); a.f(k); if (k >= 1) { this.anims.delete(a); a.res(); } }
    const st = this.station, cam = this.cam;
    if (st) { st.k = Math.min(1, st.k + dt / .7); const k = st.k * st.k * (3 - 2 * st.k); st.tick?.(dt); if (this.station === st) { const sw = V(Math.sin(t * .7) * .002, Math.sin(t * .93) * .002, 0).multiplyScalar(st.free ? 5 : 1); cam.position.lerpVectors(st.from.p, st.pos, k).add(sw); cam.quaternion.slerpQuaternions(st.from.q, st.q, k); this.setFov(lerp(st.from.f, st.fov, k)); if (this.p.shake > .02) { cam.position.x += Math.sin(t * 47) * .02 * this.p.shake; cam.position.y += Math.sin(t * 39) * .02 * this.p.shake; this.p.shake *= Math.exp(-dt * 1.6); } } const m = st.mark?.(); if (m) this.promptWorld(m[0], m[1], 'E', 0, 34); else this.ui.prompt(null); }
    else if (this.p.enabled && !this.ui.docClose) this.pick(dt); else { this.ui.prompt(null); this.cur = null; }
    this.marks(dt);
    this.parts(dt, t);
    // someone is standing on the gallery during the first close strike
    if (!this.seenFig && this.S.step < 2 && this.p.enabled && this.p.pos.z < 25.5 && this.p.pos.z > 9) { const d = V(0, 0, -1).applyQuaternion(cam.quaternion), q = V(-3.35, TH + 1, .9).sub(cam.position).normalize(); if (d.dot(q) > .86) { this.seenFig = 1; this.fig.show(-3.35, TH, .9); this.w.strike(1.15, .85); } }
    this.sc.update(dt); this.fig.update(dt, cam, this.w.flash); this.update4(dt, t);
    const w = this.p.where(); const at = this.guiding ? 'out' : w; if (at !== this.space) { this.space = at; this.a.setSpace?.(this.guiding ? 'lantern' : at, .9); } this.a.setDoor?.(this.frontOpen ? .5 : 0);
    // eye adaptation
    const L = this.w.L; let target = at === 'out' ? (this.guiding ? 1.5 : 2.6) : at === 'house' ? lerp(4.6, 2.2, clamp(L.oil * .5 + L.elec * .8, 0, 1)) : at === 'machine' ? lerp(4.6, 1.9, L.elec) : at === 'cellar' ? lerp(4.2, 2.3, L.cel) : at === 'tower' ? lerp(3.4, 2.6, L.tower) : lerp(3.2, 1.5, L.main); if (L.dawn > .5) target = at === 'out' ? .8 : 2.3; if (this.w.torchOn && target > 2.4) target *= .72; this.ex += (target - this.ex) * (1 - Math.exp(-dt * 1.4)); if (this.dawnSnap) { this.ex = target; this.dawnSnap = false; }
  }
  promptWorld(p, label, key, h, dy = 0) { const v = p.clone().project(this.cam); if (v.z > 1) return this.ui.prompt(null); this.ui.promptAt(clamp((v.x * .5 + .5) * innerWidth + 16, 10, innerWidth - 170), clamp((-v.y * .5 + .5) * innerHeight - 13 + dy, 10, innerHeight - 40)); this.ui.prompt(label, this.p.touch ? '●' : key, h); }
  pick(dt) {
    const c = this.cam, d = V(0, 0, -1).applyQuaternion(c.quaternion); let best = null, bs = 1e9; for (const i of this.its) { if (!i.when()) continue; const p = typeof i.pos === 'function' ? (i._p = i._p || i.pos()) : i.pos; const v = p.clone().sub(c.position), l = v.length(); if (l > i.r + .45) continue; const ang = v.angleTo(d); const lim = Math.max(.16, Math.atan(.24 / l)); if (ang > lim) continue; const s = ang * l + l * .05; if (s < bs) { bs = s; best = i; i._w = p; } }
    if (best !== this.cur) { if (this.hold > 0) this.cur?.holdEnd?.(); this.hold = 0; } this.cur = best; if (!best || this.busy) { this.ui.prompt(null); return; }
    if (this.hold > 0) { this.hold += dt; if (best.spin) { const o = this.n(best.spin); if (o) { const a = (o.userData.a || 0) - dt * (best.rate || 5); if (best.stem) { o.userData.q0 ||= o.quaternion.clone(); o.userData.a = a; o.quaternion.setFromAxisAngle(AX[best.stem], a).multiply(o.userData.q0); } else this.pose(best.spin, a, 'z'); } } if (this.hold > best.hold) { this.hold = 0; best.holdEnd?.(); best.use(); } }
    this.promptWorld(best._w, typeof best.label === 'function' ? best.label() : best.label, 'E', best.hold ? this.hold / best.hold : 0);
  }
  parts(dt, t) { // moving machinery
    const S = this.S, n = k => this.n(k), G = this.P || (this.P = {}); const to = (k, prop, v, r = 14) => { const o = n(k); if (!o) return; o.rotation[prop] += (v - o.rotation[prop]) * (1 - Math.exp(-dt * r)); };
    for (let i = 0; i < 5; i++) { const o = n('breaker.s' + i); if (o) { const v = S.br[i] ? 0 : (o.userData.off ?? 1.396); this.pose('breaker.s' + i, lerp(o.userData.a ?? v, v, 1 - Math.exp(-dt * 16)), 'x'); } }
    this.gv = (this.gv ?? 0) + ((S.gen ? 1 : 0) - (this.gv ?? 0)) * (1 - Math.exp(-dt * .8)); const fw = n('generator.flywheel'); if (fw && this.gv > .01) this.pose('generator.flywheel', (fw.userData.a || 0) - dt * 34 * this.gv, 'z'); const gf = n('generator.fuel'); if (gf) gf.scale.y = lerp(gf.scale.y, S.fuel ? .92 : .06, 1 - Math.exp(-dt * 1.5)); const vo = n('breaker.volt'); if (vo) this.pose('breaker.volt', 1.047 - 1.536 * this.gv * (1 + Math.sin(t * 23) * .008), 'z');
    const nd = n('radio.needle'); if (nd) { const u = nd.userData, ry = (u.ry || 0) * Math.PI / 180; G.np = G.np ?? nd.position.clone(); const x = ((u.xmax ?? .12) - (u.xmin ?? -.12)) * (this.freq - 1600) / 2400; nd.position.set(G.np.x + x * Math.cos(ry), G.np.y, G.np.z - x * Math.sin(ry)); } this.pose('radio.knob_tune', -(this.freq - 2800) / 1200 * 2.6, 'z'); this.pose('radio.vu', -((this.pilot ? -.35 + this.tuned * .8 * (.6 + .4 * Math.sin(t * 13) * Math.sin(t * 7.7)) : -.84)), 'z'); this.w.em('radio.pilot', this.pilot ? 1 : .01); this.radioGlow(this.pilot);
    for (let i = 0; i < 4; i++) { const o = n('padlock.w' + i); if (o) { const tg = S.code[i] * Math.PI / 5; let d = tg - (G['w' + i] ?? 0); d = Math.atan2(Math.sin(d), Math.cos(d)); G['w' + i] = (G['w' + i] ?? 0) + d * (1 - Math.exp(-dt * 18)); this.pose('padlock.w' + i, G['w' + i], 'x'); } }
    if (this.reels) for (const k of ['tape.reel_l', 'tape.reel_r']) n(k)?.rotateY(-dt * 2.4);
    if (n('clock.hour')) { const min = 137 + (this.clockRun ? (this.ck = (this.ck || 0) + dt) / 60 : 0); this.pose('clock.hour', -min / 720 * TAU, 'z'); this.pose('clock.minute', -(min % 60) / 60 * TAU, 'z'); } if (this.clockRun) this.pose('clock.pendulum', Math.sin(t * Math.PI) * .078, 'z');
    // lens
    if (S.crank && !this.guiding && this.ending !== 'B') this.beamYaw += dt * .16; else if (this.ending === 'B') this.beamYaw += dt * .02; for (const k of ['lens.carriage', 'lens.glass']) { const o = n(k); if (o) o.quaternion.setFromAxisAngle(AX.y, Math.PI / 2 - this.beamYaw); }
    if (S.crank) { G.gr = (G.gr || 0) + dt * .12; for (const [k, q] of [['gear1', 1], ['gear2', -4.43], ['gear3', 15.5], ['fly', -52.7]]) this.pose('clockwork.' + k, G.gr * q, 'z'); }
    // ship
    if (this.ship?.visible && this.path) { const s = clamp(this.shipS, 0, .999), p = this.path.getPointAt(s), tg = this.path.getTangentAt(s); const wh = (x, z) => this.waveH ? this.waveH(x, z, t) : -14; const h = wh(p.x, p.z), hf = wh(p.x + tg.x * 26, p.z + tg.z * 26), hb = wh(p.x - tg.x * 26, p.z - tg.z * 26); this.ship.position.set(p.x, -14 + (h + 14) * .45, p.z); this.ship.rotation.set(0, Math.atan2(tg.x, tg.z), 0, 'YXZ'); this.ship.rotation.x = clamp((hb - hf) / 60, -.12, .12); this.ship.rotation.z = Math.sin(t * .55) * .07 + Math.sin(t * .83) * .03; if (!this.guiding && !this.choice && this.S.step !== 9 && this.S.step !== 10) this.shipS += 0; }
  }
  radioGlow(on) { const d = this.n('radio.dial'); if (!d) return; d.traverse(m => { if (m.isMesh && m.material.map) { if (!m.userData.gl) { m.material = m.material.clone(); m.material.onBeforeCompile = m.material.onBeforeCompile; m.userData.gl = 1; m.material.emissiveMap = m.material.map; m.material.emissive = new THREE.Color('#ffb45a'); } m.material.emissiveIntensity += ((on ? .55 : 0) - m.material.emissiveIntensity) * .1; } }); }
}
Object.assign(Game.prototype, Act4, Goals);
