// Bölüm altyapısı: kurucu (builder) + çalışma zamanı. Bölüm dosyaları yalnız buradaki B ve ctx ile konuşur.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kati } from './fizik.js';
import { mat } from './malzeme.js';
import { esya } from './esya.js';

export const HEPSI = [0, 1, 2];
const erala = e => e === undefined || e === null ? HEPSI : Array.isArray(e) ? e : [e];
const geo = new Map(), kutuGeo = (w, h, d, r) => { const k = [w, h, d, r].map(v => v.toFixed(3)).join(); let g = geo.get(k); if (!g) { g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)); geo.set(k, g); } return g; };

// Sahnedeki bir parçanın tutamağı: görüntü + katı birlikte hareket eder
class Parca {
  constructor(gorseller, katilar, pos, donus) { this.gorseller = gorseller; this.katilar = katilar; this.pos = new THREE.Vector3(...pos); this.donus = donus; this.kd = katilar.map(k => [k.x - pos[0], k.y - pos[1], k.z - pos[2], k.donus - donus]); this.acik = true; }
  get mesh() { return this.gorseller[0]; }
  // pos: parçanın kendi başlangıç noktası (kutuda merkez, eşyada taban)
  tasi(x, y, z, donus = this.donus) {
    if (x === this.pos.x && y === this.pos.y && z === this.pos.z && donus === this.donus) return; this.pos.set(x, y, z); this.donus = donus; const c = Math.cos(donus), s = Math.sin(donus);
    for (const g of this.gorseller) { g.position.set(x, y, z); g.rotation.y = donus; }
    for (let i = 0; i < this.katilar.length; i++) { const d = this.kd[i]; this.katilar[i].tasi(x + d[0] * c + d[2] * s, y + d[1], z - d[0] * s + d[2] * c, donus + d[3]); }
  }
  goster(v) { for (const g of this.gorseller) g.visible = v; }
  kati(v) { for (const k of this.katilar) k.acik = v; }
  ac(v) { this.acik = v; this.goster(v); this.kati(v); }
}

