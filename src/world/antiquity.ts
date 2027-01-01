import type { Engine, Fixture, Hole } from '../engine.ts'
import { Lie } from '../engine.ts'
import { random, TAU, tint, v, Batch } from './geometry.ts'
import { ashlar } from '../nature/hellas.ts'
import { preferred } from '../nature/priorities.ts'
import type { Plant } from './planting.ts'

// Course-specific sets. The first entry is the main sight, the rest are
// discoveries farther along the path or closer to the edge of the green.
// Each tuple gives the catalogue id, distance down the hole and width in m.
type Site=[id:number,fraction:number,width:number]
const ruins:Site[][]=[
  [[189,.31,12],[205,.73,8],[201,.96,4.1]],
  [[195,.58,29],[204,.16,3.8],[203,.78,9.3]],
  [[191,.92,14.4],[198,.43,4.2]],
  [[197,.18,15],[188,.61,16],[200,.84,4.9]],
  [[196,.44,16],[201,.28,4.4],[199,.93,10.6]],
  [[206,.29,14],[203,.66,8.1],[204,.94,3.4]],
  [[192,.79,13.2],[205,.32,7.9],[202,1.08,6.6]],
  [[207,.36,16.3],[188,.66,12.4],[204,.84,3.7]],
  [[190,.21,24],[195,.61,19],[203,.96,8.7]],
  [[193,.76,26],[194,.34,14],[198,.19,4.9],[202,.59,7.2]],
  [[188,.26,17],[199,.71,12],[203,.91,9.3]],
  [[204,.08,3.66],[201,.01,3.52]],
  [[194,.29,17.4],[200,.73,5.6],[202,.96,6.8]],
  [[197,.69,15],[198,.21,5.3],[196,.93,10.2]],
  [[189,.24,10.4],[191,.64,13.6],[201,.85,4.3]],
  [[206,.31,11.4],[203,.74,7.4]],
  [[190,.79,24],[207,.31,16.4],[200,.54,4.7]],
  [[199,.24,13.4],[195,.66,24],[205,.84,8.4],[201,.94,4.1]],
]

export function antiquities(e:Engine,h:Hole,fixtures:Fixture[],sea:number,garden:Plant[]){
  const rng=random(h.n*207+377)
  const sites:Plant[]=[]
  const land=(x:number,z:number)=>e.land(h.n,x,z)
  // Keep the first occurrence of every landmark. Where a repeated ruin
  // has an equivalent footprint, favour a related form in the selection.
  const repeats:Record<number,number>={194:188,196:199,197:189,198:201,200:202,204:201,205:203,207:206}
  const earlier=ruins.slice(0,h.n-1).flat()
  const plan=ruins[h.n-1]
  for(const [original,fraction,scale] of plan){
    const alt=repeats[original]
    const change=!preferred(original)&&preferred(alt)&&earlier.some(([id])=>id===original)&&
      !plan.some(([id])=>id===alt)&&!sites.some(s=>s.id===alt)
    const id=change?alt:original
    let best:Plant|undefined, value=Infinity
    const radius=scale*.54+.85
    const target=fraction*h.length
    const face=sea*Math.PI*.682+rng(-.2,.2)
    for(let i=0;i<118;i++){
      const z=target+rng(-1,1)*Math.min(h.length*.166,52)
      const edge=radius+2.55+rng(0,20)
      const x=e.route(h.n,z)-sea*(e.width(h.n,z)+edge)
      const g=land(x,z)
      if((g.lie!==Lie.rough&&g.lie!==Lie.lavender)||g.inland<radius+4||Math.hypot(x,z)<radius+17)continue
      if(Math.hypot(x,z-h.length)<h.radius+radius+7)continue
      if(h.n===10&&z+radius>h.length-7)continue
      if(h.n===8&&z<215&&Math.abs((z-20)%42-21)<radius+4)continue
      if(fixtures.some(f=>Math.hypot(x-f.x,z-f.z)<radius+Math.max(f.rx,f.rz)+2))continue
      if(sites.some(s=>Math.hypot(x-s.x,z-s.z)<radius+s.scale*.63+3))continue
      let min=g.y,max=g.y
      for(let j=0;j<12;j++){
        const a=j*TAU/12
        const base=land(x+Math.sin(a)*radius,z+Math.cos(a)*radius)
        if(base.inland<3.6||base.lie<Lie.rough||base.lie===Lie.sand||base.lie===Lie.stone){
          max=1e5
          break
        }
        min=Math.min(min,base.y);max=Math.max(max,base.y)
      }
      const hill=max-min
      if(hill>scale*.41)continue
      const cost=hill/scale*28+Math.abs(z-target)*.088+edge*.064
      if(cost>=value)continue
      best={id,x,y:g.y+.31*(max-g.y)-scale*.019,z,yaw:face,scale,tone:.98,shape:1,type:'ruin'}
      value=cost
    }
    if(best)sites.push(best)
  }
  // Clear a view through the grove from the approach and leave wildflowers
  // at the foot of the stonework. Never remove a physical obstacle.
  const greens=garden.filter(p=>p.type==='fixture'||!sites.some(s=>{
    const d=Math.hypot(p.x-s.x,p.z-s.z)
    if(d<s.scale*.532+p.scale*.34)return true
    if(p.scale<2.6)return false
    const depth=(p.x-s.x)*sea
    const u=Math.sin(s.yaw),w=Math.cos(s.yaw)
    const along=(p.x-s.x)*u+(p.z-s.z)*w
    const across=(p.x-s.x)*w-(p.z-s.z)*u
    return (depth>0&&depth<36&&Math.abs(p.z-s.z+depth*.55)<s.scale*.43+p.scale*.32)||
           (along>0&&along<s.scale*1.58&&Math.abs(across)<s.scale*.465+p.scale*.42)
  }))
  return [...greens,...sites]
}

