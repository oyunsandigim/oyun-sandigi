// Karakter atölyesi: kil (SDF) modelleme, iskelete bağlı tek parça ağ, ortak gölgelendiriciler.
import * as THREE from 'three';
import { ORTAK } from './malzeme.js';

// ---------- SDF yapı taşları ----------
const { sqrt, min, max, abs, sin, cos, PI } = Math;
const kis = (v, a, b) => (v < a ? a : v > b ? b : v);
export const kure = (cx, cy, cz, r) => (x, y, z) => sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) - r;
export const elips = (cx, cy, cz, a, b, c) => {
  return (x, y, z) => {
    const X = x - cx, Y = y - cy, Z = z - cz;
    const k0 = sqrt((X / a) ** 2 + (Y / b) ** 2 + (Z / c) ** 2);
    const k1 = sqrt((X / (a * a)) ** 2 + (Y / (b * b)) ** 2 + (Z / (c * c)) ** 2);
    return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1;
  };
};
export const kapsul = (a, b, ra, rb = ra) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = kis((px * bx + py * by + pz * bz) / L, 0, 1);
    return sqrt((px - bx * t) ** 2 + (py - by * t) ** 2 + (pz - bz * t) ** 2) - (ra + (rb - ra) * t);
  };
};
export const kutu = (cx, cy, cz, hx, hy, hz, r) => (x, y, z) => {
  const qx = abs(x - cx) - hx + r, qy = abs(y - cy) - hy + r, qz = abs(z - cz) - hz + r;
  return sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, qy, qz), 0) - r;
};
export const halka = (cx, cy, cz, R, r, eksen = 'z') => (x, y, z) => {
  const X = x - cx, Y = y - cy, Z = z - cz;
  const [u, v, w] = eksen === 'z' ? [X, Y, Z] : eksen === 'y' ? [X, Z, Y] : [Y, Z, X];
  return sqrt((sqrt(u * u + v * v) - R) ** 2 + w * w) - r;
};
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const birles = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const oy = (k, a, b) => (x, y, z) => -smin(-a(x, y, z), b(x, y, z), k);       // a - b
export const kes = (k, a, b) => (x, y, z) => -smin(-a(x, y, z), -b(x, y, z), k);     // kesişim
/** Önden (-Z) bakınca yüzeyin z değeri. */
export const yuzeyBul = (sdf, z0 = -1) => (x, y) => {
  let z = z0;
  for (let i = 0; i < 60; i++) { const d = sdf(x, y, z); if (d < 0.0004) break; z += d * 0.9; if (z > 0.3) return 0; }
  return z;
};

// Ayrıntı ayarı: halka/boru dilimlerini azaltır.
const dil = (n, en) => max(en, Math.round(n * 0.58));

