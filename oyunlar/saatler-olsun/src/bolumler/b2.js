// Bölüm 2 "Lavabo". A: Ayak İzleri (gördüğün izler arkadaşının yolu). B: Sabun Kayığı (herkes bir kayıkta, ağırlıkla yönlenir).
import * as THREE from 'three';
import { mat } from '../malzeme.js';
import { esya } from '../esya.js';
import { rasgele } from '../bolum.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { KIYI, ZIN, dekorZ, ERA_RENK, tepeY, sar, yum, Z0, SU, YOL, S, Z, W, Y, dekorY, tepeler, denizGeo, suMalzemesi, selaleMalzemesi, Izler, Levha, boru, yuzey, aralik } from './b2-dunya.js';
import { KON, parkurBasla, parkurCanli, parkurEylem, parkurAdim, parkurKur, parkurGuncelle, parkurGorev } from './b2-parkur.js';

const ERALAR = [0, 1, 2], ZAMAN = ['Geçmiş', 'Şimdi', 'Gelecek'], NEREDE = ['Geçmiş’te', 'Şimdi’de', 'Gelecek’te'];

// ---------- A: karo ızgaraları ----------
const ARA = 2.5, KARO = 2.26, IZGARA = [{ k: 3, s: 3, z: -2.1, bas: 0 }, { k: 5, s: 4, z: -13.9, bas: 9 }, { k: 5, s: 4, z: -27.1, bas: 29 }], KARO_SAY = 49;
const karoX = (g, i) => (i % IZGARA[g].k - (IZGARA[g].k - 1) / 2) * ARA, karoZ = (g, i) => IZGARA[g].z - Math.floor(i / IZGARA[g].k) * ARA;
const izgaraBul = z => { for (let g = 0; g < 3; g++) { const G = IZGARA[g]; if (z < G.z + ARA / 2 && z > G.z - (G.s - 0.5) * ARA) return g; } return -1; };
// Bir noktanın altındaki karo (kenar payı: tam ortaya basmak gerekmez, kenara değmek cezalandırmaz)
const karoBul = (g, x, z) => { const G = IZGARA[g], c = Math.round(x / ARA + (G.k - 1) / 2), r = Math.round((G.z - z) / ARA); if (c < 0 || c >= G.k || r < 0 || r >= G.s) return -1; const i = r * G.k + c; return Math.abs(x - karoX(g, i)) < 1.09 && Math.abs(z - karoZ(g, i)) < 1.09 ? i : -1; };
const basZ = g => IZGARA[g].z + ARA + 0.35; // ızgaranın başındaki güvenli yer
const solukYeri = z => z > IZGARA[1].z + ARA ? 0 : z > IZGARA[2].z + ARA ? 1 : 2;

// Üç zamana üç ayrı yol: ilk karoları hep farklı ki yanlış ize basan hemen anlasın
function yollar(rnd) {
  const yol = [[], [], []];
  IZGARA.forEach((G, g) => {
    const bas = [...Array(G.k).keys()]; for (let i = bas.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [bas[i], bas[j]] = [bas[j], bas[i]]; }
    for (const e of ERALAR) {
      let c = bas[e]; const y = [c];
      for (let r = 0; r < G.s; r++) { if (r) y.push(r * G.k + c); if (r === G.s - 1) break; const en = g ? 2 : 1, kay = g && rnd() < 0.18 ? 0 : 1 + (rnd() * en | 0); let yon = rnd() < 0.5 ? -1 : 1; if (c + yon < 0 || c + yon >= G.k) yon = -yon; for (let i = 0; i < kay; i++) { if (c + yon < 0 || c + yon >= G.k) break; c += yon; y.push(r * G.k + c); } }
      yol[e].push(y);
    }
  }); return yol;
}
// e zamanındaki kişi hangi zamanın izlerini görür? Mümkünse hep BAŞKA bir insanınkini.
function izSahibi(e, H) { if (H.length === 2) { const o = H.find(q => !q.eralar.includes(e)); if (o) return o.era; } return (e + 1) % 3; }
const gecti = o => o.z < KIYI + 0.2;

// ---------- B: parkur ----------
const YARI = 2.3, BOYU = 3.3, SERIT = 4.3, DUVAR = 5.5, GUVERTE = 0.1, CAN = 5;
const SAMANDIRA = [0, 92, 200, 300, 402];
const TUR = [[['hamam_tasi', 1.25], ['tarak_dev', 0.62, { poz: 'dik' }]], [['lastik_ordek', 1.2], ['cay_bardagi', 1.15]], [['mayin_drone', 1.35], ['kopuk_topu', 1.05]]];
const hizi = s => s < 88 ? 5 : s < 204 ? 6.3 : s < 256 ? 8.4 : s < 292 ? 9.4 : s < 404 ? 7.2 : s < 416 ? 8 : s < 476 ? 14 : Math.max(1.2, Math.min(13, Math.sqrt(Math.max(0, YOL.son - s) * 5.2)));
function parkur(rnd, kisi) {
  const E = [], A = []; let bos = 2, torba = [];
  const era = haric => { if (!torba.length) torba = [0, 1, 2]; let i = rnd() * torba.length | 0; if (torba[i] === haric && torba.length > 1) i = (i + 1) % torba.length; return torba.splice(i, 1)[0]; };
  const ekle = (s, l, e, oynak) => E.push({ s, x: (l - 1) * SERIT, era: e, tur: rnd() * 2 | 0, r: 1.25, oynak: oynak ? 1 : 0, f: rnd() * 6.28 });
  // alıştırma: ortada tek engel, her zamana bir tane
  [1, 0, 2].forEach((e, i) => ekle(46 + i * 16, 1, e)); for (const [s, x] of [[14, -4.4], [17, -4.4], [20, -4.4], [28, 4.4], [31, 4.4], [34, 4.4]]) A.push({ s, x });
  [108, 130, 152, 174, 216, 239, 312, 332, 352, 372, 391].forEach((s, i) => {
    let y; do y = rnd() * 3 | 0; while (y === bos); const iki = kisi >= 3 ? i > 0 : i > 6 && i % 2 === 1; // y: bu sıranın açık şeridi
    const e = era(); ekle(s, bos, e, s > 300 && i % 2); if (iki) ekle(s + (rnd() - 0.5) * 2, 3 - bos - y, era(e)); const k = rnd() < 0.7 ? y : bos; for (let j = 0; j < 3; j++) A.push({ s: s + 5.5 + j * 2.6, x: (k - 1) * SERIT }); bos = y;
  });
  for (let j = 0; j < 5; j++) A.push({ s: 270 + j * 4.2, x: 0, hava: 1 }); for (let j = 0; j < 9; j++) A.push({ s: 424 + j * 5, x: Math.sin(j * 0.9) * 3.4 });
  return { E, A };
}
const engelX = (e, t) => e.x + (e.oynak ? Math.sin(t * 1.25 + e.f) * 1.05 : 0);

