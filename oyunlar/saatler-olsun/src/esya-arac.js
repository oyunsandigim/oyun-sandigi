// Eşya atölyesi: geometri, malzeme, etiket ve simge yardımcıları
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from './malzeme.js';

export const PI = Math.PI, TAU = PI * 2;
export const RENK = {
  krem: '#fff0d4', kirmizi: '#e5383b', mavi: '#2f7de1', sari: '#ffc42e', yesil: '#2fb65a', mor: '#8e4fd6', turuncu: '#ff8a24',
  lacivert: '#1c2a52', kahve: '#4a2c1c', siyah: '#23202a', beyaz: '#ffffff', pembe: '#ff8fb8', gece: '#141a33', camgobegi: '#2fd6ff', macenta: '#ff3fb4', kehribar: '#f2a541',
};
// Bulmaca renkleri: her rengin ayrı şekli var (renk körü oyuncular için)
export const RENKLER = [
  { id: 'kirmizi', ad: 'Kırmızı', renk: RENK.kirmizi, sekil: 'daire' }, { id: 'mavi', ad: 'Mavi', renk: RENK.mavi, sekil: 'kare' },
  { id: 'sari', ad: 'Sarı', renk: RENK.sari, sekil: 'ucgen' }, { id: 'yesil', ad: 'Yeşil', renk: RENK.yesil, sekil: 'yildiz' },
  { id: 'mor', ad: 'Mor', renk: RENK.mor, sekil: 'kalp' }, { id: 'turuncu', ad: 'Turuncu', renk: RENK.turuncu, sekil: 'elmas' },
];
export const renkBul = r => RENKLER.find(x => x.id === r) || RENKLER[r] || RENKLER.find(x => x.renk === r) || { id: r, ad: '', renk: r || '#ffffff', sekil: 'daire' };
export const ERA_RENK = [RENK.kehribar, '#ff5a4a', RENK.camgobegi];

