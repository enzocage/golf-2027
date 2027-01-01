import * as T from 'three'
import { PUTTER, straight, type Engine } from '../engine'
import { island, ocean } from '../nature/stage'
import { clamp, destroy, lerp, smooth, v } from './geometry'
import { Sun } from './sun'
import { sky, clouds, coastline, gull } from './sky'
import { contact } from './terrain'
import { Golfer } from './player'
import { ball } from './equipment'
import { firstGuest } from '../game/collections'
import { followThrough } from '../game/moment'
import { lead, previewBack, strikeDelay } from '../game/swing-time'
import { preferences } from '../game/options'

/** One shared WebGL context. This scene owns its lights, golfer and ground,
 * so previewing a swing cannot move the real caddie or affect the score. */
export class Fitting {
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(32,1,.05,2100)
  sun:Sun
  model:Golfer
  bird:T.Group
  yaw=0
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
    const sun=this.sun=new Sun(this.scene,e.hole(4))
    this.start=this.previous=at
    this.model=new Golfer(sun,id)
    this.bird=gull(sun)
    this.golf=ball(sun)
    this.shade=contact(.069,.052,.44)
    this.scene.add(sky(sun),clouds(sun),coastline(2,146,sun),ocean(sun),island(sun,0,1.97,1.63,false),
      this.model.root,this.bird,this.golf.core,this.golf.peg,this.shade)
    const shade=contact(.518,.71,.37)
    shade.position.y=.008
    this.scene.add(shade)
    sun.key.shadow.mapSize.set(1024,1024)
    sun.key.shadow.normalBias=.0043
    sun.focus(0,.82,0,3.8)
    sun.key.position.set(44,118,69)
    const rim=new T.DirectionalLight(0xffde82,1.38)
    rim.position.set(-2.3,1.34,-3.65)
    const fill=new T.DirectionalLight(0xe4f0ff,.75)
    fill.position.set(-3.85,1.6,3.6)
    this.scene.add(rim,fill)
    this.scene.background=sun.pal.horizon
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
    if(t< -1.169)return 'Ansprechen'
    if(t< -strikeDelay(straight(this.club)))return 'Ausholen'
    if(t<-.021)return 'Abschwung'
    if(t<.023)return 'Treffmoment'
    return t<.441?'Durchschwung':'Finish'
  }
  practice(t:number){
    this.previous=t
    this.training=true
    this.playing=!preferences.reducedMotion
    this.closeUp=false
    this.frame=0
  }
  stop(){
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
    this.sun.tick(t)
    actor.root.rotation.y=-1.118+this.yaw+settle
    const wave=this.training||this.closeUp||calm?0:hello
    const u=this.frame-lead,putt=this.club===PUTTER,tee=this.club<2
    const r=putt?.04:.059
    const stance=actor.stance(this.club)
    const point=v(stance.side,r+(tee?.059:0),stance.forward)
    if(this.training){
      const swing=straight(this.club)
      const back=previewBack(swing,u,actor.tempo)
      const {state}=followThrough(swing,u,back,false,actor.tempo)
      // Stay in the finish so different players can be compared at
      // exactly the same instant, including when paused or scrubbed.
      state.rest=0
      state.through=putt?Math.sin(state.follow!*Math.PI/2):1-(1-state.follow!)**2
      actor.update(now,{...state,ball:point.clone().divideScalar(actor.persona.size),tee,radius:r})
    }else{
      actor.update(t,{club:0,back:0,through:0,putt:false,rest:1,look:0,wave,tee:true})
      actor.head.rotation.y+=(classic?.248:-.012)+(calm?0:.081*Math.sin(t*.63+id))
    }
    const {core,peg}=this.golf
    core.visible=this.shade.visible=this.training&&u<(putt?.48:.1)
    peg.visible=this.training&&tee
    peg.position.copy(point).setY(0).applyQuaternion(actor.root.quaternion)
    if(core.visible){
      point.z+=Math.max(0,u)*(putt?3.46:32)
      if(!putt&&u>0)point.y+=u*(tee?6:11)-4.9*u*u
      core.position.copy(point).applyQuaternion(actor.root.quaternion)
      core.scale.setScalar(r)
      this.shade.position.copy(core.position).setY(.006)
    }
    this.lens=lerp(this.lens,Number(this.closeUp),calm?1:1-Math.exp(-dt*12.7))
    const size=actor.persona.size
    const height=lerp(this.training?2.846:classic?2.58:2.274,classic?1.442:.847,this.lens)*size
    const center=v(0,(this.training?1.132:classic?.965:.983)*size,0)
    if(this.training)center.add(v(.179,0,0).applyQuaternion(actor.root.quaternion))
    center.lerp(actor.head.getWorldPosition(v()).add(v(0,-.104,0)),this.lens)
    const distance=height/(2*Math.tan(16*Math.PI/180))
    this.camera.position.copy(center).add(v(0,.078*distance,distance))
    this.camera.lookAt(center)
    this.camera.updateProjectionMatrix()
    const a=t*.119
    this.bird.position.set(13*Math.sin(a),3.7+.38*Math.cos(a*2.35),-24+3*Math.cos(.83*a))
    this.bird.rotation.y=a
    this.bird.children[1].rotation.z=-Math.sin(t*5)*.24
    this.bird.children[2].rotation.z=-this.bird.children[1].rotation.z
    this.sun.key.shadow.needsUpdate=true
    renderer.render(this.scene,this.camera)
  }
  dispose(){destroy(this.scene)}
}
