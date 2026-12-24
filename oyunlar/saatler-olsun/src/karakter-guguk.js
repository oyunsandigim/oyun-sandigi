// Guguk Efendi: körük gövdeli, burma bıyıklı, tek gözlüklü, fazlasıyla kibirli guguk kuşu. Ve çalar saat yumurtası.
import * as THREE from 'three';
import { Kalip, DOKU as D, kure, elips, kapsul, birles, smin, torna, boru, top, simit, levha, sekil, yerlestir as Y, renkKar, boya, camBoya, geo } from './karakter-kit.js';
import { gozler, kilEkle, papyon, zincir, kadran, ss, R_PIRINC } from './karakter-model.js';
import { yildizGeo } from './karakter.js';

const { sin, cos, PI, min, max, abs, sqrt, exp } = Math, TAU = PI * 2, YAN = [['R', 1], ['L', -1]];
const kis = (v, a, b) => (v < a ? a : v > b ? b : v), ara = (a, b, t) => a + (b - a) * t;
const PIRINC = [0.2, 1, 0, D.metal], EMAYE = [0.2, 0, 0, 0], TUY = [0.66, 0, 0, D.tuy], LAKE = [0.18, 0, 0, 0];

// ---------- iskelet ----------
const YER = { taban: [0, 0, 0], govde: [0, 2.35, 0], bas: [0, 3.55, 0], yaka: [0, 3.42, 0], gagaU: [0, 4.02, -0.62], gagaA: [0, 3.92, -0.58], dil: [0, 3.88, -0.7],
  gozR: [0.37, 4.44, -0.5], gozL: [-0.37, 4.44, -0.5], bebR: [0.37, 4.44, -0.5], bebL: [-0.37, 4.44, -0.5], ustR: [0.37, 4.44, -0.5], ustL: [-0.37, 4.44, -0.5], altR: [0.37, 4.44, -0.5], altL: [-0.37, 4.44, -0.5],
  kasR: [0.4, 4.84, -0.72], kasL: [-0.4, 4.84, -0.72], biyR: [0.1, 3.86, -0.86], biyL: [-0.1, 3.86, -0.86], tac: [0, 4.95, 0], kanR: [1.02, 3.02, 0.02], kanL: [-1.02, 3.02, 0.02], onR: [1.12, 2.3, 0.02], onL: [-1.12, 2.3, 0.02], ucR: [1.14, 1.75, 0.02], ucL: [-1.14, 1.75, 0.02], papyon: [0, 3.12, -1.2] };
const ANNE = { govde: 'taban', bas: 'govde', yaka: 'govde', papyon: 'govde', gagaU: 'bas', gagaA: 'bas', dil: 'gagaA', gozR: 'bas', gozL: 'bas', bebR: 'gozR', bebL: 'gozL', ustR: 'gozR', ustL: 'gozL', altR: 'gozR', altL: 'gozL', kasR: 'bas', kasL: 'bas', biyR: 'bas', biyL: 'bas', tac: 'bas', kanR: 'govde', kanL: 'govde', onR: 'kanR', onL: 'kanL', ucR: 'onR', ucL: 'onL' };
const AD = Object.keys(YER), K = {}; AD.forEach((a, i) => { K[a] = i; });

