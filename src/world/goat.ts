import * as T from 'three'
import { Batch, clamp, smooth, v } from './geometry'
import { cream, gold, ink, type Sun } from './sun'

const milk = 0xfff3d9, caramel=0xc58154, leather=0x8c5142, night=0x403855, teal=0x307d83

/** The caddie's four legs, neck, ears and bell have separate pivots. */
export class Caddie {
  root=new T.Group()
  private body=new T.Group()
  private neck=new T.Group()
  private head:T.Mesh
  private tail:T.Mesh
  private bell:T.Mesh
  private ears:T.Mesh[]=[]
  private legs:T.Mesh[]=[]
  private bag:T.Mesh

  constructor(sun:Sun) {
    this.root.add(this.body)
    const b=new Batch()
    b.blob(0,.485,0,.444,.244,.22,milk,2,.49)
    b.blob(-.24,.47,0,.219,.209,.204,caramel,1)
    const neck=new Batch()
    this.neck.position.set(.248,.477,0)
    neck.blob(.043,.125,0,.2,.3,.169,milk,1,.43,-.41)
    neck.rod(v(.022,.071,0),v(.173,.338,0),.142,.129,milk,10)
    neck.rod(v(.094,.175,0),v(.122,.220,0),.174,.166,teal,12)
    this.neck.add(neck.mesh(sun.actor))
    this.body.add(this.neck)
    this.body.add(b.mesh(sun.actor))
    const bell=new Batch()
    bell.rod(v(),v(0,-.077,0),.037,.067,gold,9)
    bell.post(0,-.083,0,.023,.067,.067,0xffdb72)
    bell.blob(0,-.101,0,.023,.025,.023,leather,0)
    this.bell=bell.mesh(sun.actor)
    this.bell.position.set(.273,.127,0)
    this.neck.add(this.bell)
    const tail=new Batch()
    tail.blob(-.068,.068,0,.123,.064,.045,milk,1,.27,-.8)
    this.tail=tail.mesh(sun.actor)
    this.tail.position.set(-.366,.51,0)
    this.body.add(this.tail)
    const face=new Batch()
    face.blob(.064,.143,0,.193,.18,.17,milk,2,.4,-.23)
    face.blob(.213,.071,0,.137,.107,.116,0xf5dfc2,1,.58,-.38)
    face.blob(.305,.069,0,.049,.043,.071,night,1)
    face.rod(v(.23,.018,0),v(.217,-.15,0),.076,.007,milk,6)
    for(const sign of [-1,1]){
      const z=sign*.12
      face.blob(.105,.169,z,.107,.106,.066,sign===1?caramel:milk,1,.3)
      face.blob(.157,.17,z*1.41,.03,.042,.022,night,1)
      face.blob(.169,.187,z*1.54,.009,.012,.007,cream,0)
      const base=v(.003,.277,z*.68),top=v(-.037,.435,z*1.11)
      face.rod(base,top,.061,.041,caramel,8)
      face.rod(top,v(-.17,.515,z*1.34),.043,.005,leather,8)
      const ear=new Batch()
      ear.blob(-.051,0,.094*sign,.072,.054,.123,milk,1)
      ear.blob(-.014,.009,.106*sign,.054,.038,.108,0xe89c85,1)
      const m=ear.mesh(sun.actor)
      m.position.set(-.042,.212,sign*.134)
      this.ears.push(m)
      for(const front of [-1,1]){
        const limb=new Batch()
        limb.rod(v(),v(.021*front,-.19,0),.074,.042,milk,7)
        limb.rod(v(.021*front,-.181,0),v(0,-.345,0),.047,.032,caramel,7)
        limb.rod(v(0,-.335,0),v(.02,-.427,0),.041,.051,night,7)
        const leg=limb.mesh(sun.actor)
        leg.position.set(front*.24,.43,sign*.111)
        this.legs.push(leg)
        this.root.add(leg)
      }
    }
    face.blob(-.005,.287,0,.125,.061,.088,milk,1,.24,.31)
    this.head=face.mesh(sun.actor)
    this.head.add(...this.ears)
    this.head.position.set(.14,.277,0)
    this.neck.add(this.head)
    const bag=new Batch()
    bag.blob(-.078,.617,0,.246,.161,.232,leather,1)
    for(const side of [-1,1]){
      const z=.224*side
      bag.box(-.11,.539,z,.364,.326,.134,teal,0,.09)
      bag.box(-.112,.626,z,.369,.136,.164,0xc17c4d,0,.09)
      bag.box(-.12,.553,z+.085*side,.066,.136,.029,leather,0,.09)
      bag.box(-.111,.544,z+.102*side,.077,.048,.024,gold)
    }
    bag.rod(v(.055,.514,0),v(-.282,.874,0),.111,.139,leather)
    bag.rod(v(-.244,.839,0),v(-.286,.88,0),.148,.151,teal)
    for(let i=0;i<5;i++){
      const end=v(-.58+i*.066,1.08+Math.sin(1.05*i)*.147,(i%3-1)*.134)
      bag.rod(v(-.255,.811,0),end,.012,.015,0x82919b)
      bag.blob(end.x-.029,end.y,end.z,.078,.042,.051,i%2?ink:0x9ca6b5,1,.42,.29)
    }
    this.bag=bag.mesh(sun.actor)
    this.body.add(this.bag)
    this.root.scale.setScalar(1.13)
  }

  update(t:number,wind:T.Vector2,walk=0,lieDown=0,graze=0,nudge=0) {
    const wave=Math.sin(t*3.59)
    const pace=t*10.6
    const bob=Math.cos(t*2.7)*.006+Math.abs(Math.sin(pace))*.043*walk
    this.body.position.y=bob-lieDown*.275
    this.legs.forEach((leg,i)=>{
      const s=i===0||i===3?-1:1
      leg.rotation.z=s*(Math.sin(pace)*walk*.26+lieDown*1.39)
      leg.position.y=.43-lieDown*.31
    })
    this.neck.rotation.z=-1.60*graze
    this.head.rotation.z=-.106+Math.cos(t*1.72)*.045+graze*.38+nudge*.46
    this.head.position.x=.14+.08*nudge
    this.head.rotation.y=(1-nudge)*(-.24+.26*Math.sin(t*.83)+smooth(Math.cos(t*.53),.5,1)*.93)
    this.tail.rotation.y=wave*.59
    this.bell.rotation.z=1.6*graze+Math.sin(t*4.2)*.08+Math.sin(pace)*walk*.49
    this.bag.rotation.z=Math.cos(t*2.7)*.012+walk*.04*Math.sin(pace)
    const yaw=this.root.rotation.y+this.head.rotation.y
    const forward=wind.x*Math.cos(yaw)-wind.y*Math.sin(yaw)
    const side=wind.y*Math.cos(yaw)+wind.x*Math.sin(yaw)
    this.ears.forEach((ear,i)=>{
      const s=i===0?-1:1
      ear.rotation.y=s*clamp(.24+forward*.125,-.7,1.0)
      ear.rotation.x=s*clamp(.25+side*s*.093+.085*wave+.39*Math.max(0,Math.cos(t*3.35+i))**18,-.8,1.14)
    })
  }
}
