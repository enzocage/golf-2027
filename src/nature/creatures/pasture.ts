import { v, smooth, TAU, random, lerp } from '../../world/geometry.ts'
import { mix, shade, type Vec } from '../../world/golf/sculpt.ts'
import { surface, fibre, bell, lock } from '../../world/caddie/coat.ts'
import { Anatomy, axisZ, interval, sides } from './rig.ts'
import { eyes, pinna, black, pearl } from './expression.ts'
import { leg } from './limbs.ts'

export const grazing=['sheep','lamb','donkey','cow','fallow-stag','fallow-doe','fallow-fawn']
const milk=0xfff1d8, flax=0xe6ca96,ink=0x422a2c
function breed(key:string){
  const ram=key==='sheep',lamb=key==='lamb',wool=ram||lamb
  const mule=key==='donkey',cow=key==='cow',stag=key==='fallow-stag',fawn=key==='fallow-fawn'
  const young=fawn||lamb,deer=key.startsWith('fallow')
  const base=ram?0xeee0ca:lamb?0xfff6dc:mule?0x988075:cow?0xb75c31:stag?0x9e552b:fawn?0xd88347:0xbc703e
  const face=wool?(ram?0x5c423e:0xf2ccae):mule?0x8e756a:cow?0xbc6134:base
  const hoof=young?0x8a6253:0x493435
  const top=deer?(fawn?.763:.85):mule?.77:cow?.74:ram?.633:.553
  const mass=cow?.318:wool?(ram?.312:.263):mule?.261:stag?.243:fawn?.163:.203
  const width=mass*(wool?.942:cow?.815:.76)
  const half=cow?.646:mule?.565:wool?(ram?.486:.409):stag?.59:fawn?.413:.537
  const shoulder=half*.563
  const pivot=v(shoulder,top+mass*.212,0)
  const skull=pivot.clone().add(mule?v(.422,.382):cow?v(.438,.284):wool?
    (ram?v(.34,.227):v(.292,.219)):stag?v(.444,.561):fawn?v(.331,.477):v(.395,.545))
  const scale=mule?1.14:cow?1.18:deer?(fawn?.769:.907):ram?.938:.812
  const foot=cow?.069:mule?.064:deer?.042:wool?.049:.051
  return {key,ram,lamb,wool,mule,cow,stag,fawn,young,deer,base,face,hoof,top,mass,width,half,shoulder,pivot,skull,scale,foot}
}
type Breed=ReturnType<typeof breed>

