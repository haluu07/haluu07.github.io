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
  const stars = Array.from({length: 660}, () =>
    [Math.random() * tau, Math.random(), Math.random()])
  let w, h, r, frame, timeout, cleanup, start, end, replay, ready = false
  let previous = -1
  function resize() {
    w = layer.clientWidth
    h = layer.clientHeight
    r = min(w * .258, h * .18, 172)
    layer.style.setProperty('--radius', r + 'px')
    const ratio = min(devicePixelRatio, 1.6)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
  }

  function glow(x, y, radius, color, stretch = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, stretch)
    const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
    paint.addColorStop(0, color)
    paint.addColorStop(1, 'transparent')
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
    fill(bottom, '#13296b', '#548bff')
    bottom.forEach((point, i) => {
      const j = (i + 1) % top.length
      const edge = ctx.createLinearGradient(...point, ...top[j])
      edge.addColorStop(0, '#060f42')
      edge.addColorStop(.3, i%2 ? '#638eff' : '#15299d')
      edge.addColorStop(.68, '#2132a3')
      edge.addColorStop(1, '#afc7ff')
      fill([point, bottom[j], top[j], top[i]], edge, '#738fffb0')
    })
    const chrome = ctx.createLinearGradient(-r*.38, -r*.6, r*.35, r*.65)
    const shades = ['#79dfff','#f3ffff','#76c2ff','#c5eaff','#558aff','#a98bff','#eefbff']
    shades.forEach((color, i) => chrome.addColorStop(i / 6, color))
    ctx.lineWidth = 1.55
    fill(top, chrome, '#daedff')
    ctx.save()
    ctx.clip()
    const x = r * (sweep * 3 - 1.5)
    const sheen = ctx.createLinearGradient(x-r*.33, 0, x+r*.33, r*.22)
    sheen.addColorStop(0, 'transparent')
    sheen.addColorStop(.5, '#ffffffef')
    sheen.addColorStop(1, 'transparent')
    ctx.fillStyle = sheen
    ctx.fillRect(-r, -r, r*2, r*2)
    ctx.restore()
  }

  function draw(time, p, jump) {
    if (!w || !h) return
    // Clear the full bitmap before moving the origin in CSS pixels.
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.scale(canvas.width / w, canvas.height / h)
    ctx.translate(w / 2, h * .412)
    ctx.globalCompositeOperation = 'lighter'
    const speed = time * .00016 + jump * .86
    for (const [a,b,f] of stars) {
      const z = (b + speed * (.5+f)) % 1
      const radius = r * .56 + z*z * max(w,h) * .79
      const length = 1.2 + (1 + 158*jump) * z * z * (f+.2)
      ctx.strokeStyle = f<.24 ? '#836dff' : '#9acfff'
      ctx.globalAlpha = min(1, z * (.45+f) * (1+2*jump))
      ctx.lineWidth = .45 + f
      ctx.beginPath()
      ctx.moveTo(radius*cos(a), radius*sin(a))
      ctx.lineTo((radius+length)*cos(a), (radius+length)*sin(a))
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.scale(1+jump*jump*4, 1+jump*jump*4)
    glow(0,0,r*2.4,'#163bbb7a')
    glow(0,0,r*4,'#234aff69',.058)
    glow(0,0,r*1.32,'#294dff9c')
    // Twisting luminous streamlines surround the dial.
    ctx.save()
    ctx.rotate(-.24 + .046*sin(time*.0017))
    for (let i=0; i<38; i++) {
      const f = i/37, k = f - .5
      ctx.beginPath()
      for (let j=0; j<=135; j++) {
        const a = j*tau/135, wave = sin(a*3 + time*.0025 + f*2)
        const x = cos(a) * (1.86 + k*.68 + .12*wave)
        const y = sin(a) * (.58 + k*.31) + wave*k*.17
        ctx.lineTo(x*r, y*r)
      }
      ctx.strokeStyle = i%3 ? '#3689ff' : '#936bff'
      ctx.globalAlpha = i%12 ? .06 : .33
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    for (let i=0; i<3; i++) {
      const a = i*tau/3 + time*.0035
      const x = cos(a)*r*1.87, y = sin(a)*r*.58
      glow(x,y,r*.27,'#457aff')
      glow(x,y,r*.073,'#f6ffff')
    }
    ctx.restore()
    ctx.globalCompositeOperation = 'source-over'
    const dark = ctx.createRadialGradient(0,0,r*.18,0,0,r*.94)
    dark.addColorStop(0,'#132250')
    dark.addColorStop(.76,'#050921')
    dark.addColorStop(1,'#10318f')
    ctx.beginPath()
    ctx.arc(0,0,r*.94,0,tau)
    ctx.fillStyle = dark
    ctx.fill()
    for (let i=0;i<120;i++) {
      const a=i*tau/120-PI/2
      const len=(i%10 ? 1.09 : 1.14)*r
      ctx.strokeStyle = i<120*p ? '#84ceff' : '#a3bdff44'
      ctx.lineWidth = i%10 ? .92 : 1.8
      ctx.beginPath()
      ctx.moveTo(1.048*r*cos(a), 1.048*r*sin(a))
      ctx.lineTo(len*cos(a), len*sin(a))
      ctx.stroke()
    }
    const arc = p*tau-PI/2
    ctx.lineWidth = 2.2
    ctx.strokeStyle = '#a8ecff'
    ctx.beginPath()
    ctx.arc(0,0,r*.976,-PI/2,arc)
    ctx.stroke()
    const x = r*.976*cos(arc), y = r*.976*sin(arc)
    ctx.globalCompositeOperation = 'lighter'
    glow(x,y,r*.36,'#528bff')
    glow(x,y,r*.09,'#edffff')
    glow(x,y,r*.62,'#85cdff',.026)
    ctx.globalCompositeOperation = 'source-over'
    emblem(-1.4*pow(1-p,3)+.24*sin(p*PI*1.5), .19*cos(p*tau), clamp(p*1.65-.4))
    ctx.restore()
  }

  function tick(now) {
    if (!start) start = now
    const elapsed = now - start
    const p = min(ready ? 1 : .94, 1-pow(1-clamp(elapsed/1850),1.32))
    if (p===1 && !end) {
      end = now
      layer.classList.add('leaving')
      document.body.classList.add('arriving')
    }
    const jump = end ? clamp((now-end)/540) : 0
    if (jump===1) return stop()
    const count = Math.floor(p*100)
    if (count !== previous) {
      const label = p<.37 ? 0 : p<.79 ? 1 : 2
      phase.textContent = (english
        ? ['Calibrating','Entering orbit','Lưu Thế Hà']
        : ['Khởi động','Vào quỹ đạo','Lưu Thế Hà'])[label]
      percent.textContent = String(count).padStart(3,'0') + '%'
      meter.style.transform = 'scaleX(' + p + ')'
      previous = count
    }
    draw(elapsed,p,jump)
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
    start = end = 0
    previous = -1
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
    const assets = [...document.querySelectorAll('.horizon,.portrait img')].map(img => img.decode())
    Promise.allSettled([...assets, document.fonts.ready]).then(() => { ready = true })
    if (scrollY > 12) stop()
  }
  return {play, stop, prepare, get active() {return !layer.hidden}}
})()
