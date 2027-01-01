import * as T from 'three'
import { clamp, lerp, smooth, v } from '../geometry.ts'
import { contactRadius, teeHeight } from './contact.ts'
import type { Motion } from '../player.ts'
import { ankle, forearm, hinge, hipSpacing, kneeAt, ori, place, upperArm } from './anatomy.ts'
import { greeting, posture, routine } from './gestures.ts'
import type { Design } from './design.ts'
import type { Vec } from './sculpt.ts'

// Character space faces +X, flag to +Z. Positive angles turn towards the
// green. The golfer, ball and club are transformed together onto the slope.
export function setup(p:Design,club:number){
  const putt=club===10,wood=club<2
  const side=putt?.66:wood?1.008-club*.025:.922-.014*(club-2)
  const forward=putt?.016:wood?.123-club*.02:.072-.009*(club-2)
  const stance=(putt?.151:wood?.244:.216-.0048*(club-2))+(p.hip-.17)*.44
  const toe=putt?.048:wood?.057:.049
  return {side,forward,stance,toe}
}

function motion(state:Motion,p:Design){
  const {back,putt,club,through,rest=0,release=0}=state
  const power=clamp(state.effort??Math.max(back,through),0,1.08)
  const step=clamp(state.follow??through,0,1)
  const maxArc=(club<2?1:1-.022*(club-1))*p.coil
  const amplitude=(a:number)=>clamp(a*(1+.089*(1-a))*maxArc,0,1.075)
  const wind=amplitude(clamp(back,0,1.08))
  const turn=smooth(release,0,1)*(1-step)
  const full=amplitude(power)
  // Match the angular speed on the last centimetres of the downswing
  // to the start of the follow-through. A tap has no minimum flourish.
  const after=full*(1+.209*(1-full))*p.finish
  const entry=power*maxArc*1.089*2*(state.timeRatio??(.565*p.tempo/.24))/Math.max(.0001,after)
  const progress=(rate:number)=>step+(entry*rate-1)*step*(1-step)**6
  const handStep=progress(1.485/(2.51*3.65))
  // A full swing holds the wrist angle through the transition so the
  // head reaches its highest speed at the ball. A small chip is quiet.
  const unhinge=.985*smooth(full,.128,.86)
  const clubStep=progress((2.955+unhinge)/(3.51*4.44))
  const strike=putt?0:full*turn*(1-step)
  // Lower body changes direction first, chest follows, hands store lag
  // until the last third of the downswing. Angles meet at impact.
  const loading=putt?0:wind*(1-smooth(release,0,.92))
  const torso=wind*(1-.45*smooth(release,0,1))
  const hands=putt?0:wind
  const lag=putt?0:full*Math.sin(release*Math.PI)**2*(.2+.63*release)
  const fast=1-(1-step)**2.32
  const roll=putt?.242*(back-through)+.056:0
  const finish=putt?0:fast*after
  const waist=putt?0:-.755*loading+.57*strike+1.45*finish
  const shoulders=putt?0:-1.55*torso+.173*strike+1.842*finish
  const shift=putt?0:p.sway*(-.064*loading+.06*strike+.133*finish)
  const tilt=(putt?.631:club<2?.484:.529+.0097*(club-2))*(1-smooth(finish,.033,.96)*.917)
  return {hands,lag,finish,after,handStep,clubStep,unhinge,waist,shoulders,shift,tilt,roll,strike,rest,step,power,loading}
}
type Stage=ReturnType<typeof motion>

