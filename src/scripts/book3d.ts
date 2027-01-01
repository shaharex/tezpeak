import {
  BackSide, BoxGeometry, BufferAttribute, CanvasTexture, DirectionalLight, DoubleSide, HemisphereLight,
  Group, Mesh, MeshBasicMaterial, NoBlending, PerspectiveCamera, PlaneGeometry, Scene, Shape,
  PCFShadowMap, ShapeGeometry, SRGBColorSpace, WebGLRenderer, type Texture,
} from 'three'
import { binding, contactShadow, endpaper, pageEdges } from './print'
import { coverRelief } from './models/cover'
import { createPopups } from './popups'

const PI = Math.PI
const cols = 72, rows = 18
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
function ease(start:number,end:number,value:number) {
  const t = Math.max(0,Math.min(1,(value-start)/(end-start)))
  return t*t*(3-2*t)
}

// Integrate the curved page from the spine to the fore-edge.
function paperGeometry(side:number) {
  const geo = new PlaneGeometry(1,1,cols,rows)
  const pos = geo.getAttribute('position')
  const tint = new BufferAttribute(new Float32Array(pos.count*3),3)
  let x=0, z=0
  for(let col=0;col<=cols;col++) {
    const u=col/cols
    const bow=.6*Math.exp(-u*8)-.114*u
    if(col) {
      x+=Math.cos(bow)/cols
      z+=Math.sin(bow)/cols
    }
    const fold=.03*Math.exp(-u*11)+.009*u
    const light=1-.48*Math.exp(-u*36)-.1*Math.exp(-u*8)-.08*u**12
    for(let row=0;row<=rows;row++) {
      const idx=row*(cols+1)+col
      pos.setXYZ(idx,x*side,(.5-row/rows)*(1-fold),Math.max(0,z))
      tint.setXYZ(idx,light,light,light)
    }
  }
  geo.setAttribute('color',tint)
  return geo
}

