// Bölüm 3, Duvar Saati: saatin içinde uzun bir parkur, 3-2-1 kapısı ve Guguk Efendi. Bu dosyada kurallar var; sahne b3-gorsel.js'de.
import { kur, guncelle, olay, koprulu, CARKLAR, KOLLAR, YUVA_X, SIRA_Z, D1, D2, D3, D4, D5 } from './b3-gorsel.js';

const ERA = ['Geçmiş', 'Şimdi', 'Gelecek'], IBRE = ['akrebi', 'yelkovanı', 'saniyeyi'], RENK = ['KIRMIZI DAİRE', 'MAVİ KARE', 'SARI ÜÇGEN'], R = 12;
const ROMEN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], sayi = k => k || 12;
const sec = L => L[Math.random() * L.length | 0], bos = () => ({});

// ---------- 3-2-1 kapısı ----------
const gerekli = d => ['k0', 'k1a', ...(d.cift ? ['k1b'] : []), 'k2'], eraOf = k => +k[1];
function kolCek(d, k, kim, ctx) {
  const t = ctx.saat(), G = gerekli(d); if (d.kapi || !G.includes(k) || d.cek[k] || t < d.kilit) return;
  const yer = [KOLLAR[k], 14.3, -39.2], G0 = d.gecBak;
  if (G0 && t < G0.bit && !G0.ks.includes(k) && G0.kim !== kim.id) { d.gecBak = null; d.kilit = t + 0.7; d.tabela = { y: `${ctx.adi(kim.id)} ${(t - G0.t).toFixed(1)} sn geç kaldı!`, k: 'gec', t }; ctx.olay('geri', { ks: [k] }); return; }
  const pencere = Math.min(2.6, 1.1 + d.deneme * 0.35 + (ctx.n < 3 ? 0.3 : 0)), kendi = G.filter(q => kim.eralar.includes(eraOf(q)));
  const C = { ...d.cek, [k]: { t, s: t + pencere, kim: kim.id } };
  // birden çok zamanı olan kişi: öbür kolu çekene kadar kol tutar
  if (kim.eralar.length > 1) { const s = kendi.every(q => C[q]) ? t + pencere : t + 12; for (const q of kendi) if (C[q]) C[q].s = s; }
  d.cek = C; ctx.olay('ses', { ad: 'cevir', yer });
  if (G.every(q => C[q])) kapiAc(d, t, ctx);
}
function kapiAc(d, t, ctx) { d.kapi = t; d.tabela = { y: 'TAM ZAMANINDA!', k: 'iyi', t }; ctx.olay('cozuldu', { yer: [0, 16, -40], yazi: 'Hep birlikte! Kapı açıldı!' }); ctx.olay('kapi'); ctx.konus('usta_cozuldu3'); }
function kapiAdim(d, t, ctx) {
  const cift = ctx.sahibi(1).length > 1; if (cift !== d.cift) { d.cift = cift; if (!cift && d.cek.k1b) { const c = { ...d.cek }; delete c.k1b; d.cek = c; } }
  const G = gerekli(d), ks = Object.keys(d.cek); if (!ks.length) return; if (G.every(q => d.cek[q])) return kapiAc(d, t, ctx);
  if (!ks.some(k => d.cek[k].s <= t)) return;
  const ilk = ks.reduce((a, b) => d.cek[a].t <= d.cek[b].t ? a : b), son = Math.max(...ks.map(k => d.cek[k].t)), t0 = d.cek[ilk].t;
  const ad = ctx.adi(d.cek[ilk].kim), yalniz = ks.every(k => d.cek[k].kim === d.cek[ilk].kim);
  d.tabela = { y: yalniz ? `${ad} erken çekti! Sayarak: 3-2-1!` : `${ad} ${(son - t0).toFixed(1)} sn erken!`, k: 'erken', t }; d.gecBak = { t: t0, bit: t + 2.5, ks, kim: d.cek[ilk].kim }; d.cek = {}; d.deneme++; d.kilit = t + 0.5; ctx.olay('geri', { ks });
}

