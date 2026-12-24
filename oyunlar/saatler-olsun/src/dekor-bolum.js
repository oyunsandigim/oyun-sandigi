// Bölüme özel arka planlar: menü köşesi (ayna önü), dev lavabo, duvar saatinin içi. Hepsi aynı dükkânın içinde geçer.
import * as THREE from 'three';
import { mat, ORTAK } from './malzeme.js';
import { Yigin } from './yigin.js';
import { dukkan, STIL, TAVAN, TABAN, UC, sise, levhaKoy, huzmeler, karartma } from './dekor-dukkan.js';
import { kadranResmi, levhalar } from './dekor-resim.js';

const P2 = Math.PI / 2, N = ['#2fd6ff', '#ff4fd0', '#8f7cff'], neon = (c, g = 2.4) => ['neon', { renk: c, isima: g }];
const birlestir = (o, f) => { const e = o.grup.userData.guncelle; o.grup.userData.guncelle = (dt, t) => { e?.(dt, t); f(dt, t); }; };

// ---- 0: ayna önünde sıcacık bir köşe (menü, lobi). Tezgâh üstü y=0, ayna z=-9.5; aynada dükkân görünür.
export function lobi(era) {
  const o = dukkan(era, { aynasiz: true, uc: -92 }), oda = o.grup, S = o.S, lv = o.lv, k = new Yigin(), grup = new THREE.Group();
  oda.rotation.y = P2; oda.position.set(32, -2, 2); oda.updateMatrix(); oda.traverse(x => { x.castShadow = false; }); grup.add(oda);          // aynanın içindeki dükkân
  const R = { renk: S.cerceveRenk }, z = -9.5, m = S.cerceve, ah = era === 1 ? 'mermer' : era === 2 ? ['plastik', { puruz: .3 }] : 'ceviz', ahR = ['#b87848', '#fbf7ee', '#a3aee8'][era];
  k.kutu(ah, 90, 1.6, 26, 0, -.8, 3, { renk: ahR, r: .5, s: 2 }); if (era === 2) k.kutu(neon(N[0]), 90, .16, .16, 0, -.7, 16.05, { duz: 1 });
  // ayna çerçevesi ve duvar
  const w = 30, h = 17, y0 = 1.6; for (const s of [-1, 1]) { k.kutu(m, 1.5, h + 1.4, 1.3, s * w / 2, y0 + h / 2, z, { ...R, r: .5, s: 2 }); k.kutu(m, w + 1.4, 1.5, 1.3, 0, y0 + h / 2 + s * h / 2, z, { ...R, r: .5, s: 2 }); k.kutu(m, .4, h - .8, .6, s * (w / 2 - 1.05), y0 + h / 2, z + .3, { ...R, r: .18 }); k.kutu(m, w - 1.6, .4, .6, 0, y0 + h / 2 + s * (h / 2 - 1.05), z + .3, { ...R, r: .18 }); k.kutu(S.duvar, 34, 40, 1, s * (w / 2 + 17), 10, z - .4, { renk: S.duvarRenk, duz: 1 }); }
  k.kutu(S.duvar, w, 12, 1, 0, y0 + h + 6, z - .4, { renk: S.duvarRenk, duz: 1 }); k.kutu(era === 0 ? ['cini', { tekrar: .9 }] : S.lambri, 100, 3, .5, 0, .2, z + .3, { renk: era === 0 ? '#ffffff' : S.lambriRenk, r: .1 });
  if (era === 0) for (const s of [-1, 1]) for (const q of [0, 1]) { k.halka(m, 1.1, .32, s * w / 2, y0 + q * h, z + .6, { ...R, s: 20 }); k.kure(m, .6, s * w / 2, y0 + q * h, z + .8, { ...R, s: 12 }); }
  if (era === 1) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.kure(['isik', { renk: '#ffe9bf', isima: 2.2 }], .62, s * w / 2, y0 + 1.8 + i * (h - 3.6) / 5, z + 1.15, { s: 14 });
  if (era === 2) for (const s of [-1, 1]) { k.kutu(neon(N[0]), .2, h - 1.4, .2, s * (w / 2 - .5), y0 + h / 2, z + .8, { duz: 1 }); k.kutu(neon(N[1]), w - 1.6, .2, .2, 0, y0 + h / 2 + s * (h / 2 - .5), z + .8, { duz: 1 }); }
  // yanlarda dev eşyalar
  sise(k, lv, era, 0, -10.6, 0, -5.4, 1.15, S.sise[0], 0, .35); sise(k, lv, era, 1, -13.6, 0, -2.2, 1, S.sise[1], 1, .5); sise(k, lv, era, 3, -9.2, 0, -2.4, .8, S.sise[2], 4, .4); sise(k, lv, era, 2, 13.8, 0, -4.8, 1.05, S.sise[4], 2, -.4);
  k.torna('seramik', [[0, 0], [1.5, 0], [1.9, .4], [2.1, 1.7], [2, 2], [1.75, 1.9], [1.6, .6], [0, .5]], 10.2, 0, -4.4, { renk: ['#f6e6c4', '#7fc9e8', '#8f7cff'][era], s: 28 }); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * 1.35; k.kure('kopuk', .62 + (i * 7 % 5) * .07, 10.2 + Math.cos(a) * r, 2 + (1 - r / 1.4) * .75, -4.4 + Math.sin(a) * r, { s: 12 }); }
  for (let i = 0; i < 4; i++) k.kutu('havlu', 5.4 - i * .12, .95, 4, 14.6, .48 + i * .93, .8, { renk: [['#f3e2c4', '#b5543c', '#f3e2c4', '#5d7f78'], ['#ffffff', '#ff7a6a', '#7fd6ea', '#ffffff'], ['#dfe4ff', '#ff8ade', '#7fe6ff', '#b7a6ff']][era][i], r: .42, s: 3, rot: [0, -.35 + i * .06, 0] });
  if (era === 0) { k.torna(S.metal, [[0, 0], [1.7, 0], [1.8, .3], [.7, .8], [.5, 1.6], [1.3, 2.3], [1.4, 3], [0, 3.2]], -15.4, 0, 1.8, { renk: S.metalRenk }); k.torna(['cam', { renk: '#ffe2b0' }], [[.9, 0], [1.5, 1.2], [1.1, 3], [.75, 4.6]], -15.4, 3.2, 1.8, {}); k.kure(['isik', { renk: '#ffb14a', isima: 5 }], .55, -15.4, 4.6, 1.8, { olc: [1, 1.7, 1] }); }
  else if (era === 1) { k.torna(['cam', { renk: '#ffffff' }], [[0, 0], [.95, 0], [1, .2], [.72, 1.3], [1.05, 2.5], [1.1, 2.6]], -14.6, .25, 2, {}); k.torna(['plastik', { puruz: .1, isima: .35, renk: '#c4401c' }], [[0, .1], [.88, .12], [.64, 1.25], [.9, 2.1], [0, 2.1]], -14.6, .25, 2, {}); k.torna('seramik', [[0, 0], [1.4, .05], [1.8, .3], [0, .22]], -14.6, 0, 2, { renk: '#fff' }); }
  else { k.halka(neon(N[1]), 1.5, .14, -15, .3, 2, { rot: [P2, 0, 0] }); k.torna(['hologram', {}], [[0, 0], [1.4, 1], [1.5, 3], [.9, 4.6], [0, 5]], -15, .5, 2, {}); }
  levhaKoy(k, lv, era, 'levha1', 12, 1.95, 0, 22, z + .5, 0);
  k.bitir(grup, { alir: true, atar: true });
  const sir = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: ['#d9b27c', '#dff0ee', '#8a92ff'][era], transparent: true, opacity: .16, roughness: .15, depthWrite: false })); sir.position.set(0, y0 + h / 2, z + .1); grup.add(sir);
  grup.userData.guncelle = oda.userData.guncelle; grup.userData.kaynak = oda.userData.kaynak; return { grup };
}

