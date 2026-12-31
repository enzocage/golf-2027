import { Bones, sides, eyes, curve, petal, nose, milk, chalk, rose, night } from './animal.ts'
import { v, Batch, random, TAU, tint } from '../world/geometry.ts'

export function burrow(key:string,a:Bones){
  const red=key==='squirrel', hare=key==='hare'
  if(!red&&!hare&&key!=='bunny')return false
  const b=a.body
  const coat=red?0xd3692b:hare?0xc38d62:0xfff9e3
  const dark=red?0xae4828:hare?0x594040:0xebaf7d
  a.gait=red?'rest':'hop'
  const h=red?.284:hare?.26:.223
  b.blob(-.039,h,0,.191,.219,.154,coat,2,.27,red?-1.03:-.16)
  b.blob(.067,h+.091,0,.146,.219,.143,coat,1,.41,-.49)
  b.blob(.136,h+.048,0,.095,.173,.131,milk,1,.34,-.33)
  const tail=a.part('tail',-.156,h*.63)
  if(red){
    curve(tail,[[-.156,h*.63,0,.072],[-.37,.251,.027,.101],[-.46,.431,.046,.138],
      [-.401,.699,.038,.153],[-.281,.777,.027,.098],[-.132,.694,0,.02]],dark)
    tail.blob(-.464,.506,.053,.155,.249,.14,coat,1,.31,-.282)
    tail.blob(-.349,.719,.045,.171,.129,.15,0xe68837,1,.21,.21)
    tail.blob(-.223,.762,.012,.12,.081,.099,0xffbd63,1,.22,-.62)
    b.blob(.277,.299,0,.064,.071,.061,0x985032,1,.27,-.32)
    b.rod(v(.281,.32,0),v(.305,.362,0),.074,.039,0x67373a)
    b.rod(v(.305,.352,0),v(.288,.402,0),.013,.009,0x803a32)
  }else{
    tail.blob(-.234,.194,0,.104,.09,.089,chalk,1,.38)
    tail.blob(-.291,.239,.022,.053,.056,.055,chalk,0)
  }
  for(const s of sides){
    const l=a.leg(s,false,-.107,h,.123)
    l.blob(-.102,.15,.117*s,.153,.144,.095,coat,1,.42,.69)
    l.blob(-.025,.049,.15*s,.147,.054,.072,milk,1)
    const f=a.leg(s,true,.135,h,.079)
    if(red){
      f.rod(v(.125,.33,.13*s),v(.251,.274,.061*s),.052,.035,coat)
      f.blob(.235,.292,.061*s,.045,.037,.036,dark,1)
    }else{
      f.rod(v(.128,h,.078*s),v(.187,.052,.082*s),.061,.046,coat)
      f.blob(.206,.047,.085*s,.087,.05,.058,milk,1)
    }
  }
  const x=red?.148:.184,y=h+(red?.229:.188)
  const m=a.part('head',x-.065,y-.09)
  m.blob(x,y,0,.158,.165,.159,coat,2,.24)
  m.blob(x+.085,y-.048,0,.129,.095,.117,red?milk:coat,1,.33,-.218)
  m.blob(x+.192,y-.049,0,.027,.023,.032,red?nose:0xe37c6c,1)
  for(const s of sides){
    const ear=a.ear(s,x-.046,y+.107,.071)
    const start=v(x-.038,y+.076,.063*s)
    const tip=v(x-(hare?.23:red?.146:.131),y+(hare?.513:red?.26:.41),(red?.126:.163)*s)
    const point=start.clone().lerp(tip,.52)
    ear.rod(start,point,.045,red?.053:.071,coat,7)
    ear.rod(point,tip,red?.055:.071,.011,red?dark:coat,7)
    const sky=red?.044:.086
    ear.blob(point.x+.043,point.y+.026,point.z+s*.015,.019,sky*1.14,.043,red?0xe5845b:rose,1,.16,.29)
    if(hare||red)ear.rod(tip.clone().lerp(point,.224),tip.clone().add(v(-.016,.031,0)),.033,.004,red?dark:night,6)
    m.blob(x+.119,y-.082,.051*s,.075,.061,.071,milk,1)
    if(!red){
      m.blob(x+.109,y-.036,.103*s,.048,.031,.044,0xf6a291,1)
      for(let j=0;j<3;j++)
        m.rod(v(x+.161,y-.081-j*.011,.079*s),v(x+.217,y-.046-j*.04,.224*s),.0037,.001,0xb7856d,4)
    }
  }
  eyes(m,x+.091,y+.03,.124,.031,red?milk:undefined)
  return true
}

