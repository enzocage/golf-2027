import { TAU, lerp, random, smooth, v, type Paint } from '../geometry.ts'
import { line, mix, polar, Sculpt, shade, type Point, type Vec } from './sculpt.ts'
import type { Design } from './design.ts'

const brass=0xe6a24c,ivory=0xfff9e6
const glow=(c:Paint)=>mix(c,0xffc388,.194)
const lock=(b:Sculpt,path:Point[],size:number,c:Paint,flat=.78,steps=13,ridge=true)=>{
  const curve=line(path)
  const r=(t:number)=>size*(.32+.68*Math.pow(Math.sin(Math.PI*t),.55))*(1-.79*t**5)
  b.tube(curve,r,(u,t)=>shade(c,.84-.13*Math.cos(u*TAU*2)+.18*Math.sin(t*5)),9,steps,flat)
  if(ridge)b.tube(t=>{
    const f=t*.69+.137,p=curve(f),angle=Math.atan2(p.z,p.x)
    const w=r(f)*.891
    return p.add(v(Math.cos(angle)*w*flat,w*.277,Math.sin(angle)*w))
  },t=>.0003+size*.095*Math.sin(Math.PI*t),glow(c),5,steps-2)
}

export function hairstyle(p:Design){
  const b=new Sculpt(),tail=new Sculpt()
  const {hair,i,faceWidth:w,accent}=p
  const rng=random(i*431+81),dark=shade(hair,.66),high=glow(hair)
  const curl=i===2||i===7||i===1||i===9
  const long=i===0||i===2||i===6||i===8
  const thick=i===6?.026:i===7?.016:i===1?.018:.013
  // Hairline follows the forehead and falls behind the ears.
  b.grid(42,14,(u,t)=>{
    const a=TAU*u
    const l=.53+.44*Math.cos(a)-.034*Math.cos(4*a+i)-.012*Math.sin(13*a)
    const start=-.73+1.29*l
    const k=start+(Math.PI*.499-start)*t
    const r=(1+.024*Math.sin(14*a+.98*t)) * Math.cos(k)
    return polar(a,.019+(.161+thick)*Math.sin(k),(.132+thick)*r,(.122*w+thick)*r,-.017)
  },(u,t)=>mix(dark,hair,.3+.44*t+.19*Math.sin(u*TAU*14+t*2)),true)
  if(i===2||i===7||i===9){
    const count=i===7?132:i===2?40:32
    for(let j=0;j<count;j++){
      const a=j*2.4,h=j/count
      const elev=-.03+.525*Math.cos(a)+h*(1.55-.53*Math.cos(a))
      const q=polar(a,.033+.147*Math.sin(elev),Math.cos(elev)*.121,Math.cos(elev)*.118,-.012)
      const r=rng(.022,.038)*(i===9?.75:i===7?1.194:1)
      if(i===7){q.x*=1.067;q.y+=.016*h+.013*q.z;q.z*=1.052}
      b.oval(q.x,q.y,q.z,r,r*1.1,r,mix(dark,shade(hair,i===7?1.991:1.42),rng(.1,1)),10,7,a)
    }
  }
  for(const s of [-1,1]){
    if(i===0||i===4||i===6||i===8||i===1||i===3||i===5){
      for(let j=0;j<4;j++){
        const a=.063+j*.017
        const path:Point[]=[
          [.121-j*.008,.108+j*.002,s*(.01+.023*j)],
          [.103-j*.014,.082+j*.002,s*a],
          [.069-j*.02,.051+j*.007,s*(.114+.005*j)],
          [.015-j*.022,.028+.002*j,s*(.128-j*.001)],
          [-.075-j*.009,.019+.014*j,s*.094],
          [-.13,.013+j*.018,s*.043]]
        lock(b,path,.0256,mix(dark,hair,.74+.16*Math.cos(j)),.75,16,j<3)
      }
      const l=i===6?.098:i===0?.054:i===8?.106:.024
      lock(b,[[.064,.054,s*.092],[.047,.024,s*.111],[.03,-.002,s*.114],[.047,-l*.66,s*.115],[.042,-l,s*.102]],long?.013:.017,hair,.72)
    }
    const length=i===6?.126:long?.069:.052
    const count=curl?8:7
    for(let j=0;j<count;j++){
      const a=1.79+j*1.39/count
      const end=polar(s*a,-length,.119,.101,-.024)
      end.y+=.012*Math.cos(3*a+i)+.046*Math.sin(a)**2
      const path:Point[]=[[-.071,.153,.015*s],polar(s*a,.075,.132,.124,-.023).toArray(),
        polar(s*a,-.017,.136,.124,-.023).toArray(),end.toArray()]
      if(i===6){
        path.push([end.x-.016,-.181,s*(.061+.071*Math.sin(a))])
        path.push([end.x+.022,-.213,s*(.074+.075*Math.sin(a))])
      }
      if(!curl||j%2)lock(b,path,(i===6?.039:.026),mix(hair,dark,rng(0,.59)),.87,11,j%2===0)
    }
  }
  if(i===0||i===3||i===6){
    for(let j=0;j<5;j++){
      const y=.12+j*.009
      const l=i===0?.101:i===6?.082:.095
      const path:Point[]=[[.085,y,-.066+j*.011],[.118,.115+j*.009,-.046],[.131,.093+j*.007,.013],
        [.116,.077+j*.004,.067],[.082,l-.057+j*.004,.094],[.065,l-.068+j*.007,.11]]
      lock(b,path,.0184,mix(hair,high,.09*j),.89,14,j%2===0)
    }
    if(i===6)for(let j=0;j<5;j++){
      const z=-.083+j*.035
      lock(b,[[.094,.14,z*.41],[.122,.094,z*.85],[.122-.029*Math.abs(z)/.083,.054+.004*(j%3),z-.003]],.021,hair,1.06,9,false)
    }
  }
  if(i===3){
    // Wind-swept wisps escape from under Ivo’s cap at the nape.
    for(const s of [-1,1])for(let j=0;j<6;j++){
      const a=1.69+j*.244
      const end=polar(s*a,-.079+.047*Math.sin(a)+.008*Math.cos(j*4),.154,.147,-.026)
      const path:Point[]=[[-.067,.084,s*.053],polar(s*a,.027,.154,.14,-.024).toArray(),
        polar(s*a,-.017,.143,.126,-.021).toArray(),end.toArray()]
      lock(b,path,.027,mix(hair,high,.5+.36*Math.sin(7*j)),.96,12)
    }
  }
  if(i===4||i===8){
    for(let j=0;j<6;j++){
      const x=-(.083+j*.01),y=.05-.015*Math.sin(j)
      b.oval(x,y-.04,(j-3)*.035,.059,.059,.056,mix(hair,high,rng(.02,.23)),14,10)
    }
  }
  let pivot=v(-.148,.088,0)
  if(i===0){
    // Full swept ponytail in overlapping tapered locks and a small silk tie.
    pivot=v(-.128,.112,-.012)
    b.oval(-.141,.106,-.009,.044,.046,.048,accent,16,10,.55)
    for(let j=0;j<11;j++){
      const a=j*TAU/11,x=Math.cos(a),z=Math.sin(a)
      const len=rng(.255,.323)
      const path:Point[]=[[-.009,0,z*.013],[-.045,.034+.032*x,.025*z],
        [-.099+.037*x,.027,.049*z],[-.123+.051*x,-.071,.058*z+.018],
        [-.106+.047*x,-.166,.057*z+.033],[-.159+.029*x,-len+.028,.035*z+.046],
        [-.19+.016*x,-len+.02,.05+.017*z]]
      lock(tail,path,j%2?.033:.031,mix(dark,hair,rng(.42,1.25)),1,21,true)
    }
    for(const s of [-1,1]){
      const path:Point[]=[[-.017,.004,0],[-.058,.056,s*.052],[-.044,.041,s*.072],[-.015,.008,0]]
      tail.tube(path,.016,p.trim,9,13,.44)
      tail.tube([[-.031,.02,.025*s],[-.082,.04,.063*s],[-.122,-.095,.084*s],[-.161,-.142,s*.087]],t=>.013+.003*t,p.trim,7,17,.23)
    }
  }
  if(i===2){
    pivot=v(-.084,.156,0)
    b.oval(-.09,.152,0,.077,.055,.069,p.accent)
    tail.oval(-.067,.059,0,.121,.11,.119,hair,18,12)
    for(let j=0;j<59;j++){
      const a=j*2.4,c=2*j/59-1,r=Math.sqrt(1-c*c),k=rng(.03,.057)
      tail.oval(-.072+.102*r*Math.cos(a),.067+.09*c,.103*r*Math.sin(a),k,k,k,mix(dark,shade(hair,1.7),rng(0,1)),9,6)
    }
    for(const s of [-1,1]){
      for(let j=0;j<2;j++)lock(b,[[.076,.087,.085*s],[.064,.042,.114*s],[.08,.011,.104*s],[.061,-.024,.117*s],[.048,-.062,.129*s]],.009+j*.002,hair,.75,16,false)
    }
  }
  if(i===8){
    pivot=v(-.129,-.018,.006)
    // Interlaced braid, band, and the long ends of a knotted silk scarf.
    for(let j=0;j<3;j++){
      const a=j*TAU/3
      tail.tube(t=>v(-.08*Math.sin(t*2.13)+.022*Math.cos(a+14*t),-.35*t,.05*t+.029*Math.sin(a+14*t)),
        t=>.035-.018*t,shade(hair,.83+j*.17),10,41)
    }
    for(const s of [-1,1]){
      tail.tube([[0,0,0],[-.035,.02,.069*s],[-.016,-.024,.082*s],[0,0,0]],.02,p.pants,10,13,.46)
      tail.tube([[0,0,0],[-.086,-.073,.047*s],[-.113,-.165,.079*s],[-.101,-.213,.093*s]],t=>.021+.006*t,p.accent,7,18,.24)
    }
    tail.oval(-.07,-.325,.044,.038,.015,.045,brass)
    tail.oval(-.073,-.365,.044,.036,.049,.043,hair)
  }
  // Compress only the hair below the crown. The hat band is a separate
  // animated part and needs some clearance at the temples and nape.
  if(p.hat!=='none'&&p.hat!=='bow'){
    const open=p.hat==='visor'||p.hat==='kerchief'||p.hat==='band'
    b.apply(0,q=>{
      const dx=q.x+.012,a=Math.atan2(q.z,dx),h=q.y-.014*Math.cos(a)
      const snug=smooth(h,.011,.045)*(open?1-smooth(h,.103,.15):1)
      const top=open?1:1-.255*smooth(h,.069,.154)
      const r=Math.hypot(dx/.148,q.z/.137)/top
      if(r>.935){
        const scale=lerp(1,(.935+.062*(1-Math.exp(-14*(r-.935))))/r,snug)
        q.x=-.012+dx*scale
        q.z*=scale
      }
      if(!open&&q.y>.139)q.y=.139+(q.y-.139)*.53
    })
  }
  return {hair:b,tail,pivot}
}

