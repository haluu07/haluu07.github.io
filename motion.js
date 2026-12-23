const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',timeStyle:'medium'})
function updateClock(){
 const time = clock.format(new Date())
 const label = motion ? time : time.slice(0,5)
 if ($('#clock').textContent !== label) $('#clock').textContent = label
}
updateClock()
setInterval(updateClock,1000)
const navLinks = [...document.querySelectorAll('nav a')]
const timeline = $('.timeline')
// Scroll is the playhead. Measure normal-flow positions separately from painting
// so that the transforms never feed back into the next frame's progress.
const scrollScenes=[]
const clamp01=value=>Math.min(1,Math.max(0,value))
const easeOut=p=>1-(1-p)**2
const all=selector=>[...document.querySelectorAll(selector)]
const home=$('#home'),gallery=$('.gallery')
function sceneFor(el,span,paint,lag=0){
 scrollScenes.push({el,span,paint,lag,top:0,last:-1,owner:el.closest('a,button')||el})
}
function lift(el,p,amount=32){
 const f=1-easeOut(p)
 el.style.opacity=p===1?'':String(1-f)
 el.style.translate=p===1?'':'0 '+(amount*f).toFixed(2)+'px'
}
for(const el of all('.over,.index-count,.views,.identity,.end small,.end .actions')){
 sceneFor(el,.18,p=>lift(el,p,22))
}
for(const heading of all('h2')){
 // Keep the original word boundaries for both languages and screen readers.
 const words=[]
 const parts=heading.textContent.split(/(\s+)/).map(token=>{
  if(!token.trim())return token
  const mask=document.createElement('span'),word=document.createElement('span')
  mask.className='word-mask'
  word.textContent=token
  mask.append(word)
  words.push(word)
  return mask
 })
 heading.replaceChildren(...parts)
 sceneFor(heading,.29,p=>{
  words.forEach((word,i)=>{
   const q=clamp01(p*1.48-.48*i/Math.max(1,words.length-1))
   const f=(1-q)**2
   word.style.transform=q===1?'':'perspective(600px) translateY('+(111*f)+'%) rotateX('+(-50*f)+'deg)'
   word.style.opacity=q===1?'':String(q)
  })
 })
}
for(const [i,link] of all('.work').entries()){
 const screen=link.querySelector('.screen'),preview=link.querySelector('.preview')
 sceneFor(screen,.40,p=>{
  const f=(1-p)**2
  // The frame opens while the cover settles from a closer crop.
  const side=(i%2?1:-1)
  screen.style.clipPath=p===1?'':'inset(0 '+(f*13)+'% '+(f*90)+'% round '+(13+f*27)+'px)'
  screen.style.opacity=p===1?'':String(Math.min(1,p*3))
  preview.style.transform=p===1?'':'scale('+(1+.22*f)+') translate('+(side*f*4)+'%, '+(-f*5)+'%)'
 },i%2 ? .052 : 0)
}
for(const el of all('.work h3,.work p,.timeline article,.skill-list h3,.award')){
 sceneFor(el,.2,p=>lift(el,p,el.matches('.timeline article,.award')?42:26))
}
for(const group of all('.tags')){
 const chips=[...group.children]
 sceneFor(group,.22,p=>{
  chips.forEach((chip,i)=>lift(chip,clamp01(1.55*p-.55*i/Math.max(1,chips.length-1)),18))
 })
}
function revealModel(el,view){
 sceneFor(el,view ? .58 : .36,p=>{
  const f=(1-p)**2
  el.style.opacity=p===1?'':String(1-f)
  el.style.scale=p===1?'':String(1-.16*f)
  view?.setProgress(p)
 })
}
revealModel($('#sculpture'))
// The unbundled page fetches its calendar after the other sections mount.
cityReady.then(view=>{
 if(!view)return
 for(const el of all('#data>small,.controls,.stats>div'))sceneFor(el,.2,p=>lift(el,p,24))
 revealModel($('#town'),view)
 layoutChanged()
})
let pending=false,dirty=true,homeHeight=0,limit=0,isGrid=false
function measureScenes(){
 dirty=false
 limit=html.scrollHeight-innerHeight
 homeHeight=home.offsetHeight
 isGrid=!gallery.classList.contains('rows')&&innerWidth>760
 for(const item of scrollScenes){
  let node=item.el,y=0
  while(node){
   y+=node.offsetTop
   node=node.offsetParent
  }
  item.top=y
  item.last=-1
 }
}
function scheduleScroll(){
 if(!pending)requestAnimationFrame(trackPage)
 pending=true
}
function layoutChanged(){dirty=true;scheduleScroll()}
function trackPage(){
 pending=false
 if(dirty)measureScenes()
 const y=Math.max(0,window.scrollY),h=innerHeight
 const section=navLinks.filter(a=>$(a.hash).getBoundingClientRect().top<=h*.42).at(-1)
 const box=timeline.getBoundingClientRect()
 const depth=motion?clamp01((h*.72-box.top)/box.height):1
 const focused=document.activeElement?.matches(':focus-visible')?document.activeElement:null
 const atEnd=limit-y
 const heroShift=motion?clamp01(y/Math.max(homeHeight,1)):0
 if(y<=homeHeight+200)home.style.setProperty('--scroll',heroShift.toFixed(4))
 timeline.style.setProperty('--depth',depth)
 for(const link of navLinks)link.classList.toggle('active',link===section)
 $('header').classList.toggle('scrolled',y>16)
 $('#progress').style.transform='scaleX('+clamp01(y/Math.max(1,limit))+')'
 for(const item of scrollScenes){
  const span=Math.min(item.el.id==='town'?550:415,h*item.span)
  const lead=h*.995-(isGrid?item.lag*h:0)
  const travel=y+lead-item.top
  const focusedHere=focused&&(item.owner===focused||item.el.contains(focused))
  const p=!motion||focusedHere?1:clamp01(Math.max(travel/span,1-atEnd/span))
  if(p===item.last)continue
  item.last=p
  item.paint(p)
 }
}
window.addEventListener('scroll',scheduleScroll,{passive:true})
window.addEventListener('resize',layoutChanged)
window.addEventListener('pageshow',layoutChanged)
window.addEventListener('preferences',()=>{layoutChanged();updateClock()})
document.addEventListener('focusin',scheduleScroll)
document.addEventListener('focusout',scheduleScroll)
const geometry=new ResizeObserver(layoutChanged)
for(const el of all('body,.block,.gallery,.work,.hero,footer'))geometry.observe(el)
document.fonts.ready.then(layoutChanged)
trackPage()
for(const award of document.querySelectorAll('.award')){
 award.onpointermove=e=>{
  if(!motion||e.pointerType==='touch')return
  const rect=award.getBoundingClientRect()
  award.style.setProperty('--u',(e.clientX-rect.left)/rect.width*100+'%')
 }
}

