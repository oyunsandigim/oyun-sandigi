// Duvar Saati bölümünün sahnesi: dişliler, sarkaç, kapı, dev kadran, patronun görüntüsü ve yerel çarpışmalar.
import * as THREE from 'three';
import { mat } from '../malzeme.js';
import { esya, renkliSekil } from '../esya.js';
import { gugukYap, yumurtaYap } from '../karakter.js';

// Parkur (z azalarak ilerler): D1 yağ istasyonu, SIRA paslı dişliler, D2 tokmaklı köprü, D3 küçük kadran, D4, D5 yay, kapı
export const D1 = 52.7, D2 = 34.7, D3 = 7.7, D4 = -14.7, D5 = -33, SIRA_Z = [47.7, 43.3, 38.9], YUVA_X = [-4, 0, 4], KOLLAR = { k0: -5, k1a: -1.7, k1b: 1.7, k2: 5 };
const T = -60, R = 12, PI = Math.PI, KY = 13, SY = [4.4, 4.65, 4.9], ES = ['kirmizi', 'mavi', 'sari'], RENK = ['#f2a541', '#ff5a4a', '#2fd6ff'], EL = ['#ff9a1f', '#ff3b30', '#19c8ff'];
// Tırmanış dişlileri: her zamanda başka biri sağlam, yollar ayrılır
export const CARKLAR = [[69.6, 0.9, [0, 2], [1]], [65.6, 1.8, [0, 1], [2]], [61.6, 2.7, [1], [0, 2]], [57.8, 3.5, [2], [0, 1]]].flatMap(([z, y, sol, sag]) => [{ x: -2.6, y, z, e: sol }, { x: 2.6, y, z, e: sag }]);
const ROMEN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const GOVDE = ['ceviz', 'fayans', 'krom'], METAL = ['pirinc', 'krom', 'krom'], CARK = ['pirinc', 'bakir', 'krom'];
const yum = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), aci = a => Math.atan2(Math.sin(a), Math.cos(a)), kis = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), yumus = k => k * k * (3 - 2 * k);
const saatYer = (k, r) => [Math.sin(k * PI / 6) * r, T - Math.cos(k * PI / 6) * r];
const parlak = (renk, guc = 1, ay = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(renk).multiplyScalar(guc), transparent: true, depthWrite: false, ...ay });

// ---------- tuval yardımcıları ----------
function tuval(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.yenile = f => { x.save(); x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = x.lineCap = 'round'; f(x, w, h); x.restore(); t.needsUpdate = true; }; if (ciz) t.yenile(ciz); return t; }
const yazi = (x, s, cx, cy, boy, renk, en = 1e4, kontur) => { x.font = `800 ${boy}px "Baloo 2",sans-serif`; const g = x.measureText(s).width; if (g > en) x.font = `800 ${boy * en / g}px "Baloo 2",sans-serif`; if (kontur) { x.strokeStyle = kontur; x.lineWidth = boy * 0.16; x.strokeText(s, cx, cy); } x.fillStyle = renk; x.fillText(s, cx, cy); };
const kutuCiz = (x, a, b, w, h, r, d, c, k = 8) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = d; x.fill(); if (c) { x.strokeStyle = c; x.lineWidth = k; x.stroke(); } };
const TEMA = [{ zemin: '#fff0cf', yazi: '#6b2414', kenar: '#b98432' }, { zemin: '#ffffff', yazi: '#c81f33', kenar: '#2f7de1' }, { zemin: '#0a1636', yazi: '#9af6ff', kenar: '#ff4fd0' }];
function levha(w, h, px) { const t = tuval(px, Math.round(px * h / w)), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 0.28, roughness: 0.55, transparent: true })); m.userData.yok = () => { t.dispose(); m.material.dispose(); m.geometry.dispose(); }; let son = ''; return { m, ciz(k, f) { if (k === son) return; son = k; t.yenile(f); }, sifirla() { son = ''; } }; }
// Yumurta çatlağı: koyu çizgi, renkli parıltı; her zemin renginde okunur
const catlakDoku = renk => tuval(256, 256, (x, w) => { const g = x.createRadialGradient(128, 128, 8, 128, 128, 126); g.addColorStop(0, '#fff'); g.addColorStop(0.16, renk); g.addColorStop(0.7, renk + 'aa'); g.addColorStop(1, renk + '00'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (const [k, c] of [[15, '#2a0d08'], [6, '#fff7d8']]) { s = 7; x.strokeStyle = c; for (let i = 0; i < 9; i++) { let a = i * 0.698 + r() * 0.3, u = 0, px = 128, py = 128; x.lineWidth = k; x.beginPath(); x.moveTo(px, py); while (u < 105) { u += 18 + r() * 14; a += (r() - 0.5) * 0.7; px = 128 + Math.cos(a) * u; py = 128 + Math.sin(a) * u; x.lineTo(px, py); if (r() > 0.65) { x.lineTo(px + (r() - 0.5) * 40, py + (r() - 0.5) * 40); x.moveTo(px, py); } } x.stroke(); } } });
const sahandaDoku = () => tuval(256, 256, x => { x.fillStyle = '#fffdf4'; x.strokeStyle = '#e8d7b0'; x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 92 + Math.sin(a * 3 + 1) * 14 + Math.sin(a * 5) * 10; x[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.fill(); x.stroke(); const g = x.createRadialGradient(116, 112, 4, 128, 128, 48); g.addColorStop(0, '#ffe98a'); g.addColorStop(0.5, '#ffb91f'); g.addColorStop(1, '#f28a0c'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 46, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(112, 108, 12, 7, -0.6, 0, 7); x.fill(); });

// ---------- parçalar ----------
function cark(B, era, x, y, z, r, ad, { malzeme, kati = true } = {}) { // yüzeyi y'de duran yatay dişli basamak
  const k = 0.34, p = B.esya('disli', { era, pos: [x, y - k * 1.4, z], secenek: { r, dis: 18, kalinlik: k, malzeme: malzeme || CARK[era] }, kati: kati ? [{ tip: 'silindir', pos: [0, k * 0.7, 0], boy: [r * 2, k * 1.4, r * 2], r: r * 0.99 }] : false, ad });
  const g = p.gorseller[0], t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r * 0.76, 0.2, 40), mat(['ceviz', 'plastik', 'plastik'][era], { renk: ['#8a4f2a', '#f7f5ef', '#22315f'][era] })); t.position.y = k * 1.4 - 0.16; t.castShadow = t.receiveShadow = true; g.add(t);
  if (era === 2) { const n = new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, 0.05, 6, 44).rotateX(-PI / 2), mat('neon', { renk: '#2fd6ff', isima: 1.8 })); n.position.y = k * 1.4; g.add(n); }
  return p;
}
let kirikGeo = null;
function kirikYap(era, x) { // o zamanda kırılmış dişlinin kalıntısı (yalnız görüntü)
  if (!kirikGeo) { const s = new THREE.Shape(), P = []; for (let i = 0; i < 9; i++) for (const [o, q] of [[-0.29, 1.5], [-0.15, 1.9], [0.15, 1.9], [0.29, 1.5]]) P.push([(i + o) * 0.349 - 1.6, q]); P.forEach(([a, q], i) => s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q)); for (const [a, q] of [[1.45, 1.1], [1.7, 0.75], [1.2, 0.45], [-0.3, 0.2], [-1.2, 0.55], [-1.75, 0.8], [-1.5, 1.2]]) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); kirikGeo = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }).rotateX(-PI / 2); }
  const m = new THREE.Mesh(kirikGeo, mat(['bakir', 'celik', 'celik'][era], { renk: ['#7a4a30', '#8d6a55', '#5d6488'][era] })); m.castShadow = true; m.rotation.set(0.35, x > 0 ? 2.4 : 0.6, x > 0 ? 0.42 : -0.42, 'YXZ'); const g = new THREE.Group(); g.add(m); return g;
}
function sutun(B, era, x, y, z, r = 0.2) { B.silindir({ era, pos: [x, (y - 34) / 2, z], r, yuk: y + 34, mat: era === 1 ? 'celik' : METAL[era], kati: false, dilim: 12, golge: false }); }
function guverte(B, x, y, z, w, d) { // üç zamana göre kaplanmış platform
  for (const e of [0, 1, 2]) {
    B.kutu({ era: e, pos: [x, y - 0.5, z], boy: [w, 1, d], mat: GOVDE[e], matAyar: e === 2 ? { renk: '#3a4684', puruz: 0.4 } : undefined, yuvar: 0.16 });
    B.kutu({ era: e, pos: [x, y - 0.32, z], boy: [w + 0.24, 0.2, d + 0.24], mat: METAL[e], kati: false, yuvar: 0.09 });
    if (e === 2) for (const s of [-1, 1]) B.kutu({ era: 2, pos: [x, y - 0.12, z + s * (d / 2 + 0.06)], boy: [w - 0.3, 0.07, 0.07], mat: 'neon', matAyar: { renk: s > 0 ? '#2fd6ff' : '#ff4fd0', isima: 1.9 }, kati: false, yuvar: 0.03, golge: false });
    if (w > 5) B.kutu({ era: e, pos: [x, y + 0.012, z], boy: [w - 1.6, 0.03, d - 1.1], mat: ['kadife', 'havlu', 'plastik'][e], matAyar: { renk: ['#8d1f3a', '#ff7467', '#31479c'][e] }, kati: false, yuvar: 0.014, golge: false });
  }
}
function sarkacYap(e) {
  const g = new THREE.Group(), ek = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }, M = mat(METAL[e]);
  ek(new THREE.CylinderGeometry(0.11, 0.11, 7.6, 12), M, 0, -3.8, 0); for (const s of [-1, 1]) ek(new THREE.CylinderGeometry(0.05, 0.05, 7.4, 8), mat('celik'), s * 0.28, -3.7, 0);
  ek(new THREE.LatheGeometry([[0, -0.42], [0.7, -0.38], [1.25, -0.2], [1.38, 0], [1.25, 0.2], [0.7, 0.38], [0, 0.42]].map(p => new THREE.Vector2(...p)), 44).rotateX(PI / 2), mat(['altin', 'plastik', 'krom'][e], e === 1 ? { renk: '#e5383b', puruz: 0.25 } : {}), 0, -8.3, 0);
  ek(new THREE.TorusGeometry(0.95, 0.07, 8, 40), e === 2 ? mat('neon', { renk: '#ff4fd0', isima: 2.4 }) : mat(e ? 'krom' : 'bakir'), 0, -8.3, 0.34); ek(new THREE.SphereGeometry(0.3, 20, 14), M, 0, 0, 0); return g;
}
function yayYap(m, r = 1.3, h = 1.5, sar = 4) { const P = []; for (let i = 0; i <= sar * 14; i++) { const a = i / 14 * 2 * PI; P.push(new THREE.Vector3(Math.cos(a) * r, i / (sar * 14) * h, Math.sin(a) * r)); } const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), sar * 26, 0.13, 8), m); o.castShadow = true; return o; }
function ibreYap(e) { // büyük, renkli, okunur ibre: -Z'yi (12'yi) gösterir
  const L = [6.6, 8.2, 8.8][e], w = [0.62, 0.42, 0.24][e], s = new THREE.Shape(); s.moveTo(-w * 0.7, -1.7); s.lineTo(w * 0.7, -1.7); s.lineTo(w, 0); s.lineTo(w * 0.55, L - 1.7); s.lineTo(w * 2.3, L - 1.7); s.lineTo(0, L); s.lineTo(-w * 2.3, L - 1.7); s.lineTo(-w * 0.55, L - 1.7); s.lineTo(-w, 0); s.closePath();
  const g = new THREE.Group(), geo = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 2 }).rotateX(-PI / 2), alt = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.17, bevelThickness: 0.02, bevelSegments: 1 }).rotateX(-PI / 2);
  const m = new THREE.MeshStandardMaterial({ color: EL[e], emissive: EL[e], emissiveIntensity: 0.35, roughness: 0.32, metalness: 0.1 }), a = new THREE.Mesh(geo, m), b = new THREE.Mesh(alt, mat('plastik', { renk: '#1d1720' })); a.position.y = 0.05; a.castShadow = a.receiveShadow = b.receiveShadow = true; g.add(a, b); g.userData = { m, yok: () => { geo.dispose(); alt.dispose(); m.dispose(); } }; return g;
}

