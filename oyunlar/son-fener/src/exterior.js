// Exterior: sky, sea, rain, headland, rocks, vegetation. See createExterior() at the bottom.
import * as THREE from 'three';
import {EXT,GLSL_COMMON,extPatch,makeNoise} from './ext.js';
import {createSky} from './sky.js';
import {createOcean,waveHeight,waveSample,SEA_Y} from './ocean.js';
import {createRain} from './rain.js';
import {REEFS,ROCKS} from './reefs.js';
export {REEFS,ROCKS,EXT,GLSL_COMMON,extPatch,waveHeight,waveSample,SEA_Y};
const HX=h=>new THREE.Color(h); // three converts sRGB hex -> linear
const LAYERS=[ // tex, metres per repeat, colour, accent, roughness multiplier, bump
  {t:'rock',s:2.7,c:'#6a665e',a:'#474a40',r:.85,b:1.5},{t:'mossy_rock',s:3,c:'#5a584c',a:'#3a4626',r:.9,b:1.1},{t:'dry_grass',s:1.7,c:'#34371f',a:'#4c4832',r:1,b:3.2},
  {t:'mud',s:1.7,c:'#50473c',a:'#3e3830',r:.8,b:1.1},{t:'flagstone',s:3.1,c:'#7a766f',a:'#4a4638',r:.8,b:3.2},{t:'dark_wood',s:1.6,c:'#6e6458',a:'#544a3e',r:1,b:3}];
async function loadLayers(base,hr,size,aniso,renderer){
  const S=size,data=new Uint8Array(S*S*4*LAYERS.length);
  await Promise.all(LAYERS.map(async(L,l)=>{ const im=await createImageBitmap(await (await fetch(`${base}tex/${L.t}.webp`)).blob()); const cv=new OffscreenCanvas(S*2.5,S),g=cv.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality='high'; g.drawImage(im,0,0,S*2.5,S); im.close?.();
    const d=g.getImageData(0,0,S*2.5,S).data, W=S*2.5, r=hr[L.t]||[-.004,.004], k=(r[1]-r[0])/(L.s/S)/255*.5*L.b; let o=l*S*S*4;
    const H=(x,y)=>d[(((y+S)%S)*W+S+((x+S)%S))*4];
    for(let y=0;y<S;y++) for(let x=0;x<S;x++){ const nx=-(H(x+1,y)-H(x-1,y))*k, ny=-(H(x,y+1)-H(x,y-1))*k, i=1/Math.hypot(nx,ny,1); data[o++]=d[(y*W+x)*4]; data[o++]=(nx*i*.5+.5)*255; data[o++]=(ny*i*.5+.5)*255; data[o++]=H(x,y); } }));
  const t=new THREE.DataArrayTexture(data,S,S,LAYERS.length); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=aniso; t.needsUpdate=true; t.onUpdate=()=>{ t.image.data=null; t.onUpdate=null; }; return t; }
async function loadGLB(url){ const b=await (await fetch(url)).arrayBuffer(), v=new DataView(b), jl=v.getUint32(12,true), j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,jl))), o=28+jl, out={};
  const acc=(i)=>{ const a=j.accessors[i],bv=j.bufferViews[a.bufferView],off=o+bv.byteOffset; if(a.componentType===5126) return new THREE.BufferAttribute(new Float32Array(b.slice(off,off+bv.byteLength)),3); if(a.componentType===5120) return new THREE.BufferAttribute(new Int8Array(b.slice(off,off+bv.byteLength)),4,true); return new THREE.BufferAttribute(new (a.componentType===5123?Uint16Array:Uint32Array)(b.slice(off,off+bv.byteLength)),1); };
  j.meshes.forEach(m=>{ const p=m.primitives[0],g=new THREE.BufferGeometry(); g.setAttribute('position',acc(p.attributes.POSITION)); const n=acc(p.attributes.NORMAL); g.setAttribute('normal',n); g.setIndex(acc(p.indices)); g.computeBoundingSphere(); out[m.name]=g; }); return out; }
