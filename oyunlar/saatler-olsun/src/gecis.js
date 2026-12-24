// Son işlem zinciri: kapanma, parlama, alan derinliği, zaman dalgası, renk. Hepsi tek üçgenle çizilir.
import * as THREE from 'three';
import { ORTAK } from './malzeme.js';

// Film eğrisi: ACES'in kontrastı, renk tonunu koruyan parlaklık karışımıyla
const EGRI = /* glsl */`
vec3 egriAces(vec3 c){
  const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  c=a*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(b*c,0.,1.); }
vec3 egri(vec3 c){ c*=.8; float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-4); vec3 a=egriAces(c); float k=egriAces(vec3(l)).g; vec3 t=c/l*k; float m=max(t.r,max(t.g,t.b)); t=m>1.?mix(t/m,vec3(1.),clamp((m-1.)*.35,0.,1.)):t; return mix(a,t,.4); }
`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/, EGRI + 'vec3 CustomToneMapping( vec3 color ) { return egri(color*toneMappingExposure); }');

const TEPE = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const ucgen = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); return g; };
const govde = (parca, u, ek = {}) => new THREE.ShaderMaterial({ vertexShader: TEPE, fragmentShader: 'varying vec2 v;\n' + parca, uniforms: Object.fromEntries(Object.entries(u).map(([a, d]) => [a, { value: d }])), depthTest: false, depthWrite: false, toneMapped: false, ...ek });
const DERIN = /* glsl */`uniform highp sampler2D tD; uniform vec2 uYakinUzak; uniform vec4 uIz; /* tan x, tan y, 1/en, 1/boy */
float dz(vec2 u){ float d=texture2D(tD,u).r; return uYakinUzak.x*uYakinUzak.y/(uYakinUzak.y-d*(uYakinUzak.y-uYakinUzak.x)); }
vec3 yer(vec2 u){ u=(floor(u/uIz.zw)+.5)*uIz.zw; float z=dz(u); return vec3((u*2.-1.)*uIz.xy*z,-z); }`;