// Mount just one silent preview, and only in response to deliberate hovering.
let hoverTimer, player, currentCard
function releasePreview(){
 clearTimeout(hoverTimer)
 if(!player)return
 player.pause()
 player.removeAttribute('src')
 player.load()
 player.remove()
 currentCard.classList.remove('playing')
 currentCard.querySelector('.elapsed').style.transform=''
 player=currentCard=null
}
function preview(link, card){
 const source=media(link.hash.slice(1),'mp4')
 if(!source||!motion||modal.open||document.hidden||!link.matches(':hover'))return
 currentCard=card
 const clip=player=document.createElement('video')
 clip.playsInline=clip.muted=clip.loop=true
 clip.setAttribute('aria-hidden','true')
 clip.src=source
 card.querySelector('.preview').append(clip)
 clip.onplaying=()=>{if(clip===player)card.classList.add('playing')}
 clip.ontimeupdate=()=>{
  if(clip!==player||!clip.duration)return
  card.querySelector('.elapsed').style.transform='scaleX('+clip.currentTime/clip.duration+')'
 }
 clip.play().catch(()=>{if(clip===player)releasePreview()})
}
for(const link of document.querySelectorAll('.work')){
 const card=link.querySelector('.screen')
 link.onpointerenter=e=>{
  if(!motion||e.pointerType!=='mouse')return
  releasePreview()
  hoverTimer=setTimeout(()=>preview(link,card),330)
 }
 link.onpointerleave=releasePreview
 link.onclick=()=>{
  releasePreview()
  const rect=card.getBoundingClientRect()
  modal.style.setProperty('--from-x',(rect.x+rect.width/2-innerWidth/2)*.56+'px')
  modal.style.setProperty('--from-y',(rect.y+rect.height/2-innerHeight/2)*.56+'px')
 }
}
document.addEventListener('visibilitychange',releasePreview)
window.addEventListener('preferences',()=>{
 if(modal.open||!motion)releasePreview()
 if(!modal.open||modal.dataset.app==='terminal'){
  modal.style.removeProperty('--from-x')
  modal.style.removeProperty('--from-y')
 }
 if(!motion){
  document.body.classList.remove('arriving')
  document.querySelectorAll('.screen').forEach(card=>card.style.transform='')
 }
})

