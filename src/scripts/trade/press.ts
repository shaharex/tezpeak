import { Group, Object3D, type MeshLambertMaterial } from 'three'
import { ease, grid, group, mount, pi, shade } from './card'
import { surface } from './binding'

export type Fold = (progress: number) => void
export type Press = ReturnType<typeof press>

export function press(book: Group, stock: MeshLambertMaterial) {
  const motions: Fold[] = []
  const anchors: Object3D[] = []
  const targets: Object3D[] = []
  function marker(parent:Group, index:number, x:number, y:number, z:number) {
    anchors[index] = group(parent,x,y,z)
    targets[index] = parent
  }

  // The two legs of a reverse fold have equal length. When the book lies
  // flat they reach forward together. As the crease rises the legs fold
  // against each other, carrying the upright face back to its slot.
  function hinge(x:number, z:number, width:number, start:number, end:number, foreground=false) {
    const pivot = group(book,x,surface(x),z)
    const art = new Group()
    const rest = foreground ? 1.63 : .83+start*1.26
    const length = Math.max(0,(rest-z)/2)
    const layer = (z+3.5)/5
    const contact = shade(book,grid(24,12,(u,v) => {
      const px = x+(u-.5)*(width+.54)
      return [px,surface(px)+.009,z+(v-.5)*.67]
    }),p => {
      const dx = Math.max(0,Math.abs(p.x-x)-width*.42)
      return .41*Math.exp(-dx*dx*13-Math.abs(p.z-z)*12)
    })
    motions.push(t=>{
      // Pull the slot back before raising its face. The common part of
      // the stroke keeps neighbouring cards parallel while still stacked.
      const rise = ease(.139+start*.12,.537+end*.435,t)
      const theta = pi*.5*rise
      const arm = pi*.5*ease(start*.72,end*.87,t)
      const tilt = .103*(1-ease(0,.20,t))*Math.sign(x)
      const closed = 1-rise
      const y = surface(x) + closed*(.749-surface(x)+layer*.386) + x*Math.sin(tilt)
      pivot.rotation.set(theta-pi/2,0,tilt,'ZXY')
      pivot.position.set(x,y,z+2*length*Math.cos(arm))
      pivot.scale.z = .118+.882*rise
      contact.material.opacity = rise
    })
    return {pivot,art}
  }

  function fix(pivot:Group, design:Group) {
    return mount(pivot,stock,design)
  }
  return {hinge,fix,marker,motions,anchors,targets}
}
