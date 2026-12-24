// Klavye, fare, dokunmatik ve oyun kolu tek yerde toplanır. Karede BİR kez oku() çağrılır.
// Yönler: x sağ +, y ileri +, bakX sağa dönüş +, bakY aşağı bakış + (fare aşağı; radyan, o karedeki fark).

const TUS = {
  KeyW: 'ileri', ArrowUp: 'ileri', KeyS: 'geri', ArrowDown: 'geri',
  KeyA: 'sol', ArrowLeft: 'sol', KeyD: 'sag', ArrowRight: 'sag',
  Space: 'zipla', KeyE: 'kullan', Enter: 'kullan', KeyQ: 'era', ShiftLeft: 'atil', ShiftRight: 'atil',
  KeyV: 'mikrofon', KeyM: 'mikrofon', Escape: 'menu', KeyP: 'menu',
  Digit1: 'selam', Digit2: 'dans', Digit3: 'gul', Digit4: 'biyik',
  Numpad1: 'selam', Numpad2: 'dans', Numpad3: 'gul', Numpad4: 'biyik',
};
export const DUYGULAR = ['selam', 'dans', 'gul', 'biyik'];
const DUYGU_YAZI = { selam: 'Selam', dans: 'Dans', gul: 'Gül', biyik: 'Bıyık' };
const YARICAP = 54;            // çubuğun px yarıçapı
const FARE = 0.0023;           // radyan / px
const KOL_BAK = 2.7;           // radyan / sn

const SVG = (ic, k = 24) => `<svg viewBox="0 0 ${k} ${k}" aria-hidden="true">${ic}</svg>`;
export const CIZIM = {
  zipla: SVG('<path d="M12 20V7M5.5 12.5 12 6l6.5 6.5" class="c"/><path d="M6 21h12" class="c"/>'),
  atil: SVG('<path class="c" d="M2.500 8h7M1.500 12.500h9M4 17h6"/><path class="c kalin" d="M13 5.500l7.500 7-7.500 7"/>'),
  kullan: SVG('<path class="d" d="M8.6 12.6V5.2a1.7 1.7 0 0 1 3.4 0v5l5.4 1.1c1.5.3 2.4 1.5 2.2 3l-.6 3.7c-.3 1.9-1.8 3-3.6 3h-3.6c-1.3 0-2.3-.5-3.1-1.5l-4-5.2c-1-1.4.8-3 2.1-1.9z"/>'),
  duygu: SVG('<circle class="d" cx="12" cy="12" r="9.5"/><path class="k" d="M7 13.5h10c-.4 3-2.4 4.7-5 4.7s-4.600-1.700-5-4.700z"/><path class="kc" d="M7.300 9.700c.5-1.300 2.100-1.300 2.600 0M14.100 9.700c.5-1.300 2.100-1.300 2.600 0"/>'),
  era: SVG('<circle class="c" cx="12" cy="12" r="6.200"/><path class="c" d="M12 8.800V12l2.200 1.500M3 9.500A9.600 9.600 0 0 1 19 5.200M21 14.500A9.600 9.600 0 0 1 5 18.800"/><path class="d" d="M20.600 2.300v5.200h-5.200zM3.400 21.700v-5.200h5.200z"/>'),
  selam: SVG('<path class="d" d="M7 13.500 5 9.200c-.6-1.400 1.300-2.300 2-1L9.200 12 7.500 5.700c-.4-1.500 1.700-2.100 2.200-.6l1.900 6-.4-6.700c-.1-1.600 2.100-1.700 2.300-.1l.8 6.700.8-4.900c.3-1.500 2.400-1.200 2.200.4l-.6 7.200 1.300-1.100c1.200-1 2.700.4 1.800 1.600l-3.900 5.300C14.200 22 9.500 21 8.300 17z"/><path class="c" d="M2.600 6.500c.2-1.700 1-2.900 2.300-3.800M21.500 6c-.3-1.300-1-2.300-2-3"/>'),
  dans: SVG('<path class="c" d="M9 17.500V5.200l10.500-2v12"/><path class="c" d="M9 8.700l10.500-2"/><ellipse class="d" cx="6.500" cy="17.800" rx="3.300" ry="2.700"/><ellipse class="d" cx="17" cy="15.500" rx="3.300" ry="2.700"/>'),
  biyik: SVG('<path class="d" d="M12 10.300c1.700-2.600 5-2.700 6.400-.4 1 1.700 2.200 2 3.800 1.300-.2 4-3.200 6-6 5.700-2-.200-3.500-1.200-4.200-2.700-.7 1.500-2.200 2.500-4.200 2.700-2.800.3-5.800-1.700-6-5.700 1.600.7 2.800.4 3.800-1.300 1.400-2.300 4.700-2.200 6.400.4z"/>'),
};
CIZIM.gul = CIZIM.duygu;