function spines(a:Bones){
  a.gait='walk'
  const b=a.body,seed=random(21)
  b.blob(-.056,.227,0,.36,.241,.229,0x663e39,2,.16)
  b.blob(.039,.162,0,.286,.143,.204,0xe6a66f,1)
  for(let i=0;i<158;i++){
    const u=i/157*1.81-1,f=i*2.399
    const l=Math.sqrt(1-u*u)
    const x=u*.34-.061,y=Math.sin(f)*l*.229,z=Math.cos(f)*l*.214
    if(y<-.066)continue
    const q=v(x,.219+y,z)
    const tip=q.clone().add(v(-.134+u*.046,y*.42+.026,z*.44))
    b.rod(q,tip,seed(.037,.062),.002,seed()<.4?0xd48b57:0x9a603d,5)
    b.rod(q,q.clone().lerp(tip,.74),.047,.015,seed()<.35?0x89503e:0x5c3a3b,5)
  }
  const head=a.part('head',.146,.21)
  head.blob(.196,.206,0,.189,.154,.172,0xf5bd84,1)
  head.rod(v(.198,.211,0),v(.459,.133,0),.149,.021,0xffdba8,12)
  head.blob(.463,.139,0,.049,.041,.045,nose,1)
  for(const s of sides){
    head.blob(.168,.313,.139*s,.068,.071,.057,0x9c5e40,1)
    head.blob(.207,.323,.149*s,.036,.043,.039,rose,1)
    head.blob(.296,.179,.124*s,.044,.026,.025,rose,1)
    for(const f of sides){
      const l=a.leg(s,f===1,f*.172,.124,.127)
      l.blob(f*.172,.052,.127*s,.078,.059,.059,0xb47153,1)
    }
  }
  eyes(head,.291,.235,.121,.038)
}

