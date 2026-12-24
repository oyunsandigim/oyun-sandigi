// Ses motoru: müzik (üç zamanlı düzenleme), efekt şeridi, konuşmalar.
// Tüm yöntemler yüklemeden önce de güvenle çağrılabilir; hazır değilse sessizce geçer.
const KOK = new URL('../assets/ses/', import.meta.url);

// Efekt şeridi tablosu: ad -> [[başlangıç sn, süre sn, döngü mü?], ...çeşitler]
// <serit>
const SERIT = {
  adim_ahsap: [[0.5,0.13],[0.68,0.13],[0.86,0.13],[1.04,0.13]],
  adim_seramik: [[1.22,0.12],[1.39,0.12],[1.56,0.12],[1.73,0.12]],
  adim_metal: [[1.9,0.24],[2.19,0.24],[2.48,0.24],[2.77,0.24]],
  zipla: [[3.06,0.26]],
  konma: [[3.37,0.2]],
  dusme: [[3.62,1.2203]],
  sicrama: [[4.89333,0.8898]],
  kopuk: [[5.83333,0.28],[6.16333,0.28],[6.49333,0.28]],
  dogus: [[6.82333,0.7567]],
  tikla: [[7.63,0.07]],
  uzerinde: [[7.75,0.045]],
  plaka_bas: [[7.84667,0.3115]],
  plaka_birak: [[8.21,0.3305]],
  vana: [[8.59333,1.1314]],
  cevir: [[9.77667,0.253]],
  tus1: [[10.08,0.764]],
  tus2: [[10.89667,0.764]],
  tus3: [[11.71333,0.764]],
  tus4: [[12.53,0.764]],
  tus5: [[13.34667,0.764]],
  tus6: [[14.16333,0.764]],
  kasa_ac: [[14.98,1.7505]],
  yanlis: [[16.78333,1.9869]],
  dogru: [[18.82333,1.0968]],
  bulmaca_cozuldu: [[19.97333,2.7134]],
  buyu: [[22.74,2.2538]],
  iksir: [[25.04667,1.7042]],
  tup: [[26.80333,0.9593]],
  lazer: [[27.89333,2.0,1]],
  itme: [[30.10333,2.4,1]],
  kayik_su: [[32.71333,4.0,1]],
  tik_tak: [[36.92333,2.0,1]],
  fon: [[39.13333,2.0,1]],
  ayna_don: [[41.26333,0.875]],
  silme: [[42.19,0.4724],[42.71333,0.4513]],
  carpma: [[43.21667,0.9124]],
  ordek: [[44.18,0.41],[44.64,0.27]],
  can: [[44.96,1.9019]],
  guguk: [[46.91333,1.256]],
  yumurta_dus: [[48.22,1.0]],
  patlama: [[49.27,1.3136]],
  makas: [[50.63667,0.36],[51.04667,0.38]],
  dans_vur: [[51.47667,0.9498]],
  kahkaha: [[52.47667,0.9177],[53.44667,0.9745]],
  era_gecis: [[54.47333,1.3802]],
  sersem: [[55.90667,1.7224]],
  konfeti: [[57.68,0.9399]],
  geri_sayim: [[58.67,0.22]],
  geri_sayim_basla: [[58.94,0.7206]],
  mikrofon_ac: [[59.71333,0.24]],
  mikrofon_kapat: [[60.00333,0.24]],
  katildi: [[60.29333,0.7417]],
  ayrildi: [[61.08667,0.5564]],
  alkis: [[61.69333,2.6915]],
  batis: [[64.43667,1.7261]],
  duduk: [[66.21333,1.69]],
  pirt: [[67.95333,0.4837],[68.49,0.4974],[69.04,0.4969]],
  su_sicrama: [[69.59,1.7087]],
  tipa: [[71.35,1.8027]],
  topla: [[73.20333,0.565]],
  ucus: [[73.82,1.7137]],
  kapi: [[75.58667,1.64]],
  guguk_kahkaha: [[77.27667,2.914]],
};
// </serit>

