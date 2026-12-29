import {
  Color, DirectionalLight, Group, HemisphereLight, Matrix4, Mesh, MeshLambertMaterial, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { binding, length, surface } from './binding'
import { ease, pi, stock } from './card'
import { press } from './press'
import { skyline, crane } from './skyline'
import { mill } from './mill'
import { port } from './port'

export function tradeScene(canvas:HTMLCanvasElement, markers: HTMLButtonElement[], copy: HTMLElement, link: HTMLElement) {
  const renderer = new WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  scene.background = new Color(0xede4d7)
  const stockMat = stock()
  const desk = new MeshLambertMaterial({color:0xe1dacd})
  desk.onBeforeCompile = program => {
    program.fragmentShader = program.fragmentShader.replace('#include <dithering_fragment>', `
      #include <dithering_fragment>
      vec2 d = (vViewPosition.xy + vec2(4.,-1.)) * vec2(0.068,0.087);
      float noise = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      gl_FragColor.rgb *= 1.035 - min(.173, dot(d,d)*.092);
      gl_FragColor.rgb += (noise-.5)*.015;
    `)
  }
  const table = new Mesh(new PlaneGeometry(110,110),desk)
  table.rotation.x = -pi/2
  table.receiveShadow = true
  scene.add(table)
  const book = new Group()
  const camera = new PerspectiveCamera(26,1,.1,120)
  const key = new DirectionalLight(0xfff5e8,1.99)
  key.position.set(-6,13,7)
  key.castShadow = true
  key.shadow.mapSize.set(2048,2048)
  Object.assign(key.shadow.camera,{left:-9,right:9,bottom:-8,top:9,near:1,far:34})
  key.shadow.radius = 6
  key.shadow.bias = -.00017
  key.shadow.normalBias = .011
  const fill = new DirectionalLight(0xfff4e7,.45)
  fill.position.set(3,3,-6)
  scene.add(book,key,fill,new HemisphereLight(0xfcfcff,0xe3dbd3,1.46))

  const volume = new Group()
  book.add(volume)
  const pages = binding(volume,stockMat)
  const paper = press(book,stockMat)
  skyline(paper)
  crane(paper)
  mill(paper)
  port(paper)
  const ray = new Raycaster()
  const point = new Vector3()
  const screen = new Matrix4()
  const projection = new Matrix4()
  let w=1,h=1,portrait=false
  let extension = 0

  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    portrait = w <= h*.95
    // A tall, narrower signature leaves space for a legible imprint on
    // portrait displays. Hold the back edge fixed beside the skyline.
    extension = portrait ? 2.49+3.48*ease(1.08,1.95,h/w) : 0
    volume.scale.z = 1 + extension/length
    volume.position.z = extension*.5
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,2350/Math.max(w,h)))
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    camera.updateProjectionMatrix()
    screen.set(w/2,0,0,w/2, 0,-h/2,0,h/2, 0,0,1,0, 0,0,0,1)
  }

  function frame(t:number,rotation:number) {
    const rise = ease(.073,.573,t)
    const margin = Math.max(0,Math.abs(rotation)-.12)
    const span = portrait ? Math.max(12.3,16.12*w/h) : Math.max(16, (11.06+.42*rise+margin*5)*w/h)
    const distance = span/(2*Math.tan(camera.fov*pi/360)*camera.aspect)
    const angle = (portrait ? 38 : 39-5*rise)*pi/180
    const y = .676+rise*.874-(portrait ? extension*.366 : 0)
    camera.position.set(0,y+distance*Math.sin(angle),distance*Math.cos(angle))
    camera.lookAt(0,y,0)
    camera.updateMatrixWorld()
  }

  // Project the four corners of the printed area. Fit a 2D transform to
  // their midpoints so the label stays sharp and the hit area follows it
  // even in browsers that flatten perspective when compositing live text.
  const corners = [new Vector3(),new Vector3(),new Vector3(),new Vector3()]
  const pageProjection = new Matrix4()
  function imprint(el: HTMLElement, page: Group, x:number, z:number, width:number, depth:number) {
    pageProjection.multiplyMatrices(projection,page.matrixWorld)
    const across = page===pages.left ? -width : width
    corners.forEach((v,i)=>{
      const u = x + (i%2-.5)*across
      v.set(u,surface(u),z+(i<2?-.5:.5)*depth).applyMatrix4(pageProjection)
    })
    const [a,b,c,d]=corners
    const tx=(3*a.x+b.x+c.x-d.x)/4, ty=(3*a.y+b.y+c.y-d.y)/4
    const dx=2*el.offsetWidth, dy=2*el.offsetHeight
    const matrix=[
      (b.x+d.x-a.x-c.x)/dx,(b.y+d.y-a.y-c.y)/dx,
      (c.x+d.x-a.x-b.x)/dy,(c.y+d.y-a.y-b.y)/dy,tx,ty,
    ]
    el.style.transform = 'matrix('+matrix.join(',')+')'
  }

  function render(t:number, rotation:number) {
    frame(t,rotation)
    book.rotation.y = portrait ? rotation*.286 : rotation
    pages.open(t)
    paper.motions.forEach(move=>move(t))
    renderer.render(scene,camera)
    projection.copy(screen).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
    if (!portrait) {
      imprint(copy,pages.left,3.26,2.758,4.93,1.962)
      imprint(link,pages.right,3.34,2.742,3.72,1.246)
    } else {
      const sheetZ = (z:number) => (z-volume.position.z)/volume.scale.z
      const depth = (1.84 + extension*.906)/volume.scale.z
      const z = sheetZ(2.82+extension*.46)
      imprint(copy,pages.left,2.72,z,4.26,depth)
      imprint(link,pages.right,2.52,z,3.83,depth*.39)
    }
    markers.forEach((marker,i)=>{
      paper.anchors[i].getWorldPosition(point).project(camera)
      marker.style.left = (point.x+1)*w/2+'px'
      marker.style.top = (1-point.y)*h/2+'px'
    })
  }

  function hit(x:number,y:number) {
    ray.setFromCamera(new Vector2(x/w*2-1,1-y/h*2),camera)
    const first = ray.intersectObjects(paper.targets,true)[0]
    if(!first) return -1
    return paper.targets.findIndex(target=>target.getObjectById(first.object.id))
  }
  function dispose() {
    scene.traverse(node=>{
      if(node instanceof Mesh) {
        node.geometry.dispose()
        if(node.material!==stockMat) node.material.dispose()
      }
    })
    stockMat.dispose()
    key.shadow.dispose()
    renderer.dispose()
  }
  return {render,resize,hit,dispose}
}