const TERR_PARS=lay=>/* glsl */`
uniform mediump sampler2DArray uLay; uniform highp sampler2D uAux; uniform vec3 uAuxR; uniform vec3 uLC[6],uLA[6]; uniform vec4 uLS[6]; varying vec3 vExtN;
vec3 tN; float tRough; float tSpec;
struct S4{ vec3 alb; vec2 n; float h; };
S4 lay(int i,vec2 p,vec2 gx,vec2 gy,float mac){ float s=uLS[i].x; vec4 t=textureGrad(uLay,vec3(p/s,float(i)),gx/s,gy/s); S4 o; o.alb=mix(uLC[i],uLA[i],clamp(mac+(.5-t.a)*.7,0.,1.))*t.r*2.; o.n=t.gb*2.-1.; o.h=t.a; return o; }
vec2 rip(vec2 p,float t){ vec2 r=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(k==0?7.:11.)+float(k)*3.7; vec2 c=floor(q); float h=extHash(c+float(k)*19.); float ti=t*(1.3+h*.7)+h*9.; float cy=floor(ti),f=fract(ti); vec2 o=fract(c*.37+cy*vec2(.713,.417)+h)*.5+.25; vec2 d=fract(q)-o; float l=length(d); float w=sin(clamp((l-f*.5)*34.,-6.28,3.14))*smoothstep(.10,.0,abs(l-f*.48))*(1.-f); r+=d/max(l,.02)*w; } return r; }
`;
const TERR_MAP=q=>/* glsl */`{
 vec3 P=vExtW, G=normalize(vExtN); if(!gl_FrontFacing) G=-G; float dist=length(P-cameraPosition);
 vec2 gx=dFdx(P.xz),gy=dFdy(P.xz),zx=dFdx(P.zy),zy=dFdy(P.zy),xx=dFdx(P.xy),xy=dFdy(P.xy);
 vec2 au=(P.xz-uAuxR.xy)/uAuxR.z; vec4 ax=vec4(0.,0.,1.,.5); vec2 ed=min(au,1.-au); if(min(ed.x,ed.y)>.004) ax=mix(ax,texture(uAux,au),smoothstep(.004,.03,min(ed.x,ed.y)));
 vec4 n1=texture(uNoise,P.xz*.043),n2=texture(uNoise,P.xz*.31+P.y*.05); float mac=n1.r*.9+(n2.g-.5)*.9;
 #ifdef CLIFF
 float under=smoothstep(.35,.9,ax.r-P.y); ax=mix(ax,vec4(0.,0.,0.,.5),under);
 #endif
 float slope=1.-G.y; float wR=smoothstep(.20,.42,slope+(n2.r-.5)*.34+(1.-ax.b)*.10*(1.-ax.g)-ax.g*.5);
 #ifdef CLIFF
 wR=max(wR,under*smoothstep(.02,.18,slope+(n2.r-.5)*.3)); wR=max(wR,smoothstep(-7.,-10.,P.y));
 #endif
 float wP=ax.g*(1.-wR); vec3 alb=vec3(0.),nn=G; float h=0.,rg=.9;
 // soil + grass
 S4 mu=lay(3,P.xz,gx,gy,n2.b); S4 gr=lay(2,P.xz*mat2(.8,.6,-.6,.8),gx*mat2(.8,.6,-.6,.8),gy*mat2(.8,.6,-.6,.8),mac*.6+n2.b*.4); gr.n=mat2(.8,.6,-.6,.8)*gr.n;
 float g=ax.b*(1.-.35*smoothstep(.55,.8,n2.r)); float kg=clamp((g*1.5-.35+(gr.h-mu.h)*.6)*2.2,0.,1.); alb=mix(mu.alb*.9,gr.alb*(.75+.5*n1.g),kg); nn+=mix(vec3(mu.n.x,0.,mu.n.y),vec3(gr.n.x,0.,gr.n.y),kg); h=mix(mu.h*.7,.75+.25*gr.h,kg); rg=mix(.62,.92,kg);
 if(wP>.01){ S4 f=lay(4,P.xz+(n2.rg-.5)*.10,gx,gy,.55+.5*(n2.g-.5)+.4*n1.b-.2); float kf=clamp((wP*1.9-.75+(f.h-.42)*1.6-(n2.b-.5)*1.1)*3.2,0.,1.); kf*=smoothstep(.05,.4,wP); float moss=smoothstep(.42,.30,f.h)*.8; f.alb=mix(f.alb,mu.alb*.8+vec3(.006,.012,.002),moss); alb=mix(alb,f.alb,kf); nn=mix(nn,G+vec3(f.n.x,0.,f.n.y),kf); h=mix(h,.35+f.h*.65,kf); rg=mix(rg,.78,kf); }
 float rk=0.;
 if(wR>.01){ vec3 bw=pow(abs(G),vec3(5.)); bw/=bw.x+bw.y+bw.z; vec3 rn=vec3(0.); vec3 ra=vec3(0.); float rh=0.,nw=0.; float rm=clamp(n1.b*1.1+(n2.r-.5)*.9,0.,1.);
  if(bw.x>.12){ S4 a=lay(0,P.zy,zx,zy,rm); ra+=a.alb*bw.x; rn+=vec3(0.,a.n.y,a.n.x)*bw.x; rh+=a.h*bw.x; nw+=bw.x; }
  if(bw.z>.12){ S4 a=lay(0,P.xy+.37,xx,xy,rm); ra+=a.alb*bw.z; rn+=vec3(a.n.x,a.n.y,0.)*bw.z; rh+=a.h*bw.z; nw+=bw.z; }
  if(bw.y>.12){ S4 a=lay(1,P.xz,gx,gy,clamp(rm+.2,0.,1.)); ra+=a.alb*bw.y; rn+=vec3(a.n.x,0.,a.n.y)*bw.y; rh+=a.h*bw.y; nw+=bw.y; }
  ra/=nw;rn/=nw;rh/=nw;
  ${q==='low'?'':'{ vec2 bp=bw.x>bw.z?P.zy:P.xy; vec2 b1=bw.x>bw.z?zx:xx,b2=bw.x>bw.z?zy:xy; S4 b=lay(0,bp*.21,b1*.21,b2*.21,rm); ra*=.55+.9*dot(b.alb,vec3(6.)); rn+=(bw.x>bw.z?vec3(0.,b.n.y,b.n.x):vec3(b.n.x,b.n.y,0.))*(1.-bw.y)*1.1; }'}
  // strata tint, dark algae belt and pale guano/salt above the tide line
  float st=texture(uNoise,vec2(P.y*.21+.034*P.x-.02*P.z+n1.r*.12,.37)).r; ra*=.62+.8*st; float tide=P.y+14.+(n2.r-.5)*3.; ra=mix(ra,ra*vec3(.34,.37,.30),smoothstep(5.2,2.6,tide)); ra*=1.+.22*smoothstep(4.5,6.5,tide)*smoothstep(11.,6.5,tide)*n2.b;
  float gk=smoothstep(.55,.85,G.y+(n2.g-.5)*.7)*smoothstep(-9.,-5.,P.y)*(1.-.5*n2.r); ra=mix(ra,gr.alb*.8,gk*.55*(1.-rh));
  float k=clamp((wR*1.6-.3+(rh-h)*.55)*2.4,0.,1.); rk=k; alb=mix(alb,ra,k); nn=mix(nn,G+rn*1.15,k); h=mix(h,rh,k); rg=mix(rg,mix(.72,.34,smoothstep(6.,2.,tide)),k); extAO*=mix(1.,.55+.6*rh,k); }
 #ifdef CLIFF
 extAO*=mix(1.,.72,under); alb*=mix(1.,.62,under);
 #endif
 float n0=texture(uNoise,P.xz*.0087).r; alb*=mix(vec3(1.),mix(vec3(.70,.74,.70),vec3(1.18,1.05,.92),smoothstep(.34,.66,n0+(n1.r-.5)*.4)),(1.-rk)*(1.-ax.g));
 // cavity & wetness
 extAO*=mix(.62,1.12,smoothstep(.0,.65,h)); tN=normalize(nn);
 float cav=ax.a-.5; float flat_=smoothstep(.90,.985,G.y)*(1.-rk); float pud=smoothstep(.10,-.04,h*.62-.07-cav*1.25-(n1.r-.5)*1.1-(n2.r-.5)*.55+ax.g*.02-.12*(1.-ax.b))*flat_*uWet*(1.-.65*kg)*smoothstep(40.,18.,dist+abs(P.x+5.)*.0);
 float wet=uWet*mix(.85,.65,kg); alb*=mix(1.,.50,wet); rg*=mix(1.,mix(.52,.70,kg),wet); rg=mix(rg,.075,pud); alb=mix(alb,alb*.42,pud);
 vec2 rr=vec2(0.); if(dist<13.&&pud>.05) rr=rip(P.xz,uTime)*smoothstep(13.,5.,dist)*uStorm; tN=normalize(mix(tN,normalize(vec3(rr.x*.35,1.,rr.y*.35)+vec3(n2.r-.5,0.,n2.g-.5)*.03),pud));
 extAO=mix(extAO,1.,pud*.7); extSpec=mix(1.,mix(.55,.30,kg),(1.-rk)*(1.-pud)); extSpec*=mix(1.,.5,ax.g*(1.-pud));
 vec3 dn=fwidth(tN); float v=min(dot(dn,dn)*.35,.16); tRough=clamp(sqrt(rg*rg+v),.04,1.); diffuseColor.rgb=alb; }`;