// A point keeps its identity as it moves between four parametric surfaces.
function skillModel(){
 const control=$('#sculpture')
 const canvas=control.querySelector('canvas')
 const context=canvas.getContext('2d')
 const categories=[...document.querySelectorAll('.skill-list section')]
 control.title=control.ariaLabel=t('Chuyển mô hình kỹ năng 3D','Cycle 3D skill models')
 const {cos,sin,PI}=Math
 const tau=PI*2, count=1728, cols=48, rows=count/cols
 function surface(i){
  const u=i%cols/cols, v=Math.floor(i/cols)/rows
  const a=u*tau,b=v*tau
  const theta=Math.acos(1-2*(v+.5/rows))
  const r=.71+.12*sin(5*a+theta*4)*sin(3*theta)
  const arc=i%144*tau/144, cross=Math.floor(i/144)*tau/12
  const knot=.52+.22*cos(3*arc)+.102*cos(cross)
  const strand=i%2?PI:0, angle=v*PI*3+strand
  return [
   [r*cos(a)*sin(theta),r*cos(theta),r*sin(a)*sin(theta)],
   [knot*cos(arc*2),knot*sin(arc*2),.39*sin(3*arc)+.102*sin(cross)],
   [(.54+.14*cos(a))*cos(angle),1.58*(v-.49)+.14*sin(a),(.54+.14*cos(a))*sin(angle)],
   [1.65*(u-.5),.28*sin(a*1.4+b*.8)+.1*cos(2*b),1.3*(v-.5)]
  ]
 }
 const forms=Array.from({length:count},(_,i)=>surface(i))
 const dots=forms.map(f=>f[0].slice())
 const projected=dots.map(()=>[0,0,0])
 let target=0, w, h, frame, last=0, time=0, elapsed=0, cursorX=0, cursorY=0, locked=false, visible=false
 function select(index){
  target=index
  elapsed=0
  categories.forEach((row,i)=>row.classList.toggle('current',index===i))
  if(!motion)draw(1)
 }
 function draw(mix){
  if(!w||!h)return
  const g=context, unit=Math.min(h,w)*.482
  g.clearRect(0,0,w,h)
  g.globalCompositeOperation=day?'source-over':'lighter'
  const pitch=.36+.25*cos(time*.39)+.35*cursorY
  const yaw=time*.49+.65*cursorX
  const cx=cos(pitch),sx=sin(pitch),cy=cos(yaw),sy=sin(yaw)
  for(let i=0;i<count;i++){
   const p=dots[i],dest=forms[i][target]
   for(let axis=0;axis<3;axis++)p[axis]+=(dest[axis]-p[axis])*mix
   const x=p[0]*cy+p[2]*sy, z=p[2]*cy-p[0]*sy
   const y=p[1]*cx-z*sx, depth=p[1]*sx+z*cx
   const k=unit*3.7/(3.7-depth)
   const point=projected[i]
   point[0]=w/2+(x*.93-y*.36)*k
   point[1]=h/2+(y*.93+x*.36)*k
   point[2]=depth
  }
  g.globalAlpha=day?.24:.3
  g.strokeStyle=day?'#203cec':'#67b5ff'
  g.lineWidth=.65
  g.beginPath()
  const stride=target===1?144:cols
  for(let i=0;i<count;i++){
   const [x,y]=projected[i]
   if(i+stride<count){
    const other=projected[i+stride]
    g.moveTo(x,y);g.lineTo(other[0],other[1])
   }
   const step=target===2?2:1
   if(i%stride>=stride-step||(target!==1 && i%4))continue
   const next=projected[i+step]
   g.moveTo(x,y);g.lineTo(next[0],next[1])
  }
  g.stroke()
  for(let i=0;i<count;i++){
   const [x,y,z]=projected[i], k=Math.max(0,Math.min(1,.52+.53*z))
   const size=(.35+k*1.12)*Math.min(1.12,unit/128)
   g.fillStyle=day?(y>h/2?'#3f23e0':'#1341eb'):(y>h/2?'#75a2ff':'#b0f5ff')
   g.globalAlpha=.18+.8*k
   g.beginPath();g.arc(x,y,size,0,tau);g.fill()
   if(k>.68 && i%8===0){
    g.globalAlpha=.15;g.beginPath();g.arc(x,y,size*3,0,tau);g.fill()
   }
  }
  g.globalAlpha=1
 }
 function animate(ms){
  if(!visible||!motion||modal.open||document.hidden)return
  if(ms-last>30){
   const dt=Math.min(.06,(ms-last)/1000)
   last=ms;time+=dt
   if(!locked)elapsed+=dt
   if(elapsed>4.4)select((target+1)%4)
   draw(1-Math.exp(-dt*4.8))
  }
  frame=requestAnimationFrame(animate)
 }
 function refresh(){
  cancelAnimationFrame(frame)
  draw(motion?0:1)
  frame=requestAnimationFrame(animate)
 }
 new ResizeObserver(()=>{
  const scale=Math.min(2,devicePixelRatio)
  w=control.clientWidth;h=control.clientHeight
  canvas.width=w*scale;canvas.height=h*scale
  context.setTransform(scale,0,0,scale,0,0)
  refresh()
 }).observe(control)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(control)
 categories.forEach((row,i)=>{
  row.onpointerenter=e=>{if(e.pointerType==='mouse'){locked=true;select(i)}}
  row.onpointerleave=()=>{locked=false}
  row.onclick=()=>select(i)
 })
 control.onclick=()=>select((target+1)%categories.length)
 control.onpointermove=e=>{
  if(!motion||e.pointerType==='touch')return
  const box=control.getBoundingClientRect()
  cursorX=(e.clientX-box.left)/w-.5;cursorY=(e.clientY-box.top)/h-.5
 }
 control.onpointerleave=()=>{cursorX=cursorY=0}
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('preferences',refresh)
 select(0)
}
skillModel()
flight.prepare()

