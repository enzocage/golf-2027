import { clamp, lerp, smooth, TAU, v } from '../geometry.ts'
import type { Vector2, Vector3 } from 'three'

export type Cue='welcome'|'ace'|'birdie'|'cup'|'close'|'water'|'nudge'|'walk'|'watch'
export type Flight={elapsed:number,duration:number,ball:Vector3}
export type Attention={
  // A soft cue from the cove. The golf scene never needs pointer state.
  yaw:number, pitch:number, strength:number, rub:number, call:number, flutter:number, sneeze:number, sleep:number
}
export type Action={
  walk?:number, down?:number, graze?:number, nuzzle?:number, step?:number, stride?:number,
  snack?:number, plant?:number, attention?:Attention,
  event?:Cue, time?:number, seed?:number, flight?:Flight, putting?:boolean, calm?:boolean
}
export const goatScale=1.09

/** A short delay keeps her attention on the strike before following the
 * real ball. Soften over the blind spot and right above her nose. */
export function gaze(at:Vector3,angle:number,ball:Vector3,down:number){
  const x=ball.x-at.x,z=ball.z-at.z,y=ball.y-at.y-(.94-.29*down)*goatScale
  const distance=Math.hypot(x,z)
  const front=x*Math.cos(angle)-z*Math.sin(angle)
  const side=-z*Math.cos(angle)-x*Math.sin(angle)
  const weight=smooth(front/Math.max(.001,distance),-.999,-.9)*smooth(distance,.21,1)
  const yaw=clamp(Math.atan2(side,front),-1.24,1.24)*weight
  const pitch=clamp(Math.atan2(y,distance),-.52,.4)
  return {yaw,pitch}
}
export const pulse=(t:number,a:number,b:number,inTime:number,outTime=inTime)=>
  smooth(t,a,a+inTime)*(1-smooth(t,b-outTime,b))

