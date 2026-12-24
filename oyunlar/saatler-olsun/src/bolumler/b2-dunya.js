// Lavabo'nun dünyası: yol eğrisi, akan su, köpük tepeleri, giderin içi, parlayan ayak izi, yazılı levha.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, ORTAK } from '../malzeme.js';

export const ERA_RENK = ['#f2a541', '#ff5a4a', '#2fd6ff'], ERA_AD = ['GEÇMİŞ', 'ŞİMDİ', 'GELECEK'];
export const sar = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { v = sar((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// Nehir: s = kalkıştan beri gidilen yol. W(s) su yüzeyinin temel yüksekliği, Y(s) kayığın yüksekliği.
export const KIYI = -35.9, ZIN = -151.5, Z0 = ZIN - 11.6, SU = -0.55, YOL = { rampa: 256, uc: 268, in: 290, kaydirak: 414, dip: 474, son: 512, kiyi: 515.4 };
export const S = z => Z0 - z, Z = s => Z0 - s;
export const W = s => -3 * yum(268, 272, s) - 16 * yum(YOL.kaydirak, YOL.dip, s);
export const Y = (s, ek = 0) => {
  if (s < YOL.rampa || s >= YOL.in) return W(s);
  if (s < YOL.uc) return 2.4 * yum(YOL.rampa, YOL.uc + 6, s) / yum(YOL.rampa, YOL.uc + 6, YOL.uc);
  const k = (s - YOL.uc) / (YOL.in - YOL.uc); return 2.4 - 5.4 * k + (1.7 + ek * 2.6) * 4 * k * (1 - k);
};
// dükkân bizimle birlikte kayar: uzun nehir aynı lavabonun içinde kalır
export const dekorZ = z => z > -36 ? 0 : z > Z0 ? 0.9 * (-36 - z) : 0.9 * (-36 - Z0) + 0.973 * (Z0 - z);
export const dekorY = s => -3 * yum(262, 296, s) - 16 * yum(YOL.kaydirak, YOL.dip, s);

const gurultu = (x, z) => { const h = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }, a = Math.floor(x), b = Math.floor(z), u = yum(0, 1, x - a), v = yum(0, 1, z - b); return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v; };
const kabarik = (x, z) => { const a = gurultu(x * 0.22 + 9, z * 0.22), b = gurultu(x * 0.6, z * 0.6 + 4), c = Math.abs(gurultu(x * 1.3, z * 1.3) - 0.5) * 2; return a * 1.0 + b * 0.45 + (1 - c) * 0.16; };

// Izgara yüzey: en boyunca xs, boy boyunca zs, yükseklik f(x, z)
export function yuzey(xs, zs, f) {
  const p = [], i = [], n = xs.length; for (const z of zs) for (const x of xs) p.push(x, f(x, z), z);
  for (let r = 0; r < zs.length - 1; r++) for (let c = 0; c < n - 1; c++) { const a = r * n + c; if (xs[1] > xs[0] === zs[1] < zs[0]) i.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); else i.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(i); g.computeVertexNormals(); return g;
}
export const aralik = (a, b, adim) => { const n = Math.max(1, Math.round(Math.abs(b - a) / adim)), l = []; for (let i = 0; i <= n; i++) l.push(a + (b - a) * i / n); return l; };
export const tepeY = (x, z) => { const u = Math.abs(x) - 8.2, ic = yum(0, 5, u); return W(S(z)) + SU - 0.5 + ic * (1.0 + kabarik(x, z) * (1.6 + yum(4, 14, u) * 2.4)) + yum(0, 1.2, u) * 0.6 * (0.6 + gurultu(z * 0.8, x > 0 ? 3 : -3)); };
// Kıyıdaki köpük tepeleri (iki yan tek geometri)
export function tepeler(z1, z2) {
  const zs = aralik(z1, z2, 1.7), yan = k => yuzey([8.2, 9, 10, 11.2, 12.6, 14.4, 16.6, 19.5, 23, 28].map(v => v * k), zs, tepeY);
  return mergeGeometries([yan(1), yan(-1)]);
}
export const denizGeo = (x1, x2, z1, z2) => yuzey(aralik(x1, x2, 0.7), aralik(z1, z2, 0.7), (x, z) => (kabarik(x * 1.6, z * 1.6) - 0.8) * 0.3);

// Akan sabunlu su
export function suMalzemesi(renk, akis = 5) {
  const m = new THREE.MeshStandardMaterial({ color: renk, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.93 }), u = m.userData.u = { uAkis: { value: akis }, uKopuk: { value: new THREE.Color('#ffffff') } };
  m.customProgramCacheKey = () => 'nehir1'; m.onBeforeCompile = sh => {
    sh.uniforms.uZaman = ORTAK.uZaman; Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vDP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvDP=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = `varying vec3 vDP; uniform float uZaman, uAkis; uniform vec3 uKopuk; float kOrt;
      vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
      float damar(vec2 p){ vec2 n=floor(p), f=fract(p); float a=8., b=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j), r=g+h2(n+g)-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
      ` + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 p=vec2(vDP.x, vDP.z+uZaman*uAkis); vec2 e=vec2(sin(p.y*.55+p.x*.3), cos(p.x*.7-p.y*.21))*.45; float d=damar((p+e)*vec2(.42,.2));
          float kiyi=smoothstep(5.2,8.6,abs(vDP.x)+sin(vDP.z*.7+uZaman*.6)*.5); float ince=damar((p*1.05+e*2.)*vec2(.9,.55));
          kOrt=clamp(smoothstep(.13,.03,d)*.85 + smoothstep(.09,.0,ince)*.3 + kiyi*(.55+.45*smoothstep(.4,.05,ince)),0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb, uKopuk, kOrt); diffuseColor.a=mix(diffuseColor.a,1.,kOrt); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness,.7,kOrt);')
      .replace('#include <normal_fragment_maps>', `
        { vec2 p=vec2(vDP.x, vDP.z+uZaman*uAkis*.8), g=vec2(0.), d=vec2(.5,.86); float f=1.1, a=.2; for(int i=0;i<4;i++){ g+=d*cos(dot(p,d)*f+uZaman*(1.+float(i)*.4))*a; d=mat2(.36,.93,-.93,.36)*d; f*=1.7; a*=.75; }
          normal=normalize(normal+(viewMatrix*vec4(-g.x,0.,-g.y,0.)).xyz*(.5-.3*kOrt)); }`);
  }; return m;
}
// Dik düşen su perdesi
export function selaleMalzemesi(renk) {
  return new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uZaman: ORTAK.uZaman, uRenk: { value: new THREE.Color(renk) } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float uZaman; uniform vec3 uRenk; float h(float x){ return fract(sin(x*91.7)*437.5); }
      void main(){ float s=u.x*26., k=floor(s), y=u.y*3.+uZaman*(1.6+h(k)*1.4)+h(k+7.)*9.; float a=smoothstep(.5,.1,abs(fract(s)-.5))*smoothstep(.2,.9,fract(y)); float b=.55+.45*a; vec3 c=mix(uRenk, vec3(1.), .35+a*.65); gl_FragColor=vec4(c, b*smoothstep(0.,.06,u.y)*.92);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
}

// ---------- parlayan ayak izleri ----------
const IZ_ENCOK = 130;
export class Izler {
  constructor() {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.sira = new THREE.InstancedBufferAttribute(new Float32Array(IZ_ENCOK), 1); this.ayna = new THREE.InstancedBufferAttribute(new Float32Array(IZ_ENCOK), 1); g.setAttribute('sira', this.sira); g.setAttribute('ayna', this.ayna);
    this.u = { uRenk: { value: new THREE.Color() }, uZaman: ORTAK.uZaman, uYer: { value: -1 } };
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: this.u,
      vertexShader: 'attribute float sira, ayna; varying vec2 u; varying float s; void main(){ u=(uv-.5)*vec2(ayna,1.); s=sira; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; varying float s; uniform vec3 uRenk; uniform float uZaman, uYer;
        float el(vec2 p, vec2 c, vec2 r){ return (length((p-c)/r)-1.)*min(r.x,r.y); }
        void main(){ vec2 p=u; p.x-=p.y*.06; float d=min(el(p,vec2(0.,-.29),vec2(.15,.15)), el(p,vec2(.02,.08),vec2(.2,.19))); d=min(d, el(p,vec2(-.02,-.1),vec2(.13,.24)));
          d=min(d, el(p,vec2(-.13,.33),vec2(.08,.095))); d=min(d, el(p,vec2(.005,.365),vec2(.055,.065))); d=min(d, el(p,vec2(.105,.345),vec2(.048,.057))); d=min(d, el(p,vec2(.185,.3),vec2(.042,.05))); d=min(d, el(p,vec2(.245,.235),vec2(.036,.044)));
          float dalga=pow(.5+.5*sin(uZaman*4.5-s*.75),4.); float ic=smoothstep(.012,-.012,d), dis=smoothstep(.11,.0,d);
          vec3 c=mix(uRenk*.32, uRenk*(1.05+dalga*1.3), ic); c=mix(c, vec3(1.), ic*smoothstep(-.035,-.012,d)*.75); float a=max(ic, dis*(.55+.35*dalga)); if(a<.02) discard;
          gl_FragColor=vec4(c,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }), IZ_ENCOK);
    this.m.frustumCulled = false; this.m.renderOrder = 3; this.m.count = 0; this.m.userData.birlestirme = false; this.o = new THREE.Object3D();
  }
  renk(r) { this.u.uRenk.value.set(r); }
  // noktalar: [{x,y,z}] karo merkezleri; her adımda sol-sağ ayak
  kur(yollar) {
    let n = 0; const koy = (x, y, z, a, sol) => { if (n >= IZ_ENCOK) return; const o = this.o, yan = sol ? -0.36 : 0.36; o.position.set(x + Math.cos(a) * yan, y, z - Math.sin(a) * yan); o.rotation.set(0, a, 0); o.scale.set(0.86, 1, 1.05); o.updateMatrix(); this.m.setMatrixAt(n, o.matrix); this.sira.array[n] = n; this.ayna.array[n] = sol ? 1 : -1; n++; };
    for (const Y of yollar) for (let i = 0; i < Y.length; i++) { const a = Y[i], b = Y[i + 1], c = Y[i - 1], yon = (p, q) => Math.atan2(-(q.x - p.x), -(q.z - p.z)), g = c ? yon(c, a) : b ? yon(a, b) : 0, k = b ? yon(a, b) : g; koy(a.x + Math.sin(g) * 0.42, a.y, a.z + Math.cos(g) * 0.42, g, true); koy(a.x - Math.sin(k) * 0.42, a.y, a.z - Math.cos(k) * 0.42, k, false); }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = this.sira.needsUpdate = this.ayna.needsUpdate = true;
  }
}

// ---------- yazılı levha ----------
export class Levha {
  constructor(en, boy, { w = 640, ikiYuz = false } = {}) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = Math.round(w * boy / en); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.m = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, side: ikiYuz ? THREE.DoubleSide : THREE.FrontSide })); this.m.material.color.setScalar(1.25); this.m.userData.birlestirme = false; this.m.userData.yok = () => { this.t.dispose(); this.m.material.dispose(); }; this.anahtar = ''; }
  // satirlar: [{ y (0..1), boy (px/640), renk, yazi }]
  yaz(satirlar, { zemin = null, cizim = null } = {}) {
    const k = JSON.stringify([satirlar, zemin]); if (k === this.anahtar) return; this.anahtar = k; const x = this.c.getContext('2d'), w = this.c.width, h = this.c.height, o = w / 640; x.clearRect(0, 0, w, h);
    if (zemin) { x.fillStyle = zemin; x.beginPath(); x.roundRect(4 * o, 4 * o, w - 8 * o, h - 8 * o, 34 * o); x.fill(); } cizim?.(x, w, h, o); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    for (const s of satirlar) { x.font = `800 ${s.boy * o}px "Baloo 2",sans-serif`; const en = w - 50 * o; if (s.kenar) { x.lineWidth = s.boy * 0.22 * o; x.strokeStyle = s.kenar; x.strokeText(s.yazi, w / 2, s.y * h, en); } x.fillStyle = s.renk || '#fff'; x.fillText(s.yazi, w / 2, s.y * h, en); }
    this.t.needsUpdate = true;
  }
}

// Giderin içi: kaydırak boyunca boru + ışıklı halkalar
export function boru(r = 9.2) {
  const n = 34, dilim = 26, p = [], i = [], a = YOL.kaydirak - 2, b = YOL.dip + 3;
  for (let j = 0; j <= n; j++) { const s = a + (b - a) * j / n, y = W(s) + 2.6; for (let k = 0; k <= dilim; k++) { const q = k / dilim * Math.PI * 2, rr = r * (1 + 0.025 * Math.sin(j * 1.9)); p.push(Math.cos(q) * rr, y + Math.sin(q) * rr * 0.92, Z(s)); } }
  for (let j = 0; j < n; j++) for (let k = 0; k < dilim; k++) { const q = j * (dilim + 1) + k; i.push(q, q + 1, q + dilim + 1, q + 1, q + dilim + 2, q + dilim + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(i); g.computeVertexNormals(); return g;
}
export { mat };
