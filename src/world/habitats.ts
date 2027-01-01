import type { Engine, Fixture, Hole } from '../engine.ts'
import { Lie } from '../engine.ts'
import { clamp, random, smooth, TAU } from './geometry.ts'
import type { Plant } from './planting.ts'

// Numbers refer to the public field guide. A family appears together.
// Distances set the longest dimension of each model in island metres.
const lengths=[
  1.53,.975,2.13,2.29,2.074,1.77,1.08,1.416,.96,
  .577,.754,.642,.51,.735,.824,.293,.51,.315,
  .77,.284,.919,.34,1.765,1.473,.446,.423,2.314,
]
export const sizeOf=(id:number)=>lengths[id-208]
const flock=[208,209,208,209], herd=[212,213,214], pond=[228,229,229,229]
const brood=[226,227,227], warren=[218,217], lawn=[217,217,218], marsh=[230,230,231]
const meadow=[225,225,225]
type Row=[tee:number[],middle:number[][],green:number[]]
const neighbours:Row[]=[
  [[216],[brood,[215,210],flock,[231],[216],pond],[216,216]],
  [warren,[[222],[210,210],brood,[220],flock],[210]],
  [[217,217],[[231],pond,[221,222],[230,230]],[208,209]],
  [[213,214],[[219],herd,[211,211],lawn,[219,220],herd],[212,213]],
  [brood,[[218],flock,[215],brood,[221],[210]],[226,227]],
  [[210],[flock,[215],lawn,[211,211],flock],[211,209]],
  [pond,[[231],[223,223],pond,[233,233]],[234]],
  [[220],[[221],brood,[234],[232],[210,215]],warren],
  [[208,209],[[210],flock,[215],herd,[222],flock,[215],lawn],[212]],
  [[234],[[217],herd,[232,232],[234],brood],[234]],
  [[221],[[208,209],[231],[210,215],flock,[232,218]],[218,217]],
  [[231],[[224,224],[231],pond,[221,222]],[228,229]],
  [[218],[[232],[221],flock,brood,[215],lawn],[208,209]],
  [[211],[[210,210],flock,[221,222],[219],herd],[213,214]],
  [[219],[[219,219],herd,[218],[220],[212,213],herd],[213]],
  [[215],[[216],[231],brood,[218]],[210]],
  [[230,230],[marsh,[233],[223,223],pond,[221],marsh],[231,230]],
  [[216,215],[brood,[210],[211,211],flock,[215],[216],herd,pond],[216]],
]

/** Find level pieces of turf outside the corridor. The only places on
 * closely mown grass are the margins of the tee and three little visitors.
 * These sites are visual, never sent to the physics engine as obstacles. */
