import { Group, Shape } from 'three'
import { box, cut, cylinder, disk, gold, group, ink, linen, paper, pi, red, ring, rod, slate, wine, type Part } from './paper'

// A stepped hip roof with lifted corners, tile ribs and brass ridge caps.
export function roof(parent: Group, y: number, width: number, depth: number, rise: number) {
  const eaves = group(parent,0,y,0)
  const w = width / 2, d = depth / 2
  const ridge = Math.max(.05, w - d * .94)
  const inset = (x: number) => rise * .21 * Math.pow(Math.abs(x), 4)
  for (const side of [-1,1]) {
    for (let i = -10; i <= 10; i++) {
      const t = i / 10
      const a: [number,number,number] = [t*w,inset(t),side*d]
      const b: [number,number,number] = [t*(w+ridge)*.5,rise*.33+inset(t)*.43,side*d*.5]
      const c: [number,number,number] = [t*ridge,rise,0]
      const color = Math.abs(i) === 10 ? gold : slate
      const r = Math.abs(i) === 10 ? .038 : .018
      rod(eaves,color,a,b,r)
      rod(eaves,color,b,c,r)
    }
    const edge = [[-w,inset(1)],[-.77*w,inset(.77)],[0,0],[.77*w,inset(.77)],[w,inset(1)]]
    const profile = [...edge, ...edge.slice().reverse().map(([x,y])=>[x,y-.093])]
    cut(eaves,ink,profile,.085,0,-.021,side*d)
    cut(eaves,gold,profile,.025,0,-.095,side*d).scale.y = .36
  }
  // Fill each course with a tapered roof section.
  for (let i=0; i<12; i++) {
    const t = i/12, next = (i+1)/12
    const h = (v: number) => rise * (v*.32 + v*v*.68)
    const half = w + (ridge-w)*t
    const lift = inset(1)*(1-t)
    const outline = [[-half,lift],[-half*.7,lift*.22],[0,0],[half*.7,lift*.22],[half,lift]]
    const thick = h(next)-h(t)+.026
    cut(eaves,ink,[...outline,...outline.slice().reverse().map(([x,y]) => [x,y-thick])],depth*(1-t),0,h(next)-.022,0,.003)
  }
  box(eaves,slate,0,rise+.025,0,2*ridge+.19,.086,.122)
  for (const dir of [-1,1]) {
    rod(eaves,gold,[dir*ridge,rise+.046,0],[dir*(ridge+.15),rise+.129,0],.039,.7)
  }
}

