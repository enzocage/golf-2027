import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { PerspectiveCamera, Vector3 } from 'three'
import { Engine } from '../src/engine.ts'
import { chase, stance } from '../src/game/camera.ts'

const raw=await readFile(new URL('../public/marea.wasm',import.meta.url))
const e=new Engine((await WebAssembly.instantiate(raw)).instance)
const p={x:0,z:0}
const screen=v=>new Vector3(v.x,v.y,-v.z)

test('Camera stays behind the shot, opens up and closes in with no orbit',()=>{
  for(const ratio of [16/9,9/16]){
    const camera=new PerspectiveCamera(45,ratio,.04,2250)
    for(let n=1;n<=18;n++){
      const h=e.hole(n),swing=e.suggest(n,p),shot=e.shoot(n,p,swing)
      const tee=stance(e,h,p,swing.aim,false,ratio)
      const forward=new Vector3(Math.sin(swing.aim*Math.PI/180),0,Math.cos(swing.aim*Math.PI/180))
      const pin=new Vector3(0,h.pin,h.length)
      let widest=0,previous,range
      for(let j=0;j/60<=shot.time+.38;j++){
        const {from,to,ball,fov}=chase(e,h,shot,swing,j/60,ratio)
        if(!j)assert.ok(from.distanceTo(tee.from)<.001)
        assert.ok(ball.clone().sub(from).dot(forward)>1)
        assert.ok(from.y>Math.max(0,e.land(n,from.x,from.z).y))
        camera.position.copy(screen(from))
        camera.lookAt(screen(to))
        camera.fov=fov
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        const b=screen(ball).project(camera)
        const cup=screen(pin).project(camera)
        assert.ok(Math.max(Math.abs(b.x),Math.abs(b.y))<.8 && b.z<1)
        if(j>48)assert.ok(Math.max(Math.abs(cup.x),Math.abs(cup.y))<.94 && cup.z<1,'hole '+n+' frame '+j)
        if(previous)assert.ok(previous.angleTo(camera.quaternion)<.034)
        previous=camera.quaternion.clone()
        range=ball.distanceTo(from)
        widest=Math.max(widest,range)
      }
      assert.ok(widest>35 && range<widest*.78)
    }
  }
})

test('Putt inherits the exact setup and never whips around after passing the cup',()=>{
  const h=e.hole(3),start={x:0,z:h.length-1.6}
  const swing={...e.suggest(3,start,10),aim:7,range:8,power:.79}
  const shot=e.shoot(3,start,swing)
  assert.ok(shot.end.z>h.length)
  const tee=stance(e,h,start,swing.aim,true,1.77)
  for(let i=0;i<shot.time*60;i++){
    const {from,to,ball}=chase(e,h,shot,swing,i/60,1.77)
    if(i===0)assert.ok(from.distanceTo(tee.from)<.001)
    assert.ok(from.z<ball.z && to.z>from.z)
    assert.ok(from.y>h.pin && from.y<h.pin+2)
  }
})