function hide(b:Anatomy,a:Breed){
  const {base,top:y,mass:d,width:w,half:h,cow,deer,mule,wool}=a
  const skin=surface([
    [-h,.026*d,.024*w,y+d*.031],[-h*.951,d*.53,w*.551,y+d*.058],
    [-h*.75,d*.899,w*.937,y+d*.05],[-h*.53,d,w,y+d*.026],
    [-h*.332,d*.941,w*.956,y-d*.029],[.03*h,d*.977,w,y-d*.089],
    [h*.38,d*1.012,w*.986,y-d*.034],[h*.64,d,w*.986,y+d*.052],
    [h*.84,d*.824,w*.813,y+d*.113],[h*.974,d*.443,w*.474,y+d*.142],
    [h,.062*d,.06*w,y+d*.173]
  ])
  const trunk=b.index('body'),neck=b.index('neck')
  b.weight(p=>[trunk,neck,.224*smooth(p.x,h*.588,h)*smooth(p.y,y-.04,y+.135)])
  const marking=(p:Vec)=>{
    const x=p.x/h,u=(p.y-y)/d,z=Math.abs(p.z)/w
    const stripe=.026*Math.sin(x*22+p.z*11)+.017*Math.sin(25*u+13*x)
    const belly=1-smooth(u+stripe,-.827,-.338)
    const col=mix(base,milk,belly*(deer?.91:.64))
    if(cow){
      const shape=Math.sin(x*7+p.z*6.8+1.24*u)+.87*Math.cos(4*u-.23*x)+
        .51*Math.sin(u*6+14*x)+.115*Math.sin(22*u+16*x)-.61*u
      return mix(col,pearl,smooth(shape,.047,.263))
    }
    if(mule){
      const stripe=Math.min(z*3.1+(1-u)*.3,Math.abs(x-.549+u*.098)*9.3+1.47*(1-u))
      return mix(col,ink,1-smooth(stripe,.36,.95))
    }
    if(deer)return mix(col,ink,.49*(1-smooth(z+.268*(1-u),.07,.343)))
    return col
  }
  skin.dress(b,(p,_t,angle)=>shade(marking(p),.937+.11*Math.cos(angle)+.035*fibre(p)),
    cow?66:44,cow?8:4,(p,a0)=>{
      const k=bell((Math.abs(p.x)-h*.62)/.13,(p.y-y)/.141)
      p.z*=1+.034*k+.017*Math.cos(4*a0)
      if(wool)p.y+=.008*Math.cos(a0*12+p.x*39)+.007*Math.sin(a0*21-p.x*47)
    })
  if(deer){
    const rng=random(12981)
    for(const s of sides)for(let j=0;j<4;j++)for(let i=0;i<13;i++){
      const x=h*(-.889+i*.129+j*.024)+rng(-.016,.016)
      const u=skin.at(x)
      const cy=u.x+u.d*(.711-.29*j+.072*Math.sin(x*8)+rng(-.046,.058))
      const q=skin.side(x,cy)
      const r=h*rng(.019,.046)*(a.fawn?1.36:1)
      if(!b.near&&i%2===0)continue
      if(q>0)b.oval(x,cy,s*q*1.014,r*1.126,r*.784,r*.321,mix(flax,pearl,a.fawn?.83:.43),10,6,.22,0,0)
    }
    for(const s of sides)b.tube(t=>{
      const x=h*(t*1.465-.837),row=skin.at(x)
      const cy=row.x+row.d*(-.458+.126*Math.sin(t*5))
      return v(x,cy,s*skin.side(x,cy))
    },t=>.002+.016*Math.sin(t*Math.PI),milk,8,26,.498,axisZ)
  }
  if(wool){
    // Curly fleece follows the envelope instead of a pile of rigid spheres.
    const rng=random(a.ram?74232:89342)
    const count=b.fine?510:b.near?171:47
    b.weight(trunk)
    for(let i=0;i<count;i++){
      const u=(i+.5)/count*2-1,t=i*2.39996323+rng(-.116,.116)
      const x=u*.963*h+rng(-.019,.019),row=skin.at(x)
      const root=v(x,row.x+row.d*Math.cos(t),row.r*Math.sin(t))
      root.lerp(v(x,y,0),b.fine?rng(.018,.089):b.near?.102:.235)
      const q=rng(.031,.057)*(a.ram?1:.816)*(b.fine?1:b.near?1.28:1.84)
      const c=shade(base,rng(.846,1.078))
      b.oval(root.x,root.y,root.z,q*rng(1.13,1.62),q*rng(1,1.29),q,
        (_u,v)=>shade(c,.78+.25*v),9,7,t*.151)
      if(b.fine&&i%4===0){
        const outward=v(x*.64,root.y-y,root.z).normalize()
        const tangent=outward.clone().cross(axisZ).normalize()
        const along=outward.clone().cross(tangent)
        b.tube(t=>{
          const u=t*6.23+i*.45
          return root.clone().addScaledVector(outward,q*(.86+.261*t)).addScaledVector(tangent,
            q*(.719-.529*t)*Math.sin(u)).addScaledVector(along,q*(.719-.529*t)*Math.cos(u))
        },t=>q*(.188-.117*t),mix(base,pearl,.39),5,11)
      }
    }
  }
  if(a.cow){
    b.weight(trunk)
    b.oval(-.309,y-d*.833,0,.148,.096,.149,0xe3aa8e,26,15)
    for(const s of sides)for(const k of sides)b.oval(-.31+.054*k,y-d-.037,s*.071,.019,.041,.019,0xc17a68,13,9,.096*k)
  }
}

