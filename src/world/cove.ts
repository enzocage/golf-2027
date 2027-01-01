import * as T from 'three'
import type { Engine } from '../engine'
import { island, ocean } from '../nature/stage'
import { leaf, flower } from '../nature/sculpt'
import { sailboat } from './architecture'
import { Batch, TAU, random, destroy, v } from './geometry'
import { Sun } from './sun'
import { sky, clouds, coastline, gull } from './sky'

// White daisies, sea thrift and dwarf lavender make a low frame.
function shore(sun:Sun){
  const b=new Batch(),rng=random(347)
  for(const s of [-1,1])for(let i=0;i<38;i++){
    const a=TAU*(i/38*.323-.238)+rng(-.05,.05)
    const r=rng(.762,.899)
    const x=s*1.97*r*Math.cos(a),z=r*1.63*Math.sin(a)
    if(Math.abs(x)<.512)continue
    for(let j=0;j<7;j++){
      const angle=rng(0,TAU)
      const dx=Math.cos(angle),dz=Math.sin(angle)
      const start=v(x+dx*.043,-.043,z+dz*.043)
      const length=rng(.083,.175)
      leaf(b,start,start.clone().add(v(dx*.083,length,dz*.083)),rng(.012,.029),j%3?0x669743:0xa7cd5d)
      if(j>2||i%3===0)continue
      const end=start.clone().add(v(dx*.058,length*1.146,dz*.065))
      b.rod(start,end,.0036,.0023,0x67933e,4)
      if(i%5<=1){
        for(let l=0;l<4;l++){
          const w=.021-.0028*l
          b.blob(end.x-l*.004,end.y+.016*l,end.z,w,w*1.27,w,l>1?0xb9a0ff:0x8e6cc5,0,.33)
        }
      }else flower(b,end,rng(.029,.059),i%4?0xfffbe6:0xff7c65,0xffbd38,7,.21,.77)
    }
  }
  return b.mesh(sun.grass,false,true)
}

// A small stage apart from the playable course. The golfer and Brisa
// share the backdrop and light rig, each in a separately owned scene.
export class Cove {
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(32,1,.05,2100)
  sun:Sun
  bird:T.Group
  private sail:T.Mesh
  constructor(e:Engine){
    const sun=this.sun=new Sun(this.scene,e.hole(4))
    this.bird=gull(sun)
    this.sail=sailboat(0x256e76,0xe05d43).mesh(sun.solid,false,false)
    this.sail.scale.setScalar(.32)
    this.scene.add(this.sail,shore(sun))
    this.scene.add(sky(sun),clouds(sun),coastline(2,146,sun),ocean(sun),island(sun,0,1.97,1.63,false),this.bird)
    sun.key.shadow.mapSize.set(1024,1024)
    sun.key.shadow.normalBias=.0043
    sun.focus(0,.82,0,3.8)
    sun.key.position.set(44,118,69)
    const rim=new T.DirectionalLight(0xffde82,1.38)
    rim.position.set(-2.3,1.34,-3.65)
    const fill=new T.DirectionalLight(0xe4f0ff,.75)
    fill.position.set(-3.85,1.6,3.6)
    this.scene.add(rim,fill)
    this.scene.background=sun.pal.horizon
  }
  light(t:number){
    this.sun.tick(t)
    this.sail.position.set(6.83+1.16*Math.sin(.109*t),-1.026+.036*Math.cos(t*2.35),-29)
    this.sail.rotation.set(.046*Math.sin(t*.62),-.285,.032*Math.sin(t*1.56))
    const a=t*.119
    this.bird.position.set(13*Math.sin(a),3.7+.38*Math.cos(a*2.35),-24+3*Math.cos(.83*a))
    this.bird.rotation.y=a
    this.bird.children[1].rotation.z=-Math.sin(t*5)*.24
    this.bird.children[2].rotation.z=-this.bird.children[1].rotation.z
    this.sun.key.shadow.needsUpdate=true
  }
  dispose(){destroy(this.scene)}
}
