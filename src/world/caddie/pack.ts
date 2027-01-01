import * as T from 'three'
import { smooth, TAU, v, type Paint } from '../geometry.ts'
import { mix, Sculpt, shade, type Vec } from '../golf/sculpt.ts'
import { cream, coffee, flax, white, fibre } from './coat.ts'
import { trunk } from './body.ts'

const leather=0x955134,hide=0xc07841,trim=0x643225,seam=0xf1ba6b,
  brass=0xedac39,light=0xffdb74,ocean=0x056879,deep=0x153b53,jade=0x158682,
  coal=0x192a3c,steel=0xcadddf,coral=0xd94e37
const curve=(x:number,n=.399)=>Math.sign(x)*Math.abs(x)**n

function rounded(b:Sculpt,x:number,y:number,z:number,w:number,h:number,d:number,c:Paint,power=.355){
  b.grid(28,12,(u,t)=>{
    const a=TAU*u,g=(t-.5)*Math.PI
    return v(x+w*curve(Math.cos(a),power)*curve(Math.cos(g),power),y+h*curve(Math.sin(g),power),
      z+d*curve(Math.sin(a),power)*curve(Math.cos(g),power))
  },(_,t,p)=>shade(c,.84+.152*smooth(t,.032,.87)+.04*fibre(p)),true)
}
const eyelet=(b:Sculpt,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  b.tube(t=>v(x+w*curve(Math.sin(t*TAU)),y+h*curve(Math.cos(t*TAU)),z),d,
    (_,t)=>mix(brass,light,.59+.38*Math.cos(TAU*t)),7,24)
}
function stitch(b:Sculpt,from:Vec,to:Vec,count:number,s:number){
  for(let i=0;i<count;i++){
    const pt=(t:number)=>from.clone().lerp(to,(i+.62*t)/count)
    b.tube(t=>pt(t).add(v(0,0,s*.00083*Math.sin(t*Math.PI))),.00124,seam,4,3)
  }
}
function sunburst(b:Sculpt,x:number,y:number,z:number){
  b.oval(x,y,z,.017,.017,.0026,light,12,6)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    b.tube(t=>v(x+(.022+.013*t)*Math.cos(a),y+(.022+.013*t)*Math.sin(a),z),.002,light,5,3)
  }
}
export function collar(material:T.Material){
  const b=new Sculpt()
  // Braided canvas with piped leather edges.
  b.ring([[-.036,.123,.102],[-.031,.127,.106],[.029,.122,.103],[.033,.118,.098]],
    (u,t)=>mix(ocean,jade,.42+.14*Math.sin(u*178)+.052*Math.cos(t*19)),32,3)
  for(const s of [-1,1]){
    b.tube(t=>v(.124*Math.cos(TAU*t),s*.028,.105*Math.sin(TAU*t)),.0056,trim,6,36,1,v(0,1,0))
    eyelet(b,.027,0,s*.106,.024,.024,.005)
    b.oval(-.008,0,s*.109,.007,.007,.0038,light)
    b.oval(-.038,0,s*.103,.006,.006,.0037,brass)
  }
  b.tube(t=>v(.138+.023*Math.cos(TAU*t),.013*Math.sin(TAU*t),0),.005,brass,8,21,1,v(0,0,1))
  const chime=new Sculpt()
  chime.tube(t=>v(.015*Math.sin(TAU*t),-.011+.019*Math.cos(TAU*t),0),.0044,brass,8,18,1,v(0,0,1))
  chime.ring([[-.109,.054,.054],[-.102,.058,.058],[-.094,.056,.056],[-.087,.049,.049],
    [-.067,.041,.041],[-.036,.035,.035],[-.027,.023,.023],[-.021,.009,.009]],
    (u,t)=>mix(0xa85a20,light,.49+.22*Math.cos(u*TAU*2)+.18*Math.cos(5*TAU*t)),28,2)
  for(const [y,r] of [[-.101,.056],[-.084,.049],[-.043,.036]]){
    chime.tube(t=>v(r*Math.sin(t*TAU),y,r*Math.cos(t*TAU)),.0035,brass,7,24,1,v(0,1,0))
  }
  chime.oval(0,-.106,0,.053,.004,.051,0x552f25)
  const clapper=new Sculpt()
  clapper.tube([[0,0,0],[0,-.071,0]],.004,trim)
  clapper.oval(0,-.076,0,.016,.018,.016,0x7d4827)
  const band=b.mesh(material),bell=chime.mesh(material),tongue=clapper.mesh(material)
  tongue.position.y=-.042
  bell.add(tongue)
  band.name='Brisa · Halsband'
  bell.name='Brisa · Messingglocke'
  return {band,bell,tongue}
}

