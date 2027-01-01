import { v, smooth, TAU, random, lerp } from '../../world/geometry.ts'
import { mix, shade, type Vec } from '../../world/golf/sculpt.ts'
import { fibre, lock, surface } from '../../world/caddie/coat.ts'
import { Anatomy, axisZ, interval, sides } from './rig.ts'
import { eyes, pearl } from './expression.ts'
import { link } from './limbs.ts'
import { peacock } from './fan.ts'
import { walkCycle } from './feet.ts'
import { type Bird, cream, feather, foldedWing, ochre, sable, snow, species, torso, train, umber } from './plumage.ts'

function landmarks(a:Bird){
  const {wader,hen,young,flamingo,royal,duck,perch,l,h,y}=a
  const start=v(.51*l,y+.134*h,0)
  const head=v(royal?.246:wader?.391:.799*l,y+(flamingo?.614:wader?.483:royal?.512:hen?.382:duck?.265:perch?.228:.259),0)
  const r=wader?.096:royal?.109:young?.166:hen?.143:duck?.147:.151
  const len=flamingo?.233:wader?.364:royal?.142:duck?.191:young?.091:hen?.118:a.hoopoe?.331:.327
  return {start,head,r,len}
}
type Land=ReturnType<typeof landmarks>

/** A curved four-link neck deforms continuously while the head counter-rotates.
 * Waders uncoil their S-shaped necks, little birds bob on every other step. */
