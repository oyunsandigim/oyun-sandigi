// Oynanış eşyaları 1: saç bahçesi, bulmaca parçaları, düğmeler
import * as THREE from 'three';
import {
  PI, TAU, RENK, ERA_RENK, renkBul, rastgele, yakici, torna, sil, halka, kutu, kutuT, ekstrude, tup, simit, kure, duzlem, bant, disk, eg,
  yuvarlakKare, cokgen, daireDelik, daireSekil, kopukGeo, etiket, yaz, rr, susluCerceve, simgeCiz, renkliSekil, birlestir,
} from './esya-arac.js';

const sin = Math.sin, cos = Math.cos;
// Vida başı
export const vida = (y, p, d = [0, 0, 0], r = .06, m = 'pirinc') => y.ek(m, eg(kure(r, 10, 6), v => { v.z = Math.max(0, v.z) * .6; }), p, d);
// Buhar borusu / vana bileziği
export const bilezik = (y, m, r, yk, kal = .06) => y.ek(m, simit(r, kal, 28, 8), [0, yk, 0], [PI / 2, 0, 0]);
const tel = (a, b, c, d, r) => [[a, 0, b], [a * 1.1, c * .4, b * 1.1], [a * 1.3 + d, c, b * 1.3 + r]];

// ---- saç bahçesi ----
const saksi = {
  boy: [3.33, 1.7, 3.33], era: true, aciklama: 'Saç saksısı; toprak üstü y=1.45', secenek: 'era',
  kur(y, { era }) {
    const G = [[0, 0], [1.02, 0], [1.08, .12], [1.4, 1.2], [1.4, 1.22]], dudak = [[1.4, 1.2], [1.6, 1.24, .05], [1.65, 1.66, .08], [1.42, 1.7, .06], [1.38, 1.3], [0, 1.3]];
    if (era === 0) {
      y.ek({ ad: 'cini', tekrar: 1.6 }, torna([[0, 0], [1.05, 0], [1.12, .12], [1.36, .7, 's'], [1.42, 1.2]], 36)); y.ek('boya#b8623a', torna([[1.38, 1.18], [1.6, 1.2, .06], [1.64, 1.62, .08], [1.44, 1.7, .06], [1.4, 1.3], [0, 1.3]], 36));
      bilezik(y, 'pirinc', 1.42, 1.17, .05); bilezik(y, 'pirinc', 1.1, .1, .06);
    } else if (era === 1) {
      y.ek('seramik#ffffff', torna([[0, 0], [1.02, 0], [1.1, .1], [1.44, 1.25], [1.6, 1.28, .05], [1.64, 1.66, .08], [1.44, 1.72, .06], [1.4, 1.3], [0, 1.3]], 36));
      y.ek('seramik#e5383b', halka(1.605, 1.665, .13, .03, 36), [0, 1.4, 0]); y.ek('seramik#2f7de1', torna([[1.125, .16, 0], [1.165, .16], [1.23, .36], [1.17, .36, 0]], 36));
      y.ek('seramik#ffffff', sil(1.35, .09, .04), [0, -.0, 0]);
    } else {
      y.ek({ ad: 'plastik', renk: '#eef3fb', puruz: .2 }, torna([[0, .1], [.8, .1], [1.0, .16, .1], [1.52, .95, .3], [1.6, 1.6, .1], [1.44, 1.72, .06], [1.4, 1.3], [0, 1.3]], 40));
      y.ek('krom', torna([[0, 0], [.95, 0], [.95, .1], [.7, .16], [0, .16]], 32)); y.ek({ ad: 'neon', renk: RENK.camgobegi, isima: 2 }, torna([[1.47, .82], [1.535, .9], [1.555, 1.02], [1.5, 1.05]], 40, { kose: 0 }));
      y.ek('plastik#1c2a52', halka(1.6, 1.645, .22, .03, 40), [0, 1.34, 0]);
    }
    // toprak
    const r = rastgele(4); y.ek('boya#3b2417', eg(torna([[1.42, 1.3, 0], [1.4, 1.46, 's'], [1, 1.52, 's'], [.5, 1.56, 's'], [0, 1.57]], 28), v => { v.y += (sin(v.x * 9) * cos(v.z * 8)) * .03; }));
    for (let i = 0; i < 16; i++) { const a = r() * TAU, q = .5 + r() * .75, b = .05 + r() * .07; y.ek(i % 3 ? 'boya#5b3a24' : 'boya#8a6a50', kure(b, 7, 5), [cos(a) * q, 1.52, sin(a) * q], [r(), r(), 0], [1, .7, 1]); }
    // etiket
    const E = [['1926', 'SAÇ SAKSISI', 'Güneşe değil, aynaya bakar', '#fff3d6', '#6b2d16'], ['', 'SULAMAYIN', 'KOLONYALAYIN!', '#ffd23c', '#23202a'], ['MÜZE 3026', 'KIL AĞACI', 'tırmanmak serbest, yolmak yasak', '#0c1836', '#6fe8ff']][era];
    const m = etiket('saksi' + era, 512, 256, (x, w, h) => {
      rr(x, 4, 4, w - 8, h - 8, 26, E[3], E[4], 8); if (!era) susluCerceve(x, w, h, E[4], 20);
      yaz(x, E[1], w / 2, era === 1 ? 84 : 116, 74, E[4], { en: 420 }); yaz(x, E[2], w / 2, era === 1 ? 172 : 184, era === 1 ? 62 : 32, era === 1 ? '#d62839' : E[4], { en: 420, kalin: 700 }); if (E[0]) yaz(x, E[0], w / 2, 58, 30, E[4], { kalin: 700 });
    }, era === 2 ? { tur: 'isik', saydam: true, isima: .9 } : { saydam: true });
    y.ic([0, .74, 0], [0, 0, 0], 1, y => { const g = bant(era === 2 ? 1.4 : 1.29, .74, 1.12, era === 2 ? 1.49 : 1.41); y.ek(era ? 'plastik#23202a' : 'pirinc', birlestir([bant(era === 2 ? 1.4 : 1.285, .8, 1.19, era === 2 ? 1.485 : 1.405)])); y.ek(m, g, [0, 0, .025]); });
  },
};
const iksir = {
  boy: [0.57, 0.82, 0.58], aciklama: 'Taşınabilir saç iksiri şişesi (hep aynı)',
  kur(y) {
    const s = [[0, 0], [.27, 0, .05], [.29, .3, .1], [.25, .44, .1], [.1, .54, .05], [.095, .68]];
    y.ek('cam#46d98a', torna([...s, [.13, .69, .02], [.13, .73, .02], [.08, .73]], 26)); y.ek({ ad: 'plastik', renk: '#07a040', isima: .35, puruz: .2 }, torna([[0, .03], [.245, .03, .04], [.262, .3, .08], [.255, .38], [0, .385]], 24));
    y.ek('ahsap#c98f56', torna([[0, .64], [.08, .64], [.1, .8, .03], [0, .82]], 16)); y.ek('kumas#d62839', simit(.105, .022, 18, 6), [0, .6, 0], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) y.ek('kumas#d62839', birlestir([tup([[0, .6, .12], [s * .09, .67, .14], [s * .17, .62, .14], [s * .1, .57, .14], [0, .6, .12]], .02, { seg: 14, kenar: 5 }), tup([[0, .6, .12], [s * .05, .53, .17], [s * .1, .46, .235]], .018, { seg: 6, kenar: 5 })]));
    y.ek(etiket('iksir', 384, 256, (x, w, h) => { rr(x, 4, 4, w - 8, h - 8, 22, '#fff3d6', '#8a4a1c', 8); yaz(x, 'SAÇ İKSİRİ', w / 2, 62, 66, '#7a1f12', { en: 330 }); simgeCiz(x, 'biyik', w / 2, 138, 130); yaz(x, 'bir damla, bin tel!', w / 2, 212, 36, '#5a3a20', { kalin: 700, en: 320 }); }), bant(.286, .27, 2.0, .292), [0, .2, 0]);
    for (const [a, b, r] of [[.1, .28, .03], [-.12, .12, .022], [.02, .33, .02]]) y.ek({ ad: 'neon', renk: '#b8ffcf', isima: 1.2 }, kure(r, 8, 6), [a, b, -.2]);
  },
};
const filiz = {
  boy: [0.85, 1.51, 0.35], aciklama: 'Topraktan çıkan tek kıvırcık saç teli', secenek: 'renk',
  kur(y, { renk = '#6b3a1e' }) {
    const p = [[0, 0, 0], [.05, .3, 0], [-.05, .62, .02], [0, .95, 0]]; for (let i = 1; i <= 14; i++) { const a = i * .62, r = .3 * (1 - i / 17); p.push([.3 - cos(a) * r, 1.06 + sin(a) * r + .05, i * .012]); }
    y.ek({ ad: 'sac', renk, tekrar: 1.5 }, tup(p, t => .052 * (1 - t * .7) + .012, { seg: 46, kenar: 8 }));
    for (const [s, b, r] of [[1, .26, .28], [-1, .44, .22]]) y.ek({ ad: 'sac', renk, tekrar: 1.5 }, tup([[0, b, 0], [s * r * .5, b + .14, .04], [s * r, b + .16, .05], [s * r * 1.35, b + .04, .04]], t => .026 * (1 - t * .8), { seg: 10, kenar: 6 }));
    y.ek('boya#5b3a24', kopukGeo([[0, 0, 0, .16, .6], [.13, 0, .05, .1, .6], [-.12, 0, -.03, .11, .6]], 8));
  },
};
const cali = {
  boy: [3.33, 2.78, 3.27], aciklama: 'Azmış saç çalısı, içinde kaybolmuş tarak', secenek: 'renk',
  kur(y, { renk = '#94562d' }) {
    const r = rastgele(11), a1 = new THREE.Color(renk);
    y.ek({ ad: 'sac', renk: '#' + a1.clone().multiplyScalar(.6).getHexString() }, eg(kure(1.08, 16, 11), v => { const k = 1 + sin(v.x * 7) * .06 + cos(v.z * 8 + v.y * 5) * .07; v.multiplyScalar(k); v.y = Math.max(-.92, v.y * .95); }), [0, .95, 0]);
    const M = new THREE.Vector3(0, .95, 0), kure2 = (f, a, R) => [sin(f) * cos(a) * R, Math.max(.05, .95 + cos(f) * R), sin(f) * sin(a) * R], ref = q => q.clone().sub(M);
    const tel = (p, R, seg, kenar, ys) => { const h = a1.clone().offsetHSL((r() - .5) * .015, (r() - .5) * .12, (r() - .3) * .15); y.ek({ ad: 'sac', renk: '#' + h.getHexString(), tekrar: 1.3 }, tup(p, R, { seg, kenar, uc: false, yassi: ys, ref })); };
    // üç kat dağınık perçem: tepeden dökülür, ucu dışarı kalkar
    [[1.25, 13, 1.12, 1.15], [.72, 13, 1.18, 1.2], [.06, 11, 1.24, 1.25]].forEach(([f0, n, R0, L], kat) => { for (let i = 0; i < n; i++) {
      const a = (i + kat * .45 + r() * .5) / n * TAU, dl = L * (.85 + r() * .3), don = .45 + r() * .35, p = [];
      for (let j = 0; j <= 7; j++) { const t = j / 7, k = Math.max(0, t - .6) / .4; p.push(kure2(f0 + t * dl * (1 - k * .13), a + t * don + sin(t * 7 + i) * .09, R0 + sin(t * PI) * .07 + k * k * (.24 + r() * .16))); }
      tel(p, t => .1 * (1 - Math.pow(t, 2.2) * .9), 11, 6, 2.7);
    } });
    // havaya kalkmış inatçı lüleler
    for (let i = 0; i < 15; i++) {
      const f = .15 + (i / 15) * 1.35, a = i * 2.4 + 1, d = new THREE.Vector3(sin(f) * cos(a), cos(f), sin(f) * sin(a)), t = new THREE.Vector3(-sin(a), .2, cos(a)).multiplyScalar(i % 2 ? 1 : -1), R = .17 + r() * .1, u = .35 + r() * .3, p = [kure2(f, a, 1.05)], c = d.clone().multiplyScalar(1.2 + u).add(M).addScaledVector(t, R);
      for (let j = 0; j <= 11; j++) { const q = PI - j / 11 * TAU * 1.4, k = R * (1 - j / 14); p.push([c.x + t.x * cos(q) * k + d.x * sin(q) * k, c.y + t.y * cos(q) * k + d.y * sin(q) * k, c.z + t.z * cos(q) * k + d.z * sin(q) * k]); }
      tel(p, s => .062 * (1 - s * .7), 20, 5, 1);
    }
    y.ic([.62, 2.02, 1.0], [-.55, .35, -.5], .62, y => tarakYap(y, 'plastik#2f7de1', 2.4, .95, 11));
    y.ek('kumas#ff8fb8', birlestir([-1, 1].map(s => eg(kure(.2, 12, 8), v => { v.x = v.x * 1.25 + s * .24; v.y *= .35 + Math.abs(v.x) * 1.3; v.z *= .45; }))), [-.72, 1.98, .98], [-.5, -.4, .4], 1.35); y.ek('kumas#d84f86', kure(.13, 10, 8), [-.72, 1.98, 1.03]);
  },
};
export function tarakYap(y, m, en, yuk, dis, kal = .16, eksik = false) {
  const p = [[-en / 2, yuk * .55, .1], [-en / 2 + .05, yuk * .92, .14], [0, yuk, 's'], [en / 2 - .05, yuk * .92, .14], [en / 2, yuk * .55, .1]].map(q => q[2] === 's' ? [q[0], q[1], .6] : q);
  y.ek(m, ekstrude(cokgen(p, .05), kal, { pah: kal * .28, ps: 2 }), [0, -yuk / 2, 0]);
  const a = en / dis; for (let i = 0; i < dis; i++) { if (eksik && [4, 5, 11].includes(i % 13)) continue; const uc = i === 0 || i === dis - 1, w = uc ? a * .8 : a * .56; y.ek(m, kutu(w, yuk * .62, kal * .8, Math.min(w, kal) * .3, 1), [-en / 2 + a * (i + .5), yuk * .31 - yuk / 2 + .01, 0]); }
}
const kil_agaci = {
  boy: [3.59, 9.47, 3.68], aciklama: 'Örgülü dev kıl ağacı; gövde r≈1.1, tepesi düz topuz (üstünde durulur)', secenek: 'yuk, renk, tepe:true → palmiye perçem',
  kur(y, { yuk = 9, renk = '#8a4a26', tepe = false }) {
    const C = new THREE.Color(renk), ton = k => '#' + C.clone().offsetHSL(0, .02, k).getHexString(), H = yuk - .55;
    y.ek({ ad: 'sac', renk: ton(-.13) }, torna([[.95, 0], [.82, .6, 's'], [.78, 2, 's'], [.78, H]], 18));
    // yuvarlak örgü: 3 tutam sağa, 3 tutam sola döner, sırayla üste çıkar
    for (let i = 0; i < 6; i++) {
      const s = i < 3 ? 1 : -1, f = (i % 3) / 3 * TAU + (s < 0 ? .5 : 0), tur = H / 9 * 2.1, p = [], n = Math.round(44 * H / 9);
      for (let j = 0; j <= n; j++) { const t = j / n, a = f + s * t * tur * TAU, dal = cos(t * tur * TAU * 3 * 2 / 2 + (s < 0 ? PI : 0) * 0) * .13, R = .84 + s * dal + Math.pow(1 - t, 9) * .3; p.push([cos(a) * R, .05 + t * H, sin(a) * R]); }
      y.ek({ ad: 'sac', renk: ton([.0, .045, -.03, .02, .06, -.015][i]) }, tup(p, t => .25 + .02 * sin(t * 40 + i), { seg: n, kenar: 8, yassi: 2.15, uc: false, ref: q => new THREE.Vector3(q.x, 0, q.z) }));
    }
    // kökler
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, L = 1.45 + (i * 37 % 5) * .07; y.ek({ ad: 'sac', renk: ton(i % 2 ? .03 : -.02) }, tup([[cos(a) * .8, .85, sin(a) * .8], [cos(a) * 1.08, .36, sin(a) * 1.08], [cos(a + .12) * L, .08, sin(a + .12) * L], [cos(a + .3) * (L + .2), .03, sin(a + .3) * (L + .2)]], t => .22 * (1 - t * .85), { seg: 12, kenar: 7 })); }
    // lastik tokalar
    for (const [b, m] of [[H * .335, RENK.camgobegi], [H * .67, RENK.macenta]]) { y.ek('plastik#1c2a52', torna([[1.0, b - .2], [1.2, b - .17, .08], [1.2, b + .17, .08], [1.0, b + .2]], 32)); y.ek({ ad: 'neon', renk: m, isima: 2 }, simit(1.2, .055, 40, 6), [0, b, 0], [PI / 2, 0, 0]); }
    // topuz
    y.ek({ ad: 'sac', renk: ton(-.05), yon: 'x' }, torna([[.8, H - .1], [1.12, H, .15], [1.16, H + .32, .16], [.95, H + .42, .1], [0, H + .42]], 28));
    const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * 3.2 * TAU, R = .1 + t * .92; p.push([cos(a) * R, H + .42, sin(a) * R]); }
    y.ek({ ad: 'sac', renk: ton(.05), yon: 'x' }, tup(p, .15, { seg: 60, kenar: 6, yassi: .85 }));
    if (tepe) for (let i = 0; i < 16; i++) { const a = i * 2.4, L = 1.7 + (i % 4) * .25; y.ek({ ad: 'sac', renk: ton(i % 3 * .03) }, tup([[cos(a) * .3, H + .4, sin(a) * .3], [cos(a) * .7, H + 1.3, sin(a) * .7], [cos(a) * L, H + 1.35, sin(a) * L], [cos(a) * (L + .5), H + .5, sin(a) * (L + .5)]], t => .15 * (1 - t * .8), { seg: 12, kenar: 6 })); }
  },
};
const bukle = {
  boy: [3.12, 1.28, 1.9], aciklama: 'Saç buklesi basamağı: gövde ekseni x=0, düz üst yüzey y=0.5, x 0.7 → uzunluk+1; ucu bigudiye sarılı', secenek: 'uzunluk(2.6), en(1.6), renk, bigudi',
  kur(y, { uzunluk = 2.6, en = 1.6, renk = '#b5602c', bigudi = '#ff6fae' }) {
    const C = new THREE.Color(renk), son = 1 + uzunluk, R = .34, x1 = son - R - .02, n = 6, w = en / n, kal = .1;
    for (let i = 0; i < n; i++) {
      const u = i - (n - 1) / 2, z = u * w, p = [], ton = [.02, -.035, .045, -.01, .05, -.025][i];
      p.push([.62, .1, z * .5], [.95, .34, z * .72], [1.4, .4, z]); for (let j = 1; j <= 3; j++) p.push([1.4 + (x1 - 1.4) * j / 3, .4, z]);
      for (let j = 1; j <= 12; j++) { const a = j / 12 * TAU * 1.1, q = R - j * .006; p.push([x1 + sin(a) * q, .4 - R + cos(a) * q, z * (1 + j * .002)]); } // bigudiye sarılır
      y.ek({ ad: 'sac', renk: '#' + C.clone().offsetHSL(0, .02, ton).getHexString(), yon: 'x', tekrar: 1.6, puruz: .36 }, tup(p, t => kal * (1 - t * .25), { seg: 24, kenar: 7, yassi: w * .56 / kal, ref: (q, t) => t < .02 ? new THREE.Vector3(-1, .4, 0) : q.x > x1 ? new THREE.Vector3(q.x - x1, q.y - .4 + R, 0) : new THREE.Vector3(0, q.y < .2 && t > .6 ? -1 : 1, 0) }));
    }
    // bigudi: delikli pembe silindir
    y.ic([x1, .4 - R, 0], [PI / 2, 0, 0], 1, y => {
      y.ek({ ad: 'plastik', renk: bigudi }, torna([[.14, -en / 2 - .1], [.25, -en / 2 - .1], [.25, en / 2 + .1], [.14, en / 2 + .1], [.14, -en / 2 - .1]], 22));
      for (const s of [-1, 1]) y.ek({ ad: 'plastik', renk: bigudi }, simit(.24, .05, 22, 7), [0, s * (en / 2 + .1), 0], [PI / 2, 0, 0]);
    });
    // gövdeden çıkan alt tutamlar ve toka
    for (const s of [-1, 0, 1]) y.ek({ ad: 'sac', renk: '#' + C.clone().offsetHSL(0, 0, -.08).getHexString() }, tup([[.7, -.62, s * .22], [1.0, -.25, s * .34], [1.5, .12, s * .5], [2.1, .28, s * .55]], t => .17 * (1 - t * .55), { seg: 10, kenar: 7, uc: false }));
    y.ek({ ad: 'plastik', renk: '#2fb6d8' }, kutu(.24, .34, en + .12, .1, 3), [1.38, .355, 0]); y.ek({ ad: 'plastik', renk: '#ffe27a' }, birlestir([-1, 0, 1].map(k => kure(.085, 10, 6).translate(1.505, .36, k * .5)))); y.ek({ ad: 'plastik', renk: '#ffe27a' }, birlestir([-1, 0, 1].map(k => kure(.085, 10, 6).scale(1, .3, 1).translate(1.38, .52, k * .5))));
  },
};

