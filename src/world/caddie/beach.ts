import * as T from 'three'
import type { Engine } from '../../engine'
import { Animal } from '../../nature/fauna'
import { contact } from '../terrain'
import { clamp, lerp, v } from '../geometry'
import { Caddie } from '../goat'
import { Cove } from '../cove'
import { blendVisit, visit, type Visit, type Encounter } from './visit'

export const threeQuarter=-.778

/** The same caddie and the same joints as on the course. Moving the
 * camera here has no effect on a saved game or the direction of a shot. */
export class Beach extends Cove {
  brisa:Caddie
  butterfly:Animal
  shade=contact(.713,.439,.41)
  yaw=threeQuarter
  elevation=.104
  zoom=0
  side=1
  private framing=v()
  private lastTime?:number
  private last?:Encounter
  private previous?:Encounter
  constructor(e:Engine){
    super(e)
    this.brisa=new Caddie(this.sun)
    this.butterfly=new Animal('swallowtail',this.sun.actor)
    this.scene.add(this.brisa.root,this.shade,this.butterfly.root)
    this.sun.wind.set(1.37,.757)
    this.sun.key.shadow.normalBias=.0022
    this.sun.key.shadow.bias=-.000076
    this.sun.focus(0,.68,0,2.1)
    this.sun.key.position.set(44,118,69)
    this.sun.key.intensity*=.862
  }
  transition(){
    this.previous=this.last
  }
  pose(t:number,kind:Visit,elapsed:number,restraint=false){
    const goat=this.brisa,angle=this.yaw
    const next=visit(kind,elapsed,angle,this.side)
    this.last=this.previous?blendVisit(this.previous,next,elapsed/(.526+.387*this.previous.action.down)):next
    const {action,offset,butterfly}=this.last
    goat.root.rotation.y=angle
    goat.root.position.set(Math.cos(angle)*(offset-.126),0,-Math.sin(angle)*(offset-.126))
    this.shade.position.copy(goat.root.position).setY(.006)
    this.shade.rotation.y=angle
    this.shade.material.uniforms.strength.value=.41+.28*(action.down??0)
    const mood=goat.update(t,this.sun.wind,action)
    const b=this.butterfly
    b.root.visible=!!butterfly&&butterfly.scale>.005
    if(butterfly&&b.root.visible){
      const {scale,settle,fly}=butterfly
      b.root.position.copy(goat.root.localToWorld(fly.clone()))
      const nose=goat.head.localToWorld(v(.266,-.059,.002))
      b.root.position.lerp(nose,settle)
      b.root.rotation.set(.15*Math.cos(4.09*t),angle+Math.PI-.321+.19*Math.sin(t*5.13),.18)
      b.root.scale.setScalar(scale*.103)
      b.animate(elapsed*.865,0,0,0,0,settle)
    }
    const ratio=this.camera.aspect
    const amount=this.zoom
    const target=v(.043,.729-.114*mood.down,0)
    const focus=goat.head.getWorldPosition(v()).add(v(.012,.024,0))
    const dt=this.lastTime===undefined?1:t-this.lastTime
    this.lastTime=t
    const lag=dt<=0||restraint?1:1-Math.exp(-dt*12.7)
    this.framing.lerp(focus,lag)
    target.lerp(this.framing,amount)
    const size=lerp(2.011,.976,amount)*Math.max(1,(1.06-.18*amount)/ratio)
    const distance=size/(2*Math.tan(this.camera.fov*Math.PI/360))
    const height=clamp(this.elevation,-.05,.56)
    this.camera.position.copy(target).add(v(0,Math.sin(height)*distance,Math.cos(height)*distance))
    this.camera.lookAt(target)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    this.light(restraint?0:t)
    return mood
  }
  resize(renderer:T.WebGLRenderer,w:number,h:number,top=0,bottom=0){
    renderer.setPixelRatio(Math.min(1.81,devicePixelRatio,Math.sqrt(2350000/(w*h))))
    renderer.setSize(w,h)
    this.camera.clearViewOffset()
    this.camera.setViewOffset(w,h-top-bottom,0,-top,w,h)
  }
}
