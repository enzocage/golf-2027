import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Engine,straight,PUTTER } from '../src/engine.ts'
import { forecast,force,validWeather,insel } from '../src/game/weather.ts'

const e=new Engine((await WebAssembly.instantiate(await readFile('public/marea.wasm'))).instance)
const tee={x:0,z:0}
function set(n,speed,bearing=90,gust=0){
  const w=forecast(e.original(n),{mode:'custom',speed,bearing,gust})
  e.climate(n,w)
  return w
}
test('An island day respects all original winds, manual calm overrides every one',()=>{
  for(let n=1;n<=18;n++){
    const original=e.original(n)
    const result=e.shoot(n,tee,straight())
    set(n,0,180,.45)
    assert.deepEqual(e.air(e.hole(n),4),{x:0,z:0})
    e.climate(n,forecast(original,insel))
    assert.deepEqual(e.hole(n),original)
    assert.deepEqual(e.shoot(n,tee,straight()),result)
  }
})
test('Steady side wind increases drift, reverses direction and never rolls a putt',()=>{
  const putt={...straight(PUTTER),power:.37,range:4}
  const p={x:.25,z:164}
  set(7,0)
  const still=e.shoot(7,p,putt)
  let last=0
  for(const s of [.1,2.4,6,9,14,18,21.6,24]){
    set(12,s)
    const right=e.shoot(12,tee,straight(6))
    assert.ok(right.lateral>last)
    last=right.lateral
    set(12,s,270)
    assert.ok(e.shoot(12,tee,straight(6)).lateral<0)
    set(7,s,0,.4)
    assert.deepEqual(e.shoot(7,p,putt),still)
  }
})
test('With gusts, the preview is exact, with finite positions at every heading and strength',()=>{
  for(let n=1;n<=18;n++)for(const a of [0,45,90,135,180,225,270,315]){
    const w=set(n,24,a,.45)
    assert.deepEqual(e.air(w,0),{x:w.wx,z:w.wz})
    const s=e.suggest(n,tee)
    const r=e.shoot(n,tee,s)
    const q=e.air(w,1.9)
    assert.ok(Math.hypot(q.x,q.z)>12)
    assert.ok(r.frames.every(Number.isFinite))
    assert.deepEqual(e.shoot(n,tee,s),r)
  }
  assert.equal(force(0),0)
  assert.equal(force(23),9)
  assert.equal(validWeather({speed:680,gust:3}).speed,24)
  assert.equal(validWeather({speed:NaN,bearing:NaN}).bearing,insel.bearing)
})
