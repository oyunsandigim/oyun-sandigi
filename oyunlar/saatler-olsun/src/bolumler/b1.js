// Bölüm 1 — Tezgâh: (A) Kıl Ağacı, (B) Şifreli Kasa, (C) Ayna Lazeri
import * as THREE from 'three';
import { mat } from '../malzeme.js';
import { esya, RENKLER } from '../esya.js';
import { etiket, yaz, susluCerceve, renkliSekil } from '../esya-arac.js';
import { susle } from './b1-sus.js';
import { dukkan } from '../dekor-dukkan.js';
import * as PK from './b1-parkur.js';
const { SB, SC, KAY0, KAY1, KAYY } = PK;

const PI = Math.PI, YARI = PI / 2, sin = Math.sin, cos = Math.cos, mod = (a, n) => ((a % n) + n) % n;

// ---- ölçüler ----
export const AG = { x: 0, z: -14 }, UST = 8.6, ON = -19, ARKA = -33;   // ağaç, yığın yüksekliği, ön ve arka yüzü, kaydırağın sonu
const BUK_Y = [2, 3.7, 5.4, 7.1], BUK_AD = [0, 1, 2, 3];                              // bukle üst yüzleri
const ISTASYON = [[-4.6, -8.6], [-1.6, -7.8], [1.6, -7.8], [4.6, -8.6]];
const LIFT = { x: -4.7, z: -17.1 }, TUP = { x: 5, z: -17.4 }, TUP_UST = { x: 5, z: -23.5 }, KUM = { x: 0, z: -24.5 };
export const ARACLAR = ['makas', 'tarak', 'ustura', 'firca', 'sabun', 'biyik'];
const MUZE = [ // kayıp eserler: müze yanlış anlamış
  ['İki Bacaklı Isırgan', 'evcil değildir, ayırınca ısırır'], ['Kafa Tırmığı', 'kafa tarlasını sürmek için'], ['Kıl Kıran', 'çene çimi biçerdi, çok kızgın'],
  ['Köpük Kuyruğu', 'sahibi aranıyor: köpüklü bir hayvan'], ['Kaygan Taş', 'tutulamadığı için kaçmış'], ['Yüz Halısı', 'burnun altına serilirdi']];
const TUS = [[-4.1, -52], [0, -52], [4.1, -52], [-4.1, -56.2], [0, -56.2], [4.1, -56.2]].map(q => [q[0], q[1] + SB]);
const ESER = [[-5.4, -49.5, 1], [5.4, -58, 5], [-5.4, -53.7, 3], [5.4, -49.5, 0], [-5.4, -58, 4], [5.4, -53.7, 2]].map(q => [q[0], q[1] + SB, q[2]]); // [x, z, araç]
const NOT = [[-3.7, -55.5 + SB], [3.7, -55.5 + SB]], KASA = { z: -64.5 + SB };
const ISIN_Y = 1.35, KAYNAK = [-5.2, -71 + SC], AYNA = [[-5.2, -78 + SC], [5.2, -78 + SC], [5.2, -87 + SC], [0, -87 + SC]], ALICI = [0, -93.2 + SC], DOGRU = [1, 5, 7, 3]; // DOGRU: 45°'lik adım
const GUC = [5.2, -71.6 + SC], KAPAK = [-5.2, -87.5 + SC], KAPI_Z = -95 + SC, ASANSOR = { x: 0, z: -100 + SC };
const ALTIN = [{ era: 0, p: [-6.6, 0.4, -7.7] }, { era: 2, p: [0, 10.2, AG.z] }, { era: 1, p: [6.4, 0.4, -93.4 + SC] }];
const BIT = [[-2.6, -11.6], [2.6, -11.6], [2.9, -15.4]];
const LP = 13, LB = 2.6, LC = 3.6, LU = 3;   // tepsi: tur süresi, altta bekleme, çıkış, üstte bekleme

// ---- saf yardımcılar ----
const karistir = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const komsu = (a, b) => mod(a - b, 2) === 1;                                                  // 90° fark: zıplanabilir
export const zincir = c => [true, komsu(c[0], c[1]), komsu(c[1], c[2]), komsu(c[2], c[3]), mod(c[3], 4) === 1]; // son: bukle 4 rafa bakıyor mu
const lift = (t0, t) => { if (!t0) return 0; const f = mod(t - t0 + LB - 0.7, LP); const y = x => x * x * (3 - 2 * x); return f < LB ? 0 : f < LB + LC ? y((f - LB) / LC) : f < LB + LC + LU ? 1 : 1 - y((f - LB - LC - LU) / (LP - LB - LC - LU)); };
const kapakGerek = ctx => ctx.sahibi(1).length >= 2;

// Lazer: gerçek yansıma. Sonuç: noktalar, son durum ('alici'|'toz'|'sirt'|'bosluk'), değdiği aynalar
const yol = { n: 0, p: Array.from({ length: 10 }, () => [0, 0]), son: '', ayna: -1, degdi: [0, 0, 0, 0] };
export function isinYolu(d, Y = yol) {
  let [x, z] = KAYNAK, dx = 0, dz = -1; z -= 1; Y.n = 1; Y.p[0][0] = x; Y.p[0][1] = z; Y.son = 'bosluk'; Y.ayna = -1; Y.degdi.fill(0); let onceki = -1;
  for (let k = 0; k < 8; k++) {
    let en = 40, kim = -1; if (dx > 0.01) en = Math.min(en, (7.4 - x) / dx); if (dx < -0.01) en = Math.min(en, (-7.4 - x) / dx); if (dz > 0.01) en = Math.min(en, (-68.2 + SC - z) / dz); if (dz < -0.01) en = Math.min(en, (KAPI_Z - z) / dz);
    for (let i = 0; i < 4; i++) { if (i === onceki) continue; const ax = AYNA[i][0] - x, az = AYNA[i][1] - z, u = ax * dx + az * dz; if (u > 0.05 && u < en && Math.abs(ax * dz - az * dx) < 0.35) { en = u; kim = i; } }
    { const ax = ALICI[0] - x, az = ALICI[1] - z, u = ax * dx + az * dz; if (dz < -0.9 && u > 0 && u - 0.35 < en && Math.abs(ax * dz - az * dx) < 0.5) { en = u - 0.35; kim = 9; } }
    x += dx * en; z += dz * en; const q = Y.p[Y.n++]; q[0] = x; q[1] = z;
    if (kim < 0) return Y; if (kim === 9) { Y.son = 'alici'; return Y; }
    Y.ayna = kim; if (d.toz[kim]) { Y.son = 'toz'; return Y; }
    const a = d.ayna[kim] * PI / 4, nx = sin(a), nz = cos(a), c = dx * nx + dz * nz; if (c > -0.2) { Y.son = 'sirt'; return Y; }
    Y.degdi[kim] = 1; dx -= 2 * c * nx; dz -= 2 * c * nz; onceki = kim;
  } return Y;
}
const isinDeger = (Y, x, z, r) => { for (let i = 1; i < Y.n; i++) { const [ax, az] = Y.p[i - 1], [bx, bz] = Y.p[i], vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1e-6, u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L)); if (Math.hypot(x - ax - vx * u, z - az - vz * u) < r) return true; } return false; };

// ---- küçük görsel yardımcılar ----
const HM = {}; // yuvarlak numara rozeti: her yönden okunur
function rozet(no, renk, boy = 1) {
  const m = HM[no + renk] ||= new THREE.SpriteMaterial({ map: etiket('b1roz' + no + renk, 128, 128, (x, w) => { x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(64, 64, 47, 0, 7); x.fillStyle = renk; x.fill(); yaz(x, no, 64, 64, 78, '#fff', { kontur: '#1d1626', kw: 12 }); }).map, transparent: true, depthWrite: false, toneMapped: false });
  const s = new THREE.Sprite(m); s.scale.setScalar(boy); s.renderOrder = 4; return s;
}
const carpi = () => { const s = new THREE.Sprite(HM.x ||= new THREE.SpriteMaterial({ map: etiket('b1carpi', 128, 128, (x, w) => { for (const [r, k] of [['#fff', 40], ['#ff2f3d', 24]]) { x.strokeStyle = r; x.lineWidth = k; x.beginPath(); x.moveTo(32, 32); x.lineTo(96, 96); x.moveTo(96, 32); x.lineTo(32, 96); x.stroke(); } }).map, transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(0.95); s.renderOrder = 4; return s; };
// Şifre notunun yarısı: iğneli dev not kâğıdı, yarı 0: 1-2, yarı 1: 3-4
function notYap(renkler, yari) {
  const g = new THREE.Group(), W = 3.5, Y = 3.2, geo = new THREE.PlaneGeometry(W, Y, 10, 10), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / Y; p.setZ(i, y < -0.2 ? (y + 0.2) ** 2 * 3.2 : 0); } geo.computeVertexNormals();
  const m = etiket('b1not' + yari + renkler, 700, 640, (x, w, h) => {
    x.fillStyle = '#ffe25a'; x.fillRect(0, 0, w, h); const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(200,150,0,.3)'); q.addColorStop(0.15, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h);
    yaz(x, yari ? 'ŞİFRENİN SONU' : 'ŞİFRENİN BAŞI', w / 2, 104, 78, '#3a2a30', { en: w - 80 }); yaz(x, yari ? 'başı öbür notta' : 'kuşa söyleme! devamı öbür notta', w / 2, 172, 36, '#3a2a30', { kalin: 700, en: w - 80 });
    renkler.forEach((r, i) => { const cx = w * (0.28 + i * 0.44), cy = 350; renkliSekil(x, r, cx + 12, cy, 92); x.beginPath(); x.arc(cx - 96, cy - 88, 42, 0, 7); x.fillStyle = '#3a2a30'; x.fill(); yaz(x, yari * 2 + i + 1, cx - 96, cy - 88, 60, '#fff'); yaz(x, RENKLER.find(q => q.id === r).ad, cx, cy + 172, 66, '#3a2a30'); });
  }, { cift: true, puruz: 0.9 });
  const ek = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; g.add(o); }; ek(new THREE.BoxGeometry(W + 0.35, Y + 0.35, 0.14), mat('ahsap'), 0, 2.45, -0.1); ek(geo, m, 0, 2.45, 0.02); for (const s of [-1, 1]) ek(new THREE.CylinderGeometry(0.1, 0.12, 4, 10), mat('plastik', { renk: '#e5383b' }), s * 1.3, 2, -0.24); ek(new THREE.SphereGeometry(0.2, 16, 12), mat('plastik', { renk: '#e5383b' }), 0, 3.8, 0.16); return g;
}
// Yazılı levha: çerçeve + iki direk
function levha(B, era, [x, y, z], donus, w, h, anahtar, ciz, { ayak = 1.1, isik = false } = {}) {
  const g = new THREE.Group(), ek = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; g.add(o); };
  const C = mat(['ceviz', 'plastik', 'plastik'][era], [undefined, { renk: '#e5383b' }, { renk: '#1c2a52' }][era]), D = mat(['pirinc', 'krom', 'krom'][era]);
  ek(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.16), C, 0, ayak + h / 2, 0); for (const s of [-1, 1]) if (ayak) { ek(new THREE.CylinderGeometry(0.09, 0.09, ayak + h, 12), D, s * (w / 2 - 0.3), (ayak + h) / 2, -0.12); ek(new THREE.CylinderGeometry(0.34, 0.4, 0.14, 20), D, s * (w / 2 - 0.3), 0.07, -0.12); }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), etiket(anahtar, Math.round(w * 190), Math.round(h * 190), ciz, isik ? { tur: 'isik', isima: 1 } : { puruz: 0.8 })); o.position.set(0, ayak + h / 2, 0.09); g.add(o);
  return B.gorsel(g, { era, pos: [x, y, z], donus })[0];
}
const TAKIM = [['#fff3d6', '#6b2d16'], ['#fffdf7', '#d62839'], ['#0c1836', '#8ff3ff']];
const zeminK = (x, w, h, era) => { x.fillStyle = TAKIM[era][0]; x.fillRect(0, 0, w, h); if (era === 0) susluCerceve(x, w, h, TAKIM[0][1], 16); else { x.strokeStyle = TAKIM[era][1]; x.lineWidth = 7; x.beginPath(); x.roundRect(14, 14, w - 28, h - 28, 22); x.stroke(); } };