export default {
  no: 2, ad: 'Lavabo', alt: 'Köpük derin, izler başkasının', muzik: 'ana', giris: ['usta_bolum2'], kamera: { mesafe: 8.2 }, isik: { bolum: 2 },
  baslangic(ctx) { return { asama: 'iz', yol: yollar(ctx.rasgele(11)), acik: [[], [], []], ceken: {}, kisi: ctx.n, tohum: ctx.rasgele(23)() * 1e9 | 0, can: CAN, vur: [], al: [], sam: 0, bat: 0, tekrar: 0, hop: {}, ...parkurBasla() }; },
  canliBaslangic() { return { x: 0, z: Z0, hiz: 0, vx: 0, hop: 0, yat: 0, cek: 0, sup: 0, _hv: 0, _dok: 0, _bat: 0, _bek: 0, ...parkurCanli() }; },
  kur, guncelle, gorev, olay,

  eylem(d, ad, veri, kim, ctx, bas) {
    if (ad === 'dogru') { const { g, i } = veri, k = IZGARA[g].bas + i; if (d.yol[kim.era][g].includes(i) && !d.acik[kim.era].includes(k)) d.acik[kim.era].push(k); }
    else if (ad === 'cok') ctx.olay('cok', { e: kim.era, g: veri.g, i: veri.i, id: kim.id });
    else if (ad === 'vana') parkurEylem(d, veri, kim, bas, ctx);
    else if (ad === 'cek') { if (bas) d.ceken[kim.id] = 1; else delete d.ceken[kim.id]; }
    else if (ad === 'hop') d.hop[kim.id] = 1;
  },
  ayrildi(d, id) { delete d.vana[id]; delete d.ceken[id]; delete d.hop[id]; },

  adim(d, c, dt, ctx) {
    const H = ctx.oyuncular, n = H.length;
    if (d.asama === 'iz') { if (n && H.every(gecti)) { d.asama = 'park'; ctx.olay('acil'); ctx.konus('usta_cozuldu1'); } return; }
    if (d.asama === 'park') {
      parkurAdim(d, c, dt, ctx); const k = Object.keys(d.ceken).length; c.cek = sar(c.cek + (n && k >= n ? dt / 1.4 : -dt), 0, 1);
      if (c.cek >= 1) { d.asama = 'bin'; ctx.olay('tipa', { yer: [0, 1, ZIN - 2.4] }); ctx.konus('usta_kayik'); }
      return;
    }
    const binen = H.filter(o => o.zemin?.startsWith?.('kayik'));
    if (d.asama === 'bin') { c._bek = binen.length === n && n ? c._bek + dt : 0; if (c._bek > 1.1) { d.asama = 'yol'; ctx.olay('kalk'); } return; }
    if (d.asama === 'yol') kayikYuru(d, c, dt, ctx, binen, n);
  },
};

// ---------- kayık (yalnız kurucu) ----------
function kayikYuru(d, c, dt, ctx, binen, n) {
  const s = S(c.z), t = ctx.saat(); c._dok = Math.max(0, c._dok - dt);
  if (d.bat) { // can bitti: köpürerek batar, son şamandıradan çıkar
    c._bat -= dt; c.hiz *= Math.exp(-3 * dt); c.vx *= Math.exp(-3 * dt); c.z -= c.hiz * dt; c.hop += (-1.25 - c.hop) * (1 - Math.exp(-2.6 * dt));
    if (c._bat <= 0) { const bas = SAMANDIRA[d.sam]; c.z = Z(bas); c.x = 0; c.vx = c.hiz = 0; c._hv = 3; d.can = CAN; d.bat = 0; d.tekrar++; d.hop = {}; c.sup = 0; const P = parkuru(d); d.vur = d.vur.filter(i => P.E[i].s < bas); d.al = d.al.filter(i => P.A[i].s < bas); ctx.olay('bastan'); }
    return;
  }
  // ağırlık: güvertedekilerin ortalaması kayığı o yana iter
  let ort = 0; for (const o of binen) ort += sar((o.x - c.x) / (YARI * 0.55), -1, 1); ort = binen.length ? ort / binen.length : 0;
  const hava = s > YOL.uc && s < YOL.in, guc = hava ? 0.25 : s > YOL.kaydirak && s < YOL.dip ? 0.7 : 1; ort = sar(ort * 1.35, -1, 1) * guc; if (s > 486) ort = -c.x * 0.6;
  c.vx += (ort * 5.6 - c.vx) * (1 - Math.exp(-3.2 * dt)); c.x += c.vx * dt; const duvar = s > YOL.kaydirak - 6 && s < YOL.dip + 6 ? 4.2 : DUVAR;
  if (Math.abs(c.x) > duvar) { const y = Math.sign(c.x); if (c.vx * y > 2.2) ctx.olay('kiyi', { yer: [y * 8, W(s) + 0.4, c.z] }); c.x = y * duvar; c.vx *= -0.35; }
  c.hiz += (hizi(s) - c.hiz) * (1 - Math.exp(-(s > 476 ? 5 : 1.5) * dt)); c.z -= c.hiz * dt; c.yat += (sar(ort * 0.13 + c.vx * 0.008, -0.17, 0.17) - c.yat) * (1 - Math.exp(-5 * dt));
  c._hv += (-c.hop * 60 - c._hv * 5) * dt; c.hop += c._hv * dt;
  const ys = S(c.z), P = parkuru(d), kolay = d.tekrar > 1;
  if (!c._dok && !hava) for (let i = 0; i < P.E.length; i++) {
    const e = P.E[i]; if (Math.abs(e.s - ys) > BOYU + 1.6 || d.vur.includes(i) || kolay && i % 3 === 1) continue; const ex = engelX(e, t), dx = c.x - ex; if (Math.abs(dx) > YARI * 0.92 + e.r * 0.55 || Math.abs(e.s - ys) > BOYU + e.r * 0.7) continue;
    d.vur.push(i); d.can--; c._dok = 0.9; c.hiz *= 0.25; const y = Math.sign(dx || Math.sin(t * 9)) || 1; c.vx = y * 4.5; c._hv = 7; ctx.olay('carp', { i, y }); ctx.olay('savur', { id: '*', x: y * 1.4, y: 4.6, z: 1.6, sersem: 0.35 });
    if (d.can <= 0) { d.bat = 1; c._bat = 2; ctx.olay('batti'); if (!d.tekrar) ctx.konus('guguk_kayik2'); } else if (d.vur.length === 1) ctx.konus('guguk_kayik1'); break;
  }
  for (let i = 0; i < P.A.length; i++) { const a = P.A[i]; if (Math.abs(a.s - ys) > BOYU + 0.6 || Math.abs(a.x - c.x) > YARI + 0.7 || d.al.includes(i)) continue; d.al.push(i); ctx.olay('altin', { i }); if (d.al.length % 8 === 0 && d.can < CAN) { d.can++; ctx.olay('can'); } }
  for (let k = d.sam + 1; k < SAMANDIRA.length; k++) if (ys > SAMANDIRA[k]) { d.sam = k; d.can = Math.min(CAN, d.can + 1); ctx.olay('samandira', { k }); }
  // hop! herkes aynı anda zıplarsa kayık uçar
  if (s < 240 && Object.keys(d.hop).length) d.hop = {}; if (s < YOL.uc && ys >= YOL.uc) ctx.olay('ucus'); if (ys > YOL.uc + 5 && ys < YOL.in && c.sup < 1 && Object.keys(d.hop).length >= n) { if (!c.sup) { d.can = CAN; ctx.olay('superhop'); } c.sup = Math.min(1, c.sup + dt * 2.4); }
  if (s < YOL.in && ys >= YOL.in) { c._hv = -4; ctx.olay('indi'); } if (s < YOL.kaydirak && ys >= YOL.kaydirak) ctx.olay('dalis'); if (s < YOL.dip && ys >= YOL.dip) { c._hv = -5; ctx.olay('fisek'); }
  if (ys >= YOL.son - 0.15) { c.z = Z(YOL.son); c.hiz = c.vx = c.yat = c.hop = 0; d.asama = 'son'; ctx.olay('vardi'); ctx.konus('usta_cozuldu3'); }
}
let _pk = null, _pt = -1, _pn = 0; function parkuru(d) { if (_pt !== d.tohum || _pn !== d.kisi) { _pt = d.tohum; _pn = d.kisi; _pk = parkur(rasgele(d.tohum), d.kisi); } return _pk; }

