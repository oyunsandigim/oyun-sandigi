// Malzeme kitaplığı. mat(ad, secenek) önbellekli bir malzeme döndürür; dokular arkadan yüklenip kendiliğinden oturur.
// Doku koordinatı nesne konumundan hesaplanır (kutu eşleme): her boydaki kutu gerilmeden aynı ölçekte görünür.
import * as THREE from 'three';

export const ORTAK = {
  uZaman: { value: 0 },
  uKenar: { value: new THREE.Color(.4, .4, .4) },   // kenar ışığı: arkadan vuran renkli çizgi
  uEkle: { value: 1 },                         // eklemeli ışıkların gücü (son işlemsiz kademede kısılır)
  uIkiKat: { value: 1 },                       // 1: iki düzlemden harman, 0: tek örnek (zayıf cihaz)
};
const BOS = veriDoku(new Uint8Array([128, 128, 128, 128]), 1);
const dokular = new Map();                     // ad -> { u:{value}, soz }
const onbellek = new Map();
let kaliteAdi = 'yuksek', yokus = 4;

// Ölçek: dokunun bir karosu kaç birim. koyu: dokunun koyu yerlerinde renk çarpanı. cila: vernik katmanı.
const T = {
  ceviz:   { doku: 'ceviz',   renk: '#a96a3f', koyu: [.42, .34, .3], puruz: .42, olcek: 7, kabart: .22, cila: .55, yon: 'z' },
  ahsap:   { doku: 'ahsap',   renk: '#c98f56', koyu: [.52, .42, .34], puruz: .6,  olcek: 6, kabart: .25, yon: 'z' },
  parke:   { doku: 'parke',   renk: '#b5794a', koyu: [.45, .36, .3],  puruz: .4, olcek: 16, kabart: .4, yon: 'z' },
  pirinc:  { doku: 'pirinc',  renk: '#e2a94b', koyu: [.62, .5, .38],  puruz: .28, metal: 1, olcek: 5, kabart: .06 },
  bakir:   { doku: 'bakir',   renk: '#e08a5c', koyu: [.6, .5, .48],   puruz: .3,  metal: 1, olcek: 5, kabart: .08 },
  altin:   { doku: 'pirinc',  renk: '#ffc75a', koyu: [.8, .7, .55],   puruz: .2,  metal: 1, olcek: 5, kabart: .04 },
  krom:    { doku: 'seramik',   renk: '#e9eef4', koyu: [.92, .92, .94], puruz: .12, metal: 1, olcek: 6, kabart: .03 },
  celik:   { doku: 'celik',   renk: '#b9c0c9', koyu: [.66, .68, .7],  puruz: .34, metal: 1, olcek: 5, kabart: .06 },
  mermer:  { doku: 'mermer',  renk: '#f4efe6', koyu: [.62, .6, .62],  puruz: .24, olcek: 11, kabart: .08, cila: .4 },
  fayans:  { doku: 'fayans',  renk: '#f7f5ef', koyu: [.52, .5, .48],  puruz: .3,  olcek: 4, kabart: .55, cila: .5 },
  cini:    { doku: 'cini',    renk: '#ffffff', koyu: [1, 1, 1],       puruz: .22, olcek: 4, kabart: .45, cila: .7, renkli: 1 },
  seramik: { doku: 'seramik', renk: '#fbf7ef', koyu: [.9, .89, .88],  puruz: .16, olcek: 8, kabart: .08, cila: .6 },
  plastik: { doku: 'plastik', renk: '#ff5a4a', koyu: [.86, .86, .88], puruz: .4,  olcek: 3, kabart: .07 },
  deri:    { doku: 'deri',    renk: '#a5342b', koyu: [.42, .36, .36], puruz: .46, olcek: 3, kabart: .55 },
  kumas:   { doku: 'kumas',   renk: '#d8c7a8', koyu: [.55, .53, .52], puruz: .9,  olcek: 2.4, kabart: .55, tuy: .35 },
  havlu:   { doku: 'havlu',   renk: '#f3f0ea', koyu: [.6, .58, .58],  puruz: .98, olcek: 2.6, kabart: .9, tuy: .6 },
  kadife:  { doku: 'kadife',  renk: '#8d1f3a', koyu: [.6, .55, .58],  puruz: .85, olcek: 2, kabart: .2, tuy: 1.4 },
  kopuk:   { doku: 'kopuk',   renk: '#ffffff', koyu: [.9, .94, .98],  puruz: .5,  olcek: 1.9, kabart: .3, tuy: .35, ic: .26 },
  sabun:   { doku: 'mermer',  renk: '#f7b7c4', koyu: [.86, .74, .8],  puruz: .34, olcek: 6, kabart: .06, tuy: .25, ic: .16 },
  kagit:   { doku: 'kagit',   renk: '#f2e6cc', koyu: [.82, .78, .7],  puruz: .92, olcek: 5, kabart: .1 },
  lastik:  { doku: 'lastik',  renk: '#33353b', koyu: [.6, .6, .62],   puruz: .8,  olcek: 3, kabart: .2 },
  boya:    { doku: 'boya',    renk: '#e8dcc4', koyu: [.86, .84, .82], puruz: .78, olcek: 9, kabart: .13 },
  sac:     { doku: 'sac',     renk: '#4a2a1a', koyu: [.4, .36, .34],  puruz: .5,  olcek: 2.4, kabart: .6, tuy: .5, yon: 'y' },
};
// Aynı görünüşe farklı ad verenler
const ESAD = { duvar: 'boya', metal: 'celik', gumus: 'krom', kil: 'sac', porselen: 'seramik', bez: 'kumas', hali: 'havlu', karo: 'fayans' };
export const MALZEMELER = [...Object.keys(T), 'cam', 'ayna', 'su', 'neon', 'hologram', 'isik'];

