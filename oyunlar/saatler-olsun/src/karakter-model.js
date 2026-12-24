// Dört kahramanın gövdeleri ve üç zamana ait kılıkları. Hepsi kodla, yüzleri -Z'ye bakar.
import * as THREE from 'three';
import { Kalip, DOKU as D, kure, elips, kapsul, kutu, halka, birles, oy, kes, smin, kil, yuzeyBul, torna, boru, top, simit, levha, sekil, taban, yaprak, yerlestir as Y, renkKar } from './karakter-kit.js';

export const K = {}; // kemik adı -> no
export const KEMIK = ['ezme', 'kalca', 'govde', 'bas', 'gozR', 'gozL', 'bebR', 'bebL', 'ustR', 'ustL', 'altR', 'altL', 'kasR', 'kasL', 'agU', 'agA', 'agR', 'agL', 'burun', 'biyR', 'biyL',
  'kolR', 'kolL', 'onR', 'onL', 'elR', 'elL', 'parR', 'parL', 'bacR', 'bacL', 'balR', 'balL', 'ayR', 'ayL', 'sapka', 'sapUc', 'z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'on', 'ek'];
KEMIK.forEach((a, i) => { K[a] = i; });
export const ANNE = { kalca: 'ezme', govde: 'kalca', bas: 'govde', gozR: 'bas', gozL: 'bas', bebR: 'gozR', bebL: 'gozL', ustR: 'gozR', ustL: 'gozL', altR: 'gozR', altL: 'gozL', kasR: 'bas', kasL: 'bas',
  agU: 'bas', agA: 'bas', agR: 'bas', agL: 'bas', burun: 'bas', biyR: 'bas', biyL: 'bas', kolR: 'govde', kolL: 'govde', onR: 'kolR', onL: 'kolL', elR: 'govde', elL: 'govde', parR: 'elR', parL: 'elL',
  bacR: 'ezme', bacL: 'ezme', balR: 'bacR', balL: 'bacL', ayR: 'ezme', ayL: 'ezme', sapka: 'bas', sapUc: 'sapka', z1: 'bas', z2: 'z1', z3: 'z2', z4: 'z3', z5: 'z4', z6: 'z5', z7: 'z6', on: 'kalca', ek: 'bas' };

const PI = Math.PI, YAN = [['R', 1], ['L', -1]];
export const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const PARLAK = [0.16, 0, 0, 0], EMAYE = [0.2, 0, 0, 0], KROM = [0.1, 1, 0, 0], CELIK = [0.24, 0.8, 0, 0], PIRINC = [0.2, 1, 0, D.metal], LASTIK = [0.55, 0, 0, 0], KUMAS = [0.85, 0, 0, D.kumas];
export const R_PIRINC = 0xe8ab42, R_KROM = 0xe8eef2, R_CELIK = 0xe4ebf0;

/** SDF'yi ağa çevirip köşelere yumuşak kuytu gölgesi işler. */
export function kilEkle(b, sdf, kut, h, o) {
  const G = kil(sdf, kut, h * 1.13), N = G.attributes.normal, u = o.kuytu ?? 0.05, guc = o.kuytuGuc ?? 0.55, koyu = new THREE.Color(o.koyu ?? 0x000000);
  const taban = typeof o.renk === 'function' ? o.renk : null, sabit = new THREE.Color(taban ? 0xffffff : o.renk), C = new THREE.Color();
  const m = o.m; delete o.m; if (m) throw Error('kilEkle: m yok');
  const renk = (x, y, z, i) => {
    C.copy(taban ? taban(x, y, z, i) : sabit);
    const a = Math.min(1, Math.max(0, sdf(x + N.getX(i) * u, y + N.getY(i) * u, z + N.getZ(i) * u) / u));
    return C.lerp(koyu, (1 - a) * guc);
  };
  b.ekle(G, { ...o, renk });
}
/** Gövde boyunca kalça -> gövde -> baş yumuşak geçiş. */
const omurga = g => (x, y) => { const a = ss(g[0], g[1], y), c = ss(g[2], g[3], y); return [K.kalca, (1 - a) * (1 - c), K.govde, a * (1 - c), K.bas, c]; };

// ---------- ortak uzuvlar ----------
export function gozler(b, ol, s, K2 = K) {
  const K = K2;
  const r = ol.gozR;
  for (const [t, i] of YAN) {
    const p = [ol.goz[0] * i, ol.goz[1], ol.goz[2]], g = K['goz' + t];
    b.ekle(new THREE.SphereGeometry(r, 18, 7, 0, PI * 2, 0, PI * 0.62), { k: g, renk: 0xf7f3ea, oz: [0.12, 0, 0.012, D.ak], m: Y(p, [-PI / 2, 0, 0]) });
    const ir = new THREE.SphereGeometry(r * 1.014, 22, 4, 0, PI * 2, 0, s.irisAci || 0.62), U = ir.attributes.uv;
    for (let j = 0; j < U.count; j++) U.setXY(j, 1 - U.getY(j), U.getX(j));
    b.ekle(ir, { k: K['beb' + t], renk: s.iris, oz: [0.06, 0, 0.01, D.iris], m: Y(p, [-PI / 2, 0, 0]) });
    for (const [ax, ay, rr] of [[-0.24, 0.3, 0.17], [0.2, -0.26, 0.08]]) {
      const v = new THREE.Vector3(ax, ay, -1).normalize().multiplyScalar(r * 1.022);
      b.ekle(new THREE.SphereGeometry(r * rr, 12, 3, 0, PI * 2, 0, PI / 2).rotateX(-PI / 2), { k: K['beb' + t], renk: 0xffffff, oz: [0.3, 0, 0.16, 0], m: Y([p[0] + v.x, p[1] + v.y, p[2] + v.z], [0, 0, 0], [1, 1, 0.25]) });
    }
    for (const [ad, yon] of [['ust', 1], ['alt', -1]]) {
      const k = K[ad + t];
      b.ekle(new THREE.SphereGeometry(r * 1.075, 14, 5, yon > 0 ? PI * 0.95 : -PI * 0.05, PI * 1.1, 0.42, PI / 2 - 0.42), { k, renk: yon > 0 ? s.kapak : s.altKapak || s.kapak, oz: s.kapakOz || EMAYE, m: Y(p, [yon > 0 ? 0 : PI, 0, 0]) });
      b.ekle(new THREE.TorusGeometry(r * 1.065, r * (s.kenar || 0.055), 5, 16, PI * 1.1).rotateZ(yon > 0 ? -PI * 1.05 : -PI * 1.05), { k, renk: yon > 0 ? s.kenarRenk ?? 0x2a1512 : s.altKapak || s.kapak, oz: EMAYE, m: Y(p, [PI / 2, 0, 0]) });
    }
    if (s.kirpik) for (let j = 0; j < 5; j++) {       // yelpaze kirpikler
      const a = (0.1 + j * 0.27) * i, x = Math.sin(a) * r * 1.06, z = -Math.cos(a) * r * 1.06, u = r * (0.42 + j * 0.07);
      b.ekle(boru([[0, 0, 0], [Math.sin(a) * u * 0.55, u * 0.12, -Math.cos(a) * u * 0.5], [Math.sin(a) * u * 0.95, u * 0.62, -Math.cos(a) * u * 0.62]], q => r * 0.062 * (1 - q * 0.93), { boy: 4, cev: 5 }), { k: K['ust' + t], renk: 0x140b10, oz: PARLAK, m: Y([p[0] + x, p[1], p[2] + z]) });
    }
  }
}
/** Konuşan ağız: dudak halkası, karanlık boşluk, diş ve dil; köşeleri dört kemiğe bağlı. */
function agiz(b, ol, s) {
  const { y, w } = ol.agiz, h0 = 0.008, z = ol.yuz, ust = [], N = 26;
  const nokta = (a, q) => { const c = Math.cos(a), n = Math.sin(a), x = w * c * q, yy = y + h0 * n * q; return [x, yy, z(x, yy)]; };
  const agir = (a, q) => { const c = Math.cos(a), n = Math.sin(a), c2 = c * c * q, s2 = n * n * q, o = (1 - q) / 2; return [K.agU, (n > 0 ? s2 : 0) + o, K.agA, (n > 0 ? 0 : s2) + o, c > 0 ? K.agR : K.agL, c2]; };
  // dudak
  const pos = [], ix = [], ag = [], M = 6, rd = s.dudak;
  for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) {
    const a = i / N * PI * 2, p = nokta(a, 1), f = j / M * PI * 2, c = Math.cos(a), n = Math.sin(a), kal = rd * (0.42 + 0.58 * Math.abs(n) ** 0.7) * (s.dudakSekil ? s.dudakSekil(a) : 1);
    pos.push(p[0] + c * Math.cos(f) * kal, p[1] + n * Math.cos(f) * kal, p[2] - Math.sin(f) * kal * 0.8 - rd * 0.25); ag.push(agir(a, 1));
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, c = i * M + (j + 1) % M, d = a + M, e = c + M; ix.push(a, c, d, c, e, d); }
  let G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(ix); G.computeVertexNormals();
  b.ekle(G, { k: (x, y2, z2, i) => ag[i], renk: s.dudakRenk, oz: s.dudakOz || [0.3, 0, 0, 0] });
  // boşluk
  const bp = [], bi = [], ba = [], ko = new THREE.Color(0x120104), kn = new THREE.Color(0x5a0f18), br = [];
  for (let q = 0; q <= 3; q++) for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, p = nokta(a, q / 3); bp.push(p[0], p[1], p[2] - 0.0035); ba.push(agir(a, q / 3)); br.push(ko.clone().lerp(kn, q === 3 ? 0.35 : Math.sin(a) < 0 ? 0.55 : 0.1)); }
  for (let q = 0; q < 3; q++) for (let i = 0; i < N; i++) { const a = q * (N + 1) + i, c = a + N + 1; bi.push(a, a + 1, c, a + 1, c + 1, c); }
  G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); G.setIndex(bi); G.computeVertexNormals();
  b.ekle(G, { k: (x, y2, z2, i) => ba[i], renk: (x, y2, z2, i) => br[i], oz: [0.5, 0, 0, 0] });
  // üstten alta geçen yama: diş (yukarı bağlı) ve dil (aşağı bağlı)
  const yama = (a0, a1, v0, v1, nx, ny, on, renk, oz, uv) => {
    const p2 = [], a2 = [], i2 = [], u2 = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = a0 + (a1 - a0) * i / nx, v = v0 + (v1 - v0) * j / ny, a = Math.acos(Math.max(-1, Math.min(1, u))), A = nokta(a, 0.95), B = nokta(-a, 0.95), wa = agir(a, 0.95), wb = agir(-a, 0.95);
      p2.push(A[0], A[1] * (1 - v) + B[1] * v, A[2] - 0.006 - on * Math.sin(PI * Math.min(1, j / ny * 1.1)) * (1 - u * u * 0.6)); u2.push(uv ? uv * (i / nx) : 0, v);
      a2.push([K.agU, wa[1] * (1 - v) + wb[1] * v, K.agA, wa[3] * (1 - v) + wb[3] * v, wa[4], wa[5]]);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; i2.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); g.setIndex(i2); g.computeVertexNormals();
    b.ekle(g, { k: (x, yy, zz, i) => a2[i], renk, oz });
  };
  yama(-0.62, 0.62, 0.99, 0.62, 10, 4, 0.006, 0xe8566a, [0.3, 0, 0, 0]);
  if (s.disler) for (const [a, c, v] of s.disler) yama(a, c, 0.0, v, 3, 3, 0.012, 0xfff8e4, [0.15, 0, 0.01, 0]);
  else yama(-0.86, 0.86, 0.0, s.disBoy ?? 0.33, 14, 3, 0.008, 0xfffaf0, [0.15, 0, 0.01, D.dis], s.disSay ?? 7);
}
function kollar(b, ol, s) {
  const A = ol.kolA, B = ol.kolB, [ox, oy, oz] = ol.omuz, r = s.kolR || 0.024;
  const e = (ol.elOlc || 1);
  const eldiven = birles(0.028, elips(0, -0.052, 0, 0.032, 0.046, 0.046), kapsul([-0.002, -0.08, -0.034], [-0.006, -0.128, -0.042], 0.0205, 0.0195), kapsul([0, -0.085, 0.001], [-0.004, -0.14, 0.002], 0.021, 0.0205), kapsul([-0.002, -0.08, 0.034], [-0.006, -0.124, 0.043], 0.02, 0.0185));
  const bas = (x, y, z) => smin(eldiven(x, y, z), kapsul([0, -0.045, -0.036], [-0.012, -0.075, -0.078], 0.021, 0.019)(x, y, z), 0.018);
  for (const [t, i] of YAN) {
    const x0 = ox * i, kol = K['kol' + t], on = K['on' + t], el = K['el' + t], par = K['par' + t];
    const yL = oy - A - B;
    b.ekle(boru([[x0, oy + 0.012, oz], [x0, oy - (A + B) * 0.33, oz], [x0, oy - (A + B) * 0.66, oz], [x0, yL - 0.01, oz]], q => r * (s.kolSekil ? s.kolSekil(q) : 1), { boy: 16, cev: 11 }),
      { k: (x, y) => { const q = ss(oy - A + 0.05, oy - A - 0.05, y); return [kol, 1 - q, on, q]; }, renk: s.kolRenk, oz: s.kolOz || LASTIK });
    b.ekle(top(r * 1.5, 12, 8), { k: kol, renk: s.omuzRenk ?? s.kolRenk, oz: s.kolOz || LASTIK, m: Y([x0, oy, oz]) });
    const f = (x, y, z) => bas((x - x0) * i / e, (y - yL) / e, (z - oz) / e) * e;
    kilEkle(b, f, [x0 - 0.062 * e, yL - 0.172 * e, oz - 0.112 * e, x0 + 0.062 * e, yL + 0.012 * e, oz + 0.075 * e], 0.0163 * e, {
      k: (x, y) => { const q = ss(-0.07, -0.1, (y - yL) / e); return [el, 1 - q, par, q]; }, renk: s.eldiven ?? 0xf6f1e6, oz: [0.62, 0, 0, D.deri], kuytu: 0.022, kuytuGuc: 0.6, koyu: s.eldivenKoyu ?? 0x6d5a66 });
    if (!s.mansetYok) b.ekle(simit(0.034 * e, 0.0145 * e, 18, 8), { k: el, renk: s.manset ?? s.eldiven ?? 0xf6f1e6, oz: s.mansetOz || [0.6, 0, 0, D.deri], m: Y([x0, yL - 0.006 * e, oz], [PI / 2, 0, 0]) });
    // elin sırtındaki üç dikiş
    for (const dz of [-0.022, 0, 0.022]) b.ekle(new THREE.CapsuleGeometry(0.0034 * e, 0.024 * e, 1, 4), { k: el, renk: s.dikis ?? 0x4a3d45, oz: LASTIK, m: Y([x0 + i * 0.0318 * e, yL - 0.056 * e, oz + dz * e], [0, 0, i * 0.1]) });
  }
}
/** tip: 'rugan' | 'spor' | 'topuk' */
function ayakkabilar(b, ol, s) {
  const e = ol.ayakOlc || 1, x0 = ol.bacX, y0 = 0.075;
  const topuk = s.tip === 'topuk', spor = s.tip === 'spor';
  const ust = topuk
    ? birles(0.04, elips(0, 0.046, -0.085, 0.05, 0.034, 0.075), elips(0, 0.075, 0.005, 0.04, 0.04, 0.045), kapsul([0, 0.05, -0.06], [0, 0.08, 0.02], 0.035))
    : birles(0.05, elips(0, 0.055, -0.095, 0.07, spor ? 0.05 : 0.055, 0.08), elips(0, 0.055, 0.012, 0.055, 0.055, 0.06), kapsul([0, 0.07, -0.02], [0, 0.105, 0.012], 0.042, 0.04));
  const plan = topuk ? birles(0.05, elips(0, 0, -0.085, 0.054, 1, 0.079), elips(0, 0, 0.0, 0.036, 1, 0.05)) : birles(0.09, elips(0, 0, -0.092, 0.078, 1, 0.09), elips(0, 0, 0.012, 0.063, 1, 0.07));
  const cevre = []; for (let j = 0; j < 22; j++) { const a = j / 22 * PI * 2, dx = Math.sin(a), dz = Math.cos(a); let q = 0.25; for (let n = 0; n < 40; n++) q -= plan(dx * q, 0, -0.045 + dz * q) * 0.8; cevre.push([dx * q * e, (-0.045 + dz * q) * e]); }
  for (const [t, i] of YAN) {
    const k = K['ay' + t], X = x0 * i;
    const f = (x, y, z) => { const v = ust((x - X) / e, y / e, z / e) * e; return -smin(-v, y - 0.012, 0.01); };
    if (s.burun !== undefined && s.burun !== s.renk) { const n = (x, y, z) => { const v = ust((x - X) / e, y / e, z / e) * e - 0.007; return -smin(smin(-v, y - 0.014, 0.01), -(z + 0.108 * e + Math.abs(x - X) * 0.18), 0.012); }; kilEkle(b, n, [X - 0.085 * e, 0, -0.19 * e, X + 0.085 * e, 0.13 * e, -0.08 * e], 0.0192 * e, { k, renk: s.burun, oz: s.oz || PARLAK, kuytuGuc: 0 }); }
    kilEkle(b, f, [X - 0.085 * e, 0, -0.19 * e, X + 0.085 * e, 0.16 * e, 0.085 * e], 0.0215 * e, { k, renk: s.renk, oz: s.oz || PARLAK, kuytu: 0.03, kuytuGuc: 0.35 });
    if (topuk) {
      b.ekle(torna([[0.0, 0.0], [0.013, 0.001], [0.011, 0.02], [0.016, 0.045], [0.028, 0.066]], 12, 2), { k, renk: s.taban, oz: PARLAK, m: Y([X, 0, 0.022 * e]) });
      const g = taban(cevre, 0, 0.02, 0.006), P = g.attributes.position; for (let j = 0; j < P.count; j++) P.setXYZ(j, P.getX(j) * 0.98, P.getY(j) + Math.max(0, P.getZ(j) + 0.055) * 0.42, P.getZ(j)); b.ekle(g, { k, renk: s.taban, oz: PARLAK, m: Y([X, 0, 0]) });
      b.ekle(simit(0.034 * e, 0.0075, 18, 6), { k, renk: R_PIRINC, oz: PIRINC, m: Y([X, 0.106 * e, 0.012], [PI / 2 - 0.15, 0, 0]) });
    } else {
      b.ekle(taban(cevre, 0, 0.032, 0.008), { k, renk: s.taban, oz: s.tabanOz || LASTIK, m: Y([X, 0, 0]) });
      // bağcıklar
      for (let j = 0; j < 3; j++) b.ekle(boru([[-0.026, -0.004, 0], [0, 0.0065, 0], [0.026, -0.004, 0]], 0.0062, { boy: 6, cev: 5 }), { k, renk: s.bagcik ?? 0xf4efe2, oz: KUMAS, m: Y([X, (0.1035 - j * 0.0035) * e - 0.0005, (-0.05 - j * 0.021) * e], [-0.2, 0, 0], e) });
      if (s.serit !== undefined) for (const c of [1, -1]) b.ekle(boru([[0, 0.02, -0.045], [0, 0.05, -0.02], [0, 0.082, 0.02]], 0.0075, { boy: 8, cev: 6, yas: 0.5 }), { k, renk: s.serit, oz: EMAYE, m: Y([X + c * 0.058 * e, 0, 0], [0, 0, c * 0.22], e) });
      b.ekle(simit(0.038 * e, 0.011 * e, 18, 6), { k, renk: s.bilek ?? s.renk, oz: s.oz || PARLAK, m: Y([X, 0.128 * e, 0.012 * e], [PI / 2, 0, 0]) });
    }
  }
}
function bacaklar(b, ol, s) {
  const y1 = 0.1, y0 = ol.kalcaY + 0.02;
  for (const [t, i] of YAN) {
    const x = ol.bacX * i, orta = y0 - ol.bacA, a = K['bac' + t], c = K['bal' + t];
    b.ekle(boru([[x, y0, 0], [x, (y0 * 2 + y1) / 3, 0], [x, (y0 + y1 * 2) / 3, 0], [x, y1 - 0.03, 0]], q => s.r * (s.sekil ? s.sekil(q) : 1), { boy: 12, cev: 10 }), { k: (X, yy) => { const q = ss(orta + 0.04, orta - 0.04, yy); return [a, 1 - q, c, q]; }, renk: s.renk, oz: s.oz || LASTIK });
  }
}
/** Hover-bot, neon halka ve alt ışık: gelecek kılığının ayakları. */
function hover(b, ol, renk) {
  const e = ol.ayakOlc || 1;
  for (const [t, i] of YAN) {
    const k = K['ay' + t], X = ol.bacX * i;
    b.ekle(simit(1, 0.12, 28, 6), { k, renk, oz: [0.3, 0, 0.5, 0], m: Y([X, 0.018, -0.045 * e], [PI / 2, 0, 0], [0.083 * e, 0.128 * e, 0.075]) });
    b.ekle(simit(0.043 * e, 0.0115 * e, 20, 6), { k, renk: 0xe9eef4, oz: KROM, m: Y([X, 0.134 * e, 0.012 * e], [PI / 2, 0, 0]) });
    b.ekle(simit(0.043 * e, 0.0052 * e, 20, 5), { k, renk, oz: [0.3, 0, 0.6, 0], m: Y([X, 0.149 * e, 0.012 * e], [PI / 2, 0, 0]) });
    for (const c of [1, -1]) { const p = [X + c * 0.058 * e, 0.064 * e, 0.022 * e], d = [0, 0, -c * PI / 2]; b.ekle(new THREE.CylinderGeometry(0.02 * e, 0.027 * e, 0.018 * e, 12), { k, renk: 0xe9eef4, oz: KROM, m: Y(p, d) }); b.ekle(top(0.0155 * e, 10, 6), { k, renk, oz: [0.3, 0, 0.5, 0], m: Y([p[0] + c * 0.007 * e, p[1], p[2]], d, [1, 0.55, 1]) }); }
  }
}
export const papyon = (b, k, p, e, renk, dugum) => {
  for (const [, i] of YAN) kilEkle(b, birles(0.03, (x, y, z) => { const X = (x - p[0]) * i / e, Yy = (y - p[1]) / e, Z = (z - p[2]) / e, h = 0.012 + X * 0.5; return (Math.hypot(Math.max(0, Math.abs(X - 0.045) - 0.03), Math.max(0, Math.abs(Yy) - h), Math.max(0, Math.abs(Z) - 0.008 - X * 0.08)) - 0.009) * e * 0.8; }), [p[0] + (i > 0 ? -0.01 : -0.1) * e, p[1] - 0.07 * e, p[2] - 0.035 * e, p[0] + (i > 0 ? 0.1 : 0.01) * e, p[1] + 0.07 * e, p[2] + 0.035 * e], 0.0165 * e, { k, renk, oz: KUMAS, kuytuGuc: 0.2 });
  b.ekle(top(0.019 * e, 12, 8), { k, renk: dugum ?? renk, oz: KUMAS, m: Y([p[0], p[1], p[2] - 0.01 * e], [0, 0, 0], [1, 1.1, 0.9]) });
};
export const zincir = (b, k, n, r) => { const c = new THREE.CatmullRomCurve3(n.map(p => new THREE.Vector3(...p))), L = Math.round(c.getLength() / (r * 2.1)); for (let i = 0; i <= L; i++) { const p = c.getPointAt(i / L), t = c.getTangentAt(i / L); b.ekle(new THREE.TorusGeometry(r, r * 0.34, 3, 6), { k, renk: R_PIRINC, oz: PIRINC, m: Y([p.x, p.y, p.z], [i % 2 * PI / 2 * 0.8, 0, Math.atan2(t.y, t.x)], [1.25, 0.8, 1]) }); } };
/** Köstekli saat */
const kostek = (b, k, p, r) => {
  b.ekle(new THREE.CylinderGeometry(r, r, r * 0.42, 22), { k, renk: R_PIRINC, oz: PIRINC, m: Y(p, [PI / 2, 0, 0]) });
  b.ekle(simit(r * 0.95, r * 0.16, 24, 6), { k, renk: R_PIRINC, oz: [0.14, 1, 0, 0], m: Y([p[0], p[1], p[2] - r * 0.2]) });
  kadran(b, k, [p[0], p[1], p[2] - r * 0.24], r * 0.88, 0);
  b.ekle(simit(r * 0.24, r * 0.09, 12, 5), { k, renk: R_PIRINC, oz: PIRINC, m: Y([p[0], p[1] + r * 1.22, p[2]]) });
};
export function kadran(b, k, p, r, isi = 0, a1 = 0.9, a2 = -0.6) {
  const g = new THREE.CircleGeometry(1, 32), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i), P.getY(i));
  b.ekle(g, { k, renk: 0xfff4d8, oz: [0.25, 0, isi, D.kadran], m: Y(p, [0, PI, 0], r) });
  for (const [a, u, w] of [[a1, 0.5, 0.055], [a2, 0.72, 0.038]]) b.ekle(new THREE.BoxGeometry(w * r, u * r, 0.03 * r), { k, renk: 0x1c1512, oz: PARLAK, m: new THREE.Matrix4().multiplyMatrices(Y([p[0], p[1], p[2] - 0.03 * r], [0, 0, a]), Y([0, u * r * 0.45, 0])) });
  b.ekle(top(0.07 * r, 8, 6), { k, renk: R_PIRINC, oz: PIRINC, m: Y([p[0], p[1], p[2] - 0.03 * r]) });
}
/** Fes + püskül */
function fes(b, p, r, egik, renk = 0xb3202a) {
  const M = Y(p, egik), alt = m => new THREE.Matrix4().multiplyMatrices(M, m), h = r * 1.35;
  b.ekle(torna([[r * 0.96, 0.0], [r * 1.03, 0.004], [r, 0.016], [r * 0.9, h * 0.55], [r * 0.8, h * 0.95], [r * 0.755, h * 1.005], [r * 0.6, h * 1.02], [0, h * 1.02]], 26, 2), { k: K.sapka, renk: (x, y) => renkKar(0x7d1018, renk)(0.3 + (y - p[1]) / h), oz: [0.9, 0, 0, D.kumas], m: M });
  b.ekle(top(r * 0.12, 10, 6), { k: K.sapka, renk: 0x15100f, oz: LASTIK, m: alt(Y([0, h * 1.03, 0])) });
  b.ekle(boru([[0, h * 1.04, 0], [r * 0.45, h * 1.1, 0.0], [r * 0.86, h * 1.0, 0], [r * 1.02, h * 0.72, 0]], r * 0.045, { boy: 12, cev: 6 }), { k: (x, y, z, i) => [K.sapka, 1], renk: 0x15100f, oz: LASTIK, m: alt(Y([0, 0, 0])) });
  const uc = new THREE.Vector3(r * 1.02, h * 0.72, 0).applyMatrix4(M);
  b.ekle(torna([[0, 0.02], [r * 0.1, 0.012], [r * 0.09, -0.004], [r * 0.14, -r * 0.3], [r * 0.19, -r * 0.62], [r * 0.1, -r * 0.68], [0, -r * 0.62]], 14, 2), { k: K.sapUc, renk: 0x1b1413, oz: [0.7, 0, 0, D.kurk], m: Y([uc.x, uc.y, uc.z]) });
  b.ekle(simit(r * 0.105, r * 0.035, 12, 5), { k: K.sapUc, renk: R_PIRINC, oz: PIRINC, m: Y([uc.x, uc.y - r * 0.06, uc.z], [PI / 2, 0, 0]) });
  return uc;
}
/** Damla camlı güneş gözlüğü (camlar koyu ayna). */
function gozluk(b, k, M, w, renk, cam) {
  const m = q => new THREE.Matrix4().multiplyMatrices(M, q);
  for (const [, i] of YAN) {
    const s = sekil([[0.12 * w, 0.2 * w], [0.75 * w, 0.24 * w, 0.92 * w, 0.2 * w], [1.02 * w, 0.05 * w, 0.9 * w, -0.16 * w], [0.72 * w, -0.4 * w, 0.45 * w, -0.34 * w], [0.14 * w, -0.25 * w, 0.12 * w, 0.2 * w]]);
    const L = levha(s, 0.022 * w * 3, 0.018 * w, 8, 2); b.ekle(L, { k, renk: (x, y, z) => new THREE.Color(cam), oz: [0.05, 0.75, 0, 0], m: m(Y([0, 0, 0], [0, i * 0.12, 0], [i, 1, 1])) });
    const P = s.getPoints(6); P.pop(); b.ekle(boru(P.map(q => [q.x, q.y, -0.02 * w]), 0.036 * w, { boy: 30, cev: 6, kapali: true }), { k, renk, oz: PARLAK, m: m(Y([0, 0, 0], [0, i * 0.12, 0], [i, 1, 1])) });
    b.ekle(boru([[0.93 * w, 0.14 * w, -0.1 * w], [1.0 * w, 0.14 * w, 0.2 * w], [0.98 * w, 0.1 * w, 0.8 * w]], 0.03 * w, { boy: 10, cev: 6 }), { k, renk, oz: PARLAK, m: m(Y([0, 0, 0], [0, 0, 0], [i, 1, 1])) });
  }
  b.ekle(boru([[-0.15 * w, 0.12 * w, -0.02 * w], [0, 0.17 * w, -0.04 * w], [0.15 * w, 0.12 * w, -0.02 * w]], 0.032 * w, { boy: 8, cev: 6 }), { k, renk, oz: PARLAK, m: m(Y()) });
}
/** Kepli şapka (siperi arkaya). */
function kep(b, p, r, egik, renk, renk2) {
  const M = Y(p, egik), m = q => new THREE.Matrix4().multiplyMatrices(M, q), G = new THREE.SphereGeometry(r, 26, 9, 0, PI * 2, 0, PI / 2 + 0.12);
  b.ekle(G, { k: K.sapka, renk: (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(M.clone().invert()); return new THREE.Color(Math.floor((Math.atan2(v.x, v.z) / PI + 1) * 3 + 0.5) % 2 ? renk : renk2); }, oz: KUMAS, m: m(Y([0, 0, 0], [0, 0, 0], [1, 0.92, 1])) });
  b.ekle(top(r * 0.1, 10, 6), { k: K.sapka, renk, oz: KUMAS, m: m(Y([0, r * 0.93, 0], [0, 0, 0], [1, 0.6, 1])) });
  const siper = (u, v) => { const a = (u - 0.5) * 2.05, ic = r * 0.93, dis = r * (0.95 + 0.78 * Math.cos(a) ** 0.6), q = ic + (dis - ic) * v, x = Math.sin(a) * q; return [x, r * (0.02 - 0.12 * v) - x * x / r * 0.32, Math.cos(a) * q]; };
  b.ekle(yaprak(siper, 14, 4, 0.05 * r), { k: K.sapka, renk, oz: KUMAS, m: M });
}
/** Boy pahlı berber önlüğü: önde sallanan eğri kumaş. */
function onluk(b, { y0, y1, w0, w1, z, kiv = 0.6, renk = 0xc92a2e, cizgi = 5, cep = true, on = K.on }) {
  const nx = 14, ny = 6, pos = [], uv = [], ix = [];
  for (const t of [0, 1]) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const v = j / ny, u = i / nx * 2 - 1, kose = 1 - 0.5 * Math.max(0, v - 0.72) ** 2 * 10 * Math.abs(u) ** 6, w = (w0 + (w1 - w0) * ss(0, 0.5, v)) * kose, x = u * w, yy = y0 + (y1 - y0) * v - Math.sin(v * PI) * 0;
    pos.push(x, yy, z(x, yy, v) - 0.006 + t * 0.012 + Math.cos(u * PI * 2.5) * 0.006 * v); uv.push((u * 0.5 + 0.5) * cizgi, v);
  }
  const a = (nx + 1) * (ny + 1), q = (A, B, C, E) => ix.push(A, B, C, B, E, C);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i; q(p, p + 1, p + nx + 1, p + nx + 2); q(a + p + 1, a + p, a + p + nx + 2, a + p + nx + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(ix); G.computeVertexNormals();
  b.ekle(G, { k: (x, y) => { const t = ss(y0, y0 + (y1 - y0) * 0.6, y); return [K.kalca, 1 - t, on, t]; }, renk, oz: [0.8, 0, 0, D.cizgi] });
  // kenar biyesi
  const ken = []; for (let j = 0; j <= 6; j++) ken.push([1, j / 6]); for (let i = 1; i < 8; i++) ken.push([1 - i / 4, 1]); for (let j = 6; j >= 0; j--) ken.push([-1, j / 6]);
  const kn = ken.map(([u, v]) => { const kose = 1 - 0.5 * Math.max(0, v - 0.72) ** 2 * 10 * Math.abs(u) ** 6, x = u * (w0 + (w1 - w0) * ss(0, 0.5, v)) * kose, yy = y0 + (y1 - y0) * v; return [x, yy, z(x, yy, v) + Math.cos(u * PI * 2.5) * 0.006 * v]; });
  b.ekle(boru(kn, 0.0085, { boy: 44, cev: 6 }), { k: (x, y) => { const t = ss(y0, y0 + (y1 - y0) * 0.6, y); return [K.kalca, 1 - t, on, t]; }, renk: 0x2b4c9b, oz: KUMAS });
}
/** Neon bant (halka) */
const neon = (b, k, m, R, r, renk) => b.ekle(simit(R, r, 32, 6), { k, renk, oz: [0.3, 0, 0.55, 0], m });

