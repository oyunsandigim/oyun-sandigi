import * as THREE from 'three';
import {EXT,GLSL_COMMON,pass,passMat,target} from './ext.js';
const CLOUDS=/* glsl */`
uniform float uBolt,uBoltSeed;
float cl(vec2 p,out float hi){ vec2 w=uWind*uTime; vec2 q=texture(uNoise,p*.045+w*.0011).rg-.5;
  float a=texture(uNoise,p*.052+q*.16+w*.0023).b, b=texture(uNoise,p*.17+q*.42+w*.0046).r, c=texture(uNoise,p*.47-q*.5+w*.008).g; hi=c;
  return a*.62+b*.42+(c-.5)*.24; }
vec3 skyFull(vec3 d,bool bolt){
  vec3 base=extSkyBase(d); if(d.y<-.02) return base;
  float up=max(d.y,0.); vec2 p=d.xz/(up+.13)*1.55; float h1,h2;
  float n=cl(p,h1); float dn=smoothstep(.40,.86,n+.08*uStorm);
  vec2 md=normalize(uMoonDir.xz/(uMoonDir.y+.13)*1.55-p+1e-4); float n2=cl(p+md*.45,h2); float relief=clamp((n-n2)*3.2+.5,0.,1.6);
  // fast low scud
  vec2 w=uWind*uTime; vec2 pl=d.xz/(up+.06); float s=texture(uNoise,pl*.075+w*.0062+q_(pl)).r; s=smoothstep(.5,.83,s+.10*uStorm)*.85;
  float m=max(dot(d,uMoonDir),0.); float T=exp(-dn*5.2)*(1.-s*.8);
  vec3 col=mix(vec3(.0035,.0048,.0078),base*.62,smoothstep(.55,.0,up)*.6);
  col+=uMoonCol*T*(.028*pow(m,5.)+.11*pow(m,42.)+.35*pow(m,420.));                       // glow around / through gaps
  col+=uMoonCol*(1.-T)*exp(-dn*1.5)*relief*(.011+.05*pow(m,9.)+.10*pow(m,60.))*(1.-s*.7);     // silver linings
  col+=vec3(.0105,.0135,.0185)*(.25+relief*.9)*(1.-.55*dn)*(1.-s*.5);
  col=mix(col,vec3(.0052,.0066,.0092)+uMoonCol*.012*pow(m,8.),s*.75);
  float disc=smoothstep(.99972,.99981,dot(d,uMoonDir)); col+=vec3(1.,.97,.9)*disc*7.*pow(T,1.3)*(.75+.5*texture(uNoise,d.xy*9.).r);
  float st=step(.9972,extHash(floor(d.xz/(up+.2)*210.))); col+=vec3(.5,.55,.7)*st*pow(T,3.)*.16*(1.-pow(m,8.));
  if(uFlash>.001){ float a=dot(d,normalize(uFlashDir)); vec2 fh=normalize(uFlashDir.xz),dh=normalize(d.xz+1e-5); float az=1.-dot(fh,dh);
    float core=exp(-(1.-a)*16.),wide=exp(-(1.-a)*2.6); float lum=(core*1.5+wide*.42+.045)*mix(.35,1.5,clamp(n*1.5-.35+(relief-.5)*.5,0.,1.))*(1.-s*.55);
    col+=uFlashCol*uFlash*lum*.055*vec3(.92,.96,1.12);
    if(bolt&&uBolt>.01&&up<.62){ float x=atan(dh.x*fh.y-dh.y*fh.x,dot(dh,fh)); float y=up*9.; float jag=0.,am=.05; vec2 r=vec2(uBoltSeed*3.71,uBoltSeed*7.3);
      for(int i=0;i<5;i++){ float k=y*exp2(float(i))*.55+r.x*float(i+1); float i0=floor(k); jag+=am*(mix(extHash(vec2(i0,r.y)),extHash(vec2(i0+1.,r.y)),fract(k))-.5); am*=.56; }
      float dx=abs(x-jag); float bl=.0011/(dx+.0006); bl=bl*bl; float br=0.; { float yb=y-2.1; if(yb<0.){ float k=yb*1.7; float j2=jag+yb*-.045+.03*(extHash(vec2(floor(k*3.),r.x))-.5); br=pow(.0006/(abs(x-j2)+.0007),2.)*smoothstep(-2.4,0.,yb); } }
      col+=vec3(.82,.88,1.15)*(min(bl,3.)*11.+min(br,1.)*7.+.10*exp(-dx*38.))*uBolt*smoothstep(.62,.35,up)*(1.-s*.4); } }
  if(uDawn>.001){ vec3 q=base; float sg=max(dot(d,uSunDir),0.); vec2 pc=d.xz/(up+.10); float ci=texture(uNoise,pc*vec2(.05,.13)+w*.0007+q_(pc*.4)*.5).r*.6+texture(uNoise,pc*vec2(.17,.41)+w*.001).g*.4; ci=smoothstep(.46,.78,ci)*smoothstep(.02,.16,up);
    float lo=smoothstep(.55,.92,n)*smoothstep(.0,.10,up); vec3 lit=mix(vec3(.50,.36,.42),vec3(1.9,.88,.42),pow(sg,2.)); q=mix(q,lit*.75,ci*.62); q=mix(q,mix(vec3(.17,.17,.25),lit,clamp(relief-.35,0.,1.)*.8),lo*.72);
    float ds=smoothstep(.99990,.99995,dot(d,uSunDir)); q+=vec3(26.,13.,5.)*ds*(1.-lo); col=mix(col,q,smoothstep(0.,1.,uDawn)); }
  col=mix(col,base,exp(-up*17.)*mix(1.,.8,uDawn)); return col; }
`.replace('vec3 skyFull','vec2 q_(vec2 p){ return (texture(uNoise,p*.031).gr-.5)*.22; }\nvec3 skyFull');
export function createSky({renderer,quality}){
  const w=quality==='low'?128:256, rt=target(w,w/2,{wrapT:THREE.ClampToEdgeWrapping});
  const env=passMat(EXT_NO_SKY(),GLSL_COMMON+CLOUDS+`void main(){ float a=(vUv.x-.5)*6.2831853,e=(vUv.y-.5)*3.14159265; vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)); if(d.y<0.)d.y*=-.3; gl_FragColor=vec4(min(skyFull(normalize(d),false),vec3(30.)),1.); }`);
  const mat=new THREE.ShaderMaterial({uniforms:EXT,side:THREE.BackSide,depthWrite:false,depthTest:true,fog:false,
    vertexShader:'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*400.,1.); gl_Position=p.xyww; gl_Position.z=p.w*.99999; }',
    fragmentShader:GLSL_COMMON+CLOUDS+`varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyFull(d,true); float T=extFogT(cameraPosition,d,6000.);
      gl_FragColor=vec4(c+extBeamScatter(cameraPosition,d,1400.),1.); }`});
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),mat); mesh.frustumCulled=false; mesh.renderOrder=-5; mesh.name='sky';
  EXT.uSkyTex.value=rt.texture; let n=0;
  return {mesh,update(){ if(quality!=='low'||n++%3===0||EXT.uFlash.value>.01) pass(renderer,env,rt); },dispose(){rt.dispose();mat.dispose();env.dispose();}}; }
function EXT_NO_SKY(){ const u={...EXT}; u.uSkyTex={value:null}; return u; }
