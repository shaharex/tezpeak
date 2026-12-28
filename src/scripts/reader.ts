import type { createBook } from './book3d'

const reader = document.querySelector<HTMLElement>('.reader')!
const cover = reader.querySelector<HTMLElement>('.cover')!
const sheets = reader.querySelector<HTMLElement>('.sheets')!
const chapters = Array.from(reader.querySelectorAll<HTMLElement>('.chapter'))
const canvas = reader.querySelector('canvas')!
const controls = reader.querySelector<HTMLElement>('.book-nav')!
const previous = controls.querySelector<HTMLButtonElement>('.previous')!
const next = controls.querySelector<HTMLButtonElement>('.next')!
const counter = controls.querySelector('b')!
const motion = document.querySelector<HTMLButtonElement>('#motion')!
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const device = navigator as Navigator & {deviceMemory?: number; connection?: {saveData?: boolean}}
const lowPower = device.connection?.saveData ||
  (device.deviceMemory ?? 8) <= 2 || (device.hardwareConcurrency || 8) <= 2 ||
  (!device.deviceMemory && !device.hardwareConcurrency && matchMedia('(pointer:coarse)').matches)
const ids = ['top', ...chapters.map(chapter => chapter.id)]
const labels = [previous.textContent!.trim(), ...chapters.map(c => c.querySelector('.imprint span')!.textContent!), document.querySelector('[href="#about"]')!.textContent!]
const chapterIndex = () => ids.indexOf(location.hash.slice(1))
let page = Math.max(0,chapterIndex())
let book: ReturnType<typeof createBook> | undefined
let frame = 0
let busy = false
let token = 0
let disabled = false
let failed = false
let loading = false
try { disabled = localStorage.getItem('tezpeak-motion') === 'off' } catch { /* Optional preference. */ }

function activate(index: number) {
  page = index
  reader.dataset.page = String(index)
  reader.dataset.section = ids[index || 1]
  chapters.forEach((chapter, i) => {
    chapter.classList.toggle('current', index === i + 1)
    chapter.inert = index !== i + 1
  })
  reader.querySelector<HTMLElement>('.opener')!.inert = index !== 0
  if (index > 0) {
    previous.querySelector('span')!.textContent = labels[index-1]
    next.querySelector('span')!.textContent = labels[index+1]
    counter.textContent = String(index).padStart(2,'0')
    controls.style.setProperty('--read', (index/chapters.length)*100 + '%')
  }
  reader.dispatchEvent(new Event('chapterchange'))
}

function stop() {
  token++
  cancelAnimationFrame(frame)
  busy = false
  reader.classList.remove('flipping')
}
function fallback() {
  stop()
  book?.dispose()
  book = undefined
  reader.classList.remove('rendered')
  canvas.hidden = true
  motion.hidden = true
  failed = true
}
function repaint() {
  if (!book || busy || disabled || reduce.matches) return
  try {
    book.resize()
    book.rest(page)
    reader.classList.add('rendered')
  } catch { fallback() }
}

async function configure() {
  stop()
  const enabled = !lowPower && !failed && !reduce.matches
  motion.hidden = !enabled
  motion.setAttribute('aria-pressed',String(enabled && !disabled))
  canvas.hidden = !enabled || disabled
  if (canvas.hidden) {
    reader.classList.remove('rendered')
    return
  }
  if (book) return repaint()
  if (loading) return
  loading = true
  try {
    const [{ createBook }] = await Promise.all([
      import('./book3d'), cover.querySelector('img')!.decode(), document.fonts.ready,
    ])
    if (canvas.hidden) return
    book = createBook(canvas,cover,sheets,chapters)
    repaint()
  } catch { fallback() }
  finally { loading = false }
}

function turn(to: number, focus = false, historyMode: 'push' | 'replace' | 'none' = 'replace') {
  if (to < 0 || to > chapters.length) return
  stop()
  const request = token
  const from = page
  const target = to === 0 ? reader.querySelector<HTMLElement>('.lead .text-link')! : chapters[to-1]
  function finish() {
    stop()
    activate(to)
    if (historyMode !== 'none') {
      const url = '#' + ids[to]
      if (historyMode === 'push' && location.hash !== url) history.pushState(null,'',url)
      else history.replaceState(null,'',url)
    }
    window.scrollTo(0,0)
    repaint()
    if (focus) target.focus({preventScroll:true})
  }
  if (from === to || !book || disabled || reduce.matches || scrollY > reader.offsetHeight * .6) return finish()
  busy = true
  const direction = to > from ? 1 : -1
  const opening = !from || !to
  const images = [from,to].filter(Boolean).flatMap(n => Array.from(chapters[n-1].querySelectorAll('img')))
  const ready = images.map(async img => {
    img.loading = 'eager'
    try { await img.decode() } catch { /* Printed text still works without the art. */ }
  })
  Promise.race([Promise.all(ready),new Promise(resolve => setTimeout(resolve,350))]).then(() => {
    if (request !== token) return
    try {
      book!.resize()
      book!.prepare(from,to)
      reader.classList.add('flipping')
      const duration = opening ? 920 : 785
      let start: number | undefined
      function animate(time: number) {
        if (request !== token) return
        start ??= time
        const t = Math.min((time-start)/duration,1)
        if (t >= 1) return finish()
        const progress = .5 - .5*Math.cos(t*Math.PI)
        try {
          book!.render(direction > 0 ? progress : 1-progress)
          frame = requestAnimationFrame(animate)
        } catch { fallback(); finish() }
      }
      frame = requestAnimationFrame(animate)
    } catch { fallback(); finish() }
  })
}