export function rastgele(t = 1) { return () => { t = (t + 0x6D2B79F5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }

// ---------- malzeme ----------
const DUZ = new Set(['cam', 'ayna', 'su', 'neon', 'isik', 'hologram']); // rengi köşe rengiyle taşınmayanlar
const GOLGESIZ = new Set(['cam', 'su', 'neon', 'isik', 'hologram']);
// Küçük eşyada kabartma dokusu yumrulu durmasın
const INCE = { plastik: { kabart: .2, puruz: .26 }, pirinc: { kabart: .5 }, bakir: { kabart: .5 }, ceviz: { kabart: .5, tekrar: 1.8 }, ahsap: { kabart: .5, tekrar: 1.8 }, lastik: { kabart: .4 }, seramik: { kabart: .3 }, altin: { kabart: .25, tekrar: .5 }, kopuk: { kabart: .35, tekrar: .7 } };
// tarif: 'plastik#ff0000' | { ad, renk, puruz, metal, isima, tekrar, yon } | Material
// Renkler köşelere yazılır: aynı malzemenin bütün renkleri tek çizimde toplanır.
function malzemeCoz(t) {
  if (t.isMaterial) return { m: t, renk: null, golge: !t.transparent && !t.userData.golgesiz };
  if (typeof t === 'string') { const [ad, r] = t.split('#'); t = { ad, renk: r && '#' + r }; }
  const { ad, renk, ...o } = { ...INCE[t.ad], ...t };
  if (DUZ.has(ad) || o.isima) return { m: mat(ad, { ...(renk && { renk }), ...o }), renk: null, golge: !GOLGESIZ.has(ad) };
  return { m: mat(ad, { ...o, koseRenk: true, ...(renk && { renk: '#ffffff' }) }), renk: renk || null, golge: true };
}
// Işıklı parçayı kademeli yakar: g = 0..1 (malzeme paylaşımlı kalır)
export function yakici(mesh, renk) {
  let son = -1; const c = new THREE.Color(renk).multiplyScalar(.22), sonuk = '#' + c.getHexString();
  return g => { const k = Math.round(Math.min(1, Math.max(0, g)) * 4); if (k === son) return; son = k; mesh.material = k ? mat('neon', { renk, isima: .5 + k * .6 }) : mat('plastik', { renk: sonuk }); };
}

// ---------- yapı: parçaları malzemeye göre birleştirir ----------
const _r = new THREE.Color(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
export function matris(p = [0, 0, 0], d = [0, 0, 0], o = 1) {
  return new THREE.Matrix4().compose(V(p), _q.setFromEuler(_e.set(d[0], d[1], d[2])).clone(), Array.isArray(o) ? V(o) : new THREE.Vector3(o, o, o));
}
export class Yapi {
  constructor(ad = '') { this.grup = new THREE.Group(); this.grup.name = ad; this.kova = new Map(); this.alt = []; this.m = new THREE.Matrix4(); this.golge = .35; }
  ek(tarif, geo, p, d, o) {
    const c = malzemeCoz(tarif), g = geo.clone();
    g.applyMatrix4(this.m.clone().multiply(matris(p, d, o)));
    if (!g.index) { const n = g.attributes.position.count, a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; g.setIndex(new THREE.BufferAttribute(a, 1)); }
    if (g.attributes.color && !c.renk) { /* geometri kendi rengini taşıyor */ } else {
      _r.set(c.renk || '#ffffff'); const n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) _r.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    g.morphAttributes = {};
    if (!this.kova.has(c.m)) this.kova.set(c.m, { golge: c.golge, l: [] });
    this.kova.get(c.m).l.push(g);
    return this;
  }
  ic(p, d, o, fn) { const eski = this.m; this.m = eski.clone().multiply(matris(p, d, o)); fn(this); this.m = eski; return this; }
  parca(ad, p = [0, 0, 0], d = [0, 0, 0], fn) {
    // Yalnız ötelenen parçanın konumu eşyaya göredir (ör. plaka.ust y=0.05'ten başlar).
    // Dönük duran parçayı boş bir üst grup taşır; onun konumu ve dönüşü 0'dan başlar.
    const y = new Yapi(ad), m = this.m.clone().multiply(matris(p, d)); y.golge = 0; y.yer = new THREE.Group();
    const e = m.elements; if (Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) < 1e-6) y.grup.position.set(e[12], e[13], e[14]); else y.yer.applyMatrix4(m);
    this.alt.push(y); if (fn) fn(y); return y;
  }
  bitir() {
    // tabana yakın ve aşağı bakan yüzeyler hafif koyulaşır (pişmiş gölge hissi)
    let en = 0; for (const { l } of this.kova.values()) for (const g of l) { g.computeBoundingBox(); en = Math.max(en, g.boundingBox.max.y); }
    const bant = Math.min(.8, Math.max(.15, en * .35));
    for (const [m, { golge, l }] of this.kova) {
      const g = l.length > 1 ? mergeGeometries(l) : l[0];
      if (!g) { console.error('birleşmedi', this.grup.name); continue; }
      if (m.vertexColors) {
        const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
        for (let i = 0; i < p.count; i++) {
          const ny = n.getY(i), t = Math.min(1, Math.max(0, p.getY(i) / bant));
          let f = 1 - this.golge * (1 - t) * (1 - Math.max(0, ny) * .85); if (ny < -.3) f *= .86;
          c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
        }
      }
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = golge; mesh.receiveShadow = golge;
      if (m.transparent) mesh.renderOrder = m.userData.sira || 1;
      this.grup.add(mesh);
    }
    for (const a of this.alt) { const g = a.bitir(); this.grup.add(g.position.lengthSq() || a.yer.matrix.equals(new THREE.Matrix4()) ? g : a.yer.add(g)); }
    return this.grup;
  }
}

// ---------- geometri ----------
function geoYap(p, n, u, ix, renk) {
  // üçgen yönünü köşe normaline göre düzelt
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3];
    const x1 = p[b] - p[a], y1 = p[b + 1] - p[a + 1], z1 = p[b + 2] - p[a + 2], x2 = p[c] - p[a], y2 = p[c + 1] - p[a + 1], z2 = p[c + 2] - p[a + 2];
    const s = (y1 * z2 - z1 * y2) * (n[a] + n[b] + n[c]) + (z1 * x2 - x1 * z2) * (n[a + 1] + n[b + 1] + n[c + 1]) + (x1 * y2 - y1 * x2) * (n[a + 2] + n[b + 2] + n[c + 2]);
    if (s < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  if (renk) g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3));
  g.setIndex(ix); return g;
}
// Torna: [r, y, köşe]  köşe: sayı = pah (0 keskin), 's' = yumuşak eğri noktası
export function torna(nok, seg = 26, { kose = .03, yay = TAU, bas = 0, dalga = null } = {}) {
  // yumuşak noktaların arasını Catmull-Rom ile sıklaştır
  if (nok.some(p => p[2] === 's')) nok = nok.flatMap((p, i) => {
    const q = nok[i + 1]; if (!q || (p[2] !== 's' && q[2] !== 's') || Math.hypot(q[0] - p[0], q[1] - p[1]) < .16) return [p];
    const a = p[2] === 's' && i ? nok[i - 1] : p, b = q[2] === 's' && nok[i + 2] ? nok[i + 2] : q, f = (k, t) => .5 * (2 * p[k] + (q[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * q[k] - b[k]) * t * t + (3 * p[k] - a[k] - 3 * q[k] + b[k]) * t * t * t);
    return [p, [Math.max(0, f(0, .33)), f(1, .33), 's'], [Math.max(0, f(0, .67)), f(1, .67), 's']];
  });
  const N = nok.length, H = [];
  const yon = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1e-6; return [x / l, y / l, l]; };
  const it = (r, y, d) => H.push([Math.max(0, r), y, d[1], -d[0]]);
  for (let i = 0; i < N; i++) {
    const p = nok[i], k = p[2] ?? kose, a = i ? yon(nok[i - 1], p) : null, b = i < N - 1 ? yon(p, nok[i + 1]) : null;
    if (!a || !b) { it(p[0], p[1], a || b); continue; }
    if (k === 's') { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; it(p[0], p[1], [x / l, y / l]); continue; }
    if (!k) { it(p[0], p[1], a); it(p[0], p[1], b); continue; }
    const t = Math.min(k, a[2] * .48, b[2] * .48), n = t > .12 ? 4 : t > .045 ? 2 : 1;
    for (let j = 0; j <= n; j++) {
      const s = j / n, q = 1 - s, A = [p[0] - a[0] * t, p[1] - a[1] * t], B = [p[0] + b[0] * t, p[1] + b[1] * t];
      const x = a[0] * q + b[0] * s, y = a[1] * q + b[1] * s, l = Math.hypot(x, y) || 1;
      it(q * q * A[0] + 2 * q * s * p[0] + s * s * B[0], q * q * A[1] + 2 * q * s * p[1] + s * s * B[1], [x / l, y / l]);
    }
  }
  const P = [], Nn = [], U = [], ix = [], R = Math.max(...nok.map(x => x[0])), cu = Math.max(1, Math.round(R * yay)); let v = 0;
  H.forEach((h, i) => {
    if (i) v += Math.hypot(h[0] - H[i - 1][0], h[1] - H[i - 1][1]);
    for (let j = 0; j <= seg; j++) {
      const t = bas + j / seg * yay, s = Math.sin(t), c = Math.cos(t), r = h[0] * (dalga ? dalga(t, h[1], h[0]) : 1);
      P.push(r * s, h[1], r * c); Nn.push(h[2] * s, h[3], h[2] * c); U.push(j / seg * cu, v);
      if (i && j < seg) { const w = seg + 1, a = (i - 1) * w + j, b = a + 1, d = i * w + j, e = d + 1; if (H[i - 1][0] > 1e-5) ix.push(a, b, d); if (h[0] > 1e-5) ix.push(b, e, d); }
    }
  });
  const g = geoYap(P, Nn, U, ix);
  if (dalga) dikisliNormal(g, seg + 1, H.length);
  return g;
}
// dalgalı tornada normalleri baştan hesapla, dikişi birleştir
function dikisliNormal(g, w, h) {
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < h; i++) { const a = i * w, b = a + w - 1, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
}
export const sil = (r, h, kose = .04, seg = 28, r2 = r) => torna([[0, 0], [r, 0], [r2, h], [0, h]], seg, { kose });
export const halka = (r1, r2, h, kose = .03, seg = 28) => torna([[r1, 0], [r2, 0], [r2, h], [r1, h], [r1, 0]], seg, { kose });

