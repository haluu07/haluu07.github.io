// A procedural eclipse behind the portrait. The sphere texture is cached after loading;
// the moons, dust and filaments are projected into two planes each frame.
function orbits(isMoving){
 const home=document.querySelector('#home'),element=document.querySelector('#orbit')
 const sky=document.querySelector('#stars')
 const portrait=element.querySelector('.portrait')
 const {sin,cos,PI,min,max,pow,sqrt}=Math, tau=2*PI
 let seed=268
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 const stars=Array.from({length:275},()=>[random(),random(),random(),random()*tau])
 const dust=Array.from({length:640},()=>[tau*random(),random(),random()-.5,random()])
 let size,width,height,back,front,field,time=0,last=0,frame,visible=true
 let dx=0,dy=0,x=0,y=0,flare=0,scroll=0

 function layer(canvas,w,h){
  const g=canvas.getContext('2d'),dpr=min(devicePixelRatio,1.65)
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  return g
 }
 function resize(){
  width=home.clientWidth;height=home.clientHeight
  size=element.offsetWidth
  if(!width||!height||!size)return
  field=layer(sky,width,height)
  back=layer(element.querySelector('#far'),size*1.42,size*1.42)
  front=layer(element.querySelector('#near'),size*1.42,size*1.42)
  paint()
 }
 async function makePlanet(n){
  const surface=document.createElement('canvas')
  surface.width=surface.height=n
  const g=surface.getContext('2d')
  const buf=g.createImageData(n,n),bitmap=buf.data
  const noise=Float32Array.from({length:65536},random)
  function sample(x,y){
   const i=x|0,j=y|0,a=x-i,b=y-j
   const cell=(u,v)=>noise[(u&255)+(v&255)*256]
   return (cell(i,j)*(1-a)+cell(i+1,j)*a)*(1-b)+(cell(i,j+1)*(1-a)+cell(i+1,j+1)*a)*b
  }
  // Share the first frames with the intro, including on slower phones.
  let slice=performance.now()
  for(let v=0;v<n;v++){
   if(v%8===0&&n>128&&performance.now()-slice>6){
    await new Promise(requestAnimationFrame)
    slice=performance.now()
   }
   for(let u=0;u<n;u++){
    const X=(u+.5)*2/n-1,Y=(v+.5)*2/n-1,q=X*X+Y*Y
    if(q>1)continue
    const Z=sqrt(1-q),p=(v*n+u)*4
    let grain=0,weight=.52
    for(let f=3;f<330;f*=2.13){
     grain+=weight*sample((1+X+.33*Z)*f,(1+Y+.5*Z)*f)
     weight*=.62
    }
    const rim=pow(1-Z,3.3)
    const light=max(0,X*.79-Y*.53+Z*.13+.52)
    const intensity=light*(.34+grain*.59)+rim*.93
    const rock=(random()-.5)*.095
    const heat=max(0,intensity+rock)
    bitmap[p]=min(255,13+heat*268)
    bitmap[p+1]=min(255,10+pow(heat,2.45)*56+rim*72)
    bitmap[p+2]=min(255,9+pow(heat,4)*10+rim*52)
    bitmap[p+3]=255
   }
  }
  g.putImageData(buf,0,0)
  globe=surface
  paint()
 }
 let globe
 function glow(g,u,v,r,c,stretch=1){
  g.save();g.translate(u,v);g.scale(1,stretch)
  const light=g.createRadialGradient(0,0,0,0,0,r)
  light.addColorStop(0,c);light.addColorStop(1,'rgba(225,52,7,0)')
  g.fillStyle=light;g.fillRect(-r,-r,r*2,r*2);g.restore()
 }
 function moon(g,u,v,r){
  g.save();g.translate(u,v)
  g.beginPath();g.arc(0,0,r,0,tau);g.clip()
  g.rotate(Math.atan2(-v,-u)+.6)
  g.drawImage(globe,-r,-r,r*2,r*2)
  g.restore()
 }
 function universe(day){
  const g=field
  g.clearRect(0,0,width,height)
  g.fillStyle=day?'#92512a':'#ffdabb'
  for(const [a,b,r,f] of stars){
   const X=a*width+x*r*18+cos(f+time*.23)*6
   const Y=b*height+y*r*16+sin(f+time*.32)*8+scroll*r*60
   g.globalAlpha=(day?.36:.7)*(.62+.36*sin(f+time*.56))*r
   g.beginPath();g.arc(X,Y,.22+1.11*r,0,tau);g.fill()
  }
  g.globalAlpha=1
 }
 function paint(){
  if(!size||!globe)return
  const day=document.body.classList.contains('day')
  universe(day)
  portrait.style.translate=(x*1.24)+'% '+(y*.75+scroll*4)+'%'
  for(const g of [back,front]){
   g.clearRect(0,0,size*1.42,size*1.42)
   g.save()
   g.translate(size*(.71-x*.024),size*(.65-y*.019+scroll*.116))
  }
  const radius=size*(.399+.007*sin(time*.62)+flare*.04+scroll*.06)
  back.save()
  back.rotate(.045*sin(.33*time)+x*.07+.09*flare)
  const halo=back.createRadialGradient(0,0,radius*.88,0,0,radius*1.58)
  halo.addColorStop(0,'#ff5401d9');halo.addColorStop(.25,'#fc4d0e64')
  halo.addColorStop(.65,'#f4531118');halo.addColorStop(1,'#ff480000')
  back.fillStyle=halo;back.fillRect(-size,-size,size*2,size*2)
  back.drawImage(globe,-radius,-radius,radius*2,radius*2)
  back.lineWidth=1.2;back.strokeStyle='#ffb476db'
  back.beginPath();back.arc(0,0,radius,0,tau);back.stroke()
  const sunAngle=-.74+.24*sin(time*.45)
  const fx=cos(sunAngle)*radius,fy=sin(sunAngle)*radius
  back.globalCompositeOperation='lighter'
  glow(back,fx,fy,size*.17,'#ff5106a6')
  glow(back,fx,fy,size*.035,'#ffeabb')
  glow(back,fx,fy,size*.19,'#ffcb83a6',.018)
  back.restore()
  // Perspective projection with a controllable inclination and roll.
  const angle=-.31+x*.18+sin(time*.28)*.072+flare*.29
  const tilt=1.04+y*.13+.058*sin(time*.36)+scroll*.28
  function project(a,r,d=0,roll=0,alt=0){
   const X=r*cos(a),Y=r*sin(a)*cos(tilt+d)-alt*sin(tilt+d)
   const Z=r*sin(a)*sin(tilt+d)+alt*cos(tilt+d), k=size*3.2/(3.2-Z)
   const q=angle+roll
   return [(X*cos(q)-Y*sin(q))*k,(X*sin(q)+Y*cos(q))*k,Z,k]
  }
  // The near track dips below the face before crossing the jacket.
  for(let j=0;j<13;j++){
   const u=j/12
   const r=.49+u*.04
   const sharp=j===0||j===12
   for(let side=0;side<2;side++){
    const g=side?front:back
    g.beginPath()
    for(let i=0;i<=94;i++){
     const a=(side?0:PI)+i*PI/94
     const wave=.015*sin(3*a-time*.65+u*PI)
     const [U,V]=project(a,r+wave,.046*u,.042*u,-.087+wave)
     g.lineTo(U,V)
    }
    g.lineWidth=sharp?1:.72
    g.strokeStyle=sharp?'#ffab6caa':'#ff773f33'
    g.stroke()
   }
  }
  for(let j=0;j<3;j++){
   back.beginPath()
   for(let i=0;i<=164;i++){
    const [U,V]=project(tau*i/164,.48+j*.057,-.85+j*.22,.36+j*.63)
    back.lineTo(U,V)
   }
   back.setLineDash(j===1?[1,5]:[])
   back.strokeStyle=['#ff966947','#ffa375ab','#ffab7b5c'][j]
   back.lineWidth=j===1?1.55:.7;back.stroke()
  }
  back.setLineDash([])
  for(const [a,b,f,h] of dust){
   const [u,v,z]=project(a+time*(.08+.24*h),.47+.12*b,f*.47,f*.36,-.092+.17*f)
   // Keep particles behind the face as the orbit tilts towards the viewer.
   const g=z<0||v<size*.145||(Math.abs(u)<size*.22&&v<size*.24)?back:front
   g.globalAlpha=.35+h*.62;g.fillStyle=h<.6?'#ff7436':'#ffd0a1'
   g.beginPath();g.arc(u,v,.24+size*.00165*h,0,tau);g.fill()
  }
  front.globalAlpha=back.globalAlpha=1
  for(let i=0;i<4;i++){
   const a=i*1.57+time*.53
   const [u,v,z]=project(a,.513,.02,.02,-.087)
   const g=z>0?front:back
   glow(g,u,v,size*.042,'#ff6025ed')
   glow(g,u,v,size*.011,'#fff2cb')
  }
  for(const [a,r,rate,sz] of [[.13,.56,.11,.041],[3.25,.5,.15,.023],[5.45,.545,-.095,.014]]){
   const [u,v,z,k]=project(a+time*rate,r,-.25,.13,-.07)
   moon(z>0&&v>size*.19?front:back,u,v,k*sz)
  }
  if(flare>.01){
   front.save()
   const age=1-flare
   front.globalAlpha=flare
   front.strokeStyle='#ff9545'
   front.lineWidth=.9
   front.beginPath()
   for(const [a,b,h,f] of stars){
    const d=size*(.31+age*(.32+.5*b)),l=d+h*size*.45*age*flare
    front.moveTo(d*cos(f),d*sin(f));front.lineTo(l*cos(f),l*sin(f))
   }
   front.stroke();front.restore()
  }
  front.restore();back.restore()
 }
 function loop(now){
  if(!visible||!isMoving()||document.hidden)return
  if(now-last>=(size<560?31:15)){
   const dt=min(.056,(now-last)/1000)
   time+=dt*(1+flare*11)
   const ease=1-Math.exp(-dt*5)
   x+=(dx-x)*ease;y+=(dy-y)*ease;flare*=Math.exp(-dt*2.4)
   scroll=min(1,max(0,-home.getBoundingClientRect().top/height))
   paint();last=now
  }
  frame=requestAnimationFrame(loop)
 }
 function restart(){
  cancelAnimationFrame(frame)
  if(!isMoving())x=y=dx=dy=scroll=flare=0
  paint();frame=requestAnimationFrame(loop)
 }
 const observer=new ResizeObserver(resize)
 observer.observe(home);observer.observe(element)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;restart()}).observe(home)
 document.addEventListener('visibilitychange',restart)
 home.addEventListener('pointermove',e=>{
  dx=e.clientX/width*2-1;dy=(e.clientY-home.getBoundingClientRect().top)/height*2-1
 })
 home.addEventListener('pointerleave',()=>{dx=dy=0})
 function boost(){if(isMoving())flare=1}
 element.addEventListener('click',boost)
 resize()
 makePlanet(128)
 makePlanet(width<700?512:768)
 restart()
 return {restart,boost}
}
