'use strict'
const $=s=>document.querySelector(s)
const html=document.documentElement
const modal=$('dialog'),content=$('#content')
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let motion=!reduced.matches && read('motion')!=='off'
const vi=(new URLSearchParams(location.search).get('lang')||read('lang'))!=='en'
let day=read('mode')!=='night'
const t=(v,e)=>vi?v:e
const icons={
 audio:'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 5q7 7 0 14',
 mute:'M11 4 5 9H2v6h3l6 5z M16 10l5 5m0-5-5 5',
 pause:'M9 8v8m6-8v8 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0',
 play:'M9 7v10l8-5z M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0',
 sun:'M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
 moon:'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
 auto:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M12 2v20m3-17v14m3-12v10',
 arrow:'M3 12h17m-7-7 7 7-7 7',external:'M5 19 19 5M6 5h13v13',
 close:'M6 6l12 12M6 18 18 6',expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
 small:'M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4',
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const github='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.57.1.79-.24.79-.55v-2.17c-3.21.7-3.89-1.36-3.89-1.36-.52-1.32-1.28-1.67-1.28-1.67-1.04-.72.08-.7.08-.7 1.16.08 1.76 1.19 1.76 1.19 1.03 1.75 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.53-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.46.11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.6.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.79 1.06.79 2.14v3.15c0 .31.21.66.8.55A11.5 11.5 0 0 0 12 .7Z"/></svg>'
function tool(id,key,name){
 const btn=$('#'+id)
 btn.innerHTML=icon(key);btn.title=name;btn.setAttribute('aria-label',name)
}

function controls(){
 document.body.classList.toggle('day',day)
 $('meta[name="theme-color"]').content=day?'#04182f':'#06091f'
 document.body.classList.toggle('still',!motion)
 window.dispatchEvent(new Event('preferences'))
 tool('theme',day?'moon':'sun',day?t('Lặn đêm','Night dive'):t('Lặn ban ngày','Day dive'))
 tool('motion',motion?'pause':'play',motion?t('Dừng hiệu ứng','Pause effects'):t('Bật hiệu ứng','Play effects'))
 tool('close','close',t('Đóng','Close'))
 const big=modal.classList.contains('big')
 tool('expand',big?'small':'expand',big?t('Thu nhỏ','Restore'):t('Phóng to','Maximize'))
}
html.lang=vi?'vi':'en'
if(!vi)document.querySelectorAll('[data-en]').forEach(n=>n.textContent=n.dataset.en)
$('#language').innerHTML=vi?'<b>VI</b><span>/</span>EN':'VI<span>/</span><b>EN</b>'
$('#language').ariaLabel=vi?'Switch to English':'Chuyển sang tiếng Việt'
$('#language').title=vi?'English':'Tiếng Việt'
$('#git').innerHTML=github
$('#language').onclick=()=>{
 const url=new URL(location.href)
 url.searchParams.set('lang',vi?'en':'vi')
 save('lang',vi?'en':'vi')
 try{sessionStorage.setItem('switchTo',url.href)}catch{}
 location.href=url.href
}
function menu(show){
 $('#menu').classList.toggle('open',show)
 $('#burger').setAttribute('aria-expanded',String(show))
}
$('#burger').onclick=e=>{
 const show=!$('#menu').classList.contains('open')
 menu(show)
 if(show&&e.detail===0)$('#menu a').focus({preventScroll:true})
}
document.addEventListener('click',e=>{if(!e.target.closest('#burger'))menu(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('#menu').classList.contains('open')){
  menu(false)
  $('#burger').focus({preventScroll:true})
 }
 if(!modal.open&&e.key==='/'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();location.hash='terminal'}
})
controls()
const scene=orbits(()=>motion)
window.addEventListener('landed',scene.restart)
$('#replay').onclick=()=>flight.play(true)
$('.prev').ariaLabel=t('Sứa trước','Previous jellyfish')
$('.next').ariaLabel=t('Sứa tiếp theo','Next jellyfish')
$('#replay').title=$('#replay span').textContent
$('.scroll').ariaLabel=t('Cuộn để lặn','Scroll to dive')
$('#theme').onclick=()=>{day=!day;save('mode',day?'day':'night');controls();scene.restart()}
$('#motion').onclick=()=>{motion=!motion;save('motion',motion?'on':'off');controls();scene.restart()}
reduced.onchange=()=>{motion=!reduced.matches&&read('motion')!=='off';controls();scene.restart()}
const projects={
 office:['AI Office 3D','haluu07/Van_Phong_AI','React · Three.js · WebSocket',
 t('Mình kết nối tác tử AI với nhân vật 3D qua WebSocket. Khi nhận nhiệm vụ, nhân vật xuất hiện tại bàn làm việc.','I connected AI agents to 3D characters over WebSocket. Each agent appears at a desk when it receives a task.'),
 t('Tham quan văn phòng 3D từ giao diện chạy cục bộ, chưa kết nối máy chủ tác tử.','A tour of the local 3D interface with the agent server offline.')],
 proteus:['Proteus OS','CuongKenn/ICTU-Proteus-OS','FastAPI · FIWARE · Hasura',
 t('Mình xây dựng backend FastAPI cho nhiều tổ chức, đồng bộ dữ liệu cho bản sao số theo thời gian thực và thêm bước hỏi lại khi yêu cầu gửi cho trợ lý AI còn thiếu thông tin.','I built a multi-tenant FastAPI backend, worked on real-time digital twin updates and added checks so the AI assistant asks for missing information before acting.'),
 t('Video trang giới thiệu chính thức trong kho mã nguồn của nhóm.','Walkthrough of the official landing page from the team repository.')],
 agri:['ICTU OpenAgri','CuongKenn/ICTU-OpenAgri','Flutter · FastAPI · NGSI-LD',
 t('Mình phát triển backend theo dõi cây trồng với YOLOv10, tích hợp dữ liệu đất từ 32 tỉnh thành để gợi ý cây trồng và xây dựng bản đồ theo dõi nguy cơ sâu bệnh.','I worked on the YOLOv10 crop monitoring backend, integrated soil data from 32 provinces to suggest crops and built a map of local pest risks.'),
 t('Minh họa riêng từ dữ liệu đất mẫu của dự án. Xem ứng dụng Flutter qua bản phát hành Android.','An original visualization of the sample soil dataset. See the Android release for the Flutter app.')],
 video:['VideoTeaching','Cong-ty-TNNH-Q-Tech/CreateVideo-Website','Python · VieNeu-TTS · FFmpeg',
 t('Mình xây dựng tính năng chọn giọng đọc tiếng Việt cho từng slide và đồng bộ phụ đề theo từng câu trong video bài giảng.','I built per-slide Vietnamese voice selection and synchronized subtitles sentence by sentence.'),
 t('Giao diện trình soạn bài chạy cục bộ với ba slide mẫu, chưa chạy dịch vụ tạo giọng.','A local recording of the editor with three sample slides and no voice generation service.')]
}
function project(key){
 const [name,repo,stack,work,caption]=projects[key], url='https://github.com/'+repo
 const keys=Object.keys(copy),next=keys[(keys.indexOf(key)+1)%keys.length]
 return `<section class="detail">
 <div class="row"><a class="back" href="#projects">← ${t('Tất cả dự án','All projects')}</a><span>${Object.keys(copy).indexOf(key)+1} / 4</span></div>
 <div class="movie">
  <video controls muted playsinline preload="none" aria-label="${caption}" poster="${media(key,'jpg')}"></video>
  <span role="status" hidden>${t('Đang tải video…','Loading video…')}</span>
 </div>
 <small>${caption}</small>
 <h3>${name}</h3><b class="stack">${stack}</b><p>${work}</p>
 <div class="actions"><a class="button primary" href="${url}" target="_blank" rel="noopener">${github} ${t('Mã nguồn','Repository')}</a>
 <a class="button" href="${url}/commits/HEAD/?author=haluu07" target="_blank" rel="noopener">${t('Commit của Hà','My commits')} ↗</a>
 ${key==='agri'?`<a class="button" href="${url}/releases/tag/v0.2.3" target="_blank" rel="noopener">Android ↗</a>`:''}</div>
 <a class="next-work" href="#${next}">${t('Tiếp theo','Next')} · ${projects[next][0]} ${icon('arrow')}</a></section>`
}
const tech=[['AI','Computer Vision','YOLOv10','PyTorch','Stable Diffusion','LoRA','RAG'],['Backend','C#','ASP.NET Core','Python','FastAPI','Django'],['Web & mobile','JavaScript','TypeScript','React','Next.js','Flutter'],[t('Dữ liệu và hạ tầng','Data & infrastructure'),'PostgreSQL','MySQL','Docker','Linux','Nginx','AWS']]
const awards=[
 ['gold',t('Phát triển ứng dụng AI trong giáo dục','AI Application Development for Education'),'ICTU'],
 ['silver',t('Khởi nghiệp khu vực miền núi phía Bắc','Northern Mountainous Region Startup Competition'),t('Đại học Thái Nguyên','Thai Nguyen University')],
 ['bronze','Cross-border AI Innovation Summit','Hà Nội · 2026','TOP 03'],
 ['bronze','OLP’25 Open Source Hackathon','VAIP · <a class="back" href="#agri">ICTU OpenAgri ↗</a>','TOP 03'],
 ['trophy','APISI International Innovation and Entrepreneurship Competition','VKU · Đà Nẵng',t('KHUYẾN KHÍCH','HONORABLE MENTION')],
 ['trophy','Global Healthcare Innovation Hackathon','Harvard Health Systems Innovation Lab &amp; Phenikaa University',t('CHỨNG NHẬN HOÀN THÀNH','CERTIFICATE OF ACCOMPLISHMENT')]
]
const layouts=[
 ['showcase','feature',t('Từng dự án','Showcase')],
 ['tiles','',t('Dạng lưới','Grid view')],
 ['rows','rows',t('Dạng danh sách','List view')]
]
for(const [id,mode,name] of layouts){
 const btn=$('#'+id)
 btn.title=btn.ariaLabel=name
 btn.onclick=()=>{
  $('.gallery').className='gallery '+mode
  for(const [key] of layouts)$('#'+key).setAttribute('aria-pressed',String(id===key))
  window.dispatchEvent(new Event('layoutchange'))
 }
}
function stats(data){
 if(!data)return '<a class="back" href="https://github.com/haluu07">GitHub ↗</a>'
 const {total,active,best}=data
 return `<div class="stats">${[[total,t('Đóng góp','Contributions')],[active,t('Ngày hoạt động','Active days')],[best,t('Ngày liên tiếp tốt nhất','Longest streak (days)')]].map(([v,label])=>`<div><strong>${v.toLocaleString(vi?'vi':'en')}</strong>${label}</div>`).join('')}</div><small>GitHub · ${data.days[0][0]} → ${data.days.at(-1)[0]}</small>`
}
function terminal(){
 content.innerHTML=`<div id="console"><div role="log"></div><form><label for="cmd">guest@haluu:~$</label><input id="cmd" maxlength="96" autocomplete="off" autocapitalize="off" spellcheck="false"></form></div>`
 const input=$('#cmd'), log=$('[role=log]'), history=[],menu='whoami  projects  skills  awards  city  tea  dragon  clear  exit'
 let cursor=0
 function print(s){const cell=document.createElement('div');cell.textContent=s;log.append(cell)}
 print('HALUU OS  /  '+t('Gõ help để xem lệnh.','Type help to list commands.'))
 const shortcuts=document.createElement('div')
 shortcuts.className='shortcuts'
 for(const command of ['whoami','projects','skills','awards','city','tea','dragon','clear','exit']){
   const btn=document.createElement('button')
   btn.type='button';btn.textContent=command
   btn.onclick=()=>{input.value=command;$('form').requestSubmit()}
   shortcuts.append(btn)
 }
 $('#console').prepend(shortcuts)
 input.focus()
 input.onkeydown=e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault();cursor=Math.max(0,Math.min(history.length,cursor+(e.key==='ArrowUp'?-1:1)));input.value=history[cursor]||''
  }
 }
 $('form').onsubmit=e=>{
  e.preventDefault()
  const cmd=input.value.trim().toLowerCase();input.value=''
  if(!cmd)return
  history.push(cmd);cursor=history.length;print('$ '+cmd)
  if(cmd==='clear')log.replaceChildren()
  else if(cmd==='help')print(menu)
  else if(cmd==='whoami')print('Lưu Thế Hà · @haluu07 · Software Developer / AI Engineer · ICTU · Thái Nguyên')
  else if(cmd==='skills')print(tech.map(a=>a.join('  ·  ')).join('\n'))
  else if(['projects','city','awards'].includes(cmd)||Object.hasOwn(projects,cmd))location.hash=cmd
  else if(cmd==='tea')print(t('🍵 Mời bạn một chén chè Thái Nguyên. Thử gõ dragon nhé!','🍵 A cup of Thái Nguyên tea for you. Try dragon!'))
  else if(cmd==='dragon'){closeWindow();window.scrollTo({top:0,behavior:'instant'});scene.boost()}
  else if(cmd==='exit')closeWindow()
  else print(t('Chưa có lệnh này. Gõ help để xem danh sách.','Unknown command. Type help for the list.'))
  content.scrollTop=content.scrollHeight
 }
}
const media=(key,ext)=>window.films ? window.films[key+'.'+ext] : 'media/'+key+'.'+ext
let playbackTimer
function attachClip(key){
 const video=$('.movie video'),src=media(key,'mp4')
 if(!video||(video.dataset.key||modal.dataset.app)!==key)return
 const box=video.parentElement,status=box.querySelector('span')
 clearTimeout(playbackTimer)
 box.querySelector('.fallback')?.remove()
 box.style.backgroundImage='url("'+video.poster+'")'
 const loading=()=>{box.classList.add('waiting');status.hidden=false}
 const ready=()=>{
  clearTimeout(playbackTimer)
  box.classList.remove('waiting')
  status.hidden=true
  box.querySelector('.fallback')?.remove()
 }
 if(!src){loading();return}
 const offer=download=>{
  if(!video.isConnected||(!video.error&&video.readyState>=2&&!video.paused))return
  ready()
  const control=document.createElement(download?'a':'button')
  control.className='fallback'
  control.textContent=download?t('Tải video MP4 ↓','Download MP4 ↓'):t('▶ Phát video','▶ Play video')
  if(download){
   box.classList.add('waiting')
   control.href=src
   control.download=key+'.mp4'
  }else control.onclick=()=>{ready();video.play().catch(()=>offer(true))}
  box.append(control)
 }
 video.onplay=()=>{
  if(video.readyState>=2)return
  loading()
  clearTimeout(playbackTimer)
  playbackTimer=setTimeout(()=>offer(true),5000)
 }
 video.onplaying=ready
 video.onloadeddata=()=>{if(!video.paused)ready()}
 video.onerror=()=>offer(true)
 video.src=src
 ready()
 if(modal.dataset.app==='reel'){
  video.muted=true
  video.play().catch(error=>{
   if(video.dataset.key===key&&error.name!=='AbortError')offer(error.name!=='NotAllowedError')
  })
 }
}
function receiveClip(key,src){
 window.films[key+'.mp4']=src
 attachClip(key)
}
const copy={
 proteus:t('Bản sao số và trợ lý AI cho nền tảng quản lý nhiều tổ chức, với dữ liệu cập nhật theo thời gian thực.','A real-time digital twin and AI assistant for a multi-tenant enterprise platform.'),
 agri:t('Phát hiện bệnh cây với YOLOv10 và gợi ý cây trồng dựa trên dữ liệu đất từ 32 tỉnh thành.','Plant disease detection with YOLOv10 and crop suggestions based on soil data from 32 provinces.'),
 office:t('Theo dõi các tác tử AI trong một văn phòng 3D. Mỗi nhân vật xuất hiện khi nhận việc qua WebSocket.','Follow AI agents around a 3D office. Each character appears as tasks arrive over WebSocket.'),
 video:t('Tạo video bài giảng từ slide với giọng đọc tiếng Việt và phụ đề khớp theo từng câu.','Turn slides into video lessons with Vietnamese narration and sentence-level subtitles.')
}
$('.gallery').innerHTML=Object.keys(copy).map((key,i)=>{
 const [name,,stack]=projects[key]
 return `<a class="work" href="#${key}"><div class="screen">
  <div class="preview" role="img" aria-label="${t('Ảnh minh họa','Illustrated cover')} · ${name}"></div>
  <i></i><span>${icon('play')}</span><div class="elapsed"></div>
 </div><h3><span class="folio" aria-hidden="true">0${i+1}</span>${name} ${icon('external')}</h3><p>${copy[key]}</p><div class="tags">${stack.split(' · ').map(s=>'<span>'+s+'</span>').join('')}</div></a>`
}).join('')
$('.skill-list').innerHTML=tech.map(([name,...items])=>`<section><h3><button type="button">${name}</button></h3><div class="tags">${items.map(n=>'<span>'+n+'</span>').join('')}</div></section>`).join('')
$('.award-list').innerHTML=awards.map(([,title,where,medal],i)=>{
 const rank=i<4?[t('Giải Nhất','1st place'),t('Giải Nhì','2nd place'),t('Giải Ba','3rd place'),t('Giải Ba','3rd place')][i]:medal
 const badge=i<4?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3h11v5c0 4-2 7-5.5 7S6.5 12 6.5 8V3ZM6.5 5H2.8c0 4 1.5 6 4.4 6m10.3-6h3.7c0 4-1.5 6-4.4 6M12 15v5m-4 1h8"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="M8 14 6.5 21l5.5-2.5 5.5 2.5-1.5-7M10 9l1.4 1.4L14 7.6"/></svg>'
 return `<article class="award"><b>${badge}${rank}</b><h3>${title}</h3><small>${where}</small></article>`
}).join('')
document.querySelectorAll('.screen').forEach(card=>{
 card.onpointermove=e=>{
  if(!motion||e.pointerType==='touch'||$('.gallery').classList.contains('rows'))return
  const box=card.getBoundingClientRect(),x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height
  card.style.setProperty('--u',x*100+'%');card.style.setProperty('--v',y*100+'%')
  card.style.transform='perspective(950px) rotateX('+((.5-y)*10)+'deg) rotateY('+((x-.5)*12)+'deg) translateZ(8px)'
 }
 card.onpointerleave=()=>card.style.transform=''
})
async function city(){
 let data=window.calendar
 if(!data)try{data=await (await fetch('live/activity.json')).json()}catch{}
 if(!Array.isArray(data?.days)||!data.days.length)data=null
 $('#data').innerHTML=stats(data)
 if(data)return mountCity($('#data'),data,t)
}
const cityReady=city()
function reel(){
 const keys=Object.keys(copy)
 content.innerHTML=`<section class="reel">
  <div class="movie"><video controls preload="metadata" muted playsinline></video>
   <span role="status" hidden>${t('Đang tải video…','Loading video…')}</span></div>
  <div class="row"><h3 aria-live="polite"></h3><a class="back">${t('Xem dự án','View project')} ↗</a></div>
  <small></small>
  <div class="chapters">${keys.map((key,i)=>`<button type="button" aria-label="${projects[key][0]}" title="${projects[key][0]}"><span>0${i+1}</span><b></b></button>`).join('')}</div>
 </section>`
 const video=$('.reel video'),buttons=[...content.querySelectorAll('.chapters button')]
 let current=0
 function select(index){
  const key=keys[index]
  current=index
  video.pause()
  video.removeAttribute('src')
  video.load()
  video.dataset.key=key
  video.poster=media(key,'jpg')
  video.setAttribute('aria-label',projects[key][0])
  $('.reel h3').textContent=projects[key][0]
  $('.reel small').textContent=projects[key][4]
  $('.reel .back').href='#'+key
  buttons.forEach((button,i)=>{
   button.setAttribute('aria-current',String(i===index))
   button.querySelector('b').style.transform=''
  })
  attachClip(key)
 }
 buttons.forEach((button,i)=>button.onclick=()=>select(i))
 video.ontimeupdate=()=>{
  if(video.duration)buttons[current].querySelector('b').style.transform='scaleX('+video.currentTime/video.duration+')'
 }
 video.onended=()=>{if(current+1<keys.length && video.isConnected)select(current+1)}
 select(0)
}
function render(event){
 const key=location.hash.slice(1)
 clearTimeout(playbackTimer)
 content.querySelector('video')?.pause()
 if(!Object.hasOwn(projects,key)&&key!=='terminal'&&key!=='reel'){
   const fromDialog=modal.open
   if(fromDialog)modal.close()
   modal.classList.remove('big');content.replaceChildren();scene.restart()
   window.dispatchEvent(new Event('preferences'))
   // A deep link, a terminal jump or a second jump during a smooth scroll
   // should land on the requested section even if the dialog had locked scrolling.
   const section=document.getElementById(key==='profile'?'experience':key)
   if(section?.matches('main > section,footer') && (fromDialog||!event||key==='profile'||new URL(event.oldURL).hash)){
    section.scrollIntoView({behavior:fromDialog||!event?'instant':'auto'})
   }
   return
 }
 $('#title').textContent=key==='terminal'?'HALUU OS':key==='reel'?'HALUU07 / Showreel':projects[key][0]
 flight.stop()
 modal.dataset.app=key
 content.replaceChildren();content.scrollTop=0
 if(!modal.open){modal.showModal();controls()}
 if(key==='terminal')terminal()
 else if(key==='reel')reel()
 else {content.innerHTML=project(key);attachClip(key)}
 content.scrollTop=0
}
function closeWindow(){
 const suffix=Object.hasOwn(projects,modal.dataset.app)?'#projects':''
 history.replaceState(null,'',location.pathname+location.search+suffix)
 render()
}
$('#close').onclick=closeWindow
$('#expand').onclick=()=>{modal.classList.toggle('big');controls()}
modal.oncancel=e=>{e.preventDefault();closeWindow()}
modal.onclick=e=>{if(e.target===modal)closeWindow()}
window.onhashchange=render
render()
