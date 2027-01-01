import './ui/base.css'
import { printPortraits } from './ui/players'
import { fullscreen } from './ui/fullscreen'
import { assetURL } from './assets'
import { loadEngine } from './engine'
import { models } from './nature/models'
import { prepareWoodland } from './world/woodland'
import { rendererFor } from './world/island'
import { clamp } from './world/geometry'
import { Round } from './game/round'
import { Home } from './ui/home'
import { start, type Progress } from './game/progress'
import { Studio } from './nature/studio'
import { el, clock } from './ui/elements'
import { sound } from './game/sound'

async function boot() {
  fullscreen()
  printPortraits()
  sound.install()
  const renderer=rendererFor(el<HTMLCanvasElement>('island'))
  const [engine,catalog]=await Promise.all([loadEngine(assetURL('marea.wasm')),models(),prepareWoodland()])
  const query=new URLSearchParams(location.search)
  const n=clamp(Math.trunc(Number(query.get('loch'))||3),1,18)
  let game:Round|undefined,home:Home|undefined,studio:Studio|undefined
  const quick=query.has('loch')||query.has('quick')||location.hash==='#quick'
  function title(){
    game?.dispose()
    game=undefined
    home=new Home(renderer,engine,catalog,play)
  }
  function play(progress:Progress){
    const existing=home?.s.h.n===progress.n?home.s:undefined
    home?.dispose(!!existing)
    home=undefined
    game=new Round(renderer,engine,catalog,progress,title,existing)
  }
  const route=()=>{
    if(location.hash.startsWith('#natur')){
      studio?.dispose()
      if(home?.visit||home?.dressing||game&&(game.replay||game.dressing||game.drag||game.phase!=='ready')){
        location.hash=''
        return
      }
      const current=home??game
      current?.controller.abort()
      current?.panel.close()
      sound.view(true)
      const mode=location.hash==='#natur-standard'?'standard':location.hash.endsWith('-ort')?'field':'model'
      studio=new Studio(renderer,engine,catalog,()=>{location.hash=''},Number(location.hash.split('-')[1])-1||0,
        game?'Zum Golfplatz':'Startseite',mode)
    }else{
      const current=home??game
      if(!studio&&current)return
      studio?.dispose()
      studio=undefined
      sound.view(false)
      if(current)current.restoreHUD()
      else if(quick)play(start('open',n))
      else title()
    }
  }
  if(query.has('natur')&&!location.hash.startsWith('#natur'))history.replaceState(null,'','#natur')
  route()
  window.addEventListener('hashchange',route)
  window.addEventListener('resize',()=>(studio??game??home)?.resize())
  function tick(){
    ;(studio??game??home)?.frame(clock())
    requestAnimationFrame(tick)
  }
  tick()
  document.body.dataset.ready='true'
  el('splash').remove()
}
boot().catch(err=>{
  console.error(err)
  el('splash').innerHTML='<h2>Marea konnte nicht starten</h2><p>Aktiviere WebGL 2 und lade die Seite erneut.</p>'
})
