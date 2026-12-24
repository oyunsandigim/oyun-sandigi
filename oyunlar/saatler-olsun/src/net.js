// Ağ: 2-4 kişilik odalar, sunucusuz. Oyuncular birbirine doğrudan (WebRTC) bağlanır;
// bağlanamayan çiftlerin verisi buluşma servislerinden şifreli olarak aktarılır.
import { Sinyal, sifreKur, kodUret, kodDuzelt, kodGecerli, yeniKimlik, GERCEK_SINYALLER } from './net-sinyal.js';
import { Es, GERCEK_ICE, artanNo } from './net-es.js';
import { SesHatti } from './net-ses.js';

const EN_FAZLA = 4;
const AKTAR_ARA = 160;      // aktarmada iki paket arası en az süre (ms)
const SESSIZ_SINIR = 7000;  // bu kadar ses çıkmayan oyuncu kopmuştur
const SEKME_SINIR = 25000;  // ama WebRTC hâlâ bağlıysa (başka sekmeye geçmiş olabilir) bu kadar beklenir
const UNUTMA = 60000;       // kopan oyuncunun yeri listede bu kadar durur
const KORUNAN = new Set(['id', 'sira', 'ping', 'durum', 'konusma', 'sesVar', 'susturuldu', 'ses', 'gizli', '_m']);

const simdi = () => performance.now();
const hata = (kod, metin) => Object.assign(new Error(metin), { kod });
const depo = {
  al() { try { return JSON.parse(sessionStorage.getItem('so-ag')) ?? {}; } catch { return {}; } },
  koy(v) { try { sessionStorage.setItem('so-ag', JSON.stringify({ ...this.al(), ...v })); } catch {} },
};

// Sekmenin kimliği: yenilemede aynı kalır; "sekmeyi çoğalt" ile kopyalanırsa yenisi üretilir
let kimlikSozu = null;
const kimlikAl = () => (kimlikSozu ??= (async () => {
  let id = depo.al().id ?? yeniKimlik();
  const kilitle = (ad) => new Promise((coz) => {
    navigator.locks.request('so-' + ad, { ifAvailable: true }, (k) => { coz(!!k); return k ? new Promise(() => {}) : undefined; }).catch(() => coz(true));
  });
  if (navigator.locks) {
    let bos = await kilitle(id);
    for (let i = 0; !bos && i < 3; i++) { await new Promise((c) => setTimeout(c, 120)); bos = await kilitle(id); }
    if (!bos) { id = yeniKimlik(); await kilitle(id); }
  }
  depo.koy({ id });
  return id;
})());

export class Ag extends EventTarget {
  static kodDuzelt = kodDuzelt;
  static kodGecerli = kodGecerli;
  // Sekme yenilendiyse dönülebilecek oda: { kod, ad, karakter } | null
  static get sonOda() { return depo.al().oda ?? null; }

  constructor({ sinyaller, ctxAl, ice } = {}) {
    super();
    this.sinyaller = sinyaller?.length ? sinyaller : GERCEK_SINYALLER;
    this.ice = ice ?? GERCEK_ICE;
    this.dinleyen = new Map(); this.tercih = new Map();
    this.ses = new SesHatti(ctxAl, (neden) => this.mikrofonDegisti(neden));
    this.sifirla();
    addEventListener('pagehide', () => { // sayfa kapanıyor: hazır veda mesajını yolla
      if (!this.odada) return;
      for (const es of this.esler.values()) es.hizliYolla('[0,{"v":1}]'), es.g?.readyState === 'open' && es.g.send('[-1,"#v",1]');
      this.sinyal?.sayfaVeda(this.vedaZarfi);
    });
    document.addEventListener('visibilitychange', () => {
      if (!this.odada) return;
      this.ben.gizli = document.hidden; this.profilYay(); this.degisti();
      if (!document.hidden) { this.sinyal?.durt(); this.tik(); }
    });
  }
  sifirla() {
    this.kod = null; this.odada = false; this.tek = false;
    this.esler = new Map(); this.oyuncular = new Map(); this.ayrilan = new Map(); this.gecmis = new Map();
    this.ben = this.kurucuId = null; this.donem = 0; this.sonSira = -1; this.kilitliMi = false; this.pv = 0;
    this.hizliSayac = 0; this.bekHizli = new Map(); this.sonAktar = 0; this.sonBus = 0; this.sonNabiz = 0; this.imza = '';
    this.ofset = 0; this.hedefOfset = 0; this.sonSaat = 0; this.saatZ = simdi(); this.ornekler = [];
    this.cevrimdisi = false; this.disiBas = 0; this.vedaZarfi = null;
  }

