import * as T from 'three'
import type { Stride } from './stride.ts'
import { Sculpt, type Vec } from '../../world/golf/sculpt.ts'
import { TAU, clamp, smooth, v } from '../../world/geometry.ts'

export type Tier=0|1|2
export type Joint={key:string,parent?:string,at:Vec}
export type Control=Map<string,T.Bone>
export type Mood={t:number,walk:number,phase:number,jump:number,wind:number,breath:number,
  focus:number,blink:number,glance:number,listen:number,turn:number,notice:number,rise:number,stride?:Stride}
export type Action=(j:Control,m:Mood)=>void
export type Plan={parts:Joint[],offsets:Vec[],actions:Action[],geo:T.BufferGeometry,span:number,center:Vec,size:Vec,users:number}
export const sides=[-1,1] as const
export const axisZ=v(0,0,1)
export const profile=(key:string)=>key==='shore-crab'||key==='peafowl'?-1.26:key==='swallowtail'?-.86:-.37
export const bump=(t:number,c:number,w:number)=>Math.exp(-((t-c)**2)/(w*w))
export const oscillate=(t:number,offset=0)=>.5+.5*Math.sin(t*TAU+offset)
export function interval(t:number,loop:number,a:number,b:number,ease:number){
  const u=(t%loop+loop)%loop
  return smooth(u,a,a+ease)*(1-smooth(u,b-ease,b))
}

/** All levels keep precisely the same bind pose, controls and step timing.
 * Only tessellation, small coat details and the number of feather barbs vary. */
export class Anatomy extends Sculpt {
  key:string
  tier:Tier
  parts:Joint[]=[]
  actions:Action[]=[]
  constructor(key:string,tier:Tier) {
    super()
    this.key=key
    this.tier=tier
  }
  get fine(){return this.tier===2}
  get near(){return this.tier>0}
  override grid(...args:Parameters<Sculpt['grid']>){
    const [n,m,shape,dye,closed,reverse]=args
    const ratio=[.248,.52,1][this.tier]
    return super.grid(Math.min(n,Math.max(closed?4:2,Math.round(n*ratio))),
      Math.min(m,Math.max(3,Math.round(m*ratio))),shape,dye,closed,reverse)
  }
  index(key:string) {
    const ix=this.parts.findIndex(j=>j.key===key)
    if(ix<0)throw Error('Missing joint '+this.key+' / '+key)
    return ix
  }
  joint(key:string,parent:string|undefined,at:Vec) {
    if(parent)this.index(parent)
    if(this.parts.some(j=>j.key===key))throw Error('Duplicate joint '+key)
    const ix=this.parts.push({key,parent,at})-1
    this.weight(ix)
    return ix
  }
  part(key:string){return this.weight(this.index(key))}
  blend(a:string,b:string,f:(p:Vec,u:number,t:number)=>number){
    const ai=this.index(a),bi=this.index(b)
    return this.weight((p,u,t)=>[ai,bi,clamp(f(p,u,t),0,1)])
  }
  bake():Plan {
    const geo=this.geometry()
    const box=new T.Box3()
    const p=geo.getAttribute('position'),point=v(),up=v(0,1,0)
    const yaw=new T.Quaternion().setFromAxisAngle(up,profile(this.key))
    for(let i=0;i<p.count;i++)box.expandByPoint(point.fromBufferAttribute(p,i).applyQuaternion(yaw))
    const center=box.getCenter(v())
    center.y=box.min.y
    const size=box.getSize(v())
    const span=Math.max(...size.toArray())
    const {parts,actions}=this
    const offsets=parts.map(p=>p.parent?p.at.clone().sub(parts[this.index(p.parent)].at):p.at.clone())
    this.pos=[];this.col=[];this.ix=[];this.bones=[];this.weights=[]
    return {geo,parts,offsets,actions,center,span,size,users:0}
  }
}

export function temperament(t:number,walk:number,phase:number,jump:number,wind:number,turn:number):Mood{
  const time=t+.19*Math.sin(t*.64)
  const blink=Math.max(bump(time%5.9,1.73,.077),bump(time%5.9,2.042,.058)*.68,
    bump(time%5.9,4.84,.083),bump(t%17.28,12.61,.57)*.88)
  const glance=interval(time,17.2,2.41,5.97,.712)-interval(time,17.2,8.35,12.57,.79)
    +.18*Math.sin(t*.8+.17)*Math.sin(t*1.52)
  const listen=interval(t,16.9,4.11,6.51,.59)+interval(t,21.88,16.8,19,.49)
  return {t,walk,phase,jump,wind,turn,blink,glance,listen,notice:0,rise:0,
    focus:.76*glance+.19*Math.sin(1.7*t),breath:Math.sin(2.42*t+.24*Math.sin(t*.9))}
}

// Absolute pose restoration makes scrubbing and distance changes reversible.
export function animate(plan:Plan,j:Control,m:Mood) {
  for(let i=0;i<plan.parts.length;i++){
    const joint=j.get(plan.parts[i].key)!
    joint.position.copy(plan.offsets[i])
    joint.quaternion.identity()
    joint.scale.set(1,1,1)
  }
  for(const pose of plan.actions)pose(j,m)
}
