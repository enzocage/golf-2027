import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { PerspectiveCamera, Vector3 } from 'three'
import { Engine } from '../src/engine.ts'
import { trace } from '../src/game/camera.ts'
import { lens, lenses, neutral, orbit } from '../src/game/director.ts'

const raw=await readFile(new URL('../public/marea.wasm',import.meta.url))
const e=new Engine((await WebAssembly.instantiate(raw)).instance)
const screen=v=>new Vector3(v.x,v.y,-v.z)

test('All replay paths hold the ball on screen, even for a short putt and in portrait',()=>{
  let failed=0
  for(const ratio of [16/9,9/16]){
    const camera=new PerspectiveCamera(45,ratio,.04,2250)
    for(let n=1;n<=18;n++){
      const h=e.hole(n)
      for(const p of [{x:0,z:0},{x:0,z:h.length-1.6}]){
        const swing=e.suggest(n,p),shot=e.shoot(n,p,swing)
        const film={shot,swing,wind:h,n,at:0,number:1}
        for(let id=0;id<lenses.length;id++){
          for(let j=0;j<=32;j++){
            const t=shot.time*j/32
            const ball=trace(shot,t)
            const f=lens(e,h,film,t,ratio,id)
            const {from,to,fov}=orbit(e,h,ball,f,neutral())
            assert.ok(from.y>Math.max(0,e.land(n,from.x,from.z).y))
            camera.position.copy(screen(from))
            camera.lookAt(screen(to))
            camera.fov=fov
            camera.updateProjectionMatrix()
            camera.updateMatrixWorld()
            const b=screen(ball).project(camera)
            if(!(Math.max(Math.abs(b.x),Math.abs(b.y))<.97 && b.z<1)){
              if(failed<10)console.log({n,id,j,p,ratio,b})
              failed++
            }
          }
        }
      }
    }
  }
  assert.equal(failed,0)
})
