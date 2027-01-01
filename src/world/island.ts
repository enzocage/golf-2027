import * as T from 'three'
import { Engine, Lie, type Hole, type Point, type Wind } from '../engine'
import { landmark, type Location } from '../game/ambience'
import { Sun } from './sun'
import { Patches } from './patches'
import type { Reef } from './cliffs'
import { sea } from './sea'
import { airborne } from './breeze'
import { fairway, anchor, contact } from './terrain'
import { sky, coastline, clouds } from './sky'
import { Gull } from './gull'
import { garden } from './garden'
import { foundations } from './antiquity'
import { planting } from './planting'
import { Wildlife } from './wildlife'
import { Woodland } from './woodland'
import type { Specimen } from '../nature/models'
import { landmarks, type Animate } from './architecture'
import { ball, flagstick, cup, teeMarkers } from './equipment'
import { contactRadius, teeHeight, visibleBall } from './golf/contact'
import { Golfer, type Motion } from './player'
import { Caddie } from './goat'
import { goatScale, type Action, type Flight } from './caddie/behaviour'
import { findPasture, idleGoat, type Spot } from './pasture'
import { clamp, destroy, rad, v, up } from './geometry'

export const address: Motion = { back:0, through:0, look:0, putt:false, club:0 }
export const origin = { x:0, z:0 }

export function rendererFor(canvas:HTMLCanvasElement) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  return renderer
}

/** The terrain, local residents and sunlight are shared by both modes.
 * An observation has no player, caddie or ball to allocate or update. */
export class Landscape {
  scene=new T.Scene()
  world=new T.Group()
  camera=new T.PerspectiveCamera(44,1,.04,2250)
  e:Engine
  h:Hole
  landmark?:Location
  sun:Sun
  stick:ReturnType<typeof flagstick>
  hole=cup()
  private patches:Patches[]=[]
  updates:Animate[]=[]
  air:ReturnType<typeof airborne>
  calm=false
  weatherTime=0
  private lastShadow=-1
  private shadowSpan=0
  private shadowFocus=v(0,-100,0)

  woods:Woodland
  animals:Wildlife
  shelter=v(0,-100,0)
  protected ballPosition=this.shelter
  protected attention?:Flight

  constructor(engine:Engine,n:number,catalog:Specimen[],visitor?:{id:number,member:number}) {
    this.e=engine
    const h=this.h=engine.hole(n)
    const sun=this.sun=new Sun(this.scene,h)
    this.setWind(h)
    this.world.scale.z=-1
    this.scene.add(this.world,sky(sun))
    const cloudbank=clouds(sun)
    this.air=airborne(sun)
    this.world.add(this.air)
    const terrain=fairway(engine,h,sun)
    const reefs:Reef[]=[]
    const objects=engine.objects(n)
    const sites=planting(engine,h,objects)
    const subject=visitor?sites.filter(p=>p.type==='animal'&&p.id===visitor.id)[visitor.member]:undefined
    if(visitor&&!subject)throw new Error('Unbekannter Tierstandort')
    const margin=garden(engine,h,sun,reefs,subject)
    for(const p of sites)if(p.type==='shore'){
      const {x,z,yaw,scale:s}=p
      if(p.id===110){
        for(const sign of [-1,1]){
          const u=sign*.351*s
          reefs.push({x:x+u*Math.cos(yaw),z:z-u*Math.sin(yaw),r:.132*s,d:.159*s,angle:-yaw})
        }
      }else reefs.push({x,z,r:.345*s,d:.274*s,angle:-yaw})
    }
    this.patches.push(Patches.grid(terrain))
    this.world.add(terrain,sea(engine,h,sun,this.patches,reefs),coastline(n,h.length,sun),cloudbank)
    cloudbank.position.set(0,0,h.length*.46)
    this.landmark=landmark(h,objects)
    for(const mesh of margin){
      this.world.add(mesh)
      this.patches.push(Patches.grid(mesh,11,0,1.08))
    }
    const terraces=foundations(engine,h,sites).mesh(sun.solid)
    this.world.add(terraces)
    this.patches.push(Patches.grid(terraces))
    this.woods=new Woodland(sun,catalog,sites)
    this.animals=new Wildlife(sun,catalog,sites)
    this.animals.subject=subject
    this.world.add(this.woods.root,this.animals.root)
    this.updates.push(...landmarks(this.world,engine,h,sun,objects,this.camera))
    this.stick=flagstick(sun)
    this.stick.root.position.set(0,h.pin,h.length)
    this.hole.position.set(0,h.pin+.012,h.length)
    const slope=engine.slope(n,0,h.length)
    this.hole.quaternion.setFromUnitVectors(v(0,0,1),v(-slope.x,1,-slope.z).normalize())
    const marks=teeMarkers(sun)
    marks.position.y=h.tee
    this.world.add(this.stick.root,this.hole,marks)
    for (let i=0;i<5;i++){
      const bird=new Gull(sun)
      this.world.add(bird)
      this.updates.push(t=>{
        const angle=t*.126+i*.28+n
        bird.position.set(9+Math.cos(angle)*49+i*1.1, h.tee+8.5+Math.sin(angle*2.7)*1.6+i*.63,
          81+Math.sin(angle)*29)
        bird.rotation.y=Math.atan2(-49*Math.sin(angle),29*Math.cos(angle))
        bird.rotation.z=.17*Math.cos(angle*.66)
        bird.scale.setScalar(1.09+i*.07)
        bird.fly(t+i*1.615)
      })
    }
  }