function veriDoku(veri, n) {
  const t = new THREE.DataTexture(veri, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
  t.minFilter = n > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = n > 1;
  t.needsUpdate = true; return t;
}

const KOK = new URL('../assets/tex/', import.meta.url).href;
// Dosya: yan yana üç gri kare (açıklık | yükseklik | pürüz). Tek RGBA dokuya çevrilir: normal.xy, açıklık, pürüz.
async function dokuYukle(ad, k) {
  const yanit = await fetch(KOK + ad + '.webp'); if (!yanit.ok) throw new Error('doku ' + ad);
  const resim = await createImageBitmap(await yanit.blob());
  const n = resim.height, c = document.createElement('canvas'); c.width = n * 3; c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(resim, 0, 0); resim.close?.();
  const p = g.getImageData(0, 0, n * 3, n).data, o = new Uint8Array(n * n * 4), s = n * 3;
  for (let y = 0; y < n; y++) {
    const yu = ((y + n - 1) % n) * s, ya = ((y + 1) % n) * s, yy = y * s, hy = (n - 1 - y) * n;
    for (let x = 0; x < n; x++) {
      const sol = p[(yy + n + (x + n - 1) % n) * 4], sag = p[(yy + n + (x + 1) % n) * 4], ust = p[(yu + n + x) * 4], alt = p[(ya + n + x) * 4];
      const nx = (sol - sag) * k, ny = (alt - ust) * k, l = 127 / Math.sqrt(nx * nx + ny * ny + 1), i = (hy + x) * 4;
      o[i] = 128 + nx * l; o[i + 1] = 128 + ny * l; o[i + 2] = p[(yy + x) * 4]; o[i + 3] = p[(yy + 2 * n + x) * 4];
    }
  }
  const t = veriDoku(o, n); t.anisotropy = yokus; return t;
}
async function renkYukle(ad) {
  const t = await new THREE.TextureLoader().loadAsync(KOK + ad + '.webp');
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = yokus; return t;
}
function doku(ad, renkli) {
  let d = dokular.get(ad);
  if (!d) {
    d = { u: { value: BOS } };
    d.soz = (renkli ? renkYukle(ad) : dokuYukle(ad, .035)).then(t => { d.u.value = t; }).catch(() => {});
    dokular.set(ad, d);
  }
  return d.u;
}
// Bütün dokuları bekler; ilerleme(0..1)
export async function malzemeYukle(ilerleme = () => {}) {
  for (const a in T) { doku(T[a].doku); if (T[a].renkli) doku(T[a].doku + '_renk', true); }
  const hepsi = [...dokular.values()]; let biten = 0;
  await Promise.all(hepsi.map(d => d.soz.then(() => ilerleme(++biten / hepsi.length))));
}
export const malzemeKademe = () => kaliteAdi;
export function tumDokular() { return [...dokular.values()].map(d => d.u.value).filter(t => t !== BOS); }

const TEPE_BAS = /* glsl */`
varying vec3 vKP; varying vec3 vKN;
#ifdef USE_INSTANCING
varying mat3 vKM;
#endif
`;
const TEPE = /* glsl */`#include <begin_vertex>
{ vec3 ol = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
  #ifdef USE_INSTANCING
    vec3 io = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); ol *= io;
    vKM = normalMatrix * mat3(instanceMatrix[0].xyz/io.x, instanceMatrix[1].xyz/io.y, instanceMatrix[2].xyz/io.z);
  #endif
  vKP = position*ol; vKN = normal/max(ol, vec3(1e-4)); }`;
const PARCA_BAS = /* glsl */`
varying vec3 vKP; varying vec3 vKN;
#ifdef USE_INSTANCING
varying mat3 vKM;
#else
uniform mat3 normalMatrix;
#endif
uniform sampler2D uDoku; uniform vec4 uAyar; /* 1/ölçek, kabartma, tüy, iç ışık */ uniform vec3 uKoyu, uTakas; uniform float uIkiKat; uniform vec3 uKenar;
#ifdef RENKLI
uniform sampler2D uRenkD;
#endif
vec3 kEgim; float kPuruz; float kCukur;
void kDuzlem(int e, out vec2 uv, out vec2 dx, out vec2 dy, out vec3 T, out vec3 B, vec3 p, vec3 px, vec3 py){
  float s = uTakas[e];
  if(e==0){ uv=p.zy; dx=px.zy; dy=py.zy; T=vec3(0,0,1); B=vec3(0,1,0); }
  else if(e==1){ uv=p.xz; dx=px.xz; dy=py.xz; T=vec3(1,0,0); B=vec3(0,0,1); uv.y=-uv.y; dx.y=-dx.y; dy.y=-dy.y; B=-B; }
  else { uv=p.xy; dx=px.xy; dy=py.xy; T=vec3(1,0,0); B=vec3(0,1,0); }
  if(s>.5){ uv=uv.yx; dx=dx.yx; dy=dy.yx; vec3 t=T; T=B; B=t; }
}
`;
const PARCA_DOKU = /* glsl */`#include <map_fragment>
{ vec3 an = abs(vKN); vec3 p = vKP*uAyar.x, px = dFdx(p), py = dFdy(p);
  int a = an.x>an.y ? (an.x>an.z?0:2) : (an.y>=an.z?1:2);
  vec2 uv, dx, dy; vec3 T, B; kDuzlem(a, uv, dx, dy, T, B, p, px, py);
  vec4 d = textureGrad(uDoku, uv, dx, dy); kEgim = T*(d.x*2.-1.)+B*(d.y*2.-1.);
  #ifdef RENKLI
    vec3 kr = textureGrad(uRenkD, uv, dx, dy).rgb;
  #endif
  if(uIkiKat>.5){
    int m = a==0 ? (an.y>an.z?1:2) : a==1 ? (an.x>an.z?0:2) : (an.x>an.y?0:1);
    float w = smoothstep(.72, 1., an[m]/an[a])*.5;
    if(w>.004){ kDuzlem(m, uv, dx, dy, T, B, p, px, py); vec4 q = textureGrad(uDoku, uv, dx, dy);
      kEgim = mix(kEgim, T*(q.x*2.-1.)+B*(q.y*2.-1.), w); d = mix(d, q, w);
      #ifdef RENKLI
        kr = mix(kr, textureGrad(uRenkD, uv, dx, dy).rgb, w);
      #endif
    }
    #ifndef RENKLI
      vec2 mu = (a==0?p.zy:a==1?p.xz:p.xy)*.137+.31; float mk = texture2D(uDoku, mu).z; d.z = clamp(d.z + (mk-.5)*.35, 0., 1.);
    #endif
  }
  #ifdef RENKLI
    diffuseColor.rgb *= kr;
  #else
    diffuseColor.rgb *= mix(uKoyu, vec3(1.06), d.z);
  #endif
  kPuruz = d.w; kCukur = d.z; }`;
const PARCA_NORMAL = /* glsl */`#include <normal_fragment_maps>
{ 
  #ifdef USE_INSTANCING
    vec3 e = vKM*kEgim;
  #else
    vec3 e = normalMatrix*kEgim;
  #endif
  normal = normalize(normal + (e - normal*dot(e,normal))*uAyar.y); }`;
const PARCA_SON = /* glsl */`#include <aomap_fragment>
{ float yan = pow(1.-saturate(dot(geometryNormal, geometryViewDir)), 2.5);
  vec3 isik = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  reflectedLight.indirectDiffuse += isik*yan*uAyar.z + (isik*.6 + diffuseColor.rgb*.12)*uAyar.w;
  vec3 dn = inverseTransformDirection(geometryNormal, viewMatrix);
  float kn = smoothstep(.45, 1., 1.-saturate(dot(geometryNormal, geometryViewDir)))*saturate(.35-dot(dn, vec3(.4,.0,.75)))*(1.-.95*saturate(dn.y*dn.y));
  reflectedLight.directSpecular += uKenar*kn*(diffuseColor.rgb*.8+.2);
  reflectedLight.indirectSpecular *= 1.+metalnessFactor*.9; }`;

function yama(m, u, renkli) {
  m.userData.u = u;
  m.customProgramCacheKey = () => 'so2' + (renkli ? 'r' : '');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = TEPE_BAS + sh.vertexShader.replace('#include <begin_vertex>', TEPE);
    sh.fragmentShader = (renkli ? '#define RENKLI\n' : '') + sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARCA_BAS)
      .replace('#include <map_fragment>', PARCA_DOKU)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness*(.45+1.1*kPuruz), .04, 1.);')
      .replace('#include <normal_fragment_maps>', PARCA_NORMAL)
      .replace('#include <aomap_fragment>', PARCA_SON);
  };
  return m;
}

