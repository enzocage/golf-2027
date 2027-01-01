import * as T from 'three'
import { clamp, lerp, smooth, v } from '../geometry.ts'
import { place } from './anatomy.ts'
import type { Design } from './design.ts'
import type { Vec } from './sculpt.ts'

/** Direction of the fingers and the inside face of the palm. The
 * thumb is on the -Z side of the open hand. */
function palm(direction:Vec,inside:Vec){
  const y=direction.normalize()
  const z=inside.cross(y).normalize()
  const x=y.clone().cross(z)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}

// The outside foot can rest forward, with the weight over the opposite
// hip. Head, ribcage and hips counter-rotate in a relaxed standing pose.
const poses=[
  // stance, step, weight shift, shoulders, wrist x/z, tilt, roll, free hand
  [.144, .084, .048, .244,.205,-.321,.35,.093,'side'],
  [.132,-.058,-.043,-.102,.337,-.091,.108,.053,'grip'],
  [.187,-.072,-.054, .327,.167,-.402,.278,.047,'belt'],
  [.193, .071, .051, .132,.189,-.333,.491,.112,'side'],
  [.124, .106, .042, .272,.314,-.107,.197,.082,'grip'],
  [.186,-.014,-.018, .078,.263,-.327,.267,.094,'side'],
  [.129,-.054, .027, .353,.204,-.273,.379,.103,'side'],
  [.172, .073,-.049, .213,.189,-.302,.35,.205,'belt'],
  [.094, .128, .043, .279,.217,-.358,.106,.08,'belt'],
  [.14, -.083, .041,-.045,.289,-.284,.333,.21,'side'],
] as const

export function posture(p:Design){
  const [stance,step,weight,turn,x,z,tilt,roll,free]=poses[p.i]
  return {stance,step,weight,turn,x,z,tilt,roll,free}
}

/** Briefly read the line, look back down and settle the clubhead.
 * Positive waggle moves it away from the back of the ball. */
export function routine(p:Design,seconds:number,attention:number,putt:boolean){
  if(attention<=0)return {glance:0,waggle:0}
  const weight=smooth(attention,0,1)
  const t=(Math.max(seconds,0)/p.tempo)%(10.7+p.i%4)
  const start=1.12+.32*(p.i%3)
  const duration=p.mature?1.19:p.i===2?.76:.953
  const glance=smooth(t,start,start+.442)*(1-smooth(t,start+duration,start+duration+.417))
  const tap=(x:number)=>Math.sin(Math.PI*clamp(x,0,1))**2
  const wait=start+duration+.59
  const waggle=tap((t-wait)/.656)+(.32+.28*(p.i%2))*tap((t-wait-.66)/.473)
  return {glance:glance*weight*(putt?.613:.846),waggle:waggle*weight*(putt?.16:p.sway)}
}

type Frame={time:number,life:number,spine:Vec,rib:T.Quaternion,neck:Vec,gaze:T.Quaternion}

export function greeting(p:Design,f:Frame,amount:number,leap:number,celebrate=false,casual=0){
  const {time,life}=f
  const idle=palm(v(.174+.048*life,-1,.014),v(.125,0,-1))
  const {free}=posture(p)
  if(free==='belt')idle.slerp(palm(v(.224,-1,.22),v(-.867,-.053,-.46)),casual)
  if(free==='grip')idle.slerp(palm(v(.084,-.5,-1),v(-.114,-1,.27)),casual)
  const beat=Math.sin(time*(p.mature?5.4:7.8))
  const arc=Math.cos(time*(p.mature?5.4:7.8))
  let target=v(.247,1.549+.036*arc,.464+.057*beat)
  let pose=palm(v(-.067,1,.29*beat),v(1,0,.33))
  let curl=.046
  // Follow the moving brim or the rim of the spectacles. Keep the
  // fingertip in head space so the hand doesn't slide as the head nods.
  if(p.hat==='panama'||p.hat==='cap'||p.hat==='kerchief'||p.hat==='porkpie'){
    const glasses=p.hat==='kerchief',cap=p.hat==='cap'
    const contact=glasses?v(.127,.01,.095):cap?v(.147,.055,.129):
      p.hat==='porkpie'?v(.098,.044,.14):v(.114,.043,.173)
    const direction=glasses?v(-.27,.819,-.478):cap?v(-.68,.514,-.71):v(-.426,.631,-.777)
    pose=palm(direction,v(-.97,-.45,.089)).premultiply(f.gaze)
    const local=contact.multiplyScalar(p.head).applyQuaternion(f.gaze)
    target=f.neck.clone().add(local).sub(v(.025,.146,-.04).applyQuaternion(pose))
    curl=glasses?.388:.201
  }else if(p.i===2){
    target=v(.184,1.724+arc*.051,.569+beat*.079)
    pose=palm(v(-.094,1,.475*beat+.173),v(1,0,.1))
  }else if(p.i===5){
    // A small wave, near the shoulder.
    target=v(.281,1.393+.012*arc,.433+.031*beat)
    pose=palm(v(.134,1,.11*beat),v(1,0,.34))
    curl=.219
  }else if(p.i===6){
    target=place(f.spine,f.rib,.171,-.144,.125)
    pose=palm(v(.086,.633,-1),v(-1,-.18,.023)).premultiply(f.rib)
    curl=.132
  }else if(p.i===7){
    target=v(.304,1.486+.037*arc,.387+.026*beat)
    pose=palm(v(.181,1,-.189+.14*beat),v(1,0,.6))
    curl=.183
  }else if(p.i===8){
    // A dancer's outward sweep, palm up.
    target=v(.217,1.404+.071*arc,.703+.024*beat)
    pose=palm(v(.354,.197+.224*arc,1),v(.63,1,-.15))
    curl=.29
  }
  if(celebrate){
    target=v(.247,1.588+.147*leap,.431+.049*leap)
    pose=palm(v(.063,1,.129*beat-.19*leap),v(1,.04,.33))
    curl=.052
  }
  const lift=clamp(amount+leap*(1-amount),0,1)
  // Rotate through a palm-forward intermediate pose, avoiding an
  // ambiguous half turn between fingers down and fingers up.
  const forward=palm(v(1,.057,.137),v(.11,.29,-1))
  const q=idle.slerp(forward,lift).slerp(forward.slerp(pose,lift),lift)
  return {target,q,lift,curl:lerp(.96,curl,lift)}
}
