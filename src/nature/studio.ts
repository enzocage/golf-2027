import { Mesh, type WebGLRenderer } from 'three'
import { Binoculars, Play, Pause, ChevronLeft, ChevronRight, Download, ExternalLink, Heart, Leaf, Minus, Plus, Search, X, RotateCcw, Sun, Sunset, Sunrise, Moon, Columns2, Clipboard, Trees, Rotate3D, ChevronDown, FileDown } from 'lucide'
import type { Engine } from '../engine'
import { assetURL } from '../assets'
import { icon, el, read, save } from '../ui/elements'
import { clamp } from '../world/geometry'
import { fullButton, isFull } from '../ui/fullscreen'
import { Stage } from './stage'
import { FieldVisit } from './field'
import { homeOf } from './residents'
import { priorityIds } from './priorities'
import { sources, groups, type Specimen } from './models'
import './studio.css'

const moods=['Morgen','Mittag','Nachmittag','Abend']
const normal=(s:string)=>s.toLocaleLowerCase('de').replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss').trim()
const source=(item:Specimen)=>sources[item.source]
const standard='standard'
const choice=(obj:Record<string,string>)=>Object.entries(obj).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')
// Optional breaks at word boundaries for narrow catalogue cells.
const splitTitle=(s:Specimen)=>s.group==='tier'?s.title.replace(/^(Schnee|Eich|Braunbrust|Land|Smaragd|Strand|Schwalben|Rosa|Seiden|Hirten|Glocken|Enten)/,'$1&shy;'):s.title
const swatch=(s:Specimen,total:number)=>'<span class="thumb" style="background-position:'+(s.index%12)*100/11+'% '+Math.floor(s.index/12)*100/(Math.ceil(total/12)-1)+'%"></span>'
const action=(id:string,label:string,node:Parameters<typeof icon>[0],cls='round')=>`<button id="${id}" class="${cls}" title="${label}" aria-label="${label}">${icon(node,19)}</button>`

function page(){
  return `<section class="atelier">
    <article id="catalog">
      <header class="shelf-head">
        <div class="overline">${icon(Leaf,18)} Marea</div>
        <div class="flex shelf-title">
          <h1>Naturatelier</h1>
          <button id="bookmarks" class="pill" title="Nur meine Auswahl" aria-label="Nur meine Auswahl" aria-pressed="false"></button>
        </div>
        <div class="search-bar">
          ${icon(Search,19)}<input type="search" id="search" placeholder="Modelle suchen" aria-label="Modelle durchsuchen" autocomplete="off">
        </div>
        <div class="selectors">
          <label><select aria-label="Kategorie" id="group"><option value="">Alle Kategorien</option><option value="standard">Spielauswahl</option>${choice(groups)}</select>${icon(ChevronDown,15)}</label>
          <label><select aria-label="Herkunft" id="author"><option value="">Alle Quellen</option>${choice(Object.fromEntries(Object.entries(sources).map(([id,s])=>[id,s.title])))}</select>${icon(ChevronDown,15)}</label>
        </div>
        <div id="count"></div>
      </header>
      <div id="items" tabindex="0" aria-label="Modellkatalog"></div>
      <footer class="shelf-foot">
        <button id="selection" class="pill dark">${icon(Trees)} Meine Auswahl</button>
        ${action('copy','Auswahl kopieren',Clipboard)}
        ${action('download','Auswahl als Text speichern',Download)}
      </footer>
    </article>
    <section class="viewport" id="stage">
      <div class="stage-head">
        <div id="sunlight" class="paper">${[Sunrise,Sun,Sunset,Moon].map((node,i)=>`<button data-light="${i}" title="${moods[i]}" aria-label="${moods[i]}">${icon(node,19)}<span>${moods[i]}</span></button>`).join('')}</div>
        <div id="spot-name" class="paper" hidden></div>
        <div class="flex">${fullButton('studio-screen')}<button class="pill" id="leave">${icon(X,18)}<span>Zum Golfplatz</span></button></div>
      </div>
      <div id="field-actions" hidden>
        <button id="habitat" class="pill" aria-pressed="false"></button>
        ${action('pause-field','Bewegung anhalten',Pause)}
      </div>
      <div id="field-loading" class="paper" role="status" hidden></div>
      <div id="studio-actions">
        ${action('turn','Automatisch drehen',Rotate3D)}
        ${action('larger','Vergrößern',Plus)}
        ${action('smaller','Verkleinern',Minus)}
        ${action('reset-view','Kamera zurücksetzen',RotateCcw)}
      </div>
      <div class="navigator" id="captions"></div>
      <div id="studio-foot">
        <div class="flex stage-buttons">
          ${action('prev','Vorheriges Modell',ChevronLeft)}
          <div class="paper info-tray" id="info"></div>
          ${action('next','Nächstes Modell',ChevronRight)}
        </div>
        <div class="flex stage-tools">
          <button id="compare" class="pill">${icon(Columns2,18)} Vergleich</button>
          <button id="like" class="pill primary"></button>
          ${action('model-download','Modell als GLB speichern',FileDown)}
        </div>
      </div>
      <div id="toast" role="status" hidden></div>
    </section>
    <dialog id="list"></dialog>
  </section>`
}

