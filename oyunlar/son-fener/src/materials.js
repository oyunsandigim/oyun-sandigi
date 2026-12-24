// Scan-based PBR material library + lightmapped lighting with four independent light groups.
import * as THREE from 'three';

// ---- shared uniforms -------------------------------------------------------
export const G = {
  uTime: { value: 0 },
  uFlash: { value: 0 },                       // lightning 0..1
  uFog: { value: new THREE.Vector4(0.010, 0.013, 0.018, 0.012) }, // rgb + density (exterior)
  uFlashDir: { value: new THREE.Vector3(-0.38, 0.62, -0.78).normalize() },
  uHatch: { value: 0 },                       // cellar hatch open: the floor under it is cut away
};
const NL = 6; // virtual (baked) lights per zone, used for relief + specular

export class Zone {
  constructor(name) {
    this.name = name;
    this.u = {
      uLM: { value: null },
      uRange: { value: new THREE.Vector4(1, 1, 1, 1) },
      uGrp: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) },   // colour*intensity of each baked group
      uVP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, 0, 0, 0)) }, // pos, w=power (0 = off)
      uVG: { value: new Array(NL).fill(0) },                               // group index of each virtual light
      uSkyDir: { value: G.uFlashDir.value },
      uEnvI: { value: 1 },
      uWet: { value: 0 },
      uExt: { value: 0 },
      uSky: { value: 0 },
      uFc: { value: 0 },
    };
    this.env = null; this.mats = [];
  }
  setEnv(tex) { this.env = tex; for (const m of this.mats) { m.envMap = tex; m.needsUpdate = true; } }
}

const VERT_PARS = /* glsl */`
#ifndef USE_UV1
attribute vec2 uv1;
#endif
varying vec2 vUvM; varying vec2 vUvL; varying vec3 vWP; varying vec3 vWN;
uniform float uInvSize;
`;
const FRAG_PARS = /* glsl */`
varying vec2 vUvM; varying vec2 vUvL; varying vec3 vWP; varying vec3 vWN;
uniform sampler2D uScan, uMask, uLM; uniform vec4 uRange; uniform vec3 uGrp[4]; uniform vec4 uVP[${NL}]; uniform int uVG[${NL}];
uniform vec3 uCol, uAcc, uSkyDir; uniform float uRough, uBump, uEnvI, uWet, uExt, uFlash, uTime; uniform vec4 uFog; uniform float uSky, uFc, uHatch;
vec4 gScan; vec3 gLMi; vec4 gLM; float gWet;
vec3 perturb(vec3 N, vec3 p, vec2 uv, vec2 t){
  vec3 q0=dFdx(p), q1=dFdy(p); vec2 s0=dFdx(uv), s1=dFdy(uv);
  vec3 q1p=cross(q1,N), q0p=cross(N,q0); vec3 T=q1p*s0.x+q0p*s1.x, B=q1p*s0.y+q0p*s1.y;
  float d=max(dot(T,T),dot(B,B)); float k = d==0.0 ? 0.0 : inversesqrt(d);
  return normalize(N + (T*t.x + B*t.y)*k);
}
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y); }
`;