// Yuvarlak kenarlı kutu, ortası merkezde (s=0: keskin, 12 üçgen)
export function kutu(w, h, d, r = .06, s = 2) {
  r = Math.min(r, w / 2, h / 2, d / 2); s = Math.min(s, r < .07 ? 1 : r < .15 ? 2 : 4);
  const P = [], N = [], U = [], ix = [], b = [w / 2 - r, h / 2 - r, d / 2 - r], T = [];
  if (!s) { r = 0; b[0] = w / 2; b[1] = h / 2; b[2] = d / 2; T.push([-1, 0], [1, 0]); } else for (let i = 0; i <= s; i++) T.push([-1, Math.tan((i / s - 1) * PI / 4)]); if (s) for (let i = 0; i <= s; i++) T.push([1, Math.tan(i / s * PI / 4)]);
  const n = T.length, v = [0, 0, 0], q = [0, 0, 0];
  for (let e = 0; e < 3; e++) for (const yon of [-1, 1]) {
    const a = (e + 1) % 3, c = (e + 2) % 3, bas = P.length / 3;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      q[e] = yon; q[a] = T[i][1]; q[c] = T[j][1]; const l = Math.hypot(q[0], q[1], q[2]);
      v[e] = yon * b[e] + r * q[e] / l; v[a] = T[i][0] * b[a] + r * q[a] / l; v[c] = T[j][0] * b[c] + r * q[c] / l;
      P.push(v[0], v[1], v[2]); N.push(q[0] / l, q[1] / l, q[2] / l);
      U.push(e === 0 ? v[2] : v[0], e === 1 ? v[2] : v[1]);
      if (i < n - 1 && j < n - 1) { const A = bas + i * n + j; ix.push(A, A + 1, A + n, A + 1, A + n + 1, A + n); }
    }
  }
  return geoYap(P, N, U, ix);
}
// Tabanı y=0'da olan kutu
export const kutuT = (w, h, d, r, s) => kutu(w, h, d, r, s).translate(0, h / 2, 0);

