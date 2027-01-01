import test from 'node:test'
import { strict as assert } from 'node:assert'
import { TrackBag } from '../src/game/playlist.ts'
import songs from '../src/game/music.json' with { type:'json' }
import { defaults } from '../src/game/options.ts'

test('Mediterranean Solitude opens a fresh session once and the rest of the cycle stays unique',()=>{
  assert.equal(songs[0].title,'Mediterranean Solitude')
  assert.equal(new Set(songs.map(t=>t.file)).size,songs.length)
  for(const opener of [0,2,songs.length-1]){
    const bag=new TrackBag(opener)
    assert.equal(bag.next(0),-1)
    const cycle=()=>songs.map(()=>bag.next(songs.length))
    const first=cycle(), second=cycle()
    assert.equal(first[0],opener)
    assert.equal(new Set(first).size,songs.length)
    assert.equal(new Set(second).size,songs.length)
    assert.notEqual(first.at(-1),second[0])
  }
})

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