export function facialHair(b:Sculpt,p:Design,front:(z:number,y:number)=>number,surface:(u:number,t:number)=>Vec){
  const {i,hair}=p
  if(p.female||i===3)return
  const pale=mix(hair,ivory,i===5?.42:.103)
  if(i===5||i===7){
    const len=i===5?.043:.014
    b.grid(60,17,(u,t)=>{
      const s=2*u-1,d=Math.abs(s)
      const high=-.096+.049*smooth(d,.13,.55)+.012*d+.047*smooth(d,.81,1)
      const y=lerp(high,-.134+.027*d*d,t)
      const q=surface(.5+.264*s,(y+.135)/.303)
      const w=.0035+len*(.16+.56*Math.sin(Math.PI*t*.88))+.0012*Math.cos(s*34)
      q.x+=w*Math.cos(1.57*s)-.019*t**5
      q.z+=w*Math.sin(1.57*s)
      q.y-=len*t**1.65*(1-.78*d*d)
      return q
    },(u,t)=>mix(hair,pale,.28+.44*t+.19*Math.sin(u*83-1.6*t)))
    for(const s of [-1,1]){
      lock(b,[[.024,.018,.116*s],[.004,-.047,.114*s],[.014,-.084,.089*s],[.024,-.112,.041*s]],.016,hair,1.15)
    }
    b.oval(.033,-.105,0,.057,.032+len*.85,.059,mix(hair,pale,.48),17,10,-.46)
    if(i===5)for(let k=-7;k<=7;k++){
      const z=k/7,x=Math.cos(1.47*z)
      const path:Point[]=[[.097*x,-.094+.04*z*z,.107*z],
        [.112*x,-.117+.043*z*z,.105*z],[.095*x,-.144+.036*z*z,.079*z],
        [.064*x,-.166+.036*z*z,.048*z]]
      lock(b,path,.0148,mix(hair,pale,.62+.259*Math.cos(k*11)),.86,12,false)
    }
  }
  for(const s of [-1,1]){
    const len=i===5?.064:i===9?.061:i===1?.069:.049
    const path:Point[]=[[front(.002,-.053)+.003,-.054,0],[.128,-.053,s*len*.36],[.12,-.061,s*len*.74],
        [.106,-.061-(i===7?.016:.002),s*len]]
    if(i===1)path.push([.103,-.057,s*.078],[.107,-.053,s*.077])
    lock(b,path,i===5?.014:i===1?.008:.009,mix(hair,pale,.25),.94,15,false)
  }
  if(i===1)lock(b,[[.111,-.093,-.012],[.107,-.1,0],[.111,-.093,.012]],.006,hair,.89,9,false)
  if(i===9)for(const s of [-1,1]){
    b.oval(.104,-.112,0,.009,.017,.021,hair,18,12,-.22)
    const path:Point[]=[[.104,-.097,.013*s],[.111,-.11,.009*s],[.104,-.12,.007*s],[.09,-.131,0]]
    lock(b,path,.009,hair,.78,11,false)
  }
}