function shell(a:Bones){
  a.gait='creep'
  const b=a.body
  const olive=0xa7b64f, shade=0x5d6734
  b.blob(-.065,.219,0,.463,.239,.348,0x62554a,2,.21)
  b.blob(-.067,.169,0,.494,.115,.369,0xf2bc59,2,.22)
  b.blob(-.067,.226,0,.467,.115,.354,0x8c6338,2,.22)
  const top=(angle:number,r:number)=>v(-.065+.474*r*Math.cos(angle),.219+.263*Math.sqrt(1-r*r),.361*r*Math.sin(angle))
  for(let i=0;i<10;i++){
    const f=i*TAU/10
    const section=[top(f-.33,.476),top(f,.393),top(f+.33,.476),top(f+.297,.89),top(f,.995),top(f-.297,.89)]
    const c=top(f,.712)
    c.y+=.028
    for(let j=0;j<section.length;j++){
      const p=section[j],q=section[(j+1)%6]
      b.tri(p,q,c,0xc98d36)
      b.tri(p.clone().lerp(c,.177),q.clone().lerp(c,.179),c.clone().add(v(0,.01,0)),i%2===0?0x885735:0xb57739)
    }
    const p=top(f,.72)
    b.blob(p.x,p.y+.029,p.z,.042,.024,.044,0xf1ba4a,0)
  }
  b.blob(-.077,.456,0,.214,.054,.166,0xb67c34,1,.27)
  b.blob(-.077,.471,0,.159,.05,.117,0xf5bc58,1,.29)
  const head=a.part('head',.246,.212)
  head.rod(v(.269,.189,0),v(.493,.316,0),.114,.109,olive)
  head.blob(.516,.334,0,.152,.135,.137,olive,2,.351)
  head.blob(.57,.282,0,.103,.071,.106,0xffdd94,1)
  eyes(head,.582,.357,.113,.029,0xded66b)
  for(const s of sides)for(const f of sides){
    const l=a.leg(s,f===1,f*.241,.175,.157)
    l.rod(v(f*.241,.179,s*.157),v(f*.329,.055,s*.272),.11,.079,olive)
    l.blob(f*.33,.064,s*.27,.088,.071,.099,shade,1)
    for(let j=0;j<3;j++)l.blob(f*.365+j*.019,.024,s*(.317-j*.047),.041,.025,.023,0xffd480,0)
  }
  b.rod(v(-.37,.143,0),v(-.633,.072,.054),.066,.007,olive,6)
}
function pond(a:Bones,frog:boolean){
  const b=a.body
  const olive=frog?0x72bc47:0x50ada2, moss=frog?0x468246:0x236883, lemon=0xffcf4f
  const y=frog?.18:.125
  b.blob(0,y,0,frog?.22:.336,frog?.186:.104,frog?.181:.119,olive,2,.341)
  b.blob(.067,y*.73,0,.165,y*.731,.138,0xffe6a1,1)
  a.gait=frog?'hop':'creep'
  const head=a.part('head',.153,y+.024)
  const x=frog?.183:.331,h=frog?.292:.165
  head.blob(x,h,0,.189,frog?.16:.106,frog?.229:.139,olive,2,.31)
  head.blob(x+.068,h-.064,0,.133,.071,frog?.176:.118,0xf2edc2,1)
  for(const s of sides){
    const l=a.leg(s,false,-.168,y,.11)
    const f=a.leg(s,true,.124,y,.127)
    if(frog){
      l.blob(-.114,.144,.171*s,.185,.126,.091,olive,1,.25,.486)
      l.blob(-.147,.069,.17*s,.16,.042,.058,moss,1)
      head.blob(x+.065,h+.093,.14*s,.1,.112,.096,olive,1)
      head.blob(x+.111,h+.106,.147*s,.081,.083,.073,lemon,1)
      head.blob(x+.154,h+.11,.165*s,.056,.067,.059,night,1)
      head.blob(x+.184,h+.14,.195*s,.019,.02,.018,chalk,1)
      head.blob(x+.135,h-.007,.146*s,.038,.024,.038,rose,1)
    }else{
      curve(l,[[-.169,y,.069*s,.044],[-.103,.104,.23*s,.044],[-.253,.034,.281*s,.024]],olive,6)
      l.blob(-.059,.194,.073*s,.146,.032,.039,moss,0)
      for(let i=0;i<5;i++){
        b.blob(-.198+i*.084,y+.08,.047*s,.033,.019,.025,lemon,0)
        b.blob(-.162+i*.078,y+.04,.099*s,.033,.021,.018,moss,0)
      }
    }
    curve(f,[[.116,y,.08*s,.048],[.054,.097,.192*s,.037],[.19,.033,.24*s,.026]],olive,6)
    for(let i=-1;i<=1;i++){
      const to=v(.302-i*i*.029,.017,(.239+i*.065)*s)
      f.rod(v(.192,.027,.24*s),to,.021,.012,olive,5)
      f.blob(to.x,to.y,to.z,.021,.017,.021,lemon,0)
    }
  }
  if(!frog){
    eyes(head,x+.072,h+.032,.114,.032,lemon)
    const tail=a.part('tail',-.213,y)
    curve(tail,[[-.2,.13,0,.094],[-.417,.109,.04,.063],[-.598,.069,.017,.05],
      [-.743,.059,-.089,.037],[-.93,.063,-.11,.017],[-1.02,.083,-.062,.003]],olive)
    for(let j=0;j<6;j++){
      const x=-.291+j*.083
      b.rod(v(x,y+.068,0),v(x-.031,y+.149,0),.038,.001,lemon,4)
    }
  }
}