  setWind({wx,wz,gust,phase}:Wind){
    Object.assign(this.h,{wx,wz,gust,phase})
    this.sun.flow.set(wx,wz)
    this.weatherAt(0)
  }
  weatherAt(t:number){
    this.weatherTime=t
    const w=this.e.air(this.h,t)
    this.sun.wind.set(w.x,w.z)
  }

  resize(w:number,h:number) {
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
  }

  view(from:T.Vector3,to:T.Vector3,fov:number) {
    this.camera.position.set(from.x,from.y,-from.z)
    this.camera.lookAt(to.x,to.y,-to.z)
    this.camera.fov=fov
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    const away=this.camera.position.distanceTo(v(0,this.h.pin,-this.h.length))
    this.stick.root.scale.setScalar(clamp(away*.021,1,6))
    this.stick.root.visible=away>8.3
  }

  draw(renderer:T.WebGLRenderer,t:number) {
    this.sun.tick(t)
    const height=this.camera.position.y-this.e.land(this.h.n,this.camera.position.x,-this.camera.position.z).y
    this.air.visible=!this.calm&&height<10.5&&this.sun.wind.lengthSq()>.01
    this.air.material.uniforms.activity.value=clamp(1.34-height*.126,0,1)
    const key=this.sun.key
    key.shadow.autoUpdate=false
    if(key.shadow.needsUpdate||t<this.lastShadow||this.shadowSpan!==key.shadow.camera.right||
        this.shadowFocus.distanceToSquared(key.target.position)>.025||
        t-this.lastShadow>(this.woods.quality<.5?.14:this.woods.quality<.8?.073:.031)){
      key.shadow.needsUpdate=true
      this.lastShadow=t
      this.shadowFocus.copy(key.target.position)
      this.shadowSpan=key.shadow.camera.right
      key.updateMatrixWorld()
      key.target.updateMatrixWorld()
      key.shadow.updateMatrices(key)
    }
    this.stick.update(t)
    for (const update of this.updates) update(t)
    const wind=Math.min(1,this.sun.flow.length()/22)
    for(const mesh of this.patches)mesh.update(this.camera,t,wind,this.sun.travel.value,key)
    this.woods.update(this.camera,this.shelter)
    this.animals.update(this.camera,t,this.shelter,this.ballPosition,this.woods.quality,this.attention)
    renderer.render(this.scene,this.camera)
  }
  dispose() {
    this.animals.dispose()
    destroy(this.scene)
  }
}

export class Island extends Landscape {
  golfer:Golfer
  goat:Caddie
  private pasture?:Spot
  private lie={x:NaN,z:NaN}
  golf:ReturnType<typeof ball>
  ballShade=contact(.143,.108,.83)
  goatShade=contact(.87,.49,.42)
  playerShade=contact(.45,.63,.36)
  seaBird:Gull

  constructor(engine:Engine,n:number,catalog:Specimen[],player=0){
    super(engine,n,catalog)
    const {sun}=this
    this.golfer=new Golfer(sun,player)
    this.goat=new Caddie(sun)
    this.golf=ball(sun)
    this.golf.peg.position.y=this.h.tee
    this.ballPosition=this.golf.core.position
    this.world.add(this.golfer.root,this.goat.root,this.golf.core,this.golf.peg,
      this.ballShade,this.playerShade,this.goatShade)
    this.seaBird=new Gull(sun,true)
    this.world.add(this.seaBird)
    this.seaBird.visible=false
    this.address(origin,0,0,address)
  }

  dress(id:number){
    if(id===this.golfer.id)return
    const previous=this.golfer
    this.golfer=new Golfer(this.sun,id)
    this.golfer.root.position.copy(previous.root.position)
    this.golfer.root.quaternion.copy(previous.root.quaternion)
    this.golfer.root.visible=previous.root.visible
    previous.dispose()
    this.world.add(this.golfer.root)
    this.sun.key.shadow.needsUpdate=true
  }