  // ---------- oda ----------
  get kurucuMu() { return !!this.ben && this.ben.id === this.kurucuId; }
  get mikrofonAcik() { return this.ses.acik; }
  // Kopmamış oyuncular, katılma sırasıyla. Rol dağıtımı için "sira" değil buradaki yer kullanılmalı.
  get sirali() { return [...this.oyuncular.values()].filter((o) => o.durum !== 'koptu').sort((a, b) => a.sira - b.sira); }

  benKur(id, ad, karakter) {
    this.ben = { id, ad: String(ad ?? '').trim().slice(0, 24), karakter, sira: 0, ping: 0, durum: 'dogrudan', konusma: 0, sesVar: this.mikrofonAcik, susturuldu: false, ses: 1, gizli: document.hidden };
    this.ses.kendiniSustur(false);
  }
  tekBasina(ad, karakter) {
    this.ayril();
    this.benKur('ben', ad, karakter);
    this.tek = this.odada = true; this.kurucuId = 'ben'; this.oyuncular.set('ben', this.ben);
    this.ofset = this.hedefOfset = -simdi();
    this.sayacBaslat(); this.degisti(); this.olay('kurucu', { eski: null, yeni: 'ben' });
  }
  async kur(ad, karakter, { kod } = {}) {
    kod = kodDuzelt(kod);
    if (!kodGecerli(kod)) kod = kodUret();
    const no = await this.hazirlan(kod, ad, karakter, true);
    this.sonSira = 0; this.donem = 1; this.ofset = this.hedefOfset = -simdi();
    this.odaAcildi();
    try { await this.kosul(no, () => this.sinyal.acik, 12000); } catch (e) { if (e.kod !== 'iptal') this.ayril(); throw e; }
    this.busKalp();
    return kod;
  }
  async katil(kod, ad, karakter) {
    kod = kodDuzelt(kod);
    if (!kodGecerli(kod)) throw hata('yok', 'Böyle bir oda kodu olamaz.');
    const no = await this.hazirlan(kod, ad, karakter, false);
    try {
      await this.kosul(no, () => this.sinyal.ulasildi, 12000);
      this.cevap = null; this.odaVar = false;
      const bas = simdi();
      this.istekSon = 0;
      await this.kosul(no, () => {
        const z = simdi();
        if (this.cevap) return true;
        const buldu = this.odaVar || this.sinyal.cevapVar;
        if (z - bas > (buldu ? 20000 : 10000)) throw buldu ? hata('ag', 'Oda bulundu ama bağlantı kurulamadı. Başka bir internet (ör. telefonun paylaşımı) dene.') : hata('yok', 'Bu kodla açık bir oda bulunamadı.');
        if (this.sinyal.acik && z - this.istekSon > 1100) { this.istekSon = z; this.yolla('istek', this.kimligim()); }
        return false;
      }, 30000);
    } catch (e) { if (e.kod !== 'iptal') this.ayril(); throw e; }
    const c = this.cevap; this.cevap = null;
    if (c.red) { this.ayril(); throw c.red === 'basladi' ? hata('basladi', 'Oyun başlamış, bu odaya girilemiyor.') : hata('dolu', 'Oda dolu.'); }
    this.ben.sira = c.sira;
    this.ofset = this.hedefOfset = c.s + 60 - simdi();
    this.odaAcildi(c.liste.kr);
    this.donem = c.liste.d;
    this.listeAl(c.liste, true);
    this.busKalp();
  }
  async hazirlan(kod, ad, karakter, kurucu) {
    this.ayril();
    const no = this.islem;
    if (!globalThis.crypto?.subtle) throw hata('ag', 'Çevrimiçi oyun için güvenli (https) bağlantı gerekir.');
    const [id, sifre] = await Promise.all([kimlikAl(), sifreKur(kod)]);
    if (no !== this.islem) throw hata('iptal', 'Vazgeçildi.');
    this.benKur(id, ad, karakter);
    this.kod = kod; this.oturum = artanNo();
    this.sinyal = new Sinyal(sifre, this.sinyaller, { kurucu, benId: id, ice: this.ice }, { acildi: () => { this.istekSon = 0; if (this.odada) this.busKalp(); }, geldi: (z, kanal, ilk) => this.sinyalGeldi(z, kanal, ilk) });
    return no;
  }
  kosul(no, bak, sure) {
    return new Promise((coz, red) => {
      const bas = simdi();
      const s = setInterval(() => {
        try {
          if (no !== this.islem) throw hata('iptal', 'Vazgeçildi.');
          if (bak()) { clearInterval(s); coz(); } else if (simdi() - bas > sure) throw hata('ag', 'Buluşma servislerine ulaşılamadı. İnternetini kontrol et.');
        } catch (e) { clearInterval(s); red(e); }
      }, 40);
    });
  }
  odaAcildi(kurucuId = this.ben.id) {
    this.odada = true; this.kurucuId = kurucuId;
    this.oyuncular.set(this.ben.id, this.ben); this.gecmis.set(this.ben.id, this.ben.sira);
    depo.koy({ oda: { kod: this.kod, ad: this.ben.ad, karakter: this.ben.karakter } });
    this.sinyal.odadayiz();
    this.sinyal.zarfla('hoscakal', { o: this.oturum }).then((b) => { this.vedaZarfi = b; });
    this.sayacBaslat(); this.degisti();
    this.olay('kurucu', { eski: null, yeni: kurucuId });
  }
  sayacBaslat() { clearInterval(this.sayac); this.sonTik = simdi(); this.sayac = setInterval(() => this.tik(), 250); }
  ayril() {
    this.islem = (this.islem ?? 0) + 1;
    clearInterval(this.sayac); clearTimeout(this.aktarSayac); this.aktarSayac = 0; clearTimeout(this.listeSayac); this.listeSayac = 0;
    const { sinyal, esler } = this;
    if (this.odada && !this.tek) {
      for (const es of esler.values()) if (es.g?.readyState === 'open') try { es.g.send('[-1,"#v",2]'); } catch {}
      this.yolla('hoscakal', { kalici: 1 });
      depo.koy({ oda: null });
    }
    // Son mesajlar yola çıksın diye biraz sonra kapat
    if (sinyal) { sinyal.olay = { acildi() {}, geldi() {} }; setTimeout(() => sinyal.kapat(), 400); }
    for (const es of esler.values()) { es.koptu = true; this.ses.cikar(es.id); const pc = es.pc; es.pc = null; if (pc) setTimeout(() => pc.close(), 300); }
    this.sinyal = null;
    const vardi = this.odada;
    this.sifirla();
    if (vardi) this.degisti();
  }
  // Oyun başlayınca yeni kişi alınmasın (dönenler yine girebilir). Yalnız kurucu çağırır.
  kilitle(b) { if (this.kurucuMu && this.kilitliMi !== !!b) { this.kilitliMi = !!b; this.listeYay(); } }
  // Kuruculuğu bilerek başkasına ver
  kurucuDevret(id) { if (this.kurucuMu && this.esler.has(id)) { this.kurucuAl(this.donem + 1, id); this.listeYay(); this.busKalp(); } }