function shore(a:Bones){
  a.gait='scuttle'
  const coral=0xea6743,orange=0xff904d
  const b=a.body
  b.blob(0,.154,0,.167,.119,.29,coral,2,.33)
  b.blob(.078,.112,0,.124,.084,.246,0xffcb89,1)
  b.blob(0,.218,0,.124,.076,.24,orange,1)
  const head=a.part('head',.074,.167)
  for(const s of sides){
    head.rod(v(.094,.191,.079*s),v(.153,.337,.089*s),.029,.026,coral)
    head.blob(.142,.33,.083*s,.063,.071,.061,chalk,1)
    const claw=a.wing(s,.081,.151,.22)
    curve(claw,[[.076,.152,.219*s,.046],[.164,.194,.362*s,.043],[.239,.243,.346*s,.063]],coral)
    claw.blob(.247,.269,.35*s,.094,.095,.105,orange,1)
    claw.rod(v(.27,.295,.375*s),v(.367,.426,.346*s),.063,.008,coral)
    claw.rod(v(.278,.298,.324*s),v(.307,.384,.268*s),.053,.008,orange)
    const pair=[a.leg(s,false,-.093,.138,.169),a.leg(s,true,.061,.135,.127)]
    for(let j=0;j<4;j++){
      const x=-.159+j*.093
      curve(pair[j%2],[[x,.139,.108*s,.027],[x*1.23,.156,(.34-j*.006)*s,.032],[x*1.96,.016,(.407-j*.008)*s,.007]],j%2?coral:orange,5)
    }
  }
  eyes(head,.183,.334,.109,.032)
}

/** A broad band and two tails on the rear wings read even at a distance. */
function wingPanel(b:Batch,rim:number[][],color:number,side:number,sun:number){
  const ring=rim.map(([x,z])=>v(x,.162+z*.44,z*side))
  const center=ring.reduce((a,p)=>a.add(p),v()).multiplyScalar(1/ring.length)
  center.y+=.043
  for(let i=0;i<ring.length;i++){
    const c=ring[i],d=ring[(i+1)%ring.length]
    const u=c.clone().lerp(center,.207),w=d.clone().lerp(center,.204)
    b.quad(c,d,w,u,0x353351)
    b.tri(center,u,w,tint(color,1-.08*(i%3)))
    if(i===1||i===3||i===4){
      const spot=c.clone().lerp(d,.43).lerp(center,.243)
      b.blob(spot.x,spot.y+.007,spot.z,.034,.022,.03,sun,0)
    }
    if(i%2===1)b.rod(d,center,.008,.013,0x363557,4)
  }
}

function butterfly(a:Bones){
  a.gait='flutter'
  const b=a.body
  b.blob(0,.151,0,.269,.042,.042,night,1)
  b.blob(.178,.152,0,.063,.057,.058,0xd19332,1)
  for(const s of sides){
    b.rod(v(.175,.161,.026*s),v(.302,.281,.12*s),.01,.003,0x45496a,4)
    b.blob(.302,.282,.12*s,.013,.012,.014,nose,0)
    const wing=a.wing(s,0,.154,.032)
    wingPanel(wing,[[.171,.01],[.402,.442],[.391,.644],[.289,.626],[.198,.596],[.071,.512],[-.069,.405],[-.115,.046]],0xffcb37,s,0xfff0a3)
    wingPanel(wing,[[.019,.037],[.014,.375],[-.098,.494],[-.209,.481],[-.316,.371],[-.293,.266],[-.204,.134],[-.137,.031]],0xf8be37,s,0x488dc1)
    petal(wing,v(-.178,.31,.36*s),v(-.456,.393,.367*s),.032,.044,0x262b46)
    wing.blob(-.224,.317,.289*s,.055,.034,.059,0x352a42,1)
    wing.blob(-.226,.342,.303*s,.038,.024,.04,0xff634a,1)
  }
}

export function scrubland(key:string,a:Bones){
  switch(key){
    case 'hedgehog':spines(a);break
    case 'tortoise':shell(a);break
    case 'lizard':pond(a,false);break
    case 'tree-frog':pond(a,true);break
    case 'shore-crab':shore(a);break
    case 'swallowtail':butterfly(a);break
    default:return false
  }
  return true
}
