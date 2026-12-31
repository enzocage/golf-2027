import { type Mesh } from 'three'
import { Batch, type Paint, random, TAU, tint, v } from './geometry.ts'
import type { Sun } from './sun'
import { players } from '../game/players.ts'

const midnight=0x2d3249, ivory=0xfffaeb, brass=0xf6b64e, straw=0xffd48c

/** Wire frames perpendicular to the face, turned slightly toward the ears. */
function frame(b:Batch,x:number,y:number,z:number,r:number,side:number,color:number,filled=false){
  const at=(a:number)=>{
    const u=r*Math.sin(a)
    return v(x-u*.258,y+Math.cos(a)*r*.871,(z+u)*side)
  }
  for(let i=0;i<14;i++){
    const p=at(i/14*TAU),q=at((i+1)/14*TAU)
    b.rod(p,q,.0058,.0058,color,6)
    if(filled)b.tri(p,q,v(x+.005,y,z*side),tint(0x235065,i<4?1.26:.87))
  }
  if(filled)b.rod(at(5.58).add(v(.005,0,0)),at(2.04).add(v(.005,0,0)),.005,.002,0xb6e5e3,4)
}

function hatBand(b:Batch,y:number,h:number,bottom:number,top:number,c:Paint,trim:Paint){
  b.post(0,y,0,h,bottom,top,c,22)
  b.post(0,y+.004,0,.009,bottom+.003,bottom+.002,trim,22)
  b.post(0,y+h-.014,0,.007,top+.004,top+.003,trim,22)
}