// Optional sound design. No audio context is started until the listener opts in.
function soundtrack(){
 const toggle=$('#sound')
 const AudioEngine=window.AudioContext||window.webkitAudioContext
 if(!AudioEngine){toggle.hidden=true;return}
 let audio,master,timer,bar=0,enabled=false
 const score=[
  [110,164.81,220,261.63,329.63],
  [87.31,130.81,174.61,220,329.63],
  [130.81,196,261.63,329.63,392],
  [98,146.83,196,293.66,329.63]
 ]
 function note(hz,gain,attack,life,delay=0){
  const start=audio.currentTime+delay
  const osc=audio.createOscillator(),amp=audio.createGain()
  osc.frequency.value=hz
  amp.gain.setValueAtTime(0,start)
  amp.gain.linearRampToValueAtTime(gain,start+attack)
  amp.gain.exponentialRampToValueAtTime(.0001,start+life)
  osc.connect(amp).connect(master);osc.start(start);osc.stop(start+life)
 }
 function play(){
  const chord=score[bar++%score.length]
  chord.forEach((hz,i)=>note(hz,.068-i*.009,1.45,8,.115*i))
  note(chord[3]*2,.025,.04,3,.12)
  note(chord[4]*2,.018,.04,3.3,1.5)
 }
 function label(){
  toggle.setAttribute('aria-pressed',String(enabled))
  toggle.querySelector('span').textContent=enabled?t('Tắt âm thanh','Mute sound'):t('Bật âm thanh','Enable sound')
  toggle.title=toggle.querySelector('span').textContent
 }
 label()
 async function update(){
  clearInterval(timer)
  if(!audio)return
  if(!enabled||document.hidden){await audio.suspend();return}
  try{await audio.resume()}catch{enabled=false;label();return}
  if(enabled&&!document.hidden){play();timer=setInterval(play,4400)}
 }
 toggle.onclick=()=>{
  if(!audio){
   try{audio=new AudioEngine()}catch{toggle.hidden=true;return}
   master=audio.createGain()
   master.gain.value=.52
   master.connect(audio.destination)
  }
  enabled=!enabled;label();update()
 }
 document.addEventListener('visibilitychange',update)
 window.addEventListener('pagehide',()=>{if(audio){enabled=false;label();update()}})
 for(const target of document.querySelectorAll('#ignite,#replay,.chooser button,.work,.reel-link,#sculpture')){
  target.addEventListener('click',()=>{
   if(!enabled)return
   note(440,.056,.025,1.1)
   note(659.26,.036,.02,1.5,.09)
  })
 }
}
soundtrack()