// =====================================================================================
//  MAKAS MAHMUT
// =====================================================================================
const N_CAM = 0x35e4ff, N_MAC = 0xff3fd0, N_LIM = 0xb8ff3c, N_TUR = 0xff9a2e;
const makasGov = birles(0.075,
  halka(0.158, 0.9, 0, 0.127, 0.034), halka(-0.158, 0.9, 0, 0.127, 0.034),
  kapsul([0.15, 0.775, 0], [0.012, 0.47, 0], 0.04, 0.044), kapsul([-0.15, 0.775, 0], [-0.012, 0.47, 0], 0.04, 0.044),
  elips(0, 0.69, 0, 0.165, 0.16, 0.085));
const makas = {
  olcu: { kalcaY: 0.46, govdeY: 0.56, basY: 0.66, gec: [0.46, 0.56, 0.55, 0.66], omuz: [0.125, 0.6, 0.0], kolA: 0.125, kolB: 0.12, bacX: 0.0, ayakX: 0.115, bacA: 0.2, ayakOlc: 1.02, elOlc: 1.18,
    goz: [0.158, 0.9, -0.012], gozR: 0.104, gozOlc: [1, 1, 0.8], kas: [0.13, 1.0, -0.085], tasY: 1.13, agiz: { y: 0.645, w: 0.066 }, burun: [0, 0.79, -0.08], biyik: [0.015, 0.727, -0.1], sapka: [0.03, 1.02, 0.0], bicak: true, portreY: 0.84, portreB: 0.62,
    ruh: { kapak: 0.3, aci: 0.42, kasAci: 0.32, gulus: -0.35 } },
  yap(b, ol) {
    const og = omurga(ol.gec);
    kilEkle(b, makasGov, [-0.34, 0.4, -0.12, 0.34, 1.08, 0.12], 0.0265, { k: og, renk: 0xd8222a, oz: EMAYE, kuytu: 0.05, kuytuGuc: 0.45, koyu: 0x3a0208 });
    for (const [t, i] of YAN) { // halkanın arkası: gövde renginde vida kapağı
      b.ekle(new THREE.SphereGeometry(0.118, 20, 6, 0, PI * 2, 0, PI / 2), { k: K.bas, renk: 0xb81a22, oz: EMAYE, m: Y([0.158 * i, 0.9, -0.005], [PI / 2, 0, 0], [1, 0.5, 1]) });
      b.ekle(new THREE.BoxGeometry(0.15, 0.02, 0.016), { k: K.bas, renk: 0x4a0a0e, oz: EMAYE, m: Y([0.158 * i, 0.9, 0.05], [0, 0, 0.7 * i]) }); // vida yarığı: arkadan göz sanılmasın
    }
    // parmak kancası: serçe parmak demiri, perçem gibi
    b.ekle(boru([[-0.27, 0.97, 0], [-0.33, 1.02, 0.0], [-0.37, 1.09, 0.005], [-0.42, 1.115, 0.01]], q => 0.03 * (1 - q * 0.35), { boy: 12, cev: 10 }), { k: K.bas, renk: 0xd8222a, oz: EMAYE });
    gozler(b, ol, { iris: 0x7a4a1c, kapak: 0xc51d25, kenarRenk: 0x2a0508, irisAci: 0.5 });
    kilEkle(b, birles(0.03, elips(0, 0.785, -0.115, 0.058, 0.05, 0.058), elips(0.038, 0.772, -0.092, 0.03, 0.028, 0.03), elips(-0.038, 0.772, -0.092, 0.03, 0.028, 0.03)), [-0.08, 0.72, -0.19, 0.08, 0.85, -0.03], 0.0185, { k: K.burun, renk: 0xff4b45, oz: [0.24, 0, 0, 0], kuytu: 0.03, kuytuGuc: 0.3, koyu: 0x5a0508 });
    // yekpare kaş
    b.ekle(boru([[-0.27, 1.035, -0.06], [-0.17, 1.032, -0.098], [-0.06, 1.0, -0.108], [0, 0.988, -0.108], [0.06, 1.0, -0.108], [0.17, 1.032, -0.098], [0.27, 1.035, -0.06]], q => { const u = Math.abs(q * 2 - 1); return 0.034 * (1 - u ** 4 * 0.75) * (0.84 + 0.16 * Math.cos(u * 9)); }, { boy: 30, cev: 10, yas: 0.8 }),
      { k: x => { const t = ss(-0.07, 0.07, x); return [K.kasR, t, K.kasL, 1 - t]; }, renk: 0x1d1311, oz: [0.6, 0, 0, D.kil] });
    this.biyik(b, 1);
    agiz(b, ol, { dudak: 0.011, dudakRenk: 0x9c1219, disBoy: 0.36, disSay: 6 });
    // vida
    b.ekle(torna([[0.05, 0], [0.052, 0.012], [0.044, 0.022], [0.02, 0.028], [0, 0.029]], 24, 2), { k: K.kalca, renk: R_PIRINC, oz: PIRINC, m: Y([0, 0.468, -0.042], [-PI / 2, 0, 0]) });
    b.ekle(new THREE.BoxGeometry(0.062, 0.011, 0.012), { k: K.kalca, renk: 0x4a2a08, oz: LASTIK, m: Y([0, 0.468, -0.068], [0, 0, 0.5]) });
    b.ekle(torna([[0.045, 0], [0.045, 0.012], [0.02, 0.018], [0, 0.018]], 20, 2), { k: K.kalca, renk: R_PIRINC, oz: PIRINC, m: Y([0, 0.468, 0.052], [PI / 2, 0, 0]) });
    // bıçak bacaklar: bağlama duruşunda düz aşağı
    for (const [t, i] of YAN) {
      const y0 = ol.kalcaY, y1 = 0.075, s = sekil([[-0.036, 0.045], [-0.02, 0.06, 0.012, 0.06], [0.045, 0.055, 0.05, 0.0], [0.052, -0.18, 0.03, y1 - y0], [-0.012, y1 - y0], [-0.03, -0.14, -0.036, 0.045]]);
      b.ekle(levha(s, 0.034, 0.0125, 8, 2), { k: K['bac' + t], renk: R_CELIK, oz: CELIK, m: Y([0, y0, i * 0.0185], [0, 0, 0], [-i, 1, 1]) });
      b.ekle(boru([[0.024, -0.02, 0], [0.03, -0.17, 0], [0.018, -0.33, 0]], 0.007, { boy: 8, cev: 6, yas: 1 }), { k: K['bac' + t], renk: 0x8f9ba3, oz: CELIK, m: Y([0, y0, i * 0.0185 - 0.015], [0, 0, 0], [-i, 1, 0.6]) });
    }
    kollar(b, ol, { kolRenk: 0x2a2326, omuzRenk: 0xb3161e, kolR: 0.023 });
  },
  biyik(b, e, renk = 0x1d1311) {
    for (const [t, i] of YAN) for (const [dy, dz, kal, uz] of [[0, 0, 1, 1], [-0.024, 0.014, 0.8, 0.8]])
      b.ekle(boru([[-0.022, 0.732 + dy, -0.126 + dz], [0.05 * uz, 0.742 + dy, -0.144 + dz], [0.12 * uz, 0.712 + dy, -0.13 + dz], [0.19 * uz, 0.702 + dy * 0.4, -0.1 + dz], [0.247 * uz, 0.732 + dy * 0.2, -0.07 + dz], [0.25 * uz, 0.788 + dy, -0.07 + dz], [0.214 * uz, 0.805 + dy, -0.072 + dz], [0.196 * uz, 0.778 + dy, -0.074 + dz]], q => 0.044 * kal * (Math.sin(Math.min(1, q * 1.05 + 0.2) * PI) ** 0.7 * 0.8 + 0.28) * (1 - q * 0.36), { boy: 28, cev: 10, yas: 0.82 }), { k: K['biy' + t], renk, oz: [0.66, 0, 0, D.kil], m: Y([0, 0, 0], [0, 0, 0], [i, 1, 1]) });
  },
  ayakkabi: [{ tip: 'rugan', renk: 0x3a1c10, burun: 0x6e3518, taban: 0x20120c, bagcik: 0x1c0f0a, bilek: 0xf1e7d0 }, { tip: 'spor', renk: 0xf3efe6, burun: 0xf3efe6, taban: 0xd8222a, serit: 0x2453b8, oz: [0.45, 0, 0, 0] }, { tip: 'spor', renk: 0x23304c, burun: 0x3a4d78, taban: 0xe9eef4, bagcik: 0x35e4ff, oz: [0.25, 0.3, 0, 0] }],
  giydir: [
    (b, ol) => { // fes, papyon, köstek, tozluk
      const uc = fes(b, [0.03, 1.015, 0.012], 0.098, [0.06, 0, -0.2]);
      papyon(b, K.govde, [0, 0.557, -0.082], 0.98, 0x1f3a2e, 0x2c5a45);
      zincir(b, K.kalca, [[0.05, 0.47, -0.065], [0.09, 0.425, -0.07], [0.1, 0.4, -0.068]], 0.0085); kostek(b, K.on, [0.104, 0.352, -0.068], 0.036);
      return uc.toArray();
    },
    (b, ol) => { // ters kep, alında gözlük, çizgili önlük
      kep(b, [0.0, 1.03, 0.03], 0.172, [0.02, 0, -0.08], 0x2453b8, 0xf1efe8);
      gozluk(b, K.sapka, Y([0.004, 1.115, -0.128], [-0.5, 0, -0.08]), 0.122, 0x151515, 0x27486e);
      onluk(b, { y0: 0.545, y1: 0.24, w0: 0.075, w1: 0.13, z: (x, y, v) => -0.075 - 0.02 * v + x * x * 1.6 });
      b.ekle(boru([[-0.075, 0.54, -0.07], [-0.12, 0.55, 0.01], [0, 0.53, 0.075], [0.12, 0.55, 0.01], [0.075, 0.54, -0.07]], 0.009, { boy: 26, cev: 6 }), { k: K.govde, renk: 0x2b4c9b, oz: KUMAS });
    },
    (b, ol, c) => { // neon halkalar, anten, vizör
      for (const [, i] of YAN) neon(b, K.bas, Y([0.158 * i, 0.9, -0.033]), 0.131, 0.0075, N_CAM);
      vizor(b, c, { y: 0.9, w: 0.335, h: 0.1, z: -0.118, kav: 0.9, renk: N_CAM });
      anten(b, [0.0, 1.035, 0.0], 0.11, N_MAC, 0);
      neon(b, K.kalca, Y([0, 0.468, -0.052]), 0.062, 0.0075, N_MAC);
      for (const [t, i] of YAN) b.ekle(boru([[0.026, -0.04, 0], [0.03, -0.17, 0], [0.018, -0.3, 0]], 0.0065, { boy: 8, cev: 6 }), { k: K['bac' + t], renk: N_CAM, oz: [0.3, 0, 0.55, 0], m: Y([0, ol.kalcaY, i * 0.0185 - 0.019], [0, 0, 0], [-i, 1, 1]) });
      hover(b, ol, N_CAM); bileklik(b, ol, N_MAC);
      return [0, 1.045, 0];
    }],
};
/** Saydam vizör + krom kenar */
function vizor(b, c, { y, w, h, z, kav, renk, eg = 0 }) {
  const nx = 18, ny = 4, pos = [], ix = [], ken = [];
  const p = (u, v) => { const x = u * w, d = Math.abs(u) ** 2.2; return [x, y + v * h * (1 - 0.25 * d) - (v < 0 ? 0 : 0), z + d * kav * w * 0.42 - (1 - v * v) * 0.016 + v * eg]; };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pos.push(...p(i / nx * 2 - 1, j / ny * 2 - 1));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, d = a + nx + 1; ix.push(a, d, a + 1, a + 1, d, d + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(ix); G.computeVertexNormals();
  c.ekle(G, { k: K.sapka, renk });
  for (const v of [1, -1]) { const L = []; for (let i = 0; i <= 10; i++) L.push(p(i / 5 - 1, v)); b.ekle(boru(L, v > 0 ? 0.0105 : 0.0065, { boy: 28, cev: 6 }), { k: K.sapka, renk: v > 0 ? 0xe9eef4 : renk, oz: v > 0 ? KROM : [0.3, 0, 0.5, 0] }); }
  for (const i of [1, -1]) { const q = p(i, 0); b.ekle(new THREE.CapsuleGeometry(0.018, h * 1.1, 4, 12), { k: K.sapka, renk: 0xe9eef4, oz: KROM, m: Y(q) }); b.ekle(top(0.013, 10, 6), { k: K.sapka, renk, oz: [0.3, 0, 0.6, 0], m: Y([q[0] + i * 0.012, q[1], q[2]]) }); }
}
function anten(b, p, h, renk, eg) {
  b.ekle(torna([[0.03, 0], [0.031, 0.008], [0.02, 0.018], [0.008, 0.024], [0, 0.024]], 16, 2), { k: K.sapka, renk: 0xe9eef4, oz: KROM, m: Y(p) });
  b.ekle(boru([[0, 0.01, 0], [eg * 0.3, h * 0.5, 0], [eg, h, 0]], q => 0.0065 - q * 0.002, { boy: 8, cev: 6 }), { k: K.sapUc, renk: 0xe9eef4, oz: KROM, m: Y(p) });
  for (const q of [0.45, 0.65]) b.ekle(simit(0.013 - q * 0.004, 0.0035, 12, 5), { k: K.sapUc, renk: 0xe9eef4, oz: KROM, m: Y([p[0] + eg * q, p[1] + h * q, p[2]], [PI / 2, 0, 0]) });
  b.ekle(top(0.024, 14, 10), { k: K.sapUc, renk, oz: [0.25, 0, 0.6, 0], m: Y([p[0] + eg, p[1] + h, p[2]]) });
}
function bileklik(b, ol, renk) {
  const e = ol.elOlc || 1;
  for (const [t, i] of YAN) { const p = [ol.omuz[0] * i, ol.omuz[1] - ol.kolA - ol.kolB + 0.018 * e, ol.omuz[2]];
    b.ekle(simit(0.034 * e, 0.012 * e, 20, 6), { k: K['el' + t], renk: 0xe9eef4, oz: KROM, m: Y(p, [PI / 2, 0, 0]) }); b.ekle(simit(0.041 * e, 0.0055 * e, 20, 5), { k: K['el' + t], renk, oz: [0.3, 0, 0.6, 0], m: Y(p, [PI / 2, 0, 0]) }); }
}

// =====================================================================================
//  FIRÇA FİKRİYE
// =====================================================================================
const fircaKafa = birles(0.03, elips(0, 0.6, 0, 0.225, 0.165, 0.21), elips(0, 0.70, 0, 0.17, 0.1, 0.165));
const KOPUK_TOP = [[0, 0.87, 0.01, 0.2], [0.185, 0.885, -0.035, 0.115], [-0.185, 0.888, -0.03, 0.12], [0.1, 0.892, -0.15, 0.1], [-0.095, 0.896, -0.15, 0.102], [0, 0.915, -0.165, 0.1], [0.14, 0.89, 0.12, 0.13], [-0.14, 0.89, 0.12, 0.125], [0, 0.88, 0.17, 0.12],
  [0.085, 0.99, -0.055, 0.125], [-0.095, 0.985, -0.03, 0.125], [0.01, 0.995, 0.085, 0.13], [0.03, 1.08, -0.02, 0.1], [-0.035, 1.075, 0.03, 0.09], [0.012, 1.14, 0.0, 0.07], [0.04, 1.175, 0.0, 0.05], [0.082, 1.178, -0.005, 0.036]];
const firca = {
  olcu: { kalcaY: 0.2, govdeY: 0.3, basY: 0.46, gec: [0.24, 0.36, 0.4, 0.48], omuz: [0.118, 0.418, 0.0], kolA: 0.115, kolB: 0.115, bacX: 0.075, ayakX: 0.08, bacA: 0.05, ayakOlc: 1, elOlc: 1.02,
    goz: [0.084, 0.642, -0.15], gozR: 0.077, gozOlc: [1, 1.12, 0.78], kas: [0.09, 0.752, -0.18], agizH: 1.1, tasY: 1.03, agiz: { y: 0.527, w: 0.046 }, burun: [0, 0.6, -0.21], biyik: [0, 0.6, -0.2], sapka: [0.1, 0.97, -0.13], zincir: [[0, 0.8, 0], [0, 0.93, 0], [0.01, 1.07, 0]], portreY: 0.78, portreB: 0.86,
    ruh: { kapak: 0.44, aci: -0.12, kasAci: -0.2, gulus: 0.25 } },
  yap(b, ol) {
    const og = omurga(ol.gec);
    // torna kiraz gövde
    b.ekle(torna([[0, 0.135], [0.07, 0.137], [0.13, 0.155], [0.19, 0.205], [0.205, 0.262], [0.185, 0.32], [0.135, 0.372], [0.1, 0.405], [0.092, 0.43], [0.1, 0.45]], 34, 3), { k: og, renk: (x, y) => renkKar(0x5d0a1c, 0xa8163a)((y - 0.13) / 0.14), oz: [0.16, 0, 0, D.ahsap] });
    for (const [y, r, k] of [[0.213, 0.196, 0.0095], [0.236, 0.204, 0.0055], [0.405, 0.103, 0.011], [0.438, 0.103, 0.0145]]) b.ekle(simit(r, k, 36, 7), { k: og, renk: R_PIRINC, oz: PIRINC, m: Y([0, y, 0], [PI / 2, 0, 0]) });
    kilEkle(b, fircaKafa, [-0.25, 0.4, -0.24, 0.25, 0.82, 0.24], 0.04, { k: og, renk: (x, y, z) => { const c = new THREE.Color(0xf6dcc0); const y1 = Math.min(1, Math.hypot((Math.abs(x) - 0.145) / 0.055, (y - 0.572) / 0.04)); return z < 0 ? c.lerp(new THREE.Color(0xf58a8c), (1 - y1) * 0.75) : c; }, oz: [0.26, 0, 0, 0], kuytuGuc: 0.2, koyu: 0x7a3020 });
    b.ekle(torna([[0.15, 0.748], [0.182, 0.752], [0.187, 0.765], [0.178, 0.776], [0.178, 0.79], [0.188, 0.8], [0.18, 0.812], [0.14, 0.815]], 34, 2), { k: K.bas, renk: R_PIRINC, oz: PIRINC });
    // porsuk kılı: köpüğün altından taşan üç renkli saçak
    { const g = new THREE.LatheGeometry([[0.16, 0.822], [0.2, 0.822], [0.228, 0.808], [0.25, 0.782], [0.262, 0.752], [0.24, 0.772], [0.2, 0.8]].map(p => new THREE.Vector2(...p)), 44), P = g.attributes.position, U = g.attributes.uv;
      for (let q = 0; q < P.count; q++) { const x = P.getX(q), z = P.getZ(q), r = Math.hypot(x, z), n = Math.floor(q / 7) % 44, f = ss(0.2, 0.262, r) * (n % 2 ? -0.022 : 0.012 * Math.sin(n * 2.4)); P.setXYZ(q, x * (1 + f / r), P.getY(q) - f * 0.5, z * (1 + f / r)); U.setXY(q, U.getX(q) * 6, U.getY(q)); } g.computeVertexNormals();
      b.ekle(g, { k: K.bas, renk: (x, y, z) => { const r = Math.hypot(x, z); return new THREE.Color(r < 0.215 ? 0xe8d3a8 : r < 0.247 ? 0x4a2c18 : 0xf6ead0); }, oz: [0.75, 0, 0, D.kil] }); }
    // köpük topuz
    const kf = birles(0.032, ...KOPUK_TOP.map(p => kure(...p)));
    const [Z1, Z2, Z3] = ol.zincir.map(p => p[1]);
    kilEkle(b, kf, [-0.34, 0.7, -0.31, 0.34, 1.25, 0.34], 0.041, { k: (x, y) => { const a = ss(0.8, Z2, y), c = ss(Z2, Z3 + 0.05, y); return [K.bas, 1 - a, K.z1, a * (1 - c), K.z2, c * (1 - ss(Z3, Z3 + 0.13, y)), K.z3, c * ss(Z3, Z3 + 0.13, y)]; }, renk: 0xfbfbff, oz: [0.62, 0, 0, D.kopuk], kuytu: 0.075, kuytuGuc: 0.62, koyu: 0x93a9d8 });
    for (const [x, y, z, r] of [[0.21, 0.98, -0.1, 0.03], [0.245, 1.03, -0.07, 0.016], [-0.2, 1.05, -0.05, 0.024], [-0.16, 0.99, -0.16, 0.017], [0.13, 1.13, 0.06, 0.02], [-0.12, 1.02, 0.17, 0.028], [0.17, 0.99, 0.17, 0.02]])
      b.ekle(top(r, 12, 9), { k: K.z2, renk: 0xf0e4ff, oz: [0.05, 0.15, 0.015, 0], m: Y([x, y, z]) });
    gozler(b, ol, { iris: 0x2f9e6e, kapak: 0x9a5fd0, altKapak: 0xf3cdb0, kenarRenk: 0x140b10, kirpik: true, kenar: 0.075 });
    for (const [t, i] of YAN) b.ekle(boru([[-0.055, -0.012, 0.0], [-0.01, 0.022, -0.012], [0.04, 0.012, -0.004], [0.062, -0.014, 0.012]], q => 0.0095 * (1.1 - q * 0.75), { boy: 12, cev: 7 }), { k: K['kas' + t], renk: 0x3a1420, oz: [0.5, 0, 0, D.kil], m: Y([0.09 * i, 0.75, -0.184], [0, 0, 0], [i, 1, 1]) });
    b.ekle(top(0.024, 14, 10), { k: K.burun, renk: 0xf2bfa2, oz: [0.24, 0, 0, 0], m: Y([0, 0.592, -0.212], [0, 0, 0], [1, 0.85, 0.9]) });
    agiz(b, ol, { dudak: 0.0195, dudakRenk: 0xd3112f, dudakOz: [0.12, 0, 0, 0], disBoy: 0.3, disSay: 6, dudakSekil: a => (Math.sin(a) > 0 ? 1 + 0.32 * Math.exp(-3 * ((a - PI / 2) / 0.45 - 0.95) ** 2) + 0.32 * Math.exp(-3 * ((a - PI / 2) / 0.45 + 0.95) ** 2) - 0.12 : 1.18) });
    b.ekle(top(0.0085, 8, 6), { k: K.bas, renk: 0x2a0f12, oz: PARLAK, m: Y([0.093, 0.522, ol.yuz(0.093, 0.522) + 0.002]) }); // ben
    // inci kolye
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, d = 0.5 - 0.5 * Math.sin(a + 0) * 1; b.ekle(top(0.0125 + 0.004 * d, 9, 7), { k: K.govde, renk: 0xfdf3ec, oz: [0.12, 0.12, 0, 0], m: Y([Math.cos(a) * (0.122 + d * 0.028), 0.405 - d * 0.052, Math.sin(a) * (0.122 + d * 0.03)]) }); }
    bacaklar(b, ol, { renk: 0xf0d0b4, r: 0.026, oz: [0.35, 0, 0, 0] });
    kollar(b, ol, { kolRenk: 0xf6dcc0, kolOz: [0.3, 0, 0, 0], kolR: 0.0215, eldiven: 0xc4183f, eldivenKoyu: 0x3a0412, dikis: R_PIRINC, manset: 0xf6efe8, mansetOz: [0.9, 0, 0, D.kopuk] });
  },
  ayakkabi: [{ tip: 'topuk', renk: 0xb01030, taban: 0x1a0a0c }, { tip: 'topuk', renk: 0xff5aa0, taban: 0xfff3f3 }, { tip: 'topuk', renk: 0xcfd9ea, taban: N_MAC, oz: [0.1, 0.9, 0, 0] }],
  giydir: [
    (b, ol) => { // kürk yaka, tüylü küçük şapka
      for (let i = 0; i < 17; i++) { const a = -PI / 2 + 0.55 + i / 16 * (PI * 2 - 1.1), d = 0.5 - 0.5 * Math.sin(a); b.ekle(top(0.052 - 0.006 * Math.abs(Math.cos(i * 2.1)), 11, 8), { k: K.govde, renk: i % 2 ? 0x5a3520 : 0x6d4428, oz: [0.95, 0, 0, D.kurk], m: Y([Math.cos(a) * 0.168, 0.428 - d * 0.03, Math.sin(a) * 0.155]) }); }
      b.ekle(top(0.034, 14, 10), { k: K.govde, renk: R_PIRINC, oz: PIRINC, m: Y([0, 0.372, -0.178], [0, 0, 0], [1, 1.1, 0.5]) }); b.ekle(top(0.02, 12, 8), { k: K.govde, renk: 0x1f8a5a, oz: [0.05, 0.1, 0.02, 0], m: Y([0, 0.372, -0.193], [0, 0, 0], [1, 1.1, 0.7]) });
      const M = Y([0.115, 1.0, -0.135], [-0.5, 0, -0.45]), m = q => new THREE.Matrix4().multiplyMatrices(M, q);
      b.ekle(torna([[0.0, 0.0], [0.135, 0.0], [0.145, 0.007], [0.135, 0.015], [0.088, 0.018], [0.086, 0.06], [0.078, 0.078], [0.05, 0.085], [0, 0.085]], 28, 2), { k: K.sapka, renk: 0x23242e, oz: [0.9, 0, 0, D.kumas], m: M });
      b.ekle(torna([[0.091, 0.018], [0.0925, 0.03], [0.09, 0.043]], 28, 2), { k: K.sapka, renk: 0xc4183f, oz: [0.4, 0, 0, 0], m: M });
      for (const [ax, s, c] of [[0, 1, 0xf6efe0], [0.4, 0.8, 0xc4183f]]) { const g = boru([[0, 0, 0], [0.02, 0.08, 0.01], [0.07, 0.15, 0.03], [0.14, 0.165, 0.05], [0.165, 0.13, 0.055]], q => 0.034 * Math.sin(Math.min(1, q * 0.9 + 0.1) * PI) ** 0.6 + 0.004, { boy: 14, cev: 8, yas: 0.35 }); b.ekle(g, { k: (x, y, z, i) => { const t = ss(1.06, 1.16, y); return [K.sapka, 1 - t, K.sapUc, t]; }, renk: c, oz: [0.8, 0, 0, D.kil], m: m(Y([0.06, 0.05, 0.05], [0, -ax - 0.5, 0], s)) }); }
      b.ekle(top(0.022, 12, 8), { k: K.sapka, renk: R_PIRINC, oz: PIRINC, m: m(Y([0.07, 0.04, 0.045])) });
      return [0.16, 1.05, -0.12];
    },
    (b, ol) => { // bigudiler, kedi gözlüğü, önlük
      for (const [x, y, z, ry, c] of [[0.0, 0.995, -0.262, 0, 0xff5aa0], [0.232, 0.98, -0.125, 1.0, 0x35c9ff], [-0.232, 0.985, -0.125, -1.0, 0xffc23c], [0.0, 1.13, -0.115, 0, 0x35c9ff], [0.175, 0.99, 0.2, 2.3, 0xff5aa0], [-0.175, 0.99, 0.2, -2.3, 0xffc23c]]) bigudi(b, [x, y, z], ry, c, y > 1.1 ? K.z2 : K.z1);
      gozluk(b, K.sapka, Y([0, 0.89, -0.278], [-0.12, 0, 0]), 0.125, 0xe21a5a, 0x6a2a7a);
      onluk(b, { y0: 0.375, y1: 0.12, w0: 0.1, w1: 0.165, renk: 0xe84a90, z: (x, y, v) => -Math.sqrt(Math.max(0.001, (0.150 + 0.075 * ss(0, 0.45, v)) ** 2 - x * x * 0.9)) });
      papyon(b, K.govde, [0, 0.385, -0.152], 0.72, 0xe84a90);
    },
    (b, ol) => { // köpükte neon, yörüngede hologram taç
      neon(b, K.z2, Y([0.0, 1.06, 0.0], [PI / 2 - 0.1, 0.12, 0]), 0.172, 0.0095, N_CAM);
      for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.3, h = 0.055 + 0.045 * Math.cos((i - 3) * 0.6); b.ekle(new THREE.OctahedronGeometry(0.02, 0), { k: K.sapka, renk: i % 2 ? N_CAM : N_MAC, oz: [0.1, 0, 0.35, 0], m: Y([Math.cos(a) * 0.325, 0.945 + h, Math.sin(a) * 0.325], [0, -a, 0], [0.7, 1.9, 0.7]) }); }
      b.ekle(boru([-3, -2, -1, 0, 1, 2, 3].map(i => { const a = -PI / 2 + i * 0.33; return [Math.cos(a) * 0.32, 0.95 + 0.03 * Math.cos(i * 0.6), Math.sin(a) * 0.32]; }), 0.0095, { boy: 26, cev: 7 }), { k: K.sapka, renk: 0xe9eef4, oz: KROM });
      anten(b, [0.075, 1.17, 0], 0.09, N_LIM, 0.03);
      neon(b, K.kalca, Y([0, 0.262, 0], [PI / 2, 0, 0]), 0.208, 0.0075, N_CAM); neon(b, K.govde, Y([0, 0.4, 0], [PI / 2, 0, 0]), 0.112, 0.0075, N_MAC);
      for (const [t, i] of YAN) { neon(b, K['ay' + t], Y([0.075 * i, 0.012, -0.05], [PI / 2, 0, 0], [0.62, 1, 1]), 0.082, 0.009, N_MAC); b.ekle(simit(0.03, 0.006, 16, 6), { k: K.bas, renk: N_CAM, oz: [0.3, 0, 0.5, 0], m: Y([i * 0.232, 0.55, -0.02], [0, PI / 2, 0]) }); }
      bileklik(b, ol, N_CAM);
      return [0.075, 1.18, 0];
    }],
};
function bigudi(b, p, ry, renk, k) {
  const M = Y(p, [0, -ry, 0]), m = q => new THREE.Matrix4().multiplyMatrices(M, q);
  const P = [[0, -0.056], [0.024, -0.056], [0.033, -0.05], [0.034, -0.044]]; for (let i = -1.5; i <= 1.5; i++) P.push([0.034, i * 0.023 - 0.009], [0.041, i * 0.023]); P.push([0.034, 0.044], [0.033, 0.05], [0.024, 0.056], [0, 0.056]);
  const L = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 10); b.ekle(L, { k, renk, oz: [0.3, 0, 0, 0], m: m(Y([0, 0, 0], [0, 0, PI / 2])) });
  b.ekle(boru([[-0.05, 0.03, -0.022], [0, 0.036, -0.03], [0.05, 0.03, -0.022]], 0.0055, { boy: 6, cev: 5 }), { k, renk: 0xffffff, oz: PARLAK, m: m(Y()) });
}

