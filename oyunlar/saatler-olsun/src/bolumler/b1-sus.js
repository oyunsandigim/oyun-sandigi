// Bölüm 1'in süsleri: kenarlara dizilen dev berber eşyaları, orta yolluk, uçan süsler, altın tel ipuçları
import * as THREE from 'three';
import { mat } from '../malzeme.js';
import { SB, SC } from './b1-parkur.js';
const kay = z => z < -66.4 ? z + SC : z < -34 ? z + SB : z; // bölgenin kayması

const UST = 8.6;
// [eşya, x, y, z, dönüş, ölçek, seçenek, çarpışma yarıçapı (0: yok) , yükseklik]
const ESYA = [
  [ // Geçmiş
    ['firca_dev', -6.3, 0, -6, 0.5, 1.05, { kopuk: true }, 0.95, 3], ['sise_kolonya', 6.5, 0, 6.5, -0.7, 0.95, { cesit: 2 }, 0.8, 2.6], ['hamam_tasi', 6, 0, -6.5, 0.4, 0.95, {}, 1.05, 0.7], ['radyo', -6.2, 0, 1.6, 0.9, 0.75, {}, 1.2, 1.9], ['krem_kutusu', -6.5, 0, -10.2, 0.2, 0.75, {}, 0.8, 0.55],
    ['tavla', -4.9, UST, -29.3, 0.5, 0.85, {}, 1.9, 0.5], ['cay_bardagi', 5.7, UST, -29.4, 0.3, 1.1, {}, 1.0, 1.7], ['jilet_kutusu', 5.6, UST, -20.8, -0.5, 0.9, {}, 0.8, 1.4],
    ['hamam_tasi', -6.2, 0, -60.8, 0.2, 0.95, {}, 1.05, 0.7], ['sise_kolonya', 6.5, 0, -60.8, -0.5, 1, { cesit: 0 }, 0.8, 2.8], ['kalem_kutu', 6.6, 0, -48.2, -0.4, 0.85, {}, 0.7, 2.2], ['sabun', -6.4, 0, -56, 0.9, 0.95, {}, 0.85, 0.55],
    ['cay_bardagi', 6.4, 0, -70.4, 0, 0.95, {}, 0.9, 1.6], ['radyo', -6, 0, -83.5, 1.2, 0.75, {}, 1.2, 1.9], ['firca_dev', 6.4, 0, -92.4, -0.6, 1, { kopuk: true }, 0.9, 3], ['pudra', -6.6, 0, -92.4, 0.5, 0.95, {}, 0.7, 2.2], ['krem_kutusu', 6.6, 0, -82.6, 0, 0.75, {}, 0.8, 0.55],
  ],
  [ // Şimdi
    ['lastik_ordek', 6.1, 0, -3, -0.6, 0.95, {}, 0.95, 2], ['sprey', -6.6, 0, -4.2, 0.3, 0.95, { renk: '#2f7de1' }, 0.65, 3.4], ['cay_bardagi', 6.2, 0, 6.2, 0, 1, {}, 0.95, 1.7], ['sunger', -6.2, 0, 6.2, 0.4, 0.95, {}, 0.95, 0.8], ['gazoz_kapagi', 3.4, 0, -1.4, 0, 0.8, {}, 0, 0], ['gazoz_kapagi', 6.4, 0, -12.6, 1, 0.8, { renk: '#2fb65a' }, 0, 0],
    ['tup_tv', -5, UST, -28.6, 0.55, 0.8, { ekran: 'kus' }, 1.7, 3.6], ['cay_bardagi', 5.7, UST, -29.4, 0.3, 1.1, {}, 1.0, 1.7], ['kalem_kutu', 6.3, UST, -20.8, -0.5, 0.9, {}, 0.7, 2.4],
    ['krem_kutusu', -6.3, 0, -60.8, 0.2, 0.85, {}, 0.9, 0.6], ['sprey', 6.6, 0, -60.8, -0.4, 1, { renk: '#ff8a24' }, 0.65, 3.5], ['lastik_ordek', 6, 0, -48.4, -0.5, 0.85, { renk: '#ff8fb8' }, 0.85, 1.8], ['pudra', -6.5, 0, -56.6, 0.5, 0.95, {}, 0.7, 2.2],
    ['sunger', 6.2, 0, -70.6, 1.4, 0.95, { renk: '#ff8fb8' }, 0.95, 0.8], ['havlu_yigini', -6, 0, -83, 1.57, 0.85, {}, 1.1, 1.6], ['lastik_ordek', 6, 0, -91.8, -0.6, 1.05, {}, 1.0, 2.2], ['sise_kolonya', -6.6, 0, -92.4, 0.5, 0.95, { cesit: 1 }, 0.7, 2.6], ['gazoz_kapagi', 2.6, 0, -80.6, 0, 0.8, {}, 0, 0], ['gazoz_kapagi', -3, 0, -72, 0, 0.8, { renk: '#2f7de1' }, 0, 0],
  ],
  [ // Gelecek
    ['firca_dev', -6.3, 0, -6, 0.5, 1.05, { kopuk: true }, 0.95, 3], ['sise_kolonya', 6.5, 0, 6.5, -0.7, 0.95, { cesit: 1 }, 0.8, 2.6], ['sprey', 6.5, 0, -5.4, -0.4, 0.95, { renk: '#ff3fb4' }, 0.65, 3.4], ['jilet_kutusu', -6.2, 0, 6.2, 0.8, 0.85, {}, 0.8, 1.3],
    ['kalem_kutu', -6.3, UST, -29.4, 0.5, 1, {}, 0.8, 2.6], ['lastik_ordek', 5.6, UST, -29.2, -0.5, 1, { renk: '#2fd6ff' }, 0.95, 2],
    ['sprey', -6.6, 0, -61, 0.3, 1, { renk: '#2fd6ff' }, 0.65, 3.5], ['sprey', 6.6, 0, -61, -0.3, 1, { renk: '#ff3fb4' }, 0.65, 3.5],
    ['krem_kutusu', -6.4, 0, -83, 0, 0.8, {}, 0.85, 0.6], ['sise_kolonya', -6.6, 0, -92.4, 0.5, 0.95, { cesit: 1 }, 0.7, 2.6], ['lastik_ordek', 6, 0, -91.8, -0.6, 1.05, { renk: '#ff3fb4' }, 1.0, 2.2],
  ],
];
const DIREK = [[-7, 0, -62.2], [7, 0, -62.2], [-3.9, 0, -94], [3.9, 0, -94]].map(q => [q[0], 0, kay(q[2])]);
const IPUCU = [ // arkadaşının zamanındaki altın tele işaret eden tabelalar
  [1, [5.9, 0, 0.6], -0.5, 'KAYIP: ALTIN TEL', '1926\'da dev fırçanın dibine düştü'], [0, [2.6, 0, -17.9], -0.1, 'GELECEKTEKİNE SOR', 'Ağacın tepesinde ne parlıyor?'], [2, [6.4, 0, -84.2 + SC], -0.6, 'ÖRDEĞE GÜVENME', '2026\'da arkasında bir şey saklıyor'],
];