export class Kurucu { // bölümün `kur(B)` fonksiyonuna verilen B
  constructor(fizik) {
    this.f = fizik; this.kok = new THREE.Group(); this.eralar = HEPSI.map(() => new THREE.Group()); this.kok.add(...this.eralar); this.sabitler = [];
    this.etkilesimler = []; this.plakalar = []; this.kontroller = []; this.bolgeler = []; this.dogus = [[0, 0.1, 6], [0, 0.1, 6], [0, 0.1, 6]]; this.dogusDonus = 0; this.dusmeY = -8; this.dilim = null; /* (z) => dilim no: uzun bölümlerde sabitler dilim dilim birleştirilir ki uzaktakiler gizlenebilsin (mesh.userData.dilim) */ this.cikisKutu = null;
  }
  era(i) { return this.eralar[i]; }
  // görsel ekle: her zamana bir kopya. sabit=true ise birleştirilir (sonradan oynatılamaz)
  gorsel(obj, { era, pos = [0, 0, 0], donus = 0, olcek = 1, sabit = false } = {}) {
    return erala(era).map((e, i) => { const o = i ? obj.clone() : obj; o.position.set(...pos); o.rotation.y = donus; o.scale.setScalar(olcek); this.eralar[e].add(o); if (sabit) this.sabitler.push([o, e]); return o; });
  }
  // pos: MERKEZ, boy: [en, yükseklik, derinlik]. hareketli: tasi() ile oynatılacaksa true
  kutu({ era, pos, boy, donus = 0, mat: m = 'ahsap', matAyar, yuvar = 0.12, hareketli = false, kati = true, golge = true, kaygan = false, yayli = 0, ad }) {
    const L = erala(era), g = kutuGeo(boy[0], boy[1], boy[2], yuvar), M = Array.isArray(m) ? m : L.map(() => m);
    const gor = L.map((e, i) => { const q = M[i % M.length], o = new THREE.Mesh(g, typeof q === 'string' ? mat(q, matAyar) : q); o.castShadow = golge; o.receiveShadow = true; o.position.set(...pos); o.rotation.y = donus; this.eralar[e].add(o); if (!hareketli) this.sabitler.push([o, e]); return o; });
    const k = kati ? [this.f.ekle(new Kati({ pos, boy, donus, eralar: L, ad }))] : []; for (const q of k) { q.kaygan = kaygan; q.yayli = yayli; } return new Parca(gor, k, pos, donus);
  }
  silindir({ era, pos, r, yuk, mat: m = 'ahsap', matAyar, rUst, dilim = 40, hareketli = false, kati = true, golge = true, kaygan = false, yayli = 0, ad }) {
    const L = erala(era), g = new THREE.CylinderGeometry(rUst ?? r, r, yuk, dilim), M = Array.isArray(m) ? m : L.map(() => m);
    const gor = L.map((e, i) => { const q = M[i % M.length], o = new THREE.Mesh(g, typeof q === 'string' ? mat(q, matAyar) : q); o.castShadow = golge; o.receiveShadow = true; o.position.set(...pos); this.eralar[e].add(o); if (!hareketli) this.sabitler.push([o, e]); return o; });
    const k = kati ? [this.f.ekle(new Kati({ tip: 'silindir', pos, boy: [r * 2, yuk, r * 2], r, eralar: L, ad }))] : []; for (const q of k) { q.kaygan = kaygan; q.yayli = yayli; } return new Parca(gor, k, pos, 0);
  }
  // yalnız çarpışma: tip 'kutu'|'silindir'|'rampa' (rampa yerel -Z yönünde yükselir). pos = MERKEZ
  kati({ era, tip = 'kutu', pos, boy, r, donus = 0, yayli = 0, kaygan = false, kameraGec = false, ad }) { const k = this.f.ekle(new Kati({ tip, pos, boy, r, donus, eralar: erala(era), ad })); k.yayli = yayli; k.kaygan = kaygan; k.kameraGec = kameraGec; return k; }
  // katalogdan eşya: pos = TABAN. kati: true → sınır kutusundan otomatik, veya [{pos(yerel merkez),boy,tip,r}] listesi
  esya(ad, { era, pos, donus = 0, olcek = 1, sabit = false, kati = false, secenek = {}, golge = true, ad: katiAd = ad } = {}) {
    const L = erala(era), gor = L.map(e => { const o = esya(ad, { era: e, ...secenek }); o.position.set(...pos); o.rotation.y = donus; o.scale.setScalar(olcek); if (golge) o.traverse(c => { if (c.isMesh && !c.material.transparent) c.castShadow = c.receiveShadow = true; }); this.eralar[e].add(o); if (sabit) this.sabitler.push([o, e]); return o; });
    let K = []; if (kati) {
      let liste = kati; if (kati === true) { const q = gor[0], r0 = q.rotation.y; q.rotation.y = 0; q.position.set(0, 0, 0); q.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(q), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); q.rotation.y = r0; q.position.set(...pos); liste = [{ pos: c.toArray(), boy: s.toArray() }]; }
      const c = Math.cos(donus), s = Math.sin(donus); K = liste.map(k => { const p = k.pos || [0, k.boy[1] / 2, 0]; return this.f.ekle(new Kati({ tip: k.tip || 'kutu', pos: [pos[0] + p[0] * c + p[2] * s, pos[1] + p[1], pos[2] - p[0] * s + p[2] * c], boy: k.boy, r: k.r, donus: donus + (k.donus || 0), eralar: L, ad: katiAd })); });
    }
    return new Parca(gor, K, pos, donus);
  }
  // E ile kullanılan şey. yazi: metin | (d,ctx)=>metin; kosul(d,ctx); eylem: host'a giden eylem adı; sure: basılı tutma (sn); tut: basılıyken {bas:true}, bırakınca {bas:false}
  etkilesim(o) { const e = { r: 1.9, sure: 0, tut: false, veri: null, ...o, eralar: erala(o.era), pos: new THREE.Vector3(...o.pos) }; this.etkilesimler.push(e); return e; }
  // basınca d.plaka[id] = üstündeki kişi sayısı (host hesaplar). Birden çok zamana sahip oyuncu ayrılınca `iz` sn basılı kalır
  plaka(o) { const e = { r: 1.2, iz: 10, ...o, eralar: erala(o.era), pos: new THREE.Vector3(...o.pos) }; this.plakalar.push(e); return e; }
  kontrol(o) { this.kontroller.push({ boy: [14, 8, 3], ...o, eralar: erala(o.era), no: this.kontroller.length + 1 }); } // {pos (kutu merkezi), boy, era, dogus:[x,y,z], donus}
  bolge(o) { const e = { ...o, eralar: erala(o.era), icinde: false }; this.bolgeler.push(e); return e; } // {pos, boy, era, gir(ctx), cik(ctx), kamera:{mesafe}} yalnız yerel oyuncu
  cikis(o) { this.cikisKutu = o; } // {pos (merkez), boy}: kosul(d) doğruyken herkes içindeyse sonraki bölüm
  bitir() { // sabitleri malzeme başına birleştir
    this.kok.updateMatrixWorld(true);
    const grup = new Map(); const al = (o, e) => { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.userData.birlestirme) { const g = o.geometry, imza = Object.keys(g.attributes).sort().join() + (g.index ? 'i' : ''), z = this.dilim ? this.dilim(o.matrixWorld.elements[14]) : 0, k = [e, z, o.material.uuid, o.castShadow, o.receiveShadow, imza].join('|'); let q = grup.get(k); if (!q) grup.set(k, q = { e, z, m: o.material, c: o.castShadow, r: o.receiveShadow, g: [], o: [] }); q.g.push(g.clone().applyMatrix4(o.matrixWorld)); q.o.push(o); } for (const c of o.children) al(c, e); };
    for (const [o, e] of this.sabitler) al(o, e);
    for (const q of grup.values()) { if (q.g.length < 2) continue; const g = mergeGeometries(q.g); if (!g) continue; const m = new THREE.Mesh(g, q.m); m.castShadow = q.c; m.receiveShadow = q.r; m.userData.gecici = true; m.userData.dilim = q.z; this.eralar[q.e].add(m); for (const o of q.o) { if (o.children.length) { o.geometry = BOS; } else o.removeFromParent(); } }
    this.sabitler.length = 0;
  }
  // paylaşılan şekiller de ekran kartından silinir; yeniden gerekirse three.js kendisi tekrar yükler (telefon belleği şişmesin)
  yok() { this.kok.removeFromParent(); this.kok.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh || o.isBatchedMesh) o.dispose(); o.userData.yok?.(); }); }
}
const BOS = new THREE.BufferGeometry(); BOS.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));

export const icinde = (p, k) => Math.abs(p.x - k.pos[0]) <= k.boy[0] / 2 && Math.abs(p.y + 0.5 - k.pos[1]) <= k.boy[1] / 2 && Math.abs(p.z - k.pos[2]) <= k.boy[2] / 2;
export const rasgele = t => () => { t |= 0; t = t + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
export const rolDagit = (idler, kay = 0) => { const D = { 1: [[0, 1, 2]], 2: [[0, 1], [2]], 3: [[0], [1], [2]], 4: [[0], [1], [1], [2]] }[Math.min(4, Math.max(1, idler.length))], r = {}; idler.forEach((id, i) => { r[id] = D[(i + kay) % D.length] ?? [1]; }); return r; };