// Konuşmalar tek dosyada art arda duran mp3 parçalarıdır; bayt: [başlangıç, uzunluk]
// <konusma>
export const KONUSMALAR = {
  usta_giris1: { kim: 'Zamani Usta', metin: 'Hoş geldiniz evlatlar! Dükkân küçük, dert büyük, çay taze.', sure: 5.93, bayt: [0, 47855] },
  usta_giris2: { kim: 'Zamani Usta', metin: 'Bizim guguk küstü, zamanı üçe böldü: dün, bugün, bir de yarın!', sure: 5.49, bayt: [47855, 44511] },
  usta_giris3: { kim: 'Zamani Usta', metin: 'Arkadaşın senin görmediğini görür. Susmayın, konuşun! Burası berber!', sure: 5.12, bayt: [92366, 41585] },
  usta_bolum1: { kim: 'Zamani Usta', metin: 'Burası tezgâhım. Kırk yıldır toplarım, kırk yıldır dağınık.', sure: 4.32, bayt: [133951, 35107] },
  usta_bolum2: { kim: 'Zamani Usta', metin: 'Lavaboya geldik. Köpük kaygandır; düşene gülmek serbest!', sure: 4.55, bayt: [169058, 36988] },
  usta_kayik: { kim: 'Zamani Usta', metin: 'Atlayın sabun kayığına! Dümeni yok, göbekle yönlenir!', sure: 4.67, bayt: [206046, 37824] },
  usta_bolum3: { kim: 'Zamani Usta', metin: 'İşte duvar saati! Sessiz çıkın, kuşun tepesi atık.', sure: 4.16, bayt: [243870, 33853] },
  usta_cozuldu1: { kim: 'Zamani Usta', metin: 'Maşallah! Bu zekâyı tıraş etmeye kıyamam!', sure: 3.47, bayt: [277723, 28211] },
  usta_cozuldu2: { kim: 'Zamani Usta', metin: 'Aferin! Çıraklıktan kalfalığa terfi ettiniz. Maaş aynı!', sure: 4.04, bayt: [305934, 32808] },
  usta_cozuldu3: { kim: 'Zamani Usta', metin: 'Vay vay vay! Ben bunu otuz yıldır çözememiştim!', sure: 4.43, bayt: [338742, 35943] },
  usta_ipucu: { kim: 'Zamani Usta', metin: 'Takıldın mı evladım? Arkadaşına sor, o öbür zamandan bakıyor.', sure: 4.39, bayt: [374685, 35525] },
  usta_son: { kim: 'Zamani Usta', metin: 'Ne tıraş oldu be! Hepinize... Saatler olsun!', sure: 3.69, bayt: [410210, 30092] },
  guguk_giris: { kim: 'Guguk Efendi', metin: 'Kimse bana bakmıyor! Herkes telefona bakıyor! Alın size zaman: Kırdım!', sure: 5.14, bayt: [440302, 41585] },
  guguk_yanlis1: { kim: 'Guguk Efendi', metin: 'Yanlış! Bu şifreyi yumurtadan yeni çıkan bile bilir.', sure: 3.47, bayt: [481887, 28211] },
  guguk_yanlis2: { kim: 'Guguk Efendi', metin: 'Olmadı! Bir daha dene. Zamanı ben kırdım, bol bol var!', sure: 3.87, bayt: [510098, 31554] },
  guguk_yanlis3: { kim: 'Guguk Efendi', metin: 'Yine yanlış! Telefonuna sorsana, çok seversin!', sure: 3.58, bayt: [541652, 29256] },
  guguk_dustu1: { kim: 'Guguk Efendi', metin: 'Düştü! Hem de ne düşüş! Dokuz verdim, bir puan da benden!', sure: 4.81, bayt: [570908, 38869] },
  guguk_dustu2: { kim: 'Guguk Efendi', metin: 'Ben uçarım, sen düşersin. Yetenek meselesi!', sure: 3.29, bayt: [609777, 26957] },
  guguk_dustu3: { kim: 'Guguk Efendi', metin: 'Yere selam söyle! Artık akraba oldunuz!', sure: 2.77, bayt: [636734, 22777] },
  guguk_kayik1: { kim: 'Guguk Efendi', metin: 'Çarptı! O ehliyeti çekilişten mi kazandın, kaptan?', sure: 3.21, bayt: [659511, 26121] },
  guguk_kayik2: { kim: 'Guguk Efendi', metin: 'Sabunla bile kayamıyorsunuz. Pes doğrusu!', sure: 2.91, bayt: [685632, 23822] },
  guguk_patron: { kim: 'Guguk Efendi', metin: 'Hoş geldiniz! Randevunuz yok... O hâlde sizi yumurtaya tutacağım!', sure: 4.52, bayt: [709454, 36570] },
  guguk_faz2: { kim: 'Guguk Efendi', metin: 'Bıyığım bozuldu! Bunun hesabını saat başı soracağım!', sure: 3.22, bayt: [746024, 26330] },
  guguk_faz3: { kim: 'Guguk Efendi', metin: 'Yeter artık! Yayım da attı, tepem de attı!', sure: 2.91, bayt: [772354, 23822] },
  guguk_sersem1: { kim: 'Guguk Efendi', metin: 'Başım dönüyor... Saat kaç? Aa... saat bendim, değil mi?', sure: 4.47, bayt: [796176, 36361] },
  guguk_sersem2: { kim: 'Guguk Efendi', metin: 'Kaç tane kuş var burada? Hepsi de çok yakışıklı...', sure: 4.09, bayt: [832537, 33226] },
  guguk_tiras: { kim: 'Guguk Efendi', metin: 'Dur! Bıyığıma dokunma! O bıyık antika, dedemden kaldı!', sure: 3.57, bayt: [865763, 29047] },
  guguk_son: { kim: 'Guguk Efendi', metin: 'Şey... Aslında yakışmış. Arada bir bana da bakın, olur mu?', sure: 4.34, bayt: [894810, 35316] },
  guguk_yumurta: { kim: 'Guguk Efendi', metin: 'Omlet sever misiniz? Ben de sevmem! Alın bakalım!', sure: 3.13, bayt: [930126, 25494] },
  guguk_carpti: { kim: 'Guguk Efendi', metin: 'Çarptı! O ehliyeti çekilişten mi kazandın, kaptan?', sure: 3.21, bayt: [659511, 26121] },
};
// </konusma>

