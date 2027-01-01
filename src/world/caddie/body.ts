import * as T from 'three'
import { random, smooth, TAU, v } from '../geometry.ts'
import { mix, Sculpt } from '../golf/sculpt.ts'
import { bell, caramel, coffee, cream, fibre, flax, lock, russet, surface, umber, white } from './coat.ts'

export const trunk=surface([
  [-.484,.012,.014,.565],[-.464,.093,.092,.57],[-.413,.152,.147,.566],
  [-.335,.177,.176,.559],[-.258,.179,.182,.549],[-.154,.192,.191,.524],
  [-.035,.199,.197,.51],[.096,.195,.184,.517],[.211,.192,.17,.549],
  [.303,.176,.153,.568],[.373,.132,.124,.558],[.408,.083,.086,.557],[.425,.009,.009,.566]
])
const brindle=(x:number,y:number,s:number)=>smooth(-x+.014*Math.sin(y*42)+.026*Math.cos(y*18)+s*.021,.219,.246)
export function body(material:T.Material){
  const skin=new Sculpt(),rng=random(35246)
  trunk.dress(skin,p=>{
    const f=fibre(p)
    const s=Math.sign(p.z)
    const saddle=brindle(p.x,p.y-.016*f,s)
    const dark=smooth(-p.x,.28,.59)
    const milk=mix(cream,flax,(1-smooth(p.y,.317,.615))*.43)
    return milk.lerp(mix(caramel,russet,dark*.87),saddle*smooth(p.y+s*.02,.368,.54))
      .lerp(new T.Color(white),.71*bell((p.x+.413)/.049,(p.y-.606)/.07))
      .multiplyScalar(.866+.146*smooth(p.y,.329,.59)+.033*f)
  },44,4,(q,a)=>{
    q.y+=.018*bell((q.x-.211)/.072)*Math.max(0,Math.cos(a))**4
    q.z*=1-.045*bell((q.x+.198)/.065,(q.y-.541)/.079)
  })
  // Guards of longer hair along the breast, flanks and haunches.
  for(const s of [-1,1]){
    for(let i=0;i<30;i++){
      const chest=i<16
      const x=chest?rng(.271,.389):rng(-.435,.186)
      const y=chest?rng(.48,.538):trunk.at(x).x-trunk.at(x).d*rng(.63,.832)
      const z=trunk.side(x,y)*s,fall=chest?.064:.038
      const base=v(x,y,z*.87),k=chest?.13:-.51
      const delta=v(k*fall,-rng(.77,1.21)*fall,s*.004)
      lock(skin,base,base.clone().add(v(delta.x+.005,delta.y*.45,s*.007)),
        base.clone().add(delta),rng(.008,.015),x<-.29?caramel:flax,cream,v(1,0,0),.62,5)
    }
  }
  const tail=new Sculpt()
  tail.tube([[.02,-.013,0],[-.031,.01,0],[-.086,.072,0],[-.116,.134,0]],
    t=>.038*(.82+.31*Math.sin(t*Math.PI)-.69*t*t),(_,t)=>mix(caramel,white,t),13,13)
  for(let i=0;i<17;i++){
    const s=rng(-1,1),x=rng(-.12,-.077),y=rng(.122,.184)-.046*s*s
    lock(tail,v(-.029,.026,.027*s),v(-.102,.089,s*.055),v(x,y,s*.037),
      .016,i%5?caramel:flax,i%4?white:0xf7c576,v(1,0,0),.48)
  }
  const root=skin.mesh(material),brush=tail.mesh(material)
  brush.position.set(-.428,.626,0)
  root.add(brush)
  return {root,brush}
}

export const throatBase=v(.252,.565,0)
export const throatLength=.431
export function throat(material:T.Material){
  const b=new Sculpt()
  b.weight(p=>[0,1,smooth(p.y,.052,.247)*(1-smooth(p.y,.231,.419)),2,smooth(p.y,.231,.419)])
  b.ring([[-.073,.099,.098],[-.028,.168,.141],[.047,.17,.142],
    [.121,.149,.124],[.238,.119,.099],[.312,.098,.091],[.388,.085,.081],
    [.435,.081,.078],[.489,.002,.003]],(u,t,p)=>{
      const light=.972+.025*fibre(p)+.019*Math.cos(TAU*19*u)
      return mix(cream,flax,.18+.12*Math.sin(TAU*u)).multiplyScalar(light*(1-.18*smooth(t,.54,1)))
    },40,5)
  const rng=random(842)
  for(let i=0;i<26;i++){
    const s=rng(-1,1),y=rng(.073,.243)
    const x=(.182-y*.248)*Math.sqrt(1-.65*s*s)
    lock(b,v(x,y,.084*s),v(x+.031,y-.028,.094*s),v(x+.007,y-rng(.068,.103),.097*s),
      .019,flax,white,v(0,0,1),.54)
  }
  const mesh=new T.SkinnedMesh(b.geometry(),material)
  const bones=[0,.222,throatLength].map((y,i)=>{
    const bone=new T.Bone()
    bone.name=['Brust','Hals','Genick'][i]
    bone.position.y=y
    mesh.add(bone)
    return bone
  })
  mesh.bind(new T.Skeleton(bones))
  mesh.castShadow=mesh.receiveShadow=true
  mesh.boundingSphere=new T.Sphere(v(.41,.59,0),.784)
  return {mesh,bones}
}

