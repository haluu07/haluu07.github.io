// Two depth layers keep the portrait still while particles orbit it in 3D.
function orbits(isMoving){
 const node=document.querySelector('#orbit'), home=document.querySelector('#home')
 const far=document.querySelector('#far'),near=document.querySelector('#near'),sky=document.querySelector('#stars')
 let size,w,h,px=0,py=0,x=0,y=0,t=0,last=0,frame,visible=true,flare=0
 const tau=2*Math.PI,cos=Math.cos,sin=Math.sin
 let seed=793
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 const particles=Array.from({length:450},()=>[random()*tau,.294+random()*.165,random()-.5,random(),random()])
 const lights=Array.from({length:260},()=>[random(),random(),random(),random()*tau])
 function configure(c,a,b){
  const g=c.getContext('2d'),scale=Math.min(window.devicePixelRatio,2)
  c.width=a*scale;c.height=b*scale;g.setTransform(scale,0,0,scale,0,0)
  return g
 }
 let back,front,field
 function resize(){
  size=node.offsetWidth;w=home.clientWidth;h=home.clientHeight
  back=configure(far,size,size);front=configure(near,size,size);field=configure(sky,w,h)
  paint()
 }
 function ball(g,u,v,r,strong){
  const glow=g.createRadialGradient(u,v,0,u,v,r*2.2)
  glow.addColorStop(0,'#528eff88');glow.addColorStop(1,'#2365ff00')
  g.fillStyle=glow;g.beginPath();g.arc(u,v,2.2*r,0,tau);g.fill()
  const s=g.createRadialGradient(u-r*.38,v-r*.51,0,u,v,r)
  for(const [pos,color] of [[0,'#ffffff'],[.12,'#d9f3ff'],[.28,strong?'#9ebfff':'#c6a6ff'],[.53,'#3056d8'],[.77,'#0a1642'],[.91,'#274ecc'],[1,'#a1cfff']])s.addColorStop(pos,color)
  g.fillStyle=s;g.beginPath();g.arc(u,v,r,0,tau);g.fill()
 }
 function spark(g,u,v,r){
  const shine=g.createRadialGradient(u,v,0,u,v,r)
  shine.addColorStop(0,'#ffffff');shine.addColorStop(.11,'#b4edff');shine.addColorStop(.26,'#4f93ffc4');shine.addColorStop(1,'#196eff00')
  g.fillStyle=shine;g.fillRect(u-r,v-r,2*r,2*r)
 }
 function background(){
  const g=field,day=document.body.classList.contains('day')
  g.clearRect(0,0,w,h)
  g.fillStyle=day?'#4060be':'#c0daff'
  for(const [a,b,r,f] of lights){
   g.globalAlpha=.12+r*(.33+.21*sin(t*.7+f))
   g.beginPath();g.arc(a*w+8*sin(t*.25+f)+x*r*12,b*h+5*cos(f+t*.22),r*1.22+.27,0,tau);g.fill()
  }
  g.globalAlpha=1
  for(let j=0;j<30;j++){
   const a=j/29
   g.strokeStyle='rgba('+(day?'68,100,216':'108,145,255')+','+(.045+.095*sin(a*Math.PI))+')'
   g.lineWidth=.8;g.beginPath()
   for(let i=0;i<=120;i++){
    const p=i/120
    const v=h*(.864+.032*sin(p*8+t*.53+a*1.7)+.065*a-.15*p*p+.027*cos(p*11-a*3+t*.39)+.073*sin(p*5.2+a*2.2+t*.13))
    g.lineTo(p*w,v)
   }
   g.stroke()
  }
 }
 function paint(){
  if(!size)return
  background()
  back.clearRect(0,0,size,size);front.clearRect(0,0,size,size)
  const mid=size/2
  // Plane tilt and rotation give each orbital band its own depth and parallax.
  function project(a,r,tilt,angle,vertical=0){
   const X=cos(a)*r,Y=sin(a)*r*cos(tilt)-vertical*sin(tilt),Z=sin(a)*r*sin(tilt)+vertical*cos(tilt)
   const k=size*1.85/(1.85-Z)
   return [mid+(X*cos(angle)-Y*sin(angle))*k,mid+(X*sin(angle)+Y*cos(angle))*k,Z,k]
  }
  const tilt=1.105+.048*sin(.34*t)+.078*y,rot=-.442+.065*sin(t*.28)+x*.12+.12*flare
  const plane=(a,r,d=0,q=0)=>project(a,r,tilt+d,rot+q)
  // Fine filaments form a twisting luminous ribbon around the primary orbit.
  for(let l=0;l<24;l++){
    const f=l/23
    const a=.36+.046*f
    const base=tilt+.075*f
    const stroke=rot+.056*f
    const alpha=l===0||l===23?.63:.10+.11*sin(f*Math.PI)
    const col=l%3===0?'155,123,255':'88,174,255'
    for(let layer=0;layer<2;layer++){
     const g=layer?front:back
     g.beginPath()
     for(let i=0;i<=95;i++){
       const th=(layer?0:Math.PI)+i*Math.PI/95
       const wave=sin(th*3+t*.56)*(f-.5)
       const [u,v]=project(th,a+wave*.034,base+wave*.18,stroke,.012*wave)
       g.lineTo(u,v)
     }
     g.strokeStyle='rgba('+col+','+alpha+')';g.lineWidth=l===0?1.45:.74;g.stroke()
    }
  }
  // A second family of orbits sweeps behind the portrait.
  for(let j=0;j<5;j++){
   const g=back;g.lineWidth=j===1?1.1:.72
   g.strokeStyle=['#92bfff6e','#a1ceff91','#637cee77','#a273ff8a','#b5e4ff55'][j]
   g.beginPath()
   for(let i=0;i<=180;i++){
    const [u,v]=project(tau*i/180,.278+.033*j,.57+.14*j+.13*sin(t*.27),rot+.24*j+.06*t)
    g.lineTo(u,v)
   }
   g.stroke()
  }
  for(const [a,r,z,k,s] of particles){
   const [u,v,d]=project(a+t*(.096+s*.13),r,tilt+.42*z,rot+.32*z,z*.053)
   const g=d<0||Math.hypot(u-mid,v-mid)<size*.185?back:front
   g.globalAlpha=.38+.52*k;g.fillStyle=k<.45?'#799fff':k<.8?'#a49aff':'#cbfaff'
   g.beginPath();g.arc(u,v,.4+size*(.0005+s*.0016),0,tau);g.fill()
  }
  front.globalAlpha=back.globalAlpha=1
  for(const [a,r,d,q,b,velocity] of [[.42,.423,-.1,.08,.026,.24],[3.25,.405,-.05,.04,.017,.24],[5.3,.339,-.24,.63,.032,-.20],[1.72,.401,.14,-.04,.009,.31],[4.75,.43,-.08,-.01,.013,.33],[2.45,.355,.06,-.17,.011,-.43]]){
   const [u,v,z,k]=plane(a+t*velocity,r,d,q)
   if(Math.hypot(u-mid,v-mid)>size*.218||z<0)ball(z<0?back:front,u,v,k*b,b>.02)
  }
  for(let j=0;j<4;j++){
   const [u,v,z]=plane(t*.54+j*1.57,.386,.04,.02);spark(z>0?front:back,u,v,size*.035)
  }
 }
 function loop(ms){
  if(!visible||document.hidden||!isMoving())return
  if(ms-last>=32){
   t+=Math.min(.055,(ms-last)/1000)*(1+flare*3)
   x+=(px-x)*.09;y+=(py-y)*.09;flare*=.95
   paint();last=ms
  }
  frame=requestAnimationFrame(loop)
 }
 function restart(){cancelAnimationFrame(frame);paint();frame=requestAnimationFrame(loop)}
 new ResizeObserver(resize).observe(home)
 new IntersectionObserver(([ent])=>{visible=ent.isIntersecting;restart()}).observe(home)
 document.addEventListener('visibilitychange',restart)
 home.addEventListener('pointermove',e=>{px=e.clientX/w*2-1;py=e.clientY/h*2-1})
 node.addEventListener('pointerdown',()=>{flare=1})
 resize();restart()
 return {restart,boost:()=>{flare=2.6}}
}
