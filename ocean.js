// No DOM reads here. The same renderer runs on an OffscreenCanvas or locally.
async function createOcean(canvas,devicePixelRatio){
 // On platforms without worker WebGL, give input and the opening animation
 // a chance to run between the most expensive geometry batches.
 const local=typeof document!=='undefined'
 const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0))
 const {PI,cos,sin,min,max}=Math, tau=PI*2
 const clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x))
  const T=globalThis.THREE
  if(!T)return
  const antialias=devicePixelRatio<1.5
  const gl=canvas.getContext('webgl2',{alpha:true,antialias,powerPreference:'default'})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias,alpha:true})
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
  if(local)await yieldFrame()
  const water=seaGlass(T,ocean,material)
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
  const bell=water.material(light+`
   void main(){
    st=uv;
    a=uv.x*6.2831853;
    float v=uv.y,k=v*(1.92+kind*.096);
    float wave=sin(time*1.22+seconds*.97-k*.93);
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
  surface(new T.PlaneGeometry(1,1,160,44),bell,5)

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
  const threads=filaments(56,82,11)
  const tentacles=water.material(light+`
   varying float arm,fold,seed;
   void main(){
    st=position.xy;
    float id=position.z,v=st.y,s=2.*st.x-1.;
    arm=1.-step(7.5,id);
    seed=fract(id*.618);
    a=id*2.39996;
    float phase=a+time*1.26-v*9.+seconds*.83;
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
    p.x+=v*(.44*sin(5.*v-time*.78-seconds*.46)-.15*v)+.08*cos(a+9.*v+time)*v;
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
   {transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true})
  surface(new T.PlaneGeometry(3.8,3.8),glow,3)
  // The eye and the canyon follow the same bend. The floor drops away at
  // the beginning and rises gently again as we approach the last reef.
  const path=d=>1.69*sin(d*.174)-.53*sin(d*.372)
  const floor=d=>-.073*d-.78*ease(d/11)
  if(local)await yieldFrame()
  // Count first, so the reef uses exactly one typed buffer per attribute.
  const batches=[]
  let vertexCount=0,indexCount=0
  function batch(src,x,y,z,w,h,b,color,rx=0,ry=0,rz=0){
   batches.push({src,x,y,z,w,h,b,color,rx,ry,rz})
   vertexCount+=src.attributes.position.count
   indexCount+=(src.index||src.attributes.position).count
  }
  const rock=new T.IcosahedronGeometry(1,1)
  const twig=new T.CylinderGeometry(.7,1,1,5,1,true)
  const bead=new T.IcosahedronGeometry(1,0)
  const gateway=new T.TorusGeometry(3.58,.42,12,96)
  const strand=new T.TorusGeometry(3.16,.018,5,112)
  function fan(x,y,z,r,dir,n,col){
   const u=x+sin(dir)*r,v=y+cos(dir)*r
   batch(twig,(x+u)/2,(y+v)/2,z,r*.093,r*1.08,r*.093,col,0,0,-dir)
   if(n>0){
    fan(u,v,z,r*.74,dir+random()*.81,n-1,col)
    fan(u,v,z+.018,r*.78,dir-random()*.81,n-1,col)
   }else batch(bead,u,v,z,.032,.044,.032,[.98,.64,.29])
  }
  for(let k=0;k<33;k++){
   if(local&&k%8===7)await yieldFrame()
   const d=6.4+k*2.36,s=k%2?1:-1
   const x=path(d)+s*(3.6+random()*2.6),y=floor(d)-2.58
   batch(rock,x,y,-d,2.5,1.13+random()*1.65,2.2,[.07,.28,.36],.23,random(),random()*.55)
   for(let j=0;j<6;j++){
    const r=.26+random()*.84
    batch(rock,x-s*1.45,y+random(),-d+random()*1.7,r,r*.94,r,[.15,.34,.38],random(),random())
   }
   const col=k%3?[.81,.16,.21]:[.61,.25,.83]
   const crown=.34+.31*random()
   if(k%3!==0)fan(x-s*1.35,y+1.16,-d,crown,-.31*s,5,col)
   // Plate corals cluster in terraces on alternating sides of the canyon.
   if(k%3!==1)for(let j=0;j<11;j++){
    const size=.17+.47*random(),r=j*.82
    const tint=k%2?[.97,.39+random()*.23,.18]:[.35,.46,.87]
    batch(rock,x-s*1.57+.39*cos(r),y+.49+j*.106,-d+.64*sin(r),size,.066,size*.83,tint,.14,random(),sin(r)*.23)
   }
   for(let j=0;j<13;j++){
    batch(twig,x-s*(1.2+random()),y+1.,-d+random()*.86,.1,random()*1.49,.1,[.11,.54,.54],random()*.51,0,random()-.5)
   }
  }
  // One submerged arch marks the transition to the project section.
  for(const d of [22]){
   const x=path(d),y=floor(d)
   batch(gateway,x,y,-d,1,1,1,[.12,.32,.41],.12,.27)
   batch(strand,x,y,-d,1,1,1,[.64,1.,1.],.12,.27)
   for(let i=0;i<96;i++){
    const a=i*tau/96
    const v=vec(cos(a)*3.16,sin(a)*3.16,0).applyEuler(new T.Object3D().rotation.set(.12,.27,0))
    batch(bead,x+v.x,y+v.y,-d+v.z,.024,i%8===0?.17:.05,.018,[.72,1.,1.],.12,.27,a-PI/2)
   }
   for(let i=0;i<32;i++){
    const a=i*tau/32
    batch(rock,x+cos(a)*3.64,y+sin(a)*3.64,-d-cos(a)*.96,.31,.19,.31,[.17,.38,.43],.12,.27,a)
   }
  }
  // Undulating sand, cut away at the surface so the first screen stays open.
  const sand=new T.PlaneGeometry(27,82,56,162)
  const bed=sand.attributes.position
  for(let i=0;i<bed.count;i++){
   const x=bed.getX(i),d=bed.getY(i)+44
   bed.setXYZ(i,x,floor(d)-2.36+.11*sin(x*1.8+d*.47)+.18*cos(x-d*.89)+.08*cos(x*2.8-d*.3),-d)
  }
  batch(sand,0,0,0,1,1,1,[.35,.67,.69])
  // Bin triangles by depth for a sliding draw range. Use a counting sort
  // to avoid growing and flattening arrays of several hundred thousand indices.
  const offsets=new Uint32Array(97)
  async function makeTerrain(){
   const positions=new Float32Array(vertexCount*3),colors=new Uint8Array(vertexCount*3)
   const indices=new Uint32Array(indexCount),bins=new Uint8Array(indexCount/3)
   const m=new T.Object3D(),point=vec()
   let base=0,cursor=0,nextYield=48000
   for(const {src,x,y,z,w,h,b,color,rx,ry,rz} of batches){
    const P=src.attributes.position,I=src.index,count=(I||P).count
    m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(w,h,b);m.updateMatrix()
    const red=Math.round(color[0]*255),green=Math.round(color[1]*255),blue=Math.round(color[2]*255)
    for(let k=0;k<P.count;k++){
     const j=(base+k)*3
     point.fromBufferAttribute(P,k).applyMatrix4(m.matrix).toArray(positions,j)
     colors[j]=red;colors[j+1]=green;colors[j+2]=blue
    }
    for(let k=0;k<count;k++)indices[cursor+k]=base+(I?I.getX(k):k)
    base+=P.count;cursor+=count
    if(local&&base>=nextYield){nextYield+=48000;await yieldFrame()}
   }
   batches.length=0
   for(let i=0;i<indexCount;i+=3){
    const depth=-(positions[indices[i]*3+2]+positions[indices[i+1]*3+2]+positions[indices[i+2]*3+2])/3
    const bin=max(0,min(95,Math.floor(depth)))
    bins[i/3]=bin;offsets[bin+1]+=3
   }
   for(let i=1;i<offsets.length;i++)offsets[i]+=offsets[i-1]
   const heads=offsets.slice(),sorted=new Uint32Array(indexCount)
   for(let i=0;i<indexCount;i+=3){
    const bin=bins[i/3],j=heads[bin]
    sorted[j]=indices[i];sorted[j+1]=indices[i+1];sorted[j+2]=indices[i+2]
    heads[bin]+=3
   }
   // Our trimmed r180 bundle exports Float32BufferAttribute but not its
   // BufferAttribute base. Use the base to preserve Uint8 and Uint32 arrays.
   const BufferAttribute=T.BufferAttribute||Object.getPrototypeOf(T.Float32BufferAttribute)
   const land=new T.BufferGeometry()
   land.setAttribute('position',new BufferAttribute(positions,3))
   land.setAttribute('dye',new BufferAttribute(colors,3,true))
   land.setIndex(new BufferAttribute(sorted,1))
   if(local)await yieldFrame()
   land.computeVertexNormals()
   return land
  }
  const land=await makeTerrain()
  const reef=water.material(`
   attribute vec3 dye;
   varying vec3 vC,p;
   varying float depth;
   void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    depth=-view.z;p=position;
    vec3 n=normalize(normal);
    float light=.37+.62*max(0.,dot(n,normalize(vec3(.4,1.,.32))));
    vC=dye*(dye.g>.87?1.1:light);
    gl_Position=projectionMatrix*view;
   }`,`
   varying vec3 vC,p;
   varying float depth;
   void main(){
    if(depth<.35||depth>17.)discard;
    vec2 uv=p.xz+p.y*vec2(.26,.74);
    vec4 detail=texture2D(oceanMap,uv*.27);
    float grain=texture2D(oceanMap,uv*1.18+.19*detail.rg).a;
    float ripple=pow(.5+.5*cos(14.*p.z+2.*sin(p.x*2.+p.z)+sin(3.*p.z)),4.);
    float pool=caustics(p.xz+vec2(.31,.23)*p.y);
    vec3 lit=vC*(.38+.38*grain+.48*detail.b+.94*pool+.11*ripple);
    lit+=vec3(.08,.21,.19)*pool*max(0.,vC.g-.14);
    if(vC.g>.85)lit+=vec3(.18,.47,.5);
    vec3 fog=mix(vec3(.016,.29,.42),vec3(.025,.066,.18),night);
    float fade=smoothstep(2.,17.,depth);
    gl_FragColor=vec4(mix(lit,fog,fade),smoothstep(.35,1.68,depth)*(1.-smoothstep(9.,17.,depth)));
   }`,{transparent:true,forceSinglePass:true})
  const terrain=new T.Mesh(land,reef)
  terrain.frustumCulled=false
  terrain.renderOrder=-2
  ocean.add(terrain)
  // Schools cross the camera path. The tail bends around the body axis.
  if(local)await yieldFrame()
  const fishes=[],patterns=[],coords=[],fishIndices=[],schools=[0]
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
   for(let i=0;i<29;i++){
    const x=path(d)+s*(random()*3.75+.64),y=floor(d)+sin(k*2.5)*1.32+random()*1.25-.53
    const z=-d+random()*3,r=.054+.099*random()
    const offset=fishes.length/3
    for(const m of facets)fishIndices.push(offset+m)
    for(const [u,v,w] of model){
     fishes.push(-u*r*s,v*r*(k%4===1?1.55:1),w*r)
     coords.push(x,y,z)
     patterns.push(u,v,k%4)
    }
   }
   schools.push(fishIndices.length)
  }
  const school=new T.BufferGeometry()
  school.setIndex(fishIndices)
  for(const [name,data] of [['position',fishes],['origin',coords],['ink',patterns]])school.setAttribute(name,new T.Float32BufferAttribute(data,3))
  const fish=water.material(`attribute vec3 origin,ink;varying vec4 pattern;
   void main(){
    vec3 p=origin+position;
    p.z+=sin(5.*seconds+5.*time+origin.y*10.+position.x*26.)*abs(position.x)*.46;
    p.y+=.15*sin(time+origin.x+seconds*.7)+.07*sin(origin.z*4.+seconds*.86)+.24*step(.5,ink.z)*step(ink.z,1.5);
    float dir=mod(ink.z,2.)<.5?1.:-1.;
    p.x+=dir*(.32*(time+.54*origin.z+4.)+.27*sin(seconds*.62+origin.z)+.16*sin(1.3*origin.x+seconds*.39));
    vec4 v=modelViewMatrix*vec4(p,1.);
    pattern=vec4(ink,smoothstep(1.5,4.6,-v.z)*(1.-smoothstep(5.,14.,-v.z))*(.46+.52*smoothstep(.0,3.,time)));
    gl_Position=projectionMatrix*v;
   }`,`varying vec4 pattern;
   void main(){
    vec2 uv=pattern.xy;
    float type=pattern.z;
    float eye=length(uv-vec2(.635,.067));
    float y=uv.y+.07*uv.x;
    float tail=1.-smoothstep(-.88,-.7,uv.x);
    vec3 back=vec3(.094,.31,.41),belly=vec3(.55,.88,.98);
    if(type>.5&&type<1.5){
     float bars=smoothstep(.2,.41,cos(10.5*(uv.x+.43*uv.y*uv.y)+.42));
     vec3 skin=mix(vec3(1.,.69,.18),vec3(1.,.94,.75),smoothstep(.08,.25,y));
     belly=mix(skin,vec3(.025,.066,.13),bars*(1.-tail));
     back=belly*.72;
    }else if(type>2.5){
     back=vec3(.89,.35,.038);belly=vec3(1.,.87,.24);
    }else if(type>1.5){
     back=vec3(.04,.12,.48);belly=vec3(.065,.72,.95);
     belly=mix(belly,vec3(.96,.81,.22),tail);
    }
    vec3 col=mix(belly,back,smoothstep(.0,.29,y));
    col*=.51+.49*smoothstep(-.36,.01,y);
    col+=vec3(.24,.35,.42)*exp(-abs(y-.073)*33.);
    col=mix(col,vec3(1.,.82,.47),1.-smoothstep(.044,.071,eye));
    col*=.04+.96*smoothstep(.025,.049,eye);
    gl_FragColor=vec4(col,pattern.w);
   }`,{transparent:true,depthWrite:false,forceSinglePass:true})
  const shoal=new T.Mesh(school,fish);shoal.frustumCulled=false;ocean.add(shoal)
  // A single manta banks across the light during the descent. Spanwise
  // phase delay lets the wingtips lag behind the thicker shoulder muscles.
  const wing=water.material(`
   varying vec3 P;
   varying vec2 st;
   void main(){
    float u=uv.x*2.-1.,v=uv.y,a=abs(u);
    float leading=.54-.69*pow(a,1.42)+.12*exp(-220.*(a-.145)*(a-.145));
    float trailing=-.21-.53*pow(1.-a,3.);
    float width=1.-pow(a,6.);
    float z=leading-(leading-trailing)*v*width;
    float pulse=sin(.97*seconds+time*1.55-2.27*a-.89*v);
    float y=(.68*pulse+.15)*a*a+.12*pow(1.-a,4.)*sin(3.14159*v);
    vec3 p=vec3(u*(1.41-.098*abs(pulse)*a),y,z);
    st=vec2(a,v);
    vec4 q=modelViewMatrix*vec4(p,1.);
    P=q.xyz;
    gl_Position=projectionMatrix*q;
   }`,`
   varying vec3 P;
   varying vec2 st;
   void main(){
    float u=st.x,v=st.y;
    vec3 n=normalize(cross(dFdx(P),dFdy(P)));
    float rim=pow(1.-max(0.,dot(n,-normalize(P))),2.);
    float shoulder=1.-smoothstep(.0,.12,abs(u-.27-v*.13));
    float edge=smoothstep(.70,.92,v);
    float freckle=texture2D(oceanMap,st*.49).b;
    vec3 ink=mix(vec3(.012,.054,.113),vec3(.19,.38,.44),shoulder*(1.-smoothstep(.14,.52,v)));
    ink+=vec3(.23,.39,.44)*(rim+.25*edge+.19*smoothstep(.63,.71,freckle));
    ink+=vec3(.16,.48,.54)*exp(-v*39.);
    gl_FragColor=vec4(ink,smoothstep(1.,2.8,-P.z)*(1.-smoothstep(7.,12.,-P.z)));
   }`,{transparent:true,forceSinglePass:true,depthWrite:false})
  const ray=new T.Group(),fin=new T.Mesh(new T.PlaneGeometry(1,1,76,24),wing)
  fin.frustumCulled=false
  fin.renderOrder=2
  ray.add(fin)
  const tail=new T.Mesh(new T.CylinderGeometry(.021,.002,1.38,7),water.material(`
   varying float depth;
   void main(){
    vec3 p=position;float v=.5-p.y/1.38;
    p.x+=.13*v*v*sin(.94*seconds+time*1.55-3.*v);
    vec4 q=modelViewMatrix*vec4(p,1.);
    depth=-q.z;
    gl_Position=projectionMatrix*q;
   }`,`varying float depth;void main(){gl_FragColor=vec4(.018,.061,.103,smoothstep(1.,2.8,depth)*(1.-smoothstep(7.,12.,depth)));}`,
   {transparent:true,depthWrite:false,forceSinglePass:true}))
  tail.rotation.x=PI*.5
  tail.position.z=-1.31
  tail.renderOrder=1
  ray.add(tail)
  ocean.add(ray)
  // Flexible ribbons grow from fixed roots, with stronger current at the tips.
  // Two small groves frame the later half of the dive.
  if(local)await yieldFrame()
  const blades=[],roots=[],faces=[],groves=[]
  for(const [d,side] of [[29,1],[32,-1],[36,1],[40,1],[44,-1],[54,1],[59,-1],[63,1],[66,-1]]){
   const first=faces.length
   for(let n=0;n<62;n++){
    const x=path(d)+side*(1.82+2.2*random()),z=-d+random()*2.7-1.35
    const length=.6+random()**2*3.77,width=.042+random()*.092
    const offset=roots.length/3
    for(let j=0;j<=18;j++){
     for(const edge of [-1,1]){
      blades.push(edge*width,j/18,length)
      roots.push(x,floor(d)-2.86,z)
     }
     const i=offset+j*2
     if(j<18)faces.push(i,i+1,i+3,i,i+3,i+2)
    }
   }
   groves.push({d,first,end:faces.length})
  }
  const grove=new T.BufferGeometry()
  grove.setAttribute('position',new T.Float32BufferAttribute(blades,3))
  grove.setAttribute('root',new T.Float32BufferAttribute(roots,3))
  grove.setIndex(faces)
  const leaves=water.material(`
   attribute vec3 root;varying vec3 tint;varying float fade;
   void main(){
    float v=position.y;
    float seed=root.z*19.+root.x*13.;
    float t=.92*seconds+time+seed*.24;
    float a=seed+v*6.+.44*sin(t+v*7.);
    float rib=position.x*sqrt(1.-v)*(.88+.16*cos(v*48.+seed));
    vec3 p=root+vec3(cos(a)*rib,v*position.z,sin(a)*rib);
    p.x+=v*(.54*sin(t*.84-3.6*v)+.27*sin(seed)+.14*cos(seed+8.*v));
    p.z+=v*(.37*cos(seed*.58+v*3.+t));
    p.y-=v*v*.18;
    vec4 q=modelViewMatrix*vec4(p,1.);
    float sun=.45+.55*abs(sin(a));
    tint=mix(vec3(.012,.13,.19),vec3(.085,.61,.47),v)*sun;
    tint+=vec3(.07,.29,.33)*pow(v,7.);
    tint*=.84+.16*sin(seed)+.47*caustics(p.xz+p.y*.41);
    fade=smoothstep(.8,3.,-q.z)*(1.-smoothstep(6.,13.,-q.z));
    gl_Position=projectionMatrix*q;
   }`,`varying vec3 tint;varying float fade;
   void main(){gl_FragColor=vec4(tint,fade);}`,{transparent:true,forceSinglePass:true})
  const grass=new T.Mesh(grove,leaves)
  grass.renderOrder=-1
  grass.frustumCulled=false
  ocean.add(grass)
  // One humpback crosses the upper water at the kelp forest. The body,
  // paired pectoral fins, swept flukes and dorsal fin share a single draw.
  function humpback(){
   const v=[],skin=[],indices=[]
   function sheet(n,m,part,fn){
    const base=v.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
     const u=i/n,t=j/m,k=base+i*(m+1)+j
     v.push(...fn(u,t));skin.push(u,t,part)
     if(i<n&&j<m)indices.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)
    }
   }
   const radii=[.045,.32,.455,.56,.625,.665,.678,.65,.614,.56,.502,.424,.347,.27,.213,.158,.111,.088,.063]
   sheet(108,36,0,(u,t)=>{
    const i=min(17,Math.floor(u*18)),a=t*tau
    const radius=radii[i]+(radii[i+1]-radii[i])*(u*18-i)
    const jaw=1-ease(u/.32),nodule=jaw*.014*cos(u*162)*Math.pow(.5+.5*cos(a*22),2)
    const h=sin(a)*radius*(1-jaw*.28)+nodule
    return [2.75-u*5.65,h+.08*cos(u*7)+.14*jaw,cos(a)*radius*(.87+.25*jaw-.32*ease((u-.62)/.36))+nodule]
   })
   for(const side of [-1,1]){
    sheet(36,8,1,(u,t)=>{
     const edge=Math.pow(1-u,.62)
     const chord=(.51+.11*sin(PI*u))*edge
     const x=1.12-u*(.8+.7*u)-t*chord+.042*cos(48*u)*(1-t)*edge
     return [x,-.12-.82*u+.14*sin(u*5)-.094*sin(PI*t),side*(.43+1.43*u)]
    })
    sheet(32,9,2,(u,t)=>{
     const chord=(.54+.18*sin(PI*u)-.16*Math.exp(-u*15))*Math.pow(1-u,.63)
     return [-2.64-.83*u*u-chord*t,.078+.21*u*u+.051*sin(t*PI),side*u*1.08]
    })
   }
   sheet(9,6,3,(u,t)=>[-.49-.66*u+.07*t,.32+.25*u+.19*sin(u*PI)*(1-t)-.28*t,0])
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(v,3))
   g.setAttribute('skin',new T.Float32BufferAttribute(skin,3))
   g.setIndex(indices)
   const mat=water.material(`
    attribute vec3 skin;
    varying vec3 P,U,local;
    void main(){
     vec3 p=position;
     U=skin;local=p;
     float u=clamp((2.75-p.x)/5.65,0.,1.);
     float beat=seconds*.89+time*.52;
     float flex=smoothstep(.31,1.,u);
     p.y+=.73*flex*sin(beat-u*4.8)+.044*cos(beat+u*3.);
     p.z+=.14*flex*cos(beat*.53+u*1.8);
     if(skin.z==1.)p.y+=.22*skin.x*sin(beat-1.7*skin.x);
     if(skin.z==2.)p.y+=.22*skin.y*cos(beat-4.8);
     vec4 q=modelViewMatrix*vec4(p,1.);
     q.y+=.14*sin(seconds*.6);
     P=q.xyz;
     gl_Position=projectionMatrix*q;
    }`,`
    varying vec3 P,U,local;
    void main(){
     vec3 n=normalize(cross(dFdx(P),dFdy(P)));
     float rim=pow(1.-abs(dot(n,normalize(P))),2.);
     float grain=texture2D(oceanMap,local.xy*.64+local.z*.29).b;
     float light=clamp(dot(n,normalize(vec3(.28,.82,.32))),0.,1.);
     float lines=.5+.5*cos((U.y+.055*U.x)*264.);
     float chin=(1.-smoothstep(.32,.51,U.x))*(1.-smoothstep(-.18,.07,local.y-.13*(1.-U.x*3.)));
     float markings=U.z<.5?chin*(.75+.25*lines):U.z<1.5?.9:U.z<2.5?.24:.0;
     vec3 base=mix(vec3(.015,.06,.118),vec3(.45,.73,.74),markings);
     base*=.52+.59*grain+.21*step(.7,grain);
     if(U.z<.5){
      float mouth=abs(local.y-(.2-.89*U.x));
      base*=1.-.89*(1.-smoothstep(.006,.022,mouth))*(1.-smoothstep(.23,.29,U.x));
      float eye=length(vec2(local.x-1.25,local.y+.064));
      base+=vec3(.22,.24,.14)*(1.-smoothstep(.024,.044,eye));
      base*=.14+.86*smoothstep(.021,.026,eye);
     }
     float glints=caustics(local.xz*.84+local.y*.44);
     vec3 col=base*(.55+.96*light+.52*glints)+vec3(.09,.39,.52)*rim*(.17+light);
     col+=vec3(.018,.077,.13)+vec3(.06,.21,.26)*glints*light;
     col*=mix(vec3(1.),vec3(.88,.67,1.),night);
     float fog=smoothstep(4.,15.,-P.z);
     gl_FragColor=vec4(mix(col,vec3(.03,.25,.38),fog),smoothstep(1.,2.6,-P.z)*(1.-fog));
    }`,{transparent:true,forceSinglePass:true})
   const whale=new T.Mesh(g,mat)
   whale.frustumCulled=false
   whale.renderOrder=-.5
   ocean.add(whale)
   return whale
  }
  const whale=humpback()

  const dust=[],plankton=new T.BufferGeometry()
  for(let i=0;i<3800;i++)dust.push(random()*20-10,random()*14-10,random()*-82)
  plankton.setAttribute('position',new T.Float32BufferAttribute(dust,3))
  const dots=water.material(`varying float intensity,bead;
   void main(){
    vec3 p=position;
    bead=step(.94,fract(p.y*15.));
    p.y=mod(p.y+10.+seconds*mix(.06,.21,bead)+.27*sin(time+position.z),16.)-10.;
    p.x+=.23*sin(seconds*.56+position.y+time);
    vec4 v=modelViewMatrix*vec4(p,1.);
    float dist=max(.2,-v.z);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((26.+bead*86.)/dist,1.4,bead>.5?27.:9.);
    intensity=smoothstep(.4,2.,dist)*(1.-smoothstep(4.,18.,dist))*(.49+.26*sin(position.z*7.+.9*seconds));
   }`,`varying float intensity,bead;
   void main(){
    float r=length(gl_PointCoord-.5);
    vec2 uv=gl_PointCoord-.5;
    float highlight=exp(-length(uv-vec2(-.15,-.29))*21.);
    float a=bead>.5?(exp(-abs(r-.36)*34.)*(.24+uv.y*uv.y*5.)+2.8*highlight):exp(-r*r*21.);
    gl_FragColor=vec4(.56,.94,1.,a*intensity);
   }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const marineSnow=new T.Points(plankton,dots);marineSnow.renderOrder=7;ocean.add(marineSnow)
  // Sparkling plankton follows a curl of the current in the last cove.
  // Point sprites give small, depth-dependent halos without a bloom pass.
  const sparks=[], group=new T.BufferGeometry()
  for(let i=0;i<2400;i++){
   const t=i/2400,a=t*15.5+random()*.53,r=.78+.29*sin(a*.53)+random()**4*.74
   const d=52+16*t
   sparks.push(path(d)+r*cos(a),floor(d)+.48+r*sin(a)*.64,-d)
  }
  group.setAttribute('position',new T.Float32BufferAttribute(sparks,3))
  const current=new T.Points(group,water.material(`
   varying vec3 tint;
   varying float energy;
   void main(){
    vec3 p=position;
    float phase=p.z*1.8+seconds*.42;
    float id=fract(position.z*123.747);
    p.xy+=vec2(.38*sin(phase),.27*cos(phase*.76));
    float pulse=pow(.5+.5*sin(seconds*1.67+id*47.+p.z),3.);
    vec4 q=modelViewMatrix*vec4(p,1.);
    float dist=max(.1,-q.z);
    tint=mix(vec3(.44,.27,1.),vec3(.04,1.,.98),id);
    energy=(.21+pulse)*smoothstep(.5,2.,dist)*(1.-smoothstep(6.,13.,dist));
    gl_Position=projectionMatrix*q;
    gl_PointSize=clamp((28.+id*id*113.)/dist,2.,62.);
   }`,`varying vec3 tint;
   varying float energy;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float r=dot(p,p);
    gl_FragColor=vec4(tint,energy*(.19*exp(-25.*r)+.91*exp(-420.*r)));
   }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  current.renderOrder=6
  current.frustumCulled=false
  ocean.add(current)
  const distance=vec()
  let resolution=''
  function draw({width,height,scale,scroll,part,spin,waterTime,shape,day,dx,dy,pan,tilt,cinema,entry,sunX}){
   const size=width+'x'+height+'@'+scale
   if(resolution!==size){
    resolution=size
    renderer.setDrawingBufferSize(width,height,scale)
    eye.aspect=width/height
   }
   const d=scroll*59, mobile=width<530||(width<761&&height>530)
   const start=ease(part)
   epoch.value=scroll*32+spin*.26
   water.update(waterTime,scroll,eye.aspect,sunX)
   night.value=day?0:1
   version.value=shape
   const lo=offsets[max(0,Math.floor(d)-3)],hi=offsets[Math.ceil(d)+21]
   land.setDrawRange(lo,hi-lo)
   const first=schools[max(0,Math.floor((d-9)/5.2))],last=schools[min(14,Math.ceil((d+11)/5.2))]
   school.setDrawRange(first,last-first)
   let left=faces.length,right=0
   for(const g of groves)if(g.d>d-3&&g.d<d+16){
    left=min(left,g.first);right=max(right,g.end)
   }
   grass.visible=right>left
   grove.setDrawRange(left,max(0,right-left))
   // Dolly down from the sun, then follow the bend in the canyon.
   const fly=entry*(1-start)
   const offset=pan*(mobile?.07:.18)
   const pass=ease((d-32)/6)*(1-ease((d-42)/6))
   eye.fov=49+fly*11+cinema*(4+3*sin(scroll*PI)) + 3*pass
   eye.updateProjectionMatrix()
   eye.position.set(path(d)+offset,floor(d)+.19*sin(d*.47)-.48*sin(d*.227)-tilt*.1-.22*pass,-d+.65*fly)
   eye.rotation.set(-.068*start+.082*sin(d*.35)+.22*fly-.033*tilt+.17*pass,-.11*sin(d*.317)-.048*pan,.048*sin(d*.274)-.105*fly-.016*pan,'YXZ')
   // The jellyfish rises out of the shot during the first screen.
   jelly.visible=part<1
   if(jelly.visible){
    const span=4.8*.91145
    const x=(mobile?.563:.739)+start*.28-pan*.022+.08*fly-cinema*(mobile?.045:.09)
    const y=(mobile?.532:.38)-start*1.36-tilt*.018-.13*cinema+.16*fly
    const size=(mobile?min(width*.25/height,.117):min(width*.131/height,.22))*(1.-.38*start)
    const point=distance.set((x-.5)*span*eye.aspect,(.5-y)*span,-4.8).applyQuaternion(eye.quaternion)
    jelly.position.copy(eye.position).add(point)
    jelly.rotation.set(-.29+dy+.26*start,dx+start*1.4-pan*.12+fly*.7,-.52+spin+.58*start-.12*fly,'ZXY')
    jelly.scale.setScalar(size*span)
   }
   ray.visible=d>1&&d<17
   ray.position.set(path(d)+(d-8.17)*(mobile?.26:1.02),floor(d)+.95+.24*sin(d*.58),-14.7+.09*d)
   ray.rotation.set(-.24+.31*sin(d*.76),.79+(d-7)*.19,.5*sin(d*.66),'YXZ')
   ray.scale.setScalar(mobile?.67:1.42)
   current.visible=d>38
   whale.visible=d>26&&d<45
   whale.position.set(path(d)+(d-36.9)*(mobile?.31:.63),floor(d)+.83,-42.5+.14*(d-36))
   whale.rotation.set(-.28+.23*sin(d*.85),-.28+.26*sin(d*.43),.15+.1*cos(d*.82),'YXZ')
   whale.scale.setScalar(mobile?.46:1.10)
   renderer.render(ocean,eye)
  }
  // Warm up materials for the manta and kelp before they enter the lens.
  if(local)await yieldFrame()
  await renderer.compileAsync(ocean,eye).catch(()=>{})
  return {draw}
}

if(typeof document==='undefined'){
 let ocean
 self.onmessage=async({data})=>{
  if(data.canvas){
   self.postMessage('building')
   const canvas=data.canvas
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();self.postMessage('lost')})
   canvas.addEventListener('webglcontextrestored',()=>self.postMessage('restored'))
   try{ocean=await createOcean(canvas,data.ratio)}catch{self.postMessage('fallback');return}
   self.postMessage(ocean?'ready':'fallback')
  }else if(ocean){
   ocean.draw(data)
   self.postMessage('drawn')
  }
 }
}
