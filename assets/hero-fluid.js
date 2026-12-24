/* Cover effect: a liquid shape follows the cursor and shows the second photo inside it.
   Fluid simulation adapted from the "Kai Rennard" template by HorizonX (membership commercial license). */
(()=>{
const QUAD_VERT = `#version 300 es
in vec2 p;
uniform vec2 uBoundary; // cells kept at zero velocity on the frame edge
out vec2 uv;
void main(){ vec2 q = p * (1. - uBoundary * 2.); uv = .5 + q * .5; gl_Position = vec4(q, 0., 1.); }`;

const SPLAT_VERT = `#version 300 es
in vec2 p;              // unit quad, -1..1
uniform vec2 center, scale, px;
out vec2 vUv;
void main(){ vUv = p * .5 + .5; gl_Position = vec4(p * .5 * scale * 2. * px + center, 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
`;

const ADVECT = HEAD + `
uniform sampler2D velocity;
uniform float dt, dissipation;
uniform vec2 fboSize;
void main(){
  vec2 ratio = max(fboSize.x, fboSize.y) / fboSize;
  // BFECC advection
  vec2 v0 = texture(velocity, uv).xy;
  vec2 old = uv - v0 * dt * ratio;
  vec2 v1 = texture(velocity, old).xy;
  vec2 err = old + v1 * dt * ratio - uv;
  vec2 mid = uv - err / 2.;
  vec2 v2 = texture(velocity, mid).xy;
  o = vec4(texture(velocity, mid - v2 * dt * ratio).xy * dissipation, 0., 0.);
}`;

const SPLAT = `#version 300 es
precision highp float;
uniform vec2 force;
in vec2 vUv;
out vec4 o;
void main(){
  float d = 1. - min(length((vUv - .5) * 2.), 1.);
  o = vec4(force * d * d, 0., 1.);
}`;

const DIVERGENCE = HEAD + `
uniform sampler2D velocity;
uniform float dt;
uniform vec2 px;
void main(){
  float x0 = texture(velocity, uv - vec2(px.x, 0)).x, x1 = texture(velocity, uv + vec2(px.x, 0)).x;
  float y0 = texture(velocity, uv - vec2(0, px.y)).y, y1 = texture(velocity, uv + vec2(0, px.y)).y;
  o = vec4((x1 - x0 + y1 - y0) / 2. / dt);
}`;

const POISSON = HEAD + `
uniform sampler2D pressure, divergence;
uniform vec2 px;
void main(){
  float p0 = texture(pressure, uv + vec2(px.x * 2., 0)).r, p1 = texture(pressure, uv - vec2(px.x * 2., 0)).r;
  float p2 = texture(pressure, uv + vec2(0, px.y * 2.)).r, p3 = texture(pressure, uv - vec2(0, px.y * 2.)).r;
  o = vec4((p0 + p1 + p2 + p3) / 5. - texture(divergence, uv).r); // 4 + straightness(1)
}`;

const PRESSURE = HEAD + `
uniform sampler2D pressure, velocity;
uniform vec2 px;
uniform float dt;
void main(){
  float p0 = texture(pressure, uv + vec2(px.x, 0)).r, p1 = texture(pressure, uv - vec2(px.x, 0)).r;
  float p2 = texture(pressure, uv + vec2(0, px.y)).r, p3 = texture(pressure, uv - vec2(0, px.y)).r;
  o = vec4(texture(velocity, uv).xy - vec2(p0 - p1, p2 - p3) * .5 * dt, 0., 1.);
}`;

const COMPOSITE=`#version 300 es
precision highp float;
uniform sampler2D uA,uB,uVel;
uniform vec2 uRes,uMouse;
uniform vec4 uRectA,uRectB; // photo boxes, canvas px, origin top-left
uniform float uTime,uAspect,uFull,uPace;
out vec4 o;
vec4 permute(vec4 x){ return mod(((x * 34.) + 1.) * x, 289.); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - .85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1. / 6., 1. / 3.);
  const vec4 D = vec4(0., .5, 1., 2.);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1. - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + 2. * C.xxx;
  vec3 x3 = x0 - 1. + 3. * C.xxx;
  i = mod(i, 289.);
  vec4 p = permute(permute(permute(i.z + vec4(0., i1.z, i2.z, 1.)) + i.y + vec4(0., i1.y, i2.y, 1.)) + i.x + vec4(0., i1.x, i2.x, 1.));
  float n_ = 1. / 7.;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49. * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7. * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1. - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2. + 1.;
  vec4 s1 = floor(b1) * 2. + 1.;
  vec4 sh = -step(h, vec4(0.));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.);
  m = m * m;
  return 42. * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

vec4 photo(sampler2D t,vec4 r,vec2 p){
  vec2 uv=(p-r.xy)/r.zw;
  vec4 c=texture(t,uv);
  return c*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
}
void main(){
  vec2 s=gl_FragCoord.xy/uRes;
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 n0=vec2(s.x*uAspect,s.y),m0=(uMouse*.5+.5)*vec2(uAspect,1.);
  float cur=clamp((1.-distance(m0,n0)*3.)*uPace,-.75,1.);
  float d=.5+snoise(vec3(n0,uTime*.01))*.5;
  float n=.5+snoise(vec3(n0+cur*.15+d*.5,uTime*.1))*.5;
  float g=n*6.,band=step(.5,fract(n*3.));
  float edge=1.-smoothstep(.5,1.25,abs(fract(g+.5)-.5)/max(fwidth(g),1e-4));
  vec2 v=texture(uVel,.025+s*.95).xy;
  float len=length(v);
  float k=1.-clamp(mix(1.,v.x*.5+.5,len),0.,1.);
  float w=max(fwidth(k),1e-4);
  float mask=smoothstep(.1-w,.1+w,k);
  float wipe=s.y+sin(s.x*3.14159)*sin(uFull*3.14159)*.2;
  mask=max(mask,step(1.-wipe,uFull)*step(.001,uFull));
  // inside a full reveal the ice goes back to plain lines, so the page never turns grey
  float tint=mask*(1.-uFull)*mix(.035,.075,band);
  float bg=max(tint,edge*.10);
  vec4 col=vec4(vec3(.08,.09,.10)*bg,bg);
  vec4 ph=mix(photo(uA,uRectA,p),photo(uB,uRectB,p),mask);
  o=ph+col*(1.-ph.a);
}`;
const load=u=>new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=n;i.src=u});
const damp=(x,to,l,ms)=>x+(to-x)*(1-Math.exp(-l*ms));
window.heroFluid=async(hero,cv,a,b,urls)=>{
  const gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false,alpha:true});
  if(!gl||!gl.getExtension('EXT_color_buffer_float'))return null;
  const imgs=await Promise.all(urls.map(load));
  const prog=(vs,fs)=>{
    const P=gl.createProgram();
    for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(P,x)}
    gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
    const c={};return{P,U:n=>n in c?c[n]:c[n]=gl.getUniformLocation(P,n)};
  };
  const A=prog(QUAD_VERT,ADVECT),S=prog(SPLAT_VERT,SPLAT),D=prog(QUAD_VERT,DIVERGENCE),J=prog(QUAD_VERT,POISSON),R=prog(QUAD_VERT,PRESSURE),C=prog(QUAD_VERT,COMPOSITE);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const quad=()=>gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  const wrap=()=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)};
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const tex=imgs.map(i=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);wrap();return t});
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const RES=.1,DT=.014,CUR=18;
  let W=0,H=0,fw=0,fh=0,px=[0,0],F=null,boxes=[],dpr=Math.min(devicePixelRatio||1,1.5);
  const fbo=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,fw,fh,0,gl.RGBA,gl.HALF_FLOAT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);wrap();
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return{t,f}};
  const size=()=>{
    W=cv.clientWidth;H=cv.clientHeight;if(!W||!H)return;
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    const pl=a.offsetParent,L=b.offsetParent;
    boxes=[[pl.offsetLeft+a.offsetLeft,pl.offsetTop+a.offsetTop,a.offsetWidth,a.offsetHeight],[pl.offsetLeft+L.offsetLeft+b.offsetLeft,pl.offsetTop+L.offsetTop+b.offsetTop,b.offsetWidth,b.offsetHeight]];
    const x=Math.max(8,Math.round(RES*W)),y=Math.max(8,Math.round(RES*H));
    if(F&&x===fw&&y===fh)return;
    if(F)F.forEach(q=>{gl.deleteTexture(q.t);gl.deleteFramebuffer(q.f)});
    fw=x;fh=y;px=[1/(1100*RES),fw/fh/(1100*RES)];F=[0,0,0,0,0].map(fbo); // vel0 vel1 div p0 p1
  };
  size();new ResizeObserver(size).observe(hero);
  const bind=(u,t)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t)};
  const to=f=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f?f.f:null);f?gl.viewport(0,0,fw,fh):gl.viewport(0,0,cv.width,cv.height)};
  const use=(q,v={})=>{gl.useProgram(q.P);gl.uniform2f(q.U('uBoundary'),...px);gl.uniform2f(q.U('px'),...px);gl.uniform1f(q.U('dt'),DT);for(const k in v)gl.uniform1i(q.U(k),v[k])};
  const ptr={x:0,y:0,set:false},co=[0,0],old=[0,0];let idle=true,idle0=-1,timer=0;
  const move=(x,y)=>{
    const r=cv.getBoundingClientRect();if(y<r.top||y>r.bottom)return;
    ptr.x=(x-r.left)/r.width*2-1;ptr.y=1-(y-r.top)/r.height*2;
    if(!ptr.set||idle){old[0]=ptr.x;old[1]=ptr.y}
    ptr.set=true;co[0]=ptr.x;co[1]=ptr.y;idle=false;idle0=-1;clearTimeout(timer);timer=setTimeout(()=>idle=true,2500);
  };
  addEventListener('pointermove',e=>move(e.clientX,e.clientY),{passive:true});
  addEventListener('touchmove',e=>{if(e.touches.length===1)move(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
  const io=t=>t<.5?2*t*t:1-(2-2*t)**2/2;
  const sweep=t=>{ // resting: glide over the player and back, then pause
    const c=t%9.5;let q=0,z=0;
    if(c<2.5){z=c/2.5;q=io(z)}else if(c<4)q=z=1;else if(c<6.5){z=1-(c-4)/2.5;q=1-io((c-4)/2.5)}
    const [l,tp,w,h]=boxes[0],cx=(l+w*.45)/W*2-1,cy=1-(tp+h*.42)/H*2;
    return[cx-Math.cos(q*Math.PI*4)*w/W*.62,cy+Math.cos(z*Math.PI)*h/H*.5];
  };
  const step=()=>{
    if(idle&&!calm){const n=performance.now(),st=idle0<0;if(st)idle0=n;[co[0],co[1]]=sweep((n-idle0)/1000);if(st){old[0]=co[0];old[1]=co[1]}}
    let dx=co[0]-old[0],dy=co[1]-old[1];old[0]=co[0];old[1]=co[1];
    if(Math.hypot(dx,dy)>.6)dx=dy=0;
    gl.disable(gl.BLEND);
    use(A,{velocity:0});gl.uniform2f(A.U('fboSize'),fw,fh);gl.uniform1f(A.U('dissipation'),.96);to(F[1]);bind(0,F[0].t);quad();
    use(S);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    const ex=CUR*px[0]+px[0]*2,ey=Math.min(.9,CUR*px[1]+px[1]*2),cl=(v,e)=>Math.min(Math.max(v,e-1),1-e);
    gl.uniform2f(S.U('force'),dx*25,dy*25);gl.uniform2f(S.U('center'),cl(co[0],ex),cl(co[1],ey));gl.uniform2f(S.U('scale'),CUR,CUR);quad();gl.disable(gl.BLEND);
    use(D,{velocity:0});to(F[2]);bind(0,F[1].t);quad();
    use(J,{pressure:0,divergence:1});bind(1,F[2].t);
    for(let i=0;i<4;i++){to(F[i%2?3:4]);bind(0,F[i%2?4:3].t);quad()}
    use(R,{pressure:0,velocity:1});to(F[0]);bind(0,F[3].t);bind(1,F[1].t);quad();
  };
  let sx=0,sy=0,full=0,goal=0,seen=true,on=false,last=0,acc=0,T=0,ex=0,ey=0,pace=0,lx=0,ly=0,n=0,sum=0;
  const frame=now=>{
    if(!seen){on=false;return}
    const raw=now-last,ms=Math.min(raw,100);last=now;if(!calm)T+=ms/1000;
    // slow graphics: draw fewer pixels instead of dropping frames
    if(raw<400){sum+=raw;if(++n===45){if(sum/n>24&&dpr>.75){dpr=Math.max(.75,dpr-.25);size()}n=sum=0}}
    acc+=ms;if(acc>=1000/61){step();acc%=1000/60}
    ex=damp(ex,ptr.x,.025,ms);ey=damp(ey,ptr.y,.025,ms);
    pace=damp(pace,Math.hypot(ptr.x-lx,ptr.y-ly),.01,ms);lx=ptr.x;ly=ptr.y;
    full=calm?goal:goal>full?Math.min(goal,full+ms/800):Math.max(goal,full-ms/650);
    // depth: the player drifts a few pixels against the cursor while the lettering stays put
    if(!calm){const k=Math.min(14,W*.012);sx=damp(sx,ptr.set?-ptr.x*k:0,.004,ms);sy=damp(sy,ptr.set?ptr.y*k*.5:0,.004,ms)}
    const e=full*full*(3-2*full);
    gl.useProgram(C.P);to(null);gl.clear(gl.COLOR_BUFFER_BIT);
    bind(0,tex[0]);bind(1,tex[1]);bind(2,F[0].t);
    gl.uniform1i(C.U('uA'),0);gl.uniform1i(C.U('uB'),1);gl.uniform1i(C.U('uVel'),2);
    gl.uniform2f(C.U('uBoundary'),0,0);gl.uniform2f(C.U('uRes'),cv.width,cv.height);
    ['uRectA','uRectB'].forEach((u,i)=>gl.uniform4f(C.U(u),...boxes[i].map((v,j)=>(v+(j?j===1?sy:0:sx))*cv.width/W)));
    gl.uniform1f(C.U('uTime'),T);gl.uniform1f(C.U('uAspect'),W/H);gl.uniform1f(C.U('uFull'),e);gl.uniform1f(C.U('uPace'),pace*4);gl.uniform2f(C.U('uMouse'),ex,ey);
    quad();requestAnimationFrame(frame);
  };
  const go=()=>{if(!on&&seen){on=true;last=performance.now();requestAnimationFrame(frame)}};
  new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;go()}).observe(hero);
  cv.addEventListener('webglcontextlost',()=>{seen=false;hero.classList.remove('fluid')});
  go();
  return{full:v=>goal=v?1:0,dpr:()=>dpr};
};
})();
