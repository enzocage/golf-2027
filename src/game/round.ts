import * as T from 'three'
import { selectedPlayer, selectPlayer, players } from './players'
import { Dressing } from '../ui/players'
import { House, NotebookText, UserRound, Repeat2, Hand, Focus, Bird, ChevronLeft, ChevronRight, Flag, Menu, Mouse, Navigation, Target, Wind, X, Crosshair, SlidersHorizontal, Footprints, RotateCcw, Settings2, CircleHelp, Leaf, Map, ArrowUpRight, ArrowDownRight } from 'lucide'
import { type Engine, type Swing, type Shot, PUTTER } from '../engine'
import type { Specimen } from '../nature/models'
import { Island, address } from '../world/island'
import { clamp, rad } from '../world/geometry'
import { clock, el, icon, fmt, distance, pad, save, score } from '../ui/elements'
import { clubs, lies, names, holes, total } from './course'
import { follow, approach } from './camera'
import { ShotArt } from './effects'
import { Stroke } from './stroke'
import { Gestures } from './gestures'
import { arrive, postcard } from './homecoming'
import { finishSwing, Reaction } from './reaction'
import { releaseAt, strikeDelay } from './swing-time'
import { outcome, verdict } from './moment'
import { Flightmate } from './flightmate'
import { duelResult,standing } from '../ui/duel'
import { Replay } from './replay'
import type { ReplayData } from './director'
import { Controller } from './pad'
import { Detail } from './detail'
import { Survey, planToward } from './vista'
import { preferences } from './options'
import { sound } from './sound'
import { forecast, type Weather } from './weather'
import { advance, commit, course, finished, recover, start, type Progress } from './progress'
import { scorecard, showCard, summary } from '../ui/scores'
import { weatherPanel,bindWeather } from '../ui/weather'
import { audioControls, bindAudio, mixer, syncAudio } from '../ui/mixer'
import { fullButton, isFull } from '../ui/fullscreen'
import { settings, instructions } from '../ui/panels'
import '../ui/play.css'

type Phase='ready'|'power'|'tempo'|'flight'|'result'

function hud() {
  return `<section class="hud">
    <div class="corner left"><div>
      <button id="hole" class="paper hole-card" title="Scorekarte (K)">
        <b id="num" class="disc"></b>
        <div><h2 id="name"></h2><small id="facts"></small></div>
      </button>
      <div><span class="state-tag" id="state"></span></div>
      <div class="reel-buttons"><button id="rival" class="paper" title="Schläge ansehen (T)" hidden></button>
        <button id="replay" class="pill" hidden title="Letzten Schlag ansehen (P)">${icon(Repeat2,16)} Replay</button>
      </div>
    </div></div>
    <div class="corner right">
      <button class="paper wind" id="wind" title="Sonnenwetter einstellen" aria-label="Wind einstellen"></button>
      ${audioControls()}
      <button id="bird" class="round" title="Möwenblick (V)" aria-label="Möwenblick">${icon(Bird,23)}</button>
      ${fullButton()}
      <button id="menu" class="round" aria-label="Menü und Hilfe">${icon(Menu,22)}</button>
    </div>
    <div id="pin"></div>
    <div class="touch-info">
      <button class="pill" id="touch-club" aria-label="Schläger und Flugkurve"></button>
    </div>
    <div id="touch-tools" class="paper" hidden></div>
    <button id="swipe-note" class="pill" hidden>${icon(Hand,16)}Seitlich zielen · Zurück & vor</button>
    <button id="view-reset" class="pill" hidden>${icon(Focus,16)}Kamera zurück</button>
    <div id="gesture" class="state-tag" hidden></div>
    ${mixer()}
    <div id="acoustic" class="state-tag" hidden></div>
    <div id="forecast" class="state-tag" hidden></div>
    <div id="lift" class="paper" hidden></div>
    <button id="shape" class="paper" title="Flugkurve wählen (Q)"></button>
    <div class="paper" id="spin" hidden></div>
    <div class="toolbar">
      <div class="club-set paper">
        <button id="longer" aria-label="Längerer Schläger">${icon(ChevronLeft)}</button>
        <div class="club-name" id="club"></div>
        <button id="shorter" aria-label="Kürzerer Schläger">${icon(ChevronRight)}</button>
      </div>
      <div class="controls">
        <div class="paper steer">
          <button id="left" aria-label="Links zielen">${icon(ChevronLeft)}</button>
          <button id="recenter" title="Empfehlung" aria-label="Empfehlung">${icon(Crosshair,21)}</button>
          <button id="right" aria-label="Rechts zielen">${icon(ChevronRight)}</button>
        </div>
        <button class="pill primary swing" id="swing"></button>
      </div>
    </div>
    <div id="hint">${icon(Mouse,17)} Ziehen & vorstoßen <span>·</span> oder 3× Leertaste</div>
    <div id="meter" class="paper" hidden>
      <div><span id="label"></span><span id="value"></span></div>
      <div id="track"><i id="zone"></i><b id="mark"></b></div>
    </div>
    <button id="notice" class="paper" title="Weiter" aria-live="polite" hidden></button>
  </section>
  <dialog id="panel"></dialog>`
}