// Kimse geride kilitlenmesin: Geçmiş çok ilerlediyse ya da herkes öndeyse usta el atar
function yolAdim(d, t, ctx) {
  const H = ctx.oyuncular, eksik = d.pas.filter(i => !d.yag[i]);
  if (eksik.length) { const G = H.filter(o => o.eralar.includes(0)), ac = G.length && G.every(o => o.z < D3 + 6) && H.some(o => o.z > D2); if (!ac) d.oy = 0; else if (!d.oy) d.oy = t; else if (t > d.oy + 8) { d.yag = { ...d.yag, [eksik[0]]: 1, [eksik.at(-1)]: 1 }; ctx.olay('yag', { i: eksik[0] }); ctx.olay('bildirim', 'Usta dayanamadı, dişliyi kendi yağladı!'); } }
  const g = H.filter(o => o.z < D3 + 5.6 && o.z > 1), on = H.length > 1 && g.length && H.every(o => g.includes(o) || o.z < D4 - 3), oto = {};
  if (!on) d.ko = 0; else if (!d.ko) d.ko = t; if (d.oto ? H.some(o => o.z > D4 + 2 && o.z < D3 + 6) : on && t > d.ko + 6) for (const o of g.length ? g : H) oto[o.era] = 1; const yeni = Object.keys(oto).length ? oto : null; if (JSON.stringify(yeni) !== JSON.stringify(d.oto)) d.oto = yeni;
}

// ---------- patron ----------
const gec = (d, asama, t, sure = 0) => { d.asama = asama; d.t0 = t; d.bit = sure ? t + sure : 0; d.tutan = {}; d.puskur = {}; };
const dolu = ctx => [...new Set(ctx.oyuncular.map(o => o.era))].sort();
const sigdir = (x, z, r) => { const L = Math.hypot(x, z + 60); return L > r ? [x / L * r, (z + 60) / L * r - 60] : [x, z]; };
// Yumurta: `e` zamanına düşer, çatlağı öbür zamanlarda görünür
function salvo(d, t, ctx, yem) {
  const uyari = [0, 3.4, 3, 2.7][d.faz], L = [];
  for (const e of dolu(ctx)) {
    const K = ctx.oyuncular.filter(o => o.era === e && o.y < 6 && Math.hypot(o.x, o.z + 60) < 14), hedefler = yem && K.length > 1 ? K : K.length ? [sec(K)] : [];
    for (const o of hedefler) { const [x, z] = sigdir(o.x, o.z, 10.4); L.push({ x, z, e }); if (yem && ctx.n < 4) { const a = Math.random() * 6.28, r = 4 + Math.random() * 2, [x2, z2] = sigdir(x + Math.sin(a) * r, z + Math.cos(a) * r, 10.4); L.push({ x: x2, z: z2, e }); } }
  }
  if (!L.length) return; const yv = v => Math.round(v * 100) / 100;
  d.yum = [...d.yum.filter(y => y.t > t - 0.5), ...L.map((y, i) => ({ i: d.yn + i, x: yv(y.x), z: yv(y.z), e: y.e, t: yv(t + uyari + i * 0.12) }))].slice(-12); d.yn += L.length; d.ft = t;
}
// Her ibrenin hedefi, mümkünse BAŞKA birinin zamanındaki tabelada yazar
function tabelaDagit(ctx) { return [0, 1, 2].map(e => { const S = ctx.sahibi(e); for (const f of [(e + 1) % 3, (e + 2) % 3]) { const F = ctx.sahibi(f); if (F.length && F.some(o => !S.includes(o))) return f; } return (e + 1) % 3; }); }
function yeniHedef(d) { d.hedef = d.ibre.map((v, i) => { let h; do h = Math.random() * 12 | 0; while (Math.min((h - v + 12) % 12, (v - h + 12) % 12) < 2); return h; }); }
const kusEra = (d, ctx) => { const L = dolu(ctx), K = L.filter(e => e !== d.be); return sec(K.length ? K : L); };
const kusYer = (d, ctx) => { const D = d.asama === 'sersem' ? [1, 2, 4, 5, 7, 8, 10, 11] : [10, 11, 0, 1, 2]; return sec(D.filter(k => k !== d.by)); };

