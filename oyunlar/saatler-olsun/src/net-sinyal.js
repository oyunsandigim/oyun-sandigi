// Buluşma katmanı: herkese açık ücretsiz servisler üzerinden şifreli küçük mesajlar.
// Bütün servisler aynı anda denenir; hangisi çalışırsa o kullanılır, tekrarlar kimlikle elenir.

export const GERCEK_SINYALLER = [
  { tur: 'mqtt', url: 'wss://broker.emqx.io:8084/mqtt' },
  { tur: 'mqtt', url: 'wss://broker.hivemq.com:8884/mqtt' },
  { tur: 'mqtt', url: 'wss://test.mosquitto.org:8081/mqtt' },
  { tur: 'peerjs', url: 'wss://0.peerjs.com/peerjs' },
];

const yaz = new TextEncoder(), oku = new TextDecoder();
const rastgele = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
export const yeniKimlik = () => rastgele(8);

// ---------- oda kodu ----------
// Sesli harf ve birbirine benzeyen karakterler yok (0/O, 1/I/İ/L, 2/Z, 5/S, 8/B, U/V).
const HARFLER = 'BCDFGHJKMNPRSTVYZ34679';
const BENZER = { 2: 'Z', 5: 'S', 8: 'B', U: 'V', 'Ü': 'V', W: 'V', 'Ş': 'S', 'Ç': 'C', 'Ğ': 'G' };

export function kodUret() {
  let k = '';
  while (k.length < 5) {
    const b = crypto.getRandomValues(new Uint8Array(1))[0];
    if (b < 256 - (256 % HARFLER.length)) k += HARFLER[b % HARFLER.length];
  }
  return k;
}
export const kodDuzelt = (m) => Array.from(String(m ?? '').normalize('NFC').toUpperCase().normalize('NFC'), (h) => BENZER[h] ?? h).filter((h) => /[A-Z0-9]/.test(h)).join('');
export const kodGecerli = (k) => k.length === 5 && [...k].every((h) => HARFLER.includes(h));

// ---------- şifre ----------
// Koddan hem AES anahtarı hem konu adı türetilir; servisler ne kodu ne içeriği görür.
export async function sifreKur(kod) {
  const ham = await crypto.subtle.importKey('raw', yaz.encode(kod), 'PBKDF2', false, ['deriveBits']);
  const bit = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: yaz.encode('saatler-olsun/oda/1'), iterations: 150000 }, ham, 512));
  const anahtar = await crypto.subtle.importKey('raw', bit.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const konu = Array.from(bit.slice(32, 48), (b) => b.toString(16).padStart(2, '0')).join('');
  const ek = yaz.encode(konu);
  return {
    konu,
    async kapat(nesne) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const s = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: ek }, anahtar, yaz.encode(JSON.stringify(nesne))));
      const son = new Uint8Array(12 + s.length); son.set(iv); son.set(s, 12);
      return son;
    },
    async ac(b) {
      const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: ek }, anahtar, b.subarray(12));
      return JSON.parse(oku.decode(d));
    },
  };
}

const b64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s); };
const b64ac = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const OLU = 28000; // kendi yankımız bile bu kadar gelmediyse bağlantı ölmüştür

