// Çizim motoru: sahne, ışıklar, gölge, ortam yansıması, zaman renkleri ve son işlem (parlama, kapanma, alan derinliği, renk).
import * as THREE from 'three';
import { ORTAK, malzemeKalite, malzemeYukle, tumDokular } from './malzeme.js';
import { ortamSahnesi } from './ortam.js';
import * as G from './gecis.js';

export const ERA_RENK = ['#f2a541', '#ff5a4a', '#2fd6ff'];

// Her zamanın ışığı ve film rengi
const ERA = [
  { gunes: '#ffddb0', gunesGuc: 5.2, yon: [.62, .7, .34], kenar: '#ffae66', kenarGuc: .9, gok: '#dcd8ee', yer: '#d8ac88', gokGuc: 1.0, ortam: .62,
    sis: '#c08a62', sisYakin: 45, sisUzak: 300, poz: 1.0, golgeTon: [.02, .006, .016], isikTon: [1.02, 1.0, .965], doygun: 1.06, kontrast: 1.09, parla: .32, toz: '#ffd9a0', tozGuc: .8 },
  { gunes: '#fff5e4', gunesGuc: 5.4, yon: [.62, .72, .32], kenar: '#e2f1ff', kenarGuc: .5, gok: '#dbeaff', yer: '#d9c4b0', gokGuc: .72, ortam: .5,
    sis: '#d6e6ea', sisYakin: 70, sisUzak: 340, poz: .82, golgeTon: [-.004, .004, .018], isikTon: [1.01, 1.0, .985], doygun: 1.14, kontrast: 1.11, parla: .2, toz: '#fffaf0', tozGuc: .45 },
  { gunes: '#cfeaff', gunesGuc: 3.6, yon: [.58, .74, .38], kenar: '#ff6ad8', kenarGuc: 1.3, gok: '#a4ccff', yer: '#a84ab0', gokGuc: 1.3, ortam: .8,
    sis: '#3a3a9c', sisYakin: 55, sisUzak: 320, poz: 1.12, golgeTon: [.008, .008, .03], isikTon: [.985, 1.0, 1.03], doygun: 1.06, kontrast: 1.08, parla: .42, toz: '#7fe6ff', tozGuc: .9 },
];
// Bölümün genel aydınlık çarpanları (beyaz lavabo kısılır, saatin içi açılır)
const BOLUM = [{ pozK: .95 }, {}, { pozK: .86, gokK: .85 }, { pozK: 1.08 }];
const KADEME = {
  dusuk:  { oran: 1,   enAz: .65, golge: 1024, ornek: 0, toz: 60,  alan: 15 },
  orta:   { oran: 1.5, enAz: .75, golge: 1024, ornek: 2, toz: 140, alan: 15 },
  yuksek: { oran: 2,   enAz: .8,  golge: 2048, ornek: 4, toz: 300, alan: 19 },
};
const SIRA = ['dusuk', 'orta', 'yuksek'];

export function kaliteTahmin() {
  const dokun = matchMedia('(pointer: coarse)').matches, bellek = navigator.deviceMemory || 4, cekirdek = navigator.hardwareConcurrency || 4;
  if (dokun) return bellek <= 2 || cekirdek <= 4 ? 'dusuk' : 'orta';
  return cekirdek <= 2 ? 'orta' : 'yuksek';
}

