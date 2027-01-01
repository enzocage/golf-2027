import { v, smooth, random, type Paint } from '../../world/geometry.ts'
import { mix, shade, type Vec } from '../../world/golf/sculpt.ts'
import { fibre, lock, surface } from '../../world/caddie/coat.ts'
import { Anatomy, axisZ, interval, sides } from './rig.ts'
import { pearl } from './expression.ts'

export const winged=['hen','chick','mallard','duckling','flamingo','egret','hoopoe','kingfisher','peafowl']
export const sable=0x202036,cream=0xffeed4,snow=0xf9faff,ochre=0xffb836,umber=0x703529
const jade=0x008d7a,sea=0x006eaa,carrot=0xfe7111,light=0xffd055,coral=0xff6470

// Half-length, depth, width and chest height in local units, followed by
// crown, mantle, breast, coverts, flight feathers, rump, bill and feet.
type Species=[number,number,number,number,number,number,number,number,number,number,number,number]
const plumage:Record<string,Species>={
  hen:         [.363,.281,.223,.412,0xe68c32,0xc16429,0xf3a34d,0xaf4420,0x542a29,0x266052,ochre,0xe69d39],
  chick:       [.244,.211,.183,.291,0xffdb55,0xf5b737,0xffef92,0xffcf46,0xffe677,light,carrot,carrot],
  mallard:     [.434,.212,.211,.341,0x087657,0x747673,0x99492e,0xb5b0a7,0x424045,0x173135,0xfbc934,carrot],
  duckling:    [.279,.203,.182,.284,0xffda73,0x89553a,0xffea95,0xb46a3e,0x7d4838,umber,0xf79639,carrot],
  flamingo:    [.387,.189,.169,.993,0xffc4c6,0xffb4bd,0xffd1c7,0xff918f,0x413442,coral,0xffb4a1,0xf75c65],
  egret:       [.379,.194,.168,.897,snow,0xe5eff8,pearl,snow,0xc7d7e9,snow,0x473b3f,0x424337],
  hoopoe:      [.337,.189,.158,.318,0xfa9651,0xd3653d,0xffb780,0xeb965c,sable,sable,0x473338,0x886354],
  kingfisher:  [.309,.203,.163,.318,0x087db2,0x20bbc8,0xff9634,0x0377ae,0x06518d,sea,0x352336,coral],
  peafowl:     [.363,.231,.186,.461,0x0060bf,0x127c74,0x0067a7,0x199c88,0x8c4e27,jade,0x958779,0x907263]
}
export function species(key:string){
  const [l,h,w,y,crown,back,breast,cover,primary,tail,bill,feet]=plumage[key]
  const hen=key==='hen',chick=key==='chick',mallard=key==='mallard',duckling=key==='duckling',
    flamingo=key==='flamingo',egret=key==='egret',hoopoe=key==='hoopoe',fisher=key==='kingfisher',royal=key==='peafowl'
  const young=chick||duckling,duck=mallard||duckling,wader=flamingo||egret,perch=hoopoe||fisher
  return {l,h,w,y,crown,back,breast,cover,primary,tail,bill,feet,hen,chick,mallard,duckling,
    flamingo,egret,hoopoe,fisher,royal,young,duck,wader,perch}
}
export type Bird=ReturnType<typeof species>
type Vane={
  start:Vec,end:Vec,bow:Vec,width:number,color:Paint,tip?:Paint,rachis?:Paint,across:Vec,
  stripe?:boolean,round?:number,detail?:boolean,notch?:number
}

/** A curved vane with an asymmetric trailing edge, split barbs, a raised
 * rachis and a soft tip. Works for a folded wing as well as a flight feather. */