const PATCH_COMMON={fragRough:'float roughnessFactor=tRough;',fragNormal:'normal=normalize((viewMatrix*vec4(tN,0.)).xyz);'};
const WORLDN=`#include <beginnormal_vertex>
 { vec3 wn=normal;\n#ifdef USE_INSTANCING\n wn=mat3(instanceMatrix)*wn;\n#endif\n vExtN=normalize(mat3(modelMatrix)*wn); }`;

export async function createExterior({scene,renderer,camera,quality='high',assets='assets/',mats,shared}){
  const group=new THREE.Group(); group.name='exterior'; const low=quality==='low', aniso=Math.min(renderer.capabilities.getMaxAnisotropy(),low?2:quality==='mid'?4:8);
  EXT.uNoise.value=makeNoise(renderer);
  const [geo,bin,meta,mj]=await Promise.all([loadGLB(assets+'models/terrain.glb'),fetch(assets+'models/terrain.bin').then(r=>r.arrayBuffer()),fetch(assets+'models/terrain.json').then(r=>r.json()),fetch(assets+'materials.json').then(r=>r.json())]);
  const layers=await loadLayers(assets,mj.hr,low?512:1024,aniso,renderer);
  // ---- aux maps
  const A=meta.aux,S=A.size,hq=new Int16Array(bin,0,S*S),b4=new Uint8Array(bin,S*S*2,S*S*4),sh=new Uint8Array(bin,S*S*6,meta.shore.size**2);
  const half=new Uint16Array(S*S*4),toH=THREE.DataUtils.toHalfFloat; for(let i=0;i<S*S;i++){ half[i*4]=toH(hq[i]/1000); half[i*4+1]=toH(b4[i*4]/255); half[i*4+2]=toH(b4[i*4+1]/255); half[i*4+3]=toH(b4[i*4+2]/255); }
  const dt=(d,w,f,t)=>{ const x=new THREE.DataTexture(d,w,w,f,t); x.minFilter=x.magFilter=THREE.LinearFilter; x.needsUpdate=true; return x; };
  const auxTex=dt(half,S,THREE.RGBAFormat,THREE.HalfFloatType), shoreTex=dt(new Uint8Array(sh),meta.shore.size,THREE.RedFormat,THREE.UnsignedByteType); shoreTex.unpackAlignment=1;
  const heightAt=(x,z)=>{ let u=(x-A.x0)/A.ext*S-.5,v=(z-A.z0)/A.ext*S-.5; u=Math.min(Math.max(u,0),S-1.001); v=Math.min(Math.max(v,0),S-1.001); const i=u|0,j=v|0,a=u-i,b=v-j,o=j*S+i; return ((hq[o]*(1-a)+hq[o+1]*a)*(1-b)+(hq[o+S]*(1-a)+hq[o+S+1]*a)*b)/1000; };
  // ---- terrain
  const lin=h=>{ const c=HX(h); return new THREE.Vector3(c.r,c.g,c.b); };
  const TU={uLay:{value:layers},uAux:{value:auxTex},uAuxR:{value:new THREE.Vector3(A.x0,A.z0,A.ext)},uLC:{value:LAYERS.map(l=>lin(l.c))},uLA:{value:LAYERS.map(l=>lin(l.a))},uLS:{value:LAYERS.map(l=>new THREE.Vector4(l.s,l.r,0,0))}};
  const tmat=(key,def,frag,side)=>{ const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,side:side||THREE.FrontSide}); m.defines={...m.defines,...def}; return extPatch(m,{key,uniforms:TU,vertPars:'\nvarying vec3 vExtN;',vertNormal:WORLDN,fragPars:TERR_PARS(),fragMap:frag,...PATCH_COMMON}); };
  const mTop=tmat('top',{},TERR_MAP(quality)), mCliff=tmat('cliff',{CLIFF:1},TERR_MAP(quality),THREE.DoubleSide);
  const add=(g,m,n)=>{ const o=new THREE.Mesh(g,m); o.name='terrain.'+n; o.receiveShadow=true; group.add(o); return o; };
  const top=add(geo.top,mTop,'top'); top.castShadow=false; add(geo.cliff,mCliff,'cliff'); add(geo.reefs,mCliff,'reefs');
  // ---- instanced rocks / wall stones / posts (object-space triplanar)
  const ROCK=(a,b,sc,mossy)=>`{ vec3 P=vObj, O=normalize(vObjN); vec3 bw=pow(abs(O),vec3(5.)); bw/=bw.x+bw.y+bw.z; vec3 q=P+vId*7.; vec3 alb=vec3(0.),rn=vec3(0.); float h=0.; vec4 n2=texture(uNoise,q.xz*.31+q.y*.2);
   #define TP(uvw,w,vec) if(w>.05){ S4 s=lay(${a},(uvw)*${sc},dFdx(uvw)*${sc},dFdy(uvw)*${sc},n2.b); alb+=s.alb*w; h+=s.h*w; rn+=(vec)*w; }
   ${mossy?'TP(q.zy,bw.x,vec3(0.,s.n.y,s.n.x)) TP(q.xz,bw.y,vec3(s.n.x,0.,s.n.y)) TP(q.xy,bw.z,vec3(s.n.x,s.n.y,0.))':'vec2 cu=vec2(atan(P.z,P.x)*.075,P.y); vec2 cg=vec2(cu.x,cu.y); TP(cu,1.,vec3(0.))'}
   vec3 W=normalize(vExtN); vec3 rw=vRot*rn; vec3 N=normalize(W+rw*1.1); alb*=.72+.6*vId;
   ${mossy?'float mo=smoothstep(.35,.85,W.y+(n2.r-.5)*1.1+(.5-h)*.5); alb=mix(alb,mix(uLC[1],uLA[1],n2.g)*(.45+h*.8),mo*.75); alb*=.75+.5*vId2;':'alb*=mix(vec3(.75,.85,.7),vec3(1.1),n2.r);'}
   extAO=mix(.55,1.1,h)*mix(.35,1.,smoothstep(-.12,.35,vGr)); alb*=mix(1.,.55,uWet); tN=N; vec3 dn=fwidth(N); tRough=clamp(sqrt(${mossy?'mix(.36,.62,mo)':'.5'}*.9*${mossy?'mix(.36,.62,mo)':'.5'}+min(dot(dn,dn)*.35,.16)),.2,1.); diffuseColor.rgb=alb; }`;
  const RP='\nvarying vec3 vExtN,vObj,vObjN; varying float vId,vId2,vGr; varying mat3 vRot;';
  const rmat=(key,frag)=>{ const m=new THREE.MeshStandardMaterial({roughness:1}); return extPatch(m,{key,uniforms:TU,vertPars:RP,
    vertNormal:`#include <beginnormal_vertex>\n { mat3 im=mat3(instanceMatrix); float sc=length(im[0]); vRot=im/sc; vExtN=normalize(vRot*normal); vObjN=normal; vObj=position*sc; vec3 io=instanceMatrix[3].xyz; vId=fract(sin(dot(io.xz,vec2(12.9898,78.233)))*43758.5453); vId2=fract(vId*17.7); vGr=(instanceMatrix*vec4(position,1.)).y-io.y-.0; }`,
    fragPars:TERR_PARS().replace('varying vec3 vExtN;',RP.slice(1)),fragMap:frag,...PATCH_COMMON}); };
  const mRock=rmat('rock',ROCK('0','1','1.',true)), mStone=rmat('stone',ROCK('0','1','1.7',true).replace('mix(.35,1.,','1.5*mix(.7,1.,').replace('alb*=.72+.6*vId','alb*=.85+.6*vId')), mPost=rmat('post',ROCK('5','5','1.',false));
  const M=new THREE.Matrix4(),E=new THREE.Euler(),Qn=new THREE.Quaternion(),V=new THREE.Vector3(),Sc=new THREE.Vector3();
  for(const [k,list] of Object.entries(meta.inst)){ const im=new THREE.InstancedMesh(geo[k],k==='post'?mPost:k.startsWith('rock')?mRock:mStone,list.length); list.forEach((p,i)=>{ E.set(p[5],p[4],p[6],'YXZ'); M.compose(V.set(p[0],p[1],p[2]),Qn.setFromEuler(E),Sc.setScalar(p[3])); im.setMatrixAt(i,M); }); im.name='terrain.'+k; im.castShadow=im.receiveShadow=true; im.computeBoundingSphere(); group.add(im); }
  // fence wires (some snapped)
  { const ps=meta.inst.post, seg=[]; const top=(p,f)=>{ E.set(p[5],p[4],p[6],'YXZ'); return new THREE.Vector3(0,1.16*f*p[3],0).applyEuler(E).add(new THREE.Vector3(p[0],p[1],p[2])); };
    const pos=[],nor=[],ix=[]; const tube=pts=>{ const r=.0032,o0=pos.length/3; pts.forEach((p,i)=>{ const d=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(i-1,0)]).normalize(), s=new THREE.Vector3().crossVectors(d,new THREE.Vector3(0,1,0)).normalize(),u=new THREE.Vector3().crossVectors(s,d); for(let k=0;k<4;k++){ const a=k*Math.PI/2,n=s.clone().multiplyScalar(Math.cos(a)).addScaledVector(u,Math.sin(a)); pos.push(p.x+n.x*r,p.y+n.y*r,p.z+n.z*r); nor.push(n.x,n.y,n.z); if(i){ const b=o0+(i-1)*4,c=b+4,q=(k+1)%4; ix.push(b+k,c+k,b+q,b+q,c+k,c+q); } } }); };
    for(let i=0;i<ps.length-1;i++){ const a=ps[i],b=ps[i+1]; if(Math.hypot(a[0]-b[0],a[2]-b[2])>3.4) continue; for(const f of [.92,.62,.32]){ const h=Math.sin(i*12.3+f*40)*.5+.5; if(h<.16) continue; const p=top(a,f),q=top(b,f),n=9,pts=[]; if(h<.34){ for(let k=0;k<=n;k++){ const t=k/n*.6; const w=p.clone().lerp(q,t); w.y=Math.max(p.y-1.9*t*t*3-.1*t,heightAt(w.x,w.z)+.02+.05*Math.sin(k*2)); w.x+=Math.sin(k*1.7)*.05; pts.push(w); } } else for(let k=0;k<=n;k++){ const t=k/n,w=p.clone().lerp(q,t); w.y-=4*t*(1-t)*(.03+h*.14); pts.push(w); } tube(pts); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(ix); const w=new THREE.Mesh(g,extPatch(new THREE.MeshStandardMaterial({color:0x3a2c22,roughness:.55,metalness:.6}),{key:'wire'})); w.name='terrain.wire'; group.add(w); }
  // ---- vegetation: wind-swept tufts, wrapped around the camera
  { let sd=11; const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
    const tuft=(blades,segs)=>{ const pos=[],bl=[],ix=[]; for(let b=0;b<blades;b++){ const a=R()*6.283,rad=Math.sqrt(R())*.13,x=Math.cos(a)*rad,z=Math.sin(a)*rad,f=R()*6.283,h=.45+R()*.75,l=.3+R()*.8,w=.0032+R()*.0034,o=pos.length/3; for(let s=0;s<=segs;s++){ const t=s/segs; for(const e of s===segs?[0]:[-1,1]){ pos.push(x,t,z); bl.push(f,h,l,e*w*(1-t*t*.75)); } } for(let s=0;s<segs;s++){ const p=o+s*2; if(s===segs-1) ix.push(p,p+1,p+2); else ix.push(p,p+1,p+2,p+1,p+3,p+2); } } return {pos,bl,ix}; };
    const mk=(n,box,scale,name,fade,blades,segs)=>{ const {pos,bl,ix}=tuft(blades,segs); const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3)); g.setAttribute('aB',new THREE.Float32BufferAttribute(bl,4)); g.setIndex(ix); const r=new Float32Array(n*4); for(let i=0;i<r.length;i++) r[i]=R(); g.setAttribute('aI',new THREE.InstancedBufferAttribute(r,4)); g.instanceCount=n;
     const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:1}); extPatch(m,{key:'grass',uniforms:{...TU,uGB:{value:new THREE.Vector4(box,scale,fade[0],fade[1])}},
      vertPars:'\nattribute vec4 aB,aI; uniform highp sampler2D uAux,uNoise; uniform vec3 uAuxR; uniform vec4 uGB; uniform float uTime,uStorm; uniform vec2 uWind; varying vec3 vGN; varying vec4 vG;',
      vertNormal:`vec3 objectNormal=vec3(0.,1.,0.); vec3 gW; { vec2 c=cameraPosition.xz; float B=uGB.x; vec2 p=c+mod(aI.xy*B-c+B*.5,B)-B*.5; float d=length(p-c); vec2 au=(p-uAuxR.xy)/uAuxR.z; vec4 ax=textureLod(uAux,au,0.); vec4 nz=textureLod(uNoise,p*.06,0.),nf=textureLod(uNoise,p*.33,0.);
        float g=ax.b*smoothstep(.30,.56,nz.r*.55+nf.g*.45+.10); float keep=step(aI.z,g*1.25)*step(.02,ax.b); float sc=uGB.y*(.42+.8*aI.w*aI.w)*(.30+1.15*smoothstep(.3,.75,nz.g*.5+nf.r*.5))*keep*smoothstep(uGB.w,uGB.z,d)*(.45+.55*g); if(any(lessThan(au,vec2(.01)))||any(greaterThan(au,vec2(.99)))) sc=0.;
        float t=position.y; vec2 gp=p*.045-uWind*uTime*.21; float gu=textureLod(uNoise,gp,0.).r; float fl=sin(uTime*(5.+aB.y*4.)+aB.x*7.+p.x*2.)*.10+sin(uTime*2.3+p.y*1.7+aB.x)*.10; float be=(.30+1.25*smoothstep(.35,.72,gu)+fl)*mix(.35,1.,uStorm);
        float an=aB.x+aI.z*40.; vec2 dir=vec2(cos(an),sin(an))*aB.z*.75+uWind*be*1.05; float L=aB.y*sc; float th=min(length(dir)*.95,1.45); vec2 dn=normalize(dir+1e-4); float a=th*t; float y=sin(a)/max(th,.05)*L*mix(1.,cos(th*.5),t*.4); float x=(1.-cos(a))/max(th,.05)*L; 
        mat2 ro=mat2(cos(aI.w*50.),sin(aI.w*50.),-sin(aI.w*50.),cos(aI.w*50.)); vec2 b0=ro*position.xz*(.6+.9*aI.w)*min(sc*3.,1.6); vec3 w=vec3(p.x+b0.x,ax.r-.015,p.y+b0.y); w.xz+=dn*x; w.y+=y; vec3 e=normalize(w-cameraPosition); vec3 tg=normalize(vec3(dn.x*sin(a),cos(a),dn.y*sin(a))); vec3 sd=normalize(cross(tg,e)); w+=sd*aB.w*max(1.,d*.17)*step(.001,sc)*(.7+.6*aI.w); gW=w;
        vGN=normalize(cross(tg,sd)*.80+vec3(0.,.62,0.)+vec3(dn.x,0.,dn.y)*-.25); vG=vec4(t,aB.y,nz.b*.5+aI.w*.5,nf.r); }`,
      vertBegin:'vec3 transformed=gW;',vertWorld:'vec4 extW=vec4(gW,1.);',
      fragPars:'varying vec3 vGN; varying vec4 vG;',fragMap:`vec3 gc=mix(vec3(.024,.032,.012),vec3(.090,.078,.044),clamp(vG.z*1.25-.25+(vG.y-.8)*.5+vG.x*.25,0.,1.)); gc*=mix(.16,1.2,vG.x)*(.65+.7*vG.w); diffuseColor.rgb=gc*.80; extAO=mix(.22,1.1,vG.x); extSpec=.45; extTrans=mix(1.6,.9,uDawn);`,fragRough:'float roughnessFactor=mix(.92,.72,vG.x);',fragNormal:'{ vec3 gn=normalize(vGN); normal=normalize((viewMatrix*vec4(gn,0.)).xyz); }'});
     const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.receiveShadow=!low; o.name='grass.'+name; group.add(o); };
    const N={low:[3400,2600],mid:[8000,7000],high:[13000,12000]}[quality]; mk(N[0],20,.62,'near',[7,10],low?7:10,low?2:3); mk(N[1],64,.74,'far',[24,32],low?5:7,2); }
  // ---- sky, sea, rain
  const sky=createSky({renderer,quality}), ocean=createOcean({renderer,quality,shoreTex,shore:meta.shore}), uPx={value:.002}, rain=createRain({uPx,quality,auxTex,aux:A,emit:meta.emit,reefs:meta.reefs}); group.add(sky.mesh,ocean.mesh,rain.group);
  if(quality!=='high') group.traverse(o=>{ if(o.material) o.material.defines={...o.material.defines,EXT_BEAM_STEPS:low?7:10}; });
  if(scene) scene.add(group);
  const MD=EXT.uMoonDir.value.clone(), MC=EXT.uMoonCol.value.clone(), V2=new THREE.Vector2(); if(shared&&shared.uFlashDir) EXT.uFlashDir.value.copy(shared.uFlashDir.value); const FA=Math.atan2(EXT.uFlashDir.value.z,EXT.uFlashDir.value.x); let strike=Math.random()*50|0,bolt=0,quiet=true; const cam=new THREE.Vector3();
  const api={group,EXT,reefs:meta.reefs,coast:meta.coast,heightAt,waveHeight:(x,z,t=EXT.uTime.value)=>waveHeight(x,z,t),waveSample:(x,z,t=EXT.uTime.value)=>waveSample(x,z,t),skyTexture:()=>EXT.uSkyTex.value, fogColor(){ const d=EXT.uDawn.value; return [.0165+d*.42,.0215+d*.33,.0275+d*.33]; },
    setLightning(i){ strike=i|0; const h=k=>{ const s=Math.sin((strike+1)*k)*43758.5453; return s-Math.floor(s); }; const a=FA+(h(12.9)-.5)*1.7; EXT.uFlashDir.value.set(Math.cos(a),.38+h(7.1)*.35,Math.sin(a)).normalize(); EXT.uBoltSeed.value=1+strike%97+h(3.3); bolt=1; return EXT.uFlashDir.value; },
    update(d,t,s={}){ const st=s.storm??1; EXT.uTime.value=t; EXT.uStorm.value=st; EXT.uWet.value=s.wet??1; if(s.camPos) cam.copy(s.camPos); else camera.getWorldPosition(cam); EXT.uCam.value.copy(cam);
      const f=s.flash??0; if(f>.12&&quiet) { api.setLightning(strike+1); quiet=false; } else if(f<.02) quiet=true; EXT.uFlash.value=f; bolt=f>.02?Math.max(0,bolt-d*3.2):0; if(f>.35&&bolt<.2) bolt=.2+.8*f; EXT.uBolt.value=bolt*Math.min(1,f*1.6);
      const da=s.dawn??0; EXT.uDawn.value=da; const kd=Math.min(1,Math.max(0,(da-.35)/.65)), kn=Math.max(0,1-da/.35);
      if(da<=.35){ EXT.uMoonDir.value.copy(MD); EXT.uMoonCol.value.copy(MC).multiplyScalar(kn); } else { EXT.uMoonDir.value.copy(EXT.uSunDir.value); EXT.uMoonCol.value.set(4.6,2.5,1.15).multiplyScalar(kd); }
      EXT.uAmb.value.set(.105+da*.42,.135+da*.44,.175+da*.56); EXT.uFogDensity.value=.0019-.0012*da; const h=renderer.getRenderTarget()?.height||renderer.getDrawingBufferSize(V2).y; uPx.value=2/(camera.projectionMatrix.elements[5]*(s.height||h));
      const G=s.shared||shared; if(G&&G.uFog) G.uFog.value.set(...api.fogColor(),(.0019-.0012*da)*1.1);
      const tl=s.torch; if(tl){ const I=tl.visible===false?0:tl.intensity; EXT.uTorchPos.value.copy(tl.position); EXT.uTorchDir.value.copy(tl.target.position).sub(tl.position).normalize(); EXT.uTorchCol.value.set(tl.color.r,tl.color.g,tl.color.b).multiplyScalar(I*.42); EXT.uTorchCos.value=Math.cos(tl.angle); }
      if(s.beam){ EXT.uBeamPos.value.copy(s.beam.pos||EXT.uBeamPos.value); if(s.beam.dir) { const D=EXT.uBeamDir.value.copy(s.beam.dir).normalize(); EXT.uBeamDir2.value.set(-D.x,D.y,-D.z); } EXT.uBeamI.value=s.beam.on?(s.beam.intensity??1)*95:0; }
      sky.update(); ocean.update(d,t,cam,st); },
    dispose(){ group.removeFromParent(); group.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); }); sky.dispose(); ocean.dispose(); rain.dispose(); layers.dispose(); auxTex.dispose(); shoreTex.dispose(); } };
  api.update(.016,0,{storm:1,camPos:new THREE.Vector3(-4.6,1.7,32)}); // so probes rendered before the first frame already see sky and sea
  return api; }
