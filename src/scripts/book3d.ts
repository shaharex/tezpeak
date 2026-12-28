import {
  BackSide, BoxGeometry, BufferAttribute, CanvasTexture, Color, DoubleSide, DynamicDrawUsage,
  Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Shape,
  ShapeGeometry, SRGBColorSpace, WebGLRenderer, type Texture,
} from 'three'
import { binding, contactShadow, endpaper, pageEdges, painting, printPage } from './print'

const PI = Math.PI
const cols = 56, rows = 12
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
      const bow = .085*PI*Math.cos(PI*u)
      const twist = (v-.5)*.42 + .24*Math.sin(u*PI)
      const turn = PI*p + bow*(1-2*p) + curl * (1.52*(u-.58) + twist)
      if (col) {
        x += Math.cos(turn) / cols
        z += Math.sin(turn) / cols
      }
      const fold = (1 - curl)*(.03*Math.exp(-u*11) + .009*u)
      pos.setXYZ(idx, x*direction, (.5-v)*(1-fold) + curl*u*u*.021, Math.max(0,z) + lift)
      const gutter = .48*Math.exp(-u*36) + .1*Math.exp(-u*8)
      const edge = .08 * Math.pow(u,12)
      const light = 1 - gutter - edge - curl*(.16 + .26*Math.cos(3*turn+.5))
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
  const scene = new Scene()
  const camera = new PerspectiveCamera(35, 1, 1, 15000)
  const book = new Group()
  scene.add(book)
  const textures = new Set<Texture>()
  const texture = (source: HTMLCanvasElement, flip = false) => {
    const tex = new CanvasTexture(source)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(),4)
    if (flip) { tex.repeat.x = -1; tex.offset.x = 1 }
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
  const rightStack = half(1), leftStack = half(-1)
  const shadow = new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial({
    map:texture(contactShadow()),transparent:true,depthWrite:false,
  }))
  shadow.position.z = -.121
  book.add(shadow)

  const ribbon = new Shape()
  ribbon.moveTo(0,0)
  ribbon.lineTo(.064,0)
  ribbon.lineTo(.08,-.12)
  ribbon.lineTo(.045,-.1)
  ribbon.lineTo(.015,-.12)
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
  const art = new Map<number, Texture>()
  const print = new Map<number, Texture>()
  let mobile = false
  let a = 0, b = 0
  let cw = 0, ch = 0, cx = 0, cy = 0
  let pw = 0, ph = 0, px = 0, py = 0
  function invalidate() {
    for (const tex of [...art.values(), ...print.values()]) {
      tex.dispose()
      textures.delete(tex)
    }
    art.clear()
    print.clear()
  }
  function resize() {
    const r = canvas.getBoundingClientRect()
    const c = cover.getBoundingClientRect()
    const s = sheets.getBoundingClientRect()
    mobile = matchMedia('(max-width:759px)').matches
    cw = c.width
    ch = c.height
    cx = c.left - r.left - r.width/2 + cw/2
    cy = r.height/2 - (c.top-r.top) - ch/2
    pw = s.width / (mobile ? 1 : 2)
    ph = s.height
    px = s.left - r.left - r.width/2 + (mobile ? 0 : pw)
    py = r.height/2 - (s.top-r.top) - ph/2
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.8 : 1.5, 2048/r.width))
    renderer.setSize(r.width, r.height, false)
    camera.aspect = r.width/r.height
    camera.position.z = Math.max(r.width,r.height)*1.9
    camera.fov = 360/PI * Math.atan(r.height/(2*camera.position.z))
    camera.updateProjectionMatrix()
    invalidate()
  }
  function illustration(i: number) {
    if (!art.has(i)) {
      const canvas = painting(chapters[i-1],pw,ph)
      art.set(i,texture(canvas,true))
    }
    return art.get(i)!
  }
  function printed(i: number) {
    if (!print.has(i)) print.set(i,texture(printPage(chapters[i-1],mobile)))
    return print.get(i)!
  }

  // Forward and reverse gestures share exactly the same physical sheet.
  function prepare(from: number, to: number) {
    a = Math.min(from,to)
    b = Math.max(from,to)
    invalidate()
    if (b > 0 && !mobile) {
      left.material.map = illustration(a || b)
      if (a === 0 && a !== b) {
        // BoxGeometry already mirrors its back UVs.
        const insideMap = illustration(b).clone()
        insideMap.repeat.x = 1
        insideMap.offset.x = 0
        textures.add(insideMap)
        print.set(-1,insideMap)
        inside.map = insideMap
      }
    } else inside.map = blank
    if (a === b && mobile && b) {
      const header = texture(printPage(chapters[b-1],true,true))
      print.set(b,header)
      right.material.map = header
    } else right.material.map = a === b ? blank : printed(b)
    if (a > 0 && a !== b) {
      leaf.material.map = printed(a)
      reverse.material.map = mobile ? blank : illustration(b)
    }
  }
  function render(p: number) {
    const opening = a === 0
    const turning = a !== b
    const open = opening ? (turning ? p : 0) : 1
    const align = smooth(Math.min(open*1.42,1))
    const w = lerp(cw,pw,align), h = lerp(ch,ph,align)
    book.scale.set(w,h,w)
    const tilt = 1-align
    book.rotation.set(-.32*tilt,-.51*tilt,-.135*tilt,'ZXY')
    book.position.set(lerp(cx-cw*.47,px,align),lerp(cy+ch*.016,py,align),0)
    const extension = mobile ? 0 : smooth(Math.max(0, (open-.45)/.55))
    shadow.position.x = (1-extension)*.5
    shadow.scale.set(1.31*(1+extension),1.34,1)
    bookmark.position.set(mobile ? .62 : .79,-.472,-.038)
    bookmark.scale.set(1,mobile ? .67 : .94,1)
    bookmark.rotation.z = .09 * Math.sin(PI*p)
    leftStack.visible = extension > .001
    leftStack.scale.x = Math.max(.001,extension)
    left.visible = !mobile && !opening
    rightStack.visible = true
    right.visible = open > .001
    hinge.visible = open < .55
    lid.visible = opening && open < 1
    lid.rotation.y = -open * PI
    front.color.setScalar(1-.23*Math.sin(open*PI))
    inside.color.setScalar(1-.32*Math.sin(open*PI))
    if (open === 1 && !mobile && opening) left.visible=true
    leaf.visible = reverse.visible = !opening && turning
    if (leaf.visible) bend(leaf.geometry,p,1,.003)
    const amount = Math.sin(p*PI)
    shade.visible = turning && amount > .01 && (!mobile || p < .5)
    if (shade.visible) {
      const width = Math.min(1,(.32+Math.abs(Math.cos(PI*p))*.85))
      shade.scale.set(width,1,1)
      shade.position.set((p<.5?1:-1)*width*.5,0,.006)
      shade.material.opacity = amount*.125
    }
    renderer.render(scene,camera)
  }
  function rest(index: number) {
    prepare(index,index)
    render(0)
  }
  function dispose() {
    scene.traverse(obj => {
      if (obj instanceof Mesh) {
        obj.geometry.dispose()
        for (const mat of [obj.material].flat()) mat.dispose()
      }
    })
    textures.forEach(t => t.dispose())
    renderer.dispose()
  }
  resize()
  return {resize, rest, prepare, render, dispose}
}