// =====================================================================================
//  FÖN FİKRET
// =====================================================================================
const fonBas = birles(0.06, kes(0.09, elips(0, 0.775, 0.0, 0.262, 0.236, 0.3), (x, y, z) => Math.abs(z - 0.01) - 0.225));
const fonGobek = birles(0.09, elips(0, 0.375, -0.02, 0.205, 0.185, 0.2), elips(0, 0.5, 0, 0.125, 0.11, 0.125));
const fon = {
  olcu: { kalcaY: 0.24, govdeY: 0.36, basY: 0.57, gec: [0.24, 0.38, 0.5, 0.58], omuz: [0.165, 0.46, 0.0], kolA: 0.115, kolB: 0.115, bacX: 0.098, ayakX: 0.105, bacA: 0.07, ayakOlc: 1.12, elOlc: 1.18,
    goz: [0.09, 0.872, -0.178], gozR: 0.082, gozOlc: [1, 1.12, 0.72], kas: [0.09, 0.985, -0.17], agizH: 0.74, tasY: 1.1, agiz: { y: 0.675, w: 0.092 }, burun: [0, 0.777, -0.2], biyik: [0, 0.75, -0.2], sapka: [0, 0.985, 0.02], kablo: [0, 0.3, 0.17], portreY: 0.77, portreB: 0.76,
    ruh: { kapak: 0.02, aci: 0, kasAci: -0.12, gulus: 0.95, ag: 0.3 } },
  yap(b, ol) {
    const og = omurga(ol.gec);
    kilEkle(b, fonBas, [-0.29, 0.5, -0.26, 0.29, 1.03, 0.28], 0.042, { k: K.bas, renk: 0x2fbfa0, oz: [0.17, 0, 0, 0], kuytuGuc: 0.15 });
    kilEkle(b, fonGobek, [-0.23, 0.17, -0.25, 0.23, 0.64, 0.2], 0.04, { k: og, renk: 0xf5e6c4, oz: [0.24, 0, 0, 0], kuytuGuc: 0.35, koyu: 0x7a4a20 });
    // boyunluk ve krom kaput süsü
    b.ekle(torna([[0.12, 0.535], [0.146, 0.538], [0.15, 0.55], [0.138, 0.56], [0.138, 0.568], [0.148, 0.578], [0.14, 0.592]], 30, 2), { k: K.govde, renk: R_KROM, oz: KROM });
    for (const s of [1, -1]) for (const j of [0, 1, 2]) { const y = 0.8 - j * 0.034, L = []; for (let q = 0; q <= 5; q++) { const z = -0.045 + j * 0.025 + q * 0.044; let x = 0.5; for (let n = 0; n < 40; n++) x -= fonBas(x, y, z) * 0.8; L.push([s * (x + 0.005), y, z]); } b.ekle(boru(L, q => 0.0125 * (0.35 + 0.65 * Math.sin((q * 0.8 + 0.2) * PI)), { boy: 12, cev: 7 }), { k: K.bas, renk: R_KROM, oz: KROM }); }
    b.ekle(boru([[0, 0.985, -0.17], [0, 1.013, -0.09], [0, 1.018, 0.04], [0, 0.995, 0.15], [0, 0.94, 0.225]], q => 0.021 * (0.55 + 0.45 * Math.sin(q * PI)), { boy: 20, cev: 9, yas: 1.1 }), { k: K.bas, renk: R_KROM, oz: KROM });
    // arka emiş ızgarası
    b.ekle(torna([[0.19, 0], [0.2, 0.01], [0.195, 0.028], [0.17, 0.04], [0.165, 0.03]], 34, 2), { k: K.bas, renk: R_KROM, oz: KROM, m: Y([0, 0.775, 0.215], [PI / 2, 0, 0]) });
    b.ekle(new THREE.CircleGeometry(0.17, 30), { k: K.bas, renk: 0x0d1c1a, oz: LASTIK, m: Y([0, 0.775, 0.236]) });
    for (const r of [0.135, 0.1, 0.066]) b.ekle(simit(r, 0.0105, 30, 6), { k: K.bas, renk: R_KROM, oz: KROM, m: Y([0, 0.775, 0.247 + (0.135 - r) * 0.18]) });
    for (let i = 0; i < 3; i++) b.ekle(new THREE.CapsuleGeometry(0.008, 0.3, 1, 6), { k: K.bas, renk: R_KROM, oz: KROM, m: Y([0, 0.775, 0.245], [0, 0, i * PI / 3 + PI / 6]) });
    b.ekle(top(0.036, 16, 10), { k: K.bas, renk: 0xe8483a, oz: PARLAK, m: Y([0, 0.775, 0.26], [0, 0, 0], [1, 1, 0.55]) });
    // üfleyen hortum burun
    const m = Y([0, 0.766, -0.195], [-PI / 2 + 0.1, 0, 0]);
    b.ekle(torna([[0.086, 0.0], [0.084, 0.02], [0.07, 0.035], [0.058, 0.06], [0.052, 0.115], [0.056, 0.165], [0.068, 0.2], [0.079, 0.215], [0.083, 0.226], [0.077, 0.236], [0.066, 0.23], [0.052, 0.19], [0.044, 0.13]], 28, 2), { k: K.burun, renk: R_KROM, oz: KROM, m });
    b.ekle(simit(0.062, 0.011, 26, 7), { k: K.burun, renk: 0xe8483a, oz: PARLAK, m: new THREE.Matrix4().multiplyMatrices(m, Y([0, 0.05, 0], [PI / 2, 0, 0])) });
    b.ekle(new THREE.CircleGeometry(0.05, 20), { k: K.burun, renk: 0xff5a1c, oz: [0.6, 0, 0.10, 0], m: new THREE.Matrix4().multiplyMatrices(m, Y([0, 0.14, 0], [-PI / 2, 0, 0])) });
    for (const r of [0.018, 0.034]) b.ekle(simit(r, 0.0035, 18, 5), { k: K.burun, renk: 0xffb03c, oz: [0.4, 0, 0.35, 0], m: new THREE.Matrix4().multiplyMatrices(m, Y([0, 0.152, 0], [PI / 2, 0, 0])) });
    gozler(b, ol, { iris: 0x3a7bd6, kapak: 0x28a88c, kenarRenk: 0x0f4a3e });
    for (const [t, i] of YAN) {
      b.ekle(boru([[-0.052, -0.008, 0], [-0.015, 0.018, -0.008], [0.03, 0.014, -0.004], [0.058, -0.014, 0.01]], q => 0.0175 * Math.sin((q * 0.8 + 0.13) * PI), { boy: 12, cev: 8, yas: 0.8 }), { k: K['kas' + t], renk: 0x5a3018, oz: [0.6, 0, 0, D.kil], m: Y([0.092 * i, 0.985, -0.155], [0, 0, 0], [i, 1, 1]) });
      b.ekle(top(0.042, 14, 9), { k: K['ag' + t], renk: 0xff8f7a, oz: [0.35, 0, 0, 0], m: Y([0.148 * i, 0.715, ol.yuz(0.148, 0.715) + 0.012], [0, -i * 0.5, 0], [1, 0.8, 0.5]) }); // yanak
    }
    agiz(b, ol, { dudak: 0.0115, dudakRenk: 0x177d66, disBoy: 0.34, disSay: 8 });
    // göbekteki sürgülü düğme
    const gz = yuzeyBul(fonGobek);
    b.ekle(new THREE.CapsuleGeometry(0.026, 0.062, 5, 16), { k: K.govde, renk: R_KROM, oz: KROM, m: Y([0, 0.415, gz(0, 0.415) + 0.012], [0.2, 0, 0], [1, 1, 0.7]) });
    b.ekle(new THREE.CapsuleGeometry(0.0145, 0.052, 4, 12), { k: K.govde, renk: 0x17201e, oz: LASTIK, m: Y([0, 0.415, gz(0, 0.415) - 0.001], [0.2, 0, 0], [1, 1, 0.6]) });
    b.ekle(top(0.0185, 14, 10), { k: K.govde, renk: 0xe8483a, oz: PARLAK, m: Y([0, 0.436, gz(0, 0.436) - 0.008], [0, 0, 0], [1, 0.9, 1]) });
    // kablo kuyruk ve fiş
    const [kx, ky, kz] = ol.kablo, u = 0.075;
    b.ekle(torna([[0.032, 0], [0.034, 0.015], [0.022, 0.03], [0.02, 0.045]], 14, 2), { k: K.kalca, renk: 0x26201f, oz: LASTIK, m: Y([kx, ky, kz - 0.005], [PI / 2, 0, 0]) });
    b.ekle(boru([0, 1, 2, 3, 4, 5, 6].map(i => [kx, ky, kz + 0.02 + i * u]), 0.0145, { boy: 42, cev: 8 }), { k: (x, y, z) => { const f = Math.max(0, (z - kz - 0.02) / u), i = Math.min(5, Math.floor(f)), t = f - i; return i === 5 ? [K.z6, 1] : [K.z1 + i, 1 - t, K.z1 + i + 1, t]; }, renk: 0x26201f, oz: LASTIK });
    const fz = kz + 0.02 + 6 * u;
    b.ekle(torna([[0.012, -0.03], [0.02, -0.025], [0.024, -0.005], [0.042, 0.012], [0.045, 0.045], [0.04, 0.056], [0, 0.058]], 18, 2), { k: K.z7, renk: 0xe8483a, oz: EMAYE, m: Y([kx, ky, fz], [PI / 2, 0, 0], [1.15, 1, 0.75]) });
    for (const i of [1, -1]) b.ekle(new THREE.CapsuleGeometry(0.0075, 0.04, 3, 8), { k: K.z7, renk: R_PIRINC, oz: PIRINC, m: Y([kx + i * 0.022, ky, fz + 0.078], [PI / 2, 0, 0]) });
    bacaklar(b, ol, { renk: 0x2a2326, r: 0.03 });
    kollar(b, ol, { kolRenk: 0x2fbfa0, kolOz: [0.3, 0, 0, 0], kolR: 0.0265, omuzRenk: 0xdfe6ea });
  },
  ayakkabi: [{ tip: 'rugan', renk: 0x5a2c12, burun: 0xefe0c0, taban: 0x24140c, bagcik: 0xefe0c0 }, { tip: 'spor', renk: 0xe8483a, burun: 0xfbf6ea, taban: 0xfbf6ea, serit: 0xffffff, oz: [0.45, 0, 0, 0] }, { tip: 'spor', renk: 0xf2f5fa, burun: 0xf2f5fa, taban: 0x33405c, bagcik: N_LIM, oz: [0.2, 0, 0, 0] }],
  giydir: [
    (b, ol) => { // kalpak, yelek, köstek
      const M = Y([0.0, 0.985, 0.055], [0.06, 0, 0.12]);
      b.ekle(torna([[0.09, 0], [0.142, 0.004], [0.158, 0.035], [0.156, 0.09], [0.15, 0.135], [0.125, 0.158], [0.06, 0.15], [0, 0.148]], 28, 3), { k: K.sapka, renk: 0x241b19, oz: [0.95, 0, 0, D.kurk], m: M });
      b.ekle(top(0.03, 16, 8), { k: K.sapka, renk: R_PIRINC, oz: PIRINC, m: new THREE.Matrix4().multiplyMatrices(M, Y([0, 0.08, -0.156], [0, 0, 0], [1, 1, 0.4])) });
      const f = yelek(b, ol, fonGobek, { renk: 0x7a2f1c, yaka: 0xb5552a, y0: 0.298, y1: 0.512, yv: 0.395, ac: 0.75, h: 0.036 }), k = og2(ol);
      for (const y of [0.385, 0.35, 0.318]) b.ekle(top(0.0125, 12, 8), { k, renk: R_PIRINC, oz: PIRINC, m: Y([0.04, y, f(0.04, y) - 0.003], [0, 0, 0], [1, 1, 0.6]) });
      zincir(b, k, [[0.045, 0.352], [0.075, 0.325], [0.108, 0.33], [0.13, 0.356]].map(([x, y]) => [x, y, f(x, y) - 0.007]), 0.0088);
      papyon(b, K.govde, [0, 0.512, f(0, 0.505) - 0.004], 0.74, 0x14212e);
    },
    (b, ol) => { // ters kep + önlük
      kep(b, [0, 0.975, 0.045], 0.178, [-0.05, 0, 0.06], 0xe8483a, 0xe8483a);
      const s = yuzeyBul(fonGobek);
      onluk(b, { y0: 0.5, y1: 0.16, w0: 0.105, w1: 0.17, renk: 0x2453b8, z: (x, y, v) => Math.min(s(x, Math.max(y, 0.35)) - 0.016, -0.05) });
      b.ekle(boru([[-0.1, 0.498, -0.105], [-0.135, 0.525, -0.02], [-0.1, 0.545, 0.1], [0.1, 0.545, 0.1], [0.135, 0.525, -0.02], [0.1, 0.498, -0.105]], 0.0095, { boy: 26, cev: 6 }), { k: K.govde, renk: 0x2b4c9b, oz: KUMAS });
    },
    (b, ol, c) => {
      vizor(b, c, { y: 0.885, w: 0.232, h: 0.088, z: -0.262, kav: 1.5, renk: N_LIM });
      anten(b, [0.13, 0.965, 0.03], 0.12, N_TUR, 0.03);
      neon(b, K.bas, Y([0, 0.775, 0.246]), 0.183, 0.0085, N_TUR); neon(b, K.govde, Y([0, 0.565, 0], [PI / 2, 0, 0]), 0.146, 0.0075, N_LIM);
      const gz = yuzeyBul(fonGobek); b.ekle(boru([[-0.13, 0.33], [-0.07, 0.29], [0, 0.275], [0.07, 0.29], [0.13, 0.33]].map(([x, y]) => [x, y, gz(x, y) - 0.002]), 0.008, { boy: 18, cev: 6 }), { k: og2(ol), renk: N_LIM, oz: [0.3, 0, 0.5, 0] });
      hover(b, ol, N_LIM); bileklik(b, ol, N_TUR);
      return [0.13, 0.975, 0.03];
    }],
};
const og2 = ol => omurga(ol.gec);
/** Gövdeye oturan yelek: şişirilmiş SDF, önü V açık, kenarları biyeli. */
function yelek(b, ol, sdf, { renk, yaka, y0, y1, yv, ac, h }) {
  const k = omurga(ol.gec), dis = (x, y, z) => sdf(x, y, z) - 0.014, f = yuzeyBul(dis), vx = y => 0.016 + Math.max(0, y - yv) * ac;
  kilEkle(b, kes(0.008, dis, (x, y, z) => Math.max(y - y1, y0 - y, z < -0.02 ? (vx(y) - Math.abs(x)) * 0.75 : -1)), [-0.25, y0 - 0.02, -0.26, 0.25, y1 + 0.02, 0.22], h, { k, renk, oz: [0.75, 0, 0, D.kumas], kuytuGuc: 0 });
  // kenar biyesi: V'den aşağı, etekten arkaya, geri V'ye
  const cev = y => { const L = [], x0 = vx(y), a0 = Math.atan2(x0, -f(x0, y)); for (let i = 0; i <= 18; i++) { const a = a0 + (PI * 2 - 2 * a0) * i / 18, s = Math.sin(a), c = -Math.cos(a); let r = 0.4; for (let n = 0; n < 50; n++) r -= dis(s * r, y, c * r) * 0.7; L.push([s * r, y, c * r]); } return L; };
  for (const [y, r] of [[y0, 0.0085], [y1, 0.0075]]) b.ekle(boru(cev(y), r, { boy: 46, cev: 7 }), { k, renk: yaka, oz: KUMAS });
  for (const [, i] of YAN) { const L = []; for (let q = 0; q <= 5; q++) { const y = y0 + (y1 - y0) * q / 5; L.push([vx(y) * i, y, f(vx(y), y) - 0.001]); } b.ekle(boru(L, q => 0.0085 + 0.0085 * ss(0.35, 0.8, q), { boy: 14, cev: 7 }), { k, renk: yaka, oz: KUMAS }); }
  return f;
}

