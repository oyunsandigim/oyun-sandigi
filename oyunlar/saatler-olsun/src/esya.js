// Eşya kataloğu: esya(ad, secenek) -> THREE.Group. Taban y=0, orta x,z=0, ön yüz +Z.
// Hareketli parçalar: grup.userData.parca.<ad>. Aynı eşya ikinci kez istenince geometri ve malzeme paylaşılır.
import * as THREE from 'three';
import OYUN from './esya-oyun.js';
import MAKINE from './esya-makine.js';
import BERBER from './esya-berber.js';
export { RENKLER, renkBul, SIMGELER, simgeCiz, sekilCiz, renkliSekil, yazilariYenile } from './esya-arac.js';
import { Yapi } from './esya-arac.js';

const TARIF = { ...OYUN, ...MAKINE, ...BERBER };
// ad -> { boy:[en, yükseklik, derinlik], aciklama, era: zamana göre değişir mi, secenek, parca }
export const ESYALAR = Object.fromEntries(Object.entries(TARIF).map(([ad, t]) => [ad, { boy: t.boy, aciklama: t.aciklama, era: !!t.era, secenek: t.secenek || '', parca: t.parca || '' }]));

const kalip = new Map();
export function esya(ad, secenek = {}) {
  let t = TARIF[ad];
  if (!t) { console.warn('bilinmeyen eşya:', ad); t = TARIF.sabun; }
  const s = { ...secenek }; if (t.era) s.era = Math.min(2, Math.max(0, s.era ?? 1)); else delete s.era;
  const anahtar = ad + JSON.stringify(Object.entries(s).sort((a, b) => a[0] < b[0] ? -1 : 1));
  let k = kalip.get(anahtar);
  if (!k) { const y = new Yapi(ad); t.kur(y, s); k = y.bitir(); k.userData = {}; kalip.set(anahtar, k); }
  const g = k.clone(true), parca = {};
  g.traverse(o => { if (o === g || !o.name) return; const [a, i] = o.name.split('.'); if (i === undefined) parca[a] = o; else (parca[a] ||= [])[+i] = o; });
  g.userData = { ad }; Object.defineProperty(g.userData, 'parca', { value: parca }); // kopyalamada metne çevrilmesin
  if (t.bagla) t.bagla(g, parca, s);
  return g;
}
// Yükleme ekranında kalıpları önceden kurmak için
export function esyaHazirla(liste) { for (const [ad, s] of liste) esya(ad, s); }
