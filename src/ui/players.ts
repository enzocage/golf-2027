import type { WebGLRenderer } from 'three'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Rotate3D, Sun, Play,
  Pause, RotateCcw, ZoomIn, ZoomOut, X, Crosshair, Camera } from 'lucide'
import type { Engine } from '../engine'
import { assetURL } from '../assets'
import { players, playerId } from '../game/players'
import { collections, collectionOf, firstGuest } from '../game/collections'
import { lead } from '../game/swing-time'
import { Fitting, swingAngles } from '../world/fitting'
import { clock, el, icon, pad } from './elements'
import { readPad } from './gamepad'
import { fullButton, isFull } from './fullscreen'
import './players.css'

export function portrait(id:number){
  const n=playerId(id)
  return '<span class="portrait" aria-hidden="true" style="--base:'+players[n].backdrop+';--column:'+n%5*25+'%;--row:'+Math.floor(n/5)*100/3+'%"></span>'
}

export function printPortraits(){
  document.documentElement.style.setProperty('--players','url("'+assetURL('players.webp')+'")')
}

const classic=Array.from({length:firstGuest},(_,id)=>id)
const pairs=[0,1].flatMap(k=>collections.map((_,j)=>firstGuest+j*2+k))
const squad=(ids:number[])=>ids.map(id=>{
  const who=players[id]
  return `<button data-person="${id}" title="${who.name} · ${who.role}">${portrait(id)}<strong>${who.name}</strong><i>${icon(Check,13)}</i></button>`
}).join('')

export class Dressing {
  private stage:Fitting
  private panel=document.createElement('dialog')
  private renderer:WebGLRenderer
  private closed=false
  private pad:boolean[]=[]
  private blockPad=true
  private chosen:number
  private last=[firstGuest,0]
  private exit:(id?:number)=>void
  private resizeWatch:ResizeObserver
  private drag?:{x:number,id:number,angle:number}
  private controller=new AbortController()
  private seek:HTMLInputElement
  private transport:HTMLButtonElement
  private angle:HTMLSelectElement

