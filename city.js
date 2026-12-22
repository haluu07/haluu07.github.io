// Orthographic 3D rasterizer. Each day is a cuboid, sorted by depth before drawing.
function mountCity(root,{days,total,active,best},t,isMoving){
 const hint=t('Kéo để xoay, chạm nhà để xem ngày. Dùng phím ← → để duyệt từng ngày.','Drag to orbit, tap a building to inspect it. Use ← → to step through dates.')
 root.insertAdjacentHTML('beforeend',`<canvas id="town" tabindex="0" aria-label="${hint}"></canvas>
 <div class="controls"><button class="btn" aria-label="${t('Xoay trái','Rotate left')}">↶</button><button class="btn" aria-label="${t('Xoay phải','Rotate right')}">↷</button>
 <button class="btn" aria-label="${t('Thu nhỏ','Zoom out')}">−</button><button class="btn" aria-label="${t('Phóng to','Zoom in')}">+</button><button class="btn" aria-label="${t('Đặt lại','Reset')}">⌂</button><output></output></div>
 <small>${hint} ${t('Mỗi ô là một ngày. Tòa nhà càng cao, số đóng góp càng nhiều.','One tile per day. Taller buildings mean more contributions.')}</small>`)
 const c=root.querySelector('canvas'),g=c.getContext('2d'),out=root.querySelector('output')
 const size=Math.ceil(Math.sqrt(days.length)),half=(size-1)/2
 const cap=Math.max(1,...days.map(d=>d[1]))
 const cells=days.map(([date,n,level],i)=>({date,n,level,i,x:i%size-half,z:Math.floor(i/size)-half,h:n?.38+Math.sqrt(n/cap)*6.5:.08}))
 const peak=cells.reduce((a,b)=>a.n>b.n?a:b)
 let angle=-.62,elevation=.48,zoom=1,w,h,drag=null,chosen=peak,points=[],frame,progress=1
 const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
 const colors=[['#1c3654','#142642','#10203c'],['#53c3d9','#267797','#124369'],['#6efad6','#1fad99','#147781'],['#a5adff','#665fda','#3f449b'],['#ffd688','#e97356','#ad4458']]
 function draw(){
  g.clearRect(0,0,w,h)
  const ca=Math.cos(angle),sa=Math.sin(angle),sz=zoom*Math.min(w/30,h/20),y0=h*.575
  const convert=(x,z,a)=>[w/2+(x*ca-z*sa)*sz,y0+((x*sa+z*ca)*elevation-a)*sz]
  const poly=(arr,color)=>{
   g.fillStyle=color;g.beginPath();arr.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fill()
  }
  for(let j=0;j<76;j++){g.fillStyle='#b8d6ff66';g.fillRect(w*(j*.381%1),h*(j*.173%1),1.2,1.2)}
  const order=[...cells].sort((a,b)=>(a.x-b.x)*sa+(a.z-b.z)*ca)
  points=[]
  for(const cell of order){
   const {x,z,n,level}=cell
   const delay=.38*cell.i/cells.length
   const growth=1-(1-clamp((progress-delay)/(1-delay),0,1))**3
   const color=colors[level],height=.08+(cell.h-.08)*growth,r=n?.406:.464
   const corners=[[-r,-r],[r,-r],[r,r],[-r,r]]
   const top=corners.map(([a,b])=>convert(x+a,z+b,height))
   const mid=convert(x,z,height)
   const [u,v]=mid
   points.push({u,v,cell})
   for(let i=0;i<4;i++){
    const [l,b]=top[i], [r,d]=top[(i+1)%4],dy=height*sz
    if(l<=r)continue
    poly([[l,b],[r,d],[r,d+dy],[l,b+dy]],color[i%2+1])
    if(sz>7&&n){
     g.lineWidth=Math.max(.7,sz*.044)
     g.strokeStyle=i%2?'#bdf8ff88':'#eefbff91'
     g.beginPath()
     for(let k=sz*.25;k<dy-sz*.12;k+=sz*.35){
      g.moveTo(.86*l+.14*r,b*.86+d*.14+k);g.lineTo(.3*l+.7*r,b*.3+d*.7+k)
     }
     g.stroke()
    }
   }
   poly(top,chosen===cell?'#fff':color[0])
   if(n>20){g.fillStyle='#ffd68e';g.fillRect(u-1,v-sz*.38,2,sz*.4);g.fillStyle='white';g.fillRect(u-1.5,v-sz*.4,3,3)}
  }
  const {u,v}=points.find(p=>p.cell===chosen)
  g.fillStyle='#ffe58a'
  poly([[u-6,v-16],[u+6,v-16],[u,v-8]],'#ffe58a')
  const label=chosen.date+' · '+chosen.n+t(' đóng góp',' contributions')
  if(out.textContent!==label)out.textContent=label
 }
 const resize=new ResizeObserver(()=>{
  const dpr=Math.min(devicePixelRatio,2)
  w=c.clientWidth;h=c.clientHeight;c.width=w*dpr;c.height=h*dpr;g.setTransform(dpr,0,0,dpr,0,0);draw()
 })
 resize.observe(c)
 const numbers=root.querySelectorAll('.stats strong')
 const values=[total,active,best]
 const format=new Intl.NumberFormat(document.documentElement.lang)
 let start
 function grow(ms){
  start??=ms
  progress=isMoving()?clamp((ms-start)/1400,0,1):1
  const ratio=1-(1-progress)**3
  numbers.forEach((el,i)=>el.textContent=format.format(Math.round(values[i]*ratio)))
  if(w)draw()
  if(progress<1)frame=requestAnimationFrame(grow)
 }
 const entry=new IntersectionObserver(([e])=>{
  if(!e.isIntersecting)return
  entry.disconnect()
  if(isMoving())frame=requestAnimationFrame(grow)
 },{threshold:.08})
 entry.observe(c)
 function pick(e){
  const r=c.getBoundingClientRect()
  let best=Infinity
  for(const p of points){
   const dist=Math.hypot(e.clientX-r.left-p.u,e.clientY-r.top-p.v)
   if(dist<best){best=dist;chosen=p.cell}
  }
  draw()
 }
 c.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,a:angle,b:elevation};c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{
  if(drag){
   angle=drag.a+(e.clientX-drag.x)*.012
   elevation=clamp(drag.b+(e.clientY-drag.y)*.004,.23,.82)
   draw()
  }else if(e.pointerType==='mouse')pick(e)
 }
 c.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)pick(e)
  drag=null
 }
 c.onpointercancel=()=>{drag=null}
 c.onkeydown=e=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-size,ArrowDown:size}[e.key]
  if(step){e.preventDefault();chosen=cells[clamp(chosen.i+step,0,cells.length-1)];draw()}
 }
 root.querySelectorAll('.controls button').forEach((button,i)=>button.onclick=()=>{
  if(i<2)angle+=(i===0?-.32:.32)
  else if(i<4)zoom=clamp(zoom+(i===2?-.2:.2),.6,2.5)
  else {angle=-.62;zoom=1;elevation=.48;chosen=peak}
  draw()
 })
 return ()=>{entry.disconnect();resize.disconnect();cancelAnimationFrame(frame)}
}