export function ekstrude(sekil, kalin, { pah = .03, ps = 1, egri = 4, aci = .75 } = {}) {
  ps = Math.min(ps, pah < .05 ? 1 : 4);
  const g = new THREE.ExtrudeGeometry(sekil, { depth: Math.max(.001, kalin - 2 * pah), bevelEnabled: pah > 0, bevelThickness: pah, bevelSize: pah, bevelOffset: -pah, bevelSegments: ps, curveSegments: egri, steps: 1 });
  g.translate(0, 0, -(kalin - 2 * pah) / 2);
  const h = toCreasedNormals(g, aci), p = h.attributes.position, n = h.attributes.normal;
  for (const q of g.groups) if (q.materialIndex === 0) for (let i = q.start; i < q.start + q.count; i++) n.setXYZ(i, 0, 0, p.getZ(i) > 0 ? 1 : -1); // düz yüz düz kalsın
  h.clearGroups(); return h;
}
// Boru: noktalardan eğri; r sayı ya da t -> yarıçap; uc: yuvarlak uç; ref(p,t): kesitin x ekseni (yassi, ona dik eni çarpar)
export function tup(nok, r, { seg = 24, kenar = 8, kapali = false, uc = true, yassi = 1, gerilim = .5, ref } = {}) {
  const c = new THREE.CatmullRomCurve3(nok.map(V), kapali, 'catmullrom', gerilim), f = c.computeFrenetFrames(seg, kapali), R = typeof r === 'function' ? r : () => r;
  const P = [], N = [], U = [], ix = [], boy = c.getLength(), S = [], p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) S.push([i / seg, i, 0, 1, 0]);
  if (uc && !kapali) { S.unshift([0, 0, -1, .02, -1], [0, 0, -.7, .7, -.7]); S.push([1, seg, .7, .7, .7], [1, seg, 1, .02, 1]); }
  S.forEach(([t, i, ot, or, on], k) => {
    c.getPointAt(t, p); const q = R(t), T = f.tangents[i]; let A = f.normals[i], B = f.binormals[i]; if (ref) { A = ref(p, t).clone(); A.addScaledVector(T, -A.dot(T)).normalize(); B = T.clone().cross(A); } const nn = Math.sqrt(Math.max(0, 1 - on * on));
    for (let j = 0; j <= kenar; j++) {
      const a = j / kenar * TAU, x = Math.cos(a), y = Math.sin(a) * yassi;
      P.push(p.x + (A.x * x + B.x * y) * q * or + T.x * q * ot, p.y + (A.y * x + B.y * y) * q * or + T.y * q * ot, p.z + (A.z * x + B.z * y) * q * or + T.z * q * ot);
      const nx = Math.cos(a) * nn, ny = Math.sin(a) / yassi * nn, l = Math.hypot(nx, ny, on) || 1;
      N.push((A.x * nx + B.x * ny + T.x * on) / l, (A.y * nx + B.y * ny + T.y * on) / l, (A.z * nx + B.z * ny + T.z * on) / l);
      U.push(j / kenar, t * boy);
      if (k && j < kenar) { const w = kenar + 1, a0 = (k - 1) * w + j, d0 = k * w + j; ix.push(a0, a0 + 1, d0, a0 + 1, d0 + 1, d0); }
    }
  });
  return geoYap(P, N, U, ix);
}
export const simit = (R, r, seg = 28, kenar = 8, yay = TAU) => { const g = new THREE.TorusGeometry(R, r, kenar, seg, yay), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * R * yay, u.getY(i)); return g; };
export const kure = (r, seg = 20, yas = 14) => { const g = new THREE.SphereGeometry(r, seg, yas), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(TAU * r)), u.getY(i) * PI * r); return g; };
// Noktaları fonksiyonla eğip büken kopya
export function eg(g, fn) { g = g.clone(); const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
export const duzlem = (w, h, a = 1, b = 1) => new THREE.PlaneGeometry(w, h, a, b);
// Silindire sarılı etiket yüzeyi, ortası +Z'ye bakar
export const bant = (r, h, aci, r2 = r, seg = 18) => new THREE.CylinderGeometry(r2, r, h, seg, 1, true, -aci / 2, aci);
export const disk = (r, seg = 32) => new THREE.CircleGeometry(r, seg);

export function yuvarlakKare(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
// Köşeleri yuvarlatılmış çokgen
export function cokgen(nok, r = .05, S = THREE.Shape) {
  const s = new S(), n = nok.length;
  nok.forEach((p, i) => {
    const a = nok[(i + n - 1) % n], b = nok[(i + 1) % n], k = p[2] ?? r, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), t = Math.min(k, la * .48, lb * .48);
    const A = [p[0] + (a[0] - p[0]) / la * t, p[1] + (a[1] - p[1]) / la * t], B = [p[0] + (b[0] - p[0]) / lb * t, p[1] + (b[1] - p[1]) / lb * t];
    i ? s.lineTo(A[0], A[1]) : s.moveTo(A[0], A[1]); s.quadraticCurveTo(p[0], p[1], B[0], B[1]);
  });
  s.closePath(); return s;
}
export function daireDelik(s, x, y, r) { const p = new THREE.Path(); p.absarc(x, y, r, 0, TAU, true); s.holes.push(p); return s; }
export const daireSekil = r => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU); return s; };
export function disliSekil(r, dis, { derin = Math.min(r * .24, TAU * r / dis * .55), delik = r * .2, kol = 0 } = {}) {
  const p = [], k = TAU / dis, ic = r - derin;
  for (let i = 0; i < dis; i++) { const a = i * k; for (const [o, q] of [[-.29, ic], [-.15, r], [.15, r], [.29, ic]]) p.push([Math.cos(a + o * k) * q, Math.sin(a + o * k) * q, derin * .16]); }
  const s = cokgen(p, .03); if (delik) daireDelik(s, 0, 0, delik);
  if (kol) for (let i = 0; i < kol; i++) { // kollar arası boşluk
    const a = i / kol * TAU + .1, b = (i + 1) / kol * TAU - .1, r1 = Math.max(delik * 2, r * .3), r2 = ic * .8, h = new THREE.Path(), e = .1;
    h.absarc(0, 0, r2, a, b, false); h.absarc(0, 0, r1, b - e, a + e, true); h.closePath(); s.holes.push(h);
  }
  return s;
}
// SVG yolundan şekil (M L H V Q Z)
export function svgSekil(yol, olcek = 1, dx = 0, dy = 0) {
  const sp = new THREE.ShapePath(); let x = 0, y = 0; const X = v => (v + dx) * olcek, Y = v => (v + dy) * olcek;
  for (const m of yol.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const a = (m[2].match(/-?[\d.]+/g) || []).map(Number);
    if (m[1] === 'M') { [x, y] = a; sp.moveTo(X(x), Y(y)); for (let i = 2; i < a.length; i += 2) { x = a[i]; y = a[i + 1]; sp.lineTo(X(x), Y(y)); } }
    else if (m[1] === 'L') for (let i = 0; i < a.length; i += 2) { x = a[i]; y = a[i + 1]; sp.lineTo(X(x), Y(y)); }
    else if (m[1] === 'H') { x = a[0]; sp.lineTo(X(x), Y(y)); } else if (m[1] === 'V') { y = a[0]; sp.lineTo(X(x), Y(y)); }
    else if (m[1] === 'Q') for (let i = 0; i < a.length; i += 4) { x = a[i + 2]; y = a[i + 3]; sp.quadraticCurveTo(X(a[i]), Y(a[i + 1]), X(x), Y(y)); }
    else sp.currentPath.closePath();
  }
  // en büyük yol dış hat; ters yönlüler delik, aynı yönlüler ek dolu parça
  const l = sp.subPaths.map(p => ({ p, a: THREE.ShapeUtils.area(p.getPoints(4)) })).sort((a, b) => Math.abs(b.a) - Math.abs(a.a)), cev = q => { const S = new THREE.Shape(); S.curves = q.p.curves; S.currentPoint = q.p.currentPoint; return S; }, dolu = l.filter(q => q.a * l[0].a > 0).map(cev);
  dolu[0].holes = l.filter(q => q.a * l[0].a < 0).map(q => q.p); return dolu;
}
// Köpük kümesi: üst üste binen toplar
export function kopukGeo(toplar, seg = 12) {
  const l = toplar.map(([x, y, z, r, b = .9]) => kure(r, seg, Math.max(6, seg * .7 | 0)).scale(1, b, 1).translate(x, y, z));
  return mergeGeometries(l);
}
export const birlestir = l => mergeGeometries(l.map(g => { if (g.index) return g; g = g.clone(); g.setIndex([...Array(g.attributes.position.count).keys()]); return g; }));