  get tempo(){return this.golfer.tempo}

  pose(p:Point,yaw:number,t:number,state:Motion,ball?:T.Vector3) {
    const {x,z}=p,{golfer,playerShade}=this
    const grade=this.e.slope(this.h.n,x,z)
    golfer.root.position.set(x,this.e.land(this.h.n,x,z).y,z)
    golfer.root.quaternion.setFromUnitVectors(up,v(-grade.x,1,-grade.z).normalize())
      .multiply(new T.Quaternion().setFromAxisAngle(up,yaw))
    if(ball){
      const offset=ball.clone().sub(golfer.root.position)
        .applyQuaternion(golfer.root.quaternion.clone().invert()).divideScalar(golfer.persona.size)
      state={...state,ball:offset}
    }
    golfer.update(t,{...state,breeze:this.sun.wind.length()})
    anchor(playerShade,this.e,this.h,x,z)
    const down=state.fall??0
    playerShade.scale.set(1+.74*down,1,.96-.11*down)
    if(down)playerShade.rotation.y+=yaw*down
    return state
  }

  address(point:Point,aim:number,t:number,state:Motion,flight?:Flight) {
    const {x,z}=point
    const h=this.h, a=aim*rad
    const ground=this.e.land(h.n,x,z)
    const ball=v(x,ground.y,z)
    this.attention=this.calm?undefined:flight
    this.shelter.copy(ball)
    const side=v(Math.cos(a),0,-Math.sin(a)),forward=v(Math.sin(a),0,Math.cos(a))
    const stance=this.golfer.stance(state.club)
    const foot=ball.clone().addScaledVector(side,-stance.side).addScaledVector(forward,-stance.forward)
    const tee=this.golf.peg.visible=ground.lie===Lie.tee&&x===0&&z===0
    const radius=contactRadius(state.putt)
    const center=ball.clone().addScaledVector(up,radius+(tee?teeHeight:0))
    const addressed=this.pose(foot,a,t,{...state,tee,radius},center)
    if(!this.pasture||this.lie.x!==x||this.lie.z!==z){
      this.pasture=findPasture(this.e,h,point)
      this.lie={x,z}
    }
    const goat=idleGoat(this.pasture,t,this.calm)
    this.placeGoat(goat,goat.yaw,t,{...goat,seed:h.n*2.731+this.pasture.offset,flight,putting:state.putt})
    this.view(ball.clone().addScaledVector(forward,-5.65).addScaledVector(up,2.12),
      ball.clone().addScaledVector(up,1.48),44)
    this.placeBall(ball,0,state.putt)
    this.sun.focus(x+forward.x*12,ground.y,z+forward.z*12,40)
    return addressed
  }

  placeGoat(p:Point,a:number,t:number,action:Action) {
    const ground=this.e.land(this.h.n,p.x,p.z)
    this.goat.root.position.set(p.x,ground.y,p.z)
    this.goat.root.rotation.y=a
    const xAxis=Math.cos(a),zAxis=Math.sin(a)
    const groundAt=(x:number,z:number)=>{
      const fx=p.x+(x*xAxis+z*zAxis)*goatScale
      const fz=p.z+(z*xAxis-x*zAxis)*goatScale
      return (this.e.land(this.h.n,fx,fz).y-ground.y)/goatScale
    }
    this.goat.update(t,this.sun.wind,{...action,calm:this.calm},groundAt)
    anchor(this.goatShade,this.e,this.h,p.x,p.z)
    this.goat.root.visible=this.goatShade.visible=ground.inland>2.7
  }

  placeBall(p:T.Vector3,spin:number,putting=false,seconds=-1) {
    const {x,y,z}=p
    const distance=this.camera.position.distanceTo(v(x,y,-z))
    const {size,center}=visibleBall(distance,putting,this.golf.peg.visible,seconds)
    const g=this.e.land(this.h.n,x,z)
    const height=Math.max(0,y-g.y)
    this.golf.core.position.set(x,y+center,z)
    this.golf.core.rotation.set(spin,.46,.39)
    this.golf.core.scale.setScalar(size)
    anchor(this.ballShade,this.e,this.h,x,z,.012)
    this.ballShade.scale.setScalar(putting?.77:1+Math.min(3,height*.27))
    this.ballShade.material.uniforms.strength.value=clamp(.89-height*.109,.12,.89)
    this.ballShade.visible=g.lie!==Lie.water
  }
}