// ---------- ortak: açılan, kopunca yeniden bağlanan kanal ----------
class Kanal {
  constructor(url, konu, olay) {
    this.url = url; this.konu = konu; this.olay = olay;
    this.hazir = false; this.bitti = false; this.bekle = 1000; this.sonVeri = 0; this.ws = null;
    queueMicrotask(() => this.ac()); // alt sınıfın alanları kurulsun
  }
  ac() {
    if (this.bitti) return;
    let ws;
    try { ws = new WebSocket(this.adres(), this.protokol); } catch { return this.yeniden(); }
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    const sure = setTimeout(() => this.dustu(ws), 9000); // hiç cevap vermeyen servis
    this.acildi = () => {
      if (this.ws !== ws || this.hazir) return;
      clearTimeout(sure); this.hazir = true; this.bekle = 1000; this.sonVeri = performance.now();
      this.olay.acildi(this);
    };
    ws.onopen = () => { if (this.ws === ws) this.basla(ws); };
    ws.onmessage = (e) => { if (this.ws !== ws) return; this.sonVeri = performance.now(); try { this.geldi(e.data); } catch { this.dustu(ws); } };
    ws.onerror = () => {};
    ws.onclose = () => { clearTimeout(sure); this.dustu(ws); };
  }
  dustu(ws) {
    if (this.ws !== ws) return;
    this.ws = null; clearInterval(this.nabiz);
    const vardi = this.hazir; this.hazir = false;
    try { ws.close(); } catch {}
    if (vardi) this.olay.kapandi(this);
    this.yeniden();
  }
  yeniden() {
    if (this.bitti) return;
    clearTimeout(this.sayac);
    this.sayac = setTimeout(() => this.ac(), this.bekle * (0.8 + Math.random() * 0.4));
    this.bekle = Math.min(this.bekle * 2, 20000);
  }
  // İnternet geri gelince beklemeden dene
  durt() { if (!this.bitti && !this.ws) { this.bekle = 1000; clearTimeout(this.sayac); this.ac(); } }
  yolla(v) { if (this.ws?.readyState === 1) this.ws.send(v); }
  canli(ms) { return this.hazir && performance.now() - this.sonVeri < ms; }
  kapat() {
    this.bitti = true; this.hazir = false; clearInterval(this.nabiz); clearTimeout(this.sayac);
    const ws = this.ws; this.ws = null;
    try { this.veda?.(ws); ws?.close(); } catch {}
  }
}

