import { v, smooth, TAU, random, type Paint } from '../../world/geometry.ts'
import { mix, shade } from '../../world/golf/sculpt.ts'
import { fibre } from '../../world/caddie/coat.ts'
import { Anatomy, interval, sides } from './rig.ts'
import { eyes, black } from './expression.ts'
import { link } from './limbs.ts'
import { stepAt } from './stride.ts'

export const tide=['shore-crab','swallowtail']
const shell=0xf16437,red=0xb73329,sand=0xffce7d
const honey=0xffdc57,ink=0x241d35,butter=0xfff3a5

function crabLeg(b:Anatomy,s:number,i:number) {
  const name='leg'+s+'-'+i
  const root=v(.114-i*.079,.148,s*.168)
  const elbow=v(.144-i*.133,.247-i*.011,s*(.337-.011*i))
  const ankle=v(.111-i*.154,.096,s*(.458-.031*i))
  const foot=v(.134-i*.172,.004,s*(.422-.042*i))
  const joints=[root,elbow,ankle,foot]
  for(let k=0;k<3;k++){
    const a=joints[k],c=joints[k+1],r=.032-.004*k
    b.joint(name+k,undefined,a)
    b.oval(a.x,a.y,a.z,r*1.04,r,r,sand,15,10)
    b.tube(t=>a.clone().lerp(c,t).add(v(0,r*Math.sin(t*3.14)*.417,s*.019*Math.sin(t*3.14))),
      t=>r*(.787+.357*Math.sin(t*3.14))*(k===2?1-t*.982:1-.192*t),
      (u,t)=>shade(mix(mix(0xff9f50,red,smooth(t,.31,.89)),k===2?black:sand,smooth(t,.862,1)),
        1+.08*Math.sin(u*TAU)),15,13,1.31)
    if(b.near&&k<2)for(let l=0;l<4;l++){
      const p=a.clone().lerp(c,(l+1)/6).add(v(0,.026,s*.008))
      b.tube(t=>p.clone().add(v(0,.027*t,.019*s*t)),t=>.009*(1-t),red,7,5)
    }
  }
  b.actions.push((j,m)=>{
    const a=stepAt(m.phase,(i%2)+(s>0?0:2))
    const stride=a.x*(m.stride?.side??(.201*m.walk))
    const lift=.055*m.walk*a.up
    const hand=root.clone().sub(v(0,.174,0))
    const body=j.get('body')!
    hand.applyQuaternion(body.quaternion).add(body.position)
    const points=[hand,elbow.clone().add(v(.012*m.breath,lift*.49,stride*.411)),
      ankle.clone().add(v(.031*m.walk*a.x,lift*.87,stride)),foot.clone().add(v(0,lift,stride))]
    for(let k=0;k<3;k++)link(j.get(name+k)!,points[k],points[k+1],joints[k],joints[k+1])
  })
}
function pincer(b:Anatomy,s:number){
  const k=s===1?1.128:.921
  const collar=v(.142,.147,s*.169),wrist=v(.274,.189,s*.35)
  b.joint('arm'+s,'body',collar)
  b.tube([[collar.x,collar.y,collar.z],[.172,.153,.332*s],[.211,.154,.387*s],
    [wrist.x,wrist.y,wrist.z]],t=>.047+.008*Math.cos(t*11),(_u,t)=>mix(shell,sand,t**4),19,19)
  b.joint('wrist'+s,'arm'+s,wrist)
  const p=wrist.clone().add(v(.071,.064,-.048*s))
  b.oval(p.x,p.y,p.z,k*.103,k*.097,k*.114,(_u,t)=>mix(red,shell,t),28,19,.294,0,s*.377)
  if(b.near)for(let i=0;i<8;i++){
    const a=Math.PI*(.056+i*.111)
    const q=p.clone().add(v(k*.089*Math.cos(a),.088*k*Math.sin(a),s*.034))
    b.tube(t=>q.clone().add(v(t*.021*Math.cos(a),.026*t,.027*s*t)),t=>(.014+.004*Math.cos(4*a))*(1-t),shell,9,7)
  }
  for(const mobile of [false,true]){
    const f=mobile?1:-1
    const q=p.clone().add(v(mobile?.019:.036,f*.033*k,-.031*s))
    if(mobile)b.joint('thumb'+s,'wrist'+s,q)
    const path=(t:number)=>q.clone().add(v((.115*t-.039*t*t)*k,
      f*(.041*Math.sin(Math.PI*t)-.018*t)*k,-s*k*.158*t))
    b.tube(path,t=>k*(.059-.042*t)*(1-.918*smooth(t,.912,1)),
      (_u,t)=>mix(shell,0xffe6ad,smooth(t,.49,.977)),21,19,1.122,v(0,1,0))
    if(b.near)for(let i=0;i<5;i++){
      const t=.275+i*.137
      const peak=path(t)
      peak.y-=f*.697*(.059-.042*t)*k
      b.tube(u=>peak.clone().add(v(.013*u,-f*(.027-.01*t)*u,-.008*s*u)),u=>.011*(1-.872*u),
        sand,8,7)
    }
  }
  b.actions.push((j,m)=>{
    const wave=interval(m.t,13.71,s===1?1.78:5.74,s===1?4.92:9.22,.671)
    const snap=.5+.5*Math.sin(10.573*m.t+s)
    const arm=j.get('arm'+s)!,wrist=j.get('wrist'+s)!
    arm.rotation.z=wave*.842+.057*m.breath
    arm.rotation.x=s*(.064+.28*wave+.063*m.listen)
    arm.rotation.y=s*(.044*m.breath+.137*m.walk)
    wrist.rotation.z=-wave*.621+.26*snap*wave
    wrist.rotation.y=s*(.14*m.glance+wave*.386*Math.sin(4.24*m.t))
    j.get('thumb'+s)!.rotation.x=s*(.089+.442*snap*wave-.153*(1-snap))
  })
}
function crustacean(b:Anatomy){
  const body=v(0,.174,0)
  b.joint('body',undefined,body)
  b.oval(-.031,.154,0,.209,.081,.271,sand,41,23)
  b.ring([[.119,.141,.233,-.03],[.15,.193,.268,-.026],[.202,.218,.293,-.015],
    [.226,.219,.291,0],[.252,.21,.281,0],[.299,.169,.227,-.004],[.328,.103,.154,-.023],[.342,.008,.003,-.039]],
    (_u,t,p)=>shade(mix(red,shell,smooth(t,.18,.7)),.96+.117*fibre(p)),56,5,
    (p,a)=>{p.y+=.009*Math.cos(7*a)*Math.sin(9*p.z)})
  const rng=random(2734)
  for(const s of sides){
    for(let k=0;k<9;k++){
      const a=.483+k*.255
      const p=v(.202*Math.cos(a),.209,s*.284*Math.sin(a))
      b.tube(t=>p.clone().add(v(.037*Math.cos(a)*t,.033*t*t,s*.031*Math.sin(a)*t)),
        t=>.029*(1-.97*t),(_u,t)=>mix(shell,sand,t*t),12,8)
    }
    if(b.near)for(let k=0;k<(b.fine?69:23);k++){
      const a=rng(.11,Math.PI-.086),r=rng(.071,.969)
      const p=v(-.023+.205*r*Math.cos(a),.334-.068*r*r,s*.254*r*Math.sin(a))
      const q=rng(.004,.016)
      b.oval(p.x,p.y,p.z,q,.81*q,q,k%4===0?sand:0xd43c22,9,7)
    }
  }
  b.joint('head','body',v(.109,.246,0))
  for(const s of sides){
    const p=v(.122,.221,s*.108),q=v(.152,.346,s*.13)
    b.tube(t=>p.clone().lerp(q,t),t=>.029+.007*Math.cos(t*6.28),shell,16,11)
    b.oval(q.x,q.y,q.z,.061,.061,.054,shell,26,17)
    b.joint('feeler'+s,'head',v(.159,.211,s*.031))
    b.tube(t=>v(.159+.117*t,.211+.147*Math.sin(t*1.542),s*(.031+.057*t)),
      t=>.0062-.0038*t,sand,7,15)
    for(let k=0;k<3;k++)b.oval(.188+k*.007,.164+.013*k,s*(.025+.021*k),.029,.026,.018,red,16,10,.21)
  }
  eyes(b,.195,.349,.144,.041,{iris:0x19555a,lid:0x672b27,yaw:1.291,wide:.954},'head')
  for(const s of sides){
    for(let i=0;i<4;i++)crabLeg(b,s,i)
    pincer(b,s)
  }
  b.actions.unshift((j,m)=>{
    const q=j.get('body')!,h=j.get('head')!
    q.rotation.x=.021*m.breath+.074*Math.sin(m.phase)*m.walk
    q.position.y+=.011*m.breath+.012*Math.sin(2*m.phase)*m.walk
    h.rotation.y=.237*m.glance
    h.rotation.z=.047*m.breath+.142*m.listen
    for(const s of sides)j.get('feeler'+s)!.rotation.x=s*(.266*Math.cos(m.t*10.31+s)+.24*m.listen)
  })
}
/** Forewing and hindwing have distinct cut lines, radial veins, submarginal
 * eyes and swallow tips. Their leading edges move before their soft margins. */
