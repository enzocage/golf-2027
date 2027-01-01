import * as T from 'three'

export const TAU = Math.PI * 2
export const rad = Math.PI / 180
export const up = new T.Vector3(0, 1, 0)
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const clamp = T.MathUtils.clamp
export const lerp = T.MathUtils.lerp
export const smooth = T.MathUtils.smoothstep
export const tint = (color: T.ColorRepresentation, amount: number) => new T.Color(color).multiplyScalar(amount)
export type Paint = T.ColorRepresentation

// Stable art direction: camera motion, game input and frame rate never affect
// placement. Physical objects are supplied separately by Blood.
export function random(seed: number) {
  return (lo = 0, hi = 1) => {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0
    return lo + seed / 0x100000000 * (hi - lo)
  }
}

const primitive = new Map<string, T.BufferGeometry>()
function cached(name: string, create: () => T.BufferGeometry) {
  let shape = primitive.get(name)
  if (!shape) {
    const raw = create()
    shape = raw.index ? raw.toNonIndexed() : raw
    primitive.set(name, shape)
  }
  return shape
}
const box = cached('box', () => new T.BoxGeometry())
const p = v(), n = v(), normal = new T.Matrix3()
const a = v(), b = v(), matrix = new T.Matrix4(), q = new T.Quaternion(), zero = new T.Quaternion()
const euler = new T.Euler()
const pigment = new T.Color()

/** Combine hand-built shapes by material. No draw call per tree or blade. */
export class Batch {
  pos: number[] = []
  norm: number[] = []
  col: number[] = []

  vertex(x: number, y: number, z: number, axis: T.Vector3, color: T.Color, light = 1) {
    this.pos.push(x, y, z)
    this.norm.push(axis.x, axis.y, axis.z)
    this.col.push(color.r * light, color.g * light, color.b * light)
  }

  tri(a0: T.Vector3, a1: T.Vector3, a2: T.Vector3, color: Paint) {
    n.crossVectors(a.subVectors(a1, a0), b.subVectors(a2, a0)).normalize()
    pigment.set(color)
    this.vertex(a0.x, a0.y, a0.z, n, pigment)
    this.vertex(a1.x, a1.y, a1.z, n, pigment)
    this.vertex(a2.x, a2.y, a2.z, n, pigment)
  }
  quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, color: Paint) {
    this.tri(a, b, d, color)
    this.tri(b, c, d, color)
  }

  shape(geo: T.BufferGeometry, at: T.Vector3, scale: T.Vector3, rot: T.Quaternion, color: Paint, round = 0, occlusion = 0) {
    const x = geo.getAttribute('position'), dir = geo.getAttribute('normal')
    matrix.compose(at, rot, scale)
    normal.getNormalMatrix(matrix)
    pigment.set(color)
    for (let i = 0; i < x.count; i++) {
      p.fromBufferAttribute(x, i)
      n.fromBufferAttribute(dir, i)
      if (round) n.lerp(p, round)
      const value = 1 - occlusion * (1 - p.y) * 0.5
      p.applyMatrix4(matrix)
      n.applyNormalMatrix(normal)
      this.vertex(p.x, p.y, p.z, n, pigment, value)
    }
  }

  blob(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: Paint,
       detail = 1, round = 0.53, tilt = 0, ao = 0.12) {
    const geo = cached('ico' + detail, () => {
      const ico = new T.IcosahedronGeometry(1, detail)
      ico.computeVertexNormals()
      return ico
    })
    this.shape(geo, v(x, y, z), v(rx, ry, rz), q.setFromEuler(euler.set(0.13, (x + z) * 1.77, tilt, 'ZXY')), color, round, ao)
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: Paint, yaw = 0, roll = 0, pitch = 0) {
    this.shape(box, v(x, y, z), v(w, h, d), q.setFromEuler(euler.set(pitch, yaw, roll, 'YXZ')), color)
  }

  rod(start: T.Vector3, end: T.Vector3, r: number, top: number, color: Paint, sides = 8) {
    const axis = end.clone().sub(start)
    const length = axis.length()
    if (length < 0.00001 || r <= 0) return
    const ratio = Math.round(top / r * 100) / 100
    const geo = cached('c' + sides + '/' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, sides))
    const rot = q.setFromUnitVectors(up, axis.normalize())
    this.shape(geo, start.clone().lerp(end, 0.5), v(r, length, r), rot, color)
  }

  post(x: number, y: number, z: number, height: number, r: number, top: number, color: Paint, sides = 10) {
    this.rod(v(x,y,z), v(x,y+height,z), r, top, color, sides)
  }

  add(other: Batch, at: T.Vector3, yaw = 0, scale = 1) {
    const geo = other.geometry()
    const pos = geo.getAttribute('position'), color = geo.getAttribute('color'), norm = geo.getAttribute('normal')
    const r = yaw ? q.setFromAxisAngle(up, yaw) : zero
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).multiplyScalar(scale).applyQuaternion(r).add(at)
      n.fromBufferAttribute(norm, i).applyQuaternion(r)
      this.vertex(p.x, p.y, p.z, n, pigment.fromBufferAttribute(color, i))
    }
    geo.dispose()
  }

  geometry() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    return geo
  }

  mesh(material: T.Material, casts = true, receives = true) {
    const mesh = new T.Mesh(this.geometry(), material)
    mesh.castShadow = casts
    mesh.receiveShadow = receives
    return mesh
  }
}

export function destroy(group: T.Object3D) {
  const materials = new Set<T.Material>()
  const geometry = new Set<T.BufferGeometry>()
  group.traverse(o => {
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
      geometry.add(o.geometry)
      if (Array.isArray(o.material)) o.material.forEach(m => materials.add(m))
      else materials.add(o.material)
      if (o instanceof T.InstancedMesh) o.dispose()
      if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
    }
    if (o instanceof T.DirectionalLight) o.shadow.dispose()
    if (o instanceof T.Sprite) materials.add(o.material)
  })
  for (const g of geometry) g.dispose()
  for (const m of materials) {
    if ('map' in m && m.map instanceof T.Texture) m.map.dispose()
    if (m instanceof T.ShaderMaterial) {
      for (const u of Object.values(m.uniforms)) if (u.value instanceof T.Texture) u.value.dispose()
    }
    m.dispose()
  }
  group.removeFromParent()
  group.clear()
}
