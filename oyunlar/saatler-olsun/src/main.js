// Saatler Olsun: açılış, lobi, oyun döngüsü, durum eşitleme. Kurucu (host) bulmaca durumunun sahibidir; herkes kendi karakterini yürütür.
import * as THREE from 'three';
import { Ag } from './net.js';
import { Ses } from './ses.js';
import { Grafik } from './grafik.js';
import { mat, malzemeYukle } from './malzeme.js';
import { dekorKur } from './dekor.js';
import { esya } from './esya.js';
import { karakterYap, KARAKTERLER, portre } from './karakter.js';
import { Arayuz } from './arayuz.js';
import { Girdi } from './girdi.js';
import { Fizik } from './fizik.js';
import { Oyuncu, Kamera } from './oyuncu.js';
import { Kurucu, rolDagit, icinde, rasgele } from './bolum.js';
import { Efekt } from './efekt.js';

const P = new URLSearchParams(location.search), DENEME = P.has('deneme'), RENK = ['#f2a541', '#ff5a4a', '#2fd6ff'], ERA_AD = ['Geçmiş', 'Şimdi', 'Gelecek'], DUYGU = ['dans', 'gul', 'selam', 'biyik'], SON_BOLUM = 3, YUKLE = ['', 'Tezgâh kuruluyor', 'Lavaboya iniliyor', 'Saatin içine giriliyor'];
let ustParam = null; try { ustParam = new URLSearchParams(parent.location.search); } catch {}
const V = new THREE.Vector3(), kopya = o => JSON.parse(JSON.stringify(o)), sar = (v, a, b) => Math.max(a, Math.min(b, v)), aciFark = a => Math.atan2(Math.sin(a), Math.cos(a));

class Oyun {
  constructor() {
    this.durum = { asama: 'lobi', bolum: 0, surum: 0, kay: 0, roller: {}, d: null, bas: 0 }; this.c = {}; this.ist = {}; this.benIst = { dus: 0, carp: 0, zip: 0, konus: 0, duygu: 0, yol: 0 };
    this.fizik = new Fizik(); this.o = new Oyuncu(this.fizik); this.uzak = new Map(); this.sahte = new Map(); this.eskiD = {}; this.cBuf = []; this.tutulan = new Map(); this.z = { k: 0, d: 0, c: 0, h: 0, g: 0, i: 0 }; this.t = 0; this.era = 1; this.eralar = [1]; this.duygu = null; this.duyguT = 0; this.kontrolNo = 0; this.basili = null; this.dolum = 0; this.bekle = 0; this.siraKonus = Promise.resolve(); this.yukleniyor = false; this.mesajlar = [];
  }
  async basla() {
    this.girdi = new Girdi(document.body); this.ui = new Arayuz(document.getElementById('arayuz'), { girdi: this.girdi }); this.ui.ekran('yukleme'); this.ui.yukleme(0.02, 'Koltuklar hazırlanıyor');
    this.g = new Grafik(document.getElementById('tuval'), { kalite: P.get('kalite') || undefined }); this.kam = new Kamera(this.g.camera, this.fizik); this.efektler = new Efekt(this.g.scene);
    let a = 0, b = 0; const il = () => this.ui.yukleme(0.05 + a * 0.45 + b * 0.4, a < 1 ? 'Aynalar siliniyor' : 'Radyo ayarlanıyor');
    await Promise.all([malzemeYukle?.(v => { a = v; il(); }).catch?.(() => {}), Ses.yukle(v => { b = v; il(); }).catch(e => console.warn('ses', e))]);
    this.ui.yukleme(0.9, 'Bıyıklar taranıyor'); try { const p = {}; for (const k of KARAKTERLER) p[k.id] = await portre(k.id, 256); this.ui.portreler?.(p); } catch (e) { console.warn('portre', e); }
    this.ag = new Ag({ sinyaller: DENEME && P.get('sinyal') ? JSON.parse(P.get('sinyal')) : undefined, ctxAl: () => Ses.ctx }); this.agOlay(); this.uiOlay(); this.lobiSahnesi();
    const dokun = () => { Ses.baslat().then(() => { if (this.durum.asama === 'lobi') { Ses.muzik('menu'); } }); }; addEventListener('pointerdown', dokun, { once: true }); addEventListener('keydown', dokun, { once: true });
    addEventListener('resize', () => this.g.boyut()); this.ui.yukleme(1, 'Hazır'); await this.g.hazirla?.(); this.ui.ekran('menu'); this.ui.setSonOda?.(Ag.sonOda); this.son = performance.now(); requestAnimationFrame(this.kare);
    document.addEventListener('visibilitychange', () => { this.son = performance.now(); }); setInterval(() => { if (document.hidden) this.arkaPlan(); }, 250);
    if (DENEME) this.denemeKur();
  }

  perde(v) { if (this.ui.perde) this.ui.perde(v, YUKLE[this.durum.bolum]); else document.getElementById('perde').classList.toggle('ac', v); }