// ---- 2: dev lavabonun içi. Teknenin tabanı y=-7, su y=-2.4; kenarlar |x|>12.
export function lavabo(era) {
  const o = dukkan(era, { sol: -21, tezgah: false }), { S, lv, grup } = o, k = new Yigin(), M = { renk: S.metalRenk }, z0 = 17, z1 = -137, uz = z0 - z1, oz = (z0 + z1) / 2;
  const p = [[-21, 3.2], [-19.4, 5.2], [-16.8, 5.4], [-15.2, 4.4], [-14.2, 1.5], [-13.2, -3], [-10.5, -6], [-5, -7], [5, -7], [10.5, -6], [13.2, -3], [14.2, 1.5], [15.2, 4.4], [16.8, 5.4], [18.6, 5], [19.2, 3.4], [19, 1]];
  const tekne = [['mermer', { puruz: .2 }, '#f7efe2'], ['seramik', { puruz: .1 }, '#ffffff'], ['seramik', { puruz: .12 }, '#aab6ff']][era];
  { // kesit boyunca uzatılmış tekne; uçları yuvarlak kapanır
    const e = new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(a[0], a[1], 0)), false, 'catmullrom', .35).getPoints(56), kat = [], n = e.length; for (let i = 0; i <= 5; i++) { const a = i / 5 * P2; kat.push([z0 + 7 - 7 * Math.sin(a) + 0, Math.cos(a)]); } for (let i = 1; i < 14; i++) kat.push([z0 - uz * i / 14, 0]); for (let i = 5; i >= 0; i--) { const a = i / 5 * P2; kat.push([z1 - 7 + 7 * Math.sin(a), Math.cos(a)]); }
    const P = [], I = []; for (const [z, u] of kat) for (const q of e) P.push(q.x, Math.max(q.y, q.y + (5.3 - q.y) * u * (Math.abs(q.x) < 16 ? 1 : 0)), z); for (let i = 0; i < kat.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(n * 8 + (n >> 1)) < 0) { I.reverse(); g.setIndex(I); g.computeVertexNormals(); } const sr = [[.78, 1, .9], [.74, 1.02, 1.1], [.8, .86, 1.15]][era]; k.karart = (x, y) => { const g = x > 9 ? 1.5 : 1, d = Math.min(1, Math.max(0, (y + 5) / 9)), a = .8 + .2 * d; return sr.map(q => g * a * (q + (1 - q) * d)); }; k.ekle([tekne[0], tekne[1]], g, 0, 0, 0, { renk: tekne[2] }); k.karart = null; }
  if (era === 0) for (const s of [-1, 1]) k.kutu(['cini', { tekrar: 1.6 }], .3, 2.2, uz - 14, s * 14.75, 2.2, oz, { rot: [0, 0, -s * .34], r: .1 }); else if (era === 2) for (const s of [-1, 1]) { k.kutu(neon(N[s > 0 ? 1 : 0]), .22, .22, uz - 16, s * 14.55, 2.6, oz, { duz: 1 }); k.kutu(neon(N[2], 1.6), .3, .2, uz - 16, s * 12.4, -4.4, oz, { duz: 1 }); } else for (const s of [-1, 1]) k.kutu('plastik', .2, .5, uz - 14, s * 14.75, 2.6, oz, { rot: [0, 0, -s * .3], renk: '#5fb6dc', r: .08 });
  // sağ yanda gövde ve dolap
  k.kutu(era === 0 ? 'ceviz' : S.lambri, 3, 13, uz, 17.4, TABAN + 6.6, oz, { renk: era === 0 ? '#a5613a' : S.lambriRenk, r: .3 });
  // musluklar: ağızları oyun alanının dışında, yüksekte
  const agiz = []; for (let i = 0; i < 4; i++) { const z = -2 - i * 36, x = -18; agiz.push([-12.4, 11.2, z]); k.torna(S.metal, [[0, 0], [2.4, 0], [2.5, .4], [1.5, 1], [1.2, 2.2], [1.25, 7], [1.6, 7.6], [0, 8]], x, 5.2, z, M);
    k.boru(S.metal, [[x, 11, z], [x, 15, z], [x + 1.6, 18, z], [x + 4, 17.6, z], [x + 5.5, 15, z], [x + 5.6, 12.4, z]], 1.05, { ...M, n: 26, s: 14 }); k.torna(S.metal, [[0, 0], [1.25, 0], [1.4, .3], [1.4, 1], [1.1, 1.4], [0, 1.4]], x + 5.6, 11.4, z, M);
    for (const s of [-1, 1]) { k.torna(S.metal, [[0, 0], [1.5, 0], [1.4, .5], [.8, 1.2], [.75, 2.6], [1, 3], [0, 3.2]], x, 5.2, z + s * 5.5, M); for (let a = 0; a < 4; a++) k.kutu(era === 0 ? 'seramik' : S.metal, 2.4, .62, .75, x + Math.cos(a * P2) * 1.5, 9, z + s * 5.5 + Math.sin(a * P2) * 1.5, { rot: [0, -a * P2, 0], r: .3, s: 2, renk: era === 0 ? '#fbf3e2' : S.metalRenk }); k.kure('seramik', .7, x, 9.2, z + s * 5.5, { renk: era === 2 ? N[s > 0 ? 1 : 0] : s > 0 ? '#d8342c' : '#2f74c0', olc: [1, .5, 1], s: 16 }); } }
  // kenarlarda dev eşyalar
  for (let i = 0, z = 9; z > -132; z -= 17.5, i++) { const sx = i % 2 ? 17 : -17.6, sag = sx > 0 ? -P2 : P2; if (i % 4 === 0) { k.kutu(['sabun', { renk: '#ffffff' }], 3, 1.7, 5, 17.2, 6.3, z, { renk: ['#cfe0a8', '#ffb3c6', '#b7a6ff'][era], r: .7, s: 4, rot: [0, .2, 0] }); for (let q = 0; q < 7; q++) k.kure('kopuk', .5 + q % 3 * .25, 16.4 + q % 2, 5.7 + (q > 4 ? 1.3 : 0), z - 2.4 + q * .8, { s: 10 }); } else if (i % 4 === 1) { sise(k, lv, era, i % 3, 17, 5.2, z, .95, S.sise[i % 6], i % 8, sag); sise(k, lv, era, 3, 17, 5.2, z - 3.6, .8, S.sise[(i + 2) % 6], (i + 3) % 8, sag); } else if (i % 4 === 2) { k.torna('seramik', [[0, 0], [1.3, 0], [1.4, .2], [1.45, 3], [1.3, 3], [1.25, .3], [0, .3]], 17, 5.2, z, { renk: ['#f6e6c4', '#7fc9e8', '#8f7cff'][era] }); for (const s of [-1, 1]) { k.kutu('plastik', .5, 6.5, .35, 17 + s * .3, 9, z + s * .4, { rot: [s * .16, 0, -s * .1], renk: S.sise[(i + s + 6) % 6], r: .16 }); k.kutu('kumas', .75, 1.5, .5, 17 + s * .62, 12.3, z + s * .95, { rot: [s * .16, 0, -s * .1], renk: '#ffffff', r: .1 }); } } else { // lastik ördek: üç zamanın değişmez bekçisi
      const c = era === 2 ? '#8ff2ff' : '#ffd23c', x = 17, y = 5.2; k.kure('plastik', 1.7, x, y + 1.3, z, { renk: c, olc: [1, .8, 1.25], s: 20 }); k.kure('plastik', 1.1, x - .2, y + 3.1, z + .7, { renk: c, s: 18 }); k.kure('plastik', .5, x - 1.25, y + 3, z + .8, { renk: '#ff8a2a', olc: [1.2, .45, .9], s: 12 }); for (const s of [-1, 1]) k.kure('plastik', .16, x - 1.1, y + 3.5, z + .7 + s * .42, { renk: '#161616', s: 8 }); k.kure('plastik', .8, x + .3, y + 1.7, z - 1.8, { renk: c, olc: [.8, .8, 1], s: 12 }); if (era === 0) { k.sil('kadife', .75, .8, 1, x - .1, y + 4.6, z + .7, { renk: '#a3202a' }); k.kure('kadife', .14, x - .1, y + 5.2, z + .7, { renk: '#222', s: 6 }); } } }
  // gider ve zinciri, su, köpük adaları
  k.torna(S.metal, [[0, 0], [2.6, 0], [2.9, .3], [2.4, .5], [0, .45]], 0, -7, -132, M); for (let i = 0; i < 22; i++) k.kure(S.metal, .26, 13.3 - Math.abs(Math.sin(i)) * .1 - i * .02, 4 - i * .5, -128 - i * .1, { ...M, s: 7 });
  const r = i => { const s = Math.sin(i * 127.1 + era * 3.7) * 43758.5; return s - Math.floor(s); }; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = s * (12.2 + r(i) * 1.3), z = 8 - r(i + 60) * 138; for (let q = 0; q < 4; q++) k.kure('kopuk', .45 + r(i * 5 + q) * .75, x - s * q * .35, -2.3 + r(i + q * 9) * .4, z + (r(i * 3 + q) - .5) * 2.6, { s: 9 }); }
  const g2 = new THREE.Group(); k.bitir(g2, { alir: true, atar: false }); grup.add(g2);
  const su = new THREE.Mesh(new THREE.PlaneGeometry(27.4, uz + 6).rotateX(-P2), mat('su', { renk: ['#5fb3a8', '#58c4e0', '#4a6cff'][era] })); su.position.set(0, -2.4, oz); su.receiveShadow = true; grup.add(su);
  // damlalar
  const damla = new THREE.InstancedMesh(new THREE.SphereGeometry(.28, 10, 8).scale(1, 1.5, 1), mat('su', { renk: '#bfeaff' }), agiz.length), a = new THREE.Matrix4(); damla.frustumCulled = false; grup.add(damla);
  birlestir(o, (dt, t) => { agiz.forEach((q, i) => { const f = (t * .55 + i * .37) % 1, y = f < .45 ? q[1] - .1 : q[1] - (f - .45) * (f - .45) * 46, s = f < .45 ? f / .45 : 1; a.makeScale(s, s, s).setPosition(q[0], Math.max(-3, y), q[2]); damla.setMatrixAt(i, a); }); damla.instanceMatrix.needsUpdate = true; });
  return o;
}