// ---------- etiketler (tuval dokuları) ----------
const dokular = new Map();
let fontHazir = false;
export const FONT = (kalin, boy) => `${kalin} ${boy}px "Baloo 2", "Trebuchet MS", sans-serif`;
function fontBekle() {
  if (fontHazir || typeof document === 'undefined' || !document.fonts) return;
  fontHazir = true;
  const metin = 'AĞİıŞşÇçÖöÜü0123';
  Promise.all([500, 700, 800].map(k => document.fonts.load(`${k} 40px "Baloo 2"`, metin))).then(yazilariYenile, () => { });
}
// Yazı tipi sonradan yüklenirse etiketleri yeniden çizer
export function yazilariYenile() { for (const t of dokular.values()) { t.userData.ciz(); t.needsUpdate = true; } }
export function doku(anahtar, w, h, ciz) {
  let t = dokular.get(anahtar);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.userData.ciz = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = x.lineCap = 'round'; x.save(); ciz(x, w, h); x.restore(); };
    t.userData.ciz(); dokular.set(anahtar, t); fontBekle();
  }
  return t;
}
const eOnbellek = new Map();
// Etiket malzemesi. tur: 'mat' (kâğıt/emaye) | 'isik' (kendinden aydınlık ekran) | 'holo' (toplamalı ışık)
export function etiket(anahtar, w, h, ciz, { tur = 'mat', saydam = false, puruz = .55, metal = 0, isima = 1, cift = false, sira = 2 } = {}) {
  const k = [anahtar, tur, saydam, puruz, isima, cift].join('|');
  let m = eOnbellek.get(k);
  if (!m) {
    const map = doku(anahtar, w, h, ciz);
    if (tur === 'holo') m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, side: cift ? THREE.DoubleSide : THREE.FrontSide });
    else {
      m = new THREE.MeshStandardMaterial({ map, roughness: puruz, metalness: metal, transparent: saydam, side: cift ? THREE.DoubleSide : THREE.FrontSide });
      if (tur === 'isik') { m.color.set('#222222'); m.emissive.set('#ffffff'); m.emissiveMap = map; m.emissiveIntensity = isima; }
      if (saydam) { m.alphaTest = .02; m.depthWrite = false; }
      m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    }
    m.userData.sira = sira; m.userData.golgesiz = true; eOnbellek.set(k, m);
  }
  return m;
}
// Kutuya sığan yazı
export function yaz(x, metin, cx, cy, boy, renk = '#222', { kalin = 800, en = 1e9, kontur, kw = boy * .16, aralik = 0 } = {}) {
  x.font = FONT(kalin, boy); if ('letterSpacing' in x) x.letterSpacing = aralik + 'px';
  const g = x.measureText(metin).width; if (g > en) { boy *= en / g; x.font = FONT(kalin, boy); }
  cy += boy * .06;
  if (kontur) { x.strokeStyle = kontur; x.lineWidth = kw; x.strokeText(metin, cx, cy); }
  x.fillStyle = renk; x.fillText(metin, cx, cy); if ('letterSpacing' in x) x.letterSpacing = '0px';
}
export function rr(x, a, b, w, h, r, dolgu, cizgi, kal = 4) { x.beginPath(); x.roundRect(a, b, w, h, r); if (dolgu) { x.fillStyle = dolgu; x.fill(); } if (cizgi) { x.strokeStyle = cizgi; x.lineWidth = kal; x.stroke(); } }
// Süslü eski usul çerçeve
export function susluCerceve(x, w, h, renk, p = 14) {
  x.strokeStyle = renk; x.lineWidth = 6; x.beginPath(); x.roundRect(p, p, w - 2 * p, h - 2 * p, 10); x.stroke();
  x.lineWidth = 2; x.beginPath(); x.roundRect(p + 9, p + 9, w - 2 * p - 18, h - 2 * p - 18, 6); x.stroke();
  x.fillStyle = renk; for (const [a, b] of [[p, p], [w - p, p], [p, h - p], [w - p, h - p]]) { x.beginPath(); x.arc(a, b, 11, 0, TAU); x.fill(); }
}

