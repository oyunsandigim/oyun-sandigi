// Yerel oyuncu: hareket hissi (ivme, çift zıplama, geç zıplama payı) ve omuz üstü kamera.
import { BOY } from './fizik.js';
export const HIZ = 6.4, ZIPLA = 8.6, ZIPLA2 = 7.6;
const yumusa = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), aci = a => Math.atan2(Math.sin(a), Math.cos(a));

const SABIT = { x: 0, y: 0, z: 0 };
export class Oyuncu {
  constructor(fizik) { this.f = fizik; this.x = this.y = this.z = 0; this.vx = this.vy = this.vz = 0; this.donus = 0; this.yerde = false; this.zemin = null; this.hiz = 0; this.don = false; this.sersem = 0; this.yas = 0; this.tampon = this.gec = 0; this.hak = 1; this.itx = this.itz = 0; this.gy = 0; this.atilT = 0; this.atilBekle = 0; this.atilHak = true; }
  koy(x, y, z, donus = 0) { this.x = x; this.y = this.gy = y; this.z = z; this.vx = this.vy = this.vz = this.itx = this.itz = 0; this.donus = donus; this.zemin = this.tasiyan = this.ucus = null; this.yerde = false; }
  // kavisli uçuş: hedefe varana kadar fizik durur. kati verilirse hedef ona göredir (hareketli kayığa geri fırlatma)
  ucur(x, y, z, sure = 0.9, yuk = 3, kati = null) { const k = kati || SABIT; this.ucus = { k, x0: this.x - k.x, y0: this.y - k.y, z0: this.z - k.z, x, y, z, t: 0, sure, yuk, d: this.donus }; this.vx = this.vz = this.itx = this.itz = 0; this.zemin = null; this.tasiyan = kati; this.yerde = false; }
  ucusAdim(dt) {
    const u = this.ucus, q = u.k, k = Math.min(1, (u.t += dt) / u.sure), n = 1 - k; this.x = q.x + u.x0 * n + u.x * k; this.z = q.z + u.z0 * n + u.z * k; this.y = this.gy = q.y + u.y0 * n + u.y * k + u.yuk * 4 * k * n; this.vy = (u.y - u.y0 + u.yuk * 4 * (1 - 2 * k)) / u.sure; this.donus = u.d + k * k * (3 - 2 * k) * Math.PI * 4; this.hiz = 0;
    if (k >= 1) { this.donus = u.d; this.vy = -3; this.hak = 1; this.ucus = null; }
  }
  // dışarıdan savurma (patlama, çarpma)
  savur(x, y, z, sersem = 0) { if (this.ucus) return; this.itx = x; this.itz = z; this.vy = y; this.yerde = false; this.zemin = null; this.sersem = Math.max(this.sersem, sersem); }
  // g: girdi, yon: kamera yönü, olay: { zipla, cift, kon }
  adim(g, yon, era, dt, olay) {
    if (this.ucus) { this.sersem = 0; this.ucusAdim(dt); return; }
    this.sersem = Math.max(0, this.sersem - dt); const dur = this.don || this.sersem > 0;
    let gx = dur ? 0 : g.x, gy = dur ? 0 : g.y; const L = Math.hypot(gx, gy); if (L > 1) { gx /= L; gy /= L; }
    const s = Math.sin(yon), c = Math.cos(yon), kay = this.zemin?.kaygan; let hx = (gx * c - gy * s) * HIZ, hz = (-gx * s - gy * c) * HIZ;
    if (kay && this.zemin.tip === 'rampa') { hx += this.zemin.s * 10; hz += this.zemin.c * 10; } // kaygan yokuş aşağı çeker
    // atılma: yerde ya da havada bir kez, kısa ve düz
    this.atilBekle -= dt; this.atilT -= dt; if (this.yerde) this.atilHak = true;
    if (g.atil && !dur && this.atilHak && this.atilBekle <= 0) { this.atilT = 0.2; this.atilBekle = 0.75; this.atilHak = false; const q = L > 0.1 ? Math.atan2(-hx, -hz) : this.donus; this.donus = q; this.ax = -Math.sin(q) * 15; this.az = -Math.cos(q) * 15; this.zemin = null; this.yerde = false; olay.atil?.(); }
    if (this.atilT > 0) { this.vx = this.ax; this.vz = this.az; this.vy = Math.max(this.vy, 0.35); } else if (this.atilT > -dt) { this.vx *= 0.45; this.vz *= 0.45; }
    const k = this.yerde ? (kay ? 1.6 : L > 0.05 ? 14 : 18) : L > 0.05 ? 7 : 2; if (this.atilT <= 0) { this.vx = yumusa(this.vx, hx, k, dt); this.vz = yumusa(this.vz, hz, k, dt); }
    if (L > 0.1) this.donus += aci(Math.atan2(-hx, -hz) - this.donus) * (1 - Math.exp(-13 * dt));
    this.tampon = g.zipla && !dur ? 0.14 : this.tampon - dt; this.gec = this.yerde ? 0.12 : this.gec - dt; if (this.yerde) this.hak = 1;
    if (this.tampon > 0 && (this.gec > 0 || this.hak > 0)) { const ilk = this.gec > 0; if (!ilk) this.hak--; this.vy = ilk ? ZIPLA : ZIPLA2; if (ilk && this.zemin?.dy > 0) this.vy += Math.min(3, this.zemin.dy / dt * 0.4); this.yerde = false; this.zemin = null; this.gec = this.tampon = 0; ilk ? olay.zipla?.() : olay.cift?.(); }
    this.itx = yumusa(this.itx, 0, 3.2, dt); this.itz = yumusa(this.itz, 0, 3.2, dt);
    const vx = this.vx, vz = this.vz, tx = this.vx = vx + this.itx, tz = this.vz = vz + this.itz, havada = !this.yerde; this.zipladiYay = null;
    const carp = this.f.adim(this, era, dt);
    if (Math.abs(this.vx - tx) < 1e-6) this.vx = vx; else { this.itx = 0; if (Math.abs(this.vx) > HIZ) this.vx = 0; } if (Math.abs(this.vz - tz) < 1e-6) this.vz = vz; else { this.itz = 0; if (Math.abs(this.vz) > HIZ) this.vz = 0; }
    if (this.zipladiYay) { this.hak = 1; olay.yay?.(this.zipladiYay); }
    if (havada && this.yerde && carp > 3) olay.kon?.(carp);
    this.hiz = Math.hypot(this.vx, this.vz); this.gy = this.yerde ? yumusa(this.gy, this.y, 22, dt) : this.y; if (Math.abs(this.gy - this.y) > 0.6) this.gy = this.y;
  }
}