// Müzik: L = döngü boyu (sn). Döngülü dosyaların başında ve sonunda PAY kadar sarmal fazlalık var,
// bu yüzden mp3 kodlayıcısının başa eklediği boşluk dikişi bozmaz.
const PAY = 0.25;
const MUZIK = {
  ana: { dosya: ['muzik-ana0', 'muzik-ana1', 'muzik-ana2'], L: 19862 / 300 },
  menu: { dosya: ['muzik-menu'], L: 18783 / 300 },
  kayik: { dosya: ['muzik-kayik'], L: 13395 / 300 },
  patron: { dosya: ['muzik-patron'], L: 15568 / 300 },
  son: { dosya: ['muzik-son'], L: 0, sonra: 'menu' },
};
const MUZIK_TABAN = 0.78;
const KANAL = 16, ES_ZAMANLI = 14, SOGUMA = 0.045;
const HAFIF = /^(adim_|uzerinde|kopuk|konma|tikla)/;      // kalabalıkta ilk vazgeçilenler
const YAKIN = 5, MENZIL = 60;                             // birim: oyun birimi

const dokunmatik = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const azBellek = dokunmatik && (navigator.deviceMemory || 4) <= 4;
const TUTULAN = azBellek ? 2 : 4;                         // bellekte açık duran müzik sayısı

let ctx = null, anaKis, muzikYol, efektYol, konusmaYol, konusmaOlcer, olcerVeri;
let basladi = false, gizli = false, sohbet = false, kisik = false;
let serit = null, kayma = 0, konusmaBayt = null;
const duzey = { muzik: 0.7, efekt: 0.9, konusma: 1 };
const kanallar = [], donguler = new Set(), sonCalma = new Map();
const kulak = { x: 0, y: 0, z: 0, sag: 1, on: 0, zaman: 0 };

