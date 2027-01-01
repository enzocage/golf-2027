import type { WebGLRenderer } from 'three'
import { Play, Pause, RotateCcw, Camera, X, SkipBack, Target, Repeat2, ChevronLeft, ChevronRight } from 'lucide'
import { PUTTER } from '../engine'
import { el, icon, fmt, distance, clock, read, save } from '../ui/elements'
import { clamp, lerp, smooth } from '../world/geometry'
import { teeRelease } from '../world/golf/contact'
import type { Island } from '../world/island'
import { clubs, names } from './course'
import { finishSwing } from './reaction'
import { trace } from './camera'
import { blend, lens, lenses, orbit, type ReplayData } from './director'
import { contactPoint, ManualCamera, type Finger } from './touch'
import type { ShotArt } from './effects'
import { sound } from './sound'
import { axis, type Edge } from '../ui/gamepad'
import { fullButton, isFull } from '../ui/fullscreen'
import { players, playerId } from './players'
import { preferences } from './options'
import '../ui/replay.css'

import { lead, previewBack, strikeDelay } from './swing-time'
const rateList=[.25,.5,1,1.5,2]
const button=(id:string,label:string,shape:typeof Play)=>`<button id="film-${id}" title="${label}" aria-label="${label}">${icon(shape,19)}</button>`

function playerBar(data:ReplayData){
  return `<header>
    <div class="paper reel">
      ${icon(Repeat2)}<div><strong>Replay · ${names[data.n-1]}</strong>
        <span>${players[playerId(data.player)].name} · ${data.number}. Schlag · ${clubs[data.swing.club]} · ${fmt(data.swing.power*100)} %</span></div>
    </div>
    <div class="flex">${fullButton('film-screen')}<button class="pill" id="film-exit" title="Zurück zum Spiel (Esc)" aria-label="Zurück zum Spiel">${icon(X,18)}<span>Weiterspielen</span></button></div>
  </header>
  <div class="timeline paper">
    <div class="angles">
      ${button('left','Vorige Kamera',ChevronLeft)}
      <label>${icon(Camera,18)}
        <select id="lens" aria-label="Perspektive">${lenses.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select>
      </label>
      ${button('right','Nächste Kamera',ChevronRight)}
      <span class="tip">Ziehen zum Drehen · Zoomen mit Mausrad oder zwei Fingern</span>
      ${button('reset','Kamera zurücksetzen',Target)}
    </div>
    <div class="transport">
      ${button('play','Pause',Pause)}${button('start','An den Anfang',SkipBack)}
      <input id="seek" aria-label="Abspielposition" type="range" min="0" max="${data.shot.time+lead+1.12}" step=".001" value="0">
      <span id="timecode"></span>
      <select id="rate" aria-label="Tempo">${rateList.map(r=>`<option value="${r}" ${r===1?'selected':''}>${String(r).replace('.',',')}×</option>`).join('')}</select>
    </div>
  </div>
  <span class="state-tag" id="film-info"></span>`
}

export class Replay {
  data:ReplayData
  s:Island
  art:ShotArt
  root=document.createElement('section')
  controller=new AbortController()
  active=true
  moving=true
  speed=1
  time=-lead
  private seeked=false
  private prev=-lead
  private changeAt=-100
  private prior?:ReturnType<typeof lens>
  private current?:ReturnType<typeof lens>
  private chosen=0
  private fingers=new Map<number,Finger>()
  camera=new ManualCamera()
  private last=clock()
  private seek:HTMLInputElement
  private end:()=>void

