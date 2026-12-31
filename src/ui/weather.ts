import { Sun, Navigation2, Wind, Check, Compass } from 'lucide'
import type { Hole } from '../engine'
import { asCustom, forecast, force, direction, windNames, type Weather } from '../game/weather'
import { el, fmt, icon } from './elements'
import './weather.css'

const presets=[['Flaute',0,0],['Brise',4,.1],['Frisch',9,.18],['Stark',14,.24],['Sturm',22,.28]] as const
const slider=(key:string,name:string,max:number,step:number)=>
  `<label class="weather-slider">${name}<output id="${key}-text"></output>
    <input id="${key}" aria-label="${name}" type="range" min="0" max="${max}" step="${step}"></label>`

export function weatherPanel(){
  return `<div id="weather">
    <div class="forecast">
      <div class="sunseal">${icon(Sun,34)}</div>
      <div><small>Sonnig</small><h3 id="breeze-name"></h3></div>
      <b id="beaufort"></b>
    </div>
    <div class="tabs">
      <button id="native">${icon(Sun,17)} Inseltag</button>
      <button id="custom">${icon(Wind,17)} Eigener Wind</button>
    </div>
    <div id="presets">${presets.map(([label],i)=>`<button data-weather="${i}">${label}</button>`).join('')}</div>
    ${slider('speed','Windstärke',24,.1)}
    <div class="compass-row">
      <div id="rose" role="group" aria-label="Windrichtung per Klick">
        <span id="needle">${icon(Navigation2,31)}</span>
        ${Array.from({length:8},(_,i)=>`<button style="--bearing:${i*45}deg" data-wind="${i*45}" aria-label="${direction(i*45)}" title="${direction(i*45)}"></button>`).join('')}
      </div>
      <div>${slider('bearing','Richtung',359,1)}<span id="bearing-name"></span></div>
    </div>
    ${slider('gust','Böen',45,1)}
    <p id="weather-help"></p>
    <footer><span>${icon(Compass,16)} 0° zum Loch</span>
      <button id="weather-ok" class="pill primary">${icon(Check,18)} Fertig</button>
    </footer>
  </div>`
}
export function bindWeather(h:Hole,weather:Weather,apply:(w:Weather)=>void,done:()=>void){
  const button=(id:string)=>el<HTMLButtonElement>(id)
  const input=(id:string)=>el<HTMLInputElement>(id)
  let config={...weather}
  const manual=()=>config.mode==='course'?asCustom(h):{...config}
  const paint=()=>{
    const auto=config.mode==='course'
    const {speed,bearing,gust}=manual()
    button('native').setAttribute('aria-pressed',String(auto))
    button('custom').setAttribute('aria-pressed',String(!auto))
    const bft=force(speed)
    el('breeze-name').textContent=windNames[bft]
    el('beaufort').textContent=bft+' Bft'
    el('bearing-name').textContent=speed?direction(bearing):'Windstill'
    input('speed').value=String(speed)
    input('bearing').value=String(bearing)
    input('gust').value=String(Math.round(gust*100))
    el('speed-text').textContent=fmt(speed,1)+' m/s'
    el('bearing-text').textContent=bearing+'°'
    el('gust-text').textContent=gust?'± '+fmt(gust*100)+' %':'Aus'
    el('needle').style.transform='rotate('+bearing+'deg)'
    el('rose').classList.toggle('still',!speed)
    el('weather-help').textContent=auto?'Der Morgen ist ruhig. An den Klippen frischt der Wind auf, am Abend lässt er nach.':
      speed===0?'Absolute Windstille auf allen Bahnen. Nur die Dünung bewegt das Meer.':
      'Auf allen Bahnen · '+fmt(speed*3.6)+' km/h'+(gust?' · Böen bis ca. '+fmt((1+gust)*speed,1)+' m/s':' · gleichmäßig')
    el('presets').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!auto&&speed===presets[i][1])))
    el('rose').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(bearing===i*45)))
  }
  const set=(w:Weather)=>{
    config={...w}
    paint()
    apply(config)
  }
  button('native').onclick=()=>set({...config,mode:'course'})
  button('custom').onclick=()=>set(manual())
  el('presets').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
    const [,speed,gust]=presets[i]
    set({...manual(),speed,gust})
  })
  for(const key of ['speed','bearing','gust'] as const){
    const range=input(key)
    range.oninput=()=>set({...manual(),[key]:Number(range.value)/(key==='gust'?100:1)})
  }
  const rose=el('rose')
  const pointing=(ev:PointerEvent)=>{
    const r=rose.getBoundingClientRect()
    const x=ev.clientX-r.left-r.width/2,y=r.top+r.height/2-ev.clientY
    if(Math.hypot(x,y)<7)return
    const bearing=Math.round(Math.atan2(x,y)*180/Math.PI+360)%360
    set({...manual(),bearing})
  }
  rose.onpointerdown=ev=>{
    if((ev.target as HTMLElement).closest('button'))return
    rose.setPointerCapture(ev.pointerId)
    pointing(ev)
  }
  rose.onpointermove=ev=>{if(rose.hasPointerCapture(ev.pointerId))pointing(ev)}
  rose.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>set({...manual(),bearing:i*45}))
  button('weather-ok').onclick=done
  paint()
}
export function windText(h:Hole,config:Weather){
  const {wx,wz}=forecast(h,config)
  const s=Math.hypot(wx,wz)
  return config.mode==='course'?'Inseltag':windNames[force(s)]+' · '+fmt(s,1)+' m/s'
}