// ---------- kurulum ----------
function kur() {
  if (ctx) return ctx;
  const Sinif = window.AudioContext || window.webkitAudioContext;
  if (!Sinif) return null;
  try { ctx = new Sinif({ latencyHint: dokunmatik ? 'balanced' : 'interactive' }); } catch { ctx = new Sinif(); }
  const sinir = ctx.createDynamicsCompressor();
  sinir.threshold.value = -9; sinir.knee.value = 6; sinir.ratio.value = 10; sinir.attack.value = 0.003; sinir.release.value = 0.16;
  anaKis = ctx.createGain(); anaKis.gain.value = 0.84;    // sıkıştırıcının kendi kazancını dengeler
  sinir.connect(anaKis); anaKis.connect(ctx.destination);
  const yol = () => { const g = ctx.createGain(); g.connect(sinir); return g; };
  muzikYol = yol(); efektYol = yol(); konusmaYol = yol();
  konusmaOlcer = ctx.createAnalyser(); konusmaOlcer.fftSize = 256; olcerVeri = new Uint8Array(256);
  konusmaYol.connect(konusmaOlcer);
  for (let i = 0; i < KANAL; i++) {
    const g = ctx.createGain(), p = panYap();
    g.connect(p || efektYol); if (p) p.connect(efektYol);
    kanallar.push({ g, p, kaynak: null, bitis: 0, basla: 0, ad: '', guc: 0 });
  }
  dengele(0);
  ctx.addEventListener?.('statechange', () => { if (ctx.state === 'interrupted' && !gizli) uyandir(); });
  document.addEventListener('visibilitychange', gorunurluk);
  window.addEventListener('pageshow', gorunurluk);
  // telefon araması, Siri, mikrofon açılması gibi kesintilerden sonra ilk dokunuşta geri gel
  for (const o of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(o, uyandir, { passive: true, capture: true });
  return ctx;
}
function panYap() { return ctx.createStereoPanner ? ctx.createStereoPanner() : null; }
function uyandir() {
  if (!ctx || !basladi || ctx.state === 'running' || ctx.state === 'closed' || (gizli && !sohbet)) return;
  ctx.resume().catch(() => {});
}
function gorunurluk() {
  gizli = document.hidden;
  if (!ctx || !basladi) return;
  dengele(0.05);
  // sohbet sürerken bağlamı durdurma: konuşma ölçerleri onu kullanıyor
  if (gizli && !sohbet) ctx.suspend().catch(() => {}); else uyandir();
}
function rampa(p, v, sure) {
  if (!Number.isFinite(v)) return;
  const t = ctx.currentTime;
  if (!sure) { p.cancelScheduledValues(t); p.setValueAtTime(v, t); } else p.setTargetAtTime(v, t, sure / 3);
}
function dengele(sure = 0.25) {
  if (!ctx) return;
  const sus = gizli ? 0 : 1, soz = konusan ? 1 : 0;
  rampa(muzikYol.gain, sus * MUZIK_TABAN * duzey.muzik ** 1.6 * (soz ? 0.42 : 1) * (kisik ? 0.45 : 1), sure);
  rampa(efektYol.gain, sus * duzey.efekt ** 1.6 * (soz ? 0.7 : 1) * (kisik ? 0.65 : 1), sure);
  rampa(konusmaYol.gain, sus * 1.1 * duzey.konusma ** 1.6, sure);
}

// ---------- dosyalar ----------
const baytlar = new Map();                                // ad -> Promise<ArrayBuffer>
function indir(ad) {
  let s = baytlar.get(ad);
  if (!s) {
    s = fetch(new URL(ad + '.mp3', KOK)).then((r) => { if (!r.ok) throw new Error(ad); return r.arrayBuffer(); });
    s.catch(() => baytlar.delete(ad));
    baytlar.set(ad, s);
  }
  return s;
}
function coz(veri) {                                      // eski Safari geri çağırmalı biçimi ister
  return new Promise((tamam, hata) => { const s = ctx.decodeAudioData(veri, tamam, hata); s?.catch?.(hata); });
}
// Şeridin 0.1. saniyesindeki tıkı arayıp bu tarayıcının mp3 gecikmesini ölç (tık merkezi: 0.10067 sn)
function kaymaOlc(b) {
  const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 0.4 | 0);
  let en = 0, yer = -1;
  for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > en) { en = v; yer = i; } }
  const k = yer / b.sampleRate - 0.10067;
  return en > 0.2 && Math.abs(k) < 0.15 && Math.abs(k) > 0.0008 ? k : 0;
}

