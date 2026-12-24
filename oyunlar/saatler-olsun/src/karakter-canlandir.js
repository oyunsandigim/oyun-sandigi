// Katmanlı, yaylı, kare başına çöp üretmeyen karakter canlandırması.
import * as THREE from 'three';
import { KEMIK, K, ANNE, MODEL, kemikYerleri } from './karakter-model.js';

const { sin, cos, abs, min, max, PI, sqrt, exp } = Math;
const TAU = PI * 2, kis = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = kis((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ara = (a, b, t) => a + (b - a) * t;
const vur = (t, a, b, k = 0.12) => ss(a, a + k, t) * (1 - ss(b - k, b, t));   // a..b arası yumuşak zarf

// ---------- duruş kanalları ----------
const KANAL = ['kx', 'ky', 'kz', 'krx', 'kry', 'krz', 'grx', 'gry', 'grz', 'brx', 'bry', 'brz',
  'Rx', 'Ry', 'Rz', 'Ra', 'Rb', 'Rc', 'Rf', 'Lx', 'Ly', 'Lz', 'La', 'Lb', 'Lc', 'Lf',
  'rx', 'ry', 'rz', 'rp', 'rw', 'lx', 'ly', 'lz', 'lp', 'lw',
  'bx', 'by', 'kap', 'aci', 'kasY', 'kasA', 'kasF', 'gul', 'ag', 'agW', 'bur', 'gozB', 'es', 'biy'];
const C = {}; KANAL.forEach((a, i) => { C[a] = i; }); const NK = KANAL.length;
// yay: [açısal hız, sönüm]
const YAY = new Float32Array(NK * 2);
const yaySet = (l, w, z) => { for (const a of l) { YAY[C[a] * 2] = w; YAY[C[a] * 2 + 1] = z; } };
yaySet(['kx', 'ky', 'kz', 'es'], 42, 0.8); yaySet(['krx', 'kry', 'krz'], 24, 0.62); yaySet(['grx', 'gry', 'grz'], 22, 0.55); yaySet(['brx', 'bry', 'brz'], 19, 0.5);
yaySet(['Rx', 'Ry', 'Rz', 'Lx', 'Ly', 'Lz'], 27, 0.6); yaySet(['Ra', 'Rb', 'Rc', 'La', 'Lb', 'Lc', 'Rf', 'Lf'], 24, 0.6);
yaySet(['rx', 'ry', 'rz', 'rp', 'rw', 'lx', 'ly', 'lz', 'lp', 'lw'], 58, 0.9);
yaySet(['bx', 'by'], 30, 0.7); yaySet(['kap', 'aci'], 34, 0.85); yaySet(['kasY', 'kasA', 'kasF'], 26, 0.45); yaySet(['gul', 'agW'], 26, 0.7); yaySet(['ag'], 48, 0.75); yaySet(['bur', 'gozB', 'biy'], 26, 0.4);

const _t = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _d = new THREE.Vector3(), _d2 = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _inv = new THREE.Matrix4();
/** İki kemikli uzuv: kök->hedef. yon=+1 dirsek (kutup arkada), -1 diz. Döner: alt bölüm yönü _d2 */
function uzuv(ust, alt, kok, hedef, A, B, kutup, yon, esneme = 1) {
  _t.copy(hedef).sub(kok); let L = _t.length(); if (L < 1e-4) { _t.set(0, -1e-3, 0); L = 1e-3; }
  const olc = max(1, L / ((A + B) * 0.999)), a = A * olc, b = B * olc; _t.multiplyScalar(1 / L); L = min(L, (a + b) * 0.9995);
  _n.crossVectors(_t, kutup).multiplyScalar(-yon); if (_n.lengthSq() < 1e-6) _n.set(1, 0, 0); _n.normalize();
  _p.copy(kutup).addScaledVector(_t, -kutup.dot(_t)).normalize();
  const ca = kis((a * a + L * L - b * b) / (2 * a * L), -1, 1), sa = sqrt(1 - ca * ca), cb = kis((a * a + b * b - L * L) / (2 * a * b), -1, 1);
  _d.copy(_t).multiplyScalar(ca).addScaledVector(_p, sa);
  _v.copy(_d).negate(); _z.crossVectors(_n, _v); _m.makeBasis(_n, _v, _z);
  ust.position.copy(kok); ust.quaternion.setFromRotationMatrix(_m); ust.scale.set(1 / sqrt(olc), olc * esneme, 1 / sqrt(olc));
  if (alt) alt.quaternion.setFromAxisAngle(_w.set(1, 0, 0), (PI - Math.acos(cb)) * yon);
}
const yayla = (s, i, h, w, z, dt) => { s[i + 1] += (w * w * (h - s[i]) - 2 * z * w * s[i + 1]) * dt; s[i] += s[i + 1] * dt; };

// ---------- kişilikler: boş duruş, yürüyüş, kendine has bekleme oyunu ----------
const TAVIR = {
  makas: { salin: 0.5, adimY: 0.1, adimZ: 0.15, kolSal: 0.55, yumruk: 0.95, one: 1.25, zip: 0.9, tempo: 1.12 },
  firca: { salin: 1.7, adimY: 0.07, adimZ: 0.12, kolSal: 0.25, yumruk: 0.1, one: 0.6, zip: 0.8, tempo: 1.0 },
  fon: { salin: 1.15, adimY: 0.085, adimZ: 0.14, kolSal: 0.75, yumruk: 0.7, one: 0.85, zip: 1.35, tempo: 0.98 },
  tarak: { salin: 0.9, adimY: 0.14, adimZ: 0.19, kolSal: 0.6, yumruk: 0, one: 1.1, zip: 1.1, tempo: 0.86 },
};
const OYUNLAR = { makas: ['saat', 'ayakVur', 'kasi', 'biyik'], firca: ['sacDuzelt', 'esne', 'ayna', 'saat'], fon: ['hapsir', 'kasi', 'saat', 'gobek'], tarak: ['uyukla', 'esne', 'kasi', 'saat'] };

export class Canlandirici {
  constructor(id) {
    const ol = MODEL[id].olcu; this.id = id; this.ol = ol; this.tv = TAVIR[id]; this.era = 0;
    const yer = kemikYerleri(ol), kablo = !!ol.kablo; this.kemik = []; const inv = [];
    KEMIK.forEach((ad, i) => {
      const b = new THREE.Bone(); b.name = ad; this.kemik.push(b);
      const p = yer[ad]; inv.push(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
      const zz = kablo && ad[0] === 'z'; const a = zz ? 'ezme' : ANNE[ad];
      if (a) { const q = zz ? [0, 0, 0] : yer[a]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.kemik[K[a]].add(b); }
      b.userData.ilk = b.position.clone();
    });
    this.iskelet = new THREE.Skeleton(this.kemik, inv);
    const B = this.b = {}; KEMIK.forEach((ad, i) => { B[ad] = this.kemik[i]; });
    for (const a of ['ustR', 'ustL', 'altR', 'altL']) B[a].rotation.order = 'ZXY';
    this.T = new Float32Array(NK); this.S = new Float32Array(NK * 2);
    this.kopuk = new Float32Array(16); this.goog = new Float32Array(8); this.ez = new Float32Array([1, 0]); this.pus = new Float32Array(6);
    this.t = Math.random() * 20; this.faz = 0; this.bos = 0; this.oyun = null; this.oyunT = 0; this.sonOyun = -1; this.goz = 2; this.gozT = -1; this.gozCift = false;
    this.duyguT = 0; this.duygu = null; this.duyguA = 0; this.carT = 0; this.carA = 0; this.kulA = 0; this.kulT = 0; this.tasiA = 0; this.yurA = 0; this.havaA = 0; this.itA = 0; this.uzA = 0;
    this.yerde = true; this.sonVy = 0; this.sonDonus = null; this.donHiz = 0; this.sonHiz = 0; this.konus = 0; this.ivme = 0; this.sonKy = 0; this.bakX = 0; this.bakY = 0; this.bakS = 0;
    this.kutR = new THREE.Vector3(0.75, -0.25, 0.65); this.kutL = new THREE.Vector3(-0.75, -0.25, 0.65); this.kutD = new THREE.Vector3(0, 0, -1);
    this.L = ol.kolA + ol.kolB; this.tasY = ol.tasY || 1.0;
    if (kablo) { this.kP = []; this.kO = []; for (let i = 0; i < 7; i++) { this.kP.push(new THREE.Vector3()); this.kO.push(new THREE.Vector3()); } this.kIlk = true; }
    this.dinlen(this.T); for (let i = 0; i < NK; i++) this.S[i * 2] = this.T[i];
  }
  // --- duruş yardımcıları: konumlar gövde uzayında, x dışa doğru ---
  el(T, t, x, y, z, a = 0, b = 0, c = 0, f = 0.25) { const i = t > 0 ? C.Rx : C.Lx; T[i] = x; T[i + 1] = y; T[i + 2] = z; T[i + 3] = a; T[i + 4] = b; T[i + 5] = c; T[i + 6] = f; }
  /** omuzdan kol boyu cinsinden */
  elO(T, t, x, y, z, a, b, c, f) { const o = this.ol.omuz, L = this.L; this.el(T, t, o[0] + x * L, o[1] + y * L, o[2] + z * L, a, b, c, f); }
  dinlen(T) {
    const r = this.ol.ruh, t = this.t, id = this.id, n = sin(t * 2.1); T.fill(0); T[C.es] = 1; T[C.agW] = 1; T[C.bur] = 1; T[C.gozB] = 1; T[C.biy] = 0;
    T[C.kap] = r.kapak; T[C.aci] = r.aci; T[C.kasA] = r.kasAci; T[C.gul] = r.gulus; T[C.ag] = r.ag || 0;
    T[C.es] = 1 + n * 0.012; T[C.ky] = n * 0.004; T[C.grx] = -n * 0.02; T[C.brx] = n * 0.025; T[C.bry] = sin(t * 0.7) * 0.05; T[C.brz] = sin(t * 0.9 + 1) * 0.02;
    T[C.rw] = 0.22; T[C.lw] = 0.22;
    if (id === 'makas') { for (const s of [1, -1]) this.el(T, s, 0.225, 0.505 + n * 0.004, -0.015, 0, s * 0.3, s * -0.9, 0.9); T[C.kasY] = n * 0.03; }
    else if (id === 'firca') { this.el(T, 1, 0.225, 0.345 + n * 0.004, -0.03, 0, 0.3, -0.9, 0.7); this.el(T, -1, 0.275, 0.44 + n * 0.008, -0.075, 0.2, 0, -1.5, 0.05); T[C.krz] = -0.05; T[C.grz] = 0.07; T[C.brz] += -0.05; T[C.kx] = 0.012; }
    else if (id === 'fon') { for (const s of [1, -1]) this.el(T, s, 0.262, 0.31 + n * 0.006, -0.06, 0.3, 0, s * 0.35, 0.3); }
    else { for (const s of [1, -1]) this.elO(T, s, 0.2 + 0.04 * sin(t * 1.3 + s), -0.955, 0.02 + 0.05 * sin(t * 1.1 + s * 0.6), 0, 0, 0, 0.15); T[C.grx] += -0.07; T[C.brx] += 0.02; T[C.brz] += 0.07 * sin(t * 0.55); T[C.krz] += 0.02 * sin(t * 0.55); }
  }
  yuru(T, h, w) {
    const v = this.tv, p = this.faz, kos = ss(2.6, 5.5, h), A = v.adimZ * (0.45 + 0.55 * ss(0, 3, h) + 0.35 * kos), H = v.adimY * (0.6 + 0.65 * kos), m = (i, x) => { T[i] = ara(T[i], x, w); };
    const ayak = (q, x, y, z, pi, ww, s) => {
      q = ((q % TAU) + TAU) % TAU; const sal = q < PI, u = sal ? q / PI : (q - PI) / PI;
      m(z, A * cos(q)); m(y, sal ? sin(q) * H + 0.004 : 0.0); m(x, -0.018 * kos); m(ww, 0.12);
      m(pi, sal ? ara(-0.9, 0.42, ss(0, 0.9, u)) * (0.55 + 0.45 * kos) : u < 0.25 ? 0.42 * (1 - u * 4) * (0.55 + 0.45 * kos) : u > 0.55 ? -0.9 * ((u - 0.55) / 0.45) * (0.55 + 0.45 * kos) : 0);
    };
    ayak(p, C.rx, C.ry, C.rz, C.rp, C.rw, 1); ayak(p + PI, C.lx, C.ly, C.lz, C.lp, C.lw, -1);
    const c = cos(p), c2 = cos(2 * p - 0.35), bob = (0.016 + 0.024 * kos) * v.zip;
    m(C.ky, -c2 * bob - 0.012 * kos + (kos * 0.012)); m(C.es, 1 - cos(2 * p + 0.5) * (0.03 + 0.045 * kos) * v.zip);
    m(C.krx, -(0.05 + 0.14 * kos) * v.one); m(C.kry, -c * (0.16 + 0.1 * kos) * (this.ol.bicak ? 2.1 : 1)); m(C.krz, sin(p) * 0.05 * v.salin); m(C.kx, sin(p) * 0.014 * v.salin);
    m(C.gry, c * (0.2 + 0.12 * kos) * (this.ol.bicak ? 1.5 : 1)); m(C.grz, -sin(p) * 0.06 * v.salin); m(C.grx, -0.05 * kos); m(C.brx, 0.1 * kos + sin(2 * p + 0.6) * 0.035); m(C.bry, c * 0.03); m(C.brz, sin(p + 0.5) * 0.04 * v.salin);
    const e = v.kolSal * (0.75 + 0.45 * kos), T2 = this.G ??= new Float32Array(NK);
    const kol = (s, k) => { // k: +1 öne salınmış
      if (this.id === 'tarak' && kos > 0) this.elO(T2, s, 0.32, ara(-0.9, -0.12, kos), ara(-k * e, 0.86 + 0.06 * sin(p * 2 + s), kos), 0.2 * kos, 0, s * 0.2, 0.05);
      else if (this.id === 'firca') { const g = s > 0 ? 1 : 0; this.elO(T2, s, 0.72, ara(-0.35, 0.05, kos) - 0.1 * abs(k), -0.25 - k * 0.3, 0.3 * k, 0, s * -1.25, 0.05); if (g && kos > 0.3) this.el(T2, 1, 0.235, 0.80 + 0.02 * sin(2 * p), -0.02, 0, 0, 0.7, 0.2); }
      else this.elO(T2, s, 0.32 + 0.12 * kos, ara(-0.86, -0.52, 0.35 + 0.65 * kos) + 0.12 * k, -k * e - 0.1, 0.35 * kos, 0, 0, v.yumruk);
    };
    kol(1, c); kol(-1, -c); for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i]);
    m(C.kasY, -0.1 * kos * (this.id === 'makas' ? 1 : -1.6));
  }
  hava(T, vy, w) {
    const m = (i, x) => { T[i] = ara(T[i], x, w); }, y = ss(-1.5, 2.5, vy), t = this.t, T2 = this.G ??= new Float32Array(NK), cirp = sin(t * 26) * (1 - y);
    m(C.es, 1 + 0.09 * y + 0.05 * (1 - y)); m(C.krx, ara(0.06, -0.12, y)); m(C.grx, 0.05); m(C.brx, ara(-0.16, 0.18, y)); m(C.kry, 0); m(C.gry, 0); m(C.krz, 0);
    m(C.rx, ara(0.03, 0, y)); m(C.ry, ara(0.045, 0.1, y)); m(C.rz, ara(-0.05, -0.1, y)); m(C.rp, ara(0.25, -0.5, y)); m(C.lx, ara(0.03, 0, y)); m(C.ly, ara(0.02, 0.02, y)); m(C.lz, ara(0.06, 0.1, y)); m(C.lp, ara(-0.2, -0.9, y));
    for (const s of [1, -1]) this.elO(T2, s, ara(0.86, 0.45, y), ara(0.35 + 0.22 * cirp, y > 0.5 && s < 0 ? -0.35 : 0.85, y), ara(-0.05 + 0.25 * cos(t * 26) * s, -0.2, y), 0, 0, 0, 0.05);
    for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i]);
    m(C.ag, ara(0.55, 0.22, y)); m(C.kap, 0.02); m(C.gozB, 1.08); m(C.kasY, 0.5); m(C.by, ara(-0.35, 0.3, y));
  }
  /** Taşıma: kollar yukarıda. */
  tasiD(T, w) {
    const o = this.ol, y = this.tasY - 0.055, T2 = this.G ??= new Float32Array(NK); for (const s of [1, -1]) this.el(T2, s, 0.215, y, -0.0, 0, 0, s * 0.55, 0.1);
    for (let i = C.Rx; i <= C.Lf; i++) T[i] = ara(T[i], T2[i], w); T[C.kasY] += 0.12 * w; T[C.es] -= 0.035 * w; T[C.by] = ara(T[C.by], 0.25, w * 0.5);
  }
  kullanD(T, w) { // öne uzan, çek
    const c = sin(min(1, this.kulT / 0.16) * PI / 2), s = this.kulT > 0.3 ? sin((this.kulT - 0.3) * 9) * 0.16 : 0, T2 = this.G ??= new Float32Array(NK), m = (i, x) => { T[i] = ara(T[i], x, w); };
    this.elO(T2, 1, 0.0, 0.05 + s * 0.6, -0.98 * c + abs(s), -0.1, 0, 0.1, 0.75); this.elO(T2, -1, 0.05, -0.12 + s * 0.6, -0.86 * c + abs(s), -0.1, 0, -0.1, 0.75);
    for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i]); m(C.krx, -0.14 + s * 0.5); m(C.gry, 0.12); m(C.brx, -0.05); m(C.by, -0.15); m(C.rz, T[C.rz] - 0.05); m(C.lz, T[C.lz] + 0.05); m(C.kasA, 0.25); m(C.kap, max(T[C.kap], 0.25));
  }
  itD(T, w) {
    const T2 = this.G ??= new Float32Array(NK), m = (i, x) => { T[i] = ara(T[i], x, w); }; for (const s of [1, -1]) this.elO(T2, s, 0.05, 0.12, -0.9, 1.2, 0, 0, 0);
    for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i]); m(C.krx, -0.42); m(C.brx, 0.22); m(C.ky, T[C.ky] - 0.02); T[C.rz] += 0.08 * w; T[C.lz] += 0.08 * w; m(C.kap, 0.45); m(C.kasA, 0.4); m(C.gul, -0.4);
  }
  bosta(T, ad, u, w) { // u: 0..1 oyunun süresi
    const m = (i, x, k = 1) => { T[i] = ara(T[i], x, w * k); }, t = this.t, ol = this.ol, gz = ol.goz, T2 = this.G ??= new Float32Array(NK), eller = (a, b) => { for (let i = a; i <= b; i++) m(i, T2[i]); };
    if (ad === 'esne') {
      const k = vur(u, 0.12, 0.82, 0.2); this.el(T2, 1, 0.08, ol.agiz.y - 0.07, ol.yuz(0, ol.agiz.y) - 0.13, 0.5, 0, 1.3, 0.05); this.elO(T2, -1, 0.75, 0.72, 0.1, 0, 0, 0, 0.8); for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i], k);
      m(C.ag, 1.1, k); m(C.agW, 0.85, k); m(C.kap, 1, k); m(C.brx, 0.32, k); m(C.grx, 0.12, k); m(C.kasY, 0.7, k); m(C.es, 1.06 - 0.1 * ss(0.8, 0.95, u), k); m(C.gul, 0, k);
    } else if (ad === 'kasi') {
      const k = vur(u, 0.02, 0.95, 0.12); this.el(T2, 1, gz[0] + ol.gozR + 0.095, gz[1] + 0.02 + 0.018 * sin(t * 30), 0.03 + 0.012 * cos(t * 30), 0, 0, 0.9, 0.35); for (let i = C.Rx; i <= C.Rf; i++) m(i, T2[i], k); m(C.brz, -0.2 + 0.03 * sin(t * 30), k); m(C.by, 0.35, k); m(C.bx, 0.35, k); m(C.kasA, -0.3, k); m(C.kasF, 0.4, k); m(C.agW, 0.7, k); m(C.gul, -0.3, k);
    } else if (ad === 'saat') {
      const k = vur(u, 0.02, 0.9, 0.12); this.el(T2, -1, 0.06, ol.omuz[1] - 0.01, -0.24, 0, 0.6, -0.5, 0.9); for (let i = C.Lx; i <= C.Lf; i++) m(i, T2[i], k); m(C.brx, -0.22, k); m(C.bry, 0.12, k); m(C.by, -0.5, k); m(C.bx, -0.12, k); m(C.kasY, u > 0.45 && u < 0.8 ? 0.9 : 0, k); m(C.gozB, u > 0.45 && u < 0.8 ? 1.12 : 1, k); m(C.kap, u > 0.45 && u < 0.8 ? 0 : 0.35, k); m(C.ag, u > 0.48 && u < 0.78 ? 0.5 : 0, k); m(C.agW, 0.7, k);
    } else if (ad === 'ayakVur') {
      const k = vur(u, 0.02, 0.96, 0.08), v = max(0, sin(t * 17)); m(C.rp, 0.5 * v, k); m(C.bry, 0.35 * sin(u * TAU), k); m(C.bx, -0.5 * sin(u * TAU), k); m(C.kasA, 0.55, k); m(C.kasF, 0.3 * v, k); m(C.gul, -0.8, k); m(C.krz, 0.04, k); m(C.kap, 0.45, k);
    } else if (ad === 'biyik') this.biyikD(T, w * vur(u, 0, 1, 0.1), u * 3);
    else if (ad === 'sacDuzelt') {
      const k = vur(u, 0.02, 0.95, 0.14), q = sin(t * 9); this.el(T2, 1, 0.255, 0.80 + 0.045 * q, -0.03, 0, 0, 0.6, 0.1); this.el(T2, -1, 0.255, 0.80 - 0.045 * q, -0.03, 0, 0, -0.6, 0.1); for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i], k); m(C.brz, 0.09 * q, k); m(C.kap, 0.62, k); m(C.by, 0.4, k); m(C.gul, 0.8, k); m(C.agW, 0.7, k); this.pus[4] += q * 0.02 * k;
    } else if (ad === 'ayna') { // eline bakıp tırnaklarını inceler, öpücük atar
      const k = vur(u, 0.02, 0.95, 0.12), op = vur(u, 0.6, 0.85, 0.08); this.el(T2, -1, 0.12 + 0.12 * op, ol.omuz[1] + 0.1, -0.22 - 0.05 * op, 1.3, 0.4, 0, 0.35 - 0.3 * op); for (let i = C.Lx; i <= C.Lf; i++) m(i, T2[i], k); m(C.brx, ara(-0.12, 0.05, op), k); m(C.bry, ara(0.25, 0, op), k); m(C.bx, ara(-0.35, 0, op), k); m(C.by, ara(-0.4, 0, op), k); m(C.agW, ara(1, 0.45, op), k); m(C.ag, 0.16 * op, k); m(C.kap, ara(0.45, 0.85, op), k); m(C.kasF, 0.5, k);
    } else if (ad === 'hapsir') {
      const al = vur(u, 0.05, 0.62, 0.3), hap = vur(u, 0.6, 0.78, 0.04); m(C.brx, 0.34, al); m(C.grx, 0.14, al); m(C.kap, 0.75, al); m(C.ag, 0.65, al); m(C.kasY, 0.8, al); m(C.gul, -0.2, al); m(C.bur, 0.86, al); m(C.es, 1.07, al); m(C.brx, -0.5, hap); m(C.grx, -0.3, hap); m(C.bur, 1.5, hap); m(C.es, 0.86, hap); m(C.kap, 1, hap); m(C.ag, 0.9, hap);
      for (const s of [1, -1]) this.elO(T2, s, 0.7, -0.4, 0.6, 0, 0, 0, 0); for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i], hap);
    } else if (ad === 'gobek') { const k = vur(u, 0.02, 0.95, 0.12), d = abs(sin(t * 8)); this.el(T2, 1, 0.12 + 0.02 * d, 0.40, -0.25 - 0.06 * d, 0.5, 0, 1.1, 0.05); this.el(T2, -1, 0.12 + 0.02 * d, 0.36, -0.25 - 0.06 * (1 - d), 0.5, 0, -1.1, 0.05); for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i], k); m(C.brx, -0.12, k); m(C.by, -0.4, k); m(C.gul, 1.1, k); m(C.es, 1 + 0.03 * sin(t * 16), k); }
    else if (ad === 'uyukla') {
      const d = ss(0.05, 0.6, u) * (1 - ss(0.68, 0.7, u)), sar = vur(u, 0.7, 0.95, 0.04); m(C.kap, 1, ss(0.02, 0.2, u) * (1 - ss(0.68, 0.7, u))); m(C.brx, -0.5, d); m(C.grx, -0.22, d); m(C.brz, 0.25, d); m(C.ky, -0.03, d); m(C.ag, 0.22 + 0.16 * sin(t * 3), d); m(C.gozB, 1.18, sar); m(C.kap, 0, sar); m(C.ag, 0.4, sar); m(C.agW, 0.6, sar); m(C.es, 1.08, sar); m(C.kasY, 1, sar); m(C.bx, 0.7 * sin(t * 14), sar);
    }
  }
  biyikD(T, w, t) {
    const m = (i, x) => { T[i] = ara(T[i], x, w); }, ol = this.ol, b = ol.biyik, a = t * 11, T2 = this.G ??= new Float32Array(NK), mk = ol.bicak ? 0.225 : 0.2, y = b[1] + (ol.bicak ? 0.03 : 0.0);
    for (const s of [1, -1]) this.el(T2, s, mk + 0.045 + 0.014 * cos(a * s), y - 0.045 + 0.014 * sin(a), b[2] - 0.05, 0.4, s * 0.4, s * 0.9, 0.85);
    for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i]); m(C.biy, 1); m(C.kap, 0.55); m(C.kasF, 0.7 * sin(t * 7)); m(C.kasY, 0.25 + 0.3 * sin(t * 7)); m(C.aci, 0.12); m(C.kasA, 0.1); m(C.gul, 0.9); m(C.brx, 0.14); m(C.grx, 0.08); m(C.brz, 0.12 * sin(t * 3.5)); m(C.bx, 0.45 * sin(t * 3.5)); m(C.agW, 0.8);
  }
  duyguD(T, ad, t, w) {
    const m = (i, x) => { T[i] = ara(T[i], x, w); }, T2 = this.G ??= new Float32Array(NK), hep = () => { for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i]); };
    if (ad === 'biyik') return this.biyikD(T, w, t);
    if (ad === 'selam') {
      const q = sin(t * 13); this.elO(T2, 1, 0.42 + 0.34 * q, 1.0 - 0.1 * abs(q), -0.12, 0, 0, 0.35 * q, 0); for (let i = C.Rx; i <= C.Rf; i++) m(i, T2[i]); m(C.krz, 0.09 + 0.03 * q); m(C.grz, 0.06); m(C.brz, -0.14 - 0.04 * q); m(C.gul, 1.15); m(C.ag, 0.42 + 0.1 * sin(t * 9)); m(C.kap, 0.05); m(C.kasY, 0.55); m(C.aci, 0); m(C.kasA, -0.1); m(C.ky, 0.012 * abs(sin(t * 6.5))); m(C.es, 1.03); return;
    }
    if (ad === 'gul') {
      const q = sin(t * 27), diz = ss(1.0, 1.25, t % 2.6) * (1 - ss(2.2, 2.45, t % 2.6)), g = this.id === 'fon' ? 0.27 : 0.17, gy = this.ol.omuz[1] - 0.1;
      this.el(T2, 1, 0.11, gy, -g, 0.4, 0, 1.2, 0.1); this.el(T2, -1, 0.12, gy - 0.03, -g, 0.4, 0, -1.2, 0.1);
      if (diz > 0) { const v = abs(sin(t * 14)); T2[C.Rx] = ara(T2[C.Rx], this.ol.omuz[0] + 0.1, diz); T2[C.Ry] = ara(T2[C.Ry], this.ol.kalcaY - 0.07 + 0.13 * v, diz); T2[C.Rz] = ara(T2[C.Rz], -0.14 - 0.03 * v, diz); T2[C.Rf] = 0.05; } hep();
      m(C.krx, ara(0.16, -0.38, diz) + 0.02 * q); m(C.grx, ara(0.16, -0.22, diz) + 0.05 * q); m(C.brx, ara(0.22, 0.1, diz) + 0.05 * sin(t * 27 + 1)); m(C.ky, -0.02 * diz + 0.006 * q); m(C.es, 1 + 0.035 * q); m(C.ag, 0.92 + 0.14 * sin(t * 27)); m(C.agW, 1.12); m(C.gul, 1.25); m(C.kap, 0.94); m(C.kasY, 0.55); m(C.kasA, -0.35); m(C.aci, -0.2); m(C.bur, 1 + 0.05 * q); return;
    }
    // dans: 4 vuruş disko, 4 vuruş halay
    const vu = t * 2.15, b = Math.floor(vu), f = vu - b, h = abs(sin(vu * PI)), y = b % 2 ? 1 : -1, y2 = Math.floor(vu / 2) % 2 ? 1 : -1, hal = Math.floor(vu / 8) % 2 === 1;
    m(C.gul, 1.1); m(C.ag, 0.3 + 0.35 * (1 - h)); m(C.kap, 0.25); m(C.aci, 0.05); m(C.kasA, 0); m(C.kasY, 0.35 * h); m(C.es, 0.95 + 0.1 * h); m(C.ky, -0.035 + 0.035 * h);
    if (!hal) {
      const yuk = b % 2 === 0; if (yuk) this.elO(T2, 1, 0.62, 1.02, -0.3, 0, 0, 0, 0.55); else this.el(T2, 1, -0.1, this.ol.kalcaY + 0.02, -0.22, 0, 0, 0.4, 0.55); this.el(T2, -1, this.ol.omuz[0] + 0.1, this.ol.omuz[1] - 0.1, -0.02, 0, -0.3, 0.9, 0.9); hep();
      m(C.kx, 0.05 * y); m(C.krz, -0.16 * y); m(C.grz, 0.2 * y); m(C.brz, -0.14 * y); m(C.gry, yuk ? -0.35 : 0.35); m(C.bx, yuk ? 0.55 : -0.5); m(C.by, yuk ? 0.5 : -0.4); m(C.bry, yuk ? -0.25 : 0.2);
      if (y > 0) { m(C.ly, 0.05 * h); m(C.lx, 0.05); m(C.lp, -0.5 * h); } else { m(C.ry, 0.05 * h); m(C.rx, 0.05); m(C.rp, -0.5 * h); }
    } else {
      const q = sin(vu * TAU); for (const s of [1, -1]) this.elO(T2, s, 0.82, 0.42 + 0.14 * q * s, -0.12, 0, 0, s * 0.5 * q, s > 0 ? 0.8 : 0.2); hep(); const tek = b % 4;
      m(C.gry, 0.1 * y2); m(C.krz, 0.08 * q); m(C.grz, -0.12 * q); m(C.brz, 0.16 * y); m(C.brx, 0.1); m(C.kx, 0.035 * sin(vu * PI / 2));
      if (tek === 1) { m(C.rz, -0.2 * h); m(C.ry, 0.13 * h); m(C.rp, 0.5 * h); m(C.krx, 0.12); } else if (tek === 3) { m(C.lz, -0.2 * h); m(C.ly, 0.13 * h); m(C.lp, 0.5 * h); m(C.krx, 0.12); } else m(C.ky, -0.055 + 0.06 * h);
    }
  }
  carpD(T, w) {
    const m = (i, x) => { T[i] = ara(T[i], x, w); }, t = this.carT, yat = ss(0, 0.16, t), T2 = this.G ??= new Float32Array(NK), q = sin(t * 5), k = this.ol.kalcaY;
    m(C.krx, 1.42 * yat); m(C.krz, 0.1 * q); m(C.ky, (0.17 + (this.id === 'fon' ? 0.1 : this.id === 'firca' ? 0.09 : 0) - k) * yat + 0.16 * sin(min(1, t / 0.22) * PI)); m(C.kz, 0.06); m(C.grx, 0.05); m(C.brx, -0.32 + 0.06 * sin(t * 4)); m(C.brz, 0.24 * q); m(C.kry, 0); m(C.gry, 0); m(C.grz, 0);
    m(C.rx, 0.06); m(C.ry, 0.2 + 0.05 * sin(t * 11)); m(C.rz, -k * 0.85 - 0.05); m(C.rp, 1.2 + 0.3 * sin(t * 11)); m(C.lx, 0.06); m(C.ly, 0.17 + 0.05 * cos(t * 9)); m(C.lz, -k * 0.85 - 0.04); m(C.lp, 1.3 + 0.3 * cos(t * 9)); m(C.rw, 0.5); m(C.lw, 0.5);
    for (const s of [1, -1]) this.elO(T2, s, 0.92, 0.25 + 0.1 * sin(t * 6 + s), 0.32, 0, 0, 0, 0); for (let i = C.Rx; i <= C.Lf; i++) m(i, T2[i]);
    m(C.bx, 0.55 * cos(t * 9)); m(C.by, 0.55 * sin(t * 9)); m(C.kap, 0.12); m(C.aci, -0.25); m(C.kasA, -0.45); m(C.kasF, 0.5); m(C.kasY, 0.4); m(C.ag, 0.35 + 0.1 * q); m(C.agW, 0.85); m(C.gul, -0.5 + 0.3 * q);
  }

  /** Kılık değişince şapka ucunun (püskül, anten) dönme ekseni de değişir. */
  ucKoy(p) {
    const o = this.ol.sapka, u = p || [o[0], o[1] + 0.1, o[2]]; this.iskelet.boneInverses[K.sapUc].makeTranslation(-u[0], -u[1], -u[2]); this.b.sapUc.position.set(u[0] - o[0], u[1] - o[1], u[2] - o[2]);
  }

  guncelle(dt, d) {
    dt = min(dt, 0.066); if (dt <= 0) return; this.t += dt; const T = this.T, S = this.S, B = this.b, ol = this.ol, t = this.t;
    const hiz = d.hiz || 0, vy = d.vy || 0, yerde = d.yerde !== false, konus = kis(d.konusma || 0, 0, 1);
    // --- olaylar ---
    if (d.donus !== undefined) { if (this.sonDonus !== null) { let f = d.donus - this.sonDonus; f = Math.atan2(sin(f), cos(f)); this.donHiz = ara(this.donHiz, kis(f / dt, -12, 12), 1 - exp(-12 * dt)); } this.sonDonus = d.donus; }
    if (yerde && !this.yerde) this.ez[1] -= kis(abs(this.sonVy) * 0.42 + 0.9, 0, 5.2) * this.tv.zip; if (!yerde && this.yerde && vy > 0.5) this.ez[1] += 2.6;
    this.yerde = yerde; if (!yerde) this.sonVy = vy;
    const ivme = kis((hiz - this.sonHiz) / dt, -60, 60); this.sonHiz = hiz; this.ivme = ara(this.ivme, ivme, 1 - exp(-20 * dt));
    this.konus = ara(this.konus, konus, 1 - exp(-(konus > this.konus ? 38 : 20) * dt));
    const yak = (a, on, h) => { const v = this[a] + (on ? h : -h) * dt; this[a] = kis(v, 0, 1); };
    yak('yurA', hiz > 0.12 && yerde, 8); yak('havaA', !yerde, 9); yak('tasiA', !!d.tasi, 7); yak('kulA', !!d.kullan, 9); yak('itA', !!d.it, 7); yak('uzA', !!d.uzgun, 4); yak('carA', !!d.carpildi, d.carpildi ? 14 : 5);
    this.kulT = d.kullan ? this.kulT + dt : 0; if (d.carpildi) { if (this.carT === 0) this.ez[1] -= 3; this.carT += dt; } else { if (this.carT > 0) this.ez[1] += 3.4; this.carT = 0; }
    if (d.duygu && d.duygu !== this.duygu) { if (this.duyguA < 0.25 || !this.duygu) { this.duygu = d.duygu; this.duyguT = 0; } } yak('duyguA', d.duygu && d.duygu === this.duygu, 7); this.duyguT += dt; if (this.duyguA === 0 && !d.duygu) this.duygu = null;
    const f = min(1.5 + 0.34 * hiz, 3.7) * this.tv.tempo; if (hiz > 0.05) this.faz += f * TAU * dt * (hiz < 1 ? 0.45 + 0.55 * hiz : 1); else this.faz = 0.6;
    const mesgul = hiz > 0.12 || !yerde || d.duygu || d.kullan || d.tasi || d.carpildi || d.it || konus > 0.04; this.bos = mesgul ? 0 : this.bos + dt;
    if (mesgul) { this.oyun = null; } else if (!this.oyun && this.bos > 6) { const L = OYUNLAR[this.id]; let k; do k = Math.floor(Math.random() * L.length); while (k === this.sonOyun); this.sonOyun = k; this.oyun = L[k]; this.oyunT = 0; }
    if (this.oyunZorla) { this.oyun = this.oyunZorla; }
    if (this.oyun) { this.oyunT += dt / (this.oyun === 'uyukla' ? 5.5 : 3.1); if (this.oyunT >= 1) { this.oyun = null; this.bos = 1.5 + Math.random() * 1.5; } }
    // --- katmanlar ---
    this.dinlen(T);
    this.bakS -= dt; if (this.bakS < 0) { this.bakS = 0.9 + Math.random() * 2.4; const g = Math.random() < 0.4 ? 0 : 1; this.bakX = g * (Math.random() - 0.5) * 0.8; this.bakY = g * (Math.random() - 0.5) * 0.4; }
    T[C.bx] = this.bakX; T[C.by] = this.bakY; T[C.bry] -= this.bakX * 0.25; if (this.uzA > 0) { const w = this.uzA; T[C.brx] -= 0.24 * w; T[C.grx] -= 0.1 * w; T[C.aci] = ara(T[C.aci], -0.42, w); T[C.kasA] = ara(T[C.kasA], -0.6, w); T[C.kap] = ara(T[C.kap], 0.4, w); T[C.gul] = ara(T[C.gul], -1, w); T[C.by] -= 0.35 * w; }
    if (this.oyun) this.bosta(T, this.oyun, this.oyunT, 1);
    if (this.yurA > 0) this.yuru(T, hiz, ss(0, 1, this.yurA));
    if (this.kulA > 0) this.kullanD(T, ss(0, 1, this.kulA)); if (this.itA > 0) this.itD(T, ss(0, 1, this.itA));
    if (this.havaA > 0) this.hava(T, vy, ss(0, 1, this.havaA)); if (this.tasiA > 0) this.tasiD(T, ss(0, 1, this.tasiA));
    if (this.duyguA > 0 && this.duygu) this.duyguD(T, this.duygu, this.duyguT, ss(0, 1, this.duyguA) * (1 - 0.6 * this.yurA));
    // konuşma: ses düzeyi ağzı açar; genişlik hece hece oynar
    const kn = this.konus; if (kn > 0.01) {
      const he = 0.5 + 0.5 * sin(t * 17.3 + 2 * sin(t * 7.1)); T[C.ag] = max(T[C.ag], kn * (0.86 + 0.22 * he)); T[C.agW] = ara(T[C.agW], 0.72 + 0.42 * he, min(1, kn * 1.6)); T[C.kasY] += 0.4 * kn + 0.12 * sin(t * 6.2) * kn; T[C.brx] += (0.05 + 0.05 * sin(t * 8.3)) * kn; T[C.brz] += 0.05 * sin(t * 5.1) * kn; T[C.es] += 0.022 * kn; T[C.kap] *= 1 - 0.35 * kn;
      if (this.bos === 0 && hiz < 0.2 && this.duyguA === 0 && this.tasiA === 0 && this.kulA === 0) { const s = 0.05 * kn; T[C.Ry] += s * (1 + sin(t * 7)); T[C.Ly] += s * (1 + sin(t * 6.1 + 1)) * 0.8; T[C.Rz] -= s * 0.8; }
    }
    if (this.carA > 0) this.carpD(T, ss(0, 1, this.carA));
    if (yerde && this.carA < 0.5) { T[C.krz] += kis(this.donHiz * hiz * 0.012, -0.3, 0.3); T[C.krx] += kis(-this.ivme * 0.006, -0.16, 0.22); T[C.bry] += kis(this.donHiz * 0.035, -0.4, 0.4); T[C.bx] -= kis(this.donHiz * 0.06, -0.5, 0.5); }
    // --- yaylar ---
    const n = Math.ceil(dt * 100), h = dt / n;
    for (let a = 0; a < n; a++) for (let i = 0; i < NK; i++) { const w = YAY[i * 2], z = YAY[i * 2 + 1], j = i * 2; S[j + 1] += (w * w * (T[i] - S[j]) - 2 * z * w * S[j + 1]) * h; S[j] += S[j + 1] * h; }
    const P = i => S[i * 2];
    for (let a = 0; a < n; a++) yayla(this.ez, 0, 1, 21, 0.34, h); const ez = kis(P(C.es) * this.ez[0], 0.55, 1.4);
    // --- iskelete yaz ---
    const yan = 1 / sqrt(ez); B.ezme.scale.set(yan, ez, yan); B.ezme.position.y = this.era === 2 ? 0.022 + 0.008 * sin(t * 3.1) : 0;
    B.kalca.position.set(P(C.kx), ol.kalcaY + P(C.ky), P(C.kz)); B.kalca.rotation.set(P(C.krx), P(C.kry), P(C.krz)); B.govde.rotation.set(P(C.grx), P(C.gry), P(C.grz)); B.bas.rotation.set(P(C.brx), P(C.bry), P(C.brz));
    for (let s = 1; s >= -1; s -= 2) {
      const r = s > 0, o = r ? C.Rx : C.Lx, a = r ? C.rx : C.lx, kol = r ? B.kolR : B.kolL, on = r ? B.onR : B.onL, el = r ? B.elR : B.elL, par = r ? B.parR : B.parL;
      _w.set(ol.omuz[0] * s, ol.omuz[1] - ol.govdeY, ol.omuz[2]); el.position.set(P(o) * s, P(o + 1) - ol.govdeY, P(o + 2)); KOK.copy(_w);
      uzuv(kol, on, KOK, el.position, ol.kolA, ol.kolB, r ? this.kutR : this.kutL, 1);
      el.quaternion.copy(kol.quaternion).multiply(on.quaternion).multiply(_q.setFromEuler(_e.set(P(o + 3), P(o + 4), P(o + 5)))); par.rotation.z = -s * (0.12 + P(o + 6) * 1.75);
      const ay = r ? B.ayR : B.ayL; ay.position.set((ol.ayakX + P(a)) * s, 0.075 + max(P(a + 1), -0.01), P(a + 2)); ay.rotation.set(P(a + 3), -s * P(a + 4), 0);
      const pt = P(a + 3); if (this.carA < 0.3) ay.position.y += pt < 0 ? -sin(pt) * 0.1 : sin(pt) * 0.045;   // parmak ucu / topuk üstünde dön
      KOK.set(ol.bacX * s, 0.0, 0).applyQuaternion(B.kalca.quaternion).add(B.kalca.position); HED.copy(ay.position); HED.y += ol.bicak ? 0 : 0.02;
      if (ol.bicak) { const L = ol.kalcaY - 0.075; uzuv(r ? B.bacR : B.bacL, null, KOK, HED, L * 0.5, L * 0.5, this.kutD, -1, 1); const bc = r ? B.bacR : B.bacL; HED.sub(KOK); const l = HED.length(); aimle(bc, HED, B.kalca.quaternion); bc.scale.set(1, l / L, 1); }
      else uzuv(r ? B.bacR : B.bacL, r ? B.balR : B.balL, KOK, HED, ol.bacA, ol.kalcaY - 0.095 - ol.bacA, this.kutD, -1);
    }
    // --- yüz ---
    this.goz -= dt; if (this.goz < 0 && this.gozT < 0) { this.gozT = 0; this.gozCift = Math.random() < 0.22; this.goz = 1.8 + Math.random() * 3.2; } let kirp = 0; if (this.gozT >= 0) { this.gozT += dt; const u = this.gozT / 0.15; kirp = u < 1 ? sin(u * PI) ** 0.6 : 0; if (u >= 1.25) { this.gozT = this.gozCift ? 0 : -1; this.gozCift = false; } }
    const kap = kis(max(P(C.kap), kirp), -0.1, 1.05), gul = P(C.gul), alt = kis(max(0.3 * max(0, gul) * (0.6 + 0.4 * P(C.ag)), kirp * 0.8, (P(C.kap) - 0.5) * 1.9), 0, 1), gb = P(C.gozB), g = this.goog;
    const gx = kis(-this.donHiz * 0.05 * hiz * 0.4, -0.3, 0.3), gy = kis(-(S[C.ky * 2 + 1]) * 0.35 - vy * 0.02, -0.4, 0.4); for (let a = 0; a < n; a++) { yayla(g, 0, gx, 23, 0.22, h); yayla(g, 2, gy, 25, 0.2, h); yayla(g, 4, gx, 19, 0.22, h); yayla(g, 6, gy, 21, 0.2, h); }
    const ac = this.id === 'tarak' ? 0.13 : -0.05;
    for (let s = 1; s >= -1; s -= 2) {
      const r = s > 0, go = r ? B.gozR : B.gozL, be = r ? B.bebR : B.bebL, u = r ? B.ustR : B.ustL, al = r ? B.altR : B.altL, ks = r ? B.kasR : B.kasL, ek = this.carA > 0.5 && !r ? -1 : 1;
      go.scale.set(ol.gozOlc[0] * gb, ol.gozOlc[1] * gb, ol.gozOlc[2] * gb); be.rotation.set(kis(P(C.by) * ek + g[r ? 2 : 6], -0.6, 0.6), kis(-(P(C.bx) * ek + g[r ? 0 : 4]) - ac * s, -0.7, 0.7), 0);
      const kk = this.id === 'tarak' && !r ? kis(kap * 0.72, -0.1, 1.05) : kap; u.rotation.set(ara(1.05, -0.1, max(kk, kirp)), 0, s * P(C.aci) * (1 - 0.5 * kirp)); al.rotation.set(-ara(1.1, 0.0, alt), 0, s * 0.12 * max(0, gul));
      ks.position.copy(ks.userData.ilk); ks.position.y += 0.034 * P(C.kasY) + s * 0.024 * P(C.kasF) + (gb - 1) * 0.12 - 0.012 * kis(kirp, 0, 1); ks.rotation.z = s * P(C.kasA);
    }
    const ag = kis(P(C.ag), -0.05, 1.25), w = ol.agiz.w, aw = P(C.agW), y0 = ol.agiz.y, ku = (a, y, x) => { a.position.copy(a.userData.ilk); a.position.y += y; a.position.x += x; a.position.z += this.yuzZ(x === 0 ? 0 : 1, y0 + y) - this.yuzZ(x === 0 ? 0 : 1, y0); };
    const acik = kis(ag, 0, 1), H = w * (ol.agizH || 1.25);
    // dışbükey yüzde ağız boşluğu içeride kalmasın: kiriş payı
    const yu = y0 + H * 0.3 * ag, yl = y0 - H * 0.95 * ag, pay = max(0, (this.yuzZ(0, yu) + this.yuzZ(0, yl)) / 2 - this.yuzZ(0, (yu + yl) / 2)) * 1.25; B.agU.scale.set(1, 1, 1); ku(B.agU, H * 0.3 * ag - gul * w * 0.13 * (1 - 0.4 * acik), 0); ku(B.agA, -H * 0.95 * ag - gul * w * 0.2 * (1 - 0.3 * acik), 0); const kx = w * (aw - 1) - w * 0.1 * acik + w * 0.1 * max(0, gul); ku(B.agR, gul * w * 0.3 - H * 0.16 * ag, kx || 1e-6); ku(B.agL, gul * w * 0.3 - H * 0.16 * ag, -kx || -1e-6);
    B.agU.position.z -= pay; B.agA.position.z -= pay; B.agR.position.z -= pay * 0.8; B.agL.position.z -= pay * 0.8;
    const bu = P(C.bur) * (this.id === 'fon' ? 1 + 0.12 * this.konus : 1); if (this.id === 'fon') { const q = sqrt(max(0.4, bu)); B.burun.scale.set(q, q, bu); B.burun.rotation.set(0.05 * sin(t * 1.7) - 0.25 * (bu - 1), 0.05 * sin(t * 1.3), 0); } else B.burun.scale.setScalar(bu); B.burun.position.copy(B.burun.userData.ilk); B.burun.position.y += 0.012 * acik;
    const by = P(C.biy), bk = 0.1 * acik + 0.1 * gul * 0.6 + 0.16 * by * (1 + 0.5 * sin(t * 11)); B.biyR.rotation.set(0, 0, bk + g[2] * 0.25); B.biyL.rotation.set(0, 0, -bk - g[6] * 0.25); B.biyR.position.y = B.biyR.userData.ilk.y + 0.012 * acik; B.biyL.position.y = B.biyL.userData.ilk.y + 0.012 * acik;
    // --- yaylı ekler: şapka, püskül, köpük, önlük ---
    const q = this.kopuk, ix = kis(this.ivme * 0.012 + S[C.krx * 2 + 1] * 0.05, -0.5, 0.5), iz = kis(-this.donHiz * hiz * 0.012 - S[C.krz * 2 + 1] * 0.05 - S[C.kx * 2 + 1] * 0.5, -0.5, 0.5), iy = kis(-(S[C.ky * 2 + 1] * 0.3 + this.ez[1] * 0.08 + vy * 0.012), -0.4, 0.4) + this.pus[4]; this.pus[4] = 0;
    for (let a = 0; a < n; a++) { yayla(q, 0, ix, 15, 0.2, h); yayla(q, 2, iz, 14, 0.18, h); yayla(q, 4, iy, 19, 0.17, h); yayla(q, 6, q[0] * 1.3, 17, 0.2, h); yayla(q, 8, q[2] * 1.3, 16, 0.2, h); yayla(q, 10, iz * 1.3, 9, 0.12, h); yayla(q, 12, ix * 1.3 - 0.03 * hiz, 10, 0.16, h); }
    const uc = B.sapUc;
    B.sapka.rotation.set(kis(q[0] * 0.18, -0.12, 0.12), 0, kis(q[2] * 0.18, -0.12, 0.12)); B.sapka.position.y = B.sapka.userData.ilk.y + kis(q[4] * 0.05, 0, 0.05); uc.rotation.set(kis(q[12], -1.1, 1.1), 0, kis(q[10], -1, 1)); B.on.rotation.set(kis(q[12] * 0.7 - 0.012 * hiz * (1 + sin(this.faz * 2)), -1, 0.12), 0, kis(q[10] * 0.6, -0.5, 0.5));
    if (this.id === 'firca') { const sy = kis(1 + kis(q[4] * 0.5, -0.24, 0.24) - 0.34 * ss(0, 1, this.tasiA), 0.5, 1.4), sx = 1 / sqrt(sy); B.z1.scale.set(sx, sy, sx); B.z1.rotation.set(kis(q[0] * 0.7, -0.5, 0.5), 0, kis(q[2] * 0.7, -0.5, 0.5)); B.z2.rotation.set(kis(q[6] * 0.7, -0.5, 0.5), 0, kis(q[8] * 0.7, -0.5, 0.5)); B.z3.rotation.set(kis(q[6] * 1.0, -0.8, 0.8) + 0.05 * sin(t * 2.3), 0, kis(q[8] * 1.1, -0.8, 0.8) + 0.08 * sin(t * 1.9)); }
    else if (this.id === 'tarak') { B.z1.rotation.set(q[0] * 0.8, 0, q[2] * 0.9 + 0.05 * sin(t * 2)); B.z2.rotation.set(q[6], 0, q[8] * 1.2 + 0.12 * sin(t * 2.6 + 1)); B.ek.rotation.set(kis(q[6] * 0.3, -0.2, 0.2), 0, kis(q[8] * 0.35, -0.25, 0.25)); }
    if (this.kP) this.kablo(dt, B);
    // --- tutma noktası: iki elin ortası, biraz yukarı ---
  }
  /** Ağız kemikleri yüz eğrisini izlesin diye önceden örneklenmiş z. x:0 orta, 1 köşe */
  yuzZ(k, y) {
    if (!this.yz) { const o = this.ol, y0 = o.agiz.y - 0.16; this.yz = [0, 1].map(j => Float32Array.from({ length: 33 }, (_, i) => o.yuz(j * o.agiz.w, y0 + i * 0.01))); this.yz0 = y0; for (const T of this.yz) for (let i = 31; i >= 0; i--) if (T[i] > T[i + 1] + 0.02) T[i] = T[i + 1] + 0.02; }
    const u = kis((y - this.yz0) * 100, 0, 31.99), i = u | 0, T = this.yz[k]; return T[i] + (T[i + 1] - T[i]) * (u - i);
  }
  /** Kablo kuyruk: dünya uzayında Verlet, yere sürtünür. */
  kablo(dt, B) {
    const P = this.kP, O = this.kO, u = 0.075, kok = this.kok, c = this.ol.kablo; kok.updateWorldMatrix(true, false); const M = kok.matrixWorld;
    KOK.set(c[0], c[1] - this.ol.kalcaY, c[2] + 0.02).applyQuaternion(B.kalca.quaternion).add(B.kalca.position); KOK.y *= B.ezme.scale.y; KOK.applyMatrix4(M);
    _v.set(0, 0.25, 1).normalize().transformDirection(M); if (this.kIlk || P[0].distanceToSquared(KOK) > 1.5) { this.kIlk = false; for (let i = 0; i < 7; i++) { P[i].copy(KOK).addScaledVector(_v, i * u); O[i].copy(P[i]); } }
    const olc = _w.setFromMatrixColumn(M, 1).length(), yer = M.elements[13] + 0.022 * olc, U = u * olc, n = Math.ceil(dt * 70), h = dt / n;
    for (let a = 0; a < n; a++) {
      for (let i = 1; i < 7; i++) { const p = P[i], o = O[i], sur = p.y < yer + 0.004 ? 0.86 : 0.975; _t.copy(p).sub(o).multiplyScalar(sur); o.copy(p); p.add(_t); p.y -= 11 * h * h; }
      P[0].copy(KOK); _p.copy(KOK).addScaledVector(_v, U); P[1].lerp(_p, 0.5);
      for (let k = 0; k < 4; k++) for (let i = 1; i < 7; i++) { _t.copy(P[i]).sub(P[i - 1]); const L = _t.length() || 1e-5, f = (L - U) / L; if (i === 1) P[i].addScaledVector(_t, -f); else { P[i].addScaledVector(_t, -f * 0.6); P[i - 1].addScaledVector(_t, f * 0.4); } }
      for (let i = 1; i < 6; i++) { _t.copy(P[i - 1]).add(P[i + 1]).multiplyScalar(0.5); P[i].lerp(_t, 0.16); }
      for (let i = 1; i < 7; i++) if (P[i].y < yer) P[i].y = yer;
    }
    _inv.copy(M).invert(); const ez = B.ezme, sy = 1 / ez.scale.y, sx = 1 / ez.scale.x; _n.set(1, 0, 0);
    for (let i = 0; i < 7; i++) {
      const z = B['z' + (i + 1)]; z.position.copy(P[i]).applyMatrix4(_inv); z.position.x *= sx; z.position.z *= sx; z.position.y = (z.position.y - ez.position.y) * sy;
      const a = P[max(0, i - 1)], b2 = P[min(6, i + 1)]; _z.copy(b2).sub(a).transformDirection(_inv); if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1); _n.addScaledVector(_z, -_n.dot(_z)); if (_n.lengthSq() < 1e-4) _n.set(1, 0, 0); _n.normalize(); _d.crossVectors(_z, _n); _m.makeBasis(_n, _d, _z); z.quaternion.setFromRotationMatrix(_m);
    }
  }
}
const KOK = new THREE.Vector3(), HED = new THREE.Vector3();
/** Bıçak bacak: -Y hedefe baksın, düzlemi kalçayla dönsün. */
function aimle(b, yon, kalca) {
  _d.copy(yon).normalize().negate(); _z.set(0, 0, 1).applyQuaternion(kalca); _n.crossVectors(_d, _z).normalize(); _z.crossVectors(_n, _d); _m.makeBasis(_n, _d, _z); b.quaternion.setFromRotationMatrix(_m);
}
