// Sesli sohbet: mikrofon, uzak seslerin çalınması ve konuşma göstergeleri.

const hata = (kod, metin) => Object.assign(new Error(metin), { kod });
const KAPI = 0.012; // bunun altı ortam gürültüsü

// Tek bir ses akışının seviyesini ölçer; kare başına bellek ayırmaz.
class Olcer {
  constructor(ctx, akis) {
    this.kaynak = ctx.createMediaStreamSource(akis);
    this.a = ctx.createAnalyser(); this.a.fftSize = 512; this.a.smoothingTimeConstant = 0;
    this.sifir = ctx.createGain(); this.sifir.gain.value = 0; // bazı tarayıcılar yalnız çıkışa bağlı düğümü işler
    this.kaynak.connect(this.a).connect(this.sifir).connect(ctx.destination);
    this.v = new Float32Array(512);
  }
  oku() {
    this.a.getFloatTimeDomainData(this.v);
    let t = 0;
    for (let i = 0; i < 512; i++) t += this.v[i] * this.v[i];
    return Math.sqrt(t / 512);
  }
  bitir() { try { this.kaynak.disconnect(); this.a.disconnect(); this.sifir.disconnect(); } catch {} }
}
// Seviyeyi 0..1 ağız açıklığına çevirir: hızlı açılır, yavaş kapanır
function yumusat(eski, rms, dt) {
  const h = rms < KAPI ? 0 : Math.min(1, Math.pow((rms - KAPI) / 0.16, 0.6));
  const y = eski + (h - eski) * (1 - Math.exp(-dt / (h > eski ? 35 : 130)));
  return y < 0.01 ? 0 : y;
}

