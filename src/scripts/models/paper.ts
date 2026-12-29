import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute,
  Group, Mesh, MeshStandardMaterial, Shape, TorusGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const ink = 0x252c37, slate = 0x495461, grey = 0x8c979f, mist = 0xc1c9cb
export const paper = 0xfff7e6, linen = 0xe4d4b8, gold = 0xd4a359, red = 0xcb1e23, wine = 0x8f171c
export const pi = Math.PI
export type Point = [number, number, number]
export type Part = { shape: Group; pin: Point }

export function group(parent: Group, x = 0, y = 0, z = 0) {
  const child = new Group()
  child.position.set(x, y, z)
  parent.add(child)
  return child
}

// Model with small solids, then batch by moving part so a whole roof or
// film reel needs only one draw call. Colour lives in the vertices.
export function solid(parent: Group, geometry: BufferGeometry, color: number, x: number, y: number, z: number) {
  const mesh = new Mesh(geometry, material)
  mesh.userData.color = color
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1 })
export function batch(source: Group) {
  source.updateMatrixWorld()
  const pieces: BufferGeometry[] = []
  source.traverse(child => {
    if (!(child instanceof Mesh)) return
    const part = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry
    part.applyMatrix4(child.matrixWorld)
    part.deleteAttribute('uv')
    const count = part.getAttribute('position').count
    const colors = new Float32Array(3 * count)
    const color = new Color(child.userData.color)
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3)
    part.setAttribute('color', new Float32BufferAttribute(colors, 3))
    pieces.push(part)
  })
  const mesh = new Mesh(mergeGeometries(pieces), material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function box(parent: Group, color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
  return solid(parent, new BoxGeometry(w, h, d), color, x, y, z)
}

export function cylinder(parent: Group, color: number, x: number, y: number, z: number, r: number, h: number, top = r, sides = 32) {
  return solid(parent, new CylinderGeometry(top, r, h, sides), color, x, y, z)
}

export function disk(parent: Group, color: number, x: number, y: number, z: number, r: number, d: number) {
  const wheel = cylinder(parent, color, x, y, z, r, d, r, 56)
  wheel.rotation.x = pi / 2
  return wheel
}

export function ring(parent: Group, color: number, x: number, y: number, z: number, r: number, tube: number) {
  return solid(parent, new TorusGeometry(r, tube, 6, 56), color, x, y, z)
}

export function rod(parent: Group, color: number, start: Point, end: Point, radius: number, taper = 1) {
  const a = new Vector3(...start), b = new Vector3(...end)
  const mid = a.clone().lerp(b, .5)
  const beam = cylinder(parent, color, mid.x, mid.y, mid.z, radius, a.distanceTo(b), radius * taper, 8)
  beam.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize())
  return beam
}

// Extrude the cut outline about its centre plane, leaving a narrow lit edge.
export function cut(parent: Group, color: number, outline: Shape | number[][], depth: number, x = 0, y = 0, z = 0, bevel = .012) {
  let shape: Shape
  if (outline instanceof Shape) shape = outline
  else {
    shape = new Shape()
    shape.moveTo(outline[0][0], outline[0][1])
    for (const [u, v] of outline.slice(1)) shape.lineTo(u, v)
    shape.closePath()
  }
  const geometry = new ExtrudeGeometry(shape, {
    depth, curveSegments: 6, bevelEnabled: bevel > 0, bevelSegments: 1, bevelSize: bevel, bevelThickness: bevel,
  })
  geometry.translate(0, 0, -depth / 2)
  return solid(parent, geometry, color, x, y, z)
}
