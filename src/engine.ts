/** Typed boundary of the Blood library. Physics coordinates run down +Z.
 * Three.js negates Z only when it constructs a world-space point. */
export type Point = { x: number; z: number }
export type Position = Point & { y: number }
export type Land = { y: number; lie: number; inland: number; lateral: number }
export type Fixture = Position & { kind: number; height: number; rx: number; rz: number }
export type Hole = {
  n: number; par: number; length: number; tee: number; pin: number; wx: number; wz: number
  bend: number; width: number; radius: number
}
export type Swing = {
  club: number; power: number; aim: number; timing: number; path: number
  curve: number; loft: number; range: number
}
export const straight = (club = 0): Swing =>
  ({ club, power: 1, aim: 0, timing: 0, path: 0, curve: 0, loft: 0, range: 24 })

export const Lie = { water: 0, tee: 1, fairway: 2, green: 3, rough: 4, sand: 5, lavender: 6, stone: 7 }
export const FixtureKind = { cypress: 1, olive: 2, pine: 3, wall: 4, arcade: 5, arch: 6, mill: 7, light: 8 }
export const Hit = { bounce: 1, tree: 2, wall: 3, lip: 4, water: 5, cup: 6 }
export const PUTTER = 10
export const HZ = 60
export const FRAME = 6
export const HEADER = 16
const SIZE = HEADER + FRAME * (24 * HZ + 1)

export type Shot = {
  end: Position; lie: number; holed: boolean; water: boolean; carry: number
  peak: number; air: number; lateral: number; lip: boolean; contact: number
  flaw: number; time: number; drop: Point; frames: Float64Array
}

type Api = { memory: WebAssembly.Memory; __wasm_call_ctors?: () => void; blood_alloc: (bytes: number, align: number) => number }
  & Record<`mare_${string}`, (...args: number[]) => number>

export async function loadEngine(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Das Spielmodul konnte nicht geladen werden.')
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer())
  return new Engine(instance)
}

export class Engine {
  private api: Api
  private ptr: number
  private values: Float64Array
  readonly carries: number[]

  constructor(instance: WebAssembly.Instance) {
    this.api = instance.exports as unknown as Api
    this.api.__wasm_call_ctors?.()
    this.ptr = this.api.blood_alloc(SIZE * 8, 16) >>> 0
    if (!this.ptr) throw new Error('WebAssembly-Speicher fehlt.')
    this.values = new Float64Array(this.api.memory.buffer, this.ptr, SIZE)
    this.carries = Array.from({ length: 11 }, (_, i) => this.api.mare_carry(i))
  }

  // One scratch region per instance. Refresh after memory.grow and copy only
  // completed trajectories that must outlive the next call.
  private data() {
    if (!this.values.byteLength) this.values = new Float64Array(this.api.memory.buffer, this.ptr, SIZE)
    return this.values
  }

  hole(n: number): Hole {
    this.api.mare_hole(n, this.ptr, SIZE)
    const [par, length, tee, pin, wx, wz, bend, width, radius] = this.data()
    return { n, par, length, tee, pin, wx, wz, bend, width, radius }
  }
  land(n: number, x: number, z: number): Land {
    this.api.mare_land(n, x, z, this.ptr, SIZE)
    const d = this.data()
    return { y: d[0], lie: d[1], inland: d[2], lateral: d[3] }
  }
  route(n: number, z: number) { return this.api.mare_route(n, z) }
  ruin(x: number, upper: boolean) { return this.api.mare_ruin(x, +upper) }
  width(n: number, z: number) { return this.api.mare_width(n, z) }
  slope(n: number, x: number, z: number): Point {
    this.api.mare_slope(n, x, z, this.ptr, SIZE)
    return { x: this.data()[0], z: this.data()[1] }
  }
  objects(n: number): Fixture[] {
    const count = this.api.mare_objects(n, this.ptr, SIZE)
    const data = this.data()
    return Array.from({ length: count }, (_, i) => {
      const [kind, x, z, y, height, rx, rz] = data.subarray(i * 7, i * 7 + 7)
      return { kind, x, z, y, height, rx, rz }
    })
  }
  private plan(): Swing {
    const [club, power, aim, range, curve, loft, path, timing] = this.data()
    return { club, power, aim, range, curve, loft, path, timing }
  }
  suggest(n: number, p: Point, wanted = -1): Swing {
    this.api.mare_suggest(n,p.x,p.z,wanted,this.ptr,SIZE)
    return this.plan()
  }
  rival(n:number,p:Point,skill:number,seed:number,trailing=false): Swing {
    this.api.mare_rival(n,p.x,p.z,skill,seed>>>0,+trailing,this.ptr,SIZE)
    return this.plan()
  }
  input(length: number, across: number, elapsed: number, putting: boolean) {
    this.api.mare_swing(length,across,elapsed,+putting,this.ptr,SIZE)
    const [power,timing,path] = this.data()
    return {power,timing,path}
  }
  backswing(seconds:number) { return this.api.mare_backswing(seconds) }
  contact(power:number) { return this.api.mare_contact(power) }
  strokes(n:number,before:number,water:boolean) { return this.api.mare_score(n,before,+water) }
  shoot(n: number, { x, z }: Point, s: Swing, trace = true): Shot {
    const count = this.api.mare_shot(n, x, z, s.club, s.power, s.aim, s.timing, s.path, s.curve,
      s.loft, s.range, this.ptr, trace ? SIZE : HEADER)
    const d = this.data()
    return {
      end: { x: d[0], y: d[1], z: d[2] }, lie: d[3], holed: !!d[4], water: !!d[5],
      carry: d[6], peak: d[7], air: d[8], lateral: d[9], lip: !!d[10], contact: d[11],
      flaw: d[12], time: d[13], drop: { x: d[14], z: d[15] },
      frames: d.slice(HEADER, trace ? HEADER + count * FRAME : HEADER),
    }
  }
}