// ---------- şekil ve simgeler (tuval) ----------
export function sekilCiz(x, ad, cx, cy, r) {
  x.beginPath();
  if (ad === 'daire') x.arc(cx, cy, r * .92, 0, TAU);
  else if (ad === 'kare') x.roundRect(cx - r * .82, cy - r * .82, r * 1.64, r * 1.64, r * .18);
  else if (ad === 'ucgen') { x.moveTo(cx, cy - r); x.lineTo(cx + r * 1.02, cy + r * .78); x.lineTo(cx - r * 1.02, cy + r * .78); }
  else if (ad === 'elmas') { x.moveTo(cx, cy - r * 1.1); x.lineTo(cx + r * .82, cy); x.lineTo(cx, cy + r * 1.1); x.lineTo(cx - r * .82, cy); }
  else if (ad === 'yildiz') for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .5 : r * 1.1; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  else if (ad === 'kalp') { x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.7, cy - r * .1, cx - r * .8, cy - r * 1.25, cx, cy - r * .42); x.bezierCurveTo(cx + r * .8, cy - r * 1.25, cx + r * 1.7, cy - r * .1, cx, cy + r); }
  x.closePath();
}
export function renkliSekil(x, renk, cx, cy, r, kontur = '#2a2230', kal = r * .16) { const R = renkBul(renk); sekilCiz(x, R.sekil, cx, cy, r); x.lineJoin = 'round'; x.strokeStyle = kontur; x.lineWidth = kal; x.stroke(); x.fillStyle = R.renk; x.fill(); }