/** Give each ruin a shallow cut stone terrace following its local plan.
 * The stepped substructure extends down into the bank where grade changes. */
export function foundations(e:Engine,h:Hole,sites:Plant[]){
  const b=new Batch(),rng=random(h.n+4320)
  const plans=[[1,.41],[.76,.38],[1,.64],[1,1],[1,.6],[1,.79],[1,.61],[1,.3],
    [1,.81],[1,.48],[.47,.48],[.8,.74],[1,.79],[1,.72],[1,.81],[1,.62],[1,.9],[1,1],[1,.97],[.8,1]]
  for(const {id,x,y,z,yaw,scale,type} of sites){
    if(type!=='ruin')continue
    const [w,d]=plans[id-188]
    const terrace=new Batch(),tone=tint(0xe4c296,rng(.91,1.02))
    const stones=scale*.063
    if([191,205,206].includes(id)){
      terrace.post(0,-scale*.23,0,scale*.235,scale*.586,scale*.489,tone,16)
    }else{
      const width=w*scale,depth=d*scale
      const pieces=Math.ceil(width/3.3)
      for(let j=0;j<pieces;j++){
        const u=(j+.5)*width/pieces-width*.5
        const thickness=scale*.174+.41
        ashlar(terrace,u,-thickness,0,width/pieces,thickness+.021,depth,tone,.14)
      }
    }
    b.add(terrace,v(x,y,z),yaw)
    for(let j=0;j<32;j++){
      const a=j*2.39
      const u=Math.cos(a)*w*scale*rng(.52,.73)
      const t=Math.sin(a)*d*scale*rng(.51,.8)
      const px=x+u*Math.cos(yaw)+t*Math.sin(yaw),pz=z+t*Math.cos(yaw)-u*Math.sin(yaw)
      const ground=e.land(h.n,px,pz)
      if(ground.lie<Lie.rough)continue
      const s=stones*rng(.23,.72)
      b.blob(px,ground.y+.027,pz,s*1.41,s*.7,s,tint(j%4?0xd4aa83:0x86a155,rng(.78,1.14)),0,.23,rng(-.38,.38))
    }
  }
  return b
}
