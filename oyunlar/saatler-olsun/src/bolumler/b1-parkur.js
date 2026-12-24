// Bölüm 1'in iki parkuru: (P1) Köpük Çukuru, (P2) Kolonya Yokuşu. Sarı olan her şeyi başka zamandaki arkadaşın çalıştırır.
import * as THREE from 'three';
import { mat } from '../malzeme.js';

export const SB = -36.5, SC = -66.5; // parkurlar araya girince kasa ve ayna bölümlerinin kayması
export const KAY0 = -69, KAY1 = -82, KAYY = 13; // kaydırağın başı, sonu, yüksekliği
const PI = Math.PI, sin = Math.sin, cos = Math.cos, mod = (a, n) => ((a % n) + n) % n;
const UST = 8.6, Y0 = 9, Y1 = 13, YM = 3, YU = 8.4;
export const SUNGER = [0, 6.6, -36.8], TEPSI1 = { y: 9, z: -41 }, TEPSI2 = { y: 13, z: -62.2 };
export const PA = [-4.4, Y0, -46], PB = [4.8, Y1, -51], BAS = [[4.2, 10.4], [0.9, 11.8]], USTURA = [0, Y1, -55.2];
export const YOKUS = { z0: -105, z1: -115 }, KORUK = [-4, YM, -117.6], YAY = [3.6, YM, -118.2], KORUK2 = [-4, YU, -122.6], TARAK = { y: 16.6, z: -126.2, L: 7.9 }, SABUN = [0, 7.6, -129];
const LANE = [-3, 0, 3], DALGA = 1.9, SAYI = 3, HIZ = 3.3, SERIT = { z: -82.5 + SC, R: 0.6 };
const tepsiX = (t, i) => sin(t * 0.8 + i * 1.7) * (i ? 2.6 : 2.1);
const taraAci = t => 0.72 * sin(t * 1.75);

// e zamanındaki basamaklar dışarıda mı: başka zamandan biri plakada ya da kilitlendi
export const basamakVar = (d, e) => !!d.pA || [0, 1, 2].some(f => f !== e && (d.plaka['pa' + f] || d.plaka['pb' + f]));
// yay e zamanında şu an fırlatıyor mu
export const yayVar = (d, e, t) => { if (d.pB) return mod(t - d.pB, 2.2) < 0.35; for (let f = 0; f < 3; f++) { if (f === e || !d.pom[f]) continue; const u = t - d.pom[f]; if (u >= 0 && (u < 0.5 || d.pomI[f] && u < 12 && mod(u, 1.8) < 0.35)) return true; } return false; };

