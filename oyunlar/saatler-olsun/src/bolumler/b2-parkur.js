// Lavabo parkuru: batan süngerler, yaylar, sabun kaydırağı, ördek vapuru, dönen tarak, arkadaş vanalı fıskiyeler, su asansörleri.
import * as THREE from 'three';
import { mat } from '../malzeme.js';
import { ESYALAR } from '../esya.js';
import { ERA_RENK, KIYI, ZIN, SU, sar, yum, yuzey, aralik, selaleMalzemesi } from './b2-dunya.js';

const ERALAR = [0, 1, 2], N1 = -121.2, N2 = -134.6, KAPI = -40.6;
// geri dönüş noktaları: [z, y]; sırası B.kontrol sırasıyla aynı (ızgaradakilerden sonra)
export const KON = [[KIYI - 2, 0], [-62, 3], [-67.4, 6.2], [-92.4, 0], [-107.9, 0], [-119, 0], [-136, 0], [ZIN - 1.6, 0]];
const BATAN = [[-1.6, -44.9], [1.9, -49.9], [-1.6, -54.9]], YAY = [[0, -59.05, 0], [2.4, -64.6, 3]], FIS = [-123.9, -127.9, -131.9], RITIM = [-142.1, -145.7];
const RAMPA = { z1: -70.4, z2: -88.4, y1: 6.2, y2: 0.6 }, KOL = 4.1, MERKEZ = -112.2;
const rampaY = z => RAMPA.y1 + (RAMPA.y2 - RAMPA.y1) * sar((RAMPA.z1 - z) / (RAMPA.z1 - RAMPA.z2), 0, 1);

export const parkurBasla = () => ({ vana: {}, sizan: null });
export const parkurCanli = () => ({ f0: 0, f1: 0, f2: 0 });
export const suVar = (d, era) => Object.values(d.vana).some(v => v.e !== era) || !!d.sizan && d.sizan !== era + 1; // sizan: 1 + suyu bırakanın zamanı (yalnız tek kişide)

export function parkurEylem(d, veri, kim, bas, ctx) {
  if (bas) { d.vana[kim.id] = { e: kim.era, y: veri }; d.sizan = null; ctx.olay('vana', { y: veri }); }
  else { const v = d.vana[kim.id]; delete d.vana[kim.id]; if (v && ctx.oyuncular.length === 1) { d.sizan = v.e + 1; ctx._siz = 13; } }
}
export function parkurAdim(d, c, dt, ctx) {
  if (d.sizan && (ctx._siz = (ctx._siz ?? 13) - dt) <= 0) d.sizan = null;
  for (const e of ERALAR) { const h = suVar(d, e) ? 1 : 0, k = 'f' + e; c[k] = sar(c[k] + (h ? dt / 0.9 : -dt / 1.5), 0, 1); }
}

