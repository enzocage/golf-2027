import { Bones, sides, eyes, curve, petal, nose, milk, chalk, night } from './animal.ts'
import { v, type Batch, tint, type Paint, random } from '../world/geometry.ts'

const yolk=0xffbe35, tangerine=0xf38832, blue=0x218cb2, peacock=0x1961aa
function plume(b:Batch,x:number,y:number,z:number,r:number,side:number,c:Paint){
  const q=v(x-r*.67,y-r*.24,z+.046*side)
  petal(b,v(x+r*.51,y+.053,z),q,.51*r,.033,c)
  b.rod(v(x,y,z),q,.017,.007,tint(c,.87),4)
}

function feet(a:Bones,h:number,x:number,offset:number,color:number,wide=false,small=false){
  const t=small?.019:.027
  for(const s of sides){
    const l=a.leg(s,true,x,h,offset)
    const p=x+s*.037,z=offset*s,w=x-.045,y=h*.49
    curve(l,[[x,h,z,t*1.1],[w,y,z,t*.82],[p,.034,z,t*.67]],color)
    l.blob(w,y,z,t*1.15,t*1.34,t*1.15,color,0)
    const heel=v(p,.033,z)
    for(let i=-1;i<=1;i++){
      const to=v(p+(small?.106:.153)-i*i*.021,.012,z+i*(wide?.08:.059))
      l.rod(heel,to,t*.67,t*.37,color,5)
      if(wide&&i<1)l.tri(heel,to,v(p+.142,.012,z+(i+1)*.08),color)
    }
    l.rod(heel,v(p-.053,.012,z),t*.74,.006,color,5)
  }
}

function fowl(a:Bones,key:string){
  const hen=key==='hen',drake=key==='mallard', chick=key==='chick',tiny=chick||key==='duckling'
  const color=hen?0xb7582f:drake?0x9a8b7b:chick?0xffd244:0xfdc345
  const headTone=drake?0x167268:hen?0xf08e35:0xffd858
  const r=tiny?.201:.184, w=tiny?.19:.209,y=drake?.234:tiny?.252:.328
  a.gait='peck'
  const b=a.body
  b.blob(0,y,0,tiny?.231:drake?.408:.325,hen?.249:r,w,color,2,.29,hen?.156:-.13)
  b.blob(.035,y-.049,0,tiny?.206:.308,.164,w*.928,drake?milk:tiny?0xffeb89:0xe37c32,1)
  if(drake)b.blob(.207,y+.029,0,.186,.181,.178,0x904139,1,.41,.38)
  const tail=a.part('tail',-.169,y)
  if(tiny)tail.blob(-.192,y+.036,0,.138,.078,.099,color,1,.4,-.511)
  else for(let j=0;j<6;j++){
    const u=j/5
    petal(tail,v(-.132,y,.066*Math.cos(j)),v(-.432+u*.125,y+(drake?.084+u*.078:.03+u*.442),.102*(2*u-1)),
      .09,.046,hen?(j%2?0x5c4645:0x913f2d):j%2?0x38435c:milk)
  }
  for(const s of sides){
    const q=a.wing(s,.076,y+.041,w*.673)
    q.blob(-.063,y+.019,s*w*.799,tiny?.156:.24,tiny?.104:.143,.073,
      tiny?0xffea85:drake?0x74707b:0x923c26,1,.294,.206)
    if(!tiny)for(let i=0;i<4;i++){
      const c=drake?[0x39435e,0x3e68b0,0xffefd7,0x978888]:[0xbc622e,0xd9752e,0xe3973e,0xffb450]
      plume(q,-.168+.052*i,y+.101-.04*i,s*(w+.006),.14,s,c[i])
    }
  }
  feet(a,y,-.025,tiny?.078:.101,tangerine,drake||key==='duckling',tiny)
  const x=drake?.304:tiny?.136:.213,h=y+(tiny?.219:drake?.258:.367)
  const neck=a.part('neck',.105,y)
  neck.rod(v(.104,y,0),v(x,h,0),tiny?.16:.201,tiny?.109:.09,headTone,10)
  if(drake)neck.rod(v(x-.123,h-.132,0),v(x-.101,h-.104,0),.142,.131,chalk,11)
  const head=a.part('head',x,h-.058,0,'neck')
  const k=tiny?.166:hen?.14:.154
  head.blob(x,h,0,k*1.077,k,k,headTone,2,.29)
  if(hen||chick){
    head.rod(v(x+.09,h-.021,0),v(x+.236,h-.048,0),.063,.004,tangerine,7)
    if(hen){
      head.blob(x+.134,h-.114,0,.034,.072,.054,0xe94339,1)
      for(let j=-1;j<3;j++)
        head.blob(x+.056-j*.046,h+.146-.014*j*j,0,.046,.069,.043,0xe84537,1,.43,.42)
    }else head.blob(x-.044,h+.132,0,.054,.084,.05,yolk,1,.33,.458)
  }else{
    head.blob(x+.188,h-.037,0,.134,.039,.096,drake?yolk:tangerine,1,.213,-.091)
    head.blob(x+.302,h-.037,0,.02,.014,.025,tint(tangerine,.7),0)
    for(const s of sides)head.blob(x+.183,h-.007,s*.052,.013,.012,.009,0xb25837,0)
    if(tiny)head.blob(x-.039,h+.094,0,.129,.09,.133,0x9f5839,1,.19,.104)
  }
  eyes(head,x+.082,h+.021,k*.83,tiny?.032:.025,drake?0x56834a:undefined)
}