export class SonIslem {
  constructor(r) {
    this.r = r; this.sahne = new THREE.Scene(); this.kam = new THREE.Camera(); this.dort = new THREE.Mesh(ucgen()); this.dort.frustumCulled = false; this.sahne.add(this.dort);
    this.yakala = null; this.b = [];
    const v2 = () => new THREE.Vector2();
    this.mParlak = govde(`uniform sampler2D t; uniform vec2 px; uniform float uEsik;
      vec3 al(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); float l=max(c.r,max(c.g,c.b)); float k=max(l-uEsik,0.); k=k/(k+1.2); return c*(k/(1.+l*.25)); }
      void main(){ vec3 c=al(vec2(-1.,-1.))+al(vec2(1.,-1.))+al(vec2(-1.,1.))+al(vec2(1.,1.)); gl_FragColor=vec4(c*.25,1.); }`, { t: null, px: v2(), uEsik: 1.15 });
    this.mAsagi = govde(`uniform sampler2D t; uniform vec2 px; vec3 a(float x,float y){ return texture2D(t,v+vec2(x,y)*px).rgb; }
      void main(){ vec3 c=a(0.,0.)*.125+(a(-2.,-2.)+a(2.,-2.)+a(-2.,2.)+a(2.,2.))*.03125+(a(-2.,0.)+a(2.,0.)+a(0.,-2.)+a(0.,2.))*.0625+(a(-1.,-1.)+a(1.,-1.)+a(-1.,1.)+a(1.,1.))*.125; gl_FragColor=vec4(c,1.); }`, { t: null, px: v2() });
    this.mYukari = govde(`uniform sampler2D t, t2; uniform vec2 px; uniform float k; vec3 a(float x,float y){ return texture2D(t,v+vec2(x,y)*px).rgb; }
      void main(){ vec3 c=(a(-1.,-1.)+a(1.,-1.)+a(-1.,1.)+a(1.,1.)+(a(-1.,0.)+a(1.,0.)+a(0.,-1.)+a(0.,1.))*2.+a(0.,0.)*4.)/16.; gl_FragColor=vec4(texture2D(t2,v).rgb+c*k,1.); }`, { t: null, t2: null, px: v2(), k: .85 });
    this.mKapan = govde(`${DERIN} uniform vec2 px; 
      void main(){ vec3 p=yer(v+px*.1); float z=-p.z; if(z>90.){ gl_FragColor=vec4(1.,z,0.,1.); return; }
        vec3 a=yer(v+vec2(px.x*1.1,0.))-p, b=p-yer(v-vec2(px.x*.9,0.)), c=yer(v+vec2(0.,px.y*1.1))-p, d=p-yer(v-vec2(0.,px.y*.9));
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(d.z)?c:d));
        float r0=1.15, R=r0/(z*uIz.y*2.); R=min(R,.16); float ac=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0.;
        for(int i=0;i<10;i++){ float f=(float(i)+.5)/10., t=ac+float(i)*2.39996; vec2 s=vec2(cos(t)*uIz.y/uIz.x,sin(t))*R*sqrt(f)*f; s*=1.15; vec3 q=yer(v+s)-p; float l2=dot(q,q), k=max(dot(q,n)-.012*z*.12-.01,0.); o+=k/(l2+.03)*smoothstep(r0*r0*1.6,0.,l2)*r0; }
        gl_FragColor=vec4(clamp(1.-o*.2,0.,1.),z,0.,1.); }`, { tD: null, uYakinUzak: v2(), uIz: new THREE.Vector4(), px: v2() });
    this.mKapanBul = govde(`uniform sampler2D t; uniform vec2 yon; void main(){ vec2 m=texture2D(t,v).xy; float s=m.x*.2, w=.2; for(int i=-3;i<=3;i++){ if(i==0) continue; vec2 q=texture2D(t,v+yon*float(i)).xy; float k=exp(-abs(q.y-m.y)/(m.y*.03+.05))*.16; s+=q.x*k; w+=k; } gl_FragColor=vec4(s/w,m.y,0.,1.); }`, { t: null, yon: v2() });
    this.mBulan = govde(`${DERIN} uniform sampler2D t; uniform vec2 px; uniform float uOdak, uCap;
      float cb(vec2 u){ float z=dz(u); return clamp((z-uOdak)/max(z,.5)*.55, -1., 1.); }
      void main(){ float c0=abs(cb(v)); vec3 s=texture2D(t,v).rgb; float w=1., en=c0; float ac=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*1.2;
        for(int i=1;i<20;i++){ float r=sqrt(float(i)/19.), a=float(i)*2.39996+ac; vec2 u=v+vec2(cos(a),sin(a))*r*uCap*px; float c=cb(u); vec3 q=min(texture2D(t,u).rgb,vec3(12.)); float k=smoothstep(r-.25,r+.1,abs(c)>c0&&c>0.?min(abs(c),c0*1.3):abs(c)); s+=q*k; w+=k; if(c<0.) en=max(en,-c*k); }
        gl_FragColor=vec4(s/w,smoothstep(.16,.5,en)); }`, { t: null, tD: null, uYakinUzak: v2(), uIz: new THREE.Vector4(), px: v2(), uOdak: 10, uCap: 9 });
    this.mSon = govde(`uniform sampler2D t, tP, tK, tB, tE; uniform float uParla, uPoz, uDoygun, uKontrast, uGecis, uZaman, uGuc, uEn; uniform vec3 uGolge, uIsik, uEraRenk, uParlaRenk; uniform vec2 px;
      ${EGRI}
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 sahne(vec2 u){ vec3 c=texture2D(t,u).rgb;
        #ifdef YUKSEK
          c*=mix(1.,texture2D(tK,u).x,.85); vec4 b=texture2D(tB,u); c=mix(c,b.rgb,b.a);
        #else
          float e=smoothstep(.27,.62,abs(u.y-.46)); if(e>.01){ vec2 d=px*e*2.2; vec3 k=c; k+=texture2D(t,u+d*vec2(.9,.4)).rgb+texture2D(t,u+d*vec2(-.4,.9)).rgb+texture2D(t,u+d*vec2(-.9,-.4)).rgb+texture2D(t,u+d*vec2(.4,-.9)).rgb; c=k*.2; }
        #endif
        return c; }
      void main(){ vec2 u=v, o=v-.5; o.x*=uEn; float r=length(o), ac=1.-uGecis, halka=0., ic=1.; vec2 yon=r>1e-4?(v-.5)/r:vec2(0.);
        if(uGecis<1.){ float R=pow(uGecis,.8)*1.35, g=r-R+.03*sin(atan(o.y,o.x)*9.+uZaman*20.)*ac; halka=exp(-g*g*90.)*smoothstep(0.,.08,uGecis)*ac; ic=1.-smoothstep(-.015,.015,g); u+=yon*halka*.09*sin(g*60.); }
        float kr=.0016*r*r+halka*.02+uGuc*.003; vec3 c;
        #ifdef YUKSEK
          c=vec3(sahne(u+yon*kr).r,sahne(u).g,sahne(u-yon*kr).b);
        #else
          c=sahne(u); if(halka>.02) c.rb=vec2(texture2D(t,u+yon*kr).r,texture2D(t,u-yon*kr).b);
        #endif
        if(uGecis<1.) c=mix(texture2D(tE,(u-.5)*(1.-uGecis*.12)+.5).rgb,c,ic);
        c+=texture2D(tP,u).rgb*uParla; c+=(uEraRenk*1.6+.5)*halka*1.7+uParlaRenk*uGuc;
        c*=uPoz*mix(1.,smoothstep(1.25,.3,r),.42);
        c=egri(c); c=pow(c,vec3(1./2.2));
        c=c*uIsik+uGolge*(1.-c)*(1.-c); c=mix(vec3(.5),c,uKontrast); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,uDoygun);
        c+=(h(gl_FragCoord.xy+fract(uZaman)*917.)-.5)*(.022*(1.-l*.6)+.004);
        gl_FragColor=vec4(clamp(c,0.,1.),1.); }`,
      { t: null, tP: null, tK: null, tB: null, tE: null, uParla: .5, uPoz: 1, uDoygun: 1, uKontrast: 1, uGecis: 1, uZaman: 0, uGuc: 0, uEn: 1.7, uGolge: new THREE.Vector3(), uIsik: new THREE.Vector3(1, 1, 1), uEraRenk: new THREE.Color(), uParlaRenk: new THREE.Color(), px: v2() });
    this.mKopya = govde('uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,v); }', { t: null });
    this.mFlas = govde('uniform vec3 c; uniform float a; void main(){ gl_FragColor=vec4(c,a); }', { c: new THREE.Color(), a: 0 }, { transparent: true });
  }
  kademe(k, ornek) { this.k = k; this.ornek = ornek; this.mSon.defines = k === 'yuksek' ? { YUKSEK: 1 } : {}; this.mSon.needsUpdate = true; this.sifirla(); }
  sifirla(unut) { for (const a of ['ana', 'kapan', 'kapan2', 'bulan', 'eski']) { if (!unut) { this[a]?.depthTexture?.dispose(); this[a]?.dispose(); } this[a] = null; } if (!unut) { this.b.forEach(x => x.dispose()); this.c?.forEach(x => x.dispose()); } this.b = []; this.c = []; this.anahtar = ''; }
  hedef() { return this.k === 'dusuk' ? null : this.ana; }
  _rt(w, h, ek = {}) { return new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, depthBuffer: false, ...ek }); }
  boyut(w, h, olcek) {
    if (this.k === 'dusuk') return; w = Math.round(w * olcek); h = Math.round(h * olcek); const a = w + 'x' + h + this.k; if (a === this.anahtar) return; this.sifirla(); this.anahtar = a;
    const y = this.k === 'yuksek'; this.ana = this._rt(w, h, { depthBuffer: true, samples: this.ornek });
    if (y) { this.ana.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.kapan = this._rt(w / 2, h / 2); this.kapan2 = this._rt(w / 2, h / 2); this.bulan = this._rt(w / 2, h / 2); }
    this.eski = this._rt(w / 2, h / 2); let d = y ? 2 : 4; for (let i = 0; i < (y ? 6 : 4); i++, d *= 2) this.b.push(this._rt(w / d, h / d));
    this.w = w; this.h = h; this.ilk = true;
  }
  renk(e, eraRenk) { const u = this.mSon.uniforms; u.uParla.value = e.parla; u.uPoz.value = e.poz; u.uDoygun.value = e.doygun; u.uKontrast.value = e.kontrast; u.uGolge.value.set(...e.golgeTon); u.uIsik.value.set(...e.isikTon); u.uEraRenk.value.set(eraRenk); this.mFlas.uniforms.c.value.set(eraRenk); }
  _gec(m, hedef) { this.dort.material = m; this.r.setRenderTarget(hedef); this.r.render(this.sahne, this.kam); }
  eskiyiSakla() { if (!this.ana || this.ilk) return; this.mKopya.uniforms.t.value = this.ana.texture; const o = this.r.shadowMap.autoUpdate; this._gec(this.mKopya, this.eski); this.r.setRenderTarget(null); this.r.shadowMap.autoUpdate = o; }
  ciz(sahne, kam, d) {
    const r = this.r;
    if (this.k === 'dusuk') {
      r.setRenderTarget(null); r.render(sahne, kam);
      const f = Math.max(d.gecis < 1 ? (1 - d.gecis) ** 2 * .9 : 0, Math.min(.8, d.parla * .6)); if (f > .01) { this.mFlas.uniforms.a.value = f; r.autoClear = false; this._gec(this.mFlas, null); r.autoClear = true; } return;
    }
    r.setRenderTarget(this.ana); r.render(sahne, kam); this.ilk = false; r.shadowMap.autoUpdate = false;
    const y = this.k === 'yuksek', S = this.mSon.uniforms;
    if (y) {
      const tan = Math.tan(kam.fov * Math.PI / 360) / kam.zoom;
      for (const m of [this.mKapan, this.mBulan]) { m.uniforms.tD.value = this.ana.depthTexture; m.uniforms.uYakinUzak.value.set(kam.near, kam.far); m.uniforms.uIz.value.set(tan * kam.aspect, tan, 1 / this.w, 1 / this.h); }
      this.mKapan.uniforms.px.value.set(1 / this.w, 1 / this.h); this._gec(this.mKapan, this.kapan);
      const K = this.mKapanBul.uniforms; K.t.value = this.kapan.texture; K.yon.value.set(2 / this.w, 0); this._gec(this.mKapanBul, this.kapan2); K.t.value = this.kapan2.texture; K.yon.value.set(0, 2 / this.h); this._gec(this.mKapanBul, this.kapan);
      const B = this.mBulan.uniforms; B.t.value = this.ana.texture; B.uOdak.value = d.odak; B.px.value.set(1 / this.w, 1 / this.h); B.uCap.value = this.h * .0075; this._gec(this.mBulan, this.bulan);
      S.tK.value = this.kapan.texture; S.tB.value = this.bulan.texture;
    }
    const P = this.mParlak.uniforms; P.t.value = this.ana.texture; P.px.value.set((y ? .5 : 1) / this.w, (y ? .5 : 1) / this.h); this._gec(this.mParlak, this.b[0]);
    const A = this.mAsagi.uniforms, Y = this.mYukari.uniforms; for (let i = 1; i < this.b.length; i++) { A.t.value = this.b[i - 1].texture; A.px.value.set(1 / this.b[i - 1].width, 1 / this.b[i - 1].height); this._gec(this.mAsagi, this.b[i]); }
    if (!this.c?.length || this.c[0].width !== this.b[0].width || this.c[0].height !== this.b[0].height) { this.c?.forEach(x => x.dispose()); this.c = this.b.slice(0, -1).map(x => this._rt(x.width, x.height)); }
    let ust = this.b[this.b.length - 1]; for (let i = this.b.length - 2; i >= 0; i--) { Y.t.value = ust.texture; Y.t2.value = this.b[i].texture; Y.px.value.set(1 / ust.width, 1 / ust.height); this._gec(this.mYukari, this.c[i]); ust = this.c[i]; }
    S.t.value = this.ana.texture; S.tP.value = ust.texture; S.tE.value = this.eski.texture; S.uGecis.value = d.gecis; S.uZaman.value = d.zaman % 60; S.uGuc.value = d.parla; S.uParlaRenk.value.copy(d.parlaRenk); S.uEn.value = this.w / this.h; S.px.value.set(1 / this.w, 1 / this.h);
    this._gec(this.mSon, null); r.shadowMap.autoUpdate = true;
  }
}

