import type { WebGLRenderer } from 'three'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Rotate3D, Sparkles } from 'lucide'
import { type Engine } from '../engine'
import { assetURL } from '../assets'
import { players, playerId } from '../game/players'
import { Fitting } from '../world/fitting'
import { clock, el, icon, pad } from './elements'
import { fullButton, isFull } from './fullscreen'
import './players.css'

export function portrait(id:number){
  const n=playerId(id)
  return '<span class="portrait" aria-hidden="true" style="--base:'+players[n].backdrop+';--column:'+n%3*50+'%;--row:'+Math.floor(n/3)*50+'%"></span>'
}

export function printPortraits(){
  document.documentElement.style.setProperty('--players','url("'+assetURL('players.webp')+'")')
}

export class Dressing {
  private stage:Fitting
  private panel=document.createElement('dialog')
  private renderer:WebGLRenderer
  private closed=false
  private pad:boolean[]=[]
  private blockPad=true
  private chosen:number
  private exit:(id?:number)=>void
  private resizeWatch:ResizeObserver
  private drag?:{x:number,id:number,angle:number}
  private controller=new AbortController()

  constructor(renderer:WebGLRenderer,e:Engine,selected:number,exit:(id?:number)=>void){
    this.chosen=selected
    this.exit=exit
    this.renderer=renderer
    this.stage=new Fitting(e,selected,clock())
    this.panel.id='dressing'
    this.panel.setAttribute('aria-label','Spielfigur wählen')
    this.panel.innerHTML=`
      <div class="wardrobe">
        <header><button class="pill" id="ward-back">${icon(ArrowLeft,18)} Zurück</button>${fullButton('ward-screen')}</header>
        <section class="model-box">
          <div class="player-turn" aria-hidden="true"></div>
          <div class="turn-buttons">
            <button class="round" id="ward-prev" aria-label="Vorige Figur">${icon(ChevronLeft)}</button>
            <button id="practice" class="pill">${icon(Rotate3D)} Probeschwung</button>
            <button class="round" id="ward-next" aria-label="Nächste Figur">${icon(ChevronRight)}</button>
          </div>
        </section>
        <section class="locker paper">
          <div class="ward-copy">
            <div class="micro">${icon(Sparkles,16)} Spielfigur <span id="person-no"></span></div>
            <h2 aria-live="polite"><b id="person"></b><span id="job"></span></h2>
            <p id="bio"></p>
          </div>
          <div class="squad" role="group" aria-label="Figuren">
            ${players.map((who,id)=>`<button data-person="${id}" title="${who.name} · ${who.role}">${portrait(id)}<strong>${who.name}</strong><i>${icon(Check,14)}</i></button>`).join('')}
          </div>
          <button class="pill primary" id="pick-player"><span></span>${icon(ArrowRight,18)}</button>
        </section>
      </div>`
    document.body.append(this.panel)
    this.panel.tabIndex=-1
    this.panel.showModal()
    this.panel.focus()
    document.body.classList.add('in-wardrobe')
    this.show(selected)
    const {signal}=this.controller
    const interactive=this.panel.querySelector<HTMLElement>('.player-turn')!
    interactive.onpointerdown=ev=>{
      if(!ev.isPrimary||ev.button!==0)return
      this.drag={x:ev.clientX,angle:this.stage.yaw,id:ev.pointerId}
      interactive.setPointerCapture(ev.pointerId)
    }
    interactive.onpointermove=ev=>{
      if(this.drag?.id===ev.pointerId)this.stage.yaw=this.drag.angle+(ev.clientX-this.drag.x)*.014
    }
    interactive.onlostpointercapture=()=>{this.drag=undefined}
    this.panel.querySelectorAll<HTMLButtonElement>('[data-person]').forEach((item,i)=>{
      item.onclick=()=>this.show(i)
    })
    el('ward-back').onclick=()=>this.close()
    el('ward-prev').onclick=()=>this.show(this.chosen-1)
    el('ward-next').onclick=()=>this.show(this.chosen+1)
    el('pick-player').onclick=()=>this.close(this.chosen)
    el('practice').onclick=()=>this.stage.practice(clock())
    this.panel.oncancel=ev=>{ev.preventDefault();this.close()}
    this.panel.onkeydown=ev=>{
      ev.stopPropagation()
      if(ev.ctrlKey||ev.altKey||ev.metaKey)return
      if(ev.code==='Escape'&&isFull())return
      const diff=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3} as Record<string,number>)[ev.code]
      if(diff){
        ev.preventDefault()
        this.show(this.chosen+diff)
      }
      if(/^Digit[1-9]$/.test(ev.code))this.show(Number(ev.code.slice(5))-1)
      if(ev.code==='Enter'&&ev.target===this.panel)this.close(this.chosen)
    }
    this.resizeWatch=new ResizeObserver(()=>this.resize())
    this.resizeWatch.observe(interactive)
    window.addEventListener('resize',()=>this.resize(),{signal})
    this.resize()
  }
  show(id:number){
    this.chosen=id=(id+players.length)%players.length
    const p=players[id]
    this.stage.pick(id,clock())
    this.panel.querySelectorAll<HTMLButtonElement>('[data-person]').forEach((item,i)=>{
      item.setAttribute('aria-pressed',String(i===id))
    })
    el('person-no').textContent=pad(id+1)+' / 09'
    el('person').textContent=p.name
    el('job').textContent=p.role
    el('bio').textContent=p.line
    el('pick-player').querySelector('span')!.textContent='Mit '+p.name+' spielen'
  }
  get id(){return this.chosen}
  resize(){
    if(!this.closed)this.stage.resize(this.renderer,this.panel.querySelector('.player-turn')!.getBoundingClientRect())
  }
  frame(t:number){
    if(this.closed)return
    const pad=navigator.getGamepads?.().find(g=>g?.connected)
    if(pad){
      const values=pad.buttons.map(b=>b.pressed)
      const edge=(i:number)=>values[i]&&!this.pad[i]&&!this.blockPad
      if(edge(12))this.show(this.chosen-3)
      if(edge(13))this.show(this.chosen+3)
      if(edge(14))this.show(this.chosen-1)
      if(edge(15))this.show(this.chosen+1)
      if(edge(2))this.stage.practice(t)
      if(edge(1))return this.close()
      if(edge(0))return this.close(this.chosen)
      if(Math.abs(pad.axes[0])>.17)this.stage.yaw+=pad.axes[0]*.05
      this.pad=values
      this.blockPad=false
    }
    this.stage.draw(this.renderer,t)
  }
  close(id?:number){
    if(this.closed)return
    this.dispose()
    this.exit(id)
  }
  dispose(){
    this.closed=true
    this.controller.abort()
    this.resizeWatch.disconnect()
    this.stage.dispose()
    this.panel.close()
    this.panel.remove()
    document.body.classList.remove('in-wardrobe')
  }
}
