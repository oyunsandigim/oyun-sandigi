// HDR post chain: MSAA scene -> SSAO (contact) -> volumetric light -> bloom pyramid -> grade (AgX, grain, CA, vignette, drops, DOF)
import * as THREE from 'three';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const NOISE = 'float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }';
export class Post {
  constructor(r, q) {
    this.r = r; this.q = q; this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    const M = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
    this.down = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(60.)); return c; }
      void main(){ vec3 a=s(vec2(-1.,-1.)),b=s(vec2(1.,-1.)),c=s(vec2(-1.,1.)),d=s(vec2(1.,1.)),e=s(vec2(0.));
        if(first>.5){ float wa=1./(1.+max(a.r,max(a.g,a.b))),wb=1./(1.+max(b.r,max(b.g,b.b))),wc=1./(1.+max(c.r,max(c.g,c.b))),wd=1./(1.+max(d.r,max(d.g,d.b))),we=1./(1.+max(e.r,max(e.g,e.b)));
          gl_FragColor=vec4((a*wa+b*wb+c*wc+d*wd+e*we)/(wa+wb+wc+wd+we),1.); }
        else gl_FragColor=vec4((a+b+c+d)*.2+e*.2,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float k;
      void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.)/16.; c+=texture2D(t,v+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(c*k,1.); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.ao = M(`varying vec2 v; uniform sampler2D d; uniform mat4 ip, p; uniform vec2 px; ${NOISE}
      vec3 P(vec2 u){ float z=texture2D(d,u).r; vec4 q=ip*vec4(vec3(u,z)*2.-1.,1.); return q.xyz/q.w; }
      void main(){ float z=texture2D(d,v).r; if(z>=.99999){ gl_FragColor=vec4(1.); return; }
        vec3 o=P(v); vec3 l=o-P(v-vec2(px.x,0.)), r=P(v+vec2(px.x,0.))-o, b=o-P(v-vec2(0.,px.y)), t=P(v+vec2(0.,px.y))-o;
        vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r, abs(b.z)<abs(t.z)?b:t));
        float R=.32, ph=ign(gl_FragCoord.xy)*6.283, a=0.; float sc=R*p[1][1]/max(-o.z,.2)*.5; sc=min(sc,.22);
        for(int i=0;i<10;i++){ float f=(float(i)+.5)/10.; float an=ph+float(i)*2.39996; vec2 of=vec2(cos(an)*p[0][0]/p[1][1],sin(an))*sc*f; vec3 s=P(v+of)-o; float dd=dot(s,s); a+=max(dot(s,n)-.012-.004*-o.z*.3,0.)/(dd+.004)*max(1.-dd/(R*R),0.); }
        gl_FragColor=vec4(clamp(1.-a*.035*R*3.,0.,1.)); }`, { d: { value: null }, ip: { value: new THREE.Matrix4() }, p: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() } });
    // volumetric spot (torch) + lamp glow, ray-marched at low res
    this.vol = M(`varying vec2 v; uniform sampler2D d; uniform mat4 ip, iv; uniform vec3 cp; uniform vec3 sp, sd, sc; uniform float sca, scb, dens, tm; uniform vec4 gp[4]; uniform vec3 gc[4]; ${NOISE}
      float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ float z=texture2D(d,v).r; vec4 q=ip*vec4(vec3(v,z)*2.-1.,1.); vec3 vp=q.xyz/q.w; vec3 wp=(iv*vec4(vp,1.)).xyz; vec3 rd=wp-cp; float L=length(rd); rd/=L; L=min(L,14.);
        vec3 acc=vec3(0.); float j=ign(gl_FragCoord.xy); const int N=${q.volSteps};
        for(int i=0;i<N;i++){ float f=(float(i)+j)/float(N); float t=L*f*f; float dt=L*(2.*f)/float(N); vec3 p=cp+rd*t; vec3 l=p-sp; float ld=length(l); float c=dot(l/ld,sd);
          float a=smoothstep(scb,sca,c)/(1.+ld*ld*.35); float dn=.45+.9*n3(p*1.7+vec3(tm*.12,-tm*.05,tm*.07)); acc+=sc*a*dn*dt; }
        // analytic glow around lamps
        for(int i=0;i<4;i++){ if(gp[i].w<=0.) continue; vec3 o=cp-gp[i].xyz; float b=dot(o,rd), c=dot(o,o), h=sqrt(max(c-b*b,1e-4)); float g=(atan((L+b)/h)-atan(b/h))/h; acc+=gc[i]*g*gp[i].w; }
        gl_FragColor=vec4(acc*dens,1.); }`,
      { d: { value: null }, ip: { value: new THREE.Matrix4() }, iv: { value: new THREE.Matrix4() }, cp: { value: new THREE.Vector3() }, sp: { value: new THREE.Vector3() }, sd: { value: new THREE.Vector3(0, 0, -1) }, sc: { value: new THREE.Color(0, 0, 0) }, sca: { value: .97 }, scb: { value: .8 }, dens: { value: .02 }, tm: { value: 0 }, gp: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, gc: { value: Array.from({ length: 4 }, () => new THREE.Color(0, 0, 0)) } });
    this.blur = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec4 c=vec4(0.); for(int x=-2;x<2;x++) for(int y=-2;y<2;y++) c+=texture2D(t,v+(vec2(x,y)+.5)*px); gl_FragColor=c/16.; }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.fin = M(`varying vec2 v; uniform sampler2D t, b, ao, vl, dp; uniform float ex, tm, grain, bloomK, ca, vig, fade, dofK, dofF, wetL, aoK, desat, warm, near, far; uniform vec2 res; uniform vec3 tint; ${NOISE}
      float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 agx(vec3 c){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
        c=A*c; c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.); vec3 x2=c*c,x4=x2*x2; return 15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232; }
      vec3 agxE(vec3 c){ const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return B*c; }
      float lz(vec2 u){ float z=texture2D(dp,u).r*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
      vec2 drop(vec2 u, float s, float sp){ vec2 g=u*s; g.y+=tm*sp; vec2 i=floor(g), f=fract(g)-.5; float h=h1(i); if(h<.72) return vec2(0.); vec2 c=(vec2(h1(i+3.1),h1(i+7.7))-.5)*.5; vec2 d=f-c; float r=.06+.12*h1(i+1.7); float l=length(d*vec2(1.,.8)); float life=fract(tm*.11+h*9.); return d*smoothstep(r,r*.3,l)*smoothstep(1.,.6,life)*3.; }
      void main(){ vec2 u=v; if(wetL>0.){ vec2 a=vec2(res.x/res.y,1.); u+=(drop(v*a,9.,.0)+drop(v*a+4.,17.,.02))*wetL*.05; }
        vec2 c=(u-.5); float r2=dot(c,c); vec2 o=c*r2*ca; vec3 col;
        if(dofK>0.){ float z=lz(u); float coc=clamp(abs(1./z-1./dofF)*dofK,0.,1.); col=vec3(0.); float W=0.; float rr=ign(gl_FragCoord.xy)*6.283; for(int i=0;i<22;i++){ float f=sqrt((float(i)+.5)/22.); float a=rr+float(i)*2.39996; vec2 of=vec2(cos(a)*res.y/res.x,sin(a))*f*coc*.018; vec2 q=u+of; float zz=lz(q); float cc=clamp(abs(1./zz-1./dofF)*dofK,0.,1.); float w=zz<z?max(cc,.05):1.; w=mix(w,1.,step(z,zz)); col+=min(texture2D(t,q).rgb,vec3(30.))*w; W+=w; } col/=W; }
        else col=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b);
        float aoV=mix(1.,texture2D(ao,u).r,aoK); col*=aoV;
        col+=texture2D(vl,u).rgb; col=mix(col,texture2D(b,u).rgb,bloomK);
        col*=ex; col*=mix(1.,smoothstep(1.15,.25,length(c*vec2(1.05,1.))*1.25),vig); 
        float L=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(L),col,1.-desat); 
        // night vision: shadows drift to blue
        col=mix(col*mix(vec3(1.),vec3(.78,.95,1.25),.55*smoothstep(.12,.0,L)),col,warm);
        col=agx(col); col=pow(max(col,0.),vec3(1.18)); { float l2=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l2),col,1.16); } col=agxE(col);
        col=clamp(col,0.,1.); col=pow(col,vec3(2.2)); col=mix(col,tint,0.); 
        float g=h1(gl_FragCoord.xy+fract(tm*7.13)*911.)+h1(gl_FragCoord.xy*1.31+fract(tm*3.7)*477.)-1.; vec3 sr=pow(col,vec3(1./2.2)); sr+=g*grain*(.35+.65*(1.-sr)); gl_FragColor=vec4(clamp(sr,0.,1.)*fade,1.); }`,
      { t: { value: null }, b: { value: null }, ao: { value: null }, vl: { value: null }, dp: { value: null }, ex: { value: 1 }, tm: { value: 0 }, grain: { value: .035 }, bloomK: { value: .06 }, ca: { value: .006 }, vig: { value: .8 }, fade: { value: 1 }, dofK: { value: 0 }, dofF: { value: 1 }, wetL: { value: 0 }, aoK: { value: .8 }, desat: { value: .06 }, warm: { value: 0 }, near: { value: .03 }, far: { value: 3000 }, res: { value: new THREE.Vector2() }, tint: { value: new THREE.Color() } });
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true; this.blk = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.blk.needsUpdate = true;
  }
  size(w, h) {
    const T = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.rts?.forEach(t => t.dispose()); this.w = w; this.h = h;
    this.scene = T(w, h, { depthBuffer: true, samples: this.q.msaa }); this.scene.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.scene.depthTexture.format = THREE.DepthFormat;
    this.pyr = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6 && b > 6; i++, a /= 2, b /= 2) this.pyr.push(T(a, b));
    const O = { type: THREE.UnsignedByteType }; this.aoA = T(w / 2, h / 2, O); this.aoB = T(w / 2, h / 2, O); const vs = this.q.volScale; this.vA = T(w / vs, h / vs); this.vB = T(w / vs, h / vs);
    this.rts = [this.scene, ...this.pyr, this.aoA, this.aoB, this.vA, this.vB]; this.fin.uniforms.res.value.set(w, h);
  }
  pass(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.quad, this.cam); }
  render(scene, camera, t) {
    const r = this.r, D = this.scene.depthTexture; r.autoClear = true; r.setRenderTarget(this.scene); r.clear(); r.render(scene, camera); r.autoClear = false;
    if (this.q.ao && !this.noAO && !this.offAO) {
      const u = this.ao.uniforms; u.d.value = D; u.ip.value.copy(camera.projectionMatrixInverse); u.p.value.copy(camera.projectionMatrix); u.px.value.set(1 / this.w, 1 / this.h); this.pass(this.ao, this.aoA);
      this.blur.uniforms.t.value = this.aoA.texture; this.blur.uniforms.px.value.set(2 / this.w, 2 / this.h); this.pass(this.blur, this.aoB); this.fin.uniforms.ao.value = this.aoB.texture;
    } else this.fin.uniforms.ao.value = this.white;
    { const u = this.vol.uniforms; u.d.value = D; u.ip.value.copy(camera.projectionMatrixInverse); u.iv.value.copy(camera.matrixWorld); u.cp.value.setFromMatrixPosition(camera.matrixWorld); u.tm.value = t; this.pass(this.vol, this.vA); this.blur.uniforms.t.value = this.vA.texture; this.blur.uniforms.px.value.set(1 / this.vA.width, 1 / this.vA.height); this.pass(this.blur, this.vB); this.fin.uniforms.vl.value = this.vB.texture; }
    let src = this.scene; this.pyr.forEach((p, i) => { this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.down.uniforms.first.value = i ? 0 : 1; this.pass(this.down, p); src = p; });
    for (let i = this.pyr.length - 1; i > 0; i--) { const s = this.pyr[i]; this.up.uniforms.t.value = s.texture; this.up.uniforms.px.value.set(1 / s.width, 1 / s.height); this.up.uniforms.k.value = .85; this.pass(this.up, this.pyr[i - 1]); }
    const f = this.fin.uniforms; f.t.value = this.scene.texture; f.b.value = this.pyr[0].texture; f.dp.value = D; f.tm.value = t % 1000; f.near.value = camera.near; f.far.value = camera.far; this.pass(this.fin, null); r.autoClear = true;
  }
}
