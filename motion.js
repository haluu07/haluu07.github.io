const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',timeStyle:'medium'})
function updateClock(){
 const time = clock.format(new Date())
 const label = motion ? time : time.slice(0,5)
 if ($('#clock').textContent !== label) $('#clock').textContent = label
}
updateClock()
setInterval(updateClock,1000)
const navLinks = [...document.querySelectorAll('nav a')]
const career=$('.career'),jobs=[...document.querySelectorAll('.timeline article')]
const timeline = $('.timeline')
const milestones=[...career.querySelectorAll('button')]
const dates=['10.2025','03.2025','2023']
milestones.forEach((button,i)=>{
 button.ariaLabel=jobs[i].querySelector('h3').textContent+' · '+dates[i]
 button.onclick=()=>{
  const top=scrollY+timeline.getBoundingClientRect().top+jobs[i].offsetTop+jobs[i].offsetHeight*.5-innerHeight*.55
  scrollTo({top,behavior:motion?'smooth':'instant'})
 }
})
// Scroll is the playhead. Measure normal-flow positions separately from painting
// so that the transforms never feed back into the next frame's progress.
const scrollScenes=[]
const clamp01=value=>Math.min(1,Math.max(0,value))
const easeOut=p=>1-(1-p)**2
const all=selector=>[...document.querySelectorAll(selector)]
const home=$('#home'),gallery=$('.gallery')
// Project imagery becomes relevant after the career sequence.
const coverObserver=new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting){
  gallery.parentElement.classList.add('has-covers')
  coverObserver.disconnect()
 }
},{rootMargin:'1100px 0px'})
coverObserver.observe(gallery)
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
for(const heading of all('main h2, footer h2')){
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
   word.style.transform=q===1?'':'perspective(800px) translate3d('+(f*.35)+'em,'+(f*.65)+'em,'+(-180*f)+'px) rotateX('+(-15*f)+'deg)'
   word.style.opacity=q===1?'':String(q)
  })
 })
}

// Move a line as one piece so baselines and Vietnamese marks stay intact.
// Only the large, already separated words have a small phase difference.
function followWater(){
 const groups=new Map(),visible=new Set()
 let lens=0,trail=0,scale=1
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   for(const layer of groups.get(entry.target)){
    if(entry.isIntersecting)visible.add(layer)
    else {visible.delete(layer);clear(layer)}
   }
  }
  paint(lens,trail)
 },{rootMargin:'180px 0px'})
 function add(el,amount,phase,roll=0){
  if(!el)return
  // Keep reveal translations, perspective transforms and mouse tilt on
  // their own channels. The link and its focus outline never drift.
  const lifted=el.matches('.over,.work h3,.work p,.award,.eyebrow,.role')
  // Observe the stationary parent so a moving child at the viewport edge
  // can't repeatedly turn its own movement on and off.
  const group=el.parentElement
  if(!groups.has(group)){
   groups.set(group,[])
   observer.observe(group)
  }
  groups.get(group).push({el,amount,phase,roll,lifted})
 }
 function clear({el,lifted,roll}){
  el.style[lifted?'transform':'translate']=''
  if(roll)el.style.rotate=''
 }
 function paint(position,behind){
  lens=position;trail=behind
  const wake=Math.tanh((lens-trail)*limit/90)
  const strength=scale*Math.min(1,lens*65,(1-lens)*45)
  for(const layer of visible){
   if(!motion||!strength){clear(layer);continue}
   const {el,amount,phase,roll,lifted}=layer
   const d=lens+(trail-lens)*(roll ? .85 : .32)
   const wave=crossCurrent(d,phase)
   const lift=Math.cos(d*49-phase)
   const a=amount*strength
   const x=(a*(wave+.13*wake)).toFixed(2)+'px'
   const y=(a*(.31*lift+.52*wake)).toFixed(2)+'px'
   if(lifted)el.style.transform='translate3d('+x+','+y+',0)'
   else el.style.translate=x+' '+y
   if(roll)el.style.rotate=(roll*strength*(.82*lift+.18*wake)).toFixed(3)+'deg'
  }
 }
 for(const title of all('h1,main h2,footer h2')){
  Array.from(title.children).forEach((word,i)=>add(word,14,.16*i))
 }
 for(const el of all('.eyebrow,.role,.intro,.over,.work p,.work .tags'))add(el,7,.45)
 for(const el of all('.timeline article,.work h3,.identity img'))add(el,11,.29)
 all('.skill-list section').forEach((el,i)=>add(el,10,.22+i*.25))
 all('.award').forEach((el,i)=>add(el,7,.25+i*.17))
 for(const el of all('.screen'))add(el,24,.78,1.2)
 add($('#sculpture canvas'),17,.69,1)
 cityReady.then(()=>{add($('.stats'),7,.45);add($('#town'),11,.6)})
 scene.follow(paint)
 return ()=>{
  scale=Math.min(1,innerWidth/780,innerHeight/620)
  paint(lens,trail)
 }
}
const fitCurrent=followWater()

