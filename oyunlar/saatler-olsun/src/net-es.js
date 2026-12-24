// Tek bir oyuncuyla bağlantı: WebRTC (iki veri kanalı + ses) ve üstünde yol değişse de
// (doğrudan <-> aktarma) kayıpsız, sıralı "güvenilir" akış.

export const GERCEK_ICE = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
];
const simdi = () => performance.now();
let sonNo = 0;
export const artanNo = () => (sonNo = Math.max(sonNo + 1, Date.now())); // sayfa yenilense de büyür

// Konuşma için opus ayarı: tek kanal, düşük bant, susunca veri yok
const opusAyar = (sdp) => {
  const m = /a=rtpmap:(\d+) opus\/48000/i.exec(sdp);
  if (!m) return sdp;
  return sdp.replace(new RegExp(`a=fmtp:${m[1]} [^\\r\\n]*`), (s) => s.replace(/;?(stereo|sprop-stereo|usedtx|maxaveragebitrate)=\d+/g, '') + ';stereo=0;usedtx=1;maxaveragebitrate=28000');
};

export class Es {
  constructor(ag, id, oturum) {
    this.ag = ag; this.id = id; this.oturum = oturum;
    this.kuran = ag.ben.id < id; // teklifi hep aynı taraf yapar, çakışma olmaz
    this.son = simdi(); this.duyuldu = false; this.kopukBas = simdi(); this.yeniden = 0; this.deneme = 0; this.nesil = 0;
    this.pc = null; this.acik = false; this.kuyruk = Promise.resolve();
    this.yollar = new Map(); // sinyal kanalı no -> { son, puan }
    this.ping = 0; this.hizliNo = new Map();
    this.akisSifirla();
  }
  akisSifirla() {
    this.benimNo = artanNo(); // bu akışın kimliği
    this.giden = 0; this.taban = 1; this.bekleyen = []; // onaylanmamış güvenilir mesajlar [n, tip, veri, gönderim zamanı]
    this.karsiNoSifirla(0);
  }
  karsiNoSifirla(no) { this.karsiNo = no; this.gelen = 0; this.sirasiz = new Map(); this.hizliNo.clear(); }

  // ---------- güvenilir akış ----------
  gonder(tip, veri) {
    const m = [++this.giden, tip, veri, 0];
    this.bekleyen.push(m);
    if (this.bekleyen.length > 4000) this.bekleyen.shift();
    if (this.acik) this.kanaldan(m); else this.ag.aktarPlanla();
  }
  kanaldan(m) { m[3] = simdi(); try { this.g.send(JSON.stringify([m[0], m[1], m[2]])); } catch {} }
  hizliYolla(metin) { if (this.h?.readyState === 'open' && this.h.bufferedAmount < 48000) try { this.h.send(metin); } catch {} }
  // Akış başlığı: karşı taraf nereden başlayacağını ve neyi aldığımızı öğrenir
  baslik() { return { o: this.ag.oturum, ln: this.benimNo, b: this.bekleyen.length ? this.bekleyen[0][0] : this.giden + 1, a: this.gelen, an: this.karsiNo }; }
  baslikAl(b) {
    if (!b?.ln || b.ln < this.karsiNo) return false;
    if (b.ln > this.karsiNo) this.karsiNoSifirla(b.ln);
    if (b.b - 1 > this.gelen) { // aradakiler artık yollanmayacak
      for (const n of this.sirasiz.keys()) if (n < b.b) this.sirasiz.delete(n);
      this.gelen = b.b - 1; this.sirala();
    }
    if (b.an === this.benimNo) while (this.bekleyen.length && this.bekleyen[0][0] <= b.a) this.bekleyen.shift();
    return true;
  }
  guvenilirGeldi(n, tip, veri) {
    if (n <= this.gelen || this.sirasiz.has(n)) return;
    if (n > this.gelen + 5000) return;
    this.sirasiz.set(n, [tip, veri]);
    this.sirala();
  }
  sirala() {
    let m;
    while ((m = this.sirasiz.get(this.gelen + 1))) { this.sirasiz.delete(++this.gelen); this.ag.esVeri(this, m[0], m[1]); }
  }
  hizliGeldi(n, tip, veri) {
    if (n <= (this.hizliNo.get(tip) ?? 0)) return; // yolda geç kalmış
    this.hizliNo.set(tip, n);
    this.ag.esVeri(this, tip, veri);
  }

