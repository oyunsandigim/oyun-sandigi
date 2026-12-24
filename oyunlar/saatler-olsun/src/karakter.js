// Kahramanlar ve Guguk Efendi: dışarıya açılan kapı.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Kalip, DOKU, boya, camBoya, hayaletOn, hayaletBoya, zaman, boru, top, yerlestir, sekil, levha } from './karakter-kit.js';
import { MODEL, geometri, geometriBosalt } from './karakter-model.js';
import { Canlandirici } from './karakter-canlandir.js';

export const KARAKTERLER = [
  { id: 'makas', ad: 'Makas Mahmut', slogan: 'Sinirliyim ama keskin zekâlıyım!', renk: '#e23b36' },
  { id: 'firca', ad: 'Fırça Fikriye', slogan: 'Köpüğüme dokunan yanar şekerim!', renk: '#ff7fb0' },
  { id: 'fon', ad: 'Fön Fikret', slogan: 'Üflerim, geçer!', renk: '#35c9a5' },
  { id: 'tarak', ad: 'Tarak Tarık', slogan: 'İki dişim eksik, gülüşüm tam!', renk: '#f5b52e' },
];

// ---------- ortak küçük parçalar ----------
let _yildiz = null, _biyik = null;
export function yildizGeo() {
  if (_yildiz) return _yildiz; const b = new Kalip(), n = [];
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.026 : 0.056; n.push([Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; b.ekle(levha(sekil(n), 0.024, 0.008, 4, 2), { renk: i % 2 ? 0xffd23c : 0xffa81c, oz: [0.3, 0, 0.09, 0], m: yerlestir([Math.cos(a) * 0.27, Math.sin(i * 2.4) * 0.03, Math.sin(a) * 0.27], [0, -a + Math.PI / 2, 0.3 * i]) }); }
  return (_yildiz = b.bitir());
}
/** Bıyıksızlara duyguda takılan uydurma bıyık. */
function biyikGeo() {
  if (_biyik) return _biyik; const b = new Kalip();
  for (const i of [1, -1]) b.ekle(boru([[0, 0, 0], [0.05, 0.006, -0.012], [0.115, -0.018, -0.004], [0.165, -0.012, 0.012], [0.19, 0.03, 0.02], [0.172, 0.058, 0.02], [0.152, 0.048, 0.018]], q => 0.034 * (Math.sin(Math.min(1, q * 1.12 + 0.16) * Math.PI) ** 0.72 * 0.93 + 0.1) * (1 - q * 0.3), { boy: 24, cev: 9, yas: 0.8 }), { renk: 0x2a1610, oz: [0.5, 0, 0, DOKU.kil], m: yerlestir([0, 0, 0], [0, 0, 0], [i, 1, 1]) });
  b.ekle(top(0.02, 10, 7), { renk: 0x2a1610, oz: [0.5, 0, 0, DOKU.kil] });
  return (_biyik = b.bitir());
}
const BIYIK_YER = { firca: [0, 0.568, -0.225], fon: [0, 0.725, -0.262], tarak: [0, 0.512, -0.082] };
const KURE = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.35), yok = () => {};