  // ---------- oyun mesajları ----------
  on(tip, f) {
    let k = this.dinleyen.get(tip);
    if (!k) this.dinleyen.set(tip, k = new Set());
    k.add(f);
    return () => k.delete(f);
  }
  gonder(tip, veri, { kime, guvenilir = true } = {}) {
    if (!this.odada || this.tek) return;
    const hedef = kime == null ? null : Array.isArray(kime) ? kime : [kime];
    if (guvenilir) { for (const es of this.esler.values()) if (!hedef || hedef.includes(es.id)) es.gonder(tip, veri); return; }
    const n = ++this.hizliSayac;
    let metin = null, aktar = null;
    for (const es of this.esler.values()) {
      if (es.koptu || (hedef && !hedef.includes(es.id))) continue;
      if (es.acik) es.hizliYolla(metin ??= JSON.stringify([n, tip, veri])); else (aktar ??= []).push(es.id);
    }
    if (aktar) { this.bekHizli.set(tip + '|' + (hedef ? hedef.join() : ''), [n, tip, veri, aktar]); this.aktarPlanla(); }
  }
  esVeri(es, tip, veri) {
    if (tip[0] === '#') {
      if (tip === '#p') this.profilAl(es, veri.p, veri.pv);
      else if (tip === '#l') this.listeAl(veri, es.id === veri.kr);
      return;
    }
    const k = this.dinleyen.get(tip);
    if (k) for (const f of k) try { f(veri, es.id); } catch (e) { console.error(e); }
  }

