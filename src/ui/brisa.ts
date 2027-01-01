import type { WebGLRenderer } from 'three'
import { ArrowLeft, ChevronLeft, ChevronRight, Flower2, HandHeart, MessageCircleHeart, MoonStar,
  ZoomIn, ZoomOut, type IconNode } from 'lucide'
import type { Engine } from '../engine'
import { clamp, lerp, v } from '../world/geometry'
import { Beach } from '../world/caddie/beach'
import { visits, visitDuration, type Visit } from '../world/caddie/visit'
import type { Island } from '../world/island'
import { sound } from '../game/sound'
import { preferences } from '../game/options'
import { axis, PadMenu, readPad } from './gamepad'
import { clock, el, icon } from './elements'
import { fullButton } from './fullscreen'
import './brisa.css'

const butterfly:IconNode=[
  ['path',{d:'M12 12C9 6 2 2 2 6c0 3 1 7 6 7-5 0-5 7-1 7 3 0 5-5 5-8Z'}],
  ['path',{d:'M12 12c3-6 10-10 10-6 0 3-1 7-6 7 5 0 5 7 1 7-3 0-5-5-5-8Zm-2-6 2 4 2-4'}],
]
const names:Record<Visit,[string,IconNode]>={
  call:['Rufen',MessageCircleHeart],rub:['Kraulen',HandHeart],browse:['Lavendel',Flower2],
  butterfly:['Falter',butterfly],rest:['Dösen',MoonStar],
}

// Project the face and saddle onto the existing title. Use a single native
// button, keeping keyboard and controller navigation available as well.
export function locateBrisa(s:Island,button:HTMLElement){
  const point=(p:ReturnType<typeof v>)=>{
    p.project(s.camera)
    p.x=(1+p.x)*.5*innerWidth
    p.y=(1-p.y)*.5*innerHeight
    return p
  }
  const head=point(s.goat.head.getWorldPosition(v()))
  const flank=point(s.goat.root.localToWorld(v(-.28,.6,0)))
  const hoof=point(s.goat.root.getWorldPosition(v()))
  const stature=Math.max(50,Math.abs(hoof.y-flank.y)*1.61)
  const left=Math.min(head.x,flank.x)-.24*stature
  const top=Math.min(head.y-.31*stature,flank.y-.57*stature)
  const w=Math.max(52,Math.max(head.x,flank.x)+.29*stature-left)
  const h=Math.max(52,hoof.y-top)
  const style='left:'+Math.round(left)+'px;top:'+Math.round(top)+'px;width:'+Math.round(w)+'px;height:'+Math.round(h)+'px'
  if(button.getAttribute('style')!==style)button.setAttribute('style',style)
}