function shoulders(b:Anatomy,a:Breed){
  const {pivot,skull,deer,mule,wool,cow,base,face}=a
  const k=a.scale
  const r=(deer?.119:wool?.157:mule?.139:.149)*k
  const rise=skull.clone().sub(pivot)
  const at=(t:number)=>pivot.clone().addScaledVector(rise,t)
  const col=(s:number)=>mix(base,face,smooth(s,.46,.91))
  const neck=b.index('neck'),head=b.index('head'),body=b.index('body')
  b.weight((_p,_u,t)=>[neck,body,.761*(1-smooth(t,0,.392)),head,.53*smooth(t,.714,1)])
  b.tube(t=>at(t*1.29-.196),t=>r*(1.467-.84*t+.112*Math.sin(6.51*t))*
    (.021+.979*smooth(t,.028,.391))*(1-.97*smooth(t,.896,1)),
    (u,t,p)=>{
      const under=smooth(-(p.y-at(t*1.29-.196).y),.02,.105)
      const streak=cow?smooth(Math.sin(u*9+t*5),.31,.45):under*.64
      return mix(col(t),milk,streak)
    },34,31,1.08,axisZ)
  b.weight(neck)
  const tangent=rise.clone().normalize(),high=v(-tangent.y,tangent.x,0)
  if(!wool){
    // Longer guard hair at the throat, shorter and finer near the cheek.
    const rng=random(cow?1329:456)
    for(let i=0;i<(b.fine?167:b.near?38:9);i++){
      const t=rng(.14,.921),angle=i*2.39996+.118*Math.sin(i)
      const normal=high.clone().multiplyScalar(.96*Math.cos(angle)).add(v(0,0,Math.sin(angle)))
      const u=(t+.196)/1.29
      const root=at(t).addScaledVector(normal,r*(1.46-.84*u+.103*Math.sin(6.51*u)))
      const length=(1-t*.37)*(a.stag?.072:.049)
      const end=root.clone().addScaledVector(tangent,-length).addScaledVector(normal,a.stag?.014:.006)
      const bow=root.clone().lerp(end,.68).addScaledVector(normal,.004)
      const c=mix(col(u),milk,.514*smooth(-Math.cos(angle),.23,.75))
      if((!cow&&!mule)||Math.cos(angle)<-.63)lock(b,root,bow,end,rng(.006,.011),shade(c,.934),shade(c,1.049),
        normal.clone().cross(tangent),1.25,5)
    }
  }
  if(mule){
    b.tube(t=>at(t).addScaledVector(high,r*(1.471-.841*t)),t=>.048*(.217+.783*Math.sin(t*Math.PI)),
      ink,16,22,.441,axisZ)
    for(let i=0;i<(b.fine?89:28);i++){
      const t=i/(b.fine?89:28)
      const root=at(t).addScaledVector(high,r*(1.194-.676*t))
      lock(b,root,root.clone().addScaledVector(high,.074),root.clone().addScaledVector(high,.136+.017*Math.sin(i*18))
        .addScaledVector(tangent,-.043).add(v(0,0,.026*Math.sin(t*64))),
        b.fine?.024:.036,ink,i%3===0?0x906e51:0x4c3431,axisZ,.94)
    }
  }else if(wool||a.stag){
    const rng=random(1184)
    for(let i=0;i<(b.fine?89:25);i++){
      const t=rng(.068,.92),angle=i*2.39996
      const p=at(t).addScaledVector(high,Math.cos(angle)*r*(1.26-.58*t))
      p.z+=r*Math.sin(angle)*(1.27-.542*t)
      if(wool)b.oval(p.x,p.y,p.z,.042,.049,.043,tintWool(base,i),11,7)
      else if(Math.cos(angle)<.11)lock(b,p,p.clone().add(v(.016,-.038,0)),p.clone().add(v(-.029,-.094,0)),
        .023,0x743c26,0xa37252)
    }
  }
}

