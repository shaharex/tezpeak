import { Group, Shape } from 'three'
import {
  beam, blue, brass, card, chalk, circle, group, haze, ink, ivory, linen, slate, strip, tide, vermilion,
} from './card'
import type { Press } from './press'

function mist(parent: Group, x:number, y:number, z:number, size:number) {
  const cloud = new Shape()
  cloud.moveTo(-1.28,0)
  cloud.bezierCurveTo(-1.22,.19,-.83,.015,-.72,.18)
  cloud.bezierCurveTo(-.62,.32,-.59,.37,-.38,.32)
  cloud.bezierCurveTo(-.19,.79,.36,.73,.44,.39)
  cloud.bezierCurveTo(.8,.5,.71,.17,.94,.14)
  cloud.bezierCurveTo(1.2,.12,1.32,.16,1.35,0)
  cloud.closePath()
  const air = group(parent,x,y,z)
  air.scale.setScalar(size)
  card(air,chalk,cloud,0,.053)
  strip(air,ivory,-.52,-.088,0,1.72,.03)
  strip(air,brass,.62,-.088,0,.41,.024)
}

// Tear a gently irregular silhouette between the main peaks. Corresponding
// lighter ridges on the facing sides give the paper a separate folded facet.
function ridge(parent: Group, color:number, peaks:number[][], seed:number) {
  const path: number[][] = []
  let serial = seed
  function random() {
    serial = (serial*16807)%2147483647
    return serial/2147483647
  }
  peaks.slice(1).forEach(([x,y],i) => {
    const [prevX,prevY] = peaks[i]
    const count = Math.max(1,Math.ceil(Math.hypot(x-prevX, y-prevY)*8))
    for(let j=0;j<count;j++) {
      const t = j/count
      path.push([prevX+(x-prevX)*t,prevY+(y-prevY)*t+(j ? (random()-.5)*.114 : 0)])
    }
  })
  path.push(peaks[peaks.length-1])
  card(parent,color,path,0,.056)
}

function pine(parent:Group, x:number, y:number, z:number, size:number) {
  const tree = group(parent,x,y,z)
  tree.scale.setScalar(size)
  card(tree,ink,[[-.064,0],[.009,.517],[-.031,.94],[.067,.63],[.047,0]],0,.039)
  for (const [i,[dx,dy,w]] of [[-.19,.39,.27],[.21,.53,.22],[-.11,.68,.236],[.019,.854,.201]].entries()) {
    beam(tree,ink,0,dy-.146,dx,dy+.046,0,.039)
    const bough = new Shape()
    bough.moveTo(-1,0)
    bough.quadraticCurveTo(-1.16,.24,-.72,.32)
    bough.quadraticCurveTo(-.64,.62,-.29,.54)
    bough.quadraticCurveTo(.13,1,.46,.52)
    bough.quadraticCurveTo(.87,.57,.83,.25)
    bough.quadraticCurveTo(1.12,.19,1,0)
    bough.quadraticCurveTo(0,-.156,-1,0)
    const leaves = group(tree,dx,dy,.035)
    leaves.scale.set(w,w,1)
    leaves.rotation.z = dx*.48
    card(leaves,i>1 ? blue : ink,bough,0,.041)
  }
}

