import {
  BackSide, BoxGeometry, BufferAttribute, CanvasTexture, Color, DoubleSide, DynamicDrawUsage,
  Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Shape,
  PCFShadowMap, ShadowMaterial, ShapeGeometry, SRGBColorSpace, Vector3, Vector4, WebGLRenderer, type Texture,
} from 'three'
import { binding, contactShadow, endpaper, pageEdges, printPage } from './print'
import { createPopups } from './popups'

const PI = Math.PI
const cols = 72, rows = 18
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => t * t * (3 - 2 * t)

// Integrate unit-length tangents starting at the spine. This keeps the width of
// each strip constant, even when the free corner overtakes the rest of the leaf.
function bend(geo: PlaneGeometry, p: number, direction: number, lift: number) {
  const pos = geo.getAttribute('position')
  const rgb = geo.getAttribute('color')
  const curl = Math.sin(p * PI)
  for (let row = 0; row <= rows; row++) {
    const v = row/rows
    let x = 0, z = 0
    for (let col = 0; col <= cols; col++) {
      const u = col / cols
      const idx = row * (cols+1) + col
      const bow = .6*Math.exp(-u*8)-.114*u
      const twist = (v-.5)*.42 + .24*Math.sin(u*PI)
      const turn = PI*p + bow*(1-2*p) + curl * (1.52*(.55-u) + twist)
      if (col) {
        x += Math.cos(turn) / cols
        z += Math.sin(turn) / cols
      }
      const fold = (1 - curl)*(.03*Math.exp(-u*11) + .009*u)
      pos.setXYZ(idx, x*direction, (.5-v)*(1-fold) + curl*u*u*.021, Math.max(0,z) + lift)
      const gutter = .48*Math.exp(-u*36) + .1*Math.exp(-u*8)
      const edge = .08 * Math.pow(u,12)
      const light = 1 - gutter - edge - curl*(.22 + .19*Math.cos(3*turn+.5))
      rgb.setXYZ(idx,light,light,light)
    }
  }
  pos.needsUpdate = rgb.needsUpdate = true
}

function paperGeometry() {
  const geo = new PlaneGeometry(1,1,cols,rows)
  const position = geo.getAttribute('position') as BufferAttribute
  position.setUsage(DynamicDrawUsage)
  geo.setAttribute('color',new BufferAttribute(new Float32Array((cols+1)*(rows+1)*3),3).setUsage(DynamicDrawUsage))
  return geo
}