export function parkurKur(B, v) {
  const P = v.p = { bat: [], yay: [], fis: ERALAR.map(() => []), rit: [], vapur: [], cark: [], ok: [], kon: 0 }, gor = (liste, z, u = 60) => { for (const o of liste) v.uzakta.push({ o, z, u }); };
  // katalog eşyasını istenen boya oturtan platform (üst yüz y)
  const plat = (ad, x, y, z, w, d, h, ek = {}) => { const b = ESYALAR[ad].boy, p = B.esya(ad, { pos: [x, y - h, z], era: ek.era, secenek: ek.secenek }); p.gorseller.forEach(g => g.scale.set(w / b[0], h / b[1], d / b[2])); gor(p.gorseller, z); const k = B.kati({ era: ek.era, pos: [x, y - h / 2, z], boy: [w, h, d], ad: ek.ad, tip: ek.tip, r: ek.tip ? w / 2 : undefined }); k.yayli = ek.yayli || 0; return { p, k, x, y, z, w, d, h, t: 0, koy(X, Y, Z, D = 0) { p.gorseller.forEach(g => { g.position.set(X, Y - h, Z); g.rotation.y = D; }); k.tasi(X, Y - h / 2, Z, D); } }; };
  const ada = (z1, z2, en, m, y = 0) => B.kutu({ pos: [0, y - 2, (z1 + z2) / 2], boy: [en, 4, z1 - z2], mat: m, yuvar: 0.35 });
  const SUNGER = ['#ffcf4a', '#ff8fb1', '#7ee0c2'], KARMA = [mat('havlu', { renk: '#c8553d' }), mat('kopuk', { renk: '#ffd23c' }), mat('plastik', { renk: '#6a4be0' })], KARMA2 = [mat('ahsap'), mat('fayans'), mat('plastik', { renk: '#1f7fb4' })];
  // kapı: herkes ızgarayı geçince açılır
  P.kapi = B.esya('kapi', { pos: [0, 0, KAPI], olcek: 1.45, secenek: { yazi: 'PARKUR' } }); gor(P.kapi.gorseller, KAPI); P.engel = B.kati({ pos: [0, 6, KAPI], boy: [44, 14, 0.8], kameraGec: true }); for (const x of [-6.5, 6.5]) B.kutu({ pos: [x, 1.6, KAPI], boy: [2.6, 3.2, 0.9], mat: KARMA2, yuvar: 0.2 });
  // 1) batan süngerler, iki yay, havlu katları
  BATAN.forEach(([x, z], i) => P.bat.push(plat('sunger', x, 0, z, 3.3, 3.3, 0.85, { secenek: { renk: SUNGER[i] } })));
  YAY.forEach(([x, z, y], i) => { const q = plat('sunger', x, y + 0.4, z, i ? 3 : 4, i ? 3.3 : 4, 0.75, { yayli: 13, secenek: { renk: '#ff5aa0' } }); P.yay.push(q); const o = B.esya('ok_isareti', { pos: [x, y + 4, z], secenek: { renk: '#ff5aa0' } }); o.gorseller.forEach(g => { g.rotation.z = Math.PI; }); P.ok.push({ o, y: y + 3.6 }); gor(o.gorseller, z); });
  ada(-61.1, -65.3, 9, KARMA, 3); ada(-66.4, -70.45, 9, KARMA2, 6.2); B.kutu({ pos: [0, 2, -68.4], boy: [8.6, 4.5, 3.8], mat: KARMA, yuvar: 0.3 });
  // 2) sabun kaydırağı
  const R = RAMPA, L = R.z1 - R.z2, kr = B.kati({ tip: 'rampa', pos: [0, (R.y1 + R.y2) / 2, (R.z1 + R.z2) / 2], boy: [6, R.y1 - R.y2, L], donus: Math.PI, kaygan: true });
  const rg = yuzey(aralik(-3, 3, 1), aralik(R.z1, R.z2, 1.2), (x, z) => rampaY(z) + 0.02), on = yuzey([-3, 0, 3], [R.z2, R.z2 - 0.5], (x, z) => z > R.z2 - 0.2 ? R.y2 + 0.02 : -1.4), renk = ['#ffc4d8', '#8fe3ff', '#c79bff'];
  for (const e of ERALAR) { const m = mat('sabun', { renk: renk[e], puruz: 0.08, ikiYuz: true }); for (const g of [rg, on]) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; B.era(e).add(o); v.parca.push({ m: o, z1: R.z1, z2: R.z2 }); } }
  const eg = Math.atan((R.y1 - R.y2) / L), uz = L / Math.cos(eg); for (const x of [-3.2, 3.2]) { const g = B.gorsel(new THREE.Mesh(new THREE.CapsuleGeometry(0.34, uz, 5, 14).rotateX(Math.PI / 2 - 0), mat('kopuk')), { pos: [x, (R.y1 + R.y2) / 2 + 0.2, (R.z1 + R.z2) / 2] }); g.forEach(o => { o.rotation.x = -eg; o.castShadow = true; v.parca.push({ m: o, z1: R.z1, z2: R.z2 }); }); for (let i = 0; i < 6; i++) { const z = R.z1 - (i + 0.5) * L / 6; B.kati({ pos: [x, rampaY(z) - 0.2, z], boy: [0.6, 2, L / 6], kameraGec: true }); } }
  for (const [x, z, r] of [[-1.45, -74.6, '#ffd23c'], [1.45, -78.8, '#7ee08a'], [-1.45, -83, '#ff7a6b']]) { const y = rampaY(z); plat('sabun', x, y + 0.75, z, 2.9, 0.95, 1.15, { secenek: { renk: r } }); }
  // 3) mola + ördek vapuru
  ada(-90.9, -97, 10, KARMA2); for (const i of [0, 1]) { const z = -99.7 - i * 4.7, q = plat('sunger', 0, 0.05, z, 3.4, 3.3, 0.8, { ad: 'vapur' + i, secenek: { renk: SUNGER[i] } }); q.o = B.esya('lastik_ordek', { pos: [0, SU - 0.1, z], olcek: 1.15, secenek: { renk: i ? '#ff9d2e' : '#ffd23c' } }); gor(q.o.gorseller, z); P.vapur.push(q); }
  // 4) dönen dev tarak
  B.silindir({ pos: [0, -2, MERKEZ], r: 5, yuk: 4, mat: KARMA }); P.kol = B.esya('tarak_dev', { pos: [0, 0.05, MERKEZ], secenek: { poz: 'dik', renk: '#ff5a4a' } }); P.kol.gorseller.forEach(g => { const b = ESYALAR.tarak_dev.boy; g.scale.set(KOL * 2 / b[0], 0.62, 1.7); }); gor(P.kol.gorseller, MERKEZ); const f = B.esya('firca_dev', { pos: [0, 0, MERKEZ], olcek: 1.15, kati: [{ tip: 'silindir', boy: [1.7, 3.4, 1.7], r: 0.8 }] }); gor(f.gorseller, MERKEZ);
  // 5) vanalı fıskiyeler: suyu yalnız BAŞKA zamandaki açabilir
  ada(-116.6, N1, 11, KARMA2); ada(N2, -139.9, 11, KARMA2);
  for (const [i, x, z] of [[0, -3.9, -119.6], [1, 3.9, -136.6]]) { const q = B.esya('vana', { pos: [x, 0, z], olcek: 1.15, kati: [{ boy: [1.3, 2, 0.9] }] }); gor(q.gorseller, z); P.cark.push(q); B.etkilesim({ pos: [x, 0.7, z + 0.9], r: 2.5, tut: true, eylem: 'vana', veri: i, yazi: 'Basılı tut: suyu aç', kosul: d => d.asama === 'park' }); const o = B.esya('ok_isareti', { pos: [x, 3.2, z], secenek: { renk: '#ffd23c' } }); P.ok.push({ o, y: 2.9 }); gor(o.gorseller, z); }
  const sut = new THREE.CylinderGeometry(0.62, 0.95, 1, 18, 1, true).translate(0, 0.5, 0), sm = selaleMalzemesi('#9fe4ff'), kapakli = (x, z, ad, era, r) => { const q = plat('gazoz_kapagi', x, 0, z, 3, 3, 0.55, { ad, era, tip: 'silindir', secenek: { renk: r } }); q.su = (era === undefined ? ERALAR : [era]).map(e => { const o = new THREE.Mesh(sut, sm); o.position.set(x, SU - 0.6, z); B.era(e).add(o); v.uzakta.push({ o, z, u: 60 }); return o; }); return q; };
  for (const e of ERALAR) FIS.forEach((z, i) => P.fis[e].push(kapakli((i - 1) * 1.1, z, `fis${e}${i}`, e, ERA_RENK[e])));
  // 6) ritimli su asansörleri ve son basamak
  RITIM.forEach((z, i) => P.rit.push(kapakli(i ? 1.2 : -1.2, z, 'rit' + i, undefined, i ? '#ffffff' : '#ffd23c'))); ada(-148, ZIN, 9, KARMA, 2.2);
  KON.slice(1).forEach(([z, y], i) => { B.kontrol({ pos: [0, y + 2, i === 6 ? z : z], boy: [18, 5, 2.6], dogus: [0, y + 0.15, z] }); if (i === 6) return; const o = B.esya('kontrol_noktasi', { pos: [-4.1, y, z - (i === 3 ? 0 : 0.2)], olcek: 0.8 }); if (i === 3) o.gorseller.forEach(g => { g.visible = false; }); else { gor(o.gorseller, z); (v.bayrakP ||= []).push({ o, no: i + 1 }); } });
}

