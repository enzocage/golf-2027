import test from 'node:test'
import { strict as assert } from 'node:assert'
import { TrackBag } from '../src/game/playlist.ts'
import { defaults } from '../src/game/options.ts'

test('Music uses 20% initial volume and never repeats adjacent songs when possible',()=>{
  assert.equal(defaults.music,.2)
  for(const n of [1,2,3,11]){
    const bag=new TrackBag()
    let last=-1
    for(let j=0;j<20;j++){
      const used=new Set()
      for(let i=0;i<n;i++){
        const chosen=bag.next(n)
        if(n>1)assert.notEqual(chosen,last)
        assert.ok(chosen>=0&&chosen<n)
        assert.ok(!used.has(chosen))
        used.add(chosen)
        last=chosen
      }
    }
  }
})