const tintWool=(c:number,i:number)=>shade(c,.949+.078*Math.sin(i*312))
function portrait(b:Anatomy,a:Breed){
  const {skull,scale:k,deer,mule,cow,wool,face,young}=a
  const p=(u:number,y:number,z=0)=>skull.clone().add(v(u*k,y*k,z*k))
  const length=mule?.436:deer?.323:cow?.374:wool?.292:.33
  const slope=mule?.191:cow?.162:deer?.111:.131
  const w=(deer?.825:1)*(young?1.071:1)
  const tip=p(length,-slope)
  const rows=[
    [-.123,.013,.012,.014],[-.098,.091,.092,.017],[-.014,.133,.137,.018],
    [.071,.142,.139,.009],[.134,.129,.124,-.012],
    [length*.657,.101,.092,-slope*.54],[length*.821,.073,.078,-slope*.822],
    [length*.937,.059,.068,-slope*.941],[length,.021,.022,-slope]
  ]
  const head=surface(rows.map(([x,d,r,y])=>[skull.x+x*k,k*d*w,k*r*w,skull.y+y*k]))
  b.part('head')
  head.dress(b,q=>{
    const muzzle=smooth(q.x,tip.x-.183*k,tip.x-.046*k)
    const eye=bell((q.x-skull.x-.121*k)/(.084*k),(q.y-skull.y-.014*k)/(.052*k))
    const cheek=smooth(skull.y-q.y,.046*k,.128*k)
    const blaze=cow?1-smooth(Math.abs(q.z/k)+.017*Math.sin(q.x*51),.031,.076):0
    const light=deer?Math.max(muzzle*.766,cheek*.92):mule?Math.max(muzzle,.387*cheek):cow?Math.max(blaze,muzzle):muzzle*.27
    const col=mix(face,milk,light)
    return shade(mix(col,0x56352c,.497*eye),.977+.033*fibre(q))
  },44,5)
  const radius=cow?.106:mule?.092:deer?.067:.072
  const nasal=mule?0x655350:cow?0xd98578:deer?0x2a2024:a.ram?0x34232a:0xbf706a
  const cy=tip.y+.012*k,cx=tip.x-.007*k
  b.oval(cx,cy,0,.81*radius*k,.683*radius*k,radius*k,
    (_u,t)=>shade(nasal,.718+.346*t),32,18,-.249)
  const jaw=p(.078,-.059)
  b.joint('jaw','head',jaw)
  b.oval(skull.x+k*length*.519,skull.y-k*(slope*.626+.073),0,
    k*length*.526,k*.071*w,k*.086*w,mix(face,milk,.58),28,16,-Math.atan(slope*.83/length))
  b.oval(cx-.013*k,cy-k*radius*.686,0,k*radius*.686,k*radius*.367,k*radius*.754,
    cow?0xcd7468:deer?pearl:mix(face,milk,.49),22,14,-.262)
  for(const s of sides){
    b.part('head')
    b.oval(cx+k*radius*.582,cy+k*.015,s*k*radius*.547,
      k*radius*.138,k*radius*.225,k*radius*.274,black,16,11,-.39,s*.17,-s*.59)
    if(b.near){
      b.tube(t=>v(cx+k*radius*(.635-.44*t),cy+k*radius*(.061+.441*Math.sin(t*2.83)),
        s*k*radius*(.37+.49*t)),t=>k*(.006-.003*t),mix(nasal,milk,.287),6,10)
      for(let i=0;i<5;i++){
        const origin=v(cx-k*(.016+.014*(i%3)),cy-k*radius*.147,s*k*radius*.981)
        b.tube(t=>origin.clone().add(v(k*t*(.041+.01*i),k*(t*(i-2)*.012-.02*t*t),s*k*t*.045)),
          t=>k*(.0016-.00145*t),mix(nasal,milk,.477),4,4)
      }
    }
    b.joint('lip'+s,'head',v(cx,cy-k*radius*.488,s*k*radius*.243))
    b.tube(t=>v(cx+k*radius*(.538-1.621*t),cy-k*radius*(.477+.172*Math.sin(t*3.1)),s*k*radius*(.271+.62*Math.sin(2.37*t))),
      t=>k*(.003+.003*Math.sin(t*3.14)),0x4a2d32,7,13)
    const earStart=p(-.038,.106*w,s*.095*w)
    const earEnd=mule?p(-.157,.478,s*.214):wool?p(-.134,.119,s*.369):
      deer?p(-.168,.288,s*.283):p(-.139,.091,s*.385)
    pinna(b,s,{root:earStart,tip:earEnd,w:k*(mule?.069:.082),c:face,inside:deer?0xd69d7f:0xd38c7d,
      rim:deer?0x633822:mule?0x54382f:face,point:mule?.588:.731,turn:wool||cow?.03:.447,down:wool||cow})
    if(cow||a.ram)horn(b,a,s)
    if(a.stag)antler(b,a,s)
  }
  const eye=p(.114,.022*w)
  eyes(b,eye.x,eye.y,head.side(eye.x,eye.y)*.994,k*(young?.032:.0268),
    {iris:deer?0x854823:mule?0x895335:0xb76f29,lid:mix(face,ink,.471).getHex(),
      pupil:deer?'round':'bar',brow:deer?flax:face,lash:ink,wide:deer?1.154:1.248,yaw:.34})
  b.part('head')
  if(wool){
    for(let i=0;i<(b.fine?43:16);i++){
      const u=i*2.39997,r=.119*Math.sqrt((i+.41)/(b.fine?43:16))
      const q=p(.012+r*Math.cos(u),.152*w-.071*r/.117+.028*Math.sin(i),r*Math.sin(u))
      b.oval(q.x,q.y,q.z,.058*k,.051*k,.054*k,tintWool(a.base,i),13,9,-.35)
    }
  }else if(mule||cow){
    for(let i=0;i<(b.fine?28:11);i++){
      const q=(i/(b.fine?28:11)-.5)
      lock(b,p(-.034,.137,q*.136),p(.032,.219,q*.211),p(.129+.013*Math.sin(i*18),.131-.043*q,q*.16-.045),
        .017,mule?ink:a.face,mule?0x775042:0xefbb79,axisZ,.96)
    }
  }
  return {length,slope,radius}
}