export function kur(B, ctx) {
  const v = { carklar: [], pasli: [], kiriklar: [], kollar: {}, gorulen: new Set(), dok: 0, t: 0, ibreA: [0, 0, 0], bk: 1, bas: new THREE.Vector3(0, -7, T - 15), son: new THREE.Vector3(0, -7, T - 15), kus: null, kir: 0, pus: 0 };
  v.B = B; B.dogus = [0, 1, 2].map(() => [0, 0.1, 76.8]);
  tirmanis(B, v, ctx); kapi(B, v, ctx); meydan(B, v, ctx); patron(B, v, ctx);
  B.cikis({ pos: [0, 0, 0], boy: [900, 900, 900], kosul: d => !!d.cik });
  return v;
}

function tirmanis(B, v) {
  const boya = e => e === 2 ? { renk: '#3a4684' } : undefined;
  // 1) dişli merdiveni
  guverte(B, 0, 0, 76.6, 12, 6.8);
  CARKLAR.forEach((c, i) => { for (const e of [0, 1, 2]) { if (c.e.includes(e)) v.carklar.push({ p: cark(B, e, c.x, c.y, c.z, 1.95, `c${i}${e}`), w: i % 2 ? -0.32 : 0.32 }); else B.gorsel(kirikYap(e, c.x), { era: e, pos: [c.x, c.y - 0.95, c.z], sabit: true }); sutun(B, e, c.x, c.y - 0.5, c.z); } });
  guverte(B, 0, 4.2, D1, 12.5, 5); B.kontrol({ pos: [0, 7, D1], boy: [14, 6, 5], dogus: [0, 4.3, D1 + 0.6] });
  // 2) yağ vanaları (Geçmiş) ve üç şerit dişli; Şimdi ile Gelecek'te şeridin biri paslı, öbürleri kırık
  YUVA_X.forEach((x, i) => {
    B.esya('vana', { era: 0, pos: [x, 4.2, D1 - 1.6], kati: [{ boy: [0.9, 1.6, 0.7] }], secenek: { tur: 'sicak' } });
    B.etkilesim({ era: 0, pos: [x, 5.0, D1 - 1.4], r: 1.8, yazi: 'Yağla', sure: 0.7, eylem: 'yagla', veri: i, yaziY: 1.2, kosul: d => !d.yag[i] });
    for (const e of [0, 1, 2]) { // renk + şekil tabelası (renk körü de seçebilsin)
      const l = levha(1.7, 1.7, 256), z = e ? SIRA_Z[0] - 0.4 : D1 - 1.9; l.ciz('a', (c, w) => { kutuCiz(c, 8, 8, w - 16, w - 16, 60, TEMA[e].zemin, TEMA[e].kenar, 14); renkliSekil(c, ES[i], w / 2, w / 2, 74); }); B.era(e).add(l.m); l.m.position.set(x, e ? 7.4 : 6.8, z);
      B.silindir({ era: e, pos: [x, e ? 17 : 5.4, z - 0.1], r: 0.05, yuk: e ? 18 : 2.4, mat: 'celik', kati: false, dilim: 6, golge: false }); for (const q of SIRA_Z) sutun(B, e, x, 4, q);
    }
    SIRA_Z.forEach((z, q) => { v.carklar.push({ p: cark(B, 0, x, SY[q], z, 1.85, `s${i}${q}`), w: (i + q) % 2 ? -0.4 : 0.4 }); for (const e of [1, 2]) { const g = kirikYap(e, x || (q % 2 ? 1 : -1)); B.gorsel(g, { era: e, pos: [x, SY[q] - 1.2, z] }); v.kiriklar.push({ e, i, g }); } });
  });
  for (const e of [1, 2]) SIRA_Z.forEach((z, q) => { const p = cark(B, e, 0, SY[q], z, 1.85, `pas${e}${q}`), pas = []; p.gorseller[0].traverse(o => { if (o.isMesh && o.material.name !== 'neon') pas.push([o, o.material]); }); let l = null; if (!q) { l = levha(2, 0.72, 256); l.ciz('p', (c, w, h) => { kutuCiz(c, 5, 5, w - 10, h - 10, 26, '#7a3d16', '#ffd23c', 8); yazi(c, 'PASLI!', w / 2, h / 2 + 4, 58, '#fff'); }); B.era(e).add(l.m); } v.pasli.push({ e, q, p, pas, k: 0, l, durum: null }); });
  // 3) sallanan tokmakların altından dar köprü
  guverte(B, 0, 5.1, D2, 11, 3.4); B.kontrol({ pos: [0, 8, D2], boy: [13, 6, 3.4], dogus: [0, 5.2, D2 + 0.2] }); guverte(B, 0, 5.1, 29, 3.4, 8);
  v.tokmak = [[30.6, 0], [27, 1.7]].map(([z, f]) => ({ z, f, g: [0, 1, 2].map(e => { const s = sarkacYap(e); s.scale.setScalar(0.62); s.position.set(0, 11.4, z); B.era(e).add(s); return s; }) }));
  for (const e of [0, 1, 2]) for (const z of [30.6, 27]) { for (const s of [-1, 1]) B.silindir({ era: e, pos: [s * 5.6, -11, z], r: 0.3, yuk: 46, mat: GOVDE[e], matAyar: boya(e), kati: false, dilim: 20 }); B.kutu({ era: e, pos: [0, 11.7, z], boy: [12, 0.6, 0.8], mat: GOVDE[e], matAyar: boya(e), kati: false }); B.kutu({ era: e, pos: [0, 12.05, z], boy: [12.3, 0.16, 1], mat: METAL[e], kati: false, yuvar: 0.06 }); }
  // 4) pistonlar
  v.piston = [[1.5, 22.4, 5.2, 7], [-1.5, 18.8, 6.5, 8.2], [1.5, 15.2, 7.6, 9.2]].map(([x, z, a, b], i) => {
    const p = B.kutu({ pos: [x, a - 0.25, z], boy: [2.8, 0.5, 2.8], mat: GOVDE, hareketli: true, ad: 'p' + i, yuvar: 0.14 }); for (const e of [0, 1, 2]) { if (e === 2) p.gorseller[e].material = mat('krom', { renk: '#6a78d0' }); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 9, 20), mat('krom')); m.position.y = -4.7; m.castShadow = true; const k = new THREE.Mesh(new THREE.BoxGeometry(3, 0.16, 3), mat(METAL[e])); k.position.y = -0.12; const u = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.06, 32), mat(e === 2 ? 'neon' : ['kadife', 'havlu'][e], { renk: ['#8d1f3a', '#ff7467', '#2fd6ff'][e], ...(e === 2 && { isima: 1.1 }) })); u.position.y = 0.26; u.receiveShadow = true; p.gorseller[e].add(m, k, u); B.silindir({ era: e, pos: [x, a - 22, z], r: 0.95, yuk: 34, mat: METAL[e], kati: false, dilim: 26 }); B.silindir({ era: e, pos: [x, a - 5, z], r: 1.15, yuk: 0.5, mat: GOVDE[e], matAyar: boya(e), kati: false, dilim: 26 }); } return { p, x, z, a, b, f: i * 2.1 };
  });
  // 5) küçük kadran: süpüren ibrenin üstünden atla; yanda plaka cebi
  for (const e of [0, 1, 2]) {
    B.silindir({ era: e, pos: [0, 8.6, D3], r: 5.4, yuk: 0.8, mat: e === 2 ? 'plastik' : 'seramik', matAyar: { renk: ['#fbeccb', '#ffffff', '#1d2a5c'][e] }, dilim: 60 }); B.silindir({ era: e, pos: [0, 9.12, D3], r: 0.62, yuk: 0.3, mat: METAL[e] }); sutun(B, e, 0, 8.2, D3, 1.1);
    for (const [q, k, y] of [[5.4, 0.17, 8.86], [4.1, 0.04, 9]]) { const o = new THREE.Mesh(new THREE.TorusGeometry(q, k, 8, 70).rotateX(PI / 2), mat(e === 2 ? 'neon' : METAL[e], e === 2 ? { renk: '#2fd6ff', isima: 1.6 } : {})); B.gorsel(o, { era: e, pos: [0, y, D3], sabit: true }); }
    for (let k = 0; k < 12; k++) { const o = esya('sayi', { n: k || 12, romen: e === 0, yuk: 0.8, malzeme: ['plastik#6b2414', 'plastik#e5383b', 'plastik#7ff3ff'][e], kalin: 0.08 }), g = new THREE.Group(); o.rotation.x = -PI / 2; o.position.z = 0.4; g.add(o); B.gorsel(g, { era: e, pos: [Math.sin(k * PI / 6) * 4.72, 9.02, D3 - Math.cos(k * PI / 6) * 4.72], sabit: true }); }
  }
  guverte(B, -7.2, 9, D3, 4.4, 4); B.kontrol({ pos: [-1.4, 11, D3], boy: [18, 6, 10.8], dogus: [-7.2, 9.1, D3] });
  v.supur = [0, 1, 2].map(e => { const g = new THREE.Group(), m = mat(e === 2 ? 'neon' : 'plastik', e === 2 ? { renk: '#ff4fd0', isima: 1.7 } : { renk: ['#c0392b', '#2f7de1'][e], puruz: 0.3 }), s = new THREE.Shape(); s.moveTo(-0.2, -1.6); s.lineTo(0.2, -1.6); s.lineTo(0.24, 0); s.lineTo(0.14, 4.1); s.lineTo(0.44, 4.1); s.lineTo(0, 5.1); s.lineTo(-0.44, 4.1); s.lineTo(-0.14, 4.1); s.lineTo(-0.24, 0); s.closePath(); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).rotateX(-PI / 2), m); o.castShadow = true; g.add(o); g.position.set(0, 9.18, D3); B.era(e).add(g); return g; });
  // 6) dost köprüsü: senin dişlilerin, öbür zamandaki arkadaşın plakaya bastıkça havada
  v.kopru = []; for (const e of [0, 1, 2]) { [[1.3, -0.4, 9.2], [-1.3, -5, 9.45], [1.3, -9.6, 9.7]].forEach(([x, z, y], q) => { v.kopru.push({ e, x, y, z, k: 0, p: cark(B, e, x, y, z, 1.95, `k${e}${q}`), w: q % 2 ? -0.35 : 0.35 }); sutun(B, e, x, y - 7, z); }); }
  guverte(B, 0, 10, D4, 12, 5); B.kontrol({ pos: [0, 12.6, D4], boy: [14, 6, 5], dogus: [0, 10.1, D4] });
  for (const e of [0, 1, 2]) for (const [ad, x, y, z] of [['a', -7.2, 9, D3], ['b', 4.2, 10, D4 - 0.4]]) { B.plaka({ id: ad + e, era: e, pos: [x, y, z], r: 1.7 }); (v.plaka ||= []).push({ id: ad + e, e, p: B.esya('plaka', { era: e, pos: [x, y, z], secenek: { era: e, simge: 'ayak' }, hareketli: true }), k: 0 }); }
  // 7) binilen dev sarkaç
  v.sal = B.kutu({ pos: [0, 9, -24.1], boy: [3.6, 0.4, 3.6], mat: GOVDE, hareketli: true, ad: 'sarkac', yuvar: 0.14 }); v.salKol = [0, 1, 2].map(e => {
    const g = v.sal.gorseller[e]; if (e === 2) g.material = mat('krom', { renk: '#6a78d0' }); const u = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.04, 3.1), mat(['kadife', 'havlu', 'plastik'][e], { renk: ['#8d1f3a', '#ff7467', '#31479c'][e] })); u.position.y = 0.215; u.receiveShadow = true; const t = new THREE.Mesh(new THREE.LatheGeometry([[0, -1.1], [0.9, -0.9], [1.7, -0.35], [1.75, 0], [0, 0]].map(q => new THREE.Vector2(...q)), 40), mat(['altin', 'plastik', 'krom'][e], e === 1 ? { renk: '#e5383b', puruz: 0.25 } : {})); t.position.y = -0.18; t.castShadow = true; g.add(u, t);
    const k = new THREE.Group(); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 9.6, 12), mat(METAL[e])); o.position.set(s * 1.95, -4.8, 0); o.castShadow = true; k.add(o); } const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 5, 24).rotateZ(PI / 2), mat(METAL[e])); k.add(m); k.position.set(0, 18.7, -24.1); B.era(e).add(k); return k; });
  for (const e of [0, 1, 2]) { for (const s of [-1, 1]) B.silindir({ era: e, pos: [s * 5.4, -7, -24.1], r: 0.42, yuk: 54, mat: GOVDE[e], matAyar: boya(e), kati: false }); B.kutu({ era: e, pos: [0, 18.9, -24.1], boy: [12, 0.9, 1.2], mat: GOVDE[e], matAyar: boya(e), kati: false }); }
  // 8) yay: kapı katına fırlatır
  guverte(B, 0, 10.2, D5, 8, 4); B.kontrol({ pos: [0, 12.8, D5], boy: [10, 5.5, 4], dogus: [0, 10.3, D5 + 1] }); B.silindir({ pos: [0, 10.4, D5 - 0.7], r: 1.4, yuk: 0.36, mat: 'kadife', matAyar: { renk: '#8e4fd6' }, yayli: 14, ad: 'yay' }); for (const e of [0, 1, 2]) { const o = yayYap(mat(e === 1 ? 'celik' : METAL[e]), 1.5, 0.3, 2); B.gorsel(o, { era: e, pos: [0, 10.2, D5 - 0.7], sabit: true }); }
  v.yayOk2 = B.esya('ok_isareti', { pos: [0, 12, D5 - 0.7], golge: false });
  // süs: dükkândan kaçıp saate saklanmış eşyalar
  const S = [[0, 'radyo', -4.3, 0, 74.2, 0.35], [0, 'sise_kolonya', 4.8, 0, 74.1, 0, { cesit: 0 }], [1, 'cay_bardagi', -4.8, 0, 74.2, 0], [1, 'tup_tv', 4, 0, 74.4, -0.3, { ekran: 'kus' }, 0.75], [2, 'lastik_ordek', -4.7, 0, 74.4, 0.4], [2, 'sprey', 4.9, 0, 74.2, 0],
    [0, 'pudra', -5.6, 4.2, 54, 0.3], [0, 'jilet_kutusu', 5.2, 4.2, 54.4, -0.8], [1, 'havlu_yigini', -4.5, 4.2, 53.8, 0.2, {}, 0.9], [1, 'takvim', 5, 4.2, 54, -0.2, { gun: '24' }], [2, 'sise_kolonya', -5.4, 4.2, 54, 0, { cesit: 1 }], [2, 'kalem_kutu', 5.4, 4.2, 54, 0],
    [0, 'krem_kutusu', -4.3, 5.1, 34.2, 0], [1, 'sabun', -4.3, 5.1, 34.2, 0.4], [2, 'gazoz_kapagi', -4.4, 5.1, 34.2, 0], ...[0, 1, 2].map(e => [e, 'firca_dev', 4.6, 5.1, 34, 0]),
    [0, 'hamam_tasi', -4.6, 10, D4 - 1, 0], [1, 'lastik_ordek', -4.6, 10, D4 - 1, 0.6], [2, 'radyo', -4.2, 10, D4 - 1, 0.4, {}, 0.8], [0, 'sise_kolonya', 5.6, KY, -37.3, 0, { cesit: 2 }], [1, 'cay_bardagi', 5.5, KY, -37.3, 0], [2, 'jilet_kutusu', 5.3, KY, -37.3, -0.6]];
  for (const [e, ad, x, y, z, donus, secenek = {}, olcek = 1] of S) B.esya(ad, { era: e, pos: [x, y, z], donus, secenek, olcek, sabit: true, kati: true });
  // dönen dev manzara dişlileri
  const D = [[-12, 3, 64, 6, 1], [13, 6, 58, 7, -0.83], [-14, 1, 46, 7, 0.7], [13, 3, 38, 6, -1], [-13, 9, 27, 6, 0.8], [13, 11, 17, 6, -0.8], [-15, 8, -4, 7, 0.7], [13, 5, -8, 6, -0.9], [-13, 14, -24, 6, 0.8], [14, 8, -32, 6, -0.8], [-19, 1, -62, 8, 0.5], [19.5, -1, -66, 8, -0.56], [18, 11, -78, 5, 0.8], [-18, 12, -79, 5, -0.8]];
  v.manzara = D.flatMap(([x, y, z, r, w]) => [0, 1, 2].map(e => { const g = esya('disli', { r: 1, dis: 26, kalinlik: 0.13, malzeme: CARK[e], dik: true }); g.scale.setScalar(r); g.position.set(x, y, z); g.rotation.y = z < -75 ? 0 : x > 0 ? -1.05 : 1.05; B.era(e).add(g); return { g, z, w: w * 0.35 }; }));
}

