import * as T from 'three'
import { Batch, smooth, v } from '../world/geometry.ts'
import { Bones, sides, lr, type Joint } from './animal.ts'
import { birds } from './birds.ts'
import { burrow, scrubland } from './small.ts'
import { pasture, pets } from './herd.ts'

const sculpts=new Map<string,Bones>()
export function sculpture(key:string){
  let b=sculpts.get(key)
  if(!b){
    b=new Bones()
    if(!pasture(key,b)&&!pets(key,b)&&!burrow(key,b)&&!scrubland(key,b)&&!birds(key,b))throw new Error('Unbekanntes Tier '+key)
    sculpts.set(key,b)
  }
  return b
}

const profile=(key:string)=>key==='shore-crab'||key==='peafowl'?-1.26:key==='swallowtail'?-.86:-.37
export function fauna(key:string,b:Batch){
  for(const p of sculpture(key).parts)b.add(p.batch,v(),profile(key))
}

/** Each rigid part binds to exactly one bone. A whole animal, including the
 * head, two ears and four feet, still needs only one draw and shadow pass. */
const skins=new Map<string,{geo:T.BufferGeometry,center:T.Vector3,span:number}>()
export function skin(key:string,sculpt:Bones){
  const cached=skins.get(key)
  if(cached)return cached
  const b=new Batch()
  const count=sculpt.parts.reduce((n,p)=>n+p.batch.pos.length/3,0)
  const indices=new Uint16Array(count*4),weights=new Float32Array(count*4)
  let cursor=0
  sculpt.parts.forEach(({batch},i)=>{
    b.add(batch,v())
    for(let j=0;j<batch.pos.length;j+=3){
      indices[cursor]=i
      weights[cursor]=1
      cursor+=4
    }
  })
  const geo=b.geometry()
  geo.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
  geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  const box=new T.Box3()
  const p=geo.getAttribute('position'),point=v(),up=v(0,1,0)
  for(let i=0;i<p.count;i++)box.expandByPoint(point.fromBufferAttribute(p,i).applyAxisAngle(up,profile(key)))
  const center=box.getCenter(v())
  center.y=box.min.y
  const span=Math.max(...box.getSize(v()).toArray())
  const data={geo,center,span}
  skins.set(key,data)
  return data
}

export class Animal {
  root=new T.Group()
  mesh:T.SkinnedMesh
  joints=new Map<Joint,T.Bone>()
  gait:Bones['gait']
  key:string
  span:number
  center:T.Vector3
  constructor(key:string,material:T.Material){
    this.key=key
    const sculpt=sculpture(key)
    this.gait=sculpt.gait
    const {geo,span,center}=skin(key,sculpt)
    this.span=span
    this.center=center
    const mesh=this.mesh=new T.SkinnedMesh(geo,material)
    this.root.add(mesh)
    const bones=sculpt.parts.map(p=>{
      const joint=new T.Bone()
      joint.name=p.key
      joint.position.copy(p.at)
      if(p.parent)joint.position.sub(sculpt.parts.find(k=>k.key===p.parent)!.at)
      this.joints.set(p.key,joint)
      ;(p.parent?this.joints.get(p.parent)!:mesh).add(joint)
      return joint
    })
    mesh.bind(new T.Skeleton(bones))
    mesh.castShadow=mesh.receiveShadow=true
    mesh.boundingSphere=new T.Sphere(v(0,.35*span,0),span*1.14)
  }

  onPlinth(scale:number){
    this.root.scale.setScalar(scale/this.span)
    this.mesh.rotation.y=profile(this.key)
    this.mesh.position.copy(this.center).negate()
  }

  animate(t:number,walk=0,phase=0,jump=0){
    const j=this.joints,k=this.key
    const body=j.get('body')!,head=j.get('head'),neck=j.get('neck'),tail=j.get('tail')
    const slow=Math.cos(t*.69), wave=Math.sin(t*2.39), step=Math.sin(phase)
    const snack=smooth(Math.sin(t*.51+.5),.44,.975)*(.971+.029*Math.cos(t*6))*(1-walk)
    const graze=this.gait==='graze'?snack:0, hop=this.gait==='hop'
    const peck=this.gait==='peck'?Math.max(0,Math.sin(t*2.83))**4*snack:0
    const bend=this.gait==='stalk'?snack:0
    body.position.y=this.span*(.004*wave+.013*walk*Math.abs(step))
    body.rotation.z=.008*wave+.022*walk*step
    if(neck){
      const tilt=k==='fallow-fawn'?1.562:k.startsWith('fallow')?1.651:k==='donkey'?1.235:k==='cow'?1.083:k==='lamb'?1.103:1.218
      neck.rotation.z=-graze*tilt-(k==='hen'?1.971:k==='chick'?1.589:1.153)*peck-.66*bend+.033*wave
    }
    if(head){
      head.rotation.z=(slow*.077+.07*Math.sin(t*1.77))*(1-.79*graze)+graze*.59-peck*.49-bend*.38-.17*jump
      head.rotation.y=(.27*slow+.41*smooth(Math.sin(t*.327),.71,1))*(1-.88*graze)
      head.rotation.x=.114*Math.sin(t*.965)*(1-graze)
    }
    if(tail){
      tail.rotation.y=(k==='dog'?.67:.32)*Math.sin(t*(k==='dog'?4.14:2.17))
      tail.rotation.z=(k==='peafowl'?.028:.09)*Math.cos(t*2.84)+.17*jump
    }
    for(const s of sides){
      const ear=j.get('ear'+lr(s) as Joint)
      if(ear){
        ear.rotation.x=s*(.11+.28*Math.max(0,Math.cos(t*2.1+s))**18)
        ear.rotation.z=.079*Math.cos(t*2.13)+.334*jump
      }
      const wing=j.get('wing'+lr(s) as Joint)
      if(wing)wing.rotation.x=-s*(this.gait==='flutter'?.53+.74*Math.sin(t*17.4):.078*Math.sin(t*1.62))
      const rear=j.get('rear'+lr(s) as Joint),foot=j.get('foot'+lr(s) as Joint)
      if(rear)rear.rotation.z=hop?-.6*jump:-s*step*walk*.29
      if(foot)foot.rotation.z=hop?.27*jump:s*step*walk*.28
    }
  }

  dispose(){
    this.mesh.skeleton.dispose()
    this.root.removeFromParent()
  }
}
