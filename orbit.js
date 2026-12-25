// Two swells travelling along the camera's 59-unit path. A small phase
// offset lets neighbouring objects sample the same current at different depths.
function crossCurrent(progress,phase=0){
 const d=progress*59
 return .74*Math.sin(d*.83-phase)+.26*Math.sin(d*1.39-phase*.63)
}

// The last few metres of water pass in front of the content. Use the same
// sun projection, dive distance and clock as the reef, including on rewind.
function nearWater(canvas){
 const g=canvas.getContext('2d')
 if(!g)return ()=>{}
 const {sin,cos,min,sqrt,PI}=Math
 const fraction=n=>n-Math.floor(n)
 const motes=Array.from({length:96},(_,i)=>({
  a:i*2.39996,r:sqrt(fraction(i*.618+.13)),z:fraction(i*.75488),
  bubble:i%13===3
 }))
 // Cache the soft edge of each light shaft and particle. Blit with affine
 // transforms into a low-resolution transparent buffer, never read WebGL back.
 function sprite(size,paint){
  const c=document.createElement('canvas')
  c.width=c.height=size
  const ctx=c.getContext('2d')
  paint(ctx,size)
  return c
 }
 const shafts=['108,245,255','157,169,255'].map(color=>sprite(128,(ctx,s)=>{
  const ray=ctx.createLinearGradient(0,0,s,0)
  for(const [x,a] of [[0,0],[.32,.45],[.48,1],[.62,.62],[1,0]])ray.addColorStop(x,'rgba('+color+','+a+')')
  ctx.fillStyle=ray
  ctx.beginPath();ctx.moveTo(.41*s,0);ctx.lineTo(.59*s,0);ctx.lineTo(s,s);ctx.lineTo(0,s);ctx.fill()
  ctx.globalCompositeOperation='destination-in'
  const falloff=ctx.createLinearGradient(0,0,0,s)
  falloff.addColorStop(0,'white');falloff.addColorStop(.38,'#ffffff74');falloff.addColorStop(1,'#fff0')
  ctx.fillStyle=falloff;ctx.fillRect(0,0,s,s)
 }))
 const spark=sprite(32,ctx=>{
  const light=ctx.createRadialGradient(16,16,0,16,16,16)
  for(const [x,c] of [[0,'#f4ffff'],[.12,'#acfcffcf'],[.3,'#93eeff54'],[1,'#87ccff00']])light.addColorStop(x,c)
  ctx.fillStyle=light;ctx.fillRect(0,0,32,32)
 })
 const bubble=sprite(48,ctx=>{
  ctx.strokeStyle='#b6faff66';ctx.lineWidth=2
  ctx.beginPath();ctx.ellipse(24,24,19,17,.22,0,2*PI);ctx.stroke()
  ctx.strokeStyle='#ecffff';ctx.lineWidth=4;ctx.lineCap='round'
  ctx.beginPath();ctx.arc(24,24,15,3.94,4.49);ctx.stroke()
  ctx.drawImage(spark,12,24,24,20)
 })
 let last=-1,depth=-1,mode
 return (w,h,t,d,sun,pan,tilt,day)=>{
  const scale=min(1,sqrt(420000/(w*h)))
  const width=Math.floor(w*scale),height=Math.floor(h*scale)
  if(canvas.width!==width||canvas.height!==height){
   canvas.width=width;canvas.height=height
  }else if(mode===day&&depth===d&&t-last<.032)return
  last=t;depth=d;mode=day
  g.resetTransform();g.clearRect(0,0,width,height)
  // Project a fan just above the surface, along the shader's -.34 slope.
  for(let i=0;i<9;i++){
   const a=i*7.59+d*3.6
   const slope=-.34+.115*(i-4)+.032*sin(t*.49+a)
   const size=(.08+.22*fraction(i*.721))*h
   const x=sun*w+(.024*(i-4)+.012*cos(t*.36+a))*h
   g.setTransform(scale,0,slope*scale,scale,x*scale,-.13*h*scale)
   g.globalAlpha=(.076+.035*sin(a+t*.72))*(1-.56*d)
   g.drawImage(shafts[day?0:1],-size/2,0,size,h*1.12)
  }
  g.setTransform(scale,0,0,scale,0,0)
  const count=min(motes.length,Math.ceil(w*h/11500))
  const drift=crossCurrent(d)*min(w*.032,h*.026)
  for(let i=0;i<count;i++){
   const {a,z,r,bubble:isBubble}=motes[i]
   const p=fraction(z+d*4.8),k=.59+p*p*.94
   const x=w*(.5+k*r*cos(a)*.96)+h*(.033*sin(t*.41+a+d*14)-pan*.035*k)+drift*k
   const y=h*(fraction(.5+k*r*sin(a)*.94-t*(isBubble?.052:.012)-tilt*.025*k+d*.8)*1.16-.08)
   const size=(isBubble?15:i%7?8:30)*k
   if(x < -size||x > w+size)continue
   g.globalAlpha=p*(1-p)*(1.42+.57*cos(a+t))*(isBubble||i%7?1:.46)
   g.drawImage(isBubble?bubble:spark,x-size/2,y-size/2,size,size)
  }
 }
}

