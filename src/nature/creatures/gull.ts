import { v, smooth, TAU, lerp } from '../../world/geometry.ts'
import { mix, shade } from '../../world/golf/sculpt.ts'
import { surface } from '../../world/caddie/coat.ts'
import { Anatomy, axisZ, interval, sides } from './rig.ts'
import { eyes, pearl } from './expression.ts'
import { feather, ochre, sable, snow } from './plumage.ts'

const grey=0xb6c4d6, dark=0x323346
function flight(b:Anatomy,s:number){
  const key='wing'+s
  const root=v(.024,.043,s*.068)
  b.joint(key,'body',root)
  b.joint(key+'Elbow',key,v(-.016,.138,s*.427))
  b.joint(key+'Wrist',key+'Elbow',v(.021,.141,s*.758))
  const bind=(z:number):[number,number,number]=>{
    const d=Math.abs(z)
    return d<.624?[b.index(key),b.index(key+'Elbow'),smooth(d,.27,.546)]:
      [b.index(key+'Elbow'),b.index(key+'Wrist'),smooth(d,.643,.851)]
  }
  b.weight(p=>bind(p.z))
  const span=(t:number)=>.061+.879*t
  const height=(t:number)=>.041+.102*Math.sin(Math.PI*t*.964)+.021*t
  const sweep=(t:number)=>.042-.076*Math.sin(TAU*t)*t-.227*t**4
  b.grid(23,36,(u,t)=>{
    const a=TAU*u,r=Math.cos(a),tip=1-smooth(t,.684,1)
    return v(sweep(t)+r*(.043+.132*tip),height(t)+(.021+.029*tip)*Math.sin(a)-.023*r*r,s*span(t))
  },(u,t)=>mix(pearl,mix(grey,dark,smooth(t,.849,.973)),smooth(Math.sin(u*TAU),-.437,.269)),true,s>0)
  for(let row=0;row<3;row++){
    const n=row===0?19:14
    for(let i=0;i<n;i++){
      const t=i/(n-1),tip=smooth(t,.576,.989)
      const start=v(sweep(t)-.021*row,height(t)-.02+.021*row,span(t)*s)
      const end=v(-.237-.082*Math.sin(Math.PI*t)-.137*tip+.081*row,
        height(t)-.057*(1+tip)+.038*row,
        s*(span(t)+.226*tip+.019-.05*row*tip))
      const color=row?mix(grey,snow,.309*row):mix(snow,grey,.71*t)
      const blackTip=mix(color,sable,smooth(t,.699,.892))
      const width=.054-.012*tip
      feather(b,{start,end,width,bow:v(-.011,.038,.007*s),
        across:v(.372*t,0,s),color,tip:row?grey:blackTip,
        rachis:row?undefined:shade(blackTip,.814),detail:row===0,round:row?.517:.672})
      if(!row&&t>.704){
        const p=start.clone().lerp(end,.945)
        b.oval(p.x,p.y+.011,p.z,.026,.004,.017,snow,12,7,.266,0,s*.164)
      }
    }
  }
  b.actions.push((j,m)=>{
    const {t,wind}=m
    const soaring=interval(t,9.441,1.52,6.32,.911)
    const power=(1-soaring)*(1-.476*wind)
    const phase=t*8.367+.742*Math.sin(1.569*t)
    const glide=.042*Math.cos(1.311*t)+wind*.034*Math.sin(5.419*t)
    const roll=.061*Math.cos(t*2.613)
    j.get(key)!.rotation.x=-s*(glide+.481*power*Math.sin(phase))+roll
    j.get(key+'Elbow')!.rotation.x=-s*(.313*power*Math.sin(phase-.83)-.053+.61*glide)
    const tip=j.get(key+'Wrist')!
    tip.rotation.x=-s*(.284*power*Math.sin(phase-1.42)+.074*wind*Math.cos(7*t))
    tip.rotation.y=-s*(.132*power*Math.sin(phase-.521)+.069*wind)
  })
}
export function herringGull(b:Anatomy){
  b.joint('body',undefined,v())
  const body=surface([
    [-.366,.003,.009,.014],[-.273,.054,.064,.008],[-.134,.109,.106,-.009],
    [.071,.123,.119,.001],[.212,.092,.093,.027],[.316,.023,.009,.061]
  ])
  body.dress(b,(_p,_t,a)=>mix(snow,grey,smooth(Math.cos(a),.16,.787)),37,7)
  b.joint('head','body',v(.206,.039,0))
  b.oval(.269,.069,0,.139,.111,.109,snow,34,21,.224)
  eyes(b,.311,.087,.102,.018,{iris:ochre,lid:0x684039,yaw:.327,wide:1.021})
  const beak=v(.351,.064,0)
  b.tube(t=>beak.clone().add(v(.182*t,-.037*t**3,0)),
    t=>.041*(1-.323*t)*(1-smooth(t,.817,1)),(_u,t)=>mix(ochre,0xf78823,t),17,21,1,axisZ)
  b.joint('mandible','head',beak)
  b.oval(.421,.038,0,.086,.02,.034,0xffac2f,23,11,-.064)
  for(const s of sides){
    b.part('mandible')
    b.oval(.488,.039,s*.018,.011,.014,.009,0xc43228,9,7)
    b.part('body')
    b.tube([[-.103,-.041,s*.043],[-.237,-.059,s*.041],[-.323,-.041,s*.062]],
      t=>.014-.004*t,0xf3b24d,9,9)
    b.oval(-.309,-.041,s*.057,.062,.007,.021,ochre,13,9,-.167)
  }
  b.joint('tail','body',v(-.211,.016,0))
  for(let i=0;i<13;i++){
    const u=i/6-1
    feather(b,{start:v(-.189,.028,u*.056),end:v(-.53+.053*u*u,.015,u*.171),
      width:.032,bow:v(.011,-.014,.009*u),across:axisZ,color:grey,tip:snow,rachis:0xe6edf0,detail:true})
  }
  for(const s of sides)flight(b,s)
  b.actions.push((j,m)=>{
    const {t,glance,wind}=m,tail=j.get('tail')!
    const signal=interval(t,16.9,6.77,7.63,.285)
    j.get('mandible')!.rotation.z=-signal*.311
    j.get('head')!.rotation.set(.096*Math.sin(2.42*t),.491*glance,-.148+.368*signal)
    tail.rotation.set(.168*Math.sin(1.426*t),-.165*glance,.143*Math.cos(t*2.45))
    tail.scale.z=lerp(.751,1.119,.5+.336*Math.sin(2.974*t)+.164*wind)
  })
}