// openings that the wall and floor surfaces run straight across
const CUT = {
  'ext.plaster_ext': 'if(vWP.x<-2.2&&vWP.x>-3.6&&abs(vWP.z)<.56&&vWP.y<2.12) discard;',
  'house.concrete': 'if(uHatch>.5&&abs(vWP.y)<.04&&abs(vWP.x+12.2)<.43&&abs(vWP.z-.72)<.42) discard;',
};
function patch(m, zone, o) {
  // o: {scan, mask, col, acc, rough, bump, size, lm:boolean, img:boolean}
  const u = {
    uScan: { value: o.scan || null }, uMask: { value: o.mask || null }, uCol: { value: o.col }, uAcc: { value: o.acc },
    uRough: { value: o.rough }, uBump: { value: o.bump }, uInvSize: { value: 1 / (o.size || 1) }, uFlash: G.uFlash, uTime: G.uTime, uFog: G.uFog, uHatch: G.uHatch, ...zone.u,
  };
  m.userData.u = u;
  const D = `${zone.name === 'k' ? '#define KEM\n' : ''}${o.scan ? '#define SCAN\n' : ''}${o.lm ? '#define LMAP\n' : ''}`, cut = CUT[zone.name + '.' + o.name] || '';
  m.customProgramCacheKey = () => D + (m.map ? 'map' : '') + (o.key || '') + cut;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = D + VERT_PARS + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vUvM = uv*uInvSize; vUvL = vec2(uv1.x,1.-uv1.y); vWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal);`)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        #ifdef USE_SKINNING
        vWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal);
        #endif`);
    let f = D + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS);
    if (cut) f = f.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${cut}`);
    f = f.replace('#include <map_fragment>', `#include <map_fragment>
      gWet = 0.;
      #ifdef SCAN
        gScan = texture2D(uScan, vUvM);
        float msk = texture2D(uMask, vUvM).r;
        // large-scale break-up so tiling never shows
        float big = vnoise(vWP.xz*1.3+vWP.y*1.7)*.6 + vnoise(vWP.xy*4.1+vWP.z*3.3)*.4;
        vec3 alb = mix(uCol,uAcc,clamp(msk*(.55+.9*big),0.,1.)) * (gScan.b*2.) * mix(.84,1.12,big);
        diffuseColor.rgb = alb;
      #else
        gScan = vec4(.5,.5,.5,1.);
      #endif
      if(uExt>0.5){ gWet = uWet*smoothstep(-.3,.5,vWN.y+.25*vnoise(vWP.xz*3.)); diffuseColor.rgb*=mix(1.,.5,gWet); }
    `);
    f = f.replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
      #ifdef SCAN
        roughnessFactor = clamp(gScan.a*uRough,.06,1.);
      #elif defined(USE_ROUGHNESSMAP)
        roughnessFactor *= texture2D(roughnessMap, vRoughnessMapUv).g;
      #endif
      roughnessFactor = mix(roughnessFactor, .12, gWet*.8);`);
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 Ngeo = normal;
      #ifdef SCAN
        { vec2 nt=(gScan.rg*2.-1.); nt/=max(sqrt(max(1.-dot(nt,nt),.02)),.15); normal = perturb(normal, -vViewPosition, vUvM, nt*uBump*mix(1.,.55,gWet)); }
      #endif`);
    // indirect: lightmap groups with per-group relief, env only specular
    f = f.replace('#include <lights_fragment_maps>', `
      vec3 wN = inverseTransformDirection(normal, viewMatrix), wG = inverseTransformDirection(Ngeo, viewMatrix), wV = inverseTransformDirection(geometryViewDir, viewMatrix);
      vec3 vlSpec = vec3(0.); float envOcc = 1.;
      #ifdef LMAP
        gLM = texture2D(uLM, vUvL); gLM = pow(gLM, vec4(2.4))*uRange;
        vec4 rel = vec4(1.);
        { float a=dot(wG,uSkyDir), b=dot(wN,uSkyDir); rel.x = clamp((b+.6)/(max(a,0.)+.6), .45, 1.5); }
        float al = max(material.roughness*material.roughness, .01), a2=al*al;
        vec4 wsum = vec4(1e-4), rs = vec4(0.);
        for(int i=0;i<${NL};i++){
          if(uVP[i].w<=0.) continue;
          vec3 L = uVP[i].xyz - vWP; float d2=dot(L,L); L*=inversesqrt(d2);
          float ng=dot(wG,L), nb=dot(wN,L), w=uVP[i].w/(d2+.05); int g=uVG[i];
          float r = clamp((nb+.3)/(max(ng,0.)+.3), .3, 1.7);
          vec4 sel = vec4(g==0,g==1,g==2,g==3);
          wsum += sel*w; rs += sel*w*r;
          // specular of the baked lamp, occluded by comparing the lightmap to the unshadowed value
          float expect = w*max(ng,.02)*${(1 / (4 * Math.PI * Math.PI) ).toFixed(5)}; float occ = smoothstep(.25,.85, dot(gLM,sel)/max(expect,1e-4));
          if(nb>0. && occ>0.){
            vec3 Hh=normalize(L+wV); float nh=saturate(dot(wN,Hh)), nv=max(dot(wN,wV),.02), lh=saturate(dot(L,Hh));
            float al2 = clamp(al + .02/sqrt(d2), 0., 1.); float aa=al2*al2;
            float D = aa/(3.14159*pow(nh*nh*(aa-1.)+1.,2.)) ; float k=al*.5; float V=.25/((nv*(1.-k)+k)*(nb*(1.-k)+k));
            vec3 F = material.specularColor + (1.-material.specularColor)*pow(1.-lh,5.);
            vlSpec += (g==0?uGrp[0]:g==1?uGrp[1]:g==2?uGrp[2]:uGrp[3]) * min(D*V,40.) * F * nb * w * occ * ${(1 / (4 * Math.PI)).toFixed(5)};
          }
        }
        for(int k=1;k<4;k++){ if(wsum[k]>1e-3) rel[k]=rs[k]/wsum[k]; }
        gLMi = uGrp[0]*gLM.x*rel.x + uGrp[1]*gLM.y*rel.y + uGrp[2]*gLM.z*rel.z + uGrp[3]*gLM.w*rel.w;
        irradiance += gLMi*PI + vec3(.010,.0135,.019)*(.65+.35*wN.y);
        envOcc = clamp(dot(gLM*vec4(uGrp[0].g,uGrp[1].g,uGrp[2].g,uGrp[3].g),vec4(1.))/max(.35*dot(vec4(uGrp[0].g*.08,uGrp[1].g*.2,uGrp[2].g*.3,uGrp[3].g*.1),vec4(1.)),1e-4),.06,1.);
      #endif
      #ifdef KEM
      { // free-standing bodies: every baked lamp of the room they are in, unshadowed, plus the sky while lightning is in it
        float al = max(material.roughness*material.roughness, .02); vec3 K=vec3(0.);
        for(int i=0;i<${NL};i++){ if(uVP[i].w<=0.) continue; vec3 L=uVP[i].xyz-vWP; float d2=dot(L,L); L*=inversesqrt(d2); float nb=dot(wN,L), w=uVP[i].w/(d2+.15); int g=uVG[i]; vec3 c=(g==0?uGrp[0]:g==1?uGrp[1]:g==2?uGrp[2]:uGrp[3])*w; irradiance += c*max((nb+.18)/1.18,0.)*.0796;
          if(nb>0.){ vec3 Hh=normalize(L+wV); float nh=saturate(dot(wN,Hh)), aa=al*al; float D_=aa/(3.14159*pow(nh*nh*(aa-1.)+1.,2.)); vlSpec += c*min(D_,30.)*.25*(material.specularColor+(1.-material.specularColor)*pow(1.-saturate(dot(L,Hh)),5.))*nb*.0796; } }
        { float dv=length(vViewPosition), kd=clamp(dv*dv/8.,.2,2.8);
        #ifdef SCAN
        kd=min(kd,1.35);
        #endif
        reflectedLight.directDiffuse *= kd; reflectedLight.directSpecular *= kd*.42; }
        { float fr=pow(1.-saturate(dot(wN,wV)),3.); reflectedLight.directDiffuse += (reflectedLight.directDiffuse+reflectedLight.directSpecular*.4)*fr*1.5; }
        if(uFc>0.){ vec3 L=cameraPosition+vec3(0.,-.42,0.)-vWP; float d2=dot(L,L); L*=inversesqrt(d2); vec3 c=vec3(1.,.93,.8)*uFc/(d2+.25); irradiance += c*(max(dot(wN,L),0.)*2.2+.08); vec3 Hh=normalize(L+wV); vlSpec += c*pow(saturate(dot(wN,Hh)),70.)*.22; }
        irradiance += uGrp[0]*uSky*(.35+1.3*max(dot(wN,uSkyDir),0.))*PI*.5 + vec3(.006,.008,.011);
        vlSpec += uGrp[0]*uSky*pow(saturate(dot(wN,normalize(uSkyDir+wV))),60.)*.8;
      }
      #endif
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * envOcc * uEnvI;
        #ifndef LMAP
          irradiance += getIBLIrradiance( geometryNormal ) * uEnvI;
        #endif
      #endif`);
    f = f.replace('#include <aomap_fragment>', `reflectedLight.directSpecular += vlSpec;
      { float ao2 = mix(1., smoothstep(.0,.45,gScan.b), .35); reflectedLight.indirectSpecular*=ao2; }`);
    f = f.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      if(uExt>0.5){ float ds=length(vViewPosition); float fg=1.-exp(-ds*uFog.w); gl_FragColor.rgb=mix(gl_FragColor.rgb, uFog.rgb*(1.+uFlash*14.), fg); }`);
    if (o.key === 'lens') f = f.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { // light bent through the prisms: each ring flares when the eye sits near its exit direction
        vec3 lp=vec3(0.,14.75,0.), tf=normalize(vWP-lp), vo=normalize(cameraPosition-vWP), gn=normalize(vWN)*sign(dot(vWN,vo)+1e-4);
        float rg=.55+.45*sin(vWP.y*92.), b=pow(max(dot(vo,normalize(tf+gn*.35)),0.),5.), e=pow(1.-abs(dot(gn,vo)),3.);
        gl_FragColor.rgb += uGrp[1]*(b*.55*rg + e*.22 + .035); gl_FragColor.a = clamp(gl_FragColor.a + dot(uGrp[1],vec3(.2))*(b*rg+e*.4),0.,.92); }`);
    sh.fragmentShader = f;
  };
  return m;
}

