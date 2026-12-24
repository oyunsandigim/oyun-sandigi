// Dev berber dükkânının gövdesi: aynı mimari, üç zamanın malzemeleriyle. Eksenler: ayna duvarı solda (-x), vitrin sağda (+x), kapı ve büyük saat -z ucunda.
import * as THREE from 'three';
import { mat, malzemeKademe, ORTAK } from './malzeme.js';
import { Yigin } from './yigin.js';
import { disari, levhalar } from './dekor-resim.js';

export const TABAN = -13, TAVAN = 29, SAG = 58, ON = 26, UC = -144;
const P2 = Math.PI / 2;

export const STIL = [
  { duvar: ['boya', { puruz: .85 }], duvarRenk: '#e8cb9a', duvarRenk2: '#d6ab74', lambri: 'ceviz', lambriRenk: '#a5613a', ahsap: 'ceviz', ahsapRenk: '#a9643a', metal: 'pirinc', metalRenk: '#e2a94b', cerceve: 'altin', cerceveRenk: '#ffc766', tavan: '#ecd6b0', koltuk: '#9c2f24', koltukGovde: ['pirinc', '#d99e48'], sise: ['#d9862b', '#4f8a4a', '#a83a2a', '#e8c25a', '#3f6fa0', '#7a4a9a'] },
  { duvar: ['boya', { puruz: .8 }], duvarRenk: '#bfe8df', duvarRenk2: '#bfe8df', lambri: 'fayans', lambriRenk: '#f7f6f0', ahsap: 'ahsap', ahsapRenk: '#d9a468', metal: 'krom', metalRenk: '#eef2f6', cerceve: 'plastik', cerceveRenk: '#e23b35', tavan: '#f2f0ea', koltuk: '#d8342c', koltukGovde: ['krom', '#eef2f6'], sise: ['#2f8fd8', '#4fc07a', '#ff7a5a', '#ffd23c', '#7fd6ea', '#e86aa8'] },
  { duvar: ['plastik', { puruz: .5 }], duvarRenk: '#5f86dc', duvarRenk2: '#5a66d0', lambri: 'krom', lambriRenk: '#8f9be0', ahsap: 'plastik', ahsapRenk: '#d6dcff', metal: 'krom', metalRenk: '#dfe6ff', cerceve: 'krom', cerceveRenk: '#cfd8ff', tavan: '#5a64cc', koltuk: '#f1f3ff', koltukGovde: ['krom', '#cfd8ff'], sise: ['#2fd6ff', '#ff5cd6', '#7dffb0', '#ffd23c', '#9a7cff', '#ff8a5c'] },
];
const NEON = ['#2fd6ff', '#ff4fd0', '#8f7cff'];

// Köşelerde toplanan yumuşak karartma (pişmiş ışık yerine)
export function karartma(sol, uc = UC) {
  const k = (d, n, a = .5, l = 5) => 1 - a * Math.exp(-Math.max(0, d) / l) * (1 - Math.min(1, Math.abs(n)) * .999);
  return (x, y, z, nx, ny, nz) => k(y - TABAN, ny, .5, 5) * k(TAVAN - y, ny, .35, 6) * k(x - sol, nx, .4, 5) * k(SAG - x, nx, .3, 5) * k(z - uc, nz, .35, 6);
}

// ---- parçalar --------------------------------------------------------------
export function berberKoltugu(k, era, x, z) {
  const S = STIL[era], [gm, gr] = S.koltukGovde, R = { renk: gr }, D = { renk: S.koltuk, r: .7, s: 2 }, d = era === 2 ? ['plastik', { puruz: .35 }] : 'deri', y = TABAN;
  if (era === 2) { // havada süzülen koltuk
    k.torna(gm, [[0, 0], [3.6, 0], [3.9, .5], [2.6, 1.1], [1.4, 1.3], [0, 1.3]], x, y, z, R); k.halka(['neon', { renk: NEON[0], isima: 2.4 }], 3.1, .16, x, y + 1.15, z, { rot: [P2, 0, 0] }); k.halka(['neon', { renk: NEON[1], isima: 2.4 }], 2.6, .14, x, y + 4.1, z, { rot: [P2, 0, 0] });
    k.torna(gm, [[0, 0], [1.6, .2], [3.2, 1.2], [3.4, 1.6], [0, 1.7]], x, y + 4.2, z, R);
  } else {
    k.torna(gm, [[0, 0], [4.2, 0], [4.3, .5], [3.6, .9], [1.8, 1.3], [1.35, 2], [1.35, 4.8], [2.4, 5.6], [0, 5.7]], x, y, z, R); k.sil(gm, 1.75, 1.75, .5, x, y + 3.3, z, R); k.boru(gm, [[x, y + 2.6, z + 1.2], [x + 1, y + 3, z + 3.8], [x + 1.2, y + 5, z + 5.4]], .22, { ...R, n: 10, s: 8 }); k.kure(['plastik', {}], .5, x + 1.2, y + 5.1, z + 5.5, { renk: '#222', s: 10 });
  }
  const o = y + 7; k.kutu(d, 8.2, 2, 8.6, x, o, z, D); k.kutu(d, 7.4, .9, 7.8, x - .1, o + 1.1, z, D);
  k.kutu(d, 2, 9.6, 8.2, x + 4.7, o + 5.6, z, { ...D, rot: [0, 0, -.16] }); for (let i = -1; i < 2; i++) k.kutu(d, .9, 8, 2.3, x + 3.72, o + 5.7, z + i * 2.45, { ...D, r: .42, rot: [0, 0, -.16] });
  k.kutu(d, 1.7, 2.8, 5, x + 6.3, o + 12.6, z, { ...D, rot: [0, 0, -.1] }); for (const s of [-1, 1]) { k.sil(gm, .2, .2, 3, x + 5.9, o + 10.8, z + s * 1.2, { ...R, s: 8, rot: [0, 0, -.12] }); k.kutu(d, 6.6, 1, 1.5, x - .2, o + 4.1, z + s * 4.9, { ...D, r: .45 }); k.boru(gm, [[x + 3, o + .2, z + s * 4.9], [x + 2.6, o + 2.4, z + s * 4.9], [x + 2.2, o + 3.7, z + s * 4.9]], .3, { ...R, n: 6, s: 8 }); k.boru(gm, [[x - 3, o + .2, z + s * 4.9], [x - 3, o + 2, z + s * 4.9], [x - 2.8, o + 3.7, z + s * 4.9]], .3, { ...R, n: 6, s: 8 }); }
  k.boru(gm, [[x - 3.6, o - .6, z - 2.4], [x - 6.4, o - 3.4, z - 2.4], [x - 7.4, o - 5, z - 2.4]], .26, { ...R, n: 8, s: 8 }); k.boru(gm, [[x - 3.6, o - .6, z + 2.4], [x - 6.4, o - 3.4, z + 2.4], [x - 7.4, o - 5, z + 2.4]], .26, { ...R, n: 8, s: 8 }); k.kutu(gm, 2.6, .4, 6.4, x - 7.9, o - 5, z, { ...R, r: .18, rot: [0, 0, .25] });
}