export function createBook(canvas: HTMLCanvasElement, cover: HTMLElement, chapters: HTMLElement[]) {
  const renderer = new WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference:'low-power'})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  const camera = new PerspectiveCamera(35, 1, 10, 15000)
  const spread = new Group()
  const book = new Group()
  spread.add(book)
  scene.add(spread)
  const textures = new Set<Texture>()
  const texture = (source: HTMLCanvasElement) => {
    const tex = new CanvasTexture(source)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(),4)
    textures.add(tex)
    return tex
  }
  const blank = texture(endpaper())
  const coverMap = texture(binding())
  const edges = texture(pageEdges())
  const red = new MeshBasicMaterial({color:0xa11019})
  const board = new MeshBasicMaterial({color:0xc61924})
  function block(parent: Group, x: number, y: number, z: number, w: number, h: number, d: number, mat: MeshBasicMaterial | MeshBasicMaterial[]) {
    const mesh = new Mesh(new BoxGeometry(w,h,d),mat)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
  function half(side: number) {
    const stack = new Group()
    book.add(stack)
    block(stack, .5*side,0,-.103,1.061,1.058,.02,[red,red,board,red,board,red])
    const edge = new MeshBasicMaterial({map: edges})
    // Orient the page lines parallel to the long edge of the book.
    const long = edges.clone()
    long.center.set(.5,.5)
    long.rotation = PI/2
    textures.add(long)
    const fore = new MeshBasicMaterial({ map:long })
    const layers = new MeshBasicMaterial({color:0xc2b7a3})
    block(stack,.498*side,0,-.048,1.028,1.025,.09,[fore,fore,edge,edge,layers,layers])
    for (let i = 0; i < 4; i++) {
      const mat = new MeshBasicMaterial({color:i%2 ? 0xf6f2e7 : 0xbdae9c})
      block(stack, .498*side,0,-.007+i*.002,1.022-i*.008,1.022-i*.006,.0018,mat)
    }
    return stack
  }
  half(1)
  const leftStack = half(-1)
  const shadow = new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({
    map:texture(contactShadow()),transparent:true,depthWrite:false,
  }))
  shadow.position.z = -.121
  book.add(shadow)

  const ribbon = new Shape()
  ribbon.moveTo(0,0)
  ribbon.lineTo(.064,0)
  ribbon.lineTo(.086,-.18)
  ribbon.lineTo(.051,-.157)
  ribbon.lineTo(.022,-.18)
  ribbon.closePath()
  const bookmark = new Mesh(new ShapeGeometry(ribbon),new MeshBasicMaterial({ color:0xbd1420,side:DoubleSide }))
  book.add(bookmark)

  const page = (geo: PlaneGeometry, back = false) => {
    const mesh = new Mesh(geo,new MeshBasicMaterial({map:blank,vertexColors:true,...(back ? {side:BackSide} : {})}))
    mesh.frustumCulled = false
    book.add(mesh)
    return mesh
  }
  const left = page(paperGeometry(-1), true)
  const right = page(paperGeometry(1))
  // A few loose leaves between the curved reading surface and the page block.
  // Their nested front edges taper toward the binding.
  for(const sheet of [left,right]) {
    for(let i=1;i<=4;i++) {
      const geo=sheet.geometry.clone()
      const leaf=new Mesh(geo,new MeshBasicMaterial({color:i%2 ? 0xbdae9c : 0xf6f2e7,side:DoubleSide}))
      leaf.position.z=-.0006*i
      leaf.scale.set(1+.0025*i,1+.003*i,1-i*.19)
      sheet.add(leaf)
    }
  }
  // Turn thin sheets in sequence behind the hard cover. Integrating the
  // tangent across each strip preserves its length while it curls.
  const leaves = [0,1,2].map(i => {
    const geo = new PlaneGeometry(1,1,40,1)
    const tint = new BufferAttribute(new Float32Array(82*3),3)
    geo.setAttribute('color',tint)
    const mesh = new Mesh(geo,new MeshBasicMaterial({
      side:DoubleSide, map:blank, vertexColors:true,
    }))
    mesh.frustumCulled = false
    book.add(mesh)
    return {mesh, tint, delay:i*.045}
  })
  function fanPages(t:number) {
    for(const {mesh,tint,delay} of leaves) {
      const phase=ease(.21+delay,.56+delay,t)
      mesh.visible=phase>0 && phase<1
      if(!mesh.visible) continue
      const curl=Math.sin(phase*PI)
      const pos=mesh.geometry.getAttribute('position')
      let x=0, z=.005
      for(let i=0;i<=40;i++) {
        const angle=phase*PI+curl*(.56-.94*i/40)
        if(i) {
          x+=Math.cos(angle)/40
          z+=Math.sin(angle)/40
        }
        const u=i/40
        const shade=1-.36*Math.exp(-u*9)-.27*curl*Math.sin(angle)**2-.09*u**9
        tint.setXYZ(i,shade,shade,shade)
        tint.setXYZ(i+41,shade,shade,shade)
        pos.setXYZ(i,x,.5,z)
        pos.setXYZ(i+41,x,-.5,z)
      }
      pos.needsUpdate=true
      tint.needsUpdate=true
      mesh.material.color.setScalar(1-delay)
    }
  }

  const lid = new Group()
  book.add(lid)
  const front = new MeshBasicMaterial({map:coverMap})
  const inside = new MeshBasicMaterial({map:blank})
  block(lid,.5,0,.022,1.041,1.04,.034,[red,red,board,red,front,inside])
  const hinge = block(book,0,0,-.038,.05,1.04,.138,red)

  const surfaces = new Set<MeshBasicMaterial>()
  book.traverse(obj=>{
    if(obj instanceof Mesh) for(const material of [obj.material].flat()) surfaces.add(material)
  })
  // Each page writes one premultiplied pixel. Overlapping leaves must not
  // accumulate opacity while the complete book fades behind the model.
  for(const mat of surfaces) {
    if(mat===shadow.material) continue
    mat.transparent=true
    mat.premultipliedAlpha=true
    mat.blending=NoBlending
  }
  const relief = coverRelief()
  lid.add(relief)
  const studio = new Group()
  const key = new DirectionalLight(0xffefd7,2.25)
  key.castShadow = true
  key.shadow.mapSize.set(1024,1024)
  key.shadow.bias = -.0006
  key.shadow.normalBias = .24
  studio.add(key,key.target,new HemisphereLight(0xfff8ed,0xffe0c9,1.56))
  scene.add(studio)
  const mount = new Group()
  mount.rotation.x = -66*PI/180
  scene.add(mount)
  const reader=canvas.parentElement!
  const captions=chapters.map(c=>c.querySelector<HTMLElement>('.paper')!)
  const stage=chapters[0].querySelector<HTMLElement>('.stage')!
  let refresh=0, from=0, to=0, width=0, height=0, unit=0, openWidth=0
  let cw=0, ch=0, cx=0, cy=0, tiltX=0, tiltY=0
  let targetX=0, targetY=0, lift=0, targetLift=0
  const popups=createPopups(mount,camera,chapters,redraw)
  function redraw() {
    if(from!==to || refresh) return
    refresh=requestAnimationFrame(()=>{
      refresh=0
      if(from!==to) return
      if(!from) {
        tiltX=lerp(tiltX,targetX,.16)
        tiltY=lerp(tiltY,targetY,.16)
        lift=lerp(lift,targetLift,.16)
        if(Math.abs(targetX-tiltX)+Math.abs(targetY-tiltY)+Math.abs(lift-targetLift)>.001) redraw()
      }
      render(0)
    })
  }
  function tilt(event:PointerEvent) {
    if(from || to || event.pointerType!=='mouse' || width<760 || reader.classList.contains('still')) return
    const r=cover.getBoundingClientRect()
    const x=(event.clientX-r.left)/r.width-.5
    const y=(event.clientY-r.top)/r.height-.5
    const weight=1-ease(.5,1.05,Math.max(Math.abs(x),Math.abs(y)))
    if(!weight && !targetLift) return
    targetX=-x*.48*weight
    targetY=y*.26*weight
    targetLift=weight*.067
    redraw()
  }
  function reset() {
    targetX=targetY=targetLift=0
    if(!from) redraw()
  }
  reader.addEventListener('pointermove',tilt)
  reader.addEventListener('pointerleave',reset)

  function resize() {
    const r=canvas.getBoundingClientRect()
    const c=cover.getBoundingClientRect()
    // Reserve the tallest caption on phones to keep every base at the same height.
    const caption=Math.max(...captions.map(el=>el.closest('.reading-admissions') ? 0 : el.offsetHeight))
    stage.closest<HTMLElement>('.sheets')!.style.setProperty('--caption',caption+'px')
    const s=stage.getBoundingClientRect()
    width=r.width
    height=r.height
    cw=c.width
    ch=c.height
    cx=c.left-r.left-width/2+cw/2
    cy=height/2-(c.top-r.top)-ch/2
    key.position.set(cx-cw*1.4,cy+cw*2,cw*2.6)
    key.target.position.set(cx,cy,0)
    Object.assign(key.shadow.camera,{left:-cw,right:cw,bottom:-cw,top:cw,near:cw,far:cw*6})
    key.shadow.camera.updateProjectionMatrix()
    const compact=width<760 || height<400
    const ratio=Math.min(devicePixelRatio,compact ? 1.65 : 1.5,2048/Math.max(width,height))
    if(renderer.getPixelRatio()!==ratio) renderer.setPixelRatio(ratio)
    if(canvas.width!==Math.floor(width*ratio) || canvas.height!==Math.floor(height*ratio)) {
      renderer.setSize(width,height,false)
    }
    camera.aspect=width/height
    camera.position.z=Math.max(width,height)*3.4
    camera.fov=360/PI*Math.atan(height/(2*camera.position.z))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const x=s.left-r.left, y=s.top-r.top
    unit=Math.max(1,Math.min(s.width/10,s.height/9.3))
    openWidth=Math.min(s.width*.408,unit*5.5)
    mount.position.set(x+s.width/2-width/2,height/2-y-s.height/2-unit*2.44,0)
    popups.resize(unit,compact,{x,y,width:s.width,height:s.height})
  }

  function prepare(oldIndex:number,newIndex:number) {
    from=oldIndex
    to=newIndex
    if(from!==to) popups.close()
    if(from || reader.classList.contains('still')) tiltX=tiltY=lift=targetX=targetY=targetLift=0
    popups.prepare(to)
  }
  // One timeline, sampled in reverse when returning to the cover.
  function openCover(t:number) {
    const align=ease(0,.54,t)
    const open=ease(.12,.56,t)
    const extension=ease(.5,1,open)
    const w=lerp(cw,openWidth,align)
    const h=lerp(ch,openWidth*1.28,align)
    book.scale.set(w,h,w*lerp(1.28,.75,align))
    spread.rotation.set(lerp(-.34+tiltY,-1.08,align),(-.41+tiltX)*(1-align),-.14*(1-align),'ZXY')
    spread.position.set(lerp(cx-cw*.47,mount.position.x,align),lerp(cy+ch*.016,mount.position.y,align),-w*.245*align)
    shadow.position.x=(1-extension)*.5
    shadow.scale.set(1.38*(1+extension),1.39,1)
    bookmark.position.set(.77,-.483,-.038)
    bookmark.rotation.x=.33*align
    leftStack.visible=left.visible=extension>.001
    leftStack.scale.x=left.scale.x=Math.max(.001,extension)
    right.visible=open>.001 || lift>.001
    right.scale.z=ease(0,.16,open)
    hinge.visible=open<.55
    lid.visible=open<1
    studio.visible=relief.visible=open<.55
    lid.rotation.y=-open*PI-lift*(1-align)
    fanPages(t)
    front.color.setScalar(1-.23*Math.sin(open*PI))
    inside.color.setScalar(1-.32*Math.sin(open*PI))
    const opacity=1-ease(.6,.86,t)
    spread.visible=opacity>0
    for(const mat of surfaces) mat.opacity=opacity
    popups.draw(studio.visible ? 0 : from||to,(t-.43)/.57,0,ease(.51,.76,t))
  }

  function render(t:number) {
    if(!from || !to) openCover(from ? 1-t : t)
    else {
      spread.visible=studio.visible=false
      if(from===to) popups.draw(to,1)
      else {
        const leaving=t<.4
        const spin=Math.sign(to-from)*(leaving ? 1 : -1)
        popups.draw(leaving ? from : to,leaving ? 1-t/.4 : (t-.4)/.6,spin,1,leaving)
      }
    }
    renderer.render(scene,camera)
    if(from===to && to) popups.anchors(width,height)
  }
  function rest(index:number) {
    prepare(index,index)
    render(0)
  }
  function dispose() {
    cancelAnimationFrame(refresh)
    reader.removeEventListener('pointermove',tilt)
    reader.removeEventListener('pointerleave',reset)
    popups.dispose()
    scene.traverse(obj=>{
      if(obj instanceof Mesh) obj.geometry.dispose()
    })
    key.shadow.dispose()
    relief.material.dispose()
    surfaces.forEach(m=>m.dispose())
    textures.forEach(t=>t.dispose())
    renderer.dispose()
  }
  return {resize,rest,prepare,render,close:popups.close,onModel:popups.onModel,dispose}
}