// ---------- tüy ----------
/** Tek tüy: kökü başlangıçta, +Y boyunca uzanır, yüzü +Z; iki yüzlü ince mercek kesit. */
function tuyGeo(L, W, kiv = 0.25, sivri = 1) {
  const P = [], N = [], I = [], U = [], ny = 4, X = [-1, 0, 1];
  for (const yuz of [1, -1]) for (let j = 0; j <= ny; j++) for (const x of X) { const v = j / ny, w = W * sin(min(1, v * 0.86 + 0.12) * PI) ** (0.6 * sivri), z = kiv * L * v * v; P.push(x * w, v * L, z + (x === 0 ? yuz * W * 0.16 : 0)); const l = Math.hypot(x * 0.55, 1, 2 * kiv * v); N.push(x * 0.55 / l, -2 * kiv * v * yuz / l, yuz / l); U.push(x * 0.5 + 0.5, v); }
  for (const f of [0, 1]) for (let j = 0; j < ny; j++) for (let i = 0; i < 2; i++) { const a = f * 15 + j * 3 + i, b = a + 1, c = a + 3, d = a + 4; f ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  return geo(P, N, U, I);
}
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
/** p: kök, u: uzanma yönü, n: yüz yönü */
function tuyYer(p, u, n) { _y.set(...u).normalize(); _z.set(...n); _z.addScaledVector(_y, -_z.dot(_y)).normalize(); _x.crossVectors(_y, _z); return new THREE.Matrix4().makeBasis(_x, _y, _z).setPosition(...p); }

const gogus = birles(0.35, elips(0, 2.62, 0, 1.12, 0.98, 0.98), elips(0, 3.2, 0, 0.72, 0.6, 0.66));
const kafa = birles(0.3, elips(0, 4.3, 0, 0.84, 0.8, 0.74), elips(0, 3.86, -0.06, 0.74, 0.5, 0.64));
/** SDF yüzeyinde a yönünde (0 = ön) y yüksekliğindeki nokta ve normal */
function yuzey(f, a, y) { const s = sin(a), c = -cos(a); let r = 2.2; for (let i = 0; i < 60; i++) r -= f(s * r, y, c * r) * 0.75; const p = [s * r, y, c * r], e = 0.01, n = [f(p[0] + e, y, p[2]) - f(p[0] - e, y, p[2]), f(p[0], y + e, p[2]) - f(p[0], y - e, p[2]), f(p[0], y, p[2] + e) - f(p[0], y, p[2] - e)], l = Math.hypot(...n); return [p, n.map(v => v / l)]; }

const LACI = 0x12566e, LACI2 = 0x1d8aa0, KREM = 0xf7e8c8, KOYU = 0x0a2f45, TURUNCU = 0xf58a1a;
let _gov = null, _sac = null, _damla = null;
function govdeGeo() {
  if (_gov) return _gov; const b = new Kalip();
  // tabla ve körük
  b.ekle(torna([[0, 0.0], [1.18, 0.0], [1.24, 0.05], [1.24, 0.16], [1.16, 0.22], [1.0, 0.25], [0, 0.25]], 48, 3), { k: K.taban, renk: 0x7a3d1c, oz: [0.5, 0, 0, D.ahsap] });
  for (const [y, r, q] of [[0.2, 1.14, 0.045], [0.06, 1.245, 0.035]]) b.ekle(simit(r, q, 60, 9), { k: K.taban, renk: R_PIRINC, oz: PIRINC, m: Y([0, y, 0], [PI / 2, 0, 0]) });
  const kat = 8, P = []; for (let i = 0; i <= kat * 2; i++) P.push([i % 2 ? 0.98 : 0.76, 0.24 + i / (kat * 2) * 1.75]);
  const L = new THREE.LatheGeometry(P.flatMap(([r, y], i) => i % 2 ? [new THREE.Vector2(r - 0.03, y - 0.012), new THREE.Vector2(r, y), new THREE.Vector2(r - 0.03, y + 0.012)] : [new THREE.Vector2(r, y)]), 30);
  const kor = (x, y) => { const t = kis((y - 0.24) / 1.75, 0, 1); return [K.taban, 1 - t, K.govde, t]; };
  b.ekle(L, { k: kor, renk: (x, y, z) => { const r = Math.hypot(x, z); return renkKar(0x3a0610, 0xc4202e)((r - 0.74) / 0.24); }, oz: [0.62, 0, 0, 0] });
  for (let i = 1; i < kat * 2; i += 2) b.ekle(simit(0.995, 0.022, 34, 6), { k: kor, renk: R_PIRINC, oz: PIRINC, m: Y([0, P[i][1], 0], [PI / 2, 0, 0]) });
  // yaylı boyun: kafa zıpladıkça görünür
  { const n = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 5; n.push([cos(a) * 0.4, 3.0 + i / 60 * 0.95, sin(a) * 0.4]); } b.ekle(boru(n, 0.055, { boy: 170, cev: 8 }), { k: (x, y) => { const t = kis((y - 3.0) / 0.95, 0, 1); return [K.govde, 1 - t, K.bas, t]; }, renk: 0xe8eef2, oz: [0.15, 1, 0, 0] }); }
  // göğüs ve kafa kili
  const on = (x, z, y) => ss(-0.25, 0.2, -z - abs(x) * 0.72);
  kilEkle(b, gogus, [-1.2, 1.55, -1.05, 1.2, 3.85, 1.05], 0.15, { k: K.govde, renk: (x, y, z) => new THREE.Color(LACI).lerp(new THREE.Color(KREM), on(x, z)), oz: [0.55, 0, 0, 0], kuytuGuc: 0 });
  kilEkle(b, kafa, [-0.95, 3.3, -0.85, 0.95, 5.2, 0.85], 0.115, { k: K.bas, renk: (x, y, z) => renkKar(LACI, LACI2)((y - 3.5) / 1.4), oz: [0.5, 0, 0, D.tuy], kuytuGuc: 0 });
  let tohum = 7; const rs = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  // göğüs tüyleri: önde çizgili krem, arkada lacivert
  for (let s = 0; s < 8; s++) { const y = 1.95 + s * 0.2, n = 22 - Math.floor(s * 0.9); for (let i = 0; i < n; i++) {
    const a = (i + (s % 2) * 0.5) / n * TAU + (rs() - 0.5) * 0.08, [p, nr] = yuzey(gogus, a, y), onde = cos(a) > 0.28, uz = 0.46 + rs() * 0.07, u = [nr[0] * 0.34 - 0, -1 + nr[1] * 0.1, nr[2] * 0.34];
    const c1 = new THREE.Color(onde ? KREM : LACI2), c2 = new THREE.Color(onde ? 0x8a5a34 : KOYU), c3 = new THREE.Color(onde ? 0xfff6e0 : 0x2fb0b8), C = new THREE.Color();
    const G = tuyGeo(uz, 0.2, -0.12), v = G.attributes.uv.array.slice();
    b.ekle(G, { k: K.govde, renk: (x, yy, z, q) => { const t = v[q * 2 + 1]; return C.copy(t < 0.6 ? c1 : t < 0.9 ? c2 : c3).multiplyScalar(0.92 + 0.12 * sin(i * 5.1 + s)); }, oz: TUY, m: tuyYer([p[0] + nr[0] * 0.03, p[1] + 0.12, p[2] + nr[2] * 0.03], u, nr) });
  } }
  // kabarık yaka: iki kat beyaz tüy
  for (const [y, r, n, uz, e, c1, c2] of [[3.32, 0.62, 22, 0.62, 0.12, 0xfff8ea, 0xe8c9a0], [3.44, 0.52, 18, 0.5, 0.55, 0xffffff, 0xf4dcc0]]) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, s = sin(a), c = -cos(a), C = renkKar(c1, c2), G = tuyGeo(uz * (0.93 + rs() * 0.14), 0.15, -0.3), v = G.attributes.uv.array.slice(); b.ekle(G, { k: K.yaka, renk: (x, yy, z, q) => C(v[q * 2 + 1] > 0.75 ? 1 : 0), oz: TUY, m: tuyYer([s * r, y, c * r], [s, e, c], [0, 1, 0]) }); }
  // kafa tüyleri: yanaklar ve ense sorgucu
  for (const [, i] of YAN) for (let j = 0; j < 7; j++) { const a = i * (1.05 + j * 0.24), y = 3.95 + (j % 2) * 0.18, [p, n] = yuzey(kafa, a, y); b.ekle(tuyGeo(0.42, 0.14, -0.25), { k: K.bas, renk: j % 2 ? LACI2 : 0x2fb0b8, oz: TUY, m: tuyYer([p[0] - n[0] * 0.04, y, p[2] - n[2] * 0.04], [n[0] * 0.75, -0.7, n[2] * 0.75 + 0.35], n) }); }
  for (let i = -3; i <= 3; i++) { const G = tuyGeo(1.0 - abs(i) * 0.09, 0.13, 0.3), v = G.attributes.uv.array.slice(), C = new THREE.Color(); b.ekle(G, { k: K.tac, renk: (x, y, z, q) => C.set(v[q * 2 + 1] > 0.74 ? 0xffc23c : v[q * 2 + 1] > 0.5 ? 0xd8322a : LACI2), oz: TUY, m: tuyYer([i * 0.09, 4.92, 0.42], [i * 0.2, 1, 0.42], [0, 0.4, 1]) }); }
  // gaga
  const ustG = birles(0.12, kapsul([0, 4.06, -0.55], [0, 4.02, -1.1], 0.31, 0.2), kapsul([0, 4.02, -1.1], [0, 3.86, -1.45], 0.2, 0.1), kapsul([0, 3.86, -1.45], [0, 3.66, -1.55], 0.1, 0.035));
  const ustK = (x, y, z) => -smin(-ustG(x, y, z), y - (3.93 + max(0, -z - 1.05) * -0.55), 0.05);
  kilEkle(b, ustK, [-0.35, 3.6, -1.65, 0.35, 4.42, -0.3], 0.062, { k: K.gagaU, renk: (x, y, z) => renkKar(TURUNCU, 0xffc23c)((-z - 0.8) / 0.7), oz: LAKE, kuytu: 0.12, kuytuGuc: 0.3, koyu: 0x7a2a00 });
  const altG = (x, y, z) => { const g = birles(0.1, kapsul([0, 3.94, -0.5], [0, 3.9, -1.0], 0.27, 0.17), kapsul([0, 3.9, -1.0], [0, 3.86, -1.3], 0.17, 0.05))(x, y, z); return -smin(-g, -(y - 3.9), 0.05); };
  kilEkle(b, altG, [-0.32, 3.6, -1.42, 0.32, 3.98, -0.3], 0.062, { k: K.gagaA, renk: 0xe06a10, oz: LAKE, kuytuGuc: 0 });
  b.ekle(top(1, 18, 10), { k: K.gagaA, renk: 0x5a0d18, oz: [0.5, 0, 0, 0], m: Y([0, 3.895, -0.72], [0, 0, 0], [0.2, 0.02, 0.36]) });
  b.ekle(top(1, 18, 10), { k: K.dil, renk: 0xf06a7c, oz: [0.25, 0, 0, 0], m: Y([0, 3.915, -0.84], [-0.05, 0, 0], [0.12, 0.045, 0.3]) });
  for (const i of [1, -1]) b.ekle(top(0.035, 10, 7), { k: K.gagaU, renk: 0x4a1a00, oz: EMAYE, m: Y([i * 0.13, 4.2, -0.98], [0, 0, 0], [0.7, 0.8, 1.6]) });
  // gözler, kaşlar
  const ol = { goz: [0.37, 4.44, -0.5], gozR: 0.34 }; gozler(b, ol, { iris: 0xf0b021, kapak: 0x7a3fa0, altKapak: 0x1a6f86, kenarRenk: 0x1a0a22, irisAci: 0.5, kenar: 0.06 }, K);
  for (const [t, i] of YAN) for (const [dy, dz, q0] of [[0, 0, 1], [0.07, 0.05, 0.75]]) b.ekle(boru([[-0.3, -0.05 + dy, 0.0 + dz], [-0.1, 0.03 + dy, -0.09 + dz], [0.16, 0.06 + dy, -0.05 + dz], [0.42, 0.02 + dy, 0.12 + dz], [0.56, 0.14 + dy, 0.2 + dz]], q => 0.105 * q0 * (sin(min(1, q * 0.95 + 0.14) * PI) ** 0.8 * 0.9 + 0.1), { boy: 22, cev: 11, yas: 0.75 }), { k: K['kas' + t], renk: 0xf3efe6, oz: [0.7, 0, 0, D.kil], m: Y([0.4 * i, 4.84, -0.72], [0, 0, 0], [i, 1, 1]) });
  // tek gözlük (halka, zincir); camı ayrı
  b.ekle(simit(0.4, 0.045, 44, 10), { k: K.gozR, renk: R_PIRINC, oz: PIRINC, m: Y([0.37, 4.44, -0.76], [0, 0, 0]) }); b.ekle(simit(0.05, 0.018, 14, 6), { k: K.gozR, renk: R_PIRINC, oz: PIRINC, m: Y([0.72, 4.2, -0.76]) });
  zincir(b, K.bas, [[0.72, 4.15, -0.76], [0.92, 3.85, -0.72], [0.9, 3.55, -0.74], [0.68, 3.42, -0.86]], 0.034);
  // burma bıyık
  for (const [t, i] of YAN) for (const [dy, dz, kal, uz] of [[0, 0, 1, 1], [-0.12, 0.08, 0.72, 0.8]])
    b.ekle(boru([[-0.08, 3.84 + dy, -0.86 + dz], [0.22 * uz, 3.86 + dy, -0.98 + dz], [0.58 * uz, 3.7 + dy, -0.98 + dz], [0.98 * uz, 3.66 + dy * 0.5, -0.9 + dz], [1.32 * uz, 3.86 + dy * 0.3, -0.84 + dz], [1.36 * uz, 4.16 + dy, -0.84 + dz], [1.16 * uz, 4.3 + dy, -0.86 + dz], [1.0 * uz, 4.18 + dy, -0.88 + dz], [1.05 * uz, 4.05 + dy, -0.9 + dz]], q => 0.175 * kal * (sin(min(1, q * 1.02 + 0.2) * PI) ** 0.7 * 0.8 + 0.22) * (1 - q * 0.42), { boy: 48, cev: 14, yas: 0.85 }), { k: K['biy' + t], renk: 0x5a2a14, oz: [0.42, 0, 0, D.kil], m: Y([0, 0, 0], [0, 0, 0], [i, 1, 1]) });
  // papyon + saatli düğüm
  papyon(b, K.papyon, [0, 3.12, -1.3], 5.4, 0xc4182e); b.ekle(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 26), { k: K.papyon, renk: R_PIRINC, oz: PIRINC, m: Y([0, 3.12, -1.42], [PI / 2, 0, 0]) }); kadran(b, K.papyon, [0, 3.12, -1.47], 0.145);
  // taç: pirinç çember, akrep-yelkovan sivrileri, küçük dişli
  b.ekle(torna([[0.4, 4.93], [0.47, 4.93], [0.475, 4.99], [0.455, 5.02], [0.455, 5.12], [0.475, 5.15], [0.46, 5.2], [0.4, 5.2]], 40, 3), { k: K.tac, renk: R_PIRINC, oz: PIRINC });
  kilEkle(b, elips(0, 5.12, 0, 0.42, 0.24, 0.42), [-0.45, 4.95, -0.45, 0.45, 5.4, 0.45], 0.085, { k: K.tac, renk: 0x8d1230, oz: [0.9, 0, 0, D.kumas], kuytuGuc: 0 });
  const ibre = u => levha(sekil([[-0.035, 0], [-0.028, u * 0.5], [-0.085, u * 0.62], [-0.05, u * 0.8, 0, u], [0.05, u * 0.8, 0.085, u * 0.62], [0.028, u * 0.5], [0.035, 0]]), 0.05, 0.014, 6, 1);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, u = i === 0 ? 0.62 : i % 2 ? 0.26 : 0.4; b.ekle(ibre(u), { k: K.tac, renk: R_PIRINC, oz: PIRINC, m: Y([sin(a) * 0.445, 5.16, -cos(a) * 0.445], [0.12 * cos(a), -a, 0.12 * sin(a)]) }); b.ekle(top(0.042, 12, 8), { k: K.tac, renk: i % 2 ? 0x2fd6c0 : 0xe8203a, oz: [0.06, 0.1, 0.03, 0], m: Y([sin(a) * 0.475, 5.07, -cos(a) * 0.475]) }); }
  // kanatlar: üst kol kısa tüylerle, uçta parmak gibi beş uzun tüy
  for (const [t, i] of YAN) {
    const [kx, ky, kz] = YER['kan' + t], uy = YER['uc' + t];
    const kol = kapsul([kx, ky, kz], [uy[0], uy[1] + 0.1, kz], 0.27, 0.16); kilEkle(b, (x, y, z) => smin(kol(x, y, z), kure(kx, ky - 0.02, kz, 0.33)(x, y, z), 0.12), [kx - 0.4, 1.5, -0.4, kx + 0.4, 3.45, 0.42], 0.1, { k: (x, y) => { const q = ss(2.45, 2.15, y); return [K['kan' + t], 1 - q, K['on' + t], q]; }, renk: LACI, oz: TUY, kuytuGuc: 0 });
    for (let s = 0; s < 6; s++) for (let j = 0; j < 5; j++) { const y = 3.1 - s * 0.21, a = (j - 2) * 0.5 + (s % 2) * 0.25, nx = cos(a) * i, nz = sin(a), r = 0.27 - s * 0.012; b.ekle(tuyGeo(0.42, 0.135, -0.12), { k: s < 4 ? K['kan' + t] : K['on' + t], renk: s % 2 ? LACI2 : 0x17708a, oz: TUY, m: tuyYer([kx + nx * r + (uy[0] - kx) * s * 0.16, y, kz + nz * r], [nx * 0.3, -1, nz * 0.3], [nx, 0, nz]) }); }
    for (let j = 0; j < 5; j++) { const a = (j - 2) * 0.23, G = tuyGeo(j === 0 ? 0.55 : 0.86 - abs(j - 2) * 0.08, 0.125, -0.1), v = G.attributes.uv.array.slice(), C = new THREE.Color(); b.ekle(G, { k: K['uc' + t], renk: (x, y, z, q) => C.set(v[q * 2 + 1] > 0.72 ? KREM : v[q * 2 + 1] > 0.45 ? 0x2fb0b8 : LACI2), oz: TUY, m: tuyYer([uy[0], uy[1] + 0.14, uy[2] + sin(a) * 0.14], [i * 0.05, -cos(a * 1.4), sin(a * 1.4)], [i, 0, 0]) }); }
    b.ekle(simit(0.155, 0.045, 24, 8), { k: K['uc' + t], renk: R_PIRINC, oz: PIRINC, m: Y([uy[0], uy[1] + 0.16, uy[2]], [PI / 2, 0, 0]) });
  }
  // kuyruk yelpazesi
  for (let i = -3; i <= 3; i++) { const G = tuyGeo(1.35 - abs(i) * 0.08, 0.2, 0.22), v = G.attributes.uv.array.slice(), C = new THREE.Color(); b.ekle(G, { k: K.govde, renk: (x, y, z, q) => C.set(v[q * 2 + 1] > 0.8 ? KREM : v[q * 2 + 1] > 0.62 ? KOYU : LACI2), oz: TUY, m: tuyYer([i * 0.13, 2.25, 0.82], [i * 0.24, 0.5, 1], [0, 1, -0.4]) }); }
  // ceket düğmeleri ve madalya
  zincir(b, K.govde, [[-0.62, 2.72, -0.93], [-0.35, 2.42, -1.12], [0.05, 2.36, -1.17], [0.42, 2.5, -1.1]], 0.045);
  b.ekle(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 28), { k: K.govde, renk: R_PIRINC, oz: PIRINC, m: Y([0.45, 2.4, -1.12], [PI / 2, 0, 0.0]) }); kadran(b, K.govde, [0.45, 2.4, -1.165], 0.165);
  _gov = b.bitir(); return _gov;
}
/** Tıraş sonu modası: parlak pompadur, usturayla şimşek, minnacık bıyık yerine pembe fiyonk. */
function sacGeo() {
  if (_sac) return _sac; const b = new Kalip(), k = 0, PEM = 0xff4fa0;
  const q = birles(0.2, elips(0, 5.02, 0.05, 0.62, 0.3, 0.6), kapsul([0, 5.1, 0.2], [0, 5.42, -0.38], 0.34, 0.4), kapsul([0, 5.42, -0.38], [0, 5.66, -0.72], 0.4, 0.3), kapsul([0, 5.66, -0.72], [0.0, 5.86, -0.5], 0.27, 0.15));
  const yiv = (x, y, z) => q(x, y, z) + 0.022 * sin(x * 24 + sin(y * 3)) ; kilEkle(b, yiv, [-0.8, 4.7, -1.1, 0.8, 6.1, 0.8], 0.085, { k, renk: (x, y, z) => renkKar(0x2a0a3a, PEM)(0.25 + (y - 4.9) * 0.95), oz: [0.16, 0, 0, 0], kuytu: 0.12, kuytuGuc: 0.4, koyu: 0x14041e });
  for (const i of [1, -1]) { // favori ve şimşek
    b.ekle(boru([[i * 0.72, 4.85, -0.18], [i * 0.82, 4.5, -0.2], [i * 0.8, 4.12, -0.3], [i * 0.66, 3.9, -0.46]], q2 => 0.12 * (1 - q2 * 0.55), { boy: 16, cev: 10, yas: 0.5 }), { k, renk: 0x3a1050, oz: [0.4, 0, 0, D.kil] });
    b.ekle(levha(sekil([[-0.05, 0.2], [0.09, 0.2], [0.02, 0.04], [0.12, 0.04], [-0.07, -0.24], [-0.01, -0.03], [-0.11, -0.03]]), 0.05, 0.012, 4, 1), { k, renk: 0xffe14a, oz: [0.3, 0, 0.12, 0], m: Y([i * 0.86, 4.62, 0.12], [0, i * PI / 2 + i * 0.1, 0], 1.25) });
  }
  papyon(b, k, [0.52, 5.32, -0.5], 3.4, 0x2fd6ff); return (_sac = b.bitir());
}
function damlaGeo() { if (_damla) return _damla; const b = new Kalip(); kilEkle(b, birles(0.16, kure(0, 0, 0, 0.32), kure(0.2, 0.08, 0.05, 0.2), kure(-0.17, -0.1, -0.08, 0.22), kure(0.02, 0.2, -0.14, 0.18), kure(-0.05, -0.2, 0.1, 0.17)), [-0.45, -0.45, -0.45, 0.45, 0.45, 0.45], 0.1, { k: 0, renk: 0xfcfcff, oz: [0.5, 0, 0, D.kopuk], kuytu: 0.14, kuytuGuc: 0.5, koyu: 0x9fb4e0 }); return (_damla = b.bitir()); }