function patronAdim(d, c, t, dt, ctx) {
  const A = d.asama, H = ctx.oyuncular;
  if (A === 'bekle') { const ic = H.filter(o => o.z < -47 && o.y < 3).length; if (ic && !d.ilkG) d.ilkG = t; if (d.ilkG && (ic >= H.length || t > d.ilkG + 15)) { gec(d, 'giris', t, 8.5); ctx.olay('patron', 'giris'); ctx.konus('guguk_patron'); } return; }
  const tab = tabelaDagit(ctx); if (tab.join() !== d.tab.join()) d.tab = tab;
  if (A === 'giris') { if (t > d.bit) { gec(d, 'saldir', t, 13); d.sy = t + 0.6; ctx.konus('guguk_yumurta'); } return; }
  if (A === 'saldir' || A === 'saat') {
    if (t > d.sy) { salvo(d, t, ctx, A === 'saldir'); d.sy = t + (A === 'saldir' ? [0, 4.2, 3.8, 3.6][d.faz] : [0, 7, 6.2, 5.8][d.faz] + (ctx.n === 1 ? 2.5 : 0)); }
    if (d.faz > 1 && t > d.sh) { d.hal = { i: (d.hal?.i || 0) + 1, t: Math.round((t + 1.5) * 100) / 100, a: Math.random() * 6 }; d.sh = t + (ctx.n === 1 ? 12 : 9.5); }
    if (t > d.sd && (d.faz > 1 || A === 'saat')) { const u = d.asama === 'saat' ? d.hedef : [], L = [...Array(12).keys()].filter(k => !u.includes(k)), ks = []; while (ks.length < d.faz + 1) ks.push(L.splice(Math.random() * L.length | 0, 1)[0]); d.dus = { i: (d.dus?.i || 0) + 1, t: Math.round(t * 100) / 100, ks }; d.sd = t + 13 - d.faz; }
    if (d.faz > 1 && t > d.sk) { d.by = kusYer(d, ctx); if (d.faz > 2) d.be = kusEra(d, ctx); d.sk = t + 7.5; }
  }
  if (A === 'saldir' && t > d.bit) { gec(d, 'saat', t); yeniHedef(d); d.sd = Math.max(d.sd, t + 8); d.sy = Math.max(d.sy, t + 4); d.yardim = 0; ctx.olay('patron', 'saat'); return; }
  if (A === 'saat') {
    for (const id in d.tutan) { const q = d.tutan[id]; if (!H.some(o => o.id === id)) { const T = { ...d.tutan }; delete T[id]; d.tutan = T; } else if (t >= q.s) { cevir(d, q.e, q.y); d.tutan = { ...d.tutan, [id]: { ...q, s: t + 0.42 } }; } }
    if (!d.yardim && t > d.t0 + 70) { d.yardim = 1; ctx.olay('bildirim', 'Usta acıdı: tabelalar artık her zamanda görünüyor!'); }
    const tam = d.ibre.every((v, i) => v === d.hedef[i]) && !Object.keys(d.tutan).length; if (!tam) d.tamT = 0; else if (!d.tamT) d.tamT = t; else if (t > d.tamT + 0.45) sersemlet(d, t, ctx);
    return;
  }
  if (A === 'sersem') {
    if (d.faz > 2 && t > d.sk) { d.by = kusYer(d, ctx); d.be = kusEra(d, ctx); d.sk = t + (ctx.n === 1 ? 7 : 5.5); d.puskur = {}; }
    const K = Object.keys(d.puskur).filter(id => H.some(o => o.id === id)).length; if (t > d.t0 + 0.8) c.bar = Math.min(1, c.bar + dt * K / (ctx.n * (ctx.n === 1 ? 7.5 : 6.2)));
    if (c.bar >= 1) { d.kopuk = d.faz; if (d.faz < 3) { gec(d, 'kizgin', t, 5); ctx.konus('guguk_faz' + (d.faz + 1)); ctx.olay('patron', 'kizgin'); } else { gec(d, 'final', t); d.be = -1; d.by = 0; c.tiras = 0; d.tk = {}; ctx.olay('patron', 'final'); ctx.konus('guguk_tiras'); } } else if (t > d.bit) { gec(d, 'saldir', t, 6); d.sy = t + 1; d.by = 0; d.sk = t + 7; d.sh = t + 5; ctx.olay('patron', 'ayildi'); ctx.konus('guguk_yanlis2'); }
    return;
  }
  if (A === 'kizgin' && t > d.bit) { d.faz++; c.bar = 0; gec(d, 'saldir', t, d.faz === 2 ? 10 : 9); d.sy = t + 0.5; d.sh = t + 2.5; d.sd = t + 7; d.sk = t + (d.faz > 2 ? 0 : 6); return; }
  if (A === 'final') {
    const K = Object.keys(d.tk).filter(id => H.some(o => o.id === id)).length, n = Math.max(1, H.length); if (t > d.t0 + 1.5) c.tiras = Math.min(1, c.tiras + dt * (K >= n ? 1 / 7 : K / n * 0.045)); // herkes tutmazsa çok yavaş ilerler, kilitlenmez
    if (c.tiras >= 1) { gec(d, 'ayna', t, 7.5); ctx.olay('patron', 'ayna'); ctx.konus('guguk_son'); } return;
  }
  if (A === 'ayna' && t > d.bit) { gec(d, 'son', t); ctx.olay('patron', 'son'); ctx.konus('usta_son'); return; }
  if (A === 'son' && !d.cik && (t > d.t0 + 14 || t > d.t0 + 7 && H.every(o => Math.hypot(o.x, o.z + 60) < 4.6))) d.cik = 1;
}
const cevir = (d, e, y) => { const I = [...d.ibre]; I[e] = (I[e] + y + 12) % 12; d.ibre = I; };
function sersemlet(d, t, ctx) { gec(d, 'sersem', t, ctx.n === 1 ? 17 : 14); d.yum = []; d.hal = null; d.dus = null; d.tamT = 0; d.by = d.faz > 2 ? kusYer(d, ctx) : [0, 1, 11][d.faz]; if (d.faz > 2) d.be = kusEra(d, ctx); d.sk = t + 7; ctx.olay('patron', 'gong'); ctx.konus('guguk_sersem' + (1 + (d.faz & 1))); }

