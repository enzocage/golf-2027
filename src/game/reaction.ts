import type { Vector3 } from 'three'
import { type Point, type Shot, type Swing, Lie, PUTTER } from '../engine'
import type { Island } from '../world/island'
import { clamp, lerp, rad, smooth, v } from '../world/geometry'
import type { ShotArt } from './effects'
import { followThrough, movement, overlook, type Mood } from './moment'
import { preferences } from './options'
import { trace } from './camera'
import { sound } from './sound'

const yaw=(dx:number,dz:number)=>Math.atan2(-dz,dx)

/** Same movements in live play and in manually directed replays. The
 * player takes a couple of steps. A bad lie can never lead over a cliff. */
export function finishSwing(s:Island,point:Point,shot:Shot,swing:Swing,t:number,time:number,back:number){
  const go=preferences.reactions&&!shot.relief&&!shot.contact&&shot.lie!==Lie.sand
  const {state,turn,distance}=followThrough(swing,time,back,go,s.tempo)
  // Keep the length fitted to the original lie and tee height while
  // turning to walk. Recomputing it on flat ground jolts the wrists.
  const addressed=s.address(point,swing.aim,t,state,{elapsed:time,duration:shot.time,ball:trace(shot,time-.074)})
  if(turn<=0)return
  const angle=swing.aim*rad
  const at=s.golfer.root.position.clone()
  const toward=v(Math.sin(angle),0,Math.cos(angle))
  for(let i=0;i<5;i++){
    const step=at.clone().addScaledVector(toward,distance*.2)
    const land=s.e.land(s.h.n,step.x,step.z)
    if(land.inland<3.6||Math.abs(land.y-at.y)>.25||step.distanceTo(s.goat.root.position)<1.07)break
    at.set(step.x,land.y,step.z)
  }
  s.pose(at,angle-turn,t,addressed)
}

function basis(angle:number){
  return {side:v(Math.cos(angle),0,-Math.sin(angle)),forward:v(Math.sin(angle),0,Math.cos(angle))}
}

/** Short scenes begin after the last roll and never modify the saved lie,
 * replay or wind. Time is local so changing refresh rate cannot retrigger
 * a footstep or a splash. */
export class Reaction {
  mood:Mood
  private variant:number
  private edge?:ReturnType<typeof overlook>
  private at=-1
  private heading?:Vector3
  constructor(s:Island,r:Shot,mood:Mood,hits:number){
    this.mood=mood
    this.variant=(s.h.n+hits*7+s.golfer.id*3+Math.round(r.carry*10))%4
    if(mood==='water')this.edge=overlook(s.e,s.h,r.drop,r.end)
  }