// ---------- canlandırma ----------
const yayla = (s, i, h, w, z, dt) => { s[i + 1] += (w * w * (h - s[i]) - 2 * z * w * s[i + 1]) * dt; s[i] += s[i + 1] * dt; };
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
// kanal sırası: 0 yay 1 krx 2 krz 3 brx 4 bry 5 brz 6 gaga 7 kap 8 aci 9 kasY 10 kasA 11 yaka 12 bx 13 by 14 bas zıplama 15.. kanat R(z,x,dirsek,uc) 19.. L 23 biyik 24 ezme 25 alt kapak 26 dil 27 taç
const NK = 28, W = [9, 9, 9, 13, 11, 13, 40, 24, 18, 18, 18, 12, 22, 22, 13, 15, 15, 17, 19, 15, 15, 17, 19, 14, 17, 20, 14, 11], Z = [0.32, 0.5, 0.45, 0.42, 0.55, 0.4, 0.7, 0.8, 0.8, 0.4, 0.45, 0.3, 0.7, 0.7, 0.22, 0.5, 0.5, 0.45, 0.4, 0.5, 0.5, 0.45, 0.4, 0.3, 0.3, 0.8, 0.4, 0.25];
export function gugukYap() {
  const kok = new THREE.Group(); kok.name = 'guguk'; const kem = [], B = {}, inv = [];
  for (const a of AD) { const b = new THREE.Bone(), p = YER[a], q = ANNE[a] ? YER[ANNE[a]] : [0, 0, 0]; b.name = a; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.userData.ilk = b.position.clone(); if (ANNE[a]) B[ANNE[a]].add(b); B[a] = b; kem.push(b); inv.push(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])); }
  for (const a of ['ustR', 'ustL', 'altR', 'altL']) B[a].rotation.order = 'ZXY';
  kok.add(B.taban); const isk = new THREE.Skeleton(kem, inv), kure0 = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 5), sus = () => {};
  const govde = new THREE.SkinnedMesh(govdeGeo(), boya()); govde.bind(isk, new THREE.Matrix4()); govde.boundingSphere = kure0; govde.castShadow = govde.receiveShadow = true; govde.raycast = sus; kok.add(govde);
  // tek gözlük camı
  const cg = new THREE.CircleGeometry(0.4, 32); cg.rotateY(PI); cg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(cg.attributes.position.count * 3).fill(0.85), 3)); const cam = new THREE.Mesh(cg, camBoya()); cam.position.set(0, 0, -0.27); cam.renderOrder = 5; cam.raycast = sus; Object.defineProperty(cam, 'castShadow', { get: () => false, set() {} }); B.gozR.add(cam);
  const sac = new THREE.Mesh(sacGeo(), boya()); sac.position.set(0, -YER.bas[1], 0); const sacG = new THREE.Group(); sacG.add(sac); sacG.visible = false; sac.castShadow = true; B.bas.add(sacG);
  // köpük sakal: her topak kendi ölçeğiyle
  const NS = 34, sakal = new THREE.InstancedMesh(damlaGeo(), boya(), NS), SP = []; sakal.frustumCulled = false; sakal.raycast = sus; sakal.castShadow = true; sakal.visible = false; B.bas.add(sakal);
  for (let i = 0; i < NS; i++) { const sat = Math.floor(i / 9), n = [9, 9, 9, 7][sat], a = ((i % 9) - (n - 1) / 2) / (n / 2) * [1.45, 1.35, 1.05, 0.6][sat], y = [3.95, 3.66, 3.36, 3.06][sat], r = [0.78, 0.82, 0.82, 0.8][sat]; SP.push({ x: sin(a) * r, y: y - YER.bas[1] - abs(a) * -0.08, z: -cos(a) * r - 0.05, o: 1.0 + 0.25 * sin(i * 3.7), a: i * 1.7, sira: (sin(a) + 1) / 2 * 0.75 + sat * 0.08 }); }
  const yil = new THREE.Mesh(yildizGeo(), boya()); yil.visible = false; yil.raycast = sus; kok.add(yil);
  const elYer = new THREE.Group(); elYer.position.set(0, -0.55, -0.25); B.ucR.add(elYer); const agizYer = new THREE.Group(); agizYer.position.set(0, 0, -0.9); B.gagaU.add(agizYer);
  const T = new Float32Array(NK), S = new Float32Array(NK * 2); let t = 0, firT = -1, tr = 0, sonTr = -1, sersem = 0, kirp = 2, kT = -1, sacO = 0, sacV = 0, atis = 0;
  T[24] = 1; S[48] = 1;
  const kr = {
    kok, atis: 0,
    guncelle(dt, d) {
      dt = min(dt, 0.066); if (dt <= 0) return; t += dt; const ruh = d.ruh || 'sinirli', ag = kis(d.konusma || 0, 0, 1), yay = kis(d.yay ?? 1, 0, 1), n1 = sin(t * 1.9); tr = kis(d.tiras || 0, 0, 1);
      // --- temel duruş ---
      T.fill(0); T[0] = yay; T[24] = 1 + n1 * 0.012; T[11] = 1; T[4] = sin(t * 0.7) * 0.12; T[5] = sin(t * 0.9) * 0.04; T[3] = 0.06 + n1 * 0.02;
      for (const o of [15, 19]) { T[o] = 0.16 + 0.03 * sin(t * 1.9 + o); T[o + 1] = 0.05; T[o + 2] = 0.35; T[o + 3] = 0.2; }
      if (d.bakis) { _v.copy(d.bakis); kok.updateWorldMatrix(true, false); kok.worldToLocal(_v); const yw = kis(Math.atan2(_v.x, -_v.z), -1.1, 1.1), y0 = 2.9 + yay * 1.4, pt = kis(Math.atan2(_v.y - y0, Math.hypot(_v.x, _v.z) + 0.001), -0.75, 0.5); T[4] = -yw * 0.62; T[3] += pt * 0.42; T[12] = yw * 0.3; T[13] = pt * 0.4; }
      if (ruh === 'sinirli') {
        T[7] = 0.36; T[8] = 0.42; T[10] = 0.42; T[9] = -0.55 + 0.1 * sin(t * 9); T[11] = 1.18 + 0.05 * sin(t * 15); T[1] = -0.12; T[23] = 0.1 * sin(t * 13); T[25] = 0.35; T[5] += 0.02 * sin(t * 31);
        T[15] = 0.62 + 0.05 * sin(t * 3); T[17] = 1.5; T[16] = -0.25; T[19] = 0.62 + 0.05 * sin(t * 3 + 1); T[21] = 1.5; T[20] = -0.25;   // kanatlar belde
        const p = t % 4.4; if (p < 1.3 && yay > 0.5) { T[19] = 1.7 + 0.16 * sin(t * 17); T[20] = -0.9; T[21] = 0.35; T[22] = -0.2; T[1] -= 0.08; } // parmak sallar
      } else if (ruh === 'guler') {
        const q = sin(t * 19); T[6] = 0.5 + 0.22 * q; T[7] = 0.95; T[25] = 0.9; T[9] = 0.6; T[10] = -0.2; T[3] = 0.38 + 0.07 * q; T[1] = 0.12 + 0.03 * q; T[24] = 1 + 0.035 * q; T[14] = 0.12 * abs(q); T[11] = 1.1 + 0.07 * q; T[23] = 0.2 + 0.14 * q; T[4] *= 0.3; T[26] = 0.3;
        T[15] = 0.5; T[16] = -1.05; T[17] = 1.75; T[19] = 0.9 + 0.35 * abs(sin(t * 6)); T[20] = -0.5; T[21] = 1.2; T[27] = 0.12 * q;
      } else if (ruh === 'sersem') {
        const a = t * 3.1; T[4] = 0.5 * sin(a); T[5] = 0.34 * cos(a); T[3] = 0.1 + 0.18 * cos(a); T[14] = 0.62 + 0.18 * sin(t * 4.3); T[2] = 0.12 * sin(a * 0.5); T[7] = 0.32; T[8] = -0.35; T[25] = 0.25; T[9] = 0.2; T[10] = -0.4; T[6] = 0.34 + 0.1 * sin(t * 2.7); T[26] = 1; T[12] = 0.55 * cos(t * 8); T[13] = 0.55 * sin(t * 8); T[11] = 0.86; T[27] = 0.3 * sin(t * 5); T[23] = -0.32;
        for (const o of [15, 19]) { T[o] = 0.28 + 0.2 * sin(t * 2.2 + o); T[o + 1] = 0.12 * sin(t * 2.9 + o); T[o + 2] = 0.1; T[o + 3] = 0; }
      } else {
        const q = sin(t * 5); T[7] = 0.42; T[25] = 0.75; T[9] = 0.55; T[10] = -0.28; T[2] = 0.09 * q; T[5] = -0.13 * q; T[24] = 1 + 0.03 * sin(t * 10); T[14] = 0.06 * abs(q); T[6] = 0.2; T[23] = 0.3 + 0.08 * q; T[11] = 1.06; T[1] = 0.05; T[3] += 0.12;
        T[15] = 0.45; T[16] = -1.0; T[17] = 1.9; T[19] = 1.35 + 0.18 * q; T[20] = -0.35; T[21] = 0.85; T[22] = 0.3 * q;
      }
      if (ag > 0.01) { T[6] = max(T[6], 0) * 0.4 + ag * 0.72; T[9] += 0.35 * ag; T[3] += 0.05 * ag * sin(t * 9); T[14] += 0.07 * ag; T[15] += 0.12 * ag * sin(t * 5); T[23] += 0.1 * ag; }
      // --- tıraş: poz ver, ürk, havalı bak ---
      if (tr > 0.001) { const bit = ss(0.9, 0.98, tr); for (const o of [15, 19]) { T[o] = ara(0.12, T[o], bit); T[o + 1] = ara(0, T[o + 1], bit); T[o + 2] = ara(0.3, T[o + 2], bit); } T[3] = ara(0.22, T[3], bit); T[4] = ara(0.22 * sin(tr * 16), T[4], bit); T[5] = ara(0.12 * sin(tr * 11), T[5], bit); T[6] = ara(0.06 + ag * 0.6, T[6], bit); if (bit < 1) { T[14] *= 0.2; T[10] = -0.3; T[9] = 0.5; T[8] = -0.15; T[12] *= 0.4; T[13] = -0.3; T[7] = 0.25; } }
      // --- yumurta fırlatma ---
      if (d.firlat && firT < 0) { firT = 0; atis++; kr.atis = atis; } if (firT >= 0) { firT += dt; const g = firT < 0.26 ? ss(0, 0.2, firT) : 1 - ss(0.26, 0.4, firT), at = ss(0.26, 0.36, firT) * (1 - ss(0.5, 0.75, firT)); T[15] = ara(T[15], 2.5, max(g, at)); T[16] = ara(T[16], 0.9, g); T[16] = ara(T[16], -1.9, at); T[17] = ara(T[17], 1.1 * g, max(g, at)); T[1] += 0.22 * g - 0.34 * at; T[2] += 0.12 * g - 0.1 * at; T[24] += -0.08 * g + 0.1 * at; T[6] = max(T[6], 0.8 * at); T[9] = ara(T[9], -0.6, g); if (firT > 0.8 && !d.firlat) firT = -1; }
      // --- yaylar ---
      const n = Math.ceil(dt * 100), h = dt / n; for (let a = 0; a < n; a++) { for (let i = 0; i < NK; i++) yayla(S, i * 2, T[i], W[i], Z[i], h); }
      const P = i => S[i * 2], y = kis(P(0), -0.08, 1.15);
      // --- iskelet ---
      const ez = kis(P(24) * (1 + (P(0) - T[0]) * 0.12), 0.8, 1.25); B.govde.position.set(0, YER.govde[1] - 1.5 * (1 - y), -0.0); B.govde.scale.set(1 / sqrt(ez), ez, 1 / sqrt(ez)); B.govde.rotation.set(P(1), 0, P(2));
      B.bas.position.y = B.bas.userData.ilk.y + max(-0.12, P(14)) + S[1] * -0.012; B.bas.rotation.set(P(3), P(4), P(5)); const yk = max(0.5, P(11)); B.yaka.scale.set(yk, 1, yk); B.yaka.position.y = B.yaka.userData.ilk.y + max(0, P(14)) * 0.25; B.yaka.rotation.set(P(3) * 0.25, P(4) * 0.3, P(5) * 0.3);
      const ga = max(-0.02, P(6)); B.gagaU.rotation.x = ga * 0.42; B.gagaA.rotation.x = -ga * 0.62; B.dil.rotation.x = ga * 0.25 - P(26) * 0.12 * (1 + 0.3 * sin(t * 6)); B.dil.position.z = B.dil.userData.ilk.z - P(26) * 0.26; B.papyon.rotation.z = P(5) * 0.4 + 0.02 * sin(t * 3); B.tac.rotation.set(P(27) * 0.4 + S[7] * -0.02, 0, P(27) + S[11] * 0.03); B.tac.position.y = B.tac.userData.ilk.y + max(0, S[29] * 0.03);
      kirp -= dt; if (kirp < 0) { kirp = 1.8 + Math.random() * 3; kT = 0; } let kp = 0; if (kT >= 0) { kT += dt; kp = kT < 0.16 ? sin(kT / 0.16 * PI) : 0; if (kT > 0.16) kT = -1; } const kap = kis(max(P(7), kp), -0.1, 1.05), alt = kis(max(P(25), kp * 0.8), 0, 1);
      for (let s = 1; s >= -1; s -= 2) {
        const r = s > 0, go = r ? B.gozR : B.gozL, be = r ? B.bebR : B.bebL, u = r ? B.ustR : B.ustL, al = r ? B.altR : B.altL, ks = r ? B.kasR : B.kasL, f = ruh === 'sersem' && !r ? -1 : 1; go.scale.set(1, 1.1, 0.75); be.rotation.set(kis(P(13) * f, -0.55, 0.55), kis(-P(12) * f + s * 0.06, -0.6, 0.6), 0); u.rotation.set(ara(1.05, -0.08, kap), 0, s * P(8)); al.rotation.set(-ara(1.1, 0, alt), 0, s * 0.1); ks.position.y = ks.userData.ilk.y + 0.13 * P(9); ks.rotation.set(0, 0, s * P(10));
        const by = r ? B.biyR : B.biyL, bit = 1 - 0.72 * ss(0.86, 0.95, tr); by.rotation.set(0, 0, s * (P(23) + 0.12 * ga + S[7] * 0.02)); by.scale.setScalar(bit); by.position.y = by.userData.ilk.y + ga * 0.05;
        const o = r ? 15 : 19, ka = r ? B.kanR : B.kanL, on = r ? B.onR : B.onL, uc = r ? B.ucR : B.ucL; ka.rotation.set(-P(o + 1), 0, s * P(o)); on.rotation.set(P(o + 2) * 0.9, 0, -s * P(o + 2) * 0.35); uc.rotation.set(P(o + 3), 0, s * (0.1 + S[(o + 0) * 2 + 1] * -0.02));
      }
      // --- köpük sakal ve saç ---
      if (abs(tr - sonTr) > 0.0005) { sonTr = tr; const gel = tr > 0 ? 1 : 0; sakal.visible = tr > 0 && tr < 0.93; if (sakal.visible) { for (let i = 0; i < NS; i++) { const p = SP[i], bu = gel * ss(p.sira * 0.05, p.sira * 0.05 + 0.05, tr), ks = 1 - ss(0.14 + p.sira * 0.72, 0.18 + p.sira * 0.72, tr), o = max(0.001, p.o * bu * ks); _m.compose(_v.set(p.x, p.y - (1 - ks) * 0.3, p.z), _q.setFromEuler(_e.set(p.a, p.a * 2, 0)), _s.set(o, o, o)); sakal.setMatrixAt(i, _m); } sakal.instanceMatrix.needsUpdate = true; } }
      { const h2 = tr > 0.94 ? 1 : 0, dd = min(dt, 0.033); sacV += (190 * (h2 - sacO) - 11 * sacV) * dd; sacO += sacV * dd; sacG.visible = sacO > 0.02; if (sacG.visible) { sacG.scale.set(1 + (1 - sacO) * 0.3, max(0.02, sacO), 1 + (1 - sacO) * 0.3); sacG.rotation.set(S[7] * -0.03, 0, S[11] * 0.03); } const tk = 1 - ss(0.88, 0.95, tr); B.tac.scale.setScalar(max(0.001, tk)); }
      // --- yıldızlar ---
      sersem = ara(sersem, ruh === 'sersem' ? 1 : 0, 1 - exp(-8 * dt)); yil.visible = sersem > 0.02; if (yil.visible) { yil.position.set(-B.govde.rotation.z * 2, B.govde.position.y + 3.15 + P(14), 0); yil.rotation.set(0.12 * sin(t * 2), t * 3.4, 0.1 * cos(t * 2)); yil.scale.setScalar(4.6 * sersem); }
    },
    birak() { isk.dispose(); sakal.dispose(); cg.dispose(); kok.removeFromParent(); }, yok() { kr.birak(); },
  };
  kok.userData.el = elYer; kok.userData.agiz = agizYer; kok.userData.boy = 6; kr.guncelle(0.016, { ruh: 'sinirli', yay: 1 }); return kr;
}

