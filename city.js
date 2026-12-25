// Orthographic 3D rasterizer. Each day is a cuboid, sorted by depth before drawing.
function mountCity(root,{days},t){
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
 let angle=-.62,elevation=.48,zoom=1,w,h,drag=null,chosen=peak,points=[],progress=1
 function updateLabel(){
  const label=chosen.date+' · '+chosen.n+t(' đóng góp',' contributions')
  if(out.textContent!==label)out.textContent=label
 }
 // Reserve the full caption before observers measure the mobile layout.
 updateLabel()
 const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
 // Keep occluded floors out of the composite. Water attenuates the
 // silhouette once, after the roofs and all visible faces are drawn.
 const colors=[['#155271','#0c3854','#082c49'],['#5fcedd','#267f9e','#12496b'],['#72f5f6','#35bbd2','#166596'],['#b4fff3','#5bd7e8','#3981b9'],['#edfffa','#8cfff3','#5eace8']]
 let near=false
 function draw(){
  if(!near||!w||!h)return
  const dpr=Math.min(devicePixelRatio,2)
  const width=Math.round(w*dpr),height=Math.round(h*dpr)
  if(c.width!==width||c.height!==height){
   c.width=width;c.height=height
   g.setTransform(dpr,0,0,dpr,0,0)
  }
  g.clearRect(0,0,w,h)
  const ca=Math.cos(angle),sa=Math.sin(angle),sz=zoom*Math.min(w/30,h/20),y0=h*.575
  const convert=(x,z,a)=>[w/2+(x*ca-z*sa)*sz,y0+((x*sa+z*ca)*elevation-a)*sz]
  const poly=(arr,color)=>{
   g.fillStyle=color;g.beginPath();arr.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fill()
  }
  const order=[...cells].sort((a,b)=>(a.x-b.x)*sa+(a.z-b.z)*ca)
  points=[]
  for(const cell of order){
   const {x,z,n,level}=cell
   const delay=.38*cell.i/cells.length
   const step=clamp((progress-delay)/(1-delay),0,1)
   const growth=step*step*(3-2*step)
   const color=colors[level],height=.08+(cell.h-.08)*growth,r=n?.406:.39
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
   if(n>20){g.fillStyle='#98edff';g.fillRect(u-1,v-sz*.38,2,sz*.4);g.fillStyle='white';g.fillRect(u-1.5,v-sz*.4,3,3)}
  }
  const {u,v}=points.find(p=>p.cell===chosen)
  g.fillStyle='#ffe58a'
  poly([[u-6,v-16],[u+6,v-16],[u,v-8]],'#ffe58a')
  updateLabel()
 }
 const resize=new ResizeObserver(()=>{
  w=c.clientWidth;h=c.clientHeight;draw()
 })
 resize.observe(c)
 new IntersectionObserver(([entry])=>{
  near=entry.isIntersecting
  if(near)draw()
 },{rootMargin:'500px'}).observe(c)
 // Animate only the heights. Counts and selected dates are always factual.
 function setProgress(value){
  if(value===progress)return
  progress=value
  if(w)draw()
 }
 function pick(e){
  const r=c.getBoundingClientRect()
  let best=Infinity
  for(const p of points){
   const dist=Math.hypot((e.clientX-r.left)*w/r.width-p.u,(e.clientY-r.top)*h/r.height-p.v)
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
 return {setProgress}
}