// ---------- görevler ----------
function gorev(d, era, ctx) {
  const H = ctx.oyuncular, n = H.length, ben = ctx.ben, tek = n === 1, adi = o => o.ad || 'Arkadaşın';
  if (d.asama === 'iz') {
    const kim = izSahibi(era, H), onlar = H.filter(o => o.id !== ben.id && o.era === kim), rehber = H.find(o => o.id !== ben.id && izSahibi(o.era, H) === ben.era), bekleyen = onlar.filter(o => !gecti(o));
    if (gecti(ben)) {
      if (bekleyen.length) return { yazi: `Sen geçtin! Şimdi ${bekleyen.map(adi).join(' ve ')} için yolu tarif et`, yer: null, ipucu: 'Parlayan izler onun yolu. Ok, sıradaki karosunu gösterir.' };
      return { yazi: 'Bravo! Arkadaşların geçerken tezahürat yap', yer: null, bekle: true };
    }
    if (tek) return { yazi: `Bu izler senin değil: ${ZAMAN[kim]} zamanının! Oraya geç, izlerden yürü`, yer: null, ipucu: 'Karonun üstündeyken zaman değiştirebilirsin, o karo batmaz.' };
    const G = solukYeri(ben.z);
    return { yazi: onlar.length ? `İzler senin değil! ${bekleyen.length ? bekleyen.map(adi).join(' ve ') : 'Arkadaşın'} için tarif et, sen de tarifi dinle` : 'İzler senin değil! Tarifi dinle, karo karo ilerle', yer: G === 2 && ben.z < basZ(2) ? [0, 1, KIYI - 2] : null, ipucu: rehber ? `Senin yolunu ${adi(rehber)} görüyor. Sor: “Sola mı, ileri mi?”` : 'Yolunu arkadaşın görüyor. Ona sor!' };
  }
  if (d.asama === 'park') { // parkur, sonra hep birlikte zincir
    const g = parkurGorev(d, era, ctx, ben, H, adi); if (g) return g; if (H.some(o => o.z > ZIN + 0.3)) return { yazi: 'Arkadaşlarını bekle, tezahürat serbest!', yer: null, bekle: true };
    return { yazi: n > 1 ? 'Hep birlikte zinciri çekin! (basılı tut)' : 'Zinciri çek! (basılı tut)', yer: [0, 1.6, ZIN - 3.2] };
  }
  if (d.asama === 'bin') return ben.zemin?.startsWith?.('kayik') ? { yazi: 'Yerini al! Herkes binince kalkıyoruz', bekle: true } : { yazi: 'Sabun kayığına atla!', yer: [0, 1.4, Z0] };
  if (d.asama === 'yol') {
    const s = ctx.kayikS ?? 0; if (d.bat) return { yazi: 'Kayık köpük yuttu! Son şamandıradan devam' };
    if (s < 38) return { yazi: n > 1 ? 'Dümen sizsiniz! Hep birlikte sola koşun, sonra sağa' : 'Dümen sensin! Kayığın soluna koş, sonra sağına', ipucu: 'Kayık, üstündekilerin ağırlığı ne yandaysa oraya gider.' };
    if (s < 92) return { yazi: tek ? 'Engellerden kaç! Soluk olanlar öbür zamanlarda' : 'Engeli yalnız sen görüyorsun. Bağır: “Sola!” “Sağa!”', ipucu: 'Kayık her zamanın engeline çarpar.' };
    if (s > 226 && s < 272) return { yazi: 'HOP yazısında hep birlikte ZIPLAYIN!' }; if (s >= 272 && s < 296) return { yazi: 'Uçuyoruuuz!' }; if (s > 400 && s < 476) return { yazi: 'Gidere giriyoruz! TUTUNUUUN!' }; if (s >= 476) return { yazi: 'Kara göründü!' };
    return { yazi: tek ? 'Engellerden kaç, altın köpükleri topla' : 'Gördüğün engeli bağır! Altın köpükleri toplayın', ipucu: 'Sen yalnız kendi zamanının engellerini görürsün.' };
  }
  return { yazi: 'Kıyıya çık! Herkes kapıya', yer: [0, W(YOL.son) + 1.5, Z(YOL.kiyi + 8)] };
}

