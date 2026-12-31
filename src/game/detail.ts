import type { WebGLRenderer } from 'three'
import type { Island } from '../world/island'
import { preferences } from './options'

const levels=[
  {size:.65,budget:630000,shadow:768,flora:.415},
  {size:1,budget:1560000,shadow:1280,flora:.68},
  {size:1.75,budget:3300000,shadow:2048,flora:1},
]

/** Change only rendering budgets. Lie, collision, aiming and ball timing are
 * identical on all devices. Hysteresis avoids frequent resizing near 30 Hz. */
export class Detail {
  private frames=0
  private elapsed=0
  private since=0
  private level=innerWidth<880?1:2
  private skip=5
  private get pick(){
    return preferences.quality==='light'?0:preferences.quality==='mid'?1:
      preferences.quality==='full'?2:this.level
  }
  apply(renderer:WebGLRenderer,scene:Island){
    const l=levels[this.pick]
    const w=innerWidth,h=innerHeight
    const ratio=Math.min(devicePixelRatio,l.size,Math.sqrt(l.budget/(w*h)))
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
    renderer.setSize(w,h)
    scene.sun.key.shadow.mapSize.set(l.shadow,l.shadow)
    scene.sun.key.shadow.needsUpdate=true
    scene.sun.key.shadow.normalBias=.038*2048/l.shadow
    scene.woods.quality=l.flora
    scene.woods.refresh()
    scene.calm=preferences.reducedMotion
    scene.resize(w,h)
    this.skip=3
    this.frames=this.elapsed=0
  }
  measure(renderer:WebGLRenderer,scene:Island,now:number,dt:number){
    if(preferences.quality!=='auto'||dt<=0||document.hidden)return
    if(this.skip>0){this.skip--;return}
    this.frames++
    this.elapsed+=dt
    if(this.elapsed<1.6||this.frames<6)return
    const hz=this.frames/this.elapsed
    this.frames=this.elapsed=0
    const change=hz<28&&this.level>0?(hz<14?-this.level:-1):
      hz>55&&this.level<2&&now-this.since>19?1:0
    if(!change)return
    this.level+=change
    this.since=now
    this.apply(renderer,scene)
  }
}