function kapi(B, v, ctx) {
  guverte(B, 0, KY, -39.2, 13.5, 6); guverte(B, 0, KY, -43.6, 7, 3); B.kontrol({ pos: [0, KY + 3, -38.4], boy: [15, 6, 4.4], dogus: [0, KY + 0.1, -37.6] }); B.bolge({ pos: [0, KY + 3, -39], boy: [15, 7, 5.6], kamera: { mesafe: 10 } });
  for (const e of [0, 1, 2]) for (const s of [-1, 1]) { B.kutu({ era: e, pos: [s * 4.75, KY + 3.3, -42], boy: [4.8, 6.6, 0.8], mat: GOVDE[e], matAyar: e === 2 ? { renk: '#3a4684' } : undefined }); B.kutu({ era: e, pos: [s * 4.75, KY + 6.7, -42], boy: [5.1, 0.4, 1.1], mat: METAL[e], kati: false }); }
  for (const e of [0, 1, 2]) B.kutu({ era: e, pos: [0, KY + 5.65, -42.1], boy: [6.6, 2, 0.7], mat: GOVDE[e], matAyar: e === 2 ? { renk: '#3a4684' } : undefined, kati: false });
  v.kapi = B.esya('kapi', { pos: [0, KY, -42], olcek: 0.8, secenek: { yazi: 'TARANMADAN GİRİLMEZ' } }); v.kapiKati = B.kati({ pos: [0, KY + 4, -42], boy: [6.4, 9, 0.7], ad: 'kapi' }); for (const s of [-1, 1]) B.kati({ pos: [s * 9, KY + 2, -42], boy: [9, 18, 0.7], kameraGec: true }); v.kapiK = 0;
  // sonuç panosu ve lambalar
  v.pano = levha(6.6, 1.4, 1024); v.pano.m.position.set(0, KY + 4.75, -41.2); B.kok.add(v.pano.m);
  v.lamba = Object.keys(KOLLAR).map((k, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14), null); m.position.set((i - 1.5) * 1.15, KY + 3.72, -41.25); B.kok.add(m); return { k, m, e: +k[1], yan: null }; });
  for (const k in KOLLAR) { const e = +k[1], p = B.esya('kol', { era: e, pos: [KOLLAR[k], KY, -39.2], olcek: 1.15, kati: [{ boy: [1.1, 1, 1.1] }], hareketli: true }); v.kollar[k] = { p, a: -0.7, geri: 0 }; B.etkilesim({ era: e, pos: [KOLLAR[k], KY + 0.8, -38.9], r: 1.8, yazi: 'ÇEK!', eylem: 'cek', veri: k, yaziY: 1.8, ara: 0.15, kosul: d => !d.kapi && !d.cek[k] && (k !== 'k1b' || d.cift) }); }
  // dev yay: meydana fırlatır
  v.yaylar = [0, 1, 2].map(e => { const g = new THREE.Group(), y = yayYap(mat(e === 1 ? 'celik' : METAL[e]), 1.25, 0.7, 3), t = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.7, 0.3, 40), mat('kadife', { renk: ['#8d1f3a', '#2f7de1', '#8e4fd6'][e] })); t.position.y = 0.75; t.castShadow = true; g.add(y, t); g.position.set(0, KY, -44.3); B.era(e).add(g); return { g, y, t }; });
  v.yayOk = B.esya('ok_isareti', { pos: [0, KY + 1.8, -44.3], secenek: {}, golge: false }); v.yayT = -9;
  B.bolge({ pos: [0, KY + 1.2, -44.3], boy: [3.4, 2.4, 2.2], gir: c => { v.yayT = v.t; c.ses.cal('sicrama'); c.ucur((Math.random() - 0.5) * 4, 0.05, T + 7.2, 1.7, 4); } });
}

