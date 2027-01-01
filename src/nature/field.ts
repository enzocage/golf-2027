import type { WebGLRenderer } from 'three'
import { clamp, v } from '../world/geometry.ts'
import { Landscape } from '../world/island.ts'
import { wander } from '../world/habitats.ts'
import type { Engine } from '../engine.ts'
import type { Plant } from '../world/planting.ts'
import type { Specimen } from './models.ts'
import { viewpoint } from './residents.ts'

export class FieldVisit {
  island:Landscape
  subject:Plant
  id:number
  angle=0
  tilt=0
  zoom=1
  turn=false
  paused=false
  time=0
  private last?:number
  private aspect=1
  private height=1
  private modelHeight:number
  private lastAngle=NaN
  private lastTilt=NaN
  private lastZoom=NaN
  constructor(engine:Engine,catalog:Specimen[],id:number){
    this.id=id
    this.modelHeight=catalog[id-1].size.y
    const [hole,member,,,time]=viewpoint(id)
    this.time=time
    const s=this.island=new Landscape(engine,hole,catalog,{id,member})
    this.subject=s.animals.subject!
    s.woods.subject={point:v(),span:this.subject.scale}
    s.sun.key.shadow.mapSize.set(1024,1024)
    s.sun.key.shadow.normalBias=.006
    s.sun.key.shadow.bias=-.000043
    this.fit()
  }
  fit(){
    const [,,angle,tilt,,zoom=1]=viewpoint(this.id)
    const p=this.subject
    this.angle=wander(p,this.time).yaw+angle
    this.tilt=tilt
    this.zoom=zoom
    this.turn=false
  }
  resize(w:number,h:number){
    this.lastAngle=NaN
    this.aspect=w/Math.max(1,h)
    this.height=h
    const camera=this.island.camera
    camera.clearViewOffset()
    this.island.resize(w,h)
    // Leave room for the vertical zoom controls on narrow phones.
    if(w<480)camera.setViewOffset(w,h,Math.min(18,w*.049),0,w,h)
    this.island.woods.quality=w*h<420000?.61:.829
  }
  pose(){
    const s=this.island,p=this.subject
    const q=wander(p,this.time)
    const flutter=p.id===225
    const size=p.scale,dim=this.modelHeight
    const offset=this.height<500?.035:.057
    const aspect=Math.min(1,this.aspect*(this.aspect*this.height<480?.845:1))
    const scale=(.903+.21*dim)/aspect
    const spread=size*scale*(this.height<520?1.79:1.55)*(p.id===222&&aspect<1?1.19:1)/this.zoom
    const d=Math.max(.56,spread*1.864)
    const a=flutter?.961:.949
    const x=p.x+(q.x-p.x)*a,z=p.z+(q.z-p.z)*a
    const base=flutter?q.y+.017:q.y-q.height*.38
    const y=base+dim*size*(flutter?.355:.482)
    const aim=v(x,y-spread*offset,z)
    const dx=Math.cos(this.angle),dz=-Math.sin(this.angle)
    const level=d*Math.cos(this.tilt)
    const from=v(x+dx*level,y+d*Math.sin(this.tilt),z+dz*level)
    from.y=Math.max(from.y,s.e.land(s.h.n,from.x,from.z).y+.093)
    const fov=2*Math.atan2(spread*.5,from.distanceTo(aim))*180/Math.PI
    s.woods.subject!.point.set(x,y,-z)
    s.view(from,aim,clamp(fov,8,56))
    s.sun.focus(x,y,z,Math.max(4,size*5.4))
    s.weatherAt(this.time)
  }
  draw(renderer:WebGLRenderer,now:number) {
    const dt=this.last===undefined?0:clamp(now-this.last,0,.167)
    this.last=now
    if(!this.paused)this.time+=dt
    if(this.turn)this.angle+=dt*.32
    // A still frame stays in the compositor until the visitor moves the
    // camera. Continue advancing the wall-clock reference while paused.
    if(this.paused&&this.angle===this.lastAngle&&this.tilt===this.lastTilt&&this.zoom===this.lastZoom)return
    this.lastAngle=this.angle
    this.lastTilt=this.tilt
    this.lastZoom=this.zoom
    this.pose()
    this.island.draw(renderer,this.time)
  }
  dispose(){this.island.dispose()}
}
