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

// A small field of signed coastline distances, sampled once from Blood and
// used solely for shoals and animated foam. It also covers the isolated green.
export function shoreline(e: Engine,h: Hole) {
  const width=320, height=Math.ceil(h.length+140)
  const values = new Uint8Array(width*height)
  for (let z=0; z<height; z++) for (let x=0; x<width; x++) {
    const d=e.land(h.n,x-159.5,z-69.5).inland
    values[z*width+x] = Math.round(T.MathUtils.clamp((4-d)*6,0,255))
  }
  const map=new T.DataTexture(values,width,height,T.RedFormat)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export function sea(e: Engine, h: Hole, sun: Sun) {
  const pal=sun.pal
  const surface=new T.PlaneGeometry(2600,2600,201,201)
  surface.rotateX(-Math.PI/2)
  surface.translate(0,.06,h.length*.5)
  const pos=surface.getAttribute('position')
  // Smaller triangles near the active coast.
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), z=pos.getZ(i)-h.length*.5
    pos.setXYZ(i, x*(.34+.66*Math.abs(x)/1300),.06, z*(.50+.50*Math.abs(z)/1300)+h.length*.5)
  }
  const foam=shoreline(e,h)
  const mat = new T.ShaderMaterial({
    uniforms:{
      t: sun.clock, shore: {value:foam}, size:{value:h.length+140},
      water:{value:pal.sea}, sunDir:{value:pal.sunDir}, sky:{value:pal.horizon},
      gold:{value:pal.part===3 ? 1 : 0},
    },
    vertexShader:`
    varying vec3 point;
    uniform float t;
    void main() {
      point=position;
      point.y+=.14*sin(position.x*.69 + position.z*.22 + t*.94)
              +.12*cos(position.z*.58-position.x*.21-t*1.14);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
    }`,
    fragmentShader:`
      uniform float t,size,gold;
      uniform vec3 water, sky, sunDir;
      uniform sampler2D shore;
      varying vec3 point;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(23.37,79.18))) * 8433.16); }
      void main() {
        vec3 p=vec3(point.x,point.y,-point.z);
        vec3 v=normalize(cameraPosition-p);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        if(n.y<0.) n=-n;
        vec2 uv=point.xz;
        vec2 st=(uv+vec2(160.,70.))/vec2(320.,size);
        float d=texture2D(shore,st).r * 42.5-4.;
        if(any(lessThan(st,vec2(.001)))||any(greaterThan(st,vec2(.999)))) d=42.;
        float shallow=1.-smoothstep(0.,24.,d);
        float facet=dot(n,normalize(vec3(.64,.5,.5)));
        vec3 deep=water*vec3(.39,.75,.98);
        vec3 light=mix(vec3(.09,.89,.73),vec3(.59,.71,.67),gold);
        vec3 color=mix(deep,water,.19+.42*clamp(v.y*3.,0.,1.));
        color=mix(color,light,.79*shallow);
        color*=1.+(facet-.52)*1.03;
        float flicker=sin(uv.x*1.9+t+sin(uv.y*.8))*.2+sin(uv.y*1.5-t)*.2;
        float breaker=1.-smoothstep(.42,.95,d+.1 +flicker+.33*sin(t*1.5-uv.y));
        breaker += .75 * (1.-smoothstep(.08,.22,abs(d-1.6-.62*sin(t*1.5)+flicker)));
        color=mix(color,vec3(.9,1.,.98),clamp(breaker,0.,1.)*.95);
        vec3 halfV=normalize(sunDir+v);
        float gleam=pow(max(0.,dot(n,halfV)),130.);
        vec2 tile=uv*vec2(.48,2.17)+vec2(.25*t+sin(uv.y*.73),.16*t+.45*sin(uv.x*.67+uv.y));
        float star=smoothstep(.953,.999,hash(floor(tile)))*(1.-smoothstep(.07,.46,length(fract(tile)-.5)));
        color+=vec3(1.,.92,.67)*(gleam*.9+star*(.32+.67*gleam));
        color=mix(color,sky,.52*smoothstep(390.,1620.,distance(cameraPosition,p)));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
  return new T.Mesh(surface,mat)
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