// Dev şişe: türler ve etiket. s: ölçek
const SISE = [
  { p: [[0, 0], [1.25, 0], [1.35, .2], [1.35, 3.4], [1.1, 4.1], [.5, 4.5], [.45, 5.3]], k: [.55, 1.0, 5.3], e: [1.36, 1.8, 2.3] },
  { p: [[0, 0], [1.7, 0], [1.85, .3], [1.75, 1.6], [1.1, 2.6], [.45, 3.2], [.42, 4.4]], k: [.75, .75, 4.4, 1], e: [1.83, 1.05, 1.2] },
  { p: [[0, 0], [1.0, 0], [1.05, .2], [1.05, 5.4], [.8, 5.9], [.4, 6.1], [.4, 6.7]], k: [.5, .9, 6.7], e: [1.07, 2.6, 2.6] },
  { p: [[0, 0], [1.6, 0], [1.7, .2], [1.7, 2.1], [1.55, 2.3], [0, 2.3]], k: [1.72, .8, 2.3], e: [1.72, 1.1, 1.3], opak: 1 },
];
export function sise(k, lv, era, tur, x, y, z, s, renk, etiket, don = 0) {
  const t = SISE[tur], S = STIL[era], o = { olc: s, s: 16 };
  if (t.opak) k.torna(['seramik', {}], t.p, x, y, z, { ...o, renk: era === 0 ? '#f3e8d2' : renk }); else { k.torna(['plastik', { puruz: .12, isima: era === 2 ? .5 : .16, renk }], t.p.map(([r, h]) => [r * .9, .1 + h * .8]), x, y, z, { ...o, s: 12 }); k.torna(['cam', {}], t.p, x, y, z, { ...o, renk: '#eafcff' }); }
  const [kr, kh, ky, yuv] = t.k; if (yuv) k.kure([S.metal, {}], kr * s, x, y + (ky + .45) * s, z, { renk: S.metalRenk, s: 14 }); else k.torna([era === 1 ? 'plastik' : S.metal, {}], [[0, 0], [kr, 0], [kr, kh * .85], [kr * .85, kh], [0, kh]], x, y + ky * s, z, { ...o, renk: era === 1 ? '#fbfbfb' : S.metalRenk, keskin: 1 });
  const [er, ey, eh] = t.e, a = 1.7, g = new THREE.CylinderGeometry(er * 1.012, er * 1.012, eh, 12, 1, true, -a / 2, a); k.ekle(lv.mat, g, x, y + ey * s + eh * s * .22, z, { olc: s, rot: [0, don, 0], uv: lv.yer['etiket' + etiket] });
}
export function levhaKoy(k, lv, era, ad, w, h, x, y, z, ry) {
  const S = STIL[era], c = Math.cos(ry), s = Math.sin(ry), t = .5; k.kutu([era === 1 ? 'plastik' : S.cerceve, {}], w + .9, h + .9, t, x, y, z, { rot: [0, ry, 0], r: .2, renk: era === 1 ? '#ffffff' : S.cerceveRenk }); k.levha(lv.mat, w, h, x + s * (t / 2 + .04), y, z + c * (t / 2 + .04), lv.yer[ad], { rot: [0, ry, 0] });
}
// Camlı açıklık: çerçeve ve kayıtlar. eksen 'x': duvar x sabit, 'z': duvar z sabit
function pencere(k, era, eksen, sabit, a, y, w, h, bol, kat) {
  const S = STIL[era], m = [era === 1 ? 'plastik' : S.ahsap, era === 1 ? { puruz: .45 } : {}], R = { renk: era === 1 ? '#fbfaf6' : era === 0 ? '#7c4526' : '#8f9be0', r: .16 }, K = (ww, hh, dd, aa, yy) => eksen === 'x' ? k.kutu(m, dd, hh, ww, sabit, yy, aa, R) : k.kutu(m, ww, hh, dd, aa, yy, sabit, R);
  K(w + 1.6, 1.4, 1.7, a, y - h / 2); K(w + 1.6, 1.4, 1.7, a, y + h / 2); K(1.4, h, 1.7, a - w / 2, y); K(1.4, h, 1.7, a + w / 2, y); K(w + 3, .6, 3, a, y - h / 2 - .4);
  for (let i = 1; i < bol; i++) K(.5, h, .8, a - w / 2 + w * i / bol, y); for (const f of kat) K(w, .5, .8, a, y - h / 2 + h * f);
}

