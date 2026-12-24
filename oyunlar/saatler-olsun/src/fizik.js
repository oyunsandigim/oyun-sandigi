// Küçük, hızlı karakter fiziği: dik silindir oyuncu; kutu, silindir ve rampa katılar. Her katı yalnız kendi zamanlarında vardır.
export const YARICAP = 0.38, BOY = 1.05, BASAMAK = 0.42;
const YER = 22;

export class Kati {
  constructor({ tip = 'kutu', pos, boy, r, donus = 0, eralar = [0, 1, 2], ad = '' }) {
    this.tip = tip; this.ad = ad; this.acik = true; this.maske = eralar.reduce((m, e) => m | (1 << e), 0);
    this.x = pos[0]; this.y = pos[1]; this.z = pos[2]; this.hy = boy[1] / 2;
    if (tip === 'silindir') { this.r = r ?? boy[0] / 2; this.hx = this.hz = this.r; } else { this.hx = boy[0] / 2; this.hz = boy[2] / 2; }
    this.genis = Math.hypot(this.hx, this.hz); this.don(donus);
    this.dx = this.dy = this.dz = this.dd = 0; this.yayli = 0; this.kaygan = false; this.ex = this.ez = 0; // ex, ez: üst yüzün hafif eğimi (yalpalayan kayık)
  }
  don(d) { this.donus = d; this.c = Math.cos(d); this.s = Math.sin(d); }
  // pos = merkez; farkı saklar ki üstündeki oyuncu da taşınsın
  tasi(x, y, z, donus = this.donus) { if (x !== this.x || y !== this.y || z !== this.z || donus !== this.donus) this.oynar = true; this.dx += x - this.x; this.dy += y - this.y; this.dz += z - this.z; this.dd += donus - this.donus; this.x = x; this.y = y; this.z = z; if (donus !== this.donus) this.don(donus); }
  tepe(lz, lx = 0) { return this.tip === 'rampa' ? this.y - this.hy + this.hy * 2 * Math.min(1, Math.max(0, (this.hz - lz) / (this.hz * 2))) : this.y + this.hy + lx * this.ex + lz * this.ez; }
}

export class Fizik {
  constructor() { this.katilar = []; }
  ekle(k) { k.no = this.katilar.length; this.katilar.push(k); return k; } // no: bütün cihazlarda aynı sıra (ad'lar tekrar edebilir)
  temizle() { this.katilar.length = 0; }
  kareSonu() { for (const k of this.katilar) k.dx = k.dy = k.dz = k.dd = 0; }