// Fold a ruled surface into a flowing ribbon. Stop painting outside the viewport.
function ribbon(){
 const c=$('#silk'),g=c.getContext('2d')
 let width,height,visible=false,frame=0,phase=0,last=0
 function draw(){
  const w=width,h=height
  g.clearRect(0,0,w,h)
  const paint=g.createLinearGradient(0,0,w,h*.2)
  paint.addColorStop(0,'rgba(119,181,255,0)')
  paint.addColorStop(.26,'#79a7ff')
  paint.addColorStop(.66,'#f0faff')
  paint.addColorStop(1,'#95a5ff')
  g.strokeStyle=paint
  for(let i=0;i<=84;i++){
   const v=i/84-.5
   g.beginPath()
   for(let j=0;j<=160;j++){
    const u=j/160,theta=phase+u*6.4+v*1.95
    const x=u*w
    const y=h*(.54+.27*Math.sin(theta)+v*.54*Math.cos(phase*.65+u*8)+.048*Math.cos(theta*2.5))
    g.lineTo(x,y)
   }
   g.globalAlpha=.42+.19*Math.sin(v*9+phase)
   g.lineWidth=i%14?.85:1.65;g.stroke()
  }
 }
 function step(ms){
  if(!visible||!motion||document.hidden||modal.open)return
  if(ms-last>36){
   phase+=Math.min(65,ms-last)*.00043
   last=ms
   draw()
  }
  frame=requestAnimationFrame(step)
 }
 function reset(){
  cancelAnimationFrame(frame)
  if(!visible)return
  draw()
  frame=requestAnimationFrame(step)
 }
 new ResizeObserver(()=>{
  const k=Math.min(1.7,devicePixelRatio)
  width=c.clientWidth;height=c.clientHeight
  c.width=width*k;c.height=height*k
  g.setTransform(k,0,0,k,0,0)
  reset()
 }).observe(c)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reset()}).observe(c)
 document.addEventListener('visibilitychange',reset)
 window.addEventListener('preferences',reset)
}
ribbon()
