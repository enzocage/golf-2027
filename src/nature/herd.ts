import { Bones, sides, eyes, curve, petal, nose, milk, chalk, rose, night } from './animal.ts'
import { v, random, tint } from '../world/geometry.ts'

export function pasture(key:string,a:Bones){
  const sheep=key==='sheep'||key==='lamb', young=key==='lamb'||key==='fallow-fawn'
  const ass=key==='donkey', cow=key==='cow', deer=key.startsWith('fallow')
  if(!sheep&&!ass&&!deer&&!cow)return false
  const stag=key==='fallow-stag'
  a.gait='graze'
  const b=a.body
  const coat=ass?0x948580:cow?chalk:deer?(stag?0xba6c3e:young?0xe39652:0xd38956):young?0xfff7db:0xf7e5cd
  const face=ass?0xb3a29b:deer?coat:cow?0xb65a36:young?0xd89e74:0x684d4b
  const shade=deer?0x854132:cow?0x92442e:ass?0x52444a:0x684a49
  const limb=deer?0xaf6845:ass?0x836f66:sheep?face:milk
  const height=deer?(young?.61:.79):ass?.76:cow?.74:young?.42:.50
  const w=cow?.324:ass?.25:sheep?.268:.222, l=cow?.66:sheep?.452:ass?.59:young?.431:.545
  const r=cow?.376:ass?.313:sheep?.274:young?.188:.246
  b.blob(0,height,0,l,r,w,coat,2,.29,.035)
  b.blob(-.68*l,height+r*.04,0,l*.435,.98*r,w*.91,coat,1,.28)
  b.blob(.61*l,height,0,l*.45,r*.97,w*.92,coat,1,.4)
  if(deer||ass)b.blob(.25*l,height-.56*r,0,l*.6,.5*r,.81*w,deer?0xffdcaa:0xf0d8c6,1)
  if(sheep){
    const rng=random(young?89:36)
    for(let i=0;i<36;i++){
      const a=i*2.399,k=i/18-1
      const d=Math.sqrt(1-k*k)
      const sz=rng(.093,.14)*(young?.83:1)
      b.blob(k*l*.94,height+r*.811*d*Math.sin(a),w*.81*d*Math.cos(a),
        sz*1.12,sz,sz,tint(coat,rng(.91,1.08)),1,.29)
    }
  }else if(cow){
    for(const s of sides){
      b.blob(-.28,height+.098,.178*s,.28,.272,.151,face,1,.45,-.27)
      b.blob(.319,height-.026,.214*s,.209,.191,.128,0xca7044,1,.34,-.38)
      b.blob(.085,height+.235,.133*s,.119,.122,.091,face,1)
    }
    b.blob(-.31,height-.27,0,.202,.16,.164,0xf5b090)
  }else if(deer){
    b.blob(-.92*l,height+.035,0,.131,.17,.162,milk,1)
    for(const s of sides)for(let i=0;i<(stag?8:17);i++){
      const x=-.82+i%6*.294+(i%3)*.039,y=.62-Math.floor(i/6)*.28
      const z=w*Math.sqrt(Math.max(.07,1-x*x-y*y))
      const q=young?.025:.031
      b.blob(x*l,height+y*r,z*s,q,q*.74,q,milk,0)
    }
  }else{
    b.blob(.04,height+r*.91,0,.496,.05,.077,shade,1)
    for(const s of sides)b.blob(.32,height+.153,.15*s,.035,.157,.082,shade,1,.42,.18)
  }
  for(const s of sides)for(const f of sides){
    const x=f*l*.646,z=w*.56*s
    const ankle=height*.14, knee=height*.455
    const thick=deer?.047:sheep?.059:cow?.086:.064
    const m=a.leg(s,f===1,x,height*.91,w*.56)
    const lean=-.07*f+(s===1?.018:-.009)
    m.blob(x,height*.864,z,thick*1.98,height*.3,thick*1.46,coat,1,.42,.17*f)
    m.rod(v(x,height*.85,z),v(x+lean,knee,z),thick*1.41,thick*.72,limb,7)
    m.blob(x+lean,knee,z,thick*.85,thick,thick*.86,limb,0)
    m.rod(v(x+lean,knee,z),v(x+lean*.52,ankle*.63,z),thick*.77,thick*.606,ass||cow?milk:limb,7)
    m.rod(v(x+lean*.52,ankle,z),v(x+lean*.52+.019,0,z),thick*.717,thick*1.04,nose,7)
  }
  const tail=a.part('tail',-l,height+.06)
  if(ass||cow){
    curve(tail,[[-l*.88,height+.08,0,.037],[-l*1.15,height+.01,0,.036],
      [-l*1.18,.43,.037,.022],[-l*1.24,.282,.045,.026]],coat)
    tail.blob(-l*1.26,.261,.046,.054,.143,.048,shade,1,.3,-.24)
  }else tail.blob(-l*1.09,height+.081,0,.116,.067,.067,sheep?coat:milk,1,.23,deer?-.49:.67)
  const base=l*.60
  const d=deer?(young?.294:.398):ass?.416:cow?.42:.268
  const fx=base+d,fy=height+(deer?(young?.413:.537):ass?.402:cow?.255:.262)
  const neck=a.part('neck',base,height)
  neck.rod(v(base,height,0),v(fx-.037,fy,0),w*.95,w*.61,coat,10)
  neck.blob(fx-.103,fy-.135,0,w*.71,w*1.03,w*.63,coat,1,.33,-.46)
  if(ass)for(let j=0;j<8;j++){
    const u=j/8
    neck.blob(base-.09+u*.36,height+.223+u*.367,0,.062,.105,.05,shade,0,.28,-.43)
  }
  if(cow){
    neck.rod(v(fx-.212,fy-.111,0),v(fx-.145,fy-.061,0),.245,.232,0x33797d,12)
    neck.post(fx+.005,fy-.367,0,.139,.11,.053,0xffb03d,8)
    neck.blob(fx+.005,fy-.379,0,.037,.036,.034,shade,0)
  }
  const head=a.part('head',fx,fy,0,'neck')
  const k=cow?1.26:ass?1.12:young?.88:deer?.908:1
  const X=(x:number)=>fx+x*k,Y=(y:number)=>fy+y*k
  head.blob(fx,fy,0,.19*k,.176*k,.164*k,face,2,.37,-.43)
  const snout=ass?.273:cow?.205:deer?.202:.176
  const m=deer?.086:cow?.161:ass?.142:.11
  head.blob(X(snout*.61),Y(-.057),0,snout*k,m*k,m*k,face,1,.3,-.44)
  head.blob(X(snout),Y(-.111),0,m*k,m*k,m*k*1.106,cow?0xffaf92:deer?milk:ass?0xf9dfbf:young?milk:0x9e7c68,1,.35,-.28)
  if(!cow&&!ass)head.blob(X(snout+m*.87),Y(-.098),0,.049*k,.04*k,.053*k,nose,1,.23,-.27)
  for(const s of sides){
    if(cow||ass)head.blob(X(snout+m*.78),Y(-.095),m*.55*k*s,.021*k,.027*k,.023*k,nose,1)
    const ear=a.ear(s,X(-.075),Y(.095),.098*k)
    if(ass||deer){
      const tip=ass?v(X(-.172),Y(.516),.219*s):v(X(-.235),Y(.298),.337*s)
      const start=v(X(-.078),Y(.085),.108*s)
      petal(ear,start,tip,.097*k,.07*k,face)
      petal(ear,start.lerp(tip,.13).add(v(.045,0,0)),tip.add(v(.01,-.039,0)),.063,.043,rose)
    }else{
      ear.blob(X(-.02),Y(.063),.216*k*s,.079*k,.051*k,.155*k,face,1,.35,-.4)
      ear.blob(X(.02),Y(.06),.239*k*s,.037*k,.036*k,.111*k,rose,1)
    }
    if(cow)curve(head,[[X(-.05),Y(.14),.09*s,.066],[X(-.12),Y(.186),.207*s,.046],[X(-.102),Y(.291),.254*s,.006]],0xf8dba9)
    if(stag){
      const stem=0x8e573f,antler=0xdeae76
      curve(head,[[fx-.046,fy+.11,.069*s,.041],[fx-.18,fy+.249,.134*s,.034],
        [fx-.303,fy+.43,.293*s,.032],[fx-.415,fy+.645,.385*s,.009]],stem)
      for(let j=0;j<3;j++){
        const x=fx-.166-.054*j,y=fy+.26+.078*j,z=(.157+.064*j)*s
        curve(head,[[x,y,z,.027],[x+.026,y+.095,z+.029*s,.022],[x+.072,y+.156+j*.049,z+.062*s,.004]],antler)
      }
    }
  }
  eyes(head,X(.089),Y(.047),.136*k,.033*k,deer?milk:undefined)
  if(sheep)for(let j=-2;j<=2;j++){
    head.blob(X(-.03),Y(.149-.018*j*j),j*.067*k,.128*k,.083*k,.082*k,coat,1,.27)
  }
  if(cow)head.blob(fx+.068,fy+.101,0,.111,.134,.086,milk,1,.21,-.57)
  if(ass)head.blob(fx,fy+.163,0,.112,.113,.09,shade,1,.31,-.27)
  return true
}
export function pets(key:string,a:Bones){
  const cat=key==='tabby', dog=key==='dog'
  if(!cat&&!dog)return false
  const b=a.body
  const fur=dog?0x4b4450:0xed963a, shade=cat?0xb05b27:0x313243
  const h=dog?.48:.31, w=dog?.171:.119,l=dog?.395:.281
  b.blob(0,h,0,l,.96*w,w,fur,2,.41,.091)
  b.blob(.72*l,h+.051,0,w*1.12,w*1.3,w,milk,1,.4,-.23)
  if(cat)for(let j=0;j<4;j++)b.blob(-.158+.078*j,h+.045,0,.026,.097,.12,shade,1,.29,.26)
  if(dog){
    b.blob(-.225,h-.01,0,.196,.168,.17,shade,1,.43)
    for(let i=0;i<5;i++){
      const z=(i-2)*.068
      b.rod(v(.341,h+.116,z),v(.359,h-.184+z*z*4,z),.083,.004,chalk,5)
    }
  }
  for(const s of sides)for(const f of sides){
    const x=f*l*.63,z=w*.546*s
    const m=a.leg(s,f===1,x,h,w*.546)
    const lean=-.057*f, r=dog?.05:.034
    m.blob(x,h*.84,z,r*1.85,h*.38,r*1.37,f<0?fur:milk,1,.27,.15*f)
    m.rod(v(x,h*.83,z),v(x+lean,h*.422,z),r*1.19,r*.861,f<0?fur:milk)
    m.rod(v(x+lean,h*.422,z),v(x+lean*.49,r,z),r*.917,r*.765,milk)
    m.blob(x+lean*.49+.022,r*.86,z,r*1.61,r,r*1.19,chalk,1)
  }
  const tail=a.part('tail',-l*.8,h)
  if(cat){
    curve(tail,[[-.195,h,0,.051],[-.385,h+.049,0,.047],[-.446,h+.181,0,.041],[-.431,h+.336,.02,.048]],fur)
    tail.blob(-.431,h+.316,.019,.053,.041,.046,shade,1)
    curve(tail,[[-.431,h+.336,.02,.048],[-.46,h+.418,.03,.046],[-.518,h+.456,.045,.02]],milk)
  }else{
    tail.blob(-.48,h+.091,0,.235,.085,.081,shade,1,.26,-.559)
    tail.blob(-.663,h+.204,0,.145,.081,.068,milk,1,.3,-.438)
  }
  const x=.85*l, y=h+.196
  const m=a.part('head',x-.03,y-.11)
  const k=dog?1:.784
  m.blob(x,y,0,.172*k,.161*k,.174*k,fur,2,.312)
  m.blob(x+.124*k,y-.05*k,0,.136*k,.102*k,.138*k,milk,1,.32,-.05)
  for(const s of sides){
    const e=a.ear(s,x-.074*k,y+.079*k,.092*k)
    const at=v(x-.014*k,y+.108*k,.096*k*s)
    const top=v(x-(dog?.107:.072)*k,y+(dog?.237:.27)*k,.167*k*s)
    e.rod(at,top,.094*k,.009,shade,5)
    if(dog){
      e.rod(top,v(x+.082,y+.075,.204*s),.053,.052,shade,5)
      e.blob(x+.077,y+.084,.198*s,.055,.063,.029,shade,0)
      m.blob(x+.087,y+.017,.124*s,.081,.091,.058,shade,1)
      m.blob(x+.125,y+.081,.143*s,.043,.023,.021,0xd99051,1)
    }else{
      e.tri(v(x+.044*k,y+.156*k,.077*k*s),v(x+.041*k,y+.136*k,.161*k*s),top.clone().add(v(.011,-.014,0)),rose)
      for(let j=0;j<3;j++)
        m.rod(v(x+.166*k,y-.04*k-j*.025,.077*s),v(x+.23*k,y-.11*j*.39,.251*s),.005,.0015,0xffe6b5,4)
      m.blob(x-.018,y-.02,.13*s,.035,.01,.009,shade,0)
    }
  }
  eyes(m,x+.133*k,y+.026*k,(dog?.137:.108)*k,.033*k,cat?0x83a44c:undefined)
  m.blob(x+.213*k,y-.047*k,0,.075*k,.061*k,.092*k,milk,1)
  m.blob(x+.271*k,y-.038*k,0,.035*k,.03*k,.045*k,cat?rose:night,1)
  if(dog){
    m.blob(x+.136,y+.058,0,.035,.098,.052,chalk,1,.44,.33)
    m.blob(x+.227,y-.109,0,.059,.022,.065,nose,1)
    m.blob(x+.24,y-.134,0,.036,.049,.043,0xf19386,1)
    b.post(x-.054,h+.03,0,.067,.182,.174,0x217e8c,10)
    b.blob(x+.117,h+.017,0,.019,.046,.039,0xffba39,1)
  }else m.blob(x+.026,y+.116,0,.04,.021,.022,shade,1)
  return true
}