/** SDF -> düzgün üçgen ağ (surface nets), normaller gradyandan. */
export function kil(sdf, kut, h) {
  const q = h * 1.6, x0 = kut[0] - q, y0 = kut[1] - q, z0 = kut[2] - q, x1 = kut[3] + q, y1 = kut[4] + q, z1 = kut[5] + q;
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
  const D = new Float32Array(nx * ny * nz), no = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[no(i, j, k)] = sdf(x0 + i * h, y0 + j * h, z0 + k * h);
  const V = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], ix = [];
  const e = h * 0.12, g = [0, 0, 0];
  const grad = (x, y, z) => {
    g[0] = sdf(x + e, y, z) - sdf(x - e, y, z); g[1] = sdf(x, y + e, z) - sdf(x, y - e, z); g[2] = sdf(x, y, z + e) - sdf(x, y, z - e);
    const l = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l; return l / (2 * e);
  };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) if (D[no(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) m |= 1 << c;
    if (m === 0 || m === 255) continue;
    let X = 0, Y = 0, Z = 0, n = 0;
    for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) {
      const c2 = c | (1 << a); if (c2 === c) continue;
      if ((m >> c & 1) === (m >> c2 & 1)) continue;
      const d1 = D[no(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], d2 = D[no(i + (c2 & 1), j + (c2 >> 1 & 1), k + (c2 >> 2))], t = d1 / (d1 - d2);
      X += (c & 1) + (a === 0 ? t : 0); Y += (c >> 1 & 1) + (a === 1 ? t : 0); Z += (c >> 2) + (a === 2 ? t : 0); n++;
    }
    let x = x0 + (i + X / n) * h, y = y0 + (j + Y / n) * h, z = z0 + (k + Z / n) * h;
    for (let s = 0; s < 2; s++) { const l = grad(x, y, z), d = kis(sdf(x, y, z) / max(l, 0.5), -h * 0.6, h * 0.6); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    grad(x, y, z);
    V[no(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(g[0], g[1], g[2]);
  }
  const dort = (a, b, c, d, ters) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (ters) { const t = b; b = d; d = t; }
    // kısa köşegenden böl
    const u = (p, q) => (pos[p * 3] - pos[q * 3]) ** 2 + (pos[p * 3 + 1] - pos[q * 3 + 1]) ** 2 + (pos[p * 3 + 2] - pos[q * 3 + 2]) ** 2;
    if (u(a, c) < u(b, d)) ix.push(a, b, c, a, c, d); else ix.push(a, b, d, b, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[no(i, j, k)] < 0;
    if (s !== D[no(i + 1, j, k)] < 0) dort(V[no(i, j - 1, k - 1)], V[no(i, j, k - 1)], V[no(i, j, k)], V[no(i, j - 1, k)], !s);
    if (s !== D[no(i, j + 1, k)] < 0) dort(V[no(i - 1, j, k - 1)], V[no(i - 1, j, k)], V[no(i, j, k)], V[no(i, j, k - 1)], !s);
    if (s !== D[no(i, j, k + 1)] < 0) dort(V[no(i - 1, j - 1, k)], V[no(i, j - 1, k)], V[no(i, j, k)], V[no(i - 1, j, k)], !s);
  }
  return geo(pos, nor, null, ix);
}
export function geo(pos, nor, uv, ix) {
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (nor) G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv) G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  G.setIndex(ix); if (!nor) G.computeVertexNormals(); return G;
}

// ---------- Klasik biçimler ----------
/** Tornalanmış gövde. nokta: [[r,y],...]; köşeler yumuşatılır. */
export function torna(nokta, dilim = 28, ara = 3) {
  const v = nokta.map(([r, y]) => new THREE.Vector2(max(r, 0), y));
  const e = new THREE.CatmullRomCurve3(v.map(p => new THREE.Vector3(p.x, p.y, 0)), false, 'centripetal');
  ara = max(2, ara - 1); dilim = dil(dilim, 10);
  const P = []; const n = (v.length - 1) * ara;
  for (let i = 0; i <= n; i++) { const p = e.getPoint(i / n); P.push(new THREE.Vector2(max(p.x, 0), p.y)); }
  return new THREE.LatheGeometry(P, dilim);
}
/** Eğri boyunca değişken kalınlıkta boru; uçlar kapalı. kal(t)->yarıçap, yas: basıklık (dik eksen çarpanı). */
export function boru(noktalar, kal, { boy = 20, cev = 8, yas = 1, kapali = false } = {}) {
  boy = dil(boy, 3); cev = dil(cev, 5);
  const c = new THREE.CatmullRomCurve3(noktalar.map(p => new THREE.Vector3(...p)), kapali, 'centripetal');
  const F = c.computeFrenetFrames(boy, kapali), pos = [], uv = [], ix = [], P = new THREE.Vector3();
  const r = typeof kal === 'function' ? kal : () => kal;
  for (let i = 0; i <= boy; i++) {
    const t = i / boy, k = r(t); c.getPointAt(t, P);
    for (let j = 0; j <= cev; j++) {
      const a = j / cev * PI * 2, s = sin(a) * k, d = cos(a) * k * yas, N = F.normals[i], B = F.binormals[i];
      pos.push(P.x + N.x * d + B.x * s, P.y + N.y * d + B.y * s, P.z + N.z * d + B.z * s); uv.push(j / cev, t);
    }
  }
  for (let i = 0; i < boy; i++) for (let j = 0; j < cev; j++) { const a = i * (cev + 1) + j, b = a + cev + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  if (!kapali) for (const [i, ters] of [[0, 1], [boy, 0]]) {
    const m = pos.length / 3, q = c.getPointAt(i / boy); pos.push(q.x, q.y, q.z); uv.push(0.5, i / boy);
    for (let j = 0; j < cev; j++) { const a = i * (cev + 1) + j; ters ? ix.push(m, a, a + 1) : ix.push(m, a + 1, a); }
  }
  const G = geo(pos, null, uv, ix), n = G.attributes.normal;   // dikiş normallerini birleştir
  for (let i = 0; i <= boy; i++) {
    const a = i * (cev + 1), b = a + cev, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
  return G;
}
export const top = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, dil(a, 6), dil(b, 4));
export const simit = (R, r, a = 24, b = 8) => new THREE.TorusGeometry(R, r, dil(b, 5), dil(a, 9));
/** Kenarı pahlı düz levha (şekil XY düzleminde). */
export function levha(sekil, kalin, pah = 0.008, bol = 8, kademe = 2) {
  bol = dil(bol, 3);
  const G = new THREE.ExtrudeGeometry(sekil, { depth: max(kalin - 2 * pah, 0.0005), bevelEnabled: true, bevelThickness: pah, bevelSize: pah, bevelOffset: -pah, bevelSegments: kademe, curveSegments: bol });
  G.translate(0, 0, pah - kalin / 2); return G;
}
/** Yıldızıl çokgenden yumuşak kenarlı dolgu taban (y0..y1). */
export function taban(cok, y0, y1, pah) {
  const pos = [], nor = [], ix = [], n = cok.length, cx = cok.reduce((a, p) => a + p[0], 0) / n, cz = cok.reduce((a, p) => a + p[1], 0) / n;
  const pro = [[pah, y0, -1, 0], [pah * 0.3, y0 + pah * 0.3, -0.7, 0.7], [0, y0 + pah, 0, 1], [0, y1 - pah, 0, 1], [pah * 0.3, y1 - pah * 0.3, 0.7, 0.7], [pah, y1, 1, 0]];
  for (const [ic, y, ny, nd] of pro) for (let i = 0; i < n; i++) { const [x, z] = cok[i], a = cok[(i + n - 1) % n], b = cok[(i + 1) % n]; let tx = b[1] - a[1], tz = a[0] - b[0]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (tx * (x - cx) + tz * (z - cz) < 0) { tx = -tx; tz = -tz; } pos.push(x - tx * ic, y, z - tz * ic); nor.push(tx * nd, ny, tz * nd); }
  const yon = (cok[0][0] - cx) * (cok[1][1] - cz) - (cok[0][1] - cz) * (cok[1][0] - cx) > 0;
  const t = (a, b, c) => yon ? ix.push(a, b, c) : ix.push(a, c, b);
  for (let k = 0; k < pro.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; t(a, a + n, b); t(b, a + n, b + n); }
  for (const [k, y, ny] of [[0, y0, -1], [pro.length - 1, y1, 1]]) { const m = pos.length / 3; pos.push(cx, y, cz); nor.push(0, ny, 0); for (let i = 0; i < n; i++) ny < 0 ? t(m, k * n + i, k * n + (i + 1) % n) : t(m, k * n + (i + 1) % n, k * n + i); }
  return geo(pos, nor, null, ix);
}
/** Eğri yüzeyli ince yaprak: f(u,v)->[x,y,z] (u,v: 0..1), iki yüz + kenar. */
export function yaprak(f, nx, ny, kalin) {
  const pos = [], uv = [], ix = [], a = (nx + 1) * (ny + 1), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), e = 0.01;
  for (const s of [-0.5, 0.5]) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, p = f(u, v); A.set(...f(min(1, u + e), v)).sub(B.set(...f(max(0, u - e), v))); N.set(...f(u, min(1, v + e))).sub(B.set(...f(u, max(0, v - e)))); N.cross(A).normalize(); pos.push(p[0] + N.x * s * kalin, p[1] + N.y * s * kalin, p[2] + N.z * s * kalin); uv.push(u, v); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = j * (nx + 1) + i, q = p + 1, r = p + nx + 1, t = r + 1; ix.push(p, q, r, q, t, r, a + q, a + p, a + r, a + q, a + r, a + t); }
  const k = []; for (let i = 0; i < nx; i++) k.push(i); for (let j = 0; j < ny; j++) k.push(j * (nx + 1) + nx); for (let i = nx; i > 0; i--) k.push(ny * (nx + 1) + i); for (let j = ny; j > 0; j--) k.push(j * (nx + 1));
  for (let i = 0; i < k.length; i++) { const p = k[i], q = k[(i + 1) % k.length]; ix.push(p, a + p, q, q, a + p, a + q); }
  return geo(pos, null, uv, ix);
}
export function sekil(nokta, kapali = true) {
  const s = new THREE.Shape(); s.moveTo(nokta[0][0], nokta[0][1]);
  for (let i = 1; i < nokta.length; i++) { const p = nokta[i]; p.length === 2 ? s.lineTo(p[0], p[1]) : p.length === 4 ? s.quadraticCurveTo(...p) : s.bezierCurveTo(...p); }
  if (kapali) s.closePath(); return s;
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
/** yer, dönüş (radyan), ölçek -> Matrix4 */
export function yerlestir(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  return new THREE.Matrix4().compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s));
}