  // ---------- ağ ----------
  get kurucu() { return !this.ag || this.ag.kurucuMu; }
  get benId() { return this.ag?.ben?.id || 'ben'; }
  agOlay() {
    const A = this.ag; A.addEventListener('oyuncular', () => this.oyuncularDegisti()); A.addEventListener('kurucu', () => this.kurucuDegisti()); A.addEventListener('mikrofon', () => this.ui.mikrofon(A.mikrofonAcik ? 'acik' : 'kapali'));
    A.addEventListener('koptu', e => { if (e.detail?.ben) this.ui.bildirim('İnternetin gitti, tekrar bağlanıyorum'); }); A.addEventListener('geldi', () => { this.ui.bildirim('Bağlantı geri geldi'); this.durumIste(); });
    A.on('D', (v, kim) => { if (kim === A.kurucuId && !this.kurucu) this.durumAl(v); });
    A.on('d', (v, kim) => { if (kim !== A.kurucuId || v.s !== this.durum.surum || !this.durum.d) return; Object.assign(this.durum.d, v.d); this.dDegisti = true; });
    A.on('c', (v, kim) => { if (this.kurucu || kim !== A.kurucuId || v.s !== this.durum.surum) return; this.cBuf.push(v); if (this.cBuf.length > 8) this.cBuf.shift(); });
    A.on('k', (v, kim) => this.konumAl(kim, v)); A.on('e', (v, kim) => { if (this.kurucu) this.eylemIsle(v, kim); }); A.on('o', v => this.olayIsle(v.ad, v.v)); A.on('ist', (v, kim) => { this.ist[kim] = v; });
    A.on('iste', (v, kim) => { if (this.kurucu) A.gonder('D', this.durum, { kime: kim }); });
  }
  uiOlay() {
    const U = this.ui, A = this.ag, dinle = (ad, f) => U.addEventListener(ad, e => f(e.detail || {}));
    const gir = async (is, yazi) => { U.bagliyor(yazi); try { await is(); U.bagliyor(null); this.oyuncularDegisti(); if (this.durum.asama === 'lobi') U.ekran('lobi'); this.lobiCiz(); } catch (e) { U.bagliyor(null); U.hata(e.kod === 'yok' ? 'Bu kodla açık bir oda bulamadım. Kodu kontrol et.' : e.kod === 'dolu' ? 'Oda dolu: en fazla 4 kişi oynayabilir.' : e.kod === 'iptal' ? null : e.message && e.kod ? e.message : 'Bağlanamadım. İnternetini kontrol edip tekrar dene.'); console.warn(e); } };
    dinle('kur', v => gir(async () => { this.kod = await A.kur(v.ad, v.karakter); }, 'Oda kuruluyor')); dinle('katil', v => gir(async () => { await A.katil(v.kod, v.ad, v.karakter); this.kod = v.kod.toUpperCase(); this.durumIste(); }, 'Odaya giriliyor'));
    dinle('tekbasina', v => { A.tekBasina(v.ad, v.karakter); this.kod = null; this.oyunuBaslat(1); });
    dinle('basla', v => { if (this.kurucu && A.oyuncular.size >= 2) this.oyunuBaslat(v.bolum || 1); }); dinle('bolumSec', v => { if (this.kurucu) this.oyunuBaslat(v.no); }); dinle('rolKaristir', () => { if (!this.kurucu) return; this.durum.kay++; this.rolleriVer(); this.durumYay(); this.lobiCiz(); });
    dinle('karakter', v => { A.bilgi({ karakter: v.id }); this.lobiCiz(); }); dinle('sustur', v => A.sustur(v.id, v.sustur ?? !A.oyuncular.get(v.id)?.susturuldu)); dinle('mikrofon', () => this.mikrofon()); dinle('ayar', v => this.ayar(v)); dinle('cik', () => this.cik());
    dinle('tik', () => Ses.cal('tikla')); if (U.ayarlar) this.ayar(U.ayarlar);
  }
  async mikrofon() { const A = this.ag; if (A.mikrofonAcik) { A.mikrofonKapat(); Ses.cal('mikrofon_kapat'); this.ui.mikrofon('kapali'); return; } try { await A.mikrofonAc(); Ses.sesliSohbet = true; Ses.cal('mikrofon_ac'); this.ui.mikrofon('acik'); } catch (e) { this.ui.mikrofon('yok'); this.ui.bildirim(e.kod === 'izin' ? 'Mikrofona izin vermen gerekiyor (adres çubuğundaki kilit simgesi).' : 'Mikrofon bulunamadı.'); } }
  ayar(v) { Ses.ayar?.({ muzik: v.muzik, efekt: v.efekt, konusma: v.konusma }); if (v.kalite && !P.get('kalite')) { this.g.otomatik = v.kalite === 'otomatik'; if (!this.g.otomatik) this.g.kalite = v.kalite; } if (v.sohbet !== undefined && this.ag) for (const [id] of this.ag.oyuncular) if (id !== this.benId) this.ag.sesAyarla(id, v.sohbet); this.sohbetSes = v.sohbet; }
  cik() { this.ag.ayril(); this.bolumKapat(); for (const id of [...this.uzak.keys()]) this.uzakSil(id); this.durum = { asama: 'lobi', bolum: 0, surum: 0, kay: 0, roller: {}, d: null, bas: 0 }; this.ist = {}; this.kod = null; Ses.muzik('menu'); this.lobiSahnesi(); this.ui.ekran('menu'); this.ui.setSonOda?.(null); this.ui.mikrofon('kapali'); }

  durumIste() { if (!this.kurucu && this.ag.kurucuId) this.ag.gonder('iste', 1, { kime: this.ag.kurucuId }); }
  idler() { return [...this.ag.oyuncular.values()].filter(o => o.durum !== 'koptu').sort((a, b) => a.sira - b.sira).map(o => o.id).concat([...this.sahte.keys()]); }
  rolleriVer() { this.durum.roller = rolDagit(this.idler(), this.durum.kay); }
  oyuncularDegisti() {
    const L = new Set(this.idler());
    for (const id of L) if (id !== this.benId && !this.uzak.has(id)) { this.uzakEkle(id); if (this.durum.asama !== 'lobi') { this.ui.bildirim((this.ag.oyuncular.get(id)?.ad || 'Biri') + ' katıldı'); Ses.cal('katildi'); } if (this.sohbetSes !== undefined && this.ag.oyuncular.has(id)) this.ag.sesAyarla(id, this.sohbetSes); }
    for (const id of [...this.uzak.keys()]) if (!L.has(id)) { if (this.durum.asama !== 'lobi') { this.ui.bildirim((this.uzak.get(id).ad || 'Biri') + ' ayrıldı'); Ses.cal('ayrildi'); } if (this.kurucu) this.ayrildi(id); this.uzakSil(id); }
    for (const [id, u] of this.uzak) { const o = this.ag.oyuncular.get(id); if (o) { u.ad = o.ad; if (o.karakter !== u.karakter) this.uzakGiydir(u, o.karakter); } }
    if (this.kurucu) { const a = JSON.stringify(this.durum.roller); this.rolleriVer(); if (a !== JSON.stringify(this.durum.roller) || this.durum.asama === 'lobi') this.durumYay(); }
    this.rolUygula(); this.lobiCiz();
  }
  kurucuDegisti() { this.ui.kurucu?.(this.kurucu); if (!this.kurucu) { this.durumIste(); return; } const c = this.cBuf.at(-1); if (c) this.c = { ...c.c }; this.eskiD = {}; if (this.durum.asama === 'oyun') this.ui.bildirim('Kurucu ayrıldı, oyun sende devam ediyor'); this.oyuncularDegisti(); this.durumYay(); }
  ayrildi(id) { for (const t of this.tutulan.get(id) || []) this.bol?.eylem?.(this.durum.d, t.ad, t.v, { id, era: t.era, eralar: [t.era], x: 0, y: 0, z: 0 }, this.ctx, false); this.tutulan.delete(id); if (this.durum.d?.tasi) delete this.durum.d.tasi[id]; if (this.durum.d) this.bol?.ayrildi?.(this.durum.d, id, this.ctx); }
  durumYay() { if (!this.kurucu) return; this.ag.gonder('D', this.durum); this.eskiD = {}; if (this.durum.d) for (const k in this.durum.d) this.eskiD[k] = JSON.stringify(this.durum.d[k]); }
  dYay() { const d = this.durum.d; if (!d) return; let f = null; for (const k in d) { const s = JSON.stringify(d[k]); if (s !== this.eskiD[k]) { this.eskiD[k] = s; (f ||= {})[k] = d[k]; } } if (f) { this.dDegisti = true; this.ag.gonder('d', { s: this.durum.surum, d: f }); } }
  durumAl(v) { const eski = this.durum; this.durum = v; this.rolUygula(); if (v.asama === 'oyun' && (eski.surum !== v.surum || eski.asama !== 'oyun')) this.bolumAc(); else if (v.asama === 'son' && eski.asama !== 'son') this.sonAc(); this.lobiCiz(); }
  rolUygula() { this.ui.kurucu?.(this.kurucu); const e = this.durum.roller[this.benId]; if (!e) return; const ayni = e.join() === this.eralar.join(); this.eralar = e; if (!e.includes(this.era) || !ayni && !e.includes(this.era)) this.eraGec(e.includes(1) && e.length > 1 ? 0 : e[0], true); this.ui.era(this.era, this.eralar); }

