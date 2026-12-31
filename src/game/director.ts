import type { Vector3 } from 'three'
import type { Engine, Hole, Shot, Swing, Wind } from '../engine.ts'
import { PUTTER } from '../engine.ts'
import { chase, trace } from './camera.ts'
import { clamp, lerp, rad, smooth, v } from '../world/geometry.ts'

export const lenses=['Verfolger','Parallelfahrt','Rundflug','Kranfahrt','Ballnah','Am Grün','Abschlag'] as const
export type ReplayData={n:number,shot:Shot,swing:Swing,wind:Wind,at:number,number:number,player?:number}
export type Adjust={yaw:number,tilt:number,zoom:number}
export const neutral=():Adjust=>({yaw:0,tilt:0,zoom:1})

const deltaAngle=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
type Rig={yaw:number,tilt:number,radius:number,fov:number,focus:Vector3}
function rig(from:Vector3,focus:Vector3,fov:number):Rig{
  const d=from.clone().sub(focus)
  return {yaw:Math.atan2(d.x,d.z),tilt:Math.atan2(d.y,Math.hypot(d.x,d.z)),radius:d.length(),focus,fov}
}

/** Interpolate as a boom about the subject. Straight lines between opposite
 * cameras would take the lens through the ball halfway through a cut. */
export function blend(a:Rig,b:Rig,k:number):Rig{
  return {yaw:a.yaw+deltaAngle(a.yaw,b.yaw)*k,tilt:lerp(a.tilt,b.tilt,k),
    radius:Math.exp(lerp(Math.log(a.radius),Math.log(b.radius),k)),
    focus:a.focus.clone().lerp(b.focus,k),fov:lerp(a.fov,b.fov,k)}
}

export function lens(e:Engine,h:Hole,film:ReplayData,time:number,aspect:number,id:number,calm=false):Rig{
  const {shot,swing}=film
  const p=trace(shot,time), start=trace(shot,0)
  const span=Math.hypot(start.x-shot.end.x,start.z-shot.end.z)
  const putt=swing.club===PUTTER
  const extent=smooth(span,2,170)
  const unit=putt?clamp(span*.1,.38,1):lerp(.63,1.14,extent)
  const yaw=swing.aim*rad
  const along=v(Math.sin(yaw),0,Math.cos(yaw))
  const side=v(Math.cos(yaw),0,-Math.sin(yaw))
  const r=smooth(time,-.8,Math.max(1.4,shot.time))
  const u=smooth(time,0,Math.max(.7,shot.air||shot.time))
  const swingIn=1-smooth(time,-.02,putt?.44:.64)
  const wide=Math.sin(Math.PI*u)
  const high=Math.min(65,span*.21)
  const portrait=1+.39*smooth(1/aspect,1.2,2.3)
  const add=putt?.067:.18
  const focus=p.clone()
  focus.y+=add+swingIn*(putt?.44:.72)
  focus.addScaledVector(side,-.32*swingIn)
  const look=(s:number,f:number,height:number,fov:number)=>{
    const from=p.clone().addScaledVector(side,s*portrait).addScaledVector(along,f*portrait)
    from.y+=height
    return rig(from,focus,fov)
  }
  switch(id){
    case 1:return look((7.5+high*.38*wide)*unit,unit*(2.5-6.1*r),
      (1.51+wide*high*.16)*unit+swingIn*.44,45)
    case 2:{
      const a=lerp(-1.24,3.55,r)
      const dist=(7.1+wide*16)*unit
      return look(Math.sin(a)*dist,-Math.cos(a)*dist,(3.18+wide*10.6)*unit,49)
    }
    case 3:{
      const rise=(putt?4.7:8.7)+wide*(13+high*1.35)
      return look((.12+r*5.2)*unit,-(.29+.26*r)*rise*unit,rise*unit,49)
    }
    case 4:return look((-.44+wide*.75)*unit,-(2.49+.66*wide)*unit,
      (.45+.66*wide)*unit+swingIn*.58,59)
    case 5:{
      // Position the camera next to the green. Keep some offset from the
      // endpoint, including when a putt rolls past the cup.
      const pin=v(0,h.pin,h.length)
      const landing=v(shot.end.x,shot.end.y,shot.end.z)
      const beyond=landing.clone().lerp(pin,.33).addScaledVector(along,4.52*unit)
        .addScaledVector(side,(shot.end.x>0?1:-1)*5.75*unit)
      beyond.y=Math.max(0,e.land(h.n,beyond.x,beyond.z).y)+Math.max(1.12,unit*2.35)
      if(Math.hypot(beyond.x-p.x,beyond.z-p.z)<unit*1.5)beyond.y=Math.max(beyond.y,p.y+2.6)
      const d=beyond.distanceTo(focus)
      return rig(beyond,focus,clamp(22+128/(d+.5),24,53))
    }
    case 6:{
      const stand=start.clone().addScaledVector(along,-3.69*unit).addScaledVector(side,4.76*unit)
      stand.y+=unit*1.91+.24
      return rig(stand,focus,clamp(49-33*smooth(stand.distanceTo(focus),7,100),14,49))
    }
    default:{
      const view=chase(e,h,shot,swing,time,aspect,calm)
      const distance=view.from.distanceTo(p)
      const lookAt=view.to.clone().sub(view.from).setLength(distance).add(view.from)
      return rig(view.from,lookAt,view.fov)
    }
  }
}

export function orbit(e:Engine,h:Hole,subject:Vector3,frame:Rig,adjust:Adjust){
  const yaw=frame.yaw+adjust.yaw,tilt=clamp(frame.tilt+adjust.tilt,-1.34,1.525)
  const d=clamp(frame.radius*adjust.zoom,.53,382)
  const weight=smooth(Math.abs(adjust.yaw)+Math.abs(adjust.tilt)+Math.abs(Math.log(adjust.zoom)),0,.74)
  const to=frame.focus.clone().lerp(subject.clone().add(v(0,.068,0)),weight)
  const from=to.clone().add(v(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(d))
  // Check the whole sight line for cliffs, hill crests and water.
  const steps=clamp(Math.ceil(d/4),5,43)
  for(let i=1;i<=steps;i++){
    const u=i/steps,x=lerp(subject.x,from.x,u),z=lerp(subject.z,from.z,u)
    const ground=Math.max(.07,e.clearance(h.n,x,z))
    from.y=Math.max(from.y,subject.y+(ground-subject.y)/u+.26)
  }
  return {from,to,fov:frame.fov}
}
