import './ui/base.css'
import { assetURL } from './assets'
import { loadEngine } from './engine'
import { models } from './nature/models'
import { prepareWoodland } from './world/woodland'
import { rendererFor } from './world/island'
import { clamp } from './world/geometry'
import { Round, start } from './game/round'
import { el, clock } from './ui/elements'

async function boot() {
  const renderer=rendererFor(el<HTMLCanvasElement>('island'))
  const [engine,catalog]=await Promise.all([loadEngine(assetURL('marea.wasm')),models(),prepareWoodland()])
  const query=new URLSearchParams(location.search)
  const n=clamp(Math.trunc(Number(query.get('loch'))||3),1,18)
  const game=new Round(renderer,engine,catalog,start(n))
  window.addEventListener('resize',()=>game.resize())
  function tick(){
    game.frame(clock())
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
