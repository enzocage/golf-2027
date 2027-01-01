import * as T from 'three'
import { v } from '../world/geometry.ts'
import { Anatomy, animate, profile, temperament, type Tier, type Plan } from './creatures/rig.ts'
import { lacustrine, pond } from './creatures/pond.ts'
import { shore, tide } from './creatures/tide.ts'
import { companion, neighbours } from './creatures/neighbours.ts'
import { grazing, pasture } from './creatures/pasture.ts'
import { Animal as Previous, sculpture, skin } from './legacy.ts'

const gallery=new Map<string,Plan>()
function planFor(key:string,tier:Tier):Plan{
  const id=key+tier,known=gallery.get(id)
  if(known)return known
  const b=new Anatomy(key,tier)
  let plan:Plan
  if(grazing.includes(key)){
    pasture(b)
    plan=b.bake()
  }else if(neighbours.includes(key)){
    companion(b)
    plan=b.bake()
  }else if(pond.includes(key)){
    lacustrine(b)
    plan=b.bake()
  }else if(tide.includes(key)){
    shore(b)
    plan=b.bake()
  }else{
    const old=sculpture(key)
    plan={...skin(key,old),parts:old.parts,actions:[(j,m)=>{
      Previous.prototype.animate.call({joints:j,key,gait:old.gait,span:plan.span},m.t,m.walk,m.phase,m.jump)
    }]}
  }
  gallery.set(id,plan)
  return plan
}

/** A pristine, unposed copy is shared by the atlas, thumbnails and GLB
 * exporter. Never rotate or normalise the skeleton's live bind geometry. */
export function specimen(key:string) {
  const {geo}=planFor(key,2)
  const copy=geo.index?geo.toNonIndexed():geo.clone()
  return copy.deleteAttribute('skinIndex').deleteAttribute('skinWeight').rotateY(profile(key))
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
  constructor(key:string,material:T.Material,tier:Tier=2) {
    this.key=key
    this.tier=tier
    const plan=this.plan=planFor(key,tier)
    this.span=plan.span
    this.center=plan.center
    const mesh=this.mesh=new T.SkinnedMesh(plan.geo,material)
    this.root.add(mesh)
    const bones=plan.parts.map(p=>{
      const joint=new T.Bone()
      joint.name=p.key
      joint.position.copy(p.at)
      if(p.parent)joint.position.sub(plan.parts.find(k=>k.key===p.parent)!.at)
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
    if(tier===this.tier)return
    this.tier=tier
    this.plan=planFor(this.key,tier)
    this.mesh.geometry=this.plan.geo
  }
  animate(t:number,walk=0,phase=0,jump=0,wind=0,turn=0){
    animate(this.plan,this.joints,temperament(t,walk,phase,jump,wind,turn))
  }
  dispose(){
    this.mesh.skeleton.dispose()
    this.root.removeFromParent()
  }
}
