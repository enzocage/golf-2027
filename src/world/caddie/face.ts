import * as T from 'three'
import { clamp, lerp, random, smooth, TAU, v } from '../geometry.ts'
import { mix, Sculpt, shade } from '../golf/sculpt.ts'
import { bell, caramel, coffee, cream, fibre, flax, iris, lock, pink, russet, surface, umber, white } from './coat.ts'

const skull=surface([
  [-.131,.004,.004,.022],[-.117,.063,.062,.025],[-.087,.106,.099,.022],
  [-.032,.132,.122,.015],[.023,.133,.125,.01],[.067,.122,.114,.006],
  [.096,.102,.105,-.004],[.133,.086,.092,-.025],[.169,.065,.077,-.048],
  [.206,.056,.073,-.074],[.238,.051,.07,-.091],[.263,.043,.061,-.099],
  [.28,.028,.038,-.105],[.288,.002,.003,-.109],
])
const sideOf=(s:number,x:number,y:number,d=0)=>v(x,y,s*(skull.side(x,y)+d))
const cheek=(b:Sculpt)=>{
  skull.dress(b,q=>{
    const f=fibre(q)
    const s=q.z<0?-1:1
    const l=Math.abs(q.z)
    const dark=s<0?.93:1
    const blaze=l-.026-.017*bell((q.x+.022)/.103)+s*.009*Math.cos(q.x*24)-.0025*f
    const mask=smooth(blaze,-.009,.006)*(1-smooth(q.x+.34*q.y+.06*s*q.y,.112,.187))*
      smooth(q.y+.021*s-.006*f,-.097,-.037)
    const under=bell((q.x-.069)/.045,(q.y-.019)/.048)
    const color=mix(cream,flax,(.34+.3*bell((q.x-.193)/.057))*(1-smooth(q.y,-.067,.042)))
    color.lerp(mix(caramel,russet,.45*under+.22*bell((q.x+.013)/.123,(q.y-.106)/.047)),mask*dark)
    color.lerp(new T.Color(umber),.49*under*smooth(l,.043,.087))
    color.lerp(new T.Color(pink),.56*smooth(q.x,.185,.27))
    return color.multiplyScalar(.978+.05*f+.023*Math.sin(252*q.z+q.x*70))
  },64,5,(q,a)=>{
    const l=Math.abs(q.z)
    q.z*=1+.105*bell((q.x-.092)/.061,(q.y+.033)/.033)-.077*bell((q.x-.067)/.044,(q.y-.025)/.023)
    q.y+=.008*bell((q.x-.076)/.047,(l-.078)/.033)*Math.max(0,Math.cos(a))
  })
}
function eyes(s:number,material:T.Material){
  const root=new T.Group()
  root.position.copy(sideOf(s,.072,.028,-.0056))
  root.rotation.y=s*.445
  root.rotation.z=-.106
  const glint=new Sculpt()
  const towards=new T.Quaternion().setFromEuler(root.rotation)
  const back=towards.clone().invert()
  const at=(x:number,y:number,h=0)=>v(x,y,s*(.0152-.0086*(x/.041)**2-.0061*(y/.03)**2+h))
  glint.grid(28,9,(u,t)=>{
    const a=TAU*u
    return at(.037*t*Math.cos(a),.0212*t*Math.sin(a))
  },(_,t)=>mix(0xe4c090,0xa35a35,.12+.29*t),true,s<0)
  const center=.0049
  const lens=(x:number,y:number,h=0)=>at(x+center,y+.0005,.0011+h)
  for(const [r,h,c] of [[.0247,.00019,coffee],[.0221,.00052,iris]]){
    glint.grid(48,6,(u,t)=>lens(Math.cos(u*TAU)*r*t,Math.sin(u*TAU)*r*t,h),
      (u,t)=>r>.024?c:shade(c,.93-.41*Math.sin(TAU*u)*t+.18*Math.cos(23*TAU*u+.6*Math.sin(9*TAU*u))*t),true,s<0)
  }
  // A rounded horizontal pupil, not a dot.
  const gate=(a:number)=>Math.sign(a)*Math.abs(a)**.53
  glint.grid(36,4,(u,t)=>lens(.0186*gate(Math.cos(TAU*u))*t,.0069*gate(Math.sin(TAU*u))*t,.0012),
    0x20161a,true,s<0)
  for(const [x,y,r] of [[.008,.007,.0049],[-.009,-.005,.0019]]){
    glint.grid(12,2,(u,t)=>lens(x+r*Math.cos(u*TAU)*t,y+r*Math.sin(u*TAU)*t,.00184),white,true,s<0)
  }
  // Two curved eyelids slide over a stationary iris. Same vertex order
  // in the open and closed meshes gives a true blink, even in close-up.
  const eyelids=(closed:boolean)=>{
    const skin=new Sculpt()
    for(const high of [1,-1]){
      const line=(u:number)=>{
        const x=2*u-1
        const rise=(closed?-.002:high>0?.019:-.0154)*Math.max(0,1-x*x)**.72
        return rise-.0015*x
      }
      const rim=(u:number,t:number)=>{
        const x=(2*u-1)*(.0375+.023*t)
        const y=lerp(line(u),high*.049*(.33+.67*Math.sin(u*Math.PI)**.808),t)
        const p=at(x,y,.00299+.0014*Math.sin(Math.PI*t))
        const surface=p.clone().applyQuaternion(towards).add(root.position)
        surface.z=s*(skull.side(surface.x,surface.y)-.011)
        return p.lerp(surface.sub(root.position).applyQuaternion(back),smooth(t,.43,1))
      }
      skin.grid(26,10,rim,(_,t)=>mix(high>0?0x68362a:0xb95c31,high>0?0xc27b44:0xad592f,smooth(t,.04,.624)),false,high*s>0)
      skin.tube(u=>rim(u,0).add(v(0,0,s*.00185)),t=>.00066+(high>0?.00278:.00152)*Math.sin(t*Math.PI)**.62,coffee,7,23)
      if(high>0)for(let k=0;k<6;k++){
        const a=rim(.13+k*.065,0)
        skin.tube(t=>v(a.x-.005*t,a.y+.005*t*t,a.z+s*.006*t),t=>.00114*(1-.98*t),coffee,4,4)
      }
    }
    return skin.geometry()
  }
  const geo=eyelids(false),shut=eyelids(true)
  for(const key of ['position','normal'] as const)geo.morphAttributes[key]=[shut.getAttribute(key)]
  const lids=new T.Mesh(geo,material)
  root.add(glint.mesh(material,false,false),lids)
  return {root,lids}
}

