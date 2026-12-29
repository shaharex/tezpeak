import {
  DirectionalLight, Group, HemisphereLight, Raycaster, Vector2, Vector3, type Camera,
} from 'three'
import { batch, type Part } from './models/paper'
import { grove, hills, island } from './models/landscape'
import { campus } from './models/campus'
import { travel, waterside } from './models/travel'
import { media } from './models/media'
import { trade } from './models/trade'
import type { Service } from '../i18n'

const designs: Record<Service, () => Part[]> = { education: campus, travel, media, trade }
const clamp = (t: number) => Math.min(1, Math.max(0, t))

function model(id: Service) {
  const water = id === 'travel' || id === 'trade'
  const platform = island(water)
  if (water) platform.add(waterside(id === 'travel'))
  const base = batch(platform)
  const backdrop = batch(hills())
  backdrop.castShadow = false
  const trees = batch(grove())
  const parts = designs[id]()
  const objects = parts.map(part => batch(part.shape))
  const pins = parts.map(part => new Vector3(...part.pin))
  const root = new Group()
  root.add(base,backdrop,trees,...objects)
  // Keep object order for picking. Only the order of arrival changes.
  const [a,b,c] = objects
  const sequence = id === 'media' || id === 'trade' ? [b,a,c] : [a,b,c]
  const layers = [backdrop,trees,...sequence].map(mesh => {
    mesh.geometry.computeBoundingBox()
    const foot = mesh.geometry.boundingBox!.getCenter(new Vector3())
    foot.y = 0
    return {mesh,foot}
  })
  return {root,layers,objects,pins,base}
}