  // ---------- aktarma (doğrudan bağlanamayan çiftler) ----------
  aktarPlanla(ara = 0) {
    if (!this.sinyal) return;
    const z = simdi(), ne = Math.max(z + ara, this.sonAktar + AKTAR_ARA);
    if (this.aktarSayac) { if (ne >= this.aktarNe - 5) return; clearTimeout(this.aktarSayac); } // daha erkeni gerekiyorsa öne al
    this.aktarNe = ne;
    this.aktarSayac = setTimeout(() => { this.aktarSayac = 0; this.aktar(); }, Math.max(ne - z, 0));
  }
  // Bu oyuncuların hepsine ulaşan en hızlı servis; yoksa -1 (hepsinden yolla)
  enIyiYol(l, z) {
    let en = -1, puan = -1;
    for (let no = 0; no < this.sinyal.kanallar.length; no++) {
      if (!this.sinyal.hazirMi(no)) continue;
      let p = 0;
      for (const es of l) { const y = es.yollar.get(no); if (y && z - y.son < 9000) p += y.puan; else p = -Infinity; }
      if (p > puan) { puan = p; en = no; }
    }
    return en;
  }
  aktar() {
    const z = simdi(), gruplar = new Map(), aktarilan = [...this.esler.values()].filter((e) => !e.acik && !e.koptu), ortak = this.enIyiYol(aktarilan, z);
    let kalan = false;
    for (const es of aktarilan) {
      const m = [];
      let boy = 0;
      for (const b of es.bekleyen) {
        if (b[3] && z - b[3] < 1500) continue;
        if (m.length >= 80 || boy > 30000) { kalan = true; break; }
        b[3] = z; m.push([b[0], b[1], b[2]]); boy += JSON.stringify(b[2])?.length ?? 0;
      }
      const hizli = [];
      for (const b of this.bekHizli.values()) if (b[3].includes(es.id)) hizli.push(b);
      if (es.bekleyen.length) kalan = true;
      if (!m.length && !es.onayGerek && !hizli.length) continue;
      const yol = ortak >= 0 ? ortak : this.enIyiYol([es], z);
      let g = gruplar.get(yol);
      if (!g) gruplar.set(yol, g = { hedef: [], h: new Set(), g: {} });
      g.hedef.push(es.id);
      if (m.length || es.onayGerek) { g.g[es.id] = { ...es.baslik(), m }; es.onayGerek = false; }
      for (const b of hizli) g.h.add(b);
    }
    this.bekHizli.clear();
    for (const [no, g] of gruplar) this.yolla('akt', { h: [...g.h], g: g.g }, g.hedef, no);
    if (gruplar.size) this.sonAktar = z;
    if (kalan) this.aktarPlanla(400);
  }

  // ---------- buluşma servislerinden gelenler ----------
  yolla(t, v, hedef, no) { v.o = this.oturum; return this.sinyal?.yolla(t, v, { hedef, no }).catch(() => {}); }
  profil() { const p = { _m: this.mikrofonAcik, _g: !!this.ben.gizli }; for (const a in this.ben) if (!KORUNAN.has(a)) p[a] = this.ben[a]; return p; }
  kimligim() { return { p: this.profil(), pv: this.pv, sira: this.odada ? this.ben.sira : undefined }; }
  sinyalYolla(t, v, es) { this.yolla(t, { ...this.kimligim(), ...v }, es.id); }

