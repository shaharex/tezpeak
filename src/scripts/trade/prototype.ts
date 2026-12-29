const main = document.querySelector<HTMLElement>('.trade-book')!
const canvas = main.querySelector('canvas')!
const copy = main.querySelector<HTMLElement>('.impression')!
const link = main.querySelector<HTMLAnchorElement>('.sourcing')!
const markers = Array.from(main.querySelectorAll<HTMLButtonElement>('.marker'))
const anchors = main.querySelector<HTMLElement>('.anchors')!
const tags = Array.from(main.querySelectorAll<HTMLElement>('.tag'))
const unfold = main.querySelector<HTMLButtonElement>('.unfold')!
const enquiry = document.querySelector<HTMLDialogElement>('.inquiry')!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const mobile = matchMedia('(max-width:759px), (max-aspect-ratio:19/20), (max-height:540px)')
let active = -1

link.addEventListener('click',event=>{
  event.preventDefault()
  if(active>=0) select(-1)
  enquiry.showModal()
})
enquiry.addEventListener('click',event=>{
  if(event.target===enquiry) enquiry.close()
})
enquiry.addEventListener('close',()=>link.focus({preventScroll:true}))

function positionTag() {
  if (active<0 || mobile.matches) return
  const tag = tags[active]
  const pin = markers[active]
  const left = Math.min(Math.max(16,pin.offsetLeft-tag.offsetWidth/2),canvas.clientWidth-tag.offsetWidth-16)
  const above = pin.offsetTop-tag.offsetHeight-31
  tag.classList.toggle('below',above<14)
  tag.style.left = left+'px'
  tag.style.top = (above<14 ? pin.offsetTop+31 : above)+'px'
  tag.style.setProperty('--tip',pin.offsetLeft-left+'px')
}

function select(index:number,focus=false) {
  const old = active
  active = old === index ? -1 : index
  tags.forEach((tag,i)=>{
    tag.hidden = active!==i
    markers[i].setAttribute('aria-expanded',String(i===active))
  })
  positionTag()
  if(focus) {
    const target = active<0 ? markers[old] : tags[active]
    target?.focus({preventScroll:true})
  }
}

async function start() {
  const listeners = new AbortController()
  const options = {signal:listeners.signal}
  let scene: ReturnType<typeof import('./scene').tradeScene> | undefined
  let frame = 0
  function fallback(){
    listeners.abort()
    cancelAnimationFrame(frame)
    main.classList.remove('bound')
    copy.style.transform = link.style.transform = ''
    anchors.hidden = unfold.hidden = true
    tags.forEach(tag=>{ tag.hidden=false })
    scene?.dispose()
    scene = undefined
  }

  try {
    const {tradeScene} = await import('./scene')
    canvas.addEventListener('webglcontextlost',fallback,options)
    main.classList.add('bound')
    scene = tradeScene(canvas,markers,copy,link)
    select(-1)
    let angle = .117
    let drag: {x:number;y:number;start:number;moved:boolean}|undefined
    let progress = 0
    let extent = 0
    let measure = true

    function draw(){
      frame = 0
      if(!scene) return
      try {
        if(measure){
          scene.resize()
          const wasOpen = extent>0 && progress===1
          extent = main.offsetHeight-canvas.clientHeight
          if (wasOpen && !reduced.matches && extent>scrollY) window.scrollTo(0,extent)
          measure = false
        }
        progress = reduced.matches || !extent ? 1 : Math.min(1,Math.max(0,scrollY/extent))
        scene.render(progress,angle)
        anchors.hidden = progress < .944
        if(anchors.hidden && canvas.hasAttribute('data-hit')) hover(-1)
        if(anchors.hidden && active>=0) select(-1)
        unfold.hidden = reduced.matches
        const open = progress>.96
        if(open!==unfold.hasAttribute('data-open')){
          unfold.toggleAttribute('data-open',open)
          unfold.querySelector('span')!.textContent = open ? 'Scroll to fold' : 'Scroll to unfold'
        }
        positionTag()
      } catch { fallback() }
    }
    function schedule(){
      if(!frame) frame=requestAnimationFrame(draw)
    }
    function resize(){
      measure = true
      schedule()
    }
    window.addEventListener('resize',resize,options)
    window.visualViewport?.addEventListener('resize',resize,options)
    window.addEventListener('scroll',schedule,{...options,passive:true})
    reduced.addEventListener('change',resize,options)
    document.fonts.ready.then(resize)
    unfold.addEventListener('click',()=>{
      window.scrollTo({top:progress>.96 ? 0 : extent, behavior:'smooth'})
    },options)

    markers.forEach((pin,i)=>{
      pin.addEventListener('click',()=>select(i,true),options)
      tags[i].querySelector('button')!.addEventListener('click',()=>select(-1,true),options)
    })
    document.addEventListener('keydown',e=>{
      if(enquiry.open) return
      if(e.key==='Escape' && active>=0) select(-1,true)
      if(e.key==='ArrowLeft' || e.key==='ArrowRight') {
        e.preventDefault()
        turn(angle+(e.key==='ArrowRight' ? .057 : -.057))
      }
    },options)
    function turn(value:number) {
      angle=Math.min(.29,Math.max(-.32,value))
      schedule()
    }
    function hover(index:number) {
      canvas.toggleAttribute('data-hit',index>=0)
      markers.forEach((pin,i)=>pin.toggleAttribute('data-hit',index===i))
    }
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0) return
      drag={x:e.clientX,y:e.clientY,start:angle,moved:false}
      canvas.setPointerCapture(e.pointerId)
    },options)
    canvas.addEventListener('pointermove',e=>{
      if(!e.isPrimary) return
      if(drag){
        const delta=e.clientX-drag.x
        if(!drag.moved && Math.abs(delta)<6) return
        drag.moved=true
        hover(-1)
        turn(drag.start+delta/canvas.clientWidth*1.3)
      } else if(e.pointerType==='mouse' && !anchors.hidden) {
        hover(scene!.hit(e.clientX,e.clientY))
      }
    },options)
    canvas.addEventListener('pointerup',e=>{
      if(!e.isPrimary || !drag) return
      if(!drag.moved && Math.abs(e.clientY-drag.y)<9 && !anchors.hidden) {
        select(scene!.hit(e.clientX,e.clientY))
      }
      drag=undefined
    },options)
    canvas.addEventListener('pointercancel',()=>{drag=undefined},options)
    canvas.addEventListener('pointerleave',()=>hover(-1),options)
    draw()
  } catch {fallback()}
}
start()
