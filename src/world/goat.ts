import * as T from 'three'
import { clamp, lerp, up, v } from './geometry.ts'
import type { Sun } from './sun.ts'
import { ori, place } from './golf/anatomy.ts'
import { coat } from './caddie/coat.ts'
import { face } from './caddie/face.ts'
import { body, leg, throat, throatBase, throatLength } from './caddie/body.ts'
import { lavender } from './caddie/lavender.ts'
import { collar, equipment } from './caddie/pack.ts'
import { behaviour, goatScale, type Action } from './caddie/behaviour.ts'
import { backbone, grazePoint, level, poseLeg, type Ground } from './caddie/gait.ts'

// Character space runs nose-first along +X. The root is fixed in island
// space, independent of the player's aim, the camera and swing selection.
export class Caddie {
  root=new T.Group()
  private trunk
  private neck
  private face
  private legs
  private harness
  private collar
  private flowers
  ringing=false
  constructor(sun:Sun){
    const wool=coat(),actor=sun.actor
    const f=this.face=face(wool,actor)
    this.trunk=body(wool)
    this.neck=throat(wool)
    this.legs=[-1,1].flatMap(s=>[leg(wool,s,true),leg(wool,s,false)])
    this.flowers=lavender(actor)
    this.root.add(this.flowers.tuft)
    f.jaw.add(this.flowers.sprig)
    this.collar=collar(actor)
    this.harness=equipment(actor)
    this.trunk.root.add(this.harness.blanket,this.harness.bags)
    this.root.add(this.trunk.root,this.neck.mesh,f.head,this.collar.band,this.collar.bell)
    for(const limb of this.legs)this.root.add(limb.mesh,limb.hoof)
    this.root.name='Brisa'
    this.root.scale.setScalar(goatScale)
  }
  get head(){return this.face.head}
  update(t:number,wind:T.Vector2,action:Action={},ground:Ground=level){
    const m=behaviour(t,wind,this.root.rotation.y,action,this.root.position)
    const {graze,down,breath,motion,tilt,travel,sway,turn,lean,rollBody,watch}=m
    const {center,frame,grade}=backbone(m,ground)
    const {root,brush}=this.trunk
    root.quaternion.copy(frame)
    root.position.copy(place(center,frame,0,-.54))
    root.scale.set(1+.002*breath,1+.0023*breath,1+.009*breath)
    brush.rotation.set(.099*sway,m.tail,-.052+.123*Math.sin(3.43*t)+.21*m.joy+.485*down,'YXZ')
    for(const limb of this.legs)poseLeg(limb,m,ground,frame,center)

    const {head,ears,jaw,tuft,blink}=this.face
    const anchor=throatBase.clone().applyQuaternion(frame).add(root.position)
    const reference=ori(rollBody,turn,lean+grade*.57,'YXZ')
    head.quaternion.copy(ori(tilt,m.headYaw,m.headPitch+grade*.37*(1-graze),'YXZ'))
    const end=place(anchor,reference,0,throatLength,0)
    if(graze>0)end.lerp(grazePoint(head.quaternion,anchor,throatLength,ground,m.sniff),graze)
    const neck=end.clone().sub(anchor).normalize()
    // Bend about two neck joints, maintaining the length of the spine.
    end.copy(anchor).addScaledVector(neck,throatLength)
    const bend=lerp(-.016,.031,graze)
    const mid=anchor.clone().lerp(end,.515).add(v(neck.y*bend,-neck.x*bend,.017*turn))
    const {bones}=this.neck
    const q=new T.Quaternion().setFromUnitVectors(up,neck)
    for(let i=0;i<3;i++){
      const bone=bones[i]
      bone.position.copy(i===0?anchor:i===1?mid:end)
      bone.quaternion.copy(q).multiply(ori(0,turn*.49,(i-1)*(.118-.094*graze)))
    }
    head.position.copy(end)
    blink(m.blink)
    for(let i=0;i<2;i++){
      const ear=m.ear(i?1:-1)
      ears[i].rotation.set(ear.x,ear.y,ear.z,'YXZ')
    }
    jaw.rotation.set(.023*m.chew*Math.sin(m.nibble),.027*m.chew*Math.cos(1.81*m.nibble),m.jaw)
    tuft.rotation.set(m.bend+.21*motion,-.039*tilt,-m.headPitch*.82+.117*motion-.868*graze)
    const {tuft:plant,buds,sprig}=this.flowers
    const flower=action.plant
    plant.visible=flower!==undefined&&!action.calm
    if(flower!==undefined&&plant.visible){
      const x=.672+flower/goatScale
      plant.position.set(x,ground(x,.022)-.006,.022)
      plant.rotation.set(m.bend*.83+.03*Math.sin(3.44*t),.15,-.15*graze)
      buds.scale.setScalar(1-.735*m.snack)
    }
    sprig.visible=m.snack>.02
    sprig.scale.setScalar(m.snack*(.973+.027*Math.sin(m.nibble)))
    sprig.rotation.set(.729-.27*graze+.096*Math.sin(1.75*m.nibble),.25-.541*graze+.118*tilt,-.152*graze)
    this.ringing=m.ring>.69
    const {band,bell,tongue}=this.collar
    band.position.copy(mid)
    band.quaternion.copy(q)
    // The bell hangs vertically, even as the collar turns during grazing.
    bell.position.copy(place(mid,q,.153,-.009,0))
    bell.rotation.set(-.19*m.bend+.29*sway+.26*motion,m.headYaw*.46,motion+.107*graze+.08*watch-.12*travel+.06*tilt)
    tongue.rotation.set(.52*motion,0,1.34*motion)
    const {bags,clubs}=this.harness
    bags.rotation.set(.019*sway+.013*motion,.008*m.weight,.021*travel+.018*motion)
    bags.position.set(-.006*travel,.0035*Math.abs(travel),.009*sway)
    clubs.forEach((mesh,i)=>{
      const lag=(motion*.091+travel*.084)*Math.sin(t*4.394-i*.54)+.009*breath
      mesh.rotation.set([-.163,.126,-.08,.219,.335][i]+lag,
        [.56,-.1,-.38,.49,0][i],.51+.105*i+clamp(lag,-.067,.067),'ZXY')
    })
    return m
  }
}