  frame(s:Island,art:ShotArt,r:Shot,swing:Swing,t:number,now:number) {
    if(!preferences.reactions||preferences.reducedMotion)return
    const {mood,variant:k}=this
    const cue=(at:number)=>this.at<at&&t>=at&&t-at<.22
    const speed=[1,.94,1.053,1.109][k]
    const state=movement(mood,t,k,swing.club)
    const walk=mood==='walk',celebrate=r.holed,close=mood==='close'
    const isWater=mood==='water',nudge=mood==='nudge'
    const baseTime=t-k*.026
    if(mood==='watch')return
    const h=s.h
    const aspect=s.camera.aspect
    const portrait=clamp(1.17/aspect,1,3.8)
    const narrow=smooth(1/aspect,1.06,2.1)
    const low=smooth(aspect,1.77,2.74)
    const origin=celebrate||close?v(0,h.pin,h.length):
      this.edge?.base.clone()??(r.relief?v(r.drop.x,0,r.drop.z):v(r.end.x,r.end.y,r.end.z))
    origin.y=s.e.land(h.n,origin.x,origin.z).y
    const angle=this.edge?this.edge.aim*rad-Math.PI/2:swing.aim*rad
    const {side,forward}=basis(angle)
    const point=(x:number,z:number,y=0)=>origin.clone().addScaledVector(side,x)
      .addScaledVector(forward,z).add(v(0,y,0))
    const viable=(p:Point)=>{
      const g=s.e.land(h.n,p.x,p.z)
      return g.inland>3.1&&Math.abs(g.y-origin.y)<.69&&s.e.clearance(h.n,p.x,p.z)<g.y+.1
    }
    // A long clean drive settles in the original landing composition.
    if(walk){
      if(swing.club===PUTTER||r.carry<6)return
      // Retain the flight composition, including the player's manual orbit.
      // Ease the frame up just enough for the walk-in at close range.
      if(!this.heading)this.heading=s.camera.getWorldDirection(v())
      if(t<.06)return
      const begin=point(-1.72,-2.36),to=point(-1.11,-.16)
      const p=begin.lerp(to,smooth(t,.06,1.39))
      if(viable(p)){
        s.pose(p,angle-1.28+.57*smooth(t,.873,1.5),now,state)
        const eye=s.camera.position
        const rise=smooth(t,.09,1.23)*(1-smooth(eye.distanceTo(v(origin.x,origin.y,-origin.z)),5,10))
        const look=eye.clone().add(this.heading)
        look.y+=.087*rise
        s.camera.lookAt(look)
        s.camera.updateMatrixWorld()
        if(cue(.32)||cue(.96))sound.move('step',.62,speed,-.23)
        if(cue(.651)||cue(1.271))sound.move('foot',.53,speed,-.21)
      }
      this.at=t
      return
    }

    const run=mood==='birdie',ace=mood==='ace'
    const phase=smooth(baseTime,0,.68)
    let x=close?-1.23:nudge?-.64:isWater?-.24:-.94
    let z=close?-.48:.06
    let rot=angle+1.21
    if(run){
      x-=.97*(1-phase)
      z+=1.29*(1-phase)
      rot=angle+lerp(.946,1.36,phase)
    }
    if(ace)rot=angle+.67+.127*k
    if(nudge)rot=angle+.77
    if(isWater)rot=angle+.67-.32*(state.toss??0)
    if(close){
      const cross=r.end.x*side.x+(r.end.z-h.length)*side.z
      const drift=clamp(cross*4.4,-1,1)
      state.lean=Math.abs(state.lean??0)*(drift<0?1:-1)
      rot=angle+.79
    }
    const p=point(x,z)
    if(!viable(p)){
      if(isWater||nudge){p.copy(origin);x=z=0}
      else return
    }
    s.pose(p,rot,now,state)
    const meet=nudge?smooth(baseTime,.025,.842):0
    const near=point(isWater?-1.49:nudge?lerp(1.64,x+1.066,meet):1.41,isWater?.84:lerp(.2+Math.cos(k)*.25,.092,meet))
    const head=yaw(p.x-near.x,p.z-near.z)
    const down=ace?smooth(baseTime,.775,1.39):0
    const nuzzle=nudge?smooth(baseTime,.46,.91)*(1-smooth(baseTime,1.2,1.44)):0
    if(viable(near)){
      s.placeGoat(near,head,now,{event:mood,time:baseTime,walk:nudge?smooth(baseTime,0,.2)*(1-smooth(baseTime,.648,.884)):0,
        down,nuzzle,step:meet*3,stride:Math.hypot(1.64-x-1.066,.108+Math.cos(k)*.25)/3,seed:h.n*2.731})
    }else s.goat.root.visible=s.goatShade.visible=false
    const focus=point(isWater?-.145:-.066,0,1.01+.08*low+.12*narrow-(state.fall??0)*.322)
    const from=point((isWater?-2.07:.84)+.21*Math.sin(t*.98+k),-(4.72+.33*low)*portrait**.72,
      1.381+(ace?1.46*smooth(baseTime,.46,1.375):.21)+.53*narrow)
    this.compose(s,from,focus,41.6+narrow*4.87)
    s.golf.peg.visible=false
    s.golf.core.visible=s.ballShade.visible=!r.holed&&!r.relief
    if(!r.holed&&!r.relief)s.placeBall(v(r.end.x,r.end.y,r.end.z),0,true)
    s.stick.root.visible=celebrate||close
    s.stick.root.scale.setScalar(1)
    if(isWater){
      if(cue(.08))sound.move(s.golfer.persona.gender==='w'?'sigh':'breath',.83,speed)
      if(this.edge){
        const u=(baseTime-.614)/.684
        art.pebble.visible=u>0&&u<1
        if(art.pebble.visible){
          const start=point(x+.718,z+.045,1.26)
          art.pebble.position.copy(start.lerp(this.edge.target,u))
          art.pebble.position.y+=4*u*(1-u)*(.92+.09*k)
          art.pebble.rotation.z=t*13
        }
        if(cue(1.298+.026*k))sound.move('plop',.76,speed,.51)
      }
    }
    if(nudge&&cue(.64))sound.goat(true)
    if(celebrate){
      if(run&&cue(0))sound.move('sprint',.66,1.86*speed,-.22)
      if(cue((run?1.085:.572)+.026*k))sound.move('foot',.92,speed*.86,-.2)
      if(ace&&cue(1.124+.026*k)){sound.move('step',1.17,.77,-.19);sound.goat()}
    }
    this.at=t
  }
  private compose(s:Island,from:Vector3,to:Vector3,fov:number){
    for(let i=1;i<=6;i++){
      const p=to.clone().lerp(from,i/6)
      const terrain=s.e.clearance(s.h.n,p.x,p.z)
      from.y=Math.max(from.y,to.y+(terrain+.32-to.y)*6/i)
    }
    s.shelter.copy(to)
    s.sun.focus(to.x,to.y,to.z,15)
    s.view(from,to,fov)
  }
}
