import { Group, Path, Shape } from 'three'
import { blue, brass, brick, card, chalk, circle, ease, group, ink, ivory, linen, pi, slate, strip, wine } from './card'
import type { Press } from './press'

function chimney(parent: Group, height:number, radius:number) {
  const r = (y:number) => radius * (1-.28*y/height)
  const band = (y:number,top:number) => [[-r(y),y],[r(y),y],[r(top),top],[-r(top),top]]
  card(parent,brick,band(-.094,height),0,.085)
  for(let i=0;i<3;i++) {
    const level = height-.67-i*.91
    card(parent,ivory,band(level,level+.373),.067,.029)
    strip(parent,wine,0,level-.043,.081,r(level)*2+.043,.063)
  }
  const side = group(parent,-r(height)*.318,0,.097)
  side.scale.x = .128
  card(side,chalk,band(1.57,height),0,.025)
  card(parent,0x6a2a21,[[r(0)*.55,0],[r(0),0],[r(height),height],[r(height)*.54,height]],.092,.022)
  strip(parent,wine,0,height-.079,.069,2*r(height)+.12,.185,.14)
  strip(parent,ink,0,height,.084,2*r(height)+.155,.089,.16)
  strip(parent,brass,0,height-.075,.173,2*r(height)+.153,.029)
}

function millWindows(parent:Group,w:number,h:number,n:number) {
  const face = new Shape()
  face.moveTo(-w*.5,0)
  face.lineTo(w*.5,0)
  face.lineTo(w*.5,h)
  face.lineTo(-w*.5,h)
  face.closePath()
  const sill=.099
  for(let i=0;i<n;i++) {
    const pane = new Path()
    const x = -w*.5+sill+i*(w-sill)/n, x2=x+(w-sill)/n-.064
    pane.moveTo(x,sill)
    pane.lineTo(x,h-.061)
    pane.lineTo(x2,h-.061)
    pane.lineTo(x2,sill)
    pane.closePath()
    face.holes.push(pane)
  }
  strip(parent,ink,0,h*.5,.02,w-.043,h-.056,.035)
  card(parent,ivory,face,.087,.047)
  strip(parent,linen,0,h*.671,.109,w,.042)
  strip(parent,brass,0,.026,.113,w+.045,.052)
}

// Each bay has an independent roof flap. Its gutter hinges with the wall
// and a smaller second fold lifts the tiled edge out of the facade.
function bay(press:Press, x:number, z:number, offset:number) {
  const {pivot,art} = press.hinge(x,z,1.59,.272+offset,.734+offset)
  card(art,ivory,[[-.82,-.133],[.82,-.133],[.82,2.553],[-.82,1.966]],0,.14)
  card(art,brick,[[-.825,-.1],[.825,-.1],[.825,1.683],[-.825,1.683]],.094,.034)
  const windows = group(art,0,.67,.112)
  millWindows(windows,1.346,.867,4)
  strip(art,linen,0,1.66,.123,1.669,.076)
  strip(art,blue,0,.155,.137,1.68,.311)
  strip(art,wine,.769,.973,.124,.11,1.397)
  strip(art,linen,-.769,.954,.142,.106,1.4)
  for(let j=0;j<6;j++) {
    const h=.174+j*.035
    strip(art,blue,.014+j*.112,1.887+h*.5,.103,.079,h)
  }
  const flap = group(pivot,0,2.245,.091)
  const roof = new Group()
  strip(roof,ink,0,0,.041,1.865,.167,.165)
  strip(roof,slate,0,.119,.046,1.826,.087,.127)
  strip(roof,brass,0,-.073,.144,1.875,.039)
  for(let i=0;i<17;i++) strip(roof,blue,-.828+i*.103,.084,.126,.032,.16,.027)
  flap.rotation.order = 'ZXY'
  flap.rotation.z = .343
  press.motions.push(t => { flap.rotation.x = .92*ease(.423+offset,.773+offset,t) })
  press.fix(flap,roof)
  press.fix(pivot,art)
}

export function mill(press:Press) {
  const stacks = [[-.62,5.05,.359],[.42,4.235,.303]]
  stacks.forEach(([x,h,r],i) => {
    const {art,pivot} = press.hinge(x,-1.961,.71,.183+i*.05,.624+i*.049)
    chimney(art,h,r)
    if(i===0) press.marker(pivot,1,.036,4.37,.21)
    press.fix(pivot,art)
  })
  const tower = press.hinge(-2.55,-.974,1.352,.23,.681)
  card(tower.art,linen,[[-.608,-.064],[.608,-.064],[.608,2.476],[-.608,2.476]],0,.093)
  for(const x of [-.39,.39]) strip(tower.art,ivory,x,1.24,.062,.135,2.46)
  for(const h of [.427,1.751,2.375]) strip(tower.art,brick,0,h,.106,1.286,.102)
  card(tower.art,blue,[[-.709,2.427],[-.146,2.893],[.153,2.893],[.707,2.427]],.103,.067)
  strip(tower.art,ink,0,2.424,.165,1.408,.079)
  circle(tower.art,brass,0,2.893,.097,.063)
  for(const x of [-.489,-.294]) strip(tower.art,ink,x,1.796,.167,.034,1.98)
  for(let i=0;i<14;i++) strip(tower.art,ink,-.39,.876+.144*i,.178,.247,.031)
  press.fix(tower.pivot,tower.art)
  bay(press,-1.466,-.421,.036)
  bay(press,.104,-.303,0)
  bay(press,1.674,-.403,.059)

  const entrance = press.hinge(.015,.143,1.79,.303,.734)
  const door = entrance.art
  const gable = new Shape()
  gable.moveTo(-.853,-.14)
  gable.lineTo(-.853,1.843)
  gable.lineTo(0,2.419)
  gable.lineTo(.853,1.843)
  gable.lineTo(.853,-.14)
  gable.closePath()
  card(door,brick,gable,0,.123)
  for (const side of [-1,1]) {
    strip(door,blue,side*.463,2.165,.099,1.165,.134,.136).rotation.z = -side*.584
    strip(door,ivory,side*.461,2.093,.122,1.138,.061,.117).rotation.z = -side*.584
    strip(door,linen,side*.758,.899,.096,.104,1.738)
  }
  circle(door,ivory,0,1.777,.113,.243)
  circle(door,ink,0,1.777,.143,.176)
  for(let i=0;i<2;i++) strip(door,ivory,0,1.777,.179,.351,.034).rotation.z = i*pi*.5
  const arch = new Shape()
  arch.moveTo(-.541,0)
  arch.lineTo(-.541,.762)
  arch.absarc(0,.762,.541,pi,0,true)
  arch.lineTo(.541,0)
  arch.closePath()
  card(door,ivory,arch,.109)
  const inset = group(door,0,0,.048)
  inset.scale.set(.822,.89,1)
  card(inset,ink,arch,.131)
  for(let i=-2;i<=2;i++) strip(door,slate,i*.143,.529,.218,.033,1.02-.043*i*i)
  strip(door,linen,0,.694,.244,.889,.052)
  strip(door,brass,0,.166,.244,.889,.047)
  press.fix(entrance.pivot,door)
}
