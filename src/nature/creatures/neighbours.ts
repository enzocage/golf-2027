import { v, smooth, TAU, random, lerp } from '../../world/geometry.ts'
import { mix, shade } from '../../world/golf/sculpt.ts'
import { fibre, lock, surface } from '../../world/caddie/coat.ts'
import { Anatomy, axisZ, interval, sides } from './rig.ts'
import { eyes, pinna, pearl, black } from './expression.ts'
import { leg } from './limbs.ts'

export const neighbours=['dog','tabby','bunny','hare','squirrel','hedgehog']
const milk=0xffeed9,dark=0x39212a,flax=0xf8c983
function make(key:string) {
  const dog=key==='dog',cat=key==='tabby',rabbit=key==='bunny',hare=key==='hare'
  const red=key==='squirrel',hog=key==='hedgehog',hop=rabbit||hare
  const h=dog?.463:cat?.379:hare?.339:rabbit?.292:red?.186:.351
  const y=dog?.481:cat?.377:hare?.324:rabbit?.252:red?.324:.209
  const d=dog?.193:cat?.133:hare?.173:rabbit?.185:red?.177:.165
  const w=d*(dog?.87:cat?.855:hop?.891:red?.793:1.074)
  const base=dog?0x3c3540:cat?0xeb8b39:hare?0xab7143:rabbit?0xfff9f0:red?0xcc5824:0x9d6947
  const mark=dog?0xcb7037:cat?0x9a4325:hare?0x542d22:rabbit?0xc68a7a:red?0x8c331d:0x47312a
  const neck=v(h*.559,y+(red?.643:.17)*d,0)
  const head=v(h*(hop?.978:hog?.971:red?.816:.956),y+(red?1.538:dog?1.03:cat?.979:hop?.892:-.021)*d,0)
  const k=dog?1.135:cat?.984:hog?.781:red?.826:hare?.968:.947
  const snout=dog?.345:cat?.174:red?.212:hog?.281:hare?.238:.191
  return {key,dog,cat,rabbit,hare,red,hog,hop,h,y,d,w,base,mark,neck,head,k,snout}
}
type Fur=ReturnType<typeof make>

