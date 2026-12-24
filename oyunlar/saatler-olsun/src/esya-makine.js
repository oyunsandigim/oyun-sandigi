// Oynanış eşyaları 2: makineler, büyük yapılar, saat parçaları, köpük ve su
import * as THREE from 'three';
import {
  PI, TAU, RENK, ERA_RENK, rastgele, yakici, torna, sil, halka, kutu, kutuT, ekstrude, tup, simit, kure, duzlem, bant, disk, eg, matris,
  yuvarlakKare, cokgen, daireDelik, daireSekil, disliSekil, svgSekil, kopukGeo, etiket, yaz, rr, susluCerceve, simgeCiz, birlestir,
} from './esya-arac.js';
import { tusBasi, tarakYap, vida, bilezik, serit } from './esya-oyun.js';

const sin = Math.sin, cos = Math.cos;
const neon = (renk, isima = 1.8) => ({ ad: 'neon', renk, isima });
const delikli = (dis, ...ic) => { for (const [s, x, y] of ic) s && dis.holes.push(new THREE.Path(s.getPoints(8).map(p => new THREE.Vector2(p.x + (x || 0), p.y + (y || 0))).reverse())); return dis; };
const cizgiKose = (y, m, w, h, z, k = .05) => y.ek(m, ekstrude(delikli(yuvarlakKare(w, h, .12), [yuvarlakKare(w - k * 2, h - k * 2, .09)]), k, { pah: k * .3 }), [0, 0, z]);

// ---- zaman tüpü ----
const zaman_tupu = {
  boy: [2.58, 5.6, 2.5], era: true, aciklama: 'Basınçlı posta tüpü: hazne ağzı +Z, eşya yuvası y=0.75; parca.kapak rotation.y 0 (kapalı) … −2 (açık); yak(0..1)', secenek: 'era', parca: 'kapak, ibre, isik, yuva',
  kur(y, { era }) {
    const M = ['pirinc', 'krom', 'plastik#eef3fb'][era], G = ['ceviz', 'plastik#e5383b', 'plastik#1c2a52'][era], N = neon([RENK.kehribar, '#ff6a5a', RENK.camgobegi][era], 1.8), ac = 1.5;
    y.ek(G, torna([[0, 0], [1.25, 0], [1.25, .3, .08], [1.05, .5, .08], [0, .5]], 40)); y.ek(M, torna([[0, .48], [1.02, .48], [1.02, .6, .04], [0, .6]], 36));
    // hazne: önü açık silindir kabuk
    const kab = (r1, r2, h) => { const g = halka(r1, r2, h, .03, 30); return g; };
    y.ek(M, torna([[.86, .6], [.98, .6], [.98, 2.5], [.86, 2.5], [.86, .6]], 30, { yay: TAU - ac, bas: ac / 2 }));
    for (const s of [-1, 1]) y.ek(M, kutuT(.14, 1.92, .16, .04, 2), [s * sin(ac / 2) * .93, .59, cos(ac / 2) * .93]);
    y.ek(era === 2 ? 'plastik#1c2a52' : 'kadife#7a1f34', torna([[.85, .62, 0], [.85, 2.5, 0]], 24, { yay: TAU - ac, bas: ac / 2 }).scale(.995, 1, .995)); y.ek('kadife#7a1f34', torna([[0, .6], [.8, .6], [.78, .7, .05], [0, .7]], 28));
    y.ek(M, torna([[.8, 2.46], [1.06, 2.48, .04], [1.06, 2.66, .05], [.88, 2.8, .06], [.62, 3.05, .1], [.56, 3.2], [0, 3.2]], 36)); y.ek(G, halka(1.0, 1.085, .1, .03, 36), [0, 2.52, 0]);
    // cam boru
    y.ek('cam', new THREE.CylinderGeometry(.5, .5, 2.0, 26, 1, true), [0, 4.15, 0]); y.ek(M, torna([[.46, 3.1], [.62, 3.12, .03], [.62, 3.3, .04], [.46, 3.34]], 28)); y.ek(M, torna([[.46, 5.1], [.6, 5.12, .03], [.68, 5.42, .05], [.68, 5.6, .03], [.5, 5.6]], 28));
    for (const h of [3.85, 4.55]) y.ek(M, halka(.49, .555, .1, .03, 26), [0, h, 0]);
    const sp = []; for (let i = 0; i <= 30; i++) sp.push([cos(i / 30 * TAU * 2.5) * .33, 3.25 + i / 30 * 1.85, sin(i / 30 * TAU * 2.5) * .33]); y.parca('isik', [0, 0, 0], [0, 0, 0], y => y.ek(N, tup(sp, .035, { seg: 56, kenar: 6 })));
    // kapak: cam pencereli kavisli kapı, menteşe solda
    const mx = -sin(ac / 2) * .98, mz = cos(ac / 2) * .98;
    y.parca('kapak', [mx, 0, mz], [0, 0, 0], y => y.ic([-mx, 0, -mz], [0, 0, 0], 1, y => {
      const b = { yay: ac, bas: -ac / 2 }, d = (a, c) => torna([[.98, a], [1.05, a], [1.05, c], [.98, c], [.98, a]], 14, b); y.ek(M, birlestir([d(.66, .92), d(2.18, 2.42)]));
      for (const s of [-1, 1]) y.ek(M, torna([[.98, .9], [1.05, .9], [1.05, 2.2], [.98, 2.2], [.98, .9]], 4, { yay: .2, bas: s < 0 ? -ac / 2 : ac / 2 - .2 })); y.ek('cam', new THREE.CylinderGeometry(1.01, 1.01, 1.3, 14, 1, true, -ac / 2, ac), [0, 1.55, 0]);
      for (const h of [.85, 2.25]) y.ek(G, sil(.07, .26, .03, 12), [mx * 1.04, h - .13, mz * 1.04]); y.ek(G, tup([[.6, 1.3, .86], [.66, 1.32, 1.0], [.66, 1.78, 1.0], [.6, 1.8, .86]], .05, { seg: 14, kenar: 8, gerilim: .2 }));
    }));
    y.parca('yuva', [0, .72, 0]);
    // basınç saati
    y.ic([1.02, 1.75, .42], [0, 1.18, 0], 1, y => { y.ek(M, torna([[0, -.1], [.3, -.1], [.34, .06, .04], [.28, .1]], 26), [0, 0, 0], [PI / 2, 0, 0]); y.ek(etiket('basinc' + era, 256, 256, (x, w) => { x.beginPath(); x.arc(128, 128, 126, 0, TAU); x.fillStyle = '#fff6e0'; x.fill(); for (let i = 0; i <= 10; i++) { const a = PI * .8 + i / 10 * PI * 1.4; x.strokeStyle = i > 7 ? '#e5383b' : '#2a2230'; x.lineWidth = i % 5 ? 5 : 9; x.beginPath(); x.moveTo(128 + cos(a) * 92, 128 + sin(a) * 92); x.lineTo(128 + cos(a) * 112, 128 + sin(a) * 112); x.stroke(); } yaz(x, 'DEDİKODU', 128, 172, 30, '#2a2230', { kalin: 700 }); yaz(x, 'BASINCI', 128, 204, 30, '#2a2230', { kalin: 700 }); }, { saydam: true, puruz: .3 }), disk(.275, 26), [0, 0, .09]); y.parca('ibre', [0, 0, .11], [0, 0, 0], y => y.ek('plastik#e5383b', birlestir([ekstrude(cokgen([[-.03, -.06], [.03, -.06], [.008, .2], [-.008, .2]], .01), .02, { pah: 0 }), sil(.035, .03, 0, 10).rotateX(PI / 2)]))); });
    // tabela
    y.ic([0, 2.98, 0], [0, 0, 0], 1, y => {
      y.ek(G, ekstrude(yuvarlakKare(2.3, .66, .18), .14, { pah: .04, ps: 2 }), [0, .02, .92]); y.ek(M, kutu(.12, .12, .5, .03, 1), [-.5, 0, .68]); y.ek(M, kutu(.12, .12, .5, .03, 1), [.5, 0, .68]);
      y.ek(etiket('tup' + era, 768, 212, (x, w, h) => { const R = [['#fff0cf', '#6b2414'], ['#ffffff', '#d62839'], ['#0a1636', '#7ff3ff']][era]; rr(x, 4, 4, w - 8, h - 8, 48, R[0], R[1], 9); yaz(x, 'ZAMAN TÜPÜ', w / 2, 78, 104, R[1], { en: 660 }); yaz(x, ['mektup, tarak ve dedikodu yollanır', 'lütfen parmağınızı sokmayınız', 'dün teslim garantisi'][era], w / 2, 160, 42, R[1], { kalin: 700, en: 640 }); }, { saydam: true, ...(era === 2 && { tur: 'isik', isima: 1.2 }) }), duzlem(2.16, .596), [0, .02, .993]);
    });
    // yan borular
    if (era === 0) y.ek('bakir', tup([[-.8, .55, -.6], [-1.12, 1, -.55], [-1.1, 2.2, -.5], [-.95, 2.9, -.3], [-.55, 3.22, -.1]], .09, { seg: 22, kenar: 8 }));
    if (era === 2) for (const h of [.36, 2.72]) y.ek(N, simit(h > 1 ? .99 : 1.2, .035, 40, 6), [0, h, 0], [PI / 2, 0, 0]);
    if (era === 1) y.ek({ ad: 'lastik', renk: '#3a3d46' }, tup([[-.8, .55, -.6], [-1.15, .9, -.6], [-1.2, 1.8, -.5], [-1.0, 2.7, -.35], [-.55, 3.22, -.1]], t => .1 + .014 * sin(t * 90), { seg: 60, kenar: 8 }));
  },
  bagla(g, p, { era }) { g.userData.yak = yakici(p.isik.children[0], [RENK.kehribar, '#ff6a5a', RENK.camgobegi][era]); g.userData.yak(.5); },
};
const merdiven = {
  boy: [1.98, 6, 0.32], era: true, aciklama: 'Taraktan katlanır merdiven; parca.ust ortadan rotation.x 3.05 (katlı) … 0 (açık). Basamak aralığı 0.5', secenek: 'era, yuk(6)', parca: 'ust',
  kur(y, { era, yuk = 6 }) {
    const C = ['ceviz', 'plastik#ffc42e', 'plastik#eef3fb'][era], M = ['pirinc', 'krom', 'krom'][era], B = ['pirinc', 'plastik#ff8a24', 'plastik#ff3fb4'][era], H = yuk / 2, n = Math.round(H / .5);
    const bolum = (y, w) => {
      for (const s of [-1, 1]) y.ek(C, ekstrude(cokgen([[-.17, 0], [.17, 0], [.17, H - .12], [.1, H], [-.1, H], [-.17, H - .12]], .08), .2, { pah: .05, ps: 2 }), [s * w, 0, 0]);
      for (let i = 0; i < n; i++) y.ek(B, tup([[-w, .28 + i * .5, 0], [0, .26 + i * .5, .015], [w, .28 + i * .5, 0]], t => .085 - .03 * Math.abs(t - .5), { seg: 6, kenar: 8, uc: false }));
      if (era === 2) for (const s of [-1, 1]) y.ek(neon(RENK.camgobegi), kutu(.05, H - .3, .03, .012, 1), [s * w, H / 2, .105]);
    };
    bolum(y, .78); for (const s of [-1, 1]) { y.ek('lastik', kutuT(.42, .14, .32, .05, 2), [s * .78, 0, 0]); y.ek(M, sil(.15, .3, .03, 18), [s * .78 - .15 * 1, H, 0], [0, 0, -PI / 2]); }
    y.parca('ust', [0, H, 0], [0, 0, 0], y => { bolum(y, .6); for (const s of [-1, 1]) y.ek(M, kutuT(.36, .4, .1, .03, 1), [s * .69, -.12, .09]); });
  },
};

