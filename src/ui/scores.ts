import { Flag, X, Check } from 'lucide'
import type { Engine } from '../engine'
import { allowed } from '../game/duel'
import { standing } from './duel'
import { card, course, routes, posted, type Progress } from '../game/progress'
import { names } from '../game/course'
import { el, icon, pad, score } from './elements'
import './scores.css'

const sum=(list:number[])=>list.reduce((a,b)=>a+b,0)
export function scorecard(e:Engine,p:Progress) {
  const list=course(p)
  const scores=card(e,p)
  const pars=list.map(n=>e.original(n).par)
  const done=scores.length
  const duel=posted(e,p)
  const match=duel&&standing(e,p)
  const lines=list.map((n,i)=>{
    const current=!p.done&&i===p.scores.length
    const c=i<done?score(scores[i]):'–'
    const result=i<done?'<span class="number '+(scores[i]<0?'under':scores[i]>0?'over':'')+'">'+(scores[i]+pars[i])+'</span>':current&&p.hits?p.hits+'*':'–'
    const credit=duel&&allowed(duel,list,n)?'<sup title="Ein Vorgabeschlag">−1</sup>':''
    const other=duel&&duel.scores[i]!==undefined?duel.scores[i]+pars[i]:'–'
    return `<tr ${current?'class="here"':''}><th scope="row"><i>${pad(n)}</i>${names[n-1]}</th><td>${pars[i]}</td><td>${result}${credit}</td><td>${duel?other:c}</td></tr>`
  })
  const table=(from:number)=>`<table>
    <thead><tr><th>Bahn</th><th>Par</th><th>${duel?'Du':'Schläge'}</th><th>${duel?match?.name:'+/−'}</th></tr></thead>
    <tbody>${lines.slice(from,from+9).join('')}</tbody></table>`
  return `<section class="scores">
    <div class="tally"><div><div class="micro">${routes[p.route]}</div>
      <strong>${done} von ${list.length} Loch</strong></div>
      <div><div class="micro">Schläge</div><strong>${sum(pars.slice(0,done))+sum(scores)}</strong></div>
      <div><div class="micro">Score</div><strong>${score(sum(scores))}</strong></div></div>
    ${match&&duel?`<div class="comparison"><b>${match.text}</b>
      <span>${duel.format==='match'?'Lochspiel · '+match.won+' zu '+match.lost:'Zählspiel · '+(sum(pars.slice(0,match.played))+match.own-match.credit)+' zu '+(sum(pars.slice(0,match.played))+match.other)}</span></div>
      ${duel.allowance?'<small>−1 markiert deine Vorgabe. Angerechnet wurden '+match.credit+' von '+duel.allowance+'.</small>':''}`:''}
    <div class="score-rows">${table(0)}${list.length>9?table(9):''}</div>
    ${!p.done&&p.hits?'<small>* Die offene Bahn zählt erst am Ende des Lochs.</small>':''}
    </section>`
}

export function showCard(panel:HTMLDialogElement,e:Engine,p:Progress,close:()=>void){
  panel.innerHTML=`<header><h2>Scorekarte</h2><button class="round" id="close" aria-label="Schließen">${icon(X)}</button></header>`+
    scorecard(e,p)+'<footer><button class="pill primary" id="return">'+icon(Check,17)+' Zurück</button></footer>'
  panel.showModal()
  el('close').onclick=el('return').onclick=close
  panel.scrollTop=0
}

export function summary(e:Engine,p:Progress){
  const done=card(e,p)
  return `<div class="tally short-summary">
    <div><div class="micro">${routes[p.route]}</div><strong>${icon(Flag,17)} ${done.length} von ${course(p).length} Loch</strong></div>
    <div><div class="micro">Score</div><strong>${score(sum(done))}</strong></div></div>`
}