const ekVar = (x, y, z, q, ben) => ben.yerde && Math.abs(ben.x - x) < q.w / 2 + 0.3 && Math.abs(ben.z - z) < q.d / 2 + 0.3 && Math.abs(ben.y - y) < 0.35;
export function parkurGuncelle(v, d, c, dt, t, ctx, ben) {
  const P = v.p, era = ctx.era, acik = d.asama !== 'iz'; P.kapiA = sar((P.kapiA || 0) + (acik ? dt * 0.9 : -dt), 0, 1); for (const g of P.kapi.gorseller) { g.userData.ac?.(P.kapiA); g.userData.yak?.(acik ? 1 : 0); } P.engel.acik = !acik;
  if (ben.z > KIYI + 2 || ben.z < ZIN - 14) return;
  for (let i = 0; i < KON.length; i++) if (ben.yerde && ben.z <= KON[i][0] + 1.4 && ben.y > KON[i][1] - 0.4 && i > P.kon) P.kon = i;
  for (const b of v.bayrakP) for (const g of b.o.gorseller) g.userData.bayrak?.(P.kon >= b.no ? 1 : 0);
  // batan süngerler: üstünde oyalanınca batar
  P.bat.forEach((q, i) => { const bob = Math.sin(t * 1.6 + i * 2) * 0.06, ust = ekVar(q.x, q.y - q.t + bob, q.z, q, ben); q.t = sar(q.t + (ust ? dt * 0.34 : -dt * 1.1), 0, 1.6); q.koy(q.x, q.y - q.t + bob, q.z, 0); });
  for (const q of P.yay) { const yakin = Math.abs(ben.x - q.x) < q.w / 2 + 0.3 && Math.abs(ben.z - q.z) < q.d / 2 + 0.3; if (yakin && ben.y < q.y + 0.6 && ben.y > q.y - 0.1 && !ben.yerde) q.t = 0.4; q.t = Math.max(0, q.t - dt); const s = q.h / ESYALAR.sunger.boy[1] * (1 - Math.sin(q.t * 24) * q.t * 0.9); q.p.gorseller[era].scale.y = s; }
  for (const o of P.ok) { const g = o.o.gorseller[era]; g.position.y = o.y + Math.abs(Math.sin(t * 3.4)) * 0.4; g.rotation.y = t * 1.4; }
  P.vapur.forEach((q, i) => { const f = t * 0.75 + i * 1.9, x = Math.sin(f) * 3, y = 0.05 + Math.sin(t * 2 + i) * 0.05; q.koy(x, y, q.z, 0); const s = Math.cos(f) > 0 ? 1 : -1, g = q.o.gorseller[era]; g.position.set(x + (q.yon = (q.yon ?? s) + (s - (q.yon ?? s)) * Math.min(1, dt * 5)) * 2.5, SU + 0.05 + Math.sin(t * 2 + i) * 0.07, q.z); g.rotation.y = q.yon * Math.PI / 2; });
  // tarak
  const a = t * 1.05, g = P.kol.gorseller[era]; g.rotation.y = a; P.bekle = Math.max(0, (P.bekle || 0) - dt); const dx = ben.x, dz = ben.z - MERKEZ, uz = Math.hypot(dx, dz);
  if (uz < KOL + 0.3 && uz > 0.7 && ben.y < 0.62 && ben.y > -0.3 && !P.bekle && !ben.ucuyor) { const yan = -dx * Math.sin(a) - dz * Math.cos(a); if (Math.abs(yan) < 0.5) { P.bekle = 1; const yon = dx * Math.cos(a) - dz * Math.sin(a) > 0 ? 1 : -1; ctx.savur(-Math.sin(a) * yon * 6.5, 6.5, -Math.cos(a) * yon * 6.5, 0.35); ctx.ses.cal('carpma'); ctx.ses.cal('pirt', { gecikme: 0.15 }); ctx.efekt('yildiz', [ben.x, ben.y + 1, ben.z]); ctx.grafik.sarsinti(0.35); } }
  // fıskiyeler
  for (const e of ERALAR) { const h = c['f' + e], y = -1.5 + yum(0, 1, h) * 2.6; P.fis[e].forEach((q, i) => { const Y = y + (h > 0.98 ? Math.sin(t * 2.2 + i) * 0.07 : 0); q.koy(q.x, Y, q.z); q.k.acik = h > 0.45; if (e === era) { q.p.mesh.visible = h > 0.2; q.su[0].scale.y = Math.max(0.5, Y - SU + 0.4) + (h < 0.1 ? 0.12 * Math.sin(t * 9 + i) : 0); } }); }
  P.rit.forEach((q, i) => { const Y = 1.2 + Math.sin(t * 1.5 - i * 1.2) * 1.15; q.koy(q.x, Y, q.z); q.su[era].scale.y = Y - SU + 0.4; });
  for (let i = 0; i < 2; i++) { const doner = Object.values(d.vana).some(q => q.y === i); P.cark[i].donme = (P.cark[i].donme || 0) + (doner ? dt * 4 : 0); const k = P.cark[i].gorseller[era].userData.parca.cark; if (k) k.rotation.z = P.cark[i].donme; }
  if ((P.su = (P.su || 0) - dt) < 0) { P.su = 0.16; if (c['f' + era] > 0.5 && ben.z < N1 + 12 && ben.z > N2 - 8) for (const q of P.fis[era]) ctx.efekt('su', [q.x, q.k.y + 0.1, q.z], AZ); if (ben.z < N2 && ben.z > ZIN) for (const q of P.rit) ctx.efekt('su', [q.x, q.k.y + 0.1, q.z], AZ); }
}
const AZ = { n: 2, hiz: 1.1 };