function horn(b:Anatomy,a:Breed,s:number){
  b.part('head')
  const k=a.scale,origin=a.skull.clone().add(v(-.042,.102,s*.094).multiplyScalar(k))
  if(a.cow){
    b.tube(t=>origin.clone().add(v(-.046*t+.061*t*t,.178*t**2+.031*t,s*.18*t).multiplyScalar(k)),
      t=>k*(.05-.049*t**1.25),(_u,t)=>mix(0xf6d9a6,0x64433a,smooth(t,.69,.97)),16,19)
    return
  }
  const curl=(t:number)=>{
    const u=t*4.92
    return origin.clone().add(v(-.142*Math.sin(u),.108*(Math.cos(u)-1),s*(.074+.15*t)).multiplyScalar(k))
  }
  b.tube(curl,t=>k*(.065-.064*t**1.19)*(.957+.043*Math.cos(183*t)),
    (_u,t)=>shade(mix(0xa7724b,0xfbe9c3,t),.905+.091*Math.sin(t*183)),17,66)
}

function antler(b:Anatomy,a:Breed,s:number){
  const root=a.skull.clone().add(v(-.044,.111,s*.075))
  const path=(x:number,y:number,z:number)=>root.clone().add(v(x,y,s*z))
  const beam=(t:number)=>path(-.306*t*t,.631*t,.281*Math.sin(2.11*t)+.079*t)
  b.part('head')
  const candle=(_u:number,t:number,p:Vec)=>shade(mix(0x865131,0xffe6b1,t**1.539),.97+.052*fibre(p))
  b.tube(beam,t=>.038-.035*t**3,candle,21,31)
  for(let i=0;i<5;i++){
    const t=.019+i*.019
    const p=beam(t)
    b.oval(p.x,p.y,p.z,.046,.017,.041,shade(0x966345,1+.126*Math.sin(i*42)),16,9)
  }
  // Fallow deer have a palm with distinct fingers above the two lower tines.
  b.tube(t=>beam(.466+t*.528),t=>.024*Math.sin(.28+t*2.78),
    candle,24,28,3.98,v(1,.4,0))
  for(let i=0;i<7;i++){
    const u=[.168,.343,.584,.718,.802,.879,.94][i]
    const start=beam(u)
    const sign=i===0||i===1||i%2===0?1:-1
    const reach=sign*(i===0?.172:i===1?.193:.126)
    const high=i===0?.112:i===1?.158:.146-.008*i
    b.tube(t=>start.clone().add(v(reach*(t*.63+.37*Math.sin(1.92*t)),high*t**1.31,s*.037*t)),
      t=>(i<2?.023:.026)*(.999-.98*t**1.52),candle,12,17)
  }
}

