import './ui/base.css'
import { printPortraits } from './ui/players'
import { fullscreen } from './ui/fullscreen'
import { assetURL } from './assets'
import { loadEngine } from './engine'
import { models } from './nature/models'
import { prepareWoodland } from './world/woodland'
import { rendererFor } from './world/island'
import { clamp } from './world/geometry'
import { Round, start } from './game/round'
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
  let game:Round|undefined,studio:Studio|undefined
  const route=()=>{
    sound.view(location.hash.startsWith('#natur'))
    if(location.hash.startsWith('#natur')){
      if(studio)return
      studio=new Studio(renderer,engine,catalog,()=>{location.hash=''},Number(location.hash.split('-')[1])-1||0)
    }else{
      studio?.dispose()
      studio=undefined
      if(!game)game=new Round(renderer,engine,catalog,start(n))
      else game.restoreHUD()
    }
  }
  if(query.has('natur'))location.hash='natur'
  route()
  window.addEventListener('hashchange',route)
  window.addEventListener('resize',()=>(studio??game)?.resize())
  function tick(){
    ;(studio??game)?.frame(clock())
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
