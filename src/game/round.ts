import * as T from 'three'
import { Bird, ChevronLeft, ChevronRight, Flag, Menu, Mouse, Navigation, Target, Wind, X, Crosshair, SlidersHorizontal, Footprints, RotateCcw, Settings2, CircleHelp, Leaf, Map, ArrowUpRight, ArrowDownRight } from 'lucide'
import { type Engine, type Point, type Swing, type Shot, PUTTER } from '../engine'
import type { Specimen } from '../nature/models'
import { Island, origin, address } from '../world/island'
import { clamp, rad, smooth } from '../world/geometry'
import { clock, el, icon, fmt, distance, pad, save, score } from '../ui/elements'
import { clubs, lies, names, holes, total } from './course'
import { follow, approach } from './camera'
import { ShotArt } from './effects'
import { Controller } from './pad'
import { Detail } from './detail'
import { Survey, planToward } from './vista'
import { keep, preferences } from './options'
import { sound } from './sound'
import { Music, SkipForward, FolderOpen, VolumeX, Volume2 } from 'lucide'
import { settings, instructions } from '../ui/panels'
import '../ui/play.css'

type Phase='ready'|'power'|'tempo'|'flight'|'result'
export type Progress={n:number,point:Point,hits:number,scores:number[]}
export const start=(n:number):Progress=>({n,point:origin,hits:0,scores:[]})

function hud() {
  return `<section class="hud">
    <div class="corner left"><div>
      <button id="hole" class="paper hole-card" title="Bahn wählen">
        <b id="num" class="disc"></b>
        <div><h2 id="name"></h2><small id="facts"></small></div>
      </button>
      <div><span class="state-tag" id="state"></span></div>
    </div></div>
    <div class="corner right">
      <div class="paper wind" id="wind"></div>
      <button id="music" class="round" title="Hintergrundmusik" aria-label="Hintergrundmusik" aria-expanded="false">${icon(Music,19)}</button>
      <button id="audio" class="round"></button>
      <button id="bird" class="round" title="Möwenblick (V)" aria-label="Möwenblick">${icon(Bird,23)}</button>
      <button id="menu" class="round" aria-label="Menü und Hilfe">${icon(Menu,22)}</button>
    </div>
    <div id="pin"></div>
    <aside id="music-box" class="paper" hidden>
      <header><span id="track-name"></span>
        <button id="skip" title="Nächster Titel" aria-label="Nächster Titel">${icon(SkipForward,17)}</button>
        <button id="load-tracks" title="Eigene MP3s hinzufügen" aria-label="Eigene MP3s hinzufügen">${icon(FolderOpen,18)}</button>
        <input type="file" id="mp3-files" multiple accept="audio/mpeg,.mp3" hidden>
      </header>
      <label>Musik<input id="music-level" type="range" min="0" max="100" step="1" aria-label="Musiklautstärke"><output id="percentage"></output></label>
    </aside>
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
    <div id="notice" class="paper" role="status" hidden></div>
  </section>
  <dialog id="panel"></dialog>`
}

type Drag={x:number,y:number,id:number,peak:number,turned:number,len:number}
export class Round {
  renderer:T.WebGLRenderer
  e:Engine
  catalog:Specimen[]
  s:Island
  phase:Phase='ready'
  swing:Swing
  record:Progress
  shot?:Shot
  preview?:Shot
  survey=new Survey()
  art:ShotArt
  pad=new Controller()
  stickPower=-1
  stageStart=0
  detail=new Detail()
  struck=false
  last=clock()
  power=0
  startTime=0
  drag?:Drag
  aimHold=0
  keyStart=0
  panel!:HTMLDialogElement
  pausedAt=0
  alive=true
  controller=new AbortController()
  constructor(renderer:T.WebGLRenderer,e:Engine,catalog:Specimen[],progress:Progress){
    this.e=e
    this.renderer=renderer
    this.catalog=catalog
    this.record=progress
    this.s=new Island(e,progress.n,catalog)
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
    this.resize()
  }
  get h(){return this.s.h}
  get point(){return this.record.point}
  get putt(){return this.swing.club===PUTTER}
  get remaining(){return Math.hypot(this.point.x,this.point.z-this.h.length)}