// ---- kasa ----
const KASA_SIMGE = ['makas', 'tarak', 'ustura', 'firca', 'sabun', 'biyik'];
export const kasaTusYeri = i => [(i % 3 - 1) * 1.25, i < 3 ? 1.86 : 1.12, i < 3 ? 1.32 : 1.86];
const kasa = {
  boy: [5.27, 5.12, 4.37], era: true, aciklama: 'Tarihî yazar kasa (≈5 en, 4.4 yük.): 6 resimli tuş parca.tuslar[0..5] (üst sıra 0-2, alt 3-5, soldan sağa; position.y −0.12 iner); parca.cekmece +Z 1.8 açılır; Şimdi: paslı, Gelecek: müze camında', secenek: "era, simgeler:[6 ad], renkler:[6 renk] (tuş halkası), yazi (gösterge)", parca: 'tuslar[], cekmece, kol',
  kur(y, { era, simgeler = KASA_SIMGE, renkler = [], yazi }) {
    const pas = era === 1, W = pas ? { ad: 'ahsap', renk: '#7d6552' } : 'ceviz', M = pas ? { ad: 'bakir', renk: '#9c5634', puruz: 1.3, metal: .2, kabart: 2 } : era === 2 ? 'altin' : 'pirinc', M2 = pas ? { ad: 'bakir', renk: '#5c8f7c', puruz: 1.2, metal: .2, kabart: 1.6 } : era === 2 ? 'pirinc' : 'bakir', KR = pas ? 'kadife#5d4a44' : 'kadife#7a1f34';
    const govde = y => {
      // ceviz taban + çekmece
      y.ek(W, kutuT(5, .22, 3.9, .09, 3)); for (const [a, b, c, d, e, f] of [[-2.36, .5, 0, .2, .75, 3.7], [2.36, .5, 0, .2, .75, 3.7], [0, .5, -1.75, 4.8, .75, .2]]) y.ek(W, kutu(d, e, f, .05, 2), [a, b, c]); y.ek(W, kutu(5, .16, 3.9, .07, 3), [0, .92, 0]);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y.ek(M, kure(.2, 12, 8), [a * 2.25, .06, b * 1.7], [0, 0, 0], [1, .6, 1]);
      y.parca('cekmece', [0, .54, 0], [0, 0, 0], y => {
        y.ek(W, kutu(4.5, .06, 3.4, .02, 1), [0, -.28, 0]); for (const s of [-1, 1]) y.ek(W, kutu(.1, .5, 3.4, .03, 1), [s * 2.2, -.06, 0]); y.ek(W, kutu(4.4, .5, .1, .03, 1), [0, -.06, -1.65]); for (const a of [-.75, .75]) y.ek(W, kutu(.08, .4, 3.2, .03, 1), [a, -.1, 0]);
        y.ek(W, kutu(4.62, .6, .2, .07, 3), [0, 0, 1.83]); y.ic([0, 0, 1.93], [0, 0, 0], 1, y => cizgiKose(y, M, 4.3, .44, 0, .04)); y.ek(M, tup([[-.5, .06, 1.93], [-.42, -.04, 2.1], [0, -.08, 2.14], [.42, -.04, 2.1], [.5, .06, 1.93]], .05, { seg: 14, kenar: 8 }));
        const r = rastgele(8); if (!pas) for (let i = 0; i < 22; i++) y.ek('altin', sil(.17, .05, 0, 10), [(i % 3 - 1) * 1.5 + (r() - .5) * .7, -.24 + r() * .16, .3 + r() * 1.1], [(r() - .5) * .7, 0, (r() - .5) * .7]);
        else y.ek({ ad: 'kagit' }, kutu(.7, .02, .4, .005, 1), [1.4, -.23, .9], [0, .4, 0]);
      });
      // gövde: yandan kıvrımlı profil
      const pr = cokgen([[-1.7, 0], [2.02, 0, .12], [2.02, .3, .15], [1.3, .92, .3], [.86, 1.62, .4], [.72, 2.3, .3], [.5, 2.62, .2], [-1.45, 2.62, .3], [-1.7, 2.2, .3]], .1);
      y.ek(M, ekstrude(pr, 4.3, { pah: .07, ps: 2, egri: 6 }), [0, 1.0, 0], [0, -PI / 2, 0]);
      for (const s of [-1, 1]) { // yan paneller
        y.ek(M2, ekstrude(cokgen([[-1.5, .16], [1.75, .16, .1], [1.1, .82, .3], [.68, 1.5, .4], [.52, 2.2, .3], [.4, 2.42, .15], [-1.35, 2.42, .25], [-1.5, 2.1, .2]], .08), .1, { pah: .03 }), [s * 2.16, 1.0, 0], [0, -PI / 2, 0]);
        const sp = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * TAU * 1.6; sp.push([0, sin(a) * .5 * (1 - t * .85), cos(a) * .5 * (1 - t * .85)]); } y.ek(M, tup(sp, t => .055 * (1.1 - t * .5), { seg: 36, kenar: 6 }), [s * 2.24, 2.35, -.5]); y.ek(M, tup(sp, t => .045, { seg: 30, kenar: 6 }), [s * 2.24, 1.55, .75], [PI, 0, 0], .62); y.ek(M, kure(.11, 10, 8), [s * 2.24, 2.35, -.5]);
      }
      // ön çerçeve kıvrımları
      for (const s of [-1, 1]) y.ek(M2, tup([[s * 2.02, 1.12, 2.06], [s * 2.02, 1.42, 1.98], [s * 2.02, 1.98, 1.3], [s * 2.02, 2.7, .88], [s * 2.02, 3.3, .74]], .075, { seg: 18, kenar: 8 }));
      // gösterge kulesi
      y.ek(M, kutuT(3.9, .2, 1.7, .08, 2), [0, 3.6, -.45]); y.ek(M2, kutu(3.5, .8, 1.2, .1, 2), [0, 4.0, -.45]); y.ek(M, kutuT(3.9, .18, 1.6, .08, 2), [0, 4.32, -.45]);
      y.ek(M, ekstrude(cokgen([[-1.3, 0], [1.3, 0], [1.1, .16, .1], [.6, .2, .2], [.35, .52, .2], [0, .62, .3], [-.35, .52, .2], [-.6, .2, .2], [-1.1, .16, .1]], .06), .2, { pah: .05, ps: 2 }), [0, 4.46, -.4]);
      y.ek(M2, disk(.18, 20), [0, 4.76, -.295]); for (const s of [-1, 1]) { y.ek(M, torna([[0, 0], [.13, 0], [.08, .1], [.16, .26, .1], [0, .44]], 14), [s * 1.72, 4.48, -.45]); y.ek(M, torna([[0, 0], [.13, 0, .03], [.08, .12], [.09, .5, .04], [.13, .62, .03], [0, .62]], 12), [s * 1.83, 3.74, .2]); }
      y.ek(etiket('kasagoster' + era + (yazi || ''), 768, 160, (x, w, h) => { rr(x, 0, 0, w, h, 16, pas ? '#4a443c' : '#171b26'); rr(x, 14, 14, w - 28, h - 28, 10, null, pas ? '#75695a' : '#caa24d', 4); yaz(x, yazi || ['KASA: 25 KURUŞ', 'BOZUK. AY SONU GEL', '1926 MODEL, 0 KM'][era], w / 2, h / 2, 88, pas ? '#a89a7c' : '#ffd97a', { en: 690 }); }, { tur: pas ? 'mat' : 'isik', isima: .9, puruz: pas ? .9 : .3 }), duzlem(3.2, .667), [0, 4.02, .165]);
      // marka levhası
      y.ic([0, 2.98, .905], [-.19, 0, 0], 1, y => { y.ek(M2, ekstrude(daireSekil(1), .1, { pah: .035, egri: 16 }), [0, 0, 0], [0, 0, 0], [1.32, .46, 1]); y.ek(etiket('kasamarka' + pas, 512, 180, (x, w, h) => { const c = pas ? '#b9a88a' : '#ffe3a0', d = pas ? '#43534a' : '#5a1a12'; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 3, h / 2 - 3, 0, 0, TAU); x.fillStyle = d; x.fill(); x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 16, h / 2 - 14, 0, 0, TAU); x.stroke(); yaz(x, 'Zamani Usta', w / 2, h / 2 - 14, 66, c, { en: 370 }); yaz(x, 'BERBER • 1926', w / 2, h / 2 + 38, 28, c, { kalin: 700, aralik: 3 }); }, { saydam: true, puruz: .45 }), duzlem(2.42, .85), [0, 0, .053]); });
      // yan kol (çevirme)
      y.ek(M, sil(.2, .16, .04, 18), [2.2, 2.0, -1], [0, 0, -PI / 2]); y.parca('kol', [2.4, 2.0, -1], [0, 0, 0], y => { y.ek(M, tup([[0, 0, 0], [.08, .2, .05], [.1, .75, .2], [.1, .95, .25]], .07, { seg: 10, kenar: 8 })); y.ek(pas ? 'plastik#4a3a34' : 'plastik#8d1f1a', kure(.19, 14, 10), [.18, 1, .26]); });
      // tuş yuvaları
      for (let i = 0; i < 6; i++) { const [a, b, c] = kasaTusYeri(i), e = i < 3 ? .66 : .72; y.ic([a, b + .04, c], [e, 0, 0], 1, y => y.ek(M2, torna([[.0, -.1], [.5, -.1], [.53, .02, .04], [.44, .05, 0], [.42, -.02, 0], [0, -.02]], 20))); y.ic([a, b + .04, c], [e, 0, 0], 1, y => y.parca('tuslar.' + i, [0, .06, 0], [0, 0, 0], y => tusBasi(y, .52, simgeler[i], renkler[i], pas ? 1 : 0, pas))); }
      if (pas) { // örümcek ağı ve yapışkan bant
        y.ek(etiket('ag', 256, 256, (x) => { x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2.5; for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(cos(a) * 250, sin(a) * 250); x.stroke(); } for (let q = 50; q < 240; q += 38) { x.beginPath(); for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2, b = (i - .5) / 5 * PI / 2; i ? x.quadraticCurveTo(cos(b) * q * .86, sin(b) * q * .86, cos(a) * q, sin(a) * q) : x.moveTo(q, 0); } x.stroke(); } }, { saydam: true, cift: true, puruz: 1 }), duzlem(1.1, 1.1), [-1.5, 2.96, .93], [-.12, 0, -PI / 2]);
        y.ek(etiket('arizali', 384, 128, (x, w, h) => { x.fillStyle = '#f0e2b4'; x.fillRect(0, 0, w, h); yaz(x, 'ARIZALI (1974’ten beri)', w / 2, h / 2, 40, '#b3273a', { en: 350 }); }, { puruz: .9 }), duzlem(1.3, .43), [1.12, 3.24, .99], [-.18, 0, -.16]);
      }
    };
    if (era < 2) return govde(y);
    // müze: kaide + cam fanus; küçültülmüş ama tuş boyları okunur
    y.ek('plastik#eef3fb', kutuT(5.6, .3, 4.3, .1, 3)); y.ek(neon(RENK.camgobegi), ekstrude(delikli(yuvarlakKare(5.66, 4.36, .16), [yuvarlakKare(5.5, 4.2, .1)]), .06, { pah: 0 }), [0, .15, 0], [-PI / 2, 0, 0]);
    y.ic([0, .3, -.12], [0, 0, 0], .84, govde);
    const c = [5.2, 4.5, 3.9]; const fanus = new THREE.BoxGeometry(c[0], c[1], c[2]); fanus.setIndex([...fanus.index.array].filter((_, i) => i < 12 || i >= 24)); y.ek('cam', fanus, [0, .3 + c[1] / 2, 0]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y.ek('krom', kutuT(.07, c[1], .07, .02, 1), [a * c[0] / 2, .3, b * c[2] / 2]); for (const s of [-1, 1]) { y.ek('krom', kutu(c[0], .07, .07, .02, 1), [0, .3 + c[1], s * c[2] / 2]); y.ek('krom', kutu(.07, .07, c[2], .02, 1), [s * c[0] / 2, .3 + c[1], 0]); }
  },
};