function step(dir: number, focus = false) {
  if (busy) return
  if (dir === 1 && page === chapters.length) {
    document.querySelector<HTMLAnchorElement>('footer [href="#about"]')!.click()
    return
  }
  turn(page + dir,focus)
}
previous.addEventListener('click', () => step(-1))
next.addEventListener('click', () => step(1))
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
  if (!link) return
  const index = ids.indexOf(link.hash.slice(1))
  if (index === -1) {
    if (busy) { stop(); repaint() }
    return
  }
  event.preventDefault()
  turn(index,true,'push')
})
window.addEventListener('hashchange', () => {
  const index = chapterIndex()
  if (index >= 0 || !location.hash) turn(Math.max(0,index),true,'none')
  else if (busy) { stop(); repaint() }
})

// At the ends of the guide and on short screens, let the browser scroll as usual.
function canStep(dir: number, horizontal = false) {
  if (dir < 0 ? !page : page === chapters.length) return false
  const { bottom } = reader.getBoundingClientRect()
  if (horizontal) return bottom > innerHeight/2
  return dir > 0 ? bottom >= innerHeight-36 && bottom <= innerHeight+28 : scrollY <= 35
}
let lastWheel = 0, distance = 0, taken = false
function onWheel(event: WheelEvent) {
  if (event.ctrlKey || event.metaKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return
  const now = performance.now()
  if (now-lastWheel > 160) { distance = 0; taken = false }
  lastWheel = now
  const dir = Math.sign(event.deltaY)
  if (busy || taken) { event.preventDefault(); taken = true; return }
  const overflow = reader.getBoundingClientRect().bottom - innerHeight
  if (dir > 0 && page < chapters.length && overflow > 28 && event.deltaY >= overflow) {
    event.preventDefault()
    window.scrollBy(0,overflow)
    taken = true
    return
  }
  if (!canStep(dir)) return
  event.preventDefault()
  distance += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1)
  if (Math.abs(distance) >= 24) {
    taken = true
    step(Math.sign(distance))
  }
}
reader.addEventListener('wheel',onWheel,{passive:false})

let touch: {x: number; y: number; dir: number; claimed: boolean} | undefined
reader.addEventListener('touchstart', e => {
  const t = e.touches[0]
  touch = e.touches.length === 1 ? {x:t.clientX,y:t.clientY,dir:0,claimed:false} : undefined
},{passive:true})
reader.addEventListener('touchmove', e => {
  if (!touch || e.touches.length !== 1) { touch = undefined; return }
  const dx = touch.x - e.touches[0].clientX
  const dy = touch.y - e.touches[0].clientY
  const horizontal = Math.abs(dx) > Math.abs(dy)
  const delta = horizontal ? dx : dy
  if (Math.abs(delta)<6 && !touch.claimed) return
  if (!touch.claimed && (!e.cancelable || !canStep(Math.sign(delta),horizontal))) {
    touch = undefined
    return
  }
  if (e.cancelable) e.preventDefault()
  touch.claimed = true
  touch.dir = Math.abs(delta) >= 38 ? Math.sign(delta) : 0
},{passive:false})
reader.addEventListener('touchend',() => {
  if (touch?.dir) step(touch.dir)
  touch = undefined
})
reader.addEventListener('touchcancel', () => { touch = undefined })
document.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || e.repeat) return
  if ((e.target as Element).closest('input,textarea,button,select,summary,nav,a[href="#contact"]')) return
  const dir = ['ArrowLeft','PageUp','ArrowUp'].includes(e.key) ? -1 :
    ['ArrowRight','PageDown','ArrowDown',' '].includes(e.key) ? 1 : 0
  if (!dir || !canStep(dir,e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return
  e.preventDefault()
  step(dir,true)
})

reader.classList.add('ready')
controls.hidden = false
activate(page)
if (chapterIndex() >= 0) {
  window.scrollTo(0,0)
  window.addEventListener('load', () => { if (chapterIndex() >= 0) window.scrollTo(0,0) },{once:true})
}
canvas.addEventListener('webglcontextlost', fallback)
motion.addEventListener('click', () => {
  disabled = !disabled
  try { localStorage.setItem('tezpeak-motion', disabled ? 'off' : 'on') } catch { /* Session only. */ }
  configure()
})
reduce.addEventListener('change', configure)
for (const img of reader.querySelectorAll('img')) img.addEventListener('load', repaint)
const observer = new ResizeObserver(repaint)
observer.observe(reader)
observer.observe(sheets)
observer.observe(cover)
configure()