export function headwear(p:Design){
  const b=new Sculpt(),{hat,shirt,accent,trim}=p
  const band=(y:number,h:number,rd:number,rw:number,c:Paint)=>{
    b.ring([[y-.002,rd-.004,rw-.004,-.01],[y,rd,rw,-.01],[y+h-.002,rd,rw,-.01],[y+h,rd-.004,rw-.004,-.01]],c,40,1,(q,a)=>{q.y+=.014*Math.cos(a)})
  }
  if(hat==='visor'||hat==='cap'||hat==='band'){
    const c=hat==='visor'?trim:shirt
    const size=hat==='band'?.006:0
    if(hat==='cap'){
      b.ring([[.046,.151,.144,-.015],[.128,.144,.139,-.016],[.179,.103,.114,-.021],[.205,.045,.055,-.019],[.208,.001,.001,-.017]],c,32,3)
      b.oval(-.016,.208,0,.014,.006,.014,accent,12,6)
      for(let j=0;j<6;j++){
        const a=TAU*j/6
        b.tube(t=>polar(a,.055+.155*Math.sin(t*1.569),.152*Math.cos(t*1.57),.145*Math.cos(t*1.57),-.014),.0015,shade(c,.66),5,13)
      }
    }
    band(.056,.05+size,.165+size,.151+size,c)
    band(.057,.006,.166+size,.152+size,hat==='visor'?shirt:trim)
    band(.096,.005,.166+size,.152+size,hat==='visor'?accent:p.pants)
    if(hat!=='band'){
      const point=(u:number,t:number)=>{
        const a=(u-.5)*2.65,k=(Math.cos(a*1.16)*.083+.003)*t
        return polar(a,.058+.015*Math.cos(a*2)-k*.137,.155+k,.143+.042*t,-.004)
      }
      b.grid(32,5,point,c)
      b.tube(t=>point(t,1),.0042,hat==='visor'?shirt:accent,7,33)
      b.tube(t=>point(t,.84),.0011,hat==='visor'?0xeac098:trim,5,29)
    }
    b.oval(.16,.095,0,.0036,.013,.013,hat==='visor'?shirt:trim)
    b.tube([[.164,.093,-.012],[.165,.097,0],[.164,.093,.012]],.00155,hat==='visor'?trim:accent,5,8)
  }
  if(hat==='kerchief'||hat==='bow'){
    const c=hat==='bow'?p.pants:accent
    b.tube(t=>v(-.008-.062*Math.abs(Math.sin(t*Math.PI)),.019+.178*Math.sin(t*Math.PI),.15*Math.cos(t*Math.PI)),
      .021,c,10,24,1.27)
    for(const s of [-1,1]){
      b.tube([[-.042,.19,.04],[-.074,.243,.036+s*.047],[-.027,.255,.03+s*.07],[-.042,.19,.04]],.021,c,10,12,.58)
    }
    b.oval(-.042,.208,.039,.025,.02,.025,trim)
    if(hat==='kerchief'){
      band(.057,.061,.16,.152,c)
      band(.062,.006,.161,.153,p.trim)
      band(.105,.003,.161,.153,p.shirt)
      for(let j=0;j<20;j++){
        const a=j*TAU/20,q=polar(a,.088+.014*Math.cos(a),.16,.152,-.01)
        b.oval(q.x,q.y,q.z,.004,.004,.004,p.trim,7,5)
      }
    }
  }
  if(hat==='flat'){
    b.oval(.113,.073,0,.108,.014,.139,p.pants,24,10,-.18)
    b.oval(-.008,.116,0,.19,.092,.166,shirt,34,16,-.18)
    b.oval(-.014,.09,0,.154,.059,.145,shirt,30,11,-.11)
    band(.05,.024,.16,.154,shade(shirt,.64))
    for(const s of [-1,1])b.tube(t=>v(-.008+.159*Math.cos(t*Math.PI),.116+.078*Math.sin(t*Math.PI)-.031*Math.cos(t*Math.PI),s*.09),.0025,shade(shirt,.7),6,20)
  }
  if(hat==='panama'||hat==='sunhat'||hat==='porkpie'){
    const floppy=hat==='sunhat',blue=hat==='porkpie'
    const c=floppy?0xf5bd6d:blue?0x4c2850:0xffdf9c
    const hem=floppy?.251:blue?.171:.207
    const bend=(a:number)=>(floppy?.019:.005)*Math.sin(2*a+.76)+.017*Math.cos(a)
    for(const [k,h] of [[.59,.08],[.84,.045],[.98,.026],[1,.027]]){
      const size=hem*k
      b.tube(t=>polar(t*TAU,h+bend(t*TAU),size,size*.99),.0022,k===1?trim:shade(c,.89),6,42)
    }
    b.grid(52,12,(u,t)=>{
      const a=TAU*u,r=.128+(hem-.128)*(1-t)
      return polar(a,.028+.043*t+.012*Math.sin(t*Math.PI)+bend(a),r,r*.99)
    },(u,t)=>shade(c,.93+.055*Math.sin(t*64)+.034*Math.sin(u*156)))
    b.ring([[.05,.157,.148,-.007],[.111,.16,.151,-.009],[.199,.141,.129,-.012],[.221,.118,.098,-.011],[.227,.001,.001,-.01]],c,35,3,
      (q,a,t)=>{q.y+=bend(a)*.56-.014*smooth(t,.69,.97)*Math.cos(2*a)})
    band(.064,.046,.168,.157,floppy?shirt:blue?accent:trim)
    band(.073,.004,.169,.158,floppy?accent:shirt)
    b.oval(.106,.092,-.114,.012,.013,.009,brass)
    if(blue){
      b.tube([[.107,.087,-.121],[.085,.129,-.14],[.036,.18,-.16],[-.045,.21,-.162]],t=>.022*Math.sin(t*Math.PI)**.62+.0009,trim,10,14,.264,v(0,0,1))
      b.tube([[.106,.084,-.127],[.086,.132,-.148],[.044,.177,-.168],[-.033,.209,-.168]],.0018,accent,5,12)
    }else if(floppy){
      for(let j=0;j<6;j++){
        const a=TAU*j/6
        b.oval(.109+.017*Math.cos(a),.096+.021*Math.sin(a),-.121+.016*Math.cos(a),.013,.018,.012,ivory,11,7,a)
      }
      b.oval(.122,.096,-.13,.013,.013,.014,brass)
    }
  }
  return b
}
