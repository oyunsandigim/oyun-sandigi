// Dükkân eşyaları: şişeler, aletler, çay, radyo, televizyon… (dekor ve engel)
import * as THREE from 'three';
import {
  PI, TAU, RENK, rastgele, torna, sil, halka, kutu, kutuT, ekstrude, tup, simit, kure, duzlem, bant, disk, eg,
  yuvarlakKare, cokgen, daireDelik, daireSekil, kopukGeo, etiket, yaz, rr, susluCerceve, simgeCiz, birlestir,
} from './esya-arac.js';
import { tarakYap, vida } from './esya-oyun.js';

const sin = Math.sin, cos = Math.cos;
const parlak = (renk, puruz = .2) => ({ ad: 'plastik', renk, puruz });
// Yatık/dik poz: şekil XY düzleminde çizilir, 'yatik' yüzü yukarı yere serer
const pozla = (y, poz, kal, alt, fn) => poz === 'dik' ? y.ic([0, alt, 0], [0, 0, 0], 1, fn) : y.ic([0, kal, 0], [-PI / 2, 0, 0], 1, fn);

const hamam_tasi = {
  boy: [2.3, 0.76, 2.3], aciklama: 'Dövme bakır hamam tası',
  kur(y) {
    y.ek('bakir', torna([[0, .06], [.5, 0, .1], [.85, .16, 's'], [1.05, .42, 's'], [1.1, .68], [1.17, .74, .03], [1.13, .78, .02], [1.03, .7], [.98, .42, 's'], [.78, .22, 's'], [.42, .1, 's'], [.3, .1], [.24, .22, .06], [0, .27]], 40, { dalga: (t, h, r) => 1 + (h > .1 && h < .66 ? .012 * sin(t * 20) * sin(h * 24) : 0) }));
    for (const [r, h] of [[1.075, .5], [1.09, .58]]) y.ek('pirinc', simit(r, .016, 44, 5), [0, h, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; y.ek('pirinc', kure(.032, 7, 5), [cos(a) * 1.07, .4, sin(a) * 1.07]); }
  },
};
const lastik_ordek = {
  boy: [2.17, 2.3, 2.42], aciklama: 'Güneş gözlüklü lastik ördek (yüzü +Z)', secenek: 'renk',
  kur(y, { renk = '#ffc814' }) {
    const S = parlak(renk, .3);
    y.ek(S, eg(kure(1, 30, 20), v => { const a = v.y; v.x *= .92; v.z *= 1.12; v.y = v.y > 0 ? v.y * .62 : v.y * .6; if (v.z < 0 && a > -.3) v.y += Math.pow(-v.z, 2.2) * .5; if (v.z < -.5) v.x *= 1 - (-v.z - .5) * .75; if (v.z > .3) v.y += (v.z - .3) * .18; }), [0, .6, 0]);
    y.ek(S, kure(.6, 26, 18), [0, 1.56, .38], [0, 0, 0], [1, .98, 1]); y.ek(S, torna([[.62, 0], [.5, .22, 's'], [.44, .5]], 24), [0, .88, .36]);
    for (const s of [-1, 1]) y.ek(S, eg(kure(.5, 16, 12), v => { v.x *= .34; v.y *= .62; if (v.z < 0) { v.y += v.z * v.z * .9; v.y *= 1 + v.z * .6; } }), [s * .9, .74, -.08], [0, s * .12, s * .16]);
    y.ek(S, tup([[0, 2.08, .36], [.02, 2.24, .3], [.06, 2.28, .16]], t => .07 * (1 - t * .7), { seg: 8, kenar: 7 }));
    const g = eg(kure(.3, 18, 12), v => { v.y *= .3; v.z *= 1.15; v.x *= 1.12; v.y += Math.max(0, v.z) * .22; }); y.ek(parlak('#ff7a1a', .3), g, [0, 1.46, .98], [-.1, 0, 0]); y.ek(parlak('#e85f0c', .3), g, [0, 1.37, .94], [.18, 0, 0], .84);
    // gözlük
    for (const s of [-1, 1]) { const c = cokgen([[-.24, .15, .05], [.24, .17, .06], [.2, -.12, .14], [-.12, -.16, .14]].map(p => [p[0] * s, p[1], p[2]]), .05); y.ic([s * .27, 1.71, .88], [-.1, s * .36, 0], 1, y => { y.ek(parlak('#17151c', .12), ekstrude(c, .1, { pah: .03, egri: 5 })); y.ek({ ad: 'krom', renk: '#5a3aa0' }, ekstrude(c, .02, { pah: 0, egri: 5 }), [0, 0, .045], [0, 0, 0], .82); y.ek({ ad: 'krom', renk: '#c9a8ff' }, ekstrude(cokgen([[-.03, .09], [.03, .09], [-.03, -.08], [-.09, -.08]], .01), .01, { pah: 0 }), [-.03, 0, .06]); }); y.ek(parlak('#17151c', .12), tup([[s * .5, 1.76, .78], [s * .62, 1.76, .4], [s * .58, 1.7, .2]], .035, { seg: 6, kenar: 6 })); }
    y.ek(parlak('#17151c', .12), kutu(.14, .06, .07, .02, 1), [0, 1.77, .97]);
  },
};

// ---- şişe ve kutular ----
const KOLONYA = [
  { ad: 'limon', cam: '#fff2a8', sivi: '#ffcf1f', kap: 'altin' }, { ad: 'lavanta', cam: '#e8d8ff', sivi: '#8a5be0', kap: 'krom' }, { ad: 'tutun', cam: '#ffd9a8', sivi: '#a4561c', kap: 'pirinc' },
];
const sise_kolonya = {
  boy: [1.3, 2.88, 1.33], aciklama: 'Kolonya şişesi: 0 limon "80 DERECE LİMON", 1 pompalı lavanta, 2 kare tütün', secenek: 'cesit(0|1|2)',
  kur(y, { cesit = 0 }) {
    const K = KOLONYA[cesit % 3], sivi = { ad: 'plastik', renk: K.sivi, isima: .22, puruz: .15 };
    if (cesit % 3 === 1) {
      y.ek('cam' + K.cam, torna([[0, 0], [.45, 0, .06], [.8, .38, 's'], [.86, .72, 's'], [.7, 1.12, 's'], [.3, 1.36, .1], [.24, 1.5]], 34)); y.ek(sivi, torna([[0, .06], [.42, .06, .05], [.74, .4, 's'], [.79, .7, 's'], [.72, .95, 's'], [0, .97]], 30));
      y.ek(K.kap, torna([[0, 1.42], [.29, 1.42], [.29, 1.62, .04], [.14, 1.7], [.11, 1.95], [0, 1.95]], 24)); y.ek(K.kap, tup([[-.05, 1.86, 0], [.42, 1.86, 0]], .06, { seg: 3, kenar: 10 })); y.ek(K.kap, sil(.09, .1, .02, 12), [.4, 1.86, 0], [0, 0, -PI / 2]);
      y.ek('kadife#7a3fb8', tup([[-.05, 1.86, 0], [-.4, 1.84, .05], [-.72, 1.62, .1], [-.95, 1.3, .12]], .05, { seg: 14, kenar: 7 })); y.ek('kadife#7a3fb8', kure(.27, 18, 12), [-1.04, 1.02, .13], [0, 0, 0], [1, 1.18, 1]); y.ek(K.kap, sil(.1, .12, .02, 12), [-1.0, 1.28, .12]);
      y.ek(etiket('kol1', 512, 256, (x, w, h) => { rr(x, 4, 4, w - 8, h - 8, 110, '#fbf4ff', '#7a3fb8', 9); yaz(x, 'LAVANTA', w / 2, 92, 92, '#6a2fa8', { en: 400 }); yaz(x, 'sıkınca dost olur', w / 2, 172, 44, '#6a2fa8', { kalin: 700, en: 360 }); }, { saydam: true }), eg(bant(.88, .62, 1.45), v => { const r = .872 - Math.pow(v.y / .8, 2) * .2, q = Math.hypot(v.x, v.z); v.x *= r / q; v.z *= r / q; }), [0, .7, 0]);
    } else if (cesit % 3 === 0) {
      y.ek('cam' + K.cam, torna([[0, 0], [.62, 0, .08], [.66, 1.75, .25], [.24, 2.18, .15], [.22, 2.4]], 34)); y.ek(sivi, torna([[0, .07], [.57, .07, .06], [.61, 1.55, .04], [0, 1.57]], 30)); y.ek(K.kap, torna([[0, 2.34], [.3, 2.34], [.3, 2.8, .05], [.2, 2.88], [0, 2.88]], 26, { dalga: (t, h, r) => r > .28 ? 1 + .03 * cos(t * 20) : 1 }));
      y.ek(etiket('kol0', 640, 512, (x, w, h) => { rr(x, 4, 4, w - 8, h - 8, 34, '#fffbe6', '#1f7a3c', 12); yaz(x, '80 DERECE', w / 2, 84, 96, '#1f7a3c', { en: 540 }); // limon
        x.save(); x.translate(w / 2, 240); x.rotate(-.25); x.beginPath(); x.moveTo(-128, 6); x.bezierCurveTo(-96, -92, 84, -96, 104, -14); x.quadraticCurveTo(130, -10, 132, 8); x.quadraticCurveTo(118, 22, 100, 22); x.bezierCurveTo(60, 96, -92, 90, -128, 6); x.fillStyle = '#ffd21f'; x.fill(); x.strokeStyle = '#2a2230'; x.lineWidth = 9; x.stroke(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-40, -36, 34, 13, -.35, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-110, -14); x.bezierCurveTo(-120, -90, -40, -110, -4, -92); x.bezierCurveTo(-20, -50, -70, -30, -110, -14); x.fillStyle = '#3fae4e'; x.fill(); x.stroke(); x.restore();
        yaz(x, 'LİMON', w / 2, 384, 124, '#d98a00', { en: 500, kontur: '#fff', kw: 12 }); yaz(x, 'misafir gelince koş!', w / 2, 462, 42, '#1f7a3c', { kalin: 700 }); }), bant(.655, 1.12, 1.8, .672), [0, .92, 0]);
    } else {
      y.ek('cam' + K.cam, kutuT(1.35, 1.75, .85, .16, 3)); y.ek(sivi, kutuT(1.2, 1.35, .7, .12, 2), [0, .08, 0]); y.ek('cam' + K.cam, torna([[.3, 1.72], [.2, 1.84, .05], [.2, 2.0]], 22)); y.ek(K.kap, kutuT(.5, .22, .5, .05, 2), [0, 1.94, 0]); y.ek(K.kap, kure(.32, 8, 6), [0, 2.42, 0]);
      y.ek(etiket('kol2', 512, 448, (x, w, h) => { x.fillStyle = '#2a1a12'; x.fillRect(0, 0, w, h); susluCerceve(x, w, h, '#e8b75a', 18); yaz(x, 'TÜTÜN', w / 2, 116, 118, '#f6d48a', { en: 400 }); simgeCiz(x, 'biyik', w / 2, 226, 170); x.fillStyle = '#e8b75a'; x.fillRect(90, 300, w - 180, 4); yaz(x, 'KOLONYASI', w / 2, 338, 52, '#f6d48a', { en: 380 }); yaz(x, 'içilmez, koklanır', w / 2, 388, 36, '#e8b75a', { kalin: 700 }); }), duzlem(1.05, .92), [0, .86, .43]);
    }
  },
};
const krem_kutusu = {
  boy: [2.12, 0.72, 2.12], aciklama: 'Yuvarlak teneke "BIYIK KREMİ"; parca.kapak', parca: 'kapak',
  kur(y) {
    y.ek('krom', torna([[0, 0], [1, 0, .06], [1, .4], [.94, .4], [.94, .3], [0, .3]], 40)); y.ek({ ad: 'sabun', renk: '#fff3e0' }, eg(torna([[.94, .3, 0], [.6, .38, 's'], [.3, .34, 's'], [0, .42]], 30), v => { v.y += .03 * sin(v.x * 7 + v.z * 5); }));
    y.parca('kapak', [0, .3, 0], [0, 0, 0], y => { y.ek(parlak('#15467a'), torna([[1.0, 0], [1.05, 0, .02], [1.05, .36, .08], [.96, .42, .03], [0, .42]], 44, { dalga: (t, h, r) => r > 1.03 && h < .3 ? 1 + .008 * cos(t * 44) : 1 }));
      y.ek(etiket('krem', 512, 512, (x, w) => { const c = w / 2; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fillStyle = '#15467a'; x.fill(); x.strokeStyle = '#ffd98a'; x.lineWidth = 8; x.beginPath(); x.arc(c, c, c - 22, 0, TAU); x.stroke(); x.beginPath(); x.arc(c, c, 172, 0, TAU); x.fillStyle = '#fff6e2'; x.fill(); x.stroke(); simgeCiz(x, 'biyik', c, c + 6, 290); yaz(x, 'BIYIK KREMİ', c, c - 90, 58, '#15467a', { en: 250 }); yaz(x, 'dik durdurur', c, c + 104, 36, '#15467a', { kalin: 700 }); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(c + cos(a) * 203, c + sin(a) * 203, i % 2 ? 5 : 9, 0, TAU); x.fill(); } }, { saydam: true, puruz: .3 }), disk(.95, 40), [0, .424, 0], [-PI / 2, 0, 0]); });
  },
};
const sprey = {
  boy: [1.25, 3.32, 1.25], aciklama: 'Saç spreyi kutusu', secenek: 'renk',
  kur(y, { renk = '#d6246e' }) {
    y.ek('krom', torna([[0, 0], [.58, 0], [.64, .08, .03], [.6, .14]], 34)); y.ek(parlak(renk), torna([[.6, .12], [.6, 2.5]], 34)); y.ek('krom', torna([[.6, 2.48], [.64, 2.54, .03], [.6, 2.62, .03], [.5, 2.84, .1], [.24, 2.94, .05], [.24, 3], [0, 3]], 34)); y.ek(parlak('#ffffff'), torna([[0, 2.98], [.2, 2.98], [.2, 3.2, .04], [.15, 3.32], [0, 3.32]], 20)); y.ek(parlak('#23202a'), sil(.04, .05, .01, 10), [0, 3.18, .17], [PI / 2, 0, 0]);
    y.ek(etiket('sprey' + renk, 768, 768, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, renk); g.addColorStop(1, '#5a1470'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, 260); for (let i = 0; i < 28; i++) { x.rotate(TAU / 28); x.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(255,220,80,.2)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-40, -600); x.lineTo(40, -600); x.fill(); } x.restore(); yaz(x, 'ÇELİK GİBİ', w / 2, 170, 128, '#ffe04a', { en: 380, kontur: '#23202a', kw: 20 }); yaz(x, 'SAÇ SPREYİ', w / 2, 300, 110, '#ffffff', { en: 380, kontur: '#23202a', kw: 18 }); simgeCiz(x, 'simsek', w / 2, 460, 170); rr(x, w / 2 - 170, 570, 340, 120, 30, '#23202a'); yaz(x, 'deprem dayanıklı', w / 2, 612, 48, '#ffe04a', { en: 300 }); yaz(x, 'kask yerine geçmez', w / 2, 660, 34, '#fff', { kalin: 700, en: 300 }); }, { puruz: .25 }), bant(.606, 2.0, 3.6, .606, 26), [0, 1.35, 0]);
  },
};
const pudra = {
  boy: [1.39, 2.4, 0.89], aciklama: 'Talk pudrası tenekesi "PUF!"',
  kur(y) {
    const s = yuvarlakKare(1.35, .85, .34); y.ek(parlak('#7fd0c4'), ekstrude(s, 1.8, { pah: .05, egri: 6 }), [0, .9, 0], [-PI / 2, 0, 0]); y.ek('pirinc', ekstrude(yuvarlakKare(1.39, .89, .36), .12, { pah: .04, egri: 6 }), [0, .06, 0], [-PI / 2, 0, 0]); y.ek('pirinc', ekstrude(yuvarlakKare(1.39, .89, .36), .12, { pah: .04, egri: 6 }), [0, 1.8, 0], [-PI / 2, 0, 0]);
    y.ek('pirinc', torna([[.36, 1.84], [.36, 1.98, .03], [.28, 2.02], [.28, 2.18], [.33, 2.2, .02], [.33, 2.36, .04], [0, 2.4]], 28)); for (let i = 0; i < 7; i++) y.ek(parlak('#5a3a20'), sil(.028, .01, 0, 8), [i ? cos(i * PI / 3) * .16 : 0, 2.392, i ? sin(i * PI / 3) * .16 : 0]);
    y.ek(etiket('pudra', 448, 640, (x, w, h) => { rr(x, 6, 6, w - 12, h - 12, 60, '#fff6e6', '#c8853a', 8); for (const [a, b, r] of [[-90, 20, 62], [-30, -26, 80], [50, -10, 76], [104, 30, 50], [0, 40, 80]]) { x.beginPath(); x.arc(w / 2 + a, 270 + b, r, 0, TAU); x.fillStyle = '#ffd5e2'; x.fill(); } yaz(x, 'PUF!', w / 2, 270, 150, '#d62868', { en: 330, kontur: '#fff', kw: 18 }); yaz(x, 'Ense Pudrası', w / 2, 92, 62, '#2c6f66', { en: 370 }); yaz(x, 'hapşırtma garantili', w / 2, 440, 40, '#2c6f66', { kalin: 700, en: 370 }); simgeCiz(x, 'firca', w / 2, 540, 130); }, { saydam: true }), duzlem(.94, 1.34), [0, .93, .428]);
  },
};
const jilet_kutusu = {
  boy: [2.29, 1.45, 0.91], aciklama: 'Jilet kutusu, önünde duran dev jilet',
  kur(y) {
    y.ek(parlak('#1f3f9a', .4), kutuT(2.1, 1.4, .5, .05, 1), [0, 0, -.18]);
    y.ek(etiket('jilet', 640, 420, (x, w, h) => { x.fillStyle = '#1f3f9a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e5383b'; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * .62); x.lineTo(w, h * .2); x.lineTo(w, h); x.fill(); x.fillStyle = '#ffd23c'; x.beginPath(); x.moveTo(0, h * .62); x.lineTo(w, h * .2); x.lineTo(w, h * .26); x.lineTo(0, h * .68); x.fill(); yaz(x, 'KESKİN KARDEŞLER', w / 2, 74, 62, '#fff', { en: 560 }); yaz(x, 'JİLET', w / 2, 226, 180, '#fff', { kontur: '#14225a', kw: 24, en: 500 }); yaz(x, '5 adet • ısırmaz', w / 2, 366, 48, '#fff', { kalin: 700 }); }), duzlem(2.02, 1.32), [0, .7, .073]);
    const s = cokgen([[-.78, -.38, .05], [-.5, -.38, .03], [-.46, -.44, .03], [.46, -.44, .03], [.5, -.38, .03], [.78, -.38, .05], [.78, .38, .05], [.5, .38, .03], [.46, .44, .03], [-.46, .44, .03], [-.5, .38, .03], [-.78, .38, .05]]); s.holes.push(new THREE.Path(cokgen([[-.6, -.05], [-.14, -.05], [-.1, -.13], [.1, -.13], [.14, -.05], [.6, -.05], [.6, .05], [.14, .05], [.1, .13], [-.1, .13], [-.14, .05], [-.6, .05]], .03).getPoints(3).reverse()));
    y.ek('krom', ekstrude(s, .035, { pah: .01 }), [.62, .36, .34], [-.22, .1, .22], .74); y.ek('kagit#e9dcc0', kutuT(2.0, .06, .44, .01, 1), [0, 1.38, -.18]);
  },
};
const kalem_kutu = {
  boy: [1.34, 3.09, 1.53], aciklama: 'Kalemlik: kalemler, tarak, makas',
  kur(y) {
    y.ek('seramik#2f9bb3', torna([[0, 0], [.6, 0, .06], [.62, .3, 's'], [.66, 1.7], [.6, 1.72], [.56, .2], [0, .2]], 30)); y.ek('seramik#fff6e2', halka(.63, .675, .5, .04, 30), [0, .65, 0]);
    y.ek(etiket('kalemlik', 512, 128, (x, w, h) => { yaz(x, 'EMANET, ÇALMA!', w / 2, h / 2, 74, '#b3273a', { en: 480 }); }, { saydam: true }), bant(.68, .4, 2.0), [0, .9, 0]);
    const K = [['#ffc42e', .22, .3, .1], ['#e5383b', -.28, .12, 1.3], ['#2fb65a', .08, -.3, 2.6]]; for (const [c, a, b, r] of K) y.ic([a, .3, b], [b * .55, r, -a * .55], 1, y => { y.ek({ ad: 'boya', renk: c, puruz: .4 }, new THREE.CylinderGeometry(.1, .1, 2.2, 6).toNonIndexed(), [0, 1.1, 0]); y.ek('ahsap#f0cf9a', new THREE.CylinderGeometry(.03, .1, .3, 6), [0, 2.35, 0]); y.ek({ ad: 'boya', renk: c, puruz: .4 }, new THREE.ConeGeometry(.032, .1, 6), [0, 2.55, 0]); });
    y.ic([-.15, 1.9, -.2], [-.12, .3, PI / 2 + .12], 1, y => tarakYap(y, parlak('#8e4fd6'), 2.4, .55, 16, .1));
  },
};
const sabun = {
  boy: [1.93, 0.66, 1.25], aciklama: 'Kalıp sabun', secenek: 'renk, yazi',
  kur(y, { renk = '#9fdc9a', yazi = 'HAMAM' }) { y.ek({ ad: 'sabun', renk }, eg(kutu(1.8, .56, 1.1, .24, 4), v => { const k = 1 + .06 * (1 - (v.x / .9) ** 2) * (1 - (v.z / .55) ** 2); v.y *= k; }), [0, .29, 0]); y.ek(etiket('sabun' + yazi, 384, 224, (x, w, h) => { x.strokeStyle = 'rgba(30,60,30,.4)'; x.lineWidth = 7; x.beginPath(); x.ellipse(w / 2, h / 2, w * .46, h * .44, 0, 0, TAU); x.stroke(); yaz(x, yazi, w / 2, h / 2 - 12, 78, 'rgba(30,60,30,.5)', { en: 280 }); yaz(x, '1926', w / 2, h / 2 + 44, 34, 'rgba(30,60,30,.5)', { kalin: 700 }); }, { saydam: true, puruz: .4 }), duzlem(1.25, .73), [0, .592, 0], [-PI / 2, 0, 0]); y.ek('kopuk', kopukGeo([[-.8, .1, .45, .18], [-.62, .06, .56, .13], [.78, .08, -.42, .16], [.84, .06, .3, .12]], 10)); },
};
const sunger = {
  boy: [2.4, 0.81, 1.6], aciklama: 'Sünger (yaylı zemin olabilir, üst yüz y≈0.8)', secenek: 'renk',
  kur(y, { renk = '#ffd23c' }) { y.ek({ ad: 'havlu', renk, kabart: 1.6 }, kutuT(2.4, .55, 1.6, .16, 3), [0, .26, 0]); y.ek({ ad: 'lastik', renk: '#2f9a55', kabart: 2 }, kutuT(2.4, .3, 1.6, .1, 2)); const r = rastgele(6), c = new THREE.Color(renk).multiplyScalar(.55), h = '#' + c.getHexString(); for (let i = 0; i < 34; i++) { const q = .035 + r() * .07, ust = i < 18; y.ek({ ad: 'boya', renk: h }, disk(q, 9), ust ? [(r() - .5) * 2, .8135, (r() - .5) * 1.25] : [(r() - .5) * 2, .4 + r() * .26, .803], ust ? [-PI / 2, 0, r()] : [0, 0, r()], [1, .75, 1]); } },
};
const havlu_yigini = {
  boy: [3.35, 1.81, 2.19], aciklama: 'Katlı havlu yığını', secenek: 'n(4)',
  kur(y, { n = 4 }) {
    const R = ['#fdf8ee', '#8fd0dc', '#ffd9c2', '#e5686b', '#fdf8ee', '#8fd0dc'], r = rastgele(2); for (let i = 0; i < n; i++) y.ic([(r() - .5) * .14, .235 + i * .45, (r() - .5) * .1], [0, (r() - .5) * .14, 0], 1, y => {
      const c = 'havlu' + R[i % 6]; y.ek(c, eg(kutu(2.8, .23, 1.9, .11, 3), v => { v.y += .02 * sin(v.x * 3 + i); }), [0, .11, 0]); y.ek(c, eg(kutu(2.8, .23, 1.9, .11, 3), v => { v.y += .02 * sin(v.x * 2.4 + i * 2); }), [0, -.11, 0]); y.ek(c, tup([[-1.4, 0, .87], [0, .01, .89], [1.4, 0, .87]], .215, { seg: 8, kenar: 12 })); const s = 'havlu' + (i % 2 ? '#ffffff' : '#e5383b'); for (const x of [-1.0, -.82]) y.ek(s, torna([[.222, 0, 0], [.222, .1, 0]], 14, { yay: PI * 1.1, bas: -PI * .05 }), [x, .003, .876], [0, 0, -PI / 2]);
    });
  },
};
const gazoz_kapagi = {
  boy: [1.04, 0.25, 1.04], aciklama: 'Gazoz kapağı', secenek: 'renk',
  kur(y, { renk = '#e5383b' }) { y.ek('krom', torna([[.4, .02], [.5, .0, .02], [.47, .14, 's'], [.38, .23, 's'], [0, .25]], 84, { dalga: (t, h, r) => 1 + (r > .4 ? .055 * Math.max(-.3, cos(t * 21)) * (r - .38) / .12 : 0) })); y.ek(etiket('gazoz' + renk, 256, 256, (x, w) => { x.beginPath(); x.arc(128, 128, 127, 0, TAU); x.fillStyle = renk; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 108, 0, TAU); x.stroke(); yaz(x, 'GAZOZ', 128, 116, 74, '#fff', { en: 190 }); yaz(x, 'geğirtir', 128, 172, 34, '#fff', { kalin: 700 }); }, { saydam: true, puruz: .25 }), disk(.36, 28), [0, .254, 0], [-PI / 2, 0, 0]); },
};

