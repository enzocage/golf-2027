import type { Adjust } from './director.ts'
import { neutral } from './director.ts'
import { clamp } from '../world/geometry.ts'

export type Finger={x:number,y:number}
export const contactPoint=(e:PointerEvent):Finger=>({x:e.clientX,y:e.clientY})
export function pair(fingers:Map<number,Finger>){
  const [a,b]=fingers.values()
  if(!a)return
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(14,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:0}
}

/** Camera offsets sit on top of any moving path. Time-correct damping keeps
 * touch and wheel gestures consistent across display refresh rates. */
export class ManualCamera {
  current=neutral()
  target=neutral()
  sample?:ReturnType<typeof pair>
  begin(fingers:Map<number,Finger>){this.sample=pair(fingers)}
  move(fingers:Map<number,Finger>){
    const from=this.sample,to=pair(fingers)
    this.sample=to
    if(!from||!to||!!from.d!==!!to.d)return
    this.rotate((to.x-from.x)/Math.min(990,innerWidth),(to.y-from.y)/Math.min(870,innerHeight))
    if(to.d&&from.d)this.scale(from.d/to.d)
  }
  rotate(dx:number,dy:number){
    this.target.yaw-=dx*4.05
    this.target.tilt=clamp(this.target.tilt+dy*2.35,-1.34,1.52)
  }
  scale(ratio:number){
    this.target.zoom=clamp(this.target.zoom*ratio,.22,4.7)
  }
  reset(instant=false){
    this.target=neutral()
    if(instant)this.current=neutral()
    else this.current.yaw=Math.atan2(Math.sin(this.current.yaw),Math.cos(this.current.yaw))
  }
  step(dt:number):Adjust{
    const k=1-Math.exp(-dt*23)
    const a=this.current,b=this.target
    for(const axis of ['yaw','tilt','zoom'] as const){
      a[axis]+=(b[axis]-a[axis])*k
      if(Math.abs(b[axis]-a[axis])<.00014)a[axis]=b[axis]
    }
    return a
  }
  get active(){
    const a=this.current
    return !!a.yaw||!!a.tilt||a.zoom!==1
  }
}
