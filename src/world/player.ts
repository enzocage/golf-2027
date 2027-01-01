import * as T from 'three'
import { Batch, clamp, smooth, up, v } from './geometry.ts'
import { gold, ink, type Sun } from './sun.ts'
import { arm, leg, link, shirt } from './outfit.ts'
import { portrait } from './portraits.ts'
import { firstGuest } from '../game/collections.ts'
import { IslandGolfer } from './golf/rig.ts'
import { setup } from './golf/swing.ts'
import { playerId, players, type Person } from '../game/players.ts'

const deep=0x244962,pivotHeight=.87
function club(sun:Sun) {
  const b=new Batch(),c=new Batch(),d=new Batch(),p=new Batch()
  b.post(0,-.133,0,.258,.021,.018,ink,8)
  b.post(0,-.105,0,.013,.022,.022,gold,8)
  b.post(0,.114,0,.888,.011,.014,0x72849b,8)
  b.post(0,.943,0,.073,.018,.019,deep,8)
  c.blob(.042,1,0,.094,.049,.067,ink,1,.29)
  c.box(.042,.999,.055,.144,.062,.019,0xabbccc)
  c.box(.04,.973,0,.071,.012,.024,gold)
  d.box(.048,1,0,.128,.065,.028,0xc0ccd6,0,0,.34)
  d.box(.049,1,-.016,.098,.043,.015,deep,0,0,.34)
  p.box(.046,1,0,.156,.049,.051,ink)
  p.box(.046,.971,0,.126,.012,.042,gold)
  const shaft=b.mesh(sun.actor)
  const heads=[c,d,p].map(b=>b.mesh(sun.actor))
  shaft.add(...heads)
  return {shaft,heads}
}

export type Motion = {
  back:number; through:number; look:number; putt:boolean; club:number
  /** A descending club has a different path from one being lifted. */
  release?:number; effort?:number; follow?:number; timeRatio?:number; ball?:T.Vector3; radius?:number
  /** Seconds since settling over this ball and blend into the takeaway. */
  addressTime?:number; attention?:number
  walk?:number; joy?:number; miss?:number; sad?:number; rest?:number; portrait?:boolean
  wave?:number; breeze?:number; sit?:number; perch?:boolean; tee?:boolean
  lean?:number; leap?:number; curl?:number; fall?:number; toss?:number; stride?:number
}

/** Two linked swing arcs, including wrist cock and release. Torso yaw
 * carries the shoulder pivots. Elbows solve to one shared grip each frame. */
class Classic {
  root=new T.Group()
  body=new T.Group()
  torso:T.Mesh
  head:T.Mesh
  hat:T.Mesh
  arms:ReturnType<typeof arm>[]
  legs:ReturnType<typeof leg>[]
  stick:ReturnType<typeof club>
  gaze:T.Mesh
  braid?:T.Mesh
  persona:Person
  id:number

  constructor(sun:Sun,id=0) {
    this.id=id=playerId(id)
    this.persona=players[id]
    const {top,hip}=shirt(sun,id)
    this.torso=top
    const {head,hat,gaze,braid}=portrait(id,sun)
    this.head=head
    this.hat=hat
    this.gaze=gaze
    this.braid=braid
    this.torso.add(head,hip)
    this.body.add(this.torso)
    this.stick=club(sun)
    this.body.add(this.stick.shaft)
    this.root.add(this.body)
    this.root.scale.setScalar(this.persona.size)
    this.arms=[arm(sun,id,false),arm(sun,id,true)]
    this.legs=[leg(sun,id,-1),leg(sun,id,1)]
    for(const limb of [...this.arms,...this.legs]) this.body.add(...Object.values(limb))
    this.root.name='Golf · '+this.persona.name
  }

  dispose(){
    this.root.traverse(node=>{if(node instanceof T.Mesh)node.geometry.dispose()})
    this.root.removeFromParent()
  }