  sinyalGeldi(z, kanal, ilk) {
    const { k: id, t, v } = z;
    if (!this.odada) { // katılmayı bekliyoruz
      if (t === 'kabul') this.cevap ??= v; else if (t === 'red') this.cevap ??= { red: v.neden }; else if (t === 'bekle' || t === 'kalp') this.odaVar = true;
      return;
    }
    const a = this.ayrilan.get(id);
    if (a && a.o === v.o && simdi() - a.z < 3000) return;
    if (t === 'istek') { if (ilk) this.istekGeldi(id, v); return; }
    let es = this.esler.get(id);
    if (es && v.o < es.oturum) return;
    if (es && v.o > es.oturum) { if (t === 'hoscakal') return; this.cikar(es, false); es = null; }
    if (!es) { if (t === 'hoscakal' || v.sira == null || !(es = this.ekle(id, v))) return; }
    const y = es.yollar.get(kanal) ?? { son: 0, puan: 0 };
    y.son = simdi(); if (t === 'kalp') y.puan = y.puan * 0.8 + (ilk ? 1 : 0);
    es.yollar.set(kanal, y);
    if (!ilk) return;
    if (t === 'hoscakal') return this.veda(es, v.kalici);
    this.duyuldu(es);
    if (t === 'rtc') { this.profilAl(es, v.p, v.pv); es.sinyalGeldi(v); }
    else if (t === 'kalp') {
      this.profilAl(es, v.p, v.pv); this.siraAl(es, v.sira);
      this.kurucuDuy(v.d, v.kr);
      if (v.liste) this.listeAl(v.liste, id === v.kr);
      if (v.is?.includes(this.ben.id)) this.yolla('yanit', { y: v.t, s: this.saat() }, id);
    } else if (t === 'yanit') this.olcum(es, v.y, v.s);
    else if (t === 'akt') {
      const g = v.g[this.ben.id];
      if (g && es.baslikAl(g)) {
        for (const m of g.m) es.guvenilirGeldi(m[0], m[1], m[2]);
        if (g.m.length) { es.onayGerek = true; this.aktarPlanla(200); }
      }
      for (const m of v.h) if (m[3].includes(this.ben.id)) es.hizliGeldi(m[0], m[1], m[2]);
    }
  }
  istekGeldi(id, v) {
    let es = this.esler.get(id);
    if (es && v.o < es.oturum) return;
    if (es && v.o > es.oturum && id === this.kurucuId) this.koptuSay(es, 'yeniledi'); // kurucu sayfayı yenilemiş
    if (!this.kurucuMu) { this.yolla('bekle', {}, id); return; }
    if (!es || es.oturum !== v.o) {
      const aktif = 1 + [...this.esler.values()].filter((e) => !e.koptu && e.id !== id).length;
      const donen = this.gecmis.has(id);
      if (aktif >= EN_FAZLA || (this.kilitliMi && !donen)) { this.yolla('red', { neden: aktif >= EN_FAZLA ? 'dolu' : 'basladi' }, id); return; }
      if (es) this.cikar(es, false);
      let sira = this.gecmis.get(id);
      if (sira == null || [...this.oyuncular.values()].some((o) => o.id !== id && o.sira === sira)) sira = ++this.sonSira;
      es = this.ekle(id, { ...v, sira });
      this.listeYay();
    }
    this.yolla('kabul', { sira: this.oyuncular.get(id).sira, liste: this.liste(), s: this.saat() }, id);
  }

