import { address, type Island } from './island'
import { anchor } from './terrain'
import { clamp, smooth, v } from './geometry'

/** Pose the two companions above the water, leaving the view across the bay
 * clear for the title. In portrait they move between the title and actions. */
export function welcome(s:Island,t:number){
  const ratio=s.camera.aspect
  const portrait=ratio<.99
  const x=5.51,z=16.82
  const dist=portrait?Math.max(8.22,4.76/ratio):Math.max(6.41,8.29/ratio)
  const fov=portrait?41:37.5
  const pan=.156+Math.sin(t*.217)*.009
  const offset=portrait?-.64:clamp((ratio-1.6)*1.13+1.24,.91,2.4)
  const tx=x-offset
  const lift=portrait?.29+Math.max(0,.69-ratio)*.65:(ratio>1.3?.92:.78)
  const view=v(tx,s.h.tee+lift,z)
  const eye=v(tx-pan*dist,s.h.tee+lift+dist*(portrait?.113:.20),z-dist)
  s.shelter.set(x,s.e.land(3,x,z).y,z)
  s.golfer.root.position.copy(s.shelter)
  s.golfer.root.rotation.y=2.073+.057*Math.sin(t*.95)
  const phase=t%13
  const wave=smooth(phase,2.1,2.6)*(1-smooth(phase,3.54,4))
  s.golfer.update(t,{...address,portrait:true,rest:1,wave,breeze:s.sun.wind.length()})
  s.golfer.head.rotation.y+=(.098+.116*Math.sin(t*.81))*(1-wave)
  anchor(s.playerShade,s.e,s.h,x,z)
  const graze=smooth(phase,6.2,7.36)*(1-smooth(phase,9,10))
  const snack=smooth(phase,8.7,9)*(1-smooth(phase,10.05,12.33))
  s.placeGoat({x:x+1.29,z:z-.46},2.89,t,{event:'welcome',graze,plant:0,snack})
  s.golf.core.visible=s.ballShade.visible=s.golf.peg.visible=false
  // Keep the title subjects clear of wandering animals, just like a live lie.
  s.golf.core.position.copy(s.goat.root.position)
  s.view(eye,view,fov)
  s.sun.focus(x,s.h.tee,z,16)
}