function mantle(b:Anatomy,a:Fur) {
  const {h,y,d,w,dog,cat,hog,red,hop,base,mark,head,neck}=a
  const center=(x:number)=>y+(red?x*.926:hop?.014-.071*x:.047*x)
  const skin=surface([
    [-h,d*.069,w*.035,center(-h)],[-.91*h,d*.628,w*.63,center(-.91*h)],
    [-.72*h,d*.919,w*.946,center(-.72*h)],[-.5*h,d*1.028,w*1.021,center(-.5*h)],
    [-.194*h,d*(hog||hop?1.118:.937),w*.979,center(-.194*h)-.01],
    [.194*h,d*1.04,w*.974,center(.194*h)],[.493*h,d*.998,w,center(.493*h)],
    [.73*h,d*.822,w*.848,center(.73*h)],[.91*h,d*.516,w*.567,center(.91*h)],
    [h,.012,.013,center(h)]
  ])
  const trunk=b.index('body'),scruff=b.index('neck')
  b.weight(p=>[trunk,scruff,.351*smooth(p.x,h*.629,h)])
  skin.dress(b,(p,_t,angle)=>{
    const u=p.x/h,height=(p.y-center(p.x))/d
    const stripe=(.5+.5*Math.cos(u*22+.962*Math.sin(5*height+u)+.468*Math.sin(angle*5)))**4
    const white=1-smooth(height+.06*Math.sin(u*11),-.644,-.362)
    const col=mix(base,mark,cat?stripe*smooth(height,-.34,.73):.041*fibre(p))
    const bib=dog?smooth(u+.095*Math.sin(angle*3),.473,.598):0
    return shade(mix(col,pearl,Math.max(white,bib)),.96+.094*Math.cos(angle)+.04*fibre(p))
  },44,7)
  const axis=head.clone().sub(neck).normalize(),side=v(-axis.y,axis.x,0)
  const n=dog?.15:red?.117:hog?.114:.121
  const headId=b.index('head')
  b.weight((_,_u,t)=>[scruff,trunk,.837*(1-smooth(t,.028,.427)),headId,.65*smooth(t,.694,1)])
  b.tube(t=>neck.clone().lerp(head,1.31*t-.18),t=>n*(1.145-.354*t)*(.036+.964*smooth(t,0,.19)),
    (_u,t,p)=>mix(dog?milk:base,pearl,smooth(p.x-neck.x,.05,.314)*(1-t)),27,21)
  b.weight(trunk)
  const rng=random(53752)
  if(hog){
    // Pale banded spines follow the dome and lean backwards towards the tail.
    const count=b.fine?1120:b.near?351:112
    const curl=b.index('quills')
    b.weight((p,_u,t)=>[trunk,curl,t*.35*smooth(p.y,.139,.312)])
    for(let i=0;i<count;i++){
      const u=(i+rng())/count,x=(-.989+u*1.802)*h
      const angle=Math.asin(Math.sin(i*2.39996))*1.28
      const q=skin.at(x)
      const normal=v(x/h*.592-.347,Math.cos(angle),Math.sin(angle)).normalize()
      const origin=v(x,q.x+q.d*Math.cos(angle)*.947,q.r*Math.sin(angle)*.943)
      const length=rng(.044,.094),radius=rng(.008,.015)*(b.fine?1:b.near?1.424:1.94)
      const c=rng()<.478?0x5c4235:0x7f533c
      b.tube(t=>origin.clone().addScaledVector(normal,t*length).add(v(-.029*t,.017*t*t,0)),
        t=>radius*(1-.977*t**2),(_u,t)=>t<.49?c:t<.78?0xe1b581:t<.95?dark:milk,7,8)
    }
  }else if(dog||red||hop||cat){
    const count=b.fine?(dog?387:282):b.near?62:17
    for(let i=0;i<count;i++){
      const u=rng(-.906,.804),x=u*h,t=i*2.39996323
      const q=skin.at(x)
      const p=v(x,q.x+q.d*Math.cos(t),q.r*Math.sin(t))
      const dir=v(-.71,Math.cos(t)-.44,Math.sin(t)).normalize()
      const l=rng(.016,dog?.076:cat?.028:.041)
      const c=mix(base,pearl,Math.max(dog?smooth(u,.458,.556):0,1-smooth(Math.cos(t),-.67,-.39)))
      const tip=p.clone().addScaledVector(dir,l).add(v(-l*.16,-l*.17,0))
      const root=p.clone().lerp(v(x,q.x,0),.108)
      if(!cat||Math.cos(t)<-.31)lock(b,root,p.clone().addScaledVector(dir,l*.531),tip,
        l*.212,shade(c,.77),shade(c,1.137),axisZ,.93,6)
    }
  }

  if(dog||cat||hop){
    b.weight(scruff)
    const count=b.fine?182:b.near?61:16
    for(let i=0;i<count;i++){
      const a=i*2.39996323,t=rng(.033,.922)
      const outward=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(axisZ,Math.sin(a))
      const p=neck.clone().lerp(head,t).addScaledVector(outward,n*(1.01-.227*t))
      const tip=p.clone().addScaledVector(outward,rng(.009,dog?.063:.029)).addScaledVector(axis,-.047)
      tip.y-=dog?.051:.015
      const c=dog||Math.cos(a)<-.264?milk:base
      lock(b,p,p.clone().lerp(tip,.53).addScaledVector(outward,.023),tip,rng(.009,.021),shade(c,.899),pearl,outward.clone().cross(axis),1.2,6)
    }
  }
}

