import type { Engine, Hole, Point } from '../engine.ts'
import { Lie } from '../engine.ts'
import { smooth } from './geometry.ts'

export type Spot={x:number,z:number,yaw:number,canGraze:boolean,tuck:boolean,offset:number}

/** The anchor depends on the lie, never on a club, aim angle or camera. */
export function findPasture(e:Engine,h:Hole,p:Point):Spot{
  const tee=p.x===0&&p.z===0
  const forward=Math.atan2(-p.x,h.length-p.z)
  const base=e.land(h.n,p.x,p.z)
  const putting=base.lie===Lie.green
  const options=[0,Math.PI,-.65,Math.PI+.62,-1.04,Math.PI+1.12]
  let best=-Infinity,spot!:Spot
  for(const a of options){
    const angle=forward+a
    const radius=putting?2.54:1.97
    const x=p.x+Math.cos(angle)*radius+Math.sin(angle)*.88
    const z=p.z-Math.sin(angle)*radius+Math.cos(angle)*.88
    const land=e.land(h.n,x,z)
    const turf=[Lie.tee,Lie.fairway,Lie.rough,Lie.lavender].includes(land.lie)
    const slope=e.slope(h.n,x,z)
    const grade=Math.hypot(slope.x,slope.z)
    const nearHole=Math.hypot(x,h.length-z)<1.9
    const score=(land.inland>3.1?20:Math.min(10,land.inland))+(turf&&!putting?2:0)
      -Math.abs(land.y-base.y)*2-4*grade-options.indexOf(a)*.78-(nearHole?10:0)
    if(score>best){
      best=score
      spot={x,z,yaw:angle+2.61,canGraze:turf&&grade<.19,tuck:putting,offset:tee?0:Math.abs(p.x*7+p.z*2)%12}
    }
    if(tee||score>21.3)break
  }
  return spot
}

export function idleGoat(spot:Spot,t:number){
  const u=(t+spot.offset)%26
  const pulse=(a:number,b:number,edge:number)=>smooth(u,a,a+edge)*(1-smooth(u,b-edge,b))
  const graze=spot.canGraze?pulse(5.5,11.8,1.14)*(.944+.056*Math.cos(t*7.7)):0
  const down=spot.tuck?pulse(6.7,22.3,1.57):0
  const walk=spot.canGraze?pulse(3.3,4.77,.44)+pulse(15.1,16.7,.45):0
  const step=spot.canGraze?.235*(smooth(u,3.54,4.54)-smooth(u,15.37,16.44)):0
  return {x:spot.x+Math.cos(spot.yaw)*step,z:spot.z-Math.sin(spot.yaw)*step,
    yaw:spot.yaw,walk,down,graze}
}