function silhouette(p:Design,t:number,state:Motion,k:Stage){
  const {walk=0,lean=0,fall=0,sit=0,joy=0,miss=0,sad=0,curl=0,wave=0}=state
  const {finish,shift,waist,shoulders,tilt,roll,rest,loading,strike}=k
  const ready=1-rest
  const {glance,waggle}=routine(p,state.addressTime??0,(state.attention??0)*(1-smooth(state.back,0,.26)),state.putt)
  const time=t*p.stride+p.i*.83
  const life=Math.sin(time*1.877)
  const stride=walk*(state.stride??Math.sin(time*9.5))
  const style=posture(p)
  const casual=state.portrait?rest:0
  const height=-.01*casual-.025*stride*stride+joy*.15-.082*curl-.458*sit-.24*sit*(state.perch?1:0)-.647*fall
  const poise=style.weight
  const sway=rest*(.013*Math.sin(time*1.08)+poise)*(1-walk)
  const base=v(lerp(-.071+.048*finish,-.004,rest)+miss*.123,
    p.leg+height-lerp(.048+.021*strike-.025*Math.min(1,finish),.015,rest)+.003*life,
    shift*ready+sway)
  const nod=[-.069,-.138,.065,-.076,.012,-.098,-.191,-.052,.099,-.145][p.i]
  const pitch=ready*(-.071-.084*strike-(state.putt?0:.114*loading)-.122*finish+roll)+lean*.24+rest*(.023*life-.727*poise-.055*wave)
  const bend=lerp(tilt,.05+.027*life-.264*nod*wave,rest)+.176*sad+.218*curl-1.42*fall+.051*miss-.04*glance
  const hips=ori(ready*(.036*loading-.071*finish)-.026*stride,
    -(waist*ready+rest*.079*Math.sin(time*.7)+stride*.154-casual*.39*style.turn),-.158*ready-.14*curl+.74*fall)
  const trunk=ori(pitch*.64,-ready*(waist*.39+shoulders*.61)-.08*rest-.51*casual*(style.turn-.147),-bend*.877)
  const rib=ori(pitch,-shoulders*ready-.061*glance-rest*(.147+.069*life)-casual*(style.turn-.147)-.11*stride,-bend)
  // The axis of the spine is independent of shoulder rotation. The lead
  // shoulder descends under the chin on the way back and rises through it.
  const spine=place(base,ori(pitch*.433,0,-bend),0,p.high-p.leg+.004*life,0)
  const middle=place(base,ori(pitch*.33,0,-bend*.916),0,(p.high-p.leg)*.49,0)
  const neck=place(spine,ori(pitch*.5,0,-bend*.94),.026,p.neck-p.high,0)
  if(!state.putt)neck.z+=ready*(.046*loading-.031*strike)
  const follow=state.putt?.706*smooth(k.step,.19,.968):smooth(k.step,.039,.57)
  const track=clamp(ready*(follow+glance)+rest*(state.look||0),-.4,1.3)
  const gaze=ori(rest*(.073*wave+.049*life+poise)+miss*.074-.12*lean,
    -ready*(.024+.09*loading)-1.392*track-rest*(.283+.092*life),
    lerp(state.putt?-.819+.624*track:-.69+.768*track,.027+.028*life+nod*wave,rest)+.12*joy-.27*sad-.24*curl+.91*fall,
    'YXZ')
  const shouldersAt=(s:number)=>place(spine,rib,.008,0,p.shoulder*s)
  return {time,life,stride,glance,waggle,casual,style,base,hips,trunk,rib,spine,middle,neck,gaze,shouldersAt}
}
type Frame=ReturnType<typeof silhouette>