function features(b:Anatomy,a:Fur) {
  const {dog,cat,red,hog,rabbit,hare,hop,snout:l,head,k,base,mark}=a
  const at=(x:number,y:number,z=0)=>head.clone().add(v(x*k,y*k,z*k))
  const r=dog?.151:red?.133:cat?.145:hop?.146:.137
  const down=dog?.073:cat?.051:red?.054:hog?.056:.059
  const width=hog?.041:dog?.082:hop?.066:.072
  const sn=at(l,-down)
  const face=surface([
    [-.149,.012,.011,.003],[-.118,.095,.102,.017],[-.064,r*.947,r*.935,.029],
    [.016,r,r,.021],[.079,r*.889,r*.913,.014],
    [l*(cat?.716:.627),width*1.157,width*1.216,-down*.34],
    [l*.828,width*.791,width,-down*.841],[l,width*.596,width*.701,-down],[l+.024,.004,.004,-down]
  ].map(([x,y,z,offset])=>[head.x+x*k,k*y,k*z,head.y+k*offset]))
  b.part('head')
  face.dress(b,p=>{
    const u=(p.x-head.x)/k,y=(p.y-head.y)/k,z=Math.abs(p.z)/k
    const blaze=dog?1-smooth(z+.021*Math.sin(u*28),.018,.043):0
    const cheek=smooth(-y+.012*Math.sin(41*u),.023,.069)
    const mask=dog?smooth(u,.098,.183):hog?smooth(u,.094,.224):0
    const band=(.5+.5*Math.cos(88*z+3*u+.41*Math.cos(33*y)))**4
    const col=cat?mix(base,mark,band*smooth(y,.058,.141)):hog?mix(0xd0a47b,0x56372e,mask):base
    return shade(mix(col,milk,Math.max(cheek,blaze,dog?mask:0)),.936+.062*y/r+.042*fibre(p))
  },46,6)
  const eyeX=dog?.108:cat?.097:hog?.124:hop?.084:.096
  const eyeY=hog?.022:cat?.028:.036
  const eye=at(eyeX,eyeY)
  eyes(b,eye.x,eye.y,face.side(eye.x,eye.y)*.995,k*(cat?.039:hop?.034:hog?.029:dog?.029:.036),
    {iris:cat?0x87aa57:rabbit?0x567aa1:0x9b582d,lid:dog?0x664238:hog?0x604235:mark,
      brow:dog?0xe19a5a:hop?base:mark,yaw:cat?.657:dog?.499:.35,pupil:cat?'slot':'round',deep:1,wide:cat?1.125:.985})
  for(const s of sides){
    b.part('head')
    const muzzle=at(l*.801,-down-.014,s*width*.49)
    if(!hog)b.oval(muzzle.x,muzzle.y,muzzle.z,k*l*(dog?.254:.335),k*width*.718,k*width*.697,milk,20,14,-.144)
    if(dog){
      const p=at(.096,.099,s*.089)
      b.oval(p.x,p.y,p.z,.042,.019,.027,0xe39c61,17,11,.16,0,s*.26)
      const q=at(.089,-.041,s*.109)
      b.oval(q.x,q.y,q.z,.058,.038,.034,0xc17a40,19,10,-.23,-s*.19)
    }
    const root=at(-.048,.116,s*.077)
    const tip=hop?at(hare?-.242:-.143,hare?.597:.493,s*(hare?.244:.159)):
      red?at(-.124,.303,s*.145):dog?at(-.126,s===1?.311:.213,s*(s===1?.196:.297)):
      hog?at(-.057,.193,s*.151):at(-.092,.295,s*.151)
    pinna(b,s,{root,tip,w:k*(hop?.068:cat?.082:hog?.058:.076),c:base,inside:hog?0x945a42:0xe79587,
      rim:hare||red?mark:base,point:cat?.991:hog?.42:.804,turn:hop?.357:.62})
    if(red||hare){
      const count=b.fine?27:6
      for(let i=0;i<count;i++){
        const d=Math.sin(i*13.367)*.036*k
        const base=tip.clone().lerp(root,.137).add(v(d,0,s*d))
        const end=tip.clone().add(v(-.032+d,.041+.034*Math.cos(8*i),s*d*.78))
        lock(b,base,tip,end,.009,mark,red?0x742f19:0x3f241e,axisZ,.777,5)
      }
    }
    if(!hog){
      b.joint('whiskers'+s,'head',muzzle)
      const count=b.near?9:3
      for(let i=0;i<count;i++){
        const p=muzzle.clone().add(v(.016*(i%3),.008*(i%4),s*width*.496))
        const q=i/count-.5
        const len=(cat?.199:dog?.087:.121)*k*(1+.167*Math.sin(i*7))
        const end=p.clone().add(v(len*q,len*q*.686,s*len))
        b.tube(t=>p.clone().lerp(end,t).add(v(.014*Math.sin(t*3.14),.027*Math.sin(t*3.14)+(cat?.027:0)*t,0)),
          t=>k*lerp(.00172,.00022,t),i%4?milk:mark,5,9)
        if(b.near)b.oval(p.x,p.y,p.z,.0029,.003,.003,mark,7,5)
      }
    }
    b.part('head')
    const lip=at(l+.009,-down-.052,0)
    b.tube(t=>lip.clone().add(v(-.115*k*t,.029*k*t**2,s*width*k*(.67*Math.sin(t*2.29)+.361*t))),
      t=>k*(.0034+.002*Math.sin(t*3.1)),dark,6,13)
  }
  const nose=dog?.041:cat?.023:hog?.031:hop?.023:.019
  b.joint('nose','head',sn)
  b.oval(sn.x+k*.009,sn.y+.011*k,0,k*nose,k*nose*.943,k*nose*1.314,
    cat||rabbit?0xe6857e:0x31242d,23,14,-.296)
  if(b.near)for(const s of sides)b.oval(sn.x+k*(.009+nose*.87),sn.y+.018*k,s*nose*k*.514,
    k*nose*.123,k*nose*.162,k*nose*.319,black,11,7)
  const chin=at(l*.671,-down-(hog?.038:.059))
  b.joint('jaw','head',at(.054,-.074))
  b.oval(chin.x,chin.y,0,k*l*.343,k*(hog?.026:.038),k*width*.793,hog?mark:milk,24,14,-.181)
  if(dog){
    b.oval(chin.x+.032,chin.y+.028,0,.104,.026,.067,0x733738,22,12,-.175)
    b.joint('tongue','jaw',chin)
    b.tube(t=>chin.clone().add(v(.062+t*.136,.043-.036*t-.073*t*t,0)),
      t=>.012*(1-.962*smooth(t,.72,1)),(u,t)=>mix(0xa63751,0xff8793,t-.21*Math.max(0,Math.sin(TAU*u))**9),
      19,19,3.8,v(0,0,1))
  }else if(red||hop){
    for(const s of sides)b.oval(sn.x,sn.y-.042*k,s*.007*k,.008*k,.021*k,.007*k,pearl,12,8,.029)
  }
}
function brush(b:Anatomy,a:Fur) {
  const {h,y,d,dog,cat,red,hog,base,mark}=a
  const root=v(-h*.831,y+(red?-.523:.45)*d,0)
  const length=red?.861:cat?.706:dog?.756:hog?.083:.126
  const radius=red?.136:dog?.094:cat?.042:hog?.024:.078
  const curve=(t:number)=>{
    if(red)return root.clone().add(v(-.414*Math.sin(t*2.821)-.065*t,length*(.55*t-.159*Math.sin(t*5.794)+t*.13),-.083*Math.sin(t*4.411)))
    if(cat)return root.clone().add(v(-.197*Math.sin(2.774*t)-.059*Math.cos(8*t)*t,
      length*(t-.076*Math.sin(t*5.7)),.101*t*Math.sin(t*6.283)))
    if(dog)return root.clone().add(v(-length*.771*t,.242*t-.146*Math.sin(4.62*t),.081*t))
    return root.clone().add(v(-length*t,length*t*.616,0))
  }
  const joints=[0,.289,.572,.777].map((t,i)=>b.joint('tail'+i,i===0?'body':'tail'+(i-1),curve(t)))
  const bind=(t:number):[number,number,number]=>{
    const f=t*3.579
    const ix=Math.min(2,Math.floor(f))
    return [joints[ix],joints[ix+1],smooth(f-ix,.22,1)]
  }
  const pigment=(t:number)=>cat?mix(base,mark,t>.916?1:(.5+.5*Math.cos(t*42))**3):
    dog?mix(base,pearl,smooth(t,.654,.81)):red?mix(mark,base,smooth(t,.03,.87)):hog?mark:milk
  b.weight((_p,_u,t)=>bind(t))
  b.tube(curve,t=>radius*(cat?.747+.371*Math.sin(Math.PI*t):.21+.811*Math.sin(Math.PI*t**1.184)**.57)*(1-.983*smooth(t,.921,1)),
    (_u,t)=>pigment(t),29,56)
  if(red||dog||cat){
    const count=b.fine?(red?489:dog?196:61):b.near?51:12
    const rng=random(24789)
    for(let i=0;i<count;i++){
      const t=rng(.056,.968),u=i*2.39996
      const center=curve(t)
      const dir=curve(t+.002).sub(curve(t-.002)).normalize()
      const v1=axisZ.clone().cross(dir).normalize()
      const v2=dir.clone().cross(v1)
      const out=v1.multiplyScalar(Math.sin(u)).addScaledVector(v2,Math.cos(u))
      const weight=cat?.803:.263+.737*Math.sin(t*Math.PI)
      const p=center.clone().addScaledVector(out,radius*.702*weight)
      const end=p.clone().addScaledVector(dir,rng(.733,1.211)*radius).addScaledVector(out,radius*weight*rng(.358,.724))
      const bow=p.clone().lerp(end,.5).addScaledVector(out,radius*.31)
      const light=cat?pigment(t):dog&&t>.604?milk:dog?0x725556:i%3===0?0xffac47:0xf37c31
      b.weight(()=>bind(t))
      lock(b,p,bow,end,radius*rng(.138,.221),pigment(t),light,out.clone().cross(dir),1.167,6)
    }
  }
  b.actions.push((j,m)=>{
    const active=interval(m.t,9.97,1.75,5.63,.8)+.31*m.walk
    for(let i=0;i<4;i++){
      const q=j.get('tail'+i)!
      const slow=Math.sin(m.t*1.83-.767*i)
      const toss=Math.sin(m.t*(dog?8.43:5.7)-i*.519)
      const loose=.12*slow+.108*active*toss
      q.rotation.set(red?.091*slow:cat?loose*.96:0,
        dog?.175*toss*(1+.813*active):loose*.76,-(cat?.095:dog?.057:red?.048:.181)*slow-.046*active*toss)
    }
  })
}