function wing(b:Anatomy,s:number,front:boolean){
  const id=(front?'fore':'hind')+s
  const root=v(front?.061:-.018,.123,s*.023)
  b.joint(id,'body',root)
  b.joint(id+'Tip',id,v(front?.067:-.204,.168,s*(front?.361:.273)))
  const shape=(u:number,t:number)=>{
    const scallop=.019*Math.sin(u*Math.PI)**.34*Math.sin(Math.PI*u*8)**2*smooth(t,.893,1)
    const r=(front?.616:.463)*(t-scallop)
    const fan=(.429+.031*Math.sin(t*5.79))*t**.644
    const x=front?.058+.334*t+.099*Math.sin(Math.PI*t)-u*fan*1.249:
      .017-.118*t-u*fan*1.063
    const border=front?.979-.323*u+.055*Math.sin(u*Math.PI):.963-.723*u**1.715
    const z=.018+r*border+.041*t*Math.sin(u*3.14)
    const y=.141+(front?.097:.082)*t+.038*t*Math.sin(u*Math.PI)+.022*t*t*Math.sin(1.09+u*5.47)-.013*u
    return v(x,y,z*s)
  }
  const inlay=(u:number,t:number)=>{
    const p=shape(u,t)
    p.y+=.003
    return p
  }
  const bind=(t:number)=>smooth(t,.44,.869)
  b.blend(id,id+'Tip',(_p,_u,t)=>bind(t))
  b.grid(81,53,shape,(u,t,p)=>{
    const bars=Math.max(0,Math.sin(t*TAU*(front?4.7:3.85)))**2
    const vein=Math.abs(Math.sin(u*8*Math.PI))
    const color=mix(honey,butter,.244+.422*u+.167*Math.sin(t*5))
    const margin=.79-.022*Math.cos(16*Math.PI*u)
    const dark=Math.max((1-smooth(u,0,.097+.21*bars))*(front?1:.379),
      smooth(t,margin-.02,margin),1-smooth(t,.099,.311),
      1-smooth(vein,.037,.179),smooth(u,.929,.977))
    const dot=smooth(vein,.19,.61)*smooth(t,.893,.929)*(1-smooth(t,.958,.984))
    return shade(mix(mix(color,ink,dark),butter,dot),1+.043*fibre(p))
  },false,s<0)
  for(let n=0;n<9;n++){
    const u=n/8
    b.blend(id,id+'Tip',(_p,_v,t)=>bind(t))
    b.tube(t=>inlay(u,t),t=>(n===0||n===8?.0052:.0038)*(1.12-.382*t),ink,6,26,1,v(0,1,0))
    if(n===8)continue
    const a=u+.0625
    b.blend(id,id+'Tip',()=>bind(.84))
    const blot=(u:number,t:number,h:number,w:number,c:Paint,layer=0)=>{
      b.grid(14,6,(r,k)=>{
        const p=inlay(u+w*Math.sin(TAU*r)*k,t+h*Math.cos(TAU*r)*k)
        p.y+=layer*.001
        return p
      },c,true)
    }
    blot(a,.842,.037,.047,front?0x514b63:0x358ac5,1)
    if(!front)blot(a,.832,.014,.036,0x68dcd6,2)
    if(b.fine&&front)blot(a,.72,.041,.016,0xfffcab,1)
    if(!front&&n===7){
      blot(a-.033,.806,.096,.073,ink,3)
      blot(a-.033,.806,.078,.058,0xf34923,4)
      blot(a-.058,.842,.026,.02,0xffbd3b,5)
    }
  }
  if(!front){
    b.part(id+'Tip')
    const p=shape(.639,.927)
    b.tube(t=>p.clone().add(v(-.191*t,.047*t*t,.078*s*t)),t=>.003+.021*Math.sin(Math.PI*t)**.517,
      (u,t)=>mix(ink,butter,smooth(t,.72,.976)*Math.sin(TAU*u)**4),14,23,.19,v(0,1,0))
  }
  b.actions.push((j,m)=>{
    const landing=m.turn
    const stop=interval(m.t,9.663,2.44,6.14,.706)
    const beat=TAU*(m.t*3.73+.168*Math.sin(3.41*m.t))-(front?0:.374)
    const active=(1-landing)*(.87-.616*stop)
    const drift=.251*Math.sin(4.541*m.t)+.123*Math.cos(2.671*m.t)
    const flap=(.591+.647*Math.sin(beat))*active+(.807+drift)*(1-active)
    const base=j.get(id)!
    base.rotation.x=-s*flap
    base.rotation.y=s*(.096*active*Math.cos(beat)+.096*drift)
    j.get(id+'Tip')!.rotation.x=s*(.097+.286*active*Math.cos(beat-.31))
  })
}
function butterfly(b:Anatomy) {
  const root=v(.012,.116,0)
  b.joint('body',undefined,root)
  b.oval(.031,.122,0,.107,.041,.044,ink,26,18)
  b.joint('abdomen','body',root)
  b.tube(t=>v(-.257*t,.114-.051*t*t,0),t=>.033*(1-.39*t)*(1-smooth(t,.857,1)),
    (u,t)=>mix(ink,honey,.69*Math.abs(Math.sin(TAU*u))**8+.269*Math.sin(22*t)**12),23,32)
  b.joint('head','body',v(.096,.128,0))
  b.oval(.121,.126,0,.044,.035,.041,ink,19,17)
  for(const s of sides){
    b.part('head')
    b.oval(.14,.135,s*.032,.026,.025,.023,0x324140,22,17)
    b.oval(.152,.145,s*.049,.008,.007,.006,butter,10,7)
    b.joint('antenna'+s,'head',v(.136,.134,s*.014))
    b.tube(t=>v(.136+.207*t,.142+.131*t+.032*Math.sin(4.67*t),s*(.014+.122*t*t)),
      t=>.003+.0062*Math.sin(Math.PI*smooth(t,.821,1)),(_u,t)=>mix(ink,honey,smooth(t,.931,1)),8,25)
    for(let i=0;i<3;i++){
      const x=.077-.045*i
      b.joint('leg'+i+s,'body',v(x,.118,0))
      b.tube([[x,.118,0],[x-.025,.082,s*.042],[x+.013,.062,s*.069],
        [x+.041,.014,s*.081],[x+.086,.006,s*.092]],t=>.0049-.0029*t,black,7,17)
    }
    wing(b,s,false);wing(b,s,true)
  }
  b.joint('tongue','head',v(.14,.107,0))
  b.tube(t=>v(.147+t*.06+.019*Math.sin(t*TAU*1.816),.108-.084*t-.02*Math.cos(t*TAU*1.816),0),
    t=>.004-.002*t,ink,7,31)
  b.actions.push((j,m)=>{
    j.get('body')!.rotation.z=.082*Math.sin(6.39*m.t)*(1-m.turn)
    j.get('head')!.rotation.y=.167*m.glance
    j.get('abdomen')!.rotation.z=.081*Math.sin(5.43*m.t)
    j.get('tongue')!.rotation.z=.151*Math.cos(m.t*4.564)
    for(const s of sides){
      j.get('antenna'+s)!.rotation.z=.18*Math.cos(m.t*7.54+s)
      for(let i=0;i<3;i++)j.get('leg'+i+s)!.rotation.z=.065+.063*Math.sin(6.46*m.t+s+i)*(1-m.turn)
    }
  })
}
export function shore(b:Anatomy) {
  if(b.key==='shore-crab')crustacean(b)
  else butterfly(b)
}