function hairdo(id:number,b:Batch,drape:Batch){
  const who=players[id], hair=who.hair, low=tint(hair,.726), high=tint(hair,1.35)
  const {accent,shirt,trim}=who,rng=random(114+id)
  const waves=(count:number,r:number,y:number,depth:number,volume=1)=>{
    for(let i=0;i<count;i++){
      const a=1.167+i*3.98/(count-1)
      const sz=rng(.89,1.17)*volume
      b.blob(Math.cos(a)*r-.042,y+Math.cos(a*4)*.018,Math.sin(a)*r,
        .07*sz,depth*sz,.065*sz,i%2?hair:low,1,.29,-.25)
    }
  }
  b.blob(-.058,.056,0,.203,.208,.212,low,2,.264)
  b.blob(.007,.124,0,.191,.132,.191,hair,2,.259)
  if(id===0){
    waves(10,.163,-.043,.114)
    b.blob(-.237,-.043,0,.127,.126,.133,hair,2,.263)
    b.blob(-.249,-.023,0,.119,.099,.149,high,1,.265)
    b.post(-.261,-.094,0,.048,.118,.121,shirt)
    for(const s of [-1,1])b.blob(.111,.065,s*.146,.078,.099,.049,hair,1,.35,.336)
    drape.box(-.289,-.139,0,.054,.139,.126,accent,0,-.353)
  }
  if(id===1){
    waves(11,.167,.025,.113)
    for(let i=0;i<32;i++){
      const a=2.4*i,r=Math.sqrt(i/32)
      const u=.192*Math.sin(a)*r,w=.202*Math.cos(a)*r
      const y=.235+.133*Math.sqrt(1-r*r)
      b.blob(-.156+u,y,w,.096,.095,.096,i%3?hair:high,1,.24)
    }
    b.blob(-.197,.253,0,.201,.135,.228,hair,2,.21)
    b.post(-.104,.194,0,.041,.161,.152,accent,16)
    for(let i=-1;i<=1;i++)b.blob(-.013,.205,i*.115,.084,.093,.092,hair,1)
  }
  if(id===2){
    waves(11,.185,-.051,.105,1.253)
    waves(8,.142,.094,.108,1.52)
    for(let i=-2;i<=2;i++)b.blob(.134-i*i*.011,.131,i*.073,.087,.113,.067,i===1?high:hair,1,.32,-.64)
    for(let i=0;i<16;i++){
      const a=i/16*TAU
      b.blob(-.148+.112*Math.sin(a),.226+.118*Math.cos(a),.153*Math.sin(a*2),.102,.1,.093,i%2?hair:high,1,.29)
    }
    b.blob(-.12,.281,0,.184,.174,.198,hair,2,.29)
    b.rod(v(.019,.158,-.037),v(-.072,.232,-.014),.183,.173,accent,15)
    for(const s of [-1,1])drape.blob(-.051,.217,.181*s,.066,.042,.083,accent,1,.26,.56)
  }
  if(id===3){
    b.blob(-.116,-.036,0,.133,.164,.196,low,1,.4)
    for(const s of [-1,1])b.blob(.01,.062,s*.136,.13,.177,.079,hair,2,.22,-.808)
    b.blob(.043,.127,.017,.177,.084,.173,high,1,.2,.08)
    for(let i=0;i<7;i++){
      drape.blob(-.206-.014*i,-.102-.059*i,(i%2?.023:-.023),.063-i*.004,.067,.067-i*.005,i%2?hair:low,1,.31,.248)
    }
    drape.post(-.308,-.475,0,.054,.047,.048,accent,8)
    drape.blob(-.312,-.521,0,.048,.051,.041,hair,1,.391)
  }
  if(id===4){
    b.blob(-.103,-.041,0,.161,.226,.221,hair,2,.272)
    for(const s of [-1,1]){
      b.blob(.019,-.054,s*.175,.122,.215,.058,low,1,.28,.119)
      b.blob(.108,-.02,s*.156,.061,.166,.057,hair,1,.26,-.27)
      drape.blob(-.126,-.176,.126*s,.142,.093,.088,hair,1,.412,.477)
    }
    for(let i=-2;i<=2;i++)b.blob(.145-.014*i*i,.073,i*.067,.061,.092,.063,i===1?high:hair,1,.21,-.41)
    b.rod(v(.15,.077,-.189),v(.081,.022,-.202),.014,.011,shirt,6)
    b.rod(v(.16,.049,-.183),v(.098,-.001,-.203),.013,.011,accent,6)
  }
  if(id===5){
    waves(8,.17,-.017,.084)
    for(const s of [-1,1]){
      b.blob(.046,-.074,.159*s,.071,.123,.064,low,1,.326,.27)
      b.blob(.135,-.131,.12*s,.097,.097,.07,hair,1,.359,-.243)
    }
    b.blob(.152,-.169,0,.117,.127,.148,low,2,.293)
    for(let i=-2;i<=2;i++)b.blob(.208-.018*i*i,-.198+.014*i*i,.054*i,.066,.073,.041,i%2?hair:low,1,.2,-.136)
    for(const s of [-1,1])b.blob(.245,-.116,s*.055,.045,.032,.069,hair,1,.36,-.31)
  }
  if(id===6){
    waves(9,.161,-.003,.077)
    for(let i=0;i<17;i++){
      const a=i*2.39
      b.blob(.083+.097*Math.cos(a),.186+.047*Math.sin(a),Math.sin(a*2.14)*.139,
        .116,.084,.077,i%3?hair:0xbb6944,1,.31,.61)
    }
    b.blob(.177,.159,-.05,.092,.134,.069,high,1,.31,-.42)
    b.blob(.192,.138,.059,.068,.107,.079,hair,1,.31,-.081)
  }
  if(id===7){
    waves(10,.172,.051,.084)
    for(let i=0;i<12;i++){
      const a=i/12*TAU
      b.blob(.116+.111*Math.cos(a),-.121-.047*Math.cos(a),.129*Math.sin(a),.05,.052,.044,low,1,.254)
    }
    b.blob(.168,-.157,0,.088,.068,.143,low,1)
    for(const s of [-1,1])b.blob(.114,.077,s*.132,.091,.087,.061,low,1,.26,-.26)
    b.blob(-.219,-.024,0,.104,.121,.113,hair,1)
  }
  if(id===8){
    waves(8,.174,.031,.072)
    for(const s of [-1,1]){
      b.blob(.236,-.108,s*.061,.041,.035,.086,hair,1,.41,.42)
      b.blob(.218,-.122,s*.116,.028,.031,.049,hair,1,.19,-.677)
      b.blob(.026,.015,s*.151,.082,.107,.072,low,1)
    }
    b.blob(.172,-.192,0,.06,.053,.085,hair,1)
    b.post(0,.132,0,.057,.218,.221,trim)
  }
}
function headwear(id:number,h:Batch){
  const {accent,shirt,trim}=players[id]
  if(id===0){
    h.post(0,0,0,.021,.365,.36,0xd69654,20)
    h.post(0,.015,0,.014,.366,.36,straw,20)
    h.post(0,.018,0,.164,.234,.205,straw,18)
    hatBand(h,.03,.062,.237,.225,shirt,accent)
    h.post(0,.168,0,.026,.21,.176,0xffe6ac,18)
    h.box(-.203,.053,-.094,.067,.074,.114,accent,.32,.14,-.27)
  }else if(id===1){
    hatBand(h,-.008,.068,.243,.23,ivory,accent)
    h.blob(.201,.026,0,.217,.019,.225,shirt,2,.19,-.148)
    h.blob(.222,-.006,0,.199,.008,.214,trim,1,.22,-.103)
  }else if(id===2){
    h.blob(-.026,.111,-.165,.124,.069,.077,accent,1,.3,.296)
    for(let i=0;i<6;i++){
      const a=i/6*TAU
      h.blob(-.003+.055*Math.cos(a),.143+.054*Math.sin(a),-.229,.029,.032,.024,ivory,1)
    }
    h.blob(-.003,.143,-.247,.026,.026,.021,brass,1)
  }else if(id===3){
    h.post(0,-.013,0,.065,.258,.242,accent,18)
    h.blob(-.032,.096,.018,.273,.149,.257,shirt,2,.26,-.161)
    h.blob(.218,.017,0,.147,.029,.208,midnight,2,.34,-.131)
    h.rod(v(.191,.048,.161),v(.218,.063,0),.009,.008,brass,7)
    h.rod(v(.218,.063,0),v(.191,.048,-.161),.008,.009,brass,7)
    for(const s of [-1,1])h.blob(.186,.049,.161*s,.021,.021,.018,brass,0)
    h.blob(.209,.112,0,.027,.049,.047,ivory,1)
    h.post(.232,.092,0,.041,.013,.009,accent,6)
  }else if(id===4){
    hatBand(h,.081,.054,.255,.249,accent,trim)
    h.blob(-.032,.149,-.046,.269,.159,.265,shirt,2,.265,-.118)
    h.blob(-.103,.289,-.082,.031,.023,.032,accent,1)
  }else if(id===5){
    h.blob(-.011,.092,0,.23,.176,.229,shirt,2,.29)
    hatBand(h,.016,.079,.241,.237,accent,straw)
    for(let i=0;i<22;i++){
      const a=i/22*TAU
      h.rod(v(.24*Math.cos(a),.028,.24*Math.sin(a)),v(.239*Math.cos(a),.086,.239*Math.sin(a)),.007,.006,0xffce76,4)
    }
    h.blob(.231,.057,0,.025,.044,.061,ivory,1)
    h.box(.258,.055,0,.01,.036,.051,shirt)
  }else if(id===6){
    h.blob(-.039,.111,0,.23,.149,.246,accent,2,.25,-.38)
    h.blob(-.213,-.032,0,.198,.027,.21,trim,2,.23,.18)
    h.post(-.046,.237,0,.042,.034,.027,ivory,10)
    h.box(.173,.113,.025,.024,.036,.139,accent,-.121)
  }else if(id===7){
    h.post(0,-.084,0,.079,.329,.279,0xcf9046,20)
    h.post(0,-.017,0,.079,.287,.239,straw,20)
    h.post(0,.011,0,.176,.237,.205,straw,16)
    h.post(0,.173,0,.041,.208,.186,0xf7c679,16)
    hatBand(h,.049,.063,.245,.231,shirt,accent)
    for(let i=0;i<2;i++)h.blob(-.025,.142+i*.064,-.237,.039,.127,.027,i?0x71a74e:0x66904b,1,.18,.63-i*.527)
    h.blob(.01,.079,-.253,.034,.033,.026,brass,1)
  }else{
    h.post(0,.002,0,.025,.312,.312,tint(accent,.841),24)
    h.post(0,.026,0,.034,.302,.277,trim,24)
    h.post(0,.021,0,.177,.223,.201,trim,14)
    h.post(0,.188,0,.022,.201,.174,ivory,14)
    hatBand(h,.022,.062,.236,.227,accent,shirt)
    h.box(-.023,.058,-.236,.106,.066,.028,accent)
  }
}

