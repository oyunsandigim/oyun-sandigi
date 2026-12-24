// Tuvale çizilen resimler: pencereden görünen İstanbul (üç zaman) ve dükkândaki levhalar, etiketler.
import * as THREE from 'three';

const rast = t => () => { t = (t * 16807) % 2147483647; return (t & 0xfffffff) / 0xfffffff; };
const tuval = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const yap = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const gec = (g, x0, y0, x1, y1, d) => { const l = g.createLinearGradient(x0, y0, x1, y1); d.forEach(([o, r]) => l.addColorStop(o, r)); return l; };
const hale = (g, x, y, r, renk, a = 1) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, renk); l.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };

function cami(g, x, y, s, renk, minare = 4) {            // kubbe ve minareler
  g.fillStyle = renk; const k = (cx, cy, r) => { g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.fill(); g.fillRect(cx - 1, cy - r - r * .3, 2, r * .35); };
  g.fillRect(x - 70 * s, y - 34 * s, 140 * s, 36 * s); k(x, y - 50 * s, 40 * s); g.fillRect(x - 42 * s, y - 52 * s, 84 * s, 20 * s); for (const d of [-1, 1]) { k(x + d * 46 * s, y - 32 * s, 20 * s); k(x + d * 66 * s, y - 24 * s, 11 * s); }
  const yer = minare === 4 ? [-96, -78, 78, 96] : [-84, 84]; yer.forEach((m, i) => { const b = (i === 0 || i === yer.length - 1) ? 118 : 138, mx = x + m * s; g.fillRect(mx - 3 * s, y - b * s, 6 * s, b * s); g.beginPath(); g.moveTo(mx - 4 * s, y - b * s); g.lineTo(mx, y - (b + 26) * s); g.lineTo(mx + 4 * s, y - b * s); g.fill(); for (const e of [.62, .84]) g.fillRect(mx - 6 * s, y - b * e * s, 12 * s, 4 * s); });
}
function galata(g, x, y, s, renk) { g.fillStyle = renk; g.fillRect(x - 19 * s, y - 100 * s, 38 * s, 100 * s); g.fillRect(x - 23 * s, y - 104 * s, 46 * s, 8 * s); g.fillRect(x - 17 * s, y - 122 * s, 34 * s, 20 * s); g.beginPath(); g.moveTo(x - 22 * s, y - 122 * s); g.lineTo(x, y - 172 * s); g.lineTo(x + 22 * s, y - 122 * s); g.fill(); g.fillRect(x - 1, y - 186 * s, 2, 16 * s); }
function vapur(g, x, y, s, govde, ust, baca) { g.fillStyle = govde; g.beginPath(); g.moveTo(x - 70 * s, y - 14 * s); g.lineTo(x + 78 * s, y - 16 * s); g.lineTo(x + 62 * s, y + 4 * s); g.lineTo(x - 60 * s, y + 4 * s); g.fill(); g.fillStyle = ust; g.fillRect(x - 54 * s, y - 28 * s, 104 * s, 14 * s); g.fillRect(x - 36 * s, y - 40 * s, 70 * s, 12 * s); g.fillStyle = baca; g.fillRect(x - 6 * s, y - 62 * s, 13 * s, 24 * s); }