  // ---------- oyun akışı ----------
  oyunuBaslat(no) { this.rolleriVer(); this.durum.asama = 'oyun'; if (!this.durum.bas) this.durum.bas = this.ag.saat(); this.bolumHazirla(no); }
  async bolumHazirla(no) { // yalnız kurucu
    const m = (await import(`./bolumler/b${no}.js`)).default; Object.assign(this.durum, { bolum: no, surum: this.durum.surum + 1, tohum: Math.random() * 1e9 | 0, asama: 'oyun' }); this.ctxKur(); this.durum.d = { plaka: {}, tasi: {}, ...m.baslangic(this.ctx) }; this.c = m.canliBaslangic?.(this.ctx) || {}; this.tutulan.clear(); this.durumYay(); await this.bolumAc();
  }
  ctxKur() {
    const S = this; this.ctx = {
      get n() { return Math.max(1, S.idler().length); }, get ben() { return S.benBilgi; }, get era() { return S.era; }, get eralar() { return S.eralar; }, get oyuncular() { return S.herkes(); }, get kurucuMu() { return S.kurucu; }, get tekBasina() { return S.idler().length === 1; },
      saat: () => S.ag.saat() / 1000, rasgele: (ek = 0) => rasgele((S.durum.tohum || 1) + ek), ses: Ses, grafik: this.g, ui: this.ui, V: THREE.Vector3,
      efekt: (ad, p, ay) => S.efektler.at(ad, p.x ?? p[0], p.y ?? p[1], p.z ?? p[2], ay), eylem: (ad, v) => S.eylemYolla(ad, v), olay: (ad, v) => { if (!S.kurucu) return; S.ag.gonder('o', { ad, v }); S.olayIsle(ad, v); },
      adi: id => S.adi(id), birlestir: v => { S.birlesik = v; for (const u of S.uzak.values()) S.uzakHayalet(u); }, // birlestir: bütün zamanlar tek zaman olur, hayaletler etten kemikten görünür
      konus: id => S.ctx.olay('konus', id), sahibi: era => S.herkes().filter(o => o.eralar.includes(era)), savur: (x, y, z, s) => { S.o.savur(x, y, z, s); S.benIst.carp++; }, ucur: (x, y, z, sure, yuk, kati) => S.o.ucur(x, y, z, sure, yuk, kati), isinla: (x, y, z, d) => { S.o.koy(x, y, z, d ?? S.o.donus); S.kam.ilk = true; },
    }; this.benBilgi = { id: this.benId, x: 0, y: 0, z: 0, era: 1, eralar: [1] };
  }
  async bolumAc() {
    if (!this.durum.bolum) return; // kurucu bölümü daha seçmedi; numarası gelince yeniden çağrılır
    const surum = this.durum.surum, no = this.durum.bolum; this.yukleniyor = true; this.ui.ekran('oyun'); this.perde(true); const m = (await import(`./bolumler/b${no}.js`)).default; await new Promise(r => setTimeout(r, 30)); if (surum !== this.durum.surum) return;
    this.lobiKapat(); this.bolumKapat(); if (!this.ctx) this.ctxKur(); this.bol = m; const B = this.B = new Kurucu(this.fizik); this.dekorlar = [0, 1, 2].map(e => { const g = m.dekor?.(e) || dekorKur(e, no); B.era(e).add(g); return g; }); this.v = m.kur(B, this.ctx) || {}; B.bitir(); this.g.scene.add(B.kok); this.g.bolumIsigi?.(m.isik || { bolum: no });
    this.cBuf.length = 0; this.kontrolNo = 0; this.gorevYazi = null; this.takili = 0; this.kam.hedefUz = m.kamera?.mesafe ?? 7.4; const ilk = this.durum.d?.kn ? B.kontroller[this.durum.d.kn - 1] : null; if (ilk) { this.kontrolNo = ilk.no; }
    if (!this.eralar.includes(this.era)) this.era = this.eralar[0]; this.eraGec(this.era, true); this.dogur(); this.kam.sifirla(this.o.donus);
    for (const g of B.eralar) g.visible = true; this.v && m.guncelle?.(this.v, this.durum.d, this.c, 0, this.ag.saat() / 1000, this.ctx); try { await this.g.hazirla?.(); } catch (e) { console.warn(e); } this.eraGoster();
    this.yukleniyor = false; this.perde(false); this.ui.baslik(`Bölüm ${no}`, m.ad, m.alt); Ses.muzik(m.muzik || 'ana'); Ses.muzikEra(this.era); if (this.kurucu) for (const id of no === 1 ? ['usta_giris1', 'guguk_giris', 'usta_giris2', 'usta_giris3', 'usta_bolum1'] : m.giris || []) this.ctx.konus(id); if (no === 1) this.ui.ogret?.(['yuru', 'bak', 'zipla', 'atil', 'kullan', ...(this.eralar.length > 1 ? ['era'] : []), 'mikrofon']); this.son = performance.now();
  }
  bolumKapat() { this.birlesik = false; if (this.B) { this.B.yok(); this.B = null; this.bol = null; this.v = null; } this.fizik.temizle(); this.basili = null; this.ui.kullan(null); this.ui.isaretler([]); this.ui.ilerleme(null); this.ui.gorev(null); this.ui.ipucu(null); }
  sonrakiBolum() { if (this.gecis) return; this.gecis = true; this.ctx.olay('gecis'); setTimeout(() => { this.gecis = false; if (this.durum.bolum >= SON_BOLUM) { this.durum.asama = 'son'; this.durum.bitis = this.ag.saat(); this.durumYay(); this.sonAc(); } else this.bolumHazirla(this.durum.bolum + 1); }, 1800); }
  sonAc() {
    Ses.muzik('son'); const L = this.idler().map(id => ({ id, ad: this.adi(id), karakter: this.kar(id), i: id === this.benId ? this.benIst : this.ist[id] || {} })), kul = new Set(), od = [], en = (alan, unvan, ac) => { const a = L.filter(o => !kul.has(o.id) && (o.i[alan] || 0) > 0).sort((x, y) => y.i[alan] - x.i[alan])[0]; if (a) { kul.add(a.id); od.push({ ad: a.ad, karakter: a.karakter, unvan, aciklama: ac(a.i[alan]) }); } };
    en('konus', 'Çene Çalar Saat', v => `${Math.round(v)} saniye hiç susmadı`); en('dus', 'Yerçekimi Müfettişi', v => `${v} kez düştü, yer hâlâ sağlam`); en('duygu', 'Halay Başı', v => `${v} kez kendini tutamadı`); en('carp', 'Kaza Kırım Raporu', v => `${v} kez bir şeye çarptı`); en('zip', 'Yaylı Taban', v => `${v} kez zıpladı`); for (const o of L) if (!kul.has(o.id)) od.push({ ad: o.ad, karakter: o.karakter, unvan: 'Ayın Kalfası', aciklama: 'Kimse fark etmedi ama işi o bitirdi' });
    this.ui.ekran('son'); this.ui.son({ sure: ((this.durum.bitis || this.ag.saat()) - this.durum.bas) / 1000, oduller: od, kurucuMu: this.kurucu });
  }

