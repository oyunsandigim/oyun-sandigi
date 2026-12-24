// Arayüzün elle çizilmiş bütün SVG'leri: logo, simgeler, yedek portreler, adım resimleri, arka plan süsleri.
const s = (ic, kutu = '0 0 24 24', ek = '') => `<svg viewBox="${kutu}" aria-hidden="true"${ek}>${ic}</svg>`;

export const IKON = {
  mik: s('<rect class="d" x="8.500" y="2" width="7" height="12" rx="3.500"/><path class="c" d="M5 11a7 7 0 0 0 14 0M12 18v3.500M8 21.500h8"/>'),
  mikyok: s('<rect class="d" x="8.500" y="2" width="7" height="12" rx="3.500"/><path class="c" d="M5 11a7 7 0 0 0 14 0M12 18v3.500M8 21.500h8"/><path class="cizik" d="M3.500 3.500l17 17"/>'),
  menu: s('<path class="c kalin" d="M4 6h16M4 12h16M4 18h16"/>'),
  ayar: s('<path class="d" fill-rule="evenodd" d="M10 1.800h4l.6 2.700 1.700.7L18.700 3.700l2.600 2.600-1.500 2.400.7 1.700 2.700.6v4l-2.700.6-.7 1.700 1.500 2.400-2.600 2.600-2.400-1.500-1.700.7-.6 2.700h-4l-.6-2.700-1.700-.7-2.400 1.500-2.600-2.600 1.500-2.400-.7-1.700L.8 15v-4l2.700-.6.700-1.700L2.700 6.300l2.600-2.600 2.400 1.500 1.700-.7zM12 8.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>'),
  geri: s('<path class="c kalin" d="M14.500 5l-7 7 7 7"/>'),
  kapat: s('<path class="c kalin" d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>'),
  tamam: s('<path class="c kalin" d="M4.500 12.500l5 5 10-11"/>'),
  kopya: s('<rect class="c" x="8.500" y="8.500" width="12" height="12.500" rx="2.500"/><path class="c" d="M5.500 15.500h-.5A2 2 0 0 1 3 13.500V5a2 2 0 0 1 2-2h8.500a2 2 0 0 1 2 2v.5"/>'),
  gonder: s('<path class="c" d="M12 15V3.500M7.500 7.500 12 3l4.500 4.500M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
  karis: s('<path class="c" d="M3 7h3.500c5 0 6 10 11 10H21M3 17h3.500c1.700 0 3-1.200 4-2.700M13.500 9.500C14.500 8 15.700 7 17.500 7H21"/><path class="c" d="M18.500 4 21.500 7l-3 3M18.500 14l3 3-3 3"/>'),
  ses: s('<path class="d" d="M3 9v6h4l6 5V4L7 9z"/><path class="c" d="M16.500 8.500a5 5 0 0 1 0 7M19 5.500a9 9 0 0 1 0 13"/>'),
  sesyok: s('<path class="d" d="M3 9v6h4l6 5V4L7 9z"/><path class="c" d="M16.500 9l5 6M21.500 9l-5 6"/>'),
  ampul: s('<path class="d" d="M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2z"/><path class="c" d="M9 20h6M10.500 22.500h3"/>'),
  hedef: s('<path class="d" d="M12 22.500S4.500 15 4.500 9.500a7.500 7.500 0 0 1 15 0C19.500 15 12 22.500 12 22.500z"/><circle class="delik" cx="12" cy="9.500" r="2.800"/>'),
  ok: s('<path class="d" d="M21 12 6 3.500 9 12l-3 8.500z"/>'),
  koltuk: s('<path class="d" d="M14 6h20a3 3 0 0 1 3 3v17H11V9a3 3 0 0 1 3-3zM8 28h32a3 3 0 0 1 0 6H8a3 3 0 0 1 0-6zM22 34h4v6h-4zM13 40h22a2 2 0 0 1 0 4H13a2 2 0 0 1 0-4z"/><rect class="d" x="17" y="1" width="14" height="6" rx="2"/><path class="d" d="M4 18h5v9H4zM39 18h5v9h-5z"/>', '0 0 48 46'),
  kapi: s('<path class="d" d="M4 3.500A1.500 1.500 0 0 1 5.500 2h9A1.500 1.500 0 0 1 16 3.500V7h-2.500V4.500h-7v15h7V17H16v3.500a1.500 1.500 0 0 1-1.500 1.500h-9A1.500 1.500 0 0 1 4 20.500z"/><path class="c" d="M22 12H10.500M14 8l-4 4 4 4"/>'),
  tac: s('<path class="d" d="M3 7l4.500 4L12 4l4.500 7L21 7l-2 12H5z"/>'),
  biyik: s('<path class="d" d="M50 12c7-10 22-11 30-1 5 6 11 7 19 2-1 19-16 29-31 27-9-1-15-6-18-13-3 7-9 12-18 13C17 42 2 32 1 13c8 5 14 4 19-2 8-10 23-9 30 1z"/>', '0 0 100 42'),
  saat: s('<circle class="c" cx="12" cy="12" r="9"/><path class="c" d="M12 6.500V12l3.500 2.500"/>'),
};

/* ---- Yedek portreler (gerçek resimler portreler() ile gelir) ---- */
const goz = (x, y, r = 8, bx = 1, by = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#18203a" stroke-width="3.500"/><circle cx="${x + bx}" cy="${y + by}" r="${r * 0.42}" fill="#18203a"/>`;
const P = ic => s(`<g stroke="#18203a" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round" fill="none">${ic}</g>`, '0 0 100 100');
export const PORTRE = {
  makas: P(`<path d="M45 52 24 97l11-3 19-37zM55 52l21 45-11-3-19-37z" fill="#dfe6f2"/><circle cx="32" cy="34" r="20" fill="#e0302e"/><circle cx="68" cy="34" r="20" fill="#e0302e"/>${goz(32, 35, 12, 3, 2)}${goz(68, 35, 12, -3, 2)}<path d="M17 20l25 9M83 20l-25 9" stroke-width="6"/><circle cx="50" cy="56" r="5" fill="#ffd23f"/><path d="M41 71c5-5 13-5 18 0"/>`),
  firca: P(`<path d="M20 45C4 41 8 20 24 23 24 6 46 3 51 13 58 0 80 6 77 22c17-2 20 20 3 24-8 8-52 8-60-1z" fill="#fff"/><path d="M28 47h44l-5 13H33z" fill="#f2c869"/><path d="M33 60h34c10 10 8 27-1 37H34c-9-10-11-27-1-37z" fill="#1f55c4"/>${goz(41, 73, 7.500, 1, 0)}${goz(60, 73, 7.500, 1, 0)}<path d="M33 66l-5-4M68 66l5-4M44 86c4 4 9 4 13 0" stroke="#18203a"/><path d="M27 30c4-5 9-4 11 0M55 24c4-5 10-3 11 2" stroke="#b9d3ea"/>`),
  fon: P(`<path d="M42 60h22l5 36c-7 3-17 3-23 0z" fill="#17877f"/><path d="M12 24c-5 8-5 24 0 32l15-5V29z" fill="#ffd23f"/><path d="M27 27C47 10 90 12 91 40S47 70 27 53z" fill="#3cc4b8"/>${goz(50, 36, 8.500, -2, 1)}${goz(71, 36, 8.500, -2, 1)}<path d="M50 52c6 7 16 7 22 0z" fill="#fff"/><path d="M42 23c3-3 7-4 11-3M66 20c4-1 8 0 11 3"/><path d="M52 78h10"/>`),
  tarak: P(`<path d="M9 60v30h5.5V60zM18.5 60v33h5.5V60zM28 60v34h5.5V60zM37.5 60v34h5.5V60zM56.5 60v34h5.5V60zM66 60v34h5.5V60zM75.5 60v33h5.5V60zM85 60v30h5.5V60z" fill="#ffb347" stroke-width="3"/><path d="M6 34C6 18 16 11 50 11s44 7 44 23v22c0 5-3 8-8 8H14c-5 0-8-3-8-8z" fill="#ffb347"/>${goz(35, 35, 10, 3, -2)}${goz(65, 35, 10, -3, 2)}<path d="M37 50c6 7 20 7 26 0z" fill="#fff"/><path d="M47 51v4" stroke-width="5"/><path d="M23 22c4-4 9-5 13-3M60 18c5-2 10 0 13 4"/>`),
};

/* ---- Logo: üstü çizili "SIHHATLER", altında SAATLER OLSUN, O harfi bıyıklı saat ---- */
const harf = (y, size, liste) => liste.map(([h, x, d]) => `<text x="${x}" y="${y}" font-size="${size}" transform="rotate(${d} ${x} ${y - size * 0.35})">${h}</text>`).join('');
const ust = [['S', 62, -5], ['A', 134, 3], ['A', 208, -2], ['T', 276, 4], ['L', 338, -3], ['E', 400, 3], ['R', 468, -4]];
const alt = [['L', 248, 3], ['S', 311, -4], ['U', 382, 3], ['N', 460, -3]];
const kat = () => harf(128, 112, ust) + harf(232, 112, alt);
let sayac = 0;
export function logo() {
  const i = 'lg' + sayac++;
  return `<svg class="logo" viewBox="0 -18 530 280" role="img" aria-label="Saatler Olsun"><defs><pattern id="${i}" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path fill="#fff" d="M0 0h36v36H0z"/><path fill="#e0302e" d="M0 0h10v36H0z"/><path fill="#1f55c4" d="M18 0h10v36H18z"/></pattern></defs>
<g class="sih"><text x="265" y="22" font-size="42">SIHHATLER</text><path d="M128 24c80-6 190-16 274-32" stroke="#e0302e" stroke-width="4.500" fill="none" stroke-linecap="round"/></g>
<g class="yz g3">${kat()}<circle cx="160" cy="194" r="47"/></g><g class="yz g2">${kat()}<circle cx="160" cy="194" r="47"/></g><g class="yz g1">${kat()}</g>
<circle cx="160" cy="194" r="46" fill="url(#${i})" stroke="#18203a" stroke-width="5"/><circle cx="160" cy="194" r="33" fill="#fffaf0" stroke="#18203a" stroke-width="4"/>
<path d="M160 165v5M189 194h-5M131 194h5" stroke="#18203a" stroke-width="4" stroke-linecap="round"/><path class="akrep" d="M160 194l-12-10" stroke="#18203a" stroke-width="6" stroke-linecap="round"/><path class="yelkovan" d="M160 194l14-17" stroke="#e0302e" stroke-width="4.500" stroke-linecap="round"/><circle cx="160" cy="194" r="4.500" fill="#18203a"/>
<path class="biyik" d="M160 206c8-9 22-8 28 1 4 6 10 7 16 3-1 15-14 22-26 20-8-1-14-5-18-11-4 6-10 10-18 11-12 2-25-5-26-20 6 4 12 3 16-3 6-9 20-10 28-1z" fill="#18203a" stroke="#fffaf0" stroke-width="3"/></svg>`;
}

/* ---- "Nasıl oynanır" adımları ---- */
const saatcik = (x, y, r, renk, a) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${renk}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#fffaf0" stroke-width="2.500"/><path d="M${x} ${y - r * 0.38}V${y}l${a} ${r * 0.18}" stroke-width="3"/>`;
const A = ic => s(`<g stroke="#18203a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">${ic}</g>`, '0 0 96 64');
export const ADIM = [
  A('<path d="M20 60V8h36v52z" fill="#1f55c4"/><path d="M56 60V8l18 7v45z" fill="#fffaf0"/><circle cx="62" cy="37" r="2.500" fill="#18203a"/><path d="M26 17h24v14H26z" fill="#ffd23f"/><path d="M31 24h.1M38 24h.1M45 24h.1" stroke-width="5"/><path d="M8 60h80"/>'),
  A(`${saatcik(18, 32, 15, '#f2a541', -5)}${saatcik(48, 32, 15, '#ff5a4a', 6)}${saatcik(78, 32, 15, '#2fd6ff', -6)}`),
  A('<path d="M8 8h46a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H26L14 49V38H8a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill="#ffd23f"/><path d="M17 23h.1M31 23h.1M45 23h.1" stroke-width="7"/><path d="M48 26h36a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5h-2v10L70 50H48a5 5 0 0 1-5-5V31a5 5 0 0 1 5-5z" fill="#fffaf0"/><path d="M53 38h.1M66 38h.1M79 38h.1" stroke-width="6"/>'),
];

/* ---- Arka plan süsleri: her zamanın kendi eşyası ---- */
export const SUS = [
  s('<path d="M90 0v46M40 60c0-22 100-22 100 0zM52 66h76l-10 74H62zM56 146h68v12H56zM90 158v34M74 192h32M90 92c-14 16-12 32 0 34 12-2 14-18 0-34z"/>', '0 0 180 200'),
  s('<path d="M58 0h44v18H58zM46 22h68v14H46zM52 42h56v128H52zM46 176h68v14H46zM62 194h36v14H62z"/><path class="ters" d="M52 78l56-30v20L52 98zM52 118l56-30v20l-56 30zM52 158l56-30v20l-46 22H52z"/>', '0 0 160 210'),
  s('<path d="M20 180h80v18H20zM42 150h36v28H42zM60 150 40 84M40 84l70-46M110 38l34 34" class="ciz"/><circle cx="60" cy="148" r="13"/><circle cx="40" cy="84" r="14"/><circle cx="110" cy="38" r="13"/><path d="M140 64l24-2-8 14 14 10-24 6z"/><circle cx="160" cy="118" r="5"/><circle cx="150" cy="136" r="8"/><circle cx="170" cy="142" r="4"/>', '0 0 190 200'),
];
