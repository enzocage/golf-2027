import { v, smooth, TAU, random, lerp, type Paint } from '../../world/geometry.ts'
import { mix, shade } from '../../world/golf/sculpt.ts'
import { fibre, surface } from '../../world/caddie/coat.ts'
import { Anatomy, axisZ, interval, sides } from './rig.ts'
import { eyes, black } from './expression.ts'
import { link } from './limbs.ts'
import { footfall } from './stride.ts'

export const pond=['tortoise','lizard','tree-frog']
const ivory=0xffe6a3,leaf=0x9ea749,moss=0x747239,umber=0x513231
type XY=[number,number]

/** The central vertebral plates, lateral costals and flared marginal plates
 * share a domed surface. Radial growth rings follow each shield's outline. */
function carapace(b:Anatomy) {
  const rim=(a:number,r=1):XY=>[Math.cos(a)*r,Math.sin(a)*r]
  const dome=(x:number,z:number,rise=0)=>{
    const d=x*x+z*z
    const h=.157+.352*Math.sqrt(Math.max(.003,1-d*.936))
    return v(x*.414,h+.033*x+.017*d*Math.cos(8*Math.atan2(z,x))+rise,z*.333*(1-.086*x))
  }
  b.part('body')
  b.grid(81,27,(u,t)=>dome(...rim(u*TAU,t)),0x4b2f24,true,true)
  b.oval(0,.162,0,.409,.083,.324,(_u,t)=>mix(0x986039,0xf7cd7e,t),47,22,.083)
  const rng=random(8277)
  const tile=(nodes:XY[],edge=false)=>{
    const n=nodes.length
    const cx=nodes.reduce((x,p)=>x+p[0],0)/n
    const cz=nodes.reduce((z,p)=>z+p[1],0)/n
    const dye=rng(.14,.83)
    const ring=(u:number,t:number)=>{
      const i=Math.floor(u*n)%n
      const k=u*n-Math.floor(u*n)
      const l=nodes[i],r=nodes[(i+1)%n]
      const x=lerp(cx,lerp(l[0],r[0],k),t*.977)
      const z=lerp(cz,lerp(l[1],r[1],k),t*.977)
      const growth=.0018*Math.sin(t*35+.213*Math.sin(5*u*TAU))
      const h=(edge?.013:.024)*(1-smooth(t,.69,1)*.86)+growth+.002
      return dome(x,z,h)
    }
    b.grid(n*(edge?3:6),edge?11:24,ring,(u,t,p)=>{
      const band=Math.sin(t*35+.213*Math.sin(5*u*TAU))
      const honey=mix(0xb86930,0xffd568,dye+.21*Math.sin(p.x*11))
      const blotch=smooth(t+.097*Math.sin(u*TAU*3+cx*4)+.04*fibre(p),.379,.594)
      const c=mix(honey,0x56352a,blotch*(1-smooth(t,.73,.943))*.941)
      return shade(c,.96+.082*band-.427*smooth(t,.941,1)+.037*fibre(p))
    },true,cz>0)
  }
  // Alternate which row owns the corners, for interlocking hexagons.
  const peaks=[-.87,-.57,-.193,.193,.57,.87]
  const border=[-.682,-.398,0,.398,.682]
  const seam=(i:number,s:number):XY=>[border[i],s*(i===0||i===4?.186:.308)]
  for(let i=0;i<5;i++){
    const nodes:XY[]=[[peaks[i],0]]
    if(i>0)nodes.push([peaks[i],.196])
    nodes.push(seam(i,1))
    if(i<4)nodes.push([peaks[i+1],.196])
    nodes.push([peaks[i+1],0])
    if(i<4)nodes.push([peaks[i+1],-.196])
    nodes.push(seam(i,-1))
    if(i>0)nodes.push([peaks[i],-.196])
    tile(nodes)
  }
  for(const s of sides){
    const edge=(i:number)=>rim((1-i/12)*Math.PI*s,.868)
    for(let i=0;i<4;i++){
      const nodes:XY[]=[seam(i,s),[peaks[i+1],s*.196],seam(i+1,s)]
      for(let j=3;j>=0;j--)nodes.push(edge(i*3+j))
      tile(nodes)
    }
    for(let i=0;i<12;i++){
      const a=(1-i/12)*Math.PI*s,d=-s*Math.PI/12
      tile([edge(i),edge(i+1),rim(a+d*.978,.984),rim(a+d*.5,1.008),rim(a+.022*d,.984)],true)
    }
  }
  b.tube(t=>dome(...rim(t*TAU,.997),.002),.013,(_u,t)=>mix(0x835134,0xffbc53,.48+.41*Math.cos(TAU*24*t)),9,120,1.56,v(0,1,0))
}
function reptileLeg(b:Anatomy,s:number,front:boolean,skin:Paint) {
  const frog=b.key==='tree-frog',slow=b.key==='tortoise'
  const f=front?1:-1,id=(front?'fore':'hind')+s
  const root=v((slow?.229:frog?.093:.183)*f,slow?.191:frog?.158:.104,(slow?.157:frog?.096:.069)*s)
  const knee=v(root.x+(frog&&!front?.184:-f*(slow?.02:.091)),slow?.113:frog&&!front?.216:.091,
    (slow?.237:frog?.166:.162)*s)
  const foot=v(root.x+f*(slow?.062:frog?.132:.104),slow?.037:.021,(slow?.238:frog?.181:.223)*s)
  const r=slow?.066:frog&&!front?.071:.034
  b.joint(id+'Upper',undefined,root)
  const curve=(t:number)=>root.clone().lerp(knee,t).add(v(0,.026*Math.sin(t*3.14),0))
  b.tube(curve,t=>r*(.874+.263*Math.sin(Math.PI*t)-.213*t),
    (u,t,p)=>shade(skin,1-.136*Math.sin(TAU*u)+.051*fibre(p)+.02*t),18,17)
  b.oval(knee.x,knee.y,knee.z,r*.781,r*.731,r*.721,skin,17,11)
  b.joint(id+'Lower',undefined,knee)
  b.tube(t=>knee.clone().lerp(foot,t),t=>r*(.626+(slow?.288:.013)*t-.239*t+.203*Math.sin(t*3.1)),
    (_u,t,p)=>shade(mix(skin,slow?moss:leaf,.45*t),1+.072*fibre(p)),21,14)
  if(slow&&b.near)for(let i=0;i<32;i++){
    const a=TAU*(i%8)/8+.36*(i%2),t=.166+.205*Math.floor(i/8)
    const p=knee.clone().lerp(foot,t).add(v(.049*Math.cos(a),0,.049*Math.sin(a)))
    b.oval(p.x,p.y,p.z,.019,.018,.02,i%3?0xb39743:0xd6ac53,7,5)
  }
  b.joint(id+'Toes',undefined,foot)
  const count=slow?4:frog&&front?4:5
  const len=slow?.104:frog?.148:.123
  b.oval(foot.x+.017,foot.y,foot.z,slow?.061:.043,foot.y,slow?.064:.036,skin,18,11)
  for(let i=0;i<count;i++){
    const a=(i/(count-1)-.5)*(slow?1.39:2.08)+(front?.18:.53)
    const d=len*(1-.114*Math.abs(i-count*.47))
    const path=(t:number)=>foot.clone().add(v(t*d*Math.cos(a),
      -(.678*foot.y)*t+.005*Math.sin(t*6.28),s*t*d*Math.sin(a)))
    b.tube(path,t=>(slow?.018:frog?.011:.008)*(1-(frog?.56:.987)*t**1.25),
      (_u,t)=>mix(skin,frog?0xf78e41:ivory,smooth(t,.482,.806)),9,11,1,axisZ)
    if(frog){
      const p=path(1)
      b.oval(p.x,.011,p.z,.017,.011,.014,0xffac4c,12,8)
    }
  }
  const order=(front?1:0)+(s<0?2:0)
  b.actions.push((j,m)=>{
    const body=j.get('body')!
    const {pos,lift,twist}=footfall(foot,m,order,slow?.124:.306)
    const shift=pos.x-foot.x
    const start=root.clone().sub(b.parts[0].at).applyQuaternion(body.quaternion).add(body.position)
    const jump=m.jump
    const end=pos.add(v(jump*(front?.118:-.203),.064*lift+.046*jump,-s*jump*.042))
    const elbow=knee.clone().add(v(shift*.64-jump*(front?-.11:.214),lift*.042+jump*(front?.041:-.095),s*lift*.017))
    link(j.get(id+'Upper')!,start,elbow,root,knee)
    link(j.get(id+'Lower')!,elbow,end,knee,foot)
    const toes=j.get(id+'Toes')!
    toes.position.copy(end)
    toes.rotation.y=twist+s*.212*lift
    toes.rotation.z=.173*lift+.236*jump
  })
}
function trunk(b:Anatomy,skin:number) {
  const frog=b.key==='tree-frog',slow=b.key==='tortoise'
  const body=surface(frog?[
    [-.263,.006,.003,.138],[-.177,.107,.099,.149],[-.075,.136,.161,.155],
    [.031,.151,.181,.199],[.129,.134,.173,.237],[.206,.059,.113,.243],[.251,.006,.009,.246]
  ]:slow?[
    [-.371,.004,.004,.13],[-.224,.106,.227,.157],[.014,.11,.286,.169],
    [.28,.091,.204,.167],[.363,.017,.041,.163]
  ]:[
    [-.301,.006,.005,.107],[-.21,.059,.067,.117],[-.14,.074,.081,.114],
    [-.017,.087,.098,.114],[.131,.079,.089,.129],[.234,.053,.066,.148],[.272,.009,.014,.151]
  ])
  const trunk=b.index('body'),segments:number[]=[]
  if(!frog&&!slow)for(const s of sides)segments.push(b.joint('hip'+s,'body',v(s*.111,.118,0)))
  b.weight(p=>segments.length?[trunk,segments[p.x<0?0:1],smooth(Math.abs(p.x),.021,.195)]:[trunk])
  body.dress(b,(p,_t,a)=>{
    const y=Math.cos(a),line=Math.abs(y-.211+.13*Math.sin(p.x*17))
    const col=mix(skin,ivory,1-smooth(y,-.591,-.322))
    const stripe=mix(0x282938,frog?0xf4eca8:0xe6bf51,smooth(line,.116,.193))
    return shade(mix(col,stripe,(1-smooth(line,.197,.276))*(slow?0:1)),.984+.059*fibre(p))
  },68,8)
  if(slow)carapace(b)
  if(frog){
    b.joint('pouch','head',v(.245,.211,0))
    b.oval(.262,.168,0,.137,.091,.149,(_u,t)=>mix(0xffaf55,0xfffcab,t),36,23,-.124)
    b.actions.push((j,m)=>{
      const fill=interval(m.t,13.11,2.4,6.107,.523)*(1-m.walk)*(.531+.469*Math.cos(9*m.t))
      j.get('pouch')!.scale.set(1+.376*fill,1+.371*fill,1+.211*fill)
    })
    return
  }
  if(!slow&&b.near){
    const rng=random(6681)
    for(let i=0;i<(b.fine?817:255);i++){
      const x=rng(-.232,.196),a=rng(-1.756,1.756),row=body.at(x)
      const p=v(x,row.x+.967*row.d*Math.cos(a),.967*row.r*Math.sin(a))
      const r=rng(.0038,.0087)*(b.fine?1:1.26)
      const color=i%11===5?0x166849:i%7?mix(0x23964f,0xaccd40,rng(.1,.42)):0x238954
      b.oval(p.x,p.y,p.z,r*1.478,r*.627,r*.963,color,7,5,0,a)
    }
  }
  const path=(t:number)=>v(slow?-.302-.126*t:-.186-.773*t,
    (slow?.151:.119)-(slow?.058:.087)*Math.sin(t*1.393)+.036*t*t,slow?0:Math.sin(t*4.85)*t*.227)
  const segmentCount=slow?2:8
  const indices=Array.from({length:segmentCount},(_,i)=>
    b.joint('tail'+i,i?'tail'+(i-1):slow?'body':'hip-1',path(i/segmentCount)))
  b.weight((_p,_u,t)=>{
    const u=t*segmentCount,ix=Math.min(segmentCount-2,Math.floor(u))
    return [indices[ix],indices[ix+1],smooth(u-ix,0,1)]
  })
  b.tube(path,t=>(slow?.044:.071)*(.002+Math.pow(1-t,1.09)),
    (u,t,p)=>shade(mix(skin,ivory,.52*Math.max(0,Math.sin(TAU*u))**4),
      1+.08*fibre(p)-.15*Math.sin(137*t)**10),23,slow?16:91,1,v(0,1,0))
  b.actions.push((j,m)=>{
    for(let i=0;i<segmentCount;i++){
      const delay=i*.53
      j.get('tail'+i)!.rotation.y=.108*Math.sin(m.t*2.52-delay)+.17*Math.sin(m.phase-delay)*m.walk
    }
    if(!slow)for(const s of sides)j.get('hip'+s)!.rotation.y=.089*s*m.walk*Math.sin(m.phase+.53)
  })
}