export function parkurGorev(d, era, ctx, ben, H, adi) {
  const z = ben.z, n = H.length, kalan = H.filter(o => o.id !== ben.id && o.z > N2 + 0.3 && o.z < N1 + 14 && o.era !== era), tutan = Object.values(d.vana).length;
  if (z > -42) return { yazi: 'Kapı açıldı! Köpüğe değmeden koş', yer: [0, 1.5, -44.9], ipucu: 'İkinci kez zıplarsan havada bir daha sıçrarsın.' };
  if (z > -57) return { yazi: 'Süngerler batıyor, oyalanma!', yer: [0, 2.2, YAY[0][1]] };
  if (z > -61) return { yazi: 'Pembe yaylı süngere bas, uç!', yer: [0, 4, -63] };
  if (z > -66 && ben.y < 6) return { yazi: 'Bir yay daha!', yer: [YAY[1][0], 5, YAY[1][1]] };
  if (z > -89) return { yazi: 'Sabundan kay, kalıpların üstünden atla!', yer: [0, 2, -92] };
  if (z > -97.2) return { yazi: 'Ördek vapuruna atla!', yer: [0, 1.4, -99.7] };
  if (z > -107) return { yazi: 'Aktarma var: öbür ördeğe geç', yer: [0, 1.4, -108.6] };
  if (z > -116.8) return { yazi: 'Dönen tarağın ÜSTÜNDEN zıpla', yer: [0, 1.6, -118.4] };
  if (z > N2) {
    if (d.vana[ben.id]) return n === 1 ? { yazi: 'Su açıldı! Bırak, zaman değiştir, hemen geç' } : { yazi: 'Vanayı bırakma! Arkadaşın fıskiyeden geçiyor', ipucu: 'Karşıya geçen de sana su açacak.' };
    if (suVar(d, era)) return { yazi: 'Fıskiyeler açık! Kapakların üstünden KOŞ', yer: [0, 1.6, N2 - 1.5] };
    if (n === 1) return { yazi: d.sizan ? 'Su öbür zamanda açık! Zaman değiştir' : 'Vanayı çevir, sonra zaman değiştirip geç', yer: d.sizan ? null : [-3.9, 2.4, -119.6], ipucu: 'Bıraktıktan sonra su biraz daha akar.' };
    if (H.some(o => o.z < N2 && o.era !== era)) return { yazi: 'Karşıya bağır: “Vanayı çevir, sıra bende!”', yer: null };
    return { yazi: 'Vanayı çeviren kendi zamanına su açamaz: biri tutsun, öbürü geçsin', yer: [-3.9, 2.4, -119.6], ipucu: 'Vana yalnız öbür zamanlardaki fıskiyeleri çalıştırır.' };
  }
  if (n > 1 && kalan.length && z < N2) return tutan && d.vana[ben.id] ? { yazi: `Tut, bırakma! ${adi(kalan[0])} geçiyor` } : { yazi: `Şimdi sen vanayı çevir, ${adi(kalan[0])} geçsin`, yer: [3.9, 2.4, -136.6] };
  if (z > -140.2) return { yazi: 'Su yükselirken bin, tepedeyken zıpla', yer: [-1.2, 3.4, RITIM[0]] };
  if (z > ZIN + 0.2) return { yazi: 'Son zıplayış! Karşıya!', yer: [0, 3.4, -149.6] };
  return null;
}