// Bit: şapkalı minik haydut
function bitYap() {
  const g = new THREE.Group(), K = mat('plastik', { renk: '#7a4a2c', puruz: 0.35 }), B = mat('plastik', { renk: '#fff' }), S = mat('plastik', { renk: '#1d1626' }), ek = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; }, k = new THREE.SphereGeometry(1, 16, 12), c = new THREE.CapsuleGeometry(0.05, 0.3, 4, 8);
  ek(k, K, 0, 0.5, -0.15, 0.48, 0.4, 0.6); ek(k, K, 0, 0.68, 0.42, 0.32, 0.3, 0.3); for (const s of [-1, 1]) { ek(k, B, s * 0.15, 0.82, 0.62, 0.13, 0.15, 0.1); ek(k, S, s * 0.13, 0.82, 0.71, 0.055, 0.07, 0.04); for (let i = 0; i < 3; i++) { const o = ek(c, S, s * 0.5, 0.26, -0.4 + i * 0.33); o.rotation.z = s * 0.7; } }
  ek(new THREE.CylinderGeometry(0.2, 0.22, 0.26, 16), S, 0, 1.08, 0.4); ek(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 18), S, 0, 0.96, 0.4); return g;
}

// host'a özel, eşitlenmeyen anlık bellek
let H = { zemin: {}, zap: {}, bitT: 0, kirT: 0, kor: {} };