// ---------- Kalıp: parçaları tek iskeletli ağda toplar ----------
// oz: [pürüz, metal, ışıma, doku]  doku no'ları aşağıdaki gölgelendiricide.
export const DOKU = { duz: 0, ahsap: 1, kopuk: 2, metal: 3, kumas: 4, kil: 5, baga: 6, deri: 7, iris: 8, ak: 9, cizgi: 10, kurk: 11, agiz: 12, dis: 13, kadran: 14, tuy: 15 };
export class Kalip {
  constructor() { this.pos = []; this.nor = []; this.renk = []; this.oz = []; this.uv = []; this.si = []; this.sw = []; this.ix = []; }
  /** k: kemik no | (x,y,z)->[kemik,ağırlık,...]; renk: sayı | (x,y,z)->Color; m: Matrix4 */
  ekle(G, { k = 0, renk = 0xffffff, oz = [0.5, 0, 0, 0], m = null, uv = null }) {
    const P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, bas = this.pos.length / 3;
    const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = m && new THREE.Matrix3().getNormalMatrix(m), C = new THREE.Color(typeof renk === 'function' ? 0xffffff : renk);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); }
      this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z);
      const c = typeof renk === 'function' ? renk(v.x, v.y, v.z, i) : C; this.renk.push(c.r, c.g, c.b);
      this.oz.push(oz[0], oz[1], oz[2], (oz[3] || 0) / 32);
      if (uv) { const q = uv(v.x, v.y, v.z, i); this.uv.push(q[0], q[1]); } else this.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      const w = typeof k === 'function' ? k(v.x, v.y, v.z, i) : null;
      if (w) for (let j = 0; j < 4; j++) { this.si.push(w[j * 2] || 0); this.sw.push(w[j * 2 + 1] || 0); } else { this.si.push(k, 0, 0, 0); this.sw.push(1, 0, 0, 0); }
    }
    const ters = m && m.determinant() < 0, I = G.index, say = I ? I.count : P.count;
    for (let i = 0; i < say; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
      ters ? this.ix.push(bas + a, bas + c, bas + b) : this.ix.push(bas + a, bas + b, bas + c);
    }
    G.dispose(); return this;
  }
  get bos() { return !this.ix.length; }
  bitir() {
    const G = new THREE.BufferGeometry(), u8 = a => new Uint8Array(a.map(v => Math.round(kis(v, 0, 1) * 255)));
    G.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    G.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.nor.map(v => Math.round(kis(v, -1, 1) * 127))), 3, true));
    G.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(this.renk.map(v => Math.round(kis(v, 0, 1) * 65535))), 3, true));
    G.setAttribute('aOz', new THREE.BufferAttribute(u8(this.oz), 4, true));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    G.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4));
    const w = new Uint8Array(this.sw.length);
    for (let i = 0; i < this.sw.length; i += 4) {       // toplamı tam 255 olsun
      let t = this.sw[i] + this.sw[i + 1] + this.sw[i + 2] + this.sw[i + 3], kalan = 255;
      for (let j = 3; j > 0; j--) { w[i + j] = Math.round(this.sw[i + j] / t * 255); kalan -= w[i + j]; } w[i] = max(0, kalan);
    }
    G.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true));
    G.setIndex(this.ix); return G;
  }
}
export const renkKar = (a, b) => { const A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color(); return t => C.copy(A).lerp(B, kis(t, 0, 1)); };

