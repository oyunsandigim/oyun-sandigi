// Durağan geometriyi malzeme başına tek parçada toplayan yardımcı (çizim çağrısı az kalsın diye).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mat } from './malzeme.js';

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _b = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
const geoBellek = new Map();
const geo = (a, yap) => { let g = geoBellek.get(a); if (!g) geoBellek.set(a, g = yap()); return g; };

export class Yigin {
  constructor() { this.kova = new Map(); this.kok = new THREE.Matrix4(); this.don = null; this.karart = null; }
  // m: malzeme adı, [ad, secenek] ya da hazır malzeme
  ekle(m, g, x = 0, y = 0, z = 0, { rot, renk, olc, uv } = {}) {
    const hazir = m.isMaterial, ad = hazir ? m.uuid : Array.isArray(m) ? m[0] + JSON.stringify(m[1]) : m;
    let k = this.kova.get(ad); if (!k) this.kova.set(ad, k = { m, hazir, p: [], n: [], c: [], uv: [], i: [], s: 0 });
    _e.set(...(rot || [0, 0, 0])); _q.setFromEuler(_e); _b.set(...(typeof olc === 'number' ? [olc, olc, olc] : olc || [1, 1, 1])); _m.compose(_v.set(x, y, z), _q, _b).premultiply(this.kok); _n.getNormalMatrix(_m);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; _c.set(renk ?? '#fff'); const r = _c.r, gg = _c.g, b = _c.b, ters = _m.determinant() < 0;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); k.p.push(_v.x, _v.y, _v.z); const px = _v.x, py = _v.y, pz = _v.z;
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); k.n.push(_v.x, _v.y, _v.z); const a = this.karart ? this.karart(px, py, pz, _v.x, _v.y, _v.z) : 1, d = a.length ? a : [a, a, a];
      k.c.push(r * d[0], gg * d[1], b * d[2]);
      if (U) uv ? k.uv.push(uv[0] + (uv[2] - uv[0]) * U.getX(i), uv[1] + (uv[3] - uv[1]) * U.getY(i)) : k.uv.push(U.getX(i), U.getY(i)); else k.uv.push(0, 0);
    }
    const I = g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const a = I ? I.getX(i) : i, b2 = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; ters ? k.i.push(a + k.s, c + k.s, b2 + k.s) : k.i.push(a + k.s, b2 + k.s, c + k.s); }
    k.s += P.count; return this;
  }
  kutu(m, w, h, d, x, y, z, o = {}) { const r = Math.min(o.r ?? .15, w / 2.01, h / 2.01, d / 2.01); return this.ekle(m, r > 0 && !o.duz ? geo(`k${w},${h},${d},${r},${o.s || 1}`, () => new RoundedBoxGeometry(w, h, d, o.s || 1, r)) : geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), x, y, z, o); }
  sil(m, r1, r2, h, x, y, z, o = {}) { const s = o.s || 20; return this.ekle(m, geo(`s${r1},${r2},${h},${s},${o.acik || 0}`, () => new THREE.CylinderGeometry(r1, r2, h, s, 1, !!o.acik)), x, y, z, o); }
  kure(m, r, x, y, z, o = {}) { return this.ekle(m, geo(`r${r},${o.s || 16}`, () => new THREE.SphereGeometry(r, o.s || 16, Math.round((o.s || 16) * .7))), x, y, z, o); }
  halka(m, r, t, x, y, z, o = {}) { return this.ekle(m, geo(`h${r},${t},${o.s || 28},${o.yay || 0}`, () => new THREE.TorusGeometry(r, t, o.t || 8, o.s || 28, o.yay || Math.PI * 2)), x, y, z, o); }
  // profil: [yarıçap, yükseklik] noktaları
  torna(m, profil, x, y, z, o = {}) { return this.ekle(m, geo('t' + profil.join() + (o.s || 20), () => new THREE.LatheGeometry(yumusat(profil, o.keskin), o.s || 20)), x, y, z, o); }
  boru(m, noktalar, r, o = {}) { const e = new THREE.CatmullRomCurve3(noktalar.map(a => new THREE.Vector3(...a)), !!o.kapali, 'catmullrom', o.ger ?? .5); return this.ekle(m, new THREE.TubeGeometry(e, o.n || 24, r, o.s || 10, !!o.kapali), o.x || 0, o.y || 0, o.z || 0, o); }
  // yazı/resim levhası: +z'ye bakan düzlem
  levha(m, w, h, x, y, z, uv, o = {}) { return this.ekle(m, geo(`l${w},${h}`, () => new THREE.PlaneGeometry(w, h)), x, y, z, { ...o, uv }); }
  // bölünmüş yüzey (köşe karartması düzgün dağılsın)
  yuzey(m, w, h, nx, ny, x, y, z, o = {}) { return this.ekle(m, geo(`y${w},${h},${nx},${ny}`, () => new THREE.PlaneGeometry(w, h, nx, ny)), x, y, z, o); }
  bitir(grup, { alir = true, atar = false } = {}) {
    for (const k of this.kova.values()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k.c, 3)); if (k.hazir) g.setAttribute('uv', new THREE.Float32BufferAttribute(k.uv, 2));
      g.setIndex(k.s > 65535 ? new THREE.Uint32BufferAttribute(k.i, 1) : new THREE.Uint16BufferAttribute(k.i, 1));
      const [ad, s] = k.hazir ? [] : Array.isArray(k.m) ? k.m : [k.m, {}], ml = k.hazir ? k.m : mat(ad, { renk: '#ffffff', ...s, koseRenk: true });
      const o = new THREE.Mesh(g, ml); o.receiveShadow = alir && !ml.transparent; o.castShadow = atar && !ml.transparent; o.matrixAutoUpdate = false; if (ml.transparent) o.renderOrder = ml.name === 'cam' ? 5 : 6; grup.add(o);
    }
    this.kova.clear(); return grup;
  }
}
// Torna profili: ara noktalarla yumuşat (keskin: olduğu gibi)
function yumusat(p, keskin) { if (keskin || p.length < 3) return p.map(a => new THREE.Vector2(a[0], a[1])); const e = new THREE.CatmullRomCurve3(p.map(a => new THREE.Vector3(a[0], a[1], 0)), false, 'catmullrom', .25); return e.getPoints(p.length * 2).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)); }