function acorn(b:Anatomy,a:Fur) {
  const center=v(.281,.392,0)
  b.joint('nut','body',center)
  b.oval(center.x,center.y,0,.052,.071,.047,(_u,t)=>mix(0x995829,0xe29b42,t),21,19,-.411)
  b.oval(center.x+.012,center.y-.025,0,.058,.045,.053,0x684331,26,17,-.37)
  if(b.near)for(let i=0;i<46;i++){
    const u=i*.937
    const y=.368-i*.00081
    b.oval(center.x+.012+.053*Math.cos(u),y,.048*Math.sin(u),.009,.008,.009,
      i%3?0x8c512e:0xb67a3d,7,5)
  }
  for(const s of sides){
    const start=v(.085,.379,s*.085),end=v(.264,.399,s*.051)
    b.joint('wrist'+s,'body',end)
    b.blend('body','wrist'+s,(_p,_u,t)=>smooth(t,.05,1))
    b.tube([[start.x,start.y,start.z],[.132,.311,s*.131],[.221,.342,s*.087],[end.x,end.y,end.z]],
      t=>.053-.033*t,(_u,t)=>mix(a.base,flax,t),19,21)
    b.part('wrist'+s)
    b.oval(end.x-.015,end.y-.015,end.z,.043,.027,.02,flax,18,11,.54)
    for(let i=0;i<4;i++){
      const p=end.clone().add(v(i*.008,-.021+.009*i,.009*s))
      b.tube(t=>p.clone().add(v(t*.036,.013*t,-s*.017*t*t)),t=>.008-.006*t,
        (_u,t)=>mix(flax,dark,smooth(t,.78,1)),7,7)
    }
  }
  b.actions.push((j,m)=>{
    const chew=(1-m.notice)*(1-m.walk)*interval(m.t,7.86,.63,4.14,.526)
    const tug=.014*chew*Math.sin(m.t*12.193)+.033*chew
    for(const key of ['nut','wrist1','wrist-1']){
      const q=j.get(key)!
      q.position.y+=tug
      q.rotation.z=.123*chew*Math.sin(m.t*7.68)
    }
  })
}

