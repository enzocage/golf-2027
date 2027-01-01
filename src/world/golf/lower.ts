import { TAU, lerp, smooth, v } from '../geometry.ts'
import { ankle, hem, hip, hipSpacing, kneeAt, thigh } from './anatomy.ts'
import type { Design } from './design.ts'
import { mix, polar, profile, Sculpt, shade } from './sculpt.ts'

const cream=0xfff9e9,brass=0xd79c43,sole=0x304351
const worn=(a:number,y:number)=>.944+.035*Math.cos(8*a+5*y)+.034*Math.cos(11*a-3*y)
const bell=(n:number)=>Math.exp(-n*n)

function skirt(p:Design,b:Sculpt){
  const high=p.leg+.094,low=p.leg-(p.cut==='wrap'?.247:p.i===8?.293:.275)
  const {pants,accent,trim}=p
  const pleats=p.cut==='pleats',n=p.i===0?22:14
  const flare=p.i===6?.045:p.i===8?.086:.072
  const f=profile([[low,.148+flare*.628,p.hip+flare+.018,-.003],
    [p.leg-.034,.143,p.hip+.031,-.01],[p.leg+.038,.125,p.hip+.013,-.012],
    [high,p.waist*.813+.015,p.waist+.027,-.008]])
  const at=(a:number,t:number,d=0)=>{
    const y=lerp(low,high,t)
    const {d:depth,r,x}=f(y)
    const k=1-smooth(t,.23,.859)
    const fold=pleats?.011*(Math.sin(n*a)+.41*Math.sin(n*a*2)):.004*Math.sin(10*a)
    const edge=k*(.005*Math.sin((p.i===8?4:7)*a)+.004*Math.sin(a*2.7))
    return polar(a,y+edge,depth+fold*k+d,r+fold*k+d,x)
  }
  b.weight(q=>{
    const free=1-smooth(q.y,p.leg-.157,p.leg+.029)
    const lead=smooth(q.z,-.12,.12)
    return [hip,thigh(1),free*.668*lead,thigh(-1),free*.668*(1-lead),hem,.332*free]
  })
  b.grid(pleats?n*6:72,19,(u,t)=>at(u*TAU,t),(u,t)=>{
    const k=pleats?.11*(1-Math.cos(u*TAU*n)):0
    return shade(pants,1-k*(1-smooth(t,.29,.855))-.133*smooth(t,.87,1))
  },true)
  b.grid(pleats?n*6:72,2,(u,t)=>at(u*TAU,t*.031,-t*.023),shade(pants,.523),true)
  for(const [a,d,c] of [[.031,.017,p.i===0?p.shirt:trim],[.065,.01,accent]] as const){
    b.grid(pleats?n*6:72,2,(u,t)=>at(u*TAU,a+d*t,.0013),c,true)
  }
  if(!pleats){
    const wrap=(u:number,t:number)=>{
      const a=lerp(-1.32,.447+.89*t,u)
      return at(a,lerp(.028+.088*u,.976,t),.006)
    }
    b.grid(38,13,wrap,(u,t)=>shade(pants,.913+.11*u+.064*t))
    b.tube(t=>wrap(1,t),.0061,trim,8,19)
    b.tube(t=>wrap(.97,t),.0032,accent,7,19)
    for(let i=0;i<3;i++){
      const q=wrap(.899,.887-.104*i)
      b.oval(q.x,q.y,q.z,.009,.009,.009,i?cream:brass,9,7)
    }
  }
}

export function waistband(p:Design,b:Sculpt){
  const {leg,waist,hip:seat,pants,trim}=p
  const belt=leg+.1
  const skirted=p.cut==='pleats'||p.cut==='wrap'
  const d=waist*(p.female?.79:.774)+.018,w=waist+.029
  b.weight(hip)
  b.ring([[leg-.091,.044,.058,.013],[leg-.079,.094,seat*.802,-.001],
    [leg-.051,.122,seat*.98,-.015],[leg-.019,.134,seat*1.058,-.017],
    [leg+.024,.115,seat*1.039,-.013],[belt-.029,d,w,-.008],[belt+.011,d*.992,w*.988,-.009]],
    (u,t)=>shade(pants,worn(u*TAU,t)),32,3)
  if(skirted)skirt(p,b)
  b.weight(hip)
  const beltColor=p.pattern==='grove'?0x754028:p.pattern==='tile'?p.accent:p.i===2?0x008075:p.i===8?p.shirt:p.accent
  b.ring([[belt-.036,d+.004,w+.003,-.008],[belt-.031,d+.006,w+.005,-.008],
    [belt-.004,d+.006,w+.006,-.008],[belt,d+.002,w+.002,-.008]],beltColor,38,2)
  b.ring([[belt-.009,d+.0069,w+.007,-.008],[belt-.005,d+.0069,w+.007,-.008]],mix(trim,beltColor,.32),38,1)
  for(const a of [-2.84,-1.768,-.566,.566,1.768,2.84]){
    if(!skirted)b.grid(4,4,(u,t)=>polar(a+(u-.5)*.11,belt-.042+.044*t,d+.009,w+.009,-.008),pants)
  }
  const buckle=(u:number,t:number)=>v(d+.001+u*.002,belt-.019+.016*Math.sin(t*TAU),.027*Math.cos(t*TAU))
  b.tube(t=>buckle(0,t),.0042,brass,8,24,.82)
  b.tube([buckle(0,0).toArray(),buckle(1,.5).toArray()],.0029,brass,6,6)
  if(!skirted)for(const s of [-1,1]){
    b.tube([[-.109,leg+.03,s*.06],[-.126,leg+.019,s*.105],[-.093,leg+.018,s*.151]],.0024,shade(pants,.71),6,9)
    b.oval(-.116,leg+.009,s*.093,.005,.006,.006,brass,8,6)
  }
}