export class VisitBrisa {
  private stage:Beach
  private panel=document.createElement('dialog')
  private renderer:WebGLRenderer
  private exit:()=>void
  private start=clock()
  private last=this.start
  private index=0
  private near=false
  private spin=0
  private pointer?:{x:number,y:number,id:number,angle:number,tilt:number}
  private controller=new AbortController()
  private nav=new PadMenu()
  private prev:boolean[]=[]
  private block=true
  private nextSound=0
  private ended=false
  private closed=false
  private lastSide=1
  constructor(renderer:WebGLRenderer,e:Engine,exit:()=>void){
    this.renderer=renderer
    this.stage=new Beach(e)
    this.exit=exit
    this.panel.id='brisa-visit'
    this.panel.setAttribute('aria-labelledby','brisa-title')
    this.panel.innerHTML=`
      <header>
        <button id="brisa-back" class="pill" aria-label="Zurück">${icon(ArrowLeft,19)}<span>Zurück</span></button>
        <h2 id="brisa-title">Brisa</h2>
        <div class="flex">
          <button id="brisa-zoom" class="round" title="Nahansicht (Z)" aria-label="Nahansicht" aria-pressed="false">${icon(ZoomIn)}</button>
          ${fullButton('brisa-full')}
        </div>
      </header>
      <div id="brisa-turn" title="Ziehen zum Drehen · Antippen zum Kraulen" aria-hidden="true"></div>
      <button id="brisa-left" class="round" aria-label="Nach links drehen">${icon(ChevronLeft)}</button>
      <button id="brisa-right" class="round" aria-label="Nach rechts drehen">${icon(ChevronRight)}</button>
      <footer>
        <div class="brisa-actions paper" role="group" aria-label="Zeit mit Brisa">
          ${visits.map(k=>'<button data-visit="'+k+'" aria-pressed="false">'+icon(names[k][1],22)+'<span>'+names[k][0]+'</span></button>').join('')}
        </div>
      </footer>`
    document.body.append(this.panel)
    this.panel.tabIndex=-1
    this.panel.showModal()
    this.panel.focus()
    document.body.classList.add('with-brisa')
    el('brisa-back').onclick=()=>this.close()
    el('brisa-zoom').onclick=()=>this.zoom()
    el('brisa-left').onclick=()=>this.turn(-1)
    el('brisa-right').onclick=()=>this.turn(1)
    this.panel.oncancel=ev=>{ev.preventDefault();this.close()}
    this.panel.querySelectorAll<HTMLButtonElement>('[data-visit]').forEach((btn,i)=>{
      btn.onclick=()=>this.choose(i)
    })
    const area=el('brisa-turn')
    area.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      this.pointer={x:e.clientX,y:e.clientY,id:e.pointerId,angle:this.stage.yaw,tilt:this.stage.elevation}
      area.setPointerCapture(e.pointerId)
      this.spin=0
    }
    area.onpointermove=e=>{
      const p=this.pointer
      if(p?.id!==e.pointerId)return
      const angle=(e.clientX-p.x)*4.5/Math.min(innerWidth,innerHeight)
      this.stage.yaw=p.angle+angle
      this.stage.elevation=clamp(p.tilt+(e.clientY-p.y)*1.26/innerHeight,-.045,.515)
    }
    area.onpointerup=e=>{
      const p=this.pointer
      if(p?.id!==e.pointerId)return
      if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<7){
        const head=this.stage.brisa.head.getWorldPosition(v()).project(this.stage.camera)
        if(Math.hypot(e.clientX-(1+head.x)*innerWidth/2,e.clientY-(1-head.y)*innerHeight/2)<
          Math.max(50,Math.min(innerWidth,innerHeight)*(this.near?.48:.242))){
          this.choose(1)
        }else this.zoom()
      }
      this.pointer=undefined
    }
    area.onlostpointercapture=()=>{this.pointer=undefined}
    area.onwheel=e=>{e.preventDefault();this.zoom(e.deltaY<0)}
    window.addEventListener('keydown',ev=>{
      if(ev.ctrlKey||ev.altKey||ev.metaKey)return
      if(ev.code==='ArrowRight'||ev.code==='ArrowLeft'){
        ev.preventDefault()
        this.turn(ev.code==='ArrowRight'?1:-1)
      }
      if(ev.repeat)return
      if(ev.code==='KeyZ')this.zoom()
      if(/^Digit[1-5]$/.test(ev.code))this.choose(+ev.code.slice(-1)-1)
    },{signal:this.controller.signal})
    this.resize()
    this.choose(0)
  }
  private zoom(on=!this.near){
    this.near=on
    const btn=el('brisa-zoom')
    btn.setAttribute('aria-pressed',String(on))
    btn.innerHTML=icon(on?ZoomOut:ZoomIn)
    btn.title=on?'Ganzansicht (Z)':'Nahansicht (Z)'
    if(preferences.reducedMotion)this.stage.zoom=Number(on)
  }
  private turn(direction:number){
    if(preferences.reducedMotion)this.stage.yaw+=direction*.56
    else this.spin+=direction*.56
  }
  private choose(i:number){
    this.stage.transition()
    this.index=i
    this.stage.side=this.lastSide
    if(i===1)this.lastSide*=-1
    this.start=clock()
    this.ended=false
    this.sync()
  }
  private sync(){
    this.panel.querySelectorAll('[data-visit]').forEach((b,i)=>b.setAttribute('aria-pressed',String(!this.ended&&i===this.index)))
  }
  resize(){
    if(this.closed)return
    const top=this.panel.querySelector('header')!.getBoundingClientRect().bottom
    const footer=innerHeight-this.panel.querySelector('footer')!.getBoundingClientRect().top
    const k=innerHeight<480?.37:.79
    this.stage.resize(this.renderer,innerWidth,innerHeight,k*top,k*footer)
  }
  frame(now:number){
    const dt=Math.max(0,now-this.last)
    this.last=now
    const pad=readPad()
    if(pad){
      const pressed=pad.buttons.map(b=>b.pressed)
      if(!pressed.some(Boolean))this.block=false
      const edge=(i:number)=>pressed[i]&&!this.block&&!this.prev[i]
      if(edge(1))return this.close()
      if(edge(3))this.zoom()
      this.stage.yaw+=axis(pad.axes[0]??0)*2.1*Math.min(.1,dt)
      if(!this.block)this.nav.update(this.panel,edge,pressed,now,this.panel.querySelector('[data-visit="rub"]')!)
      this.prev=pressed
    }
    if(this.closed)return
    const calm=preferences.reducedMotion
    const k=1-Math.exp(-dt*9.8)
    this.stage.yaw+=this.spin*k
    this.spin*=1-k
    this.stage.zoom=lerp(this.stage.zoom,Number(this.near),k)
    const kind=visits[this.index],u=now-this.start
    const duration=visitDuration(kind)
    if(u>=duration&&!this.ended){
      this.ended=true
      this.sync()
    }
    const m=this.stage.pose(calm?Math.min(u,duration):now,kind,u,calm)
    if(now>this.nextSound){
      if(m.bleat>.32){
        sound.goat(true)
        this.nextSound=now+1.5
      }else if(m.ring>.76&&kind!=='call'){
        sound.goat()
        this.nextSound=now+3.1
      }
    }
    this.renderer.render(this.stage.scene,this.stage.camera)
  }
  private close(){
    if(this.closed)return
    this.dispose()
    this.exit()
  }
  dispose(){
    this.closed=true
    this.controller.abort()
    this.stage.dispose()
    this.panel.close()
    this.panel.remove()
    document.body.classList.remove('with-brisa')
  }
}
