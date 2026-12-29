import {
  DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, PCFShadowMap, PlaneGeometry,
  Raycaster, Scene, ShadowMaterial, Vector2, Vector3, type WebGLRenderer,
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
  const layers = [backdrop, trees, ...objects]
  // Each piece folds about its own foot on the page, not the centre of the island.
  for (const layer of layers) {
    layer.geometry.computeBoundingBox()
    const { min, max } = layer.geometry.boundingBox!
    layer.position.z = (min.z+max.z)/2
    layer.geometry.translate(0,0,-layer.position.z)
  }
  return { base, layers, objects, pins }
}

export function createPopups(renderer: WebGLRenderer, chapters: HTMLElement[], redraw: () => void) {
  const scene = new Scene()
  const camera = new OrthographicCamera(-5,5,5,-5,.1,80)
  const world = new Group()
  const lamp = new DirectionalLight(0xfff0da, 2.36)
  lamp.position.set(-5, 10, 6)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(1024,1024)
  Object.assign(lamp.shadow.camera, {left:-6, right:6, top:7, bottom:-5, near:1, far:28})
  lamp.shadow.normalBias = .021
  lamp.shadow.bias = -.0003
  lamp.shadow.radius = 5
  const rim = new DirectionalLight(0xffedd5, 1.6)
  rim.position.set(3, 4, -6)
  const ground = new Mesh(new PlaneGeometry(21,16), new ShadowMaterial({color:0x403320, opacity:.15}))
  ground.rotation.x = -Math.PI/2
  ground.position.y = -.5
  ground.receiveShadow = true
  scene.add(world, ground, lamp, rim, new HemisphereLight(0xfffcf6, 0xe3d7c8, 1.72))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const ray = new Raycaster()
  const pointer = new Vector2()
  const projected = new Vector3()
  let canvas: DOMRect
  const events = new AbortController()
  const options = { signal: events.signal }
  let current: HTMLElement | undefined
  let active: ReturnType<typeof model> | undefined
  let hovered = -1
  let yaw = -.22
  let drag: {x: number; y: number; angle: number; moved: boolean; tapped: boolean} | undefined
  let motion = true

  const pages = chapters.map(chapter => {
    const stage = chapter.querySelector<HTMLElement>('.stage')!
    const caption = chapter.querySelector<HTMLElement>('.model-caption')!
    const pins = Array.from(stage.querySelectorAll('button'))
    const steps = Array.from(chapter.querySelectorAll('details'))
    function sync() {
      const index = steps.findIndex(step => step.open)
      pins.forEach((pin,i) => pin.setAttribute('aria-pressed',String(index === i)))
      caption.textContent = pins[index]?.dataset.tip ?? caption.dataset.hint!
    }
    steps.forEach(step => step.addEventListener('toggle',sync,options))

    function pick(event: MouseEvent) {
      const pin = (event.target as Element).closest('button')
      if (pin) return pins.indexOf(pin)
      if (!active || current !== chapter) return -1
      const r = stage.getBoundingClientRect()
      pointer.set(2*(event.clientX-r.left)/r.width-1, 1-2*(event.clientY-r.top)/r.height)
      ray.setFromCamera(pointer,camera)
      const hit = ray.intersectObjects(active.objects,false)[0]
      return hit ? active.objects.indexOf(hit.object as typeof active.objects[number]) : -1
    }
    function hover(index: number) {
      if (hovered === index) return
      hovered = index
      pins.forEach((pin,i) => pin.toggleAttribute('data-hover', i === index))
      stage.toggleAttribute('data-hover',index >= 0)
      if (motion) redraw()
    }
    function select(event: MouseEvent) {
      const index = pick(event)
      if (index < 0) return
      steps[index].open = true
      sync()
    }
    stage.addEventListener('click',event => {
      if (event.detail && (drag?.moved || drag?.tapped)) return
      select(event)
    },options)
    stage.addEventListener('pointerdown',event => {
      if (!event.isPrimary || event.button !== 0) return
      drag = {x:event.clientX, y:event.clientY, angle:yaw, moved:false, tapped:false}
    },options)
    // Touch browsers can suppress the first click after a drag. Accept a
    // stationary release once, and leave native keyboard clicks intact.
    stage.addEventListener('pointerup',event => {
      if (!event.isPrimary || event.pointerType !== 'touch' || !drag || drag.moved) return
      if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y) > 9) return
      drag.tapped = true
      select(event)
    },options)
    stage.addEventListener('pointermove',event => {
      if (!event.isPrimary) return
      if (event.buttons && drag) {
        const delta = event.clientX - drag.x
        if (!drag.moved && (Math.abs(delta) < 6 || Math.abs(delta) < Math.abs(event.clientY-drag.y))) return
        drag.moved = true
        stage.setPointerCapture(event.pointerId)
        hover(-1)
        yaw = Math.max(-.71, Math.min(.71, drag.angle + delta*2.6/stage.clientWidth))
        redraw()
      } else if (event.pointerType === 'mouse') hover(pick(event))
    },options)
    stage.addEventListener('pointerleave',() => hover(-1),options)
    stage.addEventListener('pointercancel',() => { drag = undefined; hover(-1) },options)
    return { chapter, stage, pins, rect: stage.getBoundingClientRect() }
  })

  function resize() {
    canvas = renderer.domElement.getBoundingClientRect()
    for (const page of pages) page.rect = page.stage.getBoundingClientRect()
  }
  function release() {
    if (!active) return
    for (const mesh of [active.base, ...active.layers]) mesh.geometry.dispose()
    world.clear()
    active = undefined
  }
  function draw(index: number, progress: number, animate: boolean) {
    if (!index || progress <= 0) return
    const {chapter,rect,pins} = pages[index-1]
    if (!rect.width || !rect.height) return
    if (current !== chapter || !active) {
      release()
      current = chapter
      active = model(chapter.id as Service)
      world.add(active.base, ...active.layers)
      yaw = -.22
      hovered = -1
      drag = undefined
    }
    motion = animate
    const {width, height} = rect
    const scale = Math.min(width/10.6, height/9.05)
    camera.left = -width/(2*scale)
    camera.right = -camera.left
    camera.top = height/(2*scale)
    camera.bottom = -camera.top
    camera.position.set(0,10.1,18.5)
    camera.lookAt(0,2.58,0)
    camera.updateProjectionMatrix()
    world.rotation.y = yaw
    // Hinges are at tabletop height. The skyline rises first, then the
    // central piece and the two smaller objects in front.
    const spread = 1 - Math.pow(1-progress, 4)
    world.scale.set(.76+.24*spread,spread,spread)
    active.layers.forEach((layer,i) => {
      const delay = .055*i
      const t = clamp((progress-delay)/(1-delay))
      const fold = (1-t)*(1-t)
      layer.rotation.x = (layer.position.z < 0 ? 1 : -1)*1.34*fold
      layer.scale.set(1,1-.62*fold,1-.94*fold)
      layer.position.y = animate && i-2 === hovered && hovered >= 0 ? .12 : 0
    })
    renderer.setViewport(rect.left-canvas.left,canvas.bottom-rect.bottom,width,height)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene,camera)
    renderer.setViewport(0,0,canvas.width,canvas.height)
    renderer.autoClear = true

    if (progress === 1) pins.forEach((button,i) => {
      const p = projected.copy(active!.pins[i]).applyMatrix4(world.matrixWorld).project(camera)
      button.style.left = Math.max(22, Math.min(width-22,(p.x+1)*width/2))+'px'
      button.style.top = Math.max(22, Math.min(height-22,(1-p.y)*height/2))+'px'
    })
  }
  function dispose() {
    events.abort()
    if (active) active.base.material.dispose()
    release()
    lamp.shadow.dispose()
    ground.geometry.dispose()
    ground.material.dispose()
  }
  return { draw, resize, dispose }
}
