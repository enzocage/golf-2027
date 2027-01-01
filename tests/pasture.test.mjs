import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Engine } from '../src/engine.ts'
import { findPasture,idleGoat } from '../src/world/pasture.ts'

const e=new Engine((await WebAssembly.instantiate(await readFile('public/marea.wasm'))).instance)

test('All 18 caddie rest positions are on land, independent of aim and clear of club and cup',()=>{
  for(let n=1;n<=18;n++){
    const h=e.hole(n)
    for(const p of [{x:0,z:0},{x:0,z:h.length-1.7},{x:1.9,z:h.length+6.8}]){
      const rest=findPasture(e,h,p)
      for(let t=0;t<=60;t+=.25){
        const g=idleGoat(rest,t)
        assert.ok(Math.hypot(g.x-rest.x,g.z-rest.z)<.24)
        assert.ok(Math.hypot(g.x-p.x,g.z-p.z)>1.85)
        assert.ok(Math.hypot(g.x,g.z-h.length)>1.75)
        assert.equal(g.yaw,rest.yaw)
        assert.ok(e.land(n,g.x,g.z).inland>2.7)
      }
    }
  }
})
test('Grazing is periodic on turf, never on a putting green',()=>{
  const h=e.hole(3)
  const rest=findPasture(e,h,{x:0,z:0})
  assert.equal(idleGoat(rest,1).graze,0)
  assert.ok(idleGoat(rest,7).graze>.87)
  const green=findPasture(e,h,{x:0,z:h.length-1.9})
  assert.equal(idleGoat(green,7).graze,0)
  assert.deepEqual(idleGoat(rest,27),idleGoat(rest,1))
})
test('The caddie chooses the low side of the cup without stepping into the putting line',()=>{
  for(let n=1;n<=18;n++){
    const h=e.hole(n)
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,dx=Math.cos(a),dz=Math.sin(a)
      const p={x:dx*6,z:h.length+dz*6}
      const rest=findPasture(e,h,p)
      const low=e.land(h.n,rest.x,rest.z).y
      assert.ok(low<e.land(h.n,-rest.x,2*h.length-rest.z).y)
      assert.ok(Math.abs((rest.z-h.length)*dx-rest.x*dz)>1.95)
      assert.ok(idleGoat(rest,12).down>.8)
    }
  }
})
