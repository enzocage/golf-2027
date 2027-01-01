import * as T from 'three'
import { Batch, TAU, random, tint, v, destroy, clamp } from '../world/geometry'
import { Sun } from '../world/sun'
import { sky, clouds, gull, coastline } from '../world/sky'
import { contact } from '../world/terrain'
import { block, cobble } from './stone.ts'
import { Animal } from './fauna'
import type { Specimen } from './models'
import type { Engine } from '../engine'

export function island(sun:Sun,x:number,width:number,depth:number,beach:boolean) {
  const b=new Batch(),rng=random(321)
  let prev:T.Vector3[]=[]
  const segments=29
  const radii=Array.from({length:segments},()=>rng(.94,1.05))
  const grass=beach?0xffdd9b:0x9aca65
  const rings=[
    [-1.4,1.33,0xe29f6f],[-.96,1.15,0xeca873],[-.74,1.15,0xfad9a9],
    [-.42,1.018,0xf9e0be],[-.25,1.04,0xffe6b6],[-.12,1.01,beach?0xf9c288:0x76a654],
    [-.045,.957,grass],[0,.87,grass],[0,.55,grass],
  ]
  rings.forEach(([y,r,color],index)=>{
    const row=radii.map((radius,i)=>{
      const a=i/segments*TAU
      return v(x+radius*Math.cos(a)*r*width,y+y*rng(-.085,.085),radius*Math.sin(a)*r*depth)
    })
    for(let i=0;i<row.length;i++){
      const n=(i+1)%row.length
      if(index>0)b.quad(prev[i],row[i],row[n],prev[n],tint(color,rng(.91,1.08)))
      if(index===rings.length-1)b.tri(v(x,0,0),row[n],row[i],tint(color,rng(.96,1.04)))
    }
    prev=row
  })
  const stones=random(47558)
  for(let i=0;i<22;i++){
    const a=rng(0,TAU)
    const s=rng(.09,.36)
    const rr=rng(1.09,1.31)
    block(b,stones,x+Math.cos(a)*width*rr,-1.23,Math.sin(a)*depth*rr,s*1.38,s*1.6+.23,s,a,0)
  }
  for(let i=0;i<37;i++){
    const a=rng(0,TAU)
    const rr=rng(.84,.946)
    const u=x+Math.cos(a)*width*rr, w=Math.sin(a)*depth*rr
    if(i%5===0||beach){
      const size=rng(.031,.123)
      cobble(b,stones,u,-.023,w,size*1.23,size*.62,size,beach?0xf6c999:0xf9e8ca,.082)
      if(beach)continue
    }
    for(let j=0;j<4;j++){
      const t=rng(0,TAU),s=rng(.07,.18)
      b.tri(v(u-.043,-.043,w),v(u+.017,-.062,w+.04),v(u+Math.cos(t)*s,s*.73,w+Math.sin(t)*s),i%4?0x71a44a:0xd9e878)
    }
    if(i%9===1) b.blob(u,.051,w,.05,.034,.05,0xfff8d4,0)
  }
  return b.mesh(sun.solid,true,true)
}

