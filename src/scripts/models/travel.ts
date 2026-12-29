import { Group, Shape } from 'three'
import { box, cut, cylinder, gold, group, ink, linen, paper, pi, red, rod, slate, wine, type Part } from './paper'
import { roof } from './campus'
import { pine } from './landscape'

function pagoda(): Part {
  const shape = new Group()
  const tower = group(shape,-1.56,0,-.73)
  tower.rotation.y = .38
  cylinder(tower,linen,0,.073,0,1.79,.15,1.72,14)
  cylinder(tower,paper,0,.22,0,1.72,.16,1.57,14)
  box(tower,linen,0,.41,0,2.01,.25,2.01)
  for (let i=0;i<4;i++) {
    const floor = group(tower,0,.54+i*1.02,0)
    const size = 1.74 - i*.179
    box(floor,wine,0,.4,0,size,.87,size)
    box(floor,paper,0,.048,0,size+.32,.096,size+.32)
    for (let j=0;j<4;j++) {
      const side = group(floor)
      side.rotation.y = j*pi/2
      for (const x of [-1,0,1]) {
        box(side,ink,x*size*.306,.4,size/2,.22,.51,.045)
        box(side,linen,x*size*.306,.4,size/2+.028,.028,.48,.015)
      }
      for (const x of [-.49,-.16,.16,.49]) {
        const z = size/2+.079
        cylinder(side,red,x*size,.4,z,.062,.76,.062,10)
        cylinder(side,gold,x*size,.66,z,.081,.11,.081,10)
      }
      box(side,gold,0,.278,size/2+.131,size+.3,.043,.047)
    }
    roof(floor,.865,size+.95,size+.95,i===3 ? .91 : .56)
  }
  cylinder(tower,gold,0,5.66,0,.072,.66,.01)
  for (let i=0;i<4;i++) cylinder(tower,gold,0,5.43+i*.109,0,.125-i*.021,.057)
  return {shape, pin:[-.6,5.32,-.64]}
}

function crossing(): Part {
  const shape = new Group()
  const bridge = group(shape,.39,0,.53)
  bridge.rotation.y = -.29
  const arch = new Shape()
  arch.moveTo(-2.26,0)
  arch.bezierCurveTo(-1.38,1.63,1.38,1.63,2.26,0)
  arch.lineTo(1.61,0)
  arch.bezierCurveTo(.94,1.12,-.94,1.12,-1.61,0)
  arch.closePath()
  cut(bridge,linen,arch,1.04,0,.1,0)
  for (const z of [-.528,.528]) cut(bridge,paper,arch,.1,0,.1,z)
  const height = (x:number) => 1.36 - 1.18*(x/2.24)**2
  for (let i=-9;i<=9;i++) {
    const x = i*.25
    box(bridge,slate,x,height(x),0,.28,.077,1.22).rotation.z = Math.atan(-.47*x)
  }
  for (const z of [-.55,.55]) {
    for (let i=-5;i<=5;i++) {
      const x = i*.436, h = height(x)
      cylinder(bridge,wine,x,h+.22,z,.056,.54,.056,10)
      cylinder(bridge,gold,x,h+.51,z,.08,.104,.04,10)
      if (i<5) {
        for (const dy of [.19,.418]) rod(bridge,red,[x,h+dy,z],[x+.436,height(x+.436)+dy,z],.049)
      }
    }
  }
  for (const x of [-2.23,2.23]) {
    cylinder(bridge,linen,x,.072,0,.92,.15,.9,10)
    cylinder(bridge,paper,x,.16,0,.86,.066,.83,10)
  }
  pine(shape,2.87,.15,-.07,2.66)
  return {shape,pin:[-1.3,1.23,1.08]}
}

function junk(): Part {
  const shape = new Group()
  const boat = group(shape,1.39,0,2.06)
  boat.rotation.y = .43
  const hull = [[-1.54,.63],[-1.28,.49],[.96,.49],[1.43,.69],[1.14,.08],[-1.12,.08]]
  cut(boat,wine,hull,.77)
  for (const z of [-.41,.41]) {
    cut(boat,ink,[[-1.5,.56],[-1.16,.38],[1.16,.38],[1.41,.68],[1.17,.09],[-1.12,.09]],.064,0,0,z)
    rod(boat,gold,[-1.19,.391,z*1.1],[1.16,.391,z*1.1],.026)
  }
  box(boat,linen,0,.5,0,2.45,.064,.84)
  box(boat,wine,.51,.68,0,.77,.33,.58)
  box(boat,slate,.51,.853,0,.89,.089,.68)
  for (const x of [.32,.52,.72]) box(boat,gold,x,.685,.298,.12,.173,.019)
  for (const [x,h] of [[-.48,2.03],[.56,1.28]]) {
    const mast = group(boat,x,.5,0)
    mast.scale.setScalar(h)
    cylinder(mast,ink,0,.5,0,.023,1.08,.015,9)
    cut(mast,red,[[-.15,.195],[-.188,.63],[-.102,.966],[.239,.838],[.344,.55],[.344,.313]],.035)
    for (let i=0;i<6;i++) {
      const t = i/5
      rod(mast,wine,[-.153,.203+.74*t,.024],[.337-.105*t**3,.315+.52*t,.024],.009)
    }
  }
  return {shape,pin:[2.97,1.89,2.01]}
}

export function waterside(travel:boolean) {
  const quay = new Group()
  for (let i=0;i<11;i++) {
    box(quay,i%2 ? linen : 0xc6a27c,-2.39,.175,.69+i*.187,1.09,.104,.171)
  }
  for (const x of [-2.89,-1.89]) {
    for (const z of [.72,1.61,2.46]) {
      cylinder(quay,slate,x,.25,z,.079,.52,.079,9)
      cylinder(quay,gold,x,.5,z,.081,.074,.081,9)
    }
  }
  const ripples = [[-.29,2.82,1.06],[1.05,2.743,.75],[.41,2.65,1.63],[-1.37,2.47,.45],[3.11,1.49,.74],[-3.31,1.25,.42]]
  if (travel) ripples.push([-1.36,1.76,.83],[-.8,1.95,.57],[2.4,1.64,.63],[3.47,.9,.48])
  for (const [x,z,len] of ripples) box(quay,paper,x,.02,z,len,.027,.064)
  return quay
}

export function travel() {
  return [pagoda(),crossing(),junk()]
}