export default {
  no: 3, ad: 'Duvar Saati', alt: 'Guguk Efendi ile randevun var', muzik: 'patron', giris: ['usta_bolum3'], kamera: { mesafe: 7.8 }, isik: { bolum: 3 },
  baslangic(ctx) {
    const r = ctx.rasgele(3), a = r() * 3 | 0, b = (a + 1 + (r() * 2 | 0)) % 3; // a: Şimdi'de paslı dişli, b: Gelecek'te paslı dişli
    return { yag: {}, pas: [a, b], cift: ctx.n > 3, cek: {}, deneme: 0, kilit: 0, gecBak: null, tabela: { y: 'Hep birlikte say: 3 - 2 - 1 - ÇEK!', k: '', t: 0 }, kapi: 0,
      asama: 'bekle', faz: 1, t0: 0, bit: 0, ilkG: 0, yum: [], yn: 1, ft: 0, sy: 0, hal: null, sh: 0, dus: null, sd: 0, oto: null, oy: 0, ko: 0, by: 0, be: -1, sk: 0, ibre: [10, 2, 6], hedef: [1, 8, 3], tab: [1, 2, 0], tutan: {}, tamT: 0, yardim: 0, puskur: {}, kopuk: 0, tk: {}, cik: 0 };
  },
  canliBaslangic: () => ({ bar: 0, tiras: 0 }),
  kur, guncelle, olay,

  eylem(d, ad, v, kim, ctx, bas) {
    const t = ctx.saat();
    if (ad === 'yagla') {
      if (d.yag[v]) return; const yer = [YUVA_X[v], 5.4, D1 - 1.6];
      if (d.pas.includes(v)) { d.yag = { ...d.yag, [v]: 1 }; ctx.olay('yag', { i: v }); const e = d.pas.indexOf(v) + 1; ctx.olay('cozuldu', { yer, yazi: `${ERA[e]}'${e === 1 ? 'de' : 'te'} pas söküldü, dişli yükseliyor!` }); }
      else { ctx.olay('savur', { id: kim.id, x: 0, y: 5, z: 5, sersem: 0.7 }); ctx.olay('fiskir', { i: v }); ctx.olay('bildirim', `${RENK[v]} zaten yağlıydı! Arkadaşına sor.`); }
    } else if (ad === 'cek') kolCek(d, v, kim, ctx);
    else if (ad === 'cevir') { const T = { ...d.tutan }; if (bas && d.asama === 'saat') { cevir(d, kim.era, v); T[kim.id] = { e: kim.era, y: v, s: t + 0.5 }; } else delete T[kim.id]; d.tutan = T; }
    else if (ad === 'puskur') { const P = { ...d.puskur }; if (bas && d.asama === 'sersem') P[kim.id] = 1; else delete P[kim.id]; d.puskur = P; }
    else if (ad === 'tiras') { const P = { ...d.tk }; if (bas && d.asama === 'final') P[kim.id] = 1; else delete P[kim.id]; d.tk = P; }
    else if (ad === 'vuruldu') { if (t > (this._soz || 0)) { this._soz = t + 5; ctx.olay('ses', { ad: 'guguk_kahkaha' }); } }
  },
  adim(d, c, dt, ctx) { const t = ctx.saat(); if (!d.kapi) { yolAdim(d, t, ctx); kapiAdim(d, t, ctx); } else patronAdim(d, c, t, dt, ctx); },
  ayrildi(d, id) { for (const k of ['tutan', 'puskur', 'tk']) if (d[k][id]) { const o = { ...d[k] }; delete o[id]; d[k] = o; } },

  gorev(d, era, ctx) {
    const b = ctx.ben, n = ctx.n, zit = ctx.tekBasina;
    if (!d.kapi) {
      const eksik = [1, 2].filter(e => !d.yag[d.pas[e - 1]]), z = b.z, gec = z < D1 - 2.6;
      if (z > D1 + 2.4) { const s = CARKLAR.filter(k => k.e.includes(era) && k.z < z - 1.5).sort((p, q) => q.z - p.z)[0]; return { yazi: 'Dişlilere zıpla, yukarı tırman!', yer: s ? [s.x, s.y + 1.4, s.z] : [0, 5.6, D1], ipucu: 'Havadayken bir daha zıplayabilirsin. Senin zamanında kırık olan dişli, arkadaşında sağlam olabilir.' }; }
      if (era === 0 && eksik.length && z > D3 + 6) { const p = YUVA_X.map((x, i) => d.yag[i] ? null : [x, 6.2, D1 - 1.6]).filter(Boolean); return { yazi: gec ? 'Geri dön! Paslı dişliyi yağlaman lazım' : zit ? 'Doğru dişlileri yağla (öbür zamanlarda hangisi paslı?)' : `Sor: hangi renk dişli paslı? Onu yağla! (${eksik.map(e => ERA[e]).join(', ')})`, yer: p, ipucu: 'Bugün yağlarsan yüz yıl sonra paslanmaz. Şimdi ve Gelecek, paslı dişlinin rengini görüyor.' }; }
      if (era && z > SIRA_Z[0] + 1 && eksik.includes(era)) return { yazi: `Geçmiş'e söyle: ${RENK[d.pas[era - 1]]} paslı, yağlasın!`, bekle: true, yer: [YUVA_X[d.pas[era - 1]], 6.6, SIRA_Z[0]] };
      if (z > D2 + 2) { const s = SIRA_Z.find(q => q < z - 1.5); return { yazi: 'Dişliden dişliye atla!', yer: [era ? YUVA_X[d.pas[era - 1]] : Math.round(b.x / 4) * 4 || 0, 6.2, s || D2] }; }
      if (z > 25) return { yazi: 'Tokmak geçsin, sonra KOŞ!', yer: [0, 6.6, 25.4], ipucu: 'Tokmak tam yana gidince altından geç. Atıl tuşu işini kolaylaştırır.' };
      if (z > D3 + 5.6) return { yazi: 'Pistonlar inince üstüne zıpla, yüksel!', yer: z > 23.8 ? [1.5, 8, 22.4] : z > 20.2 ? [-1.5, 9.4, 18.8] : z > 16.6 ? [1.5, 10.4, 15.2] : [0, 10.4, D3] };
      if (z > 1.2) { if (koprulu(d, era)) return { yazi: 'Dişlilerin kalktı! Çabuk karşıya', yer: [1.3, 10.8, -0.4], ipucu: 'Süpüren ibrenin üstünden zıpla.' };
        const bas = d.plaka['a' + era]; return zit ? { yazi: bas ? 'Tuttu! Hemen öbür zamana geç ve karşıya koş' : 'Plakaya bas, sonra öbür zamana geçip koş!', bekle: !!bas, yer: [-7.2, 10.4, D3], ipucu: 'Bir zamandaki plaka, öbür zamanların dişlilerini 10 saniye kaldırır.' } : { yazi: bas ? 'Dur orada! Arkadaşın karşıya geçiyor' : 'Biriniz plakada dursun: öbürünün dişlileri kalkar', yer: [-7.2, 10.4, D3], ipucu: 'Karşıya geçen, oradaki plakaya basıp arkadaşını çeker.' }; }
      if (z > D4 + 2.5) return { yazi: 'Koş koş koş! Dişliler inmeden!', yer: [0, 11.4, D4 + 2] };
      if (z > D4 - 2.6) { const geri = ctx.oyuncular.some(o => o.id !== b.id && o.z > D4 + 2.5 && o.z < D3 + 6 && o.era !== era); if (geri) return { yazi: d.plaka['b' + era] ? 'Bas bas bas! Arkadaşın geliyor' : 'Sıra sende: plakaya bas, arkadaşını geçir!', yer: d.plaka['b' + era] ? null : [4.2, 11.4, D4 - 0.4] }; return { yazi: 'Sarkaç yaklaşınca üstüne atla, bin!', yer: [0, 11.6, -20], ipucu: 'Sarkaç sana en yakınken zıpla. Karşıda en uca gelince in.' }; }
      if (z > D5 + 2) return { yazi: 'Sıkı tutun! Karşıda atla', yer: [0, 11.6, D5 + 1] };
      if (b.y < 12.4) return { yazi: 'Mor yaya bas, yukarı fırla!', yer: [0, 12, D5 - 0.7], ipucu: 'Havadayken ileri git, kapının önüne kon.' };
      const kol = gerekli(d).filter(k => eraOf(k) === era), acik = kol.filter(k => !d.cek[k]); if (!acik.length) return { yazi: 'Kol tuttu! Öbürlerini bekle', bekle: true };
      return { yazi: n === 1 ? 'Kolu çek, sonra öbür zamana geçip onu da çek' : '"3, 2, 1, ÇEK!" de ve kolu AYNI ANDA çekin', yer: acik.map(k => [KOLLAR[k], 15.6, -39.2]), ipucu: 'Biriniz yüksek sesle saysın. "ÇEK" deyince herkes kendi kolunda E\'ye bassın.' };
    }
    const A = d.asama; if (A === 'bekle') return b.z > -47 ? { yazi: 'Kapı açık! Dev yayın üstüne bas', yer: [0, 14.2, -44.4] } : { yazi: 'Arkadaşlarını bekle. Burası fazla sessiz…', bekle: true };
    if (b.z > -47) return { yazi: 'Dev yayın üstüne bas, meydana uç!', yer: [0, 14.2, -44.4] };
    if (A === 'giris') return { yazi: 'Guguk Efendi geldi. Fena küsmüş!', bekle: true };
    if (A === 'kizgin') return { yazi: 'Çok kızdı! Hazır ol!', bekle: true };
    if (A === 'saldir') return { yazi: zit ? 'Çatlaktan kaç! Yumurta geliyor' : 'Çatlağın üstündeki hayalete bağır: "KAÇ!"', yer: null, ipucu: 'Çatlağın rengi, yumurtanın düşeceği zamanı gösterir. O renkteki arkadaşını uyar. Kaçarken Atıl tuşunu kullan!' };
    if (A === 'saat') {
      const benim = d.ibre[era] === d.hedef[era], gor = [0, 1, 2].filter(e => (d.tab[e] === era || d.yardim) && e !== era), eks = gor.filter(e => d.ibre[e] !== d.hedef[e]);
      const soyle = eks.length ? `${ERA[eks[0]]}'e söyle: ${IBRE[eks[0]]} ${era === 0 ? ROMEN[d.hedef[eks[0]]] : sayi(d.hedef[eks[0]])}'${ek(sayi(d.hedef[eks[0]]))} getirsin` : null;
      const kend = d.yardim || d.tab[era] === era ? `Kendi ${IBRE[era]} ${sayi(d.hedef[era])}'${ek(sayi(d.hedef[era]))} getir` : `Sor: "Benim ibre kaça gelecek?" Göbekte ${IBRE[era]} çevir`;
      return { yazi: benim ? soyle || 'Senin ibre tamam, elleme!' : kend, yer: benim ? null : [[-2.5, 1.9, -60], [2.5, 1.9, -60]], bekle: benim && (n > 1 ? !eks.length || true : true), ipucu: soyle && !benim ? soyle : `Senin ibren ${['turuncu', 'kırmızı', 'mavi'][era]} olan. Hedefi arkadaşının tabelasında yazıyor.` };
    }
    if (A === 'sersem') { const gor = d.be < 0 || d.be === era; const y = [Math.sin(d.by * Math.PI / 6) * 6.6, 4.6, -60 - Math.cos(d.by * Math.PI / 6) * 6.6]; return gor ? { yazi: d.be < 0 || n === 1 ? 'Sersemledi! Yanına koş, köpüğe BOĞ!' : 'Onu yalnız SEN görüyorsun! Yerini söyle, köpükle!', yer: y } : { yazi: n === 1 ? 'Burada yok! Öbür zamana bak' : 'Kuş burada görünmüyor! Sor: "Hangi rakamın yanında?"', bekle: n === 1, ipucu: 'Görünmese de orada. Tarif edilen yere git, E basılı tut.' }; }
    if (A === 'final') return { yazi: 'Kuşun yanında HEP BİRLİKTE basılı tutun: tıraş zamanı!', yer: d.tk[b.id] ? null : [0, 4.8, -65.4], ipucu: 'Herkes aynı anda basılı tutunca ustura hızlanır.' };
    if (A === 'ayna') return { yazi: 'Aynaya bakıyor… beğenecek mi?', bekle: true };
    return { yazi: 'Saatler olsun! Ortadaki ışıkta buluşun', yer: [0, 1.6, -60], bekle: false };
  },
};
const ek = v => ({ 1: 'e', 2: 'ye', 3: 'e', 4: 'e', 5: 'e', 6: 'ya', 7: 'ye', 8: 'e', 9: 'a', 10: 'a', 11: 'e', 12: 'ye' })[v];