function pad(b:Sculpt){
  const blanket=(x:number,a:number,d:number)=>{
    const f=trunk.at(x),k=a*2.091
    return v(x,f.x+Math.cos(k)*(f.d+d),Math.sin(k)*(f.r+d))
  }
  b.grid(27,37,(u,t)=>blanket(.159-.504*u,2*t-1,.014),
    (u,t)=>mix(0x086975,jade,.39+.153*Math.cos(TAU*u*10)+.12*Math.sin(TAU*23*t)))
  for(const s of [-1,1]){
    const x=s>0?.159:-.345
    b.tube(t=>blanket(x,t*2-1,.014),.0081,cream,6,38,1,v(1,0,0))
    b.tube(t=>blanket(.159-.504*t,s,.014),.0064,flax,6,19)
    b.tube(t=>blanket(x-s*.02,t*2-1,.015),.0041,coral,6,38,1,v(1,0,0))
    const girth=s>0?.095:-.241
    b.grid(32,3,(u,t)=>blanket(girth+.031*(t-.5),(u-.5)*TAU/2.091,.02),hide,true)
  }
  // Padded breast strap from each pannier to the front of the chest.
  for(const s of [-1,1]){
    const belt=[[.088,.619,.193*s],[.218,.578,.178*s],[.318,.554,.165*s],
      [.396,.533,.111*s],[.424,.519,0]] as [number,number,number][]
    b.tube(belt,.019,leather,9,24,.413,v(0,0,s))
    b.tube(belt.map(([x,y,z])=>[x+.002,y+.011,z+.007*s]),.0028,seam,5,20)
    eyelet(b,.288,.562,s*.183,.025,.02,.0042)
  }
}

function pockets(b:Sculpt,s:number){
  const z=(n:number)=>s*n
  rounded(b,-.069,.546,z(.235),.182,.135,.068,deep)
  rounded(b,-.069,.55,z(.246),.177,.128,.064,jade)
  rounded(b,-.071,.617,z(.252),.183,.071,.071,leather,.372)
  rounded(b,-.071,.618,z(.255),.179,.063,.071,hide,.376)
  b.tube([[-.246,.578,z(.298)],[-.204,.557,z(.324)],[-.074,.551,z(.325)],
    [.059,.557,z(.324)],[.104,.581,z(.298)]],.0042,trim,7,25)
  for(const y of [.449,.479])b.tube([[-.234,y,z(.285)],[-.176,y,z(.309)],
    [.04,y,z(.309)],[.089,y,z(.285)]],.0032,cream,6,18)
  for(let i=0;i<7;i++){
    const x=i*.037-.184
    b.tube(t=>v(x+.014*Math.sin(TAU*t),.464+.009*Math.cos(TAU*t),z(.309)),.00288,
      i%2?light:0x9be2ca,4,8)
  }
  stitch(b,v(-.212,.571,z(.324)),v(.075,.571,z(.324)),21,s)
  for(const x of [-.171,.036]){
    rounded(b,x,.577,z(.325),.018,.076,.008,trim)
    eyelet(b,x,.547,z(.338),.021,.018,.0048)
    b.tube([[x,.565,z(.341)],[x,.542,z(.344)]],.0025,brass)
    b.oval(x,.617,z(.333),.0058,.0058,.0038,light)
    b.oval(x,.517,z(.334),.0054,.0054,.0031,brass)
  }
  b.oval(-.069,.611,z(.327),.043,.043,.005,deep,22,10)
  sunburst(b,-.069,.611,z(.332))
  // Rolled cotton towel.
  b.tube([[-.228,.684,z(.234)],[-.083,.69,z(.234)],[.075,.684,z(.234)]],
    .04,(u,t)=>Math.abs(t-.5)>.369&&Math.abs(t-.5)<.44?coral:mix(cream,flax,.31+.06*Math.cos(31*TAU*u)),18,20)
  for(const x of [-.196,.048]){
    b.tube(t=>v(x,.687+.041*Math.cos(t*TAU),z(.234+.041*Math.sin(t*TAU))),.009,leather,6,17,.59,v(1,0,0))
  }
  for(const x of [-.228,.075]){
    b.oval(x,.684,z(.234),.008,.04,.04,flax)
    b.tube(t=>v(x+.008*Math.sign(x),.684+.038*t*Math.cos(TAU*2.8*t),z(.234+.038*t*Math.sin(TAU*2.8*t))),
      .0034,white,6,40)
  }
}
function quiver(b:Sculpt){
  const before=b.count
  b.ring([[0,.067,.081],[.008,.09,.11],[.098,.097,.117],[.21,.102,.127],
    [.24,.103,.129],[.246,.092,.121],[.219,.088,.119]],
    (u,t)=>t>.862?coffee:Math.cos(u*TAU*8)>.87?deep:mix(ocean,jade,.24+.37*t),42,3)
  for(const [y,r,d,c] of [[.055,.102,.121,leather],[.086,.103,.123,hide],
    [.204,.111,.134,hide],[.239,.109,.137,trim]]){
    b.tube(t=>v(r*Math.cos(TAU*t),y,d*Math.sin(TAU*t)),.012,c,7,32,.63,v(0,1,0))
  }
  b.oval(0,.224,0,.098,.008,.128,deep,24,7)
  const q=new T.Quaternion().setFromAxisAngle(v(0,0,1),.681)
  b.apply(before,p=>p.applyQuaternion(q).add(v(-.109,.674,0)))
}