export function lacustrine(b:Anatomy) {
  const frog=b.key==='tree-frog',slow=b.key==='tortoise'
  const skin=slow?0xb7a04d:frog?0x7dcb41:0x36af52
  const y=slow?.171:frog?.196:.114,neck=v(slow?.243:frog?.031:.133,y+.032,0)
  const head=v(slow?.469:frog?.207:.296,slow?.259:frog?.324:.201,0)
  b.joint('body',undefined,v(0,y,0))
  b.joint('neck','body',neck)
  b.joint('head','neck',head)
  trunk(b,skin)
  b.blend('neck','head',(_p,_u,t)=>smooth(t,.341,1))
  b.tube(t=>neck.clone().lerp(head,t),t=>(frog?.139:slow?.079:.062)*(1+(frog?.007:slow?.055:.031)*Math.sin(t*47)),
    (u,t)=>mix(skin,!slow&&!frog?0x18b9ce:ivory,(.5+.5*Math.sin(TAU*u))*(1-.2*t)),31,39,1,axisZ)
  b.part('head')
  const d=frog?.139:slow?.092:.074,w=frog?.207:slow?.101:.089,l=frog?.186:slow?.149:.173
  const at=(x:number,y:number,z=0)=>head.clone().add(v(x*l,y*d,z*w))
  const face=surface([
    [-.814,.075,.05,0],[-.531,.78,.797,.077],[-.109,1,1,.053],[.267,.947,.981,.037],
    [.61,.712,.789,-.071],[.942,.449,.449,-.166],[1.09,.131,.163,-.17],[1.131,.029,.012,-.2]
  ].map(([x,h,z,k])=>[head.x+l*x,h*d,w*z,head.y+k*d]))
  face.dress(b,p=>{
    const f=(p.y-head.y)/d,x=(p.x-head.x)/l
    const base=mix(skin,slow?0xf5c079:frog?0xb2e536:0x6bbd40,smooth(f,.117,1))
    const band=(1-smooth(Math.abs(f-.199),.139,.311))*(1-smooth(x,.31,.89))
    const upper=mix(base,slow?moss:frog?0x53302b:0x177266,band)
    return shade(mix(upper,slow?ivory:frog?0xffdb73:0x27bfd3,1-smooth(f,-.512,-.247)),1+.071*fibre(p))
  },51,6)
  const e=at(frog?.034:.327,frog?.618:.289,frog?.717:.894)
  for(const s of sides){
    if(frog)b.oval(e.x,e.y,e.z*s,.092,.098,.087,skin,27,19)
    const p=at(.848,.061,s*.452)
    b.oval(p.x,p.y,p.z,.019,.017,.011,skin,16,10)
    b.oval(p.x+.006,p.y+.006,p.z+s*.009,.008,.006,.005,umber,11,7)
    if(b.near){
      const ear=at(-.379,.051,s*.887)
      b.oval(ear.x,ear.y,ear.z,d*.26,d*.25,.014,slow?moss:0x1e5841,17,12,0,0,-s*.337)
      b.oval(ear.x,ear.y,ear.z+.009*s,d*.193,d*.192,.009,slow?0xf7c464:0x88793e,17,12,0,0,-s*.337)
    }
    b.tube(t=>{
      const p=at(-.481+t*1.593,-.144-.216*Math.sin(t*2.37))
      p.z=s*(face.side(p.x,p.y)+.001)
      return p
    },t=>.002+.004*Math.sin(t*Math.PI),black,8,27,1,v(0,1,0))
  }
  eyes(b,e.x,e.y,e.z+(frog?.058:0),frog?.067:slow?.031:.028,
    {iris:frog?0xe35e24:slow?0x995320:0xf0af32,lid:frog?0x286030:slow?umber:0x175b40,
      pupil:frog?'slot':'round',deep:1.123,wide:frog?.963:1.11,yaw:frog?.777:.368,rim:0xffe6a3})
  const jaw=at(.389,-.427)
  b.joint('jaw','head',at(-.299,-.227))
  b.oval(jaw.x,jaw.y,0,.682*l,.374*d,.761*w,slow?ivory:frog?0xffe16d:0x59d0d5,26,15,-.098)
  if(!slow){
    const root=at(.893,-.281)
    b.joint('tongue','jaw',root)
    const tongue=(t:number)=>root.clone().add(v(t*(frog?.099:.075),.019*Math.sin(5.3*t)*t,0))
    b.tube(tongue,t=>(frog?.015:.006)*(1-.3*t),0xe45172,11,19,1.32,axisZ)
    if(frog){
      const end=tongue(1)
      b.oval(end.x,end.y,0,.013,.024,.021,0xf67b82,16,11,-.31)
    }else for(const s of sides)b.tube(t=>tongue(1).add(v(.019*t,-.011*t,.021*s*t*t)),t=>.005*(1-t),0xd63551,7,8)
  }
  b.actions.unshift((j,m)=>{
    const {t,walk,jump,phase,breath,glance}=m
    const rest=(1-m.notice)*(1-walk)*(1-m.turn)
    const hide=slow?interval(t,20.44,4.11,9.3,.89)*rest:0
    const lick=slow?0:Math.max(interval(t,8.17,2.32,2.82,.149),frog?0:interval(t,8.17,3.11,3.46,.159))*rest
    const body=j.get('body')!,n=j.get('neck')!,h=j.get('head')!
    body.rotation.y=walk*Math.sin(phase)*(frog?.073:slow?.031:.124)
    body.rotation.z=.021*breath+walk*.033*Math.cos(phase)+jump*.263*Math.sin(phase)
    body.position.y+=.005*breath-.01*walk+.016*jump-.014*(m.stride?.crouch??0)
    n.rotation.z=.093*breath-.117*hide-.077*lick+.158*m.listen
    n.rotation.y=.244*glance*(1-hide)
    n.position.x-=.081*hide
    h.position.x-=.112*hide
    h.position.y-=.036*hide
    h.rotation.y=(frog?.241:.352)*glance*(1-hide)
    h.rotation.z=.095*Math.sin(2.13*t)+.148*m.listen+.088*m.rise-.045*lick
    j.get('jaw')!.rotation.z=-.143*lick-.017*(1+Math.sin(4.713*t))
    if(!slow){
      const tongue=j.get('tongue')!
      tongue.scale.set(.008+(frog?3.311:2.266)*lick,.01+.99*lick,.01+.99*lick)
      tongue.rotation.z=.146+.065*Math.sin(48*t)
    }
  })
  for(const s of sides)for(const front of [true,false])reptileLeg(b,s,front,skin)
}
