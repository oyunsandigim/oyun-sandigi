// Bütün ekranlar ve oyun içi göstergeler. Ağdan gelen her yazı textContent ile basılır; DOM yalnız değişince yazılır.
import { IKON, PORTRE, ADIM, SUS, logo } from './cizimler.js';

export const ERALAR = [{ ad: 'Geçmiş', yil: '1926', renk: '#f2a541' }, { ad: 'Şimdi', yil: '2026', renk: '#ff5a4a' }, { ad: 'Gelecek', yil: '3026', renk: '#2fd6ff' }];
const KISI = {
  makas: { ad: 'Makas Mahmut', slogan: 'Sinirlenirse keser atar.', renk: '#ff8a78' },
  firca: { ad: 'Fırça Fikriye', slogan: 'Saçına laf eden köpürür.', renk: '#a9c2ff' },
  fon: { ad: 'Fön Fikret', slogan: 'Her işe sıcak bakar.', renk: '#8fe3da' },
  tarak: { ad: 'Tarak Tarık', slogan: 'Üç dişi eksik, keyfi tam.', renk: '#ffe08a' },
};
const KONUSAN = { guguk: ['Guguk Efendi', '#ff9d8f'], zamani: ['Zamani Usta', '#ffd23f'], usta: ['Zamani Usta', '#ffd23f'] };
const AD_RENK = {}; for (const k of Object.values(KONUSAN)) AD_RENK[k[0]] = k; for (const k of Object.values(KISI)) AD_RENK[k.ad] = [k.ad, k.renk];
const BOLUMLER = ['Tezgâh', 'Lavabo', 'Duvar Saati'];
const IPUCLARI = ['Köpük kabartılıyor…', 'Makaslar bileniyor…', 'Guguk kuşu kahvaltısını bitiriyor…', 'Havlular ısıtılıyor…', 'Akrep ile yelkovan barıştırılıyor…', 'Tarağın eksik dişi aranıyor…', 'Kolonya dökülüyor, gözünü kapat…', 'Çaylar tazeleniyor…', '1926’ya telgraf çekiliyor…', '3026’dan cevap bekleniyor…'];
const TAKMA = ['Köpüklü', 'Bigudi', 'Pırpır Bıyık', 'Kolonyacı', 'Perçem', 'Favori', 'Ense Tıraşı', 'Jöleli'];
const VARSAYILAN = { muzik: 0.6, efekt: 0.8, konusma: 1, sohbet: 1, hassasiyet: 1, tersY: false, kalite: 'otomatik' };
const ANAHTAR = 'saatler-olsun-ayar', OYUN = 'saatler-olsun';
const $ = (kok, r) => kok.querySelector(`[data-r="${r}"]`);
const kes = (v, a, b) => Math.min(b, Math.max(a, v));
const temizAd = a => String(a ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
const temizKod = k => String(k ?? '').replace(/[İı]/g, 'I').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const yaz = (el, t) => { t = t ?? ''; if (el._t !== t) { el._t = t; el.textContent = t; } };
const gizle = (el, b) => { if (el.hidden !== b) el.hidden = b; };
const el = (sinif, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = sinif; e.innerHTML = html; return e; };   // html yalnız sabit metin
const tus = (sinif, ikon, yazi, ek = '') => `<button type="button" class="dg ${sinif}" ${ek}>${ikon}<span>${yazi}</span></button>`;

export class Arayuz extends EventTarget {
  constructor(kok, { girdi } = {}) {
    super();
    this.kok = kok; this.girdi = girdi; this._ekran = ''; this._kutu = []; this._resim = {}; this._liste = []; this._kurucu = false; this._era = 1; this._eralar = [];
    let kayit = {}; try { kayit = JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch { /* özel sekme */ }
    this.ayarlar = { ...VARSAYILAN }; for (const k in VARSAYILAN) if (typeof kayit[k] === typeof VARSAYILAN[k]) this.ayarlar[k] = kayit[k];
    this.ad = temizAd(kayit.ad); this.karakter = KISI[kayit.karakter] ? kayit.karakter : Object.keys(KISI)[Math.random() * 4 | 0];
    kok.classList.add('ar'); kok.dataset.era = 1;
    kok.replaceChildren(this._arka(), ...(girdi ? [girdi.katman] : []), this._hudKur(), this._yuklemeKur(), this._menuKur(), this._lobiKur(), this._sonKur(), this._perdeKur(), this._kutuKur());
    if (girdi) {
      this._girdiAyar(); girdi.engel(true);
      girdi.menuCagir = () => this._geriTusu(); girdi.mikrofonCagir = () => { if (this._ekran === 'oyun') this._olay('mikrofon'); };
      girdi.addEventListener('cihaz', () => this._cihaz()); girdi.addEventListener('kilit', () => this._kilitBak());
    }
    kok.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this._olay('tik'); });
    this._cihaz(); this._siteDugmeleri();
    addEventListener('resize', () => { this._siteDugmeleri(); this._olc(); });
    for (const d of this._belgeler()) for (const o of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(o, () => setTimeout(() => this._siteDugmeleri(), 60));
    this._olc();
  }

  /* ================= ortak ================= */
  _olay(ad, detail) { this.dispatchEvent(new CustomEvent(ad, { detail })); }
  _belgeler() { const l = [document]; try { if (parent !== window) l.push(parent.document); } catch { /* başka köken */ } return l; }
  // Site telefonda üst ortaya iki düğme koyar; görünüyorsa oraya bir şey çizilmez
  _siteDugmeleri() {
    let g = 0, y = 0;
    try { const a = parent !== window && parent.document.getElementById('araclar'), r = a && a.getBoundingClientRect(); if (r && r.width) { g = Math.ceil(r.width) + 16; y = Math.ceil(r.bottom) + 6; } } catch { /* tek başına açılmış */ }
    this.kok.style.setProperty('--site-g', g + 'px'); this.kok.style.setProperty('--site-y', y + 'px'); this.kok.classList.toggle('sitede', g > 0);
  }
  _olc() { this._g = innerWidth; this._y = innerHeight; this._em = parseFloat(getComputedStyle(this.kok).fontSize) || 16; this._ogretYer(); }
  _kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify({ ...this.ayarlar, ad: this.ad, karakter: this.karakter })); } catch { /* yer yok */ } }
  _cihaz() {
    const d = !!this.girdi?.dokunmatik, k = !!this.girdi?.kolKullaniliyor; this.kok.classList.toggle('dok', d); this.kok.classList.toggle('mas', !d);
    this._tusYaz = k ? { kullan: 'X', era: 'Y', zipla: 'A', atil: 'B', menu: 'Start', mikrofon: 'Back', duygu: 'Yön tuşu' } : { kullan: this._etiket('KeyE'), era: this._etiket('KeyQ'), zipla: 'Boşluk', atil: 'Shift', menu: 'Esc', mikrofon: this._etiket('KeyV'), duygu: '1 2 3 4' };
    yaz(this.h.kbdKullan, this._tusYaz.kullan); yaz(this.h.kbdEra, this._tusYaz.era); yaz(this.h.kbdMik, this._tusYaz.mikrofon); yaz(this.h.kbdMenu, this._tusYaz.menu);
    this._ogretCiz(); this._kilitBak(); if (this._ayarSekme === 'tuslar') this._sekme('tuslar');
  }
  _etiket(c) { return this.girdi ? this.girdi.etiket(c) : c.replace('Key', ''); }
  // Oyun içi düğmeler: ikinci parmakla da çalışsın diye pointerup ile basılır, arkasından gelen click yutulur
  _bas(b, fn) {
    let son = -1e4;
    b.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') return; const r = b.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) return; son = e.timeStamp; fn(); });
    b.addEventListener('touchend', e => e.preventDefault(), { passive: false });
    b.addEventListener('click', e => { if (e.timeStamp - son > 700) fn(); b.blur(); });
  }
  _portre(kutu, id) { if (kutu._p === id + !!this._resim[id]) return; kutu._p = id + !!this._resim[id]; if (this._resim[id]) { const i = new Image(); i.alt = ''; i.draggable = false; i.src = this._resim[id]; kutu.replaceChildren(i); } else kutu.innerHTML = PORTRE[id] || PORTRE.tarak; kutu.style.setProperty('--kr', KISI[id]?.renk || '#ffe08a'); }
  portreler(r) { Object.assign(this._resim, r); for (const b of this.kok.querySelectorAll('[data-portre]')) this._portre(b, b.dataset.portre); for (const [, k] of this.h.kartlar) this._portre(k.p, k.id); if (this._sonLobi) { this._imza = ''; this.lobi(this._sonLobi); } }
  karakterler(l) { for (const k of l) if (KISI[k.id]) Object.assign(KISI[k.id], { ad: k.ad, slogan: k.slogan || KISI[k.id].slogan }); this._karakterSec(this.karakter, true); }
  saydam(b) { this.kok.classList.toggle('saydam', !!b); }          // true: menü/lobi arkasında 3B sahne görünür

  _arka() { return el('arka', SUS.map((x, i) => `<div class="serit s${i}"><div>${x}</div></div>`).join('')); }

  ekran(ad) {
    if (this._ekran === ad) return; this._ekran = ad; this.kok.dataset.ekran = ad; if (ad !== 'oyun') this.perde(false);
    this._kutuKapat('ayarlar'); this._kutuKapat('karakter'); this._kutuKapat('onay'); if (ad !== 'menu') this._kutuKapat('bagliyor');
    for (const e of this.kok.querySelectorAll(':scope>[data-ekran-ad]')) gizle(e, e.dataset.ekranAd !== ad);
    clearInterval(this._ipucuSaat);
    if (ad === 'yukleme') { let i = Math.random() * IPUCLARI.length | 0; const d = () => { const p = $(this.kok, 'yipucu'); p.textContent = IPUCLARI[i++ % IPUCLARI.length]; p.classList.remove('yeni'); void p.offsetWidth; p.classList.add('yeni'); }; d(); this._ipucuSaat = setInterval(d, 2600); }
    if (ad === 'menu') this._menuHazirla();
    if (ad !== 'oyun') { this.kullan(null); this.isaretler([]); this.altyazi(null); this.baslik(null); this.ogret([]); }
    this._engelBak(); if (ad === 'oyun') this.girdi?.kilitle();
  }
  _engelBak() { this.girdi?.engel(this._ekran !== 'oyun' || this._kutu.length > 0); this._kilitBak(); }
  _kilitBak() { const g = this.girdi; gizle(this.h.tikla, !(g && this._ekran === 'oyun' && !this._kutu.length && !g.dokunmatik && !g.kilitli && !g.kilitYok && !g.kolKullaniliyor)); if (this._ogretSira) this._ogretCiz(); }
  _geriTusu() {
    const u = this._kutu.at(-1);
    if (u) { if (u === 'bagliyor') this._vazgec(); else this._kutuKapat(u); if (!this._kutu.length && this._ekran === 'oyun') this.girdi?.kilitle(); return; }
    if (this._ekran === 'oyun') this._ayarAc(); else if (this._ekran === 'menu') this._menuKip('ana');
  }

  /* ================= bölüm perdesi ================= */
  // Yalnız transform/opacity oynar: ana iş parçacığı gölgelendirici derlerken de akmaya devam eder
  _perdeKur() {
    const e = this.pr = el('perdeb', `<div class="pserit"></div><div class="porta"><div class="psaat"><i class="py"></i><i class="pa"></i><u></u><div class="pbiyik">${IKON.biyik}</div></div><b></b><div class="pipucu">${'<span></span>'.repeat(5)}</div></div>`); e.hidden = true; e.setAttribute('role', 'status'); return e;
  }
  // await perde(true): örtü ekrana gerçekten çizilince çözülür; ağır işe ondan sonra başla
  perde(acik, yazi) {
    const e = this.pr; clearTimeout(this._ps);
    if (!acik) { e.classList.remove('ac'); this._ps = setTimeout(() => gizle(e, true), 420); return Promise.resolve(); }
    yaz(e.querySelector('b'), yazi || 'Zaman ayarlanıyor');
    if (e.hidden) { const n = Math.random() * IPUCLARI.length | 0; [...e.querySelectorAll('.pipucu span')].forEach((x, i) => { x.textContent = IPUCLARI[(n + i) % IPUCLARI.length]; }); gizle(e, false); void e.offsetWidth; }
    e.classList.add('ac'); return new Promise(r => { setTimeout(r, 300); });
  }

  /* ================= yükleme ================= */
  _yuklemeKur() {
    const e = el('ek yukleme', `${logo()}<div class="ydirek"><i data-r="ydolu"></i></div><p class="yyazi" data-r="yyazi">Yükleniyor</p><p class="yipucu" data-r="yipucu"></p>`, 'section');
    e.dataset.ekranAd = 'yukleme'; e.hidden = true; return e;
  }
  yukleme(oran, yazi) { const o = kes(oran || 0, 0, 1); $(this.kok, 'ydolu').style.transform = `scaleX(${o})`; $(this.kok, 'ydolu').parentElement.style.setProperty('--o', o); yaz($(this.kok, 'yyazi'), `${yazi || 'Yükleniyor'}  %${Math.round(o * 100)}`); }

  /* ================= menü ================= */
  _menuKur() {
    const kr = Object.keys(KISI).map(id => `<button type="button" class="krt" role="radio" data-id="${id}" aria-label="${KISI[id].ad}"><span class="portre" data-portre="${id}"></span></button>`).join('');
    const e = this.m = el('ek menu', `<button type="button" class="yuv sagust" data-r="mayar" aria-label="Ayarlar">${IKON.ayar}</button>
<div class="sol">${logo()}<button type="button" class="dg sonoda" data-r="sonoda" hidden>${IKON.kapi}<span><small>Oyunun yarım kaldı</small><b data-r="sonoday"></b></span></button><ol class="adim"><li>${ADIM[0]}<b>Aynı odaya girin</b><span>2-4 arkadaş</span></li><li>${ADIM[1]}<b>Zamanı paylaşın</b><span>Dükkân aynı, yıl başka</span></li><li>${ADIM[2]}<b>Konuşup çözün</b><span>Gördüğünü anlat</span></li></ol></div>
<div class="tabela"><div class="ic">
<div class="mkip" data-r="ana"><div class="davet" data-r="davet" hidden><span>Arkadaşın seni bekliyor</span><b data-r="davetkod"></b></div>
<label class="alan"><span>Adın</span><input data-r="ad" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"></label>
<div class="krler" role="radiogroup" aria-label="Karakterini seç">${kr}</div><p class="kryazi"><b data-r="krad"></b> <span data-r="krslogan"></span></p>
<div class="ikili" data-r="ikili">${tus('kirmizi buyuk', IKON.koltuk, 'Oda kur', 'data-r="kur"')}${tus('mavi buyuk', IKON.kapi, 'Koda katıl', 'data-r="kat"')}</div>
<div class="tekli" data-r="davetli" hidden>${tus('kirmizi buyuk', '', 'Odaya katıl', 'data-r="davetkat"')}</div>
<button type="button" class="link" data-r="tek">Tek başına dene</button></div>
<div class="mkip" data-r="kod" hidden><h2>Oda kodunu yaz</h2><p class="kucuk">Kodu odayı kuran arkadaşın söyler.</p>
<div class="kodgir"><input data-r="kodin" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-label="Oda kodu"><div aria-hidden="true">${'<i></i>'.repeat(5)}</div></div>
<div class="ikili">${tus('krem', IKON.geri, 'Geri', 'data-r="kodgeri"')}${tus('kirmizi', '', 'Odaya katıl', 'data-r="kodkat" disabled')}</div></div></div></div>`, 'section');
    e.dataset.ekranAd = 'menu'; e.hidden = true;
    const r = this.mr = {}; for (const x of e.querySelectorAll('[data-r]')) r[x.dataset.r] = x;
    for (const p of e.querySelectorAll('[data-portre]')) this._portre(p, p.dataset.portre);
    this._takma = TAKMA[Math.random() * TAKMA.length | 0]; r.ad.value = this.ad; r.ad.placeholder = this._takma;
    r.ad.oninput = () => { this.ad = temizAd(r.ad.value); this._kaydet(); }; r.ad.onkeydown = ev => { if (ev.key === 'Enter') r.ad.blur(); }; r.ad.onblur = () => { r.ad.value = this.ad; scrollTo(0, 0); };
    e.querySelector('.krler').addEventListener('click', ev => { const b = ev.target.closest('.krt'); if (b) this._karakterSec(b.dataset.id); });
    e.querySelector('.krler').addEventListener('keydown', ev => { const y = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: 3, ArrowUp: 3 }[ev.key]; if (!y) return; ev.preventDefault(); const l = Object.keys(KISI), id = l[(l.indexOf(this.karakter) + y) % 4]; this._karakterSec(id); e.querySelector(`.krt[data-id=${id}]`).focus(); });
    const ben = () => { if (!this.ad) { this.ad = this._takma; r.ad.value = this.ad; } this._kaydet(); return { ad: this.ad, karakter: this.karakter }; };
    const katil = kod => { if (kod.length === 5) { r.kodin.blur(); this._sonKod = kod; this._olay('katil', { ...ben(), kod }); } };
    r.sonoda.onclick = () => { const o = this._sonOda; if (o) this._olay('katil', { kod: o.kod, ad: o.ad || ben().ad, karakter: o.karakter || this.karakter }); };
    r.kur.onclick = () => this._olay('kur', ben()); r.tek.onclick = () => this._olay('tekbasina', ben()); r.kat.onclick = () => this._menuKip('kod');
    r.davetkat.onclick = () => katil(this._davet); r.kodgeri.onclick = () => this._menuKip('ana'); r.kodkat.onclick = () => katil(temizKod(r.kodin.value)); r.mayar.onclick = () => this._ayarAc();
    const kutular = [...e.querySelectorAll('.kodgir i')];
    const ciz = () => { const k = temizKod(r.kodin.value); if (r.kodin.value !== k) r.kodin.value = k; kutular.forEach((b, i) => { b.textContent = k[i] || ''; b.className = i === k.length ? 'imlec' : k[i] ? 'dolu' : ''; }); r.kodkat.disabled = k.length < 5; };
    r.kodin.oninput = ciz; r.kodin.onkeydown = ev => { if (ev.key === 'Enter') r.kodkat.click(); }; this._kodCiz = ciz; ciz();
    this._karakterSec(this.karakter, true);
    let q = ''; try { q = new URLSearchParams(location.search).get('oda') || (parent !== window && new URLSearchParams(parent.location.search).get('oda')) || ''; } catch { /* başka köken */ }
    this._davet = temizKod(q); if (this._davet.length !== 5) this._davet = '';
    return e;
  }
  _karakterSec(id, sessiz) {
    this.karakter = id; for (const b of this.m.querySelectorAll('.krt')) { const s = b.dataset.id === id; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; b.setAttribute('aria-label', KISI[b.dataset.id].ad); }
    yaz(this.mr.krad, KISI[id].ad); yaz(this.mr.krslogan, KISI[id].slogan); if (!sessiz) this._kaydet();
  }
  _menuHazirla() {
    const d = this._davet, r = this.mr; gizle(r.davet, !d || d === this._sonOda?.kod); gizle(r.davetli, !d); gizle(r.ikili, !!d); yaz(r.davetkod, d); yaz(r.tek, d ? 'Başka oda kur ya da kod yaz' : 'Tek başına dene');
    r.tek.onclick = d ? () => { this._davet = ''; this._menuHazirla(); } : () => { if (!this.ad) { this.ad = this._takma; r.ad.value = this.ad; } this._kaydet(); this._olay('tekbasina', { ad: this.ad, karakter: this.karakter }); };
    this._menuKip('ana');
  }
  // Yarım kalan oda: menüde tek dokunuşla geri dönüş. null gizler.
  setSonOda(o) {
    const kod = temizKod(o?.kod); this._sonOda = kod.length === 5 ? { kod, ad: temizAd(o.ad), karakter: KISI[o.karakter] ? o.karakter : '' } : null; const v = !!this._sonOda;
    gizle(this.mr.sonoda, !v); yaz(this.mr.sonoday, v ? `Odana dön: ${kod}` : ''); this.m.classList.toggle('donus', v); gizle(this.mr.davet, !this._davet || this._davet === kod);
  }
  _menuKip(k) { const r = this.mr; gizle(r.ana, k !== 'ana'); gizle(r.kod, k !== 'kod'); this.m.classList.toggle('kodkip', k === 'kod'); if (k === 'kod') r.kodin.focus(); }

  /* ================= lobi ================= */
  _lobiKur() {
    const e = el('ek lobi', `<div class="lust"><button type="button" class="yuv" data-r="lgeri" aria-label="Odadan çık">${IKON.geri}</button>${logo()}<button type="button" class="yuv" data-r="layar" aria-label="Ayarlar">${IKON.ayar}</button></div>
<div class="lkod" data-r="lkodk"><h2>Oda kodu</h2><div class="plaka" data-r="plaka" role="img">${'<i></i>'.repeat(5)}</div>${tus('mavi', '', '', 'data-r="link"')}<p class="kucuk">Kodu söyle ya da linki at.</p></div>
<div class="koltuklar" data-r="koltuklar"></div>
<div class="lalt"><button type="button" class="mikd" data-r="lmik"><span class="mi"></span><span><b></b><small>Bu oyunda konuşmak şart!</small></span></button>
<div class="lbas"><p class="bekle" data-r="bekle"></p>${tus('krem', IKON.karis, 'Rolleri karıştır', 'data-r="karis"')}${tus('kirmizi buyuk', '', 'Başla', 'data-r="basla"')}</div></div>`, 'section');
    e.dataset.ekranAd = 'lobi'; e.hidden = true;
    const r = this.lr = {}; for (const x of e.querySelectorAll('[data-r]')) r[x.dataset.r] = x;
    r.lgeri.onclick = () => this._sor('Odadan çıkılsın mı?', 'Çık', () => this._olay('cik')); r.layar.onclick = () => this._ayarAc();
    r.lmik.onclick = () => this._olay('mikrofon'); r.karis.onclick = () => this._olay('rolKaristir'); r.basla.onclick = () => this._olay('basla'); r.link.onclick = () => this._linkVer();
    this._koltuk = []; this._mikYaz('kapali', r); return e;
  }
  davetLinki(kod) { let l = location; try { if (parent !== window && /oyna\.html$/.test(parent.location.pathname)) return `${parent.location.origin}${parent.location.pathname}?o=${OYUN}&oda=${kod}`; } catch { l = location; } return `${l.origin}${l.pathname}?oda=${kod}`; }
  _linkYaz(ikon, t) { this.lr.link.innerHTML = ikon + '<span></span>'; this.lr.link.lastChild.textContent = t; }
  _linkHazir() { this._paylas = !!navigator.share && !!this.girdi?.dokunmatik; this._linkYaz(this._paylas ? IKON.gonder : IKON.kopya, this._paylas ? 'Arkadaşını çağır' : 'Linki kopyala'); }
  async _linkVer() {
    const url = this.davetLinki(this._kod);
    if (this._paylas) { try { await navigator.share({ title: 'Saatler Olsun', text: `Saatler Olsun oynuyoruz, gel! Oda kodu: ${this._kod}`, url }); return; } catch (h) { if (h.name === 'AbortError') return; } }
    let oldu = false; try { await navigator.clipboard.writeText(url); oldu = true; } catch { const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { oldu = document.execCommand('copy'); } catch { /* eski tarayıcı */ } t.remove(); }
    if (oldu) { this._linkYaz(IKON.tamam, 'Kopyalandı, gönder!'); clearTimeout(this._ls); this._ls = setTimeout(() => this._linkHazir(), 2600); } else this.hata(url, 'Linki elle kopyala');
  }
  lobi(v) {
    this._sonLobi = v; this._kurucu = !!v.kurucuMu; this._liste = v.oyuncular; const r = this.lr, l = v.oyuncular, enFazla = v.enFazla || 4;
    const imza = v.kod + v.kurucuMu + enFazla + l.map(o => [o.id, o.ad, o.karakter, o.sira, o.eralar, o.durum, o.susturuldu, o.sesVar, o.benMi, o.kurucu].join()).join('|');
    if (imza !== this._imza) {
      this._imza = imza; gizle(r.lkodk, !v.kod);
      if (this._kod !== v.kod) { this._kod = v.kod; [...r.plaka.children].forEach((b, i) => { b.textContent = v.kod?.[i] || ''; }); r.plaka.setAttribute('aria-label', 'Oda kodu ' + (v.kod || '')); this._linkHazir(); }
      const sirali = [...l].sort((a, b) => a.sira - b.sira); this._koltuk = [];
      r.koltuklar.replaceChildren(...Array.from({ length: enFazla }, (_, i) => this._koltukYap(sirali[i], i)));
      const hazir = l.length >= 2 || !v.kod, bagli = l.every(o => o.durum !== 'baglaniyor');
      gizle(r.basla, !v.kurucuMu); gizle(r.karis, !v.kurucuMu || l.length < 2); r.basla.disabled = !hazir || !bagli;
      const n = !v.kurucuMu ? 'Kurucunun başlatması bekleniyor' : !hazir ? 'En az 2 kişi lazım' : !bagli ? 'Arkadaşın bağlanıyor' : ''; yaz(r.bekle, n); gizle(r.bekle, !n);
    }
    for (const k of this._koltuk) { const o = l.find(x => x.id === k.id); if (o) this._konus(k, o.konusma); }
  }
  _koltukYap(o, i) {
    if (!o) return el('koltuk bos', `${IKON.koltuk}<p>${i < 2 ? 'Arkadaşını bekliyor' : 'Boş koltuk'}</p>`);
    const e = el('koltuk' + (o.benMi ? ' ben' : ''), `<span class="portre"></span><div class="kb"><b class="kad"></b><small class="kk"></small><div class="eralar"></div></div><span class="durum"></span>`);
    this._portre(e.firstChild, o.karakter); e.querySelector('.kad').textContent = o.ad; e.querySelector('.kk').textContent = KISI[o.karakter]?.ad || '';
    const er = o.eralar || []; e.querySelector('.eralar').append(...er.map(x => { const s = el('era', '', 'span'); s.style.setProperty('--er', ERALAR[x].renk); s.textContent = ERALAR[x].ad; return s; }));
    const d = e.querySelector('.durum');
    if (o.durum === 'koptu') { d.textContent = 'Koptu'; d.classList.add('kotu'); e.classList.add('koptu'); } else if (o.durum === 'baglaniyor' && !o.benMi) { d.textContent = 'Bağlanıyor'; d.classList.add('orta'); }
    if (o.benMi) { const b = el('yuv kucukd', IKON.karis, 'button'); b.type = 'button'; b.setAttribute('aria-label', 'Karakter değiştir'); b.onclick = () => this._karakterAc(); e.append(b); }
    else { const b = el('yuv kucukd' + (o.susturuldu ? ' kapali' : ''), o.susturuldu ? IKON.sesyok : IKON.ses, 'button'); b.type = 'button'; b.setAttribute('aria-label', o.susturuldu ? 'Sesini aç' : 'Sustur'); b.onclick = () => this._olay('sustur', { id: o.id }); e.append(b); }
    this._koltuk.push({ id: o.id, e }); return e;
  }
  _konus(k, v) { const q = Math.round(kes(v || 0, 0, 1) * 6); if (k.q !== q) { k.q = q; k.e.style.setProperty('--ko', q / 6); k.e.classList.toggle('konusuyor', q > 0); } }

  /* ================= oyun içi ================= */
  _hudKur() {
    const e = el('hud', `<div class="isaretler" data-r="isk"></div><div class="istem" data-r="istem" hidden><div><span class="halka"><kbd data-r="kbdKullan">E</kbd></span><b data-r="istemy"></b><small data-r="istemb" hidden>basılı tut</small></div></div>
<div class="gorevk"><div class="erar" data-r="erar"><b></b><span></span></div><div class="gorev" data-r="gorev" hidden><p></p></div><div class="ipucu" data-r="ipucu" hidden>${IKON.ampul}<p></p></div></div>
<div class="sagk"><div class="sagd"><button type="button" class="yuv mikb" data-ui data-r="mik" aria-label="Mikrofon"></button><button type="button" class="yuv" data-ui data-r="menu" aria-label="Menü">${IKON.menu}</button><kbd data-r="kbdMik">V</kbd><kbd data-r="kbdMenu">Esc</kbd></div><div class="kartlar" data-r="kartk"></div></div>
<div class="ortau"><div class="cubukp" data-r="ilr" hidden><b></b><div><i></i></div></div><div class="bildirimler" data-r="bild" role="status"></div></div>
<button type="button" class="erad" data-ui data-r="erad" hidden><kbd data-r="kbdEra">Q</kbd><span data-r="eraler"></span></button>
<div class="ortaa"><div class="ogret" data-r="ogret"></div><div class="tikla" data-r="tikla" hidden>Etrafa bakmak için tıkla</div><div class="altyazi" data-r="alt" hidden><b></b><p></p></div></div>
<div class="ogretd" data-r="ogretd" hidden><i></i><b></b></div>
<div class="baslikk" data-r="bas" hidden><div><small></small><h1></h1><p></p></div></div>`);
    e.dataset.ekranAd = 'oyun'; e.hidden = true;
    const h = this.h = { kartlar: new Map(), is: [] }; for (const x of e.querySelectorAll('[data-r]')) h[x.dataset.r] = x;
    this._bas(h.menu, () => this._ayarAc()); this._bas(h.mik, () => { if (this.girdi) this.girdi.yapilan.konus++; this._olay('mikrofon'); }); this._bas(h.erad, () => { if (this.girdi) this.girdi._tetikle('era'); });
    this._mik = 'kapali'; h.mik.innerHTML = IKON.mikyok; h.mik.classList.add('kapali');
    return e;
  }
  oyuncular(liste) {
    this._liste = liste; const h = this.h; let ben = null;
    for (const o of liste) {
      if (o.benMi) { ben = o; continue; }
      let k = h.kartlar.get(o.id);
      if (!k) { const e = el('kart', '<span class="portre"></span><b></b><i></i>'); k = { e, p: e.firstChild, ad: e.children[1], d: e.lastChild, id: '' }; h.kartlar.set(o.id, k); h.kartk.append(e); }
      if (k.id !== o.karakter) { k.id = o.karakter; this._portre(k.p, o.karakter); }
      yaz(k.ad, o.ad); const er = o.era ?? o.eralar?.[0] ?? 1; if (k.er !== er) { k.er = er; k.e.style.setProperty('--er', ERALAR[er].renk); }
      const d = o.durum === 'koptu' ? 'koptu' : o.susturuldu ? 'susturuldu' : ''; if (k.du !== d) { k.du = d; k.e.classList.toggle('koptu', d === 'koptu'); k.d.innerHTML = d === 'susturuldu' ? IKON.sesyok : ''; if (d === 'koptu') k.d.textContent = 'koptu'; }
      this._konus(k, o.susturuldu ? 0 : o.konusma);
    }
    if (h.kartlar.size > liste.length - (ben ? 1 : 0)) for (const [id, k] of h.kartlar) if (!liste.some(o => o.id === id)) { k.e.remove(); h.kartlar.delete(id); }
    if (ben) { this._benK ||= { e: h.mik }; this._konus(this._benK, this._mik === 'acik' ? ben.konusma : 0); }
    if (this._ayarSekme === 'oyuncular') this._oyuncuSekme();
  }
  mikrofon(d) { if (this._mik === d) return; this._mik = d; this._mikYaz(d, this.lr); const m = this.h.mik; m.innerHTML = d === 'acik' ? IKON.mik : IKON.mikyok; m.classList.toggle('kapali', d !== 'acik'); m.setAttribute('aria-label', d === 'acik' ? 'Mikrofonu kapat' : 'Mikrofonu aç'); if (this._benK) this._konus(this._benK, 0); }
  _mikYaz(d, r) { const b = r.lmik; b.classList.toggle('acik', d === 'acik'); b.querySelector('.mi').innerHTML = d === 'acik' ? IKON.mik : IKON.mikyok; b.querySelector('b').textContent = d === 'acik' ? 'Mikrofon açık' : d === 'yok' ? 'Mikrofon bulunamadı' : 'Mikrofonu aç'; b.querySelector('small').textContent = d === 'acik' ? 'Arkadaşların seni duyuyor.' : d === 'yok' ? 'İzin ver ya da mikrofon tak.' : 'Bu oyunda konuşmak şart!'; }

  era(era, eralar = [era], hedef = null) { // hedef: düğmenin götüreceği zaman (yoksa sıradaki)
    const cok = eralar.length > 1, sonraki = ERALAR[hedef ?? eralar[(eralar.indexOf(era) + 1) % eralar.length]];
    if (this._eraSonra !== sonraki || this._eraCok !== cok) { this._eraSonra = sonraki; this._eraCok = cok; this.girdi?.eraDugmesi(cok, sonraki.ad, sonraki.renk); }
    if (this._era === era && this._eralar.join() === eralar.join()) return; this._era = era; this._eralar = eralar.slice(); const h = this.h, r = h.erar;
    this.kok.dataset.era = era; yaz(r.firstChild, ERALAR[era].ad.toLocaleUpperCase('tr')); yaz(r.lastChild, ERALAR[era].yil); this._canlan(r, 'don');
    gizle(h.erad, !cok);
    if (cok) h.eraler.replaceChildren(...eralar.map(x => { const s = document.createElement('i'); s.textContent = ERALAR[x].ad; s.style.setProperty('--er', ERALAR[x].renk); s.className = x === era ? 'secili' : ''; return s; }));
  }
  _canlan(e, s) { e.classList.remove(s); void e.offsetWidth; e.classList.add(s); }
  gorev(y) { const g = this.h.gorev; if (this._gorev === y) return; this._gorev = y; gizle(g, !y); if (y) { yaz(g.firstChild, y); this._canlan(g, 'yeni'); } }
  ipucu(y) { const g = this.h.ipucu; if (this._ipucu === y) return; this._ipucu = y; gizle(g, !y); if (y) { yaz(g.lastChild, y); this._canlan(g, 'gir'); } }
  altyazi(kim, metin, sn = 4) {
    const a = this.h.alt; clearTimeout(this._as); if (!metin) { gizle(a, true); return; }
    const k = KONUSAN[kim] || AD_RENK[kim] || (KISI[kim] ? [KISI[kim].ad, KISI[kim].renk] : [kim || '', '#ffd23f']);
    yaz(a.firstChild, k[0]); gizle(a.firstChild, !k[0]); a.firstChild.style.color = k[1]; yaz(a.lastChild, metin); gizle(a, false); this._as = setTimeout(() => gizle(a, true), sn * 1000);
  }
  kullan(v) {
    const h = this.h, e = h.istem; this.girdi?.kullanDugmesi(v ? v.yazi || 'Kullan' : '', v ? v.dolum : 0); if (!v) { gizle(e, true); return; }
    gizle(e, false); yaz(h.istemy, v.yazi || 'Kullan'); gizle(h.istemb, !v.basili); const d = Math.round((v.dolum || 0) * 40); if (e._d !== d) { e._d = d; e.style.setProperty('--dolum', d / 40); }
    const x = kes(v.x, 100, this._g - 100) | 0, y = kes(v.y, this._em * 6, this._y - 60) | 0; if (e._x !== x || e._yy !== y) { e._x = x; e._yy = y; e.style.transform = `translate3d(${x}px,${y}px,0)`; }
  }
  // aci: radyan, ekranda 0 = sağ, saat yönünde artar (Math.atan2(dy, dx))
  isaretler(l) {
    const h = this.h.is; while (h.length < l.length && h.length < 12) { const e = el('isaret', `<i>${IKON.ok}</i><u>${IKON.hedef}</u><b></b>`); this.h.isk.append(e); h.push({ e, ok: e.firstChild, y: e.lastChild }); }
    const u = Math.max(60, this._y * 0.16), kx = Math.max(34, this._em * 2.4), dok = this.girdi?.dokunmatik, tb = kes(Math.min(this._g, this._y) * 0.2, 66, 104), tx = this._g - 40 - tb * (this._eralar.length > 1 ? 3 : 2.3), ty = this._y - 24 - tb * 2.3;   // dokunmatik tuşların köşesi
    for (let i = 0; i < h.length; i++) {
      const p = h[i], v = l[i]; gizle(p.e, !v); if (!v) continue;
      const y = kes(v.y, v.kenar ? u : 34, this._y - 34) | 0, x = kes(v.x, kx, dok && v.kenar && y > ty ? tx : this._g - kx) | 0;
      if (p.px !== x || p.py !== y) { p.px = x; p.py = y; p.e.style.transform = `translate3d(${x}px,${y}px,0)`; }
      if (p.k !== !!v.kenar) { p.k = !!v.kenar; p.e.classList.toggle('kenar', p.k); }
      if (p.k) { const a = Math.round((v.aci || 0) * 40) / 40; if (p.a !== a) { p.a = a; p.ok.style.transform = `rotate(${a}rad)`; } }
      if (p.r !== v.renk) { p.r = v.renk; p.e.style.setProperty('--er', v.renk || '#ffd23f'); } yaz(p.y, v.yazi || '');
    }
  }
  baslik(ust, buyuk, alt) { const b = this.h.bas; clearTimeout(this._bs); if (!buyuk) { gizle(b, true); return; } const k = b.firstChild; yaz(k.children[0], ust); yaz(k.children[1], buyuk); yaz(k.children[2], alt); gizle(b, false); this._canlan(b, 'oyna'); this._bs = setTimeout(() => gizle(b, true), 4200); }
  bildirim(y) { const e = el('bildirim', '<p></p>'); e.firstChild.textContent = y; const k = this.h.bild; k.append(e); while (k.children.length > 2) k.firstChild.remove(); setTimeout(() => e.remove(), 3600); }
  ilerleme(oran, yazi) { const e = this.h.ilr; if (oran == null) { gizle(e, true); return; } gizle(e, false); yaz(e.firstChild, yazi || ''); const o = Math.round(kes(oran, 0, 1) * 200) / 200; if (e._o !== o) { e._o = o; e.lastChild.firstChild.style.transform = `scaleX(${o})`; } }

  /* ================= ilk dakika öğreticisi ================= */
  ogret(liste, { tekrar } = {}) {
    this._ogrendi ||= new Set(); this._ogretSira = (liste || []).map(x => x === 'mikrofon' ? 'konus' : x).filter(x => ['yuru', 'bak', 'zipla', 'atil', 'kullan', 'era', 'duygu', 'konus'].includes(x) && (tekrar || !this._ogrendi.has(x))); clearInterval(this._os);
    if (this._ogretSira.length) { const y = this.girdi?.yapilan; this._oBas = y ? { ...y } : {}; this._os = setInterval(() => this._ogretBak(), 120); }
    this._ogretCiz();
  }
  ogretBitti(ad) {
    if (!this._ogretSira?.includes(ad)) return; this._ogrendi.add(ad); this._ogretSira = this._ogretSira.filter(x => x !== ad); if (this.girdi) this._oBas = { ...this.girdi.yapilan };
    const c = this.h.ogret.querySelector(`[data-ad="${ad}"]`); if (c) { c.classList.add('oldu'); }
    if (!this._ogretSira.length) clearInterval(this._os); if (this.girdi?.dokunmatik) gizle(this.h.ogretd, true); clearTimeout(this._od); this._od = setTimeout(() => this._ogretCiz(), 550);
  }
  _ogretBak() {
    const y = this.girdi?.yapilan, b = this._oBas; if (!y || this._kutu.length) return; const esik = { yuru: 0.7, bak: 0.7 };
    for (const a of this.girdi.dokunmatik ? this._ogretSira.slice(0, 1) : this._ogretSira.slice()) if (y[a] - (b[a] || 0) >= (esik[a] || 1)) { this.ogretBitti(a); break; }
  }
  _ogretCiz() {
    const o = this.h.ogret, g = this.girdi, l = this._ogretSira; if (!l) return; const dok = g?.dokunmatik;
    gizle(this.h.ogretd, !dok || !l.length); for (const b of this.kok.querySelectorAll('.goster')) b.classList.remove('goster');
    if (dok) { o.replaceChildren(); if (l.length) this._ogretYer(); return; }
    const T = this._tusYaz, kol = g?.kolKullaniliyor, k = x => `<kbd>${x}</kbd>`, e = c => this._etiket(c);
    const Y = { yuru: [kol ? k('Sol çubuk') : `<span class="wasd">${k(e('KeyW'))}${k(e('KeyA'))}${k(e('KeyS'))}${k(e('KeyD'))}</span>`, 'Yürü'],
      bak: [kol ? k('Sağ çubuk') : '<svg class="fare" viewBox="0 0 24 24"><rect x="6" y="2.500" width="12" height="19" rx="6"/><path d="M12 6v4"/></svg>', g?.kilitYok && !kol ? 'Basılı tut, sürükle: bak' : 'Etrafa bak'],
      zipla: [k(T.zipla), 'Zıpla'], atil: [k(T.atil), 'İleri atıl'], kullan: [k(T.kullan), 'Kullan'], era: [k(T.era), 'Zaman değiştir'], duygu: [k(kol ? 'Yön tuşu' : '1-4'), 'Selam ver, dans et'], konus: [k(T.mikrofon), 'Mikrofon aç/kapat'], menu: [k(T.menu), 'Menü'] };
    o.replaceChildren(...l.filter(a => Y[a]).slice(0, 2).map(a => { const c = el('ogk', `${Y[a][0]}<b>${Y[a][1]}</b>`); c.dataset.ad = a; return c; }));
  }
  _ogretYer() {
    if (!this._ogretSira?.length || !this.girdi?.dokunmatik) return; const d = this.h.ogretd, a = this._ogretSira[0], G = this._g, H = this._y;
    const Y = { yuru: 'Parmağını koy, kaydır: yürü', bak: 'Bu tarafı kaydır: etrafa bak', zipla: 'Bas: zıpla', atil: 'Bas: ileri atıl', kullan: 'Yanına git, bas: kullan', era: 'Bas: zaman değiştir', duygu: 'Bas: selam ver, dans et', konus: 'Bas: konuş' }; if (!Y[a]) return;
    yaz(d.lastChild, Y[a]); d.dataset.ad = a; const kisa = H < 500; let x = a === 'yuru' ? G * 0.22 : G * (kisa ? 0.8 : 0.7), y = a === 'yuru' ? H * 0.66 : H * (kisa ? 0.42 : 0.45);
    const b = a === 'konus' ? this.h.mik : this.girdi.dugme[a]; if (b) { b.classList.add('goster'); const r = b.getBoundingClientRect(); if (a === 'konus') { x = r.left - 10; y = r.top + r.height / 2; } else { x = G - 14; y = H; for (const k of ['atil', 'era', 'duygu']) { const q = this.girdi.dugme[k].getBoundingClientRect(); if (q.width) y = Math.min(y, q.top); } y -= 30; } }
    d.style.transform = `translate3d(${x | 0}px,${y | 0}px,0)`;
  }

  /* ================= son ekranı ================= */
  _sonKur() {
    const e = el('ek son', `<div class="kirpinti" aria-hidden="true">${'<i></i>'.repeat(18)}</div><div class="sonk"><p class="sust">Zaman tamir edildi. Kuş da tıraş oldu.</p><h1>Saatler olsun!</h1><p class="sure" data-r="sure"></p><div class="oduller" data-r="odul"></div><div class="sonalt"><p data-r="sbekle">Kurucu yeniden başlatabilir</p>${tus('kirmizi buyuk', '', 'Bir daha oyna', 'data-r="tekrar"')}${tus('krem', '', 'Odadan çık', 'data-r="scik"')}</div></div>`, 'section');
    e.dataset.ekranAd = 'son'; e.hidden = true; $(e, 'tekrar').onclick = () => this._olay('basla'); $(e, 'scik').onclick = () => this._olay('cik'); return e;
  }
  kurucu(b) { this._kurucu = !!b; }                              // oyun sırasında kurucu değişirse
  son({ sure, oduller = [], kurucuMu = this._kurucu }) {
    this._kurucu = !!kurucuMu;
    const s = typeof sure === 'number' ? `${Math.floor(sure / 60)} dakika ${Math.round(sure % 60)} saniye` : sure; yaz($(this.kok, 'sure'), s ? `Tıraş süresi: ${s}` : '');
    gizle($(this.kok, 'tekrar'), !this._kurucu); gizle($(this.kok, 'sbekle'), this._kurucu);
    $(this.kok, 'odul').replaceChildren(...oduller.slice(0, 4).map((o, i) => { const e = el('odul', '<span class="portre"></span><div><h3></h3><b></b><p></p></div>'); e.style.setProperty('--i', i); this._portre(e.firstChild, o.karakter); const d = e.lastChild; d.children[0].textContent = o.unvan; d.children[1].textContent = o.ad; d.children[2].textContent = o.aciklama; return e; }));
    this.ekran('son');
  }

  /* ================= kutular ================= */
  _kutuKur() {
    const e = this.kt = el('kutular', `<div class="kutu ayark" data-k="ayarlar" role="dialog" aria-label="Ayarlar" hidden><div class="ayarsol"><h2 data-r="abas">Ayarlar</h2><nav data-r="sekmeler"></nav><button type="button" class="dg krem cikd" data-r="acik"><span>Oyundan çık</span></button><button type="button" class="dg kirmizi" data-r="adevam"><span>Devam et</span></button></div><div class="ayarsag" data-r="aic"></div></div>
<div class="kutu" data-k="karakter" role="dialog" aria-label="Karakter seç" hidden><h2>Kim olacaksın?</h2><div class="krler" data-r="kkr"></div>${tus('krem', '', 'Kapat', 'data-r="kkap"')}</div>
<div class="kutu dar" data-k="bagliyor" role="status" hidden><div class="donsaat">${IKON.saat}</div><h2 data-r="byazi"></h2>${tus('krem', '', 'Vazgeç', 'data-r="vaz"')}</div>
<div class="kutu dar" data-k="hata" role="alertdialog" aria-label="Uyarı" hidden><h2 data-r="hbas"></h2><p class="hy" data-r="hyazi"></p>${tus('kirmizi', '', 'Tamam', 'data-r="htamam"')}</div>
<div class="kutu dar" data-k="onay" role="alertdialog" aria-label="Onay" hidden><h2 data-r="oyazi"></h2><div class="ikili">${tus('krem', '', 'Hayır', 'data-r="ohayir"')}${tus('kirmizi', '', 'Evet', 'data-r="oevet"')}</div></div>`);
    e.dataset.ui = ''; e.hidden = true; const r = this.kr = {}; for (const x of e.querySelectorAll('[data-r]')) r[x.dataset.r] = x;
    r.adevam.onclick = () => { this._kutuKapat('ayarlar'); if (this._ekran === 'oyun') this.girdi?.kilitle(); }; r.acik.onclick = () => this._sor('Oyundan çıkılsın mı?', 'Çık', () => { this._kutuKapat('ayarlar'); this._olay('cik'); });
    r.kkap.onclick = () => this._kutuKapat('karakter'); r.vaz.onclick = () => this._vazgec(); r.htamam.onclick = () => this._kutuKapat('hata');
    r.ohayir.onclick = () => this._kutuKapat('onay'); r.oevet.onclick = () => { this._kutuKapat('onay'); this._evet?.(); };
    r.sekmeler.onclick = ev => { const b = ev.target.closest('button'); if (b) this._sekme(b.dataset.s); }; return e;
  }
  _kutuAc(k) {
    if (!this._kutu.includes(k)) this._kutu.push(k); for (const x of this.kt.children) gizle(x, x.dataset.k !== this._kutu.at(-1)); gizle(this.kt, false);
    for (const x of this.kok.children) if (x.dataset.ekranAd) x.inert = true;
    this._engelBak(); this.kt.querySelector('.kutu:not([hidden])').querySelector('.kirmizi,.dg')?.focus({ preventScroll: true, focusVisible: false });
  }
  _kutuKapat(k) {
    const i = this._kutu.indexOf(k); if (i < 0) return; this._kutu.splice(i, 1); const u = this._kutu.at(-1); for (const x of this.kt.children) gizle(x, x.dataset.k !== u); gizle(this.kt, !u);
    if (!u) for (const x of this.kok.children) if (x.dataset.ekranAd) x.inert = false; if (k === 'ayarlar') { this._ayarSekme = null; this._olay('menu', { acik: false }); } document.activeElement?.blur?.(); this._engelBak();
  }
  _vazgec() { this._kutuKapat('bagliyor'); this._olay('cik'); }
  bagliyor(y) { if (!y) { this._kutuKapat('bagliyor'); return; } yaz(this.kr.byazi, y); this._kutuAc('bagliyor'); }
  hata(y, bas = 'Bir pürüz çıktı') { this._kutuKapat('bagliyor'); if (!y) { this._kutuKapat('hata'); return; } yaz(this.kr.hbas, bas); yaz(this.kr.hyazi, y); this._kutuAc('hata'); }
  _sor(y, evet, fn) { yaz(this.kr.oyazi, y); this.kr.oevet.lastChild.textContent = evet; this._evet = fn; this._kutuAc('onay'); }
  _karakterAc() {
    const dolu = new Set(this._liste.filter(o => !o.benMi).map(o => o.karakter)), ben = this._liste.find(o => o.benMi)?.karakter;
    this.kr.kkr.replaceChildren(...Object.keys(KISI).map(id => { const b = el('krt', '<span class="portre"></span><small></small>', 'button'); b.type = 'button'; b.disabled = dolu.has(id); b.setAttribute('aria-checked', id === ben); this._portre(b.firstChild, id); b.lastChild.textContent = dolu.has(id) ? 'Alındı' : KISI[id].ad; b.onclick = () => { this._karakterSec(id); this._kutuKapat('karakter'); this._olay('karakter', { id }); }; return b; })); this._kutuAc('karakter');
  }

  /* ---- ayarlar / duraklat ---- */
  menuAc() { this._ayarAc(); }
  _ayarAc() {
    if (this._kutu.includes('ayarlar')) return; const oyunda = this._ekran === 'oyun', r = this.kr; yaz(r.abas, oyunda ? 'Mola' : 'Ayarlar'); gizle(r.acik, !oyunda); r.adevam.firstChild.textContent = oyunda ? 'Devam et' : 'Tamam';
    const s = [['ses', 'Ses'], ['goruntu', 'Kamera'], ['tuslar', 'Tuşlar']]; if (oyunda || this._ekran === 'lobi') s.splice(2, 0, ['oyuncular', 'Oyuncular']); if (oyunda && this._kurucu) s.push(['bolum', 'Bölümler']);
    r.sekmeler.replaceChildren(...s.map(([k, y]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = k; b.textContent = y; return b; }));
    this._kutuAc('ayarlar'); this._sekme('ses'); this._olay('menu', { acik: true });
  }
  _ayarYaz(k, v) { this.ayarlar[k] = v; this._girdiAyar(); this._olay('ayar', { ...this.ayarlar }); clearTimeout(this._ks); this._ks = setTimeout(() => this._kaydet(), 250); }
  _girdiAyar() { if (this.girdi) { this.girdi.hassasiyet = this.ayarlar.hassasiyet; this.girdi.tersY = this.ayarlar.tersY; } }
  _sekme(k) {
    this._ayarSekme = k; for (const b of this.kr.sekmeler.children) b.setAttribute('aria-current', b.dataset.s === k); const ic = this.kr.aic, A = this.ayarlar; ic.scrollTop = 0; this._oImza = '';
    const surgu = (ad, anahtar, a = 0, b = 1, g = v => Math.round(v * 100)) => { const e = el('surgu', `<span>${ad}</span><input type="range" min="${a}" max="${b}" step="0.05"><output></output>`, 'label'), i = e.children[1], o = e.lastChild; const c = () => { o.textContent = g(+i.value); i.style.setProperty('--v', (i.value - a) / (b - a)); }; i.value = A[anahtar]; c(); i.oninput = () => { c(); this._ayarYaz(anahtar, +i.value); }; return e; };
    if (k === 'ses') ic.replaceChildren(surgu('Müzik', 'muzik'), surgu('Efektler', 'efekt'), surgu('Karakter sesleri', 'konusma'), surgu('Arkadaş sesi', 'sohbet'));
    else if (k === 'goruntu') {
      const ters = el('surgu anahtar', '<span>Yukarı-aşağı ters</span><input type="checkbox" role="switch">', 'label'); ters.lastChild.checked = A.tersY; ters.lastChild.onchange = () => this._ayarYaz('tersY', ters.lastChild.checked);
      const kal = el('secenek', '<span>Görüntü</span><div role="radiogroup" aria-label="Görüntü kalitesi"></div>'); for (const [v, y] of [['otomatik', 'Otomatik'], ['dusuk', 'Düşük'], ['orta', 'Orta'], ['yuksek', 'Yüksek']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = y; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', A.kalite === v); b.onclick = () => { for (const x of kal.lastChild.children) x.setAttribute('aria-checked', x === b); this._ayarYaz('kalite', v); }; kal.lastChild.append(b); }
      ic.replaceChildren(surgu('Kamera hızı', 'hassasiyet', 0.3, 2.5, v => v.toFixed(1)), ters, kal, el('kucuk', 'Oyun takılıyorsa görüntüyü Düşük yap.', 'p'));
    } else if (k === 'oyuncular') this._oyuncuSekme();
    else if (k === 'bolum') ic.replaceChildren(el('kucuk', 'Seçtiğin bölüm herkes için açılır.', 'p'), ...BOLUMLER.map((y, i) => { const b = el('bolumd', `<b>${i + 1}</b><span>${y}</span>`, 'button'); b.type = 'button'; b.onclick = () => this._sor(`${i + 1}. bölüme geçilsin mi?`, 'Geç', () => { this._kutuKapat('ayarlar'); this._olay('bolumSec', { no: i + 1 }); }); return b; }));
    else {
      const e = c => this._etiket(c), T = this._tusYaz, kol = this.girdi?.kolKullaniliyor, L = this.girdi?.dokunmatik ? [['Sol taraf', 'Kaydır: yürü'], ['Sağ taraf', 'Kaydır: etrafa bak'], ['Zıpla', 'Hoplarsın'], ['Atıl', 'İleri fırla, havada da olur'], ['Kullan', 'Al, bas, çek, konuş'], ['Zaman', 'Öbür zamana geç'], ['Duygu', 'Selam, dans, kahkaha, bıyık']]
        : [[kol ? 'Sol çubuk' : `${e('KeyW')} ${e('KeyA')} ${e('KeyS')} ${e('KeyD')}`, 'Yürü'], [kol ? 'Sağ çubuk' : 'Fare', 'Etrafa bak'], [T.zipla, 'Zıpla'], [T.atil, 'İleri atıl'], [T.kullan, 'Kullan, çek, taşı'], [T.era, 'Zaman değiştir'], [T.duygu, 'Selam, dans, kahkaha, bıyık'], [T.mikrofon, 'Mikrofon'], [T.menu, 'Menü']];
      const d = el('tuslist'); for (const [a, b] of L) { const s = el('', '<kbd></kbd><span></span>'); s.firstChild.textContent = a; s.lastChild.textContent = b; d.append(s); } ic.replaceChildren(d);
    }
  }
  _oyuncuSekme() {
    const l = this._liste.filter(o => !o.benMi), im = l.map(o => o.id + o.ad + o.karakter + o.susturuldu + o.durum + o.sesVar).join() + '.'; if (im === this._oImza) return; this._oImza = im;
    this.kr.aic.replaceChildren(...(l.length ? l.map(o => { const e = el('oysatir', '<span class="portre"></span><b></b><small></small><button type="button" class="dg krem"></button>'); this._portre(e.firstChild, o.karakter); e.children[1].textContent = o.ad; e.children[2].textContent = o.durum === 'koptu' ? 'Bağlantısı koptu' : o.sesVar ? '' : 'Mikrofonu kapalı'; const b = e.lastChild; b.innerHTML = (o.susturuldu ? IKON.sesyok : IKON.ses) + `<span>${o.susturuldu ? 'Sesini aç' : 'Sustur'}</span>`; b.onclick = () => this._olay('sustur', { id: o.id }); return e; }) : [el('kucuk', 'Şu an odada başka kimse yok.', 'p')]));
  }
}
