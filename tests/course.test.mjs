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