export class Girdi extends EventTarget {
  constructor(kok) {
    super();
    this.kok = kok || document.body;
    this.tuval = document.getElementById('tuval') || this.kok;
    this.dokunmatik = matchMedia('(pointer:coarse)').matches;
    this.hassasiyet = 1; this.tersY = false;
    this.kilitli = false; this.kilitYok = false; this.kolVar = false; this.kolKullaniliyor = false;
    this.menuCagir = null; this.mikrofonCagir = null;       // Arayuz bağlayınca oku() yerine buraya gider
    this.yapilan = { yuru: 0, bak: 0, zipla: 0, atil: 0, kullan: 0, era: 0, duygu: 0, konus: 0 };   // öğretici bunları izler
    this.harf = {};                                         // code -> klavyede yazan harf
    this._etkin = true; this._engel = false; this._birak = false;
    this._bas = Object.create(null);
    this._parmak = new Map();                               // pointerId -> { tur, ... }
    this._cubukX = 0; this._cubukY = 0; this._bakX = 0; this._bakY = 0; this._son = 0;
    this._an = { zipla: false, atil: false, kullan: false, era: false, mikrofon: false, menu: false, duygu: null };
    this._kol = new Uint8Array(20); this._kolUse = false; this._kolZip = false;
    this._c = { x: 0, y: 0, bakX: 0, bakY: 0, zipla: false, ziplaBasili: false, atil: false, kullan: false, kullanBasili: false, eraDegis: false, duygu: null, mikrofon: false, menu: false };
    this._kur(); this._dinle();
    navigator.keyboard?.getLayoutMap?.().then(m => { for (const [k, v] of m) this._harfYaz(k, v); this._cihazBildir(); }).catch(() => {});
  }

  /* ---------- dış arayüz ---------- */
  get aktif() { return this._etkin && !this._engel; }
  etkin(b) { b = !!b; if (this._etkin === b) return; this._etkin = b; this._durumDegisti(); }
  engel(b) { b = !!b; if (this._engel === b) return; this._engel = b; this._durumDegisti(); }   // Arayuz: menü açıkken
  kilitle() {
    if (this.dokunmatik || this.kilitli || !this.aktif || !this.tuval.requestPointerLock) return;
    try { const s = this.tuval.requestPointerLock(); s?.catch?.(() => this._kilitHata()); } catch { this._kilitHata(); }
  }
  kilidiBirak() { if (document.pointerLockElement) { this._birak = true; document.exitPointerLock(); } }
  // Tuşun üstünde yazan harf (Q ve F klavyede farklıdır)
  etiket(code) {
    if (code === 'Space') return 'Boşluk'; if (code === 'Escape') return 'Esc'; if (/^Shift/.test(code)) return 'Shift';
    return this.harf[code] || code.replace(/^(Key|Digit|Arrow)/, '');
  }
  eraDugmesi(gorunur, yazi, renk) {
    const b = this.dugme.era; b.hidden = !gorunur;
    if (gorunur) { b.lastChild.textContent = yazi; b.style.setProperty('--dugme', renk); }
  }
  kullanDugmesi(yazi, dolum) {
    const b = this.dugme.kullan;
    if (this._ky !== yazi) { this._ky = yazi; b.classList.toggle('hazir', !!yazi); b.lastChild.textContent = yazi && yazi.length <= 9 ? yazi : 'Kullan'; }
    const d = Math.round((dolum || 0) * 40);
    if (this._kd !== d) { this._kd = d; b.style.setProperty('--dolum', d / 40); }
  }

