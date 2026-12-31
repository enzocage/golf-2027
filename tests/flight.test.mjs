import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const bytes = await readFile(new URL('../public/marea.wasm', import.meta.url))
const { instance } = await WebAssembly.instantiate(bytes)
const api = instance.exports
api.__wasm_call_ctors?.()

test('Blood WebAssembly • calibrated carries at sea level', () => {
  for (const [club, target] of [223,212,186,175,164,153,143,134,117,92].entries()) {
    assert.equal(api.mare_carry(club), target)
    const carry = wind => api.mare_range(club, wind, 1)
    assert.ok(Math.abs(carry(0) - target) < 0.3)
    assert.ok(carry(-6) < target && carry(6) > target)
    assert.ok(carry(0) - carry(-6) > carry(6) - carry(0))
  }
})