export function feather(b:Anatomy,q:Vane){
  const {start,end,bow,width,color,tip,rachis,across,round=.534,notch=.074}=q
  const side=across.clone().normalize(),normal=end.clone().sub(start).cross(side).normalize()
  const path=(t:number)=>start.clone().lerp(end,t).addScaledVector(bow,4*t*(1-t))
  const detailed=b.fine&&q.detail
  const shape=(u:number,t:number)=>{
    const x=2*u-1
    const radius=width*(.013+Math.max(0,Math.sin(Math.PI*(.081+.919*t)**1.27))**round)
    const cut=1-notch*Math.sin(29*t+.999*x)**12*smooth(Math.abs(x),.72,1)
    return path(t).addScaledVector(side,x*radius*(1+x*.084)*cut)
      .addScaledVector(normal,radius*(.227-.222*Math.abs(x)+.024*Math.sin(47*t-8*Math.abs(x))))
  }
  b.grid(detailed?9:5,detailed?24:11,shape,(u,t,p)=>{
    const x=Math.abs(2*u-1)
    const edge=tip?smooth(t,.672,.94):0
    const dye=q.stripe?mix(color,cream,smooth(Math.sin(16.7*t+.69*x),.13,.37)):mix(color,tip??color,edge)
    return shade(dye,1.05-.168*x+.047*Math.sin(45*t-x*8)+.04*fibre(p))
  })
  if(rachis&&b.near)b.tube(t=>shape(.5,t*.963),t=>width*(.045-.036*t),rachis,5,detailed?17:8)
}
export function torso(b:Anatomy,a:Bird){
  const {l,h,w,y,back,breast,young,mallard,royal,fisher,egret}=a
  const body=surface([
    [-1,.026,.069,.242],[-.839,.387,.479,.173],[-.597,.764,.811,.046],
    [-.297,.984,.991,-.009],[.025,1.04,1,-.027],[.407,.921,.919,.017],
    [.704,.732,.749,.062],[.918,.472,.49,.032],[1,.071,.097,.083]
  ].map(([x,p,q,k])=>[x*l,p*h,q*w,y+k*h]))
  const dye=(p:Vec,z:number)=>{
    const x=p.x/l,d=Math.cos(z)
    const bib=smooth(x,-.176,.763)
    const line=d-.23*Math.sin(p.x*7.39)
    let berry=mix(back,breast,smooth(.39*line*-1+1.178*x,-.23,.636))
    if(mallard||a.duckling)berry=mix(mallard?0xc6beb1:0xffe786,berry,smooth(.41*line+1.2*x,.051,.618))
    if(fisher)berry=mix(breast,back,smooth(d+.2*Math.sin(10*p.x),.021,.17))
    if(royal)berry=mix(0x10385d,berry,smooth(x+.248*d,-.641,.597))
    const color=mix(berry,young?cream:pearl,(royal?.052:.264)*(1-smooth(d,-.797,-.044))*bib)
    return shade(color,.967+.049*fibre(p)+.047*Math.sin(37*z+8*x))
  }
  b.part('body')
  body.dress(b,(p,_t,z)=>dye(p,z),51,6)
  const rng=random(797)
  const count=b.fine?(young?564:egret?257:235):b.near?70:18
  for(let i=0;i<count;i++){
    const x=rng(-.886,.906)*l,q=body.at(x),t=2.399963*i
    const n=v(x/l*.487,Math.cos(t),Math.sin(t)).normalize()
    const p=v(x,q.x+q.d*Math.cos(t),q.r*Math.sin(t))
    const weight=rng(.7,1.31)
    const len=h*weight*(young?.122:egret?.187:.136)
    const delta=n.clone().multiplyScalar(len*.367).add(v(-len*.913,-len*.396,0))
    const root=p.clone().addScaledVector(n,-.018)
    const c=dye(p,t)
    if(young)lock(b,root,p.clone().addScaledVector(n,.012),p.clone().add(delta),
      len*.368,shade(c,.864),mix(c,cream,.28),axisZ,.84,5)
    else if(Math.abs(Math.cos(t))>.57||Math.abs(x)>.627*l){
      const cross=v(-.057,-Math.sin(t),Math.cos(t))
      feather(b,{start:root,end:p.clone().add(delta),bow:n.multiplyScalar(.009),
        width:len*.714,color:shade(c,.884),tip:mix(c,cream,egret?.236:.097),across:cross})
    }
  }
}

