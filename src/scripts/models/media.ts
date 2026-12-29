import { Group, Path, Shape } from 'three'
import { box, cut, cylinder, disk, gold, group, ink, linen, paper, pi, red, ring, rod, slate, type Part } from './paper'

function storyboard(): Part {
  const shape = new Group()
  const board = group(shape,-2.33,.04,1.38)
  board.rotation.y = .61
  for (const x of [-.69,.69]) rod(board,slate,[x,0,.2],[x,2.36,-.29],.064)
  rod(board,slate,[0,0,-.68],[0,1.71,-.13],.069)
  box(board,red,0,.345,.29,2.47,.11,.41)
  const frame = group(board,0,1.34,.22)
  frame.rotation.x = -.209
  box(frame,linen,0,0,0,2.44,1.86,.135)
  box(frame,paper,0,0,.081,2.438,1.86,.033)
  box(frame,ink,0,.865,.132,.71,.203,.103)
  ring(frame,gold,0,.942,.134,.136,.035)
  for (const x of [-.559,.559]) {
    for (const y of [-.323,.48]) {
      const cell = group(frame,x,y,.12)
      box(cell,y>0 ? linen : slate,0,0,0,.962,.528,.048)
      if (x*y<0) {
        disk(cell,red,.178,.082,.03,.131,.041)
        cut(cell,ink,[[-.47,-.258],[-.128,.126],[.141,-.113],[.28,.024],[.47,-.258]],.036,0,0,.077,.002)
      } else {
        const tone = y>0 ? ink : paper
        disk(cell,tone,-.074,.067,.062,.137,.042)
        cylinder(cell,tone,-.074,-.183,.058,.272,.143,.145,11).scale.z = .35
        box(cell,red,.22,.017,.071,.079,.27,.034)
      }
      for (let j=0;j<2;j++) box(cell,slate,j*-.11,-.352-j*.078,.014,.938-j*.22,.031,.014)
    }
  }
  return {shape,pin:[-3.19,2.32,1.46]}
}

function reel(parent: Group, color: number, x: number, y: number, z: number, radius: number) {
  const spool = group(parent,x,y,z)
  spool.scale.setScalar(radius)
  disk(spool,ink,0,0,0,.89,.42)
  const face = new Shape()
  face.absarc(0,0,1,0,pi*2,false)
  for (let i=0;i<5;i++) {
    const hole = new Path()
    hole.absarc(.56*Math.cos(i*2*pi/5),.56*Math.sin(i*2*pi/5),.241,0,pi*2,true)
    face.holes.push(hole)
  }
  for (const side of [-1,1]) {
    cut(spool,color,face,.074,0,0,side*.284)
    ring(spool,gold,0,0,side*.312,.932,.031)
    disk(spool,gold,0,0,side*.35,.184,.104)
    disk(spool,ink,0,0,side*.409,.083,.071)
  }
}

function camera(): Part {
  const shape = new Group()
  const stand = group(shape,0,0,-.28)
  cylinder(stand,ink,0,1.52,0,.113,1.36)
  for (let i=0;i<3;i++) {
    const leg = group(stand)
    leg.rotation.y = 2*pi*i/3+.27
    rod(leg,gold,[0,2.12,.109],[0,.069,1.6],.118,.58)
    rod(leg,slate,[0,2.12,.109],[0,1.18,.804],.148,.83)
    rod(leg,ink,[0,.92,0],[0,.654,1.18],.044)
    cylinder(leg,ink,0,.082,1.58,.113,.166,.113,12)
  }
  cylinder(stand,gold,0,1.99,0,.53,.24)
  cylinder(stand,slate,0,2.156,0,.61,.174)
  const body = group(stand,0,3.045,0)
  body.rotation.y = -.32
  box(body,ink,-.14,0,0,2.88,1.66,1.26)
  box(body,slate,-.14,0,.636,2.53,1.431,.058)
  box(body,ink,-.14,0,.682,2.412,1.343,.051)
  for (const y of [-.55,.55]) for (const x of [-1.21,.93]) disk(body,gold,x,y,.729,.054,.054)
  for (let i=0;i<5;i++) box(body,slate,-.95+i*.132,-.17,.719,.068,.497,.047)
  box(body,gold,.454,.045,.736,1.04,.82,.065)
  box(body,red,.454,.045,.78,.952,.742,.05)
  cut(body,paper,[[-.13,-.196],[.18,0],[-.13,.196]],.028,.482,.045,.83)
  for (const x of [-.94,.732]) reel(body,slate,x,1.54,0,.816)
  for (const [x,r,w,color,top] of [[1.48,.54,.44,slate,.54],[1.76,.47,.122,gold,.47],[2.11,.469,.61,ink,.857],[2.435,.892,.116,gold,.892],[2.506,.818,.051,slate,.818],[2.543,.654,.046,ink,.654]]) {
    cylinder(body,color,x,.014,0,r,w,top).rotation.z = -pi/2
  }
  for (const x of [-1.78,-2.16]) box(body,ink,x,.386,0,.436,.434,.479)
  box(body,gold,-2.4,.386,0,.12,.58,.62)
  return {shape,pin:[1.39,5.29,.05]}
}

function filmstrip(): Part {
  const shape = new Group()
  const film = group(shape,2.34,.006,1.45)
  const spool = group(film,.16,1.053,-.11)
  spool.rotation.set(-.31,.38,.26)
  reel(spool,red,0,0,0,1.06)
  // A bent strip of stock, with blank frames and sprocket holes on both edges.
  const curve = (t:number) => [-2.67+3.82*t,.846-.57*Math.cos(t*pi*2-.017)]
  for (let i=0;i<9;i++) {
    const [x,z] = curve(i/9), [nx,nz] = curve((i+1)/9)
    const frame = group(film,(x+nx)/2,.45,(z+nz)/2)
    frame.rotation.y = -Math.atan2(nz-z,nx-x)
    const len = Math.hypot(nx-x,nz-z)
    box(frame,ink,0,0,0,len+.025,.864,.05)
    box(frame,i%3===0 ? linen : paper,0,0,.031,len-.065,.548,.022)
    for (const y of [-.348,.348]) for (const k of [-1,0,1]) {
      box(frame,paper,k*len*.31,y,.034,.065,.079,.014)
    }
  }
  return {shape,pin:[3.08,2.14,1.55]}
}

export function media() {
  return [storyboard(),camera(),filmstrip()]
}