  constructor(s:Island,art:ShotArt,film:ReplayData,canvas:HTMLCanvasElement,end:()=>void){
    this.s=s
    this.art=art
    this.data=film
    this.end=end
    this.s.setWind(film.wind)
    this.s.seaBird.visible=false
    this.art.clear()
    this.root.id='film'
    this.root.innerHTML=playerBar(film)
    const host=el('ui')
    host.append(this.root)
    host.setAttribute('data-film','')
    const pick=read<number>('lens',0)
    this.chosen=Number.isInteger(pick)&&lenses[pick]?pick:0
    this.seek=el<HTMLInputElement>('seek')
    this.bind(canvas)
    this.update()
  }
  get duration(){return this.data.shot.time+1.12}
  private pick(id:number){
    this.prior=this.current
    this.changeAt=clock()
    this.chosen=(id+lenses.length)%lenses.length
    save('lens',this.chosen)
    this.camera.reset()
    this.update()
  }
  private jump(t:number){
    this.time=clamp(t,-lead,this.duration)
    this.seeked=true
    this.prev=this.time
    this.last=clock()
    if(this.time>=this.duration)this.moving=false
    this.update()
    sound.aim()
  }
  private toggle(){
    if(this.time>=this.duration){
      this.jump(-lead)
      this.moving=true
    }else this.moving=!this.moving
    this.last=clock()
    if(!this.moving)sound.aim()
    this.update()
  }
  private update(){
    const play=el('film-play')
    play.innerHTML=icon(this.moving?Pause:this.time>=this.duration?RotateCcw:Play,19)
    play.title=this.moving?'Pause':this.time>=this.duration?'Noch einmal':'Abspielen'
    play.setAttribute('aria-label',play.title)
    el<HTMLSelectElement>('lens').value=String(this.chosen)
  }
  control(pad:Gamepad,edge:Edge,dt:number){
    if(edge(1)||edge(9)||edge(2))return this.close()
    if(edge(0))this.toggle()
    if(edge(3))this.camera.reset()
    if(edge(4))this.pick(this.chosen-1)
    if(edge(5))this.pick(this.chosen+1)
    if(edge(12)||edge(13)){
      const i=rateList.indexOf(this.speed)+(edge(12)?1:-1)
      this.speed=rateList[clamp(i,0,rateList.length-1)]
      el<HTMLSelectElement>('rate').value=String(this.speed)
    }
    const seek=pad.buttons[15]?.pressed?1:pad.buttons[14]?.pressed?-1:0
    if(seek){
      this.moving=false
      this.jump(this.time+seek*(edge(15)||edge(14)?1/30:dt*2))
    }
    const scale=(pad.buttons[6]?.value??0)-(pad.buttons[7]?.value??0)
    if(Math.abs(scale)>.04)this.camera.scale(Math.exp(scale*dt*1.62))
    this.camera.rotate(axis(pad.axes[0]??0)*dt*.54,axis(pad.axes[1]??0)*dt*.55)
  }
  private bind(canvas:HTMLCanvasElement){
    const signal=this.controller.signal
    const capture={signal,capture:true}
    el('film-play').onclick=()=>this.toggle()
    el('film-start').onclick=()=>{this.jump(-lead);this.moving=true;this.update()}
    el('film-left').onclick=()=>this.pick(this.chosen-1)
    el('film-right').onclick=()=>this.pick(this.chosen+1)
    el('film-reset').onclick=()=>this.camera.reset()
    el('film-exit').onclick=()=>this.close()
    const select=el<HTMLSelectElement>('lens')
    select.onchange=()=>{this.pick(+select.value);select.blur()}
    const rate=el<HTMLSelectElement>('rate')
    rate.onchange=()=>{this.speed=+rate.value;rate.blur()}
    this.seek.oninput=()=>{this.moving=false;this.jump(+this.seek.value-lead)}
    this.seek.onchange=()=>this.seek.blur()
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return
      e.stopImmediatePropagation()
      if(e.code==='Escape'){if(!isFull())this.close();return}
      if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement&&e.code!=='Space')return
      if(e.code==='Space'){e.preventDefault();if(!e.repeat)this.toggle()}
      if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
        e.preventDefault()
        this.moving=false
        this.jump(this.time+(e.code==='ArrowRight'?1:-1)*(e.shiftKey?1:1/30))
      }
      if(e.code==='KeyC')this.pick(this.chosen+1)
      if(e.code==='KeyR')this.camera.reset()
      if(e.code==='Home')this.jump(-lead)
      if(+e.key>=1&&+e.key<=lenses.length)this.pick(+e.key-1)
    },capture)
    canvas.addEventListener('pointerdown',e=>{
      e.stopImmediatePropagation()
      if(e.button!==0)return
      canvas.setPointerCapture(e.pointerId)
      this.fingers.set(e.pointerId,contactPoint(e))
      this.camera.begin(this.fingers)
    },capture)
    canvas.addEventListener('pointermove',e=>{
      e.stopImmediatePropagation()
      if(!this.fingers.has(e.pointerId))return
      this.fingers.set(e.pointerId,contactPoint(e))
      this.camera.move(this.fingers)
    },capture)
    for(const name of ['pointerup','pointercancel','lostpointercapture'] as const){
      canvas.addEventListener(name,e=>{
        e.stopImmediatePropagation()
        this.fingers.delete(e.pointerId)
        this.camera.begin(this.fingers)
      },capture)
    }
    canvas.addEventListener('wheel',e=>{
      e.stopImmediatePropagation()
      e.preventDefault()
      this.camera.scale(Math.exp(clamp(e.deltaY,-150,150)*.0023))
    },{...capture,passive:false})
    canvas.addEventListener('dblclick',e=>{e.preventDefault();this.camera.reset()},capture)
    document.addEventListener('visibilitychange',()=>{this.last=clock();if(document.hidden&&this.moving)this.toggle()},{signal})
  }

  frame(renderer:WebGLRenderer,now:number){
    const {data,s,art}=this
    const {swing,shot}=data
    const dt=Math.max(0,now-this.last)
    this.last=now
    const putt=swing.club===PUTTER
    if(this.moving){
      this.time=Math.min(this.duration,this.time+dt*this.speed)
      if(this.time>=this.duration){this.moving=false;this.update();sound.aim()}
    }
    const t=this.time
    const ball=trace(shot,t)
    const start=trace(shot,0)
    const stamp=data.at+t
    const back=previewBack(swing,t,s.tempo)
    s.weatherAt(clamp(t,0,shot.time))
    finishSwing(s,start,shot,swing,stamp,t,back)
    const selected=lens(s.e,s.h,data,t,s.camera.aspect,this.chosen,preferences.reducedMotion)
    const k=preferences.reducedMotion?1:smooth(now-this.changeAt,0,.86)
    this.current=k<1&&this.prior?blend(this.prior,selected,k):selected
    const {from,to,fov}=orbit(s.e,s.h,ball,this.current,this.camera.step(dt))
    s.view(from,to,fov)
    s.golf.peg.visible&&=t<teeRelease
    s.golf.core.visible=t<shot.time||!(shot.holed||shot.relief)
    s.shelter.copy(ball)
    s.placeBall(ball,Math.max(0,t)*32,putt,t)
    const d=from.distanceTo(ball)
    if(d>22&&t>.025)s.golf.core.scale.setScalar(lerp(s.golf.core.scale.x,Math.min(1.48,d*.0064),smooth(t,.025,.31)))
    if(putt&&Math.hypot(ball.x,s.h.length-ball.z)<8.3)s.stick.root.visible=false
    s.sun.focus(ball.x,ball.y,ball.z,clamp(d*1.16,22,92))
    const hear=this.moving&&!this.seeked
    if(this.seeked||t<0)art.clear()
    if(hear&&this.prev < -strikeDelay(swing)&&t>=-strikeDelay(swing)&&t<0)sound.downswing(swing,-t/this.speed)
    if(t>=0){
      if(this.seeked||this.prev<0){
        art.tee(shot,putt)
        if(hear)sound.strike(swing,s.e.land(s.h.n,start.x,start.z).lie)
      }
      art.flight(shot,t,swing,(kind,lie,speed)=>{if(hear)sound.event(kind,lie,speed)})
      if(hear)sound.flightFrame(shot,t,putt)
    }
    this.seeked=false
    this.prev=t
    this.seek.value=String(t+lead)
    el('timecode').textContent=fmt(t+lead,1)+' s'
    el('film-info').textContent=distance(Math.hypot(ball.x-start.x,ball.z-start.z))+'   ·   '+fmt(Math.max(0,ball.y-Math.max(0,s.e.land(s.h.n,ball.x,ball.z).y)),1)+' m hoch'
    s.draw(renderer,stamp)
  }
  close(){
    if(!this.active)return
    this.active=false
    this.controller.abort()
    el('ui').removeAttribute('data-film')
    this.root.remove()
    this.art.clear()
    sound.aim()
    this.end()
  }
}
