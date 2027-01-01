import * as T from 'three'
import { coat } from './caddie/coat.ts'
import { lerp, v } from './geometry.ts'
import type { Hole } from '../engine'

const pigments = [
  [0x8fcbe6,0xfbe3d0,0x5fc0c4,0xa9d08a,0xc4e3a0,0xf7e3bc,0xfff6e8,0x9aa8d4],
  [0x4fb0e0,0xcfedf2,0x2fb5be,0x9ccb62,0xbfe07f,0xfbe6ae,0xfffbf0,0x7fa0cf],
  [0x5aa6d6,0xfbe2b4,0x3fa9b8,0xa8c45a,0xcbdd78,0xf8d899,0xfff0d2,0x8a8fc6],
  [0x8fa0d8,0xffc38f,0x5fa3bc,0xc2b856,0xddd274,0xffcb88,0xffe0b5,0x9a86be],
]
export const ink = 0x2e3a5c, coral = 0xff6f59, gold = 0xffc93c, cream = 0xfff8e9

export function palette(n: number) {
  const part = n <= 5 ? 0 : n <= 10 ? 1 : n <= 15 ? 2 : 3
  const [sky,horizon,sea,fairway,green,sand,stone,shadow] = pigments[part].map(c => new T.Color(c))
  const rough = new T.Color([0x72b95c,0x6da54a,0x87a34a,0xa59948][part])
  // A soft progression within each chapter, warmest on the way home.
  const k = (n - 1) / 17
  const altitude = 0.34 + 0.95 * Math.sin(Math.PI * k)
  const lightDir = v(n <= 10 ? -0.83 : 0.83, altitude, -0.61).normalize()
  const sunDir = v((n <= 10 ? -1 : 1) * 0.225, altitude * 0.205, -1).normalize()
  const fog = new T.Color([0xffeada,0xd7f0f3,0xffe5bf,0xffc892][part]).lerp(sky, 0.21)
  return { sky, horizon, sea, fairway, rough, green, sand, stone, shadow, part, lightDir, sunDir, fog, k }
}
export type Palette = ReturnType<typeof palette>

export class Sun {
  pal: Palette
  key: T.DirectionalLight
  solid: T.MeshLambertMaterial
  actor: T.MeshLambertMaterial
  fur=coat()
  canopy: T.MeshLambertMaterial
  field: T.MeshLambertMaterial
  grass: T.MeshLambertMaterial
  foliage: T.MeshLambertMaterial
  unlit: T.MeshBasicMaterial
  clock = { value: 0 }
  wind: T.Vector2
  flow: T.Vector2
  drift=new T.Vector2()
  travel={value:0}
  private last?:number

  constructor(scene: T.Scene, h: Hole) {
    const pal = this.pal = palette(h.n)
    this.wind = new T.Vector2(h.wx, h.wz)
    this.flow = this.wind.clone()
    const evening = pal.part === 3
    scene.background = pal.horizon
    scene.fog = new T.FogExp2(pal.fog, 0.00160)
    scene.add(new T.HemisphereLight(evening ? 0xffebfc : 0xe0edff, evening ? 0xe3acd5 : 0xacb9e8, evening ? 1.48 : 1.52))
    this.key = new T.DirectionalLight([0xfff2d4,0xfff9e6,0xffe4ae,0xffc582][pal.part],
      lerp(4.40, 2.77, pal.lightDir.y))
    this.key.castShadow = true
    const shadow = this.key.shadow
    shadow.mapSize.set(2048,2048)
    shadow.normalBias = 0.038
    shadow.bias = -0.00019
    shadow.radius = 1.65
    shadow.camera.near = 1
    shadow.camera.far = 320
    scene.add(this.key, this.key.target)
    this.focus(0, h.tee, 16, 44)
    this.solid = this.shade('solid')
    this.actor = this.shade('actor')
    this.canopy = this.shade('canopy')
    this.field = this.shade('field')
    this.grass = this.shade('grass')
    this.foliage = this.shade('foliage')
    this.unlit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  }

  tick(time:number){
    const dt=this.last===undefined?0:Math.min(.4,Math.max(-.4,time-this.last))
    this.last=this.clock.value=time
    this.drift.addScaledVector(this.wind,dt)
    this.travel.value+=dt*this.wind.length()
  }

