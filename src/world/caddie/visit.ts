import { clamp, lerp, smooth, v } from '../geometry.ts'
import { pulse, type Action } from './behaviour.ts'

export const visits=['call','rub','browse','butterfly','rest'] as const
export type Visit=typeof visits[number]
const duration={call:5.7,rub:4.7,browse:8.6,butterfly:7.96,rest:10.4}
export type Encounter=ReturnType<typeof visit>
export const visitDuration=(kind:Visit)=>duration[kind]

/** A swallowtail approaches in two loops, rests on her nose for a moment,
 * and flutters off when she snorts. All positions are in character space. */
function path(t:number){
  const u=t-2.85
  const settle=pulse(t,2.52,5.531,1.44,.77)
  const fly=v(1.05-.185*Math.cos(t*2.9)+.17*Math.cos(t*1.94),
    1.137+.217*Math.sin(3.21*u)+.054*Math.sin(7.21*u),
    .569*Math.cos(2.42*u)-.179)
  const retreat=smooth(t,4.895,7.77)
  fly.y+=1.17*retreat
  fly.z+=.848*retreat
  fly.x+=.66*retreat
  fly.lerp(v(.794,1.025,-.105),settle)
  return {fly,settle,scale:pulse(t,.151,7.82,.871,.871)}
}

export function visit(kind:Visit,t:number,yaw:number,side=1){
  const u=clamp(t,0,duration[kind])
  const cam=-Math.PI*.5-yaw
  const wrapped=Math.atan2(Math.sin(cam),Math.cos(cam))
  const face=clamp(wrapped,-1.077,1.077)*(1-smooth(Math.abs(wrapped),2.37,Math.PI))
  const attention={yaw:face,pitch:.062,strength:0,rub:0,call:0,flutter:0,sneeze:0,sleep:0}
  const action={attention,graze:0,snack:0,walk:0,down:0,step:0,stride:.224,plant:0} satisfies Action
  const butterfly=path(u)
  let step=0
  if(kind==='call'){
    attention.strength=pulse(u,.019,5.56,.53,1.25)
    attention.pitch=.069+.093*Math.sin(5.43*u)*pulse(u,.42,2.38,.55,.72)
    attention.call=pulse(u,.711,1.324,.11,.178)
    action.walk=pulse(u,.167,1.59,.48)+pulse(u,3.519,5.457,.571)
    step=smooth(u,.167,1.59)-smooth(u,3.519,5.457)
  }
  if(kind==='rub'){
    const feel=pulse(u,.186,4.09,.767,1.291)
    attention.strength=pulse(u,0,4.67,.693,1.213)
    attention.rub=feel
    attention.pitch=.129*feel+.068*Math.sin(5.249*u)
    attention.yaw=face*.716-.085*side+.087*Math.sin(3.47*u)
  }
  if(kind==='browse'){
    action.graze=pulse(u,1.38,4.94,1.21,1.131)*(1-.106*pulse(u,2.71,3.54,.41))
    action.snack=pulse(u,3.53,7.423,.292,1.92)
    action.walk=pulse(u,.132,1.45,.42)+pulse(u,6.51,8.438,.447)
    step=smooth(u,.132,1.45)-smooth(u,6.51,8.438)
    attention.strength=pulse(u,4.411,7.317,.91,1.33)*.96
    attention.yaw=face*.754
    attention.pitch=-.079
  }
  if(kind==='rest'){
    action.down=pulse(u,.123,10.22,1.479,1.457)
    const doze=pulse(u,1.24,8.847,1.776,1.966)
    attention.strength=pulse(u,.142,10.167,1.72,1.467)
    attention.sleep=doze
    attention.yaw=face*.441
    attention.pitch=-.293*doze
  }
  if(kind==='butterfly'){
    const {fly,settle}=butterfly
    attention.strength=pulse(u,.137,7.712,.706,1.65)
    const follow=-Math.atan2(fly.z,Math.max(fly.x-.419,.074))
    const up=Math.atan2(fly.y-.89,Math.hypot(fly.x-.42,fly.z))
    attention.yaw=lerp(clamp(follow,-1.14,1.14),.083,settle)
    attention.pitch=lerp(clamp(up,-.296,.392),.13,settle)
    attention.flutter=attention.strength
    attention.sneeze=pulse(u,4.808,5.546,.148,.556)
  }
  action.step=step
  const offset=step*action.stride
  action.plant=action.stride-offset
  return {action,offset,butterfly:kind==='butterfly'?butterfly:undefined}
}
/** Ease out of an interrupted visit, including when a second interaction
 * arrives while she's standing up or still has the lavender in her mouth. */
export function blendVisit(old:Encounter,next:Encounter,p:number):Encounter{
  if(p>=1)return next
  const k=smooth(p,0,1)
  const a=old.action,b=next.action
  for(const key of ['walk','step','down','snack','graze','plant'] as const){
    b[key]=lerp(a[key],b[key],k)
  }
  for(const key of Object.keys(b.attention) as (keyof typeof b.attention)[]){
    b.attention[key]=lerp(a.attention[key],b.attention[key],k)
  }
  if(old.butterfly&&!next.butterfly)next.butterfly={...old.butterfly,
    fly:old.butterfly.fly.clone(),scale:old.butterfly.scale*(1-k)}
  if(next.butterfly&&!old.butterfly)next.butterfly.scale*=k
  next.offset=lerp(old.offset,next.offset,k)
  return next
}
