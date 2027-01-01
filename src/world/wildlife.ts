import * as T from 'three'
import { Animal } from '../nature/fauna.ts'
import type { Specimen } from '../nature/models.ts'
import type { Plant } from './planting.ts'
import type { Sun } from './sun.ts'
import { contact } from './terrain'
import { up, v } from './geometry.ts'
import type { Flight } from './caddie/behaviour.ts'
import { notice } from '../nature/creatures/attention.ts'
import { travel } from '../nature/creatures/stride.ts'
import { wander } from './habitats.ts'

type Den={site:Plant,model:string,normal:T.Quaternion,actor?:Animal,shade?:ReturnType<typeof contact>}
const rotation=new T.Quaternion()

/** Only nearby animals need skeletons. Their position at any instant is
 * a function of island time, even while the camera is looking elsewhere. */
export class Wildlife {
  root=new T.Group()
  places:Den[]
  subject?:Plant
  private sun:Sun
  private frustum=new T.Frustum()
  private matrix=new T.Matrix4()
  private sphere=new T.Sphere()
  constructor(sun:Sun,catalog:Specimen[],sites:Plant[]){
    this.sun=sun
    this.places=sites.filter(p=>p.type==='animal').map(p=>({
      site:p,model:catalog[p.id-1].model,
      normal:new T.Quaternion().setFromUnitVectors(up,v(-p.slope!.x,1,-p.slope!.z).normalize())
    }))
  }
  update(camera:T.PerspectiveCamera,t:number,avoid:T.Vector3,ball:T.Vector3,quality:number,flight?:Flight){
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const size=.49/Math.tan(camera.fov*Math.PI/360)
    const subjectDistance=this.subject?this.sphere.center.set(this.subject.x,this.subject.y,-this.subject.z).distanceTo(camera.position):0
    for(const den of this.places){
      const p=den.site
      this.sphere.center.set(p.x,p.y+p.scale*.32,-p.z)
      this.sphere.radius=1.36+p.scale
      const d=camera.position.distanceTo(this.sphere.center)
      const pixel=p.scale*size/Math.max(.5,d)
      const close=1.07+p.scale*.464
      const clear=(q:T.Vector3,r:number)=>(p.x-q.x)**2+(p.z-q.z)**2>r*r||Math.abs(q.y-p.y)>4.4
      const subject=this.subject===p
      const show=subject||pixel*(.69+.31*quality)>.014&&this.frustum.intersectsSphere(this.sphere)&&
        d>.48+p.scale*.422&&d>subjectDistance-p.scale*.24&&clear(avoid,close+.585)&&clear(ball,close)
      if(!show){
        if(den.actor)den.actor.root.visible=false
        if(den.shade)den.shade.visible=false
        continue
      }
      if(!den.actor){
        const actor=den.actor=new Animal(den.model,p.id<=220?this.sun.fur:this.sun.actor,subject||pixel>.18?2:pixel>.067?1:0)
        actor.root.name='Tier '+p.id+' · '+den.model
        actor.root.scale.setScalar(p.scale/actor.span)
        this.root.add(actor.root)
        if(p.id!==225){
          const shade=den.shade=contact(.518*p.scale,.387*p.scale,.39)
          shade.quaternion.copy(den.normal)
          this.root.add(shade)
        }
      }
      const {actor,shade}=den
      const {x,y,z,walk,time,yaw,jump,phase,turning,stride,crab,spin,crouch,hop,height}=wander(p,t)
      actor.root.visible=true
      actor.root.position.set(x,y,z)
      actor.root.quaternion.copy(den.normal).multiply(rotation.setFromAxisAngle(up,yaw))
      actor.mesh.castShadow=pixel>.022
      const view=pixel*(.72+.28*quality)
      actor.detail(subject||view>(actor.tier===2?.158:.206)?2:view>(actor.tier>=1?.047:.065)?1:0)
      actor.animate(time,walk,phase,jump,Math.min(1,this.sun.wind.length()/17),turning,
        travel(actor.span,stride,crab,spin,crouch,hop),p.id===225?undefined:notice(actor.root.position,yaw,p.scale,flight))
      if(shade){
        shade.visible=pixel>.023
        if(shade.visible){
          shade.position.set(x,y-height+.017,z)
          shade.material.uniforms.strength.value=.355-.21*jump
        }
      }
    }
  }
  dispose(){
    for(const den of this.places)den.actor?.dispose()
  }
}
