import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { Engine } from '../src/engine.ts'
import { start,itinerary,card,advance,recover,finished,validate,commit,resume,recent } from '../src/game/progress.ts'
import { forecast } from '../src/game/weather.ts'

const raw=await readFile(new URL('../public/marea.wasm',import.meta.url))
const e=new Engine((await WebAssembly.instantiate(raw)).instance)
const wind={mode:'custom',bearing:147,speed:14,gust:.29}

test('Each route finishes on the expected tee and counts strokes once',()=>{
  assert.deepEqual(itinerary('short'),[3,8,16])
  for(const [route,n,end,count] of [['short',1,16,3],['full',16,18,18],['out',1,9,9],['back',3,18,9],['practice',9,9,1],['open',17,16,18]]){
    let game=start(route,n,wind)
    for(let i=0;i<count;i++){
      assert.equal(finished(game),false)
      assert.throws(()=>advance(e,game))
      game.hits=e.original(game.n).par-1
      game.done=true
      game=validate(e,JSON.parse(JSON.stringify(game)))
      assert.equal(card(e,game).length,i+1)
      assert.equal(card(e,game).reduce((a,b)=>a+b),-i-1)
      if(i<count-1)game=advance(e,game)
    }
    assert.equal(game.n,end)
    assert.ok(finished(game))
    assert.throws(()=>advance(e,game))
  }
})

test('Playback from saved inputs reproduces frame data without changing the new wind',()=>{
  const game=start('out',1,wind)
  const {n,point}=game
  e.climate(n,forecast(e.original(n),wind))
  const swing=e.suggest(n,point)
  const last={n,point,swing,wind:e.hole(n),at:1.75,number:1,player:3}
  const shot=e.shoot(n,point,swing)
  e.climate(n)
  const next=validate(e,JSON.parse(JSON.stringify({...game,hits:1,last,point:shot.end})))
  assert.deepEqual(recover(e,next.last).shot,shot)
  assert.deepEqual(e.hole(n),e.original(n))
  assert.equal(next.last.player,3)
  assert.ok(JSON.stringify(next).length<1200)
})

test('Invalid and legacy saves, score limits and fallback storage',()=>{
  const old={n:1,hits:2,scores:[-2,1],point:{x:1,z:2}}
  assert.equal(validate(e,old).first,17)
  for(const invalid of [{n:-3},{n:19},{hits:882},{point:{x:NaN,z:1}},{scores:[-9]},{scores:Array(19).fill(0)},{v:1,route:'__proto__',first:17}])
    assert.equal(validate(e,{...old,...invalid}),undefined)
  const p={...start(),hits:3}
  assert.equal(commit(p),false)
  assert.deepEqual(resume(e),{...p,last:undefined})
  const over={...start('practice',12),hits:8,done:true}
  commit(over)
  assert.equal(resume(e),undefined)
  assert.equal(recent(e).n,12)
})