export class Round {
  renderer:T.WebGLRenderer
  e:Engine
  catalog:Specimen[]
  s:Island
  phase:Phase='ready'
  swing:Swing
  weather:Weather
  home:()=>void
  stored=true
  record:Progress
  player=selectedPlayer()
  dressing?:Dressing
  lastShot?:ReplayData
  replay?:Replay
  reaction?:Reaction
  shot?:Shot
  preview?:Shot
  survey=new Survey()
  art:ShotArt
  pad=new Controller()
  rival=new Flightmate(this)
  gestures=new Gestures(this)
  stickPower=-1
  private stageStart=0
  private attention=0
  detail=new Detail()
  struck=false
  last=clock()
  power=0
  startTime=0
  drag?:Stroke
  private marker?:Animation
  private hiddenAt?:number
  private width=innerWidth
  private height=innerHeight
  aimHold=0
  keyStart=0
  panel!:HTMLDialogElement
  pausedAt=0
  private portAt?:number
  alive=true
  controller=new AbortController()
  constructor(renderer:T.WebGLRenderer,e:Engine,catalog:Specimen[],progress:Progress,home:()=>void,existing?:Island){
    this.home=home
    this.weather=progress.weather
    this.e=e
    this.renderer=renderer
    this.catalog=catalog
    this.record=progress
    e.climate(progress.n,forecast(e.original(progress.n),this.weather))
    if(progress.last)this.lastShot=recover(e,progress.last)
    this.s=existing??new Island(e,progress.n,catalog,this.player)
    if(existing){
      existing.dress(this.player)
      existing.setWind(e.hole(progress.n))
      existing.sun.key.shadow.needsUpdate=true
    }
    sound.hole(this.s.h)
    this.art=new ShotArt(this.s)
    this.swing=e.suggest(progress.n,progress.point)

    this.restoreHUD()
  }
  restoreHUD(){
    this.controller.abort()
    this.controller=new AbortController()
    el('ui').innerHTML=hud()
    this.panel=el<HTMLDialogElement>('panel')
    this.bind()
    this.setup()
    this.rival.setup()
    this.resize()
    if(this.record.done){
      this.s.draw(this.renderer,clock())
      this.shot=this.lastShot?.shot
      this.phase='result'
      this.advance()
    }
  }
  get h(){return this.s.h}
  get point(){return this.record.point}
  get putt(){return this.swing.club===PUTTER}
  get remaining(){return Math.hypot(this.point.x,this.point.z-this.h.length)}