  // ---------- yerel oyuncu ----------
  adi(id) { return this.ag.oyuncular.get(id)?.ad || this.sahte.get(id)?.ad || 'Oyuncu'; }
  kar(id) { return this.ag.oyuncular.get(id)?.karakter || this.sahte.get(id)?.karakter || 'makas'; }
  dogur() { const B = this.B, k = this.kontrolNo ? B.kontroller[this.kontrolNo - 1] : null, s = Math.max(0, this.idler().indexOf(this.benId)), kay = (s - 1.5) * 1.1; if (k?.dogus) this.o.koy(k.dogus[0] + kay, k.dogus[1], k.dogus[2], k.donus || 0); else { const p = B.dogus[this.era]; this.o.koy(p[0] + kay, p[1], p[2], B.dogusDonus); } this.kam.ilk = true; }
  eraGoster() { if (this.B) this.B.eralar.forEach((g, i) => { g.visible = i === this.era; }); }
  eraGec(e, aninda = false) {
    const eski = this.era; this.era = e; this.g.eraAyarla(e, aninda); this.eraGoster(); this.benKar?.hayalet(null); this.benKar?.era(e); for (const u of this.uzak.values()) this.uzakHayalet(u); Ses.muzikEra(e); this.ui.era(e, this.eralar); this.gorevYazi = null; this.z.g = 0;
    if (!aninda && eski !== e) { Ses.cal('era_gecis'); this.efektler.at('zaman', this.o.x, this.o.y + 0.5, this.o.z); this.o.zemin = this.o.tasiyan = null; this.o.hak = 1; this.bekle = 0.3; const y = this.fizik.zemin(this.o.x, this.o.y + 1.2, this.o.z, e); if (y > this.o.y && y - this.o.y < 1.4) this.o.y = y; }
  }
  sonrakiEra() { const L = this.eralar; if (L.length < 2 || this.o.don) return; this.birak(); const h = this.digerEra; this.digerEra = null; this.eraGec(h != null && h !== this.era && L.includes(h) ? h : L[(L.indexOf(this.era) + 1) % L.length]); /* iş hangi zamandaysa önce oraya */ this.ui.ogretBitti?.('era'); }
  dustu() { this.benIst.dus++; Ses.cal('dusme'); this.efektler.at('kopuk', this.o.x, this.o.y + 2, this.o.z); if (this.kurucu ? Math.random() < 0.16 : false) this.ctx.konus('guguk_dustu' + (1 + Math.random() * 3 | 0)); this.birak(); this.dogur(); Ses.cal('dogus'); this.efektler.at('parilti', this.o.x, this.o.y + 0.6, this.o.z); }
  eylemYolla(ad, v, bas) { const p = { ad, v, bas, k: [this.o.x, this.o.y, this.o.z, this.era] }; if (this.kurucu) this.eylemIsle(p, this.benId); else this.ag.gonder('e', p); }
  eylemIsle(p, id) {
    if (!this.bol || !this.durum.d) return; const kim = { id, era: p.k[3], eralar: this.durum.roller[id] || [p.k[3]], x: p.k[0], y: p.k[1], z: p.k[2] }; let T = this.tutulan.get(id); if (!T) this.tutulan.set(id, T = []);
    if (p.bas === true) T.push({ ad: p.ad, v: p.v, era: kim.era }); else if (p.bas === false) { const i = T.findIndex(t => t.ad === p.ad); if (i >= 0) T.splice(i, 1); } this.bol.eylem?.(this.durum.d, p.ad, p.v, kim, this.ctx, p.bas); this.z.d = 0;
  }
  olayIsle(ad, v) {
    if (!this.ctx || !this.bol && ad !== 'konus') return; switch (ad) {
      case 'ses': Ses.cal(v.ad, { ...v, yer: v.yer ? V.set(...v.yer) : undefined }); break;
      case 'konus': this.siraKonus = this.siraKonus.then(async () => { const k = Ses.KONUSMALAR?.[v]; if (!k) return; const p = Ses.konus(v); this.ui.altyazi(k.kim, k.metin, k.sure || Math.max(2, k.metin.length * 0.07)); this.konusan = v; await p; this.konusan = null; }).catch(() => {}); break;
      case 'cozuldu': Ses.cal('bulmaca_cozuldu'); if (v?.yer) this.efektler.at('konfeti', ...v.yer); if (v?.yazi) this.ui.bildirim(v.yazi); this.takili = 0; break;
      case 'savur': if (v.id === this.benId || v.id === '*') { this.o.savur(v.x || 0, v.y || 0, v.z || 0, v.sersem || 0); this.benIst.carp++; Ses.cal('carpma'); this.g.sarsinti(0.4); this.efektler.at('yildiz', this.o.x, this.o.y + 1, this.o.z); } break;
      case 'isinla': if (v.id === this.benId || v.id === '*') { this.birak(); this.o.koy(v.x, v.y, v.z, v.donus || 0); this.kam.ilk = true; } break;
      case 'bildirim': this.ui.bildirim(v); break; case 'sars': this.g.sarsinti(v); break; case 'efekt': this.efektler.at(v.ad, ...v.yer, v); break;
      case 'gecis': Ses.cal('konfeti'); this.efektler.at('konfeti', this.o.x, this.o.y + 2, this.o.z); this.duygu = 'dans'; this.duyguT = 2.5; setTimeout(() => this.perde(true), 1200); break;
    } this.bol?.olay?.(ad, v, this.ctx, this.v);
  }
  birak() { if (this.basili) { const e = this.basili; this.basili = null; if (e.tut) this.eylemYolla(e.eylem, e.veri, false); } this.dolum = 0; }
  etkilesimAdim(g, dt) {
    const o = this.o, d = this.durum.d; this.bekle -= dt; let en = null, enU = 1e9;
    if (!o.don && !o.sersem) for (const e of this.B.etkilesimler) { if (!e.eralar.includes(this.era)) continue; const u = Math.hypot(e.pos.x - o.x, (e.pos.y - o.y - 0.5) * 0.8, e.pos.z - o.z); if (u > e.r || u >= enU || e.kosul && !e.kosul(d, this.ctx)) continue; en = e; enU = u; }
    if (this.basili && (this.basili !== en || !g.kullanBasili)) this.birak();
    if (en && g.kullan && this.bekle <= 0 && !this.basili) { this.kullandi = 0.35; if (en.sure || en.tut) { this.basili = en; this.dolum = 0; if (en.tut) this.eylemYolla(en.eylem, en.veri, true); } else { this.eylemYolla(en.eylem, en.veri); this.bekle = en.ara ?? 0.3; } this.ui.ogretBitti?.('kullan'); }
    if (this.basili?.sure) { this.kullandi = 0.2; this.dolum += dt / this.basili.sure; if (this.dolum >= 1) { const e = this.basili; this.basili = null; this.dolum = 0; this.eylemYolla(e.eylem, e.veri); this.bekle = 0.3; } } else if (this.basili) this.kullandi = 0.2;
    if (en) { V.copy(en.pos); V.y += en.yaziY ?? 0.9; const e = this.ekrana(V); this.ui.kullan({ yazi: typeof en.yazi === 'function' ? en.yazi(d, this.ctx) : en.yazi, x: e.x, y: e.y, dolum: this.dolum, basili: !!(en.sure || en.tut) }); } else this.ui.kullan(null);
  }
  ekrana(v) { const c = this.g.camera; ek.w = innerWidth; ek.h = innerHeight; W.copy(v).applyMatrix4(c.matrixWorldInverse); const arka = W.z > -0.1; W.applyMatrix4(c.projectionMatrix); let x = W.x, y = W.y; if (arka) { x = -x; y = -Math.abs(y) - 1; } ek.kenar = arka || Math.abs(x) > 0.9 || Math.abs(y) > 0.8; ek.aci = Math.atan2(-y, x); if (ek.kenar) { const k = Math.min(0.9 / Math.abs(x || 1e-3), 0.72 / Math.abs(y || 1e-3)); x *= k; y *= k; } ek.x = (x * 0.5 + 0.5) * ek.w; ek.y = (-y * 0.5 + 0.5) * ek.h; return ek; }