function meydan(B, v) {
  B.kontrol({ pos: [0, 2, T], boy: [26, 9, 25], dogus: [0, 0.1, T + 7] }); B.bolge({ pos: [0, 5, T], boy: [30, 24, 28], kamera: { mesafe: 10.6 } });
  const M = ['seramik', 'seramik', 'plastik'], C = ['#fbeccb', '#ffffff', '#16204a'];
  for (const e of [0, 1, 2]) {
    B.silindir({ era: e, pos: [0, -0.5, T], r: 8.4, yuk: 1, mat: M[e], matAyar: { renk: C[e], ...(e === 2 && { puruz: 0.35 }) }, dilim: 72 });
    B.silindir({ era: e, pos: [0, -2.2, T], r: 7, rUst: 8.2, yuk: 2.6, mat: GOVDE[e], matAyar: e === 2 ? { renk: '#3a4684' } : undefined, dilim: 60, kati: false });
    const h = (r, k, m, y = 0) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, k, 10, 90).rotateX(PI / 2), m); o.receiveShadow = true; B.gorsel(o, { era: e, pos: [0, y, T], sabit: true }); };
    h(8.35, 0.05, mat(e === 2 ? 'neon' : METAL[e], e === 2 ? { renk: '#2fd6ff', isima: 1.6 } : {}), 0);
    // göbek ve çevirme vanaları
    B.silindir({ era: e, pos: [0, 0.2, T], r: 1.15, yuk: 0.4, mat: METAL[e], dilim: 44 }); B.silindir({ era: e, pos: [0, 0.44, T], r: 0.6, yuk: 0.2, mat: 'plastik', matAyar: { renk: EL[e] }, kati: false });
    for (const s of [-1, 1]) {
      const p = B.esya('vana', { era: e, pos: [s * 2.6, 0, T], secenek: { tur: s < 0 ? 'sicak' : 'soguk' }, kati: [{ boy: [0.8, 1.5, 0.7] }], hareketli: true }); (v.vana ||= []).push({ p, s, e, a: 0 });
      B.etkilesim({ era: e, pos: [s * 2.6, 0.9, T + 0.2], r: 2.1, yazi: s < 0 ? '↺ Sola çevir' : 'Sağa çevir ↻', eylem: 'cevir', veri: s, tut: true, yaziY: 1.4, kosul: d => d.asama === 'saat' });
    }
  }
  dilimler(B, v);
  v.ibre = [0, 1, 2].map(e => { const g = ibreYap(e); g.position.set(0, 0.03 + e * 0.13, T); B.kok.add(g); return g; });
  v.vurgu = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.32, 40).rotateX(-PI / 2), parlak('#fff', 1)); v.vurgu.renderOrder = 3; B.kok.add(v.vurgu);
  // hedef tabelaları
  v.tabela = [1, -1].map(s => { const g = new THREE.Group(), l = levha(6.2, 4.6, 768), a = s * 0.6, k = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.9, 0.3), mat('ceviz')); k.position.z = -0.17; k.castShadow = true; g.add(k, l.m); for (const q of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 7, 10), mat('celik')); d.position.set(q * 2.2, -5.2, -0.2); g.add(d); } g.position.set(Math.sin(a) * 13.6, 4.1, T - Math.cos(a) * 13.6); g.rotation.y = -a; g.scale.setScalar(0.01); B.kok.add(g); return { g, l, k, o: 0 }; }); v.kasa = GOVDE.map((g, e) => mat(g, e === 2 ? { renk: '#3a4684' } : {}));
  // rakam lambaları: gonga ve vuruşlara göre yanar
  v.ampulGeo = new THREE.SphereGeometry(0.2, 14, 10); v.ampul = Array.from({ length: 12 }, (_, k) => { const [x, z] = saatYer(k + 0.5, R - 0.05), m = new THREE.Mesh(v.ampulGeo, null); m.position.set(x, 0.24, z); B.kok.add(m); return m; }); v.ampulM = [mat('plastik', { renk: '#6b4a3a' }), ...RENK.map(r => mat('neon', { renk: r, isima: 2.4 })), mat('neon', { renk: '#fff2b0', isima: 2.6 })];
  // Guguk'un evi
  for (const e of [0, 1, 2]) {
    const y0 = 5, Z = T - 19, D = e === 2 ? { renk: '#3a4684' } : e === 1 ? { renk: '#ff6a5a' } : undefined, dv = e === 1 ? 'plastik' : GOVDE[e];
    B.kutu({ era: e, pos: [0, y0 - 1, Z], boy: [10, 13, 3], mat: dv, matAyar: D, kati: false, yuvar: 0.3 }); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.7, 4.6), mat(['ceviz', 'plastik', 'krom'][e], { renk: ['#6a3a1e', '#2f7de1', '#6c78e0'][e] })); c.rotation.z = -s * 0.66; c.position.set(s * 3.1, y0 + 7.2, 0); c.castShadow = true; const g = new THREE.Group(); g.add(c); B.gorsel(g, { era: e, pos: [0, 0, Z], sabit: true }); B.silindir({ era: e, pos: [s * 4.4, y0 - 1.4, Z + 1.7], r: 0.34, yuk: 12, mat: METAL[e], kati: false }); }
    const kap = new THREE.Mesh(new THREE.CircleGeometry(2.5, 40), new THREE.MeshBasicMaterial({ color: ['#2a120a', '#3a1618', '#0a0f2a'][e] })); B.gorsel(kap, { era: e, pos: [0, y0 - 0.6, Z + 1.56] }); const cer = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.28, 12, 48), mat(e === 2 ? 'neon' : METAL[e], e === 2 ? { renk: '#ff4fd0', isima: 1.8 } : {})); B.gorsel(cer, { era: e, pos: [0, y0 - 0.6, Z + 1.6], sabit: true });
    for (const s of [-1, 1]) { const g = new THREE.Group(), k = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 0.2, 32, 1, false, s < 0 ? PI : 0, PI).rotateX(PI / 2), mat(e === 1 ? 'plastik' : GOVDE[e], { renk: ['#a85c30', '#ffffff', '#8f9be0'][e] })); k.castShadow = true; k.position.x = -s * 2.45; g.add(k); g.position.set(s * 2.45, y0 - 0.6, Z + 1.8); B.era(e).add(g); (v.kapak ||= []).push({ g, s }); }
  }
  v.can = [-1, 1].flatMap(s => [0, 1, 2].map(e => { const g = esya('can', { tur: 'can' }); g.scale.setScalar(1.7); g.position.set(s * 7.4, 8.5, T - 18); B.era(e).add(g); return g; }));
  // son: üç zamanın ışığı
  v.isikGrup = new THREE.Group(); v.isikGrup.position.set(0, 0, T); for (let i = 0; i < 3; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(4.4 - i * 0.5, 4.4 - i * 0.5, 9, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { r: { value: new THREE.Color(RENK[i]) }, a: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 r; uniform float a; void main(){ float k=pow(1.-u.y,2.)*(.55+.45*sin(u.x*50.)); gl_FragColor=vec4(r*k*a,k*a); }' })); h.position.y = 4.5; v.isikGrup.add(h); } v.isikGrup.visible = false; B.kok.add(v.isikGrup);
}

// Kadranın dış halkası 12 dilim: patron kızınca bazıları titrer, düşer, sonra geri gelir
function dilimler(B, v) {
  const A = PI / 12 - 0.008, s = new THREE.Shape(); s.absarc(0, 0, R, PI / 2 - A, PI / 2 + A, false); s.absarc(0, 0, 8.46, PI / 2 + A, PI / 2 - A, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false, curveSegments: 10 }).rotateX(-PI / 2).translate(0, -0.9, 10.2);
  const kenar = new THREE.TorusGeometry(R, 0.2, 8, 10, 2 * A).rotateZ(PI / 2 - A).rotateX(-PI / 2).translate(0, -0.1, 10.2), cg = new THREE.BoxGeometry(0.1, 0.04, 0.34), cb = new THREE.BoxGeometry(0.22, 0.04, 0.6); v.uyariM = mat('plastik', { renk: '#ff3b30', isima: 0.7 });
  v.dilim = Array.from({ length: 12 }, (_, k) => {
    const a = k * PI / 6, [x, z] = saatYer(k, 10.2), D = { k, x, z, a, y: 0, g: [], govde: [], kati: [], uyari: null };
    for (const e of [0, 1, 2]) {
      const gr = new THREE.Group(), m = mat(e ? 'plastik' : 'seramik', { renk: ['#e7c48a', '#ffd9d2', '#22315f'][e] }), o = new THREE.Mesh(g, m), h = new THREE.Mesh(kenar, mat(e === 2 ? 'neon' : METAL[e], e === 2 ? { renk: '#ff4fd0', isima: 1.6 } : {})); o.receiveShadow = o.castShadow = h.castShadow = true; gr.add(o, h);
      const n = esya('sayi', { n: k || 12, romen: e === 0, yuk: e ? 1.75 : 1.6, malzeme: ['plastik#6b2414', 'plastik#e5383b', 'plastik#7ff3ff'][e], kalin: 0.14 }), ng = new THREE.Group(); n.rotation.x = -PI / 2; n.position.z = 0.85; n.traverse(q => { q.receiveShadow = true; }); ng.add(n); ng.position.set(0, 0.05, 0.25); ng.rotation.y = a; gr.add(ng);
      const im = new THREE.InstancedMesh(cg, mat('plastik', { renk: ['#5a2412', '#23202a', '#7ff3ff'][e] }), 5), mm = new THREE.Matrix4(); for (let i = 0; i < 5; i++) { const q = (i - 2) * PI / 30; mm.makeRotationY(-q).setPosition(Math.sin(q) * 11.4, 0.02, 10.2 - Math.cos(q) * 11.4); if (i === 2) mm.scale(new THREE.Vector3(2, 1, 1.7)); im.setMatrixAt(i, mm); } gr.add(im);
      gr.position.set(x, 0, z); gr.rotation.y = -a; B.era(e).add(gr); D.g.push(gr); D.govde.push([o, m]);
    }
    for (const q of [-1, 1]) { const b = a + q * PI / 24; D.kati.push(B.kati({ pos: [Math.sin(b) * 10.1, -0.5, T - Math.cos(b) * 10.1], boy: [3, 1, 3.7], donus: -b })); } return D;
  });
}
const DUSUK = -9;
function dilimKare(v, d, dt, t, ctx) {
  const X = d.dus, s = X ? t - X.t : 99; if (X && s >= 0 && s < 1 && v.dusU !== X.i) { v.dusU = X.i; ctx.ses.cal('geri_sayim_basla', { perde: 0.6 }); ctx.ui.bildirim('Kırmızı dilimler düşecek, kaç!'); }
  for (const q of v.dilim) { const ic = X && X.ks.includes(q.k), uy = ic && s >= 0 && s < 1.8; let y = 0; if (ic) y = s < 1.8 ? 0 : s < 2.3 ? DUSUK * ((s - 1.8) / 0.5) ** 2 : s < 5.8 ? DUSUK : s < 6.8 ? DUSUK * (1 - yumus(s - 5.8)) : 0;
    q.y = Math.abs(q.y - y) > 3 && !ic ? yum(q.y, y, 6, dt) : ic ? y : yum(q.y, 0, 8, dt); const ac = y > -0.35; for (const k of q.kati) k.acik = ac; const g = q.g[ctx.era]; g.position.set(q.x + (uy ? Math.sin(t * 50 + q.k) * 0.05 : 0), q.y + (uy ? Math.abs(Math.sin(t * 31)) * 0.04 : 0), q.z); g.rotation.x = q.y * 0.05;
    const u = uy && (t * 6 | 0) % 2 === 0; for (const [o, m] of q.govde) { const h = u ? v.uyariM : m; if (o.material !== h) o.material = h; } }
}

function patron(B, v) {
  const k = v.kus = gugukYap(); v.kusG = new THREE.Group(); v.kusG.add(k.kok); v.kusG.traverse(o => { if (o.isMesh) o.castShadow = true; }); B.kok.add(v.kusG); v.kusD = { ruh: 'sinirli', yay: 0, konusma: 0, bakis: new THREE.Vector3(), firlat: false, tiras: 0 };
  v.kusKati = B.kati({ tip: 'silindir', pos: [0, -30, T], boy: [3, 3.4, 3], r: 1.5, ad: 'guguk', kameraGec: true }); v.kusKati.acik = false;
  v.kopuk = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 14, 10), mat('kopuk'), 60); v.kopuk.castShadow = true; v.kopuk.frustumCulled = false; v.kopuk.count = 0; v.kusG.add(v.kopuk);
  v.puskur = B.etkilesim({ pos: [0, 1, T], r: 4.4, yazi: 'Basılı tut: KÖPÜKLE!', eylem: 'puskur', tut: true, yaziY: -0.3, kosul: (d, c) => d.asama === 'sersem' && c.saat() > d.t0 + 0.8 });
  v.tirasE = B.etkilesim({ pos: [0, 1, T - 5.4], r: 4.8, yazi: d => `Basılı tut: TIRAŞ! (${Object.keys(d.tk).length})`, eylem: 'tiras', tut: true, yaziY: -0.3, kosul: d => d.asama === 'final' });
  // yumurta havuzu
  const cg = new THREE.CircleGeometry(1.95, 36).rotateX(-PI / 2), hg = new THREE.RingGeometry(0.93, 1, 48).rotateX(-PI / 2), ig = new THREE.CylinderGeometry(1.5, 1.7, 5, 30, 1, true).translate(0, 2.5, 0);
  const isin = r => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { r: { value: new THREE.Color(r) } }, vertexShader: 'varying float u; void main(){ u=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float u; uniform vec3 r; void main(){ gl_FragColor=vec4(r*1.3,pow(1.-u,1.8)*.5); }' });
  v.mat = EL.map(r => { const map = catlakDoku(r); return { c: new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), s: new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), h: parlak(r, 1.5), i: isin(r) }; });
  v.golgeM = parlak('#000', 1, { opacity: 0.42, polygonOffset: true, polygonOffsetFactor: -3 });
  v.im = Array.from({ length: 12 }, () => { const g = new THREE.Group(), c = new THREE.Mesh(cg), h = new THREE.Mesh(hg), i = new THREE.Mesh(ig), s = new THREE.Mesh(cg, v.golgeM); c.position.y = 0.3; h.position.y = 0.32; s.position.y = 0.29; c.renderOrder = 3; h.renderOrder = 3; g.add(c, h, i, s); g.visible = false; B.kok.add(g); const y = yumurtaYap(), k = y.kok || y; k.visible = false; k.traverse?.(o => { if (o.isMesh) o.castShadow = true; }); B.kok.add(k); return { g, c, h, i, s, k }; });
  const sm = new THREE.MeshStandardMaterial({ map: sahandaDoku(), transparent: true, depthWrite: false, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -3 }); v.sahan = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(cg, sm); m.position.y = -9; m.visible = false; m.receiveShadow = true; B.kok.add(m); return { m, t: -99, e: 0 }; }); v.sahanI = 0;
  // sarsıntı halkası (bir yerinde boşluk var)
  const A = 2 * PI - 1.1; v.halka = new THREE.Group(); v.halka.position.set(0, 0.03, T); const d1 = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.55, 90, 1, true, 0, A), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float u; void main(){ u=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float u; void main(){ gl_FragColor=vec4(mix(vec3(2.4,.5,1.9),vec3(1.4,.2,.9),u),.95-.6*u); }' })); d1.position.y = 0.28; const d2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.03, 90, 1, PI / 2 - A, A).rotateX(-PI / 2), parlak('#ff3fc4', 1.6)); d2.position.y = 0.3; d2.renderOrder = 4; v.halka.add(d1, d2); v.halka.visible = false; B.kok.add(v.halka);
  v.ustura = new THREE.Group(); v.usturaE = esya('ustura', {}); v.ustura.add(v.usturaE); v.ustura.visible = false; B.kok.add(v.ustura); v.ayna = esya('ayna_ayakli', { era: 0, toz: 0 }); v.ayna.scale.setScalar(2); v.ayna.visible = false; B.kok.add(v.ayna);
}