export function wildlifeSites(e:Engine,h:Hole,fixtures:Fixture[],sea:number,garden:Plant[]){
  const {n,length}=h,rng=random(318786+n*332)
  const land=(x:number,z:number)=>e.land(n,x,z)
  const [tee,middle,green]=neighbours[n-1]
  const animals:Plant[]=[]
  const trees=garden.filter(p=>p.type==='grove'||p.type==='fixture'||p.type==='ruin')
  const near=(x:number,z:number,p:Plant,r:number)=>(p.x-x)**2+(p.z-z)**2<r*r
  function spot(id:number,x:number,z:number,yaw:number,zone:'tee'|'outer'|'side',height=0){
    const g=land(x,z)
    const scale=sizeOf(id)*rng(.905,1.115)
    if(g.inland<3.8||g.lie===Lie.water||g.lie===Lie.green||g.lie===Lie.sand||g.lie===Lie.stone)return false
    if(zone==='outer'&&g.lie!==Lie.rough&&g.lie!==Lie.lavender)return false
    if(zone!=='tee'&&(Math.abs(g.lateral)<e.width(n,z)-4||z<11.5))return false
    if(Math.hypot(x,z-length)<h.radius+2.35||Math.abs(x)<3.05&&z<17)return false
    if((n===18||n===1)&&z>length-98&&x>21.5||n===10&&z>length-7||n===9&&Math.abs(z-193)<6)return false
    const radius=.37*scale+.43
    if(fixtures.some(f=>(x-f.x)**2+(z-f.z)**2<(radius+Math.max(f.rx,f.rz))**2))return false
    if(trees.some(p=>near(x,z,p,radius+p.scale*(p.type==='ruin'?.61:.124))))return false
    if(animals.some(p=>near(x,z,p,radius+.43*p.scale)))return false
    const slope=e.slope(n,x,z)
    if(Math.hypot(slope.x,slope.z)>.219)return false
    const min=g.y-.27
    if(land(x+radius,z).y<min||land(x-radius,z).y<min||land(x,z+radius).y<min||land(x,z-radius).y<min)return false
    animals.push({id,x,y:g.y+height,z,slope,yaw,scale,tone:rng(0,TAU),shape:rng(.824,1.14),type:'animal'})
    return true
  }
  const bank=[1,-1,-1,-1,1,1,-1,1,-1,-1,1,-1,-1,-1,-1,1,-1,1][n-1]
  tee.forEach((id,j)=>{
    for(let i=0;i<16;i++){
      const tall=sizeOf(id)>1.02
      const x=bank*(tall?5.25:3.88)+bank*(j*.86+rng(-.17,.54))
      const z=(tall?8.2:4.15)+j*1.41+rng(-.67,.88)
      if(spot(id,x,z,bank===1?rng(2.07,2.77):rng(.39,.92),'tee'))break
    }
  })
  // Butterflies always start above the flowers, on the other side.
  for(let i=0;i<3;i++){
    const z=1.75+i*2.08
    spot(225,-bank*(3.74+z*.388),z,rng(0,TAU),'tee',rng(.72,1.14))
  }
  function family(ids:number[],target:number,side:number,edge:number){
    let x=0,z=target
    const yaw=side===1?rng(2.35,3.98):rng(-.548,.696)
    for(let j=0;j<ids.length;j++){
      const id=ids[j]
      for(let i=0;i<65;i++){
        const s=i>39?-side:side
        const reach=i<20?5.6:18.5
        const a=rng(0,TAU),d=rng(.75,2.75)+sizeOf(ids[0])*.356
        const zz=!j?target+rng(-reach,reach):z+Math.cos(a)*d
        const xx=!j?e.route(n,zz)+s*(e.width(n,zz)+edge+rng(.43,i>18?9.5:3.8)):x+Math.sin(a)*d
        if(spot(id,xx,zz,yaw+rng(-.43,.43),'outer',id===225?rng(.88,1.35):0)){
          if(!j){x=xx;z=zz}
          break
        }
        if(!j&&i===64)return
      }
    }
  }
  middle.forEach((ids,i)=>{
    const wet=[223,224,228,230,231,233].includes(ids[0])
    const z=length*(i+1)/(middle.length+1)
    family(ids,z,wet||i%3===0?sea:-sea,wet?1.12:2.17)
    if(i%2===1)family(meadow,z+4,i%3?-sea:sea,.13)
  })
  family(green,length-7,-sea,.46)
  if([5,12,16].includes(n)){
    const z=length*.41
    spot(n===12?224:218,e.route(n,z)+sea*(e.width(n,z)-1.75),z,rng(0,TAU),'side')
  }
  // Clear a small irregular pocket at the feet. Preserve physical trees,
  // ruins, flowers under butterflies and all the surrounding ground cover.
  const feet=animals.filter(a=>a.id!==225)
  const wild=garden.filter(p=>{
    if(p.type==='fixture'||p.type==='grove'||p.type==='ruin')return true
    return !feet.some(a=>near(p.x,p.z,a,.51+a.scale*.34+p.scale*.433))
  })
  return [...wild,...animals]
}

