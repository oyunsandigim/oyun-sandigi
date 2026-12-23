import * as THREE from 'three';
import {EXT,GLSL_COMMON,GLSL_TILE_NOISE,pass,passMat,target} from './ext.js';
export const SEA_Y=-14;
let sd=7; const R=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; };
// long waves: shared by the vertex shader, the fragment shader and waveHeight()
const G=9.81, base=Math.atan2(.78,.62); export const WAVES=[];
{ const L=[148,118,96,83,71,58,47,39,31,25,20,16,12.5,9.8], A=[.62,.78,.98,.86,.70,.56,.46,.37,.30,.235,.185,.145,.11,.082];
  L.forEach((l,i)=>{ const sp=(i<4?.34:.75)+(i>9?.35:0), a=base+(R()-.5)*2*sp*(i==2?.25:1), k=2*Math.PI/l*(.97+R()*.06); WAVES.push({x:Math.cos(a),z:Math.sin(a),k,a:A[i],w:Math.sqrt(G*k),p:R()*6.283,q:Math.min(.92,.11/(k*A[i]))}); }); }
const STORM={v:1};
export function waveSample(x,z,t,n=WAVES.length){ const S=.12+.88*STORM.v; let px=x,pz=z,y=0,nx=0,nz=0;
  for(let it=0;it<4;it++){ let dx=0,dz=0; y=0;nx=0;nz=0; for(let i=0;i<n;i++){ const w=WAVES[i],f=w.k*(w.x*px+w.z*pz)-w.w*t+w.p,s=Math.sin(f),c=Math.cos(f),a=w.a*S; y+=a*s; dx+=w.q*a*w.x*c; dz+=w.q*a*w.z*c; nx-=w.x*w.k*a*c; nz-=w.z*w.k*a*c; } if(it<3){ px=x-dx; pz=z-dz; } }
  const l=Math.hypot(nx,1,nz); return {y:SEA_Y+y,nx:nx/l,ny:1/l,nz:nz/l}; }
