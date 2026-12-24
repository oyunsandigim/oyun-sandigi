// Oynanışa karışmayan dev dükkân arka planı. dekorKur(era, bolum) -> Group (userData.guncelle(dt, t), userData.sil())
import * as THREE from 'three';
import { dukkan } from './dekor-dukkan.js';
import { lobi, lavabo, saatIci } from './dekor-bolum.js';

export function dekorKur(era, bolum = 1) {
  const o = bolum === 0 ? lobi(era) : bolum === 2 ? lavabo(era) : bolum === 3 ? saatIci(era) : tezgah(era), g = o.grup;
  g.name = 'dekor'; g.traverse(x => { if (x.isMesh && !x.userData.canli) x.updateMatrix(); });
  g.userData.sil = () => { g.traverse(x => { x.geometry?.dispose(); }); for (const k of g.userData.kaynak || []) k.dispose(); };
  return g;
}
function tezgah(era) { return dukkan(era); }
