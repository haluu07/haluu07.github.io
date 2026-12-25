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
   const state={width,height,scale,scroll,part,spin,waterTime,shape,day,dx,dy,pan,tilt,cinema,entry}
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
  if(!frame&&awake()&&((stage&&!lost)||spin||scroll!==target||part!==opening)){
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
  const turning=spin>0
  if(turning){
   spin*=Math.exp(-min(.05,dt*.001)*5)
   if(spin<.002)spin=0
  }
  if(ms-painted>=(active?8:30)||settling&&scroll===target){
   draw()
   painted=ms
  }
  if((stage&&!lost)||turning||settling)frame=requestAnimationFrame(animate)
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
  if(snap){scroll=target;part=opening;draw()}
  resume()
 }
 // The screening shares the live reef, lens and water clock.
 function film(progress,paused){
  const entering=!cinema
  cinema=1
  entry=0
  scroll=target=progress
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
 return {ready,restart,boost,seek,film,leave}
}