function tail(b:Anatomy,a:Breed){
  const {half:h,top:y,mass:d,wool,mule,cow,deer}=a
  const root=v(-h*.91,y+.527*d,0),length=cow?.689:mule?.578:deer?.197:.177
  const curve=(t:number)=>root.clone().add(v(-length*(.198*t+.179*Math.sin(t*3.02)),-length*t,0))
  b.joint('tail','body',root)
  b.joint('switch','tail',curve(.553))
  b.blend('tail','switch',(_,_u,t)=>smooth(t,.34,.81))
  if(deer||wool){
    b.tube(curve,t=>.056*(.096+Math.sin(Math.PI*t**.756)),
      (u,t)=>deer?mix(milk,ink,(.51-.49*Math.cos(TAU*u))**2*smooth(t,.04,.65)):a.base,18,16,1.36,axisZ)
  }else{
    b.tube(curve,t=>.029-.015*t,(_u,t)=>mix(a.base,ink,t*.67),16,21)
    b.part('switch')
    const n=b.fine?34:10
    for(let i=0;i<n;i++){
      const a=i*2.39996
      const root=curve(mule?.36:.74)
      const mid=curve(.949).add(v(.036*Math.sin(a),0,.036*Math.cos(a)))
      const tip=curve(1).add(v(.055*Math.sin(a),-.09+.041*Math.cos(i),.046*Math.cos(a)))
      lock(b,root,mid,tip,b.fine?.019:.031,ink,i%3?0x37232a:0x9d6943,axisZ,.69)
    }
  }
  b.actions.push((j,m)=>{
    const swish=interval(m.t,8.35,1.8,3.6,.47)+.84*interval(m.t,13.8,6.11,8.33,.68)
    j.get('tail')!.rotation.set(.105*Math.sin(m.t*2.32)+.64*swish*Math.sin(m.t*6.37),
      .221*m.walk*Math.sin(m.phase),-.036-.129*m.walk-(deer?.774:.277)*swish)
    j.get('switch')!.rotation.set(.114*Math.sin(m.t*2.32-.8)+.496*swish*Math.sin(m.t*6.37-1.05),.089*Math.sin(m.t),.026)
  })
}
function bellCollar(b:Anatomy,a:Breed){
  const origin=a.pivot.clone().lerp(a.skull,.494)
  const tangent=a.skull.clone().sub(a.pivot).normalize()
  const up=v(-tangent.y,tangent.x,0)
  const loop=(t:number)=>origin.clone().addScaledVector(up,.231*Math.cos(t*TAU)).add(v(0,0,.224*Math.sin(t*TAU)))
  b.part('neck')
  b.tube(loop,.0136,0x317875,11,45,2.52,tangent)
  if(b.near)for(const s of sides)b.tube(t=>loop(t).addScaledVector(tangent,.023*s),.004,0xfcc96c,5,39)
  const p=loop(.5)
  b.joint('brass','neck',p)
  b.ring([
    [p.y-.132,.059,.054,p.x],[p.y-.119,.063,.056,p.x],[p.y-.104,.055,.05,p.x],
    [p.y-.037,.04,.039,p.x],[p.y-.018,.033,.031,p.x],[p.y-.008,.005,.006,p.x]
  ],(u,t)=>shade(t<.184?0xf9df82:0xd08b2b,.86+.18*Math.cos(23*u)),22,3)
  b.oval(p.x,p.y-.134,0,.019,.027,.02,0x56352a)
  b.actions.push((j,m)=>{
    const bell=j.get('brass')!
    bell.rotation.z=-j.get('neck')!.rotation.z*.72+.16*Math.sin(m.phase*2)*m.walk-.066*m.breath
    bell.rotation.x=.13*Math.sin(m.t*2.7)
  })
}