function lowerBody(p:Design,s:number,state:Motion,k:Stage,f:Frame){
  const {fall=0,leap=0,walk=0,sit=0}=state
  const {rest,finish,strike}=k
  const {stance}=setup(p,state.club)
  const step=s*f.stride
  const {style,casual}=f
  const back=s<0
  const lift=back?smooth(finish+.22*strike,.088,.9)*(1-rest):0
  const hip=place(f.base,f.hips,0,0,hipSpacing(p)*s)
  const yaw=s*(state.putt?.1:back?.13:.315)*(1-walk)+lift*1.33+casual*(style.turn-.107)
  const foot=ori(0,-yaw,-lift*1.02-leap*.43+fall*.84+.35*step,'YXZ')
  const origin=v(.015-.023*s+step*.21-leap*.072+casual*(style.step+.023)*s,
    ankle+Math.max(0,step)*.101+leap*.222+fall*.045,s*(lerp(stance,.156,rest)+casual*(style.stance-.156)-walk*.039))
  if(back){
    // Pivot around the toe. The heel rises without sliding the shoe.
    const tip=v(.18,-ankle,0)
    origin.add(tip.clone().applyQuaternion(ori(0,.13,0))).sub(tip.applyQuaternion(foot))
  }
  origin.lerp(v(.436,.086+(state.perch?.179:0),s*.17),sit)
  origin.lerp(v(.726,.121+Math.abs(s)*.04,s*.212),fall)
  const dir=place(v(),ori(0,-(yaw*.51+lift*.325+.49*k.waist*(1-rest)),0),1,.11,s*.15)
  dir.lerp(v(-.3,1,.1*s),fall)
  const knee=hinge(hip,origin,dir,p.leg-kneeAt(p),kneeAt(p)-ankle)
  return {s,hip,knee,ankle:origin,foot}
}
// The shaft's local Y runs down from the grip. X points to the toe,
// -Z is the face normal at impact. Construct the frame from the actual
// ball location, including the tee and the gradient under the player's feet.
export function address(p:Design,state:Motion){
  const {putt,club}=state
  const {toe}=setup(p,club)
  const radius=(state.radius??contactRadius(putt))/p.size
  // Standalone poses without a lie retain the original one-metre mark.
  const target=state.ball?.clone()??v(1/p.size,radius+(state.tee?teeHeight/p.size:0),0)
  const face=target.add(v(0,0,-radius))
  const tilt=putt?.631:club<2?.484:.529+.0097*(club-2)
  const high=p.leg-.048+(p.high-p.leg)*Math.cos(tilt)
  const reach=putt?.114:club<2?.205:.171-.0062*(club-2)
  const grip=v(-.071+(p.high-p.leg)*Math.sin(tilt)+reach,
    high-p.arm*.942+(putt?.041:.021)+.59*reach**2,
    putt?-.004:club<2?-.028:.009)
  const delta=face.clone().sub(grip)
  const length=Math.sqrt(Math.max(.01,delta.lengthSq()-toe**2))
  const angle=Math.atan2(delta.x,-delta.y)-Math.asin(clamp(toe/Math.hypot(delta.x,delta.y),-1,1))
  const x=v(Math.cos(angle),Math.sin(angle),0)
  const y=delta.addScaledVector(x,-toe).normalize()
  const z=v().crossVectors(x,y).normalize()
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
  // The shaft may lean towards the target as well as across the feet.
  // Counter both rotations so the striking plane is square to +Z at contact.
  const headFrame=q.clone().invert().multiply(ori(Math.PI,0,0))
  return {x,q,grip,length,toe,face,headFrame}
}

export const wristOffset=(s:number)=>v(-.023,-.032*s-.041,-s*.032)
const wristAt=(q:T.Quaternion,s:number)=>wristOffset(s).applyQuaternion(q)

/** A two-lever arc. The club stays in the hands while its angle to
 * the lead forearm changes throughout the takeaway and the release. */
