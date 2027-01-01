import type { Vector3 } from 'three'
import { clamp, smooth } from '../../world/geometry.ts'
import type { Flight } from '../../world/caddie/behaviour.ts'

export type Attention={interest:number,look:number,rise:number}

/** Keep the body on its route. Only animals with a view of the ball glance
 * over, briefly. The delayed ball is sampled from the same trace as Brisa. */
export function notice(origin:Vector3,yaw:number,scale:number,flight?:Flight):Attention|undefined {
  if(!flight||flight.elapsed<=.051||flight.elapsed>=flight.duration+.39)return
  const dx=flight.ball.x-origin.x,dz=flight.ball.z-origin.z
  const dy=flight.ball.y-origin.y-.56*scale
  const d=Math.hypot(dx,dz)
  const reach=7.6+5.8*scale
  const distance=Math.hypot(d,dy*.717)
  if(d<.12||distance>=reach)return
  const front=dx*Math.cos(yaw)-dz*Math.sin(yaw)
  const side=-dz*Math.cos(yaw)-dx*Math.sin(yaw)
  const time=smooth(flight.elapsed,.051,.451)*(1-smooth(flight.elapsed,flight.duration-.13,flight.duration+.39))
  const interest=time*smooth(front/d,-.614,.23)*(1-smooth(distance,reach*.38,reach))
  if(interest<.0001)return
  return {interest,look:clamp(Math.atan2(side,front)/.703,-1,1),rise:smooth(Math.atan2(dy,d),-.189,1.12)}
}