const TAKAS = { x: [0, 0, 0], y: [1, 0, 1], z: [0, 1, 0] };

// secenek: renk, tekrar (doku sıklığı çarpanı), puruz, metal, isima (kendi ışığı), yon ('x'|'y'|'z' damar yönü),
//          kabart (kabartma çarpanı), koseRenk (köşe renkleriyle çarp), ikiYuz, saydam (0..1)
export function mat(ad, s = {}) {
  ad = ESAD[ad] || ad;
  const anahtar = ad + '|' + Object.keys(s).sort().map(k => k + '=' + (s[k]?.isColor ? s[k].getHexString() : s[k])).join(',');
  let m = onbellek.get(anahtar); if (m) return m;
  m = OZEL[ad] ? OZEL[ad](s) : genel(T[ad] || T.plastik, s);
  if (s.ikiYuz) m.side = THREE.DoubleSide;
  if (s.koseRenk) m.vertexColors = true;
  if (s.saydam != null) { m.transparent = s.saydam < 1; m.opacity = s.saydam; m.depthWrite = s.saydam > .6; }
  m.name = ad; onbellek.set(anahtar, m); return m;
}

function genel(t, s) {
  const cila = kaliteAdi === 'yuksek' ? t.cila || 0 : 0;
  const renk = new THREE.Color(s.renk ?? t.renk);
  const m = new (cila ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color: renk, roughness: s.puruz ?? t.puruz, metalness: s.metal ?? t.metal ?? 0 });
  if (cila) { m.clearcoat = cila; m.clearcoatRoughness = .12; }
  if (s.isima) { m.emissive = renk.clone(); m.emissiveIntensity = s.isima; }
  const u = {
    uDoku: doku(t.doku), uKoyu: { value: new THREE.Vector3(...t.koyu) }, uTakas: { value: new THREE.Vector3(...TAKAS[s.yon || t.yon || 'x']) },
    uAyar: { value: new THREE.Vector4((s.tekrar ?? 1) / t.olcek, t.kabart * (s.kabart ?? 1), t.tuy || 0, t.ic || 0) }, uIkiKat: ORTAK.uIkiKat, uKenar: ORTAK.uKenar,
  };
  if (t.renkli) u.uRenkD = doku(t.doku + '_renk', true);
  return yama(m, u, t.renkli);
}

