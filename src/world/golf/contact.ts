import { clamp, lerp, smooth } from '../geometry.ts'

// Blood traces the bottom of the ball from ground level. The visible
// sphere and the face of the club must agree at the first sample, even
// when a portrait screen or a replay lens changes the viewing distance.
export const teeHeight=.059
export const teeRelease=.088
export const contactRadius=(putting:boolean)=>putting?.04:.059

export function visibleBall(distance:number,putting:boolean,tee:boolean,seconds:number){
  const radius=contactRadius(putting)
  const flight=clamp(distance*.0099,putting?.035:.055,1.14)
  const size=lerp(radius,flight,smooth(seconds,.025,.31))
  const lift=tee?teeHeight*(1-smooth(seconds,0,teeRelease)):0
  return {size,center:size+lift}
}
