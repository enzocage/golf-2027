import { up, smooth, TAU } from '../../world/geometry.ts'
import type { Vec } from '../../world/golf/sculpt.ts'
import type { Mood } from './rig.ts'

/** One travel cycle in model coordinates. A positive angle takes local +X
 * towards -Z. Crab travel is lateral, and bounds have a short crouch. */
export type Stride={forward:number,side:number,angle:number,crouch:number,hop:boolean}

export function stepAt(phase:number,order:number){
  const t=(phase/TAU+10)%1
  const liftOff=order*.168
  const swing=Math.max(0,Math.min(1,(t-liftOff)/.496))
  return {x:smooth(swing,0,1)-t,up:Math.sin(Math.PI*swing)**2}
}

/** During stance, cancel the root's displacement and yaw exactly. During
 * swing, interpolate the CONTACT in ground space to the next footprint.
 * Phase is distance driven and can be evaluated backwards in a replay. */
export function footfall(rest:Vec,m:Mood,order:number,step:number){
  const gait=m.stride
  const pos=rest.clone()
  if(gait?.hop&&!gait.angle)return {pos,lift:0,twist:0}
  const a=stepAt(m.phase,order)
  if(gait){
    const twist=gait.angle*a.x
    pos.applyAxisAngle(up,twist)
    pos.x+=gait.forward*a.x
    pos.z+=gait.side*a.x
    return {pos,lift:a.up*Math.max(m.walk,m.turn),twist}
  }
  const beat=stepAt(m.t*6.28,order)
  pos.x+=step*(a.x*m.walk+beat.x*m.turn*Math.sign(rest.z)*.48)
  return {pos,lift:Math.max(a.up*m.walk,beat.up*m.turn),twist:0}
}

export function travel(span:number,meters:number,side:boolean,turn:number,crouch:number,hop:boolean):Stride {
  const size=hop?0:span*meters
  return {forward:side?0:size,side:side?-size:0,angle:turn,crouch,hop}
}