  // o: { x,y,z, vx,vy,vz, yerde, zemin, donus }
  adim(o, era, dt) {
    const m = 1 << era, z0 = o.zemin || o.tasiyan; // havadayken de son hareketli platformun hızıyla gider (kayıkta zıplayınca geride kalmaz)
    if (!o.zemin && z0 && Math.hypot(o.x - z0.x + z0.dx, o.z - z0.z + z0.dz) > z0.genis + 3) o.tasiyan = null; else if (z0 && z0.acik && (z0.maske & m)) {
      if (z0.dd) { const c = Math.cos(z0.dd), s = Math.sin(z0.dd), px = z0.x - z0.dx, pz = z0.z - z0.dz, ax = o.x - px, az = o.z - pz; o.x = px + ax * c + az * s; o.z = pz - ax * s + az * c; o.donus += z0.dd; }
      o.x += z0.dx; if (o.zemin) o.y += z0.dy; o.z += z0.dz;
    }
    const yol = Math.hypot(o.vx, o.vy, o.vz) * dt, n = Math.min(8, Math.max(1, Math.ceil(yol / 0.22))), h = dt / n; let dustu = 0;
    for (let i = 0; i < n; i++) { const v = this.parca(o, m, h); if (v) dustu = v; }
    return dustu; // yere çarpma hızı
  }
  parca(o, m, h) {
    const once = o.yerde; o.vy -= YER * h; if (o.vy < -24) o.vy = -24;
    o.x += o.vx * h; o.y += o.vy * h; o.z += o.vz * h;
    let yerde = null, enUst = -1e9, carp = 0;
    for (let tur = 0; tur < 2; tur++) for (const k of this.katilar) {
      if (!k.acik || !(k.maske & m)) continue;
      const wx = o.x - k.x, wz = o.z - k.z, g = k.genis + YARICAP; if (wx > g || wx < -g || wz > g || wz < -g) continue;
      const alt = k.y - k.hy; if (o.y > k.y + k.hy + 0.35 || o.y + BOY < alt) continue;
      // yerel eksen
      const lx = wx * k.c - wz * k.s, lz = wx * k.s + wz * k.c; let nx, nz, d, ic = false;
      if (k.tip === 'silindir') { const L = Math.hypot(lx, lz) || 1e-5; d = L - k.r; nx = lx / L; nz = lz / L; ic = d < 0; }
      else {
        const cx = Math.max(-k.hx, Math.min(k.hx, lx)), cz = Math.max(-k.hz, Math.min(k.hz, lz)); nx = lx - cx; nz = lz - cz; d = Math.hypot(nx, nz);
        if (d < 1e-6) { ic = true; const ax = k.hx - Math.abs(lx), az = k.hz - Math.abs(lz); if (ax < az) { nx = lx < 0 ? -1 : 1; nz = 0; d = -ax; } else { nx = 0; nz = lz < 0 ? -1 : 1; d = -az; } } else { nx /= d; nz /= d; }
      }
      if (d >= YARICAP) continue;
      const tepe = k.tepe(lz, lx), gir = tepe - o.y, destek = ic || d < YARICAP * 0.72;
      if (destek && o.vy <= 0.01 + Math.max(0, k.dy) / Math.max(h, 1e-3) && /* alçalan platforma da basılır */ gir >= (once && !tur ? -0.3 : -0.02) && gir <= Math.max(BASAMAK, -o.vy * h + 0.12)) { // üstünde
        if (!once && gir < -0.02) continue;
        if (tepe > enUst) { enUst = tepe; yerde = k; } continue;
      }
      if (gir <= (o.vy > 1 ? 0.05 : BASAMAK)) continue; // alçak basamak duvar sayılmaz
      const kafa = o.y + BOY - alt;
      if (kafa > 0 && kafa < 0.3 && destek && o.vy > 0) { o.y = alt - BOY; o.vy = Math.min(0, o.vy); continue; } // başını vurdu
      if (kafa <= 0) continue;
      const it = YARICAP - d, wnx = nx * k.c + nz * k.s, wnz = -nx * k.s + nz * k.c; o.x += wnx * it; o.z += wnz * it;
      const v = o.vx * wnx + o.vz * wnz; if (v < 0) { o.vx -= wnx * v; o.vz -= wnz * v; } o.duvar = k;
    }
    if (yerde) { if (!once) carp = -o.vy; o.y = enUst; if (yerde.yayli) { o.vy = yerde.yayli; o.yerde = false; o.zemin = null; o.zipladiYay = yerde; return carp; } o.vy = 0; o.yerde = true; o.zemin = yerde; o.tasiyan = yerde.ad ? yerde : null; }
    else { o.yerde = false; o.zemin = null; }
    return carp;
  }
  // kamera için: a noktasından d yönünde engele uzaklık
  isin(ax, ay, az, dx, dy, dz, uz, era, pay = 0.25) {
    const m = 1 << era; let en = uz;
    for (const k of this.katilar) {
      if (!k.acik || !(k.maske & m) || k.kameraGec) continue;
      const g = k.genis + uz, wx = ax - k.x, wz = az - k.z; if (wx > g || wx < -g || wz > g || wz < -g) continue;
      const ox = wx * k.c - wz * k.s, oz = wx * k.s + wz * k.c, oy = ay - k.y, ex = dx * k.c - dz * k.s, ez = dx * k.s + dz * k.c;
      let t0 = 0, t1 = en; const kes = (o, d, h) => { h += pay; if (Math.abs(d) < 1e-6) { if (o < -h || o > h) t1 = -1; return; } let a = (-h - o) / d, b = (h - o) / d; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; };
      kes(ox, ex, k.hx); kes(oy, dy, k.hy); kes(oz, ez, k.hz);
      if (k.tip === 'rampa') { const q = k.hy / k.hz, f = oy + oz * q - pay, e = dy + ez * q; if (Math.abs(e) < 1e-6) { if (f > 0) continue; } else if (e < 0) t0 = Math.max(t0, -f / e); else t1 = Math.min(t1, -f / e); } // eğik yüzün altı
      if (t0 < t1 && t0 > 0.05 && t0 < en) en = t0;
    }
    return en;
  }
  // verilen noktanın altındaki zemin yüksekliği (gölge lekesi için)
  zemin(x, y, z, era) {
    const m = 1 << era; let en = -1e3;
    for (const k of this.katilar) { if (!k.acik || !(k.maske & m)) continue; const wx = x - k.x, wz = z - k.z, lx = wx * k.c - wz * k.s, lz = wx * k.s + wz * k.c; if (k.tip === 'silindir' ? Math.hypot(lx, lz) > k.r : Math.abs(lx) > k.hx || Math.abs(lz) > k.hz) continue; const t = k.tepe(lz, lx); if (t <= y + 0.3 && t > en) en = t; }
    return en;
  }
}