// ---------- Ortak boya: tek çizimde ahşap, metal, köpük, kumaş, göz... ----------
const GURULTU = /* glsl */`
float kH(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float kG(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(kH(i),kH(i+vec3(1,0,0)),f.x),mix(kH(i+vec3(0,1,0)),kH(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(kH(i+vec3(0,0,1)),kH(i+vec3(1,0,1)),f.x),mix(kH(i+vec3(0,1,1)),kH(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
let _boya = null;
export function boya() {
  if (_boya) return _boya;
  const m = _boya = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.name = 'karakter-boya';
  m.customProgramCacheKey = () => 'kboya2';
  m.onBeforeCompile = s => {
    s.uniforms.uKenar = ORTAK.uKenar;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aOz; varying vec4 vOz; varying vec3 vBag; varying vec2 vUU;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vOz=aOz; vBag=position; vUU=uv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vOz; varying vec3 vBag; varying vec2 vUU; uniform vec3 uKenar; ${GURULTU}
      float kYuk(int t, vec3 p, vec2 u){
        if(t==2) return kG(p*34.)*.0042+kG(p*80.)*.0011;
        if(t==4) return (sin(p.x*520.)*sin(p.y*520.)+sin(p.z*520.)*.6)*.00045;
        if(t==5) return kG(vec3(sin(u.x*6.2832)*3.,cos(u.x*6.2832)*3.,u.y*1.5))*.005;
        if(t==11) return kG(p*vec3(95.,38.,95.))*.011;
        if(t==7) return kG(p*130.)*.0007;
        if(t==15) return kG(p*vec3(20.,7.,20.))*.034;
        return 0.; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      int kT=int(vOz.w*32.+.5); float kP=vOz.x, kI=vOz.z;
      if(kT==1){ vec3 q=vBag*vec3(9.,2.2,9.); float r=length(q.xz+kG(q*1.3)*1.1)*3.+kG(q*2.)*1.2; float d=.5+.5*sin(r*6.);
        diffuseColor.rgb*=mix(.62,1.12,d*.55+.45*kG(vBag*vec3(120.,9.,120.))); kP+=.08*(1.-d); }
      else if(kT==2){ float g=kG(vBag*24.); diffuseColor.rgb*=.95+.07*g; }
      else if(kT==3){ kP+=(kG(vBag*vec3(24.,200.,24.))-.5)*.10; diffuseColor.rgb*=.95+.1*kG(vBag*vec3(11.,60.,11.)); }
      else if(kT==5){ float g=kG(vec3(sin(vUU.x*6.2832)*5.,cos(vUU.x*6.2832)*5.,vUU.y*2.)); diffuseColor.rgb*=.7+.65*g; }
      else if(kT==11){ float g=kG(vBag*vec3(95.,38.,95.)); diffuseColor.rgb*=.5+.95*g; }
      else if(kT==15){ diffuseColor.rgb*=.80+.38*kG(vBag*vec3(20.,7.,20.)); }
      else if(kT==6){ float g=kG(vBag*vec3(7.,5.,9.)+1.7)+.45*kG(vBag*19.); float d=smoothstep(.70,.98,g)*mix(.22,1.,smoothstep(-.045,.005,vBag.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.035,.008),d*.86); diffuseColor.rgb*=.9+.25*kG(vBag*12.); }
      else if(kT==8){ float r=vUU.x, a=vUU.y*6.2832, w=fwidth(r)*1.2; vec3 ir=diffuseColor.rgb*(.75+.6*kG(vec3(cos(a)*7.,sin(a)*7.,r*2.)))*(1.05-.7*sin(a));
        ir=mix(ir,vec3(.02,.012,.012),smoothstep(.80-w,.88+w,r)); diffuseColor.rgb=mix(vec3(.006),ir,smoothstep(.56-w,.56+w,r)); }
      else if(kT==10){ float f=fract(vUU.x), w=fwidth(vUU.x); float b=smoothstep(.5-w,.5+w,f)*(1.-smoothstep(1.-w,1.,f))+(1.-smoothstep(0.,w,f))*0.; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.84,.80),b); }
      else if(kT==13){ float f=abs(fract(vUU.x)-.5); diffuseColor.rgb*=mix(1.,.55,smoothstep(.44,.5,f)); }
      else if(kT==14){ float r=length(vUU), a=atan(vUU.x,vUU.y)/6.2832*12.; float w=fwidth(r); float c=abs(fract(a+.5)-.5)/12.*6.2832*r;
        float k=(1.-smoothstep(.022,.03+w,c))*step(.70,r)*step(r,.90); k=max(k,(1.-smoothstep(.02,.03+w,abs(r-.96)))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.03,.03),k); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(kP,.04,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vOz.y*.92;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(kT==2||kT==4||kT==5||kT==7||kT==11||kT==15){ float h=kYuk(kT,vBag,vUU); vec3 sx=dFdx(vViewPosition), sy=dFdy(vViewPosition); vec2 dh=vec2(dFdx(h),dFdy(h));
        vec3 R1=cross(sy,normal), R2=cross(normal,sx); float dt=dot(sx,R1); vec3 gr=sign(dt)*(dh.x*R1+dh.y*R2);
        float pk=length(fwidth(vBag))*(kT==15?.2:1.), yak=1.-smoothstep(.0035,.011,pk); normal=normalize(abs(dt)*normal+gr*yak); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*kI*2.6; if(kI>.2) diffuseColor.rgb*=.35;
      float kF=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
      totalEmissiveRadiance+=(diffuseColor.rgb*.5+.06)*kF*(kT==2?.4:.18)*(1.-vOz.y);
      if(kT==2) totalEmissiveRadiance+=vec3(.06,.07,.085);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 dn=inverseTransformDirection(geometryNormal,viewMatrix); float kn=smoothstep(.45,1.,1.-saturate(dot(geometryNormal,geometryViewDir)))*saturate(.35-dot(dn,vec3(.4,0.,.75)))*(1.-.95*saturate(dn.y*dn.y));
        reflectedLight.directSpecular+=uKenar*kn*(diffuseColor.rgb*.8+.2); reflectedLight.indirectSpecular*=1.+metalnessFactor*.9; }`);
  };
  return m;
}
let _cam = null;
/** Vizör camı: tek saydam malzeme, rengi köşe renginden. */
export function camBoya() {
  if (_cam) return _cam;
  _cam = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.34, roughness: 0.06, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.35 });
  _cam.name = 'karakter-cam'; _cam.customProgramCacheKey = () => 'kcam1';
  _cam.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=diffuseColor.rgb; float kF=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.); diffuseColor.a=mix(.22,.8,kF);'); };
  return _cam;
}

