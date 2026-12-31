import type { Round } from './round'
import { preferences } from './options'
import { clamp } from '../world/geometry'
import { sound } from './sound'

/** Standard gamepad mapping. The peak and zero crossing of the analog stick
 * use the same normalized trajectory as a pointer swing. */
export class Controller {
  previous:boolean[]=[]
  private waitForRelease=true
  peak=0
  at=0
  dead=false
  update(round:Round,now:number,dt:number){
    const gamepad=navigator.getGamepads?.().find(g=>g?.connected)
    if(!gamepad){this.previous=[];this.peak=0;return}
    const buttons=gamepad.buttons.map(b=>b.pressed)
    if(this.waitForRelease){
      this.previous=buttons
      if(buttons.some(Boolean)||Math.abs(gamepad.axes[1]??0)>.16||Math.abs(gamepad.axes[3]??0)>.16)return
      this.waitForRelease=false
    }
    const edge=(id:number)=>buttons[id]&&!this.previous[id]
    if(round.panel.open){
      const available=[...round.panel.querySelectorAll<HTMLButtonElement>('button:not([disabled]):not([hidden])')].filter(o=>o.getClientRects().length)
      const current=available.findIndex(el=>el===document.activeElement)
      if(edge(1)||edge(9))round.panel.dispatchEvent(new Event('cancel',{cancelable:true}))
      if(edge(0))available[current<0?0:current]?.click()
      if(edge(13)||edge(15))available[(current+1)%available.length]?.focus()
      if(edge(12)||edge(14))available[(current-1+available.length)%available.length]?.focus()
      this.peak=0
    }else{
      const swing=preferences.stick==='right'?2:0
      const aim=swing===2?0:2
      const x=gamepad.axes[swing]??0
      const y=gamepad.axes[swing+1]??0
      const angle=gamepad.axes[aim]??0
      if(Math.abs(angle)>.18)round.aim(angle*Math.abs(angle)*dt*32)
      if(edge(4)||edge(12))round.club(-1)
      if(edge(5)||edge(13))round.club(1)
      if(edge(3))round.scan()
      if(edge(9))round.menu()
      if(edge(1)&&round.phase!=='flight'&&round.phase!=='result'){round.setup();this.peak=0}
      if(edge(0)&&this.peak===0)round.press()
      if(y<.08 && this.dead)this.dead=false
      if(!round.survey.wanted && (round.phase==='ready'||this.peak>0) && preferences.turn!=='tap'&&!this.dead){
        if(y>.14&&y>this.peak){
          if(!this.peak){sound.unlock();sound.swing()}
          this.peak=y;this.at=now
        }
        if(this.peak){
          round.stickPower=clamp(y*1.08,0,1.08)
          round.phase='power'
          if(y<.035) {
            const hit=round.e.input(this.peak*1.08,x*.68,now-this.at,round.putt)
            this.peak=0
            this.dead=true
            round.fire({...round.swing,...hit})
          }
        }
      }
    }
    this.previous=buttons
  }
}
