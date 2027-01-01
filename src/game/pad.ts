import type { Round } from './round'
import { preferences } from './options'
import { axis, PadMenu, readPad } from '../ui/gamepad'
import { sound } from './sound'
import { Stroke } from './stroke'

/** Standard gamepad mapping. Clear the analog stroke on every interruption
 * and require a neutral stick before arming another one. */
export class Controller {
  private previous:boolean[]=[]
  private waitForRelease=true
  private motion?:Stroke
  private menu=new PadMenu()
  private source?:number

  reset(){
    this.previous=[]
    this.motion=undefined
    this.waitForRelease=true
  }
  update(round:Round,now:number,dt:number){
    const gamepad=readPad()
    if(!gamepad||gamepad.index!==this.source){
      if(this.motion)round.cancelSwing()
      else if(this.source!==undefined)this.reset()
      this.source=gamepad?.index
      if(!gamepad)return
    }
    const buttons=gamepad.buttons.map(b=>b.pressed)
    if(this.waitForRelease){
      this.previous=buttons
      if(buttons.some(Boolean)||gamepad.axes.slice(0,4).some(v=>Math.abs(v)>.16))return
      this.waitForRelease=false
    }
    const previous=this.previous
    const edge=(id:number)=>buttons[id]&&!previous[id]
    this.previous=buttons
    if(round.replay)return round.replay.control(gamepad,edge,dt)
    if(round.panel.open){
      if(edge(1)||edge(9))round.panel.dispatchEvent(new Event('cancel',{cancelable:true}))
      else this.menu.update(round.panel,edge,buttons,now)
      return
    }
    if(edge(9))return round.menu()
    if(edge(1)){
      if(round.phase==='power'||round.phase==='tempo'||round.drag)round.cancelSwing()
      else if(round.survey.wanted)round.scan()
      else if(round.phase==='ready')round.setup()
      return
    }
    if(round.drag)return
    if(edge(2))return round.watch()
    if(edge(0)&&!this.motion)return round.press()
    if(round.phase!=='ready'&&!this.motion)return
    const swing=preferences.stick==='right'?2:0
    const aim=swing===2?0:2
    const x=gamepad.axes[swing]??0
    const y=gamepad.axes[swing+1]??0
    const angle=axis(gamepad.axes[aim]??0)
    if(angle)round.aim(angle*Math.abs(angle)*dt*32)
    if(edge(4)||edge(12))round.club(-1)
    if(edge(5)||edge(13))round.club(1)
    if(edge(3))return round.scan()
    if(round.survey.wanted||preferences.turn==='tap')return
    if(!this.motion&&y>.14){
      sound.unlock()
      sound.swing()
      this.motion=new Stroke(0,0,now,gamepad.index,1,'pad')
      round.phase='power'
    }
    if(!this.motion)return
    const sample=this.motion.sample(x,y,now)
    round.stickPower=Math.min(1,this.motion.peak)*1.08
    if(sample){
      const hit=round.e.input(sample.length*1.08,sample.side*.68,sample.seconds,round.putt)
      this.reset()
      round.fire({...round.swing,...hit})
    }
  }
}