export function ocean(sun:Sun){
  const water=new T.PlaneGeometry(2300,2300,66,66)
  water.rotateX(-Math.PI/2)
  const p=water.getAttribute('position')
  const squeeze=(x:number)=>x*(.027+.973*Math.pow(x/1150,4))
  for(let i=0;i<p.count;i++)p.setXYZ(i,squeeze(p.getX(i)),-.98,squeeze(p.getZ(i)))
  const sea=new T.ShaderMaterial({
    uniforms:{t:sun.clock,blue:{value:sun.pal.sea},sky:{value:sun.pal.horizon},lightDir:{value:sun.pal.sunDir}},
    vertexShader:`
    varying vec3 p;
    uniform float t;
    void main(){
      p=position;
      p.y+=.043*sin(p.x*1.82+t+p.z)+.047*cos(p.z*2.7-t);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying vec3 p;
    uniform vec3 blue,sky,lightDir;
    uniform float t;
    void main(){
      vec3 eye=normalize(cameraPosition-p);
      float d=length(p.xz);
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      if(n.y<0.)n=-n;
      float shade=dot(n,normalize(vec3(.41,.38,.42)));
      vec3 deep=mix(blue*vec3(.39,.62,.9),blue,clamp(eye.y*3.,.0,1.));
      vec3 c=mix(vec3(.125,.89,.76),deep,smoothstep(2.,11.,d));
      c*=1.+(shade-.58)*.76;
      float spec=pow(max(0.,dot(normalize(eye+lightDir),n)),188.);
      vec2 uv=p.xz*vec2(1.1,5.1)+vec2(.21*t+sin(p.z),.14*t+sin(p.x*.31+t));
      float seed=fract(sin(dot(floor(uv),vec2(3.12,8.86)))*21894.);
      float spark=smoothstep(.958,1.,seed)*(1.-smoothstep(.06,.43,length(fract(uv)-.5)));
      c+=vec3(1.,.98,.86)*(spark*.62+spec*.94);
      c=mix(c,sky,.6*smoothstep(15.,619.,d));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  return new T.Mesh(water,sea)
}

export class Stage {
  camera=new T.PerspectiveCamera(36,1,.08,2050)
  scene=new T.Scene()
  sun:Sun
  models:T.Object3D[]=[]
  fauna:Animal[]=[]
  land=new T.Group()
  birds:T.Group[]=[]
  distance=10
  target=1.2
  angle=.34
  tilt=.262
  zoom=1
  turn=false
  last=0
  many=false
  stale=true
  private w=1
  private h=1
  constructor(engine:Engine,light:number){
    const sun=this.sun=new Sun(this.scene,engine.hole([2,8,12,18][light]))
    sun.key.shadow.mapSize.set(1024,1024)
    sun.key.shadow.normalBias=.019
    sun.key.shadow.bias=-.00029
    sun.key.shadow.camera.near=127
    sun.key.shadow.camera.far=181
    sun.focus(0,.82,0,7.36)
    sun.key.position.z*=-1
    const front=new T.DirectionalLight(0xfff2d8,.45)
    front.position.set(-2,3.8,5.1)
    this.scene.add(front)
    const ridge=coastline(2,120,sun)
    this.scene.add(this.land,sky(sun),clouds(sun),ocean(sun),ridge)
    for(let i=0;i<3;i++){
      const g=gull(sun)
      this.birds.push(g)
      this.scene.add(g)
    }
  }

  resize(w:number,h:number,renderer:T.WebGLRenderer){
    this.w=Math.max(1,w)
    this.h=Math.max(1,h)
    renderer.setPixelRatio(Math.min(1.45,devicePixelRatio,Math.sqrt(2000000/(this.w*this.h))))
    renderer.setSize(this.w,this.h)
    this.camera.aspect=this.w/this.h
    this.camera.updateProjectionMatrix()
    this.stale=true
  }
  fit(){
    this.zoom=1
    this.tilt=this.many?.368:.245
    this.angle=.29
  }
  show(selection:Specimen[],many:boolean){
    this.many=many
    this.fauna.forEach(a=>a.dispose())
    this.fauna=[]
    this.models.forEach(m=>m.removeFromParent())
    this.models=[]
    destroy(this.land)
    this.scene.add(this.land)
    const pair=!many&&selection.length===2
    const h=many?1:Math.max(...selection.map(s=>s.size.y))
    const short=h<.54
    this.tilt=many?.385:short?.39:.237
    this.target=many?.65:clamp(h*1.68-.28,.25,1.67)
    const singleSize=short?4.05:3.72
    const size=pair?3.11:singleSize
    if(many)this.land.add(island(this.sun,0,4.91,3.66,false))
    for (let i=0;i<selection.length;i++){
      const s=selection[i]
      const tree=s.group==='baum'||s.group==='nadel'||s.group==='palme'||s.group==='urbaum'
      const x=pair?(i===0?-2.02:2.02):many?Math.cos(i*2.4)*Math.sqrt(i/selection.length)*3.49:0
      const z=many?Math.sin(i*2.4)*Math.sqrt(i/selection.length)*2.68:0
      const scale=many?(tree?3.46:s.group==='fels'||s.group==='ruine'?1.93:1.04)*(1-i/selection.length*.23)*Math.min(1,Math.sqrt(20/selection.length)):size
      const animal=s.group==='tier'?new Animal(s.model,s.index<=219?this.sun.fur:this.sun.actor,many?0:2):undefined
      const mesh=animal?.root??new T.Mesh(s.mesh,this.sun.actor)
      if(animal){
        animal.onPlinth(scale)
        this.fauna.push(animal)
      }else mesh.scale.setScalar(scale)
      mesh.position.set(x,-.013,z)
      mesh.name='Modell '+s.id
      mesh.receiveShadow=mesh.castShadow=true
      this.scene.add(mesh)
      this.models.push(mesh)
      const beach=s.group==='ufer'||s.group==='fels'
      if(!many){
        const radius=pair?1.76:2.68
        this.land.add(island(this.sun,x,radius,radius*.92,beach))
      }
      const shade=contact(scale*.35,scale*.272,.32)
      shade.position.set(x,.012,z)
      this.land.add(shade)
    }
    this.stale=true
  }
  draw(renderer:T.WebGLRenderer,t:number){
    const dt=clamp(t-this.last,0,.05)
    this.last=t
    if(this.turn)this.angle+=dt*.32
    this.sun.tick(t)
    this.fauna.forEach((a,i)=>a.animate(t+i*4.68))
    const pair=!this.many&&this.models.length===2
    const side=this.w/this.h
    const mobile=this.h<490
    const span=this.many?11.23:pair?8.55:6.11
    this.distance=Math.max((this.many?9.8:pair?6.6:7.59)*(mobile?1.16:1.04),span/side)*1.57/this.zoom
    const y=this.target+this.distance*Math.sin(this.tilt)
    if(this.many){
      const d=this.distance*Math.cos(this.tilt)
      this.camera.position.set(d*Math.sin(this.angle),y,d*Math.cos(this.angle))
    }else{
      this.camera.position.set(0,y,this.distance*Math.cos(this.tilt))
      for(const m of this.models)m.rotation.y=this.angle
    }
    this.camera.lookAt(0,this.target,0)
    this.birds.forEach((g,i)=>{
      const a=t*.085+i*.104+3.89
      g.position.set(66*Math.sin(a),6+Math.sin(a*4+i),66*Math.cos(a))
      g.rotation.y=a+Math.PI*.5
      g.children[1].rotation.z=-Math.sin(t*5+i)*.26
      g.children[2].rotation.z=-g.children[1].rotation.z
    })
    renderer.render(this.scene,this.camera)
    this.stale=false
  }
  dispose(){
    this.fauna.forEach(a=>a.dispose())
    this.fauna=[]
    this.models.forEach(m=>m.removeFromParent())
    destroy(this.scene)
  }
}
