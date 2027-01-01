import { FixtureKind, type Fixture, type Hole, type Point } from '../engine.ts'
import { clamp,smooth } from '../world/geometry.ts'

export type Location=Point&{kind:'mill'|'cistern'|'lamp',height:number}
export const cisternSite=(h:Hole)=>({x:-23,z:h.length-11,y:2.37})

export function landmark(h:Hole,fixtures:Fixture[]):Location|undefined{
  if(h.n===7){
    const site=cisternSite(h)
    return {kind:'cistern',x:site.x,z:site.z,height:site.y+2}
  }
  const tower=fixtures.find(o=>o.kind===FixtureKind.light||o.kind===FixtureKind.mill)
  if(tower){
    const mill=tower.kind===FixtureKind.mill
    return {kind:mill?'mill':'lamp',x:tower.x,z:tower.z-(mill?5.8:0),height:tower.y+(mill?tower.height-2:22.3)}
  }
}

export function spatial(source:Location|undefined,eye:{x:number,y:number,z:number},right:Point,speed:number){
  if(!source)return {pan:0,volume:0}
  const dx=source.x-eye.x,dz=source.z-eye.z
  const d=Math.hypot(dx,dz,source.height-eye.y)
  const pan=clamp((dx*right.x+dz*right.z)/Math.max(d,2),-.84,.84)
  const mill=source.kind==='mill',water=source.kind==='cistern'
  const distance=1-smooth(d,9,mill?104:water?73:98)
  const gain=mill?.47*smooth(speed,.2,5.6):water?.49:.245
  return {pan,volume:gain*distance}
}

/** The sun crosses the same four chapters as the sky colours. Quiet
 * mornings, midday heat, then field crickets on the last three greens. */
export function insects(hole:number,sea:number,speed:number,altitude:number,t:number){
  const shelter=(.47+.53*smooth(sea,1,29))*(1-.66*smooth(speed,4,22))*(1-.92*smooth(altitude,5,45))
  const pulse=.83+.11*Math.sin(t*.69)+.057*Math.sin(t*1.41)
  const noon=smooth(hole,5,9)*(1-smooth(hole,11,16))
  const dusk=smooth(hole,15,18)
  return {cicadas:shelter*noon*pulse*.108,crickets:shelter*dusk*.39}
}

const strikes=[
  [1,.97,.94],[.976,1.08,1.04],[1.016,.9,.98],[.988,1.03,1.10],
  [1.029,.85,1.02],[.968,1.07,.89],[1.009,.99,1.06],[.993,1.11,.96],
] as const

/** Alter timbre independently of gameplay. No random numbers are shared
 * between stroke evaluation, wildlife and the audio mixer. */
export function accent(i:number){
  const [rate,body,turf]=strikes[i%strikes.length]
  return {rate,body,turf,soft:i%2===0}
}
