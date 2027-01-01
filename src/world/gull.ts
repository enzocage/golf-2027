import * as T from 'three'
import { Animal } from '../nature/fauna.ts'
import type { Sun } from './sun'

export class Gull extends T.Group {
  private actor:Animal
  private breeze:T.Vector2
  constructor(sun:Sun,close=false) {
    super()
    this.actor=new Animal('herring-gull',sun.actor,close?2:0)
    this.actor.mesh.rotation.y=-Math.PI*.5
    this.actor.mesh.castShadow=false
    this.breeze=sun.wind
    this.add(this.actor.root)
  }
  fly(t:number){
    this.actor.animate(t,0,0,0,Math.min(1,this.breeze.length()/17))
  }
}