  // ---------- oyuncu listesi ----------
  ekle(id, v) {
    if (this.esler.size >= EN_FAZLA - 1) {
      const k = [...this.esler.values()].filter((e) => e.koptu).sort((a, b) => a.kopZaman - b.kopZaman)[0];
      if (!k) return null;
      this.cikar(k);
    }
    const es = new Es(this, id, v.o), t = this.tercih.get(id);
    es.durum = 'baglaniyor';
    this.esler.set(id, es); this.ayrilan.delete(id); this.gecmis.set(id, v.sira);
    this.oyuncular.set(id, { id, ad: '', karakter: null, sira: v.sira, ping: 0, durum: 'baglaniyor', konusma: 0, sesVar: false, susturuldu: t?.sus ?? false, ses: t?.ses ?? 1, gizli: false });
    es.pv = -1; this.profilAl(es, v.p, v.pv);
    this.sonBus = Math.min(this.sonBus, simdi() - 7000); // yeni gelen bizi çabuk duysun
    this.degisti(); es.tik(simdi());
    return es;
  }
  cikar(es, duyur = true) {
    es.koptu = true; es.kapat(); this.ses.cikar(es.id);
    this.esler.delete(es.id); this.oyuncular.delete(es.id);
    this.degisti();
    if (duyur && this.kurucuMu) this.listeYay();
  }
  veda(es, kalici) {
    this.ayrilan.set(es.id, { o: es.oturum, z: simdi() });
    if (!es.koptu) this.koptuSay(es, kalici ? 'ayrildi' : 'kapatti');
    if (kalici) this.cikar(es);
  }
  koptuSay(es, neden) {
    es.koptu = true; es.kopZaman = simdi(); es.pcKapat(); es.durum = 'koptu';
    this.esDegisti(es);
    this.olay('koptu', { id: es.id, ad: this.oyuncular.get(es.id)?.ad, ben: false, neden });
    this.kurucuBak();
    if (this.kurucuMu) this.listeYay();
  }
  duyuldu(es) {
    es.son = simdi(); es.duyuldu = true;
    if (!es.koptu) return;
    es.koptu = false; es.yeniden = 0; es.deneme = 0; es.kopukBas = es.son; es.kesildi = true;
    es.tik(es.son); this.esDegisti(es); this.aktarPlanla();
    if (this.kurucuMu) this.listeYay();
  }
  esDegisti(es) {
    const o = this.oyuncular.get(es.id);
    if (!o || this.esler.get(es.id) !== es) return;
    o.durum = es.koptu ? 'koptu' : es.acik ? 'dogrudan' : es.durum === 'aktarma' ? 'aktarma' : 'baglaniyor';
    o.sesVar = !!es.mik && es.acik;
    if (!es.acik) this.sonBus = Math.min(this.sonBus, simdi() - 7000);
    this.degisti();
  }
  profilAl(es, p, pv) {
    if (!p || !(pv > es.pv)) return;
    const o = this.oyuncular.get(es.id);
    es.pv = pv; es.mik = p._m;
    for (const a in p) if (!KORUNAN.has(a) && a !== '_g') o[a] = p[a];
    o.ad = String(o.ad ?? '').slice(0, 24); o.gizli = !!p._g;
    this.esDegisti(es);
  }
  siraAl(es, sira) {
    const o = this.oyuncular.get(es.id);
    if (sira == null || o.sira === sira) return;
    o.sira = sira; this.gecmis.set(es.id, sira); this.degisti();
  }
  bilgi(alanlar) {
    if (!this.ben) return;
    for (const a in alanlar) if (!KORUNAN.has(a)) this.ben[a] = alanlar[a];
    if (!this.tek) depo.koy({ oda: { kod: this.kod, ad: this.ben.ad, karakter: this.ben.karakter } });
    this.profilYay(); this.degisti();
  }
  profilYay() {
    this.pv++;
    const v = { p: this.profil(), pv: this.pv };
    for (const es of this.esler.values()) es.gonder('#p', v);
  }
  liste() {
    const l = [{ id: this.ben.id, o: this.oturum, ...this.kimligim() }];
    for (const es of this.esler.values()) { const o = this.oyuncular.get(es.id), p = { _m: es.mik, _g: o.gizli }; for (const a in o) if (!KORUNAN.has(a)) p[a] = o[a]; l.push({ id: es.id, o: es.oturum, p, pv: es.pv, sira: o.sira, k: es.koptu ? 1 : 0 }); }
    return { d: this.donem, kr: this.kurucuId, kl: this.kilitliMi, ss: this.sonSira, g: [...this.gecmis].slice(-24), l };
  }
  listeYay() {
    this.listeSayac ||= setTimeout(() => {
      this.listeSayac = 0;
      if (!this.odada || this.tek) return;
      const l = this.liste();
      for (const es of this.esler.values()) if (!es.koptu) es.gonder('#l', l);
      this.busKalp();
    }, 40);
  }
  listeAl(l, kurucudan) {
    this.kurucuDuy(l.d, l.kr);
    if (!kurucudan || l.d < this.donem || l.kr !== this.kurucuId) return;
    this.sonSira = Math.max(this.sonSira, l.ss); this.kilitliMi = l.kl;
    for (const [id, s] of l.g) this.gecmis.set(id, s);
    for (const e of l.l) {
      if (e.id === this.ben.id) { if (e.sira !== this.ben.sira) { this.ben.sira = e.sira; this.degisti(); } continue; }
      let es = this.esler.get(e.id);
      const a = this.ayrilan.get(e.id);
      if (es && e.o > es.oturum) { this.cikar(es, false); es = null; }
      if (!es) { if (!e.k && !(a && a.o === e.o)) this.ekle(e.id, e); } else if (e.o === es.oturum) { this.profilAl(es, e.p, e.pv); this.siraAl(es, e.sira); }
    }
  }

