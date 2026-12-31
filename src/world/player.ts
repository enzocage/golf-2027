import * as T from 'three'
import { Batch, clamp, smooth, up, v } from './geometry'
import { coral, cream, gold, ink, type Sun } from './sun'

const skin=0xd8895c, warm=0xefaa78, hair=0x513649, locks=0x6a4053
const deep=0x244962, linen=0xfff9ea, sole=0x4c5369, belt=0x924e40, straw=0xffd48c
const size=1.09
const pivotHeight=0.87

function face(sun:Sun) {
  const b=new Batch()
  // Chin, cheekbones, tucked curls and a small shell earring.
  b.blob(.035,-.028,0,.183,.199,.18,warm,2,.75)
  b.blob(-.04,.02,0,.218,.221,.214,hair,2,.34)
  for(const z of [-1,1]){
    b.blob(.053,-.036,.18*z,.049,.061,.041,skin,1)
    b.blob(.047,-.093,.204*z,.024,.027,.02,gold,1)
    b.blob(.197,-.049,.081*z,.016,.028,.017,ink,1)
    b.blob(.178,-.083,.112*z,.022,.023,.038,0xe68c69,1)
    b.blob(.085,.04,.143*z,.088,.083,.045,locks,1)
  }
  b.blob(.212,-.069,0,.033,.026,.031,warm,1)
  for(let i=0;i<7;i++){
    const a=1.29+i*.6
    b.blob(Math.cos(a)*.161-.04,-.071,Math.sin(a)*.158,.085,.104,.074,i%2?locks:hair,1,.28)
  }
  b.blob(-.23,-.051,0,.12,.128,.139,locks,1)
  b.post(-.261,-.094,0,.048,.083,.083,coral)
  const head=b.mesh(sun.actor)
  // Wide, slightly tilted straw boater with a coral grosgrain ribbon.
  const h=new Batch()
  h.post(0,0,0,.021,.365,.36,0xd69654,20)
  h.post(0,.015,0,.014,.366,.36,straw,20)
  h.post(0,.018,0,.164,.234,.205,straw,18)
  h.post(0,.03,0,.062,.237,.225,coral,18)
  h.post(0,.168,0,.026,.21,.176,0xffe6ac,18)
  h.box(-.203,.053,-.094,.067,.074,.114,0xe45449,.32,.14,-.27)
  const hat=h.mesh(sun.actor)
  hat.position.set(0,.074,0)
  hat.rotation.z=-.064
  head.add(hat)
  return {head,hat}
}

function shirt(sun:Sun,shirtColor:number) {
  const b=new Batch()
  // Build a tapered silhouette with a raised cream collar and turned hem.
  const rings=[
    [-.043,.182,.198,shirtColor],
    [.03,.183,.196,shirtColor],
    [.16,.158,.156,shirtColor],
    [.315,.17,.222,shirtColor],
    [.39,.142,.206,shirtColor],
    [.438,.082,.107,linen],
  ]
  for(let j=0;j<rings.length-1;j++){
    const point=(k:number,i:number)=>{
      const [y,rx,rz]=rings[k],a=Math.PI*i/7
      return v(rx*Math.cos(a),y,rz*Math.sin(a))
    }
    for(let i=0;i<14;i++){
      b.quad(point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1),rings[j+1][3])
    }
  }
  b.post(0,.409,0,.155,.077,.081,skin,10)
  b.post(0,.402,0,.067,.125,.11,linen,12)
  b.post(0,.389,0,.014,.132,.132,shirtColor,12)
  for(const side of [-1,1]){
    b.tri(v(.184,.316,.065*side),v(.16,.406,0),v(.06,.434,.132*side),linen)
  }
  b.box(.173,.295,0,.014,.107,.026,cream)
  for(const i of [0,1])b.blob(.186,.271+.051*i,0,.009,.009,.009,ink,0)
  b.blob(.141,.32,-.117,.012,.038,.03,cream,1)
  b.post(0,.017,0,.047,.206,.203,belt,18)
  b.box(.204,.041,0,.024,.048,.077,gold)
  return b.mesh(sun.actor)
}

function segment(sun:Sun, bottom:number, top:number, color:number, trim=0) {
  const b=new Batch()
  b.post(0,0,0,1,bottom,top,color,10)
  if(trim) b.post(0,.85,0,.13,top*1.065,top*1.035,trim,10)
  return b.mesh(sun.actor)
}

function link(mesh:T.Mesh, from:T.Vector3, to:T.Vector3) {
  const dir=to.clone().sub(from)
  mesh.position.copy(from)
  mesh.scale.y=dir.length()
  mesh.quaternion.setFromUnitVectors(up,dir.normalize())
}

function leg(sun:Sun,side:number) {
  const thigh=segment(sun,.119,.101,deep,0x346080)
  const calf=segment(sun,.084,.055,warm,linen)
  const feet=new Batch()
  feet.post(0,.055,0,.131,.068,.071,linen)
  feet.post(0,.155,0,.022,.072,.072,coral)
  feet.blob(.042,.041,0,.175,.057,.086,sole,1)
  feet.blob(.047,.075,0,.174,.075,.09,linen,2)
  feet.blob(-.038,.108,0,.088,.058,.081,linen,1)
  feet.box(.079,.093,side*.074,.062,.054,.021,coral,0,-.37)
  feet.box(.026,.099,side*.079,.021,.057,.021,deep,0,-.37)
  const shoe=feet.mesh(sun.actor)
  const knee=new Batch()
  knee.blob(0,0,0,.08,.086,.084,warm,1)
  const joint=knee.mesh(sun.actor)
  return {thigh,calf,shoe,joint}
}

