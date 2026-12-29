import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial,
  MeshBasicMaterial, Shape, Vector3,
} from 'three'
import { batch, box, cut, group, solid } from '../models/paper'

export const chalk = 0xfff6dc, ivory = 0xf2e4c9, linen = 0xd9c39e, kraft = 0xc0915e, brass = 0xd6a456
export const ink = 0x1d2b36, blue = 0x314c5b, slate = 0x496776, tide = 0x76939a, haze = 0xacbbba
export const vermilion = 0xc22d23, brick = 0xa63625, wine = 0x752723
export const pi = Math.PI
export const ease = (a: number, b: number, value: number) => {
  const u = Math.max(0,Math.min(1,(value-a)/(b-a)))
  return u*u*(3-2*u)
}

// One matte stock for the pages and cut-outs. Fine, object-space fibres stay
// attached to the card as it moves. No image maps or generated illustrations.
export function stock() {
  const mat = new MeshLambertMaterial({ vertexColors:true, side:DoubleSide })
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 fibre;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      fibre = position;
    `)
    shader.fragmentShader = `
      varying vec3 fibre;
      float fleck(vec3 p) {
        p = fract(p * vec3(0.1031, 0.11369, 0.13787));
        p += dot(p, p.yzx + 19.19);
        return fract((p.x + p.y) * p.z) - 0.5;
      }
    ` + shader.fragmentShader.replace('#include <dithering_fragment>', `
      #include <dithering_fragment>
      float grain = fleck(floor(fibre * 93.0)) * 0.033
                  + fleck(floor(fibre * vec3(14.0,50.0,46.0))) * 0.015
                  + fleck(floor(fibre * 6.2)) * 0.006;
      gl_FragColor.rgb += vec3(grain);
    `)
  }
  return mat
}

// Freeze decorative layers together. Each hinge can then move its own card
// with one draw call, including all the tiny relief details on the face.
export function mount(parent: Group, material: MeshLambertMaterial, design: Group) {
  const sheet = batch(design)
  const piece = new Mesh(sheet.geometry, material)
  piece.castShadow = piece.receiveShadow = true
  parent.add(piece)
  return piece
}

export type Outline = Shape | number[][]
export function card(parent: Group, color: number, outline: Outline, z = 0, depth = .045) {
  return cut(parent,color,outline,depth,0,0,z,Math.min(depth*.23,.008))
}
export function strip(parent: Group, color: number, x: number, y: number, z: number, w: number, h: number, d = .034) {
  return box(parent,color,x,y,z,w,h,d)
}
export function circle(parent: Group, color: number, x: number, y: number, z: number, r: number, d = .035) {
  const disc = new Shape()
  const steps = r>.5 ? 80 : 28
  disc.moveTo(x+r,y)
  for(let i=1;i<steps;i++) {
    const a=i*2*pi/steps
    disc.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))
  }
  disc.closePath()
  return card(parent,color,disc,z,d)
}
export function beam(parent: Group, color: number, ax: number, ay: number, bx: number, by: number, z: number, width: number) {
  const bar = strip(parent,color,(ax+bx)*.5,(ay+by)*.5,z,Math.hypot(bx-ax,by-ay),width)
  bar.rotation.z = Math.atan2(by-ay,bx-ax)
}

// A folded sheet described by a rectangular mesh. Used for the binding,
// the curved pages, and the shallow bends in the paper architecture.
export function grid(cols: number, rows: number, point: (u:number,v:number) => number[]) {
  const vertices: number[] = [], indices: number[] = []
  for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
    vertices.push(...point(i/cols,j/rows))
    const k = j*(cols+1)+i
    if (i<cols && j<rows) indices.push(k,k+1,k+cols+1, k+1,k+cols+2,k+cols+1)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Soft occlusion at contact points supplements the moving key-light shadows.
// Alpha is a vertex attribute, including where the strip follows a curved page.
export function shade(parent: Group, geo: BufferGeometry, alpha:(p: Vector3)=>number) {
  const positions = geo.getAttribute('position')
  const colors: number[] = []
  const p = new Vector3()
  for (let i=0;i<positions.count;i++) colors.push(1,1,1,alpha(p.fromBufferAttribute(positions,i)))
  geo.setAttribute('color',new Float32BufferAttribute(colors,4))
  const material = new MeshBasicMaterial({
    color: new Color(0x422818), vertexColors:true, transparent:true, depthWrite:false, side:DoubleSide,
  })
  const mesh = new Mesh(geo,material)
  parent.add(mesh)
  return mesh
}

export { solid, group }
