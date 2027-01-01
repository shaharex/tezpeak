import {
  Box3, DirectionalLight, Euler, Group, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Raycaster, Vector2, Vector3, type Camera,
} from 'three'
import { batch, type Part } from './models/paper'
import { grove, hills, island } from './models/landscape'
import { campus } from './models/campus'
import { travel, waterside } from './models/travel'
import { media } from './models/media'
import { trade } from './models/trade'
import { chapterDetails } from './admissions'
import type { Service } from '../i18n'

const designs: Record<Service, () => Part[]> = { education: campus, travel, media, trade }
const clamp = (t: number) => Math.min(1, Math.max(0, t))

function model(id: Service) {
  const water = id === 'travel' || id === 'trade'
  const platform = island(water)
  if (water) platform.add(waterside(id === 'travel'))
  const base = batch(platform)
  const trees = batch(grove())
  const parts = designs[id]()
  const objects = parts.map(part => batch(part.shape))
  const centers = objects.map(mesh => {
    mesh.geometry.computeBoundingBox()
    return mesh.geometry.boundingBox!.getCenter(new Vector3())
  })
  const pins = parts.map(part => new Vector3(...part.pin))
  const root = new Group()
  root.add(base,trees,...objects)
  // Keep object order for picking. Only the order of arrival changes.
  const [a,b,c] = objects
  const sequence = id === 'media' || id === 'trade' ? [b,a,c] : [a,b,c]
  const layers = [trees,...sequence].map(mesh => {
    mesh.geometry.computeBoundingBox()
    const foot = mesh.geometry.boundingBox!.getCenter(new Vector3())
    foot.y = 0
    return {mesh,foot}
  })
  return {id,root,layers,objects,pins,base,centers}
}

