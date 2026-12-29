import { Group, Shape, type MeshLambertMaterial } from 'three'
import { brass, card, chalk, ease, grid, group, ivory, linen, mount, pi, shade, solid, strip } from './card'

export const width = 6.35, length = 8.36
const leather = 0x961f22
export function surface(u: number) {
  const x = Math.abs(u)
  return .47 + .38*(1-Math.exp(-x*2.15))*Math.exp(-.29*x) - .047*(x/width)**3
}

function cover(root: Group) {
  const shape = new Shape()
  const w = width+.14, l = length*.5+.16
  shape.moveTo(-.035,-l)
  shape.lineTo(w-.145,-l)
  shape.quadraticCurveTo(w,-l,w,-l+.145)
  shape.lineTo(w,l-.145)
  shape.quadraticCurveTo(w,l,w-.145,l)
  shape.lineTo(-.035,l)
  shape.closePath()
  const board = card(root,leather,shape,0,.168)
  board.rotation.x = -pi/2
  board.position.y = .134
  const inset = group(root,0,.23,0)
  for (const dir of [-1,1]) strip(inset,brass,w/2,.003,dir*(l-.072),w-.18,.007,.011)
  strip(inset,brass,w-.063,.003,0,.011,.007,2*l-.134)
}

function leaves(parent: Group, stock: MeshLambertMaterial, side: number) {
  const board = new Group()
  cover(board)
  // The two signatures have many fine fore-edge lines. Their top leaves
  // separate and bow upwards at the sewn edge.
  const depth = length/2
  const edge = [0xc6b295,0xf2e3c7,0xe5d5b6,0xf9ebcf,0xbba98c,0xe8d8bb]
  for (let n=0;n<24;n++) {
    const h = .244+n*.0096
    const x = width-.012*n/24+.009*Math.sin(n*21)
    const z = depth+.008*Math.sin(n*4)
    strip(board,edge[n%6],x-.022,h,0,.044,.01,z*2)
    for (const d of [-1,1]) strip(board,edge[(n+3)%6],x/2,h,z*d,x,.01,.013)
  }
  strip(board,ivory,width/2,.35,0,width-.025,.233,length-.023)
  for (let i=0;i<6;i++) {
    const pageW = width-.018*i, pageZ = depth-.017*i
    const level = (x:number) => .465 + (surface(x)-.465)*(.15+i*.17) - .014*(5-i)
    const color = [linen,ivory,0xe5d6b7,chalk,0xf1ddc0,0xfff7e7][i]
    solid(board,grid(72,1,(u,v) => [pageW*u,level(pageW*u),(1-2*v)*pageZ]),color,0,0,0)
    for (const dir of [-1,1]) {
      solid(board,grid(72,1,(u,v)=>[pageW*u,level(pageW*u)-v*.014,dir*pageZ]),0xd1bda0,0,0,0)
    }
    strip(board,linen,pageW,level(pageW)-.007,0,.004,.014,pageZ*2)
  }
  mount(parent,stock,board).castShadow=false
  shade(parent,grid(38,1,(u,v)=>[u*1.8,surface(u*1.8)+.004,(v-.5)*(length-.172)]),
    p => .43*Math.exp(-p.x*4) + .082*Math.exp(-p.x*1.9))
  if (side===1) {
    const silk = new Group()
    const pageMark = (u:number,v:number) => [
      4.15+.48*u+v*v*.17,
      .455-.406*ease(.04,.8,v)+.009*Math.sin(9*v),
      4.08+v*(1.056-.17*(1-Math.abs(u-.5)*2)),
    ]
    solid(silk,grid(6,24,pageMark),0xb51e25,0,0,0)
    for(const start of [.075,.905]) {
      solid(silk,grid(1,24,(u,v)=>{
        const [x,y,z]=pageMark(start+u*.018,v)
        return [x,y+.003,z]
      }),0xe0965c,0,0,0)
    }
    mount(parent,stock,silk)
  }
}

export function binding(root: Group, stock: MeshLambertMaterial) {
  const left = group(root), right = group(root)
  leaves(left,stock,-1)
  leaves(right,stock,1)
  left.scale.x = -1
  const spine = new Group()
  solid(spine,grid(22,1,(u,v)=>[.39*Math.cos(u*pi),.278-.246*Math.sin(u*pi),(v-.5)*(length+.32)]),leather,0,0,0)
  strip(spine,0xc9ae89,0,.31,0,.16,.21,length+.01)
  mount(root,stock,spine)
  // The dark core of the gutter sits between the two curved top sheets.
  const seam = new Group()
  strip(seam,0x7d6045,0,.468,0,.021,.014,length-.166)
  mount(root,stock,seam)
  const shadow = shade(root,grid(96,70,(u,v)=>[(u-.5)*17,.009,(v-.5)*12]),p=>{
    const x = Math.max(0,Math.abs(p.x-.1)-6.21)
    const z = Math.max(0,Math.abs(p.z+.01)-4.12)
    const distance = Math.hypot(x,z)
    return .65*Math.exp(-4.9*distance)+.24*Math.exp(-2*distance)
  })

  function open(t:number) {
    const angle = .103*(1-ease(0,.2,t))
    left.rotation.z = -angle
    right.rotation.z = angle
    shadow.material.opacity = 1-angle*4
  }
  return { left,right,open }
}
