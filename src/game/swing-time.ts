import { PUTTER, type Swing } from '../engine.ts'
import { clamp, smooth } from '../world/geometry.ts'

export const lead=1.34
export const strikeDelay=(swing:Swing)=>Math.abs(swing.timing)<.03?.24:.19

/** Seconds relative to the hit. The final click, finger crossing, and
 * stick crossing all commit the stored peak. No second takeaway. */
export function releaseAt(swing:Swing,time:number){
  const u=clamp(1+time/strikeDelay(swing),0,1)
  const putt=swing.club===PUTTER
  const release=putt?1-Math.cos(u*Math.PI/2):u*u
  return {back:swing.power*(1-release),release:u,effort:swing.power}
}

export function previewBack(swing:Swing,time:number,tempo=1){
  const now=releaseAt(swing,time)
  const top=-strikeDelay(swing)-.066
  const start=Math.max(-lead,top-(swing.club===PUTTER?.67:.948)*tempo)
  return now.back*smooth(time,start,top)
}