const SARI = mat('plastik', { renk: '#ffc42e', puruz: 0.3 });
const M = {
  govde: [mat('ceviz'), mat('boya', { renk: '#3f8f86' }), mat('plastik', { renk: '#27377a', puruz: 0.25 })], kapak: [mat('pirinc'), mat('plastik', { renk: '#e5383b' }), mat('krom')],
  ust: [mat('ahsap', { renk: '#b98145' }), mat('fayans'), mat('plastik', { renk: '#e7eefb', puruz: 0.2 })], ic: [mat('deri', { renk: '#7a1f34' }), mat('havlu', { renk: '#7fb4e8' }), mat('mermer', { renk: '#46548c', puruz: 0.18 })],
  sunger: [mat('kumas', { renk: '#e2b46a' }), mat('lastik', { renk: '#ff8fb8' }), mat('lastik', { renk: '#ff3fb4' })], sabun: [mat('sabun', { renk: '#cfe8b0' }), mat('sabun', { renk: '#ffb7cf' }), mat('sabun', { renk: '#9fe8ff' })], serit: [mat('altin'), mat('plastik', { renk: '#ffffff' }), mat('neon', { renk: '#2fd6ff', isima: 1.3 })],
};
// dolap gibi blok: gövde + kapak tahtası + renkli yüz
function blok(B, y, z0, z1, en = 13) {
  const z = (z0 + z1) / 2, L = z0 - z1, h = y + 5; B.kutu({ pos: [0, y - 0.25 - h / 2, z], boy: [en - 0.5, h - 0.5, L - 0.5], mat: M.govde, yuvar: 0.2, kati: false });
  B.kutu({ pos: [0, y - 0.25, z], boy: [en, 0.5, L], mat: M.ust, yuvar: 0.12, kati: false }); B.kati({ pos: [0, y - h / 2, z], boy: [en, h, L] });
  for (const s of [-1, 1]) B.kutu({ pos: [s * en / 4, y - 2.1, z0 - 0.2], boy: [en / 2 - 0.7, 2.6, 0.2], mat: M.ic, yuvar: 0.1, kati: false, golge: false });
  B.kutu({ pos: [0, y - 0.25, z0 + 0.02], boy: [en + 0.1, 0.16, 0.08], mat: M.serit, yuvar: 0.03, kati: false, golge: false });
}
const sutun = (B, x, y, z, r) => { B.silindir({ pos: [x, (y - 1.2 - 6) / 2, z], r: r * 1.05, rUst: r * 0.8, yuk: y - 1.2 + 6, mat: M.govde, kati: false }); B.silindir({ pos: [x, y - 0.95, z], r: r * 0.82, yuk: 0.6, mat: M.kapak, kati: false }); };
function havuz(B, z0, z1) { // köpüklü su: düşen cup diye girer
  B.kutu({ pos: [0, -1.7, (z0 + z1) / 2], boy: [16, 0.2, z0 - z1], mat: [mat('su', { renk: '#8fc4a8' }), mat('su', { renk: '#7fd0f0' }), mat('su', { renk: '#3a4fd0' })], yuvar: 0.02, kati: false, golge: false });
  for (let i = 0; i < 5; i++) B.esya('kopuk_obek', { pos: [(i % 2 ? 1 : -1) * (3 + i * 13 % 4), -1.7, z0 - 2 - (z0 - z1 - 4) * i / 4], olcek: 1.5 + i % 3 * 0.4, donus: i, sabit: true, golge: false }).gorseller.forEach(g => g.traverse(o => { o.castShadow = false; }));
}
const plaka = (B, v, p, on) => { v[on] = B.esya('plaka', { pos: p, secenek: { simge: 'ayak' }, kati: [{ tip: 'silindir', pos: [0, 0.1, 0], boy: [2.6, 0.24, 2.6], r: 1.3 }] }); B.silindir({ pos: [p[0], p[1] + 0.03, p[2]], r: 1.6, yuk: 0.06, mat: SARI, kati: false, golge: false }); for (const e of [0, 1, 2]) B.plaka({ id: on + e, era: e, pos: [p[0], p[1] + 0.2, p[2]], r: 1.4, iz: 12 }); };
function koruk(B, p, ad) { // üstüne zıplanan ayak körüğü
  const k = B.kati({ tip: 'silindir', pos: [p[0], p[1] + 0.35, p[2]], boy: [2.8, 0.7, 2.8], r: 1.4, ad }), g = new THREE.Group(); const ek = (o, y) => { o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  ek(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.16, 32), mat('krom')), 0.08); const ust = ek(new THREE.Group(), 0); const u = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.4, 0.18, 32), SARI); u.position.y = 0.61; ust.add(u); for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.13, 8, 28).rotateX(PI / 2), mat('lastik', { renk: '#2b2430' })); o.position.y = 0.24 + i * 0.13; ust.add(o); }
  return { k, g: B.gorsel(g, { pos: p }) };
}