// ---------- çalar saat yumurtası ----------
let _yum = null;
function yumGeo() {
  if (_yum) return _yum; const b = new Kalip(), k = 0, KR = 0xd8262c;
  b.ekle(torna([[0, 0.1], [0.2, 0.12], [0.36, 0.22], [0.44, 0.4], [0.43, 0.58], [0.35, 0.78], [0.22, 0.93], [0.1, 0.99], [0, 1.0]], 36, 3), { k, renk: (x, y, z) => new THREE.Color(y > 0.2 && y < 0.86 ? 0xfdf0d8 : KR), oz: [0.22, 0, 0, 0] });
  for (const [y, r] of [[0.2, 0.335], [0.86, 0.29]]) b.ekle(simit(r, 0.022, 34, 7), { k, renk: R_PIRINC, oz: PIRINC, m: Y([0, y, 0], [PI / 2, 0, 0]) });
  for (const c of [1, -1]) { // kadran iki yüzde
    const r = c > 0 ? 0 : PI, m = new THREE.Matrix4().makeRotationY(r);
    b.ekle(simit(0.27, 0.04, 34, 9), { k, renk: KR, oz: EMAYE, m: m.clone().multiply(Y([0, 0.52, -0.42], [0.06, 0, 0])) }); b.ekle(new THREE.CylinderGeometry(0.27, 0.29, 0.1, 30), { k, renk: R_PIRINC, oz: PIRINC, m: m.clone().multiply(Y([0, 0.52, -0.39], [PI / 2 + 0.06, 0, 0])) });
    const g = new THREE.CircleGeometry(1, 32), U = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i), P.getY(i)); b.ekle(g, { k, renk: 0xfff6dc, oz: [0.25, 0, 0.05, D.kadran], m: m.clone().multiply(Y([0, 0.52, -0.445], [0.06, PI, 0], 0.255)) });
    for (const [a, u, w] of [[0.55, 0.13, 0.028], [-0.55, 0.19, 0.02]]) b.ekle(new THREE.BoxGeometry(w, u, 0.012), { k, renk: 0x17100e, oz: EMAYE, m: m.clone().multiply(Y([-sin(a) * u * 0.45, 0.52 + cos(a) * u * 0.45, -0.458], [0.06, 0, a])) });
  }
  for (const i of [1, -1]) { // ziller, ayaklar
    b.ekle(torna([[0, 0.14], [0.05, 0.137], [0.12, 0.1], [0.155, 0.03], [0.165, 0], [0.15, 0.0], [0.1, 0.06], [0, 0.08]], 24, 3), { k, renk: R_PIRINC, oz: [0.14, 1, 0, 0], m: Y([i * 0.21, 0.94, 0], [0, 0, -i * 0.55]) }); b.ekle(top(0.028, 10, 7), { k, renk: KR, oz: EMAYE, m: Y([i * 0.288, 1.066, 0]) });
    b.ekle(boru([[i * 0.2, 0.2, 0], [i * 0.27, 0.08, 0], [i * 0.29, 0.03, 0]], 0.03, { boy: 6, cev: 8 }), { k, renk: R_PIRINC, oz: PIRINC }); b.ekle(top(0.05, 12, 8), { k, renk: KR, oz: EMAYE, m: Y([i * 0.29, 0.045, 0]) });
  }
  b.ekle(boru([[0, 0.98, 0], [0, 1.08, 0]], 0.018, { boy: 3, cev: 7 }), { k, renk: R_PIRINC, oz: PIRINC }); b.ekle(top(0.05, 12, 8), { k, renk: 0x26201f, oz: EMAYE, m: Y([0, 1.1, 0], [0, 0, 0], [1.5, 0.8, 0.9]) });
  b.ekle(boru([[-0.24, 1.09, 0], [-0.12, 1.2, 0], [0.12, 1.2, 0], [0.24, 1.09, 0]], 0.02, { boy: 14, cev: 7 }), { k, renk: R_PIRINC, oz: PIRINC });
  return (_yum = b.bitir());
}
/** Boy ~1.2. guncelle(dt, { hiz: 0..1 telaş }) tik tak sallanır, patlamaya yakın şişer. */
export function yumurtaYap() {
  const kok = new THREE.Group(), ic = new THREE.Group(), m = new THREE.Mesh(yumGeo(), boya()); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; ic.add(m); kok.add(ic); kok.name = 'yumurta'; let t = Math.random() * 9;
  return { kok, guncelle(dt, d) { const a = kis(d?.hiz ?? 0.4, 0, 1); t += dt * (1 + a * 2.6); const q = sin(t * 9), v = Math.sign(q) * abs(q) ** 0.4; ic.rotation.z = v * (0.1 + 0.1 * a); ic.position.y = abs(cos(t * 9)) * 0.05 * (1 + a); const e = 1 + 0.05 * sin(t * 18) + 0.12 * a * a * (0.5 + 0.5 * sin(t * 30)); ic.scale.set(e, 2 - e, e); }, birak() { kok.removeFromParent(); }, yok() { kok.removeFromParent(); } };
}
export function gugukBosalt() { for (const g of [_gov, _sac, _damla, _yum]) g?.dispose(); _gov = _sac = _damla = _yum = null; }