// ---------- MQTT 3.1.1 (yalnız QoS 0) ----------
const mqttYazi = (s) => { const b = yaz.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function mqttPaket(tur, govde, ek) {
  const boy = govde.length + (ek ? ek.length : 0), bas = [tur];
  let n = boy;
  do { const b = n & 127; n >>= 7; bas.push(n ? b | 128 : b); } while (n);
  const p = new Uint8Array(bas.length + boy);
  p.set(bas); p.set(govde, bas.length); if (ek) p.set(ek, bas.length + govde.length);
  return p;
}
class Mqtt extends Kanal {
  get protokol() { return 'mqtt'; }
  adres() { return this.url; }
  basla() {
    this.tampon = new Uint8Array(0);
    this.yolla(mqttPaket(0x10, [...mqttYazi('MQTT'), 4, 2, 0, 40, ...mqttYazi('s' + rastgele(9))]));
    clearInterval(this.nabiz);
    this.nabiz = setInterval(() => {
      if (performance.now() - this.sonVeri > OLU) return this.dustu(this.ws);
      this.yolla(mqttPaket(0xc0, []));
    }, 18000);
  }
  geldi(veri) {
    let t = new Uint8Array(veri);
    if (this.tampon.length) { const y = new Uint8Array(this.tampon.length + t.length); y.set(this.tampon); y.set(t, this.tampon.length); t = y; }
    for (;;) {
      if (t.length < 2) break;
      let boy = 0, i = 1, k = 0, tam = false;
      while (i < t.length && i < 5) { const b = t[i++]; boy |= (b & 127) << k; k += 7; if (!(b & 128)) { tam = true; break; } }
      if (!tam) { if (i >= 5) throw 0; break; }
      if (t.length < i + boy) break;
      this.paket(t[0], t.subarray(i, i + boy));
      t = t.subarray(i + boy);
    }
    this.tampon = t.slice();
  }
  paket(bas, g) {
    const tur = bas >> 4;
    if (tur === 2) { if (g[1] !== 0) throw 0; this.yolla(mqttPaket(0x82, [0, 1, ...mqttYazi('so/' + this.konu), 0])); }
    else if (tur === 9) { if (g[2] === 0x80) throw 0; this.acildi(); }
    else if (tur === 3) this.olay.veri(this, g.slice(2 + (g[0] << 8 | g[1]) + ((bas & 6) ? 2 : 0)));
  }
  yay(b) { this.yolla(mqttPaket(0x30, mqttYazi('so/' + this.konu), b)); }
  veda(ws) { if (ws?.readyState === 1) ws.send(mqttPaket(0xe0, [])); }
}

// ---------- PeerJS bulutu ----------
// Bulut yalnız tanıştırmak içindir ve yalnız olağan WebRTC teklif/cevap mesajlarını taşır.
// Odadan biri "santral" kimliğini tutar; ötekiler ona gerçek bir veri kanalıyla bağlanır.
// Şifreli oda mesajları bu kanallardan geçer, santral herkese dağıtır. Santral giderse yerine başkası geçer.
class PeerJs {
  constructor(url, konu, olay, { kurucu, benId, ice }) {
    Object.assign(this, { url, konu, olay, benId, ice });
    this.etkin = kurucu; // odadaysak santral olabiliriz
    this.baglar = new Map(); this.ust = null; this.merkezAcik = false; this.ulasti = false; this.cevapVar = false;
    this.bitti = false; this.bekle = 1000; this.sonVeri = 0;
    // Sayfa yenilenince santral kimliği aynı jetonla geri alınır; yoksa bir süre dolu görünür
    let y; try { y = JSON.parse(sessionStorage.getItem('so-santral')); } catch {}
    this.donus = !!y && y.konu === konu && y.benId === benId;
    this.jeton = this.donus ? y.jeton : rastgele(8);
    this.nabiz = setInterval(() => this.vurus(), 4500);
    queueMicrotask(() => this.wsAc(kurucu || this.donus));
  }
  get hazir() { return this.merkezAcik || !!this.ust?.acik; }
  canli(ms) { return this.merkezAcik || (!!this.ust?.acik && performance.now() - this.sonVeri < ms); }
  sonra(ms, f) { clearTimeout(this.sayac); if (!this.bitti) this.sayac = setTimeout(f, ms); }

  // ---- sunucu ----
  wsAc(merkez) {
    clearTimeout(this.sayac);
    if (this.bitti) return;
    this.wsKapat();
    this.merkez = merkez;
    const a = new URL(this.url), id = merkez ? `so-${this.konu}` : 'so-' + rastgele(16);
    for (const [k, v] of [['key', 'peerjs'], ['id', id], ['token', merkez ? this.jeton : rastgele(8)], ['version', '1.5.4']]) if (!a.searchParams.has(k)) a.searchParams.set(k, v);
    let ws;
    try { ws = this.ws = new WebSocket(a.href); } catch { return this.wsDustu(); }
    const benim = (f) => (e) => { if (this.ws === ws) f(e); };
    const sure = setTimeout(benim(() => this.wsDustu()), 9000);
    let acik = false;
    const acildi = () => { if (!acik) { acik = true; clearTimeout(sure); this.wsAcildi(); } };
    // Aynı jetonla dönüşte sunucu OPEN yollamaz; itiraz gelmezse açılmış say
    ws.onopen = benim(() => setTimeout(benim(() => { if (ws.readyState === 1) acildi(); }), merkez && this.donus ? 1000 : 3000));
    ws.onmessage = benim((e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'OPEN') acildi();
      else if (m.type === 'ID-TAKEN') { clearTimeout(sure); this.donus = false; this.jeton = rastgele(8); this.wsAc(false); } // santral başkasında: ona bağlan
      else if (m.type === 'ERROR') this.wsDustu();
      else this.tanisma(m).catch(() => {});
    });
    ws.onclose = benim(() => { clearTimeout(sure); this.wsDustu(); });
  }
  wsKapat() { const ws = this.ws; this.ws = null; this.merkezAcik = false; try { ws?.close(); } catch {} }
  wsDustu() {
    const merkez = this.merkez;
    this.wsKapat();
    if (this.ust?.acik) return;
    this.sonra(this.bekle * (0.8 + Math.random() * 0.4), () => this.wsAc(merkez));
    this.bekle = Math.min(this.bekle * 2, 20000);
  }
  wsAcildi() {
    this.bekle = 1000; this.ulasti = true;
    if (!this.merkez) return this.teklif();
    this.merkezAcik = this.donus = true;
    try { sessionStorage.setItem('so-santral', JSON.stringify({ konu: this.konu, benId: this.benId, jeton: this.jeton })); } catch {}
    this.olay.acildi(this);
  }
  yaz(type, dst, payload) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ type, payload, dst })); }

  // ---- tanışma: olağan PeerJS veri bağlantısı ----
  bagYap(kim, no) {
    const pc = new RTCPeerConnection({ iceServers: this.ice }), b = { kim, no, pc, dc: null, acik: false, aday: [] };
    this.baglar.set(no, b);
    pc.onicecandidate = (e) => { if (e.candidate) this.yaz('CANDIDATE', kim, { candidate: e.candidate.toJSON(), type: 'data', connectionId: no }); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') this.bagBitti(b); };
    b.sure = setTimeout(() => this.bagBitti(b), 12000);
    return b;
  }
  kanalBagla(b, dc) {
    b.dc = dc; dc.binaryType = 'arraybuffer';
    dc.onopen = () => {
      if (this.baglar.get(b.no) !== b) return;
      b.acik = true; clearTimeout(b.sure); this.sonVeri = b.son = performance.now();
      if (b === this.ust) { this.wsKapat(); this.olay.acildi(this); } // sunucuyla işimiz bitti
    };
    dc.onclose = () => this.bagBitti(b);
    dc.onmessage = (e) => {
      this.sonVeri = b.son = performance.now();
      if (e.data === 'p') return dc.send('q');
      if (e.data === 'v') return this.bagBitti(b); // karşı sayfa kapanıyor
      if (typeof e.data === 'string') return;
      if (b !== this.ust) this.dagit(e.data, b);
      this.olay.veri(this, new Uint8Array(e.data));
    };
    if (dc.readyState === 'open') dc.onopen();
  }
  async teklif() {
    if (this.ust) this.bagSil(this.ust);
    const no = 'dc_' + rastgele(6);
    let b;
    try { b = this.ust = this.bagYap(`so-${this.konu}`, no); } catch { return; } // WebRTC yok
    this.kanalBagla(b, b.pc.createDataChannel(no, { ordered: true }));
    await b.pc.setLocalDescription(await b.pc.createOffer());
    const { type, sdp } = b.pc.localDescription;
    this.yaz('OFFER', b.kim, { sdp: { type, sdp }, type: 'data', connectionId: no, label: no, reliable: true, serialization: 'binary' });
  }
  async tanisma(m) {
    const y = m.payload;
    if (m.type === 'EXPIRE') { if (this.ust && !this.ust.acik && m.src === this.ust.kim && !this.ust.cevap) this.bagBitti(this.ust); return; }
    if (m.type === 'OFFER' && this.merkez && y?.sdp) {
      if (this.baglar.size >= 8 || this.baglar.has(y.connectionId)) return;
      const b = this.bagYap(m.src, y.connectionId);
      b.pc.ondatachannel = (e) => this.kanalBagla(b, e.channel);
      await b.pc.setRemoteDescription(y.sdp); b.cevap = true;
      await b.pc.setLocalDescription(await b.pc.createAnswer());
      const { type, sdp } = b.pc.localDescription;
      this.yaz('ANSWER', m.src, { sdp: { type, sdp }, type: 'data', connectionId: b.no });
      return this.adaylar(b);
    }
    const b = this.baglar.get(y?.connectionId);
    if (!b || b.kim !== m.src) return;
    if (m.type === 'ANSWER' && b === this.ust && !b.cevap) { b.cevap = this.cevapVar = true; await b.pc.setRemoteDescription(y.sdp); await this.adaylar(b); }
    else if (m.type === 'CANDIDATE') { b.aday.push(y.candidate); if (b.pc.remoteDescription) await this.adaylar(b); }
  }
  async adaylar(b) { while (b.aday.length) try { await b.pc.addIceCandidate(b.aday.shift()); } catch {} }
  bagSil(b) { clearTimeout(b.sure); this.baglar.delete(b.no); if (this.ust === b) this.ust = null; b.acik = false; try { b.pc.close(); } catch {} }
  bagBitti(b) {
    if (this.baglar.get(b.no) !== b) return;
    const ust = b === this.ust;
    this.bagSil(b);
    // Santral yok oldu: odadakilerden biri yerine geçer, daha girmemiş olan yeniden dener
    if (ust) this.sonra(300 + Math.random() * 1200, () => this.wsAc(this.etkin));
  }
  vurus() {
    const z = performance.now();
    if (this.ws) this.yazHam('{"type":"HEARTBEAT"}');
    for (const b of [...this.baglar.values()]) if (b.acik) {
      if (z - b.son > OLU) this.bagBitti(b);
      else if (b === this.ust) try { b.dc.send('p'); } catch {}
    }
  }
  yazHam(v) { if (this.ws?.readyState === 1) this.ws.send(v); }
  dagit(v, haric) { for (const b of this.baglar.values()) if (b.acik && b !== haric) try { b.dc.send(v); } catch {} }
  yay(b) { this.dagit(b, null); }
  veda() { this.dagit('v', null); }
  durt() { if (!this.bitti && !this.ws && !this.ust) { this.bekle = 1000; this.wsAc(this.merkez); } }
  kapat() { this.bitti = true; clearInterval(this.nabiz); clearTimeout(this.sayac); this.wsKapat(); for (const b of [...this.baglar.values()]) this.bagSil(b); }
}