  focus(x: number, y: number, z: number, span: number) {
    const c = this.key.shadow.camera
    if (c.right !== span) {
      c.left = c.bottom = -span
      c.right = c.top = span
      c.updateProjectionMatrix()
    }
    const p = this.key.target.position.set(x, y, -z)
    this.key.position.copy(p).addScaledVector(this.pal.lightDir, 153)
  }

  private shade(kind: 'solid' | 'actor' | 'canopy' | 'field' | 'grass' | 'foliage') {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    material.customProgramCacheKey = () => 'marea-' + kind
    material.onBeforeCompile = shader => {
      shader.uniforms.uTime = this.clock
      shader.uniforms.uDrift = { value:this.drift }
      shader.uniforms.uTravel = this.travel
      shader.uniforms.uWind = { value: this.wind }
      shader.uniforms.uShadow = { value: this.pal.shadow }
      const code = 'uniform float uTime, uTravel; uniform vec2 uWind, uDrift; varying vec3 vIsland;\n'
      shader.vertexShader = code + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vIsland = position;
        ${kind === 'foliage' ? `
        #ifdef USE_INSTANCING
          vec3 center=instanceMatrix[3].xyz;
          float speed=length(uWind);
          vec2 dir=uWind/max(.01,speed);
          float gustPower=min(2.84,.49*sqrt(speed)+.021*speed);
          float beat=uTime+uTravel*.037;
          float drift=sin(dot(center.xz,dir)*.53-beat*1.91)+.42*cos(center.y*.34-beat*3.15);
          float leaf=sin(position.x*21.+center.z+beat*3.1)*.26;
          float size=length(instanceMatrix[1].xyz);
          float give=mix(.081,.012,smoothstep(.57,3.8,size));
          vec2 localDir=vec2(dot(dir,instanceMatrix[0].xz),dot(dir,instanceMatrix[2].xz))/max(.001,length(instanceMatrix[0].xz));
          transformed.xz+=localDir*give*gustPower*(leaf+drift*.78+.23+speed*.029)*position.y*position.y;
        #endif
        ` : ''}
        ${kind === 'canopy' || kind === 'grass' ? `
          float speed=length(uWind);
          vec2 dir=uWind/max(.01,speed);
          float gustPower=min(2.84,.49*sqrt(speed)+.021*speed);
          float beat=uTime+uTravel*.037;
          float gust = sin(dot(position.xz,dir)*.53-beat*1.91) * .64
                   + sin(position.x*.13 + position.z*.08 - beat*1.77) * .46;
          transformed.xz += dir*gustPower * (gust+.034*speed) * ${kind === 'grass' ? '.052' : '.099'};
        ` : ''}
      `)
      shader.fragmentShader = code + 'uniform vec3 uShadow;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
        ${kind === 'actor' ? `
        outgoingLight += diffuseColor.rgb * vec3(.34,.255,.19) * (1.-.54*max(0.,-normal.y));
        ` : ''}
        float shade = 1.0 - smoothstep(.025,.28,length(reflectedLight.directDiffuse));
        outgoingLight += uShadow * (.027 + .077 * shade);
        ${kind === 'canopy' || kind==='foliage' ? `
          float rim = pow(1.0 - max(0.0,dot(normalize(vViewPosition),normal)), 2.7);
          outgoingLight += vec3(.115,.12,.028) * rim;
        ` : ''}
        ${kind === 'field' ? `
          vec2 uv = vIsland.xz - (vec2(.12,.05)*uTime + uDrift * .36);
          float drift = sin(uv.x * .071 + uv.y * .062) + sin(uv.x * .107 - uv.y * .037)+
            .25*sin(uv.y*.19+uv.x*.18);
          outgoingLight = mix(outgoingLight,outgoingLight*vec3(.765,.844,.987),smoothstep(.87,1.74,drift));
          float ripple = sin(dot(uv,uWind/max(.01,length(uWind)))*.68 + sin(uv.y*.43)*.45 - uTravel*.21);
          outgoingLight += vec3(.035,.035,.01)*smoothstep(.72,1.,ripple)*min(1.0,length(uWind)*.19);
        ` : ''}
        #include <opaque_fragment>
      `)
    }
    return material
  }
}