// All pieces share the book camera, including picking, shadows and DOM anchors.
export function createPopups(book: Group, camera: Camera, chapters: HTMLElement[], redraw: () => void) {
  const rig = new Group()
  rig.rotation.x = Math.PI/2
  book.add(rig)
  const lamp = new DirectionalLight(0xfff0da, 2.36)
  lamp.position.set(-5, 10, 6)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(1024,1024)
  lamp.shadow.bias = -.0003
  lamp.shadow.radius = 5
  const rim = new DirectionalLight(0xffedd5, 1.6)
  rim.position.set(3,4,-6)
  rig.add(lamp,lamp.target,rim,rim.target,new HemisphereLight(0xfffcf6,0xe3d7c8,1.72))
  const ray = new Raycaster()
  const pointer = new Vector2()
  const projected = new Vector3()
  const events = new AbortController()
  const options = { signal: events.signal }
  const cache = new Map<number,ReturnType<typeof model>>()
  let current = 0
  let active: ReturnType<typeof model> | undefined
  let selected = -1
  let yaw = -.22
  let leftRoom = 0
  let centerX = 0, centerY = 0
  let drag: {x:number; y:number; angle:number; moved:boolean; rotate:boolean} | undefined

  // Allow horizontal page swipes on the exposed paper around the island.
  function onModel(x:number,y:number) {
    if(!active) return false
    const rect=pages[current-1].stage.getBoundingClientRect()
    const dx=(x-rect.left-centerX)/rig.scale.x
    const dy=(y-rect.top-centerY)/rig.scale.x
    return Math.abs(dx)<5.2 && dy>=-7.5 && dy<=3.3
  }

  const pages = chapters.map((chapter,index) => {
    const stage = chapter.querySelector<HTMLElement>('.stage')!
    const pins = Array.from(stage.querySelectorAll('button'))
    const tags = Array.from(chapter.querySelectorAll<HTMLElement>('.tag'))
    tags.forEach((tag,i) => {
      tag.hidden = true
      tag.querySelector('button')!.addEventListener('click',()=>select(-1,true),options)
      pins[i].addEventListener('click',()=>select(i,true),options)
    })

    function pick(e: PointerEvent | MouseEvent) {
      if (!active || current !== index+1) return -1
      const r = stage.getBoundingClientRect()
      pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
      ray.setFromCamera(pointer,camera)
      const hit = ray.intersectObjects(active.objects,false)[0]
      return hit ? active.objects.indexOf(hit.object as typeof active.objects[number]) : -1
    }
    function hover(i:number) {
      pins.forEach((pin,n)=>pin.toggleAttribute('data-hover',i===n))
      stage.toggleAttribute('data-hover',i>=0)
    }
    stage.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || e.target!==stage) return
      drag = {x:e.clientX,y:e.clientY,angle:yaw,moved:false,rotate:onModel(e.clientX,e.clientY)}
      stage.setPointerCapture(e.pointerId)
    },options)
    stage.addEventListener('pointermove',e=>{
      if(!e.isPrimary) return
      if(drag) {
        if(!drag.rotate) return
        const dx = e.clientX-drag.x
        if (!drag.moved && (Math.abs(dx)<6 || Math.abs(dx)<Math.abs(e.clientY-drag.y))) return
        drag.moved=true
        hover(-1)
        yaw = Math.max(-.55,Math.min(.55,drag.angle+dx*2.6/stage.clientWidth))
        redraw()
      } else if(e.pointerType==='mouse') hover(e.target===stage ? pick(e) : pins.indexOf(e.target as HTMLButtonElement))
    },options)
    stage.addEventListener('pointerup',e=>{
      if(!e.isPrimary || !drag) return
      if(!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9) select(pick(e))
      drag=undefined
    },options)
    stage.addEventListener('pointercancel',()=>{drag=undefined; hover(-1)},options)
    stage.addEventListener('pointerleave',()=>hover(-1),options)
    return {stage,pins,tags,hover}
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && selected>=0) select(-1,true)
  },options)
  function placeTag() {
    if(selected<0) return
    const {stage,pins,tags} = pages[current-1]
    const pin = pins[selected], tag = tags[selected]
    const w=stage.clientWidth, h=stage.clientHeight
    const x=pin.offsetLeft, y=pin.offsetTop
    const tw=tag.offsetWidth, th=tag.offsetHeight
    // Prefer the outside of the scene. Keep the other two pins accessible.
    const right=x>=w/2
    const left=right ? x+32 : x-tw-32
    const top=Math.max(14,Math.min(h-th-14,y-th/2))
    const side=left>=14 && left+tw<=w-14
    const above=y-th-32
    tag.dataset.side=side ? (right ? 'right':'left') : above<14 ? 'below':'above'
    tag.style.left=(side ? left : Math.min(w-tw-14,Math.max(14,x-tw/2)))+'px'
    tag.style.top=(side ? top : above<14 ? y+32 : above)+'px'
    tag.style.setProperty('--tip',(side ? y-top : x-tag.offsetLeft)+'px')
  }
  function select(i:number,focus=false) {
    if(!current) return
    const {tags,pins} = pages[current-1]
    const old = selected
    selected = i===old ? -1 : i
    tags.forEach((tag,j)=>{
      tag.hidden = j!==selected
      pins[j].setAttribute('aria-expanded',String(j===selected))
    })
    placeTag()
    if(focus) (selected<0 ? pins[old] : tags[selected])?.focus({preventScroll:true})
  }
  function close() {
    if(selected>=0) select(-1)
    pages[current-1]?.hover(-1)
    drag=undefined
  }

  function prepare(index:number) {
    if(index && !cache.has(index)) cache.set(index,model(chapters[index-1].id as Service))
  }
  function resize(unit:number,compact:boolean,leftSpace:number) {
    leftRoom=leftSpace/unit
    rig.scale.setScalar(unit)
    lamp.shadow.mapSize.setScalar(compact ? 512 : 1024)
    Object.assign(lamp.shadow.camera,{left:-7*unit,right:7*unit,top:8*unit,bottom:-6*unit,near:unit,far:30*unit})
    lamp.shadow.camera.updateProjectionMatrix()
    lamp.shadow.normalBias = .021*unit
  }
  function draw(index:number, progress:number, height:number) {
    if(index!==current) {
      close()
      active?.root.removeFromParent()
      prepare(index)
      active = cache.get(index)
      current = index
      if(active) rig.add(active.root)
      yaw=-.22
    }
    if(!active) return
    active.root.visible=progress>0
    if(!active.root.visible) return
    const base = clamp(progress/.35)
    const lift = base*base*(3-2*base)
    // At oblique angles the island projects farther forward. On a narrow
    // spread the cloud left of the sun also swings beyond the page edge.
    const turn = clamp((Math.abs(yaw)-.24)/.31)
    const cloud = 5.04*Math.cos(yaw)+2.34*Math.sin(yaw)
    const fit = Math.min(1-.095*turn*turn*(3-2*turn),(leftRoom-.27)/cloud)
    rig.position.z = (height-.452*rig.scale.x*(1-fit))*lift
    active.root.scale.setScalar(Math.max(.001,lift*fit))
    active.root.rotation.y = yaw
    // The backdrop has a gentler overshoot so the sun stays clear of the
    // header. Every piece settles with zero velocity at its original size.
    active.layers.forEach(({mesh,foot},i)=>{
      const t = clamp((progress-.18-i*.09)/.46)
      const bounce = i===0 ? .55 : 1
      const s = 1+(t-1)**2*((1+bounce)*(t-1)+bounce)
      mesh.visible = t>0
      mesh.scale.setScalar(s)
      mesh.position.copy(foot).multiplyScalar(1-s)
    })
    return active.root
  }
  function anchors(w:number,h:number) {
    if(!active) return
    rig.getWorldPosition(projected).project(camera)
    centerX=(1+projected.x)*w/2
    centerY=(1-projected.y)*h/2
    pages[current-1].pins.forEach((button,i) => {
      projected.copy(active!.pins[i]).applyMatrix4(active!.root.matrixWorld).project(camera)
      button.style.left = (1+projected.x)*w/2+'px'
      button.style.top = (1-projected.y)*h/2+'px'
    })
    placeTag()
  }
  function dispose() {
    events.abort()
    for(const {tags} of pages) tags.forEach(tag=>{tag.hidden=false})
    for(const {base,layers} of cache.values()) {
      base.geometry.dispose()
      layers.forEach(({mesh})=>mesh.geometry.dispose())
    }
    cache.values().next().value?.base.material.dispose()
    rig.removeFromParent()
    lamp.shadow.dispose()
  }
  return {draw,anchors,resize,prepare,close,onModel,dispose}
}