  // ---------- kurucu ----------
  // Her seçim bir "dönem" açar; yüksek dönem kazanır. Dönen eski kurucu, elinde bayat
  // bilgiyle kuruculuğu geri almaz; yeni kurucu kopana kadar sıradan oyuncudur.
  kurucuDuy(d, kr) {
    if (d > this.donem) return this.kurucuAl(d, kr);
    if (d !== this.donem || kr === this.kurucuId) return;
    const o = this.oyuncular.get(kr), s = this.oyuncular.get(this.kurucuId);
    if (o && o.durum !== 'koptu' && (!s || s.durum === 'koptu' || o.sira < s.sira)) this.kurucuAl(d, kr);
  }
  kurucuAl(d, id) {
    this.donem = d;
    if (id === this.kurucuId) return;
    this.saat();
    const eski = this.kurucuId;
    this.kurucuId = id; this.ornekler.length = 0; this.hedefOfset = this.ofset;
    this.degisti(); this.olay('kurucu', { eski, yeni: id });
  }
  kurucuBak() {
    if (!this.odada || this.tek || this.kurucuMu) return;
    const k = this.esler.get(this.kurucuId);
    if (k && !k.koptu) return;
    const s = this.sirali;
    if (s[0] !== this.ben) return; // sıradaki kendini duyurur
    if (s.length === 1 && !this.sinyal.canli(6000)) return; // kopan biziz, oda değil
    this.kurucuAl(this.donem + 1, this.ben.id);
    this.listeYay();
  }

  // ---------- nabız ----------
  busKalp() {
    if (!this.odada || !this.sinyal) return;
    this.sonBus = simdi();
    const is = [];
    for (const es of this.esler.values()) if (!es.acik) is.push(es.id);
    this.yolla('kalp', { ...this.kimligim(), t: this.sonBus, d: this.donem, kr: this.kurucuId, is, liste: this.kurucuMu ? this.liste() : undefined });
  }
  esIc(es, m) { // hızlı kanaldan gelen iç mesajlar
    if (m.v) return this.veda(es, false);
    if (m.ln) es.baslikAl(m);
    if (m.t) { this.kurucuDuy(m.d, m.kr); es.hizliYolla(JSON.stringify([0, { y: m.t, s: this.saat() }])); }
    if (m.y) this.olcum(es, m.y, m.s);
  }
  tik() {
    const z = simdi(), ara = z - this.sonTik;
    this.sonTik = z;
    if (z - this.ses.son > 200) this.guncelle();
    if (this.tek || !this.odada) return;
    // Sayfa donmuşsa (kilitli telefon) suçu karşıdakilere atma
    if (ara > 2500) for (const es of this.esler.values()) es.son = Math.max(es.son, z - 3000);
    let hepsiDogrudan = true, biri = false;
    const nabiz = z - this.sonNabiz > 940;
    if (nabiz) this.sonNabiz = z;
    for (const es of [...this.esler.values()]) {
      if (es.koptu) { if (z - es.kopZaman > UNUTMA) this.cikar(es); continue; }
      es.tik(z);
      const sinir = es.pc?.connectionState === 'connected' ? SEKME_SINIR : es.duyuldu ? SESSIZ_SINIR : 13000;
      if (z - es.son > sinir) { this.koptuSay(es, 'sessiz'); continue; }
      if (!es.acik || z - es.son > 2500) hepsiDogrudan = false;
      if (es.acik || z - es.son < 5000) biri = true;
      if (nabiz && es.acik) es.hizliYolla(JSON.stringify([0, { ...es.baslik(), t: z, d: this.donem, kr: this.kurucuId }]));
    }
    if (z - this.sonBus > (hepsiDogrudan ? 8000 : 2400)) this.busKalp();
    this.kurucuBak();
    if (biri || this.sinyal.canli(20000)) this.disiBas = 0; else this.disiBas ||= z;
    const disi = this.disiBas > 0 && z - this.disiBas > 4000;
    if (disi !== this.cevrimdisi) { this.cevrimdisi = disi; this.olay(disi ? 'koptu' : 'geldi', { id: this.ben.id, ad: this.ben.ad, ben: true, neden: 'internet' }); }
  }

