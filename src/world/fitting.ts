import * as T from 'three'
import { PUTTER, straight, type Engine } from '../engine'
import { clamp, lerp, smooth, v } from './geometry'
import { Cove } from './cove'
import { contact } from './terrain'
import { Golfer } from './player'
import { ball } from './equipment'
import { contactRadius, teeHeight } from './golf/contact'
import { firstGuest } from '../game/collections'
import { followThrough } from '../game/moment'
import { lead, previewBack, previewTimes } from '../game/swing-time'
import { preferences } from '../game/options'

// The course reflects Z (positive Blood distances run towards the flag).
// Keep the glove on the same hand in the wardrobe, including close-ups.
const neutral=1.118
const faceOn=Math.PI/2-neutral
export const swingAngles=[
  {name:'Schräg',yaw:0},
  {name:'Frontal',yaw:faceOn},
  {name:'Ziellinie',yaw:Math.PI-neutral},
  {name:'Vom Grün',yaw:-neutral},
  {name:'Gesicht',yaw:0},
  {name:'Griff',yaw:1.42-neutral},
  {name:'Ball',yaw:1.85-neutral},
]

/** One shared WebGL context. This scene owns its lights, golfer and ground,
 * so previewing a swing cannot move the real caddie or affect the score. */
export class Fitting extends Cove {
  model:Golfer
  yaw=0
  angle=0
  private initialYaw=0
  club=0
  slow=false
  closeUp=false
  training=false
  playing=false
  frame=0
  private start=0
  private previous=0
  private sized=false
  private lens=0
  private golf
  private shade
  constructor(e:Engine,id:number,at:number){
    super(e)
    this.start=this.previous=at
    this.model=new Golfer(this.sun,id)
    this.golf=ball(this.sun)
    this.shade=contact(.069,.052,.44)
    this.scene.add(this.model.root,this.golf.core,this.golf.peg,this.shade)
    const shade=contact(.518,.71,.37)
    shade.position.y=.008
    this.scene.add(shade)
  }
  pick(id:number,at:number){
    if(this.model.id===id)return
    this.model.dispose()
    this.model=new Golfer(this.sun,id)
    this.scene.add(this.model.root)
    this.start=at
  }
  get duration(){return lead+1.018}
  get phase(){
    const t=this.frame-lead
    const {start,down,finish}=previewTimes(straight(this.club),this.model.tempo)
    if(t<start)return 'Ansprechen'
    if(t<down)return 'Ausholen'
    if(t<-.021)return 'Abschwung'
    if(t<.023)return 'Treffmoment'
    return t<finish?'Durchschwung':'Finish'
  }
  practice(t:number){
    this.previous=t
    this.initialYaw=this.yaw
    this.angle=this.yaw===0?0:-1
    this.training=true
    this.playing=!preferences.reducedMotion
    this.closeUp=false
    this.frame=0
  }
  viewpoint(n:number){
    const view=swingAngles[n]
    if(!view||!this.training)return
    this.angle=n
    this.yaw=view.yaw
    if(n===6)this.seek(lead)
  }
  turn(value:number){
    this.yaw=value
    if(this.training&&this.angle<4)this.angle=-1
  }
  stop(){
    this.yaw=this.initialYaw
    this.training=this.playing=false
    this.frame=0
  }
  pause(t:number){
    if(this.frame>=this.duration)this.frame=0
    this.playing=!this.playing
    this.previous=t
  }
  seek(time:number){
    this.playing=false
    this.frame=clamp(time,0,this.duration)
  }
  resize(renderer:T.WebGLRenderer,area:DOMRect){
    const w=innerWidth,h=innerHeight
    renderer.setPixelRatio(Math.min(1.69,devicePixelRatio,Math.sqrt(2350000/(w*h))))
    renderer.setSize(w,h)
    const scale=Math.min(area.height,area.width*(this.training?.968:1.381))
    if(scale<=0)return
    const cx=area.x+area.width*.5,cy=area.y+area.height*.5
    this.camera.clearViewOffset()
    this.camera.setViewOffset(scale,scale,scale*.5-cx,scale*.5-cy,w,h)
    this.sized=true
  }
  draw(renderer:T.WebGLRenderer,t:number){
    if(!this.sized)return
    const calm=preferences.reducedMotion,actor=this.model
    const dt=Math.max(0,t-this.previous)
    const elapsed=t-this.start
    this.previous=t
    if(this.playing){
      this.frame=Math.min(this.duration,this.frame+dt*(this.slow?.3:1))
      if(this.frame>=this.duration)this.playing=false
    }
    const now=this.training?this.frame:t
    const hello=smooth(elapsed,.13,.69)*(1-smooth(elapsed,1.44,2.33))
    const id=actor.id
    const classic=id<firstGuest
    const settle=calm||this.training?0:.133*(1-smooth(elapsed,0,.639))
    this.light(t)
    actor.root.rotation.y=neutral-Math.PI+this.yaw-settle
    actor.root.scale.z=-actor.persona.size
    const toStage=(p:T.Vector3)=>p.setZ(-p.z).applyQuaternion(actor.root.quaternion)
    const wave=this.training||this.closeUp||calm?0:hello
    const u=this.frame-lead,putt=this.club===PUTTER,tee=this.club<2
    const r=contactRadius(putt)
    const stance=actor.stance(this.club)
    const point=v(stance.side,r+(tee?teeHeight:0),stance.forward)
    if(this.training){
      const swing=straight(this.club)
      const back=previewBack(swing,u,actor.tempo)
      const {state}=followThrough(swing,u,back,false,actor.tempo)
      // Stay in the finish so different players can be compared at
      // exactly the same instant, including when paused or scrubbed.
      state.rest=0
      if(state.follow===1)state.through=swing.power
      actor.update(now,{...state,ball:point.clone().divideScalar(actor.persona.size),tee,radius:r})
    }else{
      actor.update(t,{club:0,back:0,through:0,putt:false,portrait:true,rest:1,look:0,wave,tee:true})
      if(classic)actor.head.rotation.y+=.248+(calm?0:.081*Math.sin(t*.63+id))
    }
    const {core,peg}=this.golf
    core.visible=this.shade.visible=this.training&&u<(putt?.48:.1)
    peg.visible=this.training&&tee
    toStage(peg.position.copy(point).setY(0))
    if(core.visible){
      point.z+=Math.max(0,u)*(putt?3.46:32)
      if(!putt&&u>0)point.y+=u*(tee?6:11)-4.9*u*u
      toStage(core.position.copy(point))
      core.scale.setScalar(r)
      this.shade.position.copy(core.position).setY(.006)
    }
    this.lens=this.training?0:lerp(this.lens,Number(this.closeUp),calm?1:1-Math.exp(-dt*12.7))
    const size=actor.persona.size
    let height=lerp(this.training?putt?2.341:2.846:classic?2.58:2.274,classic?1.442:.847,this.lens)*size
    const center=v(0,(this.training?putt?.885:1.132:classic?.965:.983)*size,0)
    if(this.training)center.add(v(.179,0,0).applyQuaternion(actor.root.quaternion))
    center.lerp(actor.head.getWorldPosition(v()).add(v(0,-.104,0)),this.lens)
    // Each detail is attached to a live anchor. Seeking the impact or
    // switching models works even when no animation frame has elapsed.
    const detail=this.training?this.angle:-1
    if(detail===4){
      actor.head.getWorldPosition(center)
      center.y-=.068
      height=(classic?1.23:.86)*size
    }else if(detail===5){
      actor.stick.shaft.getWorldPosition(center)
      height=(classic?.78:.581)*size
    }else if(detail===6){
      toStage(center.set(stance.side,r+(tee?teeHeight:0),stance.forward))
      center.y+=.043
      height=putt?.393:.485
    }
    const distance=height/(2*Math.tan(16*Math.PI/180))
    this.camera.position.copy(center).add(v(0,(detail===6?.293:.078)*distance,distance))
    this.camera.lookAt(center)
    this.camera.updateProjectionMatrix()
    renderer.render(this.scene,this.camera)
  }
}