for(const [i,link] of all('.work').entries()){
 const screen=link.querySelector('.screen'),preview=link.querySelector('.preview')
 sceneFor(screen,.40,(p,exit)=>{
  const f=(1-p)**2
  // Project the illustration out of the haze. The edge stays diffuse at
  // every depth, including when scrolling back through the gallery.
  const side=(i%2?1:-1)
  const drift=f-exit*exit*.32
  screen.style.opacity=p===1&&!exit?'':String((1-f)*(1-exit*exit))
  preview.style.transform=drift?'perspective(1100px) translate3d('+(side*drift*9)+'%,'+(drift*8)+'%,'+(-240*drift)+'px) rotateY('+(side*14*drift)+'deg)':''
 },i%2 ? .052 : 0)
}
for(const el of all('.work h3,.work p,.skill-list h3,.award')){
 sceneFor(el,.2,p=>lift(el,p,el.matches('.award')?42:26))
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
let skillView,navStops,timelineTop,heights,stops
let pending=false,dirty=true,homeHeight=0,limit=0,isGrid=false
function measureScenes(){
 dirty=false
 if(skillView){
  const section=$('#skills')
  skillView.top=section.offsetTop;skillView.height=section.offsetHeight
 }
 // Layout reads stay in the measurement pass. During a dive only the
 // scroll offset changes, even when individual job titles move in depth.
 navStops=navLinks.map(a=>$(a.hash).getBoundingClientRect().top+scrollY)
 timelineTop=timeline.getBoundingClientRect().top+scrollY
 heights=jobs.map(item=>item.offsetHeight)
 stops=jobs.map((item,k)=>item.offsetTop+heights[k]*(innerWidth<=760?.5:.45))
 limit=html.scrollHeight-innerHeight
 homeHeight=home.offsetHeight
 isGrid=!gallery.matches('.rows,.feature')&&innerWidth>760
 for(const item of scrollScenes){
  let node=item.el,y=0
  while(node){
   // A pinned column's offsetTop includes how far it has already stuck.
   // Its normal position is the start of the section's content box.
   if(node.matches('.split>div:first-child')&&getComputedStyle(node).position==='sticky'){
    y+=parseFloat(getComputedStyle(node.parentElement).paddingTop)
   }else y+=node.offsetTop
   node=node.offsetParent
  }
  item.top=y
  item.imageCenter=item.el.matches('.screen') ? y+item.el.offsetHeight/2 : null
  item.last=-1
 }
 fitCurrent()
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
 const section=navLinks[navStops.findLastIndex(top=>top<=y+h*.42)]
 const progress=clamp01(y/Math.max(1,limit))
 const mobile=innerWidth<=760
 const pinned=motion&&innerWidth>=940&&h>=650
 const readPos=y+h*(mobile ? .55 : .51)-timelineTop
 const i=stops.reduce((best,y,k)=>Math.abs(y-readPos)<Math.abs(stops[best]-readPos)?k:best,0)
 if(career.firstElementChild.textContent!==dates[i])career.firstElementChild.textContent=dates[i]
 const active=readPos<stops[1]?0:1
 const year=(active+clamp01((readPos-stops[active])/(stops[active+1]-stops[active])))/2
 career.style.setProperty('--year',year)
 jobs.forEach((el,k)=>{
  if(i===k&&milestones[k].ariaCurrent!=='step')milestones[k].setAttribute('aria-current','step')
  if(i!==k)milestones[k].removeAttribute('aria-current')
  el.classList.toggle('reading',k===i)
  // Approach each entry in perspective. Leave its central reading area still.
  const dist=(stops[k]-readPos)/h
  const room=Math.max(0,heights[k]/h-(mobile ? .56 : .76))*.5
  const f=motion?clamp01((Math.abs(dist)-room-(mobile ? .21 : .22))/(mobile ? .34 : .39)):0
  if(pinned){
   // In the reading zone the next role approaches the lens as the
   // previous one passes through it. The DOM stays in document order.
   const pitch=heights[k]
   const t=(readPos-stops[k])/pitch
   const shift=Math.min(stops[2],Math.max(stops[0],readPos))-stops[k]
   const edge=clamp01((Math.abs(t)-.21)/.31)
   const fade=edge*edge*(3-2*edge)
   const direction=Math.sign(t)
   el.style.opacity=String(1-fade)
   el.style.transform='translateY('+Math.round(shift*.96-direction*fade*42)+'px)'+(fade?' perspective(1050px) translateZ('+(direction*fade*209)+'px)':'')
   el.style.filter=edge>0&&edge<1?'blur('+(fade*7)+'px)':''
   el.style.pointerEvents=fade>.8?'none':''
   return
  }
  el.style.filter=el.style.pointerEvents=''
  const tilt=Math.sign(dist)*f*f*(mobile ? .27 : 1)
  el.style.transform=f?'perspective(1150px) translateZ('+(-250*tilt)+'px) rotateX('+(13*tilt)+'deg)':''
  el.style.opacity=f?String(1-f*f):''
 })
 if(!modal.open&&!document.body.classList.contains('watching'))scene.seek(progress,clamp01(y/Math.max(1,homeHeight*1.02)))
 $('#gauge').style.setProperty('--visibility',clamp01((y-h*.52)/(h*.3))*clamp01((limit-y)/(h*.34)))
 const focused=document.activeElement?.matches(':focus-visible')?document.activeElement:null
 const atEnd=limit-y
 const heroShift=motion?clamp01(y/Math.max(homeHeight,1)):0
 if(y<=homeHeight+200)home.style.setProperty('--scroll',heroShift.toFixed(4))
 if(skillView)skillView.seek(motion?clamp01((y+h-skillView.top)/(h+skillView.height)):0)
 for(const link of navLinks)link.classList.toggle('active',link===section)
 $('header').classList.toggle('scrolled',y>16)
 $('#progress').style.transform='scaleX('+clamp01(y/Math.max(1,limit))+')'
 for(const item of scrollScenes){
  const span=Math.min(item.el.id==='town'?550:415,h*item.span)
  const lead=h*.995-(isGrid?item.lag*h:0)
  const travel=y+lead-item.top
  const focusedHere=focused&&(item.owner===focused||item.el.contains(focused))
  const p=!motion||focusedHere?1:clamp01(Math.max(travel/span,1-atEnd/span))
  // As the lens passes an image, lift it out of the reading area. Leave
  // focused links, paused effects and every other scene fully visible.
  const exit=item.imageCenter!==null&&motion&&!focusedHere?clamp01((y+.34*h-item.imageCenter)/(.47*h)):0
  if(p===item.last&&exit===item.exit)continue
  item.last=p
  item.exit=exit
  item.paint(p,exit)
 }
}
window.addEventListener('scroll',scheduleScroll,{passive:true})
window.addEventListener('resize',layoutChanged)
window.addEventListener('layoutchange',layoutChanged)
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
// Never let a preview triggered by a stationary cursor follow the reader
// into the next scene. A fresh hover can start it again after scrolling.
window.addEventListener('scroll',releasePreview,{passive:true})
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
 let forms,dots,projected
 let target=0, w, h, frame, last=0, time=0, cursorX=0, cursorY=0, visible=false
 function select(index){
  target=index
  categories.forEach((row,i)=>{
   row.classList.toggle('current',index===i)
   row.querySelector('button').setAttribute('aria-pressed',String(index===i))
  })
  refresh(true)
 }
 function draw(mix){
  if(!visible||!w||!h)return
  const scale=Math.min(2,devicePixelRatio)
  const width=Math.round(w*scale),height=Math.round(h*scale)
  if(canvas.width!==width||canvas.height!==height){
   canvas.width=width;canvas.height=height
   context.setTransform(scale,0,0,scale,0,0)
  }
  if(!forms){
   forms=Array.from({length:count},(_,i)=>surface(i))
   dots=forms.map(f=>f[0].slice())
   projected=dots.map(()=>[0,0,0])
  }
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
  g.strokeStyle=day?'#9afbff':'#67b5ff'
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
   g.fillStyle=day?(y>h/2?'#afadff':'#61f5ff'):(y>h/2?'#75a2ff':'#b0f5ff')
   g.globalAlpha=.18+.8*k
   g.beginPath();g.arc(x,y,size,0,tau);g.fill()
   if(k>.68 && i%8===0){
    g.globalAlpha=.15;g.beginPath();g.arc(x,y,size*3,0,tau);g.fill()
   }
  }
  g.globalAlpha=1
 }
 function animate(now){
  if(!visible||!motion||modal.open||document.hidden)return
  const dt=now-last
  last=now
  draw(1-Math.exp(-dt/145))
  if(now-start<780)frame=requestAnimationFrame(animate)
  else draw(1)
 }
 let start=0
 function refresh(change=false){
  cancelAnimationFrame(frame)
  if(change===true&&motion&&visible){
   start=last=performance.now()
   frame=requestAnimationFrame(animate)
  }else draw(1)
 }
 new ResizeObserver(()=>{
  w=control.clientWidth;h=control.clientHeight
  refresh()
 }).observe(control)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()},{rootMargin:'450px'}).observe(control)
 categories.forEach((row,i)=>{
  const btn=row.querySelector('button')
  row.onpointerenter=e=>{if(e.pointerType==='mouse')select(i)}
  row.onclick=()=>select(i)
  btn.onfocus=()=>select(i)
 })
 control.onclick=()=>select((target+1)%categories.length)
 control.onpointermove=e=>{
  if(!motion||e.pointerType==='touch')return
  const box=control.getBoundingClientRect()
  cursorX=(e.clientX-box.left)/w-.5;cursorY=(e.clientY-box.top)/h-.5;draw(0)
 }
 control.onpointerleave=()=>{cursorX=cursorY=0;draw(0)}
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('preferences',refresh)
 select(0)
 return {seek(p){
  if(time===p*9)return
  time=p*9
  if(visible)draw(0)
 }}
}
skillView=skillModel()
layoutChanged()
flight.prepare()

// Optional ambient water. Only start playback after a button press.
const ambience=new Audio()
const sound=$('#sound')
ambience.loop=true
ambience.volume=.42
let listening=false
async function listen(enabled){
 listening=enabled
 if(enabled&&!document.hidden){
  if(!ambience.src)ambience.src='media/dive.mp3'
  try{await ambience.play()}catch{listening=false}
 }else ambience.pause()
 sound.setAttribute('aria-pressed',String(listening))
 window.dispatchEvent(new Event('listenchange'))
 sound.title=sound.querySelector('span').textContent=listening?t('Tắt âm thanh','Mute sound'):t('Bật âm thanh dưới nước','Enable underwater sound')
}
sound.onclick=()=>listen(!listening)
document.addEventListener('visibilitychange',()=>listen(listening))
window.addEventListener('pagehide',()=>listen(false))
listen(false)
