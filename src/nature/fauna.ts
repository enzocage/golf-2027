import * as T from 'three'
import { v } from '../world/geometry.ts'
import type { Attention } from './creatures/attention.ts'
import type { Stride } from './creatures/stride.ts'
import { Anatomy, animate, profile, temperament, type Tier, type Plan } from './creatures/rig.ts'
import { lacustrine, pond } from './creatures/pond.ts'
import { shore, tide } from './creatures/tide.ts'
import { herringGull } from './creatures/gull.ts'
import { fowl } from './creatures/bird.ts'
import { winged } from './creatures/plumage.ts'
import { companion, neighbours } from './creatures/neighbours.ts'
import { grazing, pasture } from './creatures/pasture.ts'

const gallery=new Map<string,Plan>()
// The studio can cycle through the entire island. Keep small silhouettes
// and only a handful of recently used close-ups. Active birds and animals
// in the field may still refer to the same geometry when another is closed.
function trim(){
  if(gallery.size<6)return
  let high=0,medium=0
  for(const [id,p] of [...gallery].reverse()){
    if(p.users||id.endsWith('0'))continue
    if(id.endsWith('2')?++high<=4:++medium<=10)continue
    gallery.delete(id)
    p.geo.dispose()
  }
}
function planFor(key:string,tier:Tier):Plan{
  const id=key+tier,known=gallery.get(id)
  if(known){
    gallery.delete(id)
    gallery.set(id,known)
    return known
  }
  const b=new Anatomy(key,tier)
  if(grazing.includes(key))pasture(b)
  else if(neighbours.includes(key))companion(b)
  else if(pond.includes(key))lacustrine(b)
  else if(tide.includes(key))shore(b)
  else if(winged.includes(key))fowl(b)
  else if(key==='herring-gull')herringGull(b)
  else throw Error('Unknown animal '+key)
  const plan=b.bake()
  gallery.set(id,plan)
  trim()
  return plan
}

/** Studio dimensions and triangle count need no duplicate mesh. */
export function dimensions(key:string) {
  const {size,span,geo}=planFor(key,2)
  return {size:size.clone().multiplyScalar(1/span),triangles:geo.index!.count/3}
}

/** Export a static bind pose, leaving the live skeleton untouched. */
export function specimen(key:string) {
  const {geo}=planFor(key,2)
  const copy=new T.BufferGeometry().setIndex(geo.index)
  for(const attr of ['position','normal','color'])copy.setAttribute(attr,geo.getAttribute(attr))
  return copy.toNonIndexed().rotateY(profile(key))
}

export class Animal {
  root=new T.Group()
  mesh:T.SkinnedMesh
  joints=new Map<string,T.Bone>()
  key:string
  span:number
  center:T.Vector3
  tier:Tier
  private plan:Plan
  private released=false
  constructor(key:string,material:T.Material,tier:Tier=2) {
    this.key=key
    this.tier=tier
    const plan=this.plan=planFor(key,tier)
    plan.users++
    this.span=plan.span
    this.center=plan.center
    const mesh=this.mesh=new T.SkinnedMesh(plan.geo,material)
    this.root.add(mesh)
    const bones=plan.parts.map((p,i)=>{
      const joint=new T.Bone()
      joint.name=p.key
      joint.position.copy(plan.offsets[i])
      this.joints.set(p.key,joint)
      const parent=p.parent?this.joints.get(p.parent)!:mesh
      parent.add(joint)
      return joint
    })
    mesh.bind(new T.Skeleton(bones))
    mesh.castShadow=mesh.receiveShadow=true
    mesh.boundingSphere=new T.Sphere(v(0,.35*plan.span,0),plan.span*1.52)
  }

  onPlinth(scale:number){
    this.root.scale.setScalar(scale/this.span)
    this.mesh.rotation.y=profile(this.key)
    this.mesh.position.copy(this.center).negate()
  }

  detail(tier:Tier) {
    if(tier===this.tier||this.released)return
    const next=planFor(this.key,tier)
    this.plan.users--
    this.tier=tier
    this.plan=next
    next.users++
    this.mesh.geometry=this.plan.geo
  }
  animate(t:number,walk=0,phase=0,jump=0,wind=0,turn=0,stride?:Stride,attention?:Attention){
    const mood=temperament(t,walk,phase,jump,wind,turn)
    mood.stride=stride
    if(attention){
      const {interest,look,rise}=attention
      mood.notice=interest
      mood.rise=interest*rise
      mood.listen=Math.max(mood.listen,interest)
      mood.glance+=(look-mood.glance)*interest
      mood.focus+=(look-mood.focus)*interest
    }
    animate(this.plan,this.joints,mood)
  }
  dispose(){
    if(this.released)return
    this.released=true
    this.plan.users--
    trim()
    this.mesh.skeleton.dispose()
    this.root.removeFromParent()
  }
}
