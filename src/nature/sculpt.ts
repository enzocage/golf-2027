import type { Vector3 } from 'three'
import { Batch, TAU, random, tint, v, up, type Paint } from '../world/geometry.ts'

export const golden = Math.PI * (3 - Math.sqrt(5))
export function offset(p: Vector3, angle: number, dist: number, rise = 0) {
  return v(p.x + Math.cos(angle) * dist, p.y + rise, p.z + Math.sin(angle) * dist)
}

/** A strip with a pinched midrib. Thickness comes from the two differently lit faces. */
export function leaf(b: Batch, start: Vector3, end: Vector3, width: number, paint: Paint,
                     bend = .55, tip = .48) {
  const d = end.clone().sub(start)
  const across = d.clone().cross(up).normalize().multiplyScalar(width)
  const mid = start.clone().lerp(end, tip)
  mid.y += bend * width
  const l = mid.clone().add(across), r = mid.clone().sub(across)
  mid.y += .37 * width
  b.tri(start, mid, r, paint)
  b.tri(r, mid, end, tint(paint, 1.15))
  b.tri(mid, start, l, tint(paint, .86))
  b.tri(mid, l, end, paint)
}

export type Ring = [center: Vector3, rx: number, rz: number, color: Paint]
export function strata(b: Batch, rings: Ring[], sides: number, twist: number, jitter: number, seed = 93) {
  const rng = random(seed)
  const band = Array.from({length: sides}, () => rng(1-jitter, 1+jitter))
  let before: Vector3[] = []
  rings.forEach(([center, rx, rz, color], i) => {
    const row = band.map((s, j) => {
      const t = TAU * j / sides + i * twist
      return v(center.x + Math.cos(t) * s * rx, center.y, center.z + Math.sin(t) * s * rz)
    })
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides
      if (i === 0) b.tri(row[j], row[k], center, color)
      else b.quad(before[j], row[j], row[k], before[k], tint(color, rng(.94, 1.06)))
      if (i === rings.length - 1) b.tri(center, row[k], row[j], tint(color, 1.09))
    }
    before = row
  })
}

/** A cupped blossom with a triangular crease on every petal. */
export function flower(b: Batch, p: Vector3, r: number, color: Paint, heart: Paint, count = 6, lift = .33, slope = .64) {
  const phase = p.y * 8
  const size = r * Math.min(.61, 2.8 / count)
  for (let j = 0; j < count; j++) {
    const a = j * TAU / count + phase
    const tip = offset(p,a,r,r*(lift-slope*Math.sin(a)))
    const ridge = offset(p,a,r*.6,r*(lift*.26-.6*slope*Math.sin(a)))
    const l = offset(ridge, a + Math.PI/2, size, size*.34)
    const h = offset(ridge, a - Math.PI/2, size, size*.34)
    b.tri(p, l, ridge, color)
    b.tri(p, ridge, h, tint(color,.92))
    b.tri(l, tip, ridge, tint(color,1.1))
    b.tri(ridge, tip, h, color)
  }
  b.blob(p.x,p.y+r*.054,p.z+r*.052,r*.32,r*.25,r*.32,heart,0,.4,-.17)
}

export function grain(s: string) {
  let n = 0
  for (const c of s) n = Math.imul(n, 31) + c.charCodeAt(0)
  return random(n)
}
