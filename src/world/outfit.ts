import * as T from 'three'
import { Batch, type Paint, TAU, tint, up, v } from './geometry.ts'
import { players } from '../game/players.ts'
import type { Sun } from './sun'

const navy=0x284560, linen=0xfff9ea, sole=0x4c5369, leather=0x884530, brass=0xf5b858
type Level=[y:number,rx:number,rz:number,tint:Paint]

function hem(b:Batch,rings:Level[],pleat=0) {
  const count=pleat?26:18
  const point=(k:number,i:number)=>{
    const [y,rx,rz]=rings[k],a=TAU*i/count
    const fold=1+(i%2?.5:-.5)*pleat*(1-k/rings.length)
    return v(rx*Math.cos(a)*fold,y,rz*Math.sin(a)*fold)
  }
  for(let j=0;j<rings.length-1;j++){
    for(let i=0;i<count;i++){
      const c=rings[j+1][3]
      b.quad(point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1),
        pleat&&i%2?tint(c,.87):c)
    }
  }
}

export function shirt(sun:Sun,id:number) {
  const b=new Batch(),p=players[id]
  const {breadth:w,shirt:c,trim,accent}=p
  const stripes=id===5||id===6, dress=id===2||id===4
  const broad=w>1.12, waist=(broad?.178:.159)*w
  const neck=id===3||id===7
  const waistline:Level[]=[[-.04,.179*w,.194*w,c],[.024,.185*w,.197*w,c],[.146,waist,.168*w,c]]
  if(stripes){
    for(let i=0;i<6;i++)waistline.push([.166+.026*i,waist+(.17*w-waist)*i/6,(.176+i*.009)*w,i%2?c:trim])
  }
  if(id===1||id===8)waistline.push([.22,.169*w,.192*w,c],[.29,.17*w,.215*w,accent])
  hem(b,[...waistline,[.317,.171*w,.224*w,c],[.392,.149*w,.213*w,c],[.44,.083,.11,neck?c:trim]])
  b.post(0,.398,0,.159,.079,.081,p.skin,10)
  b.post(0,.399,0,.062,.123,.114,neck?accent:trim,12)
  b.post(0,.396,0,.013,.132,.131,neck?trim:c,12)
  for(const s of [-1,1]){
    b.tri(v(.184*w,.312,.061*s),v(.161*w,.404,0),v(.064,.434,.132*s),neck?accent:trim)
  }
  const placket=id===8||id===3||id===7
  b.box(.173*w,.31,0,.015,.106,.026,placket?accent:trim)
  for(const i of [0,1])b.blob(.185*w,.28+.052*i,0,.009,.009,.009,navy,0)
  if(placket){
    b.rod(v(.178*w,.313,0),v(.19*w,.044,0),.009,.008,accent,5)
    for(let j=0;j<3;j++)b.blob(.181*w,.227-.071*j,0,.012,.012,.012,brass,0)
    for(const s of [-1,1]){
      b.box(.142*w,.15,.087*s,.015,.082,.092,tint(c,.81),-s*.393,.094)
      b.box(.147*w,.188,.089*s,.017,.024,.094,trim,-s*.391,.082)
    }
  }else if(id!==5)b.blob(.145*w,.323,-.113*w,.012,.038,.03,trim,1)
  if(id===1){
    for(const s of [-1,1])b.rod(v(.013,.142,.156*s),v(0,.323,.221*s),.024,.023,trim)
    b.post(0,.011,0,.043,.206,.188,accent,16)
  }
  if(id===2){
    b.rod(v(.009,.293,-.216),v(.018,.012,.199),.014,.016,0x964528,7)
    for(let k=0;k<8;k++){
      const a=k*TAU/8
      b.blob(.151,.236+.031*Math.cos(a),-.094+.031*Math.sin(a),.018,.018,.016,linen,0)
    }
    b.blob(.174,.236,-.094,.019,.019,.018,accent,0)
  }
  if(id===3||id===5){
    b.rod(v(.146,.411,-.046),v(.214,.304,-.032),.047,.021,id===5?accent:trim,6)
    b.rod(v(.146,.411,.043),v(.197,.316,.072),.05,.011,id===5?accent:trim,6)
    b.blob(.169,.382,-.001,.041,.039,.037,id===5?accent:trim,1)
  }
  if(id===4){
    for(const s of [-1,1]){
      b.box(.009,.371,.181*s,.219,.124,.058,p.pants,0,.08,s*.113)
      b.rod(v(.117,.353,.152*s),v(.164,.209,.081*s),.024,.024,p.pants,6)
      b.blob(.167,.241,.104*s,.018,.018,.018,brass,1)
    }
    b.box(.162,.183,0,.046,.16,.213,p.pants,0,.068)
    b.box(.181,.157,0,.046,.082,.124,tint(p.pants,.741))
    b.box(.209,.169,0,.012,.018,.097,trim)
  }
  const band=id===1||id===6||id===7?accent:id===8?navy:leather
  b.post(0,.011,0,.039,.205*w,.201*w,band,18)
  b.box(.206*w,.033,0,.024,.041,.066,brass)
  const hip=new Batch()
  if(!dress)hem(hip,[[-.158,.155*w,.212*w,p.pants],[-.102,.182*w,.218*w,p.pants],
    [.006,.19*w,.197*w,p.pants],[.023,.196*w,.198*w,p.pants]])
  hip.blob(0,-.069,0,.159*w,.093,.19*w,p.pants,2)
  if(dress){
    const c=p.pants,base=id===2?.292:.261
    hem(hip,[[-base,.262,.312,c],[-base+.018,.259,.313,trim],
      [-base+.032,.253,.309,accent],[-base+.062,.242,.292,trim],[-.092,.218,.231,c],[.01,.188,.208,c]],.187)
  }
  return {top:b.mesh(sun.actor),hip:hip.mesh(sun.actor)}
}

