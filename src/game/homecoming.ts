import { ArrowRight, NotebookText } from 'lucide'
import type { Engine } from '../engine'
import type { Island } from '../world/island'
import { clamp, lerp, v } from '../world/geometry'
import { icon, score } from '../ui/elements'
import { fullButton } from '../ui/fullscreen'
import { names } from './course'
import { card, course, type Progress } from './progress'
import { standing } from '../ui/duel'
import { sound } from './sound'
import { preferences } from './options'
import '../ui/homecoming.css'

export function postcard(e:Engine,p:Progress,next?:number){
  const count=card(e,p).reduce((a,b)=>a+b,0)
  const list=course(p).slice(0,p.scores.length+1)
  const shots=list.reduce((par,n)=>par+e.original(n).par,count)
  const occasion=p.duel?standing(e,p).text:list.length>1?list.length+' Loch':'Loch 18'
  return `<section id="keepsake">
    <div><h2>Zurück im Hafen</h2>
      <p>${occasion} · ${shots} ${shots===1?'Schlag':'Schläge'} (${score(count)})</p></div>
    <div class="flex">${fullButton('port-screen')}
      <button id="quay-next" class="pill primary">${next?'Weiter · '+names[next-1]+icon(ArrowRight,18):icon(NotebookText,18)+'Scorekarte'}</button>
    </div></section>`
}

// The harbour is part of the actual course. Follow the quay into a portrait
// of the three friends. Leave enough space beneath their feet for the card.
export function arrive(s:Island,elapsed:number){
  const aspect=s.camera.aspect
  const portrait=clamp(1/aspect-1,0,1.42)
  const k=preferences.reducedMotion?1:clamp(elapsed/5.65,0,1)
  const far=(1-k)**2
  const a=preferences.reducedMotion?0:Math.sin(elapsed*.29)
  const z=s.h.length
  const scale=Math.max(1,1.15/aspect, .58/(aspect*aspect))
  const back=lerp(5.58,31.8,far)*Math.sqrt(scale)
  const angle=.13+far*.95+.118*a
  const x=59.43+Math.cos(angle)*back
  const y=lerp(3.54,8.52,far)+.48*portrait
  const dist=Math.sin(angle)*back
  const to=v(59.43-1.11*far,lerp(2.83,4,far)-.31*portrait,z-.28-3.63*far)
  const fov=37.6+10.5*portrait+6*far
  s.shelter.copy(to)
  s.sun.focus(54,4,z-6,32)
  s.view(v(x,y,z-dist),to,fov)
  sound.update(90,1,s.sun.wind)
}