let yukleniyor = null;
function yukle(ilerleme) {
  if (yukleniyor) return yukleniyor.then(() => ilerleme?.(1));
  const bildir = (v) => { try { ilerleme?.(v); } catch { /* çizim hatası sesi durdurmasın */ } };
  yukleniyor = (async () => {
    if (!kur()) { bildir(1); return; }
    let biten = 0;
    const adim = () => bildir(++biten / 4);
    await Promise.all([
      indir('efekt').then((v) => coz(v.slice(0))).then((b) => { kayma = kaymaOlc(b); serit = b; baytlar.delete('efekt'); }).catch(uyar).then(adim),
      indir('konusma').then((v) => { konusmaBayt = v; baytlar.delete('konusma'); }).catch(uyar).then(adim),
      parcaAl('muzik-menu').catch(uyar).then(adim),
      indir('muzik-ana1').catch(uyar).then(adim),
    ]);
    for (const d of donguler) d._basla();
    muzigiYakala();
    // kalanlar arkadan, sırayla
    (async () => {
      for (const m of ['ana', 'kayik', 'patron', 'son']) for (const f of MUZIK[m].dosya) await indir(f).catch(() => {});
    })();
  })();
  return yukleniyor;
}
function uyar(e) { console.warn('ses yüklenemedi:', e?.message || e); }

async function baslat() {
  if (!kur()) return;
  basladi = true;
  try {
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start();
    if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 600))]);
  } catch { /* bir sonraki dokunuşta yeniden denenir */ }
  if (serit) muzigiYakala();
}

// ---------- konum ----------
let kGuc = 1, kPan = 0;                                   // konumHesapla sonucu (çöp üretmemek için)
function konumHesapla(x, y, z) {
  const dx = x - kulak.x, dy = y - kulak.y, dz = z - kulak.z, u = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (u >= MENZIL) { kGuc = 0; kPan = 0; return; }
  kGuc = (u <= YAKIN ? 1 : YAKIN / (YAKIN + (u - YAKIN) * 0.85)) * Math.min(1, (MENZIL - u) / 15);
  kPan = u < 0.01 ? 0 : (dx * kulak.sag + dz * kulak.on) / u * 0.75 * Math.min(1, u / 4);
}
function dinleyici(pos, donus = 0) {
  if (!pos) return;
  kulak.x = pos.x; kulak.y = pos.y; kulak.z = pos.z;
  kulak.sag = Math.cos(donus); kulak.on = -Math.sin(donus);
  if (!ctx || !donguler.size) return;
  const t = ctx.currentTime;
  if (t - kulak.zaman < 0.08) return;
  kulak.zaman = t;
  for (const d of donguler) d._konum(0.1);
}

// ---------- efektler ----------
function cal(ad, { ses = 1, perde = 1, yer = null, gecikme = 0 } = {}) {
  if (!serit || !basladi || ctx.state !== 'running' || gizli) return false;
  const cesit = SERIT[ad];
  if (!cesit) { if (!sonCalma.has(ad)) { sonCalma.set(ad, 0); console.warn('bilinmeyen ses:', ad); } return false; }
  const t = ctx.currentTime, an = t + (gecikme || 0);
  if (Math.abs(an - (sonCalma.get(ad) ?? -9)) < SOGUMA) return false;
  let guc = ses, pan = 0;
  if (yer) { konumHesapla(yer.x, yer.y, yer.z); guc *= kGuc; pan = kPan; }
  if (!(guc >= 0.012)) return false;
  // boş kanal bul; doluysa en eskiyi yumuşakça sustur
  let bos = null, eski = null, calan = 0, ayni = 0;
  for (const k of kanallar) {
    if (k.bitis <= t) { bos ||= k; continue; }
    if (k.kaynak) { calan++; if (k.ad === ad) ayni++; if (!eski || k.basla < eski.basla) eski = k; }
  }
  const hafif = HAFIF.test(ad);
  if (ayni >= (hafif ? 3 : 4) || (hafif && calan > ES_ZAMANLI - 4)) return false;
  if (calan >= ES_ZAMANLI && eski) {
    eski.g.gain.cancelScheduledValues(t); eski.g.gain.setTargetAtTime(0, t, 0.008);
    try { eski.kaynak.stop(t + 0.04); } catch { /* zaten bitti */ }
    eski.kaynak = null; eski.bitis = t + 0.05;
  }
  if (!bos) return false;
  const [bas, sure] = cesit[cesit.length > 1 ? Math.random() * cesit.length | 0 : 0];
  const hiz = (perde > 0 ? perde : 1) * (hafif ? 0.94 + Math.random() * 0.12 : 1), s = ctx.createBufferSource();
  s.buffer = serit; s.playbackRate.value = hiz; s.connect(bos.g);
  bos.g.gain.cancelScheduledValues(t); bos.g.gain.setValueAtTime(guc, t);
  if (bos.p) { bos.p.pan.cancelScheduledValues(t); bos.p.pan.setValueAtTime(pan, t); }
  bos.kaynak = s; bos.basla = an; bos.bitis = an + sure / hiz + 0.02; bos.ad = ad;
  s.onended = () => { s.disconnect(); if (bos.kaynak === s) { bos.kaynak = null; bos.bitis = 0; } };
  s.start(an, bas + kayma, sure);
  sonCalma.set(ad, an);
  return true;
}