// ---- dev berber aletleri ----
const ustura = {
  boy: [4.56, 0.37, 2.28], era: true, aciklama: 'Dev ustura; parca.agiz menteşede döner (rotation.z yatikta da yerel)', secenek: "poz:'yatik'|'dik', aci(2.6)", parca: 'agiz',
  kur(y, { poz = 'yatik', aci = 2.6, era }) {
    pozla(y, poz, .18, .72, y => {
      for (const z of [-.1, .1]) y.ek(['ceviz', 'plastik#b3273a', 'plastik#eef3fb'][era], ekstrude(cokgen([[-2.2, -.05, .2], [-1.3, -.24, .5], [0, -.2, .3], [.22, 0, .2], [0, .2, .3], [-1.2, .16, .6], [-2.1, .24, .25]], .1), .1, { pah: .035, egri: 6 }), [0, 0, z]);
      y.ek(['pirinc', 'krom', 'krom'][era], kutu(.22, .32, .12, .04, 1), [-2, .06, 0]); for (const x of [0, -1, -1.9]) for (const s of [-1, 1]) y.ek('pirinc', kure(.07, 10, 6), [x, x ? .0 : 0, s * .15], [0, 0, 0], [1, 1, .5]);
      y.parca('agiz', [0, 0, 0], [0, 0, PI - aci], y => {
        const g = ekstrude(cokgen([[-.25, -.1, .06], [.35, -.08, .1], [.55, -.42, .08], [2.55, -.42, .06], [2.55, .3, .2], [.62, .3, .2], [.4, .1, .1], [-.5, .1, .08], [-.62, .24, .05], [-.7, .16, .05], [-.45, -.06, .1]], .05), .12, { pah: .03 }); y.ek('krom', eg(g, v => { if (v.x > .5) v.z *= Math.max(.06, (v.y + .45) / .72); }));
        y.ek(etiket('usturamarka', 384, 96, (x, w, h) => yaz(x, 'ÇENE GÜZELİ', w / 2, h / 2, 62, 'rgba(40,50,70,.75)', { en: 360 }), { saydam: true, puruz: .3 }), duzlem(1.2, .3), [1.6, .06, .052], [-.09, 0, 0]);
      });
    });
  },
};
const makas_dev = {
  boy: [5.18, 0.32, 2.76], era: true, aciklama: 'Dev makas; userData.ac(0..1) ağzı açar; parca.a, parca.b', secenek: "poz:'yatik'|'dik'(uçlar yukarı), aciklik(.35)", parca: 'a, b',
  kur(y, { poz = 'yatik', era }) {
    const M = ['krom#e8dcc4', 'krom', 'krom'][era], S = ['pirinc', 'plastik#e5383b', 'plastik#ff3fb4'][era], is = y => {
      for (const s of [-1, 1]) y.parca(s < 0 ? 'a' : 'b', [0, 0, s * .055], [0, 0, 0], y => {
        y.ek(M, ekstrude(cokgen([[-.16 * s, -.3], [-.2 * s, .5, .2], [-.13 * s, 2.55, .1], [-.02 * s, 2.72, .02], [.1 * s, .6, .2], [.15 * s, -.2]], .05), .1, { pah: .028 }));
        y.ek(M, tup([[0, -.1, 0], [.06 * s, -.6, 0], [.24 * s, -1.1, 0]], .1, { seg: 8, kenar: 8, yassi: .75 })); const h = new THREE.TorusGeometry(.42, .105, 9, 28); y.ek(S, eg(h, v => { v.y *= 1.22; }), [.42 * s, -1.55, 0], [0, 0, s * .22]); if (s > 0) y.ek(S, tup([[.62, -2.02, 0], [.78, -2.2, 0], [.72, -2.42, 0]], t => .07, { seg: 7, kenar: 7 }));
      });
      y.ek('pirinc', sil(.13, .3, .04, 18), [0, 0, -.15], [PI / 2, 0, 0]); y.ek('celik#6a6f78', kutu(.18, .03, .02, .005, 1), [0, 0, .155], [0, 0, .5]);
    };
    poz === 'dik' ? y.ic([0, 2.35, 0], [0, 0, 0], 1, is) : y.ic([0, .18, 0], [-PI / 2, 0, -PI / 2], 1, is);
  },
  bagla(g, p, { aciklik = .35 }) { g.userData.ac = v => { p.a.rotation.z = -v * .55; p.b.rotation.z = v * .55; }; g.userData.ac(aciklik); },
};
const tarak_dev = {
  boy: [4.98, 0.23, 1.33], aciklama: 'Dev tarak', secenek: "poz:'yatik'|'dik'(dişler yukarı), renk, en(5), dis(22), eksik:true (dişleri eksik)",
  kur(y, { poz = 'yatik', renk = '#1f9bb0', en = 5, dis = 22, eksik = false }) { pozla(y, poz, .12, .68, y => { y.ic([0, 0, 0], [0, 0, poz === 'dik' ? PI : 0], 1, y => { tarakYap(y, parlak(renk, .22), en, 1.35, dis, .22, eksik); for (const z of [-1, 1]) y.ek(etiket('tarakyazi', 512, 96, (x, w, h) => yaz(x, 'SAÇ YOKSA İNDİRİM VAR', w / 2, h / 2, 60, 'rgba(255,255,255,.85)', { en: 490 }), { saydam: true }), duzlem(2.6, .49), [0, .38, z * .113], [0, z < 0 ? PI : 0, poz === 'dik' ? PI : 0]); }); }); },
};
const firca_dev = {
  boy: [1.61, 3.18, 1.61], era: true, aciklama: 'Dev tıraş fırçası', secenek: "era, kopuk:true, poz:'dik'|'yatik'",
  kur(y, { era, kopuk = false, poz = 'dik' }) {
    y.ic(poz === 'dik' ? [0, 0, 0] : [0, .8, 1.5], poz === 'dik' ? [0, 0, 0] : [-PI / 2, 0, 0], 1, y => {
      y.ek(['ceviz', parlak('#e5383b'), parlak('#eef3fb')][era], torna([[0, 0], [.5, 0, .08], [.62, .3, 's'], [.5, .72, 's'], [.3, .98, 's'], [.32, 1.15, 's'], [.46, 1.32]], 32)); y.ek(['pirinc', 'krom', 'krom'][era], torna([[.4, 1.28], [.54, 1.3, .03], [.54, 1.56, .04], [.46, 1.6]], 32)); y.ek(era === 2 ? { ad: 'neon', renk: RENK.macenta, isima: 1.6 } : 'pirinc', simit(.38, .05, 28, 7), [0, .86, 0], [PI / 2, 0, 0]);
      const f = (t, h) => 1 + .028 * sin(t * 30) + .02 * sin(t * 13 + 1); y.ek({ ad: 'sac', renk: '#f4e2bf', tekrar: 1.4 }, torna([[.46, 1.56], [.62, 1.95, 's'], [.78, 2.45, 's'], [.76, 2.8, 's'], [.5, 3.08, 's'], [0, 3.18]], 60, { dalga: f })); y.ek({ ad: 'sac', renk: '#3a2a22', tekrar: 1.4 }, torna([[.44, 1.57], [.655, 1.96, 's'], [.72, 2.14]], 60, { dalga: (t, h) => f(t, h) * (h > 2 ? 1 + .02 * sin(t * 60) : 1) }));
      if (kopuk) y.ek('kopuk', kopukGeo([[0, 3.1, 0, .5], [.45, 2.95, .1, .36], [-.42, 2.98, .15, .38], [.1, 2.95, .5, .36], [-.05, 2.95, -.48, .38], [.15, 3.45, .05, .28], [.62, 2.6, .35, .2]], 12));
    });
  },
};