function wader(a:Bones,pink:boolean){
  const ground=pink?0xf78e88:0x50516a, plumage=pink?0xff8a91:chalk
  const b=a.body
  a.gait='stalk'
  const y=pink?.866:.63
  b.blob(-.012,y,0,.336,.171,.171,plumage,2,.36,.076)
  b.blob(.174,y+.02,0,.19,.154,.134,pink?0xffb1ac:milk,1)
  for(const s of sides){
    const wing=a.wing(s,.088,y+.053,.123)
    wing.blob(-.09,y+.044,.103*s,.291,.129,.089,plumage,1,.32,.151)
    for(let j=0;j<5;j++){
      const c=pink?[0x303a53,0xde4164,0xf84f69,0xff737a,0xff9b98]:[0xbdd4e0,0xd2dff4,milk,chalk,0xfffaeb]
      plume(wing,-.259+j*.047,y+.047-j*.014,s*.144,.191,s,c[j])
    }
    const leg=a.leg(s,true,.025,y,.041)
    const z=.041*s
    if(pink&&s===1){
      curve(leg,[[.016,y,z,.027],[.204,.576,.061,.019],[-.195,.372,.062,.016]],ground)
      leg.rod(v(-.191,.377,.062),v(-.307,.41,.067),.021,.006,ground,6)
    }else{
      const x=s*.059
      curve(leg,[[.027,y,z,.028],[-.034,y*.48,z,.018],[x,.026,z,.015]],ground)
      for(let i=-1;i<=1;i++)leg.rod(v(x,.024,z),v(x+.143-i*i*.04,.009,z+i*.061),.012,.003,yolk,6)
    }
  }
  const neck=a.part('neck',.206,y)
  curve(neck,[[.196,y+.028,0,.099],[.389,y+.188,0,.066],[.372,y+.282,0,.056],
    [.226,y+.433,0,.044],[.233,y+.562,0,.055],[.311,y+.647,0,.056],[.412,y+.687,0,.06]],pink?0xffa4aa:milk,10)
  const head=a.part('head',.381,y+.68,0,'neck')
  const h=y+.688
  head.blob(.433,h,0,.122,.098,.098,plumage,2,.219,-.143)
  if(pink){
    curve(head,[[.494,h-.025,0,.074],[.598,h-.044,0,.064],[.642,h-.089,0,.054]],0xffcfb2)
    curve(head,[[.628,h-.076,0,.057],[.647,h-.171,0,.04],[.622,h-.235,0,.006]],night)
  }else{
    head.rod(v(.493,h-.003,0),v(.866,h-.045,0),.047,.003,0xe99832,7)
    for(const s of sides)head.rod(v(.446,h+.063,s*.042),v(.179,h-.009,s*.041),.021,.004,chalk,5)
  }
  eyes(head,.484,h+.024,.089,.023,pink?0xffcd6e:0xffd556)
}
function songbird(a:Bones,crest:boolean){
  const orange=0xf29a42
  a.gait='hop'
  const b=a.body
  const y=.272
  b.blob(0,y,0,.269,.182,.148,crest?0xd27d43:blue,2,.408,.44)
  b.blob(.067,y-.027,0,.199,.166,.133,orange,1,.29,.47)
  feet(a,y,-.033,.067,crest?nose:tangerine,false,true)
  const tail=a.part('tail',-.179,y-.018)
  for(const s of sides){
    tail.rod(v(-.102,y,.034*s),v(-.461,y-.195,.077*s),.052,.012,crest?night:peacock,5)
    const wing=a.wing(s,.089,y+.048,.09)
    wing.blob(-.058,y,.121*s,.183,.105,.061,crest?night:peacock,1,.26,.45)
    for(let i=0;i<5;i++){
      const c=crest?(i%2===0?0xffead1:0x343243):i===2?0x58cbc0:blue
      plume(wing,-.149+.047*i,y+.033-.034*i,.146*s,.136,s,c)
    }
  }
  const head=a.part('head',.093,.393)
  head.blob(.169,.429,0,.162,.151,.142,crest?0xf9aa54:blue,2,.271,.16)
  head.blob(.222,.367,0,.094,.069,.113,milk,1)
  if(crest){
    curve(head,[[.25,.439,0,.044],[.416,.418,0,.023],[.496,.359,0,.002]],nose)
    for(let i=0;i<7;i++){
      const angle=i*.31+.92, u=Math.cos(angle),w=Math.sin(angle)
      const p=v(.139,.482,0),q=v(.139+u*.284,.482+w*.298,0)
      head.rod(p,q,.021,.044,orange,5)
      head.rod(q,v(q.x+u*.055,q.y+w*.061,0),.044,.009,night,5)
      head.rod(p.clone().lerp(q,.682),q.clone().lerp(p,.206),.039,.042,milk,5)
    }
  }else{
    head.rod(v(.237,.428,0),v(.564,.372,0),.061,.006,night,5)
    for(const s of sides){
      head.blob(.14,.401,s*.123,.085,.043,.028,orange,1,.31,.16)
      head.blob(.191,.454,s*.124,.093,.028,.027,night,1,.31,-.129)
      for(let j=0;j<4;j++)head.blob(.054+j*.048,.532,.059*s,.024,.024,.026,0x68dac1,0)
    }
  }
  eyes(head,.227,.452,.115,.033,crest?milk:0x227985)
}

