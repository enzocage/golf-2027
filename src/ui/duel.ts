import { ChevronRight, Handshake, Play, Repeat2, Trophy, UserRound } from 'lucide'
import type { Engine } from '../engine'
import { allowed, levels, rival, standings, style, type Rules } from '../game/duel'
import { opponentId,players } from '../game/players'
import { clubs, names, total } from '../game/course'
import { card, course, posted, type Progress } from '../game/progress'
import type { ReplayData } from '../game/director'
import { distance, el, icon, fmt, pad } from './elements'
import { portrait } from './players'
import './duel.css'

export function challenge(){
  return `<section class="challenge" id="challenge">
    <div class="lineup" role="group" aria-label="Mit wem spielst du?">
      <button data-level="0"><span>${icon(UserRound,26)}</span>Solo</button>
      ${[1,2,3].map(level=>`<button data-level="${level}">${portrait(opponentId(level))}<b>${players[opponentId(level)].name}</b><small>${levels[level]}</small></button>`).join('')}
    </div>
    <div id="rules">
      <p class="footnote" id="style"></p>
      <div class="tabs"><button data-format="strokes">${icon(Trophy,17)} Zählspiel</button><button data-format="match">${icon(Handshake,17)} Lochspiel</button></div>
      <label id="credit">Deine Vorgabe<input type="range" min="0" max="18" id="allowance" step="1"><output id="strokes"></output></label>
      <small id="duel-note"></small>
    </div>
  </section>`
}

export function competition(panel:HTMLDialogElement,r:Rules){
  let list:number[]=[]
  const update=()=>{
    el('rules').hidden=!r.skill
    const input=el<HTMLInputElement>('allowance')
    input.max=String(list.length)
    input.value=String(r.allowance)
    el('strokes').textContent=r.allowance+(r.allowance===1?' Schlag':' Schläge')
    const bonus=list.filter(n=>allowed(r,list,n))
    el('duel-note').textContent=(r.format==='match'?'Mehr gewonnene Löcher entscheiden.':'Die wenigsten Schläge gewinnen.')+
      (bonus.length?(bonus.length===1?' Ein Schlag frei auf Bahn ':' Je ein Schlag frei auf Bahn ')+bonus.map(n=>pad(n)).join(', ')+'.':' Ihr spielt ohne Vorgabe.')
    el('style').textContent=style[r.skill]
    panel.querySelectorAll<HTMLButtonElement>('.lineup button').forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===r.skill))
    })
    panel.querySelectorAll<HTMLButtonElement>('[data-format]').forEach(b=>{
      b.setAttribute('aria-pressed',String(r.format===b.dataset.format))
    })
  }
  panel.querySelectorAll<HTMLButtonElement>('.lineup button').forEach((b,i)=>{
    b.onclick=()=>{r.skill=i;update()}
  })
  panel.querySelectorAll<HTMLButtonElement>('[data-format]').forEach(b=>{
    b.onclick=()=>{r.format=b.dataset.format==='match'?'match':'strokes';update()}
  })
  el<HTMLInputElement>('allowance').oninput=e=>{
    r.allowance=+(e.target as HTMLInputElement).value
    update()
  }
  return (selected:number[])=>{
    list=selected
    el('challenge').hidden=list.length===1
    if(list.length>1)r.allowance=Math.min(list.length,r.allowance)
    update()
  }
}

export function standing(e:Engine,p:Progress){
  const r=posted(e,p)!
  const stat=standings(r,course(p),card(e,p))
  const {diff}=stat
  const name=rival(r).name
  const complete=stat.played===course(p).length
  const winner=diff===0?'Gleichstand':complete?(diff>0?'Du gewinnst':name+' gewinnt'):(diff>0?'Du führst':name+' führt')
  const unit=r.format==='match'?(Math.abs(diff)===1?'Loch':'Löchern'):Math.abs(diff)===1?'Schlag':'Schlägen'
  return {...stat,name,unit,
    text:diff===0?winner:winner+' mit '+Math.abs(diff)+' '+unit,
    title:diff===0?'Unentschieden':diff>0?'Du gewinnst!':name+' gewinnt'}
}

export function rivalBadge(e:Engine,p:Progress){
  const d=p.duel!
  const {name,played,text}=standing(e,p)
  const bonus=allowed(d,course(p),p.n)
  return portrait(opponentId(d.skill))+`<span><b>${name}</b> · ${levels[d.skill]}<small>${played?text:d.format==='match'?'Lochspiel':'Zählspiel'}${bonus?' · −1':''}</small></span>`+
    icon(ChevronRight,17)
}

export function rivalReel(p:Progress,clips:ReplayData[]){
  const d=p.duel!
  const name=rival(d).name
  return `<div class="rival-inning">
    <p>Loch ${pad(p.n)} · ${names[p.n-1]} · ${levels[d.skill]}</p>
    <div class="rival-takes">
      ${clips.map(({number,shot,swing},i)=>{
        const how=shot.holed?'Im Loch':shot.water?'Wasser · +1':shot.relief?'Hafen · Freier Drop':distance(Math.hypot(shot.end.x-shot.frames[0],shot.end.z-shot.frames[2]))
        return `<button data-rival-film="${i}"><strong>${number}</strong><span>${clubs[swing.club]}<small>${fmt(swing.power*100)} %${swing.curve?' · '+(swing.curve>0?'Fade':'Draw'):''}</small></span>
          <b>${how}</b> ${icon(Play,17)}</button>`
      }).join('')}
    </div>
    <small>Jeder Schlag von ${name} ist im Replay mit allen Kameras verfügbar.</small>
  </div>`
}
export function duelResult(e:Engine,p:Progress){
  const d=p.duel!
  if(!d.live)return ''
  const {name,text}=standing(e,p)
  const bonus=allowed(d,course(p),p.n)
  const net=p.hits-bonus
  const other=d.live.hits
  const verdict=other===net?'Geteilt':other>net?'Du gewinnst das Loch':name+' gewinnt das Loch'
  return `<button class="rival-line" id="opponent-shot">${portrait(opponentId(d.skill))}
    <span><b>${name} · ${other===e.original(p.n).par+6?'Schlaglimit':total(other,e.original(p.n).par)}</b><small>${other} ${other===1?'Schlag':'Schläge'} · Replay ansehen</small></span>
    ${icon(Repeat2)}</button>
    <div class="verdict"><b>${d.format==='match'?verdict:text}</b>
      <span>${bonus?'1 Vorgabeschlag · '+net+' netto':d.format==='match'?text:''}</span></div>`
}