const OZEL = {
  cam(s) {
    const m = new THREE.MeshStandardMaterial({ color: s.renk ?? '#dff3f5', roughness: s.puruz ?? .06, metalness: 0, transparent: true, opacity: .22, depthWrite: false });
    m.customProgramCacheKey = () => 'cam1';
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      { float f = pow(1.-abs(dot(normalize(normal), normalize(vViewPosition))), 2.5); vec3 yans = reflectedLight.directSpecular+reflectedLight.indirectSpecular;
        diffuseColor.a = clamp(diffuseColor.a + f*.6 + dot(yans, vec3(.4)), 0., .96); outgoingLight += diffuse*f*.25; }
      #include <opaque_fragment>`); };
    return m;
  },
  ayna(s) { return new THREE.MeshStandardMaterial({ color: s.renk ?? '#dfe8ea', roughness: s.puruz ?? .03, metalness: 1 }); },
  neon(s) { return isikli(s.renk ?? '#2fd6ff', s.isima ?? 3); },
  isik(s) { return isikli(s.renk ?? '#ffe2b0', s.isima ?? 2); },
  hologram(s) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uRenk: { value: new THREE.Color(s.renk ?? '#2fd6ff') }, uGuc: { value: s.isima ?? 1 }, uZaman: ORTAK.uZaman },
      vertexShader: `varying vec3 vN, vV; varying float vY; uniform float uZaman;
        #include <common>
        void main(){ vec4 p = vec4(position,1.); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix*p; n = mat3(instanceMatrix)*n;
        #endif
        vec4 w = modelMatrix*p; vY = w.y; float t = floor(uZaman*9.); float k = step(.93, fract(sin(t*12.9+floor(w.y*3.))*43758.5)); w.x += k*.06;
        vec4 v = viewMatrix*w; vV = -v.xyz; vN = normalMatrix*n; gl_Position = projectionMatrix*v; }`,
      fragmentShader: `varying vec3 vN, vV; varying float vY; uniform vec3 uRenk; uniform float uGuc, uZaman;
        void main(){ float f = pow(1.-abs(dot(normalize(vN), normalize(vV))), 1.8);
        float c = .72+.28*sin(vY*42.-uZaman*5.); float b = smoothstep(.0,.06,abs(fract(vY*.22-uZaman*.16)-.5)); 
        float a = (.16+f*.95)*c*(1.+.9*(1.-b)); gl_FragColor = vec4(uRenk*uGuc*a*1.3, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
  },
  su(s) {
    const m = new THREE.MeshStandardMaterial({ color: s.renk ?? '#3fb6c4', roughness: s.puruz ?? .08, metalness: 0, transparent: true, opacity: .72 });
    m.userData.u = { uZaman: ORTAK.uZaman };
    m.customProgramCacheKey = () => 'su2';
    m.onBeforeCompile = sh => {
      sh.uniforms.uZaman = ORTAK.uZaman;
      sh.vertexShader = 'varying vec3 vDP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvDP=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = 'varying vec3 vDP; uniform float uZaman; float kKostik;\n' + sh.fragmentShader
        .replace('#include <normal_fragment_maps>', `
        { vec2 p=vDP.xz, g=vec2(0.); float t=uZaman; vec2 d=vec2(.8,.6); float f=.9, a=.16;
          for(int i=0;i<4;i++){ float ph=dot(p,d)*f+t*(1.1+float(i)*.35); g+=d*cos(ph+sin(ph*.5))*a; d=mat2(.36,.93,-.93,.36)*d; f*=1.62; a*=.78; }
          normal = normalize(normal + (viewMatrix*vec4(-g.x,0.,-g.y,0.)).xyz*.42);
          vec2 q=mod(p*1.35,6.2832)-250., w=q; float c=1.; for(int n=0;n<4;n++){ float s=t*.45*(1.-3.5/float(n+1)); w=q+vec2(cos(s-w.x)+sin(s+w.y),sin(s-w.y)+cos(s+w.x)); c+=1./length(vec2(q.x/(sin(w.x+s)/.005),q.y/(cos(w.y+s)/.005))); }
          kKostik = pow(abs(1.17-pow(c/4.,1.4)),8.); }`)
        .replace('#include <opaque_fragment>', `
        { float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.), k=clamp(kKostik,0.,1.2)*smoothstep(70.,20.,length(vViewPosition));
          outgoingLight*=.8+.35*f; outgoingLight+=(diffuse*.5+.5)*k*(.25+.5*dot(reflectedLight.directDiffuse,vec3(.5))); diffuseColor.a=clamp(diffuseColor.a+f*.35+k*.4,0.,.97); }
        #include <opaque_fragment>`);
    };
    return m;
  },
};
// Neon: ortası beyaza çalan, kenarı renkli parlak tüp (parlama süzgeci bunu yakalar)
function isikli(renk, guc) {
  const m = new THREE.MeshBasicMaterial({ color: renk });
  m.userData.guc = { value: guc };
  m.customProgramCacheKey = () => 'neon1';
  m.onBeforeCompile = sh => {
    sh.uniforms.uGuc = m.userData.guc;
    sh.vertexShader = 'varying vec3 vNN, vNV;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 nn = normal;
      #ifdef USE_INSTANCING
        nn = mat3(instanceMatrix)*nn;
      #endif
      vNN = normalMatrix*nn; vNV = -mvPosition.xyz;`);
    sh.fragmentShader = 'varying vec3 vNN, vNV; uniform float uGuc;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { float f = abs(dot(normalize(vNN), normalize(vNV))); outgoingLight = mix(outgoingLight, vec3(1.), .55*f*f)*uGuc*(.55+.45*f); }
      #include <opaque_fragment>`);
  };
  return m;
}

// Kademe değişince çağrılır: zayıf cihazda tek örnek ve verniksiz.
export function malzemeKalite(k, yonluSuzme = 4) {
  kaliteAdi = k; yokus = Math.min(yonluSuzme, k === 'yuksek' ? 8 : k === 'orta' ? 4 : 1); ORTAK.uIkiKat.value = k === 'dusuk' ? 0 : 1; ORTAK.uEkle.value = k === 'dusuk' ? .4 : 1;
  for (const d of dokular.values()) if (d.u.value !== BOS) { d.u.value.anisotropy = yokus; d.u.value.needsUpdate = true; }
  for (const m of onbellek.values()) if (m.isMeshPhysicalMaterial) { m.userData.cila ??= m.clearcoat; const c = k === 'yuksek' ? m.userData.cila : 0; if (c !== m.clearcoat) { m.clearcoat = c; m.needsUpdate = true; } }
}
