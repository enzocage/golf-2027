import { ArrowLeft, Wind } from 'lucide'
import { el, icon, fmt } from '../ui/elements'
import { rivalBadge, rivalReel } from '../ui/duel'
import { opponentId } from './players'
import { portrait } from '../ui/players'
import { plan, rival, rivalClips } from './duel'
import { Partner } from './partner'
import { commit, course } from './progress'
import type { Round } from './round'

export class Flightmate{
  private worker=new Partner()
  private game:Round
  private later=0
  private task=''
  constructor(game:Round){this.game=game}
  dispose(){
    this.worker.cancel()
    this.task=''
    clearTimeout(this.later)
  }
  setup(delay=0){
    const game=this.game
    const p=game.record
    const d=p.duel
    const badge=el('rival')
    badge.hidden=!d
    if(!d){this.dispose();return}
    badge.innerHTML=rivalBadge(game.e,p)
    badge.onclick=()=>this.clips()
    const info=plan(game.e,p.n,d,p.weather,course(p),p.scores)
    const key=JSON.stringify(info)
    if(d.live||this.task===key)return
    this.dispose()
    this.task=key
    this.later=window.setTimeout(()=>this.worker.play(game.e,info,live=>{
      if(!game.alive||this.task!==key||p!==game.record)return
      d.live=live
      if(p.hits||p.scores.length){
        // While the ball is moving, the live actor is still at the original lie.
        // Persist the landing point just as the first save did on impact.
        const r=game.phase==='flight'&&game.shot
        const point=r?(r.relief?r.drop:r.end):p.point
        game.stored=commit({...p,point:{x:point.x,z:point.z}})
      }
      if(game.controller.signal.aborted)return
      if(game.panel.open&&el('pending-rival')){
        if(game.phase==='result'&&p.done)game.advance()
        else this.clips()
      }
    }),delay)
  }
  conditions(){
    const game=this.game
    const p=game.record
    const name=rival(p.duel!).name
    const h=game.h
    game.open('Gemeinsamer Wind',`<p>${name} spielt mit demselben Wind wie du. Nach dem ersten Schlag bleibt die Einstellung bis zum nächsten Abschlag bestehen.</p>
      <div class="tally"><strong>${icon(Wind)} ${fmt(Math.hypot(h.wx,h.wz),1)} m/s</strong> Böen ± ${fmt(h.gust*100)} %</div>
      <footer><button id="weather-ok" class="pill primary">Verstanden</button></footer>`)
    el('weather-ok').onclick=()=>game.close()
  }
  pending(){
    const g=this.game
    const d=g.record.duel!
    const name=rival(d).name
    const waiting=g.phase==='result'&&g.record.done
    g.open(waiting?(g.record.pickedUp?'Schlaglimit':'Eingelocht'):'Am Abschlag',`<div id="pending-rival">
      ${portrait(opponentId(d.skill))}<b>${name} spielt die Bahn zu Ende …</b></div>
      <footer>${waiting?'<button id="leave-round" class="pill">Startseite</button>':'<button id="back-to-round" class="pill primary">Weiterspielen</button>'}</footer>`,!waiting)
    if(waiting)el('leave-round').onclick=()=>g.home()
    else el('back-to-round').onclick=()=>g.close()
  }
  clips(){
    const g=this.game
    const p=g.record,d=p.duel
    if(!d||g.replay||g.dressing||g.drag||!(g.phase==='ready'||g.phase==='result'))return
    if(!d.live){this.pending();return}
    const clips=rivalClips(g.e,plan(g.e,p.n,d,p.weather,course(p),p.scores),d.live)
    const after=g.phase==='result'&&p.done
    g.open('Schläge von '+rival(d).name,
      rivalReel(p,clips)+'<footer><button id="back-to-round" class="pill primary">'+icon(ArrowLeft,17)+' Zurück</button></footer>',!after)
    g.panel.querySelectorAll<HTMLButtonElement>('[data-rival-film]').forEach((b,i)=>{
      b.onclick=()=>g.watch(clips[i])
    })
    el('back-to-round').onclick=()=>after?g.advance():g.close()
  }
}
