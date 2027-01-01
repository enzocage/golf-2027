import type { WebGLRenderer } from 'three'
import { ArrowRight, Check, ChevronRight, CircleHelp, Leaf, Map, NotebookText, Settings2, X } from 'lucide'
import type { Engine } from '../engine'
import type { Specimen } from '../nature/models'
import { Island } from '../world/island'
import { welcome } from '../world/welcome'
import { players, selectPlayer, selectedPlayer } from '../game/players'
import { itinerary, recent, resume, routes, start, type Progress, type Route } from '../game/progress'
import { names, holes } from '../game/course'
import { preferences } from '../game/options'
import { forecast,localWeather } from '../game/weather'
import { sound } from '../game/sound'
import { Detail } from '../game/detail'
import { clock, el, icon, pad, read, save } from './elements'
import { audioControls, bindAudio, mixer, syncAudio } from './mixer'
import { PadMenu,readPad } from './gamepad'
import { fullButton } from './fullscreen'
import { VisitBrisa,locateBrisa } from './brisa'
import { Dressing,portrait } from './players'
import { instructions,settings } from './panels'
import { challenge, competition } from './duel'
import { rival, type Rules } from '../game/duel'
import { showCard } from './scores'
import './home.css'

const lengths:Route[]=['short','out','back','full','practice']
const label=(route:Route)=>route==='practice'?'Training':itinerary(route).length+' Loch'
const ornament=`<svg viewBox="0 0 124 54" class="sun-mark" aria-hidden="true">
 <g stroke="currentColor" fill="none" stroke-width="2.85" stroke-linecap="round">
 ${Array.from({length:11},(_,i)=>'<path d="M62 7V'+(i%2?13:15)+'" transform="rotate('+(i*16-80)+' 62 38)"/>').join('')}
 <path d="M42 37a20 20 0 0 1 40 0"/>
 <path d="M9 39q6-5 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0M33 48q6-5 12 0t12 0t12 0t12 0t12 0"/>
 </g></svg>`

