import type { Engine, Point, Swing, Wind } from '../engine.ts'
import type { ReplayData } from './director.ts'
import { read, save } from '../ui/elements.ts'
import { holes } from './course.ts'
import { createDuel, validateDuel, type Rules, type Duel } from './duel.ts'
import { playerId } from './players.ts'
import { localWeather, validWeather, type Weather } from './weather.ts'

export const routes={
  short:'Inselperlen',out:'Hinweg',back:'Rückweg',full:'Inseltag',practice:'Training',open:'Freie Runde'
}
export type Route=keyof typeof routes
export function itinerary(route:Route,first=1){
  if(route==='short')return [3,8,16]
  if(route==='out')return holes.slice(0,9)
  if(route==='back')return holes.slice(9)
  if(route==='practice')return [first]
  if(route==='open')return [...holes.slice(first-1),...holes.slice(0,first-1)]
  return [...holes]
}

/** Keep inputs, not hundreds of flight frames, in the save. */
export type Stroke={n:number,point:Point,player:number,swing:Swing,number:number,wind:Wind,at:number}
export type Progress={
  v:1,route:Route,first:number,n:number,point:Point,hits:number,scores:number[],
  weather:Weather,last?:Stroke,roughRun?:number,done:boolean,pickedUp:boolean,duel?:Duel
}

export function start(route:Route='short',first=1,weather=localWeather(),rules?:Rules):Progress{
  const n=itinerary(route,first)[0]
  const fresh:Progress={v:1,route,first:n,n,weather,point:{x:0,z:0},hits:0,scores:[],done:false,pickedUp:false}
  if(rules?.skill&&route!=='practice')fresh.duel=createDuel(rules)
  return fresh
}
export const course=(p:Progress)=>itinerary(p.route,p.first)
export const finished=(p:Progress)=>p.done&&p.scores.length+1===course(p).length&&(!p.duel||!!p.duel.live)
export function posted(e:Engine,p:Progress):Duel|undefined{
  const d=p.duel
  if(!d)return
  return p.done&&d.live?{...d,scores:[...d.scores,d.live.hits-e.original(p.n).par]}:d
}
export const card=(e:Engine,p:Progress)=>p.done?[...p.scores,p.hits-e.original(p.n).par]:p.scores.slice()
export function advance(e:Engine,p:Progress):Progress{
  if(!p.done||finished(p)||p.duel&&!p.duel.live)throw new Error('Bahn noch offen oder Runde beendet')
  const scores=card(e,p)
  const next={...p,scores,n:course(p)[scores.length],hits:0,done:false,pickedUp:false,point:{x:0,z:0}}
  if(p.duel)next.duel={...posted(e,p)!,live:undefined}
  return next
}
export function recover(e:Engine,s:Stroke):ReplayData{
  const current=e.hole(s.n)
  try{
    e.climate(s.n,s.wind)
    return {...s,shot:e.shoot(s.n,s.point,s.swing)}
  } finally {e.climate(s.n,current)}
}

const hole=(v:number)=>Number.isInteger(v)&&v>=1&&v<=18
const point=(p:Point)=>p&&Math.abs(p.x)<1000&&Math.abs(p.z)<2000&&Number.isFinite(p.x)&&Number.isFinite(p.z)
function validLast(s?:Stroke){
  if(!s||!hole(s.n)||!point(s.point)||!s.wind||!s.swing||!Number.isFinite(s.at)||s.at<0||
    !Number.isInteger(s.number)||s.number<1||s.number>11)return
  const {wx,wz,gust,phase}=s.wind
  const {club,power,aim,timing,path,curve,loft,range}=s.swing
  if(![wx,wz,gust,phase,club,power,aim,timing,path,curve,loft,range].every(Number.isFinite)||
    Math.hypot(wx,wz)>24.001||gust<0||gust>.45||!Number.isInteger(club)||club<0||club>10||
    power<0||power>1.081||Math.abs(timing)>2||Math.abs(path)>60||range<0||range>100||
    Math.abs(curve)>1||Math.abs(loft)>1)return
  return {n:s.n,point:s.point,at:s.at,number:s.number,player:playerId(s.player),wind:{wx,wz,gust,phase},
    swing:{club,power,aim,timing,path,curve,loft,range}}
}

export function validate(e:Engine,value:unknown):Progress|undefined{
  if(!value||typeof value!=='object')return
  const p=value as Progress
  const {n,point:lie,hits,scores}=p
  if(!hole(n)||!point(lie)||!Number.isInteger(hits)||hits<0||hits>e.original(n).par+6||
    !Array.isArray(scores)||scores.length>=18||(!scores.length&&!hits))return
  // The initial solo build saved the current hole and the previous scores only.
  const legacy=p.v===undefined
  if(!legacy&&(p.v!==1||!Object.hasOwn(routes,p.route)||typeof p.route!=='string'||!hole(p.first)))return
  const first=legacy?(n-1-scores.length+18)%18+1:p.first
  const current=start(legacy?'open':p.route,first,legacy?localWeather():validWeather(p.weather))
  const list=course(current)
  if(list[scores.length]!==n||!scores.every((x,i)=>Number.isInteger(x)&&x>=1-e.original(list[i]).par&&x<=6))return
  const done=!!p.done||hits===e.original(n).par+6
  if(done&&!hits)return
  if(p.duel){
    const checked=validateDuel(e,p.duel,current.weather,list,scores)
    if(!checked)return
    current.duel=checked
  }
  if(p.roughRun!==undefined&&Number.isInteger(p.roughRun)&&p.roughRun>=0&&p.roughRun<3)current.roughRun=p.roughRun
  const last=validLast(p.last)
  if(last&&last.n!==n&&last.n!==list[scores.length-1])return
  return {...current,n,point:{x:lie.x,z:lie.z},scores:[...scores],hits,last,done,pickedUp:done&&!!p.pickedUp}
}

let active:Progress|undefined
let previous:Progress|undefined
export function commit(p:Progress){
  active=structuredClone(p)
  if(finished(p)){
    previous=active
    save('recent',p)
  }
  return save('solo',p)
}
export function resume(e:Engine){
  const p=validate(e,active??read('solo',null))
  if(p&&!finished(p))return p
}
export function recent(e:Engine){
  const p=validate(e,previous??read('recent',null))
  if(p&&finished(p))return p
}