  setup() {
    this.endMeter()
    this.pad.reset()
    this.gestures.reset()
    this.s.weatherAt(0)
    sound.aim()
    syncAudio()
    this.stickPower=-1
    this.survey.reset()
    this.art.clear()
    this.stageStart=clock()
    this.attention=0
    this.s.seaBird.visible=false
    el('bird').setAttribute('aria-pressed','false')
    el('spin').hidden=true
    el('lift').hidden=el('forecast').hidden=true
    el('ui').removeAttribute('data-bird')
    this.phase='ready'
    el('replay').hidden=!this.lastShot
    this.drag=undefined
    this.shot=undefined
    this.reaction=undefined
    this.s.golf.core.visible=true
    el('ui').removeAttribute('data-shot')
    el('ui').removeAttribute('data-result')
    el('notice').hidden=el('meter').hidden=true
    this.swing=this.e.suggest(this.h.n,this.point)
    this.s.address(this.point,this.swing.aim,clock(),{...address,putt:this.putt,club:this.swing.club})
    const {n,par,length}=this.h
    el('name').textContent=names[n-1]
    el('num').textContent=pad(n)
    el('facts').textContent='Par '+par+'    ·    '+length+' m'
    const g=this.e.land(n,this.point.x,this.point.z)
    const dy=this.h.pin-g.y
    el('pin').innerHTML='<span>'+icon(Flag,15)+distance(this.remaining)+(Math.abs(dy)>.6?'<small>'+icon(dy>0?ArrowUpRight:ArrowDownRight,15)+distance(Math.abs(dy))+'</small>':'')+'</span>'
    el('state').textContent=(this.record.hits+1)+'. Schlag   ·   '+lies[g.lie]+(this.record.scores.length?'   ·   '+score(this.record.scores.reduce((a,b)=>a+b,0)):'')
    this.redraw()
  }
  redraw(){
    const s=this.swing
    this.windBadge()
    this.preview=this.e.shoot(this.h.n,this.point,s)
    if(this.putt&&!this.art.flow.length)this.art.contour(this.point)
    const advice=preferences.recommendation?' · '+fmt(s.power*100)+' %':''
    el('club').innerHTML='<strong>'+clubs[s.club]+'</strong><span>'+(this.putt?s.range:this.e.carries[s.club])+' m'+advice+'</span>'
    el('touch-club').textContent=clubs[s.club]+' · '+(this.putt?s.range:this.e.carries[s.club])+' m'+advice
    const form=s.curve<0?'Draw':s.curve>0?'Fade':'Gerade'
    el('shape').hidden=this.putt
    el('shape').innerHTML=icon(SlidersHorizontal,16)+form+(s.loft===0?'':s.loft>0?' · Hoch':' · Flach')
    el('swing').innerHTML=this.survey.wanted?icon(Footprints)+'Zum Ball':preferences.turn==='drag'?icon(CircleHelp)+'Geste':icon(Target)+'Schwung'
    el('hint').hidden=!preferences.tutorials
    el('hint').innerHTML=this.survey.wanted?'Tippen zum Zielen · Mausrad zum Zoomen':this.putt?'Lichtpunkte fließen bergab':preferences.turn==='tap'?'3× Leertaste · Start, Kraft, Treffer':icon(Mouse,17)+'Ziehen & vorstoßen'+(preferences.turn==='drag'?'':' · oder 3× Leertaste')
    if(!el('spin').hidden)this.shapePanel()
  }
  windBadge(){
    const {x,z}=this.s.e.air(this.h,this.s.weatherTime)
    const wind=Math.hypot(x,z)
    const node=el('wind')
    const label=wind<.05?'Windstill':fmt(wind,1)+' m/s'
    node.setAttribute('aria-label','Wind einstellen · '+label)
    node.innerHTML=(wind<.05?icon(Wind):'<span style="transform:rotate('+(Math.atan2(x,z)/rad-45-this.swing.aim)+'deg)">'+icon(Navigation,18)+'</span>')+label
  }
  conditions(){
    if(this.phase!=='ready'||this.drag)return
    if(this.record.duel&&this.record.hits){this.rival.conditions();return}
    const h=this.h
    const suggestion=this.e.suggest(h.n,this.point)
    const edited=this.swing.aim!==suggestion.aim||this.swing.club!==suggestion.club||this.swing.loft||this.swing.curve
    this.open('Wetter',weatherPanel())
    bindWeather(this.e.original(h.n),this.weather,value=>{
      const w=forecast(this.e.original(h.n),value)
      this.record.weather=this.weather=value
      save('weather',value)
      this.e.climate(h.n,w)
      this.s.setWind(w)
      if(this.record.duel){
        this.record.duel.live=undefined
        this.rival.dispose()
        this.rival.setup(190)
      }
      if(this.record.hits||this.record.scores.length)this.stored=commit(this.record)
      const plan=this.e.suggest(h.n,this.point,edited?this.swing.club:-1)
      if(!edited)this.swing=plan
      else this.swing.power=plan.power
      this.redraw()
    },()=>this.close())
  }
  scan(){
    if(this.phase!=='ready'||this.drag)return
    el('spin').hidden=true
    this.gestures.resetView()
    this.survey.toggle(clock())
    sound.survey()
    el('ui').toggleAttribute('data-bird',this.survey.wanted)
    el('bird').setAttribute('aria-pressed',String(this.survey.wanted))
    this.redraw()
  }
  shapePanel(){
    const panel=el('spin')
    panel.innerHTML=['curve','loft'].map((name,i)=>{
      const key=name as 'curve'|'loft'
      const choices=i?['Flach','Normal','Hoch']:['Draw','Gerade','Fade']
      return '<div class="tabs">'+choices.map((label,j)=>'<button data-axis="'+key+'" data-level="'+(j-1)+'" aria-pressed="'+(this.swing[key]===j-1)+'">'+label+'</button>').join('')+'</div>'
    }).join('')
    panel.querySelectorAll<HTMLButtonElement>('button').forEach(button=>button.onclick=()=>{
      const axis=button.dataset.axis as 'curve'|'loft'
      this.swing[axis]=Number(button.dataset.level)
      this.redraw()
    })
  }
  spin(){
    if(this.phase!=='ready'||this.putt)return
    const panel=el('spin')
    panel.hidden=!panel.hidden
    if(!panel.hidden)this.shapePanel()
  }
  resize(){
    if(this.dressing)return this.dressing.resize()
    if(this.width!==innerWidth||this.height!==innerHeight){
      this.width=innerWidth
      this.height=innerHeight
      this.gestures.cancel()
      if(this.drag)this.cancelSwing()
    }
    this.detail.apply(this.renderer,this.replay?.s??this.s)
    this.gestures.layout()
    if(this.panel.open)this.s.draw(this.renderer,clock())
  }
  change(progress:Progress,newGame=false){
    this.panel.close()
    this.portAt=undefined
    this.aimHold=0
    const n=progress.n
    this.e.climate(n,forecast(this.e.original(n),this.weather))
    if(this.h.n!==n) {
      this.s.dispose()
      this.s=new Island(this.e,n,this.catalog,this.player)
      this.art=new ShotArt(this.s)
      this.resize()
    }
    if(!progress.last)this.lastShot=undefined
    this.record=progress
    this.rival.dispose()
    this.rival.setup()
    sound.hole(this.h,false,newGame)
    this.setup()
    if(!newGame||progress.scores.length||progress.hits)this.stored=commit(this.record)
  }
  retry(){
    const clear={...this.record,roughRun:0,point:{x:0,z:0},hits:0,last:undefined,done:false,pickedUp:false}
    this.change(clear,true)
  }
  aim(by:number) {
    if(this.phase!=='ready')return
    this.swing.aim+=by
    this.redraw()
  }
  club(by:number) {
    if(this.phase!=='ready')return
    const old=this.swing
    this.swing=this.e.suggest(this.h.n,this.point,clamp(old.club+by,0,10))
    this.swing.aim=old.aim
    this.swing.curve=old.curve
    this.swing.loft=old.loft
    el('spin').hidden=true
    this.redraw()
  }
  bind(){
    const on=(id:string,f:()=>void)=>{el(id).onclick=f}
    const options={signal:this.controller.signal}
    const canvas=this.renderer.domElement
    el('swing').onclick=ev=>this.press(ev)
    on('notice',()=>this.skip())
    canvas.addEventListener('pointerdown',ev=>{
      if(this.panel.open||this.replay||this.phase!=='result'||ev.button!==0||!ev.isPrimary)return
      ev.stopImmediatePropagation()
      this.skip()
    },{...options,capture:true})
    on('replay',()=>this.watch())
    on('wind',()=>this.conditions())
    bindAudio(this.controller.signal)
    this.gestures.bind(this.controller.signal)
    on('bird',()=>this.scan())
    on('shape',()=>this.spin())
    on('longer',()=>this.club(-1))
    on('shorter',()=>this.club(1))
    on('recenter',()=>{if(this.phase==='ready')this.setup()})
    on('menu',()=>this.menu())
    on('hole',()=>this.card())
    for(const dir of [-1,1]){
      const button=el(dir<0?'left':'right')
      button.onpointerdown=(ev)=>{
        button.setPointerCapture(ev.pointerId)
        this.aim(dir*.46)
        this.keyStart=clock()
        this.aimHold=dir
      }
      button.onlostpointercapture=()=>{this.aimHold=0}
      button.onclick=ev=>{if(ev.detail===0)this.aim(dir*.46)}
    }
    window.addEventListener('keydown',ev=>{
      if(this.panel.open||this.replay||this.dressing)return
      if(ev.ctrlKey||ev.altKey||ev.metaKey)return
      if(ev.target instanceof HTMLInputElement)return
      if(ev.code==='Space'){ev.preventDefault();if(!ev.repeat)this.press(ev)}
      if(ev.code==='Escape'&&!isFull()){
        if(!el('spin').hidden)el('spin').hidden=true
        else if(this.survey.wanted)this.scan()
        else if(this.phase==='power'||this.phase==='tempo')this.cancelSwing()
        else this.menu()
      }
      if(ev.repeat)return
      if(ev.code==='ArrowLeft'||ev.code==='KeyA')this.aimHold=-1
      if(ev.code==='ArrowRight'||ev.code==='KeyD')this.aimHold=1
      if(this.aimHold){
        this.aim(this.aimHold*.36)
        this.keyStart=clock()
      }
      if(ev.code==='ArrowUp'||ev.code==='KeyW')this.club(-1)
      if(ev.code==='ArrowDown'||ev.code==='KeyS')this.club(1)
      if(ev.code==='KeyR'&&this.phase==='ready')this.setup()
      if(ev.code==='KeyV'||ev.code==='KeyM')this.scan()
      if(ev.code==='KeyQ')this.spin()
      if(ev.code==='KeyP')this.watch()
      if(ev.code==='KeyG')this.figure()
      if(ev.code==='KeyK')this.card()
      if(ev.code==='KeyT')this.rival.clips()
    },options)
    window.addEventListener('keyup',ev=>{if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(ev.code))this.aimHold=0},options)
    window.addEventListener('blur',()=>this.cancelSwing(),options)
    document.addEventListener('visibilitychange',()=>{
      const now=clock()
      if(document.hidden){
        this.cancelSwing()
        this.hiddenAt??=now
      }else if(this.hiddenAt!==undefined){
        const away=now-this.hiddenAt
        // The pause menu and replay already own their respective clocks.
        if(!this.panel.open&&!this.replay)this.startTime+=away
        if(this.portAt!==undefined)this.portAt+=away
        this.stageStart+=away
        this.last=now
        this.hiddenAt=undefined
      }
    },options)
    canvas.addEventListener('wheel',ev=>{
      if(this.survey.wanted)this.survey.zoom=clamp(this.survey.zoom*Math.exp(-ev.deltaY*.0012),.73,2.4)
      else this.club(Math.sign(ev.deltaY))
    },options)
    canvas.addEventListener('pointerdown',ev=>{
      if(ev.pointerType==='touch'||preferences.touch==='gestures'||ev.button!==0||this.drag||this.panel.open)return
      if(this.phase!=='ready'){if(preferences.turn==='tap')this.press(ev);return}
      if(!el('spin').hidden){el('spin').hidden=true;return}
      if(this.survey.wanted){
        const p=this.survey.locate(this.s,ev.clientX,ev.clientY)
        if(p){this.swing=planToward(this.s,this.point,p,this.swing);this.redraw()}
        return
      }
      if(preferences.turn==='tap'){this.press(ev);return}
      canvas.setPointerCapture(ev.pointerId)
      const length=clamp(Math.min(innerHeight*.235,(innerHeight-ev.clientY-7)/1.08),50,182)
      this.drag=new Stroke(ev.clientX,ev.clientY,ev.timeStamp*.001,ev.pointerId,length,'mouse')
    },options)
    const move=(ev:PointerEvent)=>{
      const d=this.drag
      if(!d||d.id!==ev.pointerId||this.panel.open)return
      const contact=d.sample(ev.clientX,ev.clientY,ev.timeStamp*.001)
      if(contact){
        const hit=this.e.input(contact.length,contact.side,contact.seconds,this.putt)
        this.fire({...this.swing,...hit})
      }else if(d.active){
        if(this.phase==='ready')sound.swing()
        this.phase='power'
        this.power=Math.min(1.08,d.peak)
        const meter=el('lift')
        meter.hidden=false
        const scale=Math.min(d.len*1.08,innerHeight-d.y-6)
        meter.style.cssText='left:'+clamp(d.x,25,innerWidth-30)+'px;top:'+d.y+'px;height:'+scale+'px;--pull:'+this.power/1.08*100+'%;--rec:'+this.swing.power/1.08*100+'%'
      }
    }
    canvas.addEventListener('pointermove',ev=>{
      if(!this.drag||ev.pointerType==='touch'||preferences.touch==='gestures')return
      const samples=ev.getCoalescedEvents?.()
      if(samples?.length)for(const sample of samples)move(sample)
      else move(ev)
    },options)
    for(const name of ['pointerup','pointercancel','lostpointercapture'] as const){
      canvas.addEventListener(name,ev=>{
        if(ev.pointerType==='touch'||preferences.touch==='gestures'||ev.pointerId!==this.drag?.id)return
        if(name==='pointerup')move(ev)
        if(this.drag)this.cancelSwing()
      },options)
    }
    this.panel.addEventListener('keydown',ev=>{
      if(this.portAt!==undefined&&ev.code==='KeyK')el('quay-next').click()
    })
    this.panel.addEventListener('cancel',ev=>{
      ev.preventDefault()
      if(this.portAt!==undefined){el('quay-next').click();return}
      if(this.phase!=='result'||!this.record.done)this.close()
      else this.advance()
    })
  }
  private skip(){
    if(!this.panel.open&&!this.replay&&this.phase==='result')this.advance()
  }
  cancelSwing(){
    this.aimHold=0
    this.gestures.cancel()
    this.pad.reset()
    this.drag=undefined
    this.stickPower=-1
    if(this.phase!=='power'&&this.phase!=='tempo')return
    this.endMeter()
    this.phase='ready'
    this.stageStart=clock()
    this.power=0
    el('lift').hidden=el('meter').hidden=el('gesture').hidden=true
    sound.aim()
    this.redraw()
  }
  private endMeter(){
    this.marker?.cancel()
    this.marker=undefined
  }
  private startMeter(now:number){
    this.endMeter()
    const tempo=this.phase==='tempo'
    this.meter(tempo?this.power:0,0)
    const mark=el('mark')
    if(!mark.animate)return
    // A transform in track-relative units can keep moving on the compositor
    // while WebGL is busy. Its duration comes from the same Blood function
    // as the swing, including the selected accessibility speed.
    this.marker=mark.animate([{transform:'translateX(0%)'},{transform:'translateX(100%)'}],{
      duration:1000*(tempo?2*this.e.contact(this.power):this.e.rise())/preferences.pace,
      direction:'alternate',iterations:tempo?1:Infinity,fill:'both',easing:'linear'
    })
    if(document.timeline.currentTime!==null)this.marker.startTime=this.startTime*1000
    else this.marker.currentTime=Math.max(0,now-this.startTime)*1000
  }
  press(event?:Event) {
    if(this.phase==='result'){this.skip();return}
    this.gestures.resetView()
    if(this.drag||this.panel.open||this.phase==='flight')return
    if(this.survey.wanted){this.scan();return}
    if(this.stickPower>=0)return
    if(preferences.turn==='drag'){this.help();return}
    el('spin').hidden=true
    const now=clock()
    // Input timestamps reflect contact even when a frame is still rendering.
    const stamp=event?.isTrusted?event.timeStamp/1000:now
    const t=stamp>0&&stamp<=now+.002&&now-stamp<5?stamp:now
    if(this.phase==='ready'){
      sound.swing()
      this.phase='power'
      this.startTime=t
      this.startMeter(now)
      el('swing').textContent='Kraft'
    }else if(this.phase==='power'){
      this.power=clamp(this.e.backswing((t-this.startTime)*preferences.pace),.01,1.08)
      this.startTime=t
      this.phase='tempo'
      this.startMeter(now)
      el('swing').textContent='Treffen'
    }else if(this.phase==='tempo'){
      const miss=(t-this.startTime)*preferences.pace-this.e.contact(this.power)
      this.fire({...this.swing,power:this.power,timing:clamp(miss,-.5,.5)})
    }
  }
  meter(k:number,t:number){
    const tempo=this.phase==='tempo'
    const target=tempo?.5:this.swing.power/1.08
    const zone=tempo?(this.power>1?.03:.06)/(2*this.e.contact(this.power)):preferences.recommendation?.026:0
    el('meter').hidden=false
    el('label').textContent=tempo?'Mittig treffen':this.drag?'Zurück und vor':'Kraft wählen'
    el('value').textContent=tempo?fmt(this.power*100)+' %':fmt(k*100)+' %'
    el('zone').style.left=(Math.max(0,target-zone)*100)+'%'
    el('zone').style.width=(Math.min(1,target+zone)-Math.max(0,target-zone))*100+'%'
    const x=tempo?clamp(.5*t/this.e.contact(this.power),0,1):k/1.08
    if(!this.marker)el('mark').style.transform='translateX('+100*x+'%)'
  }
  fire(swing:Swing){
    this.endMeter()
    this.drag=undefined
    this.aimHold=0
    this.phase='flight'
    this.gestures.resetView(true)
    this.struck=false
    el('replay').hidden=true
    sound.downswing(swing,strikeDelay(swing))
    this.swing=swing
    this.startTime=clock()
    const r=this.shot=this.e.shoot(this.h.n,this.point,swing)
    this.lastShot={player:this.player,shot:r,swing:{...swing},n:this.h.n,number:this.record.hits+1,
      wind:{...this.h},at:this.startTime+strikeDelay(swing)}
    this.stickPower=-1
    this.survey.reset()
    this.s.seaBird.visible=false
    this.art.tee(r,this.putt)
    el('lift').hidden=el('spin').hidden=el('forecast').hidden=true
    el('ui').dataset.shot='true'
    el('meter').hidden=true
    this.record.hits=this.e.strokes(this.h.n,this.record.hits,r.water)
    const result=outcome(this.h,r,swing,this.record.hits,this.record.roughRun??0)
    this.record.roughRun=result.run
    this.reaction=new Reaction(this.s,r,result.mood,this.record.hits)
    const p=r.relief?r.drop:r.end
    const {n,number,at,wind}=this.lastShot
    this.record.last={n,number,at,wind,player:this.player,point:{...this.point},swing:{...swing}}
    this.record.done=r.holed||this.record.hits>=this.h.par+6
    this.record.pickedUp=this.record.done&&!r.holed
    this.stored=commit({...this.record,point:{x:p.x,z:p.z}})
  }
  result(){
    const r=this.shot!
    const h=this.h,s=this.swing
    const done=r.holed||this.record.hits>=h.par+6
    sound.landed(done)
    el('notice').hidden=false
    el('pin').hidden=true
    el('ui').dataset.result=this.reaction?.mood??'watch'
    el('notice').innerHTML='<strong>'+(done?(r.holed?total(this.record.hits,h.par):'Aufgenommen'):r.water?'Wasser · +1 Strafschlag':r.relief?'Hafen · Freier Drop':lies[r.lie]+' · '+distance(Math.hypot(r.end.x,r.end.z-h.length))+' zum Loch')+'</strong>'+verdict(h,r,s)
    const p=r.relief?r.drop:r.end
    this.record.point={x:p.x,z:p.z}
    el('replay').hidden=false
    this.phase='result'
    this.startTime=clock()
    this.reaction?.frame(this.s,this.art,r,this.swing,0,this.startTime)
  }
  advance(){
    const p=this.record
    if(!p.done){this.panel.close();this.setup();return}
    if(p.duel&&!p.duel.live){this.rival.pending();return}
    const {hits,n}=p
    const end=finished(p)
    const next=course(p)[p.scores.length+1]
    this.open(p.pickedUp?'Schlaglimit':total(hits,this.h.par),
      `<p>Loch ${pad(n)} · ${names[n-1]} · ${hits} ${hits===1?'Schlag':'Schläge'}</p>
       ${summary(this.e,p)}
       ${p.duel?duelResult(this.e,p):''}
       <footer>
         ${p.route==='practice'||p.route==='open'?'<button class="pill" id="again">Erneut</button>':''}
         ${this.lastShot?'<button class="pill" id="score-film">'+icon(Repeat2,17)+' Replay</button>':''}
         ${!end?'<button class="pill" id="scores">'+icon(NotebookText,17)+' Karte</button>':''}
         <button class="pill primary" id="next">${n===18?'Zum Hafen':end?'Ergebnis':'Weiter · '+names[next-1]}</button>
       </footer>`,false)
    if(el('score-film'))el('score-film').onclick=()=>this.watch()
    if(el('opponent-shot'))el('opponent-shot').onclick=()=>this.rival.clips()
    if(el('scores'))el('scores').onclick=()=>this.card()
    const proceed=()=>end?this.finish():this.change(advance(this.e,p))
    el('next').onclick=()=>{
      if(n!==18){proceed();return}
      this.portAt=clock()
      this.art.clear()
      this.panel.innerHTML=postcard(this.e,p,next)
      el('quay-next').onclick=()=>{this.portAt=undefined;proceed()}
      el('quay-next').focus({preventScroll:true})
      sound.move('rig',.64,.85,-.37)
      arrive(this.s,0)
      this.s.draw(this.renderer,this.portAt)
    }
    if(el('again'))el('again').onclick=()=>this.retry()
    el('next').focus()
  }
  finish(){
    const p=this.record
    this.open(p.duel?standing(this.e,p).title:p.route==='practice'?'Training beendet':'Runde beendet',
      scorecard(this.e,p)+`<footer>
        <button class="pill" id="again">${icon(RotateCcw,17)} Noch einmal</button>
        <button class="pill primary" id="home">${icon(House,18)} Startseite</button></footer>`,false)
    el('home').onclick=()=>this.home()
    el('again').onclick=()=>this.change(start(p.route,p.first,this.weather,p.duel),true)
    this.panel.scrollTop=0
  }
  card(){
    if(!this.panel.open)this.open('Scorekarte','')
    showCard(this.panel,this.e,this.record,()=>this.phase==='result'?this.advance():this.close())
  }

  watch(film=this.lastShot){
    if(!film||this.replay||this.drag||(this.phase!=='ready'&&this.phase!=='result'))return
    const saved={...this.h}
    const wasOpen=this.panel.open
    if(wasOpen)this.panel.close()
    this.aimHold=0
    this.pad.reset()
    el('music-box').hidden=true
    syncAudio()
    const island=film.n===this.h.n?this.s:new Island(this.e,film.n,this.catalog,film.player??this.player)
    island.dress(film.player??this.player)
    const art=island===this.s?this.art:new ShotArt(island)
    const at=clock()
    this.gestures.cancel()
    this.replay=new Replay(island,art,film,this.renderer.domElement,()=>{
      this.replay=undefined
      this.pad.reset()
      if(island!==this.s)island.dispose()
      this.s.dress(this.player)
      this.s.setWind(saved)
      this.s.golf.core.visible=true
      this.startTime+=clock()-at
      this.last=clock()
      this.resize()
      if(this.phase==='result'&&this.shot&&this.lastShot){
        const own=this.lastShot
        this.s.address({x:own.shot.frames[0],z:own.shot.frames[2]},own.swing.aim,own.at+own.shot.time,
          {club:own.swing.club,look:1,back:0,through:1,putt:own.swing.club===PUTTER})
        follow(this.s,own.shot,own.swing,own.shot.time,preferences.reducedMotion)
        this.s.draw(this.renderer,own.at+own.shot.time)
      }else{
        this.s.address(this.point,this.swing.aim,clock(),{...address,putt:this.putt,club:this.swing.club})
        this.redraw()
        if(wasOpen)this.s.draw(this.renderer,clock())
      }
      if(wasOpen){
        this.panel.showModal()
        el('next')?.focus()
      }
    })
    this.resize()
  }
  open(title:string,html:string,closable=true){
    if(!this.panel.open)this.pausedAt=clock()
    this.cancelSwing()
    this.panel.innerHTML='<header><h2>'+title+'</h2>'+(closable?'<button class="round" id="close" aria-label="Schließen">'+icon(X)+'</button>':'')+'</header>'+html
    if(closable)el('close').onclick=()=>this.close()
    this.panel.showModal()
  }
  close(){
    this.startTime+=clock()-this.pausedAt
    this.panel.close()
  }
  choose(){
    this.open('Bahn wählen','<div class="grid-holes">'+holes.map(n=>`<button data-hole="${n}" class="${this.h.n===n?'current':''}"><b>${pad(n)}</b>${names[n-1]}</button>`).join('')+'</div><footer>Die gewählte Bahn beginnt eine neue Runde.</footer>')
    this.panel.querySelectorAll<HTMLButtonElement>('[data-hole]').forEach(btn=>{
      btn.onclick=()=>this.change(start('open',Number(btn.dataset.hole),this.weather),true)
    })
  }
  figure(){
    if(this.dressing||this.replay||this.phase!=='ready'||this.drag)return
    if(!this.panel.open)this.open('Spielfigur','')
    this.panel.close()
    this.dressing=new Dressing(this.renderer,this.e,this.player,id=>{
      this.dressing=undefined
      this.pad.reset()
      if(id!==undefined){
        selectPlayer(id)
        this.player=id
        this.s.dress(id)
      }
      this.resize()
      this.close()
      this.redraw()
    })
  }
  menu(){
    this.cancelSwing()
    if(this.phase==='result'&&this.record.done){this.advance();return}
    this.open('Kleine Pause',`<div class="choices">
      ${this.phase==='ready'?'<button id="climate">'+icon(Wind)+' Wetter</button>':''}
      ${fullButton('menu-screen',true)}
      ${this.phase==='ready'?'<button id="dress">'+icon(UserRound)+' Spielfigur · '+players[this.player].name+'</button>':''}
      <button id="options">${icon(Settings2)} Einstellungen</button>
      <button id="help">${icon(CircleHelp)} Steuerung</button>
      <button id="scores">${icon(NotebookText)} Scorekarte</button>
      ${this.record.duel?'':'<button id="select">'+icon(Map)+' Bahn wählen</button><button id="retry">'+icon(RotateCcw)+' Neu abschlagen</button>'}
      ${this.phase==='ready'?'<button id="studio">'+icon(Leaf)+' Naturatelier</button>':''}
      </div><footer><button class="pill" id="leave-round">${icon(House,18)} Startseite</button><button class="pill primary" id="resume">Weiterspielen</button></footer>
      ${!this.stored?'<p class="footnote">Der Spielstand bleibt nur bis zum Schließen dieses Fensters erhalten.</p>':''} `)
    el('options').onclick=()=>settings(this.panel,()=>this.menu(),key=>{
      sound.volume()
      syncAudio()
      if(this.phase==='ready')this.redraw()
      if(key==='quality'||key==='reducedMotion'||key==='turn'||key==='touch'||key==='tutorials')this.resize()
    })
    if(el('dress'))el('dress').onclick=()=>this.figure()
    if(el('climate'))el('climate').onclick=()=>this.conditions()
    el('help').onclick=()=>this.help()
    if(el('retry'))el('retry').onclick=()=>this.retry()
    el('scores').onclick=()=>this.card()
    el('leave-round').onclick=()=>this.home()
    if(el('studio'))el('studio').onclick=()=>{
      this.close()
      location.hash='natur'
    }
    if(el('select'))el('select').onclick=()=>this.choose()
    el('resume').onclick=()=>this.close()
  }
  help(){
    this.open('So spielst du',instructions()+'<footer><button class="pill primary" id="got">Verstanden</button></footer>')
    el('got').onclick=()=>this.close()
  }
  frame(now:number){
    if(document.hidden)return
    if(this.dressing){this.dressing.frame(now);return}
    const dt=clamp(now-this.last,0,.1)
    if(!this.replay&&!this.panel.open&&this.phase==='ready')this.detail.measure(this.renderer,this.s,now,now-this.last)
    this.last=now
    this.pad.update(this,now,dt)
    if(!this.alive||this.dressing)return
    if(this.replay){
      this.replay.frame(this.renderer,now)
      const scene=this.replay.s
      sound.update(scene)
      return
    }
    if(this.portAt!==undefined){
      arrive(this.s,now-this.portAt)
      this.s.draw(this.renderer,now)
      return
    }
    if(!this.panel.open && this.phase==='flight'){
      this.s.weatherAt(clamp(now-this.startTime-strikeDelay(this.swing),0,this.shot!.time))
      if(this.h.gust)this.windBadge()
    }
    sound.update(this.s)
    if(this.panel.open){
      if(el('weather'))this.s.draw(this.renderer,now)
      return
    }
    if(this.aimHold && now-this.keyStart>.17)this.aim(dt*this.aimHold*(now-this.keyStart<.76?8:34))
    const elapsed=Math.max(0,now-this.startTime)
    const s=this.s
    if(this.phase==='flight'){
      const shot=this.shot!
      const time=elapsed-strikeDelay(this.swing)
      const {back}=releaseAt(this.swing,time)
      finishSwing(s,this.point,shot,this.swing,now,time,back)
      if(time>=0){
        if(!this.struck){
          this.struck=true
          sound.strike(this.swing,this.e.land(this.h.n,this.point.x,this.point.z).lie)
        }
        const ball=follow(s,shot,this.swing,time,preferences.reducedMotion)
        this.gestures.animate(now,dt)
        sound.flightFrame(shot,time,this.putt)
        this.art.flight(shot,time,this.swing,(kind,lie,speed)=>sound.event(kind,lie,speed))
        this.pin(Math.hypot(ball.x,ball.z-this.h.length))
        el('state').textContent=distance(Math.hypot(ball.x-this.point.x,ball.z-this.point.z))+'   ·   '+fmt(this.swing.power*100)+' %'
      }else{
        approach(s,this.point,this.swing.aim,this.putt,back)
        s.golf.core.scale.y*=time<-.009?1:.94
      }
      if(time>=shot.time+.39)this.result()
    }else if(this.phase==='result'){
      if(elapsed>1.5)this.advance()
      else {
        this.art.update(this.shot!.time+.39+elapsed)
        this.reaction?.frame(s,this.art,this.shot!,this.swing,elapsed,now)
        s.draw(this.renderer,now)
      }
      return
    }else{
      let back=0
      if(this.phase==='power'||this.phase==='tempo'){
        if(this.phase==='power'&&!this.drag)this.power=this.stickPower>=0?this.stickPower:this.e.backswing(elapsed*preferences.pace)
        this.meter(this.power,elapsed*preferences.pace)
        back=this.power
        if(this.phase==='tempo') {
          if(elapsed*preferences.pace>this.e.contact(this.power)*2+.14){this.cancelSwing();back=0}
        }
      }
      // Ease out even when a short drag starts during a glance. No
      // address motion is carried into a committed shot or a replay.
      const watch=this.phase==='ready'&&!this.drag&&!this.survey.wanted
      this.attention=preferences.reducedMotion?0:clamp(this.attention+(watch?dt*3:-dt*4.5),0,1)
      s.address(this.point,this.swing.aim,now,{...address,club:this.swing.club,putt:this.putt,back,
        addressTime:now-this.stageStart,attention:this.attention})
      const {from,to,base}=approach(s,this.point,this.swing.aim,this.putt,back)
      this.survey.frame(s,this.point,this.swing.aim,now,from,to,base)
      this.gestures.animate(now,dt)
      if(this.putt)this.art.green(now)
      else this.art.grid.visible=false
      if(this.preview)this.art.guide(this.preview,this.swing,this.survey.progress,this.phase==='ready'?1:.27)
      const see=el('forecast')
      see.hidden=this.survey.progress<.85
      if(!see.hidden&&this.preview){
        const r=this.preview
        see.textContent=(r.water?'Wasser':lies[r.lie])+' · '+distance(Math.hypot(r.end.x-this.point.x,r.end.z-this.point.z))
      }
      this.pin()
    }
    s.draw(this.renderer,now)
  }
  pin(flying?:number){
    const h=this.h
    const pin=el('pin')
    const p=new T.Vector3(0,h.pin+(this.s.stick.root.visible?this.s.stick.root.scale.x*2.7:0),-h.length).project(this.s.camera)
    if(flying!==undefined){
      pin.hidden=!preferences.pin||p.z>1||p.z<0||flying<18||this.putt
      if(pin.hidden)return
      if(!pin.querySelector('b'))pin.innerHTML='<span>'+icon(Flag,13)+'<b></b></span>'
      pin.querySelector('b')!.textContent=distance(flying)
      const gap=innerWidth<620?119:58
      pin.style.left=clamp((p.x+1)*innerWidth*.5,49,innerWidth-49)+'px'
      pin.style.top=clamp((1-p.y)*innerHeight*.5,Math.abs(p.x)>.38?gap+41:51,innerHeight-35)+'px'
    }else{
      pin.hidden=!preferences.pin||p.z>1||p.z<0||this.phase!=='ready'||Math.abs(p.x)>.92||p.y>.77
      pin.style.left=(p.x+1)*50+'%'
      pin.style.top=(1-p.y)*50+'%'
    }
  }
  dispose(){
    this.endMeter()
    this.replay?.close()
    this.rival.dispose()
    this.panel.close()
    this.alive=false
    this.controller.abort()
    this.s.dispose()
  }
}