export function kur1(B, v) {
  havuz(B, -33, KAY1 + 1);
  // zıp zıp sünger, sallanan tepsi
  sutun(B, SUNGER[0], SUNGER[1] - 0.5, SUNGER[2], 1.9); v.sunger = B.silindir({ pos: [SUNGER[0], SUNGER[1] - 0.6, SUNGER[2]], r: 2, yuk: 1.2, mat: M.sunger, hareketli: true, yayli: 13 });
  v.tepsi = [TEPSI1, TEPSI2].map((q, i) => { const p = B.kutu({ pos: [0, q.y - 0.2, q.z], boy: [3.5, 0.4, 3.4], mat: M.kapak, yuvar: 0.15, hareketli: true, ad: 'ptepsi' + i }); for (const g of p.gorseller) { const o = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.04, 2.8), M.ic[p.gorseller.indexOf(g)]); o.position.y = 0.2; g.add(o); } B.kutu({ pos: [0, q.y - 1, q.z], boy: [9, 0.22, 0.3], mat: M.serit, yuvar: 0.06, kati: false }); return p; });
  // basamaklı duvar: basamakları öbür zamandaki tutar
  blok(B, Y0, -43.6, -49); blok(B, Y1, -49, -58.5); plaka(B, v, PA, 'pa'); plaka(B, v, PB, 'pb');
  v.bas = [0, 1, 2].map(e => BAS.map(([x, y], i) => B.kutu({ era: e, pos: [x, y - 0.25, -47.7], boy: [2.7, 0.5, 2.6], mat: SARI, yuvar: 0.12, hareketli: true, ad: 'pbas' + e + i })));
  for (const [x, y] of BAS) B.kutu({ pos: [x, y - 0.25, -48.97], boy: [3, 0.8, 0.1], mat: mat('plastik', { renk: '#1d1626' }), yuvar: 0.04, kati: false, golge: false }); // yuvalar
  // dönen ustura
  v.dUst = B.gorsel(new THREE.Group(), { pos: [USTURA[0], Y1, USTURA[2]] }); B.silindir({ pos: [USTURA[0], Y1 + 0.5, USTURA[2]], r: 0.6, yuk: 1, mat: M.kapak }); B.silindir({ pos: [USTURA[0], Y1 + 0.02, USTURA[2]], r: 5, yuk: 0.05, mat: M.ic, kati: false, golge: false });
  v.ustParca = [0, 1].map(i => { const p = B.esya('ustura', { pos: [0, 0, 0] }); p.gorseller.forEach((g, e) => { g.position.set(cos(i * PI) * 2.7, 0.22, 0); g.rotation.y = i * PI; v.dUst[e].add(g); }); return p; });
  blok(B, KAYY, -65.8, KAY0, 9.5);
  B.kontrol({ pos: [0, Y0 + 2, -46.3], boy: [13, 5, 5.4], dogus: [0, Y0 + 0.1, -45] }); v.bay.push(B.esya('kontrol_noktasi', { pos: [-6, Y0, -44.6] }));
  B.kontrol({ pos: [0, Y1 + 2, -53.7], boy: [13, 5, 9.4], dogus: [-2, Y1 + 0.1, -50.4] }); v.bay.push(B.esya('kontrol_noktasi', { pos: [-5.9, Y1, -50] }));
  B.bolge({ pos: [0, 10, -42], boy: [16, 16, 18], kamera: { mesafe: 9.5 } }); B.bolge({ pos: [0, 15, -59], boy: [16, 10, 16], kamera: { mesafe: 9.5 } });
}