function neck(b:Anatomy,a:Bird,{start,head,r,len}:Land) {
  const {wader,flamingo,royal,hen,duck,perch,young}=a
  const offset=(u:number)=>{
    const x=wader?.119*Math.sin(6.39*u):royal?.042*Math.sin(6.28*u):.029*Math.sin(4.21*u)
    return start.clone().lerp(head,u).add(v(x,.024*Math.sin(3.141*u),0))
  }
  const n=6,marks=Array.from({length:n+1},(_,i)=>offset(i/n))
  const bones=marks.slice(0,n).map((p,i)=>b.joint('neck'+i,undefined,p))
  const weights=(t:number):[number,number,number]=>{
    const f=t*n-.5
    const ix=Math.max(0,Math.min(n-2,Math.floor(f)))
    return [bones[ix],bones[ix+1],smooth(f-ix,.087,.913)]
  }
  const radius=(t:number)=>r*((wader?.322:royal?.592:perch?.671:.532)+(wader?.622:.378)*(1-smooth(t,.028,.44))+.097*t)
  b.weight((_p,_u,t)=>weights(t))
  b.tube(offset,radius,(u,t,p)=>{
    const bib=1-smooth(t,.331,.442)
    const ring=a.mallard?smooth(t,.31,.36)*(1-smooth(t,.449,.476)):0
    const c=mix(a.crown,a.breast,bib)
    return shade(mix(c,pearl,ring),.991+.046*Math.sin(u*TAU)+.037*fibre(p))
  },38,57,1,axisZ)
  if(b.near){
    const rng=random(53761)
    const num=b.fine?(hen?179:wader?74:112):38
    for(let i=0;i<num;i++){
      const t=rng(.096,.776),p=offset(t)
      const normal=offset(t+.003).sub(offset(t-.003)).normalize().cross(axisZ)
      const z=2.39996323*i
      normal.multiplyScalar(Math.sin(z)).addScaledVector(axisZ,Math.cos(z))
      p.addScaledVector(normal,radius(t)*.934)
      b.weight(()=>weights(t))
      const q=p.clone().addScaledVector(normal,.015).add(v(-.021,hen?-.089:wader?-.032:-.036,0))
      const color=hen?mix(0x9b4421,0xffd66a,rng()):a.mallard&&t<.46?
        t<.299?a.breast:snow:mix(a.crown,a.breast,1-t)
      lock(b,p,p.clone().lerp(q,.53).addScaledVector(normal,.009),q,rng(.006,hen?.017:.011),
        shade(color,.782),color,normal.clone().cross(v(0,1,0)),.624,6)
    }
  }
  b.actions.push((j,m)=>{
    const {t,walk,jump,phase,glance,listen,breath}=m
    const body=j.get('body')!
    const h=j.get('head')!
    const x=hen||young||duck
    const snack=x?(1-m.notice)*(1-m.turn)*interval(t,10.47,1.33,4.54,.6)*(1-walk):0
    const peck=.47+.53*Math.cos((hen?9.32:6.11)*t+.741)
    const probe=snack*(.813+.187*peck)
    const check=perch?interval(t,9.33,3.98,5.86,.351):0
    const tuck=wader?(1-m.notice)*interval(t,17.51,7.23,11.76,1.218)*(1-walk):0
    const nod=.024*Math.cos(phase*2+.512)*walk+.009*breath
    const yaw=glance*(wader?.541:.697)*(1-probe)+tuck*1.41
    const tilt=(.074*Math.sin(t*2.016)+.092*listen+.211*m.rise)*(1-probe)-.451*check
    const pitch=lerp(tilt,duck?-.796:-.986,probe)-.684*tuck
    const home=v(0,a.y,0)
    const live=(p:Vec)=>p.clone().sub(home).applyQuaternion(body.quaternion).add(body.position)
    const crown=live(head)
    crown.y+=nod+.024*listen+jump*.018-.022*check
    const reach=duck?.173:hen?.245:.161
    const dip=duck?r*.863+len*.726:r*.857+len*.842
    crown.y=lerp(crown.y,dip-(hen?.009:duck?.023:.015),probe)
    crown.x+=reach*probe-.233*tuck+.024*glance+.037*walk*Math.sin(phase*2)
    crown.y-=(flamingo?.352:.291)*tuck
    crown.z+=.116*tuck-.063*glance*(1-probe)
    h.rotation.set(.087*Math.sin(2.932*t)+.164*listen,yaw,pitch,'YZX')
    h.position.copy(crown)
    j.get('mandible')!.rotation.z=-.106*snack*(1-peck)-.027*(1+Math.cos(6.221*t))*listen-.015
    const foot=live(start)
    const cursor=marks.map((p,i)=>{
      const u=i/n
      const center=foot.clone().lerp(crown,u)
      const rest=p.clone().sub(start.clone().lerp(head,u))
      rest.x*=1-.573*probe-.627*tuck
      return center.add(rest).add(v(.098*probe*Math.sin(u*Math.PI),tuck*.083*Math.sin(u*Math.PI),0))
    })
    for(let i=0;i<n;i++)link(j.get('neck'+i)!,cursor[i],cursor[i+1],marks[i],marks[i+1])
  })
}
function beak(b:Anatomy,a:Bird,{head,r,len}:Land) {
  const {wader,flamingo,duck,hoopoe,fisher,royal,bill}=a
  const root=head.clone().add(v(r*.696,-r*.097,0))
  const width=r*(duck?.614:hoopoe?.194:fisher?.251:flamingo?.481:wader?.26:.363)
  const hook=flamingo?.141:hoopoe?.078:duck?.014:royal?.052:wader?.017:.026
  for(const upper of [true,false]){
    if(upper)b.part('head')
    else b.joint('mandible','head',root)
    const shape=(u:number,t:number)=>{
      const theta=u*Math.PI
      const ratio=duck?(.984-.217*Math.sin(4.671*t))*(1-smooth(t,.76,1)**2)**.531:
        flamingo?(.726+.274*Math.sin(t*4.97))*(1-smooth(t,.823,1))**.476:
        (.011+.989*(1-t)**(royal?.623:.868))
      const weight=width*ratio
      const rim=width*Math.sin(theta)*ratio*(upper?duck?.617:.916:duck?-.341:-.523)
      const y=flamingo?-.642*hook*smooth(t,.36,.95):-.831*hook*t*t
      return root.clone().add(v(len*t,y+rim+(upper?.001:-.002),weight*Math.cos(theta)))
    }
    const color=flamingo?0x282131:duck?ochre:royal?0x322330:bill
    b.grid(23,28,shape,(_u,t,p)=>{
      const tip=mix(upper?bill:shade(bill,.732),color,smooth(t,flamingo?.52:.83,flamingo?.64:.988))
      return shade(tip,.938+.051*fibre(p)+.073*Math.sin(Math.PI*_u))
    },false,!upper)
    b.grid(8,24,(u,t)=>shape(0,t).lerp(shape(1,t),u),0x6e3433,false,upper)
    if(upper)for(const s of sides){
      const p=shape(s===1?.252:.748,duck?.338:.201)
      b.oval(p.x,p.y,p.z,r*.069,r*.026,r*.03,umber,13,9,-.284,0,s*.419)
    }
  }
  if(duck){
    b.part('head')
    b.oval(root.x+.949*len,root.y-.008,0,.019,.016,width*.376,mix(bill,0x6e4534,.617),16,11,-.18)
  }
}
function crown(b:Anatomy,a:Bird,q:Land){
  const {head,r}=q
  const {royal,hen,hoopoe,egret}=a
  if(!royal&&!hen&&!hoopoe&&!egret)return
  const pivot=head.clone().add(v(-r*.036,r*.743,0))
  b.joint('crest','head',pivot)
  if(hen){
    for(let i=0;i<6;i++){
      const u=i/5,peak=Math.sin(3.14*u)
      b.oval(pivot.x+(u-.5)*r*1.468,pivot.y+peak*.037-.029*(1-peak),0,r*.233,.069+.057*peak,
        .039,(_u,t)=>mix(0xa41f32,0xfa4239,t),24,19,.691-.292*u)
    }
    b.joint('wattle','head',head.clone().add(v(.083,-.081,0)))
    for(const s of sides)b.oval(head.x+.093,head.y-.13,s*.039,.043,.081,.037,
      (_u,t)=>mix(0xba1b2b,0xf14a42,t),21,17,.157,-s*.198)
  }else if(hoopoe){
    for(let i=0;i<19;i++){
      const t=i/18,u=Math.PI*(.034+.679*t)
      const l=.293+.124*Math.sin(t*Math.PI)
      const root=pivot.clone().add(v((t-.5)*.136,-.038*t,.014*Math.sin(8.13*i)))
      const tip=root.clone().add(v(-l*Math.cos(u),l*Math.sin(u),.037*Math.sin(t*8.46)))
      const width=.036+.013*t
      feather(b,{start:root,end:tip,bow:v(-.031,.02,0),width,color:0xef8b47,tip:sable,rachis:0xab3e2e,
        across:v(Math.sin(u),Math.cos(u),0),detail:true})
      b.oval(tip.x+.051*Math.cos(u),tip.y-.051*Math.sin(u),tip.z,.041,.045,.009,sable,15,12,.43)
    }
  }else if(royal)for(let i=0;i<13;i++){
    const u=i/6-1
    const end=pivot.clone().add(v(-.067+.023*Math.cos(u*4),.178-.034*u*u,.104*u))
    b.tube(t=>pivot.clone().lerp(end,t).add(v(-.013*Math.sin(t*3.14),0,0)),.0034,sable,6,9)
    b.oval(end.x,end.y,end.z,.014,.032,.019,i%2?0x1397a5:0x19599e,13,9,.349,.496*u)
  }else for(const s of sides){
    const start=pivot.clone().add(v(-.074,-.029,.026*s))
    const end=start.clone().add(v(-.374,-.021,.067*s))
    feather(b,{start,end,width:.019,bow:v(0,.039,0),color:snow,across:v(0,1,0),detail:true,round:1.291})
  }
  b.actions.push((j,m)=>{
    const breeze=m.wind*.08*Math.cos(m.t*6.811)
    const up=interval(m.t,13.43,4.52,10.36,.588)
    const q=j.get('crest')!
    q.rotation.z=.064*Math.sin(m.t*3.818)+breeze+(hoopoe?.293*up:0)
    q.rotation.x=.043*Math.sin(m.t*4.457)+m.wind*.097
    if(hoopoe)q.scale.y=1-.61*up
    if(hen)j.get('wattle')!.rotation.z=-j.get('head')!.rotation.z*.759+.222*Math.sin(9.37*m.t)
  })
}