export function disari(era) {
  const W = 2048, H = 640, c = tuval(W, H), g = c.getContext('2d'), r = rast(77 + era * 13);
  if (era === 0) {
    g.fillStyle = gec(g, 0, 0, 0, H, [[0, '#6a78b8'], [.25, '#c890a8'], [.45, '#ffab80'], [.6, '#ffc592'], [1, '#e9a066']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = 40 + r() * 190, w = 120 + r() * 260; g.fillStyle = `rgba(255,${190 + r() * 40 | 0},${150 + r() * 60 | 0},.16)`; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x + (r() - .5) * w, y + (r() - .5) * 18, w * .28, 7 + r() * 12, 0, 0, 7); g.fill(); } }
    hale(g, 1180, 330, 420, '#a86a3a', .8); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(1180, 330, 38, 0, 7); g.fill();
    cami(g, 420, 372, 1.25, '#b9808a'); cami(g, 1530, 374, 1.0, '#c08a88', 2); g.fillStyle = '#b57f86'; for (let x = 0; x < W; x += 26) g.fillRect(x, 352 + r() * 14, 27, 30);
    cami(g, 960, 378, .72, '#cf988a', 2); galata(g, 1840, 380, 1.15, '#a87480');
    g.fillStyle = gec(g, 0, 372, 0, 470, [[0, '#ffcf92'], [1, '#c98a78']]); g.fillRect(0, 372, W, 110); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,240,200,${.2 + r() * .5})`; const x = 1180 + (r() - .5) * 500 * r(); g.fillRect(x, 376 + r() * 96, 10 + r() * 46, 2); }
    vapur(g, 720, 430, 1, '#3d3040', '#e8d3b4', '#3a2a30'); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(70,56,70,${.4 - i * .04})`; g.beginPath(); g.arc(722 + i * 16, 356 - i * 9, 8 + i * 5, 0, 7); g.fill(); }
    g.fillStyle = gec(g, 0, 470, 0, H, [[0, '#8f6a58'], [1, '#5c4238']]); g.fillRect(0, 474, W, H); for (let i = 0; i < 70; i++) { g.fillStyle = ['#4f6048', '#5d6e4c', '#46543f'][i % 3]; g.beginPath(); g.arc(r() * W, 492 + r() * 110, 16 + r() * 26, 0, 7); g.fill(); }
    // ön planda cumbalı ahşap evler
    for (let x = -20, i = 0; x < W; i++) { const w = 120 + r() * 70, h = 170 + r() * 80, y = H - h; if (i % 4 === 3) { x += w * .9; continue; } const R = ['#7c4a38', '#8c6a48', '#5f5a5a', '#94543c', '#6d6a4c'][i % 5]; g.fillStyle = R; g.fillRect(x, y, w, h); g.fillStyle = '#4c2a26'; g.beginPath(); g.moveTo(x - 12, y + 2); g.lineTo(x + w / 2, y - 42); g.lineTo(x + w + 12, y + 2); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = y; k < H; k += 9) g.fillRect(x, k, w, 1.5);
      g.fillStyle = R; g.fillRect(x + w * .22, y + 40, w * .56, 62); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + w * .22, y + 100, w * .56, 7);
      for (const [a, b] of [[.28, 48], [.45, 48], [.62, 48], [.12, 124], [.42, 124], [.72, 124]]) { g.fillStyle = r() < .75 ? '#ffd27a' : '#54383a'; g.fillRect(x + w * a, y + b, w * .12, 36); g.fillStyle = '#f1dcb8'; g.fillRect(x + w * a - 2, y + b - 3, w * .12 + 4, 3); g.fillRect(x + w * (a + .06) - 1, y + b, 2, 36); } x += w + 6; }
  } else if (era === 1) {
    g.fillStyle = gec(g, 0, 0, 0, H, [[0, '#4fa8e8'], [.5, '#aedcf6'], [.72, '#eaf6f8']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const x = r() * W, y = 50 + r() * 130, s = .7 + r(); for (const [col, dy] of [['#d6e6f2', 9], ['#ffffff', 0]]) { g.fillStyle = col; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(x + (k - 3) * 26 * s, y + dy + Math.abs(k - 3) * 5 * s, (32 - Math.abs(k - 3) * 6) * s, 0, 7); g.fill(); } } }
    cami(g, 300, 350, 1, '#9fb9c8'); galata(g, 1000, 352, 1.1, '#a3b8c4'); g.fillStyle = '#a9c2cf'; for (let x = 0; x < W; x += 34) { const h = 30 + r() * 60; g.fillRect(x, 352 - h, 32, h + 30); }
    g.strokeStyle = '#94aebb'; g.lineWidth = 4; g.beginPath(); g.moveTo(1350, 320); g.quadraticCurveTo(1470, 210, 1560, 200); g.quadraticCurveTo(1700, 330, 1850, 200); g.quadraticCurveTo(1950, 230, 2048, 320); g.stroke(); g.fillStyle = '#8fa9b7'; g.fillRect(1554, 190, 10, 170); g.fillRect(1846, 190, 10, 170); g.fillRect(1330, 318, 720, 5);
    g.fillStyle = gec(g, 0, 350, 0, 430, [[0, '#6fc0d8'], [1, '#3f9fc0']]); g.fillRect(0, 350, W, 80); vapur(g, 1250, 392, .9, '#ffffff', '#f4f4ec', '#e8b23a'); g.fillStyle = '#e23b2e'; g.fillRect(1190, 376, 120, 3);
    const D = ['#f0c987', '#e8a58a', '#dfe3d8', '#b9d3c4', '#f2e2c0', '#cfa9a0', '#c9d2e4'];
    for (let x = -30, i = 0; x < W; i++) { const w = 150 + r() * 80, h = 210 + r() * 120, y = H - 74 - h; if (i % 5 === 3) { x += 150; continue; } g.fillStyle = D[i % 7]; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(x + w - 14, y, 14, h); g.fillStyle = '#8d857c'; g.fillRect(x - 4, y - 8, w + 8, 9);
      for (let k = 0; k < 2; k++) { const ax = x + 20 + r() * (w - 50); g.fillStyle = '#e9edf0'; g.beginPath(); g.arc(ax, y - 20, 13, .6, 3.7); g.fill(); g.strokeStyle = '#777'; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, y - 18); g.lineTo(ax + 3, y - 6); g.stroke(); }
      for (let yy = y + 16; yy < y + h - 40; yy += 50) for (let xx = x + 14; xx < x + w - 34; xx += 44) { g.fillStyle = '#fdfdfb'; g.fillRect(xx - 3, yy - 3, 32, 38); g.fillStyle = gec(g, xx, yy, xx + 26, yy + 32, [[0, '#7fb6cf'], [.5, '#cfe9f2'], [.55, '#6a9db8'], [1, '#5a8ba6']]); g.fillRect(xx, yy, 26, 32); const z = r(); if (z < .3) { g.fillStyle = '#777f86'; g.fillRect(xx - 5, yy + 32, 36, 3); g.fillStyle = ['#e23b2e', '#2f9a66', '#ffc93c'][z * 10 | 0]; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(xx + q * 9, yy + 30, 5, 0, 7); g.fill(); } } else if (z > .85) { g.fillStyle = '#eceff0'; g.fillRect(xx + 2, yy + 36, 22, 11); g.fillStyle = '#9aa3a8'; g.fillRect(xx + 5, yy + 39, 10, 5); } }
      if (i % 3 === 0 && x + w + 60 < W) { g.strokeStyle = '#666'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + w - 10, y + 80); g.quadraticCurveTo(x + w + 40, y + 98, x + w + 90, y + 80); g.stroke(); ['#fff', '#ff5a4a', '#3a7bd5', '#ffd23c'].forEach((q, j) => { g.fillStyle = q; g.fillRect(x + w + 4 + j * 20, y + 88 + (j % 3 ? 5 : 1), 15, 24); }); } x += w + 4; }
    g.fillStyle = '#7f868c'; g.fillRect(0, H - 74, W, 74); g.fillStyle = '#c9c4ba'; g.fillRect(0, H - 80, W, 14); g.fillStyle = '#f4f4f4'; for (let x = 0; x < W; x += 90) g.fillRect(x, H - 30, 46, 5);
    for (const [x, s] of [[380, 1.25], [1420, 1.25]]) { const y = H - 26; g.fillStyle = '#f6c21c'; g.beginPath(); g.roundRect(x, y - 74 * s, 190 * s, 62 * s, 14); g.fill(); g.fillStyle = '#20303a'; for (let k = 0; k < 5; k++) g.fillRect(x + (12 + k * 35) * s, y - 64 * s, 29 * s, 24 * s); g.fillStyle = '#fff'; g.fillRect(x + 50 * s, y - 88 * s, 84 * s, 13 * s); g.fillStyle = '#c22'; g.font = `800 ${11 * s}px "Baloo 2",sans-serif`; g.fillText('BEŞİKTAŞ–SANDIK', x + 53 * s, y - 78 * s); g.fillStyle = '#222'; for (const k of [40, 150]) { g.beginPath(); g.arc(x + k * s, y - 11 * s, 15 * s, 0, 7); g.fill(); } g.fillStyle = '#bbb'; for (const k of [40, 150]) { g.beginPath(); g.arc(x + k * s, y - 11 * s, 6 * s, 0, 7); g.fill(); } }
    g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = r() * W, y = 180 + r() * 120; g.beginPath(); g.arc(x - 9, y, 10, 3.6, 6); g.arc(x + 9, y, 10, 3.4, 5.8); g.stroke(); }
  } else {
    g.fillStyle = gec(g, 0, 0, 0, H, [[0, '#0c1248'], [.35, '#33207a'], [.62, '#a0389c'], [.8, '#ff7ab0'], [1, '#3a1a6a']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${r() * .9})`; const s = r() * 2.4; g.fillRect(r() * W, r() * 260, s, s); }
    g.fillStyle = '#e9d9ff'; g.beginPath(); g.arc(330, 120, 58, 0, 7); g.fill(); g.fillStyle = 'rgba(120,90,190,.35)'; for (const [a, b, q] of [[310, 100, 14], [350, 140, 18], [345, 92, 8]]) { g.beginPath(); g.arc(a, b, q, 0, 7); g.fill(); } g.strokeStyle = '#8fe8ff'; g.lineWidth = 5; g.beginPath(); g.ellipse(330, 120, 104, 20, -.25, .3, 5.9); g.stroke(); hale(g, 330, 120, 200, '#8a6cff', .5);
    for (let kat = 0; kat < 3; kat++) for (let x = -20; x < W; ) { const w = 34 + r() * 60, h = (120 + r() * 240) * (1 - kat * .2), y = 520 - 0 + kat * 40; g.fillStyle = ['#5a3a9c', '#35297e', '#1c1c58'][kat]; g.beginPath(); const e = r(); g.moveTo(x, y); g.lineTo(x, y - h); if (e < .3) { g.quadraticCurveTo(x + w / 2, y - h - w, x + w, y - h); } else if (e < .55) g.lineTo(x + w, y - h - 40); else g.lineTo(x + w, y - h); g.lineTo(x + w, y); g.fill(); g.fillStyle = ['#ffb0e8', '#7fe6ff', '#ffe08a'][(r() * 3) | 0]; for (let q = y - h + 14; q < y; q += 13) for (let z = x + 6; z < x + w - 6; z += 10) if (r() < .34) { g.globalAlpha = .4 + r() * .6; g.fillRect(z, q, 5, 4); } g.globalAlpha = 1; x += w + r() * 26; }
    // neon Galata Kulesi
    hale(g, 1050, 380, 300, '#2fd6ff', .75); galata(g, 1050, 560, 2.1, '#1b1f66'); g.strokeStyle = '#5ff0ff'; g.lineWidth = 5; g.shadowColor = '#2fd6ff'; g.shadowBlur = 22; const s = 2.1, x = 1050, y = 560; g.strokeRect(x - 19 * s, y - 100 * s, 38 * s, 100 * s); g.strokeRect(x - 17 * s, y - 122 * s, 34 * s, 18 * s); g.beginPath(); g.moveTo(x - 22 * s, y - 122 * s); g.lineTo(x, y - 172 * s); g.lineTo(x + 22 * s, y - 122 * s); g.closePath(); g.stroke(); g.strokeStyle = '#ff5cd6'; g.shadowColor = '#ff3fc4'; for (const q of [30, 60]) { g.beginPath(); g.moveTo(x - 19 * s, y - q * s); g.lineTo(x + 19 * s, y - q * s); g.stroke(); } g.shadowBlur = 0;
    cami(g, 1660, 560, 1.5, '#2a2374'); hale(g, 1660, 470, 190, '#ffb35a', .4);
    // uçan vapurlar
    for (const [a, b, q] of [[640, 250, 1.1], [1400, 200, .8], [1880, 300, 1]]) { vapur(g, a, b, q, '#f3f0ff', '#d8d4ff', '#ffb23a'); g.fillStyle = '#ffe9a0'; for (let k = -4; k < 5; k++) g.fillRect(a + k * 11 * q - 3, b - 24 * q, 6 * q, 5 * q); hale(g, a, b + 16 * q, 90 * q, '#2fd6ff', 1); hale(g, a - 40 * q, b + 12 * q, 40 * q, '#ff5cd6', .9); }
    g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const yy = 300 + r() * 220, xx = r() * W, w = 60 + r() * 220; g.strokeStyle = gec(g, xx, 0, xx + w, 0, [[0, 'rgba(255,255,255,0)'], [1, i % 2 ? '#ff8ad8' : '#8ff2ff']]); g.lineWidth = 3; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + w, yy - 10); g.stroke(); }
    g.fillStyle = gec(g, 0, 540, 0, H, [[0, 'rgba(60,30,120,0)'], [1, '#141450']]); g.fillRect(0, 520, W, 120); g.font = '800 46px "Baloo 2",sans-serif'; g.textAlign = 'center'; for (const [m, a, b, q] of [['SİMİT 3000', 1310, 420, '#ffd23c'], ['ÇAY VAR', 820, 470, '#ff5cd6'], ['DOLMUŞ-X', 150, 440, '#5ff0ff']]) { g.shadowColor = q; g.shadowBlur = 24; g.fillStyle = q; g.fillText(m, a, b); g.shadowBlur = 0; }
  }
  return yap(c);
}

// Levha ve etiketler: [ad, en, boy, çizer]
const F = ['Georgia,"Times New Roman","Noto Serif",serif', '"Baloo 2",sans-serif', '"Baloo 2",sans-serif'];
function sigdir(g, yazi, x, y, en, punto, font, kalin = 800) { do { g.font = `${kalin} ${punto}px ${font}`; punto -= 2; } while (punto > 8 && g.measureText(yazi).width > en); g.fillText(yazi, x, y); return punto; }
const LEVHA = [
  [['VERESİYE YOKTUR', 'ZAMAN HİÇ YOKTUR'], ['SIRA SİZE GELMEDİ', 'GELİNCE BAĞIRIRIZ'], ['BERBER 3000', 'Saç kesimi 4.000.000 Zaman Lirası']],
  [['ZAMANİ USTA', 'Berber • Saatçi • Dişçi • Sırdaş'], ['ZAMANİ USTA', 'ERKEK KUAFÖRÜ  1926’dan beri'], ['ZAMANİ USTA v3.0', 'Hologram Tıraş • Işınla Fön']],
  [['TERAKKİ KOLONYASI', 'Bir damla kâfi, iki damla israf'], ['WIFI ŞİFRESİ', 'Çay söyleyene verilir'], ['ROBOTLARA GÜVENİN', 'Kulağınız %97 güvende']],
  [['BIYIK DÜZELTİLİR', 'Gönül kırığı düzeltilmez'], ['Bugün tıraş olana', 'YARIN BEDAVA'], ['YARIN BEDAVA', '(1000 yıldır yarın gelmedi)']],
  [['SAKAL: 5 KURUŞ', 'Sohbet: bedava'], ['SAÇ 400₺  SAKAL 300₺', 'Çay bizden'], ['DÜNÜN TIRAŞI', 'BUGÜN YAPILIR']],
];
const ETIKET = [['LİMON', 'KOLONYASI'], ['BIYIK', 'YAĞI'], ['SAÇ', 'İKSİRİ'], ['BRİYANTİN', 'Parıl parıl'], ['TIRAŞ', 'SABUNU'], ['80°', 'KOLONYA'], ['KEPEK', 'KORKUTAN'], ['FAVORİ', 'CİLASI']];
export function levhalar(era) {
  const W = 1024, H = 1024, c = tuval(W, H), t = yap(c), yer = {};
  const ciz = () => {
    const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    let y = 0; LEVHA.forEach((l, i) => { const [a, b] = l[era], h = 124; yer['levha' + i] = [2 / W, 1 - (y + h - 2) / H, 766 / W, 1 - (y + 2) / H];
      const zemin = era === 0 ? ['#1d3a5f', '#f3e6c4', '#6b1f1f', '#f0dfb4', '#24462f'][i] : era === 1 ? ['#ffffff', '#c8202c', '#ffe14a', '#1f63b5', '#ffffff'][i] : '#0b0f3a', yazi = era === 0 ? ['#f6dfa0', '#3a1c10', '#ffe2a0', '#6a1a14', '#f4e2ae'][i] : era === 1 ? ['#c8202c', '#ffffff', '#222', '#ffffff', '#1c3f8c'][i] : ['#6ff3ff', '#ff7ade', '#ffe27a', '#7dffb0', '#b9a2ff'][i];
      g.fillStyle = zemin; g.fillRect(0, y, 768, h); g.strokeStyle = yazi; g.lineWidth = 4; g.strokeRect(11, y + 11, 746, h - 22); if (era === 0) { g.lineWidth = 1.5; g.strokeRect(18, y + 18, 732, h - 36); g.fillStyle = yazi; for (const [px, py] of [[30, 30], [738, 30], [30, h - 30], [738, h - 30]]) { g.beginPath(); g.arc(px, y + py, 5, 0, 7); g.fill(); } }
      if (era === 2) { g.shadowColor = yazi; g.shadowBlur = 16; } g.fillStyle = yazi; sigdir(g, a, 384, y + 50, 660, 56, F[era]); g.fillStyle = era === 2 ? '#fff' : yazi; sigdir(g, b, 384, y + 92, 640, 31, F[era], 700); g.shadowBlur = 0; y += h + 4; });
    ETIKET.forEach(([a, b], i) => { const x = (i % 4) * 192, yy = y + (i / 4 | 0) * 162; yer['etiket' + i] = [(x + 2) / W, 1 - (yy + 156) / H, (x + 186) / W, 1 - (yy + 2) / H]; const R = era === 0 ? ['#f2e2b8', '#e9d3a0'][i % 2] : era === 1 ? ['#ffffff', '#ffe14a', '#d9f0ff', '#ffd5d5'][i % 4] : '#10154a', Y = era === 2 ? ['#6ff3ff', '#ff7ade', '#ffe27a'][i % 3] : ['#7a1f1a', '#1f3f7a', '#1f5a3a'][i % 3];
      g.fillStyle = R; g.fillRect(x, yy, 188, 158); g.strokeStyle = Y; g.lineWidth = 5; g.strokeRect(x + 9, yy + 9, 170, 140); g.fillStyle = Y; sigdir(g, a, x + 94, yy + 50, 150, 40, F[era]); sigdir(g, b, x + 94, yy + 88, 150, 26, F[era]); if (i % 2) { g.beginPath(); g.moveTo(x + 94, yy + 122); g.bezierCurveTo(x + 60, yy + 104, x + 50, yy + 130, x + 34, yy + 112); g.bezierCurveTo(x + 46, yy + 146, x + 84, yy + 140, x + 94, yy + 126); g.bezierCurveTo(x + 104, yy + 140, x + 142, yy + 146, x + 154, yy + 112); g.bezierCurveTo(x + 138, yy + 130, x + 128, yy + 104, x + 94, yy + 122); g.fill(); } else { g.beginPath(); g.arc(x + 94, yy + 124, 13, 0, 7); g.fill(); } });
    // sağ sütun: saat kadranı, takvim, ilan
    const kx = 896, ky = 128; yer.kadran = [768 / W, 1 - 256 / H, 1, 1]; g.fillStyle = era === 2 ? '#0b0f3a' : era === 0 ? '#f6e8c8' : '#fdfdf8'; g.fillRect(768, 0, 256, 256); g.fillStyle = g.strokeStyle = era === 2 ? '#6ff3ff' : '#2a1a14'; g.lineWidth = 5; g.beginPath(); g.arc(kx, ky, 118, 0, 7); g.stroke(); for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; g.font = `800 ${era === 0 ? 27 : 32}px ${F[era]}`; g.fillText(era === 0 ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i - 1] : i, kx + Math.sin(a) * 92, ky - Math.cos(a) * 92 + 2); }
    yer.takvim = [768 / W, 1 - 512 / H, 960 / W, 1 - 260 / H]; g.fillStyle = era === 2 ? '#10154a' : '#fffdf4'; g.fillRect(768, 258, 194, 254); g.fillStyle = era === 2 ? '#ff5cd6' : '#c8202c'; g.fillRect(768, 258, 194, 56); g.fillStyle = '#fff'; g.font = `800 34px ${F[era]}`; g.fillText(['1926', '2026', '3026'][era], 865, 288); g.fillStyle = era === 2 ? '#6ff3ff' : '#222'; g.font = `800 118px ${F[era]}`; g.fillText('29', 865, 386); g.font = `700 24px ${F[era]}`; g.fillText('Saat bozuk', 865, 462); g.fillText('bugün de', 865, 488);
    // ilan: bıyık modelleri
    yer.ilan = [768 / W, 1 - 1020 / H, 1, 1 - 520 / H]; g.fillStyle = ['#ecd9ac', '#fff', '#0d1244'][era]; g.fillRect(768, 516, 256, 508); g.strokeStyle = g.fillStyle = ['#5a1c14', '#1f63b5', '#6ff3ff'][era]; g.lineWidth = 6; g.strokeRect(780, 528, 232, 484); sigdir(g, 'MODA BIYIKLAR', 896, 562, 210, 32, F[era]);
    [['Paşa', 1], ['Fırça', .3], ['Vapur', .7], ['Küskün', -.8]].forEach(([ad, k], i) => { const yy = 620 + i * 100; g.lineWidth = era === 2 ? 5 : 1; g.beginPath(); g.moveTo(896, yy); g.bezierCurveTo(860, yy - 26, 836, yy + 20, 806, yy - 30 * k); g.bezierCurveTo(816, yy + 38, 872, yy + 34, 896, yy + 12); g.bezierCurveTo(920, yy + 34, 976, yy + 38, 986, yy - 30 * k); g.bezierCurveTo(956, yy + 20, 932, yy - 26, 896, yy); era === 2 ? g.stroke() : g.fill(); g.font = `700 25px ${F[era]}`; g.fillText(ad, 896, yy + 50); });
    // tersten okunan cam yazısı ve boş (düz) renk
    yer.cam = [2 / W, 1 - 1020 / H, 766 / W, 1 - 970 / H]; g.fillStyle = '#000'; g.fillRect(0, 966, 768, 58); g.save(); g.translate(384, 995); g.scale(-1, 1); g.fillStyle = ['#ffcf6a', '#ffffff', '#6ff3ff'][era]; sigdir(g, 'BERBER ZAMANİ  ✂  SAATLER OLSUN', 0, 2, 740, 46, F[era]); g.restore();
    t.needsUpdate = true;
  };
  ciz(); document.fonts?.load('800 40px "Baloo 2"', 'Şİğ A').then(() => document.fonts.load('700 40px "Baloo 2"', 'Şİğ A')).then(ciz, () => {});
  return { doku: t, yer };
}
// Saat kadranı (içeriden bakınca düzgün okunur)
export function kadranResmi(era) {
  const N = 1024, c = tuval(N, N), t = yap(c); const ciz = () => { const g = c.getContext('2d'); g.clearRect(0, 0, N, N); g.textAlign = 'center'; g.textBaseline = 'middle'; const m = N / 2;
    const l = g.createRadialGradient(m, m, 40, m, m, m); (era === 0 ? [['#fff0cc', 0], ['#ffdc9c', .7], ['#d99a50', 1]] : era === 1 ? [['#ffffff', 0], ['#eef6fb', .7], ['#b8d2e2', 1]] : [['#5a3cc0', 0], ['#2a2a90', .6], ['#141a5c', 1]]).forEach(([r, o]) => l.addColorStop(o, r)); g.fillStyle = l; g.beginPath(); g.arc(m, m, m - 2, 0, 7); g.fill();
    const R = ['#4a2414', '#26313a', '#6ff3ff'][era]; g.strokeStyle = g.fillStyle = R; if (era === 2) { g.shadowColor = '#2fd6ff'; g.shadowBlur = 18; } for (const [r, w] of [[496, 14], [470, 4], [372, 4]]) { g.lineWidth = w; g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.save(); g.translate(m, m); g.rotate(i * Math.PI / 30); g.fillRect(-2 - (i % 5 ? 0 : 4), -482, i % 5 ? 4 : 12, 14); g.restore(); }
    for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; g.font = `800 ${era === 0 ? 66 : 92}px ${F[era]}`; g.fillText(era === 0 ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i - 1] : i, m + Math.sin(a) * 416, m - Math.cos(a) * 416 + 6); }
    g.lineWidth = 5; for (let i = 0; i < 12; i++) { g.save(); g.translate(m, m); g.rotate(i * Math.PI / 6); g.beginPath(); g.moveTo(0, -90); g.bezierCurveTo(60, -150, 50, -230, 0, -300); g.bezierCurveTo(-50, -230, -60, -150, 0, -90); g.globalAlpha = .4; g.stroke(); g.restore(); } g.globalAlpha = 1; g.shadowBlur = 0; t.needsUpdate = true; };
  ciz(); document.fonts?.load('800 40px "Baloo 2"', '1').then(ciz, () => {}); return t;
}