export default {
  no: 1, ad: 'Tezgâh', alt: 'Bir kıl, bir kasa, bir de gıdıklayan lazer', muzik: 'ana', giris: ['usta_bolum1'], kamera: { mesafe: 7.6 }, isik: { bolum: 1 },
  // parkurlar için uzatılmış dükkân
  dekor(e) { const g = dukkan(e, { uc: -184 }).grup; g.name = 'dekor'; g.traverse(x => { if (x.isMesh && !x.userData.canli) x.updateMatrix(); }); g.userData.sil = () => { g.traverse(x => x.geometry?.dispose()); for (const k of g.userData.kaynak || []) k.dispose(); }; return g; },

  baslangic(ctx) {
    const r = ctx.rasgele(11); H = { zemin: {}, zap: {}, bitT: 0, kirT: 0, kor: {} };
    let cev; do cev = BUK_AD.map(() => r() * 4 | 0); while (zincir(cev).filter(Boolean).length > 2 || cev[3] === 1);
    const arac = karistir([0, 1, 2, 3, 4, 5], r), sira = karistir([0, 1, 2, 3, 4, 5], r).slice(0, 4);
    const ayna = DOGRU.map((a, i) => i === 1 ? 7 : mod(a - 1 - (r() * 3 | 0), 8)); // 2. ayna başta Gelecek'teki oyuncuya bakar
    return { dok: 0, cev, tup: 0, lift: [0, 0, 0], bit: null, bitN: 0, arac, sira, giris: [], sonuc: null, yan: 0, kilit: 0, okundu: 0, muze: 0, kasa: 0, ayna, toz: [1, 1, 1, 1], kir: 0, kapi: 0, altin: 0, pA: 0, pB: 0, pom: [0, 0, 0], pomI: [0, 0, 0] };
  },

  // =============================== SAHNE ===============================
  kur(B, ctx) {
    const v = { aci: [0, 0, 0, 0], ayAci: [0, 0, 0, 0], buyu: 0, kasa: 0, kapi: 0, tup: 0, ilk: true, m: new THREE.Matrix4(), q: new THREE.Vector3() };
    B.dogus = [[0, 0.1, 6.5], [0, 0.1, 6.5], [0, 0.1, 6.5]]; B.dusmeY = -6; B.dilim = bolgeNo; v.B = B;
    const ZEMIN = ['ceviz', 'fayans', 'plastik'];
    // zemin parçaları (her zamana kendi kaplaması)
    for (const [z1, z2, y] of [[12, ON, 0], [KAY1 + 1, -66.5 + SB, 0], [-66.5 + SC, -96.9 + SC, 0], [-103.1 + SC, -105 + SC, 0]]) B.kutu({ pos: [0, y - 0.6, (z1 + z2) / 2], boy: [16, 1.2, z1 - z2], mat: [mat('ceviz'), mat('fayans'), mat('mermer', { renk: '#46548c', puruz: 0.18 })], yuvar: 0.2 });
    for (const s of [-1, 1]) B.kutu({ pos: [s * 5.55, -0.6, -100 + SC], boy: [4.9, 1.2, 6.2], mat: [mat('ceviz'), mat('fayans'), mat('mermer', { renk: '#46548c', puruz: 0.18 })], yuvar: 0.1 });
    // yan korkuluk: yürürken düşülmez, zıplayan düşer
    for (const s of [-1, 1]) for (const [z1, z2, y] of [[12, ON, 0], [ON, ARKA, UST], [KAY1 + 0.5, -66.5 + SB, 0], [-66.5 + SC, -105 + SC, 0]]) { B.kutu({ pos: [s * 7.75, y + 0.24, (z1 + z2) / 2], boy: [0.3, 0.5, z1 - z2], mat: [mat('pirinc'), mat('plastik', { renk: '#e5383b' }), mat('krom')], yuvar: 0.1 }); }

    // ---- karşılama: üç zaman, üç tabela ----
    levha(B, 0, [-4.6, 0, -2.6], 0.4, 3.4, 2, 'b1hos0', (x, w, h) => { zeminK(x, w, h, 0); yaz(x, 'HOŞ GELDİNİZ', w / 2, 78, 66, '#6b2d16', { en: w - 90 }); yaz(x, 'AYNI YER…', w / 2, 188, 112, '#b3271c', { en: w - 90 }); yaz(x, 'gerisi öbür zamanlarda yazıyor. Sor!', w / 2, 298, 38, '#6b2d16', { kalin: 700, en: w - 80 }); });
    levha(B, 1, [-4.6, 0, -2.6], 0.4, 3.4, 2, 'b1hos1', (x, w, h) => { zeminK(x, w, h, 1); yaz(x, 'HOŞ GELDİN CANIM', w / 2, 78, 60, '#23202a', { en: w - 90 }); yaz(x, '…ÜÇ ZAMAN…', w / 2, 188, 108, '#2563d9', { en: w - 90 }); yaz(x, 'tabelanı arkadaşlarınla karşılaştır', w / 2, 298, 38, '#23202a', { kalin: 700, en: w - 80 }); });
    levha(B, 2, [-4.6, 0, -2.6], 0.4, 3.4, 2, 'b1hos2', (x, w, h) => { zeminK(x, w, h, 2); yaz(x, 'HOŞ-GEL-DİN İNSAN', w / 2, 78, 58, '#8ff3ff', { en: w - 90 }); yaz(x, '…ÇENENİ YORACAKSIN!', w / 2, 188, 90, '#ff7ad9', { en: w - 80 }); yaz(x, 'cümlenin başı geçmişte kaldı', w / 2, 298, 38, '#8ff3ff', { kalin: 700, en: w - 80 }); }, { isik: true });

    // ---- A: saksı, filiz, çalı, ağaç ----
    B.esya('saksi', { pos: [AG.x, 0, AG.z], sabit: true, kati: [{ tip: 'silindir', pos: [0, 0.8, 0], boy: [3.1, 1.62, 3.1], r: 1.55 }] });
    v.filiz = B.esya('filiz', { era: 0, pos: [AG.x, 1.5, AG.z] }); v.cali = B.esya('cali', { era: 1, pos: [AG.x, 1.45, AG.z], olcek: 1 });
    v.agac = B.esya('kil_agaci', { era: 2, pos: [AG.x, 1.45, AG.z], secenek: { yuk: 8.7 }, kati: [{ tip: 'silindir', pos: [0, 4.25, 0], boy: [2.1, 8.5, 2.1], r: 1.05 }] }); v.agac.katilar[0].kameraGec = true;
    v.caliKati = B.kati({ era: 1, tip: 'silindir', pos: [AG.x, 2.4, AG.z], boy: [2.4, 2, 2.4], r: 1.2, kameraGec: true });
    v.buk = []; v.mini = []; v.bRoz = []; v.xRoz = [];
    BUK_AD.forEach(i => {
      const R = RENKLER[i].renk, p = B.esya('bukle', { era: 2, ad: 'bukle' + i, pos: [AG.x, BUK_Y[i] - 0.5, AG.z], secenek: { uzunluk: 2.7, en: 2.1, renk: '#e08a3e', bigudi: R }, kati: [{ pos: [2.3, 0.27, 0], boy: [2.7, 0.46, 2.15] }] }); p.katilar[0].kameraGec = true;
      const r = rozet(i + 1, R, 1.15); r.position.set(4.25, 0.1, 0); p.mesh.add(r); v.buk.push(p); { const X = carpi(); B.era(2).add(X); v.xRoz.push(X); }
      const m = B.esya('bukle', { era: 1, pos: [AG.x, 1.75 + i * 0.6, AG.z], olcek: 0.5, secenek: { uzunluk: 3.7, en: 1.5, renk: '#e08a3e', bigudi: R } }), q = rozet(i + 1, R, 1.3); q.position.set(5.3, 0.4, 0); m.mesh.add(q); v.mini.push(m);
      // Şimdi: tarak düğmeleri
      const [x, z] = ISTASYON[i]; B.silindir({ era: 1, pos: [x, 0.45, z], r: 0.62, rUst: 0.5, yuk: 0.9, mat: 'seramik' }); const t = B.esya('tus', { era: 1, pos: [x, 0.88, z], secenek: { simge: 'tarak', renk: RENKLER[i].id } }); v['ts' + i] = t.mesh.userData.parca.ust; const n = rozet(i + 1, R, 0.8); n.position.set(x, 2.1, z); B.gorsel(n, { era: 1, pos: [x, 2.05, z] });
      B.etkilesim({ era: 1, pos: [x, 0.6, z], r: 1.75, yazi: `${i + 1}. bukleyi çevir`, eylem: 'cevir', veri: i, ara: 0.38, kosul: d => d.dok, yaziY: 2.1 });
    });
    // sıçrama yolu: noktalar (yalnız Gelecek)
    v.nokta = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), mat('neon', { renk: '#5dff8f', isima: 1.6 }), 5 * 7); v.nokta.frustumCulled = false; v.nokta.userData.birlestirme = false; B.gorsel(v.nokta, { era: 2 });

    // iksir masası
    B.silindir({ era: 0, pos: [4.6, 0.5, 1.5], r: 0.8, rUst: 0.7, yuk: 1, mat: 'ceviz' }); v.iksir = B.esya('iksir', { era: 0, pos: [4.6, 1, 1.5], olcek: 1.25 }); v.okI = B.esya('ok_isareti', { era: 0, pos: [4.6, 2.6, 1.5], olcek: 0.7 }); v.okS = B.esya('ok_isareti', { era: 0, pos: [AG.x, 3.6, AG.z] });
    B.etkilesim({ era: 0, pos: [4.6, 1, 1.5], r: 2.1, yazi: 'Saç iksirini al', eylem: 'iksirAl', kosul: (d, c) => !d.dok && !Object.values(d.tasi).includes('iksir') });
    B.etkilesim({ era: 0, pos: [AG.x, 1.2, AG.z + 1], r: 2.7, yazi: 'İksiri dök', eylem: 'dok', kosul: (d, c) => !d.dok && d.tasi[c.ben.id] === 'iksir', yaziY: 1.6 });
    // bit nöbeti (Geçmiş)
    v.bit = B.gorsel(bitYap(), { era: 0, pos: [0, -20, 0] })[0]; BIT.forEach(([x, z], i) => B.etkilesim({ era: 0, pos: [x, 0.5, z], r: 2.3, yazi: 'Biti kışkışla!', eylem: 'kis', veri: i, kosul: d => d.bit?.i === i }));

    // yığın (herkesin önündeki duvar)
    const YM = [[mat('ceviz'), mat('havlu', { renk: '#f5efe4' }), mat('krom')], [mat('deri', { renk: '#7a2c22' }), mat('havlu', { renk: '#ff7a6b' }), mat('plastik', { renk: '#1c2a52' })], [mat('ahsap', { renk: '#b98145' }), mat('havlu', { renk: '#ffffff' }), mat('plastik', { renk: '#e7eefb', puruz: 0.2 })], [mat('deri', { renk: '#2f4a3a' }), mat('havlu', { renk: '#7fb4e8' }), mat('plastik', { renk: '#27377a' })]];
    for (let i = 0; i < 4; i++) B.kutu({ pos: [(i % 2 ? 0.12 : -0.1), UST / 4 * (i + 0.5), (ON + ARKA) / 2], boy: [15.9, UST / 4 - 0.03, ON - ARKA - (i === 3 ? 0 : 0.3 - i * 0.1)], mat: YM[i], yuvar: 0.42, kati: false });
    B.kati({ pos: [0, UST / 2, (ON + ARKA) / 2], boy: [16, UST, ON - ARKA] });

    // tepsi asansör
    v.lift = [0, 1, 2].map(e => { const p = B.esya('cekmece_asansor', { era: e, ad: 'tepsi' + e, pos: [LIFT.x, -0.12, LIFT.z], secenek: { en: 3.4, derin: 3.4 }, kati: [{ pos: [0, 0.25, 0], boy: [3.4, 0.5, 3.4] }] }); for (const k of p.katilar) k.kameraGec = true; return p; });
    // kumanda ve tüp
    B.silindir({ era: 2, pos: [KUM.x, UST + 0.45, KUM.z], r: 0.75, rUst: 0.6, yuk: 0.9, mat: 'krom' }); v.kum = B.esya('kumanda', { era: 2, pos: [KUM.x, UST + 0.95, KUM.z], olcek: 1.4 }); v.okK = B.esya('ok_isareti', { era: 2, pos: [KUM.x, UST + 3, KUM.z], olcek: 0.8 });
    B.etkilesim({ era: 2, pos: [KUM.x, UST + 0.9, KUM.z], r: 2.1, yazi: 'Merdiven kumandasını al', eylem: 'kumAl', kosul: d => !d.tup && !Object.values(d.tasi).includes('kumanda') });
    v.tupU = B.esya('zaman_tupu', { era: 2, pos: [TUP_UST.x, UST, TUP_UST.z], sabit: false, kati: [{ tip: 'silindir', pos: [0, 2, 0], boy: [2, 4, 2], r: 1 }] });
    B.etkilesim({ era: 2, pos: [TUP_UST.x, UST + 0.8, TUP_UST.z + 1], r: 2.4, yazi: 'Kumandayı tüpe at', eylem: 'tupe', kosul: (d, c) => !d.tup && d.tasi[c.ben.id] === 'kumanda' });
    v.tupA = B.esya('zaman_tupu', { era: [0, 1], pos: [TUP.x, 0, TUP.z], kati: [{ tip: 'silindir', pos: [0, 2, 0], boy: [2, 4, 2], r: 1 }] });
    v.kumA = B.esya('kumanda', { era: [0, 1], pos: [TUP.x - 1.6, 0.35, TUP.z + 1.5], olcek: 1.5 }); v.okA = B.esya('ok_isareti', { era: [0, 1], pos: [TUP.x - 1.6, 2.4, TUP.z + 1.5], olcek: 0.8 });
    for (const e of [0, 1]) B.etkilesim({ era: e, pos: [TUP.x - 1.6, 0.8, TUP.z + 1.5], r: 2.3, yazi: 'Kırmızı düğmeye bas!', eylem: 'liftAc', veri: e, kosul: d => d.tup && !d.lift[e] });
    // kaydırağın kapısı: kumanda yollanmadan geçilmez
    v.ip = B.kutu({ pos: [0, UST + 0.75, ARKA + 1.2], boy: [15.4, 0.22, 0.22], mat: [mat('kadife'), mat('plastik', { renk: '#ffc42e' }), mat('neon', { renk: '#ff3fb4', isima: 1.6 })], hareketli: true, kati: false }); v.ipK = B.kati({ pos: [0, UST + 2.5, ARKA + 1.2], boy: [16, 5, 0.3], kameraGec: true });
    B.kontrol({ pos: [0, UST + 2, -25], boy: [15, 5, 11], dogus: [0, UST + 0.1, -29] }); v.bay = [B.esya('kontrol_noktasi', { pos: [-6.6, UST, -21] })];

    PK.kur1(B, v);
    // kaydırak: ustura kayışı / sabunlu havlu / ışıklı oluk
    const KB = [9, KAYY, KAY0 - KAY1], kz = (KAY0 + KAY1) / 2, egim = Math.atan2(KAYY, KB[2]), uz = Math.hypot(KAYY, KB[2]), kay = B.kati({ tip: 'rampa', pos: [0, KAYY / 2, kz], boy: KB, donus: PI, kaygan: true, ad: 'kaydirak' }); kay.kameraGec = false;
    for (const s of [-1, 1]) { B.kati({ tip: 'rampa', pos: [s * 4.75, KAYY / 2 + 0.6, kz], boy: [0.5, KAYY, KB[2]], donus: PI }).kameraGec = true; }
    [[mat('deri', { renk: '#8a3b22' }), mat('pirinc')], [mat('sabun', { renk: '#bfe6ff', puruz: 0.12 }), mat('plastik', { renk: '#ffffff' })], [mat('plastik', { renk: '#27377a', puruz: 0.12 }), mat('neon', { renk: '#2fd6ff', isima: 1.5 })]].forEach(([a, b], e) => {
      const g = new THREE.Group(), p = (w, h, x, y, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, uz), m); o.position.set(x, y, 0); o.castShadow = o.receiveShadow = true; g.add(o); }; p(9.1, 0.5, 0, -0.25, a); p(0.5, 0.75, -4.75, 0.2, b); p(0.5, 0.75, 4.75, 0.2, b); for (const x of [-2.2, 2.2]) p(0.22, 0.05, x, 0.015, b); g.rotation.x = 0; const d = new THREE.Group(); g.rotation.x = -egim; d.add(g); B.gorsel(d, { era: e, pos: [0, KAYY / 2, kz], sabit: true });
    });
    B.bolge({ pos: [0, 5, -13], boy: [16, 14, 12], era: 2, kamera: { mesafe: 10 } }); B.bolge({ pos: [0, 7, kz], boy: [16, 14, 14], kamera: { mesafe: 9 } });

    // ---- B: kasa ----
    B.kontrol({ pos: [0, 2, -48 + SB], boy: [15, 6, 4], dogus: [0, 0.1, -49 + SB] }); v.bay.push(B.esya('kontrol_noktasi', { pos: [-6.6, 0, -46.8 + SB] }));
    // kemerli para kapısı, üstünde yazar kasa
    { const z = KASA.z, M = [mat('ceviz'), mat('boya', { renk: '#3f8f86' }), mat('plastik', { renk: '#27377a', puruz: 0.25 })], M2 = [mat('pirinc'), mat('krom'), mat('krom')], M3 = [mat('deri', { renk: '#7a1f34' }), mat('plastik', { renk: '#f7f2e6' }), mat('plastik', { renk: '#e7eefb', puruz: 0.2 })];
      for (const s of [-1, 1]) { B.kutu({ pos: [s * 5.4, 2.4, z], boy: [5.2, 4.8, 3], mat: M, yuvar: 0.25 }); B.kutu({ pos: [s * 5.4, 2.5, z + 1.52], boy: [4.2, 3.6, 0.2], mat: M3, yuvar: 0.1, kati: false }); B.kutu({ pos: [s * 2.95, 2.3, z + 0.1], boy: [0.5, 4.6, 3.3], mat: M2, yuvar: 0.12, kati: false }); B.kati({ pos: [s * 5.4, 11, z], boy: [5.2, 12.6, 2.6], kameraGec: true }); }
      B.kutu({ pos: [0, 4.95, z], boy: [16, 0.7, 3.6], mat: M2, yuvar: 0.2 }); B.kati({ pos: [0, 11, z], boy: [16, 11.4, 2.6], kameraGec: true });
      v.kasaE = B.esya('kasa', { pos: [0, 5.28, z - 0.1], olcek: 1.35 }); v.kepenk = B.kutu({ pos: [0, 2.3, z + 0.3], boy: [5.5, 4.6, 0.5], mat: M3, yuvar: 0.12, hareketli: true, kati: false }); v.kasaKati = B.kati({ pos: [0, 2.4, z], boy: [6, 4.8, 1.6] });
      const yz = ['ŞİFREYİ GİR|4 tuş, doğru sıra', 'KASA KİLİTLİ|şifre: iki notta', 'GİRİŞ KAPALI|önce müzeyi gez'];
      v.kepenk.gorseller.forEach((g, e) => { const [a, b] = yz[e].split('|'), o = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.5), etiket('b1kep' + e, 768, 250, (x, w, h) => { zeminK(x, w, h, e); yaz(x, a, w / 2, 98, 92, TAKIM[e][1], { en: w - 90 }); yaz(x, b, w / 2, 186, 46, TAKIM[e][1], { kalin: 700, en: w - 90 }); }, e === 2 ? { tur: 'isik' } : {})); o.position.set(0, -0.7, 0.27); g.add(o); });
      v.lamba = []; v.kepenk.gorseller.forEach((g, e) => { for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), LAMBA.kapali); o.scale.z = 0.5; o.position.set(-1.65 + i * 1.1, 1.05, 0.3); const c = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.07, 8, 28), M2[e]); c.position.copy(o.position); g.add(o, c); v.lamba.push(o); } });
      v.kasaCiz = k => { v.kepenk.tasi(0, 2.3 + Math.min(1, k * 1.1) ** 2 * 4.2, z + 0.3); v.kepenk.goster(k < 0.92); for (const g of v.kasaE.gorseller) { const q = g.userData.parca; q.cekmece.position.z = Math.min(1, k * 1.6) * 1.8; q.kol.rotation.x = sin(Math.min(1, k * 2) * PI) * 1.1; } }; }
    v.e3 = new THREE.Euler(); v.para = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 18), mat('altin'), 60); v.para.frustumCulled = false; v.para.castShadow = true; B.kok.add(v.para);
    v.tus = TUS.map(([x, z], i) => { const p = B.esya('tus', { era: 0, ad: 'tus_' + i, pos: [x, 0, z], olcek: 2.1, secenek: { simge: ARACLAR[i] }, kati: [{ tip: 'silindir', pos: [0, 0.45, 0], boy: [2.3, 0.9, 2.3], r: 1.15 }] }); p.ust = p.mesh.userData.parca.ust; p.iner = 0; return p; });
    v.notKur = d => { // şifre tohuma bağlı: durum gelince kurulur
      const ad = d.sira.map(a => RENKLER[d.arac[a]].id); v.notAnahtar = ad.join() + d.arac.join(); for (const o of v.gecici || []) o.removeFromParent(); const G = v.gecici = [], ek = (o, e, x, y, z, r, s = 1) => { o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); B.era(e).add(o); G.push(o); };
      NOT.forEach(([x, z], i) => ek(notYap(ad.slice(i * 2, i * 2 + 2), i), 1, x, 0, z, x < 0 ? 0.3 : -0.3));
      ESER.forEach(([x, z, a]) => { const o = esya('muze_etiketi', { baslik: MUZE[a][0], alt: MUZE[a][1], renk: RENKLER[d.arac[a]].id, ustsatir: 'KAYIP ESER' }); ek(o, 2, x, 0, z, x < 0 ? 0.6 : -0.6, 1.15); });
    };
    for (const [x, z] of ESER) B.kati({ era: 2, tip: 'silindir', pos: [x, 0.8, z], boy: [1.3, 1.6, 1.3], r: 0.65, kameraGec: true });
    for (const [x, z] of NOT) B.kati({ era: 1, pos: [x, 1, z], boy: [2.6, 2, 0.5], donus: x < 0 ? 0.3 : -0.3, kameraGec: true });

    PK.kur2(B, v);
    // ---- C: ayna lazeri ----
    B.kontrol({ pos: [0, 2, -69 + SC], boy: [15, 6, 4], dogus: [0, 0.1, -68.6 + SC] }); v.bay.push(B.esya('kontrol_noktasi', { pos: [-6.9, 0, -68 + SC] }));
    v.kaynak = B.esya('lazer_kaynagi', { era: 2, pos: [KAYNAK[0], 0, KAYNAK[1]], donus: PI, kati: [{ tip: 'silindir', pos: [0, 1, 0], boy: [1.4, 2, 1.4], r: 0.7 }] });
    v.alici = B.esya('lazer_alici', { era: 2, pos: [ALICI[0], 0, ALICI[1]], kati: [{ tip: 'silindir', pos: [0, 1, 0], boy: [1.4, 2.2, 1.4], r: 0.7 }] });
    v.ayna = AYNA.map(([x, z], i) => {
      const R = RENKLER[i].renk, p = B.esya('ayna_ayakli', { pos: [x, 0, z], olcek: 1, secenek: {}, kati: [{ tip: 'silindir', pos: [0, 1.1, 0], boy: [1.3, 2.2, 1.3], r: 0.65 }] }); for (const k of p.katilar) k.kameraGec = true;
      for (const e of [0, 1, 2]) B.gorsel(rozet(i + 1, R, 0.95), { era: e, pos: [x, 2.95, z] });
      B.etkilesim({ era: 0, pos: [x, 0.8, z], r: 2.3, yazi: `${i + 1}. aynayı çevir`, eylem: 'ayna', veri: i, ara: 0.3, kosul: d => !d.kapi, yaziY: 1.6 });
      B.etkilesim({ era: 1, pos: [x, 0.8, z], r: 2.3, yazi: 'Silmek için basılı tut', eylem: 'sil', veri: i, sure: 1.1, kosul: d => d.toz[i], yaziY: 1.6 }); return p;
    });
    const IK = [new THREE.MeshBasicMaterial({ color: '#fff0f2', toneMapped: false }), ...[0.6, 0.2].map(o => new THREE.MeshBasicMaterial({ color: '#ff1f4b', transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))], YER = etiket('b1yer', 64, 8, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,40,80,0)'); g.addColorStop(0.5, 'rgba(255,70,100,.75)'); g.addColorStop(1, 'rgba(255,40,80,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, { tur: 'holo' });
    v.isin = []; for (let i = 0; i < 9; i++) { const L = IK.map((m, k) => { const o = new THREE.Mesh(SIL, m); o.renderOrder = 3 + k; return o; }), y = new THREE.Mesh(YERG, YER); y.renderOrder = 2; L.push(y); B.era(2).add(...L); v.isin.push(L); }
    v.uc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), mat('neon', { renk: '#ffb0c0', isima: 3 })); B.era(2).add(v.uc);
    const sicak = etiket('b1sicak', 128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,170,60,.95)'); g.addColorStop(0.5, 'rgba(255,90,30,.45)'); g.addColorStop(1, 'rgba(255,60,20,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, { tur: 'holo', cift: true });
    v.sicak = AYNA.map(([x, z]) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), sicak); o.position.set(x, ISIN_Y, z); B.era(1).add(o); return o; });
    v.guc = B.esya('plaka', { era: 2, pos: [GUC[0], 0, GUC[1]], secenek: { simge: 'simsek' }, kati: [{ tip: 'silindir', pos: [0, 0.1, 0], boy: [2.6, 0.24, 2.6], r: 1.3 }] }); B.plaka({ id: 'guc', era: 2, pos: [GUC[0], 0.2, GUC[1]], r: 1.35, iz: 12 });
    v.kapakP = B.esya('plaka', { era: 1, pos: [KAPAK[0], 0, KAPAK[1]], secenek: {}, kati: [{ tip: 'silindir', pos: [0, 0.1, 0], boy: [2.6, 0.24, 2.6], r: 1.3 }] }); B.plaka({ id: 'kapak', era: 1, pos: [KAPAK[0], 0.2, KAPAK[1]], r: 1.35, iz: 12 });
    v.kapak = B.kutu({ era: 2, pos: [ALICI[0], ISIN_Y, ALICI[1] + 0.75], boy: [1.9, 1.9, 0.16], mat: mat('krom'), hareketli: true, kati: false });
    v.kapiE = B.esya('kapi', { pos: [0, 0, KAPI_Z] }); v.kapiCiz = k => { for (const g of v.kapiE.gorseller) { g.userData.ac(k * k * (3 - 2 * k)); g.userData.yak(k > 0.02 ? 1 : 0); } };
    for (const s of [-1, 1]) { B.kutu({ pos: [s * 5.65, 2.2, KAPI_Z], boy: [4.7, 4.4, 0.9], mat: [mat('ceviz'), mat('boya', { renk: '#3f8f86' }), mat('plastik', { renk: '#27377a', puruz: 0.25 })], yuvar: 0.25 }); B.kutu({ pos: [s * 5.65, 4.5, KAPI_Z], boy: [4.9, 0.3, 1.2], mat: [mat('pirinc'), mat('krom'), mat('krom')], yuvar: 0.12 }); B.kati({ pos: [s * 5.65, 10, KAPI_Z], boy: [4.7, 11, 0.7], kameraGec: true }); }
    v.kapiK = B.kati({ pos: [0, 5, KAPI_Z], boy: [16, 10, 0.8] });
    B.bolge({ pos: [GUC[0], 2, GUC[1]], boy: [4, 5, 4], era: 2, kamera: { mesafe: 11 } });
    v.as = B.esya('cekmece_asansor', { ad: 'cikis', pos: [ASANSOR.x, -0.12, ASANSOR.z], kati: [{ pos: [0, 0.25, 0], boy: [6, 0.5, 6] }] });
    B.cikis({ pos: [ASANSOR.x, 2, ASANSOR.z], boy: [5.8, 6, 5.8], kosul: d => d.kapi });
    // altın teller
    v.altin = ALTIN.map(a => { const p = B.esya('altin_sakal_teli', { era: a.era, pos: a.p }); p.y0 = a.p[1]; return p; });
    v.sus = susle(B, ctx, { levha, zeminK, rozet });
    return v;
  },

  // =============================== GÖRÜNTÜ ===============================
  guncelle(v, d, c, dt, t, ctx) {
    const yk = k => v.ilk ? 1 : 1 - Math.exp(-k * dt), git = (a, b, hiz) => v.ilk ? b : a + Math.max(-hiz * dt, Math.min(hiz * dt, b - a)), era = ctx.era, oy = ctx.oyuncular;
    const an = d.sira.join() + '|' + d.arac.join(); if (v.notA !== an) { v.notA = an; v.notKur(d); }
    const tasinan = ad => { for (const k in d.tasi) if (d.tasi[k] === ad) return true; return false; };
    // ağaç büyümesi
    v.buyu = git(v.buyu, d.dok ? 1 : 0, 0.8); const b = v.buyu, es = Math.max(0.001, b * (1 + 0.35 * sin(b * PI))), var_ = b > 0.01; v.cali.goster(var_); v.caliKati.acik = b > 0.5; v.agac.goster(var_); v.agac.kati(b > 0.6);
    v.cali.mesh.scale.setScalar(es * (1 + 0.012 * sin(t * 2))); v.agac.mesh.scale.set(es, Math.max(0.001, b * b * (3 - 2 * b)), es); v.filiz.mesh.scale.setScalar(1.1 + 0.35 * b); v.filiz.mesh.rotation.z = sin(t * 1.7) * 0.07;
    // bukleler
    const z = zincir(d.cev);
    for (let i = 0; i < 4; i++) {
      const T = d.cev[i] * YARI; v.aci[i] = git(v.aci[i], T, 2.7); const k = Math.max(0.001, Math.min(1, b * 2 - 0.6 - i * 0.13) || 0), p = v.buk[i]; p.ac(var_); p.kati(b > 0.95); p.tasi(AG.x, BUK_Y[i] - 0.5, AG.z, v.aci[i]); p.mesh.scale.setScalar(k);
      const m = v.mini[i]; m.goster(var_); m.tasi(AG.x, 1.75 + i * 0.6, AG.z, v.aci[i]); m.mesh.scale.setScalar(0.5 * k); v['ts' + i].position.y = 0.14 - 0.14 * Math.min(1, Math.abs(T - v.aci[i]) * 2);
      const x = v.xRoz[i], kotu = !z[i] || i === 3 && !z[4]; x.visible = b > 0.95 && kotu; if (x.visible) { x.position.set(AG.x + cos(v.aci[i]) * 2.6, BUK_Y[i] + 1.5 + sin(t * 4 + i) * 0.1, AG.z - sin(v.aci[i]) * 2.6); }
    }
    if (era === 2) { // zıplama yolu noktaları
      let n = 0; if (b > 0.95) for (let j = 0; j < 5; j++) { if (!z[j]) continue; const a0 = v.aci[Math.max(0, j - 1)], a1 = v.aci[Math.min(3, j)], r0 = j ? 2.7 : 6, r1 = 2.7, y0 = j ? BUK_Y[j - 1] : 0, y1 = j < 4 ? BUK_Y[j] : UST; const x0 = AG.x + cos(a0) * r0, z0 = AG.z - sin(a0) * r0, x1 = j < 4 ? AG.x + cos(a1) * r1 : AG.x, z1 = j < 4 ? AG.z - sin(a1) * r1 : ON - 1.2;
        for (let k = 0; k < 7; k++) { const u = (k + 0.5 + mod(t * 1.4, 1)) / 7.5, s = 0.65 + 0.6 * sin(Math.min(1, u) * PI); v.m.makeScale(s, s, s); v.m.setPosition(x0 + (x1 - x0) * u, y0 + 0.4 + (y1 - y0) * u + 1.3 * 4 * u * (1 - u) * 0.7, z0 + (z1 - z0) * u); v.nokta.setMatrixAt(n++, v.m); } }
      v.nokta.count = n; v.nokta.instanceMatrix.needsUpdate = true;
    }
    // iksir, bit
    const ik = !d.dok && !tasinan('iksir'); v.iksir.goster(ik); v.iksir.mesh.rotation.y = t; ok(v.okI.mesh, ik, 2.6, t); ok(v.okS.mesh, !d.dok && tasinan('iksir'), 3.6, t);
    if (d.bit) { const [x, bz] = BIT[d.bit.i], y = t - d.bit.t, q = Math.max(0, 1 - y * 2.2), a = Math.atan2(AG.x - x, AG.z - bz); v.bit.visible = true; v.bit.position.set(x - sin(a) * q * 3, q * 1.5 + Math.abs(sin(t * 7)) * 0.25, bz - cos(a) * q * 3); v.bit.rotation.set(sin(t * 14) * 0.12, a, 0); } else v.bit.visible = false;
    // kumanda, tüpler, tepsiler
    const km = !d.tup && !tasinan('kumanda'); v.kum.goster(km); v.kum.mesh.rotation.y = t * 1.3; ok(v.okK.mesh, km && d.dok, UST + 3, t);
    for (const e of [0, 1]) { const g = v.kumA.gorseller[e], q = Math.min(1, Math.max(0, (t - d.tup) / 0.9)); g.visible = d.tup > 0; if (g.visible) { g.position.set(TUP.x - 1.6 * q, 0.35 + (1 - q) * 1.2 + 4 * q * (1 - q) * 1.6, TUP.z + 0.9 + 0.6 * q); g.rotation.set(-0.35, (1 - q) * 9, 0); g.userData.parca.dugme.position.z = d.lift[e] ? 0.08 : 0.11 + 0.02 * sin(t * 8); } ok(v.okA.gorseller[e], d.tup > 0 && !d.lift[e] && q >= 1, 2.4, t); }
    for (let e = 0; e < 3; e++) { const p = v.lift[e]; if (e === 2) p.ac(d.lift[2] > 0); p.tasi(LIFT.x, -0.12 + lift(d.lift[e], t) * (UST - 0.36), LIFT.z); }
    v.tup = git(v.tup, d.tup ? 1 : 0, 0.7); v.ip.tasi(0, UST + 0.75 + v.tup * 7, ARKA + 1.2); v.ipK.acik = !d.tup; v.ip.goster(v.tup < 0.98);
    v.bay.forEach((p, i) => p.gorseller.forEach(g => { g.userData.b = git(g.userData.b || 0, (d.kn || 0) > i ? 1 : 0, 1.6); g.userData.bayrak(g.userData.b); g.userData.parca.don.rotation.y = t * 1.2; }));
    // kasa
    { const u = d.kasa ? t - d.kasa : 99; v.para.visible = u < 6; if (u < 6) { for (let i = 0; i < 60; i++) { const a = i * 2.4, h = 2 + (i * 37 % 17) / 5, g = Math.max(0, u - i * 0.018), yer = 0.12 + (i % 5) * 0.03, y0 = 6.4, vy = 5 + i % 7, tk = (vy + Math.sqrt(vy * vy + 2 * 14 * (y0 - yer))) / 14, q = Math.min(g, tk), s = g <= 0 || u > 5.4 ? 0.001 : 1; v.e3.set(q < tk ? g * 7 + i : YARI, 0, q < tk ? g * 5 : i); v.m.makeRotationFromEuler(v.e3); v.m.scale(v.q.set(s, s, s)); v.m.setPosition(cos(a) * h * q * 0.9, y0 + vy * q - 7 * q * q, KASA.z + 2 + Math.abs(sin(a)) * h * q); v.para.setMatrixAt(i, v.m); } v.para.instanceMatrix.needsUpdate = true; } }
    v.kasa = git(v.kasa, d.kasa ? 1 : 0, 0.7); v.kasaCiz?.(v.kasa, t, d); v.kasaKati.acik = v.kasa < 0.7;
    for (const p of v.tus) { let bas = d.giris.includes(+p.katilar[0].ad.slice(4)) && !d.sonuc; for (const o of oy) if (o.era === 0 && o.zemin === p.katilar[0].ad) bas = true; p.iner = git(p.iner, bas ? 1 : 0, 9); p.ust.position.y = 0.14 - 0.1 * p.iner; }
    for (let i = 0; i < v.lamba.length; i++) { const k = i % 4; v.lamba[i].material = d.kasa || d.sonuc?.[k] ? LAMBA.yesil : d.sonuc ? LAMBA.kirmizi : k < d.giris.length ? LAMBA.sari : LAMBA.kapali; }
    // aynalar ve ışın
    for (let i = 0; i < 4; i++) { const T = d.ayna[i] * PI / 4; v.ayAci[i] = git(v.ayAci[i], T, 5); for (let e = 0; e < 3; e++) { const u = v.ayna[i].gorseller[e].userData; u.parca.ayna.rotation.y = v.ayAci[i]; const h = e && d.toz[i] ? 1 : 0; u.tz = git(u.tz ?? h, h, 2.5); u.toz(u.tz); } }
    const acik = d.kapi ? t < d.kapi + 4.5 : (d.plaka.guc || 0) > 0, Y = isinYolu(d), gerek = kapakGerek(ctx), kpk = gerek && !d.plaka.kapak && !d.kapi;
    if (acik && kpk && Y.son === 'alici') Y.p[Y.n - 1][1] += 0.5;
    for (let i = 0; i < 9; i++) { const L = v.isin[i], g = acik && i < Y.n - 1; for (const o of L) o.visible = g; if (!g) continue; const [x0, z0] = Y.p[i], [x1, z1] = Y.p[i + 1], uz = Math.hypot(x1 - x0, z1 - z0), yon = Math.atan2(x1 - x0, z1 - z0), r = 0.06 + 0.012 * sin(t * 40); for (let k = 0; k < 4; k++) { const o = L[k], q = k === 3 ? 1.7 : r * ISIN_R[k]; o.position.set((x0 + x1) / 2, k === 3 ? 0.07 : ISIN_Y, (z0 + z1) / 2); o.rotation.y = yon; o.scale.set(q, k === 3 ? 1 : q, uz); } }
    v.uc.visible = acik; if (acik) { const p = Y.p[Y.n - 1]; v.uc.position.set(p[0], ISIN_Y, p[1]); v.uc.scale.setScalar(0.8 + 0.4 * Math.abs(sin(t * 17))); if (era === 2 && (v.kiv = (v.kiv || 0) - dt) < 0) { v.kiv = 0.13; ctx.efekt(Y.son === 'toz' ? 'duman' : 'parilti', v.uc.position, AZ); } }
    for (let i = 0; i < 4; i++) { const o = v.sicak[i]; o.visible = acik && (Y.degdi[i] || Y.ayna === i); if (o.visible) { o.rotation.y = v.ayAci[i]; o.position.set(AYNA[i][0] + sin(v.ayAci[i]) * 0.12, ISIN_Y, AYNA[i][1] + cos(v.ayAci[i]) * 0.12); o.scale.setScalar(0.85 + 0.15 * sin(t * 6)); } }
    const pl = (p, u, ek) => { const g = p.mesh.userData; g.i = git(g.i || 0, u ? 1 : 0, 6); g.parca.ust.position.y = 0.05 - 0.12 * g.i; g.yak(u ? 1 : 0.35 + 0.25 * sin(t * 4)); }; pl(v.guc, d.plaka.guc); v.kapakP.ac(gerek || !!d.plaka.kapak); pl(v.kapakP, d.plaka.kapak);
    v.kaynak.mesh.userData.yak(acik ? 1 : 0.2); v.alici.mesh.userData.yak(d.kapi || acik && Y.son === 'alici' && !kpk ? 1 : 0); v.alici.mesh.userData.parca.kristal.rotation.y = t * 2; v.kapY = git(v.kapY ?? 1, kpk ? 0 : 1, 3); v.kapak.tasi(ALICI[0], ISIN_Y + v.kapY * 2.1, ALICI[1] + 0.75); v.kapak.goster(gerek);
    v.kapi = git(v.kapi, d.kapi ? 1 : 0, 0.55); v.kapiCiz?.(v.kapi, t); v.kapiK.acik = v.kapi < 0.6;
    if (v.inis) v.as.tasi(ASANSOR.x, -0.12 - (t - v.inis) ** 2 * 1.6, ASANSOR.z);
    // altın teller
    for (let i = 0; i < ALTIN.length; i++) { const a = ALTIN[i], p = v.altin[i], var2 = !(d.altin >> i & 1); p.goster(var2); if (!var2) continue; p.mesh.rotation.y = t * 2; p.mesh.position.y = p.y0 + sin(t * 2.4) * 0.12; const q = ctx.ben; if (era === a.era && !(v.iste === i && t - v.isteT < 1) && Math.hypot(q.x - a.p[0], q.z - a.p[2]) < 1.2 && Math.abs(q.y - a.p[1]) < 1.4) { v.iste = i; v.isteT = t; ctx.eylem('altin', i); } }
    PK.guncelle(v, d, dt, t, ctx); v.sus?.(t, dt, era, d); bolgele(v, ctx.ben); v.ilk = false;
  },

  // =============================== KURUCU MANTIĞI ===============================
  eylem(d, ad, veri, kim, ctx) {
    const t = ctx.saat(), var_ = e => Object.values(d.tasi).includes(e);
    if (ad === 'iksirAl') { if (!d.dok && !var_('iksir')) { d.tasi[kim.id] = 'iksir'; ses(ctx, 'uzerinde', [4.6, 1, 1.5]); } }
    else if (ad === 'dok') { if (!d.dok && d.tasi[kim.id] === 'iksir') { delete d.tasi[kim.id]; d.dok = t; H.bitT = t + 14; ctx.olay('dok'); } }
    else if (ad === 'cevir') { if (d.dok) { d.cev[veri]++; const z = zincir(d.cev), tam = z.every(Boolean); ctx.olay('cevrildi', { i: veri, tam: tam && !d.tamam }); if (tam) d.tamam = 1; } }
    else if (ad === 'kis') { if (d.bit?.i === veri) { d.bit = null; d.bitN++; H.bitT = t + 7 + ctx.rasgele(d.bitN)() * 6; ctx.olay('kis', veri); } }
    else if (ad === 'kumAl') { if (!d.tup && !var_('kumanda')) { d.tasi[kim.id] = 'kumanda'; ses(ctx, 'uzerinde', [KUM.x, UST + 1, KUM.z]); } }
    else if (ad === 'tupe') { if (!d.tup && d.tasi[kim.id] === 'kumanda') { delete d.tasi[kim.id]; d.tup = t + 1.2; d.lift[2] = t; d.bit = null; ctx.olay('tup'); } }
    else if (ad === 'liftAc') { if (d.tup && !d.lift[veri]) { d.lift[veri] = t; ctx.olay('lift', veri); } }
    else if (ad === 'ayna') { if (!d.kapi) { d.ayna[veri]++; ses(ctx, 'ayna_don', [AYNA[veri][0], 1, AYNA[veri][1]]); } }
    else if (ad === 'sil') { if (d.toz[veri]) { d.toz[veri] = 0; H.kirT = t + 16; ctx.olay('silindi', veri); } }
    else if (ad === 'altin') { if (!(d.altin >> veri & 1)) { d.altin |= 1 << veri; let n = 0; for (let i = 0; i < 3; i++) n += d.altin >> i & 1; ctx.olay('altin', { i: veri, n }); } }
  },

  adim(d, c, dt, ctx) {
    const t = ctx.saat(), L = ctx.oyuncular; PK.adim(d, ctx, H, t);
    // bitler: yalnız Geçmiş'te sürekli duran biri varsa gelir
    if (d.dok && !d.tup) {
      const nobetci = L.some(o => o.era === 0 && o.eralar.length === 1); if (!H.bitT) H.bitT = t + 10;
      if (!d.bit && nobetci && t > H.bitT) { d.bit = { i: ctx.rasgele(50 + d.bitN)() * 3 | 0, t }; ctx.olay('bitGeldi', d.bit.i); }
      else if (d.bit && t > d.bit.t + 9) { d.bit = null; d.bitN++; H.bitT = t + 9; ctx.olay('kasinti'); }
    }
    for (const o of L) {
      if (o.era === 1 && !(d.okundu === 3)) for (let i = 0; i < 2; i++) if (Math.hypot(o.x - NOT[i][0], o.z - NOT[i][1]) < 4.2) d.okundu |= 1 << i;
      if (o.era === 2 && d.muze !== 3) { if (o.z < -47 + SB && o.z > -53 + SB) d.muze |= 1; if (o.z < -53 + SB && o.z > -61 + SB) d.muze |= 2; }
      // kasa tuşları: üstüne konmak basmaktır
      const zm = o.yerde && o.era === 0 && typeof o.zemin === 'string' && o.zemin.startsWith('tus_') ? +o.zemin.slice(4) : -1, eski = H.zemin[o.id] ?? -1; H.zemin[o.id] = zm;
      if (zm >= 0 && zm !== eski && !d.kasa && t > d.kilit) this.tusaBas(d, zm, o, ctx, t);
    }
    // lazer
    if (!d.kapi && d.plaka.guc) {
      const Y = isinYolu(d); if (Y.son === 'alici' && (!kapakGerek(ctx) || d.plaka.kapak)) { d.kapi = t; ctx.olay('cozuldu', { yer: [0, 3, KAPI_Z + 2], yazi: 'Kapı gıdıklandı, açıldı!' }); ctx.olay('kapiAc'); }
      else for (const o of L) if (o.era === 2 && o.y < 1 && o.y + 1.45 > ISIN_Y && t > (H.zap[o.id] || 0) && isinDeger(Y, o.x, o.z, 0.55)) { H.zap[o.id] = t + 3.5; ctx.olay('savur', { id: o.id, x: o.x > 0 ? -7 : 7, y: 6.5, z: 2, sersem: 0.5 }); ctx.olay('zap', [o.x, o.y + 1, o.z]); }
    }
    // Guguk aynaları kirletir (en çok 3 kez, yalnız Şimdi'de sürekli duran biri varsa)
    if (d.kasa && !d.kapi && d.kir < 3 && d.toz.every(x => !x) && L.some(o => o.era === 1 && o.eralar.length === 1)) { if (!H.kirT) H.kirT = t + 16; if (t > H.kirT) { H.kirT = 0; const i = ctx.rasgele(90 + d.kir)() * 4 | 0; d.kir++; d.toz[i] = 1; ctx.olay('kirlendi', i); } }
  },
  tusaBas(d, i, o, ctx, t) {
    if (d.sonuc) { d.sonuc = null; d.giris = []; } if (d.giris.includes(i)) return;
    d.giris.push(i); ctx.olay('tus', { i, n: d.giris.length }); if (d.giris.length < 4) return;
    if (d.giris.every((x, k) => x === d.sira[k])) { d.kasa = t; ctx.olay('kasaAc'); return; }
    d.sonuc = d.giris.map((x, k) => x === d.sira[k] ? 1 : 0); d.yan++; d.kilit = t + 1.6; ctx.olay('savur', { id: o.id, x: (TUS[i][0] > 0 ? -1 : 1) * 1.5, y: 6, z: 6, sersem: 0.4 }); ctx.olay('yanlis', { yer: [TUS[i][0], 1, TUS[i][1]], n: d.yan });
  },
  ayrildi(d) { H.zemin = {}; H.kor = {}; },

  // =============================== GÖREV METİNLERİ ===============================
  gorev(d, era, ctx) {
    const p = ctx.ben, ort = ctx.eralar.length > 1, yukari = p.y > UST - 1.2 && p.z < ON + 0.6, tek = ctx.eralar.length === 3, ben = d.tasi[p.id];
    { const g = PK.gorev(d, era, ctx); if (g) return g; }
    if (p.z > ARKA && !(p.y < 1 && p.z < ON)) { // ---- A
      if (yukari && d.tup) return { yazi: 'Köpük çukurunu zıplayarak geç!', yer: [0, UST, ARKA - 2] };
      if (era === 2) {
        if (!d.dok) return { yazi: 'Bu saksı bomboş! Geçmiş\'teki arkadaşına haber ver', yer: [AG.x, 2.4, AG.z], bekle: true };
        if (ben === 'kumanda') return { yazi: 'Kumandayı Zaman Tüpü\'ne at', yer: [TUP_UST.x, UST + 2, TUP_UST.z] };
        if (yukari) return { yazi: 'Kumandayı al', yer: [KUM.x, UST + 1.6, KUM.z] };
        const z = zincir(d.cev), k = [1, 2, 3].find(i => !z[i]) ?? (z[4] ? -1 : 3); if (k > 0) return { yazi: `Ağaca tırman! ${k + 1} numara ters, arkadaşına söyle: “${k + 1}'${['i', 'yi', 'ü', 'ü'][k]} çevir!”`, yer: [AG.x + cos(d.cev[k] * YARI) * 3, BUK_Y[k] + 0.6, AG.z - sin(d.cev[k] * YARI) * 3], ipucu: 'Yeşil noktalar zıplanabilir yolu gösterir. Kırmızı çarpılı bukle yanlış yöne bakıyor. İki kez zıplayabilirsin!' };
        return { yazi: 'Yol hazır! Yeşil noktaları izle, tepeye çık', yer: [0, UST + 0.8, ON - 1], ipucu: 'Havadayken bir kez daha zıpla: çift zıplama daha yükseğe çıkarır.' };
      }
      if (era === 0 && !d.dok) return ben === 'iksir' ? { yazi: 'İksiri saksıdaki kıla dök', yer: [AG.x, 2.6, AG.z] } : { yazi: 'Saç iksirini al', yer: [4.6, 1.8, 1.5], ipucu: 'Sağdaki sehpada, yeşil şişe. Yanına git ve kullan düğmesine bas.' };
      if (era === 1 && !d.dok) return { yazi: 'Saksı kupkuru. Geçmiş\'teki arkadaşına söyle, kıla iksir döksün', yer: [AG.x, 2.4, AG.z], bekle: true };
      if (!d.tup) {
        if (era === 1) return { yazi: tek ? 'Bukleleri çevir, sonra Gelecek\'e geçip bak' : 'Gelecek\'teki arkadaşına sor: hangi bukle ters? Düğmesine bas', yer: ISTASYON.map(q => [q[0], 3, q[1]]), ipucu: 'Tarak resimli dört düğme var. Çevirdiğin bukle, bin yıl sonra basamak oluyor.' };
        if (d.bit) return { yazi: 'BİT! Koş, kışkışla!', yer: [BIT[d.bit.i][0], 1.4, BIT[d.bit.i][1]] }; return { yazi: ort ? 'Burada işin bitti' : 'Nöbettesin: saksıya bit yaklaştırma!', yer: null, bekle: true };
      }
      if (era < 2 && !d.lift[era]) return { yazi: 'Tüpten kumanda fırladı! Kırmızı düğmeye bas', yer: [TUP.x - 1.6, 1.8, TUP.z + 1.5] };
      return { yazi: 'Tepsiye bin, yukarı çık', yer: [LIFT.x, 1.2, LIFT.z], ipucu: 'Tepsi iner çıkar. Aşağıdayken üstüne atla ve bekle.' };
    }
    if (!d.kasa) { // ---- B
      if (era === 1) return d.okundu !== 3 ? { yazi: 'Usta şifreyi iki nota yazmış. İkisini de oku', yer: NOT.filter((_, i) => !(d.okundu >> i & 1)).map(q => [q[0], 4.6, q[1]]) } : { yazi: 'Renkleri SIRAYLA arkadaşlarına söyle', yer: null, bekle: true, ipucu: 'Önce soldaki not (1 ve 2), sonra sağdaki (3 ve 4).' };
      if (era === 2) return { yazi: d.muze !== 3 ? 'Müzeyi gez: hangi renk hangi eser?' : 'Rengi duyunca eseri tarif et. “Kafa Tırmığı” da ne ola ki?', yer: d.muze !== 3 ? [[-5.4, 2.6, -53.7 + SB], [5.4, 2.6, -53.7 + SB]] : null, bekle: d.muze === 3, ipucu: 'Şimdi\'deki arkadaşın renkleri biliyor. Sen renkten esere, Geçmiş\'teki eserden tuşa.' };
      const hazir = !ort || d.okundu === 3 && (!tek || d.muze === 3); return { yazi: `Şifre: ${d.sonuc ? 0 : d.giris.length}/4. Arkadaşların tarif etsin, doğru tuşun üstüne zıpla`, yer: [0, 2, -54 + SB], bekle: !hazir, ipucu: d.yan ? 'Yeşil lamba: o sıradaki tuş doğruydu. Kırmızı: yanlıştı.' : '“Yüz Halısı” ne olabilir? Yüzde duran kıllı bir şey…' };
    }
    if (p.z > -66.4 + SB) return { yazi: 'Kasa açıldı! İçinden geç', yer: [0, 1.6, KASA.z] };
    if (!d.kapi) { // ---- C
      const kirli = AYNA.filter((_, i) => d.toz[i]).map(q => [q[0], 3.8, q[1]]), gerek = kapakGerek(ctx);
      if (era === 1) {
        const kb = d.plaka.kapak && Math.hypot(p.x - KAPAK[0], p.z - KAPAK[1]) < 1.6; if (kb) return { yazi: 'Kıpırdama! Kapağı sen açık tutuyorsun', yer: null, bekle: true };
        if (kirli.length) return { yazi: `Tozlu aynaları sil (${4 - kirli.length}/4)`, yer: kirli, ipucu: 'Aynanın yanında kullan düğmesini basılı tut.' };
        if (gerek && !d.plaka.kapak) return { yazi: 'Biriniz ayak izli plakada dursun: alıcının kapağı açılır', yer: [KAPAK[0], 1.4, KAPAK[1]] };
        return { yazi: 'Turuncu leke = ışın o aynaya değiyor. Geçmiş\'e haber ver!', yer: null, bekle: true };
      }
      if (era === 2) return d.plaka.guc ? { yazi: tek ? 'Işına bak: hangi ayna ters? Geçmiş\'e dönüp çevir' : kirli.length && isinYolu(d).son === 'toz' ? `Işın tozlu ${isinYolu(d).ayna + 1}. aynada kaldı. Şimdi'deki silsin!` : 'Plakada kal, ışını tarif et: hangi ayna dönsün?', yer: null, bekle: true, ipucu: 'Işın sırayla 1, 2, 3, 4 numaralı aynalardan sekip kapının önündeki alıcıya girmeli.' } : { yazi: 'Şimşekli plakaya bas: lazer çalışsın', yer: [GUC[0], 1.4, GUC[1]] };
      return { yazi: tek || ort && ctx.eralar.includes(2) ? 'Aynaları çevir, sonra Gelecek\'te plakaya basıp ışına bak' : 'Işını sen göremezsin! Gelecek\'teki tarif etsin, sen aynayı çevir', yer: AYNA.map(q => [q[0], 3.8, q[1]]), bekle: ort && kirli.length > 0, ipucu: 'Aynanın yanında kullan düğmesine bas: her basışta biraz döner. Sıra: 1, 2, 3, 4.' };
    }
    const bn = Math.abs(p.x) < 2.9 && Math.abs(p.z - ASANSOR.z) < 2.9; return { yazi: bn ? 'Herkes binsin, gidiyoruz!' : 'Çekmece asansöre bin', yer: bn ? null : [ASANSOR.x, 1.4, ASANSOR.z], bekle: bn };
  },

  // =============================== TEK SEFERLİK ETKİLER ===============================
  olay(ad, x, ctx, v) {
    const S = (s, yer, o) => ctx.ses.cal(s, { ...o, yer: yer && v.q.set(...yer) }), E = (e, a, b, c, o) => ctx.efekt(e, [a, b, c], o), era = ctx.era;
    if (ad === 'dok') { S('buyu', [AG.x, 2, AG.z]); S('iksir', [AG.x, 2, AG.z]); E('kil', AG.x, 2.5, AG.z, { n: 30 }); E('parilti', AG.x, 2.6, AG.z, { n: 24 }); E('toz', AG.x, 1.8, AG.z, { n: 16 }); if (era) { ctx.grafik.sarsinti(0.6); if (Math.hypot(ctx.ben.x - AG.x, ctx.ben.z - AG.z) < 3.6 && era === 2) ctx.savur(0, 6, 7, 0.3); } ctx.ui.bildirim(['Bir damla, bin tel! Gelecek\'te ne oldu acaba?', 'Saksıda bir anda çalı bitti!', 'Saksıdan dev bir kıl ağacı fışkırdı!'][era]); }
    else if (ad === 'cevrildi') { S('cevir', [AG.x, 3, AG.z], { perde: 0.8 + x.i * 0.12 }); const a = v.aci[x.i], r = era === 1 ? 2 : 3; E('kil', AG.x + cos(a) * r, era === 1 ? 2 + x.i * 0.6 : BUK_Y[x.i], AG.z - sin(a) * r, { n: 8 }); if (x.tam) { S('bulmaca_cozuldu'); if (era === 2) ctx.ui.bildirim('Merdiven tamam! Tırman!'); } }
    else if (ad === 'bitGeldi') { S('sersem', [BIT[x][0], 1, BIT[x][1]]); if (era === 0) ctx.ui.bildirim('Bit geldi! Saksıdan uzaklaştır!'); }
    else if (ad === 'kis') { S('ordek', [BIT[x][0], 1, BIT[x][1]], { perde: 1.5 }); if (era === 0) { E('toz', BIT[x][0], 0.5, BIT[x][1], { n: 12 }); E('yildiz', BIT[x][0], 1, BIT[x][1]); } }
    else if (ad === 'kasinti') { S('kahkaha', [AG.x, 4, AG.z]); if (era === 2) { ctx.grafik.sarsinti(0.6); ctx.ui.bildirim('Ağacı bit ısırdı: HAPŞUU! Geçmiş\'teki uyudu mu?'); if (ctx.ben.y > 1.5 && Math.hypot(ctx.ben.x - AG.x, ctx.ben.z - AG.z) < 4.6) ctx.savur(0, 7.5, 0, 0); } else if (era === 0) ctx.ui.bildirim('Bit ısırdı! Gelecek\'te ağaç hapşırdı'); }
    else if (ad === 'tup') { S('tup', [TUP_UST.x, UST + 1, TUP_UST.z]); if (era === 2) E('zaman', TUP_UST.x, UST + 3, TUP_UST.z); else setTimeout(() => { S('sicrama', [TUP.x, 2, TUP.z]); E('zaman', TUP.x - 0.6, 1.8, TUP.z + 1); ctx.ui.bildirim('Zaman Tüpü bir şey tükürdü!'); }, 1200); }
    else if (ad === 'lift') { S('vana', [LIFT.x, 1, LIFT.z]); if (era === x) { E('konfeti', LIFT.x, 1.5, LIFT.z, { n: 30 }); ctx.ui.bildirim('Merdiven Kumandası 3000: tepsi çalıştı!'); } }
    else if (ad === 'tus') { S('tus' + (x.i + 1), [TUS[x.i][0], 1, TUS[x.i][1]]); if (era === 0) E('parilti', TUS[x.i][0], 1.2, TUS[x.i][1], { n: 8 }); }
    else if (ad === 'yanlis') { S('yanlis', x.yer); if (era === 0) E('kopuk', ...x.yer, { n: 40 }); if (ctx.kurucuMu && x.n % 2 === 1) ctx.konus('guguk_yanlis' + (1 + (x.n >> 1) % 3)); }
    else if (ad === 'kasaAc') { S('kasa_ac', [0, 3, KASA.z]); S('bulmaca_cozuldu'); ctx.grafik.sarsinti(0.5); for (let i = -1; i < 2; i++) { E('konfeti', i * 4, 4, KASA.z + 2); E('parilti', i * 3, 3, KASA.z + 2, { n: 30, hiz: 2.4 }); } ctx.ui.bildirim('ÇIN ÇIN! Kasa açıldı!'); }
    else if (ad === 'silindi') { S('silme', [AYNA[x][0], 1, AYNA[x][1]]); if (era === 1) { E('kopuk', AYNA[x][0], 1.4, AYNA[x][1], { n: 14 }); E('parilti', AYNA[x][0], 1.4, AYNA[x][1]); } }
    else if (ad === 'kirlendi') { S('guguk', [AYNA[x][0], 3, AYNA[x][1]]); if (era) E('duman', AYNA[x][0], 1.4, AYNA[x][1]); if (era === 1) ctx.ui.bildirim(`Guguk ${x + 1}. aynaya toz üfledi!`); }
    else if (ad === 'zap') { S('lazer', x, { ses: 0.8 }); if (era === 2) { E('duman', ...x, { n: 14 }); E('yildiz', ...x); ctx.ui.bildirim('Cızzz! Lazer epilasyon ücretsizdi'); } }
    else if (ad === 'kapiAc') { S('vana', [0, 3, KAPI_Z]); ctx.grafik.sarsinti(0.4); }
    else if (ad === 'altin') { S('can', ALTIN[x.i].p); if (era === ALTIN[x.i].era) E('parilti', ...ALTIN[x.i].p, { n: 26 }); ctx.ui.bildirim(`Altın sakal teli ${x.n}/3`); }
    else if (ad === 'koruk') { S('itme', x, { perde: 0.8 }); S('fon', x, { ses: 0.4, perde: 1.6 }); E('toz', x[0], x[1] + 0.5, x[2], { n: 14 }); }
    else if (ad === 'gecis') { v.inis = ctx.saat() + 0.35; }
  },
};
// Uzun bölüm beş bölgeye ayrılır; oyuncudan uzaktaki bölgeler çizilmez
const bolgeNo = z => z > -33.2 ? 0 : z > -82.2 ? 1 : z > -103.2 ? 2 : z > -132.8 ? 3 : 4;
function bolgele(v, p) {
  if (!v.zon) {
    const ozel = new Map(); for (const L of v.isin) for (const o of L) ozel.set(o, 4); ozel.set(v.uc, 4); for (const o of v.sicak) ozel.set(o, 4); for (const s of v.sise) for (const [g] of s) ozel.set(g, 3); for (const [g] of v.serit) ozel.set(g, 4);
    v.zon = [[], [], [], [], []]; for (let e = 0; e < 3; e++) { const K = v.B.era(e), Z = v.zon.map(L => { const g = new THREE.Group(); L.push(g); return g; }); for (const o of [...K.children]) if (o.name !== 'dekor') Z[ozel.get(o) ?? o.userData.dilim ?? bolgeNo(o.position.z)].add(o); K.add(...Z); }
  }
  const i = bolgeNo(p.z), son = i + (p.y > 10 ? 3 : 1); if (son !== v.zonS || i !== v.zonI) { v.zonS = son; v.zonI = i; v.zon.forEach((L, k) => { for (const g of L) g.visible = k >= i - 1 && k <= son; }); }
}
const ses = (ctx, ad, yer) => ctx.olay('ses', { ad, yer }), AZ = { n: 2, hiz: 0.7 };
const ok = (o, g, y, t) => { o.visible = !!g; if (g) { o.position.y = y + Math.abs(sin(t * 3.2)) * 0.35; o.rotation.y = t * 1.6; } };
const LAMBA = { kapali: mat('plastik', { renk: '#4a3a34' }), sari: mat('neon', { renk: '#ffc42e', isima: 1.6 }), yesil: mat('neon', { renk: '#3dff7a', isima: 1.6 }), kirmizi: mat('neon', { renk: '#ff3030', isima: 1.6 }) };
const ISIN_R = [1, 2.1, 5], YERG = new THREE.PlaneGeometry(1, 1).rotateX(-YARI);
const SIL = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).rotateX(YARI);
