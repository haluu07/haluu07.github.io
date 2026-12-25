// The surface, scattering and seabed sample the same periodic wave field.
// RG stores its slopes, B its height and A the fine variation in the light.
function seaGlass(T,ocean,material){
 const n=256,field=new Float32Array(n*n),pixels=new Uint8Array(n*n*4)
 let seed=407
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const cells of [5,11,23,51,103]){
  const knots=Float32Array.from({length:cells*cells},()=>rand()-.5)
  const weight=4.1/cells
  for(let j=0;j<n;j++){
   const y=j*cells/n,b=y|0,t=y-b,f=t*t*(3-2*t),p=b*cells,q=(b+1)%cells*cells
   for(let i=0;i<n;i++){
    const x=i*cells/n,a=x|0,s=x-a,e=s*s*(3-2*s),c=(a+1)%cells
    const u=knots[p+a]*(1-e)+knots[p+c]*e
    const v=knots[q+a]*(1-e)+knots[q+c]*e
    field[j*n+i]+=weight*(u*(1-f)+v*f)
   }
  }
 }
 const byte=x=>Math.min(255,Math.max(0,128+x))
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i
  const l=field[j*n+(i+n-1)%n],r=field[j*n+(i+1)%n]
  const u=field[(j+n-1)%n*n+i],d=field[(j+1)%n*n+i]
  pixels[4*k]=byte((r-l)*1440)
  pixels[4*k+1]=byte((d-u)*1440)
  pixels[4*k+2]=byte(field[k]*206)
  pixels[4*k+3]=byte((l+r+u+d-4*field[k])*2500)
 }
 const map=new T.DataTexture(pixels,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.needsUpdate=true
 const optics={oceanMap:{value:map},seconds:{value:0},dive:{value:0},aspect:{value:1}}
 const shared=`
 uniform sampler2D oceanMap;
 uniform float seconds,dive,aspect;
 vec2 slope(vec2 p){
  vec2 a=texture2D(oceanMap,p+seconds*vec2(-.031,.012)).rg;
  vec2 b=texture2D(oceanMap,mat2(.83,.56,-.56,.83)*p*1.74+seconds*vec2(.022,.034)).gr;
  return (a-.5)+.62*(b-.5);
 }
 float caustics(vec2 p){
  vec2 a=slope(p*.14);
  vec2 s=p*.18+.12*a;
  float h=texture2D(oceanMap,s+vec2(.038,.014)*seconds).b;
  float v=texture2D(oceanMap,s.yx*1.23-vec2(.017,.024)*seconds).b;
  float w=abs(h-v+.068*a.x);
  return .12/(.12+47.*w*w);
 }`
 function opticsMaterial(vertex,fragment,options={}){
  const shader=material(shared+vertex,shared+fragment,options)
  Object.assign(shader.uniforms,optics)
  return shader
 }
 function layer(geometry,shader,order){
  const m=new T.Mesh(geometry,shader)
  m.frustumCulled=false
  m.renderOrder=order
  ocean.add(m)
 }
 // The camera sees the underside of a displaced surface. Wave frequency
 // follows deep-water dispersion. Small capillary waves perturb each normal.
 const swell=opticsMaterial(`
  varying vec3 world,tilt;
  varying vec4 clip;
  varying float farEdge;
  void wave(inout vec3 p,inout vec2 gradient,vec2 q,vec2 direction,float lengthM,float steep,float delay){
   float k=6.2831853/lengthM;
   float a=k*dot(q,direction)-sqrt(9.81*k)*seconds*.64+delay;
   p.xz+=direction*steep*cos(a)/k;
   p.y+=steep*sin(a)/k;
   gradient+=direction*steep*cos(a);
  }
  void main(){
   farEdge=1.-smoothstep(.58,.99,uv.y);
   float z=1.+uv.y*(6.+uv.y*32.);
   vec2 q=cameraPosition.xz+vec2((uv.x-.5)*z*3.55,-z);
   world=vec3(q.x,1.74,q.y);
   vec2 g=vec2(0.);
   wave(world,g,q,vec2(.8,.6),5.7,.14,0.);
   wave(world,g,q,vec2(-.28,.96),3.3,.10,2.6);
   wave(world,g,q,vec2(.96,-.28),1.75,.064,1.3);
   wave(world,g,q,vec2(-.6,.8),1.02,.052,3.6);
   tilt=vec3(-g.x,1.,-g.y);
   clip=projectionMatrix*viewMatrix*vec4(world,1.);
   gl_Position=clip;
  }`,`
  varying vec3 world,tilt;
  varying vec4 clip;
  varying float farEdge;
  void main(){
   vec2 st=clip.xy/clip.w*.5+.5;
   vec3 ray=normalize(world-cameraPosition);
   vec2 ripples=slope(world.xz*vec2(.091,.125))+.36*slope(world.zx*.363);
   vec3 N=normalize(tilt+vec3(ripples.x,0.,ripples.y)*.95);
   float incidence=dot(ray,N);
   float windowLight=smoothstep(.46,.71,incidence);
   vec2 sun=vec2(.74-.39*smoothstep(.04,.38,dive)+.24*smoothstep(.54,1.,dive),.954);
   vec2 offset=(st-sun)*vec2(aspect*.77,1.55);
   float shaft=exp(-6.*dot(offset,offset));
   float glitter=pow(max(0.,incidence),7.);
   float lum=(.23+.77*shaft)*(.17+.43*smoothstep(.14,.66,incidence)+.72*windowLight+glitter);
   vec3 col=vec3(.014,.127,.246)+vec3(.028,.45,.53)*lum+vec3(.89,1.,.94)*(.16+.84*shaft)*(windowLight*.84+glitter*1.4);
   col*=mix(vec3(1.),vec3(.84,.51,.8),night);
   float fade=smoothstep(.615,.894,st.y)*(1.-.52*dive);
   gl_FragColor=vec4(col,fade*farEdge);
  }`,{transparent:true,depthWrite:false,forceSinglePass:true})
 layer(new T.PlaneGeometry(1,1,104,70),swell,-5)
 // Project the bright gaps between crests onto suspended particles. The
 // closer and farther bands travel independently as the viewing angle turns.
 const shafts=opticsMaterial(`
  varying vec2 st;
  void main(){st=uv;gl_Position=vec4(position.xy*2.,.998,1.);}
 `,`
  varying vec2 st;
  void main(){
   float sun=.74-.39*smoothstep(.04,.38,dive)+.24*smoothstep(.54,1.,dive);
   float h=1.13-st.y;
   float x=(st.x-sun)*aspect+.34*h;
   float u=x/(h+.21);
   float a=seconds*.016+dive*.88;
   float b=texture2D(oceanMap,vec2(u*.54+a,.14+seconds*.023)).b;
   float c=texture2D(oceanMap,vec2(u*1.8-a*.72,.43+a*.48)).b;
   float e=texture2D(oceanMap,vec2(u*4.26+.6*a,.67+a*.23)).b;
   float bands=pow(max(0.,.63*b+.32*c+.21*e-.265),2.);
   float beam=exp(-1.68*abs(u))*smoothstep(.0,.94,st.y);
   float pool=exp(-dot(vec2(x,h-.22),vec2(x,h-.22))*13.);
   vec3 light=vec3(.115,.83,.94)*(beam*(.12+bands*2.1)+pool*.21);
   float haze=exp(-abs(x)*8.2)*smoothstep(.2,.9,st.y);
   float streak=pow(max(.0,b*.64+c*.4+e*.23-.51),3.);
   light+=vec3(.14,.83,1.)*streak*haze*5.;
   vec2 spot=vec2((st.x-sun)*aspect,st.y-.858);
   float glint=texture2D(oceanMap,vec2(a*.81,seconds*.041)).b;
   light+=vec3(.95,.94,.69)*(.31+.37*glint)*exp(-dot(spot,spot)*185.);
   light+=vec3(.06,.27,.49)*exp(-abs(spot.y)*307.-abs(spot.x)*4.)*glint;
   light+=vec3(.75,.96,1.)*exp(-65.*(x*x+(h-.19)*(h-.19)))*.26;
   light*=mix(vec3(1.),vec3(.79,.39,.81),night);
   float blue=smoothstep(.59,.91,dive);
   light+=vec3(.16,.16,.59)*dive*dive*(.27+.61*beam);
   light+=blue*vec3(.22,.015,.59)*(.36+.61*exp(-dot(st-vec2(.8,.44),st-vec2(.8,.44))*7.));
   gl_FragColor=vec4(light*2.75,.34*(1.-.73*dive));
  }`,{transparent:true,depthTest:false,depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending})
 layer(new T.PlaneGeometry(1,1),shafts,-4)
 return {material:opticsMaterial,update(t,progress,ratio){
  optics.seconds.value=t;optics.dive.value=progress;optics.aspect.value=ratio
 }}
}
