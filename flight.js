// Start before the embedded movies arrive. The loading dial follows the intro
// timeline and waits for the hero assets before it completes.
const flight = (() => {
  const layer = document.querySelector('#flight')
  const canvas = layer.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const meter = layer.querySelector('.meter i')
  const percent = layer.querySelector('#percent')
  const phase = layer.querySelector('#phase')
  const skip = layer.querySelector('#skip')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let english = false, paused = false, switching = false
  try {
    english = localStorage.getItem('lang') === 'en'
    paused = localStorage.getItem('motion') === 'off'
    switching = sessionStorage.getItem('switchTo') === location.href
    sessionStorage.removeItem('switchTo')
  } catch {}
  const lang = new URLSearchParams(location.search).get('lang')
  if (lang) english = lang === 'en'
  if (english) skip.firstElementChild.textContent = 'Skip intro'

  const {PI, cos, sin, pow, min, max} = Math
  const tau = 2 * PI
  const clamp = n => min(1, max(0, n))
  // Let the mark turn and the highlight pass while the scene loads in parallel.
  const dialMs = 1600, diveMs = 600
  let pale
  let w, h, r, frame, timeout, cleanup, start, end, replay, ready = false
  let previous = -1, painted = -100, elapsed = 0, lastTick
  function resize() {
    w = layer.clientWidth
    h = layer.clientHeight
    r = min(w * .232, h * .168, 155)
    layer.style.setProperty('--radius', r + 'px')
    const ratio = min(devicePixelRatio, 1.5, Math.sqrt(1550000 / max(1,w*h)))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
  }

  function glow(x, y, radius, color) {
    ctx.save()
    ctx.translate(x, y)
    const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
    paint.addColorStop(0, color)
    paint.addColorStop(1, color.slice(0,7)+'00')
    ctx.fillStyle = paint
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2)
    ctx.restore()
  }

  // Extrude the H from the site's original mark and rotate its bevels in 3D.
  const outline = [[10,4],[18,4],[13.7,16],[24,16],[28.4,4],[37,4],
                   [25.5,36],[17,36],[21.4,24],[11,24],[6.8,36],[-1.4,36]]
  function emblem(yaw, pitch, sweep) {
    const face = depth => outline.map(([u,v]) => {
      const x = u - 17.8, y = v - 20
      const z = depth * cos(yaw) - x * sin(yaw)
      const scale = r * .033 / (1 - (z * cos(pitch) + y * sin(pitch)) / 105)
      return [(x * cos(yaw) + depth * sin(yaw)) * scale,
              (y * cos(pitch) - z * sin(pitch)) * scale]
    })
    function fill(points, paint, edge) {
      ctx.beginPath()
      for (const [x, y] of points) ctx.lineTo(x, y)
      ctx.closePath()
      ctx.fillStyle = paint
      ctx.fill()
      ctx.strokeStyle = edge
      ctx.stroke()
    }
    const top = face(3), bottom = face(-3)
    ctx.lineJoin = 'round'
    ctx.lineWidth = .85
    fill(bottom, '#041175', '#6a92ff')
    bottom.forEach((point, i) => {
      const j = (i + 1) % top.length
      const edge = ctx.createLinearGradient(...point, ...top[j])
      edge.addColorStop(0, '#001177')
      edge.addColorStop(.36, i%2 ? '#6ebdff' : '#2327ab')
      edge.addColorStop(.68, '#350fba')
      edge.addColorStop(1, '#7ce0ff')
      fill([point, bottom[j], top[j], top[i]], edge, '#494ae5a0')
    })
    const chrome = ctx.createLinearGradient(-r*.38, -r*.6, r*.35, r*.65)
    const shades = ['#e5fcff','#b9faff','#50dfee','#307fc2','#a69fff','#57dbe8','#e6ffff']
    shades.forEach((color, i) => chrome.addColorStop(i / 6, color))
    ctx.lineWidth = 1.35
    fill(top, chrome, '#a3c6ff')
    ctx.save()
    ctx.clip()
    const x = r * (sweep * 3 - 1.5)
    const sheen = ctx.createLinearGradient(x-r*.33, 0, x+r*.33, r*.22)
    sheen.addColorStop(0, '#ffffff00')
    sheen.addColorStop(.5, '#ffffffef')
    sheen.addColorStop(1, '#ffffff00')
    ctx.fillStyle = sheen
    ctx.fillRect(-r, -r, r*2, r*2)
    ctx.restore()
  }

  // Sample the fixed ring once, then rotate its harmonics each frame.
  const ring=Array.from({length:101},(_,j)=>{
    const a=j*tau/100
    return {x:cos(a),y:sin(a),s:sin(a*3),c:cos(a*3),s2:sin(a*2),c2:cos(a*2)}
  })
  function draw(time, p, jump) {
    if (!w || !h) return
    // Clear the full bitmap before moving the origin in CSS pixels.
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.scale(canvas.width / w, canvas.height / h)
    for(let i=0;i<68;i++){
      const z=(i*23%67)/67
      const y=h*(1.08-((i*.61803+p*(.08+z*.44))%1.18))
      const x=w*((i*.3736)%1)+11*sin(i+time*.002)
      ctx.beginPath()
      ctx.arc(x,y,.7+z*z*4,0,tau)
      ctx.strokeStyle='rgba(169,244,255,'+(.05+z*.27)+')'
      ctx.stroke()
    }
    ctx.translate(w / 2, h * .412)
    const swell = 1 + jump ** 3 * 8
    ctx.scale(swell, swell)
    glow(0,0,r*2.15,pale?'#48eaff44':'#5b75ee55')
    // Thin sections of a twisting ring unfold from the centre.
    ctx.save()
    ctx.rotate(-.66 + time*.00048)
    const breadth = .2 + .8*(1-pow(1-p,3))
    const wave=cos(time*.0017),shift=sin(time*.0017)
    for(let i=0;i<40;i++){
      const twist=i*tau/40+time*.0013
      const ct=cos(twist),st=sin(twist),height=.84+.11*ct
      ctx.beginPath()
      for(const point of ring){
        const bend=.28*(point.s*ct+point.c*st)+.21*(point.c2*wave+point.s2*shift)
        const distance=r*(1.46+bend*breadth)
        ctx.lineTo(point.x*distance,point.y*distance*height)
      }
      ctx.lineWidth=(i%10===0?1.55:.8)
      ctx.strokeStyle=pale?(i<20?'#70fffa':'#69a5ff'):(i<20?'#8feaff':'#7778ff')
      ctx.globalAlpha=(i%10===0?.53:.21)*breadth
      ctx.stroke()
    }
    ctx.restore()
    ctx.beginPath()
    ctx.arc(0,0,r*.96,0,tau)
    const disk = ctx.createLinearGradient(-r,-r,r,r)
    disk.addColorStop(0,pale?'#1d8095':'#415590')
    disk.addColorStop(.7,pale?'#04213a':'#0a1024')
    disk.addColorStop(1,pale?'#26467a':'#1a2e84')
    ctx.fillStyle=disk
    ctx.fill()
    ctx.lineWidth=1.5
    ctx.strokeStyle=pale?'#fff':'#5165aa'
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = pale?'#8effef':'#a6dcff'
    const arc=p*tau-PI/2
    ctx.beginPath()
    ctx.arc(0,0,r*.96,-PI/2,arc)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(r*.96*cos(arc),r*.96*sin(arc),4,0,tau)
    ctx.fillStyle=ctx.strokeStyle
    ctx.fill()
    emblem(-1.36*pow(1-p,3)+.21*sin(p*tau), .17*cos(p*tau), clamp(p*1.56-.33))
    ctx.restore()
  }

  function tick(now) {
    if (!start) start = lastTick = now
    // A stalled first paint must not skip a label. Cap each step and
    // recover longer delays gradually once frames are flowing again.
    const dt = now-lastTick
    const lag = lastTick-start-elapsed
    elapsed += min(100, dt*(lag>300 ? 1.2 : 1))
    lastTick = now
    const u = clamp(elapsed / dialMs)
    const p = min(ready ? 1 : .94, u - .28 * sin(tau * u) / tau)
    if (p===1 && !end) {
      end = now
      layer.classList.add('leaving')
      document.body.classList.add('arriving')
    }
    const jump = end ? clamp((now-end)/diveMs) : 0
    if (jump===1) return stop()
    const count = Math.floor(p*100)
    if (count !== previous) {
      const label = p<.32 ? 0 : p<.72 ? 1 : 2
      phase.textContent = (english
        ? ['Welcome','Diving in','Lưu Thế Hà']
        : ['Xin chào','Lặn xuống','Lưu Thế Hà'])[label]
      percent.textContent = String(count).padStart(3,'0') + '%'
      meter.style.transform = 'scaleX(' + p + ')'
      previous = count
    }
    if(now-painted>=15){draw(elapsed,p,jump);painted=now}
    frame = requestAnimationFrame(tick)
  }
  function stop() {
    if (layer.hidden) return
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    window.removeEventListener('resize', resize)
    window.removeEventListener('wheel', stop)
    window.removeEventListener('touchmove', stop)
    window.removeEventListener('keydown', stop)
    window.removeEventListener('pagehide', stop)
    layer.hidden = true
    canvas.width = canvas.height = 0
    document.body.classList.remove('departing')
    cleanup = setTimeout(() => document.body.classList.remove('arriving'), 1650)
    if (replay) document.querySelector('#replay').focus({preventScroll:true})
    window.dispatchEvent(new Event('landed'))
  }
  function play(again = false) {
    if (!ctx || !layer.hidden || (again && document.body.classList.contains('still'))) return
    clearTimeout(cleanup)
    start = end = elapsed = 0
    previous = -1
    painted = -100
    layer.style.setProperty('--dive-time', diveMs+'ms')
    pale = document.body.classList.contains('day')
    replay = again
    layer.hidden = false
    layer.classList.remove('leaving')
    document.body.classList.remove('arriving')
    document.body.classList.add('departing')
    resize()
    draw(0,0,0)
    if (again) skip.focus({preventScroll:true})
    window.addEventListener('resize', resize)
    window.addEventListener('wheel', stop, {passive:true})
    window.addEventListener('touchmove', stop, {passive:true})
    window.addEventListener('keydown', stop)
    window.addEventListener('pagehide', stop)
    timeout = setTimeout(stop, 5200)
    frame = requestAnimationFrame(tick)
  }
  layer.onclick = stop
  reduce.addEventListener('change', stop)
  const navigation = performance.getEntriesByType('navigation')[0]
  if (!paused && !reduce.matches && !switching && !location.hash && navigation?.type !== 'back_forward') play()
  function prepare() {
    const assets = [...document.querySelectorAll('.portrait img')].map(img => img.decode())
    Promise.race([Promise.allSettled([...assets,document.fonts.ready,scene.ready]),new Promise(resolve=>setTimeout(resolve,1120))]).then(() => { ready = true })
    if (scrollY > 12) stop()
  }
  return {play, stop, prepare, get active() {return !layer.hidden}}
})()
