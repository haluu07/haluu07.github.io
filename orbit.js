// A continuous descent. The camera and the swimming pose are functions of
// reading position. Only an explicit gesture can offset that pose.
function orbits(isMoving){
 const root=document.querySelector('#orbit'), canvas=root.querySelector('canvas')
 const handle=document.querySelector('#ignite'), poster=root.querySelector('.poster')
 const {PI,cos,sin,min,max}=Math, tau=PI*2
 let stage,shape=0,drag,dx=0,dy=0,spin=0,moved=false,scroll=0,part=0,journey=0,lost=false
 const clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x))
 function construct(){
  const T=window.THREE
  if(!T)return
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true})
  const ocean=new T.Scene(), eye=new T.PerspectiveCamera(49,1,.08,65)
  const vec=(...v)=>new T.Vector3(...v)
  const epoch={value:0},night={value:0},version={value:0}
  let seed=7007
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function material(vertexShader,fragmentShader,opts={}){
   return new T.ShaderMaterial({
    uniforms:{time:epoch,night,kind:version},
    vertexShader:'uniform float time,night,kind;\n'+vertexShader,
    fragmentShader:'uniform float time,night,kind;\n'+fragmentShader,
    side:T.DoubleSide,...opts
   })
  }
  const jelly=new T.Group()
  ocean.add(jelly)
  function surface(geo,mat,order){
   const m=new T.Mesh(geo,mat)
   m.frustumCulled=false
   m.renderOrder=order
   jelly.add(m)
   return m
  }
  // The scalloped bell. Its radial canals, spots and rolling edges follow UVs.
  const light=`
   varying vec2 st;
   varying vec3 point;
   varying float a;
   float sq(float x){return x*x;}
   float line(float x,float w){return exp(-sq(x/w));}
   float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
   vec3 ice(){return kind<.5?vec3(.21,.96,1.):kind<1.5?vec3(1.,.67,.35):vec3(.36,1.,.69);}
   vec3 violet(){return kind<.5?vec3(.42,.27,1.):kind<1.5?vec3(.86,.12,.45):vec3(.07,.35,.98);}
  `
  const bell=material(light+`
   void main(){
    st=uv;
    a=uv.x*6.2831853;
    float v=uv.y,k=v*(1.92+kind*.096);
    float wave=sin(time*1.22-k*.93);
    float grooves=.025*cos(16.*a)+.008*sin(32.*a);
    float r=sin(k)*(.91+.055*wave+grooves*v);
    float y=.72*cos(k)+.062*wave+.041*cos(a*16.)*pow(v,6.)+.013*sin(a*48.)*pow(v,8.);
    vec3 p=vec3(r*cos(a),y,r*sin(a));
    vec4 view=modelViewMatrix*vec4(p,1.);
    point=view.xyz;
    gl_Position=projectionMatrix*view;
   }`,light+`
   void main(){
    float v=st.y,angle=a+.012*sin(13.*v+8.*a+time*.61);
    vec3 n=normalize(cross(dFdx(point),dFdy(point)));
    float fres=pow(1.-abs(dot(n,normalize(point))),2.);
    float ribs=pow(.5+.5*cos(16.*angle),3.);
    float seam=pow(.5+.5*cos(16.*angle),64.)*smoothstep(.04,.4,v);
    float lace=abs(sin(64.*angle+2.*sin(16.*angle)+sin(v*17.)));
    float vein=line(lace,.096)*smoothstep(.22,.94,v);
    float rim=line(v-.98,.017)+.64*line(v-.916,.01);
    float stem=.48+.15*sin(4.*angle)+.05*sin(8.*angle);
    float organ=line(v-stem,.032)+.44*line(v-stem,.12);
    vec2 cells=vec2(angle*24.,v*44.);
    float dust=hash(floor(cells));
    float stars=line(length(fract(cells)-.5),.155)*step(.76,dust);
    float top=pow(1.-v,2.);
    float fringe=(.5+.5*sin(angle*94.+4.*sin(16.*a)))*smoothstep(.79,1.,v);
    vec3 blue=ice(),purple=violet();
    vec3 tone=mix(blue,purple,smoothstep(.26,.97,v));
    vec3 col=tone*(.27+.35*ribs+.38*fres+.64*organ+.42*top);
    col+=blue*(.28*seam+.26*vein+.53*fringe+.74*rim+.44*fres);
    col+=vec3(.94,.72,1.)*(.28*organ+stars*.87+top*.48+.45*rim+.47*fres);
    col+=vec3(1.,.35,.58)*line(v-.83-.052*cos(16.*a),.018)*.65;
    float alpha=.31+.24*ribs+.3*organ+.51*fres+.3*seam+.44*rim+.24*stars;
    gl_FragColor=vec4(col,min(.98,alpha));
   }`,{transparent:true,depthWrite:false})
  surface(new T.PlaneGeometry(1,1,192,59),bell,5)

  // Frilled feeding arms and translucent filaments share one indexed draw.
  function filaments(count,steps,frills){
   const vertices=[],indices=[]
   for(let i=0;i<count;i++){
    const N=i<8?frills:1,base=vertices.length/3
    for(let j=0;j<=steps;j++)for(let k=0;k<=N;k++){
     vertices.push(k/N,j/steps,i)
     const p=base+j*(N+1)+k
     if(j<steps&&k<N)indices.push(p,p+1,p+N+1,p+1,p+N+2,p+N+1)
    }
   }
   const threads=new T.BufferGeometry()
   threads.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   threads.setIndex(indices)
   return threads
  }
  const threads=filaments(68,96,14)
  const tentacles=material(light+`
   varying float arm,fold,seed;
   void main(){
    st=position.xy;
    float id=position.z,v=st.y,s=2.*st.x-1.;
    arm=1.-step(7.5,id);
    seed=fract(id*.618);
    a=id*2.39996;
    float phase=a+time*1.26-v*9.;
    float len=mix(1.88+1.24*seed,1.6+.8*seed,arm);
    float r=mix(.65+.125*cos(id*12.),.27,arm)*(1.-.54*v);
    float ang=a+v*(1.+seed)+.17*sin(phase);
    float y=mix(-.07,.15,arm)-v*len;
    float curl=sin(v*38.+a+time*2.+2.*s)+.46*sin(v*81.-a+s*4.);
    float width=mix(.005+.009*seed,.199*(1.+.28*curl),arm)*(1.-pow(v,1.6));
    float off=s*width;
    fold=sin(phase+v*29.+s*4.);
    vec3 p=vec3(cos(ang)*r,y,sin(ang)*r);
    p.x+=off*mix(1.,cos(phase),arm)+.082*sin(phase*1.56)*sin(v*3.14);
    p.z+=off*sin(phase)+.096*cos(phase)*v;
    p.y+=arm*.047*curl*s*s;
    p.x+=v*(.44*sin(5.*v-time*.78)-.15*v)+.08*cos(a+9.*v+time)*v;
    p.z+=v*.31*cos(4.*v+time);
    vec4 view=modelViewMatrix*vec4(p,1.);
    point=view.xyz;
    gl_Position=projectionMatrix*view;
   }`,light+`
   varying float arm,fold,seed;
   void main(){
    float v=st.y,s=abs(st.x*2.-1.);
    float edge=smoothstep(.71,1.,s);
    float shine=.35+.55*pow(.5+.5*fold,2.)+.3*edge;
    vec3 color=mix(ice(),violet(),.42+.42*sin(a+5.*v+time*.3));
    if(seed>.69)color=mix(color,vec3(1.,.43,.58),.7);
    color=color*(shine+.18)+edge*vec3(.42,.53,.68);
    float alpha=mix(.57,.23+.26*edge+.115*shine,arm)*(1.-smoothstep(.48,1.,v));
    gl_FragColor=vec4(color,alpha);
   }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true})
  surface(threads,tentacles,4)
  const glow=material(`varying vec2 st;void main(){st=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
   `varying vec2 st;void main(){float r=length(st-.5);float f=exp(-r*r*21.);gl_FragColor=vec4(kind<.5?vec3(.13,.5,1.):kind<1.5?vec3(1.,.24,.16):vec3(.1,.8,.65),f*.58);}`,
   {transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  surface(new T.PlaneGeometry(3.8,3.8),glow,3)
  // The distant swimmers share coarser meshes.
  const smallBell=new T.PlaneGeometry(1,1,64,19),smallArms=filaments(24,32,5)
  const swarm=Array.from({length:5},(_,i)=>{
   const j=jelly.clone()
   j.children[0].geometry=smallBell
   j.children[1].geometry=smallArms
   ocean.add(j)
   j.scale.setScalar(.206+.068*cos(i*16.))
   return j
  })
  // A winding canyon. All scenery uses the same centreline as the camera.
  const path=d=>1.67*sin(d*.215)-.42*sin(d*.57)
  const floor=d=>-.072*d
  const field={p:[],c:[],i:[]}
  function batch(src,x,y,z,w,h,b,color,rx=0,ry=0,rz=0){
   const offset=field.p.length/3,P=src.attributes.position,I=src.index
   const m=new T.Object3D()
   m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(w,h,b);m.updateMatrix()
   const p=vec()
   for(let k=0;k<P.count;k++){
    p.fromBufferAttribute(P,k).applyMatrix4(m.matrix)
    field.p.push(...p.toArray())
    field.c.push(...color)
   }
   for(let k=0;k<(I?I.count:P.count);k++)field.i.push(offset+(I?I.getX(k):k))
  }
  const rock=new T.IcosahedronGeometry(1,1)
  const twig=new T.CylinderGeometry(.7,1,1,5,1,true)
  const bead=new T.IcosahedronGeometry(1,0)
  const gateway=new T.TorusGeometry(3.7,.25,10,96)
  const strand=new T.TorusGeometry(3.32,.016,5,112)
  function fan(x,y,z,r,dir,n,col){
   const u=x+sin(dir)*r,v=y+cos(dir)*r
   batch(twig,(x+u)/2,(y+v)/2,z,r*.067,r*1.08,r*.067,col,0,0,-dir)
   if(n>0){
    fan(u,v,z,r*.74,dir+random()*.81,n-1,col)
    fan(u,v,z+.018,r*.78,dir-random()*.81,n-1,col)
   }else batch(bead,u,v,z,.023,.038,.023,[.98,.66,.31])
  }
  for(let k=0;k<32;k++){
   const d=6.4+k*2.36,s=k%2?1:-1
   const x=path(d)+s*(3.4+random()*3.9),y=floor(d)-3.22
   batch(rock,x,y,-d,2.5,1.13+random()*1.65,2.2,[.07,.28,.36],.23,random(),random()*.55)
   for(let j=0;j<6;j++){
    const r=.26+random()*.84
    batch(rock,x-s*1.45,y+random(),-d+random()*1.7,r,r*.94,r,[.15,.34,.38],random(),random())
   }
   const col=k%3?[.78,.18,.21]:[.68,.28,.84]
   fan(x-s*1.35,y+1.16,-d,.38+.37*random(),-.31*s,5,col)
   for(let j=0;j<13;j++){
    batch(twig,x-s*(1.2+random()),y+1.,-d+random()*.86,.1,random()*1.49,.1,[.11,.54,.54],random()*.51,0,random()-.5)
   }
  }
  // Gates alternate between stone and an inset band of bioluminescence.
  for(const d of [14,28,43,56]){
   const x=path(d),y=floor(d)
   batch(gateway,x,y,-d,1,1,1,[.12,.32,.41],.12,.27)
   batch(strand,x,y,-d,1,1,1,[.64,1.,1.],.12,.27)
   for(let i=0;i<96;i++){
    const a=i*tau/96
    const v=vec(cos(a)*3.32,sin(a)*3.32,0).applyEuler(new T.Object3D().rotation.set(.12,.27,0))
    batch(bead,x+v.x,y+v.y,-d+v.z,.024,i%8===0?.17:.05,.018,[.72,1.,1.],.12,.27,a-PI/2)
   }
   for(let i=0;i<32;i++){
    const a=i*tau/32
    batch(rock,x+cos(a)*3.7,y+sin(a)*3.7,-d-cos(a)*.96,.31,.19,.31,[.17,.38,.43],.12,.27,a)
   }
  }
  // Undulating sand, cut away at the surface so the first screen stays open.
  const sand=new T.PlaneGeometry(30,78,64,168)
  const bed=sand.attributes.position
  for(let i=0;i<bed.count;i++){
   const x=bed.getX(i),d=bed.getY(i)+47
   bed.setXYZ(i,x,floor(d)-3.55+.22*sin(x*1.8+d*.47)+.26*cos(x-d*.89)+.21*cos(x*2.8-d*.3),-d)
  }
  batch(sand,0,0,0,1,1,1,[.14,.57,.68])
  const land=new T.BufferGeometry()
  land.setAttribute('position',new T.Float32BufferAttribute(field.p,3))
  land.setAttribute('dye',new T.Float32BufferAttribute(field.c,3))
  land.setIndex(field.i)
  land.computeVertexNormals()
  const reef=material(`
   attribute vec3 dye;
   varying vec3 vC,p;
   varying float depth;
   void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    depth=-view.z;p=position;
    vec3 n=normalize(normal);
    float light=.25+.64*max(0.,dot(n,normalize(vec3(.4,1.,.32))));
    vC=dye*(dye.g>.87?1.1:light);
    gl_Position=projectionMatrix*view;
   }`,`
   varying vec3 vC,p;
   varying float depth;
   void main(){
    float q=p.x*6.+sin(p.y*7.+time)+p.z*2.;
    float caustic=pow(max(.0,cos(q+cos(p.z*5.-time)+p.y*5.)),10.);
    float grain=fract(sin(dot(floor(p*136.),vec3(12.33,55.16,7.4)))*671.14);
    float ripple=pow(.5+.5*cos(14.*p.z+2.*sin(p.x*2.+p.z)+sin(3.*p.z)),4.);
    vec3 lit=vC*(.77+.28*grain+.55*caustic+.18*ripple);
    if(vC.g>.85)lit+=vec3(.18,.47,.5);
    vec3 fog=mix(vec3(.016,.20,.32),vec3(.025,.049,.15),night);
    float fade=smoothstep(2.,17.,depth);
    gl_FragColor=vec4(mix(lit,fog,fade),smoothstep(.3,2.,depth)*(1.-smoothstep(7.,15.5,depth)));
   }`,{transparent:true})
  ocean.add(new T.Mesh(land,reef))
  // Schools cross the camera path. The tail bends around the body axis.
  const fishes=[],colors=[],coords=[]
  // Use elliptical sections to taper the snout and fork the tail.
  const model=[],facets=[]
  const profile=[[1,.012],[.77,.238],[.4,.323],[-.06,.341],[-.52,.198],[-.8,.06]]
  for(const [j,[u,r]] of profile.entries())for(let m=0;m<7;m++){
   model.push([u,r*cos(tau*m/7),r*sin(tau*m/7)*.46])
   const i=j*7+m,n=j*7+(m+1)%7
   if(j)facets.push(i,n,n-7,i,n-7,i-7)
  }
  model.push([-1.23,.33,0],[-1.1,0,0],[-1.23,-.32,0],[-.54,.418,0],[-.36,-.36,0])
  facets.push(35,42,43,35,43,38,38,43,44,21,14,45,17,46,24)
  for(let k=0;k<14;k++){
   const d=8+k*5.2,s=k%2?1:-1
   for(let i=0;i<32;i++){
    const x=path(d)+s*(random()*3.5+1),y=floor(d)+sin(k*2.5)*1.32+random()*1.25-.53
    const z=-d+random()*3,r=.046+.087*random()
    for(const m of facets){
     const [u,v,w]=model[m]
     fishes.push(-u*r*s,v*r,w*r)
     coords.push(x,y,z)
     const f=.46+v*.84+.12*w
     colors.push(f,k%2?.81*f:1.34*f,k%2?.18*f:1.56*f)
    }
   }
  }
  const school=new T.BufferGeometry()
  for(const [name,data] of [['position',fishes],['origin',coords],['ink',colors]])school.setAttribute(name,new T.Float32BufferAttribute(data,3))
  const fish=material(`attribute vec3 origin,ink;varying vec4 tint;
   void main(){
    vec3 p=origin+position;
    p.z+=sin(7.*time+origin.y*10.+position.x*26.)*abs(position.x)*.46;
    p.y+=.2*sin(time+origin.x);
    p.x+=1.25*sin(time*.83+origin.z*.32);
    vec4 v=modelViewMatrix*vec4(p,1.);
    tint=vec4(ink,smoothstep(1.8,5.,-v.z)*(1.-smoothstep(4.,14.,-v.z))*(.39+.45*smoothstep(.0,2.,time)));
    gl_Position=projectionMatrix*v;
   }`,`varying vec4 tint;void main(){gl_FragColor=tint;}`,{transparent:true,depthWrite:false,forceSinglePass:true})
  const shoal=new T.Mesh(school,fish);shoal.frustumCulled=false;ocean.add(shoal)
  const dust=[],plankton=new T.BufferGeometry()
  for(let i=0;i<3800;i++)dust.push(random()*20-10,random()*14-10,random()*-82)
  plankton.setAttribute('position',new T.Float32BufferAttribute(dust,3))
  const dots=material(`varying float intensity,bead;
   void main(){
    vec3 p=position;
    bead=step(.94,fract(p.y*15.));
    p.y+=.27*sin(time+position.z);
    vec4 v=modelViewMatrix*vec4(p,1.);
    float dist=max(.2,-v.z);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((26.+bead*86.)/dist,1.4,bead>.5?27.:9.);
    intensity=smoothstep(.4,2.,dist)*(1.-smoothstep(4.,18.,dist))*(.43+.25*sin(position.z*7.));
   }`,`varying float intensity,bead;
   void main(){
    float r=length(gl_PointCoord-.5);
    float a=bead>.5?exp(-abs(r-.4)*27.):exp(-r*r*21.);
    gl_FragColor=vec4(.56,.94,1.,a*intensity);
   }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const marineSnow=new T.Points(plankton,dots);marineSnow.renderOrder=7;ocean.add(marineSnow)
  let width,height
  function resize(){
   width=root.clientWidth;height=root.clientHeight
   renderer.setPixelRatio(min(devicePixelRatio,1.75,1850/max(1,width),Math.sqrt(2100000/max(1,width*height))))
   renderer.setSize(width,height,false)
   eye.aspect=width/max(1,height)
   eye.updateProjectionMatrix()
  }
  function draw(){
   const d=scroll*59, mobile=width<529||(width<761&&height>530)
   const start=ease(part)
   const angle=scroll*PI*14
   epoch.value=scroll*39+spin*.26
   night.value=day?0:1
   version.value=shape
   eye.position.set(path(d),floor(d),-d)
   eye.rotation.set(.042*sin(d*.48),.077*sin(d*.64),.093*sin(d*.49))
   for(const [i,j] of swarm.entries()){
    const distance=7.6+3.3*cos(i*7.29+scroll*13)
    j.position.set(path(d)+4.3*sin(2.41*i+angle*.27),floor(d)+2.65*cos(angle*.36+i*4.2),-d-distance)
    if(i===0)j.scale.setScalar(.274*(mobile?ease(scroll/.07):1))
    j.visible=Math.abs(j.position.x-eye.position.x)<distance*eye.aspect*.56+.65&&Math.abs(j.position.y-eye.position.y)<distance*.56+.7
    j.rotation.set(.23,i*1.65+scroll*4,.66*sin(angle*.2+i))
   }
   // Position in camera space keeps the swimmer clear of the type column.
   const near=4.8+start*(.94+1.28*sin(angle))
   const span=near*.91145
   // Swim under the career text, then lead the way into the project gallery.
   const career=ease(journey*4)*(1-ease((journey-.71)/.28))
   const x=mobile ? .563+start*.29*cos(angle*.64):.739+start*(.072*sin(angle*1.22)-.12*(1.-cos(angle*.72)))
   const y=mobile ? .532+start*(-.225+.083*sin(angle*.65)):.38+start*(.06+.176*sin(angle*.82))*(1-career)+career*(.32+.063*sin(angle*1.42))
   let size=mobile?min(width*.25/height,.117):min(width*.131/height,.22)
   size*=1.-start*(.315+.134*cos(angle*.86))
   const point=vec((x-.5)*span*eye.aspect,(.5-y)*span,-near).applyQuaternion(eye.quaternion)
   jelly.position.copy(eye.position).add(point)
   jelly.rotation.set(-.29+dy+.48*sin(angle),dx+scroll*16,-.52+spin+.66*sin(angle*.86),'ZXY')
   jelly.scale.setScalar(size*span)
   renderer.render(ocean,eye)
  }
  resize()
  return {draw,resize}
 }
 let frame=0,previous=0
 function draw(){
  if(document.hidden)return
  if(stage&&!lost)stage.draw()
  else poster.style.transform='translate('+sin(scroll*31)*12+'%,'+(-part*24+cos(scroll*28)*8-8)+'%) rotate('+(dx*42+spin*57+sin(scroll*29)*34)+'deg)'
 }
 function animate(ms){
  frame=0
  spin*=Math.exp(-min(.05,(ms-previous)/1000)*5)
  previous=ms
  if(spin<.002||!isMoving())spin=0
  draw()
  if(spin)frame=requestAnimationFrame(animate)
 }
 function boost(){
  if(!isMoving()){step(1);return}
  spin=PI*2
  if(!frame)frame=requestAnimationFrame(animate)
 }
 function label(){
  root.dataset.shape=shape
  document.querySelector('.chooser output').textContent='0'+(shape+1)
  poster.style.backgroundPosition=(shape*50)+'% center'
  handle.ariaLabel=t('Kéo để xoay sứa, dùng phím mũi tên để đổi màu','Drag the jellyfish to turn it or use arrow keys to change colour')
 }
 function step(dir){
  shape=(shape+dir+3)%3
  dx=dy=0
  label();draw()
 }
 function restart(){
  if(!isMoving())spin=0
  draw()
 }
 document.querySelector('.prev').onclick=()=>step(-1)
 document.querySelector('.next').onclick=()=>step(1)
 handle.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  moved=false
  drag={x:e.clientX,y:e.clientY,dx,dy}
  handle.setPointerCapture(e.pointerId)
 }
 handle.onpointermove=e=>{
  if(!drag)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  if(e.pointerType==='touch'&&!moved&&(Math.abs(y)>=Math.abs(x)||Math.abs(x)<6))return
  if(Math.abs(x)+Math.abs(y)>5)moved=true
  dx=drag.dx+x*.014;dy=drag.dy+y*.009;draw()
 }
 handle.onlostpointercapture=handle.onpointercancel=()=>{drag=null}
 handle.onclick=e=>{if(!moved||!e.detail)boost();moved=false}
 handle.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;root.classList.remove('rendered');draw()})
 canvas.addEventListener('webglcontextrestored',()=>{
  requestAnimationFrame(()=>{lost=false;stage?.resize();draw();root.classList.toggle('rendered',!!stage)})
 })
 label()
 try{
  stage=construct()
  draw()
  root.classList.toggle('rendered',!!stage)
 }catch(error){stage=null;draw();console.warn('Using static ocean',error)}
 new ResizeObserver(()=>{stage?.resize();draw()}).observe(root)
 document.addEventListener('visibilitychange',restart)
 const sky=document.querySelector('#sky'),gauge=document.querySelector('#gauge'),meter=gauge.querySelector('span')
 function seek(progress,opening,career){
  meter.textContent=(progress*36).toFixed(1).padStart(4,'0')
  gauge.style.setProperty('--at',progress)
  if(!isMoving()){progress=0;opening=0;career=0}
  if(progress===scroll&&opening===part&&journey===career)return
  scroll=progress;part=opening;journey=career
  sky.style.setProperty('--dive',progress)
  root.style.setProperty('--under',ease(opening))
  draw()
 }
 return {restart,boost,seek}
}