export class Home{
  renderer:WebGLRenderer
  e:Engine
  s:Island
  panel!:HTMLDialogElement
  detail=new Detail()
  last=clock()
  born=this.last
  controller=new AbortController()
  player=selectedPlayer()
  dressing?:Dressing
  visit?:VisitBrisa
  saved?:Progress
  score?:Progress
  active=true
  private previous:boolean[]=[]
  private nav=new PadMenu()
  private blockPad=true
  private launch:(p:Progress)=>void
  route:Route='short'
  first=3
  constructor(renderer:WebGLRenderer,e:Engine,catalog:Specimen[],launch:(p:Progress)=>void){
    this.e=e
    this.renderer=renderer
    this.launch=launch
    this.saved=resume(e)
    this.score=recent(e)
    const pref=read<{route:Route,first:number}|null>('route',null)
    if(pref&&lengths.includes(pref.route)&&holes.includes(pref.first)){
      this.route=pref.route
      this.first=pref.first
    }
    e.climate(3,forecast(e.original(3),localWeather()))
    this.s=new Island(e,3,catalog,this.player)
    sound.hole(this.s.h,true,false)
    this.restoreHUD()
  }
  restoreHUD(){
    this.controller.abort()
    this.controller=new AbortController()
    const {signal}=this.controller
    const saved=this.saved
    const tag=saved?'Loch '+pad(saved.n)+' · '+(saved.duel?'gegen '+rival(saved.duel).name:names[saved.n-1]):
      label(this.route)+' · '+(this.route==='practice'?names[this.first-1]:routes[this.route])
    const ui=el('ui')
    for(const attr of ['data-shot','data-result','data-bird','data-touch','data-tap'])ui.removeAttribute(attr)
    ui.innerHTML=`
      <section id="home-screen">
        <header class="flex">
          ${audioControls()}${fullButton()}
          <button class="round" id="options" aria-label="Einstellungen" title="Einstellungen">${icon(Settings2)}</button>
        </header>
        <button id="brisa" aria-label="Brisa besuchen" aria-keyshortcuts="B"><span>Brisa besuchen</span></button>
        <div class="mast">
          <div class="brand">${ornament}<h1>Marea</h1><p>Golf im Mittelmeerlicht</p></div>
          <div class="start-actions">
            <button id="${saved?'continue':'play'}" class="pill primary embark">
              <span>${saved?'Weiterspielen':'Abschlagen'}<small>${tag}</small></span>${icon(ArrowRight,26)}
            </button>
            <button id="choose" class="pill">${icon(Map,19)}${saved?'Neue Runde':'Runde wählen'}</button>
          </div>
        </div>
        <footer>
          <button id="dress" class="pill" aria-label="Spielfigur wählen" title="Spielfigur wählen (G)"></button>
          <div class="flex">
            ${this.score?'<button class="round" id="last" aria-label="Letzte Scorekarte" title="Letzte Scorekarte">'+icon(NotebookText)+'</button>':''}
            <button class="round" id="help" aria-label="Steuerung" title="Steuerung">${icon(CircleHelp)}</button>
            <button id="studio" class="pill">${icon(Leaf,18)} Naturatelier</button>
          </div>
        </footer>
        ${mixer()}
        <div id="acoustic" class="state-tag" hidden></div>
      </section>
      <dialog id="panel"></dialog>`
    this.panel=el<HTMLDialogElement>('panel')
    this.updatePlayer()
    el(saved?'continue':'play').onclick=()=>this.go(saved??start(this.route,this.first))
    el('choose').onclick=()=>this.choose()
    el('studio').onclick=()=>{location.hash='natur'}
    el('help').onclick=()=>this.help()
    el('options').onclick=()=>this.options()
    el('brisa').onclick=()=>{
      if(this.visit)return
      this.visit=new VisitBrisa(this.renderer,this.e,()=>{
        this.visit=undefined
        this.blockPad=true
        this.resize()
      })
    }
    el('dress').onclick=()=>this.figure()
    if(this.score)el('last').onclick=()=>showCard(this.panel,this.e,this.score!,()=>this.panel.close())
    window.addEventListener('keydown',ev=>{
      if(this.panel.open||this.dressing||this.visit||ev.ctrlKey||ev.altKey||ev.metaKey||ev.repeat)return
      if(ev.code==='KeyB')el('brisa').click()
      if(ev.code==='KeyG')this.figure()
      if(ev.code==='KeyK')el('last')?.click()
      if((ev.code==='Enter'||ev.code==='Space')&&ev.target===document.body){
        ev.preventDefault()
        el(saved?'continue':'play').click()
      }
    },{signal})
    bindAudio(signal)
    this.resize()
  }
  updatePlayer(){
    el('dress').innerHTML=portrait(this.player)+'<span>'+players[this.player].name+'</span>'+icon(ChevronRight,17)
  }
  resize(){
    if(this.visit)this.visit.resize()
    else if(this.dressing)this.dressing.resize()
    else this.detail.apply(this.renderer,this.s)
  }
  options(){
    settings(this.panel,()=>this.panel.close(),key=>{
      sound.volume()
      syncAudio()
      if(key==='quality'||key==='reducedMotion')this.resize()
    })
    this.panel.showModal()
  }
  help(){
    this.panel.innerHTML='<header><h2>So spielst du</h2><button class="round" id="close" aria-label="Schließen">'+icon(X)+'</button></header>'+
      instructions()+'<footer><button class="pill primary" id="got">'+icon(Check,18)+' Verstanden</button></footer>'
    el('got').onclick=el('close').onclick=()=>this.panel.close()
    this.panel.showModal()
  }
  figure(){
    this.dressing=new Dressing(this.renderer,this.e,this.player,id=>{
      this.dressing=undefined
      this.blockPad=true
      if(id!==undefined){
        selectPlayer(id)
        this.player=id
        this.s.dress(id)
        this.updatePlayer()
      }
      this.resize()
    })
  }
  go(p:Progress){
    if(!this.active)return
    if(p!==this.saved)save('route',{route:p.route,first:p.n})
    this.launch(p)
  }
  choose(){
    let route=this.route,first=this.first
    const rules:Rules={skill:0,format:'strokes',allowance:0}
    this.panel.innerHTML=`<header><h2>Runde wählen</h2>
      <button class="round" id="close" aria-label="Schließen">${icon(X)}</button></header>
      <section class="itinerary">
        <div class="routes">${lengths.map(k=>`<button data-route="${k}"><strong>${label(k)}</strong><small>${k==='practice'?'Freie Wahl':routes[k]}</small></button>`).join('')}</div>
        <div id="route-description"></div>
        <div id="practice-menu" class="grid-holes">${holes.map(n=>`<button data-hole="${n}"><b>${pad(n)}</b>${names[n-1]}</button>`).join('')}</div>
        <div id="route-totals"></div>
      </section>
      ${challenge()}
      ${this.saved?'<small class="footnote">Mit dem ersten Schlag ersetzt du die gespeicherte Runde.</small>':''}
      <footer><button class="pill primary" id="begin" data-start-round>Abschlagen ${icon(ArrowRight)}</button></footer>`
    const setRules=competition(this.panel,rules)
    const update=()=>{
      const list=itinerary(route,first)
      setRules(list)
      const titles=list.map(n=>names[n-1])
      const info=list.map(n=>this.e.original(n))
      const distance=info.reduce((s,h)=>s+h.length,0).toLocaleString('de')
      const par=info.reduce((s,h)=>s+h.par,0)
      el('route-description').textContent=route==='practice'?'Wähle eine Bahn zum Üben.':
        route==='short'?titles.join('  ·  '):titles[0]+' bis '+titles.at(-1)
      el('practice-menu').hidden=route!=='practice'
      el('route-totals').innerHTML='<b>'+ (route==='practice'?titles[0]:routes[route])+'</b><span>Par '+par+' · '+distance+' m</span>'
      this.panel.querySelectorAll<HTMLButtonElement>('[data-route]').forEach((btn,i)=>{
        btn.setAttribute('aria-pressed',String(route===lengths[i]))
        btn.onclick=()=>{route=lengths[i];update()}
      })
      this.panel.querySelectorAll<HTMLButtonElement>('[data-hole]').forEach(btn=>{
        const n=Number(btn.dataset.hole)
        btn.setAttribute('aria-pressed',String(first===n))
        btn.onclick=()=>{first=n;update()}
      })
    }
    update()
    el('close').onclick=()=>this.panel.close()
    el('begin').onclick=()=>this.go(start(route,first,localWeather(),rules))
    this.panel.showModal()
    this.panel.scrollTop=0
  }
  private gamepad(){
    const controller=readPad()
    if(!controller){this.previous=[];this.blockPad=true;return}
    const pressed=controller.buttons.map(b=>b.pressed)
    if(!pressed.some(Boolean))this.blockPad=false
    const edge=(i:number)=>pressed[i]&&!this.previous[i]&&!this.blockPad
    if(edge(0))sound.unlock()
    if(edge(1)&&this.panel.open)this.panel.close()
    else if(edge(3)&&!this.panel.open)this.figure()
    else if(!this.blockPad){
      const primary=this.panel.open?undefined:el(this.saved?'continue':'play')
      this.nav.update(this.panel.open?this.panel:el('home-screen'),edge,pressed,clock(),primary)
    }
    this.previous=pressed
  }
  frame(now:number){
    if(this.visit){this.visit.frame(now);return}
    if(this.dressing){this.dressing.frame(now);return}
    this.gamepad()
    if(!this.active||this.dressing||this.visit)return
    this.detail.measure(this.renderer,this.s,now,now-this.last)
    this.last=now
    const t=now-this.born
    welcome(this.s,preferences.reducedMotion?0:t)
    this.s.draw(this.renderer,t)
    locateBrisa(this.s,el('brisa'))
    sound.update(this.s,8)
  }
  dispose(keepIsland=false){
    this.active=false
    this.visit?.dispose()
    this.controller.abort()
    this.panel.close()
    if(!keepIsland)this.s.dispose()
  }
}