export function kur2(B, v) {
  havuz(B, -103, -133);
  // yuvarlanan sprey yokuşu
  const L = YOKUS.z0 - YOKUS.z1, zo = (YOKUS.z0 + YOKUS.z1) / 2, eg = Math.atan2(YM, L); B.kati({ tip: 'rampa', pos: [0, YM / 2, zo], boy: [9.6, YM, L] }).kameraGec = true;
  { const g = new THREE.Group(); M.ust.forEach((m, e) => { const d = new THREE.Group(), i = new THREE.Group(), p = (w, h, x, y, q) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, Math.hypot(L, YM)), q); o.position.set(x, y, 0); o.castShadow = o.receiveShadow = true; i.add(o); }; p(9.6, 0.4, 0, -0.2, m); for (const x of [-4.7, -1.5, 1.5, 4.7]) p(0.14, 0.05, x, 0.02, M.serit[e]); i.rotation.x = eg; d.add(i); B.gorsel(d, { era: e, pos: [0, YM / 2, zo], sabit: true }); }); for (const x of [-3.6, 3.6]) for (const z of [-108, -113]) B.silindir({ pos: [x, -2, z], r: 0.35, yuk: 7, mat: M.kapak, kati: false }); }
  const sise = (pos, donus, era, renk) => { const p = B.esya('sprey', { era, pos: [0, 0, 0], secenek: { renk } }); return p.gorseller.map(o => { const y = new THREE.Group(), d = new THREE.Group(), ust = o.parent; o.rotation.z = PI / 2; o.position.set(1.66, 0, 0); y.add(o); d.add(y); d.rotation.y = donus; d.position.set(...pos); ust.add(d); return [d, y]; }); };
  v.sise = []; for (let i = 0; i < SAYI; i++) for (let j = 0; j < 2; j++) v.sise.push(sise([0, -30, 0], 0, undefined, ['#2f7de1', '#ff8a24', '#2fb65a'][i])); v.serit = sise([0, -30, SERIT.z], PI / 2, [0, 1], '#e5383b');
  // körük ve yay
  blok(B, YM, -115, -120.5); blok(B, YU, -120.5, -125); v.kor = [koruk(B, KORUK, 'koruk'), koruk(B, KORUK2, 'koruk2')];
  v.yay = [0, 1, 2].map(e => { B.silindir({ era: e, pos: [YAY[0], YM + 0.1, YAY[2]], r: 1.6, yuk: 0.2, mat: SARI, kati: false }); return B.silindir({ era: e, pos: [YAY[0], YM + 0.35, YAY[2]], r: 1.4, yuk: 0.7, mat: M.sunger[e], hareketli: true }); });
  B.kontrol({ pos: [0, YM + 2, -117.7], boy: [13, 5, 5.4], dogus: [0, YM + 0.1, -116] }); v.bay.push(B.esya('kontrol_noktasi', { pos: [-6, YM, -115.8] })); B.kontrol({ pos: [0, YU + 2, -122.7], boy: [13, 5, 4.4], dogus: [0.6, YU + 0.1, -122] }); v.bay.push(B.esya('kontrol_noktasi', { pos: [6, YU, -121.4] }));
  // sallanan tarak, kaygan sabun
  v.tarak = B.gorsel(new THREE.Group(), { pos: [0, TARAK.y, TARAK.z] }); { const p = B.esya('tarak_dev', { pos: [0, 0, 0] }); p.gorseller.forEach((g, e) => { g.rotation.set(0, 0, PI / 2); g.position.set(0, -TARAK.L + 2.5, 0); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, TARAK.L - 4.6, 8), mat('krom')); c.position.y = -(TARAK.L - 4.6) / 2; v.tarak[e].add(g, c); }); }
  B.kutu({ pos: [0, TARAK.y + 0.2, TARAK.z], boy: [15.6, 0.5, 0.5], mat: M.kapak, yuvar: 0.1, kati: false }); for (const s of [-1, 1]) B.kutu({ pos: [s * 7.6, 6, TARAK.z], boy: [0.5, 21, 0.5], mat: M.kapak, yuvar: 0.1, kati: false });
  B.kutu({ pos: [SABUN[0], SABUN[1] - 0.5, SABUN[2]], boy: [6, 1, 3.4], mat: M.sabun, yuvar: 0.4, kaygan: true }); sutun(B, 0, SABUN[1] - 0.6, SABUN[2], 1.5);
  B.bolge({ pos: [0, 5, -112], boy: [16, 12, 16], kamera: { mesafe: 9.5 } }); B.bolge({ pos: [0, 10, -124], boy: [16, 9, 12], kamera: { mesafe: 9.5 } });
}

