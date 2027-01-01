import * as T from 'three'
import { FRAME, HZ, Hit, Lie, PUTTER, type Point, type Shot, type Swing } from '../engine'
import { TAU, clamp, random, lerp, v } from '../world/geometry'
import type { Island } from '../world/island'
import { trace } from './camera'
import { preferences } from './options'

function dots(amount:number,opacity=1){
  const sphere=new T.IcosahedronGeometry(1,0)
  const mat=new T.MeshBasicMaterial({transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
  const mesh=new T.InstancedMesh(sphere,mat,amount)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.count=0
  mesh.renderOrder=4
  return mesh
}
const color=new T.Color(), mat=new T.Matrix4(), gold=0xffd034
function dot(set:T.InstancedMesh,p:T.Vector3,r:number,paint:T.ColorRepresentation,scaleY=1){
  if(set.count>=set.instanceMatrix.count)return
  mat.makeScale(r,r*scaleY,r).setPosition(p)
  set.setMatrixAt(set.count,mat)
  set.setColorAt(set.count++,color.set(paint))
}
function commit(set:T.InstancedMesh) {
  set.instanceMatrix.needsUpdate=true
  if(set.instanceColor)set.instanceColor.needsUpdate=true
  set.visible=set.count>0
}

type Ripple={p:T.Vector3,slope:T.Vector3,k:number,seed:number}
type Chip={p:T.Vector3,v:T.Vector3,span:number,at:number,size:number,tone:number}
const chips:Record<number,number[]>={
  [Lie.sand]:[0xffca71,0xffe6a8,0xffdf8a],
  [Lie.stone]:[0xf5dbc3,0xffefd1,0xcdbbaf],
  [Lie.water]:[0x76e6e2,0xf5ffff,0xc8edef],
  [Lie.lavender]:[0xd7b0ff,0xa484db,0xb28dd4],
  [Lie.fairway]:[0x87b848,0xb9ed63,0x68a543]
}
export class ShotArt {
  line=dots(126,.95)
  grid=dots(1850,.73)
  debris=dots(300)
  path=dots(97,.82)
  flow:Ripple[]=[]
  motes:Chip[]=[]
  ix=0
  s:Island
  ring=new T.Mesh(new T.RingGeometry(.87,1,44),new T.MeshBasicMaterial({color:gold,side:T.DoubleSide,transparent:true,opacity:.91,depthWrite:false}))
  halo=new T.Mesh(new T.RingGeometry(.87,1,44),new T.MeshBasicMaterial({color:0xf7fffe,side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false}))
  lastRipple=-10
  pebble=new T.Mesh(new T.IcosahedronGeometry(.049,0),new T.MeshLambertMaterial({color:0xb67763}))
  nextDew=0
  constructor(s:Island){
    this.s=s
    s.world.add(this.grid,this.line,this.debris,this.path,this.ring,this.halo,this.pebble)
    this.halo.rotation.x=-Math.PI*.5
    this.ring.rotation.x=-Math.PI*.5
    this.clear()
  }
  clear(){
    this.line.visible=this.grid.visible=this.debris.visible=this.path.visible=false
    this.pebble.visible=this.ring.visible=this.halo.visible=false
    this.flow.length=this.motes.length=this.ix=0
    this.lastRipple=-10
  }

  contour(p:Point){
    const s=this.s,h=s.h
    this.flow.length=0
    const radius=Math.min(11,Math.max(3,Math.hypot(p.x,p.z-h.length)*.65+1.6))
    const step=clamp(radius/13,.32,.94)
    const rng=random(h.n*18)
    const center=v(p.x*.5,0,(p.z+h.length)*.5)
    for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
      const x=center.x+i*step,z=center.z+j*step
      const g=s.e.land(h.n,x,z)
      if(g.lie!==Lie.green||Math.hypot(x,z-h.length)<.32||Math.hypot(x-p.x,z-p.z)<.33)continue
      const slope=s.e.slope(h.n,x,z)
      const normal=v(-slope.x,0,-slope.z)
      const speed=normal.length()
      normal.y=-speed*speed
      this.flow.push({p:v(x,g.y+.026,z),slope:normal.normalize().multiplyScalar(step*.82),k:speed*43,seed:rng()})
    }
    this.nextDew=0
  }
  green(now:number){
    if(!this.flow.length||!preferences.grid){this.grid.visible=false;return}
    if(now<this.nextDew)return
    this.nextDew=now+1/34
    this.grid.count=0
    const at=v()
    for(const cell of this.flow){
      const offset=(cell.seed+(preferences.reducedMotion?0:now*cell.k))%1
      const size=.008+.0084*Math.sin(offset*Math.PI)
      at.copy(cell.p).addScaledVector(cell.slope,offset-.5)
      dot(this.grid,at,size,cell.k>.76?0xffcb43:0xfff0a2,.56)
    }
    commit(this.grid)
  }

  guide(shot:Shot,swing:Swing,bird:number,amount=1){
    const putt=swing.club===PUTTER
    this.line.count=0
    if(!preferences.guide&&bird<.1){this.line.visible=this.ring.visible=false;return}
    const s=this.s, start=trace(shot,0)
    const range=Math.hypot(shot.end.x-start.x,shot.end.z-start.z)
    const segments=putt?Math.max(8,Math.min(49,range/.29)):50
    const reach=preferences.forecast||bird>.1?1:putt?.52:.32
    let prev=v(Infinity,0,0)
    for(let j=1;j<=segments*reach;j++){
      const u=j/segments
      const t=putt?shot.time*(1-Math.sqrt(1-u)):(shot.air||shot.time)*u
      const p=trace(shot,t)
      const camera=s.camera.position
      const d=Math.hypot(camera.x-p.x,camera.y-p.y,camera.z+p.z)
      const r=clamp(d*(putt?.0027:.0026),.017,1.43)
      if(p.distanceTo(prev)<r*3.1 || p.distanceTo(start)<(putt?.13:.9))continue
      p.y+=r*.94+(putt?.031:.22)
      dot(this.line,p,r,j%4===0?0xfffbe0:gold)
      prev=p
    }
    const landing=trace(shot,putt?shot.time:(shot.air||shot.time))
    const r=putt?.117:clamp(range*.022,.56,4.2)
    if(!putt&&shot.air>0&&preferences.forecast){
      for(let j=1;j<=12;j++){
        const pos=trace(shot,lerp(shot.air,shot.time,j/12))
        if(pos.distanceTo(prev)<r*.13)continue
        pos.y+=.083
        dot(this.line,pos,r*.052,0xfff9d1)
        prev=pos
      }
    }
    this.ring.position.copy(landing).y+=putt?.023:.13
    this.ring.scale.setScalar(r)
    const slope=this.s.e.slope(s.h.n,landing.x,landing.z)
    this.ring.quaternion.setFromUnitVectors(v(0,0,1),v(-slope.x,1,-slope.z).normalize())
    this.ring.visible=(preferences.forecast||bird>.1)&&(!putt||range>.48)
    ;(this.line.material as T.MeshBasicMaterial).opacity=.86*amount
    this.ring.material.opacity=.83*amount
    commit(this.line)
  }
  tee(shot:Shot,putt:boolean){
    this.clear()
    if(putt)return
    const p=trace(shot,0)
    const lie=this.s.e.land(this.s.h.n,p.x,p.z).lie
    this.burst(p,0,lie,lie===Lie.sand?41:15,.53)
  }
  private burst(p:T.Vector3,at:number,lie:number,count:number,force:number){
    const rng=random(9927+Math.round(at*143))
    const palette=chips[lie]??chips[Lie.fairway]
    for(let i=0;i<count;i++){
      const a=i*TAU/count+rng(-.4,.4)
      const radius=force*rng(.64,3.8)
      const vel=v(radius*Math.cos(a),rng(1.7,6.6)*force,radius*Math.sin(a))
      this.motes.push({p,v:vel,at,span:rng(.28,.99)*force+.08,size:rng(.036,.122)*force,tone:palette[i%3]})
    }
  }
  flight(shot:Shot,time:number,swing:Swing,onEvent:(kind:number,lie:number,speed:number)=>void){
    const f=shot.frames
    const putt=swing.club===PUTTER
    this.path.count=0
    const center=trace(shot,time)
    const d=this.s.camera.position.distanceTo(v(center.x,center.y,-center.z))
    const span=putt?.148:.56
    const radius=clamp(d*.0061,putt?.011:.031,.24)
    if(!preferences.reducedMotion)for(let i=0;i<86;i++){
      const t=time-i*span/86
      if(t<0||t>=shot.time)continue
      const p=trace(shot,t)
      if(p.distanceToSquared(center)<.004)continue
      p.y+=radius
      dot(this.path,p,radius*(1-i/87)*.89,i%5?0xfffbdb:0xffdf7c)
    }
    commit(this.path)
    const last=Math.min(f.length/FRAME-1,Math.floor(time*HZ))
    while(this.ix<last){
      const i=++this.ix*FRAME
      const event=f[i+4],lie=f[i+5]
      if(event===0)continue
      const p=v(f[i],f[i+1],f[i+2]),at=this.ix/HZ
      onEvent(event,lie,f[i+3])
      if(event===Hit.water){
        this.lastRipple=at
        this.halo.position.copy(p).y=.199
        this.burst(p,at,Lie.water,78,1.12)
      }
      if(event===Hit.bounce||event===Hit.wall||event===Hit.tree){
        const field=event===Hit.wall?Lie.stone:event===Hit.tree?Lie.rough:lie
        this.burst(p,at,field,field===Lie.sand?39:16,clamp(f[i+3]*.086,.16,.71))
      }
    }
    this.update(time)
  }
  update(time:number){
    const dt=time-this.lastRipple
    this.halo.visible=dt<1.46&&dt>=0
    if(this.halo.visible) {
      this.halo.scale.setScalar(.32+dt*2.85)
      this.halo.material.opacity=.92*(1-dt/1.46)
    }
    this.debris.count=0
    const at=v()
    for(const chip of this.motes){
      const t=time-chip.at
      if(t<0||t>chip.span)continue
      at.copy(chip.p).addScaledVector(chip.v,t)
      at.y+=.039-4.9*t*t
      if(at.y+.38<chip.p.y)continue
      dot(this.debris,at,chip.size*(1-t/chip.span),chip.tone,.54+Math.sin(17*t)*.26)
    }
    commit(this.debris)
  }
}