  update(t:number, state:Motion) {
    const {putt,back,through,club,look,walk=0,joy=0,miss=0,sad=0,rest=0,wave=0,sit=0,breeze=0}=state
    const {lean=0,leap=0,curl=0,fall=0,toss=0}=state
    const {size,stride:pace,breadth:w}=this.persona
    const type=this.id
    const beat=t*pace+type*.84
    const breathing=Math.sin(beat*2.08)*.007
    const sweep=putt?.26:1.55
    const turn=(through-back)*(putt?.115:1.19+(pace-1)*.52)+look*.094+walk*.04*Math.sin(beat*9.5)
    const finish=smooth(through,0,1)
    const weight=through*.087-back*.065+Math.sin(beat*1.711)*.008
    const tilt=(.283+(putt?.08:0))*(1-finish*.9-rest*.85)+sad*.19
    const lift=finish*.044+breathing
    const stride=(state.stride??Math.sin(beat*9.5))*walk
    const flourish=Math.sin(beat*1.73)*rest
    const perch=state.perch?sit:0
    this.body.position.set(miss*.12,Math.abs(stride)*.045+joy*(.2+.013*(type%3))-.49*sit-.221*perch-.09*curl-.655*fall,0)
    this.body.rotation.z=-miss*.13+sad*.085+.063*sit+.026*flourish
    this.torso.position.set(.007,pivotHeight+lift,weight)
    this.torso.rotation.set(lean*.24,-turn,-tilt-.26*curl+1.411*fall-.162*toss,'ZYX')
    this.torso.updateMatrix()
    this.head.position.set(.034+(type===0?.025:0)*fall,.64,0)
    this.head.rotation.set(.05*miss+.042*flourish,turn*.66-look*1.18-finish*.67-rest*.324+.131*flourish,
      -.217+look*.53+finish*.41+rest*.26+breathing*1.32-sad*.18+joy*.127-.17*curl-.39*fall,'YXZ')
    this.hat.rotation.z=-.068+.022*Math.sin(beat*2.13)+back*.062-finish*.057+Math.min(1,breeze*.06)*.037*Math.sin(t*5)
    this.gaze.scale.y=1-.93*Math.max(0,Math.sin(beat*1.408))**310
    if(this.braid){
      this.braid.rotation.x=clamp(.17*Math.sin(beat*1.928)+turn*.263+breeze*.016,-.71,.69)
      this.braid.rotation.z=.074*Math.sin(beat*2.41)-Math.abs(turn)*.23+(type===3?.56:.35)*fall
    }

    for(let i=0;i<2;i++){
      const sign=i===0?-1:1, {thigh,calf,shoe,joint}=this.legs[i]
      const heel=i===0?finish:0
      const step=stride*sign
      const knee=v(.071+heel*.053+step*.135+curl*.124+leap*.108,.469+Math.abs(step)*.034,sign*(.204-walk*.079)+weight*.61+heel*.084).lerp(v(.382,.8,sign*.154),sit)
        .lerp(v(.382,.945+sign*.061,sign*.166),fall)
      const foot=v(-.023+heel*.02+step*.237-leap*.153,.099+heel*.045+Math.max(0,step)*.099+curl*.09+leap*.13,sign*(.244-walk*.103)+heel*.1)
        .lerp(v(.409,.471,sign*.191),sit).lerp(v(.751,.765,sign*.22),fall)
      if(perch){
        foot.x+=perch*(.067+.083*Math.sin(beat*2.08+sign))
        foot.y+=perch*(-.051+.021*Math.sin(beat*2.08+sign))
      }
      const hip=v(-.01,.84,sign*.109*w+weight*.17)
      link(thigh,hip,knee.clone().lerp(hip,[1,3,5,7,8].includes(type)?0:.106))
      link(calf,knee,foot)
      shoe.position.copy(foot).y-=.101
      shoe.rotation.set(0,-sign*.17-heel*.79,-heel*.49+fall*.97-leap*.36,'YXZ')
      joint.position.copy(knee)
    }

    const hub=v(.024,.345,0).applyMatrix4(this.torso.matrix)
    const theta=(through-back)*sweep+finish*(putt?0:.46)
    const radial=(angle:number)=>v(Math.cos(angle)*.58,-Math.cos(angle)*.8146,Math.sin(angle))
    const middle=hub.addScaledVector(radial(theta),.619)
    middle.x+=.053*(back+finish)
    middle.z-=.127*(1-clamp(back+through,0,1))
    const release=theta+(putt?0:(through-back)*1.12)
    const axis=radial(release)
    // Adjust the address for stature and club face. At impact all nine
    // models line up with the same physical ball at x = 1 metre.
    const shaftLength=(.82-(putt?.059:0)-rest*.094)/size
    const contact=v(1/size+(putt?.044:.047),((state.tee?.059:0)+(putt?.065:.088))/size,(putt?-.062:club<2?-.127:-.081)/size)
    contact.addScaledVector(radial(0),-shaftLength)
    middle.lerp(contact,1-smooth(back+through,0,putt?.252:.34))
    if(rest>0) {
      middle.lerp(v(.314+stride*.133,.865+.018*stride,-.224),rest)
      axis.lerp(v(.38,-.88,-.25).normalize(),rest).normalize()
    }
    for(let i=0;i<2;i++){
      const sign=i===0?-1:1, {shoulder,fore,sleeve,cap,joint,hand}=this.arms[i]
      const start=v(.022,.335,sign*.186*w).applyMatrix4(this.torso.matrix)
      const end=middle.clone().addScaledVector(axis,-sign*.051)
      end.z+=sign*.034
      if(i===1){
        end.lerp(v(.084-stride*.21,.647+.052*flourish,.294),rest)
        const salute=v(.111,1.49+.078*Math.sin(t*7.23),.56+.129*Math.cos(t*10))
        if(type===0||type===3||type===5||type===8)salute.set(type===0?.37:.321,(perch?1.69:1.47)+.024*flourish,.139)
        if(type===7)salute.set(.281,1.119,.043)
        end.lerp(salute,wave)
      }
      end.lerp(v(.354,.928,.117*sign),sit*(1-(i===1?wave:0)))
      if(i===1){
        end.lerp(v(.243,1.44,.563),leap)
        end.lerp(v(.327,.733,.31+.124*lean),Math.abs(lean))
        const arc=clamp(toss*1.48-.39,0,1)
        end.lerp(v(.28+arc*.265,.713+arc*.457,.416-arc*.138),smooth(toss,0,.33))
      }
      end.lerp(v(.23,1.56,sign*.464),Math.min(1,2*fall))
      end.lerp(v(-.452,.825,sign*.61),smooth(fall,.3,1))
      const elbow=start.clone().lerp(end,.51)
      const bend=clamp(.65-start.distanceTo(end),.02,.37)
      elbow.x-=bend*.39
      elbow.y-=bend*.26
      elbow.z+=sign*(.042+bend*.59)
      if(i===1)elbow.z+=.13*wave
      cap.position.copy(start)
      joint.position.copy(elbow)
      link(shoulder,start,elbow)
      link(sleeve,start,start.clone().lerp(elbow,.63))
      link(fore,elbow,end)
      hand.position.copy(end)
      hand.quaternion.setFromUnitVectors(up,axis)
    }
    const {shaft,heads}=this.stick
    shaft.position.copy(middle)
    shaft.quaternion.setFromUnitVectors(up,axis)
    shaft.scale.y=shaftLength
    shaft.visible=sit===0&&fall<.18
    heads.forEach((head,i)=>{head.visible=i===(putt?2:club<2?0:1)})
  }
}
/** A common stage for the original island cast and the new skinned rigs.
 * Player ids are stable in the wardrobe, saved rounds, duels and replays. */
export class Golfer {
  private rig
  root
  head
  gaze
  stick
  id
  persona
  constructor(sun:Sun,id=0){
    this.id=playerId(id)
    const rig=this.rig=this.id>=firstGuest?new IslandGolfer(sun,this.id):new Classic(sun,this.id)
    this.root=rig.root
    this.head=rig.head
    this.gaze=rig.gaze
    this.stick=rig.stick
    this.persona=rig.persona
  }
  get tempo(){return this.rig instanceof IslandGolfer?this.rig.persona.tempo:1}
  stance(club:number){
    if(!(this.rig instanceof IslandGolfer))return {side:1,forward:0}
    const p=this.rig.persona
    const {side,forward}=setup(p,club)
    return {side:p.size*side,forward:p.size*forward}
  }
  update(t:number,state:Motion){this.rig.update(t,state)}
  dispose(){this.rig.dispose()}
}