// Independent deterministic rhythms. Sampling the same time backwards
// during a replay must never make the ears, jaw or feet snap to a new pose.
export function behaviour(t:number,wind:Vector2,yaw:number,action:Action,at=v()){
  const {event,time=t,walk=0,down=0,nuzzle=0,flight,seed=0,putting=false,calm=false}=action
  const attention=action.attention
  const rub=attention?.rub??0,call=attention?.call??0,flutter=attention?.flutter??0
  const engage=attention?.strength??0,sneeze=attention?.sneeze??0
  const u=t+seed
  const wave=(period:number,offset=0)=>(u+offset)%period
  const quiet=calm?.22:1
  const shot=flight?.elapsed
  const focus=flight?gaze(at,yaw,flight.ball,down):{yaw:0,pitch:0}
  const look=flight?pulse(flight.elapsed,-.186,flight.duration+1.33,.46,.99)*(calm?.31:1):0
  const startle=shot===undefined?0:pulse(shot,.018,.54,.11,.41)*(putting?.31:1)*quiet
  const watch=event==='welcome'?pulse(time%13,.1,5.67,1.21,.93):0
  const victory=event==='birdie'||event==='ace'||event==='cup'
  const perk=victory?pulse(time,.09,1.41,.4,.48):0
  const approach=event==='nudge'
  const gentle=event==='water'||event==='close'?pulse(time,.147,1.784,.684,.69):0
  const any=event!==undefined&&event!=='welcome'
  const graze=calm?0:clamp((action.graze??0)*(1-look)*(1-down),0,1)
  const relaxed=quiet*(1-engage)*(1-look)*(1-watch)*(1-graze)*(1-walk)*(1-nuzzle)*(any?0:1)
  const doze=Math.max(attention?.sleep??0,pulse(wave(37.6,14),24.7,30.9,1.72,1.68)*relaxed*(.38+.62*down))
  const curious=pulse(wave(27.1),.68,4.87,.97,1.51)*relaxed
  const listen=pulse(wave(19.43,2.1),10.57,14.61,1.03,1.16)*relaxed
  const shake=pulse(wave(41.47),19.43,20.44,.37,.31)*relaxed
  const flick=pulse(wave(13.71),4.61,5.108,.17,.262)*quiet
  const puff=pulse(wave(14.1),1.69,2.53,.39,.39)*(1-graze)*quiet
  const sniff=graze*(.53+.47*Math.sin(u*4.68))+.43*puff
  const chewCycle=pulse(wave(9.78,.41),.79,4.52,.62,.68)
  const bite=(.28+.72*chewCycle)*graze
  const snack=(action.snack??0)*(1-look)*quiet
  const chew=Math.max((1-graze)*(.36+.52*down)*chewCycle*relaxed+bite,smooth(snack,0,.4))*quiet
  const bleat=approach?pulse(time,.592,1.168,.069,.154):call
  const breath=Math.sin(u*2.52+.16*Math.sin(.82*u))
  const steps=action.step??time*1.41
  const stride=(action.stride??(.418*walk))/goatScale
  const roll=Math.sin(steps*TAU)
  const sway=walk*roll
  const weight=quiet*(.49*Math.sin(u*.687)+.34*Math.sin(u*1.13-1.4)+.48*listen)
  const ruffle=shake*Math.sin(u*22.38)+sneeze*Math.sin(u*16.8)*.72
  const stamp=pulse(wave(32.4),13.58,14.72,.23,.39)*relaxed*(1-down)
  const travel=walk*Math.cos(steps*TAU*2)
  const shift=v(.013*weight+.032*graze+.043*nuzzle-.013*down,
    breath*.0049-travel*.012-.279*down-.022*graze+.016*startle+.017*perk+.01*call-.013*sneeze,
    .015*weight+.016*sway-.022*stamp)
  const rollBody=.014*weight+.031*sway+.039*stamp
  const pitch=.008*breath+.022*travel-.057*graze+.044*perk-.015*down+.019*nuzzle
  const lean=lerp(-.52+.061*breath+.084*listen-.113*nuzzle+.097*look+.114*perk-.16*doze,
    -1.02,approach?.33*nuzzle:0)+.036*travel+.134*call-.15*rub-.114*sneeze
  const side=quiet*(.063*Math.sin(u*.917)+.062*Math.sin(.421*u))-.151*curious+.194*listen
  const aim=attention?.yaw??0
  const turn=lerp(lerp(lerp(side+.12*nuzzle,-.305,watch),focus.yaw*.45,look),.484*aim,engage)+.057*ruffle
  const glance=relaxed*(.216*Math.sin(.787*u)+.168*Math.cos(.623*u)-.681*curious+.449*listen)
  const heading=lerp(glance-.14-.255*gentle+.065*travel,-.88,watch)
  const headYaw=lerp(lerp(heading,focus.yaw,look),aim,engage)*(1-graze)*(1-.96*nuzzle)+.164*ruffle+.106*graze*Math.sin(u*2.3)
  const lift=-.046+.036*breath-.087*curious-.13*gentle+.111*perk-.234*doze+.085*flick-.101*nuzzle+.041*travel
  const attentive=lerp(lerp(lift,focus.pitch+.027,look),attention?.pitch??0,engage)
  const headPitch=lerp(attentive+.166*startle-.313*sneeze,-1.013-.043*sniff,graze)
  const tilt=.044*weight+.164*curious-.183*listen+.132*watch-.087*gentle+.112*ruffle+rub*(.256+.097*Math.sin(5.24*t))+.128*flutter+.036*graze*Math.sin(1.48*u)
  const blip=(t:number)=>pulse(t,0,.204,.059,.11)
  const blink=Math.max(blip(wave(4.197,1.713)),blip(wave(7.617,3.85)),blip(wave(16.42,.614)),
    doze*.973,shake*.71,bleat*.452,startle*.54,rub*.967,sneeze)
  const wiggle=pulse(wave(7.896),.852,2.34,.423,.361)+pulse(wave(13.173),6.4,6.968,.179,.235)
  const joy=perk+nuzzle*.5+.71*rub+.68*call
  const tail=quiet*((wiggle+joy)*.506*Math.sin(u*18.7)+.101*Math.cos(u*2.167)+.116*sway)
  const angle=yaw+headYaw
  const windSide=wind.y*Math.cos(angle)+wind.x*Math.sin(angle)
  const windFront=wind.x*Math.cos(angle)-wind.y*Math.sin(angle)
  const gust=clamp(wind.length()/18,0,1.25)
  const ear=(s:number)=>{
    const x=wave(s===1?6.31:8.249,s===1?2.36:.77)
    const catchFly=(pulse(x,0,.384,.099,.272)+.54*pulse(x,.38,.675,.093,.198))*quiet
    const signal=.21*perk+.33*startle+.13*listen+.132*watch+.141*look-.31*doze+.26*call-.289*rub+.31*flutter
    const ripple=.092*gust*Math.sin(u*10.79+s*1.32)*quiet
    const sweep=clamp(windFront*.027,-.47,.53)
    const bend=clamp(windSide*.021,-.389,.41)
    const lift=.034+.066*Math.sin(u*2.31+s)+.37*catchFly+.073*s*curious
    return v(-s*(lift+signal+.46*ruffle+ripple)-bend,
      s*(-.177+sweep-.287*catchFly+.079*ruffle+.2*listen)-.046*tilt,-.021+.025*breath+.268*catchFly)
  }
  const motion=quiet*(.063*Math.sin(3.1*u)+.24*walk*roll+.263*ruffle+.206*startle+.083*stamp+.185*sneeze+.18*rub*Math.sin(t*5.47))
  const ring=Math.max(shake,walk,stamp,sneeze)
  const nibble=5.9*u+.34*Math.sin(2.36*u)
  const jaw=-(.087*chew*(.57+.43*Math.cos(nibble*1.8))+.225*bleat*(.83+.17*Math.sin(24*u)))
  return {shift,rollBody,pitch,lean,turn,headYaw,headPitch,tilt,blink,tail,ear,motion,steps,stride,stamp,ring,snack,
    walk,down,graze,nuzzle,breath,travel,sway,chew,bleat,jaw,nibble,bend:windSide*.01,
    wag:wiggle,joy,gust,sniff,look,perk,doze,startle,ruffle,watch,weight}
}
export type Mood=ReturnType<typeof behaviour>