export const waveHeight=(x,z,t)=>waveSample(x,z,t).y;
const GLSL_WAVES=N=>`#define NW ${N}\nuniform vec4 uWA[NW]; uniform vec4 uWB[NW]; uniform float uSea;`;
export function createOcean({renderer,quality,shoreTex,shore}){
  const Q={low:{ang:150,rad:80,tile:128,nf:8,comp:18},mid:{ang:288,rad:150,tile:256,nf:14,comp:32},high:{ang:420,rad:210,tile:256,nf:14,comp:40}}[quality];
  // ---- animated tiling chop: sum of many periodic waves, ping-pong so that breaking foam lingers
  const comp=[]; for(let i=0;i<Q.comp;i++){ const u=i/Q.comp, kk=2.2*Math.pow(13,u), a=base+(R()-.5)*2*(.6+.7*u); const kx=Math.round(Math.cos(a)*kk),kz=Math.round(Math.sin(a)*kk),k=Math.hypot(kx,kz)||1; if(!kx&&!kz) continue; comp.push(new THREE.Vector4(kx,kz,.080*(1-.35*u)*(.7+R()*.6),R()*6.283)); }
  const TILE=34, rtA=target(Q.tile,Q.tile), rtB=target(Q.tile,Q.tile); let cur=rtA,prev=rtB;
  const chop=passMat({uC:{value:comp},uT:{value:0},uDt:{value:.016},uPrev:{value:null}},`uniform vec4 uC[${comp.length}]; uniform float uT,uDt; uniform highp sampler2D uPrev;
   void main(){ vec2 p=vUv*6.2831853; const float S=6.2831853/${TILE.toFixed(1)}; vec2 D=vec2(0.);
    for(int i=0;i<${comp.length};i++){ vec4 c=uC[i]; float k=length(c.xy); D+=c.xy/k*c.z*.8/k*cos(dot(c.xy,p)-sqrt(9.81*k*S)*uT+c.w); }
    p-=D; vec2 sl=vec2(0.); float J=0.,h=0.; for(int i=0;i<${comp.length};i++){ vec4 c=uC[i]; float k=length(c.xy),f=dot(c.xy,p)-sqrt(9.81*k*S)*uT+c.w; float s=sin(f); sl+=c.xy/k*c.z*cos(f); J+=c.z*s; h+=c.z/(k*S)*s; }
    float br=smoothstep(.26,.62,J); float o=texture(uPrev,vUv+vec2(.0007,.0009)*0.).b*exp(-uDt*.55); gl_FragColor=vec4(sl,max(br,o),h); }`);
  // ---- foam pattern: R bubbles, G web, B streak, A blotches
  const foam=target(512,512), fm=passMat({},GLSL_TILE_NOISE+`void main(){ vec2 u=vUv; vec2 w=vec2(fb(u,5.,3.,5),fb(u,5.,8.,5)); vec2 q=u+w*.10;
    vec2 a=wor(q,9.,1.),b=wor(q+w*.05,23.,2.),c=wor(u,58.,3.),e=wor(u,110.,4.); float web=1.-smoothstep(0.,.32,a.y-a.x); web=max(web*.9,(1.-smoothstep(0.,.3,b.y-b.x))*.75);
    float bub=(1.-c.x)*.45+(1.-e.x)*.35+(1.-smoothstep(0.,.25,c.y-c.x))*.3; float bl=fb(u,4.,12.,6)*1.2+.5;
    float st=fb(vec2(u.x,u.y)*vec2(1.,1.),6.,30.,1)*0.+pn(vec2(u.x*3.,u.y*40.),120.,5.)*.6+pn(vec2(u.x*7.,u.y*90.),630.,7.)*.4+.5; gl_FragColor=vec4(bub,web,st,bl); }`); pass(renderer,fm,foam); fm.dispose();
  foam.texture.anisotropy=quality==='low'?2:8; rtA.texture.anisotropy=rtB.texture.anisotropy=quality==='low'?1:4;
  // ---- polar grid
  const {ang,rad}=Q, pos=new Float32Array((ang*rad+1)*3), idx=[]; let o=3; const r0=3,r1=7000; const rs=[]; for(let j=0;j<rad;j++){ const u=j/(rad-1); rs.push(r0*Math.pow(r1/r0,u)); }
  for(let j=0;j<rad;j++) for(let i=0;i<ang;i++){ const a=(i+(j&1)*.5)/ang*Math.PI*2; pos[o++]=Math.cos(a)*rs[j]; pos[o++]=0; pos[o++]=Math.sin(a)*rs[j]; }
  for(let i=0;i<ang;i++) idx.push(0,1+(i+1)%ang,1+i);
  for(let j=0;j<rad-1;j++) for(let i=0;i<ang;i++){ const a=1+j*ang+i,b=1+j*ang+(i+1)%ang,c=a+ang,d=b+ang; if(j&1) idx.push(a,b,d,a,d,c); else idx.push(a,b,c,b,d,c); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setIndex(idx);
  const NV=WAVES.length, U={...EXT,uWA:{value:WAVES.map(w=>new THREE.Vector4(w.x,w.z,w.k,w.a))},uWB:{value:WAVES.map(w=>new THREE.Vector4(w.w,w.p,w.q,0))},uSea:{value:1},uChop:{value:null},uFoam:{value:foam.texture},uShore:{value:shoreTex},uShoreR:{value:new THREE.Vector4(shore.x0,shore.z0,shore.ext,shore.max)},uC0:{value:new THREE.Vector2()}};
  const mat=new THREE.ShaderMaterial({uniforms:U,fog:false,
   vertexShader:GLSL_WAVES(NV)+`uniform float uTime; uniform vec2 uC0; varying vec3 vW; varying vec2 vP; varying float vR;
    void main(){ vec2 p=position.xz+uC0; float r=length(position.xz); float sp=max(r*${(Math.PI*2/ang).toFixed(5)},r*${(Math.pow(r1/r0,1/(rad-1))-1).toFixed(5)}); vec3 q=vec3(p.x,${SEA_Y.toFixed(1)},p.y);
     for(int i=0;i<NW;i++){ vec4 a=uWA[i],b=uWB[i]; float f=a.z*dot(a.xy,p)-b.x*uTime+b.y; float lam=6.2831853/a.z; float A=a.w*uSea*(1.-smoothstep(.22,.5,sp/lam)); q.y+=A*sin(f); q.xz+=a.xy*(b.z*A*cos(f)); }
     vP=p; vW=q; vR=r; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
   fragmentShader:GLSL_COMMON+GLSL_WAVES(NV)+`varying vec3 vW; varying vec2 vP; varying float vR; uniform highp sampler2D uChop,uFoam; uniform sampler2D uShore; uniform vec4 uShoreR;
    float ggx(float nh,float a){ float d=nh*nh*(a*a-1.)+1.; return a*a/(3.14159265*d*d); }
    vec3 lit(vec3 L,vec3 E,vec3 N,vec3 V,float a,float foam,float crest,vec3 alb){ // sun-like light: spec + foam diffuse + translucency
      vec3 H=normalize(L+V); float nl=max(dot(N,L),0.),nv=max(dot(N,V),.03),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
      float F=.02+.98*pow(1.-vh,5.); float vis=.25/max(mix(nl*nv*2.,nl+nv,a)*.5,.02); float sp=F*ggx(nh,a)*vis*nl*(1.-foam*.85);
      float back=pow(max(dot(V,-normalize(L*vec3(1.,.35,1.)-N*.35)),0.),3.); vec3 sss=vec3(.009,.033,.031)*(crest*(.12+1.9*back)*.34+.03*nl);
      return E*(vec3(min(sp,24.)*.62)+alb*foam*(nl*.75+.25*max(L.y,0.)+.05)*.318+sss*(1.-foam*.7)); }
    void main(){ vec3 V=cameraPosition-vW; float t=length(V); V/=t; float fp=max(length(dFdx(vP)),length(dFdy(vP)));
     vec3 n=vec3(0.,1.,0.); vec2 sl=vec2(0.); float lost=0.,jx=0.,jz=0.,jxz=0.,trail=0.,hh=0.;
     for(int i=0;i<${Q.nf};i++){ vec4 a=uWA[i],b=uWB[i]; float f=a.z*dot(a.xy,vP)-b.x*uTime+b.y; float ka=a.z*a.w*uSea; float w=1.-smoothstep(.12,.45,fp*a.z*.159); float s=sin(f),c=cos(f); lost+=ka*ka*.5*(1.-w*w);
       sl-=a.xy*(ka*c*w); float qa=b.z*ka*s; jx+=qa*a.x*a.x; jz+=qa*a.y*a.y; jxz+=qa*a.x*a.y; trail+=b.z*ka*(s*.62-c*.78); hh+=a.w*uSea*s; }
     float J=(1.-jx)*(1.-jz)-jxz*jxz; n.xz=sl; n.y=max(1.-(jx+jz)*.55,.35);
     // chop: two scales of the simulated tile, rotated
     vec2 cu=vP/${TILE.toFixed(1)}; vec4 c1=texture(uChop,cu); mat2 rm=mat2(.80,.60,-.60,.80); vec4 c2=texture(uChop,rm*cu*4.7+uTime*.011);
     ${quality==='low'?'vec4 c3=vec4(0.);':'mat2 r3=mat2(.31,-.95,.95,.31); vec4 c3=texture(uChop,r3*cu*17.3-uTime*.023); vec4 c0=texture(uChop,r3*cu*.37+uTime*.004);'}
     float gust=texture(uNoise,vP*.0031-uWind*uTime*.006).r; float cs=(.55+.9*gust)*mix(.26,1.,uSea);
     vec2 ch=c1.xy*.62+(c2.xy*rm)*.62${quality==='low'?'':'+(c3.xy*r3)*.42+(c0.xy*r3)*.55'}; n.xz-=ch*cs; vec3 N=normalize(n);
     float far=smoothstep(.05,1.8,fp); lost+=far*.050*cs+smoothstep(.02,.4,fp)*.014; if(dot(N,V)<.02) N=normalize(N+V*(.02-dot(N,V)+.02));
     // ---- foam
     vec2 wd=normalize(uWind), su=vec2(dot(vP,wd),dot(vP,vec2(-wd.y,wd.x))); vec4 f1=texture(uFoam,vP*.083),f2=texture(uFoam,vP*.021+.3); vec4 fs=texture(uFoam,su*vec2(.007,.011));
     float crest=smoothstep(.90,.72,J+(gust-.5)*.16+(f2.a-.5)*.26), lag=smoothstep(.10,.32,trail+(gust-.5)*.22+(f2.a-.5)*.30);
     float cov=(crest*1.0+lag*.50)*smoothstep(.15,.6,uSea)+c1.b*.34*smoothstep(.35,.7,gust+trail*.4)*uSea*uSea+smoothstep(.55,.80,fs.b*.6+fs.a*.22+gust*.25)*.26*uSea;
     vec2 sp=(vW.xz-uShoreR.xy)/uShoreR.z; float sh=99.; if(all(greaterThan(sp,vec2(.003)))&&all(lessThan(sp,vec2(.997)))) sh=texture(uShore,sp).r*uShoreR.w;
     float sg=texture(uNoise,vP*.021+uTime*.004).r*2.-1.; float surge=sin(uTime*.72+sg*6.+sh*.22); float sg2=texture(uNoise,vP*.063-uTime*.006).g*2.-1.; float ld=.5+.5*texture(uNoise,vP*.009+.5).r; float sf=smoothstep(max(7.+2.5*surge+sg*11.+sg2*6.,.5),-1.,sh); sf=max(sf,.60*smoothstep(max(24.+sg*26.+sg2*8.,5.),3.,sh)*(.45+.55*sin(sh*.55+uTime*1.1+sg*9.))*ld*1.3); cov+=smoothstep(48.,34.,sh)*sf*(1.0+.2*sg2)*mix(.45,1.,uSea);
     cov=clamp(cov,0.,1.25); float pat=f1.g*.48+f1.r*.28+f1.a*.30; ${quality==='low'?'':'vec4 f3=texture(uFoam,(rm*vP)*.31); pat=mix(pat,f3.g*.4+f3.r*.45+f1.a*.2,.38*(1.-smoothstep(.02,.16,fp)));'}
     float ff=smoothstep(.10,1.2,fp); pat+=(f2.r+f2.g-.75)*.35*ff; float foam=smoothstep(1.-cov-.10*ff,1.46-cov*.85+.30*ff,pat+.17); foam*=smoothstep(.12,.85,cov)*mix(1.,.8,ff); foam=clamp(foam,0.,1.);
     // ---- shading
     float a=clamp(sqrt(.0028+lost*1.1)+foam*.35,.05,.75); float nv=max(dot(N,V),0.); float F=.02+.98*pow(1.-nv,5.)/(1.+a*5.);
     vec3 Rr=reflect(-V,N); Rr.y=abs(Rr.y)+a*.22+.015; Rr=normalize(Rr); vec3 sky=extSky(Rr,1.+a*6.5);
     float hc=clamp(hh*.20+.35,0.,1.); hc*=hc; vec3 amb=uAmb+extSkyBase(vec3(0.,1.,0.))*1.6+uFlashCol*uFlash*.035;
     vec3 body=mix(vec3(.0085,.019,.023),vec3(.012,.05,.055),uDawn)*amb*(.55+1.3*hc)*(.6+.4*N.y); vec3 alb=vec3(.72,.75,.76)*(.62+.45*f1.r);
     vec3 col=mix(body,sky,F*(1.-foam*.8))+alb*foam*amb*.42*(.65+.35*hc);
     float sha=extShadow(vW,uMoonDir)*mix(.40+.75*smoothstep(.3,.7,texture(uNoise,vW.xz*.0016-uWind*uTime*.0018).g),1.,uDawn);
     col+=lit(uMoonDir,uMoonCol*sha,N,V,a,foam,hc,alb);
     if(uFlash>.002) col+=lit(uFlashDir,uFlashCol*uFlash*.7*extShadow(vW,uFlashDir),N,V,a,foam,hc,alb);
     float bE=extBeamE(vW); if(bE>.0004) col+=lit(normalize(uBeamPos-vW),uBeamCol*bE,N,V,max(a,.12),foam,hc*1.3,alb)+uBeamCol*bE*vec3(.020,.026,.022)*(.35+1.3*hc)*(.5+.5*N.y);
     // spindrift / spray haze lying on the sea
     vec3 rd=-V; float mist=uSea*(1.-exp(-t*.0011))*smoothstep(.35,.8,texture(uNoise,vP*.0042-uWind*uTime*.021).r)*.5; col=mix(col,extSkyBase(vec3(rd.x,0.,rd.z))*1.25,mist);
     gl_FragColor=vec4(extFog(col,cameraPosition,vW),1.); }`});
  const mesh=new THREE.Mesh(geo,mat); mesh.frustumCulled=false; mesh.name='ocean';
  return {mesh,update(dt,t,cam,storm){ STORM.v=storm; U.uSea.value=.12+.88*storm; U.uC0.value.set(cam.x,cam.z); const c=chop.uniforms; c.uT.value=t; c.uDt.value=Math.min(dt,.1); c.uPrev.value=prev.texture; pass(renderer,chop,cur); U.uChop.value=cur.texture; [cur,prev]=[prev,cur]; },
    dispose(){ geo.dispose();mat.dispose();chop.dispose();rtA.dispose();rtB.dispose();foam.dispose(); }}; }