export class SesHatti {
  constructor(ctxAl, olay) {
    this.ctxAl = ctxAl ?? (() => null); this.olay = olay; // olay(neden): mikrofon durumu değişti
    this.akis = null; this.iz = null; this.istek = 0; this.seviye = 0; this.sessiz = false;
    this.uzak = new Map(); // id -> { el, akis, ... }
    this.son = 0; this.bekleyenCal = false;
    this.dokun = () => { if (this.bekleyenCal) this.hepsiniCal(); };
    for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, this.dokun, { capture: true, passive: true });
    this.geri = () => { if (!document.hidden) { this.izBak(); this.hepsiniCal(); } };
    document.addEventListener('visibilitychange', this.geri);
    this.aygit = () => { clearTimeout(this.aygitSayac); this.aygitSayac = setTimeout(() => { this.izBak(); this.hepsiniCal(); }, 600); };
    navigator.mediaDevices?.addEventListener?.('devicechange', this.aygit);
  }
  get acik() { return !!this.iz; }

  // ---------- mikrofon ----------
  oturum(tur) { try { if (navigator.audioSession) navigator.audioSession.type = tur; } catch {} }
  async ac() {
    if (this.iz) return;
    if (!navigator.mediaDevices?.getUserMedia) throw hata('yok', 'Bu tarayıcıda mikrofon kullanılamıyor.');
    const no = ++this.istek;
    this.oturum('play-and-record'); // iPhone: çalarken kayda izin ver
    let akis;
    try {
      akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: { ideal: 1 } } });
    } catch (e) {
      if (no === this.istek) this.oturum('playback');
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') throw hata('izin', 'Mikrofon izni verilmedi.');
      throw hata('yok', 'Mikrofon bulunamadı ya da başka bir uygulama kullanıyor.');
    }
    if (no !== this.istek) { akis.getTracks().forEach((t) => t.stop()); return; } // bu arada kapatıldı
    this.akis = akis; this.iz = akis.getAudioTracks()[0];
    try { this.iz.contentHint = 'speech'; } catch {}
    this.iz.enabled = !this.sessiz;
    this.iz.onended = () => this.koptu();
    this.olay('acildi');
  }
  kapat(neden = 'kapandi') {
    this.istek++;
    if (!this.iz) return;
    this.iz.onended = null;
    this.akis.getTracks().forEach((t) => t.stop());
    this.akis = this.iz = null; this.olcer?.bitir(); this.olcer = null; this.seviye = 0;
    this.oturum('playback');
    this.olay(neden);
  }
  // Kulaklık çıktı, telefon çaldı...: bir kez kendiliğinden yeniden aç
  async koptu() {
    this.kapat('kesildi');
    if (document.hidden) { this.donunce = true; return; }
    try { await this.ac(); } catch {}
  }
  izBak() {
    if (this.iz?.readyState === 'ended') this.koptu();
    else if (this.donunce && !this.iz) { this.donunce = false; this.ac().catch(() => {}); }
  }
  kendiniSustur(b) { this.sessiz = b; if (this.iz) this.iz.enabled = !b; }

  // ---------- uzak sesler ----------
  ekle(id, iz, alici) {
    let u = this.uzak.get(id);
    if (!u) {
      const el = document.createElement('audio');
      el.autoplay = true; el.setAttribute('playsinline', ''); el.style.display = 'none';
      document.body.appendChild(el);
      this.uzak.set(id, u = { el, seviye: 0, sus: false, ses: 1, olcer: null, kazanc: null });
    }
    this.olcerBitir(u);
    u.akis = new MediaStream([iz]); u.alici = alici;
    u.el.srcObject = u.akis;
    this.uygula(u); this.cal(u);
  }
  cikar(id) {
    const u = this.uzak.get(id);
    if (!u) return;
    this.olcerBitir(u); u.el.srcObject = null; u.el.remove(); this.uzak.delete(id);
  }
  olcerBitir(u) { u.olcer?.bitir(); u.olcer = null; try { u.kazanc?.disconnect(); } catch {} u.kazanc = null; }
  cal(u) { u.el.play?.()?.catch((e) => { if (e.name === 'NotAllowedError') this.bekleyenCal = true; }); }
  hepsiniCal() { this.bekleyenCal = false; for (const u of this.uzak.values()) if (u.el.paused) this.cal(u); }
  ayarla(id, sus, ses) { const u = this.uzak.get(id); if (u) { u.sus = sus; u.ses = ses; this.uygula(u); } }
  uygula(u) {
    u.el.volume = u.ses;
    // iPhone <audio> sesini kısamaz; orada ara değerler için WebAudio kazancı kullanılır
    const kisilmaz = Math.abs(u.el.volume - u.ses) > 0.02 && u.ses > 0;
    if (kisilmaz && this.hazirCtx() && !u.olcer) this.olcerKur(u);
    if (kisilmaz && u.olcer) {
      const c = this.ctxAl();
      if (!u.kazanc) { u.kazanc = c.createGain(); u.olcer.kaynak.connect(u.kazanc).connect(c.destination); }
      u.kazanc.gain.value = u.sus ? 0 : u.ses;
    } else if (u.kazanc) { u.kazanc.disconnect(); u.kazanc = null; }
    u.el.muted = u.sus || u.ses === 0 || !!u.kazanc;
  }
  hazirCtx() { const c = this.ctxAl(); return c && c.state === 'running' ? c : null; }
  olcerKur(u) { try { u.olcer = new Olcer(this.ctxAl(), u.akis); } catch { u.olcer = null; } }

  // ---------- göstergeler ----------
  guncelle(simdi) {
    const dt = Math.min(250, simdi - this.son);
    if (dt < 12) return;
    this.son = simdi;
    const c = this.hazirCtx();
    if (this.iz && !this.olcer && c) try { this.olcer = new Olcer(c, this.akis); } catch {}
    this.seviye = yumusat(this.seviye, this.olcer && c && !this.sessiz ? this.olcer.oku() : 0, dt);
    for (const u of this.uzak.values()) {
      let r = 0;
      if (c) { if (!u.olcer && simdi > (u.kurma ?? 0)) { u.kurma = simdi + 1000; this.olcerKur(u); this.uygula(u); } if (u.olcer) r = u.olcer.oku(); }
      else { // ses bağlamı daha açılmadıysa: alıcının bildirdiği seviye, saniyede 10 kez
        if (simdi - (u.bakis ?? 0) > 100) { u.bakis = simdi; try { u.duz = (u.alici?.getSynchronizationSources?.()[0]?.audioLevel ?? 0) * 0.7; } catch { u.duz = 0; } }
        r = u.duz ?? 0;
      }
      u.seviye = yumusat(u.seviye, u.sus ? 0 : r, dt);
    }
  }
}
