import * as T from 'three'
import { type Point, type Swing } from '../engine'
import type { Island } from '../world/island'
import { clamp, lerp, rad, smooth, up, v } from '../world/geometry'
import { preferences } from './options'

/** One continuous view from eye height to a gull over the line of play.
 * Coordinates under the cursor are intersected with Blood's terrain. */
export class Survey {
  wanted=false
  progress=0
  zoom=1
  private start=0
  private offset=0
  private from=v()
  private to=v()
  private ray=new T.Raycaster()
  toggle(t:number){
    this.start=t
    this.offset=this.progress
    this.wanted=!this.wanted
    if(preferences.reducedMotion)this.progress=+this.wanted
  }
  reset(){
    this.progress=this.offset=this.start=0
    this.wanted=false
    this.zoom=1
  }
  frame(s:Island,p:Point,aim:number,now:number,from:T.Vector3,to:T.Vector3,base:T.Vector3){
    const target=+this.wanted
    if(this.progress!==target) {
      this.progress=lerp(this.offset,target,smooth(now-this.start,0,Math.abs(this.offset-target)*1.17))
    }
    const k=this.progress
    const bird=s.seaBird
    bird.visible=k>.03&&k<.996&&!preferences.reducedMotion
    if(k<.0001)return
    const h=s.h
    const aspect=s.camera.aspect
    const d=Math.hypot(p.x,p.z-h.length)
    const span=clamp(d,26,h.length*1.35)
    const raise=span*(aspect<.79?1.39:1.04)/this.zoom
    const middle=base.clone().lerp(v(0,h.pin,h.length),.43)
    middle.x=lerp(middle.x,s.e.route(h.n,middle.z),.43*smooth(d,48,140))
    const angle=Math.atan2(-p.x,h.length-p.z)
    const f=v(Math.sin(angle),0,Math.cos(angle))
    const top=middle.clone().addScaledVector(f,-raise*.67).addScaledVector(up,raise)
    this.from.copy(from).lerp(top,k)
    this.to.copy(to).lerp(middle,k)
    this.from.y+=Math.sin(Math.PI*k)*raise*.083
    this.from.x+=Math.sin(Math.PI*k)*Math.min(14,span*.094)
    this.from.y=Math.max(this.from.y,s.e.land(h.n,this.from.x,this.from.z).y+1.59)
    s.view(this.from,this.to,lerp(44,52,k))
    s.stick.root.visible=true
    const far=s.camera.position.distanceTo(v(0,h.pin,-h.length))
    s.stick.root.scale.setScalar(clamp(far*.018,1,7.92))
    if(bird.visible){
      const hv=lerp(-.036,.191,Math.sin(Math.PI*k))
      const q=v(-.43-.13*Math.sin(k*4),-.49+hv,0).unproject(s.camera)
      const dist=lerp(6,23,k)
      q.sub(s.camera.position).setLength(dist).add(s.camera.position)
      bird.position.set(q.x,q.y,-q.z)
      bird.rotation.set(-.18+1.1*k,.78*(1-k)+aim*rad*(1-k),-.24*Math.sin(k*Math.PI))
      bird.scale.setScalar((dist*.135)*smooth(k,0,.32)*(1-smooth(k,.85,1)))
      bird.children[1].rotation.z=Math.sin(now*9.7)*.34
      bird.children[2].rotation.z=-bird.children[1].rotation.z
    }
    s.sun.focus(lerp(base.x,middle.x,k),base.y,lerp(base.z,middle.z,k),clamp(raise*.52,40,168))
    s.placeBall(base,0,false)
    if(k>.3)s.golf.core.scale.setScalar(clamp(raise*.01,.12,3.8)*k)
  }
  locate(s:Island,x:number,y:number):Point|undefined{
    const rect=s.camera
    this.ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),rect)
    const {origin,direction}=this.ray.ray
    if(direction.y>=-.025)return
    const at=v()
    let lo=0,hi=(origin.y+2)/-direction.y
    for(let i=0;i<18;i++){
      const m=(lo+hi)*.5
      at.copy(origin).addScaledVector(direction,m)
      const g=s.e.land(s.h.n,at.x,-at.z)
      if(at.y>Math.max(0,g.y))lo=m
      else hi=m
    }
    return {x:at.x,z:-at.z}
  }
}

export function planToward(s:Island,from:Point,to:Point,options:Swing){
  const n=s.h.n
  const d=Math.hypot(to.x-from.x,to.z-from.z)
  const aim=Math.atan2(to.x-from.x,to.z-from.z)/rad
  if(d<.23||!Number.isFinite(aim))return options
  const g=s.e.land(n,from.x,from.z)
  if(g.lie===3 && d<29){
    const suggestion=s.e.suggest(n,from,10)
    const range=[2,4,8,16,24,36].find(r=>r>=d*1.06)??36
    return {...suggestion,aim,range,power:clamp((d+.16)/range,.025,1.05)}
  }
  let club=9
  while(club>0&&s.e.carries[club]+3<d)club--
  const trySwing={...options,aim,club}
  let best={...trySwing,power:1},err=Infinity
  let lo=.01,hi=1
  for(let i=0;i<10;i++){
    const power=(hi+lo)/2
    const r=s.e.shoot(n,from,{...trySwing,power},false)
    const reach=Math.hypot(r.end.x-from.x,r.end.z-from.z)
    if(Math.abs(reach-d)<err){
      best.power=power
      err=Math.abs(reach-d)
    }
    if(reach<d)lo=power
    else hi=power
  }
  return best
}