function horns(b:Sculpt,s:number){
  const horn=(t:number)=>v(-.026-.037*t-.172*t*t,
    .111+.422*t-.206*t*t-.052*t**4,s*(.052+.075*t+.02*t*t))
  // Elliptical ridged keratin, darker and smoother near the tip.
  const thickness=(u:number)=>.048*Math.pow(1.002-u,.68)*
    (1-.055*(.5+.5*Math.cos(92*u+11*u*u))**2*(1-smooth(u,.69,1)))
  b.tube(horn,thickness,(u,t)=>{
    const r=(.5+.5*Math.cos(92*t+11*t*t))**2
    const color=mix(0xb88757,0x51362e,.16+.79*smooth(t,.07,.86))
    return color.multiplyScalar(.872+.176*Math.cos(u*TAU)-.235*r+.062*Math.cos(u*TAU*7))
  },18,96,.86,v(0,0,1))
  b.oval(-.031,.109,s*.054,.063,.039,.049,caramel,18,8,.239)
}

function ear(s:number){
  const b=new Sculpt()
  // The helix curls toward the inner bowl. The root is thick and narrows
  // into a soft pointed tip with a sunlit rim and a pink underside.
  const membrane=(u:number,t:number)=>{
    const w=2*u-1,d=.022*(1-t)+.053*Math.sin(Math.PI*t)**.66+.001
    const z=s*(.216*t+.012*(1-w*w)*Math.sin(Math.PI*t))
    const y=.027*Math.sin(3.6*t)-.059*t*t+w*d+.022*(s===1?1:-1)*t
    const x=-.037*t+.033*(w*w-.57)*Math.sin(Math.PI*t)**.64+.022*w*t*(1-t)-.038*t**3
    return v(x,y,z)
  }
  b.grid(18,23,membrane,(u,t)=>mix(0xb25549,0xffbe94,.24+.54*smooth(t,.12,.87)+.13*Math.cos(TAU*u)),false,s<0)
  b.grid(18,23,(u,t)=>{
    const p=membrane(u,t)
    p.x-=.002+.029*Math.sin(Math.PI*u)**.67*Math.sin(Math.PI*t)**.52
    return p
  },(u,t)=>mix(caramel,cream,.17+.72*smooth(t,.53,1)+.094*Math.cos(u*TAU)),false,s>0)
  for(const k of [0,1]){
    b.tube(t=>membrane(k,t),t=>.012*(1-.854*t**2),(_,t)=>mix(caramel,cream,.56+.42*t),9,22)
  }
  b.tube(t=>membrane(.24+.065*Math.sin(t*5),.05+.71*t),t=>.008*(1-t)+.001,0xffcca2,7,16)
  for(let i=0;i<4;i++){
    const p=membrane(.09,.17+i*.108)
    lock(b,p,p.clone().add(v(.012,-.018,.012*s)),p.clone().add(v(.006,-.024,.029*s)),.008,flax,white)
  }
  return b
}
function muzzle(b:Sculpt){
  const nose=new Sculpt()
  nose.oval(.269,-.089,0,.026,.023,.052,0x795248,22,12,.17)
  const tip=(s:number,u:number,t:number)=>{
    const a=TAU*u
    const l=.029+.0147*t*Math.cos(a)
    const y=.0094*t*Math.sin(a)-.43*(l-.029)
    return v(.296-.046*l-6.64*l*l-.406*y,y-.089,s*l)
  }
  for(const s of [-1,1]){
    nose.grid(22,5,(u,t)=>tip(s,u,t),(_,t)=>mix(0x26171e,0x452628,t*t),true,s<0)
    nose.tube(t=>tip(s,t,1),t=>.00165+.00065*Math.sin(t*TAU),0xa07861,7,23)
    nose.tube([[.286,-.095,0],[.294,-.093,s*.005],[.293,-.089,s*.013]],.0019,0x9c7566,6,9)
    b.tube([[.285,-.108,0],[.281,-.128,.014*s],[.254,-.14,.039*s],
      [.199,-.127,.059*s],[.166,-.111,.055*s]],t=>.00256*(1-.79*t*t),coffee,7,19)
    for(let i=0;i<6;i++){
      const x=.23+(i%3)*.011,y=-.098-.011*(i%2)-.009*Math.floor(i/3)
      const w=skull.side(x,y)
      b.oval(x,y,s*w,.00155,.0017,.0013,0x986551,6,4)
      if(i%2===0)b.tube(t=>v(x+.026*t,y-.013*t*t,s*(w+.026*t)),t=>.00067-.00053*t,flax,4,4)
    }
  }
  nose.tube([[.294,-.088,0],[.29,-.107,0],[.284,-.125,0]],.0019,0x422b2e,6,8)
  const lip=new Sculpt()
  lip.oval(.147,-.103,0,.097,.04,.063,0xd4a374,21,10,-.31)
  lip.oval(.199,-.133,0,.069,.026,.053,0xf4ddbd,22,10,-.155)
  lip.oval(.221,-.13,0,.051,.011,.047,0x72443d,18,8,-.143)
  lip.oval(.249,-.137,0,.026,.008,.042,0x513233,16,6,-.212)
  lip.apply(0,p=>p.sub(v(.072,-.07,0)))
  const beard=new Sculpt(),rng=random(4286)
  for(let i=0;i<13;i++){
    const z=rng(-.029,.029),x=rng(-.026,.018)
    const length=rng(.068,.116)-Math.abs(z)
    lock(beard,v(x,.025,z),v(x*.87-.018,-length*.54,z*.919),
      v(x*.742-.049+.016*Math.sin(i),-length,.67*z),rng(.011,.022),i%4?flax:0xb76c3d,i%4?white:0xffe6b2,v(0,0,1),.573)
  }
  return {nose,lip,beard}
}
export function face(coat:T.Material,details:T.Material){
  const f=new Sculpt(),accents=new Sculpt()
  cheek(f)
  for(const s of [-1,1]){
    horns(accents,s)
    for(let i=0;i<4;i++){
      const q=sideOf(s,.019-.009*i,-.039-i*.009+.008*Math.cos(i*1.3),-.006)
      const end=sideOf(s,q.x-.056+.009*Math.sin(2*i),q.y-.035,.008)
      lock(f,q,q.clone().add(v(-.039,-.012,s*.007)),end,
        .014,i%2?caramel:russet,i%2?0xe49954:0xcd8145,v(0,1,0),.26)
    }
    f.tube(t=>sideOf(s,.101-.062*t,.057+.013*Math.sin(Math.PI*t)+.002*t,-.001),
      t=>.0013+.0065*Math.sin(Math.PI*t)**.65,mix(flax,cream,.32),9,22)
  }
  const rng=random(914)
  for(let i=0;i<13;i++){
    const z=rng(-.046,.046),x=rng(-.056,.025)
    lock(f,v(x,.122,z),v(x+.039,.179-Math.abs(z)*.52,z-.018),
      v(x+.113,.108+rng(-.022,.018),z-.025),.017+rng(0,.012),
      i%5?flax:caramel,i%5?white:flax,v(0,0,1),.64)
  }
  const {nose,lip,beard}=muzzle(f)
  const head=f.mesh(coat),jaw=lip.mesh(coat)
  jaw.position.set(.072,-.07,0)
  const tuft=beard.mesh(coat)
  tuft.position.set(.119,-.078,0)
  jaw.add(tuft)
  const gaze=[-1,1].map(s=>eyes(s,details))
  const ears=[-1,1].map(s=>{
    const mesh=ear(s).mesh(coat)
    mesh.position.set(-.061,.052,s*.095)
    return mesh
  })
  head.add(accents.mesh(details),nose.mesh(details),jaw,...ears,...gaze.map(g=>g.root))
  head.name='Brisa · Kopf'
  const blink=(amount:number)=>{
    for(const eye of gaze)eye.lids.morphTargetInfluences![0]=clamp(amount,0,1)
  }
  return {head,ears,jaw,tuft,blink}
}