  // ---------- uzak oyuncular ----------
  uzakEkle(id) { const u = { id, ad: this.adi(id), karakter: null, buf: [], x: 0, y: -50, z: 0, donus: 0, hiz: 0, vy: 0, yerde: true, era: this.durum.roller[id]?.[0] ?? 1, duygu: null, durum: { hiz: 0, vy: 0, yerde: true, donus: 0, konusma: 0, duygu: null } }; this.uzak.set(id, u); this.uzakGiydir(u, this.kar(id)); }
  uzakGiydir(u, k) { if (u.kar) { u.kar.kok.removeFromParent(); u.kar.yok?.(); } u.karakter = k; u.kar = karakterYap(k, u.era); u.kar.kok.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.g.scene.add(u.kar.kok); u.etiket?.removeFromParent(); u.etiket = etiketYap(u.ad); u.etiket.position.y = 1.75; u.kar.kok.add(u.etiket); this.uzakHayalet(u); if (this.durum.asama === 'lobi') this.lobiDiz(); }
  uzakHayalet(u) { if (!u.kar) return; const h = this.durum.asama === 'oyun' && u.era !== this.era && !this.birlesik ? u.era : null; u.kar.era(u.era); u.kar.hayalet(h); u.hayalet = h; u.tasidigi = null; }
  uzakSil(id) { const u = this.uzak.get(id); if (!u) return; u.kar?.kok.removeFromParent(); u.kar?.yok?.(); this.uzak.delete(id); }
  konumAl(id, v) { const u = this.uzak.get(id); if (!u) return; u.buf.push({ t: this.ag.saat(), a: v.a, b: v.b, n: v.n }); if (u.buf.length > 10) u.buf.shift(); u.yerde = !!(v.a[6] & 1); u.kullan = !!(v.a[6] & 2); u.sersem = !!(v.a[6] & 4); u.duygu = DUYGU[(v.a[6] >> 3) - 1] || null; if (u.era !== v.a[7]) { u.era = v.a[7]; this.uzakHayalet(u); if (this.durum.asama === 'oyun') this.efektler.at('zaman', u.x, u.y + 0.5, u.z); } }
  uzakAdim(u, dt) {
    const B = u.buf, son = B.at(-1); if (son) { const rt = this.ag.saat() - 130; let a = B[0], b = son; for (let i = B.length - 1; i > 0; i--) if (B[i - 1].t <= rt) { a = B[i - 1]; b = B[i]; break; } const k = b.t > a.t ? sar((rt - a.t) / (b.t - a.t), 0, 1.25) : 1, A = a.a, C = b.a, ay = a.n === b.n; let x = ay ? A[0] + (C[0] - A[0]) * k : C[0], y = ay ? A[1] + (C[1] - A[1]) * k : C[1], z = ay ? A[2] + (C[2] - A[2]) * k : C[2], d = A[3] + aciFark(C[3] - A[3]) * k;
      if (b.n != null) { const p = this.fizik.katilar[b.n]; if (p) { const wx = x * p.c + z * p.s, wz = -x * p.s + z * p.c; x = p.x + wx; y += p.y; z = p.z + wz; d += p.donus; } } u.x = x; u.y = y; u.z = z; u.donus = d; u.hiz = C[4]; u.vy = C[5]; }
    const D = u.durum, o = this.ag.oyuncular.get(u.id); D.hiz = u.hiz; D.vy = u.vy; D.yerde = u.yerde; D.donus = u.donus; D.konusma = o?.konusma || 0; D.duygu = u.duygu; D.kullan = u.kullan; D.carpildi = u.sersem; D.tasi = this.durum.d?.tasi?.[u.id] || null; u.kar.kok.position.set(u.x, u.y, u.z); u.kar.kok.rotation.y = u.donus; u.kar.guncelle(dt, D); this.tasit(u, u.kar, D.tasi); if (u.etiket) u.etiket.visible = this.durum.asama === 'oyun';
  }
  tasit(u, kar, ad) { if (u.tasidigi === ad) return; u.tasidigi = ad; u.yuk?.removeFromParent(); u.yuk = null; if (ad) { u.yuk = esya(ad, { era: u.era ?? this.era }); (kar.kok.userData.el || kar.kok).add(u.yuk); } }
  herkes() { const L = this._h ||= []; L.length = 0; for (const id of this.idler()) { if (id === this.benId) { const b = this.benBilgi; b.x = this.o.x; b.y = this.o.y; b.z = this.o.z; b.era = this.era; b.eralar = this.eralar; b.yerde = this.o.yerde; b.zemin = (this.o.zemin || this.o.tasiyan)?.ad; b.karakter = this.kar(id); b.sersem = this.o.sersem > 0; b.ucuyor = !!this.o.ucus; L.push(b); } else { const u = this.uzak.get(id); if (u) { u.eralar = this.durum.roller[id] || [u.era]; u.zemin = u.buf.at(-1)?.b; L.push(u); } } } return L; }

