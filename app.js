import {mountCity} from './city.js'
import {sky} from './sky.js'

const $=s=>document.querySelector(s)
const html=document.documentElement
const modal=$('dialog'), content=$('#content'), chat=$('#chat')
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let motion=!reduced.matches && read('motion')!=='off'
let vi=new URLSearchParams(location.search).get('lang') ? !location.search.includes('lang=en') : read('lang')!=='en'
let theme=read('theme')||'auto', audio=null, sound=false, hiddenDragon=false, dispose=()=>{}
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
const apps={
 profile:['Hồ sơ','Profile','office.png'],projects:['Dự án','Projects','folder.png'],
 city:['Thành phố','City','city.svg'],skills:['Kỹ năng','Skills','gem.svg'],
 awards:['Giải thưởng','Awards','trophy.png'],terminal:['Terminal','Terminal','terminal.png']
}
const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Ho_Chi_Minh'})
function tick(){
 const time=clock.format(new Date()), hr=Number(time.slice(0,2))
 $('time').textContent=time
 html.dataset.time=theme==='auto'?(hr<5||hr>=18?'night':hr<13?'day':'dusk'):theme
}
function tool(id,key,name){
 const btn=$('#'+id)
 btn.innerHTML=icon(key);btn.title=name;btn.setAttribute('aria-label',name)
}
function controls(){
 html.classList.toggle('still',!motion)
 html.classList.toggle('allow',motion)
 tick()
 tool('sound',sound?'audio':'mute',sound?t('Tắt âm thanh','Mute'):t('Bật âm thanh','Enable sound'))
 $('#sound').classList.toggle('on',sound)
 tool('motion',motion?'pause':'play',motion?t('Dừng hiệu ứng','Pause animation'):t('Bật hiệu ứng','Play animation'))
 const next=nextTheme()
 tool('theme',next==='auto'?'auto':next==='day'?'sun':'moon',({auto:t('Tự động theo giờ Việt Nam','Use Vietnam time'),night:t('Chuyển sang đêm','Switch to night'),day:t('Chuyển sang ngày','Switch to day')})[next])
 tool('close','close',t('Đóng','Close'))
 tool('expand',modal.classList.contains('big')?'small':'expand',modal.classList.contains('big')?t('Thu nhỏ','Restore'):t('Phóng to','Maximize'))
}
function nextTheme(){
 const hour=Number(clock.format(new Date()).slice(0,2))
 const options=hour<5||hour>=18?['auto','day','night']:['auto','night','day']
 return options[(options.indexOf(theme)+1)%3]
}
function play(notes=[587,880]){
 if(!sound)return
 notes.forEach((n,i)=>{
  const osc=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+i*.085
  osc.type='sine';osc.frequency.value=n
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.06,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+.46)
  osc.connect(g);g.connect(audio.destination);osc.start(at);osc.stop(at+.49)
 })
}
$('#sound').onclick=()=>{
 audio??=new AudioContext()
 audio.resume();sound=!sound;controls();play([440,660,880])
}
$('#motion').onclick=()=>{motion=!motion;save('motion',motion?'on':'off');controls()}
reduced.onchange=()=>{motion=!reduced.matches&&read('motion')!=='off';controls()}
$('#theme').onclick=()=>{theme=nextTheme();save('theme',theme);controls();play()}
$('#language').onclick=()=>{
 vi=!vi;save('lang',vi?'vi':'en');history.replaceState(null,'',location.pathname+location.hash)
 location.reload()
}
function desktop(){
 html.lang=vi?'vi':'en'
 $('#language').textContent=vi?'VI':'EN'
 $('#language').title=vi?'English':'Tiếng Việt'
 $('#language').setAttribute('aria-label',$('#language').title)
 $('#where').textContent=t('THÁI NGUYÊN, VIỆT NAM','THAI NGUYEN, VIETNAM')
 $('#intro').innerHTML=t('Mình phát triển backend, ứng dụng AI và hệ thống đa tác tử.','I build backend services, AI applications and multi-agent systems.')
 $('#launch').innerHTML=t('Khám phá dự án','Explore projects')+icon('arrow')
 $('#github').innerHTML=github+'GitHub'
 $('#dock').setAttribute('aria-label',t('Ứng dụng','Applications'))
 $('#dock').innerHTML=Object.entries(apps).map(([key,[v,e,img]])=>`<a href="#${key}"><img src="art/${img}" alt="">${t(v,e)}</a>`).join('')
 $('#bot').setAttribute('aria-label',t('Nói chuyện với robot HALUU07','Talk to HALUU07'))
 controls();hideChat()
}
let visits=0
function hideChat(){chat.hidden=true;$('#bot').setAttribute('aria-expanded','false')}
$('#bot').onclick=()=>{
 if(!chat.hidden)return hideChat()
 const texts=[
  t('Chào bạn! Mình canh đồi chè cho Hà. Ghé văn phòng AI hay bay qua thành phố GitHub trước nhỉ?','Hello! I look after Hà’s tea hills. Shall we visit the AI office or fly over GitHub City?'),
  t('Mỗi tòa nhà là một ngày trên GitHub. Chạm vào mái nhà để xem ngày đó Hà có bao nhiêu đóng góp nhé.','Each tower is a day on GitHub. Tap a rooftop to find out how many contributions Hà made that day.'),
  t('Bí mật của đồi chè đây! Gõ dragon trong Terminal để gọi rồng lên trời.','A secret from the hills! Type dragon in Terminal to summon a dragon into the sky.')
 ]
 chat.innerHTML=`<button aria-label="${t('Đóng','Close')}">${icon('close')}</button><b>HALUU07</b><p>${texts[visits++%3]}</p><a href="#${visits%3===0?'terminal':'office'}">${visits%3===0?'Terminal':'AI Office'}</a><a href="#city">${t('Thành phố','City')} ↗</a>`
 chat.hidden=false;$('#bot').setAttribute('aria-expanded','true')
 $('aside button').onclick=hideChat;play([659,880,987])
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#companion'))hideChat()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')hideChat()
 if(!modal.open&&e.key==='/'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();location.hash='terminal'}
})
document.addEventListener('pointermove',e=>{
 if(!motion||modal.open)return
 const b=$('#bot').getBoundingClientRect()
 $('.eyes').style.setProperty('--x',Math.min(1,Math.max(-1,(e.clientX-b.x-b.width/2)/200))*10+'%')
 $('.eyes').style.setProperty('--y',Math.min(1,Math.max(-1,(e.clientY-b.y-b.height/2)/200))*12+'%')
})
const roles=['Software Developer','AI Engineer','Multi-Agent Systems','Open Source Contributor']
let frame=0
setInterval(()=>{
 if(!motion){$('#role').textContent=roles[0];return}
 if(document.hidden||modal.open)return
 frame=(frame+1)%(roles.length*100)
 let n=Math.floor(frame/100),phase=frame%100
 const str=phase<80?roles[n]:roles[(n+1)%roles.length]
 $('#role').textContent=phase<60?str:phase<80?str.slice(0,Math.ceil((80-phase)*str.length/20)):str.slice(0,Math.ceil((phase-79)*str.length/20))
},55)
desktop()
setInterval(tick,15000)
sky($('#sky'),()=>motion&&!modal.open,()=>hiddenDragon)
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
 return `<section class="detail">
 <div class="row"><a class="back" href="#projects">← ${t('Tất cả dự án','All projects')}</a><span>${Object.keys(projects).indexOf(key)+1} / 4</span></div>
 <video controls muted playsinline preload="none" aria-label="${caption}" poster="media/${key}.jpg" src="media/${key}.mp4"></video>
 <small>${caption}</small>
 <h3>${name}</h3><b class="stack">${stack}</b><p>${work}</p>
 <div class="actions"><a href="${url}" target="_blank" rel="noopener">${github} ${t('Mã nguồn','Repository')}</a>
 <a href="${url}/commits/HEAD/?author=haluu07" target="_blank" rel="noopener">${t('Commit của Hà','My commits')} ↗</a>
 ${key==='agri'?`<a href="${url}/releases/tag/v0.2.3" target="_blank" rel="noopener">Android ↗</a>`:''}</div></section>`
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
const activity=fetch('live/activity.json').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(()=>null)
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
 print(menu)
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
  else if(cmd==='dragon'){hiddenDragon=!hiddenDragon;play([330,440,554,659,880]);closeWindow()}
  else if(cmd==='exit')closeWindow()
  else print(t('Chưa có lệnh này. Gõ help để xem danh sách.','Unknown command. Type help for the list.'))
  content.scrollTop=content.scrollHeight
 }
}
let ticket=0
async function render(){
 const key=location.hash.slice(1), id=++ticket
 dispose();dispose=()=>{}
 const isProject=Object.hasOwn(projects,key)
 if(!isProject&&!Object.hasOwn(apps,key)){
   if(modal.open)modal.close()
   modal.classList.remove('big');content.replaceChildren();return
 }
 hideChat()
 const [v,e,img]=apps[isProject?'projects':key]
 $('#appIcon').src='art/'+img
 $('#title').textContent=isProject?projects[key][0]:t(v,e)
 modal.dataset.app=key
 content.replaceChildren();content.scrollTop=0
 if(!modal.open){modal.showModal();controls()}
 if(motion)content.animate([{opacity:.2,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:240})
 play()
 if(isProject)content.innerHTML=project(key)
 if(key==='projects'){
  content.innerHTML='<div class="gallery">'+Object.entries(projects).map(([k,[name,,stack]])=>`<a href="#${k}"><div class="poster"><img src="media/${k}.jpg" alt=""><span>▶</span></div><h3>${name} ↗</h3><small>${stack}</small></a>`).join('')+'</div>'
 }
 if(key==='profile'){
  content.innerHTML=`<div class="apphead"><img src="art/office.png" alt=""><div><small>@haluu07</small><h3>Lưu Thế Hà</h3></div></div>
  <p>${t('Mình học Công nghệ thông tin quốc tế tại ICTU, Thái Nguyên. Mình thích biến những việc khó hình dung thành thứ có thể nhìn thấy, từ tác tử AI ngồi vào bàn làm việc đến thành phố dựng từ một năm viết mã.','I study International Information Technology at ICTU in Thái Nguyên. I like making invisible processes tangible, from AI agents taking a seat in a virtual office to a year of coding turned into a city.')}</p>
  <p>${t('Mình từng làm việc với API và kiểm thử tại HachiTech Solution, sau đó triển khai mô hình AI tại EXP Company.','I worked on APIs and tests at HachiTech Solution and later deployed AI models at EXP Company.')}</p>
  <div id="numbers"></div><div class="actions"><a class="primary" href="#city">${t('Bay qua thành phố','Visit my city')} →</a><a href="https://github.com/haluu07">${github} @haluu07</a></div>`
  const data=await activity
  if(ticket===id)$('#numbers').innerHTML=stats(data)
 }
 if(key==='skills')content.innerHTML=tech.map(([label,...items],i)=>`<section class="skill"><small>0${i+1}</small><h3>${label}</h3><div class="tags">${items.map(s=>`<span>${s}</span>`).join('')}</div></section>`).join('')+`<a class="back" href="#projects">${t('Khám phá các dự án','See the projects')} →</a>`
 if(key==='awards')content.innerHTML=awards.map(([badge,name,group,rank],i)=>`<div class="prize"><img src="art/${badge}.png" alt=""><div><b>${rank||'TOP 0'+(i+1)}</b><h3>${name}</h3><small>${group}</small></div></div>`).join('')
 if(key==='terminal')terminal()
 if(key==='city'){
  content.innerHTML='<p>'+t('Đang dựng thành phố…','Building the city…')+'</p>'
  const data=await activity
  if(ticket!==id)return
  content.innerHTML=stats(data)
  if(data)dispose=mountCity(content,data,t,motion)
 }
}
function closeWindow(){history.replaceState(null,'',location.pathname+location.search);render()}
$('#close').onclick=closeWindow
$('#expand').onclick=()=>{modal.classList.toggle('big');controls()}
modal.oncancel=e=>{e.preventDefault();closeWindow()}
modal.onclick=e=>{if(e.target===modal)closeWindow()}
window.onhashchange=render
render()