function duvarParca(k, m, renk, x, y0, y1, z0, z1, ry, nx = 3, ny = 3) { k.yuzey(m, Math.abs(z1 - z0), y1 - y0, Math.max(1, nx), Math.max(1, ny), x, (y0 + y1) / 2, (z0 + z1) / 2, { rot: [0, ry, 0], renk }); }

// ---- oda -------------------------------------------------------------------
// ayar: sol (ayna duvarı x), aynasiz (sol duvarı atla), rafsiz
export function dukkan(era, { sol = -15, aynasiz = false, tezgah = true, uc = UC } = {}) {
  const S = STIL[era], grup = new THREE.Group(), ic = new THREE.Group(), k = new Yigin(), lv = levhalar(era); grup.add(ic); k.karart = karartma(sol, uc);
  lv.mat = era === 2 ? new THREE.MeshBasicMaterial({ map: lv.doku, vertexColors: true }) : new THREE.MeshStandardMaterial({ map: lv.doku, roughness: .45, vertexColors: true }); if (era === 2) lv.mat.color.setScalar(1.25);
  const canli = [], n = c => ['neon', { renk: c, isima: 2.2 }], uzun = ON - uc, orta = (ON + uc) / 2, x0 = aynasiz ? 10 : sol, en = SAG - x0, ox = (SAG + x0) / 2;
  // zemin
  if (era === 1) for (let i = 0, X = Math.ceil(en / 7); i < X; i++) for (let j = 0, Z = Math.ceil(uzun / 7); j < Z; j++) k.yuzey(['fayans', { tekrar: .5714, puruz: .22 }], 7, 7, 1, 1, x0 + 3.5 + i * 7, TABAN, ON - 3.5 - j * 7, { rot: [-P2, 0, 0], renk: (i + j) % 2 ? '#d8564a' : '#fbf6ea' });
  else k.yuzey(era ? ['krom', { puruz: .5, tekrar: .6 }] : ['parke', {}], en, uzun, 12, 24, ox, TABAN, orta, { rot: [-P2, 0, 0], renk: era ? '#86a8f0' : '#b5733f' });
  if (era === 2) { for (let i = 0; i < 4; i++) k.kutu(n(NEON[i % 2]), .16, .1, uzun, x0 + 14 + i * 14, TABAN + .03, orta, { duz: 1 }); for (let j = 0; j < 9; j++) k.kutu(n(NEON[0]), en, .1, .12, ox, TABAN + .03, ON - 10 - j * 18, { duz: 1 }); }
  // tavan ve kirişler
  k.yuzey(['boya', {}], en, uzun, 8, 18, ox, TAVAN, orta, { rot: [P2, 0, 0], renk: S.tavan });
  for (let z = ON - 14; z > uc; z -= 26) { if (era === 0) k.kutu('ceviz', en, 1.8, 2, ox, TAVAN - .9, z, { renk: '#6d3c22' }); else if (era === 1) { k.kutu('boya', en, .8, 1.6, ox, TAVAN - .4, z, { renk: '#e6e4dc' }); for (const x of [-2, 30]) if (x > x0) { k.kutu(['plastik', {}], 3, .8, 15, x, TAVAN - .7, z - 13, { renk: '#e8ecee' }); k.kutu(['isik', { renk: '#f4fbff', isima: 2.2 }], 2.2, .3, 14, x, TAVAN - 1.15, z - 13, { r: .12 }); } } else { k.kutu(['krom', { puruz: .4 }], en, 1.3, 1.4, ox, TAVAN - .7, z, { renk: '#8d9af0' }); k.kutu(n(NEON[(z / 26 | 0) % 2 ? 0 : 1]), en, .22, .22, ox, TAVAN - 1.45, z, { duz: 1 }); } }
  // sağ duvar: vitrin camları
  const camlar = [], alt = -4, yuk = 26; let on = ON; for (let z = ON - 17; z > uc + 12; z -= 34) { camlar.push(z); duvarParca(k, S.duvar, S.duvarRenk, SAG, TABAN, TAVAN, on, z + 13, -P2, 2, 5); duvarParca(k, S.duvar, S.duvarRenk, SAG, TABAN, alt, z + 13, z - 13, -P2, 4, 2); duvarParca(k, S.duvar, S.duvarRenk, SAG, alt + yuk, TAVAN, z + 13, z - 13, -P2, 4, 1); pencere(k, era, 'x', SAG, z, alt + yuk / 2, 26, yuk, 3, [.74]); on = z - 13; } duvarParca(k, S.duvar, S.duvarRenk, SAG, TABAN, TAVAN, on, uc, -P2, 2, 5);
  camlar.forEach((z, i) => { if (i % 2 === 0) { k.levha(lv.cam ||= new THREE.MeshBasicMaterial({ map: lv.doku, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, vertexColors: true }), 24, 1.7, SAG - .5, alt + yuk * .74 - 2, z, lv.yer.cam, { rot: [0, -P2, 0] }); } });
  // uç duvar: kemerli kapı-pencere, üstünde büyük saat
  const ux = 16, uw = 34, uh = 28, uy = -9; duvarParcaZ(k, S.duvar, S.duvarRenk, x0, ux - uw / 2, TABAN, TAVAN, uc); duvarParcaZ(k, S.duvar, S.duvarRenk, ux + uw / 2, SAG, TABAN, TAVAN, uc); duvarParcaZ(k, S.duvar, S.duvarRenk, ux - uw / 2, ux + uw / 2, uy + uh, TAVAN, uc); duvarParcaZ(k, S.duvar, S.duvarRenk, ux - uw / 2, ux + uw / 2, TABAN, uy, uc);
  pencere(k, era, 'z', uc, ux, uy + uh / 2, uw, uh, 4, [.36, .72]);
  // arka duvar
  k.yuzey(S.duvar, en, TAVAN - TABAN, 6, 5, ox, (TAVAN + TABAN) / 2, ON, { rot: [0, Math.PI, 0], renk: S.duvarRenk }); k.kutu(S.ahsap, 14, 27, .8, 34, TABAN + 13.5, ON - .4, { renk: era === 0 ? '#6d3c22' : S.ahsapRenk }); k.kure(S.metal, .8, 29, TABAN + 13, ON - 1.4, { renk: S.metalRenk });
  // dış manzara: tek resim iki duvara yayılır
  const dis = new THREE.MeshBasicMaterial({ map: disari(era), fog: false, vertexColors: true }); dis.color.setScalar(era === 1 ? 1.5 : era === 0 ? 1.15 : 1.25); const kk = k.karart; k.karart = null;
  k.levha(dis, 210, 56, SAG + 16, 12, orta, [0, 0, 1, 1], { rot: [0, -P2, 0] }); k.levha(dis, 80, 46, ux, 7, uc - 14, [.4, 0, .75, .92]); k.karart = kk;
  // lambri ve süpürgelikler
  for (const z of camlar) k.kutu([S.lambri, era === 1 ? {} : { yon: 'y' }], .7, alt - TABAN - 1, 25, SAG - .4, (alt + TABAN) / 2 - .4, z, { renk: S.lambriRenk }); k.kutu(S.ahsap, .9, 1.6, uzun, SAG - .5, TABAN + .8, orta, { renk: S.ahsapRenk });
  // bekleme sırası, sehpa, soba/su sebili/robot dolap
  for (const z of [camlar[1], camlar[3]]) if (z) { k.kutu(S.ahsap, 6, .9, 20, SAG - 7, TABAN + 5, z, { renk: S.ahsapRenk, r: .3 }); k.kutu(era === 2 ? 'plastik' : 'deri', 5.6, 1, 19.4, SAG - 7, TABAN + 5.9, z, { renk: era === 0 ? '#4f6a45' : era === 1 ? '#2f74c0' : '#ff7ade', r: .45, s: 2 }); k.kutu(era === 2 ? 'plastik' : 'deri', 1, 5, 19.4, SAG - 4, TABAN + 9.4, z, { renk: era === 0 ? '#4f6a45' : era === 1 ? '#2f74c0' : '#ff7ade', r: .45, s: 2, rot: [0, 0, -.12] }); for (const s of [-8, 8]) k.kutu(S.metal, 5, 4.6, .6, SAG - 7, TABAN + 2.4, z + s, { renk: S.metalRenk }); }
  for (let z = -10; z > uc + 24; z -= 34) berberKoltugu(k, era, 27, z);
  if (era === 0) { const z = -27; k.torna(['celik', { puruz: .6 }], [[0, 0], [2.6, 0], [2.8, 1], [2.6, 7], [3, 7.4], [2.2, 8.2], [0, 8.4]], SAG - 7, TABAN + 1.5, z, { renk: '#5a5560' }); k.boru(['celik', { puruz: .6 }], [[SAG - 7, TABAN + 9, z], [SAG - 7, 12, z], [SAG - 7, 17, z], [SAG - 2, 19, z], [SAG + 2, 19, z]], .8, { renk: '#5a5560', n: 18 }); k.kutu(['isik', { renk: '#ff8a3a', isima: 2.5 }], .3, 1.6, 2.2, SAG - 9.75, TABAN + 4.4, z, { r: .1 }); }
  if (era === 1) { const z = -27; k.kutu('plastik', 4.4, 11, 4.4, SAG - 5, TABAN + 5.5, z, { renk: '#f4f6f7', r: .5 }); k.sil(['plastik', { puruz: .1, isima: .3, renk: '#6fc4ea' }], 1.9, 1.9, 5.2, SAG - 5, TABAN + 13.8, z, {}); k.sil('plastik', 1.3, 1.9, 1, SAG - 5, TABAN + 16.8, z, { renk: '#4aa8d8' }); }
  // askılık ve şapka
  { const x = 47, z = uc + 8, y = TABAN; k.torna(S.ahsap === 'plastik' ? S.metal : S.ahsap, [[0, 0], [2.6, 0], [2.4, .5], [.6, 1], [.45, 3], [.4, 18], [.6, 19], [0, 19.6]], x, y, z, { renk: S.ahsapRenk, s: 12 }); for (let i = 0; i < 4; i++) { const a = i * P2 + .4; k.boru(S.metal, [[x, y + 17, z], [x + Math.cos(a) * 1.6, y + 17.2, z + Math.sin(a) * 1.6], [x + Math.cos(a) * 2.2, y + 18.6, z + Math.sin(a) * 2.2]], .18, { renk: S.metalRenk, n: 6, s: 6 }); } k.torna('kadife', [[0, 2.2], [1.3, 2.2], [1.6, .3], [2.7, 0], [2.6, .12]], x - 1.9, y + 18.3, z, { renk: era === 0 ? '#8f1f22' : era === 1 ? '#2b3a66' : '#ff4fd0', s: 16 }); }
  // duvar levhaları (uç duvar ve vitrin araları)
  levhaKoy(k, lv, era, 'levha0', 17, 2.75, ux, uy + uh + 4.6, uc + .6, 0); levhaKoy(k, lv, era, 'ilan', 6.4, 12.7, 45, 8, uc + .6, 0); levhaKoy(k, lv, era, 'takvim', 4.6, 6, 38, 6, uc + .6, 0);
  camlar.slice(0, -1).forEach((z, i) => levhaKoy(k, lv, era, 'levha' + (1 + i % 4), 7.4, 1.2, SAG - .6, 20 - (i % 2) * 5, z - 17, -P2));
  // berber direği
  { const x = 41.5, z = uc + 4, y = 1, doku = direkDokusu(era); for (const s of [-1, 1]) { k.torna(S.metal, [[0, 0], [2.1, 0], [2.3, .5], [2.1, 1], [1.2, 1.6], [0, 1.9]], x, y + s * 6.4, z, { renk: S.metalRenk, olc: [1, s, 1] }); k.kure(S.metal, .8, x, y + s * 8.6, z, { renk: S.metalRenk }); } k.sil('cam', 2, 2, 12.8, x, y, z, { acik: 1 }); const d = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 12.8, 24, 1, true), new THREE.MeshStandardMaterial({ map: doku, roughness: .3, emissive: '#fff', emissiveMap: doku, emissiveIntensity: era === 2 ? 1.6 : .45 })); d.position.set(x, y, z); grup.add(d); canli.push((dt, t) => { doku.offset.y = -(t * .12 % 1); }); }
  // büyük saat (Guguk'un evi) — uç duvarda, kemerin solunda
  buyukSaat(k, lv, era, aynasiz ? 22 : sol + 9, 15, uc + 1.4, grup, canli, S);
  tavanSusu(k, era, grup, canli, S, x0, uc);
  k.bitir(ic, { alir: true });
  // ayna duvarı: gerçek açıklık, arkasında odanın aynadaki eşi
  if (!aynasiz) {
    const d = new Yigin(), r = new Yigin(); d.karart = r.karart = karartma(sol, uc); const A = []; for (let z = ON - 24; z > uc + 14; z -= 34) A.push(z); const aw = 24, a0 = 3.4, a1 = 24.5, D = (y0, y1, z0, z1) => duvarParca(d, S.duvar, S.duvarRenk, sol, y0, y1, z1, z0, P2, Math.max(1, Math.abs(z1 - z0) / 8 | 0), 3);
    let q = ON; for (const z of A) { D(a0 - 1, TAVAN, q, z + aw / 2); D(a1, TAVAN, z + aw / 2, z - aw / 2); q = z - aw / 2; } D(a0 - 1, TAVAN, q, uc);
    // alt kuşak: çini / fayans / krom
    const kus = era === 0 ? 'cini' : S.lambri; d.yuzey([kus, era === 0 ? { tekrar: .5 } : era === 2 ? { puruz: .45 } : {}], uzun, a0 - TABAN, 30, 4, sol + .05, (a0 + TABAN) / 2, orta, { rot: [0, P2, 0], renk: era === 0 ? '#ffffff' : S.lambriRenk });
    d.kutu(S.ahsap, .9, .7, uzun, sol + .4, a0, orta, { renk: S.ahsapRenk, r: .2 }); if (era === 2) { d.kutu(n(NEON[0]), .2, .2, uzun, sol + .95, a0 - .5, orta, { duz: 1 }); d.kutu(n(NEON[1]), .2, .2, uzun, sol + .3, TAVAN - 2, orta, { duz: 1 }); }
    if (era === 0) for (const y of [TAVAN - 1]) d.kutu(S.ahsap, 1.6, 2, uzun, sol + .8, y, orta, { renk: S.ahsapRenk, r: .5, s: 2 });
    for (const z of A) aynaCercevesi(d, era, S, sol, z, aw, a0, a1); A.slice(0, -1).forEach((z, i) => { duvarLambasi(d, era, S, sol, 15, z - 17); });
    // eşya rafı: aynanın önünde dev şişeler (oyun alanının dışında)
    if (tezgah) { r.kutu(era === 1 ? 'mermer' : S.ahsap, 3.6, .7, uzun - 4, sol + 1.8, -.35, orta, { renk: era === 1 ? '#fbfaf6' : S.ahsapRenk, r: .2 }); if (era === 2) r.kutu(n(NEON[1]), .14, .14, uzun - 4, sol + 3.62, -.35, orta, { duz: 1 }); for (let z = ON - 12, i = 0; z > uc + 8; z -= 17, i++) r.kutu(S.metal, 2.6, 2.4, .5, sol + 1.4, -1.7, z, { renk: S.metalRenk, r: .2 });
      let i = 0; for (let z = 15; z > uc + 10; z -= 4.1 + (i * 7 % 5) * .55) { const s = .82 + (i * 5 % 4) * .1; if (i % 9 === 4) { const y = 0; r.torna('seramik', [[0, 0], [1.3, 0], [1.4, .2], [1.45, 2.6], [1.5, 2.8], [1.35, 2.8], [1.3, .3], [0, .3]], sol + 1.9, y, z, { renk: ['#f6e6c4', '#ff8a5c', '#8f7cff'][era] }); for (let a = 0; a < 4; a++) r.kutu(a % 2 ? S.metal : 'plastik', .42, 5.4, .16, sol + 1.9 + Math.cos(a * 1.6) * .5, y + 3.2, z + Math.sin(a * 1.6) * .5, { renk: a % 2 ? S.metalRenk : S.sise[a], rot: [Math.sin(a * 1.6) * .18, 0, -Math.cos(a * 1.6) * .18], r: .07 }); } else sise(r, lv, era, [0, 1, 2, 0, 3, 1][i % 6], sol + 1.9, 0, z, s, S.sise[(i * 5) % 6], i % 8, P2); i++; } }
    A.slice(0, -1).forEach((z, i) => { if (i % 2) levhaKoy(d, lv, era, 'levha' + (i % 5), 8.6, 1.4, sol + .5, 25.8, z - 17, P2); });
    r.bitir(ic); const aynada = [...ic.children]; d.bitir(ic);
    if (malzemeKademe() !== 'dusuk') { const es = new THREE.Group(); es.scale.x = -1; es.position.x = 2 * sol; const E = new Yigin(); if (tezgah) E.kutu(era === 1 ? 'mermer' : S.ahsap, 14, 1.4, uzun - 6, 0, -.8, orta, { renk: era === 1 ? '#f4efe6' : S.ahsapRenk }); for (const o of aynada) if (o.material.name !== 'cam' && o.material !== lv.cam) { const m = new THREE.Mesh(o.geometry, o.material); m.matrixAutoUpdate = false; es.add(m); } E.bitir(es); es.traverse(o => { o.castShadow = o.receiveShadow = false; }); grup.add(es); }
    const sir = new THREE.MeshStandardMaterial({ color: ['#c9a06a', '#d5e6e6', '#6f7cff'][era], roughness: .12, metalness: 0, transparent: true, opacity: malzemeKademe() === 'dusuk' ? .55 : [.2, .1, .2][era], depthWrite: false }); const c = new Yigin(); for (const z of A) c.levha(sir, aw, a1 - a0, sol - .12, (a0 + a1) / 2, z, null, { rot: [0, P2, 0] }); c.bitir(grup);
  }
  // vitrin ışık huzmeleri
  grup.add(huzmeler(era, camlar, SAG, alt + yuk / 2, x0));
  grup.userData.guncelle = (dt, t) => { for (const f of canli) f(dt, t); };
  grup.userData.kaynak = [lv.doku, dis.map, lv.mat, dis];
  return { grup, lv, S, canli };
}
function duvarParcaZ(k, m, renk, x0, x1, y0, y1, z) { k.yuzey(m, x1 - x0, y1 - y0, Math.max(1, (x1 - x0) / 7 | 0), Math.max(1, (y1 - y0) / 7 | 0), (x0 + x1) / 2, (y0 + y1) / 2, z, { renk }); }