function deri(iskelet, geo, malz, golge) {
  const m = new THREE.SkinnedMesh(geo, malz); m.bind(iskelet, new THREE.Matrix4()); m.boundingSphere = KURE; m.raycast = yok; m.receiveShadow = golge;
  // oyun bütün ağlara castShadow yazsa da yalnız gerçek gövde gölge atsın
  m.userData.golge = golge; Object.defineProperty(m, 'castShadow', { get: () => m.userData.golge, set() {} }); return m;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

export function karakterYap(id, era = 1) {
  if (!MODEL[id]) id = 'makas';
  const c = new Canlandirici(id), kok = new THREE.Group(); kok.name = 'karakter-' + id; c.kok = kok; kok.add(c.b.ezme);
  const g0 = geometri(id, era), govde = deri(c.iskelet, g0.govde, boya(), true), kilik = deri(c.iskelet, g0.kilik, boya(), true), cam = deri(c.iskelet, g0.kilik, camBoya(), false); cam.renderOrder = 5;
  const on1 = deri(c.iskelet, g0.govde, hayaletOn(), false), on2 = deri(c.iskelet, g0.kilik, hayaletOn(), false); on1.renderOrder = on2.renderOrder = 8; on1.visible = on2.visible = false;
  kok.add(govde, kilik, cam, on1, on2);
  const yildiz = new THREE.Mesh(yildizGeo(), boya()); yildiz.visible = false; yildiz.raycast = yok; kok.add(yildiz);
  const byk = c.ol.bicak ? null : new THREE.Mesh(biyikGeo(), boya()); if (byk) { const p = BIYIK_YER[id]; byk.position.set(p[0], p[1] - c.ol.basY, p[2]); byk.visible = false; byk.raycast = yok; c.b.bas.add(byk); }
  const elYer = new THREE.Group(); elYer.name = 'el'; kok.add(elYer);
  const buru = new THREE.Group(); c.b.burun.add(buru); if (id === 'fon') buru.position.set(0, 0.02, -0.24);
  let hay = null, by = 0, byV = 0, yA = 0, e0 = -1;
  const boyal = () => {
    const h = hay !== null, m = h ? hayaletBoya(hay) : boya();
    for (const x of [govde, kilik, yildiz, byk]) if (x) { x.material = m; x.renderOrder = h ? 9 : 0; }
    govde.userData.golge = kilik.userData.golge = govde.receiveShadow = kilik.receiveShadow = !h; on1.visible = on2.visible = h; cam.visible = !h && !!geometri(id, e0).cam;
  };
  const kr = {
    id, kok, canlandirici: c,
    get era() { return e0; },
    era(e) { if (e === e0 || !(e >= 0 && e <= 2)) return kr; e0 = e; c.era = e; const g = geometri(id, e); kilik.geometry = on2.geometry = g.kilik; if (g.cam) cam.geometry = g.cam; cam.visible = !!g.cam && hay === null; c.ucKoy(g.uc); c.kIlk = true; return kr; },
    hayalet(e) { hay = e === undefined ? null : e; boyal(); return kr; },
    guncelle(dt, d) {
      if (d.donus !== undefined) kok.rotation.y = d.donus;
      c.guncelle(dt, d); zaman.value = performance.now() / 1000 % 1000;
      const B = c.b; elYer.position.set(B.kalca.position.x, c.tasY * B.ezme.scale.y + B.kalca.position.y - c.ol.kalcaY, B.kalca.position.z + B.kalca.rotation.x * 0.8); elYer.rotation.set(B.kalca.rotation.x * 0.5, 0, B.kalca.rotation.z * 0.7);
      yA += ((d.carpildi && c.carT > 0.12 ? 1 : 0) - yA) * Math.min(1, dt * 12); yildiz.visible = yA > 0.03;
      if (yildiz.visible) { B.bas.updateWorldMatrix(true, false); _a.set(0, c.ol.goz[1] - c.ol.basY + 0.2, 0).applyMatrix4(B.bas.matrixWorld); kok.worldToLocal(_a); yildiz.position.set(_a.x, Math.max(_a.y, 0.3) + 0.12, _a.z); yildiz.rotation.y += dt * 4.2; yildiz.scale.setScalar(yA); }
      if (byk) { const h = d.duygu === 'biyik' ? 1 : 0; byV += (260 * (h - by) - 15 * byV) * Math.min(dt, 0.03); by += byV * Math.min(dt, 0.03); byk.visible = by > 0.05; if (byk.visible) { byk.scale.setScalar(Math.max(0.05, by)); byk.rotation.z = 0.06 * Math.sin(c.t * 11); } }
    },
    /** Yalnız bu örneğe ait bellek; paylaşılan geometriler kalır. */
    birak() { c.iskelet.dispose(); kok.removeFromParent(); }, yok() { kr.birak(); },
  };
  // era hem alan hem işlev: okumak için kr.eraNo
  Object.defineProperty(kr, 'eraNo', { get: () => e0 });
  kok.userData.el = elYer; kok.userData.burun = buru; kok.userData.bas = c.b.bas; kok.userData.boy = c.ol.boy || 1.15; kok.userData.karakter = kr;
  kr.era(era); kr.guncelle(0.016, { yerde: true }); return kr;
}

// ---------- portre ----------
let _pr = null;
/** Saydam zeminli büst portresi. secenek: { era, renderer, duygu } */
export async function portre(id, boyut = 256, { era = 1, renderer = null } = {}) {
  const R = renderer || (_pr ??= new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }));
  const once = renderer && { hedef: R.getRenderTarget(), ton: R.toneMapping, poz: R.toneMappingExposure, renk: new THREE.Color(), alfa: R.getClearAlpha() }; if (once) R.getClearColor(once.renk);
  if (!renderer) { R.setPixelRatio(1); R.setSize(boyut, boyut, false); }
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.setClearColor(0, 0);
  const s = new THREE.Scene(), oda = new RoomEnvironment(), pm = new THREE.PMREMGenerator(R), ort = pm.fromScene(oda, 0.03); s.environment = ort.texture; s.environmentIntensity = 0.62;
  const k = karakterYap(id, era), o = MODEL[id].olcu; for (let i = 0; i < 40; i++) k.guncelle(0.03, { yerde: true, konusma: 0 }); s.add(k.kok); k.kok.rotation.y = -0.32;
  const ana = new THREE.DirectionalLight(0xfff0dc, 2.6), dolgu = new THREE.DirectionalLight(0x9fc4ff, 0.7), arka = new THREE.DirectionalLight(0xffffff, 3); ana.position.set(-2, 3, -3); dolgu.position.set(3, 1, -2); arka.position.set(1.5, 2.5, 3); s.add(ana, dolgu, arka);
  const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 10), z = o.portreB / 2 / Math.tan(11 * Math.PI / 180); cam.position.set(0, o.portreY + 0.12, -z - 0.15); cam.lookAt(0, o.portreY, 0);
  let url;
  if (!renderer) { R.render(s, cam); url = R.domElement.toDataURL('image/png'); }
  else { // dışarıdan verilen çizici: hedefe çiz, piksel oku
    const h = new THREE.WebGLRenderTarget(boyut, boyut, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(boyut * boyut * 4); R.setRenderTarget(h); R.clear(); R.render(s, cam); R.readRenderTargetPixels(h, 0, 0, boyut, boyut, px);
    const t = document.createElement('canvas'); t.width = t.height = boyut; const x = t.getContext('2d'), im = x.createImageData(boyut, boyut), f = v => { v /= 255; return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); };
    for (let y = 0; y < boyut; y++) for (let i = 0; i < boyut; i++) { const a = ((boyut - 1 - y) * boyut + i) * 4, b = (y * boyut + i) * 4, al = px[a + 3] / 255 || 1; for (let q = 0; q < 3; q++) im.data[b + q] = f(Math.min(255, px[a + q] / al)); im.data[b + 3] = px[a + 3]; }
    x.putImageData(im, 0, 0); url = t.toDataURL('image/png'); h.dispose(); R.setRenderTarget(once.hedef); R.toneMapping = once.ton; R.toneMappingExposure = once.poz; R.setClearColor(once.renk, once.alfa);
  }
  k.birak(); ort.dispose(); pm.dispose(); oda.dispose(); return url;
}
/** Portreler bitince geçici çiziciyi kapat. */
export function portreBitir() { if (_pr) { _pr.dispose(); _pr.forceContextLoss(); _pr = null; } }
/** Oyundan tümüyle çıkarken paylaşılan geometrileri de boşalt. */
export function karakterBosalt() { geometriBosalt(); _yildiz?.dispose(); _biyik?.dispose(); _yildiz = _biyik = null; gugukBosalt(); }

import { gugukBosalt } from './karakter-guguk.js';
export { gugukYap, yumurtaYap } from './karakter-guguk.js';