// The longer woods are protected by knitted covers. Each iron has a
// separate hosel, inset cavity, scored striking face and satin shaft.
function stick(i:number){
  const b=new Sculpt()
  const height=[.347,.302,.23,.297,.205][i]
  const end=v(0,height,0)
  b.ring([[-.055,.007,.007],[.011,.008,.008],[height-.055,.007,.007],
    [height-.035,.011,.011],[height,.012,.012]],
    u=>mix(0x567486,steel,.47+.41*Math.cos(TAU*u*2)),11,2)
  b.ring([[height-.051,.011,.011],[height-.045,.011,.011]],coral,11,1)
  if(i<2){
    b.ring([[height-.112,.021,.022],[height-.062,.026,.027],[height-.037,.04,.036,-.006],
      [height,.067,.049,-.026],[height+.044,.064,.043,-.021],
      [height+.058,.045,.029,-.017],[height+.063,.005,.006,-.012]],(u,t)=>{
        const stripe=t>.121&&t<.177||t>.212&&t<.279||t>.34&&t<.43
        return shade(stripe?cream:i?ocean:coral,.942+.057*Math.cos(u*TAU*28))
      },28,4)
    for(const s of [-1,1]){
      const mid=end.clone().add(v(-.024,.01,.048*s))
      b.tube(t=>mid.clone().add(v(.016*Math.cos(TAU*t),.013*Math.sin(TAU*t),0)),.0033,cream,6,17)
    }
    b.oval(-.015,height+.067,0,.021,.019,.02,cream)
  }else{
    const n=b.count
    rounded(b,-.038,height,0,.063,.029,i===4?.029:.014,steel,.479)
    rounded(b,-.044,height,.011,.042,.017,.007,coal)
    for(let k=0;k<4;k++){
      const y=height-.012+.008*k
      b.tube([[-.082,y,-.014],[-.009,y,-.014]],.00117,0x597584,4,3)
    }
    b.oval(-.041,height,.017,.011,.01,.002,brass,9,5)
    b.apply(n,p=>p.sub(end).applyAxisAngle(v(0,0,1),i===4?0:-.32).add(end))
  }
  return b
}
export function equipment(actor:T.Material){
  const base=new Sculpt(),pack=new Sculpt()
  pad(base)
  for(const s of [-1,1])pockets(pack,s)
  quiver(pack)
  const blanket=base.mesh(actor)
  const bags=pack.mesh(actor)
  bags.name='Brisa · Satteltaschen'
  const clubs=[0,1,2,3,4].map(i=>{
    const mesh=stick(i).mesh(actor)
    mesh.position.set([-.266,-.222,-.301,-.282,-.214][i],
      [.838,.862,.811,.812,.864][i],[-.084,.022,-.005,.074,-.021][i])
    mesh.name='Brisa · '+['Driver','Holz','Eisen','Wedge','Putter'][i]
    bags.add(mesh)
    return mesh
  })
  return {blanket,bags,clubs}
}