// ---- kapı: birbirine geçen dev taraklar ----
const kapi = {
  boy: [6.6, 5.66, 0.86], era: true, aciklama: 'İç içe geçen tarak kapı; parca.sol rotation.y 0…1.7, parca.sag 0…−1.7 (açık); geçiş 5.2 en', secenek: "era, yazi", parca: 'sol, sag, isik',
  kur(y, { era, yazi }) {
    const C = [{ ad: 'ceviz' }, 'plastik#e5383b', 'plastik#eef3fb'][era], C2 = ['bakir', 'plastik#2f7de1', 'plastik#22315f'][era], M = ['pirinc', 'krom', 'krom'][era], X = 2.7;
    for (const s of [-1, 1]) { // direkler: ustura sapı biçiminde
      y.ek(C, kutuT(.62, .4, .86, .09, 3), [s * (X + .28), 0, 0]); y.ek(M, torna([[0, .38], [.27, .38], [.27, .5, .04], [.2, .58], [.2, 4.4], [.27, 4.48, .04], [.27, 4.62, .04], [0, 4.62]], 20), [s * (X + .28), 0, 0]); for (const h of [1.2, 2.5, 3.8]) y.ek(era === 2 ? neon(RENK.camgobegi) : C, halka(.18, .26, .16, .05, 20), [s * (X + .28), h - .08, 0]);
    }
    y.ek(C, ekstrude(cokgen([[-3.3, 4.6], [3.3, 4.6], [3.3, 4.95, .12], [1.5, 5.05, .4], [1.1, 5.55, .3], [0, 5.7, .8], [-1.1, 5.55, .3], [-1.5, 5.05, .4], [-3.3, 4.95, .12]], .08), .5, { pah: .08, ps: 3 })); y.ek(M, kutu(6.3, .08, .56, .03, 1), [0, 4.62, 0]);
    y.ek(etiket('kapi' + era + (yazi || ''), 640, 224, (x, w, h) => { const R = [['#fff0cf', '#6b2414'], ['#ffffff', '#d62839'], ['#0a1636', '#7ff3ff']][era]; rr(x, 4, 4, w - 8, h - 8, 70, R[0], R[1], 10); yaz(x, yazi || ['TARANMADAN GİRİLMEZ', 'LÜTFEN TARANINIZ', 'SAÇ TARAMASI'][era], w / 2, 86, 84, R[1], { en: 560 }); simgeCiz(x, 'biyik', w / 2, 166, 92); }, { saydam: true, ...(era === 2 && { tur: 'isik', isima: 1.1 }) }), duzlem(2.0, .7), [0, 5.17, .262]);
    const n = 8, a = 4.1 / (n * 2);
    for (const s of [-1, 1]) y.parca(s < 0 ? 'sol' : 'sag', [s * X, .3, 0], [0, 0, 0], y => {
      const K = s < 0 ? C : C2, f = x => -s * x; // x: menteşeden ortaya
      y.ek(K, ekstrude(cokgen([[f(.02), 0], [f(.62), 0], [f(.62), 4.2], [f(.02), 4.2]].sort(() => 0), .16), .34, { pah: .09, ps: 3 }));
      for (let i = 0; i < n; i++) { const h = .1 + a * (i * 2 + (s < 0 ? .5 : 1.5)); y.ek(K, ekstrude(cokgen([[f(.5), h - .13], [f(4.0), h - .1, .1], [f(4.42), h, .06], [f(4.0), h + .1, .1], [f(.5), h + .13]], .04), .2, { pah: .05, egri: 2 })); }
      for (const h of [.5, 2.1, 3.7]) { y.ek(M, sil(.13, .44, .04, 14), [f(-.02), h - .22, 0]); y.ek(M, kutu(.44, .2, .4, .04, 2), [f(.24), h, 0]); }
      if (era === 2) for (const z of [-1, 1]) y.ek(neon(s < 0 ? RENK.camgobegi : RENK.macenta), kutu(.05, 3.8, .03, .01, 1), [f(.42), 2.1, z * .17]);
      if (s < 0) for (const z of [-1, 1]) { y.ek(M, torna([[0, 0], [.52, 0], [.52, .12, .05], [.42, .18], [.4, .14], [0, .14]], 30), [2.7, 2.1, z * .1], [z * PI / 2, 0, 0]); y.ek(etiket('kilit', 192, 192, (x, w) => { x.beginPath(); x.arc(96, 96, 95, 0, TAU); x.fillStyle = '#fff4dc'; x.fill(); simgeCiz(x, 'biyik', 96, 96, 158); }, { saydam: true, puruz: .3 }), disk(.4, 26), [2.7, 2.1, z * .245], [0, z < 0 ? PI : 0, 0]); }
    });
    y.parca('isik', [0, 0, 0], [0, 0, 0], y => { for (const s of [-1, 1]) y.ek(neon('#5dff8f'), kure(.17, 16, 10), [s * 2.35, 4.98, .16]); });
  },
  bagla(g, p) { const f = yakici(p.isik.children[0], '#ff4a4a'), t = yakici(p.isik.children[0], '#5dff8f'); g.userData.yak = v => v > .5 ? t(1) : f(.6); g.userData.ac = v => { p.sol.rotation.y = v * 1.7; p.sag.rotation.y = -v * 1.7; }; g.userData.yak(0); },
};

