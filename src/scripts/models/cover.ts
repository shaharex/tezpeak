import { Group, MeshStandardMaterial, Path, Shape } from 'three'
import { batch, box, cut, disk, group, ring, rod } from './paper'

// Coordinates are in thousandths of the board width. The layers sit on the
// outside of the hinged board, with the paper sky at the bottom of the recess.
const gilt = 0xebb95f, brass = 0x985d26, cream = 0xffefcd, scarlet = 0xbe2524
const ink = 0x19202a, pine = 0x263637

function pagoda(root: Group) {
  const tower = group(root, 77, -172, 56)
  box(tower,brass,0,0,0,164,14,16)
  for(let i=0;i<5;i++) {
    const level=group(tower,0,i*59,0)
    const w=65-i*6
    box(level,0x6d1919,0,26,0,2*w,52,10)
    box(level,cream,0,28,6,w*1.89,40,5)
    for(const k of [-2,-1,0,1,2]) {
      box(level,ink,k*w*.36,26,10,w*.19,27,4)
      box(level,gilt,k*w*.36,26,13,1.8,27,2)
    }
    for(const k of [-.95,-.54,.54,.95]) box(level,scarlet,k*w,25,14,7,48,9)
    box(level,gilt,0,8,16,w*2.19,4,4)
    const roof = new Shape()
    const end=w+40, top=i===4 ? 113 : 77
    roof.moveTo(-end,65)
    roof.quadraticCurveTo(-w-11,46,0,top)
    roof.quadraticCurveTo(w+11,46,end,65)
    roof.quadraticCurveTo(w+27,38,0,37)
    roof.quadraticCurveTo(-w-27,38,-end,65)
    cut(level,gilt,roof,8,0,-5,20,1)
    cut(level,ink,roof,10,0,0,25,1.1)
    for(const side of [-1,1]) {
      rod(level,gilt,[side*end,65,29],[side*(end-16),51,29],2.3)
      disk(level,gilt,side*(end-10),44,26,3.7,5)
    }
  }
  rod(tower,brass,[0,340,24],[0,386,24],4,.2)
  for(let i=0;i<4;i++) disk(tower,gilt,0,346+i*7,28,7-i,4)
}

function cloud(parent: Group,x: number,y: number,z: number,size: number) {
  const outline = new Shape()
  outline.moveTo(-107,0)
  outline.bezierCurveTo(-112,12,-71,7,-62,20)
  outline.quadraticCurveTo(-52,38,-34,30)
  outline.bezierCurveTo(-26,75,30,68,32,32)
  outline.quadraticCurveTo(59,44,68,21)
  outline.bezierCurveTo(77,7,124,14,111,0)
  outline.closePath()
  const layer=group(parent,x,y,z)
  layer.scale.setScalar(size)
  cut(layer,gilt,outline,4,0,-3,-3,1)
  cut(layer,cream,outline,9,0,0,0,1.2)
  box(layer,gilt,-38,-12,0,102,3,3)
  box(layer,gilt,47,-12,0,45,3,3)
}

function tree(parent: Group,x: number,y: number,z: number,size: number) {
  const stem=group(parent,x,y,z)
  stem.scale.setScalar(size)
  rod(stem,ink,[0,0,0],[-13,86,0],8,.72)
  rod(stem,ink,[-13,86,0],[9,150,0],6,.28)
  for(const [u,v,w] of [[-53,75,46],[39,102,47],[-35,124,34],[10,147,42]]) {
    rod(stem,ink,[-7,v-36,0],[u,v,1],4,.7)
    for(const side of [-1,0,1]) {
      const tuft = disk(stem,side===0 ? pine : ink,u+side*w*.53,v+(side===0 ? 9 : 0),side===0 ? 6 : 2,w*.55,7)
      tuft.scale.z=.48
    }
  }
}

