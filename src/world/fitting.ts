import * as T from 'three'
import { PUTTER, straight, type Engine } from '../engine'
import { island, ocean } from '../nature/stage'
import { leaf, flower } from '../nature/sculpt'
import { sailboat } from './architecture'
import { Batch, TAU, random, clamp, destroy, lerp, smooth, v } from './geometry'
import { Sun } from './sun'
import { sky, clouds, coastline, gull } from './sky'
import { contact } from './terrain'
import { Golfer } from './player'
import { ball } from './equipment'
import { contactRadius, teeHeight } from './golf/contact'
import { firstGuest } from '../game/collections'
import { followThrough } from '../game/moment'
import { lead, previewBack, previewTimes } from '../game/swing-time'
import { preferences } from '../game/options'

// White daisies, sea thrift and dwarf lavender make a low frame.
function shore(sun:Sun){
  const b=new Batch(),rng=random(347)
  for(const s of [-1,1])for(let i=0;i<38;i++){
    const a=TAU*(i/38*.323-.238)+rng(-.05,.05)
    const r=rng(.762,.899)
    const x=s*1.97*r*Math.cos(a),z=r*1.63*Math.sin(a)
    if(Math.abs(x)<.512)continue
    for(let j=0;j<7;j++){
      const angle=rng(0,TAU)
      const dx=Math.cos(angle),dz=Math.sin(angle)
      const start=v(x+dx*.043,-.043,z+dz*.043)
      const length=rng(.083,.175)
      leaf(b,start,start.clone().add(v(dx*.083,length,dz*.083)),rng(.012,.029),j%3?0x669743:0xa7cd5d)
      if(j>2||i%3===0)continue
      const end=start.clone().add(v(dx*.058,length*1.146,dz*.065))
      b.rod(start,end,.0036,.0023,0x67933e,4)
      if(i%5<=1){
        for(let l=0;l<4;l++){
          const w=.021-.0028*l
          b.blob(end.x-l*.004,end.y+.016*l,end.z,w,w*1.27,w,l>1?0xb9a0ff:0x8e6cc5,0,.33)
        }
      }else flower(b,end,rng(.029,.059),i%4?0xfffbe6:0xff7c65,0xffbd38,7,.21,.77)
    }
  }
  return b.mesh(sun.grass,false,true)
}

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
export class Fitting {
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(32,1,.05,2100)
  sun:Sun
  model:Golfer
  bird:T.Group
  private sail:T.Mesh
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
    const sun=this.sun=new Sun(this.scene,e.hole(4))
    this.start=this.previous=at
    this.model=new Golfer(sun,id)
    this.bird=gull(sun)
    this.sail=sailboat(0x256e76,0xe05d43).mesh(sun.solid,false,false)
    this.sail.scale.setScalar(.32)
    this.scene.add(this.sail,shore(sun))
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
    this.sun.tick(t)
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
    this.sail.position.set(6.83+1.16*Math.sin(.109*t),-1.026+.036*Math.cos(t*2.35),-29)
    this.sail.rotation.set(.046*Math.sin(t*.62),-.285,.032*Math.sin(t*1.56))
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
