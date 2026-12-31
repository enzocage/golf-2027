import type { Hole, Wind } from '../engine.ts'
import { read } from '../ui/elements.ts'

export type Weather={mode:'course'|'custom',speed:number,bearing:number,gust:number}
export const insel:Weather={mode:'course',speed:4,bearing:65,gust:.12}
const bounded=(n:number,a:number,b:number,fallback:number)=>Number.isFinite(n)?Math.min(b,Math.max(a,n)):fallback

export function validWeather(value?:Partial<Weather>|null):Weather{
  return {mode:value?.mode==='custom'?'custom':'course',
    speed:bounded(value?.speed!,0,24,insel.speed),
    bearing:bounded(value?.bearing!,0,359,insel.bearing),
    gust:bounded(value?.gust!,0,.45,insel.gust)}
}
export function localWeather(){return validWeather(read('weather',insel))}

export const windNames=['Windstill','Leiser Zug','Leichte Brise','Schwache Brise','Mäßige Brise','Frische Brise',
  'Starker Wind','Steifer Wind','Stürmischer Wind','Sturm','Schwerer Sturm','Orkanartiger Sturm','Orkan']
export function force(mps:number){
  return [.3,1.6,3.4,5.5,8,10.8,13.9,17.2,20.8,24.5,28.5,32.7].filter(v=>mps>=v).length
}
export function direction(bearing:number){
  return ['Rückenwind','Schräg nach rechts vorn','Nach rechts','Schräg nach rechts zurück','Gegenwind',
    'Schräg nach links zurück','Nach links','Schräg nach links vorn'][Math.round(bearing/45)%8]
}

export function asCustom(h:Wind):Weather{
  const speed=Math.hypot(h.wx,h.wz)
  return {mode:'custom',speed:Math.round(speed*10)/10,
    bearing:speed?Math.round(Math.atan2(h.wx,h.wz)*180/Math.PI+360)%360:insel.bearing,gust:h.gust}
}

/** 0° points down the fairway. Every player on a hole faces the same
 * forecast, even after reloading the saved round. */
export function forecast(h:Hole,config:Weather):Wind {
  if(config.mode==='course')return {wx:h.wx,wz:h.wz,gust:0,phase:0}
  const angle=config.bearing*Math.PI/180
  const value=(n:number)=>Math.abs(n)<1e-10?0:n
  return {wx:value(Math.sin(angle)*config.speed),wz:value(Math.cos(angle)*config.speed),
    gust:config.speed===0?0:config.gust,phase:h.n*1.3194%6.28318530718}
}
