// Shared exterior state: uniforms + GLSL used by sky, ocean, rain, terrain and (optionally) every other material.
import * as THREE from 'three';
const v3=(x,y,z)=>({value:new THREE.Vector3(x,y,z)}), f=(v)=>({value:v});
export const EXT = {
  uTime:f(0), uCam:v3(0,2,30), uStorm:f(1), uWet:f(1), uWind:{value:new THREE.Vector2(.62,.78)}, // direction the wind blows TO
  uFogDensity:f(.0019), uFogHeight:f(38), uHorizon:v3(.0155,.0205,.0265), uZenith:v3(.0065,.0088,.0125),
  uMoonDir:{value:new THREE.Vector3(.36,.40,-.84).normalize()}, uMoonCol:v3(1.05,1.32,1.62), uAmb:v3(.105,.135,.175),
  uFlash:f(0), uFlashDir:{value:new THREE.Vector3(-.75,.42,-.5).normalize()}, uFlashCol:v3(9.5,11,14.5), uBolt:f(0), uBoltSeed:f(1),
  uBeamPos:v3(0,14.75,0), uBeamDir:v3(0,-.026,-1), uBeamDir2:v3(0,-.026,1), uDawn:f(0), uSunDir:{value:new THREE.Vector3(.70,.085,-.71).normalize()}, uBeamI:f(0), uBeamW:{value:new THREE.Vector2(.55,.036)}, uBeamCol:v3(1,.86,.62), uBeamV:f(.085), uBeamSurf:f(4.5), uBeamHaze:f(.0030), uBeamVol:f(1),
  uTorchPos:v3(0,0,0), uTorchDir:v3(0,0,-1), uTorchCol:v3(0,0,0), uTorchCos:f(.86),
  uSkyTex:f(null), uNoise:f(null),
};
export const GLSL_COMMON = /* glsl */`
#ifndef EXT_COMMON
#define EXT_COMMON
#ifndef EXT_BEAM_STEPS
#define EXT_BEAM_STEPS 14
#endif
uniform float uTime,uStorm,uWet,uFogDensity,uFogHeight,uFlash,uBeamI,uBeamHaze,uBeamVol,uBeamV,uBeamSurf,uDawn; uniform vec2 uWind,uBeamW;
uniform vec3 uCam,uHorizon,uZenith,uMoonDir,uMoonCol,uAmb,uFlashDir,uFlashCol,uBeamPos,uBeamDir,uBeamDir2,uBeamCol,uSunDir;
uniform highp sampler2D uSkyTex,uNoise;
float extHash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 extEquirect(vec3 d){ return vec2(atan(d.z,d.x)*.15915494+.5, asin(clamp(d.y,-1.,1.))*.31830989+.5); }
// smooth sky without clouds: also the colour everything fades to
vec3 extSkyBase(vec3 d){
  float up=max(d.y,0.); vec3 c=mix(uZenith,uHorizon,exp(-up*4.5));
  float m=max(dot(d,uMoonDir),0.); c+=uMoonCol*(.010*pow(m,3.)+.018*pow(m,14.));
  vec2 a=normalize(d.xz+1e-5),b=normalize(uFlashDir.xz); float g=exp(-(1.-dot(a,b))*2.2)*exp(-up*.8);
  if(uDawn>.001){ vec2 sd=normalize(uSunDir.xz); float sa=dot(a,sd)*.5+.5, s=max(dot(d,uSunDir),0.); vec3 hz=mix(vec3(.30,.27,.36),vec3(1.05,.55,.27),pow(sa,2.6)), md=mix(vec3(.20,.24,.36),vec3(.52,.42,.38),pow(sa,2.)), ze=vec3(.085,.145,.26);
    vec3 q=mix(ze,mix(md,hz,exp(-up*9.)),exp(-up*2.6)); q+=vec3(1.3,.62,.24)*(.42*pow(s,14.)+.9*pow(s,120.)); c=mix(c,q,uDawn); }
  return c+uFlashCol*uFlash*(.004+.022*g); }
vec3 extSky(vec3 d,float lod){ return textureLod(uSkyTex,extEquirect(d),lod).rgb; }
// the optic throws a fan: narrow horizontally (uBeamW.y), tall vertically (uBeamV) so a lane of sea lights up, not a dot
float extBeamE(vec3 p){ if(uBeamI<=0.) return 0.; vec3 q=p-uBeamPos; vec3 D=dot(q.xz,uBeamDir.xz)>0.?uBeamDir:uBeamDir2; float s=dot(q,D); if(s<0.) return 0.;
  float hl=max(length(D.xz),1e-3); vec3 S=vec3(-D.z,0.,D.x)/hl,U=cross(S,D); float wh=uBeamW.x+s*uBeamW.y,wv=uBeamW.x+s*uBeamV; float h=dot(q,S)/wh,v=dot(q,U)/wv,d2=h*h+v*v; float g=exp(-d2)+.004*exp(-d2/14.);
  return uBeamI*uBeamSurf*g*pow(wh,-1.1)*exp(-s*uFogDensity*.7)*smoothstep(.2,1.6,s); }
// light scattered by one beam toward the eye: short adaptive march around the closest approach (no texture loop)
float extBeam1(vec3 ro,vec3 rd,float tmax,vec3 D,float jit){
  float hl=max(length(D.xz),1e-3); vec3 S=vec3(-D.z,0.,D.x)/hl,U=cross(S,D),w0=ro-uBeamPos; tmax=min(tmax,1100.);
  float h0=dot(w0,S),v0=dot(w0,U),s0=dot(w0,D),rh=dot(rd,S),rv=dot(rd,U),rs=dot(rd,D);
  // exact entry/exit of the (elliptic) fan, so every sample lands inside the light
  float iw=1./(uBeamW.y*uBeamW.y),iv=1./(uBeamV*uBeamV),k2=6.8,sc=s0+uBeamW.x/uBeamW.y;
  float A=rh*rh*iw+rv*rv*iv-k2*rs*rs,B=h0*rh*iw+v0*rv*iv-k2*sc*rs,C=h0*h0*iw+v0*v0*iv-k2*sc*sc,q=B*B-A*C,ta=0.,tb=tmax; if(abs(A)<1e-4) A=1e-4;
  if(A>0.){ if(q<=0.) return 0.; q=sqrt(q); ta=(-B-q)/A; tb=(-B+q)/A; } else if(q>0.){ q=sqrt(q); if(rs>0.) ta=(-B-q)/A; else tb=(-B+q)/A; }
  ta=max(ta,0.); tb=min(tb,tmax); float L=tb-ta,r=0.; if(L<=0.) return 0.; float p=1.+1.1*smoothstep(20.,400.,L);
  for(int i=0;i<EXT_BEAM_STEPS;i++){ float u=(float(i)+jit)/float(EXT_BEAM_STEPS),t=ta+L*pow(u,p),s=s0+rs*t; if(s<0.) continue; float a=uBeamW.x+s*uBeamW.y,x=(h0+rh*t)/a,y=(v0+rv*t)/(uBeamW.x+s*uBeamV),d2=x*x+y*y;
    r+=exp(-d2)*pow(a,-1.1)*exp(-(s+t*.6)*(.0024+uFogDensity))*mix(.02,1.,smoothstep(3.,45.,t))*smoothstep(0.,1.2,s)*smoothstep(1050.,250.,s)*p*pow(max(u,1e-3),p-1.); }
  r*=L/float(EXT_BEAM_STEPS);
  float te=min(ta+L*.3,60.); float ph=.55+.36/pow(max(1.36+1.2*rs,.02),1.5); vec3 np=ro+rd*te; float n=texture(uNoise,np.xz*.021+vec2(np.y*.043)-uWind*uTime*.09).r*texture(uNoise,np.zy*.05-uTime*vec2(.04,.16)).g;
  return uBeamI*uBeamHaze*r*min(ph,6.)*(.45+2.2*n); }
vec3 extBeamScatter(vec3 ro,vec3 rd,float tmax){ if(uBeamI*uBeamVol<=0.) return vec3(0.); 
#ifdef EXT_VERT
  float j=.5;
#else
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+fract(uTime*7.13)*.618);
#endif
  float c=extBeam1(ro,rd,tmax,uBeamDir,j)+extBeam1(ro,rd,tmax,uBeamDir2,j); return uBeamCol*(c/(1.+c*.55)); }
float extFogT(vec3 ro,vec3 rd,float t){ // optical transmittance, height-exponential fog
  float h=max(ro.y+14.,0.)/uFogHeight, k=rd.y/uFogHeight, a=exp(-h); float i=abs(k*t)<1e-3?t:(1.-exp(-clamp(k*t,-30.,30.)))/k;
  return exp(-uFogDensity*(a*i+t*.25)); }
vec3 extFog(vec3 col,vec3 ro,vec3 p){ vec3 d=p-ro; float t=length(d); d/=max(t,1e-3); vec3 h=normalize(vec3(d.x,max(d.y,0.)*.6,d.z));
  float T=extFogT(ro,d,t); return col*T+extSkyBase(h)*(1.-T)+extBeamScatter(ro,d,t); }
// analytic shadow of tower + keeper's house for a directional light
float extShadow(vec3 p,vec3 l){
  vec2 h=l.xz; float hl=max(length(h),1e-3); vec2 u=h/hl; float s=dot(-p.xz,u); float r=length(p.xz+u*s); float y=p.y+l.y/hl*s;
  float a=s>0.?smoothstep(3.3,2.9-min(s*.02,.6),r)*smoothstep(17.5,16.,y):0.;
  vec3 il=1./(l+vec3(1e-4)); vec3 t0=(vec3(-14.8,-1.,-3.2)-p)*il,t1=(vec3(-2.6,3.9,3.2)-p)*il; vec3 mn=min(t0,t1),mx=max(t0,t1);
  float n=max(max(mn.x,mn.y),mn.z),f=min(min(mx.x,mx.y),mx.z); float bx=(f>max(n,0.))?smoothstep(0.,.35,f-max(n,0.)):0.;
  return 1.-max(a,bx); }
float extBuildingAO(vec3 p){ vec2 q=abs(p.xz-vec2(-8.7,0.))-vec2(6.1,3.2); float d=length(max(q,0.)); d=min(d,abs(length(p.xz)-3.1)); return 1.-.55*exp(-d*1.1)*smoothstep(4.,0.,p.y); }
#endif
`;
// physically based lights for three's built-in lit materials (moon, sky, lightning, beam) + fog. Use: extPatch(material)
export function extPatch(mat, o={}) {
  const prev=mat.onBeforeCompile; mat.fog=false;
  mat.onBeforeCompile=(s,r)=>{ if(prev) prev(s,r); Object.assign(s.uniforms,EXT,o.uniforms||{});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vExtW;'+(o.vertPars||''))
      .replace('#include <project_vertex>',(o.vertWorld?o.vertWorld:'vec4 extW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n extW=instanceMatrix*extW;\n#endif\n extW=modelMatrix*extW;')+'\nvExtW=extW.xyz;\n'+(o.vertWorld?'vec4 mvPosition=viewMatrix*extW; gl_Position=projectionMatrix*mvPosition;':'#include <project_vertex>'));
    if(o.vertNormal) s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',o.vertNormal);
    if(o.vertBegin) s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',o.vertBegin);
    let F=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vExtW;\nfloat extAO=1.,extSpec=1.,extTrans=0.;\n'+GLSL_COMMON+(o.fragPars||''));
    if(o.fragMap) F=F.replace('#include <map_fragment>',o.fragMap);
    if(o.fragRough) F=F.replace('#include <roughnessmap_fragment>',o.fragRough);
    if(o.fragNormal) F=F.replace('#include <normal_fragment_maps>',o.fragNormal);
    F=F.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=extSpec; material.specularF90*=extSpec;'); F=F.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    { vec3 eN=inverseTransformDirection(geometryNormal,viewMatrix), eV=normalize(cameraPosition-vExtW); IncidentLight eL; eL.visible=true;
      float bAO=extBuildingAO(vExtW)*extAO;
      vec3 irr=(uAmb*(.62+.38*eN.y)+extSkyBase(vec3(0.,1.,0.))*2.)*bAO*PI*.55+uFlashCol*uFlash*.04*bAO;
      RE_IndirectDiffuse(irr,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
      vec3 eR=reflect(-eV,eN); eR.y=abs(eR.y)+.02; float lod=material.roughness*6.;
      vec3 eSp=extSky(normalize(eR),lod)*bAO; RE_IndirectSpecular(eSp,vec3(0.),vec3(0.),geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
      eL.color=uMoonCol*extShadow(vExtW+eN*.05,uMoonDir)*mix(.5,1.,extAO); eL.direction=normalize((viewMatrix*vec4(uMoonDir,0.)).xyz);
      RE_Direct(eL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
      if(uFlash>.002){ eL.color=uFlashCol*uFlash*extShadow(vExtW+eN*.05,uFlashDir)*mix(.4,1.,extAO); eL.direction=normalize((viewMatrix*vec4(uFlashDir,0.)).xyz);
        RE_Direct(eL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); }
      if(extTrans>0.){ vec3 tl=uMoonCol*extShadow(vExtW+vec3(0.,.1,0.),uMoonDir)*(.35+.65*max(-dot(eN,uMoonDir),0.))+uFlashCol*uFlash*(.25+.75*max(-dot(eN,uFlashDir),0.)); reflectedLight.directDiffuse+=tl*material.diffuseColor*extTrans*extAO*RECIPROCAL_PI; }
      float bE=extBeamE(vExtW); if(bE>.0005){ eL.color=uBeamCol*bE; eL.direction=normalize((viewMatrix*vec4(uBeamPos-vExtW,0.)).xyz);
        RE_Direct(eL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }`);
    F=F.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=extFog(gl_FragColor.rgb,cameraPosition,vExtW);'+(o.fragEnd||''));
    s.fragmentShader=F; };
  const key=mat.customProgramCacheKey?.bind(mat); mat.customProgramCacheKey=()=>'ext'+(o.key||'')+(prev?prev.toString().length:0);
  return mat; }
// fullscreen helper for startup/per-frame texture passes
const quadScene=new THREE.Scene(), quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1), quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); quad.frustumCulled=false; quadScene.add(quad);
export function pass(renderer,mat,target){ const t=renderer.getRenderTarget(),a=renderer.autoClear,x=renderer.xr.enabled,sh=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false; quad.material=mat; renderer.autoClear=false; renderer.setRenderTarget(target); renderer.render(quadScene,quadCam); renderer.setRenderTarget(t); renderer.autoClear=a; renderer.shadowMap.autoUpdate=sh; }
export const passMat=(uniforms,frag)=>new THREE.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'varying vec2 vUv;\n'+frag,depthTest:false,depthWrite:false,toneMapped:false});
export const target=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,...o});
export const GLSL_TILE_NOISE=/* glsl */`
vec2 g2(vec2 p,float per,float s){ p=mod(p,per); float a=fract(sin(dot(p+s*17.3,vec2(127.1,311.7)))*43758.5453)*6.2831853; return vec2(cos(a),sin(a)); }
float pn(vec2 x,float per,float s){ vec2 i=floor(x),f=fract(x),u=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(dot(g2(i,per,s),f),dot(g2(i+vec2(1,0),per,s),f-vec2(1,0)),u.x),mix(dot(g2(i+vec2(0,1),per,s),f-vec2(0,1)),dot(g2(i+vec2(1,1),per,s),f-vec2(1,1)),u.x),u.y); }
float fb(vec2 u,float per,float s,int o){ float a=.5,r=0.; for(int i=0;i<o;i++){ r+=a*pn(u*per,per,s+float(i)); per*=2.; a*=.5; } return r; }
vec2 wor(vec2 u,float per,float s){ vec2 x=u*per,i=floor(x),f=fract(x); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec2 o=vec2(z,y),q=mod(i+o,per); vec2 h=fract(sin(vec2(dot(q+s,vec2(127.1,311.7)),dot(q+s,vec2(269.5,183.3))))*43758.5453); float d=length(o+h*.9-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return vec2(a,b); }`;
export function makeNoise(renderer){ // R fbm, G fbm finer, B billowy (inverted worley fbm), A smooth low noise
  const rt=target(512,512); const m=passMat({},GLSL_TILE_NOISE+`void main(){ vec2 u=vUv; float r=fb(u,4.,1.,7)*1.05+.5, g=fb(u,8.,9.,6)*1.05+.5;
   float b=(1.-wor(u,6.,3.).x)*.55+(1.-wor(u,13.,5.).x)*.28+(1.-wor(u,27.,7.).x)*.17; gl_FragColor=vec4(r,g,b,fb(u,16.,21.,3)*1.1+.5); }`); pass(renderer,m,rt); m.dispose(); return rt.texture; }