// ---- sabun kayığı ----
const sabun_kayigi = {
  boy: [5.99, 6.1, 7.98], aciklama: 'Sabun kayık: düz güverte y=0.8 (≈4.6x6.6), burun −Z; parca.direk (yelken+bayrak) gizlenebilir, parca.yelken scale.z ile şişer', secenek: 'renk, yelken:false', parca: 'direk, yelken, bayrak',
  kur(y, { renk = '#ff9dbf', yelken = true }) {
    const S = (w, d, r) => yuvarlakKare(w, d, r), yatay = [-PI / 2, 0, 0];
    y.ek({ ad: 'sabun', renk }, ekstrude(S(5, 7, 1.5), .84, { pah: .24, ps: 5, egri: 10 }), [0, .4, 0], yatay);
    y.ek({ ad: 'sabun', renk: '#ffc4d8' }, ekstrude(delikli(S(4.5, 6.5, 1.3), [S(4.3, 6.3, 1.2)]), .06, { pah: .02 }), [0, .81, 0], yatay);
    y.ek(etiket('kayik', 768, 1024, (x, w, h) => {
      x.strokeStyle = 'rgba(200,70,120,.8)'; x.lineWidth = 12; x.beginPath(); x.ellipse(w / 2, h / 2, w * .4, h * .3, 0, 0, TAU); x.stroke(); x.lineWidth = 5; x.beginPath(); x.ellipse(w / 2, h / 2, w * .375, h * .277, 0, 0, TAU); x.stroke();
      yaz(x, 'SAATLER', w / 2, h / 2 - 92, 128, 'rgba(200,70,120,.85)', { en: 520 }); yaz(x, 'OLSUN', w / 2, h / 2 + 32, 150, 'rgba(200,70,120,.85)', { en: 460 }); yaz(x, 'hakiki kayık sabunu • 4 kişilik', w / 2, h / 2 + 140, 42, 'rgba(200,70,120,.85)', { kalin: 700, en: 480 });
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(200,70,120,.6)'; x.beginPath(); x.arc(w / 2 + (i - 2) * 60, h / 2 + s * h * .38 + Math.abs(i - 2) * s * -9, 9, 0, TAU); x.fill(); }
    }, { saydam: true, puruz: .4 }), duzlem(3.9, 5.2), [0, .824, .4], yatay);
    // köpük etek
    const r = rastgele(5), L = []; const cevre = S(5.05, 7.05, 1.5).getSpacedPoints(32); cevre.forEach((p, i) => { L.push([p.x * 1.0, .1 + r() * .05, p.y, .3 + r() * .2, .7]); if (i % 2) L.push([p.x * 1.05, .02, p.y * 1.04, .22 + r() * .14, .6]); });
    y.ek('kopuk', kopukGeo(L, 9));
    // yan halatlar ve can simitleri
    for (const s of [-1, 1]) { for (const z of [-1.7, 0, 1.7]) { y.ek('pirinc', kure(.09, 10, 8), [s * 2.48, .62, z]); if (z < 1) y.ek('ahsap#d8b483', tup([[s * 2.5, .62, z], [s * 2.6, .4, z + .5], [s * 2.6, .4, z + 1.2], [s * 2.5, .62, z + 1.7]], .05, { seg: 12, kenar: 6 })); } }
    y.ic([0, .66, 3.52], [0, 0, 0], 1, y => { for (let i = 0; i < 8; i++) y.ek(i % 2 ? 'plastik#ffffff' : 'plastik#e5383b', new THREE.TorusGeometry(.36, .12, 8, 5, TAU / 8), [0, 0, 0], [0, 0, i * TAU / 8]); });
    y.ek('plastik#ffc42e', torna([[0, 0], [.2, 0], [.2, .1, .03], [.1, .16], [.1, .3], [.24, .34, .04], [.24, .44, .04], [0, .44]], 16), [0, .8, -3.05]);
    if (yelken) y.parca('direk', [0, .8, -2.35], [0, 0, 0], y => {
      y.ek('ceviz', sil(.32, .16, .05, 20)); y.ek('pirinc', halka(.2, .27, .12, .03, 18), [0, .14, 0]); // direk: dik duran tarak
      y.ek('ahsap#d99a52', ekstrude(cokgen([[-.2, 0], [.16, 0], [.16, 4.1], [.0, 4.3], [-.2, 4.1]], .1), .2, { pah: .06, ps: 2 }), [0, .12, 0], [0, PI / 2, 0]); for (let i = 0; i < 22; i++) y.ek('ahsap#d99a52', kutu(.1, .07, .42, 0, 0), [0, .5 + i * .165, .34]);
      for (const h of [1.72, 3.94]) y.ek('ceviz', tup([[-1.62, h, -.18], [1.62, h, -.18]], t => .075 - Math.abs(t - .5) * .05, { seg: 6, kenar: 8 }));
      y.parca('yelken', [0, 1.75, -.2], [0, 0, 0], y => { // havlu yelken, −Z'ye şişer
        const g = duzlem(2.9, 2.2, 14, 10).translate(0, 1.1, 0), f = v => { const u = v.x / 1.45, w = (v.y - 1.1) / 1.1; v.z = -(1 - u * u) * (1 - w * w * .85) * .62; v.x *= 1 - (1 - w * w) * .05; };
        y.ek(etiket('yelken', 512, 384, (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); for (const [a, b, c] of [[18, 26, '#e5383b'], [54, 14, '#2f7de1'], [h - 44, 26, '#e5383b'], [h - 68, 14, '#2f7de1']]) { x.fillStyle = c; x.fillRect(0, a, w, b); } simgeCiz(x, 'biyik', w / 2, h / 2, 250); x.fillStyle = 'rgba(120,100,80,.05)'; for (let i = 0; i < w; i += 6) x.fillRect(i, 0, 2, h); for (let i = 0; i < h; i += 6) x.fillRect(0, i, w, 2); }, { cift: true, puruz: 1 }), eg(g, f));
        for (let i = 0; i < 20; i++) y.ek('havlu#fffaf0', kutu(.09, .2, .04, 0, 0), [-1.38 + i * .145, -.08, 0]);
      });
      y.parca('bayrak', [0, 4.4, 0], [0, 0, 0], y => { y.ek('pirinc', torna([[0, 0], [.05, 0], [.04, .5], [.09, .56, .04], [0, .66]], 10)); y.ek('kumas#ffc42e', ekstrude(cokgen([[.04, .1], [.75, .28], [.04, .48]], .03), .03, { pah: 0 })); });
    });
  },
};

