import type { createBook } from './book3d'

const reader = document.querySelector<HTMLElement>('.reader')!
const cover = reader.querySelector<HTMLElement>('.cover')!
const sheets = reader.querySelector<HTMLElement>('.sheets')!
const chapters = Array.from(reader.querySelectorAll<HTMLElement>('.chapter'))
const canvas = reader.querySelector('canvas')!
const controls = reader.querySelector<HTMLElement>('.book-nav')!
const previous = controls.querySelector<HTMLButtonElement>('.previous')!
const next = controls.querySelector<HTMLButtonElement>('.next')!
const previousLabel = previous.getAttribute('aria-label')
const nextLabel = next.getAttribute('aria-label')
const services = controls.querySelectorAll('.chapter-links a')
const motion = document.querySelector<HTMLButtonElement>('#motion')!
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const device = navigator as Navigator & {deviceMemory?: number; connection?: {saveData?: boolean}}
const lowPower = device.connection?.saveData ||
  (device.deviceMemory ?? 8) <= 2 || (device.hardwareConcurrency || 8) <= 2 ||
  (!device.deviceMemory && !device.hardwareConcurrency && matchMedia('(pointer:coarse)').matches)
const ids = ['top', ...chapters.map(chapter => chapter.id)]
const labels = [previous.textContent!.trim(), ...chapters.map(c => c.querySelector('h2')!.textContent!), document.querySelector('[href="#about"]')!.textContent!]
const chapterIndex = () => ids.indexOf(location.hash.slice(1))
type Turn = { to:number; focus:boolean; historyMode:'push' | 'replace' | 'none' }
let page = Math.max(0,chapterIndex())
let book: ReturnType<typeof createBook> | undefined
let frame = 0
let busy: Turn | undefined
let queued: Turn | undefined
let disabled = false
let failed = false
let loading = false
try { disabled = localStorage.getItem('tezpeak-motion') === 'off' } catch { /* Optional preference. */ }

function activate(index: number) {
  page = index
  reader.dataset.page = String(index)
  reader.dataset.section = ids[index]
  chapters.forEach((chapter, i) => {
    chapter.classList.toggle('current', index === i + 1)
    chapter.inert = index !== i + 1
  })
  reader.querySelector<HTMLElement>('.opener')!.inert = index !== 0
  services.forEach((link,i) => {
    if(index===i+1) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  })
  if (index > 0) {
    previous.querySelector('span')!.textContent = labels[index-1]
    next.querySelector('span')!.textContent = labels[index+1]
    previous.setAttribute('aria-label',labels[index-1] + ' · ' + previousLabel)
    next.setAttribute('aria-label',labels[index+1] + ' · ' + nextLabel)
  }
  reader.dispatchEvent(new Event('chapterchange'))
}

function stop() {
  cancelAnimationFrame(frame)
  busy = queued = undefined
  reader.classList.remove('flipping')
  chapters.forEach(c=>c.classList.remove('arriving'))
}
function fallback() {
  const target=queued ?? busy
  stop()
  book?.dispose()
  book = undefined
  reader.classList.remove('rendered','has-model')
  reader.classList.add('no-model')
  canvas.hidden = true
  motion.hidden = true
  failed = true
  if(target) finish(target)
}
const animateBook = () => !disabled && !reduce.matches && !lowPower
function repaint() {
  if (!book || busy) return
  try {
    book.resize()
    book.rest(page)
    reader.classList.toggle('has-model',page>0)
  } catch { fallback() }
}

async function configure() {
  const target=queued ?? busy
  stop()
  const enabled = !lowPower && !failed && !reduce.matches
  motion.hidden = !enabled
  reader.classList.toggle('still',!animateBook())
  motion.setAttribute('aria-pressed',String(enabled && !disabled))
  if (failed) return
  if(target) return finish(target)
  if(book) return repaint()
  if(loading) return
  loading = true
  try {
    const [{ createBook }] = await Promise.all([
      import('./book3d'), document.fonts.ready,
    ])
    if (failed) return
    reader.classList.add('rendered')
    book = createBook(canvas,cover,chapters)
    repaint()
    // A direct hash may have scrolled to the padded static chapter while
    // WebGL loaded. Align the interactive spread beneath the sticky header.
    if(page && chapterIndex()===page && scrollY<reader.offsetHeight*.25) window.scrollTo(0,0)
  } catch { fallback() }
  finally { loading = false }
}

function finish({to,focus,historyMode}:Turn):void {
  const pending=queued
  stop()
  activate(to)
  if(historyMode!=='none' && !pending) {
    const url='#'+ids[to]
    if(historyMode==='push' && location.hash!==url) history.pushState(null,'',url)
    else history.replaceState(null,'',url)
  }
  window.scrollTo(0,0)
  repaint()
  if(pending) return turn(pending.to,pending.focus,pending.historyMode)
  if(focus) {
    const target=to===0 ? reader.querySelector<HTMLElement>('.lead .text-link')! : chapters[to-1]
    target.focus({preventScroll:true})
  }
}

function turn(to:number,focus=false,historyMode:Turn['historyMode']='replace'):void {
  if(to<0 || to>chapters.length) return
  const request={to,focus,historyMode}
  // Finish the current transition. Retain only the latest destination, without
  // stacking animation loops or adding intermediate chapters to the history.
  if(busy) {
    queued=to===busy.to ? undefined : request
    return
  }
  const from=page
  book?.close()
  if(from===to || !book || !animateBook() || scrollY>reader.offsetHeight*.6) return finish(request)
  busy=request
  try {
    book.resize()
    book.prepare(from,to)
    reader.classList.add('flipping')
    let start:number | undefined
    function animate(time:number) {
      if(busy!==request) return
      start ??= time
      const t=(time-start)/1000
      if(t>=1) return finish(request)
      try {
        if(to && t>.47) chapters[to-1].classList.add('arriving')
        book!.render(t)
        frame=requestAnimationFrame(animate)
      } catch { fallback() }
    }
    frame=requestAnimationFrame(animate)
  } catch { fallback() }
}

function step(dir: number, focus = false) {
  const target=queued?.to ?? busy?.to ?? page
  if(dir===1 && target===chapters.length && !busy) {
    document.querySelector<HTMLAnchorElement>('footer [href="#about"]')!.click()
    return
  }
  turn(target+dir,focus)
}
previous.addEventListener('click', () => step(-1))
next.addEventListener('click', () => step(1))
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
  if (!link || link.hash==='#contact') return
  const index = ids.indexOf(link.hash.slice(1))
  if (index === -1) {
    book?.close()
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
  if ((event.target as Element).closest('.reading-admissions .paper,.case-player')) return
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
  if ((e.target as Element).closest('.reading-admissions .paper,.case-player')) { touch=undefined; return }
  const t = e.touches[0]
  touch = e.touches.length === 1 ? {x:t.clientX,y:t.clientY,dir:0,claimed:false} : undefined
},{passive:true})
reader.addEventListener('touchmove', e => {
  if (!touch || e.touches.length !== 1) { touch = undefined; return }
  const dx = touch.x - e.touches[0].clientX
  const dy = touch.y - e.touches[0].clientY
  const horizontal = Math.abs(dx) > Math.abs(dy)
  if (horizontal && book?.onModel(touch.x,touch.y)) {
    touch = undefined
    return
  }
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
  if (document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || e.repeat) return
  if ((e.target as Element).closest('input,textarea,button,select,summary,nav,a[href="#contact"],.reading-admissions .paper,.case-player')) return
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
observer.observe(reader.querySelector('.stage')!)
configure()
