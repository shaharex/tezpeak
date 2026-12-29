import { Group } from 'three'
import { box, cut, cylinder, disk, gold, grey, group, ink, linen, paper, red, rod, slate, wine, type Part } from './paper'

function crate(): Part {
  const shape = new Group()
  const crate = group(shape,-2.17,.28,1.61)
  crate.rotation.y = .64
  box(crate,linen,0,.915,0,1.98,1.828,1.581)
  for (const x of [-.782,.782]) {
    box(crate,red,x,.911,0,.194,1.86,1.621)
    box(crate,wine,x,1.342,.818,.239,.25,.041)
    box(crate,gold,x,1.342,.847,.131,.142,.041)
  }
  for (const y of [.106,1.725]) {
    box(crate,0xbc8956,0,y,0,2.097,.18,1.71)
    for (const x of [-.934,.934]) disk(crate,ink,x,y,.864,.038,.021)
  }
  for (const z of [-.74,.74]) {
    for (const x of [-.96,.96]) box(crate,gold,x,.929,z,.147,1.57,.149)
  }
  for (let i=0;i<4;i++) box(crate,0xbe9361,0,.37+i*.33,0,2.014,.018,1.59)
  box(crate,paper,0,.943,.816,1.098,.906,.047)
  for (const x of [-.205,.205]) {
    cut(crate,ink,[[-.059,-.19],[-.059,.118],[-.16,.118],[0,.319],[.16,.118],[.059,.118],[.059,-.19]],.02,x,.937,.857)
  }
  box(crate,ink,0,.658,.86,.759,.068,.026)
  return {shape,pin:[-3.07,2.22,1.71]}
}

function factory(): Part {
  const shape = new Group()
  const works = group(shape,-.09,0,-.82)
  box(works,slate,0,.192,0,6.44,.386,2.717)
  box(works,paper,0,.414,0,6.56,.116,2.83)
  for (let i=0; i<2; i++) {
    const stack = group(works,.13+i,2.08,-.64)
    stack.scale.y = 1-.212*i
    for (let j=0;j<6;j++) {
      cylinder(stack,j%2 ? paper : red,0,.298+j*.597,0,.447-.032*j,.604,.415-.032*j)
    }
    cylinder(stack,slate,0,3.63,0,.32,.159)
    cylinder(stack,ink,0,3.71,0,.223,.031)
    cylinder(stack,gold,0,1.194,0,.43,.079)
  }
  box(works,paper,-.65,1.41,0,4.725,1.88,2.05)
  box(works,wine,-.65,.667,0,4.78,.392,2.079)
  for (let i=0;i<3;i++) {
    const bay = group(works,-2.23+i*1.57,0,0)
    cut(bay,linen,[[-.785,2.31],[.785,3.285],[.785,2.31]],2.05)
    box(bay,slate,0,2.853,0,1.945,.156,2.24).rotation.z = .552
    box(bay,red,.797,2.842,0,.117,.943,2.139)
    box(bay,ink,0,1.999,1.041,1.287,.554,.064)
    for (const x of [-.421,0,.421]) box(bay,gold,x,2.003,1.087,.05,.57,.041)
    box(bay,slate,0,1.052,1.073,.96,1.127,.082)
    for (let i=0;i<6;i++) box(bay,grey,0,.617+i*.151,1.13,.866,.055,.046)
  }
  const silo = group(works,2.42,.466,-.046)
  cylinder(silo,linen,0,1.145,0,.626,2.29)
  cylinder(silo,slate,0,2.494,0,.674,.415,.213)
  for (const y of [.11,1.93,2.221]) cylinder(silo,red,0,y,0,.652,.136)
  for (const x of [-.158,.158]) rod(silo,ink,[x,0,.663],[x,2.317,.663],.034)
  for (let i=0;i<11;i++) box(silo,ink,0,.16+i*.207,.673,.343,.047,.036)
  return {shape,pin:[1.553,5.17,-1.32]}
}

function cargo(): Part {
  const shape = new Group()
  const ship = group(shape,1.24,0,1.786)
  ship.rotation.y = .299
  const hull = [[-2.25,.85],[1.28,.85],[1.67,1.033],[2.395,1.033],[1.913,.083],[-1.99,.083]]
  cut(ship,ink,hull,1.14)
  for (const z of [-.581,.581]) {
    cut(ship,red,[[-2.09,.349],[2.044,.349],[1.913,.082],[-1.99,.082]],.052,0,0,z)
    for (let i=0;i<4;i++) disk(ship,paper,1.262+i*.205,.672,z,.054,.11)
  }
  box(ship,paper,-1.847,1.298,0,.628,.971,.806)
  box(ship,linen,-1.835,1.837,0,.904,.342,1.024)
  box(ship,red,-1.835,2.047,0,.995,.105,1.094)
  for (const x of [-2.109,-1.84,-1.57]) box(ship,ink,x,1.842,.518,.182,.18,.042)
  cylinder(ship,ink,-1.835,2.348,0,.037,.579)
  box(ship,red,-1.657,2.51,0,.346,.213,.043)
  for (const z of [-.275,.275]) {
    for (let i=0;i<5;i++) {
      const container = group(ship,-.883+i%3*.993,1.111+.519*Math.floor(i/3),z)
      const color = [red,slate,gold,linen,red][i]
      box(container,color,0,0,0,.934,.466,.506)
      for (let k=0;k<7;k++) box(container,color,-.373+k*.123,0,0,.056,.43,.569)
    }
  }
  return {shape,pin:[2.81,1.62,1.686]}
}

export function trade() {
  return [crate(),factory(),cargo()]
}