// Hoof sections also define the underside used by terrain contact.
export const hoofRings=[
  [-.07,.041,.016,.026,.022],[-.068,.053,.021,.022,.022],
  [-.062,.056,.021,.022,.021],[-.046,.048,.02,.018,.019],
  [-.026,.036,.015,.013,.016],[-.018,.027,.014,.01,.013]
] as const
function claw(material:T.Material){
  const b=new Sculpt()
  for(const s of [-1,1]){
    b.ring(hoofRings.map(([y,d,r,x,z])=>[y,d,r,x,z*s]),
      (_,t,q)=>mix(0x33262b,0x76513b,.16+.55*smooth(t,.49,1)+.09*fibre(q)),14,2)
    b.oval(-.024,.012,s*.017,.011,.022,.009,coffee,9,7,-.41)
  }
  b.oval(.009,-.015,0,.033,.026,.032,0x82533d)
  return b.mesh(material)
}

// Skin is continuous from haunch to pastern. Bending positions come from
// the gait solver, independently of breathing, the saddle and head motion.
export function leg(material:T.Material,s:number,front:boolean){
  const b=new Sculpt()
  const x=front?.266:-.289
  const p0=front?.55:.575
  const knee=front?.384:.415,ankle=.225
  const a=front?-.038:.074,hock=front?.018:-.075
  const centers=[v(x,p0,0),v(x+a,knee,0),v(x+hock,ankle,0),v(x-.011,.07,0)]
  b.weight(p=>{
    if(p.y>.308)return [1,0,smooth(p.y,knee-.058,knee+.044)]
    if(p.y>.119)return [2,1,smooth(p.y,ankle-.042,ankle+.048)]
    return [2]
  })
  b.ring([[.045,.019,.019,x+.001],[.062,.03,.03,x-.003],[.088,.028,.026,x-.012],
    [.139,.024,.022,x-.01+hock*.4],[.188,.027,.025,x+hock*.869],[ankle,.042,.034,x+hock],
    [.253,.039,.037,x+hock*.926],[.319,.046,.046,x+(hock+a)*.5],
    [knee,front?.071:.084,front?.056:.071,x+a],[.478,.103,.08,x+a*.33],
    [p0,front?.102:.129,front?.079:.095,x],[p0+.063,.078,.066,x-.021],[p0+.116,.001,.001,x-.024]],
    (_,t,q)=>{
      const f=fibre(q),u=q.y+.017*Math.cos(q.z*69)+.008*f
      const stocking=.158+.041*(s<0?1:0)+(front?.011:.048)
      const foot=mix(umber,caramel,smooth(q.y,.06,.131))
      const milk=mix(flax,cream,smooth(q.y,.105,.32))
      const marking=front?.2*bell((q.x-.203)/.09,(q.y-.359)/.087):brindle(q.x,q.y-.022*f,s)*smooth(u,.31,.52)
      return milk.lerp(mix(caramel,russet,.135+.16*t),marking)
        .lerp(foot,1-smooth(u,stocking-.014,stocking+.005)).multiplyScalar(.934+.05*f)
    },22,3)
  const mesh=new T.SkinnedMesh(b.geometry(),material)
  const bones=centers.slice(0,3).map((p,i)=>{
    const bone=new T.Bone()
    bone.name=(front?'Vorderlauf':'Hinterlauf')+' '+s+' · '+i
    bone.position.copy(p)
    mesh.add(bone)
    return bone
  })
  mesh.bind(new T.Skeleton(bones))
  mesh.castShadow=mesh.receiveShadow=true
  mesh.boundingSphere=new T.Sphere(v(),1.19)
  const hoof=claw(material)
  return {mesh,bones,hoof,centers,front,s}
}