function download(blob:Blob,name:string){
  const link=document.createElement('a')
  link.download=name
  link.href=URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

export class Studio {
  controller=new AbortController()
  renderer:WebGLRenderer
  engine:Engine
  stage:Stage
  visit?:FieldVisit
  private load=0
  private field=false
  catalog:Specimen[]
  shown:Specimen[]=[]
  selected:Specimen
  saved:Set<string>
  light=1
  paired?:Specimen
  collection=false
  private pageIndex=0
  private pageSize=36
  favoritesOnly=false
  timer=0
  initial:number
  label:string
  last=0
  constructor(renderer:WebGLRenderer,engine:Engine,catalog:Specimen[],exit:()=>void,initial=0,label='Zum Golfplatz',mode:'model'|'field'|'standard'='model'){
    this.renderer=renderer
    this.engine=engine
    this.catalog=catalog
    this.initial=clamp(Math.trunc(initial)||0,0,catalog.length-1)
    this.selected=catalog[this.initial]
    this.label=label
    const saved=read<string[]>('natur',priorityIds)
    this.saved=new Set(Array.isArray(saved)?saved.filter(id=>catalog.some(o=>o.id===id)):[])
    this.stage=new Stage(engine,this.light)
    el('ui').innerHTML=page()
    el('ui').removeAttribute('data-shot')
    el('leave').querySelector('span')!.textContent=label
    el('catalog').style.setProperty('--thumbs','url("'+assetURL('nature/previews.webp')+'")')
    el('catalog').style.setProperty('--rows',Math.ceil(catalog.length/12)*100+'%')
    el('leave').onclick=exit
    this.listen()
    if(mode===standard){
      el<HTMLSelectElement>('group').value=standard
      this.selected=catalog[Number(priorityIds[0])-1]
    }else if(mode==='field'&&this.selected.group==='tier'){
      this.field=true
      el<HTMLSelectElement>('group').value='tier'
    }
    this.filter()
    this.resize()
    this.update()
    this.toActive()
  }
  get standard(){return el<HTMLSelectElement>('group').value===standard}
  get list(){
    return this.standard?priorityIds.map(id=>this.catalog[Number(id)-1]):this.catalog.filter(s=>this.saved.has(s.id))
  }
  get listSize(){return this.standard?priorityIds.length:this.saved.size}
  get listTitle(){return this.standard?'Spielauswahl':'Meine Auswahl'}
  get available(){return this.shown.length?this.shown:this.catalog}
  get pageCount(){return Math.max(1,Math.ceil(this.listSize/this.pageSize))}
  get preview(){
    if(this.collection){
      const offset=this.pageIndex*this.pageSize
      return this.list.slice(offset,offset+this.pageSize)
    }
    if(this.paired)return [this.paired,this.selected]
    return [this.selected]
  }
  toast(text:string){
    const box=el('toast')
    box.textContent=text
    box.hidden=false
    clearTimeout(this.timer)
    this.timer=window.setTimeout(()=>{box.hidden=true},3100)
  }
  resize(){
    const rect=el('stage').getBoundingClientRect()
    this.renderer.domElement.style.left=rect.left+'px'
    this.renderer.domElement.style.top=rect.top+'px'
    this.stage.resize(rect.width,rect.height,this.renderer)
    this.visit?.resize(rect.width,rect.height)
  }
  get camera(){return this.visit??this.stage}
  update(){
    const s=this.selected,src=source(s)
    const group=this.collection,pair=!!this.paired
    this.pageIndex=Math.min(this.pageIndex,this.pageCount-1)
    const animal=s.group==='tier'&&!pair&&!group
    if(!animal)this.field=false
    const live=this.field
    el('field-actions').hidden=!animal
    el('pause-field').hidden=!live
    el('habitat').innerHTML=icon(live?RotateCcw:Binoculars,18)+(live?'Zum Modell':'Auf dem Platz')
    el('habitat').setAttribute('aria-pressed',String(live))
    el('sunlight').hidden=live
    el('spot-name').hidden=!live
    el('stage').toggleAttribute('data-field',live)
    if(live){
      el('spot-name').textContent=homeOf(Number(s.id))
      if(!this.visit||this.visit.id!==Number(s.id))this.openField(s)
    }else{
      this.closeField()
      this.stage.show(this.preview,this.collection)
    }
    el('info').innerHTML=group?`<small>${this.standard?'Auf den 18 Bahnen · '+this.listSize+' Modelle':'Deine Insel · '+this.listSize+' gemerkt'}</small><h2>${this.listTitle}</h2><span>${this.pageCount>1?'Seite '+(this.pageIndex+1)+' von '+this.pageCount:'Gemeinsame Ansicht'}</span>`:
      `<small>${s.id} · ${groups[s.group]}</small><h2>${s.title}</h2><div class="credit"><a href="${src.url}" target="_blank" rel="noopener noreferrer">${src.title}${s.source==='marea'?'':' · CC0'} ${icon(ExternalLink,12)}</a> · ${s.triangles.toLocaleString('de-DE')} Dreiecke</div>`
    el('captions').innerHTML=pair?this.preview.map(s=>`<button data-star="${s.id}" class="paper" aria-pressed="${this.saved.has(s.id)}">${icon(Heart,15)} ${s.id} · ${s.title}</button>`).join(''):''
    el('compare').innerHTML=icon(group||pair?X:Columns2,18)+(group?'Einzelansicht':pair?'Vergleich aus':'Vergleich')
    el('compare').setAttribute('aria-pressed',String(pair||group))
    el('like').hidden=el('model-download').hidden=group
    el('prev').hidden=el('next').hidden=group&&this.pageCount===1
    for(const id of ['prev','next']){
      const label=group?(id==='prev'?'Vorige Seite':'Nächste Seite'):(id==='prev'?'Vorheriges Modell':'Nächstes Modell')
      el(id).setAttribute('aria-label',label)
      el(id).title=label
    }
    el('turn').setAttribute('aria-pressed',String(this.camera.turn))
    el('sunlight').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===this.light)))
    this.stars()
  }
  private closeField(){
    this.load++
    this.visit?.dispose()
    this.visit=undefined
    el('field-loading').hidden=true
  }
  private openField(s:Specimen){
    this.closeField()
    const seq=this.load
    const banner=el('field-loading')
    banner.hidden=false
    banner.textContent='Auf dem Weg · '+homeOf(Number(s.id))
    this.pauseIcon()
    // Paint the destination first. Ignore obsolete choices when switching
    // through the catalogue quickly or returning to an ongoing round.
    window.setTimeout(()=>{
      if(seq!==this.load||this.controller.signal.aborted)return
      try{
        this.visit=new FieldVisit(this.engine,this.catalog,Number(s.id))
        this.resize()
        el('turn').setAttribute('aria-pressed','false')
      }catch(err){
        console.error(err)
        this.inField(false)
        this.toast('Dieser Ort konnte nicht geladen werden.')
      }finally{banner.hidden=true}
    },32)
  }
  private pauseIcon(){
    const paused=this.visit?.paused??false
    const btn=el('pause-field')
    btn.innerHTML=icon(paused?Play:Pause,19)
    btn.setAttribute('aria-label',btn.title=paused?'Bewegung fortsetzen':'Bewegung anhalten')
    btn.setAttribute('aria-pressed',String(paused))
  }
  private inField(on:boolean){
    this.field=on
    this.update()
  }
  stars(){
    const active=this.selected.id
    const saved=this.saved.has(active)
    el('bookmarks').innerHTML=icon(Heart,18)+this.saved.size
    el('bookmarks').setAttribute('aria-pressed',String(this.favoritesOnly))
    el('like').setAttribute('aria-pressed',String(saved))
    el('like').innerHTML=icon(Heart,18)+(saved?'Gemerkt':'Merken')
    for(const node of document.querySelectorAll<HTMLButtonElement>('[data-star]')){
      const id=node.dataset.star!
      node.setAttribute('aria-pressed',String(this.saved.has(id)))
    }
    for(const node of document.querySelectorAll<HTMLElement>('[data-read]')){
      const id=node.dataset.read!
      node.setAttribute('aria-pressed',String(id===active&&!this.collection))
      node.parentElement!.classList.toggle('pinned',id===this.paired?.id)
    }
  }
  filter(){
    const query=normal(el<HTMLInputElement>('search').value)
    const g=el<HTMLSelectElement>('group').value,a=el<HTMLSelectElement>('author').value
    const priority=this.standard
    const list=priority?this.list:this.catalog
    el('selection').innerHTML=icon(Trees)+this.listTitle
    for(const [id,verb] of [['copy','kopieren'],['download','als Text speichern']]){
      const btn=el(id)
      btn.setAttribute('aria-label',btn.title=this.listTitle+' '+verb)
    }
    this.shown=list.filter(s=>(!this.favoritesOnly||this.saved.has(s.id))&&(!g||priority||g===s.group)&&(!a||a===s.source)
      &&(!query||normal(s.id+' '+s.title+' '+s.model+' '+source(s).title+' '+groups[s.group]).includes(query)))
    el('count').innerHTML='<b>'+this.shown.length+' von '+this.catalog.length+'</b> Modellen'
    el('items').innerHTML=this.shown.length?this.shown.map(s=>`<div class="specimen"><button data-read="${s.id}" title="${s.title} · ${source(s).title}">
      <small>${s.id}</small>${swatch(s,this.catalog.length)}<span class="spec-name">${splitTitle(s)}</span></button>
      <button class="star" data-star="${s.id}" aria-label="${s.title} merken">${icon(Heart,16)}</button></div>`).join(''):
      `<div class="empty">${icon(Leaf,38)}<h3>${this.favoritesOnly&&!this.saved.size?'Noch keine Favoriten':'Keine Treffer'}</h3>
        <button class="pill" id="clear-filters">Alle anzeigen</button></div>`
    if(!this.shown.length)el('clear-filters').onclick=()=>this.resetFilters()
    el('items').scrollTop=0
    if(this.shown.length && !this.shown.includes(this.selected) && !this.collection){
      this.select(this.shown.find(s=>s!==this.paired)??this.shown[0])
    }
    this.stars()
  }
  resetFilters(){
    for(const id of ['search','group','author'])el<HTMLInputElement>(id).value=''
    this.favoritesOnly=false
    this.filter()
    if(this.collection){
      if(!this.listSize)this.collection=false
      this.update()
    }
  }
  toActive(){
    const b=el('items').querySelector<HTMLButtonElement>('[data-read="'+this.selected.id+'"]')
    b?.scrollIntoView({block:'nearest'})
  }
  select(s:Specimen){
    if(s===this.paired)this.paired=this.selected
    this.collection=false
    this.selected=s
    this.update()
  }
  next(by:number){
    if(this.collection){
      this.pageIndex=(this.pageIndex+by+this.pageCount)%this.pageCount
      this.update()
      return
    }
    // Stay on the course until the visitor chooses a non-animal item.
    const list=this.field?this.available.filter(s=>s.group==='tier'):this.available
    if(!list.length)return
    const position=list.indexOf(this.selected)
    const next=list[(position+by+list.length)%list.length]
    if(this.paired===next && list.length>2)this.select(list[(position+2*by+list.length)%list.length])
    else this.select(next)
    this.toActive()
  }
  toggle(id:string){
    if(this.saved.has(id))this.saved.delete(id)
    else this.saved.add(id)
    if(!save('natur',[...this.saved]))this.toast('Nur in dieser Sitzung gespeichert. Lade die Liste als Text herunter.')
    if(this.favoritesOnly)this.filter()
    if(this.collection&&!this.standard){
      if(!this.saved.size)this.collection=false
      this.update()
    }
    this.stars()
  }
  text(){
    return 'Marea · Meine Naturauswahl\n\n'+this.list.map(s=>s.id+' · '+s.title+' · '+source(s).title+' ('+s.model+')').join('\n')
  }
  async share(copy:boolean){
    if(!this.listSize){this.toast('Mit dem Herz merkst du dir Modelle.');return}
    const text=this.text()
    if(copy){
      try{
        await navigator.clipboard.writeText(text)
        this.toast('Auswahl kopiert')
      }catch{
        const dialog=el<HTMLDialogElement>('list')
        dialog.innerHTML='<header><h2>Auswahl kopieren</h2>'+action('close-list','Schließen',X)+'</header><textarea readonly></textarea>'
        const box=dialog.querySelector('textarea')!
        box.value=text
        el('close-list').onclick=()=>dialog.close()
        dialog.showModal()
        box.select()
      }
    }else download(new Blob([text],{type:'text/plain;charset=utf-8'}),this.standard?'marea-spielauswahl.txt':'marea-auswahl.txt')
  }
  async export(){
    const s=this.selected
    const mesh=new Mesh(s.mesh,this.stage.sun.actor)
    mesh.position.set(0,0,0)
    mesh.scale.setScalar(1)
    mesh.rotation.set(0,0,0)
    mesh.name=s.model
    mesh.userData={title:s.title,credit:source(s).title,url:source(s).url,id:s.id}
    const { GLTFExporter }=await import('three/addons/exporters/GLTFExporter.js')
    const data=await new GLTFExporter().parseAsync(mesh,{binary:true}) as ArrayBuffer
    download(new Blob([data],{type:'model/gltf-binary'}),'marea-'+s.id+'-'+s.model+'.glb')
  }
  listen(){
    const signal=this.controller.signal
    const listen=(id:string,fn:()=>void)=>{el(id).onclick=fn}
    el('search').oninput=()=>this.filter()
    el('author').onchange=()=>this.filter()
    el('group').onchange=()=>{
      if(this.standard){
        this.favoritesOnly=false
        for(const id of ['search','author'])el<HTMLInputElement>(id).value=''
      }
      this.filter()
      if(this.collection){
        this.pageIndex=0
        if(!this.listSize)this.collection=false
        this.update()
      }
    }
    listen('bookmarks',()=>{
      if(this.standard){
        this.resetFilters()
        if(this.collection)this.select(this.selected)
      }
      this.favoritesOnly=!this.favoritesOnly
      this.filter()
    })
    listen('like',()=>this.toggle(this.selected.id))
    listen('prev',()=>this.next(-1))
    listen('next',()=>this.next(1))
    listen('copy',()=>this.share(true))
    listen('download',()=>this.share(false))
    listen('model-download',()=>this.export().catch(()=>this.toast('Export fehlgeschlagen')))
    listen('selection',()=>{
      if(!this.listSize){this.toast('Tippe auf ein Herz, um deine Auswahl zusammenzustellen.');return}
      this.paired=undefined
      this.pageIndex=0
      this.collection=true
      this.stage.fit()
      this.update()
    })
    listen('compare',()=>{
      if(this.paired||this.collection){
        this.paired=undefined
        this.select(this.available.includes(this.selected)?this.selected:this.available[0])
        this.toActive()
        return
      }
      this.paired=this.selected
      if(this.available.length===1)this.resetFilters()
      this.next(1)
      this.toast('Links bleibt das erste Modell. Wähle das zweite im Katalog.')
    })
    listen('habitat',()=>this.inField(!this.field))
    listen('pause-field',()=>{
      if(!this.visit)return
      this.visit.paused=!this.visit.paused
      this.pauseIcon()
    })
    listen('larger',()=>this.zoom(1.15))
    listen('smaller',()=>this.zoom(1/1.15))
    listen('reset-view',()=>{this.camera.fit();this.update()})
    listen('turn',()=>{
      this.camera.turn=!this.camera.turn
      el('turn').setAttribute('aria-pressed',String(this.camera.turn))
    })
    el('ui').addEventListener('click',ev=>{
      const button=(ev.target as Element).closest('button')
      if(!button)return
      const {light,read,star}=button.dataset
      if(read)this.select(this.catalog[Number(read)-1])
      if(star)this.toggle(star)
      if(light!==undefined&&Number(light)!==this.light) {
        this.light=Number(light)
        const {angle,zoom,tilt,turn}=this.stage
        this.stage.dispose()
        this.stage=new Stage(this.engine,this.light)
        this.update()
        Object.assign(this.stage,{angle,zoom,tilt,turn})
        el('turn').setAttribute('aria-pressed',String(turn))
        this.resize()
      }
    },{signal})
    const canvas=this.renderer.domElement
    const fingers=new Map<number,{x:number,y:number}>()
    const gesture=()=>{
      const [a,b]=fingers.values()
      return b?{x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,span:Math.hypot(a.x-b.x,a.y-b.y)}:{...a,span:0}
    }
    canvas.addEventListener('pointerdown',ev=>{
      if(ev.button!==0||fingers.size===2)return
      fingers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
      canvas.setPointerCapture(ev.pointerId)
      this.camera.turn=false
      el('turn').setAttribute('aria-pressed','false')
    },{signal})
    canvas.addEventListener('pointermove',ev=>{
      if(!fingers.has(ev.pointerId)||!canvas.hasPointerCapture(ev.pointerId))return
      const prev=gesture()
      fingers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
      const now=gesture()
      const camera=this.camera
      camera.angle+=(now.x-prev.x)*.012*(this.collection||this.field?-1:1)
      camera.tilt=clamp(camera.tilt+(now.y-prev.y)*.007,-.009,1.31)
      if(prev.span>8&&now.span>8)this.zoom(now.span/prev.span)
    },{signal})
    for(const type of ['pointerup','pointercancel','lostpointercapture'] as const){
      canvas.addEventListener(type,ev=>fingers.delete(ev.pointerId),{signal})
    }
    window.addEventListener('blur',()=>fingers.clear(),{signal})
    canvas.addEventListener('wheel',ev=>{ev.preventDefault();this.zoom(Math.exp(-ev.deltaY*.0012))},{signal,passive:false})
    window.addEventListener('keydown',ev=>{
      if(el<HTMLDialogElement>('list').open||ev.target instanceof HTMLInputElement||ev.target instanceof HTMLSelectElement||ev.metaKey||ev.ctrlKey)return
      if(this.field&&ev.code==='Escape'&&!isFull()){ev.preventDefault();this.inField(false);return}
      if(this.field&&ev.code==='Space'&&!(ev.target instanceof HTMLButtonElement)){
        ev.preventDefault()
        if(!ev.repeat)el('pause-field').click()
        return
      }
      if(ev.key==='ArrowRight')this.next(1)
      if(ev.key==='ArrowLeft')this.next(-1)
      if(ev.key==='Escape'&&!isFull())el('leave').click()
      if(ev.code==='KeyF'&&!ev.shiftKey&&!ev.altKey&&!ev.repeat&&!ev.isComposing)this.toggle(this.selected.id)
      if(ev.key==='+')this.zoom(1.1)
      if(ev.key==='-')this.zoom(.91)
    },{signal})
  }
  zoom(amount:number){const camera=this.camera;camera.zoom=clamp(camera.zoom*amount,.61,2.7)}
  frame(t:number){
    if(t-this.last<.024&&(this.visit||!this.stage.stale))return
    this.last=t
    if(this.visit)this.visit.draw(this.renderer,t)
    else if(!this.field)this.stage.draw(this.renderer,t)
  }
  dispose(){
    clearTimeout(this.timer)
    this.controller.abort()
    this.closeField()
    this.stage.dispose()
    el('ui').replaceChildren()
    const c=this.renderer.domElement
    c.style.left=c.style.top=''
  }
}
