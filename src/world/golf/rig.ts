import * as T from 'three'
import { clamp, lerp, smooth, v } from '../geometry.ts'
import type { Motion } from '../player.ts'
import type { Sun } from '../sun.ts'
import { ankle, chest, forearm, hem, hip, kneeAt, neck, ori, poseLimb, ribs, skin,
  sleeve, thigh, upperArm } from './anatomy.ts'
import { clubs } from './club.ts'
import { design } from './design.ts'
import { hand } from './hands.ts'
import { leg, shoe, waistband } from './lower.ts'
import { visage } from './portrait.ts'
import { Sculpt } from './sculpt.ts'
import { swingPose } from './swing.ts'
import { arm, tailored } from './tailor.ts'

export class IslandGolfer {
  root=new T.Group()
  id:number
  persona
  head
  gaze
  stick
  private face
  private body
  private soles
  private gloves
  private palm
  constructor(sun:Sun,id:number){
    this.id=id
    const p=this.persona=design(id)
    this.face=visage(sun,p)
    this.head=this.face.head
    this.gaze=this.face.gaze
    const b=new Sculpt()
    tailored(p,b)
    waistband(p,b)
    const sides=[-1,1]
    for(const s of sides){
      leg(p,b,s)
      arm(p,b,s)
    }
    this.body=skin(b.geometry(),sun.actor,p)
    this.body.name=p.name+' · Körper'
    this.soles=sides.map(s=>shoe(p,s).mesh(sun.actor))
    const hands=sides.map(s=>hand(p,s))
    this.gloves=hands.map(h=>h.closed.mesh(sun.actor))
    this.palm=hands[1].open.mesh(sun.actor)
    this.stick=clubs(sun,p)
    this.root.add(this.body,...this.soles,...this.gloves,this.palm,this.head,this.stick.shaft)
    this.root.scale.setScalar(p.size)
    this.root.name='Golf · '+p.name
  }
  dispose(){
    this.body.skeleton.dispose()
    this.root.traverse(node=>{if(node instanceof T.Mesh)node.geometry.dispose()})
    this.root.removeFromParent()
  }
  update(t:number,state:Motion){
    const p=this.persona
    const {k,f,legs,club}=swingPose(p,t,state)
    const {walk=0,wave=0,sad=0,miss=0,joy=0,breeze=0,leap=0,fall=0,sit=0}=state
    const bones=this.body.skeleton.bones
    const set=(i:number,at:T.Vector3,q:T.Quaternion)=>{
      bones[i].position.copy(at)
      bones[i].quaternion.copy(q)
    }
    set(hip,f.base,f.hips)
    set(ribs,f.middle,f.trunk)
    set(chest,f.spine,f.rib)
    set(neck,f.neck,f.gaze)
    const wind=clamp(breeze/15,0,1.3)
    const swing=k.finish-k.hands
    const flutter=.054*wind*Math.sin(t*4.6+p.i)+.123*swing+.07*walk*f.stride
    const skirt=f.hips.clone().slerp(ori(0,-k.waist*(1-k.rest)*.68,0),.626)
    skirt.multiply(ori(.033*Math.sin(f.time)+flutter*.684,-flutter*.742,.089+.095*walk))
    set(hem,f.base,skirt)
    this.head.position.copy(f.neck)
    this.head.quaternion.copy(f.gaze)
    const focus=(1-k.rest)*(1-smooth(k.step,0,.62))
    this.face.expression(t,focus,clamp(wave+.12*k.rest+.16*k.finish+joy,0,1),sad+.37*miss,swing,breeze,wave)
    if(fall)this.face.braid.rotation.x+=fall*1.479
    for(let i=0;i<2;i++){
      const leg=legs[i],arm=club.arms[i]
      const s=leg.s
      poseLimb(bones,thigh(s),leg.hip,leg.knee,leg.ankle,p.leg-kneeAt(p),kneeAt(p)-ankle,
        f.hips.clone().slerp(leg.foot,.34))
      this.soles[i].position.copy(leg.ankle)
      this.soles[i].quaternion.copy(leg.foot)
      poseLimb(bones,sleeve(s),arm.shoulder,arm.elbow,arm.wrist,upperArm(p),forearm(p),f.rib)
      const glove=this.gloves[i]
      glove.position.copy(arm.wrist)
      glove.quaternion.copy(club.q)
      if(s>0){
        const open=smooth(k.rest,.03,.77)
        const display=clamp(wave+leap+fall,0,1)
        this.palm.visible=k.rest>=.37
        glove.visible=!this.palm.visible
        const base=arm.wrist.clone().sub(arm.elbow).normalize()
        const q=new T.Quaternion().setFromUnitVectors(v(0,1,0),base)
        const fan=ori(.173*Math.sin(f.time*8)+.065,.024,.041*wave,'ZXY')
        q.slerp(fan,display*(1-fall))
        this.palm.quaternion.copy(glove.quaternion).multiply(ori(0,0,Math.PI)).slerp(q,open)
        this.palm.position.copy(arm.wrist)
      }
    }
    const {shaft,bar,heads}=this.stick
    shaft.visible=sit<.099&&fall<.13
    shaft.position.copy(club.pivot)
    shaft.quaternion.copy(club.q)
    const length=lerp(club.length,clamp((.033-club.pivot.y)/v(0,1).applyQuaternion(club.q).y,.76,.898),smooth(k.rest,.84,1))
    bar.scale.y=length
    for(let i=0;i<3;i++){
      const h=heads[i]
      h.visible=i===(state.putt?2:state.club<2?0:1)
      if(!h.visible)continue
      h.position.set(club.toe,length,0)
      h.rotation.z=club.angle
    }
  }
}
