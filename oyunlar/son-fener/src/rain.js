import * as THREE from 'three';
import {EXT,GLSL_COMMON} from './ext.js';
const INSIDE=`bool extInside(vec3 p){ return (p.x>-14.9&&p.x<-2.&&abs(p.z)<3.5&&p.y<4.6-abs(p.z)*.35+.9)||(length(p.xz)<3.05&&p.y<17.); }`;
const LIGHT=`uniform vec3 uTorchPos,uTorchDir,uTorchCol; uniform float uTorchCos;
 vec3 airLight(vec3 p,vec3 rd,float fwd){ vec3 c=uAmb*.55+uMoonCol*(.04+.5*pow(max(dot(rd,uMoonDir),0.),10.)*fwd)+uFlashCol*uFlash*(.10+.5*pow(max(dot(rd,normalize(uFlashDir)),0.),6.));
  float b=dot(uBeamDir,-rd); c+=uBeamCol*extBeamE(p)*mix(.06,1.,smoothstep(1.5,14.,length(p-cameraPosition)))*(.035+.15*pow(max(b,0.),4.));
  vec3 q=p-uTorchPos; float d=length(q); float k=smoothstep(uTorchCos,mix(uTorchCos,1.,.5),dot(q/max(d,.01),uTorchDir)); c+=uTorchCol*k*(.16/(1.+d*d*.35))*smoothstep(.25,.9,d); return c; }`;
