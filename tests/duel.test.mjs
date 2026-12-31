import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { Engine } from '../src/engine.ts'
import { allowed, createDuel, difficulty, plan, playRival, rivalClips, standings } from '../src/game/duel.ts'
import { start, advance, card, course, posted, finished, validate } from '../src/game/progress.ts'
import { forecast, insel } from '../src/game/weather.ts'

const raw=await readFile(new URL('../public/marea.wasm',import.meta.url))
const e=new Engine((await WebAssembly.instantiate(raw)).instance)
const rules={skill:2,format:'match',allowance:1}
function play(info){
  const game=playRival(e,info)
  let step
  do step=game.next()
  while(!step.done)
  return step.value
}

test('Allowance is visible and totals correctly on every itinerary',()=>{
  assert.equal(new Set(difficulty).size,18)
  for(const name of ['short','full','back','out','open']){
    const list=course(start(name))
    for(let allowance=0;allowance<=list.length;allowance++){
      const count=list.reduce((s,n)=>s+allowed({...rules,allowance},list,n),0)
      assert.equal(count,allowance)
    }
  }
  const route=[3,8,16]
  assert.deepEqual(route.map(n=>allowed(rules,route,n)),[0,0,1])
  const data={...createDuel(rules,7),scores:[2,-1,0]}
  const own=[0,3,0]
  assert.equal(standings(data,route,own).diff,1)
  assert.equal(standings({...data,format:'strokes'},route,own).diff,-1)
  assert.equal(standings(data,route,own.slice(0,2)).diff,0)
  assert.equal(standings(data,route,[]).credit,0)
})

test('All island opponents use real shots in equal gusts, penalties, saves and replays',()=>{
  const wind={mode:'custom',speed:14,bearing:137,gust:.29}
  for(const skill of [1,2,3]){
    const p=start('short',1,wind,{...rules,skill})
    const d=p.duel
    d.seed=101827
    const info=plan(e,p.n,d,wind,course(p),p.scores)
    const native=e.hole(3)
    const live=d.live=play(info)
    assert.deepEqual(e.hole(3),native)
    const films=rivalClips(e,info,live)
    e.climate(3,forecast(native,wind))
    let point={x:0,z:0},hits=0
    for(const {shot,swing,number} of films){
      assert.equal(number,hits+1)
      assert.deepEqual(e.shoot(3,point,swing),shot)
      point=shot.water?shot.drop:shot.end
      hits=e.strokes(3,hits,shot.water)
    }
    assert.ok(films.at(-1).shot.holed||hits===9)
    assert.equal(hits,live.hits)
    p.hits=3
    p.done=true
    const copy=validate(e,JSON.parse(JSON.stringify(p)))
    assert.deepEqual(copy.duel,d)
    assert.equal(posted(e,copy).scores[0],hits-3)
    const next=advance(e,copy)
    assert.equal(next.n,8)
    assert.equal(next.duel.live,undefined)
    assert.equal(next.duel.scores.length,1)
    assert.equal(next.duel.scores[0],hits-3)
    assert.equal(next.duel.seed,d.seed)
    assert.equal(finished(next),false)
    assert.deepEqual(card(e,next),[0])
    e.climate(3)
  }
})

test('Planning is deterministic, locked until both players finish, and has no hidden boost',()=>{
  const p=start('short',1,insel,{...rules,skill:3})
  const d=p.duel
  d.seed=3917
  const info=plan(e,p.n,d,insel,course(p),p.scores)
  assert.deepEqual(play(info),play(info))
  p.hits=1;p.done=true
  assert.throws(()=>advance(e,p))
  assert.equal(validate(e,{...p,duel:{...d,seed:NaN}}),undefined)
  assert.equal(validate(e,{...p,duel:{...d,format:'invalid'}}),undefined)
  assert.equal(validate(e,{...p,duel:{...d,allowance:99}}),undefined)
  assert.equal(validate(e,{...p,duel:{...d,scores:[0]}}),undefined)
  assert.equal(validate(e,{...p,duel:{...d,live:{swings:[],hits:1}}}).duel.live,undefined)
  d.scores=[0]
  assert.equal(plan(e,8,d,insel,course(p),[-1]).trailing,true)
  assert.equal(plan(e,8,d,insel,course(p),[0]).trailing,false)
  assert.equal(plan(e,8,{...d,skill:2},insel,course(p),[-1]).trailing,false)
})