// Havada uçuşan toz: kameranın baktığı yerin çevresinde sarılan noktalar
export function tozMalzemesi() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uZaman: { value: 0 }, uMerkez: { value: new THREE.Vector3() }, uBoy: { value: 720 }, uRenk: { value: new THREE.Color() }, uGuc: { value: 1 }, uEkle: ORTAK.uEkle },
    vertexShader: `attribute float r; uniform float uZaman, uBoy; uniform vec3 uMerkez; varying float vA; void main(){ vec3 k=vec3(44.,20.,44.);
      vec3 p=position*k+vec3(sin(uZaman*.21+r*40.)*1.6+uZaman*.25, sin(uZaman*.17+r*90.)*1.2-uZaman*(.05+.1*r), cos(uZaman*.19+r*70.)*1.6);
      vec3 m=uMerkez+vec3(0.,6.,-8.)-k*.5; p=m+mod(p-m,k); vec4 q=viewMatrix*vec4(p,1.); float z=-q.z; gl_Position=projectionMatrix*q; gl_PointSize=min(uBoy*(.035+.06*r*r)/max(z,.1),uBoy*.014);
      vA=smoothstep(1.5,5.,z)*smoothstep(40.,18.,z)*(.35+.65*pow(.5+.5*sin(uZaman*(.6+r)+r*60.),3.)); }`,
    fragmentShader: `uniform vec3 uRenk; uniform float uGuc, uEkle; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d); gl_FragColor=vec4(uRenk*uGuc*uEkle*a*a*vA*.8,1.); }`,
  });
}