class Dongu {
  constructor(ad, { ses = 1, yer = null, perde = 1 }) {
    this.ad = ad; this.v = ses; this.p = perde; this.x = this.y = this.z = 0; this.konumlu = false; this.kaynak = null; this.bitti = false;
    if (yer) this._yer(yer);
    donguler.add(this); this._basla();
  }
  _yer(v) { this.konumlu = !!v; if (v) { this.x = v.x; this.y = v.y; this.z = v.z; } }
  _basla() {
    const c = SERIT[this.ad]?.[0];
    if (this.bitti || this.kaynak || !serit || !c) return;
    const s = this.kaynak = ctx.createBufferSource(); this.g = ctx.createGain(); this.pan = panYap();
    s.buffer = serit; s.loop = true; s.loopStart = c[0] + kayma; s.loopEnd = c[0] + kayma + c[1]; s.playbackRate.value = this.p;
    s.connect(this.g); this.g.gain.value = 0;
    if (this.pan) { this.g.connect(this.pan); this.pan.connect(efektYol); } else this.g.connect(efektYol);
    s.start(ctx.currentTime, s.loopStart + Math.random() * c[1] * 0.9);
    this._konum(0.12);
  }
  _konum(sure) {
    if (!this.kaynak) return;
    let g = this.v, p = 0;
    if (this.konumlu) { konumHesapla(this.x, this.y, this.z); g *= kGuc; p = kPan; }
    if (g !== this.sonG) { this.sonG = g; rampa(this.g.gain, g, sure); }
    if (this.pan && p !== this.sonP) { this.sonP = p; rampa(this.pan.pan, p, sure); }
  }
  ses(v) { if (v !== this.v) { this.v = v; this._konum(0.12); } }
  yer(v) { this._yer(v); }                                // konum, dinleyici() ile birlikte güncellenir
  perde(v) { this.p = v; if (this.kaynak) rampa(this.kaynak.playbackRate, v, 0.15); }
  durdur() {
    if (this.bitti) return;
    this.bitti = true; donguler.delete(this);
    if (!this.kaynak) return;
    rampa(this.g.gain, 0, 0.12);
    const { kaynak, g, pan } = this;
    kaynak.onended = () => { kaynak.disconnect(); g.disconnect(); pan?.disconnect(); };
    kaynak.stop(ctx.currentTime + 0.25); this.kaynak = null;
  }
}
function dongu(ad, secenek = {}) { return new Dongu(ad, secenek); }