// ---------- Hayalet: derinlik ön geçişi + tek fresnel gölgelendirici ----------
const ERA_RENK = [0xf2a541, 0xff5a4a, 0x2fd6ff];
export const zaman = { value: 0 };
let _on = null; const _hay = [];
const HV = (ek) => /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aOz; varying vec3 vG;
varying vec3 vN; varying vec3 vK; varying float vY; varying vec3 vR;
void main(){
  vG=vec3(aOz.w*32.,uv);
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vN=normalize(transformedNormal); vK=-mvPosition.xyz; vY=(modelMatrix*vec4(transformed,1.)).y; ${ek}
}`;
export function hayaletOn() {
  return _on ??= new THREE.ShaderMaterial({ vertexShader: HV('vR=vec3(1.);'), fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', colorWrite: false, transparent: true, depthWrite: true });
}
export function hayaletBoya(era) {
  return _hay[era] ??= new THREE.ShaderMaterial({
    uniforms: { uR: { value: new THREE.Color(ERA_RENK[era]) }, uZ: zaman }, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, vertexColors: true,
    vertexShader: HV('vR=color;').replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z-=.00002*gl_Position.w;'),
    fragmentShader: /* glsl */`
    uniform vec3 uR; uniform float uZ; varying vec3 vN; varying vec3 vK; varying float vY; varying vec3 vR; varying vec3 vG;
    void main(){
      vec3 n=normalize(vN), k=normalize(vK); float d=clamp(dot(n,k),0.,1.), f=pow(1.-d,2.2);
      float l=pow(dot(vR,vec3(.3,.55,.15)),.45);
      int tip=int(vG.x+.5); if(tip==8) l=vG.y<.62?.02:(vG.y>.86?.05:.42); if(tip==10) l*=fract(vG.y)>.5?1.35:.75;
      float t=.5+.5*sin(vY*95.-uZ*5.); float b=smoothstep(.96,1.,sin(vY*2.3-uZ*2.6));
      float isik=.35+.65*clamp(n.y*.5+.5,0.,1.);
      vec3 c=mix(uR,vec3(1.),smoothstep(.75,1.,l)*.38)*(.10+l*l*.95*isik)+mix(uR,vec3(1.),.18)*f*1.05+uR*b*.35;
      c*=.86+.14*t; float a=clamp(.66+.16*l+f*.4+b*.2,0.,.97)*(.90+.10*t);
      gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