// ---------- sahne ----------
const MERMER = ['mermer', 'fayans', 'celik'], KENAR = [['seramik', '#1f6f7d'], ['seramik', '#e2473f'], ['krom', '#8fa6ff']], YUZ_RENK = ['#fbf1dc', '#ffffff', '#3a468c'], KOPUK_RENK = ['#eef1fb', '#ffffff', '#dcd6ff'], SU_RENK = ['#3f8f86', '#2fa9cf', '#3546c8'];
function kopukTopu(n, r1, r2, yer, era) { // instanced köpük baloncukları; yer(i, rnd) -> [x,y,z]
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), mat('kopuk', { renk: KOPUK_RENK[era] }), n), o = new THREE.Object3D(), rnd = rasgele(77 + n);
  for (let i = 0; i < n; i++) { const r = r1 + (r2 - r1) * rnd() ** 2; o.position.set(...yer(i, rnd)); o.scale.set(r, r * (0.75 + rnd() * 0.25), r); o.rotation.y = rnd() * 6; o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.receiveShadow = true; m.frustumCulled = false; return m;
}
function kur(B, ctx) {
  const v = { B, Z0, t: 0, izAnahtar: ['', '', ''], cok: new Map(), don: [], parca: [], uzakta: [], satir: new Set(), sonEra: -1, bagis: -1, duyuldu: -9, dolu: [0, 0, 0], kopukT: 0, uyari: 0 }, rnd = rasgele(5);
  B.dogus = ERALAR.map(() => [0, 0.1, 5.4]); B.dusmeY = -90; v.dekor = ERALAR.map(e => B.era(e).children[0]);

  // --- A: kıyı, karolar, adacıklar ---
  const zemin = (z1, z2, en, m, ek = {}) => B.kutu({ pos: [0, -2 + (ek.y || 0), (z1 + z2) / 2], boy: [en, 4, z1 - z2], mat: m, yuvar: 0.25, ...ek });
  zemin(9.5, -0.78, 15.6, MERMER); zemin(KIYI, -41.6, 15.6, MERMER); zemin(ZIN, Z0 + 3.45, 15.6, MERMER);
  for (const [z1, z2, no] of [[-8.42, -12.58, 1], [-22.72, -25.78, 2]]) { // sünger adacıklar
    zemin(z1, z2, 13.4, no === 1 ? [mat('havlu', { renk: '#c8553d' }), mat('kopuk', { renk: '#ffd23c' }), mat('plastik', { renk: '#6a4be0' })] : [mat('ahsap'), mat('kopuk', { renk: '#ff8fb1' }), mat('plastik', { renk: '#1f9fc4' })], { yuvar: 0.5 });
  }
  const G = new RoundedBoxGeometry(KARO, 0.46, KARO, 3, 0.1).translate(0, -0.02, 0), G2 = new RoundedBoxGeometry(KARO - 0.34, 0.3, KARO - 0.34, 3, 0.07).translate(0, 0.1, 0); v.karo = []; v.kenar = []; v.karoKati = [];
  for (const e of ERALAR) {
    const m = new THREE.InstancedMesh(G2, mat('seramik', { renk: YUZ_RENK[e] }), KARO_SAY), a = new THREE.InstancedMesh(G, mat(KENAR[e][0], { renk: KENAR[e][1] }), KARO_SAY); a.castShadow = m.receiveShadow = a.receiveShadow = true; m.frustumCulled = a.frustumCulled = false; a.instanceMatrix = m.instanceMatrix; v.karo[e] = m; v.karoKati[e] = []; B.era(e).add(m, a);
    IZGARA.forEach((g, gi) => { for (let i = 0; i < g.k * g.s; i++) { v.karoKati[e].push(B.kati({ era: e, pos: [karoX(gi, i), -0.25, karoZ(gi, i)], boy: [KARO, 0.5, KARO] })); m.setColorAt(g.bas + i, BEYAZ); } });
  }
  // köpük denizi ve kıyı tepeleri
    for (const e of ERALAR) { B.era(e).add(kopukTopu(90, 0.12, 0.5, (i, r) => { const y = r() < 0.5 ? -1 : 1; return [y * (5.2 + r() * 3.4) * (i % 3 ? 1 : 0.9), SU + 0.06, 0.5 - r() * 44]; }, e)); }
  for (let z = -0.5; z > Z0; z -= 41) { const z2 = Math.max(z - 41, Z0 + 2), g = denizGeo(-9, 9, z, z2); for (const e of ERALAR) { const m = new THREE.Mesh(g, mat('kopuk', { renk: KOPUK_RENK[e] })); m.position.y = SU; m.receiveShadow = true; B.era(e).add(m); v.parca.push({ m, z1: z, z2 }); } }
  const tepeZ = []; for (let z = 14; z > Z(410); z -= 42) tepeZ.push([z, Math.max(z - 42, Z(412))]); tepeZ.push([Z(475), Z(515)], [Z(515), Z(556)]);
  for (const [a, b] of tepeZ) { const g = tepeler(a, b); for (const e of ERALAR) { const m = new THREE.Mesh(g, mat('kopuk', { renk: KOPUK_RENK[e] })); m.receiveShadow = true; m.castShadow = false; B.era(e).add(m); v.parca.push({ m, z1: a, z2: b }); } }
  // levhalar: sol "bu izler senin değil", sağ "yolunu kim görüyor"
  v.levha = ERALAR.map(e => { const L = [new Levha(4.1, 2.5), new Levha(4.1, 2.5)]; for (const z of [-0.95, -12.2]) L.forEach((l, i) => { const g = new THREE.Group(), t = new THREE.Mesh(new RoundedBoxGeometry(4.4, 2.8, 0.22, 3, 0.12), mat(['ceviz', 'plastik', 'plastik'][e], { renk: [undefined, '#f4f6f8', '#1b2350'][e] ?? '#7a4526' })); t.castShadow = true; g.add(t); const p = i || z < -5 ? l.m.clone() : l.m; if (p !== l.m) p.userData = {}; p.position.set(0, 0, 0.125); g.add(p); for (const s of [-1.5, 1.5]) { const d = new THREE.Mesh(DIREK, mat(['pirinc', 'krom', 'krom'][e])); d.position.set(s, -1.9, -0.05); g.add(d); } g.position.set((z < -5 ? 6.9 : 6.3) * (i ? 1 : -1), z < -5 ? 2.2 : 2.3, z); g.scale.setScalar(z < -5 ? 0.78 : 0.8); g.rotation.y = i ? -0.32 : 0.32; B.era(e).add(g); }); return L; });
  // izler ve sıradaki karo oku
  v.iz = ERALAR.map(e => { const z = new Izler(); B.era(e).add(z.m); return z; }); v.ok = ERALAR.map(e => [0, 1].map(() => ERALAR.map(k => { const o = esya('ok_isareti', { renk: ERA_RENK[k] }); o.visible = false; B.era(e).add(o); return o; })));
  // tıpa
  v.tipa = B.esya('zincir_tipa', { pos: [0, 0, ZIN - 2.4], olcek: 1.35 }); v.tipaKati = B.kati({ tip: 'silindir', pos: [0, 0.34, ZIN - 2.4], boy: [2.9, 0.68, 2.9], r: 1.45 }); B.etkilesim({ pos: [0, 0.6, ZIN - 2.8], r: 3.5, tut: true, eylem: 'cek', yazi: 'Basılı tut: ÇEK!', kosul: d => d.asama === 'park' });
  for (const [i, z] of [[1, -10.5], [2, -24.25], [3, KIYI - 2]]) B.kontrol({ pos: [0, 1.5, z], boy: [16, 6, i === 3 ? 3.4 : 2.4], dogus: [0, 0.15, z] });
  parkurKur(B, v); susle(B, v, rnd);

  // --- B: nehir ---
  v.suMat = suMalzemesi('#2fa9cf', 3); for (let s = -3; s < 540; s += 60) { if (s > 536) break; const m = new THREE.Mesh(yuzey(aralik(-10, 10, 2.5), aralik(Z(s), Z(Math.min(s + 60, 540)), 1.2), (x, z) => W(S(z)) + SU), v.suMat); m.receiveShadow = true; B.kok.add(m); v.parca.push({ m, z1: Z(s), z2: Z(s + 60) }); }
  v.kayik = B.esya('sabun_kayigi', { pos: [0, GUVERTE - 0.8, Z0], secenek: { yelken: false } }); for (const g of v.kayik.gorseller) g.rotation.order = 'YXZ';
  v.guv = B.kati({ pos: [0, GUVERTE - 0.4, Z0], boy: [YARI * 2, 0.8, BOYU * 2], ad: 'kayik', kameraGec: true }); v.ray = [[-YARI - 0.1, 0, 0.3, BOYU * 2], [YARI + 0.1, 0, 0.3, BOYU * 2], [0, -BOYU - 0.1, YARI * 2, 0.3], [0, BOYU + 0.1, YARI * 2, 0.3]].map(([x, z, w, l], i) => { const k = B.kati({ pos: [x, GUVERTE + 0.75, Z0 + z], boy: [w, 1.5, l], ad: 'kayik_' + i, kameraGec: true }); k.kx = x; k.kz = z; k.acik = false; return k; });
  v.top = ERALAR.map(e => [0, 1, 2, 3, 4].map(i => { const o = new THREE.Mesh(TOP, mat('kopuk')); o.position.set((i - 2) * 0.62, 1.02, -2.75); o.castShadow = true; v.kayik.gorseller[e].add(o); return o; })); // güvertedeki beş köpük = can
  v.yon = ERALAR.map(e => { const o = new THREE.Mesh(OK, new THREE.MeshBasicMaterial({ color: '#ffd23c' })); o.rotation.x = -Math.PI / 2; o.position.set(0, 0.85, -1.95); v.kayik.gorseller[e].add(o); return o; });
  for (const e of ERALAR) [['SOL', -1.5], ['SAĞ', 1.5]].forEach(([y, x]) => { const l = new Levha(1, 0.5, { w: 128 }); l.yaz([{ y: 0.55, boy: 300, renk: '#c8386f', yazi: y }]); l.m.rotation.x = -Math.PI / 2; l.m.position.set(x, 0.86, -1.95); v.kayik.gorseller[e].add(l.m); });
  nehirKur(B, v, ctx); return v;
}
const BEYAZ = new THREE.Color('#ffffff'), DIREK = new THREE.CylinderGeometry(0.1, 0.1, 1.9, 12), TOP = new THREE.IcosahedronGeometry(0.3, 3), OK = (() => { const s = new THREE.Shape(); s.moveTo(0, 0.55); s.lineTo(0.6, -0.1); s.lineTo(0.25, -0.1); s.lineTo(0.25, -0.5); s.lineTo(-0.25, -0.5); s.lineTo(-0.25, -0.1); s.lineTo(-0.6, -0.1); s.closePath(); return new THREE.ShapeGeometry(s); })();

