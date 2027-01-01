import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Engine } from '../src/engine.ts'
import { accent, insects, landmark, spatial } from '../src/game/ambience.ts'

const raw=await readFile(new URL('../public/marea.wasm',import.meta.url))
const e=new Engine((await WebAssembly.instantiate(raw)).instance)
const towards={x:1,z:0},away={x:-1,z:0}
const site=n=>landmark(e.hole(n),e.objects(n))
test('local sounds belong to the three actual sites and move with the camera',()=>{
  const heard=[]
  for(let n=1;n<=18;n++){
    const source=site(n)
    if(!source)continue
    heard.push([n,source.kind])
    const player={x:0,z:n===6?204:e.hole(n).length}
    const eye={...player,y:e.land(n,player.x,player.z).y+1.6}
    const front=spatial(source,eye,towards,7)
    const back=spatial(source,eye,away,7)
    assert.ok(front.volume>.09,'audible near '+source.kind)
    assert.equal(front.volume,back.volume)
    assert.ok(Math.abs(front.pan)>.28)
    assert.equal(front.pan,-back.pan)
    assert.equal(spatial(source,{x:0,z:0,y:e.hole(n).tee},towards,7).volume,0)
  }
  assert.deepEqual(heard,[[6,'mill'],[7,'cistern'],[16,'lamp']])
  assert.equal(spatial(site(6),{x:48,y:26,z:200},towards,0).volume,0)
  assert.equal(spatial(undefined,{x:0,y:0,z:0},towards,24).volume,0)
})
test('insects are quiet at dawn, peak inland and fall away with height and storm winds',()=>{
  const call=(n,sea=45,speed=0,altitude=3)=>insects(n,sea,speed,altitude,8)
  for(let n=1;n<=5;n++)assert.deepEqual(call(n),{cicadas:0,crickets:0})
  assert.equal(call(9).crickets,0)
  assert.ok(call(9).cicadas>call(6).cicadas)
  assert.ok(call(9).cicadas>call(9,0).cicadas)
  assert.ok(call(9).cicadas>call(9,45,24).cicadas)
  assert.ok(call(9).cicadas>call(9,45,0,50).cicadas)
  assert.ok(call(18).crickets>call(16).crickets)
  assert.equal(call(17).cicadas,0)
})
test('eight independent attack colours, including alternate putter recordings',()=>{
  const notes=Array.from({length:8},(_,i)=>accent(i))
  assert.equal(new Set(notes.map(note=>note.rate)).size,8)
  assert.ok(notes.every((note,i)=>note.soft===!(i%2)))
  assert.deepEqual(accent(8),notes[0])
})