export class Kamera {
  constructor(cam, fizik) { this.cam = cam; this.f = fizik; this.yon = 0; this.egim = 0.36; this.uz = 7.4; this.istenen = 7.4; this.px = this.py = this.pz = 0; this.ilk = true; this.hedefUz = 7.4; this.bosta = 0; this.sars = 0; }
  sifirla(yon = 0) { this.yon = yon; this.egim = 0.36; this.ilk = true; }
  adim(g, o, era, dt, dokunmatik) {
    this.yon -= g.bakX; this.egim = Math.max(-0.35, Math.min(1.25, this.egim + g.bakY));
    this.bosta = g.bakX || g.bakY ? 0 : this.bosta + dt;
    // dokunmatikte kamera yürüyüşü nazikçe izler
    if (dokunmatik && this.bosta > 0.7 && o.hiz > 2) this.yon += aci(o.donus - this.yon) * (1 - Math.exp(-0.9 * dt)) * Math.min(1, Math.abs(g.x) * 1.4);
    const hy = o.gy + BOY + 0.35, kx = this.ilk ? 1e3 : 16; this.px = yumusa(this.px, o.x, kx, dt); this.pz = yumusa(this.pz, o.z, kx, dt); this.py = yumusa(this.py, hy, this.ilk ? 1e3 : o.yerde ? 9 : 5, dt); if (hy < this.py - 2.4) this.py = hy + 2.4;
    this.ilk = false; this.istenen = yumusa(this.istenen, this.hedefUz, 2.5, dt);
    const ce = Math.cos(this.egim), dx = Math.sin(this.yon) * ce, dy = Math.sin(this.egim), dz = Math.cos(this.yon) * ce, en = Math.max(1.3, this.f.isin(this.px, this.py, this.pz, dx, dy, dz, this.istenen, era));
    this.uz = en < this.uz ? yumusa(this.uz, en, 24, dt) : yumusa(this.uz, en, 4, dt);
    this.cam.position.set(this.px + dx * this.uz, this.py + dy * this.uz, this.pz + dz * this.uz); this.cam.lookAt(this.px, this.py + 0.1, this.pz);
  }
}