export function skyline({hinge,fix}:Press) {
  const horizon = hinge(-2.83,-3.43,2.2,.085,.49)
  const sun = horizon.art
  circle(sun,vermilion,0,3.53,0,1.23,.075)
  const band = new Shape()
  band.absarc(0,3.53,1.337,.52,2.54,false)
  band.absarc(0,3.53,1.32,2.54,.52,true)
  card(sun,brass,band,0,.021)
  strip(sun,ivory,0,1.29,-.057,.57,2.68)
  mist(sun,-.73,3.21,.154,.81)
  fix(horizon.pivot,sun)

  for (const side of [-1,1]) {
    const distant = hinge(side*2.49,-3.015,4.98,.116,.53)
    distant.art.scale.x = side
    ridge(distant.art,side===1 ? 0xb3c2c2 : haze,[
      [-2.49,-.06],[-1.99,1.87],[-1.37,3.45],[-1.14,3.63],[-.8,3.19],[-.67,2.81],
      [-.41,2.61],[.01,3.14],[.33,3.36],[.52,3.96],[.74,4.33],[.99,4.22],
      [1.35,3.54],[1.47,2.9],[1.83,2.63],[2.08,1.84],[2.49,-.06],
    ],85)
    card(distant.art,0xd6dcd5,[[.17,2.7],[.55,3.85],[.734,4.277],[.634,3.53],[.77,3.72],[.512,2.73],[.388,3.14]],.05,.023)
    if(side===-1) distant.art.scale.y = .63
    fix(distant.pivot,distant.art)

    const middle = hinge(2.96*side,-2.51,4.81,.145,.557)
    middle.art.scale.x = side
    ridge(middle.art,tide,[[-2.4,-.03],[-2.19,1.74],[-1.55,2.3],[-.83,2.79],[-.52,3.14],
      [-.16,2.66],[.063,2.24],[.26,2.34],[.55,1.71],[.9,2.31],[1.18,2.8],[1.48,2.74],
      [1.83,1.91],[2.02,1.76],[2.4,-.03]],153)
    card(middle.art,haze,[[.66,1.24],[1.21,2.765],[1.132,2.09],[1.37,2.38],[1.09,1.47]],.047,.029)
    mist(middle.art,1.141,2.19,.14,.86)
    if(side===-1) middle.art.scale.y=.9
    fix(middle.pivot,middle.art)

    const bank = hinge(side*3.98,-1.52,3.2,.218,.623)
    bank.art.scale.x = side
    ridge(bank.art,slate,[[-1.63,-.05],[-1.3,.73],[-.64,1.46],[-.12,1.11],[.64,1.3],[1.34,.52],[1.63,-.05]],938)
    pine(bank.art,.61,.78,.093,1.23)
    pine(bank.art,1.11,.443,.118,.861)
    pine(bank.art,-.345,.951,.14,1.57)
    fix(bank.pivot,bank.art)
  }
  const wind = hinge(2.51,-2.65,2,.154,.565)
  mist(wind.art,.856,3.343,.068,1.1)
  strip(wind.art,linen,.71,1.733,0,.18,3.423)
  for (const [x,y,s] of [[-.59,4.47,.96],[.19,4.79,.685],[.719,4.419,.51]]) {
    const bird = group(wind.art,x,y,.048)
    const shape = new Shape()
    shape.moveTo(-.39,.123)
    shape.quadraticCurveTo(-.22,.156,0,0)
    shape.quadraticCurveTo(.14,.19,.39,.18)
    shape.quadraticCurveTo(.14,.117,0,-.081)
    shape.quadraticCurveTo(-.175,.021,-.39,.123)
    card(bird,ink,shape,0,.026)
    bird.scale.setScalar(s)
  }
  fix(wind.pivot,wind.art)
}

export function crane({hinge,fix}:Press) {
  const {pivot,art} = hinge(3.33,-.917,1.24,.294,.749)
  for(const s of [-1,1]) {
    beam(art,blue,s*.591,0,s*.19,1.55,0,.126)
    beam(art,ink,s*.133,1.49,s*.133,2.85,0,.055)
    beam(art,ink,s*.127,2.719,0,3.495,0,.043)
  }
  for(let i=0;i<5;i++) {
    const h=1.48+i*.247
    beam(art,blue,-.13,h,.13,h+.244,.023,.031)
    beam(art,blue,.13,h,-.13,h+.244,.023,.031)
  }
  for(const x of [-1.57,1.506]) beam(art,ink,0,3.49,x,2.739,0,.021)
  strip(art,ink,0,2.746,0,3.64,.153)
  strip(art,brass,0,2.69,.028,3.7,.043)
  strip(art,vermilion,-1.41,2.588,.061,.489,.35)
  strip(art,ivory,.254,2.387,.044,.42,.477)
  strip(art,ink,.277,2.432,.084,.298,.225)
  strip(art,ink,1.41,2.256,.032,.021,.861)
  strip(art,ink,1.535,2.256,.032,.019,.861)
  strip(art,brass,1.469,1.77,.046,.227,.15)
  circle(art,blue,0,2.773,.065,.147)
  circle(art,brass,0,2.773,.094,.067)
  fix(pivot,art)
}
