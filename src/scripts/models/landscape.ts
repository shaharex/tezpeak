import { Group, Shape } from 'three'
import { box, cut, cylinder, disk, gold, grey, group, ink, linen, mist, paper, pi, red, ring, rod, slate, wine } from './paper'

export function island(water: boolean) {
  const base = new Group()
  const outline = new Shape()
  outline.moveTo(-4.38, 0)
  outline.bezierCurveTo(-4.38, 2.15, -2.9, 2.9, 0, 2.9)
  outline.bezierCurveTo(2.9, 2.9, 4.38, 2.15, 4.38, 0)
  outline.bezierCurveTo(4.38, -2.1, 2.65, -3.1, 0, -3.1)
  outline.bezierCurveTo(-2.65, -3.1, -4.38, -2.1, -4.38, 0)
  const layers = [linen, paper, wine, red, linen, water ? 0x9fb8bf : paper]
  layers.forEach((color, i) => {
    const layer = cut(base, color, outline, .061, 0, -.41 + i * .075, 0, .008)
    layer.rotation.x = -pi / 2
    layer.scale.setScalar(1 - i * .012)
  })
  return base
}

// Several upright paper folds make the ridge. Each facet faces a different
// direction so that the backdrop has depth even in the gaps between peaks.
function peak(root: Group, x: number, z: number, w: number, h: number, color: number) {
  const hill = group(root, x, 0, z)
  hill.scale.set(w, h, w)
  const ridge = [[-.96,0],[-.67,.31],[-.54,.37],[-.33,.73],[-.22,.76],[-.11,.94],[.01,1],[.16,.85],[.23,.67],[.34,.64],[.53,.3],[.7,.25],[.91,0]]
  cut(hill, color, ridge, .07, 0, 0, 0, .004)
  cut(hill, color, [[-.12,0],[.01,.995],[.16,.85],[.23,.67],[.34,.64],[.7,0]], .04, 0, 0, .055, .003).rotation.y = -.29
  cut(hill, color, [[-.52,0],[-.14,.65],[.008,.99],[-.03,.52],[.24,0]], .04, 0, 0, .12, .003).rotation.y = .33
}

function cloud(root: Group, x: number, y: number, z: number, size: number) {
  const cloud = new Shape()
  cloud.moveTo(-1,0)
  cloud.bezierCurveTo(-.92,.12,-.7,.02,-.52,.17)
  cloud.bezierCurveTo(-.44,.27,-.36,.34,-.22,.29)
  cloud.bezierCurveTo(-.1,.7,.4,.65,.44,.31)
  cloud.bezierCurveTo(.72,.44,.73,.12,.95,.12)
  cloud.bezierCurveTo(1.22,.12,1.3,0,1,0)
  cloud.closePath()
  cut(root, paper, cloud, .07, x,y,z).scale.setScalar(size)
  box(root, linen, x-.44*size,y-.09*size,z,1.8*size,.024,.03)
}

export function hills() {
  const back = new Group()
  disk(back, red, -2.96, 4.53, -2.64, 1.21, .1)
  ring(back, gold, -2.96, 4.53, -2.64, 1.32, .013)
  peak(back, 1.35, -2.32, 2.1, 4.61, 0xd3d5ce)
  peak(back, 2.43, -2.11, 1.65, 5.05, mist)
  peak(back, 3.15, -1.7, 1.42, 3.69, grey)
  peak(back, .64, -1.95, 2.25, 3.45, grey)
  peak(back, -2.47, -1.99, 1.62, 3.6, mist)
  peak(back, -3.21, -1.54, 1.29, 2.72, grey)
  cloud(back, -3.23, 3.98, -1.97, 1.19)
  cloud(back, 2.64, 3.56, -1.17, 1.15)
  cloud(back, 1.22, 4.76, -1.75, .67)
  for (const [x,y,s] of [[-.85,5.3,.91],[-1.54,4.97,.7],[-.24,5.66,.59]]) {
    cut(back, ink, [[-.42,.15],[-.18,.12],[0,0],[.2,.13],[.41,.15],[.21,.07],[.02,-.075],[-.16,.06]], .046, x,y,-2.2,.005).scale.setScalar(s)
  }
  return back
}

export function pine(parent: Group, x: number, y: number, z: number, height: number) {
  const tree = group(parent,x,y,z)
  tree.scale.setScalar(height)
  rod(tree, ink, [0,0,0],[-.048,.42,0],.046,.72)
  rod(tree, ink, [-.048,.42,0],[.048,.88,0],.034,.29)
  for (const [dx,dy,r] of [[-.21,.46,.21],[.21,.57,.19],[-.13,.7,.175],[.066,.88,.2]]) {
    rod(tree, ink, [0,dy-.19,0],[dx,dy,0],.02,.5)
    for (let i=0; i<3; i++) {
      const leaf = cylinder(tree, i === 2 ? slate : ink, dx+(i-1)*r*.53,dy+(i===1?.043:0),0,r*.78,.12,.037,9)
      leaf.scale.z = .78
    }
  }
}

export function grove() {
  const root = new Group()
  pine(root, -3.36, 0, -.37, 2.37)
  pine(root, -3.84, 0, .36, 1.28)
  pine(root, 3.4, 0, -.45, 2.18)
  pine(root, 3.88, 0, .14, 1.1)
  return root
}