export function leg(p:Design,b:Sculpt,s:number){
  const z=hipSpacing(p)*s,k=kneeAt(p),m=thigh(s)
  const {pants,cut,leg:h,skin,female,accent}=p
  const r=(female?.058:.062)*(p.mature?1.078:p.pattern==='breeze'?1.045:1)
  const short=cut==='shorts',culottes=cut==='culottes',skirted=cut==='pleats'||cut==='wrap'
  const trousers=!(short||skirted||culottes)
  const end=trousers?ankle+.048:culottes?k-.135:short?h-(female?.237:.325):h-.16
  const width=culottes?.105:short?r*1.409:skirted?r*1.254:(cut==='taper'?.054:.061)
  const top=p.hip*.515
  b.weight(q=>[m,m+1,1-smooth(q.y,k-.067,k+.073)])
  if(!trousers){
    const from=b.count
    const a=ankle
    const blend=mix(skin,0xca4723,.125)
    b.ring([
      [a-.023,.034,.034,0,z],[a+.006,.036,.034,.003,z],
      [a+.069,.033,.031,.004,z],[k-.204,r*.875,r*.774,-.002,z],
      [k-.136,r*1.024,r*.888,-.009,z-s*.003],[k-.095,r*1.035,r*.916,-.008,z-s*.003],
      [k-.044,r*.955,r*.853,.001,z],[k-.008,r*.921,r*.893,.01,z],
      [k+.019,r*.961,r*.96,.011,z],[k+.069,r*1.083,r*1.005,.004,z],
      [k+.171,r*1.262,r*1.11,.006,z],[h-.136,top*1.012,top*.881,0,z],[h-.072,top,top*.906,0,z]
    ],(_,__,q)=>mix(skin,blend,.9*bell((q.y-k)/.061)+.84*smooth(q.y,end-.039,end)),24,2)
    if(skirted)b.apply(from,q=>{
      const scale=1-.46*smooth(q.y,h-.233,h-.104)
      q.x*=scale;q.z=z+(q.z-z)*scale
    })
    const sock=ankle+(female?.081:p.i===3?.135:.073)
    b.weight(m+1)
    b.ring([[a-.029,.04,.038,.002,z],[a+.015,.039,.037,.005,z],[sock-.017,.038,.036,.003,z],
      [sock,.041,.039,.002,z],[sock+.012,.039,.038,0,z]],cream,20,2)
    for(let l=0;l<2;l++)b.ring([[sock-.012*l,.0413,.0391,.002,z],[sock+.006-.012*l,.0417,.0394,.002,z]],l?p.shirt:accent,20,1)
  }
  b.weight(q=>{
    if(q.y>h-.107)return [m,hip,smooth(q.y,h-.107,h+.037)]
    return [m,m+1,1-smooth(q.y,k-.092,k+.096)]
  })
  const bottom:[number,number,number,number,number][]=[]
  if(trousers)bottom.push([end+.04,width*1.057,width*.962,-.001,z],[k-.149,r*1.185,r*1.013,-.009,z],
    [k-.045,r*1.132,r*1.013,.003,z],[k+.013,r*1.147,r*1.03,.007,z],[k+.093,r*1.248,r*1.108,.008,z])
  else if(culottes)bottom.push([k+.015,width*.939,width*.901,0,z],[k+.164,width*.938,width*.821,0,z])
  const cloth=profile([[end,width,width*.939,.002,z],...bottom,
    [h-.139,top*(skirted?.867:1.074),top*(skirted?.914:.973),.004,z],[h-.052,top*(skirted?1.12:1.287),top*(skirted?.946:1.091),-.008,z-s*.006],
    [h-.016,top*1.324,top*1.073,-.018,z-s*.003],[h+.032,top*1.062,top*.88,-.012,z-s*.009],
    [h+.076,top*.731,top*.711,-.014,z-s*.017]])
  const surface=(a:number,t:number,offset=0)=>{
    const y=lerp(end,h+.076,t)
    const row=cloth(y)
    const fold=.0022*Math.sin(8*a+3*y)+.0023*Math.sin(17*a+89*y)*bell((y-k)/.073)
    return polar(a,y,row.d+fold+offset,row.r+fold+offset,row.x,row.z)
  }
  b.grid(30,trousers?32:17,(u,t)=>surface(u*TAU,t),(u,t,q)=>{
    const ao=1-.18*bell(q.z/.049)*smooth(q.y,k,h-.05)
    return shade(pants,worn(TAU*u,t)*ao)
  },true)
  const edge=(u:number,t:number)=>surface(u*TAU,t*(trousers?.029:.073),.003)
  b.grid(32,3,edge,shade(pants,.856),true)
  b.grid(32,2,(u,t)=>{const a=TAU*u;return polar(a,end+.018*t,width*(1-.63*t),width*.936*(1-.63*t),.002,z)},
    shade(pants,.497),true)
  b.tube(t=>surface(s*1.572,t*.77,.0024),.00187,shade(pants,.679),5,21)
  if(short||culottes){
    b.tube(t=>edge(t,.82),.0029,short?p.shirt:p.trim,6,37)
    b.tube(t=>surface(s*(1.365+.191*t),t*.69,.004),.0039,culottes?p.trim:p.accent,7,17)
  }
}
/** Smooth leather uppers, a shaped toe box, stitched saddle and laces.
 * Origin is the ankle pivot, with the ground at -ankle. */