// Yalnız yerel oyuncu çarpılır; herkes aynı t'yi gördüğü için hareketler eş
const carp = (v, t, ctx, x, y, z, ses) => { if (t < (v.carpT || 0)) return; v.carpT = t + 0.9; ctx.savur(x, y, z, 0.35); ctx.ses.cal(ses, {}); ctx.efekt('yildiz', { x: ctx.ben.x, y: ctx.ben.y + 1, z: ctx.ben.z }); };
export const siseYer = (t, i, j) => { const k = Math.floor((t - i * DALGA) / (DALGA * SAYI)), u = mod(t - i * DALGA, DALGA * SAYI), bos = mod(k * 7 + i * 5 + (k ^ i), 3); return [LANE[(bos + 1 + j) % 3], YOKUS.z1 + 0.6 + u * HIZ]; };
export function guncelle(v, d, dt, t, ctx) {
  const p = ctx.ben, git = (a, b, h) => v.ilk ? b : a + Math.max(-h * dt, Math.min(h * dt, b - a)), era = ctx.era;
  v.tepsi.forEach((q, i) => { const T = i ? TEPSI2 : TEPSI1; q.tasi(tepsiX(t, i), T.y - 0.2, T.z); });
  for (const g of v.sunger.gorseller) { const u = t - (v.zipT || -9), s = 1 + (u < 0.8 ? sin(u * 22) * 0.25 * (1 - u / 0.8) : sin(t * 3) * 0.03); g.scale.set(1, s, 1); }
  if (Math.hypot(p.x - SUNGER[0], p.z - SUNGER[2]) < 2.2 && p.y > SUNGER[1] - 0.2 && p.y < SUNGER[1] + 0.5 && t - (v.zipT || -9) > 0.5) v.zipT = t;
  v.basK ||= [0, 0, 0]; for (let e = 0; e < 3; e++) { const a = v.basK[e] = git(v.basK[e], basamakVar(d, e) ? 1 : 0, 2.6); v.bas[e].forEach((q, i) => { q.tasi(BAS[i][0], BAS[i][1] - 0.25, -50.4 + 2.7 * a); q.kati(a > 0.15); q.goster(a > 0.02); }); }
  for (const on of ['pa', 'pb']) v[on].gorseller.forEach((g, e) => { const u = g.userData; u.i = git(u.i || 0, d.plaka[on + e] ? 1 : 0, 6); u.parca.ust.position.y = 0.05 - 0.12 * u.i; u.yak(d.pA || d.plaka[on + e] ? 1 : 0.35 + 0.25 * sin(t * 4)); });
  const w = t * 1.05; for (const g of v.dUst) g.rotation.y = w;
  for (let i = 0; i < 2; i++) { const k = v.kor[i], a = i ? 0 : 1; for (let e = 0; e < 3; e++) { const son = i ? d.pB : d.pom[e], u = t - son, s = son && u < 0.6 && u >= 0 ? 0.45 + 0.55 * u / 0.6 : 1; k.g[e].children[1].scale.y = s; } }
  for (let e = 0; e < 3; e++) { const on = yayVar(d, e, t), q = v.yay[e]; q.k = git(q.k || 0, on ? 1 : 0, on ? 12 : 2.5); q.katilar[0].yayli = on ? 17.2 : 0; q.mesh.scale.set(1 - 0.1 * q.k, 1 + 1.5 * q.k, 1 - 0.1 * q.k); if (on && !q.on && e === era) { ctx.ses.cal('sicrama', { yer: q.mesh.position }); } q.on = on; }
  const ta = taraAci(t); for (const g of v.tarak) g.rotation.z = ta;
  for (let i = 0; i < SAYI; i++) for (let j = 0; j < 2; j++) { const [x, z] = siseYer(t, i, j), s = v.sise[i * 2 + j], f = Math.max(0, z - YOKUS.z0), y = f > 0 ? 0.62 - f * f * 1.1 : (YOKUS.z0 - z) / (YOKUS.z0 - YOKUS.z1) * YM + 0.65; for (const [g, r] of s) { g.position.set(x, y, z); r.rotation.x = z / 0.62; } if (Math.abs(p.z - z) < 0.85 && Math.abs(p.x - x) < 1.85 && Math.abs(p.y + 0.4 - y) < 0.85) carp(v, t, ctx, 0, 5.5, 5, 'carpma'); }
  { const u = mod(t, 7) / 7, x = 9 - 18 * u; for (const [g, r] of v.serit) { g.position.set(x, 0.62, SERIT.z); r.rotation.x = -x / 0.62; } if (era < 2 && Math.abs(p.x - x) < 0.85 && Math.abs(p.z - SERIT.z) < 1.85 && p.y < 0.85) carp(v, t, ctx, -5, 5.5, 0, 'carpma'); }
  { const dx = p.x - USTURA[0], dz = p.z - USTURA[2], r = Math.hypot(dx, dz), yan = Math.abs(dx * sin(w) + dz * cos(w)); if (r < 5.1 && r > 0.7 && yan < 0.55 && p.y > Y1 - 0.2 && p.y < Y1 + 0.55) carp(v, t, ctx, dx > 0 ? 2 : -2, 6, 6, 'dans_vur'); }
  { const dx = p.x, dy = p.y + 0.5 - TARAK.y, a = dx * sin(ta) - dy * cos(ta), y = Math.abs(dx * cos(ta) + dy * sin(ta)); if (Math.abs(p.z - TARAK.z) < 0.75 && a > 2.6 && a < TARAK.L + 0.4 && y < 1.0) carp(v, t, ctx, cos(t * 1.75) > 0 ? 7 : -7, 5, 3, 'dans_vur'); }
  const suda = p.y < -1.5 && p.y > -5 && (p.z < -33 && p.z > KAY1 || p.z < -103 && p.z > -133); if (suda && !v.suda) { ctx.ses.cal('kayik_su', {}); ctx.efekt('su', { x: p.x, y: -1.2, z: p.z }, { n: 30 }); ctx.efekt('kopuk', { x: p.x, y: -1, z: p.z }, { n: 24 }); } v.suda = suda;
}