export function companion(b:Anatomy){
  const a=make(b.key)
  const {h,y,w,dog,cat,hog,red,hop,hare}=a
  const trunk=v(0,y,0)
  b.joint('body',undefined,trunk)
  b.joint('neck','body',a.neck)
  b.joint('head','neck',a.head)
  if(hog)b.joint('quills','body',trunk)
  mantle(b,a);features(b,a);brush(b,a)
  if(red)acorn(b,a)
  if(dog){
    const p=a.neck.clone().lerp(a.head,.47)
    b.part('neck')
    b.tube(t=>v(p.x-.11*Math.cos(TAU*t),p.y+.143*Math.cos(TAU*t),.185*Math.sin(TAU*t)),
      .019,0x36797b,11,39,1.45,v(.67,.74,0))
    b.joint('medal','neck',p.clone().add(v(.11,-.144,0)))
    b.oval(p.x+.117,p.y-.186,0,.013,.047,.044,0xfcc651,23,14)
    b.oval(p.x+.126,p.y-.188,0,.009,.029,.028,0xd78d37,19,12)
  }
  b.actions.unshift((j,m)=>{
    const {t,walk,jump,glance,listen,phase}=m
    const body=j.get('body')!,head=j.get('head')!,n=j.get('neck')!
    const alert=interval(t,10.67,4.96,7.79,.641)
    const sniff=(1-m.notice)*(1-m.turn)*(1-walk)*(red?interval(t,7.86,.63,4.14,.526):interval(t,13.55,.97,4.199,.83))
    const bite=(.48+.52*Math.cos(t*(red?12.193:7.84)))*sniff
    const breath=Math.sin(t*(dog?4.7:hop?4.1:3.18))
    body.position.y+=.004*breath+.009*walk*Math.sin(2*phase)-.022*(m.stride?.crouch??0)-(hog?.004:hop?.016:.026)*sniff
    body.rotation.z=.018*breath+.069*alert-(hog?.018:.112)*sniff+.183*jump*Math.cos(phase)
    body.rotation.y=.048*walk*Math.cos(phase)
    n.rotation.z=lerp(.071*breath+.091*alert,red?-.362:hog?-.091:dog?-.688:cat?-1.071:-.617,sniff)-.117*jump
    n.rotation.y=(red?.164:.227)*glance*(1-sniff)
    head.rotation.z=.081*Math.sin(t*1.72)+.081*listen+.159*m.rise-.152*jump-(red?.141:hog?.041:dog?.113:.216)*sniff
    head.rotation.y=(dog?.526:cat?.459:.364)*glance*(1-.91*sniff)
    head.rotation.x=(dog?.246:.117)*Math.sin(t*1.74)*alert+.041*Math.sin(t*2.25)
    const chew=.039*bite+.019*Math.sin(t*2.28)
    j.get('jaw')!.rotation.z=dog?-.014-(.175+.059*Math.sin(t*8.15)+.068*walk)*(1-sniff):-.028-chew
    j.get('nose')!.position.y+=(hop?.006:.003)*Math.sin(t*15.3)
    if(dog){
      const tongue=j.get('tongue')!
      tongue.rotation.z=.051*Math.sin(t*8.15+.67)+.261*sniff
      tongue.scale.x=1-.734*sniff
      tongue.scale.y=1-.76*sniff
      tongue.position.y+=.018*sniff
      j.get('medal')!.rotation.z=-n.rotation.z+.11*Math.cos(t*3.95)
    }
    if(hog){
      const q=j.get('quills')!
      q.rotation.z=.122*alert+.046*Math.cos(t*4.75)
      q.scale.y=1+.184*alert
    }else for(const s of sides)j.get('whiskers'+s)!.rotation.x=
      s*(.112*Math.sin(8.7*t)+.132*sniff+.071*breath)
  })
  if(cat)b.actions.push((j,{t})=>{
    const alert=interval(t,10.67,4.96,7.79,.641)
    if(alert>.72)for(const s of sides){
      const lid=j.get('lid'+s)!
      lid.scale.y*=1-.569*smooth(alert,.72,1)
    }
  })
  for(const s of sides)for(const front of [true,false]){
    if(front&&red)continue
    const x=h*(front?.624:-.537)
    const start=v(x,y+(red?-.059:0),s*w*(hop?.639:.709))
    const toe=dog?.068:cat?.049:hog?.037:hop?.059:.048
    const foot=v(x+(front?.024:hop?.003:-.071)+.013*s,toe*(hop?.571:.761),start.z*1.057)
    leg(b,{front,side:s,start,foot,mass:(dog?.087:cat?.066:hog?.042:.069)*(front?.76:hop?1.64:1.101),
      ankle:toe*.61,sole:red||hog?'toe':hop?'pad':'paw',fur:a.base,sock:hog?dark:pearl,nail:dark,
      sockHeight:hog?.393:dog?.415:hare?.32:.256,toe,step:dog?.21:cat?.179:hog?.081:.13,
      feather:dog?.38:0,tuck:hop?1:.42})
  }
}