// =====================================================================================
//  TARAK TARIK
// =====================================================================================
const tarakGov = birles(0.05, kutu(0, 0.545, 0, 0.17, 0.185, 0.052, 0.05), kutu(0, 0.725, 0, 0.212, 0.04, 0.046, 0.04));
const DISLER = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const tarak = {
  olcu: { kalcaY: 0.36, govdeY: 0.46, basY: 0.56, gec: [0.36, 0.48, 0.48, 0.6], omuz: [0.168, 0.475, 0.0], kolA: 0.15, kolB: 0.14, bacX: 0.075, ayakX: 0.085, bacA: 0.145, ayakOlc: 1.18, elOlc: 1.1,
    goz: [0.083, 0.635, -0.047], gozR: 0.086, gozOlc: [1, 1.08, 0.72], kas: [0.085, 0.75, -0.07], agizH: 1.0, tasY: 1.12, agiz: { y: 0.488, w: 0.075 }, burun: [0, 0.575, -0.055], biyik: [0, 0.5, -0.05], sapka: [0, 0.79, 0], zincir: [[0.07, 0.88, 0], [0.09, 0.95, 0], [0.1, 1.02, 0]], portreY: 0.76, portreB: 0.82,
    ruh: { kapak: 0.52, aci: -0.18, kasAci: -0.25, gulus: 0.55, ag: 0.24 } },
  yap(b, ol) {
    const og = omurga(ol.gec);
    kilEkle(b, tarakGov, [-0.23, 0.34, -0.07, 0.23, 0.79, 0.07], 0.0275, { k: og, renk: 0xf0a01e, oz: [0.14, 0, 0, D.baga], kuytuGuc: 0.1 });
    for (const d of DISLER) {
      const x = d * 0.0482, kirik = d === -1 ? 0.045 : d === 2 ? 0.07 : 0, h = kirik || 0.355 - Math.abs(d) * 0.006, r = Math.abs(d) === 4 ? 0.0215 : 0.0165;
      const s = (X, yy, Z) => { const t = Math.min(1, Math.max(0, (yy - 0.73) / h)), R = r * (1 - t * 0.42), ky = 0.73 + t * h; return (Math.hypot(X - x, yy - ky, Z * 0.62) - R) * 0.8 + (kirik ? 0 : 0); };
      const f = kirik ? kes(0.004, s, (X, yy, Z) => yy - (0.73 + h) + (X - x) * 0.8 * Math.sign(d)) : s;
      b.ekle(boru([[x, 0.735, 0], [x, 0.735 + h * 0.5, 0], [x, 0.735 + h, 0]], q => r * (1 - q * 0.36) * (q > 0.92 ? (kirik ? 0.9 : 0.72) : 1), { boy: kirik ? 4 : 8, cev: 10 }), { k: (X, yy) => { const t = ss(0.78, 1.12, yy); return [K.bas, 1 - t, K.ek, t]; }, renk: 0xf0a01e, oz: [kirik ? 0.5 : 0.14, 0, 0, D.baga], m: Y([0, 0, 0], [0, 0, 0], [1, 1, 1]) });
      if (!kirik) b.ekle(top(r * 0.47 * 1.0, 8, 6), { k: K.bas, renk: 0xf0a01e, oz: [0.14, 0, 0, D.baga], m: Y([x, 0.735 + h, 0]) });
    }
    // dişe takılmış saç yumağı
    for (const [a, u, z, kv, r] of [[-0.55, 0.2, 0.02, -1, 0], [-0.28, 0.27, -0.012, -1, 1], [-0.05, 0.3, 0.014, 1, 0], [0.2, 0.27, -0.02, 1, 1], [0.42, 0.22, 0.01, 1, 0], [0.05, 0.2, -0.045, -1, 0], [0.12, 0.2, 0.045, 1, 1]]) {
      const S = Math.sin(a), H = Math.cos(a) * u, x = 0.097;
      b.ekle(boru([[x, 0.745, z * 0.4], [x + S * u * 0.25 - kv * 0.012, 0.75 + H * 0.35, z], [x + S * u * 0.6 + kv * 0.01, 0.75 + H * 0.72, z], [x + S * u + kv * 0.03, 0.75 + H * 0.98, z * 1.3], [x + S * u + kv * 0.066, 0.75 + H * 0.93, z * 1.4], [x + S * u + kv * 0.066, 0.75 + H * 0.8, z * 1.4]], q => 0.021 * (0.75 + 0.35 * Math.sin(q * PI)) * (1 - q * q * 0.82), { boy: 26, cev: 9 }), { k: (X, yy) => { const p = ss(0.82, 0.95, yy), q = ss(0.95, 1.05, yy); return [K.bas, 1 - p, K.z1, p * (1 - q), K.z2, q]; }, renk: r ? 0x8a4a22 : 0x4a2512, oz: [0.45, 0, 0, D.kil] });
    }
    gozler(b, ol, { iris: 0x4c8f3a, kapak: 0xd98612, kenarRenk: 0x5a2c08, irisAci: 0.52 });
    kilEkle(b, birles(0.035, kapsul([0, 0.606, -0.05], [0, 0.56, -0.1], 0.02, 0.034), elips(0, 0.553, -0.115, 0.036, 0.032, 0.034)), [-0.06, 0.5, -0.17, 0.06, 0.645, -0.02], 0.0175, { k: K.burun, renk: 0xf7b445, oz: [0.2, 0, 0, 0], kuytuGuc: 0.2, koyu: 0x7a3a08 });
    for (const [t2, i] of YAN) b.ekle(boru([[-0.045, 0, 0], [0, 0.016, -0.01], [0.048, 0.004, 0]], q => 0.0165 * Math.sin((q * 0.84 + 0.08) * PI), { boy: 10, cev: 8 }), { k: K['kas' + t2], renk: 0x4a2814, oz: [0.6, 0, 0, D.kil], m: Y([0.087 * i, 0.757, -0.066], [0, 0, 0], [i, 1, 1]) });
    agiz(b, ol, { dudak: 0.0115, dudakRenk: 0xb55f0c, disler: [[-0.36, -0.05, 0.62], [0.07, 0.38, 0.56]] });
    bacaklar(b, ol, { renk: 0xe08f18, r: 0.0205, oz: [0.3, 0, 0, 0] });
    kollar(b, ol, { kolRenk: 0xe08f18, kolOz: [0.3, 0, 0, 0], kolR: 0.0205 });
  },
  ayakkabi: [{ tip: 'rugan', renk: 0x2f4a3a, burun: 0x1e2f26, taban: 0x1a120c, bagcik: 0xd9b060 }, { tip: 'spor', renk: 0x2f9be0, burun: 0xfaf7ee, taban: 0xfaf7ee, serit: 0xffd23c, oz: [0.5, 0, 0, 0] }, { tip: 'spor', renk: 0x3a2b5e, burun: 0x6a4fb0, taban: 0xe9eef4, bagcik: N_MAC, oz: [0.22, 0.2, 0, 0] }],
  giydir: [
    (b, ol) => { // dişlere geçmiş fes, yelek, kravat
      const uc = fes(b, [-0.135, 0.985, 0], 0.088, [0.05, 0, 0.3], 0xa81c50);
      const k = og2(ol), f = yelek(b, ol, tarakGov, { renk: 0x2c6a50, yaka: 0xd9a441, y0: 0.366, y1: 0.436, yv: 0.375, ac: 1.0, h: 0.026 });
      kostek(b, K.on, [0.1, 0.302, -0.08], 0.036); zincir(b, K.kalca, [[0.03, 0.392], [0.062, 0.366], [0.1, 0.35]].map(([x, y]) => [x, y, -0.08]), 0.0088);
      return uc.toArray();
    },
    (b, ol) => { // dişlerin deldiği kep, kulaklık, önlük
      kep(b, [-0.12, 0.965, 0.0], 0.112, [0.1, 0, 0.3], 0xd8222a, 0xf6f1e6);
      for (const [, i] of YAN) { b.ekle(new THREE.CylinderGeometry(0.052, 0.058, 0.04, 18), { k: K.bas, renk: 0x23262e, oz: PARLAK, m: Y([0.238 * i, 0.665, 0], [0, 0, PI / 2]) }); b.ekle(simit(0.045, 0.019, 20, 8), { k: K.bas, renk: 0x3a3f4c, oz: [0.7, 0, 0, D.deri], m: Y([0.222 * i, 0.665, 0], [0, PI / 2, 0]) }); b.ekle(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16), { k: K.bas, renk: 0xffd23c, oz: PARLAK, m: Y([0.26 * i, 0.665, 0], [0, 0, PI / 2]) }); }
      b.ekle(boru([[-0.24, 0.69, 0.01], [-0.225, 0.77, 0.055], [-0.1, 0.795, 0.075], [0, 0.8, 0.078], [0.1, 0.795, 0.075], [0.225, 0.77, 0.055], [0.24, 0.69, 0.01]], 0.0125, { boy: 34, cev: 8, yas: 1.5 }), { k: K.bas, renk: 0x23262e, oz: PARLAK });
      onluk(b, { y0: 0.425, y1: 0.18, w0: 0.115, w1: 0.145, renk: 0x2f9be0, z: (x, y, v) => -0.072 - 0.014 * v + x * x * 0.9 });
      b.ekle(boru([[-0.112, 0.42, -0.066], [-0.178, 0.425, -0.02], [-0.183, 0.425, 0.035], [0, 0.42, 0.08], [0.183, 0.425, 0.035], [0.178, 0.425, -0.02], [0.112, 0.42, -0.066]], 0.0085, { boy: 34, cev: 6 }), { k: og2(ol), renk: 0x2b4c9b, oz: KUMAS });
    },
    (b, ol, c) => { // diş uçları ışıklı ekolayzır
      for (const d of DISLER) if (d !== -1 && d !== 2) { const x = d * 0.0482, y = 1.09 - Math.abs(d) * 0.006, C = [N_CAM, N_MAC, N_LIM][(d + 8) % 3]; b.ekle(top(0.0165, 12, 8), { k: K.ek, renk: C, oz: [0.3, 0, 0.55, 0], m: Y([x, y + 0.004, 0], [0, 0, 0], [1, 1.35, 1]) }); }
      vizor(b, c, { y: 0.645, w: 0.222, h: 0.085, z: -0.152, kav: 1.35, renk: N_MAC });
      neon(b, K.kalca, Y([0, 0.4, 0], [PI / 2, 0, 0], [0.178, 0.062, 0.062]), 1, 0.12, N_MAC);
      hover(b, ol, N_MAC); bileklik(b, ol, N_CAM);
    }],
};

