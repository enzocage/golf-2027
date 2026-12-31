import { assetURL } from './assets'
import { loadEngine } from './engine'
import { Island, rendererFor, origin, address } from './world/island'
import { v, clamp } from './world/geometry'

const renderer = rendererFor(document.querySelector('canvas')!)
const engine = await loadEngine(assetURL('marea.wasm'))
const params = new URLSearchParams(location.search)
const n = clamp(Number(params.get('loch')) || 3, 1, 18)
const island = new Island(engine, n)
const view = params.get('blick')
const h = island.h

function render() {
  const t = performance.now() * .001
  island.address(origin,0,t,address)
  if (view === 'ruine') {
    island.view(v(-23,h.tee+6,115),v(10,21,193),37)
    island.sun.focus(16,20,193,66)
  }
  if (view === 'flug') {
    island.view(v(0,h.tee+15,-13),v(0,h.tee+8,10),42)
  }
  island.draw(renderer,t)
  document.body.dataset.ready='true'
  requestAnimationFrame(render)
}

function resize(){
  renderer.setSize(innerWidth,innerHeight)
  island.resize(innerWidth,innerHeight)
}
window.addEventListener('resize',resize)
resize()
render()
