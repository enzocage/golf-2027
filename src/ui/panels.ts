import { Bird, HandHeart, Check, ChevronDown, Flag, Gamepad2, Maximize, MoveVertical, Music, Navigation2, Volume2, X } from 'lucide'
import notices from '../../docs/HINWEISE.txt?raw'
import { el, icon } from './elements'
import { preferences, keep, type Options } from '../game/options'

const assists=[
  ['guide','Ziellinie'],['grid','Gefällepunkte'],['pin','Fahnenmarker'],
  ['forecast','Landekreis & Ausrollen'],['recommendation','Kraftempfehlung'],
  ['tutorials','Steuerungshinweise'],['reactions','Reaktionen nach dem Schlag'],['captions','Klanghinweise'],['reducedMotion','Ruhige Kamera'],
] as const
import { levels as sound } from './mixer'

function select(key:keyof Options,tag:string,choices:Record<string,string>) {
  return `<label class="choice"><span>${tag}</span><div class="select"><select data-set="${key}" aria-label="${tag}">${Object.entries(choices).map(([v,name])=>
    `<option value="${v}" ${String(preferences[key])===v?'selected':''}>${name}</option>`).join('')}</select>${icon(ChevronDown,16)}</div></label>`
}

export function settings(panel:HTMLDialogElement,done:()=>void,change:(key:string)=>void,audio=false){
  function show(tab:string){
    const game=tab==='spiel'
    panel.innerHTML=`<header><h2>Einstellungen</h2><button class="round" id="done" aria-label="Schließen">${icon(X)}</button></header>
      <div class="tabs">${[['spiel','Spiel',Flag],['hilfen','Hilfen',Navigation2],['klang','Klang',Volume2]].map(([k,name,node])=>
      `<button data-tab="${k}" aria-pressed="${tab===k}">${icon(node as typeof Flag,17)}${name}</button>`).join('')}</div>
      <div class="option-set">${game?[
        select('turn','Schwung',{'both':'Geste & 3×','tap':'Nur Drei-Klick','drag':'Nur Geste'}),
        select('touch','Touch-Ansicht',{'auto':'Automatisch','gestures':'Gesten','buttons':'Mit Tasten'}),
        select('pace','Drei-Klick-Tempo',{'1':'Normal','0.78':'Entspannt','0.56':'Langsam'}),
        select('stick','Schwung-Stick',{'right':'Rechts','left':'Links'}),
        '<label class="choice"><span>Vollbild beim Start</span><input type="checkbox" class="switch" data-set="fullscreen" '+(preferences.fullscreen?'checked':'')+'></label>',
        select('quality','Grafik',{'auto':'Automatisch','full':'Hoch','mid':'Ausgewogen','light':'Sparsam'}),
      ].join(''):tab==='hilfen'?assists.map(([key,name])=>`<label class="choice"><span>${name}</span><input type="checkbox" class="switch" data-set="${key}" ${preferences[key]?'checked':''}></label>`).join(''):
        '<label class="choice"><span>Stummschalten</span><input type="checkbox" class="switch" data-set="muted" '+(preferences.muted?'checked':'')+'></label>'+
        sound.map(([key,label])=>`<label class="choice"><span>${label}</span><input type="range" min="0" max="1" step=".01" data-set="${key}" value="${preferences[key]}"><output>${Math.round(preferences[key]*100)} %</output></label>`).join('')}
      </div>
      <footer><button class="pill primary" id="opt-finish">${icon(Check,19)} Fertig</button></footer>`
    panel.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab!))
    panel.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-set]').forEach(input=>{
      input.oninput=()=>{
        const key=input.dataset.set as keyof Options
        const current=preferences[key]
        const value=typeof current==='boolean'?(input as HTMLInputElement).checked:typeof current==='number'?Number(input.value):input.value
        Object.assign(preferences,{[key]:value})
        const out=input.parentElement?.querySelector('output')
        if(out)out.textContent=Math.round(Number(value)*100)+' %'
        keep()
        change(key)
      }
    })
    el('done').onclick=el('opt-finish').onclick=done
  }
  show(audio?'klang':'spiel')
}

export function instructions(){
  const item=(iconNode:typeof Flag,title:string,text:string)=>`<div class="explain"><div>${icon(iconNode,22)}</div><p><b>${title}</b><br/>${text}</p></div>`
  return item(MoveVertical,'Touch','Seitlich wischen zielt. Zum Schlagen ziehst du nach unten und durch den Startpunkt zurück. Zwei Finger drehen und zoomen die Kamera. Tippe auf den Schläger für die Auswahl. Doppeltippen öffnet den Möwenblick.')+
    item(Navigation2,'Zielen','A / D oder links und rechts. Wechsle den Schläger mit W / S oder dem Mausrad. R setzt die Empfehlung zurück.')+
    item(Maximize,'Vollbild','Mit F oder dem Vollbildsymbol wechselst du die Ansicht. Im Naturatelier drückst du Umschalt + F. Unter Einstellungen → Spiel kannst du den automatischen Start ausschalten.')+
    item(HandHeart,'Brisa besuchen','Tippe auf der Startseite auf Brisa oder drücke B. Ziehe zum Drehen, tippe zum Kraulen auf den Kopf und wechsle mit der Lupe oder Z in die Nahansicht.')+
    item(Bird,'Möwenblick','Mit V steigen und landen. Tippe von oben auf die Bahn für Ziel und Kraftvorschlag. Mit dem Mausrad zoomst du.')+
    item(MoveVertical,'Eine Geste','Halte in der Bildmitte gedrückt, ziehe nach unten und schwinge in etwa einer Viertelsekunde gerade durch den Startpunkt zurück.')+
    item(Flag,'Oder drei Klicks','Drücke 3× Leertaste, A am Gamepad oder die gelbe Taste. Zuerst startest du, dann wählst du die Kraft. Triff beim dritten Klick die Mitte. Über 100 % halbiert sich das Zeitfenster.')+
    item(Gamepad2,'Gamepad','Links zielen, rechts schwingen. LB / RB wechseln den Schläger. Y öffnet den Möwenblick, B bricht ab, Start öffnet das Menü. Im Menü mit ↑ und ↓ wählen, mit ← und → ändern und mit A bestätigen.')+
    item(Gamepad2,'Replay mit Gamepad','X öffnet das Replay. LB / RB wechseln die Perspektive, der linke Stick dreht die Kamera, LT / RT zoomen. Mit A pausieren, mit ← und → spulen. ↑ und ↓ ändern das Tempo. Y setzt die Kamera zurück. B beendet das Replay.')+
    item(Music,'Den Platz lesen','Gelbe Punkte zeigen die Vorschau. Auf dem Grün fließen helle Punkte bergab. Wasser kostet einen Extraschlag. Bei sechs über Par endet die Bahn.')+
    '<details class="credits"><summary>Quellen und Lizenzen</summary><pre tabindex="0">'+
    notices.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</pre></details>'
}
