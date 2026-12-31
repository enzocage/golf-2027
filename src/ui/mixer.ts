import { Music, Wind, Flag, Waves, SkipForward, FolderOpen, VolumeX, Volume2, X } from 'lucide'
import { keep, preferences } from '../game/options'
import { sound } from '../game/sound'
import { el, icon } from './elements'

export const levels=[['wind','Wind',Wind],['ambient','Hintergrund',Waves],['music','Musik',Music],['effects','Spielgeräusche',Flag]] as const

export function audioControls(){
  return `<button id="audio" class="round" title="Lautstärke" aria-label="Lautstärke" aria-expanded="false" aria-controls="music-box">${icon(Volume2,19)}</button>`
}
export function mixer(){
  return `<aside id="music-box" class="paper" role="region" aria-label="Lautstärke" hidden>
      <header><h3>Lautstärke</h3><button id="mute"></button>
        <button id="mix-close" title="Schließen" aria-label="Schließen">${icon(X,18)}</button>
      </header>
      ${levels.map(([key,name,glyph])=>`<label>${icon(glyph,16)}<span>${name}</span><input id="${key}-level" type="range" min="0" max="100" step="1" aria-label="${name}"><output id="${key==='music'?'percentage':key+'-percent'}"></output></label>`).join('')}
      <footer>${icon(Music,17)}<span id="track-name"></span>
        <button id="skip" title="Nächster Titel" aria-label="Nächster Titel">${icon(SkipForward,17)}</button>
        <button id="load-tracks" title="Eigene MP3s hinzufügen" aria-label="Eigene MP3s hinzufügen">${icon(FolderOpen,18)}</button>
        <input type="file" id="mp3-files" multiple accept="audio/mpeg,.mp3" hidden>
      </footer>
    </aside>`
}

export function syncAudio(){
  const button=el('audio')
  if(!button)return
  button.innerHTML=icon(preferences.muted?VolumeX:Volume2,19)
  button.setAttribute('aria-expanded',String(!el('music-box').hidden))
  const mute=el('mute')
  mute.innerHTML=icon(preferences.muted?VolumeX:Volume2,17)+(preferences.muted?'Ton an':'Stumm')
  mute.setAttribute('aria-pressed',String(preferences.muted))
  mute.title=preferences.muted?'Ton wieder einschalten':'Alle Kanäle stummschalten'
  for(const [key] of levels){
    const value=Math.round(preferences[key]*100)
    const input=el<HTMLInputElement>(key+'-level')
    input.value=String(value)
    input.setAttribute('aria-valuetext',value+' Prozent')
    input.nextElementSibling!.textContent=value+' %'
  }
  el('track-name').textContent=sound.playlist.title
  el('skip').hidden=sound.playlist.items<2
}

export function bindAudio(signal:AbortSignal){
  const box=el('music-box')
  const show=(open:boolean)=>{
    box.hidden=!open
    syncAudio()
  }
  el('audio').onclick=()=>{sound.unlock();show(!!box.hidden)}
  el('mix-close').onclick=()=>{show(false);el('audio').focus()}
  el('mute').onclick=()=>{
    preferences.muted=!preferences.muted
    sound.unlock()
    keep()
    sound.volume()
    syncAudio()
  }
  window.addEventListener('pointerdown',e=>{
    if(!box.hidden && !(e.target as Element)?.closest('#music-box,#audio'))show(false)
  },{signal})
  window.addEventListener('keydown',e=>{
    if(box.hidden)return
    if(e.code==='Escape'){
      e.preventDefault()
      e.stopImmediatePropagation()
      show(false)
      el('audio').focus()
    }else if(box.contains(e.target as Node))e.stopImmediatePropagation()
  },{signal,capture:true})
  window.addEventListener('marea-music',syncAudio,{signal})
  window.addEventListener('marea-sound',syncAudio,{signal})
  for(const [key] of levels){
    const input=el<HTMLInputElement>(key+'-level')
    input.oninput=()=>{
      preferences[key]=Number(input.value)/100
      keep()
      sound.volume()
      syncAudio()
    }
  }
  el('skip').onclick=()=>sound.playlist.begin()
  const files=el<HTMLInputElement>('mp3-files')
  el('load-tracks').onclick=()=>files.click()
  files.onchange=()=>{
    if(files.files?.length)sound.playlist.add(files.files)
    files.value=''
  }
  syncAudio()
}