export function pasture(b:Anatomy){
  const a=breed(b.key)
  const {wool,mule,cow,deer,top,half,width,skull,pivot,scale:k}=a
  const rest=v(0,top,0)
  b.joint('body',undefined,rest)
  b.joint('neck','body',pivot)
  b.joint('head','neck',skull)
  hide(b,a);shoulders(b,a)
  const {length,slope,radius}=portrait(b,a)
  const neck=skull.clone().sub(pivot)
  const incline=Math.atan2(neck.y,neck.x)
  const reach=neck.length()
  b.actions.unshift((j,m)=>{
    const {t,walk,breath}=m
    const action=Math.max(interval(t,17.74,.65,6.17,1.27),interval(t,23.71,12.41,16.33,1.44))
    const graze=action*(1-m.notice)*(1-smooth(walk,0,.237))*(1-smooth(m.turn,0,.23))
    const chew=(.68+.32*Math.sin(t*1.526))*Math.sin(t*8.46)
    const hold=1-graze
    const body=j.get('body')!,head=j.get('head')!,n=j.get('neck')!
    body.position.y+=.0047*breath+.012*walk*Math.sin(m.phase*2)-.018*graze
    body.rotation.z=.008*breath-.087*graze+.015*walk*Math.sin(m.phase)
    body.rotation.x=.013*Math.sin(t*.91)+.024*walk*Math.sin(m.phase)
    const at=pivot.clone().sub(rest).applyQuaternion(body.quaternion).add(body.position)
    // Project the muzzle onto the turf. Aiming at the end of the jaw
    // rather than the skull keeps different breeds at the same bite height.
    const tip=-.68+.029*chew
    const pad=k*(slope*Math.cos(tip)-length*Math.sin(tip)+radius*.829)
    const wanted=(cow||mule?.014:.018)+.009*chew+pad-at.y
    const deep=Math.asin(Math.max(-.998,Math.min(.919,wanted/reach)))-incline-body.rotation.z
    n.rotation.z=lerp(.044*breath+.049*walk*Math.sin(m.phase+.2)+.087*m.listen+.148*m.rise,deep,graze)
    n.rotation.y=.183*m.glance*hold+.088*graze*Math.sin(t*1.67)
    head.rotation.z=lerp(.061*Math.cos(t*.919)+.047*m.listen-.071*walk,tip-n.rotation.z-body.rotation.z,graze)
    head.rotation.y=.374*m.glance*hold+.031*Math.sin(t*1.288)
    head.rotation.x=.105*Math.sin(t*1.031)*hold
    const jaw=j.get('jaw')!
    jaw.rotation.z=-.017-(.059+.028*chew)*(.51+.49*chew)*(.45+.55*graze)
    jaw.position.y+=graze*(cow||mule?.012:.007)
    jaw.position.z+=.004*chew
    for(const s of sides)j.get('lip'+s)!.position.y+=.0033*chew*s
  })
  tail(b,a)
  if(cow)bellCollar(b,a)
  const size=deer?(a.fawn?.076:.098):cow?.133:mule?.115:.088
  for(const s of sides)for(const front of [true,false]){
    const x=half*(front?.579:-.622)
    const r=a.foot
    leg(b,{front,side:s,start:v(x,top,s*width*.64),foot:v(x+(front?.012:-.014)+s*.014,r*.878,s*width*.719),
      mass:size*(front?.957:1.168),ankle:r*.587,sole:mule?'hoof':'cloven',fur:wool?a.face:a.base,
      sock:cow?milk:mule?0xd4c0a6:deer?0xe2b587:mix(a.face,ink,.18),nail:a.hoof,
      sockHeight:cow?.41+.073*s:mule?.532:deer?.287:.33,toe:r,step:.255})
  }
}