function arm(sun:Sun,shirtColor:number,glove:boolean) {
  const shoulder=segment(sun,.088,.065,skin)
  const fore=segment(sun,.068,.045,warm,glove?linen:0)
  const sleeve=segment(sun,.117,.10,shirtColor,linen)
  const b=new Batch(), c=new Batch(), d=new Batch()
  b.blob(0,0,0,.111,.111,.111,shirtColor,1,.52)
  c.blob(0,0,0,.067,.068,.066,skin)
  d.blob(0,0,0,.071,.089,.073,glove?linen:warm,1)
  d.blob(.047,.026,-.036,.036,.055,.038,glove?linen:warm)
  return {shoulder,fore,sleeve,cap:b.mesh(sun.actor),joint:c.mesh(sun.actor),hand:d.mesh(sun.actor)}
}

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
  walk?:number; joy?:number; miss?:number; sad?:number; rest?:number
}

/** Two linked swing arcs, including wrist cock and release. Torso yaw
 * carries the shoulder pivots. Elbows solve to one shared grip each frame. */
export class Golfer {
  root=new T.Group()
  body=new T.Group()
  torso:T.Mesh
  head:T.Mesh
  hat:T.Mesh
  arms:ReturnType<typeof arm>[]
  legs:ReturnType<typeof leg>[]
  stick:ReturnType<typeof club>
  stride=0

  constructor(sun:Sun, shirtColor=coral) {
    this.torso=shirt(sun,shirtColor)
    const {head,hat}=face(sun)
    this.head=head
    this.hat=hat
    this.torso.add(head)
    this.body.add(this.torso)
    const hip=new Batch()
    hip.blob(0,-.082,0,.159,.124,.186,deep,2)
    this.torso.add(hip.mesh(sun.actor))
    this.stick=club(sun)
    this.body.add(this.stick.shaft)
    this.root.add(this.body)
    this.root.scale.setScalar(size)
    this.arms=[arm(sun,shirtColor,false),arm(sun,shirtColor,true)]
    this.legs=[leg(sun,-1),leg(sun,1)]
    for(const limb of [...this.arms,...this.legs]) this.body.add(...Object.values(limb))
  }

  update(t:number, state:Motion) {
    const {putt,back,through,club,look,walk=0,joy=0,miss=0,sad=0,rest=0}=state
    const breathing=Math.sin(t*2.08)*.006
    const sweep=putt?.26:1.55
    const turn=(through-back)*(putt?.115:1.19)+look*.094
    const finish=smooth(through,0,1)
    const weight=through*.087-back*.065
    const tilt=(.283+(putt?.08:0))*(1-finish*.9-rest*.85)+sad*.19
    const lift=finish*.044+breathing
    const stride=Math.sin(t*9.5)*walk
    this.body.position.set(miss*.12,Math.abs(stride)*.045+joy*.19,0)
    this.body.rotation.z=-miss*.13+sad*.085
    this.torso.position.set(.007,pivotHeight+lift,weight)
    this.torso.rotation.set(0,-turn,-tilt,'ZYX')
    this.torso.updateMatrix()
    this.head.position.set(.034,.64,0)
    this.head.rotation.set(.05*miss,turn*.66-look*1.18-finish*.67-rest*.5,
      -.23+look*.53+finish*.41+rest*.24+breathing*1.32,'YXZ')
    this.hat.rotation.z=-.073+.025*Math.sin(t*2.13)+back*.06-finish*.05

    for(let i=0;i<2;i++){
      const sign=i===0?-1:1, {thigh,calf,shoe,joint}=this.legs[i]
      const heel=i===0?finish:0
      const step=stride*sign
      const knee=v(.071+heel*.053+step*.086,.469+Math.abs(step)*.034,sign*.204+weight*.61+heel*.084)
      const foot=v(-.023+heel*.02+step*.22,.099+heel*.045+Math.max(0,step)*.099,sign*.244+heel*.1)
      const hip=v(-.01,.84,sign*.109+weight*.17)
      link(thigh,hip,knee.clone().lerp(hip,.135))
      link(calf,knee,foot)
      shoe.position.copy(foot).y-=.101
      shoe.rotation.set(0,-sign*.17-heel*.79,-heel*.49,'YXZ')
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
    if(rest>0) {
      middle.lerp(v(.312,.887,-.19),rest)
      axis.lerp(v(.38,-.88,-.25).normalize(),rest).normalize()
    }
    for(let i=0;i<2;i++){
      const sign=i===0?-1:1, {shoulder,fore,sleeve,cap,joint,hand}=this.arms[i]
      const start=v(.022,.335,sign*.181).applyMatrix4(this.torso.matrix)
      const end=middle.clone().addScaledVector(axis,-sign*.051)
      end.z+=sign*.034
      const elbow=start.clone().lerp(end,.51)
      const bend=clamp(.65-start.distanceTo(end),.02,.37)
      elbow.x-=bend*.39
      elbow.y-=bend*.26
      elbow.z+=sign*(.042+bend*.59)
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
    shaft.scale.y=.747+breathing-.071*rest-(putt?.021:0)
    heads.forEach((head,i)=>{head.visible=i===(putt?2:club<2?0:1)})
  }
}