// ---------- her kare ----------
const V = new THREE.Vector3(), Q = new THREE.Vector3(), M4 = new THREE.Matrix4();
function vur(v, t, ctx, x, z, y = 6, sersem = 0.8) { // yumuşak ceza: saçlar patlar, takla atar
  if (t < v.dok) return false; v.dok = t + 1.5; ctx.savur(x, y, z, sersem); const b = ctx.ben; Q.set(b.x, b.y + 1, b.z); ctx.efekt('duman', Q); ctx.efekt('kil', Q, { n: 26, hiz: 1.5 }); ctx.efekt('yildiz', Q); ctx.ses.cal('carpma'); ctx.grafik.sarsinti(0.5); ctx.eylem('vuruldu'); return true;
}
export function guncelle(v, d, c, dt, t, ctx) {
  v.t = t; const era = ctx.era, b = ctx.ben, A = d.asama; tirmanisKare(v, d, dt, t, ctx, b); kapiKare(v, d, dt, t); meydanKare(v, d, dt, t, era, ctx); dilimKare(v, d, dt, t, ctx); patronKare(v, d, c, dt, t, era, ctx); yumurtaKare(v, d, t, era, ctx, b); halkaKare(v, d, t, ctx, b);
  let y = null, o = 0; if (d.kapi && ['saldir', 'saat', 'sersem'].includes(A)) { y = A === 'sersem' ? 'KÖPÜK! KÖPÜK! KÖPÜK!' : `Guguk Efendi · ${d.faz}/3`; o = c.bar || 0; } else if (A === 'final') { y = 'TIRAŞ'; o = c.tiras || 0; } const k = y && y + (o * 100 | 0); if (k !== v.uiK) { v.uiK = k; ctx.ui.ilerleme(y ? o : null, y); }
}
const KG = 86400, sarkacA = t => Math.sin(t % KG * 1.21) * 0.458, koprulu = (d, e) => d.oto?.[e] || [0, 1, 2].some(f => f !== e && (d.plaka['a' + f] || d.plaka['b' + f]));
export { koprulu };
function tirmanisKare(v, d, dt, t, ctx, b) {
  const T0 = t % KG, bz = b.z; v.B.dusmeY = bz < -46 ? -9 : bz < -36 ? 5 : bz < 13.5 ? 2 : bz < 25 ? -1 : bz < 56 ? -2.5 : -8; if (bz < -46 && !d.kapi) { ctx.isinla(0, KY + 0.1, -38); ctx.ui.bildirim('Kestirme yok, uyanık! Önce kapı.'); }
  if (bz < -48) return; // meydandayken parkuru yorma
  for (const q of v.carklar) q.p.tasi(q.p.pos.x, q.p.pos.y, q.p.pos.z, T0 * q.w); for (const q of v.manzara) q.g.rotation.z = T0 * q.w;
  for (const q of v.pasli) { const i = d.pas[q.e - 1], yag = !!d.yag[i], x = YUVA_X[i], z = SIRA_Z[q.q]; q.k = !v.basladi && yag ? 1.4 : Math.min(1.4, Math.max(0, q.k + (yag ? dt : -dt))); const k = yumus(kis(q.k / 1 - q.q * 0.2)), y = SY[q.q] - 0.476 - (1 - k) * 3; q.p.tasi(x, y, z, k * T0 * 0.45); q.p.kati(k > 0.95); q.p.gorseller[0].rotation.z = (1 - k) * (0.42 + Math.sin(t * 1.3 + q.q) * 0.03); if (q.durum !== yag) { q.durum = yag; for (const [o, m] of q.pas) o.material = yag ? m : mat('celik', { renk: '#8a4a22', puruz: 1, metal: 0.2 }); } if (q.l) { q.l.m.visible = !yag; q.l.m.position.set(x, 6.1, z - 0.3); } }
  for (const q of v.kiriklar) q.g.visible = d.pas[q.e - 1] !== q.i; v.basladi = true;
  // tokmaklar
  for (const q of v.tokmak) { const a = Math.sin(T0 * 1.75 + q.f) * 0.95, px = Math.sin(a) * 5.15, py = 11.4 - Math.cos(a) * 5.15; for (const s of q.g) s.rotation.z = a; if (Math.abs(bz - q.z) < 0.72 && Math.hypot(b.x - px, b.y + 0.5 - py) < 1.3) vur(v, t, ctx, Math.sign(Math.cos(T0 * 1.75 + q.f)) * 8, 0, 4.5); const y = Math.sign(a); if (y !== q.s) { q.s = y; if (Math.abs(bz - q.z) < 9) ctx.ses.cal('can', { yer: V.set(px, py, q.z), perde: y > 0 ? 1.1 : 0.95, ses: 0.35 }); } }
  for (const q of v.piston) q.p.tasi(q.x, q.a - 0.25 + (q.b - q.a) * (0.5 - 0.5 * Math.cos(T0 * 1.5 + q.f)), q.z);
  // süpüren ibre
  { const a = T0 * 1.05 % (2 * PI); for (const s of v.supur) s.rotation.y = a; const dx = b.x, dz = bz - D3, y = b.y - 9, fx = -Math.sin(a), fz = -Math.cos(a), ileri = dx * fx + dz * fz, yan = dx * fz - dz * fx; if (y > -0.4 && y < 0.55 && ileri > 0.5 && ileri < 5.2 && Math.abs(yan) < 0.5) vur(v, t, ctx, -Math.cos(a) * 5, Math.sin(a) * 5, 5, 0.4); }
  // dost köprüsü: kalkarken hızlı, inerken yavaş (arkadaşın hoplarsa düşmezsin)
  for (const q of v.kopru) { const ac = koprulu(d, q.e); q.k = kis(q.k + (ac ? dt / 0.8 : -dt / 2.6), 0, 1.35); const k = yumus(kis(q.k)); q.p.tasi(q.x, q.y - 0.476 - (1 - k) * 7, q.z, T0 * q.w); q.p.kati(k > 0.55); q.p.gorseller[0].rotation.z = (1 - k) * 0.3; }
  for (const q of v.plaka) { const bas = d.plaka[q.id] ? 1 : 0; q.k = yum(q.k, bas, 12, dt); if (q.e === ctx.era) { const u = q.p.gorseller[0].userData; u.parca.ust.position.y = (u.y0 ??= u.parca.ust.position.y) - 0.14 * q.k; u.yak(0.25 + 0.75 * bas); } }
  // binilen sarkaç
  const sa = sarkacA(t), sz = Math.sin(sa) * 9.5, sy = 18.7 - Math.cos(sa) * 9.5; v.sal.tasi(0, sy - 0.2, -24.1 - sz); for (const k of v.salKol) k.rotation.x = sa; if (Math.sign(sz) !== v.salS) { v.salS = Math.sign(sz); if (Math.abs(bz + 24) < 14) ctx.ses.cal('geri_sayim', { yer: V.set(0, sy, -24), perde: 0.5 }); }
  v.yayOk2.tasi(0, 11.7 + Math.sin(t * 4) * 0.2, D5 - 0.7, T0 * 1.6 % (2 * PI));
}
function kapiKare(v, d, dt, t) {
  for (const k in v.kollar) { const q = v.kollar[k], var_ = k !== 'k1b' || d.cift; q.p.ac(var_); const hed = d.kapi || d.cek[k] ? 0.7 : -0.7; q.a = yum(q.a, hed, hed > 0 ? 16 : 9, dt); q.geri = Math.max(0, q.geri - dt); const g = q.p.gorseller[0].userData; g.parca.kol.rotation.x = q.a + Math.sin(q.geri * 34) * q.geri * 0.5; g.yak(d.cek[k] || d.kapi ? 1 : 0.25 + 0.25 * Math.sin(t * 5)); }
  let n = 0; for (const l of v.lamba) { const var_ = l.k !== 'k1b' || d.cift; l.m.visible = var_; if (var_) n++; const yan = !!(d.kapi || d.cek[l.k]); if (yan !== l.yan) { l.yan = yan; l.m.material = yan ? mat('neon', { renk: RENK[l.e], isima: 2.6 }) : mat('plastik', { renk: ['#5a3c1c', '#5a211c', '#17465a'][l.e] }); } } let i = 0; for (const l of v.lamba) if (l.m.visible) l.m.position.x = (i++ - (n - 1) / 2) * 1.2;
  v.pano.ciz(d.tabela.y + d.tabela.k, (x, w, h) => { kutuCiz(x, 6, 6, w - 12, h - 12, 50, { erken: '#6b1420', gec: '#6b1420', iyi: '#0f5a32' }[d.tabela.k] || '#2a1610', '#ffc75a', 14); yazi(x, d.tabela.y, w / 2, h / 2 + 6, 92, '#fff2c8', w - 90); });
  v.kapiK = kis(v.kapiK + (d.kapi ? dt / 1.2 : -1)); const k = yumus(v.kapiK); for (const g of v.kapi.gorseller) { g.userData.ac(k); g.userData.yak(d.kapi ? 1 : 0); } v.kapiKati.acik = v.kapiK < 0.5;
  const z = t - v.yayT, s = z < 1.2 ? 1 + Math.sin(z * 22) * Math.exp(-z * 4) * 1.1 : 1; for (const q of v.yaylar) { q.y.scale.y = s; q.t.position.y = 0.72 * s + 0.05; } v.yayOk.tasi(0, KY + 1.7 + Math.sin(t * 4) * 0.2, -44.3, t % 100 * 1.6); v.yayOk.goster(!!d.kapi);
}
const BASLIK = ['BERBER AÇILIŞ SAATİ', 'ÇAY MOLASI SAATİ', 'KAFA CİLASI RANDEVUSU'], IB = ['AKREP', 'YELKOVAN', 'SANİYE'], KIM = ["Geçmiş'e söyle", "Şimdi'ye söyle", "Gelecek'e söyle"];
function meydanKare(v, d, dt, t, era, ctx) {
  const saat = d.asama === 'saat', gong = d.asama === 'sersem' ? t - d.t0 : 9;
  for (let e = 0; e < 3; e++) { const h = d.ibre[e] * PI / 6; v.ibreA[e] = v.ibreIlk ? v.ibreA[e] + aci(h - v.ibreA[e]) * (1 - Math.exp(-13 * dt)) : h; const g = v.ibre[e]; g.rotation.y = -v.ibreA[e] + (gong < 3 ? Math.sin(gong * 40 + e) * 0.05 * (3 - gong) : 0) + (d.asama === 'son' ? t * (0.6 + e * 0.5) : 0); g.userData.m.emissiveIntensity = saat && e === era ? 0.55 + 0.35 * Math.sin(t * 6) : 0.3; } v.ibreIlk = true;
  v.vurgu.visible = saat; if (saat) { const [x, z] = saatYer(d.ibre[era], 9.95); v.vurgu.position.set(x, 0.24, z); v.vurgu.material.color.set(EL[era]).multiplyScalar(1.6); v.vurgu.scale.setScalar(1 + 0.08 * Math.sin(t * 6)); }
  for (const q of v.vana) { if (q.e !== era) continue; let k = 0; for (const id in d.tutan) if (d.tutan[id].e === q.e && d.tutan[id].y === q.s) k = 1; q.a += k * dt * 6 * -q.s; q.p.gorseller[0].userData.parca.cark.rotation.z = q.a; }
  if (saat && v.ibreS !== d.ibre.join()) { if (v.ibreS) ctx.ses.cal('cevir', { perde: 1.1 }); v.ibreS = d.ibre.join(); }
  let n = 0; for (let e = 0; e < 3; e++) { if (!saat || !(d.tab[e] === era || d.yardim) || n > 1) continue; const q = v.tabela[n++], tamam = d.ibre[e] === d.hedef[e]; q.g.visible = true; q.k.material = v.kasa[era]; q.o = yum(q.o, 1, 7, dt); q.l.ciz([e, d.hedef[e], tamam, era].join(), (x, w, h) => { const S = TEMA[era]; kutuCiz(x, 8, 8, w - 16, h - 16, 50, tamam ? '#d9ffd6' : S.zemin, tamam ? '#1fa04a' : S.kenar, 16); if (tamam && era === 2) kutuCiz(x, 8, 8, w - 16, h - 16, 50, '#0c3a2a', '#4dff9d', 16); const yz = tamam ? (era === 2 ? '#8dffc0' : '#137a35') : S.yazi; yazi(x, BASLIK[era], w / 2, 66, 58, yz, w - 90); yazi(x, tamam ? 'TAMAM!' : era === 0 ? ROMEN[d.hedef[e]] : era === 2 ? String(d.hedef[e] || 12).padStart(2, '0') : String(d.hedef[e] || 12), w / 2, h * 0.44, tamam ? 170 : 270, yz, w - 120); kutuCiz(x, 34, h - 196, w - 68, 160, 40, EL[e], '#1d1720', 8); yazi(x, tamam ? 'DUR DE, ELLEMESİN!' : `${IB[e]} BURAYA!`, w / 2, h - 146, 66, '#fff', w - 130, '#1d1720'); yazi(x, KIM[e], w / 2, h - 74, 54, '#fff', w - 130, '#1d1720'); }); }
  for (let i = n; i < 2; i++) { const q = v.tabela[i]; q.o = yum(q.o, 0, 9, dt); if (q.o < 0.02) q.g.visible = false; } for (const q of v.tabela) q.g.scale.setScalar(Math.max(0.01, q.o));
  for (let k = 0; k < 12; k++) { const m = d.asama === 'son' || gong < 14 && gong > 0 && d.asama === 'sersem' ? v.ampulM[(k + (t * 8 | 0)) % 3 ? 0 : 1 + (k % 3)] : d.kapi ? v.ampulM[d.asama === 'kizgin' && (t * 6 | 0) % 2 ? 2 : 4] : v.ampulM[0]; if (v.ampul[k].material !== m) v.ampul[k].material = m; }
  const cal = gong < 4 || d.asama === 'son' ? 1 : 0; for (const g of v.can) { g.rotation.z = Math.sin(t * 7) * 0.35 * cal; const p = g.userData.parca?.tokmak; if (p) p.rotation.z = Math.sin(t * 7 + 1) * 0.5 * cal; }
  v.isikGrup.visible = d.asama === 'son'; if (v.isikGrup.visible) { v.isikGrup.rotation.y = t * 0.5; for (const m of v.isikGrup.children) m.material.uniforms.a.value = kis((t - d.t0) * 0.6) * 0.8; if (Math.random() < dt * 3) ctx.efekt('konfeti', V.set((Math.random() - 0.5) * 16, 7, T + (Math.random() - 0.5) * 16), { n: 30 }); }
  if (d.asama === 'son' !== !!v.birlesik) { v.birlesik = d.asama === 'son'; ctx.birlestir?.(v.birlesik); }
}
function patronKare(v, d, c, dt, t, era, ctx) {
  const A = d.asama, s = t - d.t0, fin = A === 'final' || A === 'ayna' || A === 'son', yerde = A === 'sersem' || fin || A === 'kizgin' && s < 1.6; let x, y, z;
  if (!d.kapi || A === 'bekle' || A === 'giris' && s < 0.7) { x = 0; y = -8; z = T - 16; } else if (fin) { x = 0; y = 0; z = T - 5.4; } else [x, z] = saatYer(d.by, yerde ? 6.6 : 14.4), y = yerde ? 0 : -0.4;
  if (Math.abs(v.son.x - x) + Math.abs(v.son.z - z) + Math.abs(v.son.y - y) > 0.01) { v.bas.copy(v.kusG.position); v.son.set(x, y, z); v.bk = v.kusVar ? 0 : 1; } v.kusVar = true; v.bk = Math.min(1, v.bk + dt / 0.75); const k = yumus(v.bk); v.kusG.position.lerpVectors(v.bas, v.son, k); v.kusG.position.y += Math.sin(k * PI) * 2.4;
  const p = v.kusG.position, gor = d.be < 0 || d.be === era || !['saldir', 'saat', 'sersem'].includes(A); if (gor !== v.kusGor) { v.kusGor = gor; if (d.kapi) ctx.efekt('zaman', V.set(p.x, p.y + 2, p.z)); } v.kusG.visible = gor && p.y > -7.5;
  const b = ctx.ben; V.set(A === 'ayna' ? 3.4 : fin ? 0 : b.x, 1, A === 'ayna' ? T - 4.2 : fin ? T : b.z); const h = Math.atan2(-(V.x - p.x), -(V.z - p.z)); v.kusG.rotation.y += aci(h - v.kusG.rotation.y) * (1 - Math.exp(-6 * dt));
  const D = v.kusD; D.ruh = A === 'sersem' ? 'sersem' : A === 'ayna' && s > 3 || A === 'son' ? 'mutlu' : A === 'saat' ? 'guler' : 'sinirli'; D.yay = yerde ? 0.15 : A === 'bekle' ? 0 : 1; D.firlat = t - d.ft < 0.5 && t > d.ft && (A === 'saldir' || A === 'saat'); D.tiras = fin ? c.tiras || 0 : 0; D.bakis.copy(V); D.konusma = ctx.ses.konusan === 'Guguk Efendi' ? ctx.ses.agiz || 0 : 0; if (v.kusG.visible) v.kus.guncelle(dt, D);
  v.kusKati.acik = A === 'sersem' && s > 0.9 || fin && s > 1; if (v.kusKati.acik) v.kusKati.tasi(p.x, 1.6, p.z); v.puskur.pos.set(v.son.x, 1, v.son.z); v.puskur.r = d.faz > 2 ? 3.7 : 4.6;
  // köpük: dolan çubukla gövdeyi kaplar, tıraşta azalır
  const bar = fin ? A === 'final' ? 1 - (c.tiras || 0) : 0 : A === 'sersem' || A === 'kizgin' || c.bar > 0 ? c.bar || 0 : 0, n = Math.round(60 * bar); if (n !== v.kopuk.count) { for (let i = v.kopuk.count; i < n; i++) { const a = i * 2.4, q = (i * 0.618) % 1, yy = 0.5 + q * 2.5, r = 1.02 - Math.abs(q - 0.35) * 0.5, o = 0.6 + ((i * 7) % 5) * 0.13; v.kopuk.setMatrixAt(i, M4.makeScale(o, o, o).setPosition(Math.sin(a) * r, yy, Math.cos(a) * r)); } v.kopuk.count = n; v.kopuk.instanceMatrix.needsUpdate = true; }
  v.pus -= dt; if (v.pus <= 0) { v.pus = 0.06; if (A === 'sersem') for (const o of ctx.oyuncular) if (d.puskur[o.id]) { for (let i = 0; i < 3; i++) { const q = 0.12 + Math.random() * 0.88; ctx.efekt('kopuk', V.set(o.x + (p.x - o.x) * q, o.y + 0.8 + (1.5 - 0.8) * q + Math.sin(q * PI) * 0.7, o.z + (p.z - o.z) * q), { n: 2, hiz: 0.3 }); } if ((v.fis = (v.fis || 0) + 1) % 5 === 0) ctx.ses.cal('kopuk', { yer: Q.set(o.x, o.y + 1, o.z), ses: 0.6, perde: 0.9 + Math.random() * 0.3 }); } if (A === 'final' && Object.keys(d.tk).length) { ctx.efekt('kil', V.copy(v.ustura.position), { n: 3 }); ctx.efekt('kopuk', V, { n: 2, hiz: 0.6 }); if ((v.fis = (v.fis || 0) + 1) % 7 === 0) ctx.ses.cal('makas', { yer: V, perde: 0.9 + Math.random() * 0.2 }); } }
  // ustura ve ayna
  v.ustura.visible = A === 'final'; if (v.ustura.visible) { const q = c.tiras || 0, tut = Object.keys(d.tk).length ? 1 : 0, sal = Math.sin(t * (tut ? 7 : 1.6)); v.ustura.position.set(p.x + sal * 1.1, p.y + 3.3 - q * 1.6 + (tut ? 0 : 1), p.z + 1.45); v.ustura.rotation.set(0.2, 0, sal * 0.35); }
  const ay = A === 'ayna' || A === 'son'; v.ayna.visible = ay; if (ay) { const q = yumus(kis(s)); v.ayna.position.set(3.4, -5 + 5 * q, T - 4.2); v.ayna.rotation.y = Math.atan2(p.x - 3.4, p.z - (T - 4.2)); }
  const ac = d.kapi && A !== 'bekle' ? 1 : 0; for (const q of v.kapak) q.g.rotation.y = yum(q.g.rotation.y, q.s * 1.9 * ac, 5, dt);
}
const UYARI = [0, 3.4, 3, 2.7], DUS = 0.6;
function yumurtaKare(v, d, t, era, ctx, b) {
  let n = 0; const tek = e => ctx.oyuncular.every(o => !o.eralar.includes(e) || o.id === b.id) && ctx.eralar.length > 1; // o zamanın tek sahibi bensem hafifçe kendim de görürüm
  for (const y of d.yum) {
    const kal = y.t - t; if (kal < 0) { if (kal > -0.6 && !v.gorulen.has(y.i)) carpti(v, d, y, t, era, ctx, b); continue; } if (n >= v.im.length || kal > UYARI[d.faz] + 0.6) continue; const q = v.im[n++], bas = UYARI[d.faz] - kal, ben = y.e === era, gor = !ben || tek(y.e), M = v.mat[y.e]; q.g.position.set(y.x, 0, y.z);
    q.g.visible = gor && bas > 0.45 || ben && kal < DUS; q.c.visible = gor; q.h.visible = q.i.visible = gor && !ben; q.c.material = ben ? M.s : M.c; q.h.material = M.h; q.i.material = M.i; const nab = 1 + Math.sin(t * 12) * 0.05; q.c.scale.setScalar(Math.min(1, (bas - 0.45) * 4) * nab); q.h.scale.setScalar(1.9 + kal * 0.55); q.s.visible = ben && kal < DUS; q.s.scale.setScalar(Math.max(0.05, 0.8 * (1 - kal / DUS)));
    if (bas < 0.75 && bas >= 0) { const p = v.kusG.position, k = bas / 0.75; q.k.visible = v.kusG.visible; q.k.position.set(p.x + (y.x - p.x) * k * 0.25, p.y + 2.6 + k * 13, p.z + (y.z - p.z) * k * 0.25); q.k.rotation.x = t * 9; } else if (ben && kal < DUS) { q.k.visible = true; q.k.position.set(y.x, 0.2 + kal / DUS * 13, y.z); q.k.rotation.x = t * 5; } else q.k.visible = false;
  }
  for (let i = n; i < v.im.length; i++) { v.im[i].g.visible = v.im[i].k.visible = false; }
  for (const s of v.sahan) { const y = t - s.t; s.m.visible = y >= 0 && y < 5 && s.e === era; if (s.m.visible) s.m.scale.setScalar(Math.min(1, y * 9) * kis((5 - y) * 2) * 0.95 + 0.01); }
}
function carpti(v, d, y, t, era, ctx, b) {
  v.gorulen.add(y.i); if (v.gorulen.size > 60) v.gorulen.delete(v.gorulen.values().next().value); const s = v.sahan[v.sahanI++ % v.sahan.length]; s.m.position.set(y.x, 0.31, y.z); s.t = t; s.e = y.e; V.set(y.x, 0.4, y.z);
  if (y.e !== era) { ctx.efekt('zaman', V, { n: 8 }); return; } ctx.efekt('su', V, { renk: '#ffc42e', n: 16 }); ctx.efekt('toz', V, { n: 9, hiz: 2 }); ctx.ses.cal('yumurta_dus', { yer: V }); ctx.grafik.sarsinti(0.22); const dx = b.x - y.x, dz = b.z - y.z, u = Math.hypot(dx, dz); if (u < 1.85 && b.y < 1.6) { const L = u || 1; vur(v, t, ctx, (dx / L || 0.5) * 6.5 - b.x * 0.35, (dz / L || 0.5) * 6.5 - (b.z - T) * 0.35); }
}
const HIZ_H = 4.7;
function halkaKare(v, d, t, ctx, b) {
  const H = d.hal, s = H ? t - H.t : 9; if (H && s > -1.4 && s < 0 && v.halU !== H.i) { v.halU = H.i; ctx.ses.cal('geri_sayim_basla', { perde: 0.8 }); ctx.ui.bildirim('Halka geliyor: ZIPLA!'); } const ac = s >= 0 && s < R / HIZ_H; v.halka.visible = ac || s > -1.4 && s < 0; if (!v.halka.visible) return;
  const r = ac ? 1.2 + s * HIZ_H : 1.2 + Math.sin(t * 16) * 0.15, a = H.a + t % 600 * 0.7; v.halka.scale.set(r, ac ? 1 : 0.5, r); v.halka.rotation.y = a; if (!ac) return; const dx = b.x, dz = b.z - T, u = Math.hypot(dx, dz); if (Math.abs(u - r) > 0.4 || b.y > 0.5 || b.y < -0.5) return;
  const fi = ((Math.atan2(dx, dz) - a) % (2 * PI) + 2 * PI) % (2 * PI); if (fi > 2 * PI - 1.1) return; vur(v, t, ctx, dx / (u || 1) * -3, dz / (u || 1) * -3, 6);
}

