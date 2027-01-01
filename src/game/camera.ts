import type { Vector3 } from 'three'
import { type Engine, type Point, type Hole, type Shot, type Swing, HZ, FRAME, PUTTER } from '../engine.ts'
import type { Island } from '../world/island.ts'
import { teeRelease } from '../world/golf/contact.ts'
import { v, rad, up, smooth, lerp, clamp } from '../world/geometry.ts'

export function trace(shot:Shot,time:number) {
  const {frames:f}=shot
  const k=clamp(time*HZ,0,f.length/FRAME-1)
  const i=Math.floor(k)*FRAME, j=Math.min(i+FRAME,f.length-FRAME)
  const axis=(a:number)=>lerp(f[i+a],f[j+a],k%1)
  return v(axis(0),axis(1),axis(2))
}

export type Framing={from:Vector3,to:Vector3,fov:number}
export function stance(e:Engine,h:Hole,p:Point,aim:number,putting:boolean,aspect:number,zoom=0){
  const base=v(p.x,e.land(h.n,p.x,p.z).y,p.z)
  const f=v(Math.sin(aim*rad),0,Math.cos(aim*rad))
  const away=Math.hypot(p.x,p.z-h.length)
  const portrait=clamp((1.12-aspect)*1.55,0,1)
  const close=1-clamp(away/12,0,1)
  const narrow=smooth(1/aspect,1.31,2.4)
  const back=putting?lerp(4.04,3.24,close)+narrow*2.35:5.65+portrait*1.35+narrow*3.47
  const height=putting?lerp(1.72,1.45,close)+narrow*.42:2.12+portrait*.41+narrow*.34
  const from=base.clone().addScaledVector(f,-back).addScaledVector(up,height)
  const to=base.clone().addScaledVector(f,putting?1.13:0).addScaledVector(up,putting?.58:1.48)
  to.addScaledVector(v(f.z,0,-f.x),(putting?-.22:.50)*narrow)
  for(let i=1;i<=5;i++){
    const q=base.clone().lerp(from,i*.2)
    const need=(e.clearance(h.n,q.x,q.z)-base.y+.22)/(i*.2)
    from.y=Math.max(from.y,base.y+need)
  }
  return {from,to,base,fov:44*(1-.03*zoom)}
}

export function approach(s:Island,point:Point,aim:number,putting:boolean,zoom=0){
  const view=stance(s.e,s.h,point,aim,putting,s.camera.aspect,zoom)
  s.view(view.from,view.to,view.fov)
  if(putting)s.stick.root.visible=Math.hypot(point.x,point.z-s.h.length)>8.3
  s.placeBall(view.base,0,putting)
  return view
}

const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const ease=(t:number)=>t*t*t*(10+t*(6*t-15))
const flat=(d:Vector3)=>Math.hypot(d.x,d.z)