function university(): Part {
  const shape = new Group()
  const hall = group(shape,0,0,-.37)
  box(hall,linen,0,.16,0,5.96,.32,2.16)
  box(hall,paper,0,.33,0,6.04,.09,2.23)
  for (const side of [-1,1]) {
    const wing = group(hall,side*1.93,0,0)
    box(wing,paper,0,1.14,0,1.88,1.51,1.74)
    for (const y of [.81,1.54]) {
      for (let i=-1; i<=1; i++) {
        const x = i*.542
        box(wing,ink,x,y,.872,.335,.49,.048)
        box(wing,linen,x,y,.911,.03,.51,.032)
        box(wing,linen,x,y+.09,.911,.35,.035,.03)
        box(wing,linen,x,y-.25,.91,.44,.053,.12)
      }
      for (let i=-1;i<=1;i++) box(wing,slate,side*.946,y,i*.51,.044,.49,.27)
    }
    for (const x of [-.86,.86]) box(wing,red,x,1.13,.95,.113,1.58,.135)
    box(wing,gold,0,1.167,0,1.96,.078,1.94)
    box(wing,wine,0,1.9,0,2.02,.183,1.96)
    roof(wing,2.1,2.54,2.31,.63)
  }

  // Recessed entrance behind a freestanding arcade.
  box(hall,red,0,1.54,0,1.88,2.32,2.02)
  for (let i=0;i<5;i++) {
    box(hall,i%2 ? linen : paper,0,.035+i*.074,1.27+(4-i)*.129,1.84,.072,.43)
  }
  const arch = new Shape()
  arch.moveTo(-.47,0)
  arch.lineTo(-.47,1.04)
  arch.absarc(0,1.04,.47,pi,0,true)
  arch.lineTo(.47,0)
  arch.closePath()
  cut(hall,ink,arch,.1,0,.38,1.01)
  for (let i=-2;i<=2;i++) box(hall,gold,i*.178,.94,1.073,.019,1.1,.02)
  box(hall,gold,0,1.48,1.078,.91,.039,.017)
  for (const x of [-.9,-.59,.59,.9]) {
    cylinder(hall,wine,x,1.32,1.25,.094,1.98,.085,14)
    cylinder(hall,paper,x,.47,1.25,.13,.22)
    cylinder(hall,gold,x,2.18,1.25,.119,.18)
  }
  box(hall,wine,0,2.32,0,2.21,.24,2.74)
  box(hall,gold,0,2.245,1.386,.96,.29,.063)
  box(hall,ink,0,2.245,1.429,.89,.23,.03)
  for (const x of [-.23,0,.23]) box(hall,gold,x,2.25,1.457,.083,.083,.023).rotation.z = pi/4
  roof(hall,2.55,2.96,3.13,.73)
  box(hall,paper,0,3.5,0,1.46,1.48,1.44)
  for (const side of [-1,1]) {
    for (const z of [-.7,.7]) box(hall,red,side*.71,3.52,z,.107,1.45,.106)
    box(hall,ink,side*.746,3.575,0,.036,.62,.82)
    for (let i=-2;i<=2;i++) box(hall,gold,side*.775,3.575,i*.156,.03,.63,.027)
  }
  disk(hall,gold,0,3.64,.756,.491,.093)
  disk(hall,ink,0,3.64,.811,.448,.04)
  disk(hall,paper,0,3.64,.836,.402,.02)
  for (let i=0; i<12;i++) {
    const t = pi*i/6
    box(hall,ink,.34*Math.sin(t),3.64+.34*Math.cos(t),.855,.026,.073,.02).rotation.z = -t
  }
  rod(hall,ink,[0,3.64,.884],[.17,3.856,.884],.022)
  rod(hall,ink,[0,3.64,.884],[-.19,3.73,.884],.026)
  disk(hall,red,0,3.64,.901,.047,.022)
  box(hall,wine,0,4.23,0,1.74,.18,1.71)
  roof(hall,4.43,2.26,2.27,.74)
  cylinder(hall,gold,0,5.37,0,.096,.42,.012,12)
  return { shape, pin: [.89,4.97,-.33] }
}

function calendar(): Part {
  const shape = new Group()
  const frame = group(shape,-2.12,.05,1.75)
  frame.rotation.y = .54
  const page = group(frame,0,0,.29)
  page.rotation.x = -.29
  box(frame,wine,0,.78,-.15,1.76,1.58,.09).rotation.x = .27
  box(page,linen,0,.79,0,1.86,1.56,.185)
  box(page,paper,0,.8,.104,1.87,1.56,.038)
  box(page,red,0,1.386,.144,1.88,.4,.061)
  for (const x of [-.55,.55]) ring(page,gold,x,1.53,.056,.168,.044).rotation.y = pi/2
  for (let i=0;i<15;i++) {
    const x = i%5*.324-.648, y = .928-Math.floor(i/5)*.317
    if (i===8) ring(page,red,x,y,.156,.146,.034)
    box(page,i===8 ? red : slate,x,y,.137,.155,.128,.028)
  }
  return { shape, pin: [-3.11,1.96,1.85] }
}

function diploma(): Part {
  const shape = new Group()
  const scroll = group(shape,2.15,.94,1.76)
  scroll.rotation.z = .54
  cylinder(scroll,paper,0,0,0,.386,2.37).rotation.z = pi/2
  for (const side of [-1,1]) {
    cylinder(scroll,linen,1.07*side,0,0,.39,.05).rotation.z = pi/2
    cylinder(scroll,linen,1.168*side,0,0,.266,.052).rotation.z = pi/2
    cylinder(scroll,slate,1.175*side,0,0,.158,.054).rotation.z = pi/2
  }
  box(scroll,linen,0,.01,.388,2.34,.044,.025)
  cylinder(scroll,red,0,0,0,.425,.36).rotation.z = pi/2
  for (const s of [-1,1]) {
    cut(scroll,wine,[[0,0],[.19,.03],[.24,-.69],[.11,-.56],[-.025,-.68]],.05,s*.012,0,.435).rotation.z = s*.395-.14
  }
  disk(scroll,red,0,0,.474,.304,.129)
  disk(scroll,gold,0,0,.552,.203,.047)
  box(scroll,wine,0,0,.58,.16,.16,.032).rotation.z = pi / 4
  return { shape, pin: [3.25,2.29,1.55] }
}

export function campus() {
  return [university(), calendar(), diploma()]
}