// ---- saat parçaları ----
const disli = {
  boy: [2, 0.54, 2], aciklama: 'Dişli (yatay, taban y=0; rotation.y ile döner). dik:true → +Z\'ye bakar, merkez y=0', secenek: "r(1), dis(16), kalinlik(.3), malzeme('pirinc'|'bakir'|'celik'|'altin'|'krom'|'plastik#…'), dik",
  kur(y, { r = 1, dis = 16, kalinlik: k = .3, malzeme = 'pirinc', dik }) {
    const kol = r > .7 ? (r > 1.6 ? 6 : 5) : 0, is = y => {
      y.ek(malzeme, ekstrude(disliSekil(r, dis, { kol, delik: r * .1 }), k, { pah: Math.min(k * .16, r * .03), egri: 2 })); const g = ekstrude(delikli(daireSekil(r * .3), [daireSekil(r * .1)]), k * 1.5, { pah: k * .15, egri: 10 }); y.ek(malzeme === 'bakir' ? 'pirinc' : 'bakir', g);
      y.ek(malzeme, simit(r * .7, k * .14, 36, 6), [0, 0, k / 2]); y.ek(malzeme, simit(r * .7, k * .14, 36, 6), [0, 0, -k / 2]); y.ek('celik', sil(r * .105, k * 1.8, k * .1, 14), [0, 0, -k * .9], [PI / 2, 0, 0]); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) y.ek('celik', kure(r * .03, 7, 5), [cos(i * TAU / 5) * r * .21, sin(i * TAU / 5) * r * .21, s * k * .75]);
    };
    dik ? is(y) : y.ic([0, k * .9, 0], [-PI / 2, 0, 0], 1, is);
  },
};
const ibre = {
  boy: [0.64, 5.34, 0.26], era: true, aciklama: 'Saat ibresi; dönme noktası y=0, +Y\'yi gösterir, rotation.z ile döner', secenek: "tur:'akrep'|'yelkovan'|'saniye', boy (3.2|4.8|5), era", 
  kur(y, { tur = 'yelkovan', boy, era }) {
    const L = boy || { akrep: 3.2, yelkovan: 4.8, saniye: 5 }[tur], M = ['celik#2b2f3d', 'plastik#23202a', 'plastik#eef3fb'][era], k = .16;
    if (tur === 'saniye') { y.ek('plastik#e5383b', ekstrude(cokgen([[-.09, -.9, .05], [.09, -.9, .05], [.025, L, .01], [-.025, L, .01]], .03), .08, { pah: .02 }), [0, 0, .1]); y.ek('plastik#e5383b', simit(.2, .06, 22, 8), [0, -.75, .1]); y.ek('plastik#e5383b', sil(.2, .14, .04, 22), [0, 0, .04], [PI / 2, 0, 0]); return; }
    const w = tur === 'akrep' ? 1.35 : 1; // breguet: ucunda delikli ay
    y.ek(M, ekstrude(cokgen([[-.1 * w, -.55, .08], [.1 * w, -.55, .08], [.13 * w, 0], [.07 * w, L * .62], [-.07 * w, L * .62], [-.13 * w, 0]], .04), k, { pah: .04, ps: 2 })); const R = .32 * w;
    y.ek(M, ekstrude(delikli(daireSekil(R), [daireSekil(R * .62), 0, R * .12]), k, { pah: .04, ps: 2, egri: 14 }), [0, L * .62 + R * .85, 0]); y.ek(M, ekstrude(cokgen([[-.2 * w, L * .62 + R * 1.7, .05], [.2 * w, L * .62 + R * 1.7, .05], [0, L, .02]]), k, { pah: .04, ps: 2 })); y.ek(M, sil(.28 * w, k * 1.1, .05, 26), [0, 0, -k * .55], [PI / 2, 0, 0]); y.ek('altin', sil(.15, k * 1.6, .05, 20), [0, 0, -k * .6], [PI / 2, 0, 0]);
    if (era === 2) y.ek(neon(RENK.camgobegi), kutu(.05, L * .55, .03, .012, 1), [0, L * .32, k / 2]);
    if (!era) y.ek('altin', kutu(.04, L * .5, .03, .012, 1), [0, L * .32, k / 2]);
  },
};
// Baloo 2 (OFL) rakam yolları
const RAKAM = { 0: 'M400 304Q400 363 388 404Q377 445 355 466Q333 488 302 488Q271 488 250 466Q228 445 217 404Q206 363 206 304Q206 210 231 164Q256 119 302 119Q349 119 374 164Q400 210 400 304ZM303 -16Q224 -16 164 20Q103 56 69 127Q35 198 35 304Q35 407 69 478Q103 549 164 586Q224 623 303 623Q381 623 442 586Q502 549 536 478Q571 407 571 304Q571 198 536 127Q502 56 442 20Q381 -16 303 -16Z', 1: 'M325 131H155V446L55 415Q40 425 25 443Q10 461 10 493Q10 553 83 577L195 615H232Q275 615 300 590Q325 565 325 522ZM155 264H325V1Q314 -2 294 -5Q273 -8 249 -8Q200 -8 178 9Q155 26 155 72Z', 2: 'M60 520Q60 555 82 578Q105 600 146 612Q186 623 241 623Q320 623 373 598Q426 574 453 532Q480 490 480 437Q480 384 450 334Q421 285 361 237L230 132H470Q476 122 482 104Q487 87 487 67Q487 31 471 16Q455 0 429 0H82Q60 15 48 39Q35 63 35 94Q35 128 50 152Q64 175 80 189L218 307Q270 351 289 378Q308 405 308 427Q308 455 286 471Q263 487 223 487Q183 487 152 474Q120 462 99 448Q83 460 72 478Q60 496 60 520Z', 3: 'M233 623Q347 623 408 576Q468 528 468 448Q468 416 456 390Q445 365 426 346Q406 327 382 316Q410 306 432 288Q455 269 469 240Q483 211 483 168Q483 111 451 70Q419 28 364 6Q308 -16 235 -16Q166 -16 120 -3Q73 10 49 34Q25 57 25 87Q25 114 38 134Q51 154 70 164Q90 151 124 135Q157 119 211 119Q261 119 286 138Q311 156 311 184Q311 213 292 228Q272 243 224 243H130Q123 254 118 270Q113 286 113 308Q113 331 118 348Q123 365 130 375H224Q261 375 278 389Q296 403 296 430Q296 456 273 472Q250 488 204 488Q164 488 132 478Q101 469 81 455Q65 467 54 484Q42 502 42 526Q42 560 66 581Q89 602 132 612Q175 623 233 623Z', 4: 'M53 294 282 601Q301 607 326 611Q351 615 370 615Q401 615 428 607Q455 599 472 579Q490 559 490 522V256H569Q575 246 581 228Q587 209 587 189Q587 152 570 136Q553 119 527 119H490V1Q480 -1 458 -4Q435 -8 415 -8Q372 -8 348 4Q324 15 324 63V119H87Q64 131 48 154Q31 178 31 212Q31 231 36 254Q40 278 53 294ZM333 256V444H330L206 256Z', 5: 'M244 608 219 508 209 377Q228 382 248 386Q267 390 297 390Q367 390 412 364Q456 337 478 292Q500 247 500 192Q500 137 474 90Q448 42 393 13Q338 -16 250 -16Q189 -16 143 -4Q97 9 71 34Q45 58 45 94Q45 122 62 142Q78 161 97 171Q125 150 157 134Q189 119 238 119Q285 119 306 140Q328 161 328 191Q328 220 309 239Q290 258 247 258Q220 258 202 252Q184 246 161 235Q112 237 84 262Q55 287 55 337Q55 344 55 350Q55 357 56 370L68 515Q71 558 95 583Q119 608 162 608ZM174 471V608H450Q457 597 462 580Q468 563 468 542Q468 505 452 488Q436 471 408 471Z', 6: 'M483 534Q483 513 474 494Q464 474 451 464Q424 476 394 482Q365 489 340 489Q281 489 248 458Q215 426 204 367Q224 381 257 392Q290 404 325 404Q417 404 472 350Q526 297 526 199Q526 142 499 93Q472 44 420 14Q367 -16 288 -16Q210 -16 153 20Q96 55 66 123Q35 191 35 288Q35 371 56 434Q76 497 114 539Q152 581 204 602Q255 623 318 623Q371 623 408 613Q445 603 464 584Q483 564 483 534ZM289 119Q322 119 338 141Q355 163 355 198Q355 233 338 254Q320 274 287 274Q268 274 246 266Q225 258 212 244V219Q212 166 234 142Q257 119 289 119Z', 7: 'M80 608H428Q445 597 458 578Q472 558 472 529Q472 513 469 496Q466 480 459 464L251 -7Q237 -8 224 -8Q212 -8 201 -8Q156 -8 128 10Q100 27 100 68Q100 89 110 114Q121 138 137 172L283 471H38Q32 482 26 500Q20 518 20 538Q20 576 37 592Q54 608 80 608Z', 8: 'M196 342 262 364Q304 374 328 392Q352 410 352 441Q352 468 334 483Q315 498 281 498Q250 498 232 482Q214 466 214 440Q214 419 225 404Q236 390 256 382Q276 373 301 369L402 330Q434 319 464 300Q495 281 515 249Q535 217 535 166Q535 109 504 68Q472 26 415 4Q358 -18 281 -18Q207 -18 150 4Q94 27 62 68Q31 110 31 168Q31 220 56 256Q80 292 118 314Q156 335 196 342ZM409 307 316 270Q255 262 228 236Q201 210 201 178Q201 146 223 128Q245 110 281 110Q319 110 342 127Q365 144 365 178Q365 214 328 238Q292 261 226 265L184 299Q121 315 84 353Q47 391 47 449Q47 504 76 543Q106 582 159 604Q212 625 281 625Q392 625 456 578Q519 531 519 450Q519 392 488 358Q456 324 409 307Z', 9: 'M69 73Q69 94 78 114Q88 133 101 143Q128 131 158 124Q187 118 212 118Q256 118 288 134Q319 149 336 178Q354 206 353 243Q340 233 322 225Q303 217 282 213Q261 209 237 209Q177 209 131 232Q85 254 58 298Q32 343 32 408Q32 466 59 514Q86 563 139 593Q192 623 270 623Q349 623 406 588Q462 552 492 484Q523 416 523 319Q523 208 487 134Q451 59 388 22Q324 -16 240 -16Q161 -16 115 6Q69 29 69 73ZM276 337Q295 337 314 345Q334 353 347 367V380Q347 433 328 460Q308 488 269 488Q236 488 218 468Q201 447 201 412Q201 377 222 357Q244 337 276 337Z' };
// 8: iki elipsin birleşimi, iki delik
const sekiz = (o, dx) => {
  const b = (y, cy, ry, rx) => { const t = (y - cy) / ry; return Math.abs(t) < 1 ? rx * Math.sqrt(1 - t * t) : 0; }, sag = [], n = 30;
  for (let i = 1; i < n; i++) { const y = 304 - 321 * cos(i / n * PI), a = b(y, 176, 194, 252), c = b(y, 448, 177, 234); sag.push([Math.max(a, c) + Math.max(0, 14 - Math.abs(a - c)) * .8, y]); }
  const s = new THREE.Shape([[0, -17], ...sag, [0, 625], ...sag.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => new THREE.Vector2((x + 281 + dx) * o, y * o)));
  for (const [cy, rx, ry] of [[178, 86, 66], [440, 70, 56]]) { const h = new THREE.Path(); h.absellipse((281 + dx) * o, cy * o, rx * o, ry * o, 0, TAU, true); s.holes.push(h); }
  return s;
};
const RAKAM_EN = [606, 393, 522, 518, 602, 522, 558, 482, 560, 558];
const ROMEN = ['', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const sayi = {
  boy: [1.91, 1.42, 0.3], aciklama: 'Altın 3B rakam 1..12 (0 da olur), yüz +Z, taban y=0', secenek: "n, romen:true, yuk(1.4), malzeme('altin'), kalin(.3)",
  kur(y, { n = 12, romen = false, yuk = 1.4, malzeme = 'altin', kalin = .3 }) {
    const o = yuk / 623, pah = Math.min(.055, yuk * .04), G = [];
    if (!romen) { const d = String(n).split('').map(Number), T = d.reduce((a, c) => a + RAKAM_EN[c] - 20, 0); let x = -T / 2 - 10; for (const c of d) { G.push(...(c === 8 ? [sekiz(o, x)] : svgSekil(RAKAM[c], o, x, 0))); x += RAKAM_EN[c] - 20; } }
    else {
      const H = yuk, a = H * .17, b = H * .085, se = H * .16, h = H * .07, L = ROMEN[n] || 'I', en = c => H * { I: .34, V: .76, X: .9 }[c]; let x = -[...L].reduce((t, c) => t + en(c), 0) / 2;
      const tirnak = (cx, g) => [[cx - g, H - h], [cx + g, H - h]].length && [cokgen([[cx - g, 0], [cx + g, 0], [cx + g, h], [cx - g, h]], .02), cokgen([[cx - g, H - h], [cx + g, H - h], [cx + g, H], [cx - g, H]], .02)];
      for (const c of L) { const m = x + en(c) / 2, w = H * .29;
        if (c === 'I') G.push(cokgen([[m - a / 2, 0], [m + a / 2, 0], [m + a / 2, H], [m - a / 2, H]], .02), ...tirnak(m, se * .9));
        if (c === 'V') G.push(cokgen([[m - w - a * .5, H - h / 2], [m - w + a * .5, H - h / 2], [m + a * .5, 0], [m - a * .4, 0]], .03), cokgen([[m + w - b * .5, H - h / 2], [m + w + b * .5, H - h / 2], [m + b * .7, 0], [m - b * .4, 0]], .03), cokgen([[m - w - se * .75, H - h], [m - w + se * .8, H - h], [m - w + se * .8, H], [m - w - se * .75, H]], .02), cokgen([[m + w - se * .6, H - h], [m + w + se * .6, H - h], [m + w + se * .6, H], [m + w - se * .6, H]], .02));
        if (c === 'X') G.push(cokgen([[m - w - a * .5, H - h / 2], [m - w + a * .6, H - h / 2], [m + w + a * .5, h / 2], [m + w - a * .6, h / 2]], .03), cokgen([[m + w - b * .5, H - h / 2], [m + w + b * .5, H - h / 2], [m - w + b * .5, h / 2], [m - w - b * .5, h / 2]], .03), ...[-1, 1].flatMap(s => tirnak(m + s * w, se * .7)));
        x += en(c); }
    }
    G.forEach((s, i) => y.ek(malzeme, ekstrude(s, kalin * (romen ? 1 - i * .017 : 1), { pah, ps: 3, egri: romen ? 2 : 7 })));
  },
};
const can = {
  boy: [1.49, 1.71, 1.49], aciklama: 'Pirinç zil; parca.tokmak sallanır (pivot üstte)', secenek: "tur:'can'|'resepsiyon'", parca: 'tokmak | ust (resepsiyon)',
  kur(y, { tur = 'can' }) {
    if (tur === 'resepsiyon') { y.ek('ceviz', torna([[0, 0], [.75, 0], [.75, .14, .05], [.6, .22], [0, .22]], 34)); y.ek('pirinc', torna([[.66, .24], [.68, .3, .02], [.6, .62, 's'], [.42, .84, 's'], [.2, .94, 's'], [0, .97]], 34)); y.parca('ust', [0, .95, 0], [0, 0, 0], y => y.ek('krom', torna([[0, 0], [.05, 0], [.05, .1], [.17, .12, .03], [.17, .2, .04], [0, .23]], 18))); return; }
    y.ek('pirinc', torna([[.62, .25], [.75, .16, .04], [.74, .26, .04], [.58, .55, 's'], [.5, .95, 's'], [.42, 1.25, 's'], [.22, 1.42, 's'], [0, 1.46]], 34)); y.ek('pirinc', torna([[.72, .19], [.6, .26, .03], [.5, .6, 's'], [.4, 1.2, 's'], [0, 1.35]], 28)); for (const [h, r] of [[.42, .655], [1.05, .488]]) y.ek('altin', simit(r, .03, 34, 6), [0, h, 0], [PI / 2, 0, 0]);
    y.ek('pirinc', simit(.13, .045, 18, 8), [0, 1.56, 0]); y.parca('tokmak', [0, 1.3, 0], [0, 0, 0], y => { y.ek('celik', sil(.03, 1.0, .01, 8), [0, -1.0, 0]); y.ek('celik', kure(.16, 14, 10), [0, -1.12, 0]); });
  },
};

// ---- köpük ve su ----
const kopuk_topu = {
  boy: [2, 2.3, 3.19], era: true, aciklama: 'Köpük topu; parca.govde rotation.y, parca.namlu rotation.x (+ yukarı), ağız −Z yönünde; parca.uc çıkış', secenek: 'era', parca: 'govde, namlu, uc',
  kur(y, { era = 1 }) {
    const A = ['ceviz', 'plastik#e5383b', 'plastik#eef3fb'][era], M = ['pirinc', 'krom', 'krom'][era], B = ['bakir', 'plastik#ffffff', 'plastik#22315f'][era];
    y.ek(A, torna([[0, 0], [1, 0], [1, .16, .06], [.8, .32, .07], [0, .32]], 36)); y.ek(M, halka(.5, .72, .1, .03, 30), [0, .3, 0]); if (era === 2) y.ek(neon(RENK.macenta), simit(.98, .035, 40, 6), [0, .1, 0], [PI / 2, 0, 0]);
    y.parca('govde', [0, .38, 0], [0, 0, 0], y => {
      for (const s of [-1, 1]) { y.ek(A, ekstrude(cokgen([[-.55, 0], [.55, 0], [.36, .9, .3], [.2, 1.22, .2], [-.2, 1.22, .2], [-.36, .9, .3]], .08), .18, { pah: .05, ps: 2 }), [s * .7, 0, 0], [0, PI / 2, 0]); y.ek(M, torna([[0, 0], [.2, 0], [.2, .08, .03], [.1, .14], [0, .14]], 20), [s * .78, .98, 0], [0, 0, -s * PI / 2]); } y.ek(A, kutuT(1.5, .14, 1.1, .05, 2));
      y.parca('namlu', [0, .98, 0], [0, 0, 0], y => {
        y.ic([0, 0, 0], [-PI / 2, 0, 0], 1, y => { // +Y → −Z: ağız öne
          y.ek(B, torna([[0, -.98], [.3, -.95, .1], [.54, -.7, 's'], [.6, -.35, 's'], [.58, .1, .1], [.42, .42, .1], [.38, 1.1], [.36, 1.15]], 34)); y.ek(M, torna([[.34, 1.1], [.46, 1.12, .03], [.62, 1.48, .05], [.62, 1.6, .04], [.5, 1.58, .03], [.32, 1.2], [0, 1.1]], 34)); for (const [h, r] of [[-.45, .61], [.08, .6], [.62, .42]]) y.ek(M, halka(r - .04, r + .035, .11, .03, 34), [0, h, 0]); });
        y.ek('kopuk', kopukGeo([[0, 0, -1.5, .34], [.24, .12, -1.52, .22], [-.22, .16, -1.5, .24], [.05, -.24, -1.52, .24], [-.1, .28, -1.46, .16], [.27, -.16, -1.48, .17]], 12));
        y.ek(M, tup([[-.3, .1, .8], [-.36, .16, 1.15], [0, .2, 1.3], [.36, .16, 1.15], [.3, .1, .8]], .055, { seg: 18, kenar: 8 })); y.ek(M, torna([[0, 0], [.2, 0], [.2, .12, .03], [.08, .16], [.08, .28], [.16, .3, .03], [.16, .4], [0, .42]], 16), [0, .52, -.22]);
        y.ek(etiket('kopuktopu' + era, 384, 160, (x, w, h) => { yaz(x, 'KÖPÜRT!', w / 2, h / 2, 96, ['#ffe7b0', '#e5383b', '#7ff3ff'][era], { en: 360, kontur: ['#5a2410', '#ffffff', '#141c3c'][era] }); }, { saydam: true }), bant(.612, .46, 1.75).rotateX(-PI / 2), [0, 0, .2]);
        y.parca('uc', [0, 0, -1.75]);
      });
    });
  },
};
const kopuk_obek = {
  boy: [2.13, 1.3, 2.3], aciklama: 'Köpük kümesi', secenek: 'tohum(1), n(14), r(1) yarıçap', 
  kur(y, { tohum = 1, n = 14, r: R = 1 }) { const r = rastgele(tohum * 77 + 3), L = [[0, .25 * R, 0, .62 * R, .85]]; for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), q = Math.sqrt((i + 1) / n) * R * .92, b = R * (.42 - .2 * q / R + r() * .14); L.push([cos(a) * q, b * .45 + (1 - q / R) * R * .5, sin(a) * q, b, .92]); } y.golge = .15; y.ek('kopuk', kopukGeo(L, 12)); },
};
const zincir_tipa = {
  boy: [2.24, 1.19, 4.35], aciklama: 'Zincirli lavabo tıpası; parca.tipa', parca: 'tipa',
  kur(y) {
    y.parca('tipa', [0, 0, 0], [0, 0, 0], y => { y.ek('lastik#2b2c33', torna([[0, 0], [.85, 0], [1.05, .3, .06], [1.12, .34, .03], [1.12, .5, .08], [.7, .56], [0, .56]], 36)); y.ek('krom', torna([[0, .54], [.3, .54], [.26, .64, .04], [0, .66]], 22)); y.ek('krom', simit(.2, .055, 20, 8), [0, .82, 0]); });
    const n = 17; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = sin(t * 4.2) * .55 * t, z = -.12 - t * 3.0, h = Math.max(.09, .86 * Math.pow(1 - t, 5) + .08); y.ek('krom', simit(.13, .038, 12, 6), [x, h, z], [i % 2 ? PI / 2 : .5, cos(t * 4.2) * -.5, 0], [.75, 1.15, 1]); }
  },
};
const musluk = {
  boy: [3.35, 4.38, 4.4], era: true, aciklama: 'Dev musluk; ağız ucu parca.uc (y≈2.9, z≈+3); parca.sicak / parca.soguk rotation.y', secenek: 'era', parca: 'sicak, soguk, uc',
  kur(y, { era }) {
    const M = ['pirinc', 'krom', 'plastik#eef3fb'][era];
    y.ek(M, torna([[0, 0], [.95, 0], [.95, .16, .06], [.7, .34, .1], [.52, .6, .1], [.48, 1.7], [.62, 1.8, .05], [.62, 2.0, .06], [.42, 2.12]], 34)); y.ek(era === 2 ? neon(RENK.camgobegi) : era ? 'plastik#e5383b' : 'bakir', halka(.47, .56, .16, .05, 32), [0, 1.0, 0]);
    const p = era === 1 ? [[0, 2, 0], [0, 3.1, .05], [0, 3.9, .5], [0, 4.0, 1.5], [0, 3.75, 2.5], [0, 3.2, 2.95], [0, 2.95, 3]] : [[0, 2, 0], [0, 3.6, 0], [0, 4.6, .55], [0, 4.95, 1.5], [0, 4.6, 2.5], [0, 3.8, 3], [0, 3, 3.05]];
    y.ek(M, tup(p, t => .42 - .1 * t, { seg: 44, kenar: 18, uc: false })); const u = p[p.length - 1]; y.ek(M, torna([[.3, .34], [.42, .3, .04], [.46, .0, .05], [.3, -.02, .03], [.27, .14], [0, .14]], 24), [0, u[1] - .15, u[2]]); y.parca('uc', [0, u[1] - .2, u[2]]);
    if (!era) y.ek(M, torna([[0, 0], [.13, 0], [.09, .1], [.2, .28, .1], [0, .5]], 16), [0, 4.93, 1.3]);
    for (const [s, ad, c, h] of [[-1, 'sicak', '#e5383b', 'S'], [1, 'soguk', '#2f7de1', 'B']]) {
      y.ek(M, tup([[s * .3, .95, 0], [s * 1.2, .95, 0]], .22, { seg: 4, kenar: 12, uc: false })); y.ek(M, torna([[0, .55], [.3, .58, .06], [.34, .9, .06], [.34, 1.1, .06], [.2, 1.2], [.17, 1.42], [0, 1.42]], 24), [s * 1.2, 0, 0]);
      y.parca(ad, [s * 1.2, 1.4, 0], [0, 0, 0], y => { if (era === 1) { y.ek({ ad: 'plastik', renk: '#ffffff' }, torna([[0, 0], [.42, .0, .06], [.46, .4, .08], [0, .48]], 28, { dalga: a => 1 + .05 * cos(a * 8) })); } else { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; y.ek(M, torna([[0, .1], [.08, .1], [.07, .42], [.13, .5, .06], [.1, .62, .05], [0, .64]], 12), [0, .14, 0], [PI / 2, 0, a], 1); } y.ek(M, torna([[0, 0], [.2, 0], [.22, .28, .06], [0, .32]], 20)); }
        y.ek(etiket('musluk' + h, 128, 128, x => { x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fillStyle = c; x.fill(); yaz(x, h, 64, 66, 86, '#fff'); }, { saydam: true, puruz: .25 }), disk(era === 1 ? .26 : .17, 22), [0, era === 1 ? .49 : .33, 0], [-PI / 2, 0, 0]); });
    }
  },
};