// ---- taşınan ve gösteren şeyler ----
const parlakDugme = renk => ({ ad: 'plastik', renk });
const kumanda = {
  boy: [0.48, 1.04, 0.28], aciklama: 'Taşınabilir "MERDİVEN KUMANDASI 3000"; parca.dugme basılır', parca: 'dugme',
  kur(y) {
    y.ek('plastik#ffc42e', ekstrude(cokgen([[-.2, 0, .1], [.2, 0, .1], [.25, .5, .3], [.21, .8, .12], [-.21, .8, .12], [-.25, .5, .3]], .1), .2, { pah: .05, ps: 3 })); y.ek('lastik', ekstrude(yuvarlakKare(.37, .68, .08), .03, { pah: .01 }), [0, .41, .1]);
    y.ek('krom', torna([[0, .78], [.03, .78], [.02, .82], [.012, .98], [0, .98]], 10), [.13, 0, 0]); y.ek({ ad: 'neon', renk: '#ff3b3b', isima: 2 }, kure(.04, 10, 8), [.13, 1, 0]);
    y.ek(etiket('kumanda', 256, 192, (x, w, h) => { rr(x, 0, 0, w, h, 14, '#0c2030'); yaz(x, 'MERDİVEN', w / 2, 36, 40, '#8ff7ff', { en: 230 }); yaz(x, 'KUMANDASI', w / 2, 78, 40, '#8ff7ff', { en: 230 }); yaz(x, '3000', w / 2 + 28, 142, 72, '#ffd84a', { en: 150 }); simgeCiz(x, 'merdiven', 44, 142, 78); }, { tur: 'isik', isima: 1.1 }), duzlem(.32, .23), [0, .61, .118]);
    y.parca('dugme', [0, .32, .11], [0, 0, 0], y => { y.ek('plastik#e5383b', sil(.115, .07, .03, 20), [0, 0, 0], [PI / 2, 0, 0]); });
    for (const [a, r] of [[-.12, RENK.camgobegi], [0, '#7dff9a'], [.12, RENK.macenta]]) y.ek(parlakDugme(r), sil(.035, .03, .01, 12), [a, .15, .11], [PI / 2, 0, 0]);
  },
};
const PLAKA_RENK = ['#fff3d6', '#ffffff', '#0f1c40'];
const simge = {
  boy: [1.5, 1.5, 0.18], era: true, aciklama: 'Resimli levha (ön yüz +Z)', secenek: "simge:'makas'|'tarak'|'ustura'|'firca'|'sabun'|'biyik' (ayrıca ok, damla, saat, el, ayak, simsek, merdiven, soru), era",
  kur(y, { era, simge: ad = 'makas' }) {
    y.ek(['ceviz', 'plastik#e5383b', 'plastik#eef3fb'][era], ekstrude(yuvarlakKare(1.5, 1.5, .28), .15, { pah: .045, ps: 3 }), [0, .75, 0]);
    y.ek(['pirinc', 'krom', { ad: 'neon', renk: ERA_RENK[2], isima: 1.8 }][era], ekstrude((() => { const s = yuvarlakKare(1.34, 1.34, .22); s.holes.push(new THREE.Path(yuvarlakKare(1.24, 1.24, .19).getPoints(6).reverse())); return s; })(), .05, { pah: .012 }), [0, .75, .075]);
    y.ek(etiket('simge' + ad + era, 384, 384, (x, w) => { rr(x, 0, 0, w, w, 62, PLAKA_RENK[era]); if (era === 2) { x.shadowColor = '#7ff0ff'; x.shadowBlur = 16; rr(x, 34, 34, w - 68, w - 68, 60, '#cdeeff'); x.shadowBlur = 0; } simgeCiz(x, ad, w / 2, w / 2, w * (era === 2 ? .7 : .8)); }, { saydam: true, puruz: .35, ...(era === 2 && { tur: 'isik', isima: .8 }) }), duzlem(1.25, 1.25), [0, .75, .082]);
    if (!era) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) vida(y, [a * .69, .75 + b * .69, .07], [0, 0, 0], .05);
  },
};
const tus = {
  boy: [1.2, 0.44, 1.2], era: true, aciklama: 'Üstünde resim olan yuvarlak tuş; yazı +Z tarafından okunur; parca.ust iner (0.16)', secenek: 'simge, renk (halka: renk adı ya da kodu), era, r(0.6)', parca: 'ust',
  kur(y, { era, simge: ad = 'makas', renk, r = .6 }) {
    y.ek(['pirinc', 'krom', 'plastik#1c2a52'][era], torna([[0, 0], [r, 0], [r, .16, .06], [r * .86, .2], [r * .84, .12], [0, .12]], 32));
    if (era === 2) y.ek({ ad: 'neon', renk: ERA_RENK[2], isima: 1.6 }, simit(r * .99, .03, 32, 6), [0, .1, 0], [PI / 2, 0, 0]);
    y.parca('ust', [0, .14, 0], [0, 0, 0], y => tusBasi(y, r, ad, renk, era));
  },
};
// Tuş başı: +Y'ye bakar
export function tusBasi(y, r, ad, renk, era, sonuk = false) {
  const R = renk ? renkBul(renk).renk : ['#7a2a18', '#e5383b', '#22315f'][era];
  y.ek(sonuk ? { ad: 'bakir', renk: '#8a7a66', puruz: .95, metal: .3 } : ['pirinc', 'krom', 'krom'][era], torna([[0, 0], [r * .5, 0], [r * .82, .1, .05], [r * .82, .27, .05], [r * .74, .3], [0, .3]], 26));
  y.ek(etiket(['tus', ad, era, sonuk, R].join(), 256, 256, (x, w) => { x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, TAU); x.fillStyle = sonuk ? '#6a5a4c' : R; x.fill(); x.beginPath(); x.arc(w / 2, w / 2, w * .425, 0, TAU); x.fillStyle = sonuk ? '#cdbb9a' : era === 2 ? '#e8f8ff' : '#fff6e2'; x.fill(); if (sonuk) x.globalAlpha = .45; simgeCiz(x, ad, w / 2, w / 2, w * .68); x.globalAlpha = 1; if (sonuk) { x.strokeStyle = 'rgba(90,50,20,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(40, 90); x.lineTo(110, 130); x.lineTo(130, 200); x.stroke(); } }, { saydam: true, puruz: sonuk ? .8 : .25 }), disk(r * .76), [0, .304, 0], [-PI / 2, 0, 0]);
}
const muze_etiketi = {
  boy: [2.8, 2.71, 1.03], aciklama: 'Hologram müze etiketi; parca.panel yavaşça salınabilir', secenek: "baslik, alt, renk ('kirmizi'… → renkli şekil), ustsatir", parca: 'panel',
  kur(y, { baslik = 'Kafa Tırmığı', alt = 'saç ekim çağından kalma', renk, ustsatir = 'MÜZE • ESER' }) {
    y.ek('plastik#eef3fb', torna([[0, 0], [.5, 0], [.5, .12, .05], [.34, .3, .08], [0, .3]], 28)); y.ek('plastik#1c2a52', halka(.36, .515, .06, .02, 28), [0, .05, 0]); y.ek({ ad: 'neon', renk: RENK.camgobegi, isima: 2.4 }, sil(.2, .05, .02, 20), [0, .29, 0]);
    y.ek({ ad: 'hologram', renk: RENK.camgobegi, isima: .5 }, new THREE.CylinderGeometry(1.1, .16, .85, 4, 1, true).rotateY(PI / 4).scale(1, 1, .12), [0, .78, 0]);
    y.parca('panel', [0, 1.9, 0], [0, 0, 0], y => {
      const m = etiket('muze' + baslik + alt + renk + ustsatir, 768, 448, (x, w, h) => {
        rr(x, 10, 10, w - 20, h - 20, 40, 'rgba(6,26,58,.86)', '#5ae6ff', 8); x.fillStyle = '#5ae6ff'; for (const a of [40, w - 160]) x.fillRect(a, h - 16, 120, 12);
        const k = renk ? 130 : 0; if (renk) { x.save(); x.shadowColor = renkBul(renk).renk; x.shadowBlur = 26; renkliSekil(x, renk, 132, h / 2 + 10, 74, '#ffffff', 12); x.restore(); }
        yaz(x, ustsatir, w / 2 + k * .75, 72, 32, '#7ff0ff', { kalin: 700, en: 420, aralik: 4 }); yaz(x, baslik, w / 2 + k * .75, 190, 104, '#ffffff', { en: renk ? 470 : 660 }); yaz(x, alt, w / 2 + k * .75, 312, 46, '#bff6ff', { kalin: 700, en: renk ? 470 : 640 });
        x.globalAlpha = .08; x.fillStyle = '#9ff'; for (let i = 20; i < h - 20; i += 8) x.fillRect(14, i, w - 28, 3); x.globalAlpha = 1;
      }, { tur: 'holo' });
      for (const s of [0, PI]) y.ek(m, duzlem(2.8, 1.63), [0, 0, s ? -.01 : .01], [0, s, 0]);
    });
  },
};
const renk_notu = {
  boy: [2.07, 2.06, 0.32], era: true, aciklama: 'Renk sırası notu; her rengin kendi şekli ve numarası var', secenek: "renkler:['kirmizi',…] (en çok 8), baslik, era",
  kur(y, { era, renkler = ['kirmizi', 'mavi', 'sari', 'yesil'], baslik }) {
    const n = renkler.length, sut = n <= 4 ? 2 : n <= 6 ? 3 : 4, W = [2, 2, 2.5][sut - 2] || 2, sat = Math.ceil(n / sut), H = W === 2.5 ? 1.9 : 2;
    const m = etiket('not' + era + renkler + baslik, 640, Math.round(640 * H / W), (x, w, h) => {
      x.fillStyle = ['#f6e6bf', '#ffe25a', '#0c1836'][era]; x.fillRect(0, 0, w, h); const M = era === 2 ? '#8ff3ff' : '#3a2a30';
      if (era === 1) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(200,150,0,.35)'); g.addColorStop(.16, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.18)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
      yaz(x, baslik || ['ŞİFRE, UNUTMA!', 'KASANIN ŞİFRESİ', 'ŞİFRE KAYDI'][era], w / 2, era === 1 ? 84 : 66, 66, M, { en: w - 60 }); yaz(x, 'kimseye söyleme (özellikle kuşa)', w / 2, era === 1 ? 136 : 122, 32, M, { kalin: 700, en: w - 80 });
      const ust = era === 1 ? 166 : 150, a = w / sut, b = (h - ust - 14) / sat;
      renkler.forEach((r, i) => { const cx = a * (i % sut + .5), cy = ust + b * ((i / sut | 0) + .5), q = Math.min(a, b) * .3; renkliSekil(x, r, cx + q * .1, cy - q * .12, q, era === 2 ? '#ffffff' : '#2a2230'); x.beginPath(); x.arc(cx - q * 1.05, cy - q * .95, q * .42, 0, TAU); x.fillStyle = M; x.fill(); yaz(x, i + 1, cx - q * 1.05, cy - q * .95, q * .66, era === 2 ? '#0c1836' : '#fff'); yaz(x, renkBul(r).ad, cx, cy + q * 1.3, q * .5, M, { kalin: 700 }); });
    }, { cift: true, puruz: .9, ...(era === 2 && { tur: 'isik', isima: .9 }) });
    const kiv = g => eg(g, v => { const t = Math.max(0, -v.y / H * 2 - .35); v.z += t * t * .35 + Math.max(0, (v.x / W * 2 - .5)) * t * .3; });
    y.ek(m, kiv(duzlem(W, H, 8, 10)), [0, H / 2 + .02, .05], [-.03, 0, era === 1 ? -.035 : 0]);
    if (era === 1) { y.ek({ ad: 'plastik', renk: '#e5383b', puruz: .2 }, torna([[0, 0], [.05, 0], [.05, .06], [.11, .08], [.13, .12, .03], [.07, .17], [.07, .24], [.12, .28, .03], [0, .3]], 18), [0, H - .08, .04], [PI / 2, 0, 0]); }
    else { y.ek(era ? 'plastik#eef3fb' : 'ceviz', ekstrude(yuvarlakKare(W + .2, H + .16, .1), .1, { pah: .03, ps: 2 }), [0, H / 2 + .08, -.05]); if (!era) for (const s of [-1, 1]) vida(y, [s * (W / 2 - .12), H - .1, .07], [0, 0, 0], .07); else y.ek({ ad: 'neon', renk: RENK.camgobegi, isima: 1.6 }, kutu(W, .05, .05, .02, 1), [0, H + .1, .02]); }
  },
};

// ---- ayna ve lazer (ışın yüksekliği y=1.35) ----
const ayna_ayakli = {
  boy: [1.9, 2.14, 1], era: true, aciklama: 'Döner ayaklı ayna; merkez y=1.35, ayna yüzü +Z; toz(0..1)', secenek: 'era, toz(1)', parca: 'ayna, toz',
  kur(y, { era }) {
    const M = ['pirinc', 'krom', 'plastik#eef3fb'][era], K2 = ['ceviz', 'plastik#e5383b', 'plastik#1c2a52'][era];
    y.ek(K2, torna([[0, 0], [.5, 0], [.5, .1, .04], [.42, .16], [0, .2]], 32)); y.ek(M, torna([[.4, .15], [.44, .19], [.3, .24], [.12, .3, .05], [.08, .4, .03], [.13, .46], [.06, .52], [0, .52]], 24)); if (era === 2) y.ek({ ad: 'neon', renk: ERA_RENK[2], isima: 2 }, simit(.505, .03, 32, 6), [0, .07, 0], [PI / 2, 0, 0]);
    y.parca('ayna', [0, .5, 0], [0, 0, 0], y => {
      // U çatal
      const p = []; for (let i = 0; i <= 12; i++) { const a = -PI / 2 - PI / 2 + i / 12 * PI; p.push([cos(a + PI) * -.86, .87 + sin(a) * .8, 0]); }
      y.ek(M, tup([[-.86, .87, 0], [-.8, .5, 0], [-.55, .18, 0], [-.2, .04, 0], [0, .03, 0], [.2, .04, 0], [.55, .18, 0], [.8, .5, 0], [.86, .87, 0]], .055, { seg: 30, kenar: 8 }));
      for (const s of [-1, 1]) { y.ek(M, kure(.09, 12, 8), [s * .86, .87, 0]); y.ek(M, sil(.045, .14, .01, 10), [s * .74, .87, 0], [0, 0, -s * PI / 2]); }
      y.ic([0, .85, 0], [0, 0, 0], 1, y => {
        y.ek(K2, torna([[0, -.1], [.6, -.1, .1], [.75, -.03, .03], [.75, .03, .03], [.66, .06]], 40), [0, 0, 0], [PI / 2, 0, 0]); y.ek(M, simit(.7, .065, 44, 10), [0, 0, .035]);
        y.ek('ayna', disk(.665, 40), [0, 0, .052]);
        if (!era) { for (let i = 0; i < 20; i++) y.ek(M, kure(.045, 8, 6), [cos(i / 20 * TAU) * .7, sin(i / 20 * TAU) * .7, .085]); y.ek(M, ekstrude(cokgen([[-.26, 0], [-.16, .13], [-.06, .1], [0, .2], [.06, .1], [.16, .13], [.26, 0]], .05), .08, { pah: .025, ps: 2 }), [0, .72, 0]); }
        else y.ek(era === 1 ? 'krom' : { ad: 'neon', renk: ERA_RENK[2], isima: 1.5 }, simit(.77, .02, 44, 6));
      });
      y.parca('toz', [0, .85, .065], [0, 0, 0], y => y.ek(etiket('toz', 384, 384, (x, w) => {
        const r = rastgele(3); x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, TAU); x.clip(); x.fillStyle = 'rgba(176,160,136,.93)'; x.fillRect(0, 0, w, w);
        for (let i = 0; i < 900; i++) { const q = 2 + r() * 16; x.fillStyle = r() < .5 ? 'rgba(214,200,176,.16)' : 'rgba(120,104,84,.14)'; x.beginPath(); x.arc(r() * w, r() * w, q, 0, TAU); x.fill(); }
        x.strokeStyle = 'rgba(96,80,64,.9)'; x.lineWidth = 11; for (const s of [-1, 1]) { x.beginPath(); x.arc(w / 2 + s * 58, 138, 8, 0, TAU); x.stroke(); } x.beginPath(); x.arc(w / 2, 196, 70, .3, PI - .3); x.stroke(); yaz(x, 'BENİ SİL!', w / 2, 306, 52, 'rgba(96,80,64,.95)');
      }, { saydam: true, puruz: 1, sira: 3 }), disk(.665, 32)));
    });
  },
  bagla(g, p, { toz = 1 }) { const m = p.toz.children[0]; m.material = m.material.clone(); m.castShadow = false; g.userData.toz = v => { m.material.opacity = v; p.toz.visible = v > .01; }; g.userData.toz(toz); },
};
const lazer_kaynagi = {
  boy: [1.27, 1.83, 1.97], aciklama: 'Lazer epilasyon tabancası; ışın y=1.35, +Z yönünde, parca.uc çıkış noktası; yak(0..1)', parca: 'uc, isik',
  kur(y) {
    y.ek('plastik#1c2a52', torna([[0, 0], [.62, 0], [.62, .12, .05], [.45, .24, .06], [0, .24]], 32)); y.ek('krom', torna([[.2, .2], [.16, .3], [.13, .75], [.2, .84], [0, .84]], 20)); y.ek({ ad: 'neon', renk: RENK.macenta, isima: 1.8 }, simit(.6, .035, 32, 6), [0, .14, 0], [PI / 2, 0, 0]);
    y.ek('plastik#1c2a52', kutu(.2, .62, .5, .08, 2), [-.46, 1.18, -.1]); y.ek('plastik#1c2a52', kutu(.2, .62, .5, .08, 2), [.46, 1.18, -.1]); y.ek('plastik#1c2a52', kutu(1.0, .18, .5, .08, 2), [0, .9, -.1]);
    y.ic([0, 1.35, 0], [PI / 2, 0, 0], 1, y => { // saç kurutma biçimli gövde, ekseni +Z
      y.ek({ ad: 'plastik', renk: '#eef3fb', puruz: .2 }, torna([[0, -.95], [.22, -.93, .08], [.42, -.7, 's'], [.47, -.4, 's'], [.42, 0, 's'], [.27, .3, .1], [.24, .42]], 32)); y.ek('plastik#ff3fb4', halka(.4, .475, .1, .03, 32), [0, -.2, 0]);
      y.ek('krom', torna([[.24, .36], [.33, .4, .03], [.36, .62, .04], [.27, .64], [.2, .45], [0, .45]], 28)); for (let i = 0; i < 3; i++) y.ek('krom', simit(.3 - i * .045, .025, 24, 6), [0, .64 + i * .1, 0], [PI / 2, 0, 0]);
      y.ek('krom', sil(.035, .4, .01, 10), [0, .5, 0]);
    });
    y.parca('isik', [0, 1.35, .93], [0, 0, 0], y => y.ek({ ad: 'neon', renk: '#ff3b5c', isima: 2.5 }, kure(.09, 14, 10)));
    y.parca('uc', [0, 1.35, 1]); for (const s of [-1, 1]) vida(y, [s * .565, 1.35, -.1], [0, s * PI / 2, 0], .12, 'krom');
    y.ek(etiket('lazer', 256, 128, (x, w, h) => { rr(x, 0, 0, w, h, 20, '#ffc42e'); for (let i = -1; i < 9; i++) { x.fillStyle = '#23202a'; x.beginPath(); x.moveTo(i * 36, h); x.lineTo(i * 36 + 18, h); x.lineTo(i * 36 + 34, h - 20); x.lineTo(i * 36 + 16, h - 20); x.fill(); } yaz(x, 'EPİLASYON', w / 2, 40, 44, '#23202a', { en: 230 }); yaz(x, '3026 • gıdıklar', w / 2, 82, 30, '#23202a', { en: 220 }); }, { saydam: true }), duzlem(.62, .31), [0, .42, .5], [-.25, 0, 0]);
    y.ek('plastik#1c2a52', kutu(.7, .38, .08, .05, 2), [0, .42, .455], [-.25, 0, 0]);
  },
  bagla(g, p) { g.userData.yak = yakici(p.isik.children[0], '#ff3b5c'); g.userData.yak(1); },
};
const lazer_alici = {
  boy: [1.72, 2.21, 1.2], aciklama: 'Lazer alıcısı; hedef y=1.35, +Z yüzü; yak(0..1) kristali ve halkaları aydınlatır', parca: 'isik, kristal',
  kur(y) {
    y.ek('plastik#1c2a52', torna([[0, 0], [.6, 0], [.6, .12, .05], [.4, .24, .06], [0, .24]], 32)); y.ek('krom', torna([[.18, .2], [.14, .3], [.12, .7], [0, .7]], 18));
    y.ic([0, 1.35, 0], [PI / 2, 0, 0], 1, y => { y.ek({ ad: 'plastik', renk: '#eef3fb', puruz: .2 }, torna([[0, -.32], [.3, -.3, .08], [.6, -.12, 's'], [.84, .16, .05], [.8, .22, .04], [.76, .2]], 40)); y.ek('plastik#141c3c', torna([[.8, .2, 0], [.7, .12, .04], [.4, -.05, 's'], [.2, -.09, 's'], [0, -.1]], 40)); y.ek('krom', simit(.82, .04, 40, 8), [0, .2, 0], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) y.ek('krom', tup([[cos(i * 2.094) * .62, .06, sin(i * 2.094) * .62], [cos(i * 2.094) * .4, .3, sin(i * 2.094) * .4], [cos(i * 2.094) * .14, .36, sin(i * 2.094) * .14]], .03, { seg: 8, kenar: 6 })); });
    y.parca('isik', [0, 1.35, 0], [0, 0, 0], y => { for (const [r, z] of [[.3, .0], [.5, .06], [.68, .15]]) y.ek({ ad: 'neon', renk: '#5dff8f', isima: 1.5 }, simit(r, .03, 36, 6), [0, 0, z]); });
    y.parca('kristal', [0, 1.35, .34], [0, 0, 0], y => y.ek({ ad: 'neon', renk: '#5dff8f', isima: 1.5 }, new THREE.OctahedronGeometry(.19, 0), [0, 0, 0], [0, 0, 0], [.8, 1.15, .8]));
  },
  bagla(g, p) { const a = yakici(p.isik.children[0], '#5dff8f'), b = yakici(p.kristal.children[0], '#5dff8f'); g.userData.yak = v => { a(v); b(v); }; g.userData.yak(0); },
};

// ---- basılan, çekilen, çevrilen ----
const plaka = {
  boy: [2.7, 0.34, 2.7], era: true, aciklama: 'Basınç plakası; parca.ust 0.14 iner; yak(0..1) halkayı aydınlatır', secenek: 'era, r(1.2), renk, simge(ayak)', parca: 'ust, isik',
  kur(y, { era, r = 1.2, simge: ad = 'ayak', renk }) {
    const R = r + .15, E = renk ? renkBul(renk).renk : ERA_RENK[era];
    y.ek(['ceviz', 'lastik', 'plastik#1c2a52'][era], torna([[0, 0], [R, 0], [R, .1, .04], [R - .07, .16], [r - .05, .16], [r - .05, .05], [0, .05]], 44));
    y.parca('isik', [0, .15, 0], [PI / 2, 0, 0], y => y.ek({ ad: 'neon', renk: E, isima: 1.5 }, simit(r + .015, .05, 48, 8)));
    y.parca('ust', [0, .05, 0], [0, 0, 0], y => {
      y.ek(['pirinc', 'plastik#e5383b', 'plastik#eef3fb'][era], torna([[0, 0], [r - .08, 0], [r - .08, .24, .05], [r - .2, .3, .03], [r - .3, .28], [0, .28]], 44)); if (!era) for (let i = 0; i < 12; i++) vida(y, [cos(i / 12 * TAU) * (r - .2), .28, sin(i / 12 * TAU) * (r - .2)], [-PI / 2, 0, 0], .05);
      y.ek(etiket('plaka' + era + ad, 384, 384, (x, w) => { const c = w / 2; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fillStyle = ['#7a3b1c', '#fff4ea', '#10204a'][era]; x.fill(); x.strokeStyle = ['#ffd58a', '#e5383b', '#5ae6ff'][era]; x.lineWidth = 10; x.beginPath(); x.arc(c, c, c - 18, 0, TAU); x.stroke(); x.save(); if (ad === 'ayak') { x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(c, c, 92, 0, TAU); x.fill(); } simgeCiz(x, ad, c, c, ad === 'ayak' ? 150 : 230); x.restore(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.beginPath(); x.moveTo(c + cos(a) * 138, c + sin(a) * 138); x.lineTo(c + cos(a) * 158, c + sin(a) * 158); x.lineWidth = 6; x.stroke(); } }, { saydam: true, puruz: .5 }), disk(r - .31, 40), [0, .286, 0], [-PI / 2, 0, 0]);
    });
  },
  bagla(g, p, { era, renk }) { g.userData.yak = yakici(p.isik.children[0], renk ? renkBul(renk).renk : ERA_RENK[era]); g.userData.yak(.25); },
};
const kol = {
  boy: [1.5, 2.8, 1.53], era: true, aciklama: 'Büyük şalter kolu; parca.kol rotation.x −0.7…+0.7; yak(0..1) lamba', secenek: 'era, renk', parca: 'kol, isik',
  kur(y, { era, renk }) {
    const A = ['ceviz', 'plastik#2f7de1', 'plastik#eef3fb'][era], B = ['pirinc', 'krom', 'krom'][era];
    y.ek(A, kutuT(1.4, .5, 1.4, .1, 3)); y.ek(B, kutuT(1.5, .1, 1.5, .04, 2)); y.ek(B, ekstrude((() => { const s = yuvarlakKare(1.1, 1.2, .15); s.holes.push(new THREE.Path(yuvarlakKare(.3, .96, .1).getPoints(5).reverse())); return s; })(), .07, { pah: .02 }), [0, .52, 0], [-PI / 2, 0, 0]); y.ek('lastik#17171c', kutu(.3, .02, .96, .01, 1), [0, .5, 0]);
    for (const s of [-1, 1]) { y.ek(B, ekstrude(daireDelik(cokgen([[-.4, 0], [.4, 0], [.2, .42, .2], [-.2, .42, .2]], .06), 0, .2, .06), .12, { pah: .025 }), [s * .3, .54, 0], [0, PI / 2, 0]); for (const z of [-.5, .5]) vida(y, [s * .46, .555, z], [-PI / 2, 0, 0], .06, B); }
    y.ek(B, sil(.07, .8, .02, 14), [-.4, .76, 0], [0, 0, -PI / 2]);
    y.parca('kol', [0, .76, 0], [0, 0, 0], y => { y.ek(B, torna([[0, -.16], [.15, -.12, .05], [.15, .14, .05], [.075, .2], [.065, 1.35], [.12, 1.38], [.12, 1.46], [0, 1.46]], 18)); y.ek({ ad: 'plastik', renk: renk ? renkBul(renk).renk : ['#8d1f1a', '#e5383b', '#ff3fb4'][era], puruz: .18 }, kure(.27, 24, 16).scale(1, 1.18, 1).translate(0, 1.72, 0)); });
    y.parca('isik', [.0, .2, .7], [PI / 2, 0, 0], y => y.ek({ ad: 'neon', renk: ERA_RENK[era], isima: 1.5 }, torna([[0, 0], [.1, 0], [.09, .05, .03], [0, .08]], 16)));
    y.ek(etiket('kol' + era, 384, 96, (x, w, h) => { yaz(x, ['ÇEK EVLADIM ÇEK', 'ÇEKİNİZ (LÜTFEN)', 'ÇEKİM ALANI'][era], w / 2, h / 2, 44, ['#ffd58a', '#fff', '#1c2a52'][era], { en: 360 }); }, { saydam: true }), duzlem(1.12, .28), [0, .385, .704]);
  },
  bagla(g, p, { era }) { g.userData.yak = yakici(p.isik.children[0], ERA_RENK[era]); g.userData.yak(.25); },
};
const vana = {
  boy: [1.69, 2.09, 1.33], era: true, aciklama: 'Musluk vanası; parca.cark rotation.z ile döner, merkez y=1.25', secenek: "era, tur:'sicak'|'soguk'", parca: 'cark',
  kur(y, { era, tur = 'soguk' }) {
    const M = ['pirinc', 'krom', 'plastik#eef3fb'][era], R = tur === 'sicak' ? '#e5383b' : '#2f7de1';
    y.ek(M, torna([[0, 0], [.55, 0], [.55, .1, .04], [.3, .2, .08], [.24, .3], [.24, 1.05], [.32, 1.1], [.32, 1.4], [.2, 1.55, .1], [0, 1.58]], 28)); for (let i = 0; i < 6; i++) y.ek(M, sil(.05, .08, .02, 6), [cos(i / 6 * TAU) * .44, .1, sin(i / 6 * TAU) * .44]); bilezik(y, era === 2 ? { ad: 'neon', renk: R, isima: 1.7 } : M, .25, .62, .05);
    y.ek(M, torna([[.22, 0], [.22, .25], [.27, .3], [.27, .42], [.12, .48], [.09, .72], [0, .72]], 22), [0, 1.25, 0], [PI / 2, 0, 0]);
    y.parca('cark', [0, 1.25, .66], [0, 0, 0], y => {
      const C = era === 2 ? 'plastik#1c2a52' : { ad: 'plastik', renk: R, puruz: .25 }; const g = new THREE.TorusGeometry(.7, .1, 10, 48); y.ek(C, eg(g, v => { const a = Math.atan2(v.y, v.x), k = 1 + .055 * cos(a * 8); v.x *= k; v.y *= k; }));
      for (let i = 0; i < 4; i++) y.ek(C, tup([[0, 0, .02], [cos(i * PI / 2) * .35, sin(i * PI / 2) * .35, .05], [cos(i * PI / 2) * .68, sin(i * PI / 2) * .68, 0]], .065, { seg: 6, kenar: 8, uc: false }));
      y.ek(M, sil(.2, .16, .05, 24), [0, 0, -.05], [PI / 2, 0, 0]); y.ek(etiket('vana' + tur, 128, 128, (x, w) => { x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fillStyle = '#fff8e8'; x.fill(); x.strokeStyle = R; x.lineWidth = 9; x.stroke(); yaz(x, tur === 'sicak' ? 'S' : 'B', 64, 66, 84, R); }, { saydam: true, puruz: .3 }), disk(.165), [0, 0, .116]);
      if (era === 2) y.ek({ ad: 'neon', renk: R, isima: 2 }, simit(.7, .035, 40, 6), [0, 0, .1]);
    });
  },
};
const cekmece_asansor = {
  boy: [6.02, 1, 6.33], era: true, aciklama: 'Çekmece asansör; basılan yüzey y=0.5 (6x6), ön yüz +Z tarafında kulplu', secenek: 'era, en(6), derin(6)',
  kur(y, { era, en: w = 6, derin: d = 6 }) {
    const A = ['ceviz', 'ahsap#e9c79a', 'plastik#eef3fb'][era], M = ['pirinc', 'krom', 'krom'][era];
    y.ek(A, kutu(w - .1, .34, d - .1, .08, 2), [0, .25, 0]); y.ek([{ ad: 'kadife', renk: '#7a1f34' }, 'kumas#8fb6d8', 'plastik#1c2a52'][era], kutu(w - .5, .1, d - .5, .04, 2), [0, .45, 0]);
    for (const s of [-1, 1]) y.ek(A, kutu(.2, .56, d, .07, 2), [s * (w / 2 - .1), .3, 0]); y.ek(A, kutu(w, .56, .2, .07, 2), [0, .3, -d / 2 + .1]);
    y.ek(A, kutu(w, .62, .22, .08, 2), [0, .31, d / 2 - .1]); y.ek(A, kutu(w - .5, .36, .1, .05, 2), [0, .31, d / 2 + .02]);
    for (const s of [-1, 1]) { y.ek(M, tup([[s * 1.6 - .5, .36, d / 2 + .06], [s * 1.6 - .42, .28, d / 2 + .22], [s * 1.6, .24, d / 2 + .27], [s * 1.6 + .42, .28, d / 2 + .22], [s * 1.6 + .5, .36, d / 2 + .06]], .055, { seg: 16, kenar: 8 })); for (const k of [-.5, .5]) y.ek(M, sil(.1, .05, .02, 14), [s * 1.6 + k, .36, d / 2 + .06], [PI / 2, 0, 0]); }
    y.ek(etiket('cekmece' + era, 512, 128, (x, a, h) => { rr(x, 4, 4, a - 8, h - 8, 22, ['#fff3d6', '#ffffff', '#0c1836'][era], ['#8a4a1c', '#2f7de1', '#5ae6ff'][era], 7); yaz(x, ['ASANSÖR • en çok 4 tarak', 'ÇEKMECE ASANSÖR A.Ş.', 'KAT: YUKARI'][era], a / 2, h / 2, 46, ['#6b2d16', '#23202a', '#8ff3ff'][era], { en: 440 }); }, { saydam: true, ...(era === 2 && { tur: 'isik' }) }), duzlem(1.3, .32), [0, .32, d / 2 + .076]);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { y.ek(M, kutu(.42, .1, .42, .04, 2), [a * (w / 2 - .2), .6, b * (d / 2 - .2)]); y.ek(M, simit(.16, .045, 20, 8), [a * (w / 2 - .2), .8, b * (d / 2 - .2)], [0, PI / 4 * a * b, 0]); }
    if (era === 2) for (const s of [-1, 1]) y.ek({ ad: 'neon', renk: RENK.camgobegi, isima: 1.8 }, kutu(.05, .06, d - .6, .02, 1), [s * (w / 2 + .01), .36, 0]);
  },
};

// ---- işaretler ----
const ok_isareti = {
  boy: [0.96, 1.18, 0.26], aciklama: 'Havada duran aşağı bakan ok (ucu y=0); döndür ve zıplat', secenek: 'renk',
  kur(y, { renk = '#ffb000' }) { const s = cokgen([[0, 0, .08], [.45, .5, .08], [.2, .5, .02], [.2, 1.15, .1], [-.2, 1.15, .1], [-.2, .5, .02], [-.45, .5, .08]]); y.ek({ ad: 'plastik', renk, isima: .3, puruz: .25 }, ekstrude(s, .26, { pah: .06, ps: 3 })); y.ek('plastik#ffffff', ekstrude(cokgen([[0, 0, .1], [.52, .54, .1], [.27, .56, .02], [.27, 1.22, .12], [-.27, 1.22, .12], [-.27, .56, .02], [-.52, .54, .1]]), .14, { pah: .04, ps: 2 }), [0, -.02, 0]); },
};
const kontrol_noktasi = {
  boy: [0.99, 3.12, 1], era: true, aciklama: 'Kayıt noktası: küçük berber direği; bayrak(0..1) bayrağı yükseltir, parca.don döner', secenek: 'era', parca: 'don, bayrak',
  kur(y, { era }) {
    const M = ['pirinc', 'krom', 'krom'][era];
    y.ek(['ceviz', 'plastik#ffffff', 'plastik#1c2a52'][era], torna([[0, 0], [.5, 0], [.5, .12, .05], [.36, .24, .06], [0, .24]], 30)); y.ek(M, torna([[.34, .2], [.34, .3, .03], [.24, .36], [0, .36]], 26)); y.ek(M, torna([[0, 1.5], [.25, 1.5], [.27, 1.6, .03], [.16, 1.68], [.05, 1.72], [.045, 2.95], [.1, 3], [.1, 3.08, .04], [0, 3.12]], 22));
    y.parca('don', [0, .34, 0], [0, 0, 0], y => y.ek(serit(era), new THREE.CylinderGeometry(.19, .19, 1.18, 24, 1, true), [0, .59, 0])); y.ek('cam', new THREE.CylinderGeometry(.235, .235, 1.18, 24, 1, true), [0, .94, 0]);
    y.parca('bayrak', [.05, 1.8, 0], [0, 0, 0], y => {
      const f = v => { v.z += sin(v.x * 5) * .06 * (v.x + .1); }; const m = etiket('bayrak' + era, 320, 224, (x, w, h) => { x.fillStyle = ERA_RENK[era]; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(w / 2 - 8, h / 2, 84, 0, TAU); x.fill(); simgeCiz(x, 'biyik', w / 2 - 8, h / 2, 146); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(0, 8, w, 8); x.fillRect(0, h - 16, w, 8); }, { cift: true, puruz: .85 });
      y.ek(m, eg(duzlem(1.15, .8, 10, 1).translate(.575, 0, 0), f), [0, .42, 0]); y.ek(M, simit(.07, .02, 12, 5), [-.03, .76, 0], [PI / 2, 0, 0]); y.ek(M, simit(.07, .02, 12, 5), [-.03, .08, 0], [PI / 2, 0, 0]);
    });
  },
  bagla(g, p) { g.userData.bayrak = v => { p.bayrak.position.y = 1.8 + v * .4; p.bayrak.scale.setScalar(.35 + v * .65); }; g.userData.bayrak(0); },
};
// Berber direği şeridi
export function serit(era) {
  const m = etiket('serit' + era, 256, 256, (x, w) => { const R = [['#f7e6c0', '#9c2a1c', '#1f3d6b'], ['#ffffff', '#e5383b', '#2563d9'], ['#0e1636', '#2fd6ff', '#ff3fb4']][era]; x.fillStyle = R[0]; x.fillRect(0, 0, w, w); for (let i = -2; i < 3; i++) for (const [o, c] of [[0, R[1]], [.5, R[2]]]) { x.fillStyle = c; const a = (i + o) * w; x.beginPath(); x.moveTo(0, a); x.lineTo(w, a - w); x.lineTo(w, a - w + w * .25); x.lineTo(0, a + w * .25); x.fill(); } }, { puruz: .3, ...(era === 2 && { tur: 'isik', isima: 1.5 }) });
  m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; return m;
}
const altin_sakal_teli = {
  boy: [0.97, 0.95, 0.44], aciklama: 'Toplanabilir parlayan altın sakal teli (havada döndür)',
  kur(y) {
    const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * TAU * 1.5; p.push([sin(a) * .3 * (.55 + t * .5), .1 + t * .85, cos(a) * .13]); }
    y.ek({ ad: 'altin', renk: '#ffae1c', isima: .3 }, tup(p, t => .085 * sin(PI * (.12 + t * .8)) + .014, { seg: 60, kenar: 8 }));
    y.ek({ ad: 'isik', renk: '#ffdf80', isima: 1.6 }, birlestir([[.42, .85, .1, .1], [-.38, .32, .05, .075], [.3, .15, -.1, .06]].map(([a, b, c, s]) => birlestir([0, PI / 2].map(r => ekstrude(cokgen([[0, 1.6], [.22, .22], [1, 0], [.22, -.22], [0, -1.6], [-.22, -.22], [-1, 0], [-.22, .22]], .02), .1, { pah: 0 }).scale(s, s, s).rotateY(r))).translate(a, b, c))));
  },
};
export default { saksi, iksir, filiz, cali, kil_agaci, bukle, kumanda, simge, tus, muze_etiketi, renk_notu, ayna_ayakli, lazer_kaynagi, lazer_alici, plaka, kol, vana, cekmece_asansor, ok_isareti, kontrol_noktasi, altin_sakal_teli, hediye: { ...altin_sakal_teli, aciklama: 'altin_sakal_teli ile aynı' } };
