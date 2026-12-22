// Draw glints, fireflies and a segmented pixel dragon on a transparent layer.
export function sky(canvas,active,dragon){
 const g=canvas.getContext('2d')
 let w,h,last=0,running=false,awake=false
 const dots=Array.from({length:104},(_,i)=>[Math.random(),Math.random(),1+Math.random()*2,i*.94])
 const head=new Image();head.src='art/dragon.svg'
 function resize(){
  w=canvas.width=canvas.clientWidth
  h=canvas.height=canvas.clientHeight
  g.imageSmoothingEnabled=false
 }
 function draw(ms){
  if(ms-last<32&&active())return
  last=ms
  const t=active()?ms/1000:0
  g.clearRect(0,0,w,h)
  const night=document.documentElement.dataset.time==='night'
  dots.forEach(([x,y,r,k],i)=>{
    const star=i<57
    if(star&&!night)return
    const a=star?w*x:w*x+Math.cos(t*.6+k)*28,b=star?h*y*.44:(.54+.45*y)*h-19*Math.sin(k+t*.84)
    g.globalAlpha=.45+.44*Math.sin(t*(star?1.8:1.1)+k)
    g.fillStyle=star?'#d2edff':(i%2?'#ffe891':'#8affde')
    g.fillRect(a,b,r,r)
    if(i%5===0){g.fillRect(a-r,b+r/3,r*3,1);g.fillRect(a+r/3,b-r,1,r*3)}
  })
  if(night){
   for(let j=0;j<3;j++){
    const p=((t+j*3.7)%12)/1.4
    if(p>1)continue
    const x=w*(.39+.25*j)-p*265,y=60+p*145
    const c=g.createLinearGradient(x,y,x+110,y-60)
    c.addColorStop(0,'white');c.addColorStop(1,'#76ecff00')
    g.globalAlpha=Math.sin(Math.PI*p);g.strokeStyle=c;g.lineWidth=1.6
    g.beginPath();g.moveTo(x,y);g.lineTo(x+110,y-60);g.stroke()
   }
  }
  g.globalAlpha=1
  if(dragon()){
   const dx=t?(t*105)%(w+390)-60:w*.68,dy=n=>Math.min(h*.28,142)+20*Math.sin((dx-n)*.032)+12*Math.sin(t*1.3)
   for(let j=27;j>0;j--){
    const s=17-j*.48,u=dx-8*j,v=dy(8*j)
    g.fillStyle='#ffb95a';g.fillRect(u,v-s*.95,s*.45,s)
    g.fillStyle='#079e96';g.fillRect(u,v-s/2,s,s+2)
    g.fillStyle='#84ffcd';g.fillRect(u,v-s/2,s-1,s*.54)
   }
   if(head.naturalWidth)g.drawImage(head,dx-26,dy(0)-32,74,51)
  }
 }
 function update(time){
  const now=active()&&!document.hidden
  if(now||running!==now||awake!==dragon())draw(time)
  running=now;awake=dragon()
  if(now)requestAnimationFrame(update)
  else setTimeout(()=>update(performance.now()),240)
 }
 new ResizeObserver(()=>{resize();draw(performance.now())}).observe(canvas)
 resize();update(performance.now())
}