  // ---------- kurucu adımı ----------
  kurucuAdim(dt) {
    const d = this.durum.d, H = this.herkes(), n = this.ag.saat(); let kn = d.kn || 0;
    for (const p of this.B.plakalar) { let s = 0, iz = false; for (const o of H) if (p.eralar.includes(o.era) && Math.abs(o.y - p.pos.y) < 0.7 && Math.hypot(o.x - p.pos.x, o.z - p.pos.z) < p.r) { s++; if (o.eralar.length > 1) iz = true; } p.son ||= 0; if (s) p.son = iz && p.iz ? n + p.iz * 1000 : 0; const deger = s || (p.son > n ? 1 : 0); if ((d.plaka[p.id] || 0) !== deger) { const v = d.plaka[p.id] || 0; d.plaka[p.id] = deger; if (!v !== !deger) this.ctx.olay('ses', { ad: deger ? 'plaka_bas' : 'plaka_birak', yer: p.pos.toArray() }); } }
    for (const o of H) for (const k of this.B.kontroller) if (k.no > kn && k.eralar.includes(o.era) && icinde(o, k)) kn = k.no; if (kn !== (d.kn || 0)) d.kn = kn;
    this.bol.adim?.(d, this.c, dt, this.ctx); const C = this.B.cikisKutu; if (C && !this.gecis && (!C.kosul || C.kosul(d)) && H.length && H.every(o => icinde(o, C))) this.sonrakiBolum();
  }
  arkaPlan() { if (this.durum.asama === 'oyun' && this.B && this.kurucu && !this.yukleniyor) { this.kurucuAdim(0.25); this.dYay(); this.ag.gonder('c', { s: this.durum.surum, t: this.ag.saat(), c: this.c }, { guvenilir: false }); } this.ag?.guncelle?.(); }
  canli() { if (this.kurucu) return this.c; const B = this.cBuf; if (!B.length) return this.c; const rt = this.ag.saat() - 130; let a = B[0], b = B.at(-1); for (let i = B.length - 1; i > 0; i--) if (B[i - 1].t <= rt) { a = B[i - 1]; b = B[i]; break; } const k = b.t > a.t ? sar((rt - a.t) / (b.t - a.t), 0, 1.3) : 1; for (const q in b.c) { const x = a.c[q], y = b.c[q]; this.c[q] = typeof y === 'number' && typeof x === 'number' && q[0] !== '_' ? x + (y - x) * k : y; } return this.c; }

  // ---------- kare ----------
  kare = an => {
    requestAnimationFrame(this.kare); let dt = Math.min(0.05, (an - this.son) / 1000); this.son = an; if (!(dt > 0)) return; this.t += dt; const g = this.girdi.oku(); if (g.mikrofon) this.mikrofon(); this.ag.guncelle?.(); Ses.guncelle?.(dt);
    if (this.durum.asama === 'oyun' && this.B && !this.yukleniyor) this.oyunKare(g, dt); else if (this.lobi) this.lobiKare(dt); else if (this.durum.asama === 'son') this.sonKare(dt);
    this.efektler.adim(dt, this.g.camera.userData.yukseklik || innerHeight * Math.min(2, devicePixelRatio), this.g.camera.fov); this.g.ciz(dt); if (this.kareSonrasi) this.kareSonrasi();
  };
  oyunKare(g, dt) {
    const o = this.o, d = this.durum.d, t = this.ag.saat() / 1000, B = this.B; if (this.kurucu) this.kurucuAdim(dt); const c = this.canli();
    this.herkes(); this.bol.guncelle?.(this.v, d, c, dt, t, this.ctx); this.dekorlar[this.era].userData.guncelle?.(dt, t);
    o.adim(g, this.kam.yon, this.era, dt, this.hareketSesi); this.fizik.kareSonu(); if (g.eraDegis) this.sonrakiEra(); if (o.y < B.dusmeY) this.dustu();
    for (const k of B.kontroller) if (k.no > this.kontrolNo && k.eralar.includes(this.era) && icinde(o, k)) { this.kontrolNo = k.no; if (k.dogus) { Ses.cal('can'); this.efektler.at('parilti', o.x, o.y + 1, o.z); this.ui.bildirim('Kayıt noktası'); } }
    let kz = this.bol.kamera?.mesafe ?? 7.4; for (const b of B.bolgeler) { const i = b.eralar.includes(this.era) && icinde(o, b); if (i && b.kamera) kz = b.kamera.mesafe ?? kz; if (i !== b.icinde) { b.icinde = i; (i ? b.gir : b.cik)?.(this.ctx); } } this.kam.hedefUz = kz * (this.girdi.dokunmatik ? 0.84 : 0.92); // telefonda karakter küçük kalmasın
    if (g.duygu) { this.duygu = g.duygu; this.duyguT = 2.4; this.benIst.duygu++; if (g.duygu === 'gul') Ses.cal('kahkaha'); if (g.duygu === 'dans') Ses.cal('dans_vur'); } if (this.duygu && ((this.duyguT -= dt) <= 0 || o.hiz > 1.5 && this.duyguT < 2)) this.duygu = null;
    this.etkilesimAdim(g, dt); this.kullandi = Math.max(0, (this.kullandi || 0) - dt); this.kam.adim(g, o, this.era, dt, this.girdi.dokunmatik); this.g.camera.updateMatrixWorld(); this.g.izle(V.set(o.x, o.y, o.z)); this.g.odak?.(this.kam.uz);
    if (!this.benKar || this.benKarAd !== this.kar(this.benId)) this.benGiydir(); const D = this.benDurum, ben = this.ag.oyuncular.get(this.benId); D.hiz = o.hiz; D.vy = o.vy; D.yerde = o.yerde; D.donus = o.donus; D.konusma = ben?.konusma || 0; D.duygu = this.duygu; D.kullan = this.kullandi > 0; D.carpildi = o.sersem > 0; D.tasi = d.tasi?.[this.benId] || null; this.benKar.kok.position.set(o.x, o.gy, o.z); this.benKar.kok.rotation.y = o.donus; this.benKar.kok.visible = this.kam.uz > 1.7; this.benKar.guncelle(dt, D); this.tasit(this, this.benKar, D.tasi);
    if (D.konusma > 0.12) this.benIst.konus += dt; this.benIst.yol += o.hiz * dt; this.adimSesi(dt);
    for (const u of this.uzak.values()) { this.uzakAdim(u, dt); this.golge(u, u.x, u.y, u.z, u.era === this.era); } this.golge(this, o.x, o.y, o.z, true); Ses.dinleyici?.(V.set(o.x, o.y + 1, o.z), this.kam.yon);
    // yayınlar
    this.z.k -= dt; if (this.z.k <= 0 && this.uzak.size) { this.z.k = 1 / 16; const p = o.zemin ? o.zemin.ad && o.zemin : o.tasiyan, a = this.kon ||= [0, 0, 0, 0, 0, 0, 0, 0], y = v => Math.round(v * 100) / 100; let x = o.x, yy = o.y, z = o.z, dn = o.donus; if (p?.oynar) { const wx = x - p.x, wz = z - p.z; x = wx * p.c - wz * p.s; z = wx * p.s + wz * p.c; yy -= p.y; dn -= p.donus; } a[0] = y(x); a[1] = y(yy); a[2] = y(z); a[3] = y(aciFark(dn)); a[4] = y(o.hiz); a[5] = y(o.vy); a[6] = (o.yerde ? 1 : 0) | (this.kullandi > 0 ? 2 : 0) | (o.sersem > 0 ? 4 : 0) | (DUYGU.indexOf(this.duygu) + 1) << 3; a[7] = this.era; this.ag.gonder('k', p ? p.oynar ? { a: [...a], b: p.ad, n: p.no } : { a: [...a], b: p.ad } : { a: [...a] }, { guvenilir: false }); }
    if (this.kurucu) { this.z.d -= dt; if (this.z.d <= 0) { this.z.d = 0.07; this.dYay(); } this.z.c -= dt; if (this.z.c <= 0) { this.z.c = 1 / 15; if (Object.keys(c).length) this.ag.gonder('c', { s: this.durum.surum, t: this.ag.saat(), c }, { guvenilir: false }); } }
    this.z.i -= dt; if (this.z.i <= 0) { this.z.i = 4; if (this.uzak.size) this.ag.gonder('ist', this.benIst); } this.z.h -= dt; if (this.z.h <= 0) { this.z.h = 0.12; this.hud(d); } this.isaretle();
  }
  hareketSesi = { zipla: () => { Ses.cal('zipla', { ses: 0.5, perde: 0.95 + Math.random() * 0.1 }); this.benIst.zip++; this.ui.ogretBitti?.('zipla'); }, cift: () => { Ses.cal('zipla', { ses: 0.5, perde: 1.25 }); this.efektler.at('toz', this.o.x, this.o.y, this.o.z); }, kon: v => { Ses.cal('konma', { ses: sar(v / 16, 0.2, 0.8) }); this.efektler.at('toz', this.o.x, this.o.y + 0.05, this.o.z, { n: v > 9 ? 9 : 4 }); }, atil: () => { Ses.cal('era_gecis', { ses: 0.35, perde: 1.7 }); this.efektler.at('toz', this.o.x, this.o.y + 0.4, this.o.z, { n: 9 }); this.ui.ogretBitti?.('atil'); }, yay: () => { Ses.cal('buyu', { ses: 0.7, perde: 1.4 }); } };
  adimSesi(dt) { const o = this.o; if (!o.yerde || o.hiz < 1) return; this.yolSay = (this.yolSay || 0) + o.hiz * dt; if (this.yolSay > 1.7) { this.yolSay = 0; Ses.cal(['adim_ahsap', 'adim_seramik', 'adim_metal'][this.era], { ses: 0.22, perde: 0.9 + Math.random() * 0.2 }); this.ui.ogretBitti?.('yuru'); } }
  golge(u, x, y, z, ac) { if (!u.leke) { u.leke = new THREE.Mesh(LG, LM); u.leke.renderOrder = 2; this.g.scene.add(u.leke); } const h = this.fizik.zemin(x, y + 0.2, z, this.era), f = y - h; u.leke.visible = ac && f < 9; if (u.leke.visible) { u.leke.position.set(x, h + 0.03, z); u.leke.scale.setScalar(Math.max(0.35, 1 - f * 0.08)); } }
  benGiydir(kr = this.kar(this.benId)) { this.benKar?.kok.removeFromParent(); this.benKar?.yok?.(); this.benKarAd = kr; this.benKar = karakterYap(this.benKarAd, this.era); this.benKar.kok.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.tasidigi = null; this.benDurum = { hiz: 0, vy: 0, yerde: true, donus: 0, konusma: 0, duygu: null }; this.g.scene.add(this.benKar.kok); }

