import { Group, Shape } from 'three'
import { blue, brass, brick, card, chalk, circle, ease, group, ink, ivory, kraft, linen, pi, slate, strip, tide, vermilion, wine } from './card'
import type { Press } from './press'

function crate(press:Press) {
  const {pivot,art} = press.hinge(-2.664,.913,2.14,.39,.853,true)
  pivot.rotation.order = 'ZYX'
  strip(art,kraft,0,.832,0,2.008,1.682,.082)
  for(let i=0;i<5;i++) strip(art,i%2===0 ? 0xd0a068 : 0xd8ab72,0,.191+i*.324,.057,2.018,.292)
  for (const x of [-.91,.91]) strip(art,linen,x,.84,.101,.184,1.68)
  for(const h of [.113,1.562]) strip(art,linen,0,h,.118,2.069,.219)
  for (const x of [-.696,.696]) {
    strip(art,wine,x,.842,.174,.169,1.714,.057)
    strip(art,vermilion,x-.023,.842,.201,.103,1.714,.036)
    for(const h of [.172,1.486]) {
      strip(art,brass,x,h,.24,.222,.189)
      circle(art,wine,x,h,.266,.031)
    }
  }
  const label = group(art,-.038,.84,.104)
  label.rotation.z=.07
  strip(label,chalk,0,0,.055,.916,.812)
  for(const x of [-.168,.168]) {
    const arrow = group(label,x,.04,0)
    card(arrow,ink,[[-.046,-.186],[.046,-.186],[.046,.078],[.149,.078],[0,.256],[-.149,.078],[-.046,.078]],.094,.02)
  }
  strip(label,ink,0,-.231,.098,.647,.047)
  const flap = group(pivot,-1.009,.003,.012)
  const side = new Group()
  strip(side,0x986337,-.388,.836,0,.784,1.672)
  for(const y of [.094,1.574]) strip(side,kraft,-.388,y,.05,.788,.181)
  strip(side,wine,-.47,.835,.072,.135,1.694)
  const lid = group(pivot,0,1.679,.037)
  const top = new Group()
  strip(top,0xe1b77d,0,.392,0,2.02,.785)
  for(const x of [-.695,.695]) strip(top,brick,x,.392,.047,.174,.787)
  press.motions.push(t=>{
    const v = ease(.48,.88,t)
    flap.rotation.y = -v*1.558
    lid.rotation.x = -v*pi*.5
    pivot.rotation.y = .287*v
  })
  press.fix(flap,side)
  press.fix(lid,top)
  press.fix(pivot,art)
  press.marker(pivot,0,-.652,1.52,.307)
}

function ship(press:Press) {
  const {pivot,art} = press.hinge(2.861,.923,4.91,.442,.898,true)
  const hull = [[-2.618,1.019],[-1.959,1.019],[-1.81,.89],[1.43,.89],[1.923,1.219],[2.818,1.219],[2.216,.186],[-2.23,.132]]
  card(art,ink,hull,0,.105)
  card(art,vermilion,[[-2.359,.394],[2.37,.415],[2.163,.079],[-2.193,.052]],.093,.047)
  card(art,brass,[[-2.541,.889],[-1.973,.889],[-1.824,.799],[1.426,.799],[1.923,1.132],[2.74,1.132],[2.716,1.079],[1.925,1.079],[1.441,.741],[-1.831,.741],[-1.984,.831],[-2.519,.831]],.083,.031)
  for(let i=0;i<4;i++) circle(art,ivory,1.569+i*.199,.623,.086,.047,.024)
  for(const x of [-1.83,-1.65,-1.47]) circle(art,ivory,x,.62,.087,.04,.024)
  const cabin = group(art,-1.779,.912,-.081)
  strip(cabin,chalk,0,.469,0,.794,1.194)
  strip(cabin,ivory,0,.904,.044,1.08,.449)
  strip(cabin,brick,0,1.187,.061,1.178,.124)
  for (const x of [-.364,-.126,.126,.364]) strip(cabin,blue,x,.933,.092,.14,.194)
  strip(cabin,ink,0,1.504,.006,.045,.684)
  card(cabin,vermilion,[[0,1.86],[.488,1.83],[.406,1.685],[.51,1.543],[0,1.57]],.053)
  for(const x of [-.212,0,.212]) strip(cabin,slate,x,.377,.089,.123,.181)
  const boxes = group(pivot,0,.802,-.146)
  const cargo = new Group()
  for(let i=0;i<5;i++) {
    const container = group(cargo,-.814+(i%3)*.998,.34+Math.floor(i/3)*.588,.019)
    const color=[brick,blue,0xcd914e,0xd3b989,vermilion][i]
    strip(container,color,0,0,0,.961,.556,.056)
    for(let n=0;n<8;n++) strip(container,color,-.383+n*.11,0,.047,.054,.484)
    strip(container,ivory,-.312,.139,.083,.157,.081)
  }
  press.motions.push(t=>{boxes.rotation.x=-.925*(1-ease(.534,.873,t))})
  press.fix(boxes,cargo)
  press.fix(pivot,art)
  press.marker(pivot,2,1.905,.878,.198)
}

function waves(press:Press) {
  for(let i=0;i<3;i++) {
    const {pivot,art} = press.hinge(2.737,1.053+i*.186,5.08,.516+i*.031,.886+i*.038,true)
    const water = new Shape()
    const w = 5.58-i*.292
    water.moveTo(-w/2,-.115)
    water.lineTo(-w/2,.089)
    for(let j=0;j<8;j++) {
      const x = -w/2+j*w/8
      const height = .402-i*.091+.067*Math.sin(i+j*1.55)
      water.bezierCurveTo(x+.286,height-.035,x+.453,height+.031,x+.594,height)
      water.quadraticCurveTo(x+.473,height-.114,x+w/8,.089)
    }
    water.lineTo(w/2,-.096)
    water.closePath()
    card(art,[slate,tide,0xb2c6c4][i],water,0,.048)
    if(i<2) {
      for(const x of [-1.72,-.17,1.25]) {
        card(art,chalk,[[x,.11],[x+.51,.207],[x+.13,.108]],.044,.016)
      }
    }
    press.fix(pivot,art)
  }
}

function reeds(press:Press) {
  for(const [x,z,scale] of [[-4.658,.537,1.11],[-1.058,.957,.73],[5.016,-.124,.77]]) {
    const {pivot,art} = press.hinge(x,z,1.42,.397,.821,true)
    for(let i=-2;i<=2;i++) {
      const leaf = group(art,i*.121,0,.019*Math.abs(i))
      leaf.rotation.z = -i*.37-.138
      const h = scale*(1.31-Math.abs(i)*.21)
      const sprig = new Shape()
      sprig.moveTo(-.023,0)
      sprig.lineTo(.018,h)
      sprig.lineTo(.045,0)
      sprig.closePath()
      card(leaf,blue,sprig,0,.029)
      for(const s of [-1,1]) for(let j=0;j<5;j++) {
        const y = h*(.19+.165*j)
        const w = (.231-j*.021)*scale*s
        const blade = new Shape()
        blade.moveTo(0,y)
        blade.quadraticCurveTo(w*.84,y+.074,w,y+.219)
        blade.quadraticCurveTo(w*.039,y+.179,0,y)
        card(leaf,i%2 ? blue : slate,blade,0,.026)
      }
    }
    press.fix(pivot,art)
  }
}

export function port(press:Press) {
  crate(press)
  ship(press)
  waves(press)
  reeds(press)
}