function segment(sun:Sun, bottom:number, top:number, color:number, trim=0) {
  const b=new Batch()
  b.post(0,0,0,1,bottom,top,color,11)
  if(trim) b.post(0,.85,0,.143,top*1.065,top*1.035,trim,11)
  return b.mesh(sun.actor)
}

export function link(mesh:T.Mesh,from:T.Vector3,to:T.Vector3) {
  const dir=to.clone().sub(from)
  mesh.position.copy(from)
  mesh.scale.y=dir.length()
  mesh.quaternion.setFromUnitVectors(up,dir.normalize())
}

export function leg(sun:Sun,id:number,side:number) {
  const {pants,skin,accent,trim,breadth:w}=players[id]
  const long=[1,3,5,7,8].includes(id)
  const thigh=segment(sun,.119*w,long?.103:.098,pants,long?0:accent)
  const calf=segment(sun,long?.097:.084,long?.079:.056,long?pants:skin,long?0:linen)
  const feet=new Batch(),sock=id===2||id===6
  const shoeColor=id===5?leather:id===7?0x9e4936:id===8?navy:linen
  const soleColor=id===1||id===8?0xb3bdd1:sole
  feet.post(0,.055,0,sock?.23:.127,.069,.073,long?pants:trim)
  if(!long)feet.post(0,sock?.252:.159,0,.021,.074,.074,accent)
  feet.blob(.042,.041,0,.175,.057,.086,soleColor,1)
  feet.blob(.045,.076,0,.174,.075,.09,shoeColor,2)
  feet.blob(-.04,.111,0,.088,.058,.081,shoeColor,1)
  feet.box(.079,.093,side*.074,.062,.054,.021,accent,0,-.37)
  feet.box(.026,.099,side*.079,.021,.057,.021,pants,0,-.37)
  for(let i=0;i<3;i++)feet.box(.026+.034*i,.146-i*.003,0,.011,.014,.089,tint(trim,.935),.14)
  const knee=new Batch()
  knee.blob(0,0,0,long?.098:.088,.108,long?.102:.088,long?pants:skin,1)
  return {thigh,calf,shoe:feet.mesh(sun.actor),joint:knee.mesh(sun.actor)}
}

export function arm(sun:Sun,id:number,glove:boolean) {
  const {skin,trim,accent,shirt,breadth:w}=players[id]
  const long=[3,5,8].includes(id),bare=id===1
  const shoulder=segment(sun,.088*w,.064,long?shirt:skin)
  const fore=segment(sun,long?.082:.068,.046,long?shirt:skin,glove?linen:accent)
  const sleeve=segment(sun,.114*w,.096*w,shirt,trim)
  sleeve.visible=!bare
  const b=new Batch(), c=new Batch(), d=new Batch()
  b.blob(0,0,0,.109*w,.112,.115,bare?skin:shirt,1,.52)
  c.blob(0,0,0,.069,.071,.068,long?shirt:skin)
  d.blob(0,0,0,.069,.087,.07,glove?linen:skin,1)
  d.blob(.047,.026,-.036,.036,.055,.038,glove?linen:skin)
  if(glove){
    d.box(.049,.016,.034,.027,.059,.044,trim,.277)
    d.post(0,-.078,0,.018,.062,.062,accent)
  }
  return {shoulder,fore,sleeve,cap:b.mesh(sun.actor),joint:c.mesh(sun.actor),hand:d.mesh(sun.actor)}
}