// ---- 3: duvar saatinin içi. Merkez (0,0,-60); kadran z=-98'de, içeriden düz okunur.
function disliGeo(n, r, kal, delik = .55, kol = 5) {
  const s = new THREE.Shape(), d = r * .115, a = Math.PI * 2 / n; for (let i = 0; i < n; i++) { const q = i * a, f = (o, R) => [Math.cos(q + a * o) * R, Math.sin(q + a * o) * R]; const L = [f(0, r - d), f(.22, r - d), f(.33, r + d), f(.62, r + d), f(.73, r - d)]; L.forEach((p, j) => i || j ? s.lineTo(...p) : s.moveTo(...p)); } s.closePath();
  if (kol) for (let i = 0; i < kol; i++) { const p = new THREE.Path(), b = i / kol * Math.PI * 2, c = Math.PI * 2 / kol * .39, ic = r * .24, di = r * .74; p.absarc(0, 0, di, b - c, b + c, false); p.absarc(0, 0, ic, b + c * .55, b - c * .55, true); p.closePath(); s.holes.push(p); } else { const p = new THREE.Path(); p.absarc(0, 0, r * delik, 0, Math.PI * 2, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: kal, bevelEnabled: true, bevelThickness: kal * .16, bevelSize: r * .018, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -kal / 2); return g;
}
export function saatIci(era) {
  const S = STIL[era], lv = levhalar(era), grup = new THREE.Group(), k = new Yigin(), M = { renk: S.metalRenk }, cz = -60, kd = -100, canli = [], R = 40, ah = era === 2 ? ['plastik', { puruz: .4 }] : S.ahsap, ahR = ['#c98754', '#e6b981', '#7480ec'][era];
  lv.mat = era === 2 ? new THREE.MeshBasicMaterial({ map: lv.doku, vertexColors: true }) : new THREE.MeshStandardMaterial({ map: lv.doku, roughness: .45, vertexColors: true });
  // kadran: buzlu cam, arkasından dükkânın ışığı vurur
  const kt = kadranResmi(era), cam = new THREE.MeshBasicMaterial({ map: kt, transparent: true, side: THREE.DoubleSide }); cam.color.setScalar([1.5, 1.7, 1.6][era]); const kad = new THREE.Mesh(new THREE.CircleGeometry(31, 72), cam); kad.position.set(0, 14, kd); grup.add(kad);
  k.halka(S.metal, 32, 1.8, 0, 14, kd, { ...M, s: 72, t: 12 }); k.halka(S.cerceve, 35, 1.4, 0, 14, kd + .4, { renk: S.cerceveRenk, s: 72, t: 10 });
  { const s = new THREE.Shape(); s.moveTo(-62, -40); s.lineTo(62, -40); s.lineTo(62, 62); s.lineTo(-62, 62); s.closePath(); const p = new THREE.Path(); p.absarc(0, 14, 33, 0, Math.PI * 2, true); s.holes.push(p); k.ekle(ah, new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 30 }), 0, 0, kd - 3, { renk: ahR }); }
  // ahşap gövde: yan duvar kaburgaları, tavan, arka
  k.karart = (x, y, z) => 1.25 * (.55 + .45 * Math.min(1, Math.max(0, (y + 30) / 34))) * (.7 + .3 * Math.min(1, Math.max(0, (-z - 20) / 50)));
  for (const s of [-1, 1]) for (let i = -12; i < 11; i++) k.kutu(era === 0 ? ['ceviz', { yon: 'y' }] : ah, 2, 92, 8.6, s * (R + 3 + (i % 2) * .7), 12, -16 - i * 9, { renk: ahR, r: .5 }); for (let i = -12; i < 11; i++) k.kutu(ah, 92, 2, 8.6, 0, 48 + (i % 2) * .7, -16 - i * 9, { renk: ahR, r: .5 }); k.kutu(ah, 92, 92, 2, 0, 12, 96, { renk: ahR });
  for (const s of [-1, 1]) for (const z of [74, 47, 20, -7, -34, -62, -90]) { k.kutu(S.metal, 1.4, 90, 2.4, s * (R - .4), 12, z, { ...M, r: .4 }); for (let y = -20; y < 44; y += 9) k.kure(S.metal, .55, s * (R - 1.2), y, z, { ...M, s: 8 }); if (era === 2) k.kutu(neon(N[s > 0 ? 1 : 0]), .3, 80, .3, s * (R - 1.4), 12, z + 1.8, { duz: 1 }); }
  k.karart = null; for (const y of [27, 36]) k.kutu(S.metal, 78, 2, 2.4, 0, y + 6, -50 - y, { ...M, r: .5 });
  // zincirler, ağırlıklar, yaylar
  for (const [x, z, y] of [[-30, -50, -6], [31, -72, 2], [-32, -80, 6], [29, -44, -10]]) { for (let i = 0; i < 26; i++) { const q = 46 - i * 1.55; if (q < y + 6) break; k.halka(S.metal, .62, .19, x, q, z, { ...M, rot: [0, i % 2 ? P2 : 0, 0], olc: [.75, 1.25, 1], s: 12, t: 5 }); } k.torna(S.metal, [[0, 0], [1.6, .2], [2.1, 1], [2.1, 7], [1.7, 8], [.5, 8.6], [.5, 9.4], [0, 9.6]], x, y - 3.6, z, { ...M, s: 24 }); }
  for (const s of [-1, 1]) { const n = []; for (let i = 0; i <= 70; i++) { const a = i * .5; n.push([s * 25 + Math.cos(a) * 2.2, 25 + i * .3, -86 + Math.sin(a) * 2.2]); } k.boru(S.metal, n, .32, { ...M, n: 190, s: 6 }); }
  levhaKoy(k, lv, era, 'levha4', 13, 2.1, -R + 3.4, 17, -70, P2); levhaKoy(k, lv, era, 'levha0', 13, 2.1, R - 3.4, 17, -70, -P2); levhaKoy(k, lv, era, 'levha3', 16, 2.6, 0, 40, -40, 0);
  // altta sis perdesi gibi parlayan taban
  k.kutu(era === 2 ? ['krom', { puruz: .5 }] : ah, 92, 2, 214, 0, -34, -8, { renk: era === 2 ? '#8f9cf0' : ahR });
  const g2 = new THREE.Group(); k.bitir(g2, { alir: true }); grup.add(g2);
  // dişliler: üç tip, örneklenmiş; oranları birbirine uyar
  const tip = [disliGeo(24, 10, 1.6), disliGeo(14, 5.8, 1.6, .5, 4), disliGeo(36, 15, 2, .6, 6)], dm = [mat(era === 2 ? 'krom' : 'pirinc', { renk: era === 2 ? '#cfd8ff' : '#f0b95a', puruz: .34 }), mat(era === 2 ? 'krom' : 'bakir', { renk: era === 2 ? '#ffb0ea' : '#e89468', puruz: .34 }), mat(era === 1 ? 'celik' : era === 2 ? 'krom' : 'pirinc', { renk: era === 2 ? '#aebcff' : era === 1 ? '#dfe6ee' : '#d9a048', puruz: .36 })];
  const yer = [ // tip, x, y, z, eğim (y ekseni), diş sayısı, yön
    [2, -34, 24, -88, .35, 36, 1], [0, -27, -4, -90, .35, 24, -1], [1, -37, 5.5, -84, .35, 14, -1], [2, 35, 26, -84, -.4, 36, -1], [0, 30, .5, -88, -.4, 24, 1], [1, 21, 38, -92, 0, 14, 1], [0, -8, 43, -80, 0, 24, 1], [1, 8, 44, -78, 0, 14, -1],
    [2, -38, 6, -48, P2, 36, 1], [0, -38, 25, -34, P2, 24, -1], [2, 38, 4, -54, P2, 36, -1], [1, 38, 21, -42, P2, 14, 1], [0, 38, 27, -62, P2, 24, 1], [2, 0, -22, -66, 0, 36, 1, P2], [0, -25, -21, -58, 0, 24, -1, P2], [0, 25, -23, -74, 0, 24, -1, P2], [1, 12, -19, -46, 0, 14, 1, P2], [0, -20, -13, -100, 0, 24, 1], [0, 24, -12, -98, 0, 24, -1] ];
  const say = [0, 0, 0]; yer.forEach(y => say[y[0]]++); const im = tip.map((g, i) => { const m = new THREE.InstancedMesh(g, dm[i], say[i]); m.receiveShadow = true; m.frustumCulled = false; m.userData.canli = true; grup.add(m); return m; });
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), bir = new THREE.Vector3(1, 1, 1), ZE = new THREE.Vector3(0, 0, 1), taban = yer.map(y => { e.set(y[7] || 0, y[4], 0); return new THREE.Quaternion().setFromEuler(e); }); let hiz = 1, aci = 0;
  const cevir = dt => { aci += dt * hiz; const s = [0, 0, 0]; yer.forEach((y, i) => { q2.setFromAxisAngle(ZE, aci * 7 / y[5] * y[6] + i); q.copy(taban[i]).multiply(q2); im[y[0]].setMatrixAt(s[y[0]]++, mm.compose(v.set(y[1], y[2], y[3]), q, bir)); }); im.forEach(m => { m.instanceMatrix.needsUpdate = true; }); }; cevir(0);
  // ibreler (camın önünde), sarkaç
  const ibre = (r, w, renk) => { const s = new THREE.Shape(); s.moveTo(-w * .5, -4); s.lineTo(-w * .35, r * .62); s.bezierCurveTo(-w * 1.7, r * .68, -w * 1.5, r * .82, 0, r); s.bezierCurveTo(w * 1.5, r * .82, w * 1.7, r * .68, w * .35, r * .62); s.lineTo(w * .5, -4); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .12, bevelThickness: .15, bevelSegments: 1 }), mat(era === 2 ? 'neon' : 'boya', era === 2 ? { renk, isima: 2.4 } : { renk })); m.position.set(0, 14, kd + 1.4); m.userData.canli = true; grup.add(m); return m; };
  const saat = ibre(17, 1.7, era === 2 ? N[1] : '#3a1f16'), dakika = ibre(25, 1.2, era === 2 ? N[0] : '#3a1f16'); dakika.position.z += .8;
  const sr = new THREE.Group(); { const p = new Yigin(); p.sil(S.metal, .5, .5, 32, 0, -16, 0, { ...M, s: 12 }); p.torna(S.metal, [[0, 0], [5.4, .2], [6, .9], [5.4, 1.6], [0, 1.9]], 0, -33, -.9, { ...M, rot: [P2, 0, 0], s: 40 }); p.torna(S.cerceve, [[0, 1.6], [2.6, 1.9], [2.9, 2.2], [0, 2.7]], 0, -33, -.9, { renk: S.cerceveRenk, rot: [P2, 0, 0], s: 30 }); p.bitir(sr); } sr.position.set(0, 13, -97); grup.add(sr);
  grup.add(isikKonisi(era, kd));
  grup.userData.kaynak = [lv.doku, lv.mat, kt, cam];
  // Bölüm kodu için: ibreleri çevir (saat 0..12), dişli hızını değiştir
  grup.userData.ibreAyarla = (s, d = 0) => { grup.userData.elle = true; saat.rotation.z = -(s + d / 60) * Math.PI / 6; dakika.rotation.z = -d * Math.PI / 30; };
  grup.userData.disliHizi = h => { hiz = h; };
  grup.userData.guncelle = (dt, t) => { cevir(dt); sr.rotation.z = Math.sin(t * 1.6) * .3; if (!grup.userData.elle) { dakika.rotation.z = -t * .12; saat.rotation.z = -t * .01 - 2; } };
  return { grup };
}
// Kadrandan içeri süzülen yumuşak ışık
function isikKonisi(era, z) {
  const g = new THREE.CylinderGeometry(20, 30, 70, 40, 1, true).rotateX(P2).translate(0, 8, z + 35), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uRenk: { value: new THREE.Color(['#ffb866', '#eaf6ff', '#5a7cff'][era]) }, uGuc: { value: [.1, .06, .1][era] }, uEkle: ORTAK.uEkle }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 uRenk; uniform float uGuc, uEkle; void main(){ float r=.6+.4*sin(v.x*62.8)*sin(v.x*25.1+1.); gl_FragColor=vec4(uRenk*uGuc*uEkle*r*pow(1.-v.y,1.6),1.); }' })); m.renderOrder = 20; return m;
}