// Köpük tepelerine yarı gömülü dev berber eşyaları (her zamana ayrı), kıyı köpükleri, şamandıralar
const SUS = [
  [['sise_kolonya', 2], ['firca_dev', 2], ['krem_kutusu', 2.2], ['radyo', 1.6], ['ustura', 1.5, { poz: 'dik' }], ['pudra', 2.1], ['saksi', 1.5], ['tavla', 1.3]],
  [['sprey', 1.9], ['sabun', 2.4, { renk: '#8fd3ff' }], ['tup_tv', 1.2], ['kalem_kutu', 1.9], ['havlu_yigini', 1.7], ['sprey', 1.8, { renk: '#ffc42e' }], ['firca_dev', 1.9], ['takvim', 1.7]],
  [['firca_dev', 2], ['zaman_tupu', 1.3], ['sprey', 1.9, { renk: '#8e4fd6' }], ['ayna_ayakli', 1.9], ['berber_diregi', 1.4], ['lazer_alici', 1.7], ['sise_kolonya', 1.9, { cesit: 2 }], ['makas_dev', 1.3, { poz: 'dik' }]],
];
function susle(B, v, rnd) {
  let i = 0; for (let z = -4; z > Z(YOL.son); z -= z > Z0 ? 11 : 13) for (const y of [-1, 1]) {
    const s = S(z); i++; if (s > 262 && s < 296 || s > YOL.kaydirak - 14 && s < YOL.dip + 6) continue;
    for (const e of ERALAR) { const [ad, olcek, ek] = SUS[e][(i * 3 + e) % 8], x = y * (11.6 + rnd() * 3.4), zz = z - rnd() * 6, p = B.esya(ad, { era: e, pos: [x, tepeY(x, zz) - 0.35 * olcek, zz], donus: -y * (0.5 + rnd() * 0.7), olcek, secenek: ek, golge: false }), o = p.mesh; o.rotation.order = 'YXZ'; o.rotation.z = -y * (0.08 + rnd() * 0.22); o.rotation.x = (rnd() - 0.5) * 0.25; (v.uzakta ||= []).push({ o, z: zz, u: 72 }); if (o.userData.parca?.don) v.don.push(o.userData.parca.don); }
  }
  for (let s = S(-42); s < YOL.son + 16; s += 40) { if (s > YOL.kaydirak - 30 && s < YOL.dip) continue; const m = kopukTopu(64, 0.25, 1.05, (i, r) => { const z = Z(s) - r() * 40, x = (i % 2 ? 1 : -1) * (8.1 + r() * 1.5); return [x, W(S(z)) + SU - 0.1, z]; }, 1); B.kok.add(m); v.parca.push({ m, z1: Z(s), z2: Z(s) - 40 }); }
  for (const s of SAMANDIRA.slice(1)) for (const x of [-7.4, 7.4]) { const p = B.esya('kontrol_noktasi', { pos: [x, W(s) + SU, Z(s)], olcek: 1.5 }); p.gorseller.forEach(o => { v.uzakta.push({ o, z: Z(s), u: 80 }); v.don.push(o.userData.parca.don); (v.bayrak ||= []).push({ o, no: SAMANDIRA.indexOf(s) }); }); }
  for (const [s, x, yazi, alt] of [[8, -8.6, 'AĞIRLIĞINLA SÜR', 'hep birlikte sola, hep birlikte sağa'], [40, 8.6, 'GÖREN BAĞIRSIN!', 'öbür zamanların engelini göremezsin'], [222, -8.6, 'HOP’A HAZIRLAN', 'aynı anda zıplayan uçar'], [398, 8.6, 'GİDER 20 ADIM', 'cam açmayın']]) { const p = B.esya('tabela', { pos: [x, W(s) - 0.4, Z(s)], donus: x < 0 ? 0.35 : -0.35, olcek: 1.5, secenek: { yazi, alt, en: 4.6, yuk: 1.7, direk: true } }); for (const o of p.gorseller) v.uzakta.push({ o, z: Z(s), u: 80 }); }
}

const HAYALET = ERALAR.map(e => () => mat('hologram', { renk: ERA_RENK[e], isima: 1.5 }));
function engelEsya(e, k) { const [ad, olcek, ek] = TUR[e.era][e.tur], o = esya(ad, { era: k, ...ek }); o.scale.setScalar(olcek); return o; }
function nehirKur(B, v, ctx) {
  // rampa: dev sabun kalıbı
  const rg = yuzey(aralik(-8.6, 8.6, 4.3), [...aralik(Z(YOL.rampa), Z(YOL.uc), 0.8)], (x, z) => Y(Math.min(S(z), YOL.uc - 0.01)) + GUVERTE - 0.78), yan = yuzey([-8.6, 0, 8.6], [Z(YOL.uc), Z(YOL.uc) - 0.6], (x, z) => z < Z(YOL.uc) - 0.3 ? -5 : Y(YOL.uc - 0.01) + GUVERTE - 0.78);
  for (const g of [rg, yan]) { const m = new THREE.Mesh(g, mat('sabun', { renk: '#ffd76a', ikiYuz: true })); m.castShadow = m.receiveShadow = true; B.kok.add(m); }
  // 3-2-1-HOP kapıları
  [['3', 240], ['2', 247.5], ['1', 255], ['HOP!', 263]].forEach(([y, s], i) => { const l = new Levha(i === 3 ? 7 : 4, 3.4, { w: 512, ikiYuz: true }); l.yaz([{ y: 0.55, boy: i === 3 ? 250 : 480, renk: i === 3 ? '#ffd23c' : '#ffffff', kenar: '#c8386f', yazi: y }]); l.m.material.color.setScalar(1.7); l.m.position.set(0, Y(s) + 6.2, Z(s)); B.kok.add(l.m); v.uzakta.push({ o: l.m, z: Z(s), u: 60 }); for (const e of ERALAR) for (const x of [-8.3, 8.3]) { const d = B.esya('berber_diregi', { era: e, pos: [x, Y(s) - 0.8, Z(s)], olcek: 1.15, secenek: { yuk: 6 } }); v.don.push(d.mesh.userData.parca.don); v.uzakta.push({ o: d.mesh, z: Z(s), u: 75 }); } });
  // iki dev musluk ve su perdeleri
  const sm = selaleMalzemesi('#8fdcff'), sg = new THREE.CylinderGeometry(0.75, 1.15, 11, 20, 8, true); for (const x of [-1, 1]) { for (const e of ERALAR) { const m = B.esya('musluk', { era: e, pos: [x * 13.5, 0.4, Z(279)], donus: -x * Math.PI / 2, olcek: 2.1 }); v.uzakta.push({ o: m.mesh, z: Z(279), u: 90 }); } const s = new THREE.Mesh(sg, sm); s.position.set(x * 7.2, 1, Z(279)); B.kok.add(s); v.uzakta.push({ o: s, z: Z(279), u: 90 }); }
  // giderin içi
  const bg = boru(), halka = new THREE.TorusGeometry(8.9, 0.22, 8, 40), H = new THREE.Object3D(), yuz = new THREE.RingGeometry(9, 34, 48, 1);
  for (const e of ERALAR) {
    const m = new THREE.Mesh(bg, mat(['bakir', 'seramik', 'celik'][e], { ikiYuz: true, renk: ['#c9794c', '#bfe6ee', '#39458f'][e] })); B.era(e).add(m); v.parca.push({ m, z1: Z(YOL.kaydirak), z2: Z(YOL.dip) });
    const h = new THREE.InstancedMesh(halka, mat('neon', { renk: ERA_RENK[e], isima: 2.2 }), 8); for (let i = 0; i < 8; i++) { const s = YOL.kaydirak + 2 + i * 8.2; H.position.set(0, W(s) + 2.6, Z(s)); H.scale.set(1, 0.92, 1); H.updateMatrix(); h.setMatrixAt(i, H.matrix); } h.frustumCulled = false; B.era(e).add(h); v.parca.push({ m: h, z1: Z(YOL.kaydirak), z2: Z(YOL.dip) });
    for (const s of [YOL.kaydirak - 2.2, YOL.dip + 3.2]) { const q = new THREE.Mesh(yuz, mat(['pirinc', 'krom', 'krom'][e], { ikiYuz: true })); q.position.set(0, W(s) + 2.6, Z(s)); q.scale.y = 0.92; B.era(e).add(q); v.parca.push({ m: q, z1: Z(s) + 1, z2: Z(s) - 1 }); }
  }
  // varış kıyısı
  const yk = W(YOL.son), zk = Z(YOL.kiyi); B.kutu({ pos: [0, yk - 2, zk - 8], boy: [17, 4, 16], mat: MERMER, yuvar: 0.25 }); v.kapi = ERALAR.map(e => B.esya('kapi', { era: e, pos: [0, yk, zk - 15], olcek: 1.25, secenek: { yazi: 'DUVAR SAATİ' } }));
  B.kontrol({ pos: [0, yk + 2, zk - 5], boy: [16, 8, 8], dogus: [0, yk + 0.15, zk - 4] }); B.cikis({ pos: [0, yk + 2.5, zk - 11], boy: [17, 8, 8.5], kosul: d => d.asama === 'son' }); B.bolge({ pos: [0, -5, (Z0 + Z(YOL.son)) / 2 - 2], boy: [60, 80, YOL.son + 6], kamera: { mesafe: 10.4 } });
  // engeller: gerçekleri kendi zamanında, ışıktan silüetleri öbürlerinde
  v.engelAl = d => { const P = parkuru(d); if (v.pk === P) return; v.pk = P; for (const q of [...(v.engel || []), ...(v.altin || [])]) for (const o of q.o) o?.removeFromParent();
    v.engel = P.E.map(e => ({ uc: 99, o: ERALAR.map(k => { const o = engelEsya(e, e.era); if (k !== e.era) { const m = HAYALET[e.era](); o.traverse(c => { if (c.isMesh) { c.material = m; c.castShadow = false; } }); } else o.traverse(c => { if (c.isMesh && !c.material.transparent) c.castShadow = true; }); o.visible = false; B.era(k).add(o); return o; }) }));
    v.altin = P.A.map(a => { const o = new THREE.Mesh(ALTIN, mat('altin', { isima: 0.35 })); o.visible = false; B.kok.add(o); return { o: [o] }; }); };
  // hız okları
  const og = OK.clone().rotateX(-Math.PI / 2), om = new THREE.InstancedMesh(og, new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: 0.85 }), 24); for (let i = 0; i < 24; i++) { const r = i / 3 | 0, s = (r < 4 ? 206 + r * 9 : 396 + (r - 4) * 4); H.position.set((i % 3 - 1) * 4.3, W(s) + SU + 0.08, Z(s)); H.scale.setScalar(2.1); H.updateMatrix(); om.setMatrixAt(i, H.matrix); } om.frustumCulled = false; B.kok.add(om); v.parca.push({ m: om, z1: Z(200), z2: Z(420) });
}
const ALTIN = new THREE.IcosahedronGeometry(0.55, 2);