  // ---------- gösterge ----------
  hud(d) {
    let G = this.bol.gorev?.(d, this.era, this.ctx) || null; this.digerEra = null; if ((!G || G.bekle) && this.eralar.length > 1) for (const e of this.eralar) { if (e === this.era) continue; const h = this.bol.gorev(d, e, this.ctx); if (h && !h.bekle) { this.digerEra = e; G = { yazi: `${this.girdi.dokunmatik ? 'Saat düğmesine bas' : 'Q tuşuna bas'}: ${ERA_AD[e]} zamanında iş var`, yer: null, ipucu: h.yazi }; break; } }
    this.ui.era(this.era, this.eralar, this.digerEra);
    if (this.dDegisti) { this.dDegisti = false; } const y = G?.yazi || null; if (y !== this.gorevYazi) { this.gorevYazi = y; this.ui.gorev(y); this.takili = 0; this.ui.ipucu(null); } this.gorevSimdi = G; this.takili = (this.takili || 0) + 0.12; if (G?.ipucu && this.takili > (this.digerEra !== null ? 1 : 45)) { if (!this.ipucuVar) { this.ipucuVar = true; this.ui.ipucu(G.ipucu); if (this.takili > 40 && this.t - (this.ipucuSes || -200) > 150) { this.ipucuSes = this.t; Ses.konus('usta_ipucu'); this.ui.altyazi('Zamani Usta', Ses.KONUSMALAR.usta_ipucu.metin, 4.4); } } } else this.ipucuVar = false;
    let kon = false; for (const [id, a] of this.ag.oyuncular) if (id !== this.benId && !a.susturuldu && a.konusma > 0.15) kon = true; this.kisT = kon ? 0.8 : (this.kisT || 0) - 0.12; if (this.kisT > 0 !== !!this.kisik) { this.kisik = this.kisT > 0; Ses.kis?.(this.kisik); }
    const L = this._l ||= []; L.length = 0; for (const id of this.idler()) { const a = this.ag.oyuncular.get(id); L.push({ id, ad: this.adi(id), karakter: this.kar(id), era: id === this.benId ? this.era : this.uzak.get(id)?.era ?? 1, konusma: a?.konusma || 0, sesVar: a?.sesVar, susturuldu: a?.susturuldu, durum: a?.durum, benMi: id === this.benId }); } this.ui.oyuncular(L);
  }
  isaretle() { const L = this._i ||= []; L.length = 0; const G = this.gorevSimdi; if (G?.yer) for (const p of Array.isArray(G.yer[0]) ? G.yer : [G.yer]) { V.set(p[0], p[1], p[2]); if (V.distanceTo(this.g.camera.position) < 5) continue; const e = this.ekrana(V); L.push({ x: e.x, y: e.y, kenar: e.kenar, aci: e.aci, renk: '#ffd23c', yazi: G.kisa || '' }); } this.ui.isaretler(L); }

