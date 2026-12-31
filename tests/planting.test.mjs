import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { Engine, Lie } from '../src/engine.ts'
import { planting } from '../src/world/planting.ts'

const raw=await readFile(new URL('../public/marea.wasm',import.meta.url))
const e=new Engine((await WebAssembly.instantiate(raw)).instance)
const size=JSON.parse(await readFile(new URL('../public/nature/catalog.json',import.meta.url))).length
test('Every catalog entry grows somewhere on the island, away from the cups',()=>{
  const all=new Set()
  for(let n=1;n<=18;n++){
    const h=e.hole(n), garden=planting(e,h)
    assert.ok(new Set(garden.map(p=>p.id)).size>18)
    for (const p of garden) {
      const g=e.land(n,p.x,p.z)
      assert.ok(p.id>=1 && p.id<=size && Number.isFinite(p.scale*p.x*p.y*p.z))
      all.add(p.id)
      assert.notEqual(g.lie,Lie.green)
      if(p.type==='grove' && p.z>0 && p.z<h.length)
        assert.ok(Math.abs(g.lateral)>e.width(n,p.z))
      if(p.type!=='shore'&&p.type!=='find')assert.notEqual(g.lie,Lie.water)
      assert.ok(Math.hypot(p.x,p.z)>2.7)
    }
  }
  assert.equal(all.size,size)
})

test('Position, size and species persist on return',()=>{
  const h=e.hole(3)
  assert.deepEqual(planting(e,h),planting(e,h))
})