// ---------- müzik ----------
const parcalar = new Map();                               // dosya adı -> { b: AudioBuffer, son: kullanım sırası }
const cozulen = new Map();
let sayac = 0, istenen = null, era = 1, calan = null, istek = 0;
// calan: { ad, t0, sesler: Map(dosya -> { s, g, acik, sayac }) }
async function parcaAl(dosya) {
  const v = parcalar.get(dosya);
  if (v) { v.son = ++sayac; return v.b; }
  if (!cozulen.has(dosya)) {
    cozulen.set(dosya, indir(dosya).then((x) => coz(x.slice(0))).then((b) => {
      parcalar.set(dosya, { b, son: ++sayac }); buda(); return b;
    }).finally(() => cozulen.delete(dosya)));
  }
  return cozulen.get(dosya);
}
function buda() {                                         // kullanılmayan açık müziği bellekten bırak
  while (parcalar.size > TUTULAN) {
    let ad = null, en = Infinity;
    for (const [k, v] of parcalar) if (!calan?.sesler.has(k) && v.son < en) { en = v.son; ad = k; }
    if (!ad || en === sayac) return;
    parcalar.delete(ad);
  }
}
const dosyaSec = (ad) => { const d = MUZIK[ad].dosya; return d[Math.min(era, d.length - 1)]; };
function sesSok(kayit, dosya, tampon, sure) {
  const M = MUZIK[kayit.ad], t = ctx.currentTime + 0.03;
  let k = kayit.sesler.get(dosya);
  if (!k) {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = tampon; s.connect(g); g.connect(muzikYol); g.gain.value = 0;
    k = { s, g, acik: false, zaman: 0 }; kayit.sesler.set(dosya, k);
    if (M.L) {
      s.loop = true; s.loopStart = PAY; s.loopEnd = PAY + M.L;
      // ortak zaman çizgisi: bütün düzenlemeler aynı örnekte ilerler
      s.start(t, PAY + (((t - kayit.t0) % M.L) + M.L) % M.L);
    } else {
      s.start(t);
      s.onended = () => { if (calan === kayit && istenen === kayit.ad) muzik(M.sonra || null); };
    }
  }
  clearTimeout(k.zaman); k.acik = true; gecis(k.g.gain, 1, sure);
}
function sesCek(kayit, dosya, sure) {
  const k = kayit.sesler.get(dosya);
  if (!k || !k.acik) return;
  k.acik = false; gecis(k.g.gain, 0, sure);
  k.zaman = setTimeout(() => { k.s.onended = null; try { k.s.stop(); } catch { /* başlamamış */ } k.s.disconnect(); k.g.disconnect(); kayit.sesler.delete(dosya); buda(); }, sure * 1000 + 900);
}
function gecis(p, v, sure) {                              // eşit güçlü geçişe yakın üstel yaklaşma
  const t = ctx.currentTime;
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { const s = p.value; p.cancelScheduledValues(t); p.setValueAtTime(s, t); }
  p.setTargetAtTime(v, t, v ? sure / 4 : sure / 3);
}
async function muzikGuncelle(sure) {
  const no = ++istek, ad = istenen;
  if (!ctx) return;
  if (!ad) { if (calan) { for (const d of [...calan.sesler.keys()]) sesCek(calan, d, sure); calan = null; } return; }
  const dosya = dosyaSec(ad);
  let b;
  try { b = await parcaAl(dosya); } catch (e) { uyar(e); return; }
  if (no !== istek) return;                               // bu arada başka istek geldi
  if (calan?.ad !== ad) {
    if (calan) for (const d of [...calan.sesler.keys()]) sesCek(calan, d, sure);
    calan = { ad, t0: ctx.currentTime + 0.03, sesler: new Map() };
  }
  for (const d of [...calan.sesler.keys()]) if (d !== dosya) sesCek(calan, d, sure);
  sesSok(calan, dosya, b, sure);
}
function muzik(ad) {
  ad = ad && MUZIK[ad] ? ad : null;
  if (ad === istenen) return;
  istenen = ad; if (serit) muzikGuncelle(1.1);
}
function muzigiYakala() { if (istenen && calan?.ad !== istenen) muzikGuncelle(0.8); }  // yüklemeden önce istenen müzik
function muzikEra(e) {
  if (e === era || !(e >= 0 && e <= 2)) return;
  era = e;
  if (istenen && MUZIK[istenen].dosya.length > 1) muzikGuncelle(0.7);
  else if (!azBellek && ctx && serit) parcaAl(dosyaSec('ana')).catch(() => {});
}
// İsteğe bağlı: birazdan çalınacak müziği (ve oyuncunun gezeceği zamanları) önceden aç
function hazirla(ad, eralar) {
  if (!ctx || !MUZIK[ad]) return;
  const d = MUZIK[ad].dosya;
  if (d.length > 1) for (const e of (eralar || [era]).slice(0, TUTULAN - 1)) parcaAl(d[e]).catch(() => {});
  else parcaAl(d[0]).catch(() => {});
}