// Evaluate directly from the Blood trace. The same instant has exactly the
// same framing at 30, 60 or 144 Hz, after a pause or on a very slow device.
export function chase(e:Engine,h:Hole,shot:Shot,swing:Swing,time:number,aspect:number,calm=false){
  const putt=swing.club===PUTTER
  const t=Math.max(0,time), ball=trace(shot,t)
  const start=trace(shot,0)
  const address=stance(e,h,start,swing.aim,putt,aspect)
  const cup=v(0,h.pin,h.length)
  const aim=swing.aim*rad
  const span=Math.hypot(shot.end.x-start.x,shot.end.z-start.z)
  const scale=smooth(span,1.5,145)
  const fadeIn=putt?.63:lerp(.46,.79,scale)
  const attach=ease(clamp(t/fadeIn,0,1))
  const airborne=putt?0:Math.min(shot.time,shot.air||shot.time)
  const opening=putt?smooth(t,0,.47):smooth(t,0,clamp(airborne*.42,.47,3.1))
  const closeAt=putt?Math.max(.68,shot.time+.23):Math.max(1.13,airborne+clamp((shot.time-airborne)*.76,.62,2.4))
  const closing=ease(clamp((t/closeAt-.35)/.65,0,1))
  const wide=opening*(1-closing)
  const fov=44+wide*(putt?2:calm?4:8+scale*5)+smooth(1/aspect,1.1,2.4)*attach*5
  const band=putt?.15:.37
  // Follow the centre of a short time window to round off hard bounces,
  // while the actual ball and its contact shadow always use the exact sample.
  const trail=trace(shot,t-band)
  const leader=trace(shot,t+band)
  const carrier=ball.clone().multiplyScalar(.52).addScaledVector(trail,.24).addScaledVector(leader,.24)
  carrier.lerp(ball,1-smooth(t,0,band))
  const pin=cup.clone().sub(carrier)
  const remaining=flat(pin)
  const side=Math.sin(aim)*pin.z-Math.cos(aim)*pin.x
  const along=Math.cos(aim)*pin.z+Math.sin(aim)*pin.x
  // Keep the boom behind the ball. Interpolate towards the green only while
  // it is ahead. Passing the hole can never trigger a 180 degree pan.
  const arc=Math.atan2(-side,Math.max(putt?3:12,along))
  const correction=clamp(arc,-.91,.91)*smooth(along,0,putt?3:16)*(putt?.44:.75)
  const bearing=aim+attach*correction
  const f=v(Math.sin(bearing),0,Math.cos(bearing))
  const off=v(f.z,0,-f.x)
  const portrait=clamp((1.13-aspect)*1.45,0,1)
  const broad=putt?.95:(6.5+Math.min(36,span*.22))*(calm?.57:1)
  const landBack=putt?1.73+smooth(remaining,0,7)*1.1:lerp(3.88,8.2,smooth(remaining,0,48))
  // Retain a little space for the cup in the frame when the putt runs past.
  const over=clamp(-along,0,putt?4.7:8.2)*smooth(span,0,putt?1:6)
  const initialBack=flat(address.from.clone().sub(address.base))
  const base=lerp(initialBack,landBack+portrait*1.05,attach)
  const drag=putt?.16:.315
  const lag=t*Math.exp(-t/drag)*Math.min(72,shot.frames[3])
  const width=2*Math.tan(fov*rad*.5)*aspect
  const extra=clamp(Math.abs(side)/Math.max(.22,width*.68)-Math.max(0,along)*.9-base,0,putt?7:37)
  const back=base+lag+wide*broad+attach*(over+extra)
  const from=carrier.clone().addScaledVector(f,-back)
  from.addScaledVector(off,(putt?.19:1.1)*attach*(1-portrait*.48)+wide*(putt?.07:2.24))
  const rise=putt?1.15+.32*wide:lerp(2.31,3.55,smooth(remaining,0,50))
  const peak=Math.min(45,broad*.845+Math.min(shot.peak,27)*.35)*lerp(1,.68,smooth(remaining,65,191))
  from.y=carrier.y+lerp(address.from.y-start.y,rise,attach)+(putt?0:wide*peak)
  // The rendered ocean never drops below sea level. Sample between point
  // and camera as well as under the eye, e.g. at the lip of a cliff.
  for(let i=1;i<=6;i++){
    const u=i/6
    const x=lerp(ball.x,from.x,u),z=lerp(ball.z,from.z,u)
    const y=Math.max(.08,e.clearance(h.n,x,z))
    from.y=Math.max(from.y,ball.y+(y-ball.y)/u+.78)
  }

  // Compose in angular space instead of aiming at a world-space midpoint.
  // This keeps the near ball large enough and the flag above the flight line.
  const toBall=ball.clone().sub(from)
  const toPin=cup.clone().sub(from)
  const ballYaw=Math.atan2(toBall.x,toBall.z)
  const holeYaw=Math.atan2(toPin.x,toPin.z)
  const yawGap=wrap(holeYaw-ballYaw)
  const half=fov*rad*.5
  const horiz=Math.atan(Math.tan(half)*aspect)
  const look=clamp(yawGap,-horiz*1.49,horiz*1.49)*.488*smooth(toPin.dot(f),0,1.2)
  const initialAim=Math.atan2(address.to.x-address.from.x,address.to.z-address.from.z)
  const yaw=initialAim+attach*wrap(ballYaw+look-initialAim)
  const depth=(d:Vector3)=>Math.max(.04,d.x*Math.sin(yaw)+d.z*Math.cos(yaw))
  const ballPitch=Math.atan2(-toBall.y,depth(toBall))
  const holePitch=Math.atan2(-toPin.y,depth(toPin))
  const addressDelta=address.to.sub(address.from)
  const initial=Math.atan2(-addressDelta.y,flat(addressDelta))
  const pull=clamp((ballPitch-holePitch)*.49+(putt?.011:.029),-.48*half,.64*half)
  const pitch=lerp(initial,ballPitch-pull,attach)
  const to=from.clone().add(v(Math.sin(yaw),-Math.tan(pitch),Math.cos(yaw)))
  return {from,to,fov,ball}
}

export function follow(s:Island,shot:Shot,swing:Swing,time:number,calm=false){
  const putt=swing.club===PUTTER
  const {from,to,fov,ball}=chase(s.e,s.h,shot,swing,time,s.camera.aspect,calm)
  s.view(from,to,fov)
  if(putt&&Math.hypot(ball.x,s.h.length-ball.z)<8.3)s.stick.root.visible=false
  s.golf.peg.visible&&=time<teeRelease
  s.shelter.copy(ball)
  s.placeBall(ball,time*32,putt,time)
  s.golf.core.visible=!(time>=shot.time && (shot.holed||shot.relief))
  s.sun.focus(ball.x,ball.y,ball.z,clamp(from.distanceTo(ball)*1.33,30,82))
  return ball
}