export function shoe(p:Design,s:number){
  const b=new Sculpt()
  const {accent,shirt,trim}=p
  const vintage=p.pattern==='grove',sport=p.pattern==='breeze',evening=p.pattern==='dusk'
  const color=vintage?0x84522f:p.i===9?0x442445:cream
  const saddle=vintage?0xf9dfaa:sport?accent:evening?p.pants:shirt
  const toe=vintage?0x814324:sport?trim:cream
  const profileShoe=profile([
    [0,.121,.046,.054],[.006,.137,.057,.055],[.023,.139,.058,.056],
    [.031,.136,.057,.056],[.058,.132,.055,.053],[.073,.121,.054,.043],
    [.085,.1,.049,.025],[.094,.088,.048,.013],[.111,.074,.042,.003],
    [.124,.057,.037,.005],[.128,.03,.021,.005],
  ])
  const surface=(a:number,y:number,d=0)=>{
    const row=profileShoe(y)
    const toe=.081*smooth(Math.cos(a),.28,1)
    const q=polar(a,y,row.d+d,row.r+d,row.x)
    q.z*=.951+.129*Math.cos(a)-.043*s*Math.sin(2*a)
    q.y+=toe*toe*1.418-.01*smooth(y,.063,.112)*Math.cos(2.4*a)
    return q
  }
  for(const [a,d,c] of [[0,.011,sole],[.011,.023,cream],[.023,.027,saddle],[.027,.034,cream]] as const){
    b.grid(32,3,(u,t)=>surface(u*TAU,lerp(a,d,t),.002),c,true)
  }
  b.grid(26,3,(u,t)=>polar(u*TAU,0,.129*t,.046*t,.054),sole,true,true)
  b.grid(36,14,(u,t)=>surface(u*TAU,.034+t*.094),(u,_,q)=>{
    if(q.x>.131)return toe
    if(q.x<-.028)return saddle
    if(q.x<.065+.022*Math.sin(u*TAU)&&q.x>-.001)return saddle
    return color
  },true)
  b.tube(t=>surface(t*TAU,.102,.0001),.0053,color,7,32)
  for(const sign of [-1,1]){
    b.tube(t=>surface(sign*lerp(2.13,1.485,t),.032+.06*t,.0017),.0027,trim,6,12)
    b.tube(t=>surface(sign*(1.504+.122*t),.032+.068*t,.0018),.0028,accent,6,12)
    for(let i=0;i<4;i++){
      const x=.045+.019*i
      const y=.113-.0085*i
      b.oval(x,y,sign*.028,.0056,.004,.0045,vintage?brass:saddle,8,5)
      b.tube([[x,y,sign*.028],[x+.009,y+.009,0],[x+.018,y-.007,-sign*.028]],.0033,color,6,9)
    }
    b.tube([[.05,.118,0],[.039,.13,sign*.031],[.053,.12,sign*.043],[.054,.116,0]],.0032,color,6,12)
  }
  const scale=p.female?.95:1.027
  b.apply(0,q=>{q.x*=scale;q.z*=scale;q.y-=ankle})
  return b
}