const K = '#2a2230';
const bit = (x, dolgu, kal = 5) => { x.strokeStyle = K; x.lineWidth = kal; x.stroke(); if (dolgu) { x.fillStyle = dolgu; x.fill(); } };
const SIMGE = {
  makas(x) {
    for (const s of [-1, 1]) {
      x.save(); x.translate(0, 4); x.rotate(s * .47);
      x.beginPath(); x.moveTo(-6 * s, 8); x.lineTo(-7 * s, -34); x.quadraticCurveTo(-6 * s, -50, 2 * s, -53); x.lineTo(7 * s, 8); x.closePath(); bit(x, s < 0 ? '#c9d3e0' : '#eef3f8');
      x.beginPath(); x.arc(0, 32, 15, 0, TAU); x.moveTo(7.5, 32); x.arc(0, 32, 7.5, 0, TAU, true); x.strokeStyle = K; x.lineWidth = 5; x.stroke(); x.fillStyle = '#e5383b'; x.fill('evenodd');
      x.beginPath(); x.roundRect(-5, 4, 10, 16, 3); bit(x, '#e5383b', 4); x.restore();
    }
    x.beginPath(); x.arc(0, 6, 5, 0, TAU); bit(x, '#ffc42e', 4);
  },
  tarak(x) {
    x.rotate(-.3); x.beginPath(); x.moveTo(-46, -22); x.quadraticCurveTo(0, -34, 46, -22); x.lineTo(46, 28); x.lineTo(38, 28); x.lineTo(38, 0);
    for (let i = 0; i < 9; i++) { const a = 34 - i * 8.2; x.lineTo(a, 0); x.lineTo(a, 26); x.lineTo(a - 4.6, 26); x.lineTo(a - 4.6, 0); }
    x.lineTo(-38, 0); x.lineTo(-38, 28); x.lineTo(-46, 28); x.closePath(); bit(x, '#ff8a24', 5);
    x.beginPath(); x.moveTo(-36, -17); x.quadraticCurveTo(0, -26, 36, -17); x.strokeStyle = '#ffd0a0'; x.lineWidth = 4; x.stroke();
  },
  ustura(x) {
    x.translate(-6, 26);
    x.save(); x.rotate(.62); x.beginPath(); x.moveTo(-7, 4); x.lineTo(-9, -22); x.lineTo(-13, -26); x.lineTo(-13, -66); x.quadraticCurveTo(-13, -72, -6, -72); x.lineTo(13, -72); x.lineTo(13, -26); x.lineTo(7, -22); x.lineTo(7, 4); x.closePath(); bit(x, '#dfe7ef');
    x.fillStyle = '#fff'; x.fillRect(5, -68, 5, 40); x.fillStyle = '#9fb0c4'; x.fillRect(-10, -66, 4, 38); x.restore();
    x.save(); x.rotate(-.72); x.beginPath(); x.moveTo(-9, 6); x.quadraticCurveTo(-16, -30, -7, -64); x.quadraticCurveTo(0, -72, 8, -64); x.quadraticCurveTo(2, -30, 9, 6); x.quadraticCurveTo(0, 14, -9, 6); x.closePath(); bit(x, '#b3273a');
    x.fillStyle = '#ffc42e'; for (const b of [-24, -54]) { x.beginPath(); x.arc(-2, b, 3, 0, TAU); x.fill(); } x.restore();
    x.beginPath(); x.arc(0, 0, 5, 0, TAU); bit(x, '#ffc42e', 4);
  },
  firca(x) {
    x.beginPath(); x.moveTo(-17, 2); x.bezierCurveTo(-34, -18, -30, -48, 0, -50); x.bezierCurveTo(30, -48, 34, -18, 17, 2); x.closePath(); bit(x, '#f6e3bd');
    x.strokeStyle = '#8a6a4a'; x.lineWidth = 3; for (const i of [-2, -1, 0, 1, 2]) { x.beginPath(); x.moveTo(i * 6, 0); x.quadraticCurveTo(i * 10, -20, i * 9, -38); x.stroke(); }
    x.beginPath(); x.moveTo(-18, 12); x.bezierCurveTo(-10, 22, -12, 26, -20, 34); x.quadraticCurveTo(-24, 48, 0, 50); x.quadraticCurveTo(24, 48, 20, 34); x.bezierCurveTo(12, 26, 10, 22, 18, 12); x.closePath(); bit(x, '#e5383b');
    x.beginPath(); x.roundRect(-21, 0, 42, 13, 4); bit(x, '#ffc42e'); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-9, 38, 4, 6, .3, 0, TAU); x.fill();
  },
  sabun(x) {
    x.beginPath(); x.roundRect(-44, -4, 88, 46, 20); bit(x, '#ff6fa3'); x.beginPath(); x.roundRect(-44, -10, 88, 40, 19); bit(x, '#ff9cc2');
    x.beginPath(); x.ellipse(0, 10, 28, 11, 0, 0, TAU); x.strokeStyle = '#d84f86'; x.lineWidth = 4; x.stroke(); yaz(x, 'SABUN', 0, 10, 13, '#b93268');
    for (const [a, b, r] of [[-22, -26, 12], [2, -36, 9], [24, -25, 14], [14, -46, 5]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); bit(x, '#c8f0ff', 4); x.fillStyle = '#fff'; x.beginPath(); x.arc(a - r * .3, b - r * .3, r * .28, 0, TAU); x.fill(); }
  },
  biyik(x) {
    x.translate(0, 2); x.beginPath(); x.moveTo(0, -8);
    x.bezierCurveTo(10, -24, 30, -20, 34, -4); x.bezierCurveTo(37, 6, 47, 2, 45, -14); x.bezierCurveTo(60, 8, 44, 26, 24, 22); x.bezierCurveTo(12, 20, 4, 12, 0, 6);
    x.bezierCurveTo(-4, 12, -12, 20, -24, 22); x.bezierCurveTo(-44, 26, -60, 8, -45, -14); x.bezierCurveTo(-47, 2, -37, 6, -34, -4); x.bezierCurveTo(-30, -20, -10, -24, 0, -8); x.closePath(); bit(x, '#3a2a26', 5);
    x.strokeStyle = '#8a675a'; x.lineWidth = 3; for (const s of [-1, 1]) for (const d of [0, 7]) { x.beginPath(); x.moveTo(s * 7, -2 + d * .6); x.quadraticCurveTo(s * 18, -8 + d, s * 27, 4 + d); x.stroke(); }
  },
  ok(x) { x.beginPath(); x.moveTo(-42, -12); x.lineTo(4, -12); x.lineTo(4, -34); x.lineTo(44, 0); x.lineTo(4, 34); x.lineTo(4, 12); x.lineTo(-42, 12); x.closePath(); bit(x, '#ffc42e'); },
  damla(x) { x.beginPath(); x.moveTo(0, -46); x.bezierCurveTo(14, -18, 32, -4, 32, 16); x.arc(0, 16, 32, 0, PI); x.bezierCurveTo(-32, -4, -14, -18, 0, -46); x.closePath(); bit(x, '#4db8ff'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-13, 14, 5, 11, .3, 0, TAU); x.fill(); },
  saat(x) { x.beginPath(); x.arc(0, 0, 42, 0, TAU); bit(x, '#fff6e0', 7); x.strokeStyle = K; x.lineWidth = 7; x.beginPath(); x.moveTo(0, -26); x.lineTo(0, 0); x.lineTo(18, 10); x.stroke(); for (let i = 0; i < 12; i++) { x.fillStyle = K; x.beginPath(); x.arc(Math.sin(i * PI / 6) * 34, Math.cos(i * PI / 6) * 34, i % 3 ? 2 : 4, 0, TAU); x.fill(); } },
  el(x) { x.beginPath(); x.roundRect(-24, -6, 48, 46, 16); bit(x, '#ffd2a8'); for (const [a, h] of [[-24, 30], [-11, 40], [2, 40], [15, 32]]) { x.beginPath(); x.roundRect(a, -h, 11, h + 12, 5); bit(x, '#ffd2a8', 4); } x.fillStyle = '#ffd2a8'; x.fillRect(-20, 0, 42, 16); },
  ayak(x) { for (const s of [-1, 1]) { x.save(); x.translate(s * 19, s * 7); x.beginPath(); x.ellipse(0, -12, 13, 18, 0, 0, TAU); x.fillStyle = K; x.fill(); x.beginPath(); x.ellipse(0, 20, 9, 10, 0, 0, TAU); x.fill(); x.restore(); } },
  simsek(x) { x.beginPath(); x.moveTo(12, -46); x.lineTo(-26, 8); x.lineTo(-2, 8); x.lineTo(-12, 46); x.lineTo(28, -12); x.lineTo(4, -12); x.closePath(); bit(x, '#ffc42e'); },
  merdiven(x) { x.strokeStyle = K; x.lineCap = 'round'; for (const [r, k] of [[K, 13], ['#ffc42e', 6]]) { x.strokeStyle = r; x.lineWidth = k; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(s * 20, -42); x.lineTo(s * 24, 42); } for (let i = 0; i < 5; i++) { x.moveTo(-21, -30 + i * 15); x.lineTo(21, -30 + i * 15); } x.stroke(); } },
  soru(x) { yaz(x, '?', 0, 0, 90, '#ffc42e', { kontur: K, kw: 12 }); },
};
export const SIMGELER = Object.keys(SIMGE);
// Simgeyi tuvale çizer: merkez cx,cy; boy: kaplayacağı kare
export function simgeCiz(x, ad, cx, cy, boy) { x.save(); x.translate(cx, cy); x.scale(boy / 100, boy / 100); x.lineJoin = x.lineCap = 'round'; (SIMGE[ad] || SIMGE.soru)(x); x.restore(); }