  oku() {
    const c = this._c, an = this._an, simdi = performance.now(), dt = Math.min(0.05, (simdi - this._son) / 1000); this._son = simdi;
    if (!this.aktif || this._yaziyor()) {
      c.x = c.y = c.bakX = c.bakY = 0; c.zipla = c.ziplaBasili = c.atil = c.kullan = c.kullanBasili = c.eraDegis = c.mikrofon = false; c.duygu = null;
      if (this.kolVar) this._kolOku(dt, true);
      c.menu = an.menu; this._anTemizle(); this._bakX = this._bakY = 0;
      return c;
    }
    const b = this._bas;
    let x = (b.sag ? 1 : 0) - (b.sol ? 1 : 0) + this._cubukX, y = (b.ileri ? 1 : 0) - (b.geri ? 1 : 0) + this._cubukY;
    this._kx = this._ky2 = 0; if (this.kolVar) this._kolOku(dt, false);
    x += this._kx; y += this._ky2;
    const u = Math.hypot(x, y); if (u > 1) { x /= u; y /= u; }
    c.x = x; c.y = y;
    c.bakX = this._bakX * this.hassasiyet; c.bakY = this._bakY * this.hassasiyet * (this.tersY ? -1 : 1);
    c.zipla = an.zipla; c.atil = an.atil; c.kullan = an.kullan; c.eraDegis = an.era; c.duygu = an.duygu; c.mikrofon = an.mikrofon; c.menu = an.menu;
    c.ziplaBasili = !!(b.zipla || this._dokZipla || this._kolZip); c.kullanBasili = !!(b.kullan || this._dokKullan || this._fareKullan || this._kolUse);
    const y2 = this.yapilan;
    if (u > 0.3) y2.yuru += dt; y2.bak += Math.abs(c.bakX) + Math.abs(c.bakY);
    if (c.zipla) y2.zipla++; if (c.atil) y2.atil++; if (c.kullan) y2.kullan++; if (c.eraDegis) y2.era++; if (c.duygu) y2.duygu++;
    this._anTemizle(); this._bakX = this._bakY = 0;
    return c;
  }

  /* ---------- kurulum ---------- */
  _kur() {
    const k = this.katman = document.createElement('div'); k.className = 'dokunus';
    k.innerHTML = '<div class="cubuk"><i></i><b></b></div><div class="tuslar"></div><div class="duyguyay"></div>';
    this.cubuk = k.firstChild; this.topuz = this.cubuk.lastChild;
    const t = k.children[1], yay = this.yay = k.lastChild; this.dugme = {};
    for (const [ad, yazi] of [['zipla', 'Zıpla'], ['atil', 'Atıl'], ['kullan', 'Kullan'], ['era', 'Geçmiş'], ['duygu', 'Duygu']]) {
      const d = document.createElement('button'); d.type = 'button'; d.tabIndex = -1; d.dataset.tus = ad; d.className = 'tus t-' + ad;
      d.innerHTML = CIZIM[ad] + '<span></span>'; d.lastChild.textContent = yazi; if (ad === 'era') d.hidden = true;
      this.dugme[ad] = d; t.append(d);
    }
    for (const ad of DUYGULAR) {
      const d = document.createElement('button'); d.type = 'button'; d.tabIndex = -1; d.dataset.tus = d.dataset.duygu = ad;
      d.innerHTML = CIZIM[ad] + '<span></span>'; d.lastChild.textContent = DUYGU_YAZI[ad]; yay.append(d);
    }
    (this.kok.tagName === 'CANVAS' ? this.kok.parentElement : this.kok).append(k);
    this._durumDegisti();
  }