function fan(a:Bones){
  a.gait='stalk'
  const b=a.body
  b.blob(0,.381,0,.368,.227,.207,peacock,2)
  feet(a,.34,-.03,.095,0xb38a5d)
  const tail=a.part('tail',-.223,.325)
  const rng=random(803)
  for(let j=0;j<3;j++){
    const count=21-j*4
    for(let i=0;i<count;i++){
      const f=i/(count-1)*3.29-1.645
      const x=Math.sin(f),y=Math.cos(f)
      const r=(1.29-j*.247)*rng(.967,1.027)
      const from=v(-.264,.361,0)
      const tip=v(-.663+.166*j,.407+y*r,r*x)
      const tone=tint(j%2?0x309974:0x22948a,rng(.69,1.21))
      const q=tip.clone().lerp(from,.228),u=v(0,-x,y).multiplyScalar(.113)
      const l=q.clone().add(u),w=q.clone().sub(u),ridge=q.clone().add(v(.067,0,0))
      tail.tri(from,l,ridge,tone)
      tail.tri(from,ridge,w,tint(tone,.773))
      tail.tri(tip,ridge,l,0x54a34d)
      tail.tri(tip,w,ridge,0x70af5c)
      tail.rod(from,ridge,.013,.012,0xbacd57,4)
      const p=tip.clone().lerp(from,.09)
      tail.blob(p.x+.056,p.y,p.z,.033,.098,.094,0xd59835,0)
      tail.blob(p.x+.079,p.y,p.z,.026,.067,.068,0x1e627a,0)
      tail.blob(p.x+.096,p.y,p.z,.021,.044,.043,0x273c83,0)
    }
  }
  for(const s of sides)b.blob(-.053,.416,.116*s,.289,.142,.131,0x278e74,1,.35,.216)
  const neck=a.part('neck',.189,.416)
  curve(neck,[[.155,.422,0,.14],[.263,.572,0,.104],[.211,.797,0,.072],[.213,.886,0,.071]],peacock,9)
  const head=a.part('head',.211,.836,0,'neck')
  head.blob(.249,.906,0,.149,.124,.11,peacock,2)
  for(let j=-1;j<2;j++){
    head.rod(v(.217,.972,0),v(.173,1.157,j*.086),.007,.014,nose,5)
    head.blob(.179,1.158,j*.086,.036,.057,.032,0x1b8c81,1)
  }
  head.rod(v(.334,.896,0),v(.483,.858,0),.067,.006,yolk,7)
  eyes(head,.328,.928,.091,.028,chalk)
}

export function birds(key:string,a:Bones){
  if(['hen','mallard','chick','duckling'].includes(key))fowl(a,key)
  else if(key==='flamingo'||key==='egret')wader(a,key==='flamingo')
  else if(key==='kingfisher'||key==='hoopoe')songbird(a,key==='hoopoe')
  else if(key==='peafowl')fan(a)
  else return false
  return true
}