function portrait(b:Anatomy,a:Bird,q:Land){
  const {head,r}=q
  const {hen,young,mallard,wader,flamingo,fisher,hoopoe,duckling,royal,crown:color}=a
  const eyeX=fisher?.408:duckling?.316:.341
  const eyeY=young?.12:.082
  const face=surface([
    [-1,.012,.014,0],[-.876,.546,.497,0],[-.517,.902,.831,.027],[-.191,1,.953,.064],
    [.187,.985,.978,.061],[.517,.889,.86,.036],[.816,.63,.621,.031],[1,.16,.149,-.049],[1.028,.01,.004,-.055]
  ].map(([x,y,z,k])=>[head.x+r*x,r*y,r*z,head.y+r*k]))
  b.part('head')
  const dye=(p:Vec)=>{
    const x=(p.x-head.x)/r,y=(p.y-head.y)/r
    const mask=Math.abs(y-.16*x+.121)
    const c=duckling?mix(color,0x77412c,Math.max(smooth(y,.557,.77),1-smooth(mask,.119,.201))):
      mallard?mix(0x064455,0x068361,smooth(y,-.714,.711)):
      royal?mix(color,pearl,(1-smooth(Math.abs(mask-.371),.073,.161))*(1-smooth(x,.361,.767))):
      fisher?mix(mix(color,pearl,1-smooth(Math.abs(mask-.451),.091,.191)),a.breast,1-smooth(mask,.177,.314)):
      hen?mix(color,0xdb4436,smooth(x-.85*Math.abs(y),-.373,.193)):
      mix(color,cream,.397*(1-smooth(y,-.932,-.493)))
    return shade(c,.988+.049*fibre(p))
  }
  face.dress(b,dye,53,6)
  const ex=head.x+r*eyeX,ey=head.y+r*eyeY
  const eye=r*(young?.26:wader?.19:.198)
  eyes(b,ex,ey,face.side(ex,ey)*.998,eye,{
    iris:flamingo?0xffdc4f:fisher?0x0d4046:hen?0xef822e:a.egret?0xf6d438:0x673420,
    lid:hen?0x8c2431:wader?0x552f37:0x362330,rim:hen||wader?ochre:umber,
    yaw:.342,wide:1.043,deep:1.122
  })
  b.part('head')
  if(b.near){
    const rng=random(261)
    const n=b.fine?(young?326:fisher||hoopoe?213:112):38
    for(let i=0;i<n;i++){
      const x=head.x+r*rng(-.911,.676),a=2.399963*i,row=face.at(x)
      const p=v(x,row.x+row.d*Math.cos(a),row.r*Math.sin(a))
      if(Math.hypot(x-ex,p.y-ey)<eye*1.76)continue
      const normal=v((x-head.x)/r,Math.cos(a),Math.sin(a)).normalize()
      const start=p.clone().addScaledVector(normal,-.009)
      const end=p.clone().addScaledVector(normal,rng(.006,young?.022:.014)).add(v(young?-.012:-.023,-.01,0))
      const c=dye(p)
      lock(b,start,p,end,rng(.0041,.011),shade(c,.861),mix(c,fisher?0x4fe9ee:cream,.161),axisZ,.714,5)
    }
  }
  crown(b,a,q)
  beak(b,a,q)
}
export function fowl(b:Anatomy) {
  const a=species(b.key)
  const q=landmarks(a)
  b.joint('body',undefined,v(0,a.y,0))
  b.joint('head',undefined,q.head)
  torso(b,a)
  for(const s of sides)foldedWing(b,a,s)
  if(a.royal)peacock(b)
  else train(b,a)
  neck(b,a,q)
  portrait(b,a,q)
  walkCycle(b,a)
}
