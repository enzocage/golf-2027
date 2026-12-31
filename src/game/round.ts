import * as T from 'three'
import { ChevronLeft, ChevronRight, Flag, Menu, Mouse, Navigation, Target, Wind, X, Crosshair } from 'lucide'
import { type Engine, type Point, type Swing, type Shot, PUTTER } from '../engine'
import type { Specimen } from '../nature/models'
import { Island, origin, address } from '../world/island'
import { clamp, lerp, rad, smooth, v } from '../world/geometry'
import { clock, el, icon, fmt, distance, pad, save, score } from '../ui/elements'
import { clubs, lies, names, holes, total } from './course'
import { follow } from './camera'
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
      <button id="menu" class="round" aria-label="Menü und Hilfe">${icon(Menu,22)}</button>
    </div>
    <div id="pin"></div>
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
    el('pin').innerHTML='<span>'+icon(Flag,15)+distance(this.remaining)+'</span>'
    const g=this.e.land(n,this.point.x,this.point.z)
    el('state').textContent=(this.record.hits+1)+'. Schlag   ·   '+lies[g.lie]+(this.record.scores.length?'   ·   '+score(this.record.scores.reduce((a,b)=>a+b,0)):'')
    this.redraw()
  }
  redraw(){
    const {wx,wz}=this.h
    const s=this.swing,wind=Math.hypot(wx,wz)
    el('wind').innerHTML=(wind<.1?icon(Wind)+' Windstill':'<span style="transform:rotate('+(Math.atan2(wx,wz)/rad-45-s.aim)+'deg)">'+icon(Navigation,18)+'</span>'+fmt(wind,1)+' m/s')
    el('club').innerHTML='<strong>'+clubs[s.club]+'</strong><span>'+(this.putt?s.range:this.e.carries[s.club])+' m · '+fmt(s.power*100)+' %</span>'
    el('swing').innerHTML=icon(Target)+'Schwung'
  }
  resize(){
    this.renderer.setSize(innerWidth,innerHeight)
    this.s.resize(innerWidth,innerHeight)
    this.s.woods.refresh()
  }
  change(n:number,newGame=true){
    this.panel.close()
    this.aimHold=0
    if(this.h.n!==n) {
      this.s.dispose()
      this.s=new Island(this.e,n,this.catalog)
      this.resize()
    }
    this.record={...start(n),scores:newGame?[]:this.record.scores}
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
    this.redraw()
  }
  bind(){
    const on=(id:string,f:()=>void)=>{el(id).onclick=f}
    const options={signal:this.controller.signal}
    const canvas=this.renderer.domElement
    on('swing',()=>this.press())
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
      if(ev.code==='Space'){ev.preventDefault();if(!ev.repeat)this.press()}
      if(ev.code==='Escape'){
        if(this.phase==='power'||this.phase==='tempo')this.setup()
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
    },options)
    window.addEventListener('keyup',ev=>{if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(ev.code))this.aimHold=0},options)
    window.addEventListener('blur',()=>{this.aimHold=0},options)
    canvas.addEventListener('wheel',ev=>this.club(Math.sign(ev.deltaY)),options)
    canvas.addEventListener('pointerdown',ev=>{
      if(ev.button!==0||this.phase!=='ready'||this.drag||this.panel.open)return
      canvas.setPointerCapture(ev.pointerId)
      this.drag={x:ev.clientX,y:ev.clientY,id:ev.pointerId,peak:0,turned:clock(),len:clamp(innerHeight*.235,66,182)}
    },options)
    canvas.addEventListener('pointermove',ev=>{
      const d=this.drag
      if(!d||d.id!==ev.pointerId)return
      const k=(ev.clientY-d.y)/d.len
      if(k>d.peak){d.peak=k;d.turned=clock()}
      if(d.peak>.046){
        this.phase='power'
        this.power=clamp(k,0,1.08)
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
    if(this.drag||this.panel.open)return
    const t=clock()
    if(this.phase==='ready'){
      this.phase='power'
      this.startTime=t
      el('swing').textContent='Kraft'
    }else if(this.phase==='power'){
      this.power=clamp(this.e.backswing(t-this.startTime),.01,1.08)
      this.startTime=t
      this.phase='tempo'
      el('swing').textContent='Treffen'
    }else if(this.phase==='tempo'){
      const miss=t-this.startTime-this.e.contact(this.power)
      this.fire({...this.swing,power:this.power,timing:clamp(miss,-.5,.5)})
    }
  }
  meter(k:number,t:number){
    const tempo=this.phase==='tempo'
    const target=tempo?.5:this.swing.power/1.08
    const zone=tempo?(this.power>1?.03:.06)/(2*this.e.contact(this.power)):.026
    el('meter').hidden=false
    el('label').textContent=tempo?'Mittig treffen':this.drag?'Zurück und vor':'Kraft wählen'
    el('value').textContent=tempo?fmt(this.power*100)+' %':fmt(k*100)+' %'
    el('zone').style.left=((target-zone)*100)+'%'
    el('zone').style.width=zone*200+'%'
    const x=tempo?clamp(.5*t/this.e.contact(this.power),0,1):k/1.08
    el('mark').style.left=100*x+'%'
  }
  fire(swing:Swing){
    this.drag=undefined
    this.aimHold=0
    this.phase='flight'
    this.swing=swing
    this.startTime=clock()
    const r=this.shot=this.e.shoot(this.h.n,this.point,swing)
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
  close(){
    this.startTime+=clock()-this.pausedAt
    this.panel.close()
  }
  choose(){
    this.open('Bahn wählen','<div class="grid-holes">'+holes.map(n=>`<button data-hole="${n}" class="${this.h.n===n?'current':''}"><b>${pad(n)}</b>${names[n-1]}</button>`).join('')+'</div><footer>Die gewählte Bahn beginnt eine neue Runde.</footer>')
    this.panel.querySelectorAll<HTMLButtonElement>('[data-hole]').forEach(btn=>{btn.onclick=()=>this.change(Number(btn.dataset.hole))})
  }
  menu(){
    this.open('Marea',`<p><b>Zielen</b> mit A und D oder den Pfeiltasten. Mit dem Mausrad oder W und S wechselst du den Schläger.</p>
    <p style="margin-top:12px"><b>3× Leertaste</b> für Start, Kraft und Treffmoment. Triff jeweils den grünen Bereich. Oder drücke im Bild, ziehe nach unten und schwinge zügig durch den Startpunkt zurück.</p>
    <footer><button class="pill" id="select">Bahn wählen</button>${this.phase==='ready'?'<button class="pill" id="studio">Naturatelier</button>':''}<button class="pill primary" id="resume">Weiterspielen</button></footer>`)
    if(el('studio'))el('studio').onclick=()=>{
      this.controller.abort()
      this.panel.close()
      location.hash='natur'
    }
    el('select').onclick=()=>this.choose()
    el('resume').onclick=()=>this.close()
  }
  frame(now:number){
    const dt=clamp(now-this.last,0,.1)
    this.last=now
    if(this.panel.open)return
    if(this.aimHold && now-this.keyStart>.17)this.aim(dt*this.aimHold*(now-this.keyStart<.76?8:34))
    const elapsed=now-this.startTime
    const s=this.s
    if(this.phase==='flight'){
      const shot=this.shot!
      const time=elapsed-.19
      const back=this.swing.power*(1-smooth(elapsed,0,.19))
      s.address(this.point,this.swing.aim,now,{club:this.swing.club,look:smooth(time,0,.48),
        back,through:smooth(time,0,.55),putt:this.putt})
      if(time>=0)follow(s,shot,this.swing,time)
      if(time>=shot.time+.39)this.result()
    }else if(this.phase==='result'){
      if(elapsed>1.5)this.advance()
      return
    }else{
      let back=0
      if(this.phase==='power'||this.phase==='tempo'){
        if(this.phase==='power'&&!this.drag)this.power=this.e.backswing(elapsed)
        this.meter(this.power,elapsed)
        back=this.power
        if(this.phase==='tempo') {
          back*=1-.69*smooth(elapsed,.07,this.e.contact(this.power))
          if(elapsed>this.e.contact(this.power)*2+.14)this.setup()
        }
      }
      s.address(this.point,this.swing.aim,now,{...address,club:this.swing.club,putt:this.putt,back})
      if(this.putt){
        const a=this.swing.aim*rad
        const base=v(this.point.x,this.e.land(this.h.n,this.point.x,this.point.z).y,this.point.z)
        const f=v(Math.sin(a),0,Math.cos(a))
        s.view(base.clone().addScaledVector(f,-3.35).add(v(0,1.65,0)),base.clone().addScaledVector(f,1.75).add(v(0,.52,0)),44)
        s.placeBall(base,0,true)
      }
      s.camera.fov*=lerp(1,.97,back)
      s.camera.updateProjectionMatrix()
      this.pin()
    }
    s.draw(this.renderer,now)
  }
  pin(){
    const h=this.h
    const pin=el('pin')
    const p=new T.Vector3(0,h.pin+(this.s.stick.root.visible?this.s.stick.root.scale.x*2.7:0),-h.length).project(this.s.camera)
    pin.hidden=p.z>1||p.z<0||this.phase!=='ready'||Math.abs(p.x)>.95||p.y>.77
    pin.style.left=(p.x+1)*50+'%'
    pin.style.top=(1-p.y)*50+'%'
  }
  dispose(){
    this.alive=false
    this.controller.abort()
    this.s.dispose()
  }
}