export function adim(d, ctx, H, t) {
  if (!d.pA && ([0, 1, 2].some(e => d.plaka['pb' + e]) || ctx.oyuncular.some(o => o.z < -59.5))) { d.pA = t; ctx.olay('cozuldu', { yer: [0, Y1, -49], yazi: 'Basamaklar kilitlendi! Herkes çıkabilir' }); }
  for (const o of ctx.oyuncular) {
    const z = !o.yerde ? 0 : o.zemin === 'koruk' ? 1 : o.zemin === 'koruk2' ? 2 : 0, e = H.kor[o.id] || 0; H.kor[o.id] = z; if (z && z !== e) { if (z === 1) { d.pom[o.era] = t; d.pomI[o.era] = o.eralar.length > 1 ? 1 : 0; ctx.olay('koruk', KORUK); } else if (!d.pB) { d.pB = t; ctx.olay('koruk', KORUK2); ctx.olay('cozuldu', { yer: [YAY[0], YM + 2, YAY[2]], yazi: 'Yay artık kendi kendine zıplatıyor!' }); } }
    if (!d.pB && o.z < -125.8 && o.z > -140) d.pB = t;
  }
}

export function gorev(d, era, ctx) {
  const p = ctx.ben, L = ctx.oyuncular, tek = ctx.eralar.length === 3, cok = ctx.eralar.length > 1;
  if (p.z > KAY1 && p.z < -33) {
    if (p.z > -43.6) return { yazi: 'Süngere atla: seni karşıya zıplatsın!', yer: p.z > SUNGER[2] - 1 && p.y < 8.7 ? [SUNGER[0], SUNGER[1] + 1, SUNGER[2]] : [0, Y0 + 1, -45], ipucu: 'Havadayken bir daha zıplayabilirsin. Sallanan tepsiye kon, sonra karşıya.' };
    if (p.z > -49.2 && p.y < Y1 - 0.4) {
      const benP = Math.hypot(p.x - PA[0], p.z - PA[2]) < 1.6, var_ = basamakVar(d, era), alt = L.filter(o => o.z > -49.2 && o.z < -43 && o.y < Y1 - 0.4), en = Math.min(era, ...alt.map(o => o.era)), yer = [PA[0], PA[1] + 1.4, PA[2]];
      if (var_ && !(benP && !d.pA)) return { yazi: d.pA ? 'Sarı basamaklar açık: tırman!' : 'Basamakları arkadaşın tutuyor: çabuk tırman!', yer: [BAS[0][0], BAS[0][1] + 1, -47.6], ipucu: 'Sarı basamaklara sırayla zıpla. İki kez zıplayabilirsin.' };
      if (benP) return tek || cok && !alt.some(o => o.era !== era) ? { yazi: 'Şimdi zaman değiştir: basamaklar öbür zamanda çıktı!', yer: null, ipucu: 'Plaka sen gidince de 12 saniye basılı kalır.' } : { yazi: 'Kıpırdama! Sen burada durdukça arkadaşların tırmanır', yer: null, bekle: true };
      return era === en ? { yazi: 'Sarı plakada dur: öbür zamanda basamak çıkar', yer } : { yazi: 'Arkadaşın sarı plakaya basınca basamaklar çıkacak', yer: [BAS[0][0], BAS[0][1] + 1, -47.6], bekle: true };
    }
    if (p.z > -59) return d.pA ? { yazi: 'Dönen usturanın üstünden zıpla, karşıya geç', yer: [0, Y1 + 1, -58] } : { yazi: 'Üstteki sarı plakaya bas: aşağıdaki de çıksın', yer: [PB[0], PB[1] + 1.4, PB[2]] };
    return p.z > -65.8 && p.y < 14.5 && p.y > 12 ? { yazi: 'Tepsiden karşıya zıpla', yer: [0, KAYY + 1, -67] } : { yazi: 'Kaydıraktan kay, vızzz!', yer: [0, KAYY - 3, KAY0 - 5] };
  }
  if (p.z < -101.5 && p.z > -132.5) {
    if (p.z > -115.2) return { yazi: 'Yuvarlanan spreylerin üstünden zıpla ya da kaç!', yer: [0, YM + 1.2, -116] };
    if (p.z > -120.7 && p.y < YU - 0.4) {
      if (d.pB) return { yazi: 'Yaylı pofuduğa çık, seni uçursun', yer: [YAY[0], YAY[1] + 2, YAY[2]] };
      const alt = L.filter(o => o.z < -114.5 && o.z > -120.7 && o.y < YU - 0.4), bas = [KORUK[0], KORUK[1] + 2, KORUK[2]], yay = [YAY[0], YAY[1] + 2, YAY[2]], calisir = [0, 1, 2].some(e => e !== era && d.pomI[e] && t(ctx) - d.pom[e] < 12);
      if (calisir) return { yazi: 'Yay bu zamanda çalışıyor: üstüne çık!', yer: yay };
      if (tek || cok && !alt.some(o => o.era !== era)) return d.pomI[era] && t(ctx) - d.pom[era] < 12 ? { yazi: 'Zaman değiştir, öbür zamandaki yaya bin!', yer: null } : { yazi: 'Sarı körüğün üstüne zıpla', yer: bas, ipucu: 'Körük öbür zamandaki yayı çalıştırır. Bas, zaman değiştir, yaya çık.' };
      if (!alt.some(o => o.era !== era)) return { yazi: 'Arkadaşını bekle: biri körüğe zıplar, biri yaya biner', yer: yay, bekle: true };
      return era === Math.max(...alt.map(o => o.era)) ? { yazi: 'Yaylı pofuduğa çık, arkadaşına bağır: “ZIPLA!”', yer: yay, ipucu: 'Arkadaşın körüğe zıplayınca sen uçarsın. Uçarken ileri bas!' } : { yazi: 'Arkadaşın yaya çıkınca sarı körüğe zıpla: onu uçur!', yer: bas };
    }
    if (p.z > -125.2 && !d.pB) return { yazi: 'Üstteki körüğe zıpla: yay hep çalışsın', yer: [KORUK2[0], KORUK2[1] + 2, KORUK2[2]] };
    return { yazi: p.z > -126.5 ? 'Sallanan tarağı kolla, sabuna atla' : 'Aman kayma! Aşağı atla', yer: p.z > -126.5 ? [0, SABUN[1] + 1.2, SABUN[2]] : [0, 1.2, -135] };
  }
  return null;
}
const t = ctx => ctx.saat();