export const MODEL = { makas, firca, fon, tarak };
makas.olcu.yuz = yuzeyBul(makasGov); firca.olcu.yuz = yuzeyBul(fircaKafa); fon.olcu.yuz = yuzeyBul(fonBas); tarak.olcu.yuz = yuzeyBul(tarakGov);

/** Kemiklerin bağlama duruşundaki yerleri (model uzayı). */
export function kemikYerleri(ol) {
  const p = { ezme: [0, 0, 0], kalca: [0, ol.kalcaY, 0], govde: [0, ol.govdeY, 0], bas: [0, ol.basY, 0], burun: ol.burun, sapka: ol.sapka, ek: [0, 0.75, 0], on: [0, ol.kalcaY + 0.06, -0.05] };
  const ag = ol.agiz, z = ol.yuz(0, ag.y); p.agU = p.agA = [0, ag.y, z]; p.agR = [ag.w, ag.y, ol.yuz(ag.w, ag.y)]; p.agL = [-ag.w, ag.y, p.agR[2]];
  for (const [t, i] of YAN) {
    const ay = v => [v[0] * i, v[1], v[2]], yx = ol.omuz, a = ol.kolA, bb = ol.kolB, e = ol.elOlc || 1;
    p['goz' + t] = p['beb' + t] = p['ust' + t] = p['alt' + t] = ay(ol.goz); p['kas' + t] = ay(ol.kas); p['biy' + t] = ay(ol.biyik);
    p['kol' + t] = ay(yx); p['on' + t] = ay([yx[0], yx[1] - a, yx[2]]); p['el' + t] = ay([yx[0], yx[1] - a - bb, yx[2]]); p['par' + t] = ay([yx[0], yx[1] - a - bb - 0.078 * e, yx[2]]);
    p['bac' + t] = ay([ol.bacX, ol.kalcaY, 0]); p['bal' + t] = ay([ol.bacX, ol.kalcaY - ol.bacA, 0]); p['ay' + t] = ay([ol.bacX, 0.075, 0]);
  }
  p.sapUc = [ol.sapka[0], ol.sapka[1] + 0.1, ol.sapka[2]];
  for (let i = 1; i <= 7; i++) p['z' + i] = ol.kablo ? [ol.kablo[0], ol.kablo[1], ol.kablo[2] + 0.02 + (i - 1) * 0.075] : ol.zincir ? ol.zincir[Math.min(i, 3) - 1] : [0, ol.sapka[1], 0];
  return p;
}
const _on = new Map();
/** Paylaşılan geometriler: gövde (id) ve kılık (id, era). */
export function geometri(id, era) {
  const m = MODEL[id], ol = m.olcu, ad = id + era;
  if (!_on.has(id)) { const b = new Kalip(); m.yap(b, ol); _on.set(id, b.bitir()); }
  if (!_on.has(ad)) {
    const b = new Kalip(), c = new Kalip(); ayakkabilar(b, ol, m.ayakkabi[era]); const uc = m.giydir[era](b, ol, c) || null;
    _on.set(ad, { uc, opak: b.bitir(), cam: c.bos ? null : c.bitir() });
  }
  return { govde: _on.get(id), kilik: _on.get(ad).opak, cam: _on.get(ad).cam, uc: _on.get(ad).uc };
}
export function geometriBosalt() { for (const g of _on.values()) { if (g.dispose) g.dispose(); else { g.opak.dispose(); g.cam?.dispose(); } } _on.clear(); }
