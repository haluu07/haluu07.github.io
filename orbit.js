// Three closed curves swept with a fluted section. UVs run along and around each tube.
function orbits(isMoving){
 const root=document.querySelector('#orbit'), canvas=root.querySelector('canvas')
 const handle=document.querySelector('#ignite'), home=document.querySelector('#home')
 const vertex=`#version 300 es
 precision highp float;
 in vec2 uv;
 out vec3 world,normal,across;
 out float ao;
 out vec2 param;
 uniform vec3 angles;
 uniform float time,zoom;
 uniform int shape;
 uniform vec2 aspect;
 const float tau=6.283185307;
 mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec3 path(float a){
   if(shape==0)return vec3(.245*(sin(a)+2.*sin(2.*a)),.245*(cos(a)-2.*cos(2.*a)),.329*sin(3.*a));
   if(shape==1)return vec3(.678*cos(a)*(1.+.10*sin(a)*sin(a)),.402*sin(2.*a),.385*sin(a));
   float r=.622+.038*cos(4.*a);
   return vec3(r*cos(a),r*sin(a),.105*sin(4.*a));
 }
 vec3 surface(vec2 v){
   float a=v.x;
   vec3 p=path(a);
   vec3 tangent=normalize(path(a+.002)-path(a-.002));
   vec3 u=normalize(cross(tangent,vec3(0,0,1)));
   vec3 w=cross(tangent,u);
   float phase=(shape==0?1.5:2.5)*a+time*.28;
   vec2 section=vec2(cos(v.y),sin(v.y));
   vec2 radii=(shape==0?vec2(.229,.196):shape==1?vec2(.186,.142):vec2(.206,.147));
   section=rotate(phase)*(radii*(rotate(-phase)*section));
   return p+u*section.x+w*section.y;
 }
 vec3 spin(vec3 p){
   p.yz=rotate(angles.x)*p.yz;
   p.xz=rotate(angles.y)*p.xz;
   p.xy=rotate(angles.z)*p.xy;
   return p;
 }
 void main(){
   param=uv;
   vec3 p=surface(uv);
   vec2 d=vec2(.003,0.);
   vec3 tu=surface(uv+d)-surface(uv-d), tv=surface(uv+d.yx)-surface(uv-d.yx);
   vec3 n=normalize(cross(tv,tu));
   float shadow=0.;
   for(int i=0;i<24;i++){
     vec3 delta=path(tau*float(i)/24.)-p;
     float ds=dot(delta,delta);
     shadow+=max(dot(n,delta)+.06,0.)/(.059+ds*ds);
   }
   ao=exp(-.034*shadow);
   normal=spin(n);
   across=spin(normalize(tv));
   world=spin(p);
   float w=1.-world.z*.145;
   gl_Position=vec4(world.xy*aspect*zoom,-world.z*.58,w);
 }`
 const fragment=`#version 300 es
 precision highp float;
 in vec3 world,normal,across;
 in vec2 param;
 in float ao;
 out vec4 color;
 uniform float time;
 uniform int shape;
 float sat(float x){return clamp(x,0.,1.);}
 float stripe(float a,float width){a/=width;return exp(-a*a);}
 vec3 studio(vec3 r){
   float x=r.x,y=r.y,z=r.z;
   float band=y+.32*x+.18*z;
   vec3 light=vec3(.036,.028,.11);
   light+=vec3(.26,.3,.76)*smoothstep(.08,.68,band);
   light+=vec3(1.,.98,1.)*(1.08*stripe(band-.68,.19)+.58*stripe(band-.53,.032));
   light+=vec3(.46,.58,1.)*stripe(band+.74,.16);
   light+=vec3(.68,.97,1.)*stripe(x-.33*z+.78,.11);
   light+=vec3(.88,.79,1.)*stripe(x+.18*y-.7,.044);
   light+=vec3(.87,.52,1.)*stripe(y-.73*x+.12,.17)*smoothstep(-.1,.8,x);
   return light;
 }
 void main(){
   vec3 v=normalize(vec3(0.,0.,6.9)-world);
   vec3 n=normalize(normal);
   vec3 t=normalize(across);
   float u=param.x, b=param.y;
   float flutes=b*38.+u*10.+2.2*sin(3.*u+time*.54)+time*1.05;
   float detail=1.-smoothstep(1.45,4.,fwidth(flutes));
   float wave=sin(flutes)*detail;
   float ridges=.5+.5*cos(flutes)*detail;
   float fres=1.-sat(dot(n,v));
   vec3 bevel=normalize(n+.128*wave*t);
   vec3 r=reflect(-v,bevel);
   vec3 smoothR=reflect(-v,n);
   float light=sat(.45+.33*n.y-.32*n.x+.15*world.z);
   float shift=sin(b*2.+2.*u+time*.45)*.5+.5;
   vec3 base=mix(vec3(.004,.008,.155),vec3(.012,.192,1.),light);
   base=mix(base,vec3(.376,.052,.98),.48*shift);
   base=mix(base,vec3(.32,.645,1.),pow(light,3.));
   float pearl=smoothstep(.3,.92,light)*.68+.22*shift;
   vec3 env=mix(studio(r),studio(smoothR),.33);
   float rim=pow(fres,2.);
   vec3 radiance=base*(.6+.35*ridges)+env*(.047+.46*rim+.44*pearl);
   radiance+=vec3(.058,.41,1.)*pow(ridges,3.)*(.19+fres*.75);
   radiance*=mix(.10,1.06,ao)*(.85+.18*world.z);
   radiance+=vec3(.85,.92,1.)*(pow(fres,4.)*.66+pow(ridges,18.)*.18*ao);
   radiance+=vec3(1.,.56,.32)*.62*stripe(fres-.68,.097)*shift*ao;
   radiance+=vec3(.16,.88,1.)*.44*stripe(fres-.53,.072)*ao;
   radiance+=vec3(.14,.65,1.)*stripe(r.x+.38*r.y-.24,.064)*pearl*.54*ao;
   vec3 knee=max(radiance-.76,0.);
   radiance=min(vec3(.76),radiance)+.24*(1.-exp(-knee*4.17));
   color=vec4(radiance,1.);
 }`
 let gl,program,locations,count,started=false
 // Keep the poster on screen until the GPU is ready. Direct links below the
 // hero don't need to start a WebGL context at all.
 async function setup(){
  started=true
  gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!gl)return
  const parallel=gl.getExtension('KHR_parallel_shader_compile')
  const candidate=gl.createProgram()
  program=candidate
  for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(kind)
   gl.shaderSource(shader,src);gl.compileShader(shader)
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  while(parallel&&!gl.isContextLost()&&candidate===program&&!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)){
   await new Promise(requestAnimationFrame)
  }
  if(candidate!==program||gl.isContextLost()||!gl.getProgramParameter(program,gl.LINK_STATUS))return
  gl.useProgram(program)
  const steps=240,sides=72,grid=[],indices=[]
  for(let i=0;i<=steps;i++)for(let j=0;j<=sides;j++){
   grid.push(i*Math.PI*2/steps,j*Math.PI*2/sides)
   if(i<steps&&j<sides){
    const a=i*(sides+1)+j,b=a+sides+1
    indices.push(a,b,a+1,b,b+1,a+1)
   }
  }
  count=indices.length
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(grid),gl.STATIC_DRAW)
  const index=gl.getAttribLocation(program,'uv')
  gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,2,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  locations=Object.fromEntries(['time','shape','angles','aspect','zoom'].map(k=>[k,gl.getUniformLocation(program,k)]))
  gl.enable(gl.DEPTH_TEST)
  ok=true
  resize()
 }
 let ok=false,shape=0,requested=0,elapsed=0,visible=false,frame,last=0
 let yaw=0,pitch=0,tx=0,ty=0,dx=0,dy=0,spin=0,drag=null,transition=0,scroll=0
 const poses=[[.04,-.08,.45,.968],[-.29,.13,.55,1.016],[.27,.28,-.32,1.085]]
 const countLabel=root.querySelector('output')
 const poster=root.querySelector('.poster')
 function label(){
  countLabel.textContent='0'+(shape+1)
  handle.setAttribute('aria-label',ok?t('Kéo để xoay mô hình hoặc dùng mũi tên trái, phải để đổi hình','Drag to rotate or use the left and right arrows to switch shapes'):t('Đổi hình','Next shape'))
  root.dataset.shape=shape
  poster.style.backgroundPosition=(50*shape)+'% center'
 }
 function draw(){
  if(!ok||!canvas.width||!canvas.height)return
  const [a,b,c,zoom]=poses[shape],k=Math.min(canvas.width/1.15,canvas.height)
  const twist=Math.sin(transition*Math.PI)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform1i(locations.shape,shape);gl.uniform1f(locations.time,elapsed)
  gl.uniform3f(locations.angles,a+pitch+.24*Math.sin(elapsed*.53)+.42*scroll,b+yaw+.32*Math.sin(elapsed*.42)+spin+transition*6.283185,c+.18*Math.sin(elapsed*.31)+scroll*.36)
  gl.uniform2f(locations.aspect,k/canvas.width,k/canvas.height)
  gl.uniform1f(locations.zoom,zoom*(1.-.97*twist*twist))
  gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
 }
 function tick(ms){
  frame=0
  if(!visible||document.hidden||!isMoving())return
  const delta=Math.min(.05,(ms-last)/1000)
  if(delta>=(canvas.width<960 ? .031 : .016)){
   last=ms
   if(!drag)elapsed+=delta
   const k=1-Math.exp(-delta*7)
   yaw+=(tx+dx-yaw)*k;pitch+=(ty+dy-pitch)*k
   spin*=Math.exp(-delta*3.6)
   if(transition){
    transition+=delta*1.41
    if(transition>=.5&&requested!==shape){shape=requested;tx=ty=yaw=pitch=0;label()}
    if(transition>=1)transition=0
   }
   scroll=Math.min(1,Math.max(0,-home.getBoundingClientRect().y/home.offsetHeight))
   draw()
  }
  frame=requestAnimationFrame(tick)
 }
 function restart(){
  cancelAnimationFrame(frame)
  if((!isMoving()||!ok)&&(transition||spin)){spin=transition=0;shape=requested;label()}
  if(!visible||document.hidden)return
  if(!started){setup();return}
  if(!ok)return
  draw()
  if(isMoving())frame=requestAnimationFrame(tick)
 }
 function resize(){
  const dpr=Math.min(devicePixelRatio,1.85,1420/Math.max(1,canvas.clientWidth))
  canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr)
  if(ok)gl.viewport(0,0,canvas.width,canvas.height)
  root.classList.toggle('rendered',ok)
  label()
  restart()
 }
 function step(direction){
  requested=(requested+direction+3)%3
  if(isMoving()&&ok){transition=.001;restart()}
  else{shape=requested;tx=ty=yaw=pitch=0;label();draw()}
 }
 root.querySelector('.prev').onclick=()=>step(-1)
 root.querySelector('.next').onclick=()=>step(1)
 function boost(){if(isMoving()&&ok)spin=Math.PI*2;else step(1)}
 handle.onpointerdown=e=>{
  moved=false
  if(!ok||e.button!==0||!e.isPrimary)return
  drag={x:e.clientX,y:e.clientY,tx,ty,moved:false}
  handle.setPointerCapture(e.pointerId)
 }
 home.addEventListener('pointermove',e=>{
  if(drag){
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(Math.abs(x)+Math.abs(y)>5)drag.moved=true
   tx=drag.tx-x*.011;ty=drag.ty-y*.011
   if(!isMoving()){yaw=tx;pitch=ty;draw()}
  }else if(e.pointerType==='mouse'&&isMoving()){
   dx=.38*(.5-e.clientX/innerWidth);dy=.32*(.5-e.clientY/innerHeight)
  }
 })
 home.onpointerleave=()=>{dx=dy=0}
 let moved=false
 handle.onpointercancel=()=>{drag=null}
 handle.onlostpointercapture=()=>{moved=!!drag?.moved;drag=null}
 handle.onclick=e=>{if(!e.detail||!moved)boost();moved=false}
 handle.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;resize()})
 canvas.addEventListener('webglcontextrestored',()=>{started=false;restart()})
 new ResizeObserver(resize).observe(canvas)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;restart()}).observe(root)
 document.addEventListener('visibilitychange',restart)
 resize()
 return {restart,boost}
}