/** Mobile/flying visitors follow bounded paths in their original clearings.
 * Distances are integrated first, so a foot can cancel every bit of travel
 * between planting and lifting. Pauses differ even for members of one herd. */
export function wander(p:Plant,t:number){
  const u=t*p.shape+p.tone*7
  const flutter=p.id===225,hop=[217,218,223,232,233].includes(p.id)
  const rest=[219,230,234].includes(p.id),crab=p.id===224,slow=p.id===221
  const frog=p.id===223
  const tiny=p.id===222||p.id===220||p.id===227||p.id===229
  const seed=Math.sin(p.tone*7.13+p.yaw)
  const cycle=(slow?37.1:tiny?20.3:hop?23.09:28.27)+1.62*seed
  const loop=((u%cycle)+cycle)%cycle
  const back=loop>=cycle*.5
  const half=loop-(back?cycle*.5:0)
  const time=half-2.61-.513*seed-(back?.839:0)
  const count=hop?(frog?1:p.id>=232?3:2):slow?2:crab||tiny?4:p.id===215?3:2
  const rate=slow?2.54:hop?(frog?.917:p.id>=232?.429:.683):tiny?.566:crab?.702:1.393
  const duration=count*rate
  const progress=clamp(time/duration,0,1)
  const steps=progress*count,beat=steps%1
  const run=clamp((beat-.139)/.702,0,1)
  const arc=4*run*(1-run)
  const jump=hop?arc:0
  const crouch=hop&&steps>0&&steps<count?Math.sin(Math.PI*(beat<.139?beat/.139:
    beat>.841?(1-beat)/.159:0))**2:0
  const fraction=hop?(Math.floor(steps)+smooth(run,0,1))/count:smooth(progress,0,1)
  const distance=rest?0:slow?.186:frog?.44:hop?.707:p.id===222?.454:Math.min(.635,p.scale*.454)
  const along=distance*((back?1-fraction:fraction)-.5)
  const edge=cycle*.5-.53
  const turn=rest||crab||flutter?0:smooth(half,edge-(slow?4.1:tiny?1.87:2.81),edge)
  const pivot=turn>0&&turn<1
  const sign=back?-1:1
  const spin=pivot?sign*Math.PI/3:0
  const turning=Math.sin(Math.PI*turn)
  const walk=rest||pivot?0:hop?jump:Math.sin(progress*Math.PI)
  let yaw=p.yaw+(crab||rest?0:Math.PI*(back?1-turn:turn))
  const heading=p.yaw+(crab?Math.PI*.5:0)
  let dx=Math.cos(heading)*along,dz=-Math.sin(heading)*along
  let height=jump*p.scale*(frog?.554:p.id>=232?.299:.254)
  if(flutter){
    // Align the wings to the tangent of an ellipse instead of flying sideways.
    const a=1.106*u+.381*Math.sin(.63*u),k=.31+.076*Math.sin(.381*u)
    const x=.425*Math.cos(a),z=k*Math.sin(a)
    const ca=Math.cos(p.yaw),sa=Math.sin(p.yaw)
    dx=ca*x+sa*z
    dz=-sa*x+ca*z
    const speed=1.106+.24*Math.cos(.63*u)
    const vx=-.425*Math.sin(a)*speed,vz=k*Math.cos(a)*speed+.029*Math.cos(.381*u)*Math.sin(a)
    yaw=p.yaw+Math.atan2(-vz,vx)
    height=.201*Math.cos(u*2.49)+.084*Math.sin(u*3.48)
  }
  const y=p.y+height+p.slope!.x*dx+p.slope!.z*dz
  const phase=pivot?turn*3*TAU:fraction*count*TAU
  return {x:p.x+dx,y,z:p.z+dz,yaw,walk,jump,turning,phase,time:u,height,
    stride:pivot?0:distance/count/p.scale*(crab?sign:1),spin,crouch,hop,crab}
}