export class MatLib {
  constructor(renderer, base, q) {
    this.r = renderer; this.base = base; this.q = q; this.tex = {}; this.cache = new Map(); this.imgs = {};
    this.S = q.texSize; this.loader = new THREE.TextureLoader(); this.busy = 0; this.wait = [];
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.cam = new THREE.Camera();
    this.gen = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, k: { value: 1 }, mode: { value: 0 } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float k; uniform int mode;
        float H(vec2 p){ p=fract(p); return texture2D(t, vec2((1024.5+p.x*1023.)/2560., p.y)).r; }
        void main(){ vec2 px=vec2(1./1024.);
          if(mode==0){ float gx=(H(v+vec2(px.x,0.))-H(v-vec2(px.x,0.)))*.5*k, gy=(H(v+vec2(0.,px.y))-H(v-vec2(0.,px.y)))*.5*k;
            vec3 n=normalize(vec3(-gx,-gy,1.));
            float lum=texture2D(t, vec2((.5+v.x*1023.)/2560., v.y)).r;
            float ro=texture2D(t, vec2((2048.5+v.x*511.)/2560., .001+v.y*.498)).r;
            gl_FragColor=vec4(n.xy*.5+.5, lum, ro);
          } else { float m=texture2D(t, vec2((2048.5+v.x*511.)/2560., .501+v.y*.498)).r; gl_FragColor=vec4(m,H(v),0.,1.); } }`,
    });
  }
  async init() { this.json = await (await fetch(this.base + 'materials.json')).json(); }
  _rt(size, src, mode, k) {
    const rt = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: this.q.aniso });
    this.gen.uniforms.t.value = src; this.gen.uniforms.mode.value = mode; this.gen.uniforms.k.value = k; this.quad.material = this.gen;
    const old = this.r.getRenderTarget(); this.r.setRenderTarget(rt); this.r.render(this.quad, this.cam); this.r.setRenderTarget(old); return rt.texture;
  }
  // phones: only a few big pictures are held decoded at once, and none above 1024 stays on the card
  async gate(f) { if (this.q.name !== 'low' && !this.q.phone) return f(); while (this.busy >= 4) await new Promise(r => this.wait.push(r)); this.busy++; try { return await f(); } finally { this.busy--; this.wait.shift()?.(); } }
  shrink(t) { const i = t.image, k = 1024 / Math.max(i.width, i.height); if (this.q.name !== 'low' || k >= 1) return; const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); t.image = c; }
  async scan(name) {
    if (this.tex[name]) return this.tex[name];
    return this.tex[name] = this.gate(async () => {
      const t = await this.loader.loadAsync(`${this.base}tex/${name}.webp`);
      t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace;
      const hr = this.json.hr[name] || [-.001, .001], sz = this.json.size[name] || 1;
      const k = (hr[1] - hr[0]) / (sz / 1024);
      const out = { a: this._rt(this.S, t, 0, k), m: this._rt(this.S / 2, t, 1, 1) }; t.dispose(); t.image = null; return out;
    });
  }
  async image(f, srgb = true) {
    const key = f + srgb; if (this.imgs[key]) return this.imgs[key];
    return this.imgs[key] = this.gate(async () => { const t = await this.loader.loadAsync(this.base + 'img/' + f); this.shrink(t); t.flipY = false; t.needsUpdate = true; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = this.q.aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  }
  async get(name, zone, lm = true) {
    name = name.replace(/\.\d{3}$/, ''); const key = name + '|' + zone.name + '|' + lm;
    if (this.cache.has(key)) return this.cache.get(key);
    const p = this._make(name, zone, lm); this.cache.set(key, p); return p;
  }
  async _make(name, zone, lm) {
    const J = this.json, C = (h) => new THREE.Color(h); let m;
    if (name.startsWith('scan:')) {
      const d = J.img[name] || {}; m = new THREE.MeshStandardMaterial({ map: await this.image(d.c), roughness: 1, metalness: d.metal ? 1 : 0 });
      if (d.n) { m.normalMap = await this.image(d.n, false); m.normalScale.y = -1; }
      if (d.orm) { m.roughnessMap = m.metalnessMap = await this.image(d.orm, false); m.metalness = 1; }
      if (d.alpha) m.alphaTest = .5;
      patch(m, zone, { lm, col: C('#fff'), acc: C('#fff'), rough: 1, bump: 1 });
    } else if (name.startsWith('img:')) {
      const f = name.slice(4), d = J.img[f] || {}; m = new THREE.MeshStandardMaterial({ map: await this.image(f), roughness: d.rough ?? .8, metalness: d.metal ?? 0 });
      if (d.alpha) { m.alphaTest = .4; m.side = THREE.DoubleSide; }
      if (d.emissive) { m.emissiveMap = m.map; m.emissive = C('#fff'); m.emissiveIntensity = d.emissive; }
      patch(m, zone, { lm, col: C('#fff'), acc: C('#fff'), rough: 1, bump: 1 });
    } else if (J.special[name]) {
      const s = J.special[name];
      if (s.kind === 'emissive') { m = new THREE.MeshBasicMaterial({ color: C(s.color).multiplyScalar(s.emit) }); m.userData.on = m.color.clone(); m.fog = false; m.name = name; return m; }
      if (s.kind === 'glass' || s.kind === 'lens') {
        m = new THREE.MeshPhysicalMaterial({ color: C(s.color), roughness: s.rough, metalness: 0, transparent: true, opacity: s.kind === 'lens' ? .32 : name === 'glass_dirty' ? .28 : .16, side: s.kind === 'lens' ? THREE.DoubleSide : THREE.FrontSide, depthWrite: false, envMapIntensity: s.kind === 'lens' ? 2.2 : 1.4, specularIntensity: 1, ior: 1.5 });
        patch(m, zone, { lm: false, col: C('#fff'), acc: C('#fff'), rough: 1, bump: 1, key: s.kind });
      } else { m = new THREE.MeshStandardMaterial({ color: C(s.color), roughness: s.rough ?? .8 }); patch(m, zone, { lm, col: C('#fff'), acc: C('#fff'), rough: 1, bump: 1 }); }
    } else {
      let d = J.mats[name]; if (!d) { console.warn('no material', name); d = J.mats.concrete; }
      const t = await this.scan(d.tex);
      m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: d.metal, side: zone.name === 'ext' || /linen|fabric|wool|blanket|curtain|coat|net|cloth|tarp/.test(name) ? THREE.DoubleSide : THREE.FrontSide });
      patch(m, zone, { scan: t.a, mask: t.m, col: C(d.color), acc: C(d.accent), rough: d.rough, bump: d.bump, size: d.size, lm, name });
    }
    m.name = name; m.envMap = zone.env; zone.mats.push(m); return m;
  }
  // pack 4 grey lightmaps into one RGBA target
  async lightmap(zone, atlas, groups, ranges, size) {
    const ts = await Promise.all(['s', 'o', 'e', 'f'].map(g => groups.includes(g) ? this.loader.loadAsync(`${this.base}lm/${atlas}_${g}.webp`) : null));
    const blk = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blk.needsUpdate = true;
    const mat = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: ts[0] || blk }, b: { value: ts[1] || blk }, c: { value: ts[2] || blk }, d: { value: ts[3] || blk } }, vertexShader: this.gen.vertexShader, fragmentShader: 'varying vec2 v; uniform sampler2D a,b,c,d; void main(){ gl_FragColor=vec4(texture2D(a,v).r,texture2D(b,v).r,texture2D(c,v).r,texture2D(d,v).r); }' });
    for (const t of ts) if (t) { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    const S = size || ts[0].image.width; const rt = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.quad.material = mat; this.r.setRenderTarget(rt); this.r.render(this.quad, this.cam); this.r.setRenderTarget(null); ts.forEach(t => { if (t) { t.dispose(); t.image = null; } });
    zone.u.uLM.value = rt.texture; zone.u.uRange.value.set(...['s', 'o', 'e', 'f'].map(g => ranges[atlas + '_' + g] || 0));
  }
}