  // ---------- ortak saat ----------
  olcum(es, gidis, s) {
    const z = simdi(), rtt = z - gidis, o = this.oyuncular.get(es.id);
    if (!(rtt >= 0 && rtt < 10000)) return;
    o.ping = Math.round(o.ping ? o.ping * 0.7 + rtt * 0.3 : rtt);
    if (es.id !== this.kurucuId) return;
    const l = this.ornekler;
    l.push({ z, rtt, ofs: s + rtt / 2 - z });
    if (l.length > 8 || z - l[0].z > 30000) l.shift();
    let en = l[0];
    for (const b of l) if (b.rtt < en.rtt) en = b;
    this.hedefOfset = en.ofs;
  }
  saat() {
    const z = simdi(), dt = z - this.saatZ, f = this.hedefOfset - this.ofset;
    this.saatZ = z;
    if (f > 1500) this.ofset = this.hedefOfset; // çok geride kalmışız: atla
    else { const en = dt * (Math.abs(f) > 200 ? 0.5 : 0.05); this.ofset += Math.max(-en, Math.min(en, f)); }
    return (this.sonSaat = Math.max(this.sonSaat, z + this.ofset));
  }

  // ---------- ses ----------
  // Oyun döngüsü her karede çağırabilir; çağrılmazsa saniyede 4 kez kendisi günceller
  guncelle() {
    this.ses.guncelle(simdi());
    if (!this.ben) return;
    this.ben.konusma = this.ses.seviye;
    for (const es of this.esler.values()) { const o = this.oyuncular.get(es.id); if (o) o.konusma = o.sesVar ? this.ses.uzak.get(es.id)?.seviye ?? 0 : 0; }
  }
  mikrofonAc() { return this.ses.ac(); }
  mikrofonKapat() { this.ses.donunce = false; this.ses.kapat(); }
  mikrofonDegisti(neden) {
    for (const es of this.esler.values()) es.mikrofonBagla();
    if (this.ben) { this.ben.sesVar = this.mikrofonAcik; if (!this.tek) this.profilYay(); this.degisti(); }
    this.olay('mikrofon', { acik: this.mikrofonAcik, neden });
  }
  sesGeldi(es, iz, alici) { const o = this.oyuncular.get(es.id); if (!o) return; this.ses.ekle(es.id, iz, alici); this.ses.ayarla(es.id, o.susturuldu, o.ses); }
  tercihYaz(id, f) {
    const o = this.oyuncular.get(id);
    if (!o) return;
    f(o);
    if (o === this.ben) this.ses.kendiniSustur(o.susturuldu);
    else { this.tercih.set(id, { sus: o.susturuldu, ses: o.ses }); this.ses.ayarla(id, o.susturuldu, o.ses); }
    this.degisti();
  }
  sustur(id, b) { this.tercihYaz(id, (o) => { o.susturuldu = !!b; }); }
  sesAyarla(id, v) { this.tercihYaz(id, (o) => { o.ses = Math.max(0, Math.min(1, +v || 0)); }); }

  // ---------- olaylar ----------
  olay(ad, detail) { this.dispatchEvent(new CustomEvent(ad, { detail })); }
  // Gerçek bir değişiklik varsa tek 'oyuncular' olayı (seviye ve ping sayılmaz)
  degisti() {
    this.degisSayac ||= setTimeout(() => {
      this.degisSayac = 0;
      let i = this.kurucuId + '|';
      for (const o of this.oyuncular.values()) for (const a in o) if (a !== 'konusma' && a !== 'ping') i += JSON.stringify(o[a]) + ',';
      if (i !== this.imza) { this.imza = i; this.olay('oyuncular'); }
    }, 30);
  }
}