// All pieces share the book camera, including picking, shadows and DOM anchors.
export function createPopups(book: Group, camera: Camera, chapters: HTMLElement[], redraw: () => void) {
  const rig = new Group()
  rig.rotation.x = Math.PI/2
  book.add(rig)
  // The shared skyline stays put while the island turns beneath it.
  const backdrop=batch(hills())
  backdrop.castShadow=false
  backdrop.rotation.y=-.22
  const shadow=new Mesh(new PlaneGeometry(12,9),new MeshBasicMaterial({
    color:0x403320,transparent:true,depthWrite:false,
  }))
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(.04,-.48,.1)
  shadow.material.onBeforeCompile = shader=>{
    shader.vertexShader='varying vec2 ground;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nground = position.xy;')
    shader.fragmentShader='varying vec2 ground;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
        vec2 edge = pow(abs(ground / vec2(4.38,3.05)), vec2(2.24));
        float d = edge.x+edge.y;
        diffuseColor.a *= .36*(1.0-smoothstep(.88,1.26,d)) + .2*(1.0-smoothstep(.78,1.88,d));`)
  }
  const floor=new Group()
  floor.add(shadow)
  rig.add(floor,backdrop)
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
  let viewport={x:0,y:0,width:0,height:0}
  let centerX = 0, centerY = 0
  let drag: {x:number; y:number; angle:number; moved:boolean; rotate:boolean} | undefined
  const reader = chapters[0].closest('.reader')!
  // Each part is built at its own angle on the island. Frame its front in the close-up.
  const focus = [0,0,0]
  const views: Record<Service, {pitch:number; yaw:number; fill:number}[]> = {
    education: [
      { pitch: .20, yaw: -.13, fill: 1 },
      { pitch: .19, yaw: -.81, fill: .68 },
      { pitch: .13, yaw: -.25, fill: .68 },
    ],
    travel: [
      { pitch: .17, yaw: -.15, fill: .96 },
      { pitch: .34, yaw: -.03, fill: .85 },
      { pitch: .21, yaw: -.11, fill: .82 },
    ],
    media: [
      { pitch: .28, yaw: -.44, fill: .76 },
      { pitch: .19, yaw: -.29, fill: .94 },
      { pitch: .24, yaw: -.26, fill: .80 },
    ],
    trade: [
      { pitch: .30, yaw: -.27, fill: .68 },
      { pitch: .28, yaw: -.29, fill: .92 },
      { pitch: .28, yaw: .06, fill: .85 },
    ],
  }
  const frames = focus.map(() => ({
    turn:0, scale:1, target:new Vector3(), ground:new Vector3(), radius:1,
  }))
  let transition: { start:number; from:number[] } | undefined
  let skyScale = 1, skyline = 0, room = 0
  let turn = 0
  const tilt = 24*Math.PI/180
  const unproject = (x:number,y:number,z:number) => new Vector3(x,y,z).applyAxisAngle(new Vector3(1,0,0),-tilt)

  function fitPart() {
    if(!active || selected<0) return
    const {stage,details} = pages[current-1]
    const unit = rig.scale.x
    const {width,height} = viewport
    const bounds = stage.getBoundingClientRect()
    const paper = details.paper.getBoundingClientRect()
    room = paper.left < bounds.right-1 ? paper.top-bounds.top : height
    const middle = (height-room)/(2*unit)
    skyScale = Math.min(1,room/(9.3*unit))
    skyline = middle+2.44*(1-skyScale)
    const frame = frames[selected]
    const view = views[active.id][selected]
    const mesh = active.objects[selected]
    const position = mesh.geometry.getAttribute('position')
    const rotation = new Quaternion().setFromEuler(new Euler(view.pitch,view.yaw,0))
    const box = new Box3()
    const point = new Vector3()
    // Measure the silhouette, not the corners of a box around a diagonal object.
    for(let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i).sub(active.centers[selected]).applyQuaternion(rotation)
      box.expandByPoint(point)
    }
    const size = box.getSize(new Vector3())
    frame.scale = view.fill*Math.min(width*.94/size.x,room*.91/size.y)/unit
    const center = middle+2.44-(1-view.fill)*room*.28/unit
    const offset = box.getCenter(point).multiplyScalar(frame.scale)
    frame.target.copy(unproject(-offset.x,center-offset.y,0))
    frame.ground.copy(unproject(0,center-size.y*frame.scale*.5+.42,0))
    frame.radius = size.x*frame.scale/10
  }

  function updateFocus() {
    if(!transition) return
    const t = reader.classList.contains('still') ? 1 : clamp((performance.now()-transition.start)/760)
    const eased = t*t*(3-2*t)
    focus.forEach((_,i) => {
      const start = transition!.from[i]
      focus[i] = start+((selected===i ? 1 : 0)-start)*eased
    })
    if(t<1) redraw()
    else transition = undefined
  }

  function isolatePart(sceneModel: ReturnType<typeof model>) {
    const amount = Math.min(1,focus[0]+focus[1]+focus[2])
    if(amount===0) return
    const {root,objects,centers,base,layers}=sceneModel
    root.rotation.y=yaw*(1-amount)
    const remainder = Math.max(0,1-amount*2.4)
    base.visible = layers[0].mesh.visible = remainder>0
    base.scale.setScalar(remainder)
    layers[0].mesh.scale.setScalar(remainder)
    floor.scale.set(remainder,remainder,remainder)
    floor.rotation.y*=1-amount
    shadow.material.opacity*=1-.5*amount
    // Keep distant scenery behind the subject even while it rotates.
    backdrop.position.copy(unproject(0,skyline*amount,-3*amount))
    backdrop.scale.setScalar(1-amount+skyScale*amount)
    objects.forEach((mesh,i) => {
      const weight = focus[i]
      const frame = frames[i]
      const view = views[sceneModel.id][i]
      const size = (weight>0 ? 1-amount : remainder) + weight*frame.scale
      mesh.visible = size>0
      if(!mesh.visible) return
      floor.position.addScaledVector(frame.ground,weight)
      floor.scale.x+=frame.radius*weight
      floor.scale.y+=weight
      floor.scale.z+=.18*weight
      mesh.rotation.set((view.pitch-tilt)*weight,(view.yaw+frame.turn+turn)*weight,0)
      mesh.scale.setScalar(size)
      const pivot = centers[i]
      const offset = projected.copy(pivot).applyQuaternion(mesh.quaternion).multiplyScalar(size)
      mesh.position.copy(pivot).lerp(frame.target,weight).sub(offset)
    })
  }

  // Allow horizontal swipes outside the model.
  function onModel(x:number,y:number) {
    if(!active) return false
    const rect=pages[current-1].stage.closest('.reader')!.getBoundingClientRect()
    if(selected>=0) return x>=rect.left+viewport.x && x<rect.left+viewport.x+viewport.width &&
      y>=rect.top+viewport.y && y<rect.top+viewport.y+room
    const dx=(x-rect.left-centerX)/rig.scale.x
    const dy=(y-rect.top-centerY)/rig.scale.x
    return Math.abs(dx)<5.2 && dy>=-7.5 && dy<=3.3
  }

  const pages = chapters.map((chapter,index) => {
    const stage = chapter.querySelector<HTMLElement>('.stage')!
    const pins = Array.from(stage.querySelectorAll('button'))
    const details = chapterDetails(chapter, () => select(-1,true), events.signal)
    pins.forEach((pin,i) => {
      pin.addEventListener('click',()=>select(i,true),options)
    })

    function pick(e: PointerEvent | MouseEvent) {
      if (!active || current !== index+1) return -1
      if(selected>=0) return selected
      const r = stage.closest('.reader')!.getBoundingClientRect()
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
      drag = {x:e.clientX,y:e.clientY,angle:selected>=0 ? turn : yaw,moved:false,rotate:onModel(e.clientX,e.clientY)}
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
        const angle = drag.angle+dx*2.6/stage.clientWidth
        if(selected>=0) turn = Math.max(-.42,Math.min(.42,angle))
        else yaw = Math.max(-.55,Math.min(.55,angle))
        redraw()
      } else if(e.pointerType==='mouse') hover(e.target===stage ? pick(e) : pins.indexOf(e.target as HTMLButtonElement))
    },options)
    stage.addEventListener('pointerup',e=>{
      if(!e.isPrimary || !drag) return
      if(!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9 && selected<0) select(pick(e))
      drag=undefined
    },options)
    stage.addEventListener('pointercancel',()=>{drag=undefined; hover(-1)},options)
    stage.addEventListener('pointerleave',()=>hover(-1),options)
    return {stage,pins,hover,details}
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !e.defaultPrevented && selected>=0 && !document.querySelector('dialog[open]')) select(-1,true)
  },options)
  function select(i:number,moveFocus=false) {
    if(!current) return
    const {pins,details} = pages[current-1]
    const old = selected
    selected = i===old ? -1 : i
    pins.forEach((pin,j)=>pin.setAttribute('aria-expanded',String(j===selected)))
    const title = details.display(selected)
    if(old>=0 || selected>=0) {
      if(old>=0) frames[old].turn += turn
      turn=0
      if(selected>=0) {
        frames[selected].turn = 0
        fitPart()
      }
      pages[current-1].hover(-1)
      transition = { start:performance.now(), from:focus.slice() }
      redraw()
    }
    if(moveFocus) (selected<0 ? pins[old] : title)?.focus({preventScroll:true})
  }
  function close() {
    if(selected>=0) select(-1)
    transition = undefined
    focus.fill(0)
    pages[current-1]?.hover(-1)
    drag=undefined
  }

  function prepare(index:number) {
    if(index && !cache.has(index)) cache.set(index,model(chapters[index-1].id as Service))
  }
  function resize(unit:number,compact:boolean,rect:typeof viewport) {
    const changed = viewport.width !== rect.width || viewport.height !== rect.height
    viewport=rect
    rig.scale.setScalar(unit)
    if(changed) fitPart()
    lamp.shadow.mapSize.setScalar(compact ? 512 : 1024)
    Object.assign(lamp.shadow.camera,{left:-7*unit,right:7*unit,top:8*unit,bottom:-6*unit,near:unit,far:30*unit})
    lamp.shadow.camera.updateProjectionMatrix()
    lamp.shadow.normalBias = .021*unit
  }
  function draw(index:number,progress:number,spin=0,sky=1,leaving=false) {
    if(index!==current) {
      close()
      active?.root.removeFromParent()
      prepare(index)
      active = cache.get(index)
      current = index
      if(active) rig.add(active.root)
      yaw=-.22
    }
    rig.visible=!!active
    if(!active) return
    updateFocus()
    backdrop.visible=sky>0
    backdrop.scale.setScalar(sky)
    backdrop.position.set(0,0,0)
    const amount = clamp(progress / (leaving ? 1 : .48))
    const lift=amount*amount*(3-2*amount)
    const {root,layers}=active
    root.visible=lift>0
    active.base.visible=true
    active.base.scale.setScalar(1)
    root.scale.setScalar(lift)
    root.position.set(0,-(spin ? 1.8 : .38)*(1-lift),0)
    floor.position.copy(root.position)
    root.rotation.y=yaw+spin*(1-lift)*Math.PI*1.12
    floor.rotation.y=root.rotation.y
    floor.scale.copy(root.scale)
    shadow.material.opacity=.65*lift
    layers.forEach(({mesh,foot},i)=>{
      const t=leaving ? clamp(progress*1.6) : clamp((progress-.29-i*.09)/.44)
      const s=leaving ? t : 1+(t-1)**2*(2*(t-1)+1)
      mesh.rotation.set(0,0,0)
      mesh.visible=t>0
      mesh.scale.setScalar(s)
      mesh.position.copy(foot).multiplyScalar(1-s)
    })
    isolatePart(active)
  }
  function anchors(w:number,h:number) {
    if(!active) return
    active.root.getWorldPosition(projected).project(camera)
    centerX=(1+projected.x)*w/2
    centerY=(1-projected.y)*h/2
    const {pins}=pages[current-1]
    if(selected>=0) return
    pins.forEach((button,i) => {
      projected.copy(active!.pins[i]).applyMatrix4(active!.root.matrixWorld).project(camera)
      const x=(1+projected.x)*w/2-viewport.x
      const y=(1-projected.y)*h/2-viewport.y
      button.style.left = Math.max(24,Math.min(viewport.width-24,x))+'px'
      button.style.top = Math.max(24,Math.min(viewport.height-24,y))+'px'
    })
  }
  function dispose() {
    events.abort()
    for(const {base,layers} of cache.values()) {
      base.geometry.dispose()
      layers.forEach(({mesh})=>mesh.geometry.dispose())
    }
    backdrop.geometry.dispose()
    backdrop.material.dispose()
    shadow.geometry.dispose()
    shadow.material.dispose()
    rig.removeFromParent()
    lamp.shadow.dispose()
  }
  return {draw,anchors,resize,prepare,close,onModel,dispose}
}