function clubPose(p:Design,state:Motion,k:Stage,f:Frame){
  const {q,grip,length,x,toe,headFrame}=address(p,state)
  const {hands,lag,finish,step,after,rest}=k
  const {putt,through,back,walk=0,fall=0,sit=0,leap=0}=state
  const pivot=grip.clone()
  if(putt){
    const arc=.242*(through-back)
    const rotation=ori(-arc,0,0)
    const center=v(0,p.high-.159,0)
    pivot.sub(center).applyQuaternion(rotation).add(center)
    q.premultiply(rotation)
  }else{
    // At halfway the shaft points parallel to the target line. At the
    // top it points across the back shoulder. Hands lead through impact.
    const u=hands
    const a=1.485*u+.794*smooth(u,.345,1)
    const b=(1-(1-k.handStep)**3.65)*2.51*after
    const theta=a-b
    const load=Math.sin(u*Math.PI)
    const radius=.544
    pivot.x+=.03*load*load-.442*smooth(u,.47,.964)-.61*smooth(finish,.195,.98)
    pivot.y+=radius*(1-Math.cos(theta))+.038*finish+.11*smooth(u,.62,.97)
    pivot.z-=radius*Math.sin(theta)+.107*smooth(u,.31,1)-.041*smooth(finish,.43,1)
    pivot.x-=.056*lag
    pivot.y-=.036*lag
    const uncock=k.unhinge*u*(1-smooth(u,0,.626))*smooth(state.release??0,.45,.72)
    const cock=2.955*u+1.44*smooth(u,.24,1)+.297*lag+uncock
    const flight=after*(3.51*(1-(1-k.clubStep)**4.44)+1.088*smooth(step,.187,.762))
    const flatten=.149*smooth(u,.31,1)+.187*smooth(finish,.26,.88)
    const axis=x.clone().applyQuaternion(ori(0,0,-flatten))
    const arc=new T.Quaternion().setFromAxisAngle(axis,cock-flight)
    q.premultiply(arc)
    q.premultiply(ori(0,-.196*smooth(u,.697,.968),0))
    const wrap=smooth(step,.21,.92)*smooth(finish,.29,.813)
    q.premultiply(ori(-.647*wrap,.825*wrap,0,'YXZ'))
    q.multiply(ori(0,-1.03*smooth(u,0,.84)+1.28*smooth(finish,0,.87),0))
  }
  if(f.waggle>0){
    // Lift just clear of the turf. Both hands follow the same grip.
    q.premultiply(new T.Quaternion().setFromAxisAngle(x,.085*f.waggle))
    pivot.y+=.018*f.waggle
    pivot.z-=.023*f.waggle
  }
  const {style,casual}=f
  const forward=lerp(.346,style.tilt,casual)
  const across=lerp(.143,style.roll,casual)
  const carry=ori(across+.029*f.life+.303*leap,0,forward+walk*.33+.088*f.stride,'ZXY')
  const normal=carry.multiply(ori(Math.PI,0,0))
  const idle=v(lerp(.231,style.x,casual)+.13*f.stride-.06*walk+.017*Math.sin(f.time*1.17),
    Math.max(.761,p.high-p.arm+.05)+.019*f.life+.033*f.stride,lerp(-.339,style.z,casual))
  normal.premultiply(ori(0,0,-.54*fall))
  idle.y+=.17*leap-.064*(state.curl??0)
  idle.lerp(v(.335,.618,-.159),sit)
  idle.lerp(v(-.53,.1,-.563),fall)
  const unload=4*rest*(1-rest)
  const drop=smooth(finish,0,.81)*unload
  pivot.lerp(idle,rest)
  pivot.addScaledVector(place(v(),f.rib,.384,-.174,.058),drop)
  pivot.y+=unload*.071*(1-drop)
  // Determine which way to unwind against a constant rest frame. The
  // animated wrist can cross the quaternion hemisphere boundary as the
  // golfer breathes. A per-frame shortest arc could reverse mid-gesture.
  const neutral=ori(.143,0,.346,'ZXY').multiply(ori(Math.PI,0,0))
  const sign=q.dot(neutral)<0?-1:1
  const w=1-rest
  q.set(q.x*w+sign*rest*normal.x,q.y*w+sign*rest*normal.y,
    q.z*w+sign*rest*normal.z,q.w*w+sign*rest*normal.w).normalize()

  const lead=f.shouldersAt(1),trail=f.shouldersAt(-1)
  const lengthArm=upperArm(p)+forearm(p)
  const offA=wristAt(q,1),offB=wristAt(q,-1)
  const clampReach=(anchor:Vec,offset:Vec,amount:number)=>{
    const dir=pivot.clone().add(offset).sub(anchor),len=dir.length()
    if(len>lengthArm-.0012)pivot.addScaledVector(dir,amount*((lengthArm-.0012)/len-1))
  }
  const blend=putt?0:smooth(k.hands+step,0,.163)
  for(let i=0;i<3;i++){
    clampReach(lead,offA,blend*(1-rest))
    clampReach(trail,offB,Math.max(smooth(rest,0,.266),blend))
  }
  const low=place(pivot,q,toe,length,0).y
  if(low<.061&&rest>0)pivot.y+=(.061-low)*smooth(rest,.13,.69)
  const sweet=place(pivot,q,toe,length,0)
  const hello=rest>0?greeting(p,f,state.wave??0,leap,state.joy!==undefined,casual):undefined
  const arm=(s:number,shoulder:Vec,wrist:Vec)=>{
    const {wave=0,lean=0,toss=0}=state
    const trail=s<0
    const free=place(f.spine,f.rib,.068-f.stride*.187,-p.arm*.891,p.shoulder+.109)
    free.x+=.033*f.life
    if(!trail&&hello){
      if(style.free==='grip'&&casual>0){
        // Rest the palm on the end cap even as the shaft sways.
        const cap=place(pivot,q,0,-.157,0)
        free.lerp(cap.sub(v(.018,.064,.002).applyQuaternion(hello.q)),casual)
      }
      if(style.free==='belt')free.lerp(place(f.base,f.hips,.083,.108,p.waist+.043),casual)
      free.lerp(hello.target,hello.lift)
      const curve=4*hello.lift*(1-hello.lift)
      free.x+=curve*.183
      free.z+=curve*.083
    }
    free.lerp(v(.398,.743,.123),sit*(1-wave))
    free.lerp(v(.305,.768,.261+lean*.07),Math.abs(lean))
    free.lerp(v(.296+toss*.251,.934+toss*.353,.186),toss)
    free.lerp(v(-.524,.134,.624),fall)
    if(!trail)wrist.lerp(free,rest)
    // Keep relaxed and gesturing hands inside the same two-bone reach
    // envelope as the locked grip, even on a large step or a tumble.
    if(rest>.93&&(!trail||fall>.14||sit>.1)){
      const range=wrist.distanceTo(shoulder)
      if(range>lengthArm-.002)wrist.lerp(shoulder,1-(lengthArm-.002)/range)
    }
    const pole=place(v(),f.rib,-.51,-.89,s*.6)
    pole.x-=.321*(1-rest)
    pole.y-=.38*(hands+finish)
    pole.z+=s*.31
    pole.lerp(v(-.87,-.33,.71*s),smooth(rest,0,.62))
    if(!trail){
      if(style.free==='grip')pole.lerp(v(-.28,-.48,.65),casual)
      if(style.free==='belt')pole.lerp(v(-.29,-.269,1),casual)
      pole.lerp(v(.093,-.78,.74),wave)
    }
    const elbow=hinge(shoulder,wrist,pole,upperArm(p),forearm(p))
    return {s,shoulder,elbow,wrist}
  }
  const arms=[arm(-1,trail,pivot.clone().add(offB)),arm(1,lead,pivot.clone().add(offA))]
  return {pivot,q,length,sweet,arms,toe,headFrame,hello}
}

export function swingPose(p:Design,t:number,state:Motion){
  const k=motion(state,p)
  const f=silhouette(p,t,state,k)
  const club=clubPose(p,state,k,f)
  const legs=[lowerBody(p,-1,state,k,f),lowerBody(p,1,state,k,f)]
  return {k,f,club,legs}
}
export type Pose=ReturnType<typeof swingPose>
