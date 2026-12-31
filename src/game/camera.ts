import { type Shot, type Swing, HZ, FRAME, PUTTER } from '../engine'
import type { Island } from '../world/island'
import { v, rad, up, smooth, lerp, clamp } from '../world/geometry'

export function trace(shot:Shot,time:number) {
  const {frames:f}=shot
  const k=clamp(time*HZ,0,f.length/FRAME-1)
  const i=Math.floor(k)*FRAME, j=Math.min(i+FRAME,f.length-FRAME)
  const axis=(a:number)=>lerp(f[i+a],f[j+a],k%1)
  return v(axis(0),axis(1),axis(2))
}

export function follow(s:Island,shot:Shot,swing:Swing,time:number){
  const putt=swing.club===PUTTER
  const a=swing.aim*rad
  const f=v(Math.sin(a),0,Math.cos(a)),side=v(f.z,0,-f.x)
  const ball=trace(shot,time)
  const early=trace(shot,Math.max(0,time-.24))
  const late=trace(shot,time+.24)
  const start=trace(shot,0)
  const end=trace(shot,shot.time)
  const from=start.clone().addScaledVector(f,-5.65).addScaledVector(up,2.12)
  const target=start.clone().addScaledVector(up,1.48)
  const height=Math.max(0,ball.y-s.e.land(s.h.n,ball.x,ball.z).y)
  if(putt){
    const d=end.distanceTo(start)
    const home=ball.clone().addScaledVector(f,-2.62).addScaledVector(up,1.29)
    home.addScaledVector(side,-.19)
    from.lerp(home,smooth(time,.03,.69))
    target.lerp(ball.clone().addScaledVector(f,Math.min(.85,d*.27)),smooth(time,0,.49))
  } else {
    const progress=smooth(time/Math.max(1.7,shot.air),.23,.97)
    const radius=lerp(11.5,6.1,progress)
    const theta=progress*2.19
    const chase=early.lerp(ball,progress).addScaledVector(f,-Math.cos(theta)*radius)
      .addScaledVector(side,Math.sin(theta)*radius)
      .addScaledVector(up,4.2+Math.min(7,height*.39))
    const y=s.e.land(s.h.n,chase.x,chase.z).y
    chase.y=Math.max(y+1.31,chase.y)
    const k=smooth(time,0,.56)
    from.lerp(chase,k)
    const look=ball.clone().lerp(late,.34*(1-progress)).addScaledVector(up,-Math.min(1.4,height*.072))
    target.lerp(look,smooth(time,0,.39))
  }
  s.view(from,target,44+Math.sin(Math.PI*smooth(time,0,shot.air||shot.time))*4)
  s.golf.peg.visible=false
  s.placeBall(ball,time*32,putt)
  s.golf.core.visible=!(time>=shot.time && (shot.holed||shot.water))
  s.sun.focus(ball.x,ball.y,ball.z,36)
  return ball
}