// ---------- her kare (herkes) ----------
const P3 = new THREE.Object3D(), C1 = new THREE.Color(), LIT = ERA_RENK.map(r => new THREE.Color(r)), yeniYol = [];
const cal = (ctx, ad, ek) => ctx.ses.cal(ad, ek);
function karoCok(v, e, k, ctx) { if (v.cok.has(e * 100 + k)) return; v.cok.set(e * 100 + k, 0); v.karoKati[e][k].acik = false; }

function guncelle(v, d, c, dt, t, ctx) {
  const ben = ctx.ben, H = ctx.oyuncular, era = ctx.era, B = v.B, s = ctx.kayikS = S(c.z); v.t = t; const yolda = d.asama !== 'iz' && d.asama !== 'park'; v.d = d; v.c = c;
  if (v.sonEra !== era) { // zaman değişti: altındaki karo bu seferlik batmaz
    const g = izgaraBul(ben.z), i = g < 0 ? -1 : karoBul(g, ben.x, ben.z); v.bagis = i < 0 ? -1 : IZGARA[g].bas + i; v.sonEra = era; v.suMat.color.set(SU_RENK[era]); v.suMat.userData.u.uKopuk.value.set(KOPUK_RENK[era]);
  }
  // görünür dilimler (uzak nehir çizilmez)
  for (const p of v.parca) p.m.visible = p.z1 > ben.z - 105 && p.z2 < ben.z + 26; for (const p of v.uzakta) p.o.visible = p.z > ben.z - p.u && p.z < ben.z + 14;
  dusenler(v, ctx, ben); if (ben.z > KIYI - 9 || d.asama === 'iz') izleriGuncelle(v, d, c, dt, t, ctx, ben, H, era); parkurGuncelle(v, d, c, dt, t, ctx, ben); zincir(v, d, c, t, ctx, H, era);
  for (const m of v.dekor) if (m) { m.position.z = -dekorZ(ben.z); m.position.y = dekorY(Math.max(0, S(ben.z))); }
  kayigiGuncelle(v, d, c, dt, t, ctx, ben, H, era, s, yolda);
  for (const g of v.don) if (g) g.rotation.y = t * 1.6;
}

function izleriGuncelle(v, d, c, dt, t, ctx, ben, H, era) {
  // yerel oyuncu hangi karoda?
  const g = izgaraBul(ben.z), i = g < 0 || ben.y > 0.14 || ben.y < -0.16 ? -1 : karoBul(g, ben.x, ben.z), k = i < 0 ? -1 : IZGARA[g].bas + i;
  if (v.bagis >= 0) { const q = g < 0 ? -1 : karoBul(g, ben.x, ben.z); if ((q < 0 ? -1 : IZGARA[g].bas + q) !== v.bagis) v.bagis = -1; }
  if (k >= 0 && k !== v.bagis && ben.yerde && !ben.ucuyor) {
    if (!d.yol[era][g].includes(i)) { if (!v.cok.has(era * 100 + k)) { karoCok(v, era, k, ctx); v.benCok = era * 100 + k; ctx.eylem('cok', { g, i }); cal(ctx, 'pirt', { ses: 0.9, perde: 0.8 + Math.random() * 0.5 }); ctx.efekt('kopuk', [karoX(g, i), 0, karoZ(g, i)]); ctx.grafik.sarsinti(0.25); } }
    else if (k !== v.sonKaro) { v.sonKaro = k; const sira = d.yol[era][g].indexOf(i); cal(ctx, 'dogru', { ses: 0.55, perde: 0.8 + sira * 0.06 }); ctx.efekt('parilti', [karoX(g, i), 0.1, karoZ(g, i)], AZ); if (!d.acik[era].includes(k)) ctx.eylem('dogru', { g, i }); }
  }
  // karolara basmadan karşıya uçan faul alır
  if (ben.yerde && !ben.ucuyor) {
    const yer = ben.z > basZ(0) - 2.2 ? 0 : ben.z < KIYI + 0.1 ? 3 : g >= 0 ? -1 : ben.z > -18 ? 1 : 2; if (k >= 0 && k !== v.bagis) v.satir.add(g * 10 + Math.floor(i / IZGARA[g].k));
    if (yer >= 0 && yer !== v.yer) { if (v.yer !== undefined && yer === v.yer + 1 && !v.gecildi?.[yer] && v.satir.size < 2) { cal(ctx, 'duduk'); ctx.ui.bildirim('FAUL! Uçmak yok, karolara basarak geç'); ctx.ucur(0, 0.1, basZ(v.yer), 1.1, 4); v.satir.clear(); } else { (v.gecildi ||= {})[yer] = 1; v.yer = yer; v.satir.clear(); } }
  }
  // karolar
  const M = v.karo[era], ac = d.acik[era];
  for (const [q, u] of v.cok) { const n = u + dt; if (n > 2.9) { v.cok.delete(q); v.karoKati[q / 100 | 0][q % 100].acik = true; } else v.cok.set(q, n); }
  for (let gi = 0; gi < 3; gi++) for (let j = 0; j < IZGARA[gi].k * IZGARA[gi].s; j++) {
    const q = IZGARA[gi].bas + j, u = v.cok.get(era * 100 + q), bas = q === k ? 1 : 0; let y = -0.25 - bas * 0.05, ez = 0;
    if (u !== undefined) { y -= u < 2.4 ? Math.min(2, u * u * 26) : 2 * (1 - yum(2.4, 2.9, u)); ez = u < 0.5 ? Math.sin(u * 40) * 0.12 : 0; }
    P3.position.set(karoX(gi, j), y, karoZ(gi, j)); P3.rotation.set(ez, 0, ez); P3.scale.setScalar(1); P3.updateMatrix(); M.setMatrixAt(q, P3.matrix); const yanik = ac.includes(q); C1.copy(BEYAZ); if (yanik) C1.lerp(LIT[era], 0.72).multiplyScalar(1.25 + 0.2 * Math.sin(t * 3 + q)); M.setColorAt(q, C1);
  } M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true;
  // kimin izini görüyorum
  const kim = izSahibi(era, H), anahtar = kim + '|' + JSON.stringify(d.yol[kim]); if (v.izAnahtar[era] !== anahtar) {
    v.izAnahtar[era] = anahtar; v.iz[era].renk(ERA_RENK[kim]); yeniYol.length = 0; d.yol[kim].forEach((Y, gi) => { const L = Y.map(j => ({ x: karoX(gi, j), y: 0.05, z: karoZ(gi, j) })); L.unshift({ x: L[0].x, y: 0.05, z: basZ(gi) - 0.35 }); yeniYol.push(L); }); v.iz[era].kur(yeniYol);
  }
  let no = 0; const oklar = v.ok[era]; for (const L of oklar) for (const o of L) o.visible = false; let ad = '';
  for (const o of H) { if (o.era !== kim || o.id === ben.id) continue; ad ||= o.ad; if (no > 1 || gecti(o)) continue; const gg = izgaraBul(o.z), G = gg < 0 ? solukYeri(o.z) : gg, Y = d.yol[kim][G]; let j = gg < 0 ? 0 : Y.indexOf(karoBul(G, o.x, o.z)) + 1; if (gg < 0 && o.z < basZ(G) - ARA) continue; if (j >= Y.length) continue; const w = oklar[no++][kim]; w.visible = true; w.position.set(karoX(G, Y[j]), 0.85 + Math.abs(Math.sin(t * 4)) * 0.35, karoZ(G, Y[j])); w.rotation.y = t * 1.5; }
  // levhalar
  const L = v.levha[era], tek = H.length === 1, zr = ['#fff0cf', '#ffffff', '#0d1538'][era], yr = ['#5a2410', '#2a2f3a', '#dff6ff'][era], rh = H.find(o => o.id !== ben.id && izSahibi(o.era, H) === era);
  L[0].yaz([{ y: 0.2, boy: 82, renk: yr, yazi: 'BU İZLER' }, { y: 0.5, boy: 112, renk: '#e5262f', yazi: 'SENİN DEĞİL!' }, { y: 0.82, boy: 74, renk: ['#c26a00', '#e0392c', '#0a93c4'][kim], yazi: (ad ? ad + ' ' : '') + '(' + ZAMAN[kim] + ')' }], { zemin: zr });
  L[1].yaz(tek ? [{ y: 0.22, boy: 70, renk: yr, yazi: 'ZAMAN DEĞİŞTİR,' }, { y: 0.5, boy: 84, renk: '#e5262f', yazi: 'İZİ EZBERLE,' }, { y: 0.8, boy: 70, renk: yr, yazi: 'SONRA YÜRÜ!' }] : [{ y: 0.2, boy: 74, renk: yr, yazi: 'SENİN YOLUNU' }, { y: 0.5, boy: 104, renk: rh ? ['#c26a00', '#e0392c', '#0a93c4'][rh.era] : '#e5262f', yazi: rh?.ad || 'ARKADAŞIN' }, { y: 0.82, boy: 80, renk: yr, yazi: 'GÖRÜYOR. SOR!' }], { zemin: zr });
}
const AZ = { n: 6 }, COK = { n: 26, hiz: 1.3 }, DAMLA = { n: 2, hiz: 0.8 };