function glasses(b:Batch,id:number){
  const filled=id===6, frameColor=id===3||id===8?brass:midnight
  for(const s of [-1,1]){
    frame(b,.233,-.03,.095,id===6?.084:.076,s,frameColor,filled)
    b.rod(v(.213,-.018,.162*s),v(.036,.012,.204*s),.007,.006,frameColor,6)
  }
  b.rod(v(.245,-.027,-.03),v(.245,-.027,.03),.008,.008,frameColor,6)
}

export function portrait(id:number,sun:Sun){
  const b=new Batch(),hair=new Batch(),brim=new Batch(),eyes=new Batch()
  const p=players[id],broader=[5,7,8].includes(id)
  hairdo(id,b,hair)
  headwear(id,brim)
  const warm=tint(p.skin,.846)
  b.blob(.042,-.028,0,.187,.213,broader?.201:.184,p.skin,3,.64)

  for(const s of [-1,1]){
    const z=s*.084
    b.blob(.046,-.036,.182*s,.053,.064,.043,warm,1)
    b.blob(.061,-.036,.207*s,.034,.041,.026,p.skin,1)
    if(p.gender==='w'){
      const ear=id===2?.036:.021
      b.blob(.052,-.094,.212*s,ear,ear*1.09,ear,id===2?p.accent:brass,1)
      if(id===1||id===3||id===4)b.blob(.054,-.138,.214*s,.016,.037,.021,id===1?p.accent:ivory,1)
    }
    eyes.blob(.209,0,z,.018,.031,.019,midnight,1,.28)
    eyes.blob(.225,.011,z-.004,.005,.006,.006,ivory,0)
    if(id===0||id===1||id===4)eyes.rod(v(.211,.018,z),v(.208,.027,z+.026*s),.008,.003,midnight,4)
    const lift=(id===3||id===7?.072:.055)+.006*s
    b.rod(v(.21,.036,z*.64),v(.198,lift,z*1.136),.011,.013,p.hair,6)
    b.rod(v(.198,lift,z*1.136),v(.175,.038,z*1.52),.013,.005,p.hair,6)
    if(id!==5&&id!==7&&id!==8){
      if(id===0||id===2||id===6)for(let i=0;i<3;i++)
        b.blob(.194-i*.009,-.082+.012*(i%2),(.108+i*.013)*s,.007,.006,.007,tint(p.skin,.493),0)
      b.rod(v(.204,-.138,0),v(.204,-.127,.039*s),.005,.006,id===1?0x712f38:0x9c4844,6)
    }
  }
  b.blob(.222,-.071,0,broader?.043:.034,broader?.041:.029,broader?.04:.032,tint(p.skin,1.055),1,.54)
  if([3,4,6,8].includes(id))glasses(b,id)
  const head=b.mesh(sun.actor)
  const hat=brim.mesh(sun.actor)
  const gaze=eyes.mesh(sun.actor)
  gaze.position.y=-.034
  hat.position.set(0,id===4?.012:id===7?.127:.069,0)
  hat.rotation.z=-.064
  head.add(hat,gaze)
  let braid:Mesh|undefined
  if(hair.pos.length){
    braid=hair.mesh(sun.actor)
    head.add(braid)
  }
  return {head,hat,gaze,braid}
}