const inst=(geo,n)=>{ const g=new THREE.InstancedBufferGeometry(); g.index=geo.index; g.attributes.position=geo.attributes.position; g.attributes.uv=geo.attributes.uv; g.instanceCount=n; return g; };
export function createRain({uPx,quality,auxTex,aux,emit,reefs}){
  const group=new THREE.Group(); group.name='rain'; const mul={low:.35,mid:.75,high:1}[quality], plane=new THREE.PlaneGeometry(1,1); plane.translate(0,0,0);
  const mk=(n,box,H,len,wid,alpha)=>{ const g=inst(plane,Math.round(n*mul)), a=new Float32Array(g.instanceCount*4); for(let i=0;i<a.length;i++) a[i]=Math.random(); g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));
    const m=new THREE.ShaderMaterial({uniforms:{...EXT,uP:{value:new THREE.Vector4(box,H,len,wid)},uA:{value:alpha},uPx},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide,
     vertexShader:'#define EXT_VERT\n'+GLSL_COMMON+INSIDE+LIGHT+`attribute vec4 aR; uniform vec4 uP; uniform float uA,uPx; varying vec2 vU; varying vec3 vC;
      void main(){ float sp=8.2+aR.w*2.4; vec3 vel=vec3(uWind.x*4.6,-sp,uWind.y*4.6)*(.9+.2*aR.w); vec3 b=vec3(uP.x,uP.y,uP.x); vec3 c=cameraPosition;
       vec3 h=aR.xyz*b+vel*uTime; h.x+=sin(uTime*.7+aR.y*6.)*.15; vec3 p=c+mod(h-c+b*.5,b)-b*.5; vec3 v=normalize(vel); vec3 e=p-c; float d=length(e);
       vec3 s=normalize(cross(v,e/d)); float w=max(uP.w,d*uPx*1.25); vec3 q=p+v*(position.y*uP.z*(.6+.8*aR.w))+s*position.x*w;
       float f=smoothstep(.45,1.3,d)*smoothstep(uP.x*.5,uP.x*.33,length(e.xz))*min(1.,pow(uP.w/w,.75)); float vis=(extInside(p)||extInside(p+vec3(0.,.6,0.)))?0.:1.; if(aR.y*0.+fract(aR.x*17.31)>uStorm*1.05) vis=0.;
       vU=uv; vC=airLight(p,e/d,1.)*uA*f*vis; gl_Position=vis>0.?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.); }`,
     fragmentShader:`varying vec2 vU; varying vec3 vC; void main(){ float x=min(abs(vU.x-.5)*2.,1.); float a=(1.-x*x)*smoothstep(0.,.35,vU.y)*smoothstep(1.,.75,vU.y); gl_FragColor=vec4(max(vC*a,0.),1.); }`});
    const me=new THREE.Mesh(g,m); me.frustumCulled=false; me.renderOrder=20; group.add(me); return me; };
  mk(2200,7,6,.20,.0024,.42); mk(6000,18,12,.36,.0045,.36); mk(9000,44,24,.8,.011,.26);
  // splashes on the ground
  { const g=inst(plane,Math.round(1500*mul)), a=new Float32Array(g.instanceCount*4); for(let i=0;i<a.length;i++) a[i]=Math.random(); g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));
    const m=new THREE.ShaderMaterial({uniforms:{...EXT,uAux:{value:auxTex},uAuxR:{value:new THREE.Vector3(aux.x0,aux.z0,aux.ext)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
     vertexShader:'#define EXT_VERT\n'+GLSL_COMMON+INSIDE+LIGHT+`attribute vec4 aR; uniform highp sampler2D uAux; uniform vec3 uAuxR; varying vec2 vU; varying vec3 vC; varying float vT;
      void main(){ float per=.55+aR.w*.5,tt=uTime/per+aR.z*7.; float cy=floor(tt); float f=fract(tt)*per/.2; float B=15.; vec2 h=fract(aR.xy+vec2(extHash(vec2(cy,aR.x*91.)),extHash(vec2(cy,aR.y*57.))))*B; vec2 c=cameraPosition.xz; vec2 p=c+mod(h-c+B*.5,B)-B*.5;
       vec2 au=(p-uAuxR.xy)/uAuxR.z; vec4 ax=textureLod(uAux,au,0.); vec3 w=vec3(p.x,ax.r,p.y); vec3 e=w-cameraPosition; float d=length(e); vec3 s=normalize(cross(vec3(0.,1.,0.),e)); float sz=(.035+.055*aR.w)*(.45+.75*sqrt(clamp(f,0.,1.)));
       float vis=(f<1.&&fract(aR.x*17.31)<uStorm*1.05&&!extInside(w)&&ax.r>-6.)?1.:0.; vU=uv; vT=f; vC=airLight(w+vec3(0.,.05,0.),e/d,1.)*vis*(1.-f)*smoothstep(7.5,3.,d)*(.8+.9*ax.g)*1.05; gl_Position=vis>0.?projectionMatrix*viewMatrix*vec4(w+s*position.x*sz*1.5+vec3(0.,1.,0.)*(position.y+.42)*sz,1.):vec4(2.,2.,2.,1.); }`,
     fragmentShader:`varying vec2 vU; varying vec3 vC; varying float vT; void main(){ vec2 p=(vU-vec2(.5,.08))*vec2(2.,1.15); float r=length(p),an=atan(p.y,p.x); float c=smoothstep(.12,.0,abs(r-(.35+.5*vT))-.02)*(.35+.65*smoothstep(.35,.95,sin(an*9.+vT*2.)*.5+.5)); c+=.6*smoothstep(.10,.0,abs(p.y)*2.2)*smoothstep(1.,.5,abs(p.x)); gl_FragColor=vec4(vC*c*step(0.,p.y+.06)*smoothstep(1.,.75,r),1.); }`});
    const me=new THREE.Mesh(g,m); me.frustumCulled=false; me.renderOrder=19; group.add(me); }
  // breaking-wave spray against cliffs and reefs
  { const E=emit.map(e=>[e[0],e[1],e[2],e[3],1]); for(const r of reefs) for(const k of [-1.0,-.35,.35]){ const a=Math.atan2(-.78,-.62)+k; E.push([r.x+Math.cos(a)*r.r*1.02,r.z+Math.sin(a)*r.r*1.02,Math.cos(a),Math.sin(a),.55+r.r*.035]); }
    const per=quality==='low'?6:quality==='mid'?11:16,n=E.length*per,g=inst(plane,n),A=new Float32Array(n*4),B=new Float32Array(n*4); let j=0; E.forEach((e,i)=>{ for(let k=0;k<per;k++,j++){ A.set([e[0]+(Math.random()-.5)*3,e[1]+(Math.random()-.5)*3,e[2],e[3]],j*4); B.set([i/E.length+.37*i,Math.random(),Math.random(),e[4]],j*4); } });
    g.setAttribute('aE',new THREE.InstancedBufferAttribute(A,4)); g.setAttribute('aS',new THREE.InstancedBufferAttribute(B,4));
    const m=new THREE.ShaderMaterial({uniforms:EXT,transparent:true,depthWrite:false,fog:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
     vertexShader:'#define EXT_VERT\n'+GLSL_COMMON+LIGHT+`attribute vec4 aE,aS; varying vec2 vU,vN; varying vec4 vC; varying float vA;
      void main(){ float per=6.6+fract(aS.x*7.7)*4.5,tt=uTime/per+aS.x*3.1; float cy=floor(tt); float f=fract(tt)*per-aS.y*.55; float pw=.35+.75*extHash(vec2(cy,aS.x*31.)); pw*=mix(.4,1.,uStorm)*aS.w; float life=2.6+aS.z*1.7; float k=f/life; float on=step(0.,k)*step(k,1.)*step(.12,uStorm);
       vec3 v=vec3(0.,(6.+aS.z*aS.z*12.5)*pw,0.); v.xz=aE.zw*(aS.y-.25)*4.5*pw+vec2(-aE.w,aE.z)*(fract(aS.z*13.7)-.5)*5.*pw; float dr=(1.-exp(-f*.75))/.75; vec3 p=vec3(aE.x,${(-13.6).toFixed(1)},aE.y)+v*dr; p.y-=2.3*f*f*.62; p.xz+=uWind*f*f*1.25; 
       float s=(1.3+3.8*sqrt(max(k,0.)))*(.55+.6*aS.y)*(.5+.6*pw); vec3 e=p-cameraPosition; float d=length(e); vec3 R=normalize(cross(vec3(0.,1.,0.),-e)),U2=normalize(cross(-e,R)); float ro=aS.y*6.28+f*.25*(aS.z-.5); vec2 q=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*position.xy; q.y*=1.18;
       vec3 w=p+(R*q.x+U2*q.y)*s*2.; vU=uv; vN=vec2(aS.y,aS.z)*7.+f*.035; vA=k;
       float al=on*smoothstep(0.,.05,k)*pow(1.-min(k,1.),1.35)*.5*min(1.,pw*1.3)*smoothstep(2.,7.,d); vec3 c=(uAmb*.45+uMoonCol*(.06+.26*pow(max(dot(e/d,uMoonDir),0.),4.))*extShadow(p,uMoonDir)+uFlashCol*uFlash*.11+uBeamCol*extBeamE(p)*.12);
       float T=extFogT(cameraPosition,e/d,d); c=c*T+extSkyBase(vec3(e.x,0.,e.z)/d)*(1.-T); vC=vec4(c,al); gl_Position=on>0.?projectionMatrix*viewMatrix*vec4(w,1.):vec4(2.,2.,2.,1.); }`,
     fragmentShader:`uniform highp sampler2D uNoise; varying vec2 vU,vN; varying vec4 vC; varying float vA; void main(){ vec2 p=vU*2.-1.; float r=dot(p,p); float n=texture(uNoise,vU*.42+vN).r*.55+texture(uNoise,vU*1.35+vN.yx).g*.3+texture(uNoise,vU*3.7+vN.yx).g*.25; float a=smoothstep(1.,.15,r)*smoothstep(.36+vA*.18,.80,n); a=clamp(a*vC.a*1.6,0.,1.); gl_FragColor=vec4(vC.rgb*a*(.65+n*.6),a); }`});
    const me=new THREE.Mesh(g,m); me.frustumCulled=false; me.renderOrder=15; me.name='spray'; group.add(me); }
  return {group,dispose(){ group.traverse(o=>{ if(o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); }}; }