function zincir(v, d, c, t, ctx, H, era) {
  v.tipaKati.acik = d.asama === 'iz' || d.asama === 'park'; const cek = c.cek, tp = v.tipa.mesh && v.tipa.gorseller[era]; if (tp) { tp.position.y = cek * 0.5; tp.rotation.z = c.cek > 0.02 && c.cek < 1 ? Math.sin(t * 38) * 0.05 * c.cek : 0; tp.visible = d.asama === 'iz' || d.asama === 'park'; }
  const n = Object.keys(d.ceken).length; if (d.asama === 'park' && n) { v.bar = 1; ctx.ui.ilerleme(n < H.length ? n / H.length * 0.3 : 0.3 + c.cek * 0.7, n < H.length ? `Zincirde ${n}/${H.length} kişi. Herkes lazım!` : 'ÇEEEK!'); } else if (v.bar === 1) { v.bar = 0; ctx.ui.ilerleme(null); }
}
// köpüğe düştü: "blup" ve son güvenli yere geri fırlatma
function dusenler(v, ctx, ben) {
  if (!(ben.z > Z0 + 3.2) || ben.y > SU - 0.75 || ben.ucuyor || v.t - v.duyuldu < 0.3) return; v.duyuldu = v.t; v.sonKaro = -1; v.dusus = (v.dusus || 0) + 1; v.satir.clear();
  const [z, y] = ben.z < KIYI ? KON[ben.z < ZIN ? 7 : v.p.kon] : [basZ(solukYeri(ben.z)), 0]; ctx.ses.cal('sicrama'); ctx.efekt('kopuk', [ben.x, SU, ben.z], COK); ctx.ucur(sar(ben.x, -3, 3) * 0.5, y + 0.1, z, 0.75 + Math.abs(ben.z - z) * 0.035, 3.4);
}
function kayigiGuncelle(v, d, c, dt, t, ctx, ben, H, era, s, yolda) {
  const yol = d.asama === 'yol', y = Y(s, c.sup || 0) + c.hop + Math.sin(t * 1.7) * 0.05 * (yol ? 1 : 0.6), egim = (Y(s + 0.6, c.sup || 0) - Y(s - 0.6, c.sup || 0)) / 1.2, ex = -c.yat + Math.sin(t * 1.3) * 0.012, ez = -sar(egim + (v.burun || 0), -0.6, 0.6);
  // güverte ve küpeşte
  v.guv.ex = ex; v.guv.ez = ez; v.guv.tasi(c.x, y + GUVERTE - 0.4, c.z); const kapali = yol || d.asama === 'bin' && ben.zemin === 'kayik' && H.every(o => o.zemin?.startsWith?.('kayik')); for (const k of v.ray) { k.acik = kapali; k.tasi(c.x + k.kx, y + GUVERTE + 0.75 + k.kx * ex + k.kz * ez, c.z + k.kz); }
  const g = v.kayik.gorseller[era]; g.position.set(c.x, y + GUVERTE - 0.8, c.z); g.rotation.set(-Math.atan(ez), -c.vx * 0.012, Math.atan(ex));
  for (let i = 0; i < 5; i++) { const o = v.top[era][i], h = i < d.can ? 1 : 0.001, q = o.scale.x + (h - o.scale.x) * Math.min(1, dt * 9); o.scale.setScalar(q); o.visible = q > 0.02; }
  const ok = v.yon[era], a = sar(-c.vx / 4.5, -1, 1); ok.rotation.z = a * 1.35; ok.scale.setScalar(0.9 + Math.abs(a) * 0.5);
  v.engelAl(d); if (!yolda) return;
  // köpüğe düşen ya da geride kalan kayığa geri fırlar
  v.geride = yol && Math.abs(ben.z - c.z) > 9 ? (v.geride || 0) + dt : 0;
  if (!ben.ucuyor && v.t - v.duyuldu > 0.25 && (yol ? ben.y < y - 1.7 && Math.abs(ben.z - c.z) < 9 || v.geride > 0.2 : ben.z < Z0 + 3.4 && ben.y < y - 1.7)) { v.duyuldu = v.t; if (d.asama === 'son' && ben.z < Z(YOL.son) - 2) ctx.ucur(0, W(YOL.son) + 0.2, Z(YOL.kiyi + 3), 0.8, 3); else ctx.ucur(0, 0.5, 0.8, 0.7, 2.4, v.guv); cal(ctx, 'kopuk'); ctx.efekt('kopuk', [ben.x, y - 0.6, ben.z], COK); }
  if (yol) { if (v.bar !== 2 || v.sonCan !== d.can) { v.bar = 2; v.sonCan = d.can; ctx.ui.ilerleme(d.can / CAN, 'Kayık köpüğü'); } } else if (v.bar === 2) { v.bar = 0; ctx.ui.ilerleme(null); }
  if (d.asama === 'son') for (const k of v.kapi) k.mesh.userData.ac?.(v.kapiA = Math.min(1, (v.kapiA || 0) + dt * 0.4));
  const mz = yol ? 'kayik' : 'ana'; if (v.muz !== mz) { v.muz = mz; ctx.ses.muzik(mz); if (yol) v.suSes ||= ctx.ses.dongu('kayik_su', { ses: 0 }); else { v.suSes?.durdur(); v.suSes = null; } } if (v.suSes) v.suSes.ses(sar(c.hiz / 14, 0, 0.8));
  for (const b of v.bayrak) b.o.userData.bayrak?.(d.sam >= b.no ? 1 : 0);
  // hop
  if (s > 246 && s < YOL.uc + 6 && yol) { if (!ben.yerde && v.yerdeydi && !v.hopladi) { v.hopladi = true; ctx.eylem('hop'); } } else v.hopladi = false; v.yerdeydi = ben.yerde;
  // iz köpüğü
  if (yol && c.hiz > 1 && (v.kopukT -= dt) < 0 && !(s > YOL.uc && s < YOL.in)) { v.kopukT = 0.09; for (const q of [-1, 1]) ctx.efekt('kopuk', [c.x + q * 2.5, y - 0.35, c.z - 2.2 + Math.random() * 1.5], DAMLA); }
  // kimler hangi zamanda
  v.dolu[0] = v.dolu[1] = v.dolu[2] = 0; for (const o of H) v.dolu[o.era]++;
  const P = v.pk, kolay = d.tekrar > 1;
  for (let i = 0; i < P.E.length; i++) {
    const e = P.E[i], q = v.engel[i], vur = d.vur.includes(i); if (q.uc < 90) q.uc += dt; const ucan = q.uc < 1.5, yakin = e.s > s - 9 && e.s < s + 78 && yol;
    for (let k = 0; k < 3; k++) {
      const o = q.o[k]; if (k !== era) { o.visible = false; continue; } const benim = k === e.era; let g = yakin && (ucan || !vur && !(kolay && i % 3 === 1)); if (!benim && !ucan) g &&= ctx.eralar.includes(e.era) && !v.dolu[e.era]; o.visible = g; if (!g) continue;
      const x = engelX(e, t), su = W(e.s) + SU, ucar = e.era === 2, z = Z(e.s); o.rotation.set(0, e.era === 1 ? Math.PI + Math.sin(t + i) * 0.4 : Math.sin(t * 0.7 + i) * 0.5, Math.sin(t * 1.6 + i) * 0.07); o.position.set(x, su + (ucar ? 0.55 + Math.sin(t * 2.2 + i) * 0.18 : -0.12 + Math.sin(t * 1.7 + i) * 0.08), z);
      if (ucan) { const u = q.uc; o.position.x += q.yon * u * 7; o.position.y += u * 13 - u * u * 11; o.position.z -= u * 9; o.rotation.x = u * 9; o.rotation.z = u * 7; }
      if (o.userData.parca?.pervane) o.userData.parca.pervane.rotation.y = t * 25;
    }
  }
  for (let i = 0; i < P.A.length; i++) { const a = P.A[i], o = v.altin[i].o[0]; if (o.visible = yol && a.s > s - 6 && a.s < s + 70 && !d.al.includes(i)) { o.position.set(a.x, (a.hava ? Y(a.s, 0.3) + 1.3 : W(a.s) + 0.45) + Math.sin(t * 3 + i) * 0.12, Z(a.s)); o.rotation.y = t * 2 + i; } }
}