  // ---------- lobi sahnesi ----------
  lobiSahnesi() { if (this.lobi) return; const g = this.lobi = new THREE.Group(); this.lobiDekor = dekorKur(1, 0); g.add(this.lobiDekor); this.g.scene.add(g); this.g.eraAyarla(1, true); this.g.bolumIsigi?.({ bolum: 0 }); this.lobiDiz(); }
  lobiKapat() { if (!this.lobi) return; this.lobi.removeFromParent(); this.lobi = null; }
  lobiDiz() { if (!this.lobi) return; let i = 0; for (const id of this.idler()) { const x = (i++ - (this.idler().length - 1) / 2) * 1.7; if (id === this.benId) { this.lobiX = x; continue; } const u = this.uzak.get(id); if (u) { u.buf.length = 0; u.x = x; u.y = 0; u.z = 0; u.donus = Math.PI; u.hiz = 0; u.yerde = true; } } }
  lobiKare(dt) {
    const c = this.g.camera, t = this.t, ic = !!this.ag.ben; c.position.set(Math.sin(t * 0.12) * 0.7, 1.75, 6.2); c.lookAt(0, 0.95, 0); this.g.izle(V.set(0, 0, 0)); this.g.odak?.(6); this.lobiDekor.userData.guncelle?.(dt, t);
    const kr = ic ? this.kar(this.benId) : this.ui.secili || 'makas'; if (!this.benKar || this.benKarAd !== kr) this.benGiydir(kr);
    const D = this.benDurum; D.hiz = 0; D.yerde = true; D.konusma = this.ag.oyuncular?.get(this.benId)?.konusma || 0; D.duygu = Math.sin(t * 0.5) > 0.93 ? 'selam' : null; D.tasi = null; D.donus = Math.PI; this.benKar.hayalet(null); this.benKar.kok.visible = true; this.benKar.kok.position.set(ic ? this.lobiX || 0 : 0, 0, 0); this.benKar.kok.rotation.y = Math.PI; this.benKar.guncelle(dt, D); for (const u of this.uzak.values()) this.uzakAdim(u, dt);
    this.z.h -= dt; if (ic && this.z.h <= 0) { this.z.h = 0.15; this.lobiCiz(); }
  }
  lobiCiz() { if (this.durum.asama !== 'lobi' || !this.ag?.ben) return; this.lobiDiz(); const r = this.kurucu ? rolDagit(this.idler(), this.durum.kay) : this.durum.roller; this.ui.lobi({ kod: this.kod, kurucuMu: this.kurucu, enFazla: 4, oyuncular: this.idler().map(id => { const o = this.ag.oyuncular.get(id) || this.sahte.get(id); return { id, ad: o.ad, karakter: o.karakter, sira: o.sira, eralar: r[id] || [], durum: o.durum, konusma: o.konusma, sesVar: o.sesVar, susturuldu: o.susturuldu, benMi: id === this.benId, kurucu: id === this.ag.kurucuId }; }) }); }
  sonKare(dt) { if (!this.B) return; this.bol?.guncelle?.(this.v, this.durum.d, this.c, dt, this.ag.saat() / 1000, this.ctx); this.dekorlar[this.era].userData.guncelle?.(dt, this.t); this.fizik.kareSonu(); this.kam.yon += dt * 0.15; this.kam.hedefUz = 8; const o = this.o; this.kam.adim({ bakX: 0, bakY: 0, x: 0 }, o, this.era, dt); this.benDurum.duygu = 'dans'; this.benDurum.hiz = 0; this.benKar.guncelle(dt, this.benDurum); for (const u of this.uzak.values()) { u.kar.hayalet(null); u.duygu = 'dans'; this.uzakAdim(u, dt); } if (Math.random() < dt * 1.5) this.efektler.at('konfeti', o.x + Math.random() * 8 - 4, o.y + 4, o.z + Math.random() * 8 - 4); }

  // ---------- deneme (yalnız ?deneme) ----------
  denemeKur() {
    window.__oyun = this; const n = +P.get('n') || 1, b = +P.get('bolum');
    this.sahteEkle = k => { for (let i = 0; i < k; i++) { const id = 'sahte' + (this.sahte.size + 1), kr = KARAKTERLER[(this.sahte.size + 1) % 4].id; this.sahte.set(id, { id, ad: 'Bot ' + (this.sahte.size + 1), karakter: kr, sira: 10 + this.sahte.size, durum: 'dogrudan', konusma: 0 }); } };
    // sahte ya da gerçek oyuncuyu yerleştir / eylem yaptır
    this.git = (id, x, y, z, era, zemin) => { if (id === this.benId || id === 'ben') { if (era !== undefined && era !== this.era) this.eraGec(era, true); this.o.koy(x, y, z, this.o.donus); } else { const u = this.uzak.get(id); if (era === undefined) era = u.era; u.buf.length = 0; this.konumAl(id, { a: [x, y, z, 0, 0, 0, 1, era], b: zemin }); Object.assign(u, { x, y, z }); } };
    this.kullanBot = (id, eylem, veri) => { const kendim = id === 'ben' || id === this.benId, p = kendim ? this.o : this.uzak.get(id), era = kendim ? this.era : p.era; const e = this.B.etkilesimler.find(q => q.eylem === eylem && (veri === undefined || JSON.stringify(q.veri) === JSON.stringify(veri)) && q.eralar.includes(era)); if (!e) return 'etkilesim yok'; const u = Math.hypot(e.pos.x - p.x, (e.pos.y - p.y - 0.5) * 0.8, e.pos.z - p.z); if (u > e.r) return 'uzak ' + u.toFixed(2); if (e.kosul && !e.kosul(this.durum.d, this.ctx)) return 'kosul yok'; this.eylemIsle({ ad: e.eylem, v: e.veri, bas: e.tut ? true : undefined, k: [p.x, p.y, p.z, era] }, kendim ? this.benId : id); return 'tamam'; };
    this.birakBot = (id, eylem, veri) => { const p = id === 'ben' ? this.o : this.uzak.get(id); this.eylemIsle({ ad: eylem, v: veri, bas: false, k: [p.x, p.y, p.z, p.era ?? this.era] }, id === 'ben' ? this.benId : id); };
    if (b) { this.ag.tekBasina('Deneme', P.get('kar') || 'makas'); this.sahteEkle(n - 1); this.oyuncularDegisti(); this.oyunuBaslat(b); }
  }
}
const ek = { x: 0, y: 0, kenar: false, aci: 0, w: 0, h: 0 }, W = new THREE.Vector3();
const LG = new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2), LM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float d=length(u-.5)*2.; gl_FragColor=vec4(0.,0.,0.,.42*smoothstep(1.,.2,d)); }' });
function etiketYap(ad) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = '700 36px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#1b1210'; x.strokeText(ad || '', 128, 34, 244); x.fillStyle = '#fff'; x.fillText(ad || '', 128, 34, 244); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(1.7, 0.425, 1); s.renderOrder = 6; return s; }

new Oyun().basla().catch(e => { console.error(e); const h = document.getElementById('cokus'); if (h) { h.hidden = false; h.querySelector('p').textContent = 'Bu cihaz oyunu açamadı. Tarayıcını güncelleyip tekrar dene.'; } });