export function foldedWing(b:Anatomy,a:Bird,s:number) {
  const {h,w,l,y,young,mallard,cover,primary,fisher,flamingo,royal}=a
  const name='wing'+s
  const q=v(l*.341,y+.347*h,s*w*.627)
  b.joint(name,'body',q)
  b.joint(name+'Tip',name,v(-l*.39,y+.091*h,s*w*.922))
  b.part(name)
  b.oval(-.157*l,y+.143*h,s*w*.82,.769*l,h*.57,w*.302,
    (_u,t)=>mix(primary,cover,smooth(t,.077,.622)),27,21,young?.359:.229,s*.407,0)
  const n=young?7:11
  for(let i=0;i<n;i++){
    const t=i/(n-1),k=1-t
    const x=-l*(young?.894:1.415)
    const start=v(l*(.126-.331*t),y+h*(.218-.194*t),s*w*(.894+.119*t))
    const end=v(x+l*.395*t**2,y+h*(.411-.671*t),s*w*(.154+.449*t))
    const bow=v(-.082*l,-.196*h,s*w*.375)
    const c=mallard?mix(0x2a2a3d,0xc0bcb2,t):flamingo?mix(0x1e1b32,0xd6465d,t**3):mix(primary,cover,.341*t)
    b.blend(name,name+'Tip',p=>smooth(-p.x/l,.249,.894))
    feather(b,{start,end,bow,across:v(0,1,-.311*s),width:.214*h,color:c,
      tip:fisher?0x0fabc3:young?a.tail:shade(c,.761),rachis:shade(c,1.29),stripe:a.hoopoe,
      round:.632,detail:true,notch:.119*k})
  }
  // Speculum: cobalt secondaries bracketed by cream stripes on the drake.
  if(mallard)for(let i=0;i<9;i++){
    const t=i/8
    const start=v(-.149*l,y+(.38-.46*t)*h,s*w*.998)
    const end=v((-1.047+.079*t)*l,y+(.321-.578*t)*h,s*w*(.834+.116*t))
    const color=i===0||i===8?pearl:i===1||i===7?sable:mix(0x1f277d,0x535ada,1-t)
    feather(b,{start,end,color,width:h*.11,tip:pearl,across:v(.1,.94,-s*.31),
      bow:v(0,-.009,s*.081),detail:true})
  }
  b.part(name)
  for(let r=0;r<4;r++){
    const row=r/3,n=young?7:12
    for(let i=0;i<n;i++){
      const u=i/(n-1)
      const t=.97*u+.049*row
      const x=l*(.523-.161*row-(mallard?.695:.988)*t)
      const z=w*(1.012-.711*(u-.49)**2-.091*row**2)
      const start=v(x,y+h*(.701-.236*r),s*z)
      const end=v(x-l*(mallard?.213:.411-.144*row),y+h*(.234-.243*r+.164*u),s*(z+.059*w))
      const c=flamingo?mix(0xffc7ba,0xe6425a,.659*t+.301*row):
        fisher?mix(0x025491,0x20c4d2,r%2?.964:.428):royal?mix(0x096160,0x5ba464,row):cover
      const color=shade(c,.87+.207*Math.sin(i*9.7112))
      const tip=a.hoopoe?(r%2?sable:cream):mix(color,cream,royal?.159:young?.307:.143)
      feather(b,{start,end,bow:v(0,.026*h,s*w*(.23-.09*row)),width:h*(young?.164:.153),color,
        tip,across:v(-.8,.534,-s*.276),round:.434,detail:r===1,notch:.079})
    }
  }
  b.actions.push((j,m)=>{
    const lift=interval(m.t,15.2,s===1?6.59:7.13,s===1?9.02:8.858,.513)
    const flick=Math.sin(9.56*m.t-s*.734)
    const flutter=interval(m.t,17.886,11.31,13.43,.501)*(.5+.5*flick)
    const wing=j.get(name)!,tip=j.get(name+'Tip')!
    wing.rotation.y=s*(.267*lift+.087*flutter+.173*m.jump+.023*m.breath)
    wing.rotation.x=s*(.143*lift+.107*flutter+.14*m.jump)
    wing.rotation.z=-.064*lift-.13*flutter-.067*m.jump-.021*m.breath
    tip.rotation.y=s*(.132*lift+.186*flutter+.07*m.jump)
    tip.rotation.z=.082*lift*flick+.036*m.breath+.048*m.wind*Math.sin(7.43*m.t)
  })
}

export function train(b:Anatomy,a:Bird) {
  const {l,h,y,tail,young,hen,mallard,egret,hoopoe}=a
  const root=v(-l*.671,y+.221*h,0)
  b.joint('tail','body',root)
  const count=young?11:hen?21:egret?23:15
  const length=l*(hen?.817:hoopoe?1.157:young?.428:egret?.944:.807)
  for(let i=0;i<count;i++){
    const u=i/(count-1),s=u*2-1,k=1-s*s
    const rise=hen?.986+.169*k:egret?.451+.135*k:young?.613:mallard?.419:.18
    const q=root.clone().add(v(0,.026*k,s*h*.378))
    const end=q.clone().add(v(-length*(.79+.336*k),length*(rise+.267*Math.sin(i*3.771)),s*h*.369))
    const c=hen?mix(0x236054,0x282534,.741*s*s):tail
    const bow=v(hen?.039:0,hen?.113:mallard?-.023:egret?.086:.027,.022*s)
    feather(b,{start:q,end,bow,width:h*(egret?.071:young?.189:.216),tip:hen?sable:shade(c,1.123),
      color:c,across:v(hen?.669:.123,hen?.516:-.193*s,1),rachis:shade(c,1.411),stripe:hoopoe,detail:true,round:egret?.791:.534})
  }
  if(mallard)for(const s of sides)b.tube(t=>root.clone().add(v(-.207-.116*Math.sin(t*3.715),
    .124-.083*Math.cos(t*3.715),s*.034)),t=>.014*(1-.832*t*t),sable,12,23,1.78,axisZ)
  b.actions.push((j,m)=>{
    const fan=interval(m.t,8.71,2.9,5.17,.617)
    const tail=j.get('tail')!
    tail.rotation.y=.076*Math.sin(m.t*2.568)+.22*fan*Math.sin(10.731*m.t)+.098*m.walk*Math.sin(m.phase)
    tail.rotation.z=.063*m.breath+.054*m.wind*Math.cos(8.254*m.t)+.218*fan
    tail.scale.z=1+.437*fan
  })
}
