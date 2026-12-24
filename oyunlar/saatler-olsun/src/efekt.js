// Havuzlu parçacıklar: tek çizim çağrısı, kare başına çöp yok.
import * as THREE from 'three';
const N = 900, TUR = {
  kopuk: { n: 16, hiz: 3.4, yukari: 3.2, yer: 7, omur: 0.9, boy: 0.34, renk: ['#ffffff', '#eaf6ff', '#dff0ff'] },
  toz: { n: 7, hiz: 1.6, yukari: 0.9, yer: 0.6, omur: 0.5, boy: 0.3, renk: ['#e9dcc6', '#cdbda3'], saydam: 0.55 },
  konfeti: { n: 70, hiz: 6, yukari: 8, yer: 7, omur: 2.4, boy: 0.17, renk: ['#ff4b3e', '#2fa8ff', '#ffd23c', '#4fd46b', '#ff7ad1', '#ffffff'], kare: 1 },
  parilti: { n: 14, hiz: 2, yukari: 2, yer: 0.4, omur: 0.9, boy: 0.16, renk: ['#fff3b0', '#ffd23c', '#ffffff'], isik: 1 },
  yildiz: { n: 8, hiz: 2.4, yukari: 2.6, yer: 3, omur: 0.8, boy: 0.24, renk: ['#ffe14d', '#fff7c2'], isik: 1 },
  su: { n: 14, hiz: 3, yukari: 4, yer: 13, omur: 0.8, boy: 0.16, renk: ['#bfe9ff', '#ffffff'] },
  duman: { n: 12, hiz: 2.2, yukari: 1.6, yer: -0.6, omur: 1.2, boy: 0.7, renk: ['#6d6460', '#a79c94', '#403a38'], saydam: 0.6 },
  kil: { n: 16, hiz: 2.6, yukari: 3.4, yer: 5, omur: 1.3, boy: 0.13, renk: ['#3a2416', '#6b4022', '#1d120b'] },
  zaman: { n: 34, hiz: 3.6, yukari: 1, yer: -1.5, omur: 0.8, boy: 0.2, renk: ['#f2a541', '#ff5a4a', '#2fd6ff'], isik: 1 },
};
export class Efekt {
  constructor(sahne) {
    const g = this.g = new THREE.BufferGeometry(), a = (n, k) => { const b = new THREE.BufferAttribute(new Float32Array(N * k), k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b.array; };
    this.p = a('position', 3); this.r = a('renk', 4); this.b = a('boyut', 2); this.v = new Float32Array(N * 3); this.o = new Float32Array(N * 5); this.i = 0; this.canli = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { olcek: { value: 500 } },
      vertexShader: 'attribute vec4 renk; attribute vec2 boyut; varying vec4 r; varying float k; uniform float olcek; void main(){ r=renk; k=boyut.y; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=boyut.x*olcek/max(.1,-p.z); }',
      fragmentShader: 'varying vec4 r; varying float k; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q); float a; vec3 c=r.rgb; if(k<.5){ a=smoothstep(.5,.42,d); c*=.82+.3*smoothstep(.45,.0,length(q+vec2(.12,.12))); } else if(k<1.5){ if(abs(q.x)>.42||abs(q.y)>.26) discard; a=1.; } else { a=smoothstep(.5,.0,d); a*=a; c*=2.2; } if(a*r.a<.01) discard; gl_FragColor=vec4(c,a*r.a); }' });
    this.pt = new THREE.Points(g, this.m); this.pt.frustumCulled = false; this.pt.renderOrder = 5; sahne.add(this.pt); this.renk = {}; for (const k in TUR) this.renk[k] = TUR[k].renk.map(c => new THREE.Color(c));
  }
  at(ad, x, y, z, { n, hiz = 1, renk } = {}) {
    const t = TUR[ad]; if (!t) return; const R = renk ? [new THREE.Color(renk)] : this.renk[ad];
    for (let j = 0; j < (n ?? t.n); j++) { const i = this.i; this.i = (i + 1) % N; const a = Math.random() * 6.283, h = (0.3 + Math.random() * 0.7) * t.hiz * hiz, c = R[Math.random() * R.length | 0];
      this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.v[i * 3] = Math.cos(a) * h; this.v[i * 3 + 1] = (0.4 + Math.random() * 0.8) * t.yukari * hiz; this.v[i * 3 + 2] = Math.sin(a) * h;
      this.r[i * 4] = c.r; this.r[i * 4 + 1] = c.g; this.r[i * 4 + 2] = c.b; this.r[i * 4 + 3] = t.saydam ?? 1; const o = i * 5; this.o[o] = this.o[o + 1] = t.omur * (0.6 + Math.random() * 0.6); this.o[o + 2] = t.yer; this.o[o + 3] = t.boy * (0.6 + Math.random() * 0.8); this.o[o + 4] = t.saydam ?? 1; this.b[i * 2 + 1] = t.isik ? 2 : t.kare ? 1 : 0; }
    this.canli = 3;
  }
  adim(dt, yuk, fov) {
    this.m.uniforms.olcek.value = yuk / (2 * Math.tan(fov * Math.PI / 360)); this.canli -= dt; this.pt.visible = this.canli > 0; if (!this.pt.visible) return;
    for (let i = 0; i < N; i++) { const o = i * 5; if (this.o[o] <= 0) { this.b[i * 2] = 0; continue; } this.o[o] -= dt; const t = Math.max(0, this.o[o] / this.o[o + 1]); const s = Math.exp(-1.4 * dt); this.v[i * 3] *= s; this.v[i * 3 + 2] *= s; this.v[i * 3 + 1] -= this.o[o + 2] * dt; this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt; this.b[i * 2] = this.o[o + 3] * Math.min(1, t * 2.5); this.r[i * 4 + 3] = this.o[o + 4] * Math.min(1, t * 3); }
    for (const k of ['position', 'renk', 'boyut']) this.g.attributes[k].needsUpdate = true;
  }
}