function aynaCercevesi(k, era, S, x, z, w, y0, y1) {
  const h = y1 - y0, y = (y0 + y1) / 2, R = { renk: S.cerceveRenk }, m = era === 1 ? ['plastik', { puruz: .25 }] : S.cerceve;
  if (era === 2) { for (const s of [-1, 1]) { k.kutu(m, 1, h + 2, .9, x + .3, y, z + s * w / 2, { ...R, r: .4, s: 2 }); k.kutu(m, 1, .9, w + 1, x + .3, y + s * h / 2, z, { ...R, r: .4, s: 2 }); k.kutu(['neon', { renk: NEON[0], isima: 2.6 }], .25, h - 1, .25, x + .75, y, z + s * (w / 2 - .7), { duz: 1 }); k.kutu(['neon', { renk: NEON[1], isima: 2.6 }], .25, .25, w - 1.6, x + .75, y + s * (h / 2 - .7), z, { duz: 1 }); } return; }
  for (const s of [-1, 1]) { k.kutu(m, 1.4, h + 1.6, 1.5, x + .4, y, z + s * w / 2, { ...R, r: .5, s: 2 }); k.kutu(m, 1.4, 1.5, w + 1.6, x + .4, y + s * h / 2, z, { ...R, r: .5, s: 2 }); k.kutu(m, .7, h - 1, .4, x + .9, y, z + s * (w / 2 - 1), { ...R, r: .2 }); k.kutu(m, .7, .4, w - 1.6, x + .9, y + s * (h / 2 - 1), z, { ...R, r: .2 }); }
  if (era === 0) { // yaldızlı tepelik ve köşe kıvrımları
    k.torna(m, [[0, 0], [1.7, .1], [2, .5], [1.2, .8], [.7, 1.3], [0, 1.5]], x + .6, y1 + 1.2, z, { ...R, rot: [0, 0, -P2] }); for (let i = -3; i <= 3; i++) if (i) k.kure(m, 1.15 - Math.abs(i) * .18, x + .8, y1 + 1.5 - Math.abs(i) * .38 + 1, z + i * 1.75, { ...R, olc: [.55, 1.25, .8], s: 10 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const c = z + a * w / 2, d = y + b * h / 2; k.halka(m, 1.2, .34, x + .9, d, c, { ...R, rot: [0, P2, 0], s: 16, t: 6 }); k.kure(m, .62, x + 1.1, d, c, { ...R, s: 12 }); for (const [e, f] of [[2.1, 0], [0, 2.1]]) k.halka(m, .75, .24, x + .9, d - b * f, c - a * e, { ...R, rot: [0, P2, 0], s: 12, t: 5 }); }
  } else for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { k.sil(S.metal, .55, .7, .5, x + 1.2, y0 + 2.2 + i * (h - 4.4) / 5, z + s * w / 2, { renk: S.metalRenk, rot: [0, 0, P2], s: 12 }); k.kure(['isik', { renk: '#ffe9bf', isima: 2.4 }], .72, x + 1.95, y0 + 2.2 + i * (h - 4.4) / 5, z + s * w / 2, { s: 10 }); }
}
function duvarLambasi(k, era, S, x, y, z) {
  const R = { renk: S.metalRenk }; k.torna(S.metal, [[0, 0], [1.3, 0], [1.4, .3], [.6, .7], [0, .8]], x, y, z, { ...R, rot: [0, 0, -P2] });
  if (era === 0) { k.boru(S.metal, [[x + .5, y, z], [x + 1.6, y - 1.2, z], [x + 2.7, y - .4, z], [x + 2.6, y + 1.4, z]], .22, { ...R, n: 14, s: 8 }); k.torna(S.metal, [[0, 0], [1, .1], [.9, .5], [.4, .8], [0, .8]], x + 2.6, y + 1.4, z, R); k.torna(['cam', { renk: '#ffe2b0' }], [[.7, 0], [1.15, .9], [.95, 2.2], [.6, 3.4], [.65, 3.8]], x + 2.6, y + 2, z, { s: 14 }); k.kure(['isik', { renk: '#ffb14a', isima: 5 }], .48, x + 2.6, y + 3.1, z, { olc: [1, 1.7, 1], s: 12 }); }
  else if (era === 1) { k.boru(S.metal, [[x + .5, y, z], [x + 2, y + .4, z], [x + 2.6, y + 1.6, z]], .2, { ...R, n: 10, s: 8 }); k.torna(['isik', { renk: '#fff3da', isima: 1.5 }], [[0, 0], [.9, .1], [1.6, 1.4], [1.3, 2.8], [0, 3.2]], x + 2.6, y + 1.6, z, { s: 16 }); }
  else { k.halka(['neon', { renk: NEON[1], isima: 3 }], 1.7, .2, x + 1.4, y + 1, z, { rot: [0, P2, 0] }); k.halka(['neon', { renk: NEON[0], isima: 3 }], 1.05, .16, x + 1.6, y + 1, z, { rot: [0, P2, 0] }); }
}
function buyukSaat(k, lv, era, x, y, z, grup, canli, S) {
  const a = era === 2 ? 'plastik' : S.ahsap, R = { renk: era === 0 ? '#7a4325' : era === 1 ? '#b9743f' : '#5f6be0' }, M = { renk: S.metalRenk };
  k.kutu(a, 11, 12, 2.4, x, y, z, { ...R, r: .5, s: 2 }); k.kutu(a, 7, 9, 2, x, y - 10, z, { ...R, r: .4 }); for (const s of [-1, 1]) { k.kutu(a, 9.4, 1, 3.6, x + s * 3.3, y + 8.6, z, { ...R, rot: [0, 0, -s * .72], r: .3 }); k.torna(S.metal, [[0, 0], [.6, .2], [.4, .7], [.6, 1.2], [0, 1.8]], x + s * 5, y - 6.4, z + .6, { ...M, olc: [1, -1, 1], s: 12 }); } k.kutu(a, 5, 5, 2, x, y + 8.2, z, { ...R, r: .3 }); k.kutu([S.metal, {}], 2.8, 3.4, .5, x, y + 8.4, z + 1.05, { renk: era === 2 ? NEON[1] : '#c8202c', r: .3 }); k.kure(S.metal, .25, x + .9, y + 8.3, z + 1.45, { ...M, s: 8 });
  k.halka(S.metal, 4.5, .45, x, y, z + 1.35, { ...M, s: 36 }); k.ekle(lv.mat, new THREE.CircleGeometry(4.4, 40), x, y, z + 1.3, { uv: lv.yer.kadran });
  const el = (r, w, renk) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, r, .14).translate(0, r / 2 - .4, 0), mat(era === 2 ? 'neon' : 'boya', { renk, ...(era === 2 ? { isima: 2 } : {}) })); g.add(m); g.position.set(x, y, z + 1.5); grup.add(g); return g; }, sa = el(2.5, .5, era === 2 ? NEON[1] : '#241612'), da = el(3.7, .3, era === 2 ? NEON[0] : '#241612'); da.position.z += .15;
  const sr = new THREE.Group(); { const p = new Yigin(); p.sil(S.metal, .16, .16, 7, 0, -3.5, 0, { ...M, s: 8 }); p.torna(S.metal, [[0, 0], [1.7, .1], [1.9, .3], [1.7, .5], [0, .6]], 0, -7.4, 0, { ...M, rot: [P2, 0, 0], s: 24 }); p.bitir(sr); } sr.position.set(x, y - 5, z + 1.6); grup.add(sr);
  canli.push((dt, t) => { sr.rotation.z = Math.sin(t * 2.1) * .2; da.rotation.z = -(Math.floor(t) + Math.min(1, (t % 1) * 6)) * .1047; sa.rotation.z = -t * .03 - 1; });
}
function tavanSusu(k, era, grup, canli, S, x0, uc) {
  for (let i = 0; i < 2; i++) { const g = new THREE.Group(), p = new Yigin(), M = { renk: S.metalRenk }, x = Math.max(17, x0 + 8), z = -32 - i * 64;
    if (era === 0) { p.sil(S.metal, .2, .2, 7, 0, -3.5, 0, { ...M, s: 8 }); p.torna(S.metal, [[0, 0], [1, .3], [1.5, 1.2], [.6, 2], [.8, 2.6], [0, 3]], 0, -9.4, 0, M); for (let a = 0; a < 6; a++) { const c = Math.cos(a * 1.047), s = Math.sin(a * 1.047); p.boru(S.metal, [[c * .8, -8.4, s * .8], [c * 3, -9.6, s * 3], [c * 4.8, -8.4, s * 4.8], [c * 5, -7.2, s * 5]], .2, { ...M, n: 12, s: 7 }); p.torna(['cam', { renk: '#ffe2b0' }], [[.5, 0], [1, .8], [.8, 2], [.5, 2.8]], c * 5, -7.1, s * 5, { s: 12 }); p.kure(['isik', { renk: '#ffb14a', isima: 5 }], .42, c * 5, -6, s * 5, { olc: [1, 1.6, 1], s: 10 }); } canli.push((dt, t) => { g.rotation.z = Math.sin(t * .7 + i) * .02; }); }
    else if (era === 1) { p.sil(S.metal, .3, .3, 5, 0, -2.5, 0, M); p.torna('plastik', [[0, 0], [1.6, .1], [1.8, .8], [1.4, 1.5], [0, 1.6]], 0, -6.2, 0, { renk: '#fff' }); for (let a = 0; a < 4; a++) p.kutu('ahsap', 9, .2, 1.9, Math.cos(a * P2) * 5.8, -5.4, -Math.sin(a * P2) * 5.8, { rot: [.18, a * P2, 0], renk: '#c98a50', r: .08 }); canli.push((dt, t) => { g.rotation.y = t * 1.6; }); }
    else { for (let a = 0; a < 3; a++) p.halka(['neon', { renk: NEON[a], isima: 2.4 }], 3 + a * 1.7, .2, 0, -4 - a * 1.3, 0, { rot: [P2, 0, 0], s: 40 }); p.torna(S.metal, [[0, 0], [1.2, .4], [1.6, 1.4], [1, 2.4], [0, 2.8]], 0, -5, 0, M); canli.push((dt, t) => { g.position.y = TAVAN + Math.sin(t * .9 + i * 2) * .5; g.rotation.y = t * .3; }); }
    p.bitir(g); g.traverse(o => { o.receiveShadow = false; }); g.position.set(x, TAVAN, z); grup.add(g); }
  if (era === 2) { // raylı robot berber kolu: tavanda gezer, makas şaklatır
    const kol = new THREE.Group(), p = new Yigin(), M = { renk: '#e8ecff' }; k.kutu('krom', .8, .6, ON - uc - 20, 15, TAVAN - 2, (ON + uc) / 2, { renk: '#aab4ff' }); p.kutu('plastik', 3, 1.6, 3.6, 0, -.6, 0, { ...M, r: .5, s: 2 }); p.sil('krom', .5, .5, 5, 0, -3.6, 0, M); p.kure('plastik', 1, 0, -6.2, 0, { renk: '#ff5cd6' }); p.bitir(kol); const alt = new THREE.Group(), q = new Yigin(); q.sil('krom', .42, .42, 5, 0, -2.5, 0, M); q.kure('plastik', .8, 0, -5.2, 0, { renk: '#2fd6ff' }); q.kutu(['isik', { renk: '#ffffff', isima: 3 }], .5, .5, .3, 0, -5.2, .75, {}); for (const s of [-1, 1]) q.kutu('krom', .18, 3, .5, s * .35, -7, 0, { rot: [0, 0, s * .16], renk: '#fff' }); q.bitir(alt); alt.position.y = -6.2; kol.add(alt); kol.position.set(15, TAVAN - 2, -40); grup.add(kol); canli.push((dt, t) => { kol.position.z = -58 + Math.sin(t * .22) * 46; kol.rotation.y = Math.sin(t * .5); alt.rotation.x = .5 + Math.sin(t * 1.3) * .4; }); }
}
function direkDokusu(era) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = era === 2 ? '#120f45' : '#fff'; g.fillRect(0, 0, 128, 128); const R = [['#b3221f', '#b3221f'], ['#d8202a', '#1f4fb5'], ['#2fd6ff', '#ff4fd0']][era];
  for (let i = -2; i < 3; i++) { g.fillStyle = R[(i + 4) % 2]; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(128, i * 64 + 128); g.lineTo(128, i * 64 + 154); g.lineTo(0, i * 64 + 26); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1.6); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Camlardan süzülen ışık: eklemeli yumuşak perdeler