export function createBook(canvas: HTMLCanvasElement, cover: HTMLElement, sheets: HTMLElement, chapters: HTMLElement[]) {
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
  const coverMap = texture(binding(cover.querySelector('img')!))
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
  const left = page(paperGeometry(), true)
  const right = page(paperGeometry())
  const leaf = page(paperGeometry())
  const reverse = page(leaf.geometry, true)
  bend(left.geometry,0,-1,0)
  bend(right.geometry,0,1,0)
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
  const contact = new ShadowMaterial({color:0x403320,opacity:.15,side:DoubleSide,depthWrite:false})
  // Shade the actual curved sheets underneath the plinth. Both halves sample
  // the same footprint in the model's local coordinates, including during lift.
  const footprint = new Vector4()
  for(const sheet of [left,right]) {
    sheet.material.onBeforeCompile = shader=>{
      shader.uniforms.footprint = {value:footprint}
      shader.vertexShader = 'varying vec2 paperPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\npaperPoint = position.xy;')
      shader.fragmentShader = 'varying vec2 paperPoint; uniform vec4 footprint;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>', `#include <color_fragment>
        if (footprint.x > 0.0) {
          vec2 p = paperPoint * footprint.xy + vec2(0.0, footprint.z);
          float s = sin(footprint.w), c = cos(footprint.w);
          vec2 q = mat2(c,s,s,-c) * p - vec2(0.04,0.18);
          vec2 edge = pow(abs(q / vec2(4.38,3.0)),vec2(2.24));
          float d = edge.x + edge.y;
          float shade = .38*(1.0-smoothstep(.88,1.23,d)) + .22*(1.0-smoothstep(.82,1.65,d));
          diffuseColor.rgb *= 1.0 - shade;
        }`)
    }
    const receiver = new Mesh(sheet.geometry,contact)
    receiver.position.z=.0006
    receiver.receiveShadow=true
    sheet.add(receiver)
  }
  const lid = new Group()
  book.add(lid)
  const front = new MeshBasicMaterial({map:coverMap})
  const inside = new MeshBasicMaterial({map:blank})
  block(lid,.5,0,.022,1.041,1.04,.034,[red,red,board,red,front,inside])
  const hinge = block(book,0,0,-.038,.05,1.04,.138,red)

  // The shadow of the moving leaf narrows as it reaches the upright position.
  const shade = new Mesh(new PlaneGeometry(1,1), new MeshBasicMaterial({
    transparent:true,depthWrite:false,color:new Color(0x271809),
  }))
  book.add(shade)
  let refresh = 0
  const popups = createPopups(spread,camera,chapters,()=>{
    if(a!==b || refresh) return
    refresh = requestAnimationFrame(()=>{
      refresh = 0
      if(a===b) render(0)
    })
  })
  const print = new Map<number,Texture>()
  const labels = chapters.map(el=>[
    el.querySelector<HTMLElement>('.imprint')!,
    el.querySelector<HTMLElement>('.button')!,
  ])
  let tilt = 55*PI/180, stretch = 1.56, thickness=1
  let a=0, b=0, width=0, height=0, usable=0
  let cw=0, ch=0, cx=0, cy=0
  let pw=0, ph=0, px=0, py=0, offset=0, roll=0, unit=0, printY=0
  let wide=false
  function invalidate() {
    for (const tex of print.values()) {
      tex.dispose()
      textures.delete(tex)
    }
    print.clear()
  }

  function resize() {
    const r = canvas.getBoundingClientRect()
    const c = cover.getBoundingClientRect()
    const s = sheets.getBoundingClientRect()
    if(width===r.width && height===r.height && usable===s.height && cw===c.width && ch===c.height) return
    width=r.width
    height=r.height
    usable=s.height
    cw=c.width
    ch=c.height
    cx=c.left-r.left-width/2+cw/2
    cy=height/2-(c.top-r.top)-ch/2
    const compact = width<760 || usable<400
    renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.65 : 1.5, 2048/Math.max(width,height)))
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    // Size the paper first. Keep the front margin deep enough for the longest
    // translated paragraph, then fit the skyline and base in the remaining space.
    const portrait = width < usable*1.1
    // Short landscape displays need the outer margins for text. Reserving
    // a whole band below the model here would shrink it behind the markers.
    wide = width>=500 && usable<405 && width>=usable*1.75
    const desktop=!portrait && !wide
    tilt=(desktop ? 62 : 55)*PI/180
    stretch=desktop ? 1.84 : 1.56
    thickness=desktop ? .59 : 1
    roll = portrait ? .03 : wide ? .031 : .04
    pw = wide ? Math.min(width*.40,usable*1.23) : Math.min(width*(portrait ? .438 : .401),usable*.68)
    const font = wide ? Math.max(10.8,pw*.041) :
      Math.min(20,Math.max(12.25,portrait ? Math.min(pw*.08,16) : pw*.032))
    sheets.style.setProperty('--measure',pw*(wide ? .59 : .855)+'px')
    sheets.style.setProperty('--title-size',Math.min(pw*.16,font*(wide ? 1.66 : 2.15))+'px')
    sheets.style.setProperty('--body-size',font+'px')
    sheets.style.setProperty('--action-size',Math.min(23,pw*.094,font*1.19)+'px')
    const text = Math.max(...labels.flat().map(el=>el.offsetHeight))
    const margin = Math.min(desktop ? 12 : 36,usable*.058)
    const fore = wide ? margin*.7 : text*stretch+Math.max(52,usable*.055)
    const distance=Math.max(width,height)*(desktop ? 3.25 : 2.35)
    // Fit the most distant bird at the drag limit and the closest board
    // corner, including perspective. Keep the camera fixed across chapters.
    const inset = wide ? 3.22 : 3.29
    function bounds(size:number) {
      const near=inset*size+fore
      const z=Math.max(distance,near*(portrait ? 16 : 7))
      const high=Math.max((desktop ? 7.34 : 7.48)*size+.047*pw*thickness,wide ? usable*.49 : 0)
      const low=(Math.cos(tilt)*(near+.029*(near+4.4*size))+(roll+.105*thickness)*pw)/(1-Math.sin(tilt)*near/z)
      return {high,low,z}
    }
    // The original island used about 7% of the reading height per unit.
    // Aim 30% larger, bounded by page width and the space above the copy.
    const target=1.3*Math.min(usable*.07,width*.395/4.85)
    let min=0, max=Math.min(target,pw/(wide ? 14 : 4.44))
    for(let n=0;n<12;n++) {
      const size=(min+max)/2
      const {high,low}=bounds(size)
      if(high+low+margin>usable) max=size
      else min=size
    }
    unit=Math.max(1,min)
    const front = inset*unit+fore
    const back = wide ? usable*1.07-front : 4.4*unit
    ph=back+front
    offset=(back-front)/2
    printY=wide ? ph*.51/stretch : (ph-fore/2-(desktop ? 7 : 0))/stretch
    const {high,low,z}=bounds(unit)
    camera.position.z=z
    camera.fov=360/PI*Math.atan(height/(2*z))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    px=-front*roll*.52
    py=height/2-(usable+high-low)/2+(wide ? 0 : Math.min(10,usable*.011))
    popups.resize(unit,compact,width/2+px)
    invalidate()
  }

  function ink(index:number,side:number) {
    const el=labels[index-1][side]
    const center=wide ? pw*(side ? .645 : .355) : pw/2
    const x=center-el.offsetWidth/2
    const y=printY-el.offsetHeight/2
    return {el,x,y}
  }
  function printed(index:number,side:number) {
    const key=index*2+side
    if(!print.has(key)) {
      const {el,x,y}=ink(index,side)
      const transform=el.style.transform
      el.style.transform='none'
      const map=texture(printPage(el,side===0,x,y,pw,ph/stretch))
      el.style.transform=transform
      print.set(key,map)
    }
    return print.get(key)!
  }

  // Project the four corners of the same ink rectangle as the turning texture.
  // An affine fit keeps live text crisp and links tappable in mobile WebKit.
  const corners=[new Vector3(),new Vector3(),new Vector3(),new Vector3()]
  function imprint(index:number,side:number) {
    const {el,x,y}=ink(index,side)
    const w=el.offsetWidth, h=el.offsetHeight
    const pos=(side ? right : left).geometry.getAttribute('position')
    corners.forEach((v,i)=>{
      const u=(x+(i%2)*w)/pw
      const n=Math.round((side ? u : 1-u)*cols)
      v.set(side ? u : u-1,.5-(y+(i<2 ? 0 : h))*stretch/ph,pos.getZ(n))
        .applyMatrix4(book.matrixWorld).project(camera)
      v.set((1+v.x)*width/2,(1-v.y)*height/2,0)
    })
    const [p,q,r,s]=corners
    el.style.transform='matrix('+[
      (q.x+s.x-p.x-r.x)/(2*w),(q.y+s.y-p.y-r.y)/(2*w),
      (r.x+s.x-p.x-q.x)/(2*h),(r.y+s.y-p.y-q.y)/(2*h),
      (3*p.x+q.x+r.x-s.x)/4,(3*p.y+q.y+r.y-s.y)/4,
    ].join(',')+')'
  }

  // Forward and backward use opposite ends of the same two-sided leaf.
  function prepare(from:number,to:number) {
    a=Math.min(from,to)
    b=Math.max(from,to)
    if(a!==b) popups.close()
    popups.prepare(to)
    left.material.map = a && a!==b ? printed(a,0) : blank
    right.material.map = a!==b ? printed(b,1) : blank
    if(!a && b) left.material.map=inside.map=printed(b,0)
    if(a && a!==b) {
      leaf.material.map=printed(a,1)
      reverse.material.map=printed(b,0)
    }
  }
  function render(p:number,reveal=1,modelPage=a) {
    const opening = a===0
    const turning = a!==b
    const open = opening ? (turning ? p : 0) : 1
    const align = smooth(Math.min(open*1.32,1))
    const w=lerp(cw,pw,align), h=lerp(ch,ph,align)
    book.scale.set(w,h,w*lerp(1,thickness,align))
    book.position.y=offset*align
    spread.rotation.set(lerp(-.32,-tilt,align),-.51*(1-align),lerp(-.135,roll,align),'ZXY')
    spread.position.set(lerp(cx-cw*.47,px,align),lerp(cy+ch*.016,py,align),0)
    const extension=smooth(Math.max(0,(open-.45)/.55))
    shadow.position.x=(1-extension)*.5
    shadow.scale.set(1.31*(1+extension),1.34,1)
    bookmark.position.set(.77,-.483,-.038)
    bookmark.scale.set(1,wide ? .59 : Math.min(1,.83*w/h+.26),1)
    bookmark.rotation.x=.33*align
    bookmark.rotation.z=.09*Math.sin(PI*p)
    leftStack.visible=extension>.001
    leftStack.scale.x=Math.max(.001,extension)
    left.visible=!opening || open===1
    right.visible=open>.001
    hinge.visible=open<.55
    lid.visible=opening && open<1
    lid.rotation.y=-open*PI
    front.color.setScalar(1-.23*Math.sin(open*PI))
    inside.color.setScalar(1-.32*Math.sin(open*PI))
    leaf.visible=reverse.visible=!opening && turning
    if(leaf.visible) bend(leaf.geometry,p,1,.003)
    leaf.castShadow=leaf.visible
    const amount=Math.sin(p*PI)
    shade.visible=turning && amount>.01
    if(shade.visible) {
      const width=Math.min(1,.32+Math.abs(Math.cos(PI*p))*.85)
      shade.scale.set(width,1,1)
      shade.position.set((p<.5?1:-1)*width*.5,0,.06)
      shade.material.opacity=amount*.125
    }
    const root=popups.draw(modelPage,reveal,pw*thickness*.052+unit*.452)
    if(root) {
      const radius=unit*root.scale.x
      footprint.set(pw/radius,ph/radius,offset/radius,root.rotation.y)
    } else footprint.setScalar(0)
    renderer.render(scene,camera)
    if(!turning && a) {
      imprint(a,0)
      imprint(a,1)
      popups.anchors(width,height)
    }
  }
  function rest(index:number) {
    prepare(index,index)
    render(0)
  }
  function dispose() {
    cancelAnimationFrame(refresh)
    labels.flat().forEach(el=>{el.style.transform=''})
    popups.dispose()
    scene.traverse(obj=>{
      if (obj instanceof Mesh) {
        obj.geometry.dispose()
        for(const mat of [obj.material].flat()) mat.dispose()
      }
    })
    textures.forEach(t=>t.dispose())
    renderer.dispose()
  }
  resize()
  return {resize,rest,prepare,render,close:popups.close,onModel:popups.onModel,dispose}
}