  _dinle() {
    const w = window, d = document, P = { passive: false };
    w.addEventListener('keydown', e => this._tusBas(e)); w.addEventListener('keyup', e => { const t = TUS[e.code]; if (t) this._bas[t] = false; });
    w.addEventListener('pointerdown', e => this._pAsagi(e)); w.addEventListener('pointermove', e => this._pHareket(e));
    w.addEventListener('mousedown', e => { if (e.button === 2 && this.kilitli && this.aktif) this._an.atil = true; });   // sol tuş basılıyken de çalışsın
    w.addEventListener('pointerup', e => this._pYukari(e, true)); w.addEventListener('pointercancel', e => this._pYukari(e, false));
    // iOS: çift dokunuşla yakınlaşma, seçim ve büyüteç yalnız oyun alanında engellenir
    const oyunAlani = e => this.aktif && !this._uiMi(e.target);
    w.addEventListener('touchstart', e => { if (oyunAlani(e) && e.cancelable) e.preventDefault(); }, P);
    w.addEventListener('touchmove', e => { if (oyunAlani(e) && e.cancelable) e.preventDefault(); }, P);
    const bitti = e => { if (!e.touches.length && this._parmak.size) this._parmaklariBirak(); };   // kaçan parmak kalmasın
    w.addEventListener('touchend', bitti); w.addEventListener('touchcancel', bitti);
    for (const o of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart']) d.addEventListener(o, e => { if (oyunAlani(e)) e.preventDefault(); }, P);
    w.addEventListener('blur', () => this.temizle()); w.addEventListener('pagehide', () => this.temizle());
    d.addEventListener('visibilitychange', () => this.temizle()); w.addEventListener('resize', () => this._parmaklariBirak());
    d.addEventListener('pointerlockchange', () => {
      const once = this.kilitli; this.kilitli = !!d.pointerLockElement; this._fareKullan = false;
      if (this.kilitli) { this.kilitYok = false; for (const [id, p] of this._parmak) if (p.tur === 'fare') this._parmak.delete(id); if (!this.aktif) this.kilidiBirak(); }
      else if (once && !this._birak && this.aktif) this._menuIste();      // Esc kilidi tuş olayı göndermeden açar
      this._birak = false; this.dispatchEvent(new Event('kilit'));
    });
    d.addEventListener('pointerlockerror', () => this._kilitHata());
    w.addEventListener('gamepadconnected', () => { this.kolVar = true; }); w.addEventListener('gamepaddisconnected', () => { this.kolVar = [...navigator.getGamepads()].some(Boolean); this.kolKullaniliyor = false; this._cihazBildir(); });
  }
  _kilitHata() { if (!this.kilitli) { this.kilitYok = true; this.dispatchEvent(new Event('kilit')); } }
  _uiMi(e) { return !!e?.closest?.('[data-ui],input,select,textarea,a,dialog'); }
  _yaziyor() { const a = document.activeElement; return !!a && (a.tagName === 'INPUT' && a.type !== 'range' && a.type !== 'checkbox' && a.type !== 'radio' || a.tagName === 'TEXTAREA'); }
  _cihazBildir() { this.dispatchEvent(new Event('cihaz')); }
  _cihaz(dokun) { const kol = this.kolKullaniliyor; this.kolKullaniliyor = false; if (this.dokunmatik !== dokun || kol) { this.dokunmatik = dokun; this._durumDegisti(); this._cihazBildir(); } }
  _harfYaz(code, k) { if (k && k.length === 1) this.harf[code] = k.toLocaleUpperCase('tr'); }
  _durumDegisti() {
    this.temizle(); this.katman.classList.toggle('acik', this.dokunmatik && this.aktif); this.yay.classList.remove('acik');
    document.documentElement.classList.toggle('oyunalani', this.aktif);
    if (!this.aktif) this.kilidiBirak();
  }
  temizle() { for (const k in this._bas) this._bas[k] = false; this._parmaklariBirak(); this._bakX = this._bakY = 0; this._fareKullan = false; }
  _parmaklariBirak() {
    this._parmak.clear(); this._cubukX = this._cubukY = 0; this._dokZipla = this._dokKullan = false;
    this.cubuk.classList.remove('tutuldu'); this.cubuk.style.transform = this.topuz.style.transform = '';
    for (const k in this.dugme) this.dugme[k].classList.remove('basili');
  }
  _anTemizle() { const a = this._an; a.zipla = a.atil = a.kullan = a.era = a.mikrofon = a.menu = false; a.duygu = null; }
  _menuIste() { if (this.menuCagir) this.menuCagir(); else this._an.menu = true; }
  _mikIste() { this.yapilan.konus++; if (this.mikrofonCagir) this.mikrofonCagir(); else this._an.mikrofon = true; }

  /* ---------- klavye ---------- */
  _tusBas(e) {
    this._harfYaz(e.code, /^(Key|Digit)/.test(e.code) && !e.shiftKey && !e.altKey ? e.key : '');
    const t = TUS[e.code]; if (!t || e.ctrlKey || e.metaKey || e.altKey || this._yaziyor()) return;
    if (t === 'menu') { if (!e.repeat) { e.preventDefault(); this._menuIste(); } return; }
    if (!this.aktif) return;
    e.preventDefault(); if (e.repeat) return;
    if (e.isTrusted) this._cihaz(false);
    this._tetikle(t); this._bas[t] = true;
  }
  _tetikle(t) {
    const a = this._an;
    if (t === 'zipla') a.zipla = true; else if (t === 'atil') a.atil = true; else if (t === 'kullan') a.kullan = true; else if (t === 'era') a.era = true;
    else if (t === 'mikrofon') this._mikIste(); else if (DUYGU_YAZI[t]) a.duygu = t;
  }

  /* ---------- fare + parmaklar ---------- */
  _pAsagi(e) {
    if (!this.aktif) return;
    if (e.pointerType === 'mouse') {
      if (this._uiMi(e.target) || e.target.closest?.('[data-tus]')) return;
      this._cihaz(false); if (document.activeElement !== document.body) document.activeElement?.blur?.();
      if (this.kilitli) { if (e.button === 0) { this._an.kullan = true; this._fareKullan = true; } return; }
      this._parmak.set(e.pointerId, { tur: 'fare', x: e.clientX, y: e.clientY });   // kilit reddedilirse sürükleyerek bakılır
      if (e.button === 0) this.kilitle();
      return;
    }
    this._cihaz(true);
    if (this._uiMi(e.target)) return;
    const dugme = e.target.closest?.('[data-tus]'), g = innerWidth;
    if (dugme) {
      try { dugme.releasePointerCapture(e.pointerId); } catch { /* yakalanmamış */ }
      const ad = dugme.dataset.tus; dugme.classList.add('basili');
      if (dugme.dataset.duygu) { this._an.duygu = ad; this.yay.classList.remove('acik'); }
      else if (ad === 'duygu') this.yay.classList.toggle('acik');
      else { this._tetikle(ad); if (ad === 'zipla') this._dokZipla = true; if (ad === 'kullan') this._dokKullan = true; }
      // tuştan başlayan parmak kayarsa kamerayı da çevirir; başparmak kaldırmadan bakılabilir
      this._parmak.set(e.pointerId, { tur: 'tus', ad, el: dugme, x: e.clientX, y: e.clientY, bx: e.clientX, by: e.clientY, kaydi: false });
      navigator.vibrate?.(8);
      return;
    }
    this.yay.classList.remove('acik');
    let cubukVar = false; for (const p of this._parmak.values()) if (p.tur === 'cubuk') cubukVar = true;
    if (e.clientX < g * 0.45 && !cubukVar) {
      const p = { tur: 'cubuk', x: Math.max(YARICAP + 8, e.clientX), y: Math.min(innerHeight - YARICAP - 8, Math.max(YARICAP + 8, e.clientY)) };
      this._parmak.set(e.pointerId, p); this.cubuk.classList.add('tutuldu'); this._cubukCiz(p, e.clientX, e.clientY);
    } else this._parmak.set(e.pointerId, { tur: 'bak', x: e.clientX, y: e.clientY });
  }
  _pHareket(e) {
    if (e.pointerType === 'mouse') {
      if (this.kilitli && this.aktif) {
        if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) { this._bakX += e.movementX * FARE; this._bakY += e.movementY * FARE; }   // tarayıcı sıçramalarını at
        return;
      }
      if (this.dokunmatik && this.aktif && (e.movementX || e.movementY) && !this._parmak.size) this._cihaz(false);
    }
    const p = this._parmak.get(e.pointerId); if (!p) return;
    if (p.tur === 'cubuk') { this._cubukCiz(p, e.clientX, e.clientY); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (p.tur === 'tus' && !p.kaydi) { if (Math.hypot(e.clientX - p.bx, e.clientY - p.by) < 14) { p.x = e.clientX; p.y = e.clientY; return; } p.kaydi = true; }
    p.x = e.clientX; p.y = e.clientY;
    const k = p.tur === 'fare' ? FARE * 1.6 : Math.min(0.0078, Math.max(0.0036, 4.2 / innerWidth)) * (1 + Math.min(0.5, Math.hypot(dx, dy) / 60));
    this._bakX += dx * k; this._bakY += dy * k * 0.8;
  }
  _pYukari(e) {
    if (e.pointerType === 'mouse') this._fareKullan = false;
    const p = this._parmak.get(e.pointerId); if (!p) return; this._parmak.delete(e.pointerId);
    if (p.tur === 'cubuk') { this._cubukX = this._cubukY = 0; this.cubuk.classList.remove('tutuldu'); this.cubuk.style.transform = this.topuz.style.transform = ''; }
    else if (p.tur === 'tus') {
      let baska = false; for (const q of this._parmak.values()) if (q.el === p.el) baska = true;
      if (!baska) { p.el.classList.remove('basili'); if (p.ad === 'zipla') this._dokZipla = false; if (p.ad === 'kullan') this._dokKullan = false; }
    }
  }
  _cubukCiz(p, x, y) {
    let dx = x - p.x, dy = y - p.y, u = Math.hypot(dx, dy);
    if (u > YARICAP * 1.35) { const f = (u - YARICAP * 1.35) / u; p.x += dx * f; p.y += dy * f; dx = x - p.x; dy = y - p.y; u = YARICAP * 1.35; }   // çubuk parmağı izler
    const o = u > 0 ? Math.min(1, u / YARICAP) : 0, g = o < 0.14 ? 0 : (o - 0.14) / 0.86, nx = u ? dx / u : 0, ny = u ? dy / u : 0;
    this._cubukX = nx * g; this._cubukY = -ny * g;
    this.cubuk.style.transform = `translate3d(${p.x | 0}px,${(p.y - innerHeight) | 0}px,0)`;
    this.topuz.style.transform = `translate3d(${(nx * o * YARICAP) | 0}px,${(ny * o * YARICAP) | 0}px,0)`;
  }

  /* ---------- oyun kolu (standart dizilim) ---------- */
  _kolOku(dt, yalnizMenu) {
    const liste = navigator.getGamepads(); let k = null;
    for (let i = 0; i < liste.length; i++) if (liste[i] && liste[i].connected) { k = liste[i]; break; }
    if (!k) return;
    const eski = this._kol, B = k.buttons, bas = i => { const v = B[i] && B[i].pressed ? 1 : 0, yeni = v && !eski[i]; eski[i] = v; if (yeni) this._kolIlk(); return yeni; };
    if (bas(9)) this._menuIste();
    if (yalnizMenu) { for (let i = 0; i < 16; i++) if (i !== 9) eski[i] = B[i] && B[i].pressed ? 1 : 0; this._kolUse = this._kolZip = false; return; }
    const e = i => { const v = k.axes[i] || 0, a = Math.abs(v); return a < 0.16 ? 0 : Math.sign(v) * (a - 0.16) / 0.84; };
    this._kx = e(0); this._ky2 = -e(1); const bx = e(2), by = e(3);
    if (this._kx || this._ky2 || bx || by) this._kolIlk();
    this._bakX += bx * Math.abs(bx) * KOL_BAK * dt; this._bakY += by * Math.abs(by) * KOL_BAK * 0.7 * dt;
    if (bas(0)) this._an.zipla = true;
    if (bas(1) | bas(4)) this._an.atil = true;
    if (bas(2) | bas(5)) this._an.kullan = true;
    if (bas(3)) this._an.era = true; if (bas(8)) this._mikIste();
    if (bas(12)) this._an.duygu = 'selam'; if (bas(15)) this._an.duygu = 'dans'; if (bas(13)) this._an.duygu = 'gul'; if (bas(14)) this._an.duygu = 'biyik';
    this._kolZip = !!eski[0]; this._kolUse = !!(eski[2] || eski[5]);
  }
  _kolIlk() { if (!this.kolKullaniliyor) { this.kolKullaniliyor = true; this.dokunmatik = false; this.katman.classList.remove('acik'); this._cihazBildir(); } }
}