// ---------- tek seferlik olaylar ----------
export function olay(ad, x, ctx, v) {
  const S = ctx.ses, G = ctx.grafik; if (!v) return;
  if (ad === 'geri') { for (const k of x.ks) { v.kollar[k].geri = 0.7; ctx.efekt('toz', V.set(KOLLAR[k], KY + 1.8, -39.2)); } S.cal('yanlis', { ses: 0.7 }); S.cal('sicrama', { perde: 0.8 }); }
  else if (ad === 'kapi') { S.cal('can', { perde: 0.5, ses: 1.2 }); S.cal('can', { perde: 0.35 }); G.parlat('#ffe2a0', 0.7); G.sarsinti(0.5); }
  else if (ad === 'yag') { S.cal('iksir'); ctx.efekt('su', V.set(YUVA_X[x.i], 5.6, D1 - 1.4), { renk: '#e8a81c' }); }
  else if (ad === 'fiskir') { ctx.efekt('su', V.set(YUVA_X[x.i], 5.6, D1 - 1.2), { renk: '#3a2a14', n: 24 }); S.cal('patlama', { ses: 0.5, perde: 1.5 }); }
  else if (ad === 'patron') {
    const p = v.kusG.position; if (x === 'giris') { S.cal('guguk'); S.cal('can', { gecikme: 0.4, perde: 0.5 }); G.sarsinti(0.9); G.parlat('#ff9a6a', 0.5); }
    if (x === 'saat') { S.cal('buyu'); ctx.ui.bildirim('Saati ayarlayın! Hedefler tabelada'); }
    if (x === 'gong') { S.cal('can', { perde: 0.5, ses: 1.2 }); S.cal('can', { perde: 0.35 }); S.cal('sersem', { gecikme: 0.5 }); G.parlat('#fff2c0', 1); G.sarsinti(1); for (let i = 0; i < 3; i++) ctx.efekt('yildiz', V.set(p.x, p.y + 3, p.z), { n: 16, hiz: 1.6 }); ctx.ui.baslik?.('', 'GONG!', 'Kuş sersemledi, köpüğe boğun!'); }
    if (x === 'kizgin') { S.cal('guguk'); G.sarsinti(0.8); G.parlat('#ff4a3a', 0.6); ctx.efekt('duman', V.set(p.x, p.y + 2, p.z)); ctx.efekt('kopuk', V, { n: 40, hiz: 2 }); }
    if (x === 'final') { S.cal('bulmaca_cozuldu'); G.sarsinti(1); ctx.efekt('kopuk', V.set(p.x, p.y + 2, p.z), { n: 60, hiz: 2 }); }
    if (x === 'ayna') { S.cal('buyu'); ctx.efekt('kil', V.set(p.x, p.y + 2.5, p.z), { n: 40, hiz: 1.6 }); }
    if (x === 'son') { S.cal('konfeti'); S.cal('can', { perde: 0.5, ses: 1.2 }); S.cal('can', { perde: 0.35 }); S.cal('can', { gecikme: 0.5 }); G.parlat('#ffffff', 1); ctx.ui.baslik?.('', 'SAATLER OLSUN!', 'Üç zaman yeniden bir arada'); for (let i = -1; i < 2; i++) ctx.efekt('konfeti', V.set(i * 5, 5, T)); }
  }
}
