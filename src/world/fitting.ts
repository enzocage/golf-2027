import * as T from 'three'
import { type Engine } from '../engine'
import { island, ocean } from '../nature/stage'
import { destroy, smooth, v } from './geometry'
import { Sun } from './sun'
import { sky, clouds, coastline, gull } from './sky'
import { contact } from './terrain'
import { Golfer } from './player'
import { preferences } from '../game/options'

/** One shared WebGL context. This scene owns its lights, golfer and ground,
 * so previewing a swing cannot move the real caddie or affect the score. */
export class Fitting {
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(32,1,.05,2100)
  sun:Sun
  model:Golfer
  bird:T.Group
  yaw=0
  private start=0
  private swing=-100
  private sized=false
  constructor(e:Engine,id:number,at:number){
    const sun=this.sun=new Sun(this.scene,e.hole(4))
    this.start=at
    this.model=new Golfer(sun,id)
    this.bird=gull(sun)
    this.scene.add(sky(sun),clouds(sun),coastline(2,146,sun),ocean(sun),island(sun,0,1.97,1.63,false),
      this.model.root,this.bird)
    const shade=contact(.518,.71,.37)
    shade.position.y=.008
    this.scene.add(shade)
    sun.key.shadow.mapSize.set(1024,1024)
    sun.key.shadow.normalBias=.007
    sun.focus(0,.82,0,3.8)
    sun.key.position.set(44,118,69)
    const rim=new T.DirectionalLight(0xffde82,1.38)
    rim.position.set(-2.3,1.34,-3.65)
    const fill=new T.DirectionalLight(0xe4f0ff,.55)
    fill.position.set(-3.85,1.6,3.6)
    this.scene.add(rim,fill)
    this.scene.background=sun.pal.horizon
  }
  pick(id:number,at:number){
    if(this.model.id===id)return
    this.model.dispose()
    this.model=new Golfer(this.sun,id)
    this.scene.add(this.model.root)
    this.start=at
    this.swing=-100
    this.yaw=0
  }
  practice(t:number){
    this.swing=t
    this.yaw=-.179
  }
  resize(renderer:T.WebGLRenderer,area:DOMRect){
    const w=innerWidth,h=innerHeight
    renderer.setPixelRatio(Math.min(1.69,devicePixelRatio,Math.sqrt(2350000/(w*h))))
    renderer.setSize(w,h)
    this.camera.aspect=w/h
    const scale=Math.min(area.height,area.width*1.41)
    const cx=area.x+area.width*.5,cy=area.y+area.height*.5
    this.camera.clearViewOffset()
    this.camera.position.set(0,1.45,2.686/(2*Math.tan(16*Math.PI/180)))
    this.camera.lookAt(v(0,1.043,0))
    this.camera.setViewOffset(scale,scale,scale*.5-cx,scale*.5-cy,w,h)
    this.camera.updateProjectionMatrix()
    this.sized=true
  }
  draw(renderer:T.WebGLRenderer,t:number){
    if(!this.sized)return
    const calm=preferences.reducedMotion
    const elapsed=t-this.start,u=t-this.swing
    this.sun.tick(t)
    const active=u>=0&&u<3.62
    const back=smooth(u,.29,1.23)*(1-smooth(u,1.29,1.49))
    const through=smooth(u,1.49,2.09)*(1-smooth(u,2.988,3.59))
    const engaged=smooth(u,0,.29)*(1-smooth(u,2.94,3.61))
    const hello=smooth(elapsed,.13,.69)*(1-smooth(elapsed,1.44,2.33))
    const id=this.model.id
    const glance=active?.314*through:0
    const settle=calm?0:.133*(1-smooth(elapsed,0,.639))
    this.model.root.rotation.y=-1.118+this.yaw+settle
    const wave=active||calm?0:hello
    this.model.update(t,{club:0,back,through,putt:false,rest:1-engaged,look:glance,wave,tee:true})
    if(!active)this.model.head.rotation.y+=.248+.12*Math.sin(t*.63+id)
    const a=t*.119
    this.bird.position.set(13*Math.sin(a),3.7+.38*Math.cos(a*2.35),-24+3*Math.cos(.83*a))
    this.bird.rotation.y=a
    this.bird.children[1].rotation.z=-Math.sin(t*5)*.24
    this.bird.children[2].rotation.z=-this.bird.children[1].rotation.z
    this.sun.key.shadow.needsUpdate=true
    renderer.render(this.scene,this.camera)
  }
  dispose(){destroy(this.scene)}
}