export function susle(B) {
  ESYA.forEach((L, era) => L.forEach(([ad, x, y, z0, d, o, s, r, h]) => { const z = kay(z0); B.esya(ad, { era, pos: [x, y, z], donus: d, olcek: o, secenek: s, sabit: true }); if (r) B.kati({ era, tip: 'silindir', pos: [x, y + h / 2, z], boy: [r * 2, h, r * 2], r, kameraGec: true }); }));
  for (const [x, y, z] of DIREK) B.kati({ tip: 'silindir', pos: [x, 2, z], boy: [1, 4, 1], r: 0.5, kameraGec: true });
  const direk = DIREK.map(p => B.esya('berber_diregi', { pos: p, olcek: 0.85, secenek: { yuk: 4.6 } }));
  for (const [era, pos, donus, yazi, alt] of IPUCU) B.esya('tabela', { era, pos, donus, olcek: 0.7, secenek: { yazi, alt, direk: true }, sabit: true });

  // orta yolluk: gözü ileri götürür
  const Y = [[9.5, -10.5, 0], [-82.6, -85.5, 0], [-95.5, -102.6, 0], [-134, -158, 0], [-20, -32, UST]], K = [mat('kadife', { renk: '#6d1a2e' }), mat('havlu', { renk: '#9fd0ea' }), mat('plastik', { renk: '#27306b', puruz: 0.15 })], S = [mat('altin'), mat('havlu', { renk: '#ffffff' }), mat('neon', { renk: '#2fd6ff', isima: 1.1 })];
  Y.forEach(([a, b, y], i) => { const z = (a + b) / 2, L = a - b; for (const [w, h, m, x] of [[3.4, 0.05, K, 0], [0.16, 0.07, S, -1.62], [0.16, 0.07, S, 1.62]]) B.kutu({ pos: [x, y + h / 2 - 0.01, z], boy: [w, h, L], mat: m, yuvar: 0.02, kati: false, golge: false }); });

  // Gelecek: tezgâhın çevresinde uçuşan dronlar (yalnız süs, dışarıda)
  const dron = [[-11, 6, -8], [11, 8, -26], [10.5, 9, -55], [-11, 7, -112], [11, 9, -146]].map(p => B.esya('mayin_drone', { era: 2, pos: p, olcek: 0.8 }));
  const disli = [[-6.6, UST + 0.05, -25.5, 1.1, 0.25], [6.7, 0.05, -76 + SC, 1, -0.3], [-6.8, 0.05, -52 + SB, 0.9, 0.4]].map(([x, y, z, r, h]) => [B.esya('disli', { era: 0, pos: [x, y, z], secenek: { r, dis: 14, kalinlik: 0.25 } }), h]);
  return (t, dt, era) => {
    for (const p of direk) p.gorseller[era].userData.parca.don.rotation.y = t * 0.9;
    if (era === 2) for (let i = 0; i < dron.length; i++) { const m = dron[i].mesh; m.position.y = dron[i].pos.y + Math.sin(t * 1.1 + i * 2) * 0.7; m.position.z = dron[i].pos.z + Math.sin(t * 0.35 + i) * 5; m.rotation.y = t * 0.4 + i; m.userData.parca.pervane.rotation.y = t * 22; }
    if (era === 0) for (const [p, h] of disli) p.mesh.rotation.y = t * h;
  };
}