export function huzmeler(era, zler, x, y, x0, renk = ['#ffb765', '#fff1d0', '#7a8cff'][era], guc = [.2, .12, .14][era]) {
  const p = [], u = [], ix = []; zler.forEach(z => { for (let i = 0; i < 3; i++) { const a = z - 8.6 + i * 8.6, w = 3.6, n = p.length / 3, boy = x - Math.max(x0, 9) - 4, dus = boy * .72; p.push(x - 1, y + 12, a - w, x - 1, y + 12, a + w, x - 1 - boy, y + 12 - dus, a + w + 7, x - 1 - boy, y + 12 - dus, a - w + 7, x - 1, y - 9, a - w, x - 1, y - 9, a + w, x - 1 - boy, y - 9 - dus, a + w + 7, x - 1 - boy, y - 9 - dus, a - w + 7);
    // üst-alt ve iki yan perde
    u.push(0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); const m = p.length / 3; for (const s of [-w * .5, w * .5]) { const q = p.length / 3; p.push(x - 1, y + 12, a + s, x - 1, y - 9, a + s, x - 1 - boy, y - 9 - dus, a + s + 7, x - 1 - boy, y + 12 - dus, a + s + 7); u.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(q, q + 1, q + 2, q, q + 2, q + 3); } } });
  // zemine düşen pencere ışığı (v.y 2'den başlar)
  zler.forEach(z => { const n = p.length / 3, h = TABAN + .06; p.push(x - 8, h, z - 13, x - 8, h, z + 13, x - 30, h, z + 22, x - 30, h, z - 4); u.push(0, 2, 1, 2, 1, 3, 0, 3); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uRenk: { value: new THREE.Color(renk) }, uGuc: { value: guc }, uEkle: ORTAK.uEkle }, vertexShader: 'varying vec2 v; varying float d; void main(){ v=uv; vec4 q=modelViewMatrix*vec4(position,1.); d=-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec2 v; varying float d; uniform vec3 uRenk; uniform float uGuc, uEkle; void main(){ if(v.y>1.5){ vec2 q=vec2(v.x*3.,(v.y-2.)*2.); vec2 k=abs(fract(q)-.5); float s=smoothstep(.5,.44,k.x)*smoothstep(.5,.45,k.y); gl_FragColor=vec4(uRenk*uGuc*uEkle*1.9*s*(1.-.45*(v.y-2.)),1.); return; } float a=smoothstep(0.,.35,v.x)*smoothstep(1.,.65,v.x)*pow(1.-v.y,1.3)*smoothstep(0.,.05,v.y)*smoothstep(3.,16.,d); gl_FragColor=vec4(uRenk*uGuc*uEkle*a,1.); }' })); m.renderOrder = 20; m.frustumCulled = false; return m;
}