// Follow the lower arc back to the first point so the landscape fits
// the round opening even when viewed from the side.
function ridge(parent: Group, color: number, depth: number, profile: number[][]) {
  const radius=360
  const edge=(x:number) => -Math.sqrt(radius*radius-x*x)
  const start=profile[0][0], end=profile[profile.length-1][0]
  const points=[[start,edge(start)],...profile,[end,edge(end)]]
  for(let i=1;i<64;i++) {
    const x=end+(start-end)*i/64
    points.push([x,edge(x)])
  }
  cut(parent,color,points,9,0,0,depth,1)
}

export function coverRelief() {
  const root=new Group()
  disk(root,brass,0,0,3,380,8)
  disk(root,cream,0,0,9,367,6)
  ring(root,gilt,0,0,13,373,6)
  disk(root,scarlet,-124,144,18,122,9)
  ring(root,gilt,-124,144,19,130,1.9)
  for(const [x,y,s] of [[33,237,1],[86,264,.76],[127,229,.6]]) {
    cut(root,ink,[[-23,8],[-8,6],[0,1],[9,7],[23,9],[10,3],[0,-6],[-11,2]],4,x,y,24,.25).scale.setScalar(s)
  }
  ridge(root,0xc6c5b2,26,[[-354,33],[-325,49],[-285,122],[-268,115],[-232,64],[-176,91],[-136,42],[-102,56],[-46,3],[36,72],[92,42],[149,123],[168,134],[216,218],[231,195],[245,188],[272,124],[293,142],[335,57],[352,55]])
  cut(root,0xe0d9bd,[[106,37],[157,122],[169,134],[216,218],[194,114],[196,97],[158,34]],3,0,0,33)
  cut(root,0xa3a99d,[[216,218],[231,195],[245,188],[285,77],[255,86],[218,165]],3,0,0,33)
  cloud(root,-199,87,38,.93)
  cloud(root,177,113,39,.84)
  ridge(root,0x7f938a,43,[[-359,11],[-317,65],[-301,61],[-260,98],[-226,12],[-212,23],[-148,-31],[-103,-2],[-83,-15],[-45,-60],[37,-50],[132,4],[188,-36],[228,43],[249,46],[307,114],[324,93],[358,24]])
  cut(root,0x536d6c,[[-260,98],[-226,12],[-212,23],[-148,-31],[-100,-103],[-229,-81]],5,0,0,50)
  cloud(root,-88,-47,55,.78)
  pagoda(root)
  ridge(root,0x425959,64,[[-352,-34],[-302,-61],[-258,-39],[-178,-73],[-107,-164],[-24,-171],[45,-214],[116,-217],[179,-110],[241,-36],[282,-42],[352,11]])
  tree(root,-196,-185,75,1.22)
  tree(root,245,-154,73,.85)
  tree(root,-281,-163,77,.62)
  ridge(root,pine,91,[[-324,-110],[-274,-129],[-226,-127],[-191,-162],[-97,-178],[-53,-162],[7,-166],[31,-159],[167,-165],[246,-124],[300,-128],[331,-91]])
  // A winding strip of brass steps leading up to the tower.
  for(let i=0;i<19;i++) {
    const t=i/18
    box(root,gilt,79-185*t+31*Math.sin(t*7),-170-i*9.2,99,41+t*64,4+t*2,4)
  }
  cloud(root,241,-106,89,.79)
  const rim = new Shape()
  const opening = new Path()
  for(let i=0;i<=96;i++) {
    const a=i*Math.PI/48
    const op=i ? 'lineTo' : 'moveTo'
    rim[op](365*Math.cos(a),365*Math.sin(a))
    opening[op](358*Math.cos(a),-358*Math.sin(a))
  }
  rim.holes.push(opening)
  cut(root,brass,rim,91,0,0,55,1)
  ring(root,gilt,0,0,101,362,5)
  const relief=batch(root)
  relief.material=new MeshStandardMaterial({vertexColors:true,roughness:.7})
  relief.position.set(.545,-.074,.04)
  relief.scale.set(.001,.00071,.00082)
  return relief
}
