import * as T from 'three'
import Delaunator from 'delaunator'
import { Engine, Lie, type Hole, type Land } from '../engine'
import { Batch, random, tint, up, v } from './geometry'
import type { Sun } from './sun'

type Vertex = Land & { pos: T.Vector3; normal: T.Vector3 }

/** One triangulation for the entire hole. Denser rings replace the coarse
 * grid at the shore, on the green and within a few steps of the player. */
export function fairway(e: Engine, h: Hole, sun: Sun) {
  const rng = random(h.n * 7851)
  const pal = sun.pal
  const mesh = new Batch()
  const vertices: Vertex[] = []
  const coords: number[] = []
  const add = (x: number, z: number, land?: Land) => {
    const g = land ?? e.land(h.n,x,z)
    coords.push(x,z)
    vertices.push({ ...g, pos: v(x, g.y, z), normal: v() })
  }

  for (let z = -60; z < h.length + 62; z += 3.8) {
    for (let x = -162; x <= 162; x += 3.8) {
      const px = x+rng(-1.3,1.3), pz = z+rng(-1.3,1.3)
      const g = e.land(h.n,px,pz)
      if (g.inland < -10) continue
      add(px,pz,g)
      const green = Math.hypot(x,z-h.length)
      const tee = Math.hypot(x,z)
      const refine = tee < 11 || green < h.radius+5 ? 7 :
        (g.inland < 8 || g.lie === Lie.sand || g.lie === Lie.stone) ? 4 :
        Math.abs(Math.abs(g.lateral) - e.width(h.n,z)) < 6 || tee < 21 || green < 33 ? 3 : 1
      if (refine === 1) continue
      const step = 3.8 / refine
      for (let i=0; i<refine; i++) for (let j=0; j<refine; j++) {
        add(x + (i + rng(0.16,0.84)) * step, z + (j + rng(0.16,0.84)) * step)
      }
    }
  }

  const tri = new Delaunator(coords).triangles
  const axis = v(), ab = v(), ac = v()
  for (let i=0; i<tri.length; i+=3) {
    const a=vertices[tri[i]], b=vertices[tri[i+1]], c=vertices[tri[i+2]]
    axis.crossVectors(ab.subVectors(b.pos,a.pos),ac.subVectors(c.pos,a.pos)).normalize()
    if (axis.y < 0) axis.negate()
    a.normal.add(axis)
    b.normal.add(axis)
    c.normal.add(axis)
  }
  vertices.forEach(p => p.normal.normalize())
  const soft = v()
  const tea = pal.green.clone().lerp(pal.fairway, .54)
  const herb = pal.rough.clone().lerp(new T.Color(0x567c57),.47)
  const redRock = pal.stone.clone().lerp(new T.Color(0xc78263),.4)
  for (let i=0; i<tri.length; i+=3) {
    const a=vertices[tri[i]], b=vertices[tri[i+1]], c=vertices[tri[i+2]]
    if (Math.max(a.y,b.y,c.y) < -0.5) continue
    const x=(a.pos.x+b.pos.x+c.pos.x)/3, z=(a.pos.z+b.pos.z+c.pos.z)/3
    const g=e.land(h.n,x,z)
    axis.crossVectors(ab.subVectors(b.pos,a.pos),ac.subVectors(c.pos,a.pos)).normalize()
    const flip = axis.y < 0
    if (flip) axis.negate()
    const rock = g.lie === Lie.stone || g.lie === Lie.water || axis.y < .48
    const green = g.lie === Lie.green
    const base = rock ? (g.y < 2.8 ? redRock : pal.stone)
      : green ? pal.green : g.lie === Lie.tee ? tea : g.lie === Lie.fairway ? pal.fairway
      : g.lie === Lie.sand ? pal.sand : g.lie === Lie.lavender ? herb : pal.rough
    // Gentle stripes wrap the dogleg. Across the cup they give way to
    // much smaller unblended facets to make breaks legible at sunset.
    const mowing = g.lie === Lie.fairway ? Math.cos((z+g.lateral*.28)*.39)*.044 : 0
    const scatter = rock ? .105 : green ? .024 : .053
    const color=tint(base,1 + mowing + rng(-scatter, scatter))
    if (rock && axis.y < .66) color.lerp(pal.shadow, rng(.08,.31))
    for (const pt of flip ? [a,c,b] : [a,b,c]) {
      soft.copy(axis).lerp(pt.normal,green ? 0 : rock ? .14 : .30).normalize()
      mesh.vertex(pt.pos.x,pt.pos.y,pt.pos.z,soft,color)
    }
  }
  return mesh.mesh(sun.field, false)
}

/** Thin translucent discs anchor the actors even when they leave the
 * directional shadow frustum. Tilt to match the actual local slope. */
export function contact(rx: number, rz: number, opacity: number) {
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide,
    uniforms:{ strength:{value:opacity} },
    vertexShader:`varying vec2 p;
      void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float strength;
      void main(){
        gl_FragColor=vec4(.023,.037,.119,strength*(1.-smoothstep(.07,.5,length(p))));
        #include <colorspace_fragment>
      }`,
  })
  const geo=new T.PlaneGeometry(rx*2,rz*2)
  geo.rotateX(-Math.PI/2)
  const shadow=new T.Mesh(geo,mat)
  shadow.renderOrder=2
  return shadow
}

export function anchor(shadow: T.Mesh, e: Engine, h: Hole, x: number, z: number, lift=.019) {
  const slope=e.slope(h.n,x,z)
  shadow.position.set(x,e.land(h.n,x,z).y+lift,z)
  shadow.quaternion.setFromUnitVectors(up,v(-slope.x,1,-slope.z).normalize())
}
