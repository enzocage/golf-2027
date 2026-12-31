import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Engine, FRAME, HZ, Lie, PUTTER, straight } from '../src/engine.ts'

const bytes = await readFile(new URL('../public/marea.wasm', import.meta.url))
const e = new Engine((await WebAssembly.instantiate(bytes)).instance)
const tee = { x: 0, z: 0 }

test('round trip through the browser adapter • course, collisions and deterministic trace', () => {
  let total = 0, par = 0
  for (let n = 1; n <= 18; n++) {
    const h = e.hole(n)
    total += h.length
    par += h.par
    assert.ok(e.objects(n).length >= 4)
    assert.equal(e.land(n, 0, h.length).lie, Lie.green)
    const input = straight(h.par === 3 ? 6 : 0)
    const a = e.shoot(n, tee, input)
    const b = e.shoot(n, tee, input)
    assert.ok(a.frames.every(Number.isFinite))
    assert.deepEqual(a, b)
    assert.equal(a.frames.length / FRAME, 1 + Math.round(a.time * HZ))
    assert.notEqual(e.land(n, a.drop.x, a.drop.z).lie, Lie.water)
    assert.equal(a.frames.at(-FRAME), a.end.x)
    assert.equal(a.frames.at(2 - FRAME), a.end.z)
  }
  assert.equal(total, 6100)
  assert.equal(par, 72)
})

test('relief, speed-sensitive cup and lip', () => {
  assert.ok(e.shoot(3, tee, { ...straight(9), power: 0.73 }).water)
  const p = { x: 0, z: 329 }
  assert.ok(e.shoot(1, p, { ...straight(PUTTER), power: 0.29, range: 4 }).holed)
  assert.ok(e.shoot(1, p, straight(PUTTER)).lip)
})

test('all 18 holes can be finished using only real suggestions and physics', () => {
  for (let n = 1; n <= 18; n++) {
    let point = tee, shots = 0, holed = false
    while (shots < e.hole(n).par + 6) {
      const plan = e.suggest(n, point)
      const r = e.shoot(n, point, plan, false)
      assert.equal(r.frames.length, 0)
      shots = e.strokes(n, shots, r.water)
      if (r.holed) { holed = true; break }
      point = r.relief ? r.drop : r.end
    }
    assert.ok(holed, 'Hole ' + n)
  }
})

test('clean swing, power limit and one penalty stroke', () => {
  assert.deepEqual(e.input(1,0,.23,false), {power:1, timing:0, path:0})
  assert.equal(e.input(1.2,.03,.2,false).power, 1.08)
  assert.equal(e.strokes(2, 1, true), 3)
  assert.equal(e.strokes(2, 1, false), 2)
  assert.ok(e.backswing(.9)>1)
})

test('each rival submits a legal shot to the human simulation', { timeout: 30000 }, () => {
  const values = []
  for (const level of [1,2,3]) {
    const s = e.rival(3, tee, level, 2027)
    assert.ok(s.power > 0 && s.power <= 1.08 && s.club >= 0 && s.club < 10)
    const result = e.shoot(3, tee, s)
    assert.ok(result.frames.every(Number.isFinite))
    values.push(s.power)
  }
  assert.equal(new Set(values).size, 3)
})
test('The harbour gives a free drop on safe ground, separate from a water penalty',()=>{
  for(const n of [1,18]){
    const h=e.original(n),p={x:0,z:h.length-2}
    const s=e.shoot(n,p,{...straight(8),power:.296,aim:90})
    assert.equal(s.lie,Lie.port)
    assert.equal(s.relief,true)
    assert.equal(s.water,false)
    assert.equal(s.contact,3)
    assert.equal(e.strokes(n,2,s.water),3)
    assert.ok(s.drop.x<22 && e.land(n,s.drop.x,s.drop.z).inland>=7)
    const next=e.shoot(n,s.drop,e.suggest(n,s.drop))
    assert.ok(!next.relief)
  }
  const sea=e.shoot(3,tee,{...straight(9),power:.73})
  assert.equal(sea.relief,true)
  assert.equal(e.strokes(3,0,sea.water),2)
})
