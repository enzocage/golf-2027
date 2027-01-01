import type { Round } from './round'
import { contactPoint, ManualCamera, pair, type Finger } from './touch'
import { planToward } from './vista'
import { trace } from './camera'
import { preferences } from './options'
import { sound } from './sound'
import { clamp, lerp, v } from '../world/geometry'
import { clock, el, fmt, read, save } from '../ui/elements'
import { clubs } from './course'
import '../ui/gestures.css'

type Intent='wait'|'aim'|'club'|'pull'|'look'|'ignore'
type Start=Finger&{id:number,at:number,length:number,club:number,aim:number}

/** One pointer owner per gesture. Joining a second finger cancels a
 * backswing. After a pinch, both fingers have to lift before a new stroke. */
export class Gestures {
  private game:Round
  private touches=new Map<number,Finger>()
  private intent:Intent='wait'
  private origin?:Start
  private tap?:Finger&{at:number}
  private feedbackUntil=0
  private tipUntil=0
  private prior?:Finger&{at:number}
  private native=false
  private crossed=false
  private zoom=1
  camera=new ManualCamera()
  enabled=false

  constructor(game:Round){this.game=game}
  layout(){
    const mobile=preferences.touch==='auto'&&(this.native||matchMedia('(pointer:coarse)').matches)&&Math.min(innerWidth,innerHeight)<1030
    this.enabled=preferences.touch==='gestures'||mobile
    const host=el('ui')
    host.toggleAttribute('data-touch',this.enabled)
    host.toggleAttribute('data-tap',preferences.turn==='tap')
    if(!this.enabled||!preferences.tutorials||preferences.turn==='tap')el('swipe-note').hidden=true
    if(this.enabled&&preferences.tutorials&&preferences.turn!=='tap'&&!this.native&&!read('gesture-seen',false)){
      el('swipe-note').hidden=false
      this.tipUntil=clock()+6.8
    }
  }
  bind(signal:AbortSignal){
    const c=this.game.renderer.domElement
    const opts={signal}
    c.addEventListener('pointerdown',ev=>this.start(ev),opts)
    c.addEventListener('pointermove',ev=>{
      if(!this.touches.has(ev.pointerId))return
      // Coalesced samples preserve impact timing on slower renderers.
      const list=ev.getCoalescedEvents?.()
      if(list?.length)for(const e of list)this.move(e)
      else this.move(ev)
    },opts)
    c.addEventListener('pointerup',ev=>this.finish(ev,true),opts)
    c.addEventListener('pointercancel',ev=>this.finish(ev,false),opts)
    c.addEventListener('lostpointercapture',ev=>this.finish(ev,false),opts)
    c.addEventListener('contextmenu',ev=>ev.preventDefault(),opts)
    window.addEventListener('blur',()=>this.cancel(),opts)
    el('touch-club').onclick=()=>{
      if(this.game.phase!=='ready')return
      this.hintOff()
      const box=el('touch-tools')
      box.hidden=!box.hidden
      if(!box.hidden){el('spin').hidden=true;this.toolStrip()}
    }
    el('view-reset').onclick=()=>this.resetView()
    el('swipe-note').onclick=()=>{this.hintOff();this.game.help()}
    this.layout()
  }
  private hintOff(){
    if(!el('swipe-note').hidden){
      el('swipe-note').hidden=true
      save('gesture-seen',true)
    }
  }
  private toolStrip(){
    const box=el('touch-tools'),g=this.game
    box.innerHTML=`<div>${clubs.map((c,i)=>`<button data-stick="${i}" aria-pressed="${g.swing.club===i}">${c}</button>`).join('')}</div>
      <footer><button id="touch-reset">Empfehlung</button><button id="touch-shape" ${g.putt?'disabled':''}>Flugkurve</button><button id="touch-bird">${g.survey.wanted?'Zum Ball':'Möwenblick'}</button></footer>`
    box.querySelectorAll<HTMLButtonElement>('[data-stick]').forEach(b=>b.onclick=()=>{
      g.club(Number(b.dataset.stick)-g.swing.club)
      box.hidden=true
    })
    el('touch-reset').onclick=()=>{g.setup();box.hidden=true}
    el('touch-bird').onclick=()=>{g.scan();box.hidden=true}
    el('touch-shape').onclick=()=>{g.spin();box.hidden=true}
  }
  private feedback(text:string,delay=.66){
    const node=el('gesture')
    node.textContent=text
    node.hidden=false
    this.feedbackUntil=clock()+delay
  }
  private start(e:PointerEvent){
    const g=this.game
    if(e.pointerType!=='touch'&&preferences.touch!=='gestures'||g.panel.open||g.replay)return
    if(!this.native){this.hintOff();this.native=true;this.layout()}
    if(!el('touch-tools').hidden||!el('spin').hidden){
      el('touch-tools').hidden=el('spin').hidden=true
      return
    }
    this.hintOff()
    const c=g.renderer.domElement
    c.setPointerCapture(e.pointerId)
    this.touches.set(e.pointerId,contactPoint(e))
    if(this.touches.size>=2){
      if(this.intent==='pull')this.release()
      this.intent='look'
      this.tap=undefined
      this.camera.begin(this.touches)
      this.zoom=g.survey.zoom
      this.crossed=false
      return
    }
    const p=contactPoint(e)
    this.origin={...p,id:e.pointerId,at:e.timeStamp*.001,aim:g.swing.aim,club:g.swing.club,
      length:Math.max(47,Math.min(innerHeight*.214,167,(innerHeight-p.y-11)/1.085))}
    this.prior={...p,at:e.timeStamp*.001}
    this.intent=g.phase==='flight'?'look':g.phase==='ready'?'wait':'ignore'
    if(this.intent==='look')this.camera.begin(this.touches)
    this.crossed=false
    if(g.phase==='power'&&!g.drag||g.phase==='tempo')g.press()
  }
  private move(ev:PointerEvent){
    const g=this.game,o=this.origin
    if(!o||!this.touches.has(ev.pointerId)||this.intent==='ignore')return
    const point=contactPoint(ev)
    this.touches.set(ev.pointerId,point)
    const t=ev.timeStamp*.001
    const dx=point.x-o.x,dy=point.y-o.y
    if(this.intent==='look'){
      if(g.survey.wanted){
        const p=pair(this.touches)
        const last=this.camera.sample
        if(p?.d&&last?.d)this.zoom=clamp(this.zoom*p.d/last.d,.56,2.77)
        this.camera.begin(this.touches)
      }else this.camera.move(this.touches)
      return
    }
    if(this.intent==='wait'){
      if(Math.hypot(dx,dy)<10)return
      if(g.survey.wanted){this.intent='ignore';return}
      if(Math.abs(dx)>Math.abs(dy)*.95)this.intent='aim'
      else if(dy<0||o.y>innerHeight-60||preferences.turn==='tap')this.intent='club'
      else{
        this.intent='pull'
        this.camera.reset()
        g.drag={x:o.x,y:o.y,id:o.id,peak:0,turned:t,len:o.length}
        sound.swing()
        g.phase='power'
      }
    }
    if(this.intent==='aim'){
      // Near the origin, a few pixels are enough for a delicate putt.
      const size=Math.min(innerWidth,700),q=dx/size
      const angle=(g.putt?18:32)*q*(.42+Math.abs(q)*1.48)
      g.aim(o.aim+angle-g.swing.aim)
      this.feedback((angle>0?'+':'')+fmt(angle,1)+'°')
    }else if(this.intent==='club'){
      const change=Math.round(dy/clamp(innerHeight*.077,33,61))
      const target=clamp(o.club+change,0,10)
      if(target!==g.swing.club)g.club(target-g.swing.club)
      this.feedback(clubs[target]+'   ·   '+(g.putt?g.swing.range:g.e.carries[target])+' m')
    }else if(this.intent==='pull'&&g.drag){
      const k=dy/o.length
      const d=g.drag
      if(k>d.peak){d.peak=k;d.turned=t}
      // A stationary hold at the top does not consume forward swing time.
      if(k>.12&&k>=d.peak-.016)d.turned=t
      g.power=clamp(k,0,1.08)
      const meter=el('lift')
      meter.hidden=false
      const x=clamp(o.x+(o.x<innerWidth*.5?35:-35),23,innerWidth-23)
      meter.style.cssText='left:'+x+'px;top:'+o.y+'px;height:'+o.length*1.08+'px;--pull:'+g.power/1.08*100+'%;--rec:'+g.swing.power/1.08*100+'%'
      this.feedback(fmt(g.power*100)+' %',.34)
      if(d.peak>.095&&dy<=0&&this.prior){
        const m=this.prior
        const part=clamp((o.y-m.y)/Math.min(-.001,point.y-m.y),0,1)
        const cross=lerp(m.x,point.x,part)-o.x
        const seconds=lerp(m.at,t,part)-d.turned
        // Discard a few pixels of touch noise without correcting real slices.
        const side=Math.sign(cross)*Math.max(0,Math.abs(cross)-3.4)
        const hit=g.e.input(d.peak,side/o.length,seconds,g.putt)
        this.crossed=true
        this.intent='ignore'
        el('gesture').hidden=true
        this.camera.reset(true)
        g.fire({...g.swing,...hit})
      }
    }
    this.prior={...point,at:t}
  }
  private release(){
    const g=this.game
    if(g.drag&&g.drag.id===this.origin?.id&&g.phase==='power'){
      g.drag=undefined
      g.phase='ready'
      g.power=0
      el('lift').hidden=el('meter').hidden=el('gesture').hidden=true
      sound.aim()
    }
  }
  private finish(e:PointerEvent,end:boolean){
    const g=this.game
    if(!this.touches.has(e.pointerId))return
    if(end&&this.intent==='pull')this.move(e)
    this.touches.delete(e.pointerId)
    if(this.touches.size){
      this.intent='ignore'
      return
    }
    const o=this.origin,t=e.timeStamp*.001
    if(end&&o&&this.intent==='wait'&&t-o.at<.46&&g.phase==='ready'){
      const {x,y}=o
      if(g.survey.wanted){
        const p=g.survey.locate(g.s,x,y)
        if(p){
          g.swing=planToward(g.s,g.point,p,g.swing)
          g.redraw()
          this.feedback(clubs[g.swing.club]+' · '+fmt(g.swing.power*100)+' %')
        }
      }else if(preferences.turn==='tap')g.press()
      else if(this.tap&&t-this.tap.at<.34&&Math.hypot(x-this.tap.x,y-this.tap.y)<45){
        this.tap=undefined
        if(this.camera.active)this.resetView()
        else g.scan()
      }else this.tap={at:t,x,y}
    }
    if(this.intent==='pull'&&!this.crossed)this.release()
    this.origin=undefined
    this.intent='wait'
  }
  cancel(){
    if(this.intent==='pull')this.release()
    this.touches.clear()
    this.intent='wait'
    this.origin=this.prior=this.tap=undefined
  }
  resetView(immediate=false){
    this.camera.reset(immediate)
    this.zoom=1
    el('view-reset').hidden=true
  }
  reset(){
    this.cancel()
    this.resetView(true)
    el('touch-tools').hidden=el('gesture').hidden=true
  }
  animate(now:number,dt:number){
    const g=this.game
    if(now>this.tipUntil)el('swipe-note').hidden=true
    if(now>this.feedbackUntil&&this.intent!=='pull')el('gesture').hidden=true
    if(g.survey.wanted&&this.native){
      g.survey.zoom+=(this.zoom-g.survey.zoom)*(1-Math.exp(-dt*21))
    }
    const offsets=this.camera.step(dt)
    el('view-reset').hidden=!this.camera.active||g.phase!=='ready'||g.survey.wanted
    if(!this.camera.active||g.survey.progress>0)return
    const s=g.s,c=s.camera
    const flying=g.phase==='flight'&&g.shot
    const ball=flying?trace(flying,Math.max(0,now-g.startTime-(Math.abs(g.swing.timing)<.03?.24:.19))):
      v(g.point.x,g.e.land(g.h.n,g.point.x,g.point.z).y,g.point.z)
    const focus=ball.clone()
    focus.y+=flying?.14:g.putt?.44:1.04
    const original=v(c.position.x,c.position.y,-c.position.z)
    const delta=original.clone().sub(focus)
    const yaw=Math.atan2(delta.x,delta.z)+offsets.yaw
    const pitch=clamp(Math.atan2(delta.y,Math.hypot(delta.x,delta.z))+offsets.tilt,-.08,1.46)
    const d=clamp(delta.length()*offsets.zoom,1.3,124)
    const from=v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(d).add(focus)
    const to=c.getWorldDirection(v())
    to.z*=-1
    to.setLength(delta.length()).add(original)
    const w=clamp(Math.abs(offsets.yaw)*1.6+Math.abs(offsets.tilt)*2+Math.abs(Math.log(offsets.zoom))*1.6,0,1)
    to.lerp(focus,w)
    for(let i=1;i<=7;i++){
      const u=i/7,ground=g.e.clearance(g.h.n,lerp(ball.x,from.x,u),lerp(ball.z,from.z,u))
      from.y=Math.max(from.y,ball.y+(Math.max(ground,0)-ball.y)/u+.48)
    }
    s.view(from,to,c.fov)
    s.placeBall(ball,flying?(now-g.startTime)*32:0,g.putt)
  }
}