// ---------- tek seferlik efektler (herkes) ----------
function olay(ad, w, ctx, v) {
  if (!v) return; const c = v.c, G = ctx.grafik, on = () => [c.x, Y(S(c.z)) + 0.3, c.z - 3];
  switch (ad) {
    case 'cok': { const k = IZGARA[w.g].bas + w.i; if (w.id === ctx.ben.id) break; karoCok(v, w.e, k, ctx); const p = [karoX(w.g, w.i), 0, karoZ(w.g, w.i)]; cal(ctx, 'pirt', { ses: 0.6, yer: new ctx.V(...p) }); ctx.efekt('kopuk', p); break; }
    case 'acil': cal(ctx, 'kapi'); ctx.ui.bildirim('Herkes geçti! Parkur kapısı açıldı'); ctx.efekt('konfeti', [0, 3, KIYI - 4]); break;
    case 'vana': cal(ctx, 'vana'); break;
    case 'tipa': cal(ctx, 'tipa'); G.sarsinti(0.7); ctx.efekt('kopuk', w.yer, { n: 50, hiz: 1.8 }); ctx.efekt('konfeti', w.yer); ctx.ui.ilerleme(null); v.bar = 0; ctx.ui.bildirim('Tıpa çıktı! Kayığa!'); break;
    case 'kalk': cal(ctx, 'duduk'); ctx.ui.bildirim('Demir alındı! Ağırlığınızla yön verin'); G.sarsinti(0.3); break;
    case 'carp': { const e = v.pk.E[w.i]; v.engel[w.i].uc = 0; v.engel[w.i].yon = -w.y; const p = [e.x, W(e.s) + 0.8, Z(e.s)]; ctx.efekt('su', p, { n: 26, hiz: 1.5 }); ctx.efekt('kopuk', p); cal(ctx, ['dans_vur', 'ordek', 'patlama'][e.era], { ses: 0.8 }); if (e.era !== ctx.era) ctx.ui.bildirim(`${NEREDE[e.era]} engel vardı! Orayı gören bağırsın`); break; }
    case 'kiyi': ctx.efekt('kopuk', w.yer); cal(ctx, 'kopuk', { ses: 0.6 }); break;
    case 'altin': { const a = v.pk.A[w.i]; ctx.efekt('parilti', [a.x, W(a.s) + 1, Z(a.s)]); cal(ctx, 'topla', { ses: 0.7, perde: 0.9 + (v.d.al.length % 8) * 0.07 }); break; }
    case 'can': cal(ctx, 'can'); ctx.ui.bildirim('+1 köpük!'); break;
    case 'samandira': cal(ctx, 'can'); ctx.efekt('konfeti', on(), { n: 30 }); ctx.ui.bildirim('Şamandıra! Kayıt noktası'); break;
    case 'batti': cal(ctx, 'batis'); ctx.ui.bildirim('Köpük bitti, batıyoruz!'); G.sarsinti(0.8); break;
    case 'bastan': G.parlat('#ffffff', 1.6); cal(ctx, 'kopuk'); break;
    case 'ucus': cal(ctx, 'ucus'); break;
    case 'superhop': ctx.ui.bildirim('SÜPER HOP! Köpük fullendi'); ctx.efekt('konfeti', on()); cal(ctx, 'bulmaca_cozuldu'); break;
    case 'indi': G.sarsinti(0.6); cal(ctx, 'su_sicrama'); ctx.efekt('su', on(), { n: 60, hiz: 2 }); ctx.efekt('kopuk', on(), COK); ctx.savur(0, 3.4, 0, 0); break;
    case 'dalis': cal(ctx, 'ucus'); G.sarsinti(0.4); cal(ctx, 'guguk_kahkaha', { ses: 0.8, gecikme: 0.4 }); break;
    case 'fisek': G.parlat('#dff6ff', 1.1); G.sarsinti(0.8); cal(ctx, 'su_sicrama'); ctx.efekt('su', on(), { n: 80, hiz: 2.4 }); ctx.efekt('konfeti', on()); ctx.savur(0, 5, 0, 0); break;
    case 'vardi': cal(ctx, 'bulmaca_cozuldu'); ctx.efekt('konfeti', on()); ctx.ui.bildirim('Kara! Kara göründü!'); break;
  }
}