  constructor(renderer:WebGLRenderer,e:Engine,selected:number,exit:(id?:number)=>void){
    this.chosen=selected
    this.exit=exit
    this.renderer=renderer
    this.stage=new Fitting(e,selected,clock())
    this.panel.id='dressing'
    this.panel.setAttribute('aria-label','Spielfigur wählen')
    this.panel.innerHTML=`
      <div class="wardrobe">
        <header><button class="pill" id="ward-back">${icon(ArrowLeft,18)} Zurück</button>${fullButton('ward-screen')}
          <button class="round" id="ward-zoom" aria-label="Nahansicht" aria-pressed="false" title="Nahansicht">${icon(ZoomIn)}</button>
          <label id="angle-picker" class="pill" hidden>${icon(Camera,17)}
            <select id="demo-angle" aria-label="Kamerablick" title="Perspektive wechseln · Ziehen dreht die Figur">
              <option value="-1" disabled>Frei</option>
              ${swingAngles.map(({name},i)=>'<option value="'+i+'">'+name+'</option>').join('')}
            </select>
          </label>
        </header>
        <section class="model-box" aria-label="3D-Ansicht">
          <div class="player-turn" aria-hidden="true" title="Ziehen zum Drehen · Doppelklick für Nahansicht"></div>
          <div id="turn-buttons">
            <button class="round" id="ward-prev" aria-label="Vorige Figur">${icon(ChevronLeft)}</button>
            <button id="practice" class="pill">${icon(Rotate3D)} Probeschwung</button>
            <button class="round" id="ward-next" aria-label="Nächste Figur">${icon(ChevronRight)}</button>
          </div>
          <div id="swing-inspector" class="paper" hidden>
            <div class="swing-tools">
              <select id="demo-club" aria-label="Schläger">
                <option value="0">Driver</option><option value="5">Eisen 7</option><option value="10">Putter</option>
              </select>
              <button id="demo-slow" aria-pressed="false" title="Zeitlupe · 0,3-faches Tempo">Zeitlupe</button>
              <button id="demo-hit" aria-label="Treffmoment" title="Zum Treffmoment">${icon(Crosshair,18)}</button>
              <button id="demo-exit" aria-label="Probeschwung schließen" title="Probeschwung schließen">${icon(X,19)}</button>
            </div>
            <div class="swing-transport">
              <button id="demo-play" aria-label="Abspielen"></button>
              <input id="demo-seek" aria-label="Schwungposition" type="range" min="0" max="${this.stage.duration}" step=".001" value="0">
              <span id="demo-phase"></span>
            </div>
          </div>
        </section>
        <section class="locker paper">
          <div class="ward-copy">
            <div class="micro">${icon(Sun,17)} <span id="collection"></span><span id="person-no"></span></div>
            <h2 aria-live="polite"><b id="person"></b><span id="job"></span></h2>
            <p id="bio"></p>
          </div>
          <div class="tabs" role="group" aria-label="Kollektion">
            <button id="ward-pairs">Inselpaare <span>10</span></button>
            <button id="ward-classic">Klassik <span>9</span></button>
          </div>
          <div class="squad pairs" id="pair-list" role="group" aria-label="Inselpaare">
            ${collections.map(name=>'<small>'+name+'</small>').join('')}
            ${squad(pairs)}
          </div>
          <div class="squad classics" id="classic-list" role="group" aria-label="Klassik">${squad(classic)}</div>
          <button class="pill primary" id="pick-player"><span></span>${icon(ArrowRight,18)}</button>
        </section>
      </div>`
    document.body.append(this.panel)
    this.seek=el('demo-seek')
    this.transport=el('demo-play')
    this.angle=el('demo-angle')
    this.angle.onchange=()=>{this.stage.viewpoint(+this.angle.value);this.sync()}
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
      if(this.drag?.id===ev.pointerId)this.stage.turn(this.drag.angle+(ev.clientX-this.drag.x)*.014)
    }
    interactive.onlostpointercapture=()=>{this.drag=undefined}
    interactive.ondblclick=()=>this.zoom()
    this.panel.querySelectorAll<HTMLButtonElement>('[data-person]').forEach(item=>{
      item.onclick=()=>this.show(Number(item.dataset.person))
    })
    el('ward-back').onclick=()=>this.close()
    el('ward-prev').onclick=()=>this.show(this.chosen-1)
    el('ward-next').onclick=()=>this.show(this.chosen+1)
    el('ward-pairs').onclick=()=>this.show(this.last[0])
    el('ward-classic').onclick=()=>this.show(this.last[1])
    el('ward-zoom').onclick=()=>this.zoom()
    el('pick-player').onclick=()=>this.close(this.chosen)
    el('practice').onclick=()=>this.practice()
    el('demo-exit').onclick=()=>this.practice()
    el('demo-hit').onclick=()=>{this.stage.seek(lead);this.sync()}
    el('demo-slow').onclick=()=>{
      this.stage.slow=!this.stage.slow
      el('demo-slow').setAttribute('aria-pressed',String(this.stage.slow))
    }
    const club=el<HTMLSelectElement>('demo-club')
    club.onchange=()=>{this.stage.club=Number(club.value)}
    this.transport.onclick=()=>{this.stage.pause(clock());this.sync()}
    this.seek.oninput=()=>{this.stage.seek(this.seek.valueAsNumber);this.sync()}
    this.panel.oncancel=ev=>{ev.preventDefault();this.close()}
    this.panel.onkeydown=ev=>{
      ev.stopPropagation()
      if(ev.ctrlKey||ev.altKey||ev.metaKey)return
      if(ev.code==='Escape'&&isFull())return
      if(ev.target instanceof HTMLSelectElement||ev.target instanceof HTMLInputElement)return
      const diff=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-this.columns,ArrowDown:this.columns} as Record<string,number>)[ev.code]
      if(diff){
        ev.preventDefault()
        this.move(diff)
        if((ev.target as HTMLElement).hasAttribute('data-person')){
          this.panel.querySelector<HTMLButtonElement>('[data-person][aria-pressed=true]')?.focus()
        }
      }
      if(/^Digit[0-9]$/.test(ev.code)){
        const index=(Number(ev.code.slice(5))+9)%10
        if(this.order[index]!==undefined)this.show(this.order[index])
      }
      if(ev.code==='Enter'&&ev.target===this.panel)this.close(this.chosen)
    }
    this.resizeWatch=new ResizeObserver(()=>this.resize())
    this.resizeWatch.observe(interactive)
    window.addEventListener('resize',()=>this.resize(),{signal})
    this.resize()
  }
  private get order(){return this.chosen<firstGuest?classic:pairs}
  private get columns(){return this.chosen<firstGuest?3:5}
  private move(offset:number){
    const order=this.order
    this.show(order[(order.indexOf(this.chosen)+offset+order.length)%order.length])
  }
  private zoom(){
    if(this.stage.training){
      const next=this.stage.angle===4?0:4
      this.stage.viewpoint(next)
      this.sync()
      return
    }
    this.stage.closeUp=!this.stage.closeUp
    this.syncZoom()
  }
  private syncZoom(){
    const button=el('ward-zoom')
    const on=this.stage.closeUp
    button.innerHTML=icon(on?ZoomOut:ZoomIn)
    button.setAttribute('aria-pressed',String(on))
    button.title=on?'Ganze Figur':'Nahansicht'
    button.setAttribute('aria-label',button.title)
  }
  private practice(){
    if(this.stage.training)this.stage.stop()
    else this.stage.practice(clock())
    const on=this.stage.training
    el('angle-picker').hidden=!on
    el('ward-zoom').hidden=on
    el('turn-buttons').hidden=on
    el('swing-inspector').hidden=!on
    this.syncZoom()
    this.sync()
    this.resize()
    if(on)this.transport.focus({preventScroll:true})
    else el('practice').focus({preventScroll:true})
  }
  private sync(){
    const s=this.stage
    if(!s.training)return
    if(+this.angle.value!==s.angle)this.angle.value=String(s.angle)
    const end=s.frame>=s.duration
    const label=s.playing?'Pause':end?'Wiederholen':'Abspielen'
    if(this.transport.title!==label){
      this.transport.title=label
      this.transport.setAttribute('aria-label',label)
      this.transport.innerHTML=icon(s.playing?Pause:end?RotateCcw:Play,17)
    }
    this.seek.value=String(s.frame)
    const phase=el('demo-phase')
    if(phase.textContent!==s.phase){
      phase.textContent=s.phase
      this.seek.setAttribute('aria-valuetext',s.phase)
    }
  }
  show(id:number){
    this.chosen=id=(id+players.length)%players.length
    const p=players[id],old=id<firstGuest
    this.last[Number(old)]=id
    this.stage.pick(id,clock())
    this.panel.querySelectorAll<HTMLButtonElement>('[data-person]').forEach(item=>{
      item.setAttribute('aria-pressed',String(Number(item.dataset.person)===id))
    })
    el('pair-list').hidden=old
    el('classic-list').hidden=!old
    el('ward-classic').setAttribute('aria-pressed',String(old))
    el('ward-pairs').setAttribute('aria-pressed',String(!old))
    el('collection').textContent=collectionOf(id)
    el('person-no').textContent=old?pad(id+1)+' / 09':'Paar '+pad(Math.floor((id-firstGuest)/2)+1)+' / 05'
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
    const pad=readPad()
    if(pad){
      const values=pad.buttons.map(b=>b.pressed)
      const edge=(i:number)=>values[i]&&!this.pad[i]&&!this.blockPad
      if(edge(12))this.move(-this.columns)
      if(edge(13))this.move(this.columns)
      if(edge(14))this.move(-1)
      if(edge(15))this.move(1)
      if(edge(4)||edge(5))this.show(this.last[Number(this.chosen>=firstGuest)])
      if(edge(2))this.practice()
      if(edge(3))this.zoom()
      if(edge(1))return this.close()
      if(edge(0))return this.close(this.chosen)
      if(Math.abs(pad.axes[0])>.17)this.stage.turn(this.stage.yaw+pad.axes[0]*.05)
      this.pad=values
      this.blockPad=false
    }
    this.stage.draw(this.renderer,t)
    this.sync()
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