// ---- kahvehane köşesi ----
const cay_bardagi = {
  boy: [2.02, 2.05, 2.02], aciklama: 'İnce belli çay, tabak, kaşık, iki şeker',
  kur(y) {
    y.ek('seramik#ffffff', torna([[0, 0], [.5, 0], [.52, .05], [.85, .12, 's'], [1.02, .22], [1.0, .26], [.82, .18, 's'], [.5, .11], [0, .11]], 40)); y.ek('seramik#d62839', torna([[.9, .2, 0], [.975, .252, 0]], 40), [0, .006, 0]);
    y.ek({ ad: 'plastik', renk: '#8c1c04', isima: .25, puruz: .08 }, torna([[0, .19], [.36, .19, .04], [.39, .28, 's'], [.33, .62, 's'], [.36, .92, 's'], [.455, 1.24], [0, 1.24]], 30)); y.ek('cam#ffe2cc', torna([[.46, 1.24], [.47, 1.3, 's'], [.5, 1.55]], 32)); y.ek('cam#ffe2cc', torna([[0, .115], [.34, .115, .04], [.37, .19]], 32)); y.ek('altin', simit(.487, .014, 34, 5), [0, 1.53, 0], [PI / 2, 0, 0]);
    y.ek('krom', tup([[.16, .3, .06], [.28, 1.5, .1], [.33, 2.0, .11]], t => .028 + .02 * (t > .8 ? 1 : 0), { seg: 12, kenar: 7, yassi: .7 })); for (const [x, z, a, h] of [[.66, .42, .4, .3], [.74, .1, .9, .3]]) y.ek({ ad: 'boya', renk: '#ffffff' }, kutu(.24, .24, .24, .03, 1), [x, h, z], [0, a, 0]);
  },
};
const tavla = {
  boy: [5, 2.63, 2.6], aciklama: 'Açık tavla: pullar ve zarlar (kapak arkada dik)', 
  kur(y) {
    const kasa = y => { y.ek('ceviz', kutuT(5, .16, 2.5, .04, 1)); for (const s of [-1, 1]) { y.ek('ceviz', kutuT(5, .42, .18, .05, 1), [0, 0, s * 1.16]); y.ek('ceviz', kutuT(.18, .42, 2.5, .05, 1), [s * 2.41, 0, 0]); }
      y.ek(etiket('tavla', 1024, 480, (x, w, h) => { x.fillStyle = '#d9a45e'; x.fillRect(0, 0, w, h); for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { x.fillStyle = (i + k) % 2 ? '#7a2a18' : '#f6e3b8'; const a = w / 12; x.beginPath(); x.moveTo(i * a + 3, k ? h : 0); x.lineTo((i + 1) * a - 3, k ? h : 0); x.lineTo((i + .5) * a, k ? h * .56 : h * .44); x.fill(); x.strokeStyle = '#3a1a10'; x.lineWidth = 3; x.stroke(); } }, { puruz: .4 }), duzlem(4.66, 2.16), [0, .164, 0], [-PI / 2, 0, 0]); };
    y.ic([0, 0, 1.3], [0, 0, 0], 1, kasa); y.ic([0, .22, .02], [PI / 2 + .25, 0, 0], 1, y => y.ic([0, 0, -1.25], [0, 0, 0], 1, kasa)); for (const s of [-1, 1]) y.ek('pirinc', sil(.09, .5, .02, 12), [s * 1.6 - .25, .4, .04], [0, 0, -PI / 2]);
    const pul = (x, z, k, c) => y.ek(parlak(c, .3), torna([[.18, 0], [.18, .11, .03], [.13, .11, 0], [.11, .085, 0], [0, .085]], 16), [x, .165 + k * .11, 1.3 + z]); const X = i => -2.33 + (i + .5) * .388;
    for (const [i, z, n, c] of [[0, -.88, 3, 0], [4, -.88, 2, 1], [6, .88, 4, 1], [11, -.88, 3, 1], [0, .88, 2, 1], [7, -.88, 2, 0], [11, .88, 3, 0]]) for (let k = 0; k < n; k++) pul(X(i), z - Math.sign(z) * k * .37 * (k < 2 ? 1 : 0), k < 2 ? 0 : k - 1, c ? '#2a1a16' : '#fdf0d6');
    const zar = etiket('zar', 128, 128, x => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#b3273a'; for (const a of [30, 98]) for (const b of [28, 64, 100]) { x.beginPath(); x.arc(a, b, 12, 0, TAU); x.fill(); } }); for (const [a, b, r] of [[.3, 1.2, .4], [.75, 1.42, 1.1]]) y.ic([a, .3, b], [0, r, 0], 1, y => { y.ek(parlak('#fffaf0'), kutu(.27, .27, .27, .045, 1)); y.ek(zar, duzlem(.2, .2), [0, .137, 0], [-PI / 2, 0, 0]); y.ek(zar, duzlem(.2, .2), [0, 0, .137]); y.ek(zar, duzlem(.2, .2), [.137, 0, 0], [0, PI / 2, 0]); });
  },
};
const radyo = {
  boy: [3.8, 2.52, 1.65], aciklama: 'Lambalı radyo; parca.ibre position.x −1…1; parca.dugme[0..1] rotation.z', parca: 'ibre, dugme[]',
  kur(y) {
    const s = cokgen([[-1.9, 0, .12], [1.9, 0, .12], [1.9, 1.9, .7], [1.2, 2.4, .5], [-1.2, 2.4, .5], [-1.9, 1.9, .7]]); y.ek('ceviz', ekstrude(s, 1.4, { pah: .1, ps: 3, egri: 8 }), [0, .12, 0]); for (const a of [-1.4, 1.4]) for (const b of [-.45, .45]) y.ek('pirinc', sil(.13, .14, .02, 14), [a, 0, b]);
    y.ek('ahsap#e2b878', ekstrude(cokgen([[-1.68, 0, .08], [1.68, 0, .08], [1.68, 1.68, .6], [1.06, 2.05, .4], [-1.06, 2.05, .4], [-1.68, 1.68, .6]]), .06, { pah: .02, egri: 6 }), [0, .32, .7]);
    y.ek({ ad: 'kumas', renk: '#c9a064', kabart: 1.6 }, ekstrude(cokgen([[-1.3, 0, .1], [1.3, 0, .1], [1.3, .55, .4], [.9, .82, .3], [-.9, .82, .3], [-1.3, .55, .4]]), .05, { pah: .01, egri: 6 }), [0, 1.42, .72]); for (let i = 0; i < 5; i++) { const x = (i - 2) * .46, h = .8 - Math.abs(i - 2) ** 2 * .06; y.ek('ceviz', kutuT(.09, h, .07, .03, 1), [x, 1.42, .755]); }
    y.ek('pirinc', kutu(2.5, .58, .06, .025, 1), [0, 1.02, .73]); y.ek(etiket('radyo', 768, 160, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe9ae'); g.addColorStop(1, '#ffc35a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a2410'; x.lineWidth = 4; x.beginPath(); x.moveTo(30, 82); x.lineTo(w - 30, 82); x.stroke(); for (let i = 0; i <= 20; i++) { const a = 40 + i * (w - 80) / 20; x.beginPath(); x.moveTo(a, 82); x.lineTo(a, i % 5 ? 70 : 58); x.stroke(); } ['ANKARA', 'BERBERLER', 'MARS', 'KOMŞU FM'].forEach((t, i) => yaz(x, t, 110 + i * 182, 32, 32, '#5a2410', { en: 165 })); yaz(x, 'eski türküler • yeni dedikodular', w / 2, 122, 40, '#5a2410', { kalin: 700, en: 640 }); }, { tur: 'isik', isima: .95 }), duzlem(2.36, .46), [0, 1.02, .765]); y.parca('ibre', [.35, 1.05, .775], [0, 0, 0], y => y.ek(parlak('#e5383b'), kutu(.035, .4, .02, .008, 1)));
    [-1.25, 1.25].forEach((x, i) => y.parca('dugme.' + i, [x, .55, .74], [0, 0, 0], y => { y.ek(parlak('#4a2413'), torna([[0, 0], [.24, 0], [.23, .16, .05], [.17, .2], [0, .2]], 26, { dalga: (t, h, r) => r > .2 ? 1 + .03 * cos(t * 16) : 1 }), [0, 0, 0], [PI / 2, 0, 0]); y.ek(parlak('#ffcf7a'), kutu(.03, .15, .02, 0, 0), [0, .09, .2]); })); y.ek('pirinc', halka(.0, .07, .04, .01, 12), [0, .55, .73], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) y.ek('seramik#fff3d6', kutu(.24, .16, .1, .03, 1), [(i - 1.5) * .32, .56, .76]);
  },
};
export const TV_EKRAN = {
  kus: (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b6fd6'); g.addColorStop(1, '#7ec3ff'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.beginPath(); x.ellipse(w * .5, h * .62, 118, 130, 0, 0, TAU); x.fillStyle = '#ffd84a'; x.fill(); x.lineWidth = 9; x.strokeStyle = '#2a2230'; x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.arc(w * .5 + s * 42, h * .44, 34, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.stroke(); x.beginPath(); x.arc(w * .5 + s * 36, h * .45, 13, 0, TAU); x.fillStyle = '#2a2230'; x.fill(); x.beginPath(); x.moveTo(w * .5 + s * 84, h * .3); x.lineTo(w * .5 + s * 18, h * .37); x.stroke(); } x.beginPath(); x.moveTo(w * .5 - 24, h * .54); x.lineTo(w * .5 + 24, h * .54); x.lineTo(w * .5, h * .66); x.closePath(); x.fillStyle = '#ff7a1a'; x.fill(); x.stroke(); simgeCiz(x, 'biyik', w * .5, h * .7, 150); rr(x, 0, h - 74, w, 74, 0, '#d62839'); yaz(x, 'SON DAKİKA: KUŞ SAATE KÜSTÜ', w / 2, h - 36, 38, '#fff', { en: w - 40 }); },
  karinca: (x, w, h) => { const r = rastgele(9); for (let i = 0; i < w; i += 6) for (let j = 0; j < h; j += 6) { const g = 60 + r() * 180 | 0; x.fillStyle = `rgb(${g},${g},${g + 10})`; x.fillRect(i, j, 6, 6); } yaz(x, 'YAYIN YOK', w / 2, h * .42, 84, '#fff', { kontur: '#111', kw: 14 }); yaz(x, 'çay molası', w / 2, h * .64, 52, '#fff', { kontur: '#111', kw: 10 }); },
};
const tup_tv = {
  boy: [4.5, 5.22, 2.76], aciklama: 'Antenli tüplü televizyon', secenek: "ekran:'kus'|'karinca'", parca: 'ekran',
  kur(y, { ekran = 'kus' }) {
    y.ek('ceviz', kutuT(4.5, 3.3, 1.7, .2, 3), [0, .3, .3]); y.ek('plastik#3a2a24', ekstrude(yuvarlakKare(3.6, 2.6, .5), 1.0, { pah: .3, ps: 2 }), [0, 1.95, -.85]); for (const a of [-1.6, 1.6]) for (const b of [-.3, .8]) y.ek('ahsap#d99a52', torna([[0, 0], [.08, 0], [.16, .36], [0, .36]], 12), [a, 0, b]);
    y.ek('plastik#e8dcc0', ekstrude((() => { const s = yuvarlakKare(4.2, 3.0, .2); s.holes.push(new THREE.Path(yuvarlakKare(2.86, 2.4, .4).getPoints(6).map(p => new THREE.Vector2(p.x - .48, p.y + .08)).reverse())); return s; })(), .12, { pah: .04 }), [0, 1.95, 1.16]);
    const g = eg(duzlem(2.9, 2.44, 12, 10), v => { const u = v.x / 1.45, w = v.y / 1.22; v.z = (1 - u * u * .7) * (1 - w * w * .7) * .16; }); y.parca('ekran', [-.48, 2.03, 1.09], [0, 0, 0], y => y.ek(etiket('tv' + ekran, 640, 540, (x, w, h) => { TV_EKRAN[ekran](x, w, h); x.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < h; i += 6) x.fillRect(0, i, w, 2); const q = x.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, h * .8); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.75)'); x.fillStyle = q; x.fillRect(0, 0, w, h); }, { tur: 'isik', isima: .95, puruz: .08 }), g));
    for (const [h, r] of [[2.95, .28], [2.2, .28]]) { y.ek('krom', torna([[0, 0], [r, 0], [r * .92, .14, .04], [0, .16]], 24, { dalga: (t, h, q) => q > r * .85 ? 1 + .03 * cos(t * 14) : 1 }), [1.52, h, 1.21], [PI / 2, 0, 0]); y.ek('plastik#e5383b', kutu(.05, .22, .04, .015, 1), [1.52, h + .06, 1.39]); } for (let i = 0; i < 7; i++) y.ek('plastik#4a3a30', kutu(.72, .05, .05, .02, 1), [1.52, 1.62 - i * .13, 1.225]);
    y.ek(etiket('tvmarka', 256, 64, (x, w, h) => yaz(x, 'GÖRÜR-GÖRMEZ', w / 2, h / 2, 40, '#5a3a20', { en: 240 }), { saydam: true }), duzlem(1.1, .27), [-.48, .62, 1.225]);
    y.ek('krom', torna([[0, 0], [.42, 0], [.36, .12, 's'], [.14, .24, .05], [0, .26]], 24), [0, 3.58, .2]); for (const [s, a, l] of [[-1, .62, 1.7], [1, .42, 1.45]]) y.ic([s * .08, 3.78, .2], [0, 0, -s * a], 1, y => { y.ek('krom', torna([[0, 0], [.035, 0], [.03, l * .5], [.018, l * .52], [.016, l]], 8)); y.ek('krom', kure(.06, 10, 7), [0, l, 0]); });
    y.ek('havlu#fffaf0', eg(duzlem(1.6, 1.1, 8, 6).rotateX(-PI / 2), v => { const k = Math.max(0, v.z - .32); v.y = -k * 1.1 + .01 * sin(v.x * 9); v.z = Math.min(v.z, .33 + k * .1); }), [1.1, 3.63, .82]);
  },
};
const takvim = {
  boy: [2, 3.05, 0.48], aciklama: 'Yapraklı duvar takvimi (sırtı −Z, taban y=0)', secenek: "gun('24'), ay('ARALIK 2026'), soz",
  kur(y, { gun = '24', ay = 'ARALIK 2026', soz = 'Bugün tıraş ol, yarın geç kalırsın.' }) {
    y.ek('kagit#8d1f2a', ekstrude(yuvarlakKare(2, 2.9, .08), .08, { pah: .02 }), [0, 1.45, -.12]); y.ek(etiket('takvimust', 512, 224, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffb45a'); g.addColorStop(1, '#ff6a5a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(w / 2, h, 78, PI, 0); x.fill(); x.fillStyle = '#3a2a50'; for (const [a, b] of [[60, 60], [150, 90], [370, 80], [460, 50]]) { x.fillRect(a - 7, h - b - 50, 14, b + 50); x.beginPath(); x.moveTo(a - 9, h - b - 50); x.lineTo(a, h - b - 88); x.lineTo(a + 9, h - b - 50); x.fill(); } x.beginPath(); x.arc(256, h + 34, 92, PI, 0); x.fill(); yaz(x, 'BERBERLER ODASI', w / 2, 46, 50, '#fff', { kontur: '#3a2a50', kw: 9, en: 470 }); }), duzlem(1.8, .79), [0, 2.4, -.075]);
    y.ek('kagit#fffaf0', kutu(1.7, 1.8, .2, .02, 1), [0, 1.02, .02]); y.ek(etiket(['takvim', gun, ay, soz].join(), 512, 544, (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); rr(x, 0, 0, w, 86, 0, '#d62839'); yaz(x, ay, w / 2, 44, 62, '#fff', { en: 470 }); yaz(x, gun, w / 2, 262, 290, '#d62839', { en: 460 }); x.fillStyle = '#d8ccb4'; x.fillRect(40, 418, w - 80, 4); const k = soz.split(' '), o = Math.ceil(k.length / 2); yaz(x, k.slice(0, o).join(' '), w / 2, 454, 38, '#2a2230', { kalin: 700, en: 460 }); yaz(x, k.slice(o).join(' '), w / 2, 502, 38, '#2a2230', { kalin: 700, en: 460 }); }, { cift: true, puruz: .95 }), eg(duzlem(1.66, 1.76, 6, 8), v => { const t = Math.max(0, -v.y / .88 - .3); v.z += t * t * .4 * (.6 + v.x * .5); }), [0, 1.03, .126]); y.ek('krom', kutu(1.72, .09, .26, .03, 1), [0, 1.95, .02]); y.ek('krom', simit(.09, .025, 16, 6), [0, 2.93, -.12]);
  },
};
export default { hamam_tasi, lastik_ordek, sise_kolonya, krem_kutusu, sprey, pudra, jilet_kutusu, kalem_kutu, sabun, sunger, havlu_yigini, gazoz_kapagi, ustura, makas_dev, tarak_dev, firca_dev, cay_bardagi, tavla, radyo, tup_tv, takvim };
