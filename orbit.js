// Two depth layers keep the portrait still while particles orbit it in 3D.
function orbits(isMoving){
 const node=document.querySelector('#orbit'), home=document.querySelector('#home')
 const far=document.querySelector('#far'),near=document.querySelector('#near'),sky=document.querySelector('#stars')
 let size,w,h,px=0,py=0,x=0,y=0,t=0,last=0,frame,visible=true,flare=0,centerX,centerY
 const horizon=home.querySelector('.horizon')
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
  const box=node.getBoundingClientRect(),area=home.getBoundingClientRect()
  centerX=box.left-area.left+size/2;centerY=box.top-area.top+size/2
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
  // Parallax, occasional meteors and a burst of starlight from the portrait.
  const scroll=isMoving()?Math.min(1,Math.max(0,-home.getBoundingClientRect().top/h)):0
  horizon.style.transform='translate('+(-x*.85)+'%, '+(-y*.8+scroll*8)+'%) scale('+(1.026+scroll*.22)+')'
  for(let i=0;i<3;i++){
   const p=(t+3.1*i)%9.4/1.16
   if(p>=1)continue
   const u=w*([.52,.98,.71][i]-.36*p),v=h*(.05*i+.28*p)
   const dx=w*.135,dy=h*.105
   const line=g.createLinearGradient(u,v,u+dx,v-dy)
   line.addColorStop(0,day?'#4961c6':'#deffff')
   line.addColorStop(.2,'#739fff98');line.addColorStop(1,'#729aff00')
   g.globalAlpha=sin(p*Math.PI)*.78;g.strokeStyle=line
   g.lineWidth=1.25;g.beginPath();g.moveTo(u,v);g.lineTo(u+dx,v-dy);g.stroke()
   spark(g,u,v,10)
  }
  if(flare>.012){
   const age=1-flare
   g.lineWidth=1.3;g.strokeStyle=day?'#455be1':'#cafaff'
   for(const [a,b,s,angle] of lights){
    const r=size*(.2+age*(.32+2.3*b))
    const trail=size*age*flare*(.09+a*.58)
    g.globalAlpha=flare*s
    g.beginPath()
    g.moveTo(centerX+r*cos(angle),centerY+r*sin(angle))
    g.lineTo(centerX+(r+trail)*cos(angle),centerY+(r+trail)*sin(angle))
    g.stroke()
   }
   g.globalAlpha=flare*.8;g.beginPath();g.arc(centerX,centerY,size*(.21+age*.68),0,tau);g.stroke()
  }
  g.globalAlpha=1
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
  const tilt=1.063+.036*sin(.34*t)+.072*y,rot=-.442+.085*sin(t*.28)+x*.21+.25*flare
  const plane=(a,r,d=0,q=0)=>project(a,r,tilt+d,rot+q)
  // Fine filaments form a twisting luminous ribbon around the primary orbit.
  for(let l=0;l<24;l++){
    const f=l/23
    const a=.36+.046*f
    const base=tilt+.075*f
    const stroke=rot+.056*f
    const alpha=l===0||l===23?.75:.13+.18*sin(f*Math.PI)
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
  // Graduations on the two concentric rings rotate in opposite directions.
  for(let ring=0;ring<2;ring++){
   back.save()
   back.translate(mid,mid)
   back.rotate(t*(ring?.084:-.145))
   back.strokeStyle=ring?'#95bcff94':'#a4e4ffbb'
   back.lineWidth=ring?.9:1.4
   back.setLineDash(ring?[1.2,size*.006]:[size*.061,size*.035])
   back.beginPath();back.arc(0,0,size*(ring?.245:.226),0,tau);back.stroke()
   back.restore()
  }
  for(let j=0;j<3;j++){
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
  // Depth-sorted long-exposure trails attached to moving points of light.
  for(let j=0;j<3;j++){
   const a=t*.63+j*tau/3
   let [u,v,z]=plane(a,.389,.04,.02)
   spark(z>0?front:back,u,v,size*.05)
   for(let n=1;n<=26;n++){
    const [m,b,d]=plane(a-n*.033,.389,.04,.02)
    const g=d>0?front:back
    g.globalAlpha=(1-n/27)*.86
    g.beginPath();g.moveTo(u,v);g.lineTo(m,b)
    g.lineWidth=size*.008;g.strokeStyle=j===1?'#9567ff66':'#4278ff55';g.stroke()
    g.lineWidth=size*.0022;g.strokeStyle=j===1?'#e8aeff':'#91eaff';g.stroke()
    g.globalAlpha=1;u=m;v=b
   }
  }
 }
 function loop(ms){
  if(!visible||document.hidden||!isMoving())return
  if(ms-last>=1000/60-1){
   const dt=Math.min(.055,(ms-last)/1000)
   t+=dt*(1+flare*8)
   const ease=1-Math.exp(-dt*5)
   x+=(px-x)*ease;y+=(py-y)*ease;flare*=Math.exp(-dt*3.1)
   paint();last=ms
  }
  frame=requestAnimationFrame(loop)
 }
 function restart(){
  cancelAnimationFrame(frame)
  if(!isMoving())x=y=px=py=flare=0
  paint();frame=requestAnimationFrame(loop)
 }
 new ResizeObserver(resize).observe(home)
 new IntersectionObserver(([ent])=>{visible=ent.isIntersecting;restart()}).observe(home)
 document.addEventListener('visibilitychange',restart)
 home.addEventListener('pointermove',e=>{px=e.clientX/w*2-1;py=(e.clientY-home.getBoundingClientRect().top)/h*2-1})
 home.addEventListener('pointerleave',()=>{px=py=0})
 function boost(){if(isMoving())flare=1}
 node.addEventListener('click',boost)
 resize();restart()
 return {restart,boost}
}