// ---------- konuşma ----------
let konusan = null, sozKaynak = null, bekleyen = null, sozNo = 0;
const tahmin = (id) => KONUSMALAR[id].sure || KONUSMALAR[id].metin.length * 0.07 + 0.8;
const bekle = (sn, v) => new Promise((r) => setTimeout(r, sn * 1000, v));
// Söz BİTİNCE süresiyle (sn) çözülür; ses yoksa altyazı için tahmini süre kadar bekler. Çalan söz varken
// gelen bir söz sırada bekler; daha yenisi gelirse bekleyen atlanır ve 0 ile çözülür. acil: true çalanı keser.
function konus(id, { acil = false } = {}) {
  const k = KONUSMALAR[id];
  if (!k) return Promise.resolve(0);
  if (!ctx || !konusmaBayt || !basladi || ctx.state !== 'running' || gizli) return bekle(tahmin(id), tahmin(id));
  if (konusan?.id === id || bekleyen?.id === id) return Promise.resolve(0);
  if (konusan && !acil) {
    bekleyen?.tamam(0);
    return new Promise((tamam) => { bekleyen = { id, tamam, an: performance.now() }; });
  }
  return soyle(id);
}
function soyle(id) {
  const k = KONUSMALAR[id], no = ++sozNo, onceki = konusan, eskiKaynak = sozKaynak;
  sozKaynak = null;
  if (eskiKaynak) { eskiKaynak.onended = null; rampa(eskiKaynak.kis.gain, 0, 0.06); eskiKaynak.stop(ctx.currentTime + 0.1); }
  onceki?.tamam(0);
  return new Promise((tamam) => {
    konusan = { id, kim: k.kim, tamam };
    dengele(0.15);
    setTimeout(sozBitti, (tahmin(id) + 1.2) * 1000, no);  // emniyet: bağlam durursa sıra kilitlenmesin
    coz(konusmaBayt.slice(k.bayt[0], k.bayt[0] + k.bayt[1])).then((b) => {
      if (no !== sozNo) return;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; s.kis = g; s.connect(g); g.connect(konusmaYol);
      s.onended = () => { s.disconnect(); g.disconnect(); sozBitti(no); };
      s.start(); sozKaynak = s;
    }).catch(uyar);
  });
}
function sozBitti(no) {
  if (no !== sozNo || !konusan) return;
  const biten = konusan, b = bekleyen;
  konusan = null; sozKaynak = null; bekleyen = null;
  if (b && performance.now() - b.an < 6000) soyle(b.id).then(b.tamam);
  else { b?.tamam(0); dengele(0.5); }                     // bayatlamış laf söylenmez
  biten.tamam(tahmin(biten.id));
}
function sus() {
  bekleyen?.tamam(0); bekleyen = null;
  if (!konusan) return;
  if (sozKaynak) { sozKaynak.onended = null; rampa(sozKaynak.kis.gain, 0, 0.06); sozKaynak.stop(ctx.currentTime + 0.1); }
  const k = konusan; sozNo++; konusan = null; sozKaynak = null; dengele(0.3); k.tamam(0);
}

export const Ses = {
  get ctx() { return ctx; },
  baslat, yukle, cal, dongu, muzik, muzikEra, hazirla, konus, sus, dinleyici, KONUSMALAR,
  adlar: Object.keys(SERIT),
  ayar({ muzik: m, efekt: e, konusma: k } = {}) {
    if (m != null) duzey.muzik = m; if (e != null) duzey.efekt = e; if (k != null) duzey.konusma = k;
    dengele(0.1);
  },
  // Sohbette biri konuşurken müzik ve efektleri geri çek
  kis(acik) { acik = !!acik; if (acik !== kisik) { kisik = acik; dengele(acik ? 0.15 : 0.6); } },
  // Sesli sohbet açıkken true yap: sekme gizlenince AudioContext durdurulmaz
  get sesliSohbet() { return sohbet; },
  set sesliSohbet(v) { sohbet = !!v; if (gizli && !sohbet) gorunurluk(); else uyandir(); },
  // Şu an konuşan anlatıcı ('Guguk Efendi' | 'Zamani Usta' | null) ve ağız açıklığı 0..1
  get konusan() { return konusan?.kim || null; },
  get agiz() {
    if (!konusan || !sozKaynak) return 0;
    konusmaOlcer.getByteTimeDomainData(olcerVeri);
    let en = 0;
    for (let i = 0; i < 256; i += 2) { const v = Math.abs(olcerVeri[i] - 128); if (v > en) en = v; }
    return Math.min(1, en / 100);
  },
  durum() {
    return { ctx: ctx?.state, muzik: calan?.ad || null, era, acikMuzik: [...parcalar.keys()], calanEfekt: kanallar.filter((k) => k.kaynak).length, dongu: donguler.size, kayma, konusan: konusan?.id || null };
  },
};
