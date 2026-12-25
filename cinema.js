// A continuous camera move through the same world as the scroll experience.
// The playhead drives the lens directly. No film file or autoplay audio.
function mountCinema(){
 const open=$('#screening'),layer=$('#cinema'),scrub=$('#playhead'),exit=$('#leaveFilm')
 const caption=layer.querySelector('.frame-caption'),clock=layer.querySelector('time')
 const full=$('#filmFull'),play=$('#filmPlay')
 const background=all('body > header,main > section,#gauge,body > footer')
 const shots=[
  [0,t('Thái Nguyên, Việt Nam','Thai Nguyen, Vietnam'),'Lưu Thế Hà','Software Developer & AI Engineer'],
  [5.6,'ICTU  /  2023',t('Từ giảng đường','At university'),t('Mình học Công nghệ thông tin quốc tế tại Đại học Công nghệ Thông tin và Truyền thông Thái Nguyên.','I study International Information Technology at Thai Nguyen University of Information and Communication Technology.')],
  [11.3,'HACHITECH  /  03.2025',t('Phát triển API','Building APIs'),t('Tại HachiTech, mình cùng nhóm backend thiết kế API và viết kiểm thử cho từng chức năng.','At HachiTech I worked with the backend team to design APIs and write unit tests.')],
  [17,'EXP COMPANY  /  10.2025',t('Đưa AI vào ứng dụng','AI in production'),t('Mình triển khai mô hình AI và tối ưu hiệu năng cho ứng dụng thương mại.','I deployed AI models and tuned their performance in commercial applications.')],
  [23,t('Thị giác máy tính','Computer vision'),'ICTU OpenAgri',t('Từ ảnh lá cây, YOLOv10 giúp nhận diện dấu hiệu sâu bệnh. Mình xây dựng backend cho tính năng này.','I built the backend that uses YOLOv10 to detect signs of crop disease in leaf photos.')],
  [30,t('Âm thanh và ngôn ngữ','Speech and language'),'VideoTeaching',t('Mình giúp người soạn bài chọn giọng đọc cho từng slide và đồng bộ phụ đề theo câu.','I built per-slide voice selection and sentence-level caption timing for teaching videos.')],
  [36,t('Kết nối','Contact'),'@haluu07',t('Cùng mình xây dựng sản phẩm tiếp theo.','Let’s build something together.')]
 ]
 let time=0,previous=0,index=-1,frame=0,paused=true,drag=null,ownsFull=false
 const stamp=s=>'00:'+String(Math.floor(s)).padStart(2,'0')
 const clamp=s=>Math.max(0,Math.min(42,s))
 scrub.ariaLabel=t('Vị trí trong phim','Film position')
 tool('leaveFilm','close',t('Đóng phim','Close film'))
 full.hidden=!document.fullscreenEnabled
 function audioLabel(){
  tool('filmAudio',listening?'audio':'mute',t('Âm thanh dưới nước','Ocean sound'))
  $('#filmAudio').setAttribute('aria-pressed',String(listening))
 }
 function fullLabel(){
  const big=!!document.fullscreenElement
  if(!big)ownsFull=false
  tool('filmFull',big?'small':'expand',big?t('Thoát toàn màn hình','Exit full screen'):t('Toàn màn hình','Full screen'))
 }
 function paint(){
  const k=shots.findLastIndex(shot=>time>=shot[0])
  const [start,name,title,text]=shots[k]
  if(index!==k){
   index=k
   caption.querySelector('small').textContent=name
   caption.querySelector('h2').textContent=title
   caption.querySelector('p').textContent=text
  }
  const opacity=Math.min(1,(time-start)/.56+(k?0:.8),k===shots.length-1?1:(shots[k+1][0]-time)/.5)
  caption.style.opacity=opacity
  caption.style.transform='translateY('+((1-opacity)*14)+'px)'
  const label=stamp(time)
  if(clock.textContent!==label)clock.textContent=label
  scrub.value=time.toFixed(2)
  scrub.style.setProperty('--played',time/42*100+'%')
  const fraction=time/42
  // Smoothly accelerate on leaving the jellyfish, coast, then slow to rest.
  scene.film(fraction*fraction*(3-2*fraction),paused)
 }
 function tick(now){
  if(paused||layer.hidden)return
  time=clamp(time+Math.min(.1,Math.max(0,(now-previous)/1000)))
  previous=now
  if(time>=42){setPaused(true);return}
  paint()
  frame=requestAnimationFrame(tick)
 }
 function setPaused(stop){
  cancelAnimationFrame(frame)
  paused=stop
  if(!paused&&time>=42)time=0
  play.dataset.ended=time===42?'yes':'no'
  tool('filmPlay',paused?'play':'pause',paused?(time===42?t('Phát lại','Replay'):t('Phát phim','Play film')):t('Tạm dừng','Pause film'))
  paint()
  if(!paused){
   previous=performance.now()
   frame=requestAnimationFrame(tick)
  }
 }
 function seek(s){
  time=clamp(s)
  if(!paused||time===42||play.dataset.ended==='yes')setPaused(true)
  else paint()
 }
 function leave(){
  if(layer.hidden)return
  cancelAnimationFrame(frame)
  layer.hidden=true
  document.body.classList.remove('watching')
  for(const el of background)el.inert=false
  if(ownsFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  ownsFull=false
  scene.leave()
  layoutChanged()
  trackPage()
  if(open.getClientRects().length)open.focus({preventScroll:true})
  else $('.hero .primary').focus({preventScroll:true})
 }
 let requested=false
 function cancelRequest(){
  requested=false
  open.removeAttribute('aria-busy')
 }
 open.onclick=async()=>{
  if(requested){cancelRequest();return}
  requested=true
  open.setAttribute('aria-busy','true')
  await scene.ready
  if(!requested)return
  cancelRequest()
  if(open.getBoundingClientRect().bottom<0||flight.active||document.hidden)return
  if(!motion||!$('#orbit.rendered')||modal.open||!layer.hidden)return
  time=0
  document.body.classList.add('watching')
  document.body.classList.remove('arriving')
  layer.hidden=false
  for(const el of background)el.inert=true
  fullLabel()
  audioLabel()
  setPaused(false)
  play.focus({preventScroll:true})
 }
 play.onclick=()=>setPaused(!paused)
 exit.onclick=leave
 scrub.oninput=()=>seek(+scrub.value)
 $('#filmAudio').onclick=()=>listen(!listening)
 full.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else{await html.requestFullscreen();ownsFull=true}
  }catch{full.hidden=true}
 }
 document.addEventListener('fullscreenchange',fullLabel)
 window.addEventListener('listenchange',audioLabel)
 window.addEventListener('hashchange',()=>{cancelRequest();leave()})
 window.addEventListener('diveunavailable',leave)
 window.addEventListener('preferences',()=>{if(!motion||modal.open)leave()})
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return
  cancelRequest()
  if(!layer.hidden)setPaused(true)
 })
 layer.addEventListener('wheel',e=>{
  if(e.ctrlKey)return
  e.preventDefault()
  seek(time+e.deltaY*(e.deltaMode? .28:.006))
 },{passive:false})
 layer.onpointerdown=e=>{
  if(!e.isPrimary||e.target.closest('button,.transport'))return
  layer.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,time}
 }
 layer.onpointermove=e=>{
  if(!drag)return
  const dx=e.clientX-drag.x,dy=drag.y-e.clientY
  if(Math.max(Math.abs(dx),Math.abs(dy))>6)seek(drag.time+21*(Math.abs(dx)>Math.abs(dy)?dx/innerWidth:dy/innerHeight))
 }
 layer.onpointercancel=layer.onlostpointercapture=()=>{drag=null}
 document.addEventListener('keydown',e=>{
  if(requested&&e.key==='Escape')cancelRequest()
  if(layer.hidden)return
  if(e.key==='Escape'){e.preventDefault();leave()}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();seek(time+(e.key==='ArrowRight'?1:-1))
  }else if(e.code==='Space'&&(e.target===scrub||e.target===play)){
   e.preventDefault();setPaused(!paused)
  }else if(e.key==='Tab'){
   const buttons=Array.from(layer.querySelectorAll('button:not([hidden]),input'))
   if(!layer.contains(e.target)){e.preventDefault();play.focus()}
   else if(e.shiftKey&&e.target===exit){e.preventDefault();buttons.at(-1).focus()}
   else if(!e.shiftKey&&e.target===buttons.at(-1)){e.preventDefault();exit.focus()}
  }
 })
}
mountCinema()