  setup() {
    sound.aim()
    this.showAudio()
    this.stickPower=-1
    this.survey.reset()
    this.art.clear()
    this.stageStart=clock()
    this.s.seaBird.visible=false
    el('bird').setAttribute('aria-pressed','false')
    el('spin').hidden=true
    el('lift').hidden=el('forecast').hidden=true
    el('ui').removeAttribute('data-bird')
    this.phase='ready'
    this.drag=undefined
    this.shot=undefined
    this.s.golf.core.visible=true
    el('ui').removeAttribute('data-shot')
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
    const {wx,wz}=this.h
    const s=this.swing,wind=Math.hypot(wx,wz)
    el('wind').innerHTML=(wind<.1?icon(Wind)+' Windstill':'<span style="transform:rotate('+(Math.atan2(wx,wz)/rad-45-s.aim)+'deg)">'+icon(Navigation,18)+'</span>'+fmt(wind,1)+' m/s')
    this.preview=this.e.shoot(this.h.n,this.point,s)
    if(this.putt&&!this.art.flow.length)this.art.contour(this.point)
    const advice=preferences.recommendation?' · '+fmt(s.power*100)+' %':''
    el('club').innerHTML='<strong>'+clubs[s.club]+'</strong><span>'+(this.putt?s.range:this.e.carries[s.club])+' m'+advice+'</span>'
    const form=s.curve<0?'Draw':s.curve>0?'Fade':'Gerade'
    el('shape').hidden=this.putt
    el('shape').innerHTML=icon(SlidersHorizontal,16)+form+(s.loft===0?'':s.loft>0?' · Hoch':' · Flach')
    el('swing').innerHTML=this.survey.wanted?icon(Footprints)+'Zum Ball':preferences.turn==='drag'?icon(CircleHelp)+'Geste':icon(Target)+'Schwung'
    el('hint').hidden=!preferences.tutorials
    el('hint').innerHTML=this.survey.wanted?'Tippen zum Zielen · Mausrad zum Zoomen':this.putt?'Lichtpunkte fließen bergab':preferences.turn==='tap'?'3× Leertaste · Start, Kraft, Treffer':icon(Mouse,17)+'Ziehen & vorstoßen'+(preferences.turn==='drag'?'':' · oder 3× Leertaste')
    if(!el('spin').hidden)this.shapePanel()
  }
  scan(){
    if(this.phase!=='ready'||this.drag)return
    el('spin').hidden=true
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
    this.detail.apply(this.renderer,this.s)
  }
  change(n:number,newGame=true){
    this.panel.close()
    this.aimHold=0
    if(this.h.n!==n) {
      this.s.dispose()
      this.s=new Island(this.e,n,this.catalog)
      this.art=new ShotArt(this.s)
      this.resize()
    }
    this.record={...start(n),scores:newGame?[]:this.record.scores}
    sound.hole(this.h,false,newGame)
    this.setup()
    save('solo',this.record)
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
    on('swing',()=>this.press())
    const music=el('music-box')
    on('music',()=>{
      music.hidden=!music.hidden
      this.showAudio()
    })
    window.addEventListener('pointerdown',e=>{
      if(!music.hidden && !(e.target as Element)?.closest('#music-box,#music')){
        music.hidden=true
        this.showAudio()
      }
    },options)
    window.addEventListener('marea-music',()=>this.showAudio(),options)
    el<HTMLInputElement>('music-level').oninput=e=>{
      preferences.music=Number((e.target as HTMLInputElement).value)/100
      keep()
      sound.volume()
      this.showAudio()
    }
    on('skip',()=>sound.playlist.begin())
    const files=el<HTMLInputElement>('mp3-files')
    on('load-tracks',()=>files.click())
    files.onchange=()=>{
      if(files.files?.length)sound.playlist.add(files.files)
      files.value=''
    }
    window.addEventListener('marea-sound',()=>this.showAudio(),options)
    on('audio',()=>{
      preferences.muted=sound.active
      sound.unlock()
      sound.volume()
      keep()
      this.showAudio()
    })
    on('bird',()=>this.scan())
    on('shape',()=>this.spin())
    on('longer',()=>this.club(-1))
    on('shorter',()=>this.club(1))
    on('recenter',()=>{if(this.phase==='ready')this.setup()})
    on('menu',()=>this.menu())
    on('hole',()=>this.choose())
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
      if(this.panel.open)return
      if(ev.ctrlKey||ev.altKey||ev.metaKey)return
      if(ev.code==='Escape'&&!music.hidden){music.hidden=true;this.showAudio();return}
      if(ev.target instanceof HTMLInputElement)return
      if(ev.code==='Space'){ev.preventDefault();if(!ev.repeat)this.press()}
      if(ev.code==='Escape'){
        if(!el('spin').hidden)el('spin').hidden=true
        else if(this.survey.wanted)this.scan()
        else if(this.phase==='power'||this.phase==='tempo')this.setup()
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
    },options)
    window.addEventListener('keyup',ev=>{if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(ev.code))this.aimHold=0},options)
    window.addEventListener('blur',()=>{this.aimHold=0},options)
    canvas.addEventListener('wheel',ev=>{
      if(this.survey.wanted)this.survey.zoom=clamp(this.survey.zoom*Math.exp(-ev.deltaY*.0012),.73,2.4)
      else this.club(Math.sign(ev.deltaY))
    },options)
    canvas.addEventListener('pointerdown',ev=>{
      if(ev.button!==0||this.drag||this.panel.open)return
      if(this.phase!=='ready'){if(preferences.turn==='tap')this.press();return}
      if(!el('spin').hidden){el('spin').hidden=true;return}
      if(this.survey.wanted){
        const p=this.survey.locate(this.s,ev.clientX,ev.clientY)
        if(p){this.swing=planToward(this.s,this.point,p,this.swing);this.redraw()}
        return
      }
      if(preferences.turn==='tap'){this.press();return}
      canvas.setPointerCapture(ev.pointerId)
      this.drag={x:ev.clientX,y:ev.clientY,id:ev.pointerId,peak:0,turned:clock(),len:clamp(innerHeight*.235,66,182)}
    },options)
    canvas.addEventListener('pointermove',ev=>{
      const d=this.drag
      if(!d||d.id!==ev.pointerId)return
      const k=(ev.clientY-d.y)/d.len
      if(k>d.peak){d.peak=k;d.turned=clock()}
      if(d.peak>.046){
        if(this.phase==='ready')sound.swing()
        this.phase='power'
        this.power=clamp(k,0,1.08)
        const meter=el('lift')
        meter.hidden=false
        const scale=Math.min(d.len*1.08,innerHeight-d.y-6)
        meter.style.cssText='left:'+clamp(d.x,25,innerWidth-30)+'px;top:'+d.y+'px;height:'+scale+'px;--pull:'+this.power/1.08*100+'%;--rec:'+this.swing.power/1.08*100+'%'
        if(k<=0){
          const hit=this.e.input(d.peak,(ev.clientX-d.x)/d.len,clock()-d.turned,this.putt)
          this.fire({...this.swing,...hit})
        }
      }
    },options)
    canvas.addEventListener('lostpointercapture',ev=>{
      if(ev.pointerId===this.drag?.id) {
        this.drag=undefined
        if(this.phase==='power')this.setup()
      }
    },options)
    this.panel.addEventListener('cancel',ev=>{
      ev.preventDefault()
      if(this.phase!=='result')this.close()
    })
  }
  press() {
    if(this.drag||this.panel.open||this.phase==='flight'||this.phase==='result')return
    if(this.survey.wanted){this.scan();return}
    if(this.stickPower>=0)return
    if(preferences.turn==='drag'){this.help();return}
    el('spin').hidden=true
    const t=clock()
    if(this.phase==='ready'){
      sound.swing()
      this.phase='power'
      this.startTime=t
      el('swing').textContent='Kraft'
    }else if(this.phase==='power'){
      this.power=clamp(this.e.backswing((t-this.startTime)*preferences.pace),.01,1.08)
      this.startTime=t
      this.phase='tempo'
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
    el('mark').style.left=100*x+'%'
  }
  fire(swing:Swing){
    this.drag=undefined
    this.aimHold=0
    this.phase='flight'
    this.struck=false
    sound.downswing(swing,Math.abs(swing.timing)<.03?.24:.19)
    this.swing=swing
    this.startTime=clock()
    const r=this.shot=this.e.shoot(this.h.n,this.point,swing)
    this.stickPower=-1
    this.survey.reset()
    this.s.seaBird.visible=false
    this.art.tee(r,this.putt)
    el('lift').hidden=el('spin').hidden=el('forecast').hidden=true
    el('ui').dataset.shot='true'
    el('meter').hidden=true
    this.record.hits=this.e.strokes(this.h.n,this.record.hits,r.water)
    const p=r.water?r.drop:r.end
    save('solo',{...this.record,point:{x:p.x,z:p.z},done:r.holed||this.record.hits>=this.h.par+6})
  }
  result(){
    const r=this.shot!
    const h=this.h,s=this.swing
    const done=r.holed||this.record.hits>=h.par+6
    sound.landed(done)
    const drift=Math.abs(r.lateral)
    const miss=s.timing<0?'Zu früh':'Zu spät'
    const quality=r.lip?'Am Rand vorbei':r.contact===2?'Baum getroffen':r.contact===3?'Abpraller':Math.abs(s.timing)>(s.power>1?.03:.06)?miss:Math.abs(s.path)>1?'Schräger Schwung':'Sauber getroffen'
    const dir=drift>.7?' · '+distance(drift)+(r.lateral<0?' links':' rechts'):''
    el('notice').hidden=false
    el('notice').innerHTML='<strong>'+(done?(r.holed?total(this.record.hits,h.par):'Aufgenommen'):r.water?'Wasser · +1 Strafschlag':lies[r.lie]+' · '+distance(Math.hypot(r.end.x,r.end.z-h.length))+' zum Loch')+'</strong>'+quality+dir
    if(!done){
      const p=r.water?r.drop:r.end
      this.record.point={x:p.x,z:p.z}
    }
    this.phase='result'
    this.startTime=clock()
  }
  advance(){
    const {hits,n,scores}=this.record
    const done=this.shot!.holed || hits>=this.h.par+6
    if(!done){this.setup();return}
    const next=n===18?1:n+1
    const difference=hits-this.h.par
    const sum=scores.reduce((a,b)=>a+b,0)+difference
    this.open(this.shot!.holed?total(hits,this.h.par):'Schlaglimit',
      `<p>Loch ${pad(n)} · ${names[n-1]} · ${hits} Schläge</p>
        <p>Nach ${scores.length+1} Loch liegst du bei <b>${score(sum)}</b>.</p>
        <footer><button class="pill" id="again">Erneut</button>
        <button class="pill primary" id="next">Weiter · ${names[next-1]}</button></footer>`,false)
    el('next').onclick=()=>{scores.push(difference);this.change(next,scores.length===18)}
    el('again').onclick=()=>this.change(n)
    el('next').focus()
  }

  open(title:string,html:string,closable=true){
    if(!this.panel.open)this.pausedAt=clock()
    this.aimHold=0
    this.panel.innerHTML='<header><h2>'+title+'</h2>'+(closable?'<button class="round" id="close" aria-label="Schließen">'+icon(X)+'</button>':'')+'</header>'+html
    if(closable)el('close').onclick=()=>this.close()
    this.panel.showModal()
  }
  showAudio(){
    const node=el('audio')
    if(!node)return
    node.innerHTML=icon(sound.active?Volume2:VolumeX,19)
    node.title=sound.active?'Stummschalten':'Ton einschalten'
    node.setAttribute('aria-label',node.title)
    node.setAttribute('aria-pressed',String(sound.active))
    const volume=Math.round(preferences.music*100)
    el<HTMLInputElement>('music-level').value=String(volume)
    el('percentage').textContent=volume+' %'
    el('track-name').textContent=sound.playlist.title
    el('skip').hidden=sound.playlist.items<2
    el('music').setAttribute('aria-expanded',String(!el('music-box').hidden))
  }
  close(){
    this.startTime+=clock()-this.pausedAt
    this.panel.close()
  }
  choose(){
    this.open('Bahn wählen','<div class="grid-holes">'+holes.map(n=>`<button data-hole="${n}" class="${this.h.n===n?'current':''}"><b>${pad(n)}</b>${names[n-1]}</button>`).join('')+'</div><footer>Die gewählte Bahn beginnt eine neue Runde.</footer>')
    this.panel.querySelectorAll<HTMLButtonElement>('[data-hole]').forEach(btn=>{btn.onclick=()=>this.change(Number(btn.dataset.hole))})
  }
  menu(){
    this.open('Kleine Pause',`<div class="choices">
      <button id="options">${icon(Settings2)} Einstellungen</button>
      <button id="help">${icon(CircleHelp)} Steuerung</button>
      <button id="select">${icon(Map)} Bahn wählen</button>
      <button id="retry">${icon(RotateCcw)} Neu abschlagen</button>
      ${this.phase==='ready'?'<button id="studio">'+icon(Leaf)+' Naturatelier</button>':''}
      </div><footer><button class="pill primary" id="resume">Weiterspielen</button></footer>`)
    el('options').onclick=()=>settings(this.panel,()=>this.menu(),key=>{
      sound.volume()
      this.showAudio()
      if(this.phase==='ready')this.redraw()
      if(key==='quality'||key==='reducedMotion')this.resize()
    })
    el('help').onclick=()=>this.help()
    el('retry').onclick=()=>this.change(this.h.n)
    if(el('studio'))el('studio').onclick=()=>{
      this.controller.abort()
      this.panel.close()
      location.hash='natur'
    }
    el('select').onclick=()=>this.choose()
    el('resume').onclick=()=>this.close()
  }
  help(){
    this.open('So spielst du',instructions()+'<footer><button class="pill primary" id="got">Verstanden</button></footer>')
    el('got').onclick=()=>this.close()
  }
  frame(now:number){
    const dt=clamp(now-this.last,0,.1)
    if(!this.panel.open&&this.phase==='ready')this.detail.measure(this.renderer,this.s,now,now-this.last)
    this.last=now
    this.pad.update(this,now,dt)
    const position=this.s.shelter
    sound.update(this.swing.aim,this.e.land(this.h.n,position.x,position.z).inland)
    if(this.panel.open)return
    if(this.aimHold && now-this.keyStart>.17)this.aim(dt*this.aimHold*(now-this.keyStart<.76?8:34))
    const elapsed=now-this.startTime
    const s=this.s
    if(this.phase==='flight'){
      const shot=this.shot!
      const delay=this.swing.timing===0||Math.abs(this.swing.timing)<.03?.05:0
      const time=elapsed-.19-delay
      const back=this.swing.power*(1-smooth(elapsed,0,.19))
      s.address(this.point,this.swing.aim,now,{club:this.swing.club,look:smooth(time,0,.48),
        back,through:smooth(time,0,.55),putt:this.putt})
      if(time>=0){
        if(!this.struck){
          this.struck=true
          sound.strike(this.swing,this.e.land(this.h.n,this.point.x,this.point.z).lie)
        }
        const ball=follow(s,shot,this.swing,time,preferences.reducedMotion)
        sound.flightFrame(shot,time,this.putt)
        this.art.flight(shot,time,this.swing,(kind,lie,speed)=>sound.event(kind,lie,speed))
        this.pin(Math.hypot(ball.x,ball.z-this.h.length))
        el('state').textContent=distance(Math.hypot(ball.x-this.point.x,ball.z-this.point.z))+'   ·   '+fmt(this.swing.power*100)+' %'
      }else{
        approach(s,this.point,this.swing.aim,this.putt,back)
        s.golf.core.scale.y*=elapsed<.19?1:.73
      }
      if(time>=shot.time+.39)this.result()
    }else if(this.phase==='result'){
      if(elapsed>1.5)this.advance()
      else {
        this.art.update(this.shot!.time+.39+elapsed)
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
          back*=1-.69*smooth(elapsed*preferences.pace,.07,this.e.contact(this.power))
          if(elapsed*preferences.pace>this.e.contact(this.power)*2+.14)this.setup()
        }
      }
      s.address(this.point,this.swing.aim,now,{...address,club:this.swing.club,putt:this.putt,back})
      const {from,to,base}=approach(s,this.point,this.swing.aim,this.putt,back)
      this.survey.frame(s,this.point,this.swing.aim,now,from,to,base)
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
    this.alive=false
    this.controller.abort()
    this.s.dispose()
  }
}