export class Grafik {
  constructor(tuval, { kalite, otomatik = true } = {}) {
    kalite = KADEME[kalite] ? kalite : kaliteTahmin();
    this.tuval = tuval; this.otomatik = otomatik;
    const r = this.cizer = new THREE.WebGLRenderer({ canvas: tuval, antialias: kalite === 'dusuk', powerPreference: 'high-performance', stencil: false, alpha: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    r.toneMapping = THREE.CustomToneMapping;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#c9d9e2', 60, 260); this.scene.background = new THREE.Color();
    this.camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 420); this.camera.position.set(0, 6, 12);
    this._isiklar(); this._tozKur();
    this._hedef = new THREE.Vector3(); this._v = new THREE.Vector3(); this._v2 = new THREE.Vector3(); this._m = new THREE.Matrix4(); this._mt = new THREE.Matrix4(); this._kamYer = new THREE.Vector3(); this._kamDon = new THREE.Quaternion();
    this._odakM = 12; this._odak = 12; this._gecis = 1; this._parla = 0; this._parlaRenk = new THREE.Color(1, 1, 1); this._sars = 0; this._zaman = 0;
    this._bolum = {}; this._ort = 16; this._bekle = 3; this._olcek = 1; this._son = 0; this._denge = 0; this._yukselBekle = 6;
    this.ortamlar = [null, null, null]; this.era = 1; this.kayip = false;
    this._cizim = new G.SonIslem(r);
    this._kaliteKur(kalite); this.eraAyarla(1, true);
    tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); this.kayip = true; });
    tuval.addEventListener('webglcontextrestored', () => { this.kayip = false; this.ortamlar = [null, null, null]; this._cizim.sifirla(true); this._boy = ''; this.boyut(); this.eraAyarla(this.era, true); });
    addEventListener('resize', () => this.boyut()); addEventListener('orientationchange', () => setTimeout(() => this.boyut(), 250));
    this.boyut();
  }

  _isiklar() {
    const g = this.gunes = new THREE.DirectionalLight('#fff', 3); g.castShadow = true; g.shadow.radius = 2.6; g.shadow.bias = -.0004; g.shadow.normalBias = .035;
    this.gok = new THREE.HemisphereLight('#fff', '#888', 1);
    this.vurgu = [0, 1].map(() => { const p = new THREE.PointLight('#fff', 0, 30, 1.6); this.scene.add(p); return p; });
    this.scene.add(g, g.target, this.gok);
  }
  _tozKur() {
    const n = 300, yer = new Float32Array(n * 3), r = new Float32Array(n);
    for (let i = 0; i < n; i++) { yer[i * 3] = Math.random(); yer[i * 3 + 1] = Math.random(); yer[i * 3 + 2] = Math.random(); r[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(yer, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1));
    this.toz = new THREE.Points(g, G.tozMalzemesi()); this.toz.frustumCulled = false; this.toz.renderOrder = 50; this.scene.add(this.toz);
  }

  get kalite() { return this._kalite; }
  set kalite(k) { if (KADEME[k] && k !== this._kalite) { this._kaliteKur(k); this.boyut(); } }
  _kaliteKur(k) {
    const K = this._k = KADEME[k]; this._kalite = k; this._olcek = 1; this._boy = '';
    malzemeKalite(k, this.cizer.capabilities.getMaxAnisotropy());
    const s = this.gunes.shadow; if (s.mapSize.x !== K.golge) { s.mapSize.set(K.golge, K.golge); s.map?.dispose(); s.map = null; }
    const c = s.camera; c.left = c.bottom = -K.alan; c.right = c.top = K.alan; c.near = 1; c.far = 90; c.updateProjectionMatrix();
    this.toz.geometry.setDrawRange(0, K.toz); for (const p of this.vurgu) p.visible = k !== 'dusuk';
    this._cizim.kademe(k, K.ornek); this._uygula?.();
  }

  boyut() {
    if (this.kayip) return;
    const w = this.tuval.clientWidth || innerWidth, h = this.tuval.clientHeight || innerHeight; if (!w || !h) return;
    let oran = Math.min(devicePixelRatio || 1, this._k.oran);
    const enCok = this._kalite === 'yuksek' ? 3.7e6 : this._kalite === 'orta' ? 1.3e6 : 9.5e5;        // piksel bütçesi
    oran = Math.min(oran, Math.sqrt(enCok / (w * h)));
    const boy = [w, h, oran.toFixed(3), this._olcek.toFixed(2), this._kalite].join(); if (boy === this._boy) return; this._boy = boy;
    const dolayli = this._kalite !== 'dusuk';
    this.cizer.setPixelRatio(dolayli ? oran : oran * this._olcek); this.cizer.setSize(w, h, false);
    this._cizim.boyut(Math.round(w * oran), Math.round(h * oran), dolayli ? this._olcek : 1);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  // Zaman değişimi: aninda değilse eski görüntü bir zaman dalgasıyla yenisine açılır
  eraAyarla(era, aninda) {
    this.era = era; if (!aninda) { this._gecis = 0; this._cizim.eskiyiSakla(); }
    if (!this.ortamlar[era] && !this.kayip) this.ortamlar[era] = this._ortamYap(era);
    this._uygula();
  }
  _ortamYap(era) {
    const p = new THREE.PMREMGenerator(this.cizer), s = ortamSahnesi(era), rt = p.fromScene(s, .02, .1, 200, { size: 256 });
    s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); p.dispose(); return rt.texture;
  }
  // Bölüme özel ışık: { bolum (0..3 hazır ayar), gunesGuc, gunesRenk, yon, gokGuc, ortam, poz, sisRenk, sisYakin, sisUzak, vurgu:[{ yer, renk, guc, mesafe }] }; {} sıfırlar
  bolumIsigi(b = {}) { this._bolum = b; this._uygula(); }
  _uygula() {
    if (this.era == null || !this.ortamlar) return;
    const e = { ...ERA[this.era], ...BOLUM[this._bolum.bolum], ...this._bolum }; e.poz *= e.pozK || 1; e.gokGuc *= e.gokK || 1; this._e = e;
    this.scene.environment = this.ortamlar[this.era]; this.scene.environmentIntensity = e.ortam;
    this.gunes.color.set(e.gunesRenk || e.gunes); this.gunes.intensity = e.gunesGuc; this._yon = (this._yon || new THREE.Vector3()).set(...(e.yon.toArray?.() || e.yon)).normalize();
    ORTAK.uKenar.value.set(e.kenar).multiplyScalar(e.kenarGuc); this.gok.color.set(e.gok); this.gok.groundColor.set(e.yer); this.gok.intensity = e.gokGuc;
    this.scene.fog.color.set(e.sisRenk || e.sis); this.scene.background.copy(this.scene.fog.color); this.scene.fog.near = e.sisYakin; this.scene.fog.far = e.sisUzak;
    const t = this.toz.material.uniforms; t.uRenk.value.set(e.toz); t.uGuc.value = e.tozGuc;
    this.vurgu.forEach((p, i) => { const v = e.vurgu?.[i]; p.intensity = v ? v.guc ?? 30 : 0; if (v) { p.position.copy(v.yer); p.color.set(v.renk || '#fff'); p.distance = v.mesafe ?? 30; } });
    this.cizer.toneMappingExposure = e.poz; this._cizim.renk(e, ERA_RENK[this.era]);
  }

  odak(m) { this._odak = m; }
  parlat(renk = '#ffffff', guc = .6) { this._parlaRenk.set(renk); this._parla = Math.max(this._parla, guc); }
  sarsinti(g = .4) { this._sars = Math.min(1.5, Math.max(this._sars, g)); }
  izle(v) { this._hedef.copy(v); }

  _golgeIzle() {
    const g = this.gunes, K = this._k, yon = this._yon, birim = 2 * K.alan / K.golge;
    // hedefi biraz ileri al (kamera arkada), doku noktasına oturt: gölge kenarı titremez
    const v = this._v.copy(this._hedef); this.camera.getWorldDirection(this._v2); this._v2.y = 0; if (this._v2.lengthSq() > .01) v.addScaledVector(this._v2.normalize(), K.alan * .35);
    this._m.lookAt(yon, SIFIR, YUKARI); this._mt.copy(this._m).transpose();
    v.applyMatrix4(this._mt); v.x = Math.round(v.x / birim) * birim; v.y = Math.round(v.y / birim) * birim; v.applyMatrix4(this._m);
    g.target.position.copy(v); g.position.copy(v).addScaledVector(yon, 45); g.updateMatrixWorld(); g.target.updateMatrixWorld();
  }

  ciz(dt) {
    if (this.kayip) return; dt = Math.min(dt || 0, .1);
    if (this.otomatik) this._dengele(); // çizimden önce: boyut değişimi tuvali siler, sonra yapılırsa ekran bir an boş kalır
    this._zaman += dt; ORTAK.uZaman.value = this._zaman % 3600;
    this._gecis = Math.min(1, this._gecis + dt / .75); this._parla = Math.max(0, this._parla - dt * 2.4 * Math.max(.25, this._parla)); this._sars = Math.max(0, this._sars - dt * 1.9);
    this._odakM += (this._odak - this._odakM) * Math.min(1, dt * 5);
    this._golgeIzle();
    const c = this.camera; this._kamYer.copy(c.position); this._kamDon.copy(c.quaternion);
    if (this._sars > 0) { const g = this._sars * this._sars, z = this._zaman; c.position.x += Math.sin(z * 61) * g * .22; c.position.y += Math.sin(z * 53 + 2) * g * .22; c.rotateZ(Math.sin(z * 47) * g * .02); }
    const t = this.toz.material.uniforms; t.uZaman.value = this._zaman; t.uMerkez.value.copy(this._hedef); t.uBoy.value = this.cizer.domElement.height;
    this.cizer.info.reset();
    this._cizim.ciz(this.scene, c, { odak: this._odakM, gecis: this._gecis, parla: this._parla, parlaRenk: this._parlaRenk, zaman: this._zaman });
    c.position.copy(this._kamYer); c.quaternion.copy(this._kamDon);
  }

  // Kare süresine göre çözünürlüğü, olmazsa kademeyi ayarlar
  _dengele() {
    const s = performance.now(), d = s - this._son; this._son = s; if (d > 250 || d <= 0) return;
    this._ort += (d - this._ort) * .05; this._bekle -= d / 1000; if (this._bekle > 0) return;
    const K = this._k, tavan = this._kalite === 'yuksek' ? 20 : 24;
    if (this._ort > tavan) {
      if (this._olcek > K.enAz + .01) { this._olcek = Math.max(K.enAz, this._olcek - (this._ort > tavan * 1.5 ? .2 : .1)); this._bekle = 1.5; this._yukselBekle = Math.min(60, this._yukselBekle * 2); this.boyut(); }
      else if (this._ort > tavan * 1.45 && this._kalite !== 'dusuk' && ++this._denge > 1) { this._denge = 0; this.kalite = SIRA[SIRA.indexOf(this._kalite) - 1]; this._bekle = 4; this.kaliteDegisti?.(this._kalite); }
      else this._bekle = 1.5;
    } else if (this._ort < tavan - 3 && this._olcek < 1) { this._olcek = Math.min(1, this._olcek + .1); this._bekle = this._yukselBekle; this.boyut(); }
    else { this._denge = 0; this._bekle = 1; }
  }

  // Takılma olmasın: dokuları yükle, gölgelendiricileri önceden derle, belleğe at
  async hazirla(ilerleme = () => {}) {
    await malzemeYukle(o => ilerleme(o * .7));
    for (const t of tumDokular()) this.cizer.initTexture(t);
    for (let e = 0; e < 3; e++) if (!this.ortamlar[e]) { this.ortamlar[e] = this._ortamYap(e); await new Promise(r => setTimeout(r)); }
    ilerleme(.85); await this.derle(); ilerleme(1);
  }
  // Sahneye yeni şeyler eklendikten sonra çağrılabilir (kok verilirse yalnız o derlenir)
  async derle(kok) { const r = this.cizer; r.setRenderTarget(this._cizim.hedef()); const s = r.compileAsync(kok || this.scene, this.camera, this.scene); r.setRenderTarget(null); await Promise.race([s, new Promise(b => setTimeout(b, 12000))]); /* derlenirken silinen malzeme three'yi sonsuza dek bekletiyor */ }

  get bilgi() { const i = this.cizer.info; return { cizim: i.render.calls, ucgen: i.render.triangles, kare: this._ort, olcek: this._olcek, kalite: this._kalite, program: i.programs?.length }; }
}
const SIFIR = new THREE.Vector3(), YUKARI = new THREE.Vector3(0, 1, 0);