// Scroll sets the camera path. Surface light has a separate, pausable clock.
function orbits(isMoving){
 const root=document.querySelector('#orbit')
 let canvas=root.querySelector('canvas')
 const handle=document.querySelector('#ignite'), poster=root.querySelector('.poster')
 const {PI,min,max}=Math
 let stage,shape=0,drag,dx=0,dy=0,spin=0,moved=false,scroll=0,part=0,lost=false,waterTime=0
 const clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x))
 // A single frame loop handles native scroll, idle water and manual rotation.
 // Ease wheel steps briefly, settle exactly on the target and skip long jumps.
 let frame=0,previous=0,painted=0,target=0,opening=0,changed=0,initial=true
 let resolveReady
 const ready=new Promise(resolve=>{resolveReady=resolve})
 let width,height,quality=1,pan=0,tilt=0,aimX=0,aimY=0,cinema=0,entry=0
 let worker,busy=false,queued=null,expiry,blob,filmPaused=false
 let foreground,onCurrent,trail=0
 function resize(){
  width=max(1,root.clientWidth);height=max(1,root.clientHeight)
  draw()
 }
 function releaseURL(){
  if(blob)URL.revokeObjectURL(blob)
  blob=null
 }
 function presented(){
  if(lost||root.classList.contains('rendered'))return
  clearTimeout(expiry)
  root.classList.remove('starting')
  root.classList.add('rendered')
  root.dataset.renderer=worker?'worker':'main'
  resolveReady()
  resume()
 }
 function draw(){
  if(document.hidden)return
  if(stage&&!lost){
   const scale=min(devicePixelRatio,1.55,1880/width,Math.sqrt(1720000/(width*height)))*quality
   const sunX=.74-.39*ease((scroll-.04)/.34)+.24*ease((scroll-.54)/.46)
   if(!cinema&&!flight.active){
    foreground??=nearWater(document.querySelector('#shallows'))
    foreground(width,height,waterTime,scroll,sunX,pan,tilt,day)
   }
   const state={width,height,scale,scroll,part,spin,waterTime,shape,day,dx,dy,pan,tilt,cinema,entry,sunX}
   if(worker){
    // At most one frame in flight. Fast wheel input replaces the pending
    // state instead of building a queue of obsolete camera positions.
    if(busy){queued=state;return}
    busy=true
    worker.postMessage(state)
   }else{
    samples++
    stage.draw(state)
    presented()
   }
  }else{
   const u=ease(part)
   poster.style.opacity=String(1-u)
   poster.style.transform='translate('+(u*22)+'%,'+(-u*64)+'%) rotate('+(dx*42+spin*57+u*24)+'deg)'
  }
 }
 function loss(e){
  e?.preventDefault();lost=true
  root.classList.remove('rendered','starting')
  window.dispatchEvent(new Event('diveunavailable'))
  draw()
 }
 function restore(){
  lost=false;busy=false;queued=null
  restart()
 }
 const source=document.querySelector('#dive-engine')
 function fallback(){
  clearTimeout(expiry)
  stage=null
  loss()
  resolveReady()
 }
 function local(){
  clearTimeout(expiry)
  releaseURL()
  if(worker){
   worker.terminate()
   worker=null;busy=false;queued=null;stage=null
   const fresh=canvas.cloneNode(false)
   canvas.replaceWith(fresh);canvas=fresh
  }
  async function start(){
   try{
    canvas.addEventListener('webglcontextlost',loss)
    canvas.addEventListener('webglcontextrestored',()=>requestAnimationFrame(restore))
    stage=await createOcean(canvas,devicePixelRatio)
    if(!stage)return fallback()
    lost=false
    restart()
   }catch(e){console.warn('Static ocean',e);fallback()}
  }
  if(typeof createOcean==='function'||!source){start();return}
  const tag=document.createElement('script')
  if(source.dataset.src){
   tag.onload=start;tag.onerror=fallback;tag.src=source.dataset.src
   document.head.append(tag)
  }else{
   tag.textContent=source.textContent;document.head.append(tag);tag.remove()
   start()
  }
 }
 function watchWorker(ms){
  clearTimeout(expiry)
  if(document.hidden||!worker||lost||root.classList.contains('rendered'))return
  expiry=setTimeout(()=>{if(!document.hidden&&worker&&!lost)local()},ms)
 }
 function connect(){
  if(!source||!canvas.transferControlToOffscreen||!window.Worker)return local()
  try{
   // Pages starts the download in the head. File URLs use an embedded copy.
   if(source.dataset.src&&!source.thread)return local()
   const thread=worker=source.thread||new Worker(blob=URL.createObjectURL(new Blob([source.textContent],{type:'text/javascript'})))
   source.thread=null
   thread.onerror=()=>{if(worker===thread)local()}
   thread.onmessage=({data})=>{
    if(thread!==worker)return
    if(data==='building'){
     releaseURL()
     watchWorker(8000)
     return
    }
    if(data==='fallback')return local()
    if(data==='lost')return loss()
    if(data==='restored')return restore()
    if(data==='ready'){stage=thread;draw();return}
    if(data!=='drawn')return
    busy=false;samples++
    if(!lost)presented()
    if(queued&&!lost&&!document.hidden){
     busy=true;thread.postMessage(queued)
    }
    queued=null
   }
   const surface=canvas.transferControlToOffscreen()
   thread.postMessage({canvas:surface,ratio:devicePixelRatio},[surface])
   // Give a slow download longer than shader setup. Don't start a second
   // download merely because a hidden tab throttled the first frame.
   watchWorker(30000)
  }catch{local()}
 }
 function awake(){
  return isMoving()&&!filmPaused&&!document.hidden&&!modal.open&&!flight.active
 }
 let samples=0,sampleFrom=0,activeFrames=0,headroom=0
 function resume(){
  if(!frame&&awake()&&((stage&&!lost)||spin||scroll!==target||part!==opening||trail!==scroll)){
   previous=sampleFrom=performance.now();samples=activeFrames=headroom=0
   frame=requestAnimationFrame(animate)
  }
 }
 function animate(ms){
  frame=0
  if(!awake())return
  const dt=min(50,max(0,ms-previous))
  const looking=Math.abs(aimX-pan)+Math.abs(aimY-tilt)>.001
  const follow=1-Math.exp(-dt/128)
  pan=looking?pan+(aimX-pan)*follow:aimX
  tilt=looking?tilt+(aimY-tilt)*follow:aimY
  if(entry)entry=Math.max(0,entry-dt/1050)
  const settling=scroll!==target||part!==opening
  const active=settling||spin>0||looking||entry||cinema
  if(active)activeFrames++
  // Change resolution only under sustained pressure, with headroom to
  // avoid oscillation. Geometry, lighting and motion are never removed.
  if(stage&&!lost&&ms>sampleFrom+1200){
   const rate=1000*samples/(ms-sampleFrom)
   // Idle water is deliberately capped. Only full-speed frames can
   // demonstrate spare capacity, and recovery needs two good windows.
   const idle=activeFrames<samples*.5
   if(samples&&rate<(idle?16:25))quality=max(.68,quality-.16)
   headroom=!idle&&rate>50?headroom+1:0
   if(headroom>=2&&quality<1){quality=min(1,quality+.08);headroom=0}
   sampleFrom=ms;samples=activeFrames=0
  }
  previous=ms
  waterTime+=dt*.001
  if(settling){
   const k=ms-changed>154?1:1-Math.exp(-dt/38)
   scroll=k===1?target:scroll+(target-scroll)*k
   part=k===1?opening:part+(opening-part)*k
  }
  // A second, slower layer trails the lens. Its signed distance gives the
  // content a short lift on wheel steps and decays to zero at rest.
  if(!cinema&&(settling||trail!==scroll)){
   trail+=(scroll-trail)*(1-Math.exp(-dt/96))
   if(ms-changed>=620||Math.abs(scroll-trail)<.00004)trail=scroll
   onCurrent?.(scroll,trail)
  }
  const turning=spin>0
  if(turning){
   spin*=Math.exp(-min(.05,dt*.001)*5)
   if(spin<.002)spin=0
  }
  if(ms-painted>=(active?8:30)||settling&&scroll===target){
   draw()
   painted=ms
  }
  if((stage&&!lost)||turning||settling||trail!==scroll)frame=requestAnimationFrame(animate)
 }
 function boost(){
  if(!isMoving()){step(1);return}
  spin=PI*2
  resume()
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
  if(!awake()){
   cancelAnimationFrame(frame);frame=0
   if(!isMoving())spin=entry=pan=tilt=aimX=aimY=0
  }
  draw();resume()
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
 label()
 resize()
 // Give the first paint priority over WebGL context creation.
 if(flight.active)setTimeout(connect,0)
 else connect()
 new ResizeObserver(resize).observe(root)
 window.addEventListener('pointermove',e=>{
  if(!awake()||drag||e.pointerType!=='mouse')return
  aimX=clamp(e.clientX/width)*2-1
  aimY=clamp(e.clientY/height)*2-1
 },{passive:true})
 document.documentElement.addEventListener('pointerleave',()=>{aimX=aimY=0})
 window.addEventListener('landed',()=>{
  if(stage&&awake()&&scroll<.01&&document.body.classList.contains('arriving'))entry=1
  restart()
 })
 document.addEventListener('visibilitychange',()=>{
  watchWorker(30000)
  restart()
 })
 window.addEventListener('pageshow',restart)
 window.addEventListener('preferences',restart)
 const sky=document.querySelector('#sky'),gauge=document.querySelector('#gauge'),meter=gauge.querySelector('span')
 function seek(progress,reveal){
  const depth=(progress*36).toFixed(1).padStart(4,'0')
  if(meter.textContent!==depth)meter.textContent=depth
  gauge.style.setProperty('--at',progress)
  if(!isMoving()){
   progress=0;reveal=reveal>=.72?1:0
  }
  if(!initial&&progress===target&&opening===reveal)return
  const snap=initial||!awake()||Math.abs(progress-target)>.065
  initial=false
  target=progress;opening=reveal
  changed=performance.now()
  sky.style.setProperty('--dive',progress)
  root.style.setProperty('--under',ease(reveal))
  if(snap){
   trail=scroll=target
   part=opening
   onCurrent?.(scroll,trail)
   draw()
  }
  resume()
 }
 // The screening shares the live reef, lens and water clock.
 function film(progress,paused){
  const entering=!cinema
  cinema=1
  entry=0
  trail=scroll=target=progress
  part=opening=clamp(progress/.095)
  sky.style.setProperty('--dive',progress)
  root.style.setProperty('--under',ease(part))
  const changed=paused!==filmPaused
  filmPaused=paused
  if(entering||changed||paused)restart()
 }
 function leave(){
  cinema=0
  filmPaused=false
  initial=true
  // trackPage immediately restores the exact scroll pose on exit.
 }
 return {ready,restart,boost,seek,film,leave,follow(fn){onCurrent=fn}}
}