  // ---------- WebRTC ----------
  pcYap(nesil) {
    this.pcKapat();
    this.nesil = nesil; this.denemeBas = simdi(); this.teklifSon = 0; this.cevapVar = false; this.bekAday = [];
    const pc = this.pc = new RTCPeerConnection({ iceServers: this.ag.ice, bundlePolicy: 'max-bundle' });
    const benim = (f) => (...a) => { if (this.pc === pc) f(...a); };
    this.g = pc.createDataChannel('g', { negotiated: true, id: 0 });
    this.h = pc.createDataChannel('h', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    this.g.onopen = benim(() => this.yolBak());
    this.g.onclose = benim(() => this.pcDustu());
    this.g.onmessage = benim((e) => {
      const m = JSON.parse(e.data);
      if (m[0] === -1) return this.ag.veda(this, m[2] === 2);
      if (m[0] === 0) { if (this.baslikAl(m[1])) this.ag.duyuldu(this); } else { this.ag.duyuldu(this); this.guvenilirGeldi(m[0], m[1], m[2]); }
    });
    this.h.onmessage = benim((e) => {
      const m = JSON.parse(e.data);
      this.ag.duyuldu(this);
      if (m[0] === 0) this.ag.esIc(this, m[1]); else this.hizliGeldi(m[0], m[1], m[2]);
    });
    let aday = [], sayac = 0;
    pc.onicecandidate = benim((e) => {
      if (!e.candidate) return;
      aday.push(e.candidate.toJSON());
      sayac ||= setTimeout(benim(() => { sayac = 0; if (pc.localDescription && !this.acik) this.ag.sinyalYolla('rtc', { nesil, aday }, this); aday = []; }), 120);
    });
    pc.ontrack = benim((e) => { this.sesAlici = e.receiver; this.ag.sesGeldi(this, e.track, e.receiver); });
    pc.onconnectionstatechange = benim(() => {
      const d = pc.connectionState;
      this.kopuk = d === 'disconnected' ? simdi() : 0;
      if (d === 'failed') this.pcDustu();
      this.yolBak();
    });
    return pc;
  }
  async mikrofonBagla() {
    const g = this.gonderici;
    if (!g) return;
    try { await g.replaceTrack(this.ag.ses.iz); } catch {}
  }
  teklifEt() {
    this.deneme++;
    let pc;
    try { pc = this.pcYap(Math.max(artanNo(), this.nesil + 1)); } catch { this.yeniden = Infinity; return; } // WebRTC yok: hep aktarma
    this.gonderici = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
    this.mikrofonBagla();
    pc.setLocalDescription().then(() => { if (this.pc === pc) this.tarifYolla(); }).catch(() => {});
  }
  tarifYolla() {
    const t = this.pc?.localDescription;
    if (!t) return;
    this.teklifSon = simdi();
    this.ag.sinyalYolla('rtc', { nesil: this.nesil, tarif: { type: t.type, sdp: t.sdp } }, this);
  }
  sinyalGeldi(v) { this.kuyruk = this.kuyruk.then(() => this.sinyalIsle(v)).catch(() => {}); }
  async sinyalIsle(v) {
    if (v.iste) { // karşı taraf bağlantısını kaybetmiş, yenisini istiyor
      if (this.kuran && v.iste === this.nesil && simdi() - (this.denemeBas ?? 0) > 2500) { this.pcDustu(); this.yeniden = 0; }
      return;
    }
    if (v.tarif?.type === 'offer') {
      if (this.kuran || v.nesil < this.nesil) return;
      if (v.nesil === this.nesil && this.pc) { if (this.pc.localDescription) this.tarifYolla(); return; }
      let pc;
      try { pc = this.pcYap(v.nesil); } catch { return; }
      await pc.setRemoteDescription({ type: 'offer', sdp: opusAyar(v.tarif.sdp) });
      const tr = pc.getTransceivers().find((x) => x.receiver.track.kind === 'audio');
      if (tr) { tr.direction = 'sendrecv'; this.gonderici = tr.sender; this.mikrofonBagla(); }
      await pc.setLocalDescription();
      if (this.pc !== pc) return;
      this.cevapVar = true; this.tarifYolla(); await this.adayEkle(pc);
    } else if (v.nesil !== this.nesil || !this.pc) {
      if (v.aday && !this.kuran && v.nesil > this.nesil) (this.erken ??= []).push(v); // aday tekliften önce geldi
      return;
    } else if (v.tarif?.type === 'answer') {
      const pc = this.pc;
      if (this.cevapVar || pc.signalingState !== 'have-local-offer') return;
      this.cevapVar = true;
      await pc.setRemoteDescription({ type: 'answer', sdp: opusAyar(v.tarif.sdp) });
      await this.adayEkle(pc);
    } else if (v.aday) {
      this.bekAday.push(...v.aday);
      if (this.pc.remoteDescription) await this.adayEkle(this.pc);
    }
  }
  async adayEkle(pc) {
    for (const e of this.erken ?? []) if (e.nesil === this.nesil) this.bekAday.push(...e.aday);
    this.erken = null;
    while (this.bekAday.length && this.pc === pc) try { await pc.addIceCandidate(this.bekAday.shift()); } catch {}
  }
  kanalAcildi() {
    this.deneme = 0;
    try { this.g.send(JSON.stringify([0, this.baslik()])); } catch {}
    this.acik = true;
    for (const m of this.bekleyen) this.kanaldan(m); // aktarmada onaylanmamış olanlar da
    this.ag.esDegisti(this);
  }
  // "bağlı" görünmeyen kanal kullanılmaz; geri gelince arada kalanlar yeniden yollanır
  yolBak() {
    const iyi = this.g?.readyState === 'open' && !['disconnected', 'failed', 'closed'].includes(this.pc?.connectionState);
    if (iyi === this.acik) return;
    if (iyi) this.kanalAcildi();
    else { this.acik = false; this.kopukBas = simdi(); this.kesildi = true; for (const m of this.bekleyen) m[3] = 0; this.ag.aktarPlanla(); this.ag.esDegisti(this); }
  }
  pcDustu() {
    const n = this.nesil;
    this.pcKapat();
    this.yeniden = simdi() + Math.min(20000, [300, 2500, 5000, 9000, 14000][this.deneme] ?? 20000);
    if (!this.kuran) this.ag.sinyalYolla('rtc', { iste: n }, this);
  }
  pcKapat() {
    const pc = this.pc;
    if (!pc) return;
    this.pc = this.g = this.h = this.gonderici = null;
    this.ag.ses.cikar(this.id);
    try { pc.close(); } catch {}
    this.yolBak();
  }
  tik(z) {
    this.yolBak();
    if (this.kopuk && z - this.kopuk > 5000) { this.kopuk = 0; this.pcDustu(); }
    if (this.pc && !this.acik && !this.kopuk && z - this.denemeBas > 14000) this.pcDustu();
    if (this.kuran && !this.koptu) {
      if (!this.pc) { if (z >= this.yeniden) this.teklifEt(); }
      else if (!this.cevapVar && this.teklifSon && z - this.teklifSon > 2000) this.tarifYolla();
    }
    const eski = this.durum;
    this.durum = this.koptu ? 'koptu' : this.acik ? 'dogrudan' : z - this.kopukBas > (this.kesildi ? 3000 : 8000) || this.yeniden === Infinity ? 'aktarma' : 'baglaniyor';
    if (eski !== this.durum) this.ag.esDegisti(this);
  }
  kapat() { this.pcKapat(); }
}