// ---------- hepsi bir arada ----------
// olay: { acildi(), geldi(zarf, kanalNo, ilkMi) }
export class Sinyal {
  constructor(sifre, liste, { kurucu, benId, ice }, olay) {
    this.sifre = sifre; this.olay = olay; this.benId = benId;
    this.sayac = 0; this.on = rastgele(4); this.gorulen = new Set(); this.kapandi = false;
    const k = {
      acildi: () => { if (!this.kapandi) olay.acildi(); },
      kapandi: () => {},
      veri: (kanal, b) => this.coz(kanal, b),
    };
    this.kanallar = liste.map((s) => {
      const a = typeof s === 'string' ? { tur: /peerjs/.test(s) ? 'peerjs' : 'mqtt', url: s } : s;
      return a.tur === 'peerjs' ? new PeerJs(a.url, sifre.konu, k, { kurucu, benId, ice }) : new Mqtt(a.url, sifre.konu, k);
    });
    this.durt = () => this.kanallar.forEach((x) => x.durt());
    addEventListener('online', this.durt);
  }
  get acik() { return this.kanallar.some((k) => k.hazir); }
  // Bir servise ulaşıldı mı (PeerJS'te oda bulunmadan da olabilir); karşıdan tanışma cevabı geldi mi
  get ulasildi() { return this.kanallar.some((k) => k.hazir || k.ulasti); }
  get cevapVar() { return this.kanallar.some((k) => k.cevapVar); }
  odadayiz() { this.kanallar.forEach((k) => { k.etkin = true; }); }
  // Son birkaç saniyede gerçekten veri aktı mı (MQTT kendi mesajımızı da geri yollar)
  canli(ms) { return navigator.onLine !== false && this.kanallar.some((k) => k.canli(ms)); }
  hazirMi(no) { return this.kanallar[no]?.hazir; }
  // hedef: null (herkes) | id | [id...]; no: tek kanaldan yolla
  async yolla(t, v, { hedef = null, no = -1 } = {}) { this.hamYolla(await this.zarfla(t, v, hedef), no); }
  zarfla(t, v, hedef = null) { return this.sifre.kapat({ i: this.on + (this.sayac++).toString(36), k: this.benId, h: hedef, t, v }); }
  hamYolla(b, no = -1) {
    for (let n = 0; n < this.kanallar.length; n++) {
      const kn = this.kanallar[n];
      if (kn.hazir && (no < 0 || no === n)) try { kn.yay(b); } catch {}
    }
  }
  async coz(kanal, b) {
    let z;
    try { z = await this.sifre.ac(b); } catch { return; }
    if (this.kapandi || !z || z.k === this.benId) return;
    if (z.h && z.h !== this.benId && !(Array.isArray(z.h) && z.h.includes(this.benId))) return;
    const ilk = !this.gorulen.has(z.i);
    if (ilk) { this.gorulen.add(z.i); if (this.gorulen.size > 800) this.gorulen.delete(this.gorulen.values().next().value); }
    this.olay.geldi(z, this.kanallar.indexOf(kanal), ilk);
  }
  // Sayfa kapanırken: hazır veda mesajı
  sayfaVeda(b) { if (b) this.hamYolla(b); for (const k of this.kanallar) if (k.baglar) k.veda(); }
  kapat() { this.kapandi = true; removeEventListener('online', this.durt); this.kanallar.forEach((k) => k.kapat()); }
}