// ---- tabela ve direk ----
const berber_diregi = {
  boy: [1.49, 4.9, 1.5], era: true, aciklama: 'Dönen berber direği; parca.don rotation.y', secenek: 'era, yuk(5)', parca: 'don',
  kur(y, { era, yuk = 5 }) {
    const M = ['pirinc', 'krom', 'krom'][era], A = ['ceviz', 'plastik#e5383b', 'plastik#1c2a52'][era], h = yuk - 2.1;
    y.ek(A, torna([[0, 0], [.75, 0], [.75, .2, .07], [.5, .4, .1], [0, .4]], 34)); y.ek(M, torna([[.4, .36], [.44, .45, .03], [.38, .6, .05], [.55, .8, .05], [.55, .95, .05], [0, .95]], 32)); y.ek(M, torna([[0, 0], [.55, 0], [.55, .15, .05], [.42, .3, .08], [.36, .4], [0, .4]], 32), [0, .95 + h, 0]);
    y.ek(era === 2 ? neon(RENK.macenta, 1.3) : era ? { ad: 'isik', renk: '#fff2d8', isima: 1.1 } : M, kure(.38, 24, 16), [0, 1.62 + h, 0]); if (!era) y.ek(M, torna([[0, 0], [.08, 0], [.05, .1], [0, .3]], 10), [0, 1.96 + h, 0]);
    const m = serit(era), g = new THREE.CylinderGeometry(.37, .37, h, 30, 1, true), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i) * h / (TAU * .37)); y.parca('don', [0, .95, 0], [0, 0, 0], y => y.ek(m, g, [0, h / 2, 0])); y.ek('cam', new THREE.CylinderGeometry(.47, .47, h, 30, 1, true), [0, .95 + h / 2, 0]);
    for (const s of [-1, 1]) y.ek(M, sil(.045, h, .01, 8), [s * .5, .95, 0]);
  },
};
const tabela = {
  boy: [3.4, 1.3, 0.2], era: true, aciklama: 'Yazılı tabela, yüz +Z, taban y=0; direk:true → ayaklı (+1.2)', secenek: "yazi, alt, en(3.4), yuk(1.3), era, direk, simge", 
  kur(y, { era, yazi = 'BERBER', alt = '', en: W = 3.4, yuk: H = 1.3, direk = false, simge: ad }) {
    const h0 = direk ? 1.2 : 0, M = ['pirinc', 'krom', 'krom'][era];
    if (direk) { for (const s of W > 2.6 ? [-1, 1] : [0]) y.ek(['ceviz', 'krom', 'plastik#1c2a52'][era], sil(.1, 1.4, .03, 14), [s * W * .32, 0, 0]); for (const s of W > 2.6 ? [-1, 1] : [0]) y.ek(M, torna([[0, 0], [.26, 0], [.26, .08, .03], [0, .12]], 18), [s * W * .32, 0, 0]); }
    y.ic([0, h0 + H / 2, 0], [0, 0, 0], 1, y => {
      const s = era ? yuvarlakKare(W, H, era === 2 ? .3 : .18) : cokgen([[-W / 2, -H / 2 + .16, .05], [-W / 2 + .16, -H / 2, .05], [W / 2 - .16, -H / 2, .05], [W / 2, -H / 2 + .16, .05], [W / 2, H / 2 - .16, .05], [W / 2 - .16, H / 2, .05], [-W / 2 + .16, H / 2, .05], [-W / 2, H / 2 - .16, .05]]);
      y.ek(['ceviz', 'plastik#2f7de1', 'plastik#141c3c'][era], ekstrude(s, .2, { pah: .06, ps: 2 })); if (era === 2) y.ek(neon(RENK.macenta), ekstrude(delikli(yuvarlakKare(W - .06, H - .06, .28), [yuvarlakKare(W - .16, H - .16, .24)]), .06, { pah: .01 }), [0, 0, .1]);
      const bw = 768, bh = Math.round(768 * (H - .2) / (W - .2)); y.ek(etiket(['tabela', yazi, alt, era, W, H, ad].join(), bw, bh, (x, w, h) => {
        const R = [['#fff0cf', '#7a2212'], ['#ffffff', '#d62839'], ['#0a1230', '#7ff3ff']][era]; rr(x, 3, 3, w - 6, h - 6, era === 2 ? 60 : 34, R[0]); if (!era) susluCerceve(x, w, h, '#b98432', 16); if (era === 1) { for (let i = 0; i < 2; i++) for (let k = -1; k < 26; k++) { x.fillStyle = ['#e5383b', '#ffffff', '#2f7de1'][(k + 3) % 3]; x.beginPath(); const y0 = i ? h - 26 : 6; x.moveTo(k * 34, y0 + 20); x.lineTo(k * 34 + 17, y0); x.lineTo(k * 34 + 51, y0); x.lineTo(k * 34 + 34, y0 + 20); x.fill(); } }
        const a = ad ? h * .66 : 0; if (ad) simgeCiz(x, ad, h * .5, h / 2, a); const cx = (w + (ad ? h * .82 : 0)) / 2, en = w - 90 - (ad ? h * .82 : 0); if (era === 2) { x.shadowColor = '#35d8ff'; x.shadowBlur = 24; }
        yaz(x, yazi, cx, alt ? h * .42 : h / 2, Math.min(170, h * (alt ? .42 : .56)), R[1], { en }); if (alt) yaz(x, alt, cx, h * .74, h * .17, R[1], { kalin: 700, en });
      }, { saydam: true, ...(era === 2 && { tur: 'isik', isima: 1.4 }) }), duzlem(W - .2, H - .2), [0, 0, .104]);
      if (!era) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) vida(y, [a * (W / 2 - .1), b * (H / 2 - .1) * .0 + b * (H / 2 - .24), .1], [0, 0, 0], .05);
    });
  },
};
const mayin_drone = {
  boy: [1.79, 1.97, 2.06], aciklama: 'Uçan mayın dron: jilet dikenli, tek gözlü; gövde merkezi y=1; parca.pervane rotation.y; yak(0..1) göz', parca: 'pervane, isik',
  kur(y) {
    y.ic([0, 1, 0], [0, 0, 0], 1, y => {
      y.ek({ ad: 'plastik', renk: '#22315f' }, kure(.62, 26, 18)); y.ek('krom', torna([[.6, -.1], [.68, -.08, .03], [.68, .08, .03], [.6, .1]], 32)); y.ek(neon(RENK.macenta), simit(.685, .03, 36, 6), [0, 0, 0], [PI / 2, 0, 0]);
      const D = [[0, -1, 0]]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; D.push([cos(a), 0, sin(a)]); if (i % 2) { D.push([cos(a + .5) * .75, -.66, sin(a + .5) * .75]); } if (i !== 0) D.push([cos(a) * .72, .7, sin(a) * .72]); }
      for (const d of D) { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize())); y.ic([0, 0, 0], [q.x, q.y, q.z], 1, y => { y.ek('krom', torna([[.13, .56], [.13, .68, .03], [.06, .72], [.01, 1.03]], 9)); y.ek('plastik#ff3fb4', halka(.1, .16, .07, .02, 12), [0, .6, 0]); }); }
      y.ek('krom', torna([[0, 0], [.3, 0], [.3, .08, .03], [.22, .12], [.2, .06], [0, .06]], 26), [0, .1, .53], [PI / 2 - .12, 0, 0]);
      y.parca('isik', [0, .1, .6], [0, 0, 0], y => y.ek(neon('#ff3030', 2.4), kure(.19, 18, 12), [0, 0, 0], [0, 0, 0], [1, 1, .5]));
      y.ek('plastik#ffffff', ekstrude((() => { const s = new THREE.Shape(); s.moveTo(0, .04); s.bezierCurveTo(.1, .14, .24, .08, .28, 0); s.bezierCurveTo(.32, -.06, .4, -.02, .38, .1); s.bezierCurveTo(.5, -.08, .34, -.2, .2, -.16); s.bezierCurveTo(.1, -.14, .04, -.08, 0, -.04); s.bezierCurveTo(-.04, -.08, -.1, -.14, -.2, -.16); s.bezierCurveTo(-.34, -.2, -.5, -.08, -.38, .1); s.bezierCurveTo(-.4, -.02, -.32, -.06, -.28, 0); s.bezierCurveTo(-.24, .08, -.1, .14, 0, .04); return s; })(), .08, { pah: .02 }), [0, -.2, .63], [.25, 0, 0], .95);
    });
    y.ek('krom', sil(.05, .24, .01, 10), [0, 1.6, 0]); y.parca('pervane', [0, 1.84, 0], [0, 0, 0], y => { y.ek('plastik#eef3fb', torna([[0, -.04], [.12, -.04], [.12, .04], [0, .1]], 16)); for (let i = 0; i < 3; i++) y.ek('plastik#eef3fb', ekstrude(cokgen([[.05, -.06], [.6, -.13, .1], [.86, 0, .1], [.6, .08, .06], [.05, .05]], .04), .03, { pah: .01 }), [0, 0, 0], [-PI / 2 + .12, 0, i * TAU / 3]); });
  },
  bagla(g, p) { g.userData.yak = yakici(p.isik.children[0], '#ff3030'); g.userData.yak(1); },
};
export default { zaman_tupu, merdiven, kasa, kapi, sabun_kayigi, disli, ibre, sayi, can, kopuk_topu, kopuk_obek, zincir_tipa, musluk, berber_diregi, tabela, mayin_drone };
