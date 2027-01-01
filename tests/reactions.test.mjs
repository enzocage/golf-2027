import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Box3, MeshBasicMaterial, Vector3 } from 'three'
import { Engine, Hit, PUTTER } from '../src/engine.ts'
import { players } from '../src/game/players.ts'
import { Golfer } from '../src/world/player.ts'
import { movement, followThrough, outcome, overlook, verdict } from '../src/game/moment.ts'

const e=new Engine((await WebAssembly.instantiate(readFileSync('public/marea.wasm'))).instance)
const h=e.hole(3)
const tee={x:0,z:0}
function play(power,point=tee,hits=1,before=0){
  const swing={...e.suggest(3,point),power}
  const shot=e.shoot(3,point,swing)
  return {...outcome(h,shot,swing,hits,before),shot,swing}
}

test('Real Blood traces choose a walk, lean, celebration, or a quiet nudge on the third miss',()=>{
  const ace=play(.90765625),close=play(.887),clean=play(.879)
  assert.equal(ace.mood,'ace')
  assert.equal(close.mood,'close')
  assert.equal(verdict(h,close.shot,close.swing),'Knapp vorbei')
  assert.equal(clean.mood,'walk')
  const holed=play(.599,clean.shot.end,2)
  assert.equal(holed.swing.club,PUTTER)
  assert.equal(holed.mood,'birdie')
  assert.deepEqual(outcome(h,holed.shot,holed.swing,3,2),{mood:'cup',run:0})
  assert.equal(followThrough(clean.swing,3,0,true).distance,1.98)
  assert.equal(followThrough(clean.swing,3,0,false).distance,0)
  assert.equal(followThrough(holed.swing,3,0,true).distance,0)
  let p=tee,run=0
  for(let i=0;i<3;i++){
    const miss=play(i?.35:.58,p,2*i+2,run)
    assert.equal(miss.mood,i===2?'nudge':'water')
    run=miss.run
    const {drop,end}=miss.shot
    const edge=overlook(e,h,drop,end)
    assert.ok(e.land(3,edge.base.x,edge.base.z).inland>=4)
    assert.ok(e.land(3,edge.target.x,edge.target.z).inland<0)
    assert.match(verdict(h,miss.shot,miss.swing),/^Zu kurz · (33|59) m vor dem Loch$/)
    p=drop
  }
  assert.equal(run,0)
  assert.equal(verdict(h,{...clean.shot,lateral:6},{...clean.swing,timing:-.074}),'Zu früh · 6,0 m rechts')
  assert.equal(verdict(h,{...clean.shot,contact:Hit.tree},clean.swing),'Baum getroffen')
})

test('All player rigs support four variations per reaction without clipping heads through the field',()=>{
  const actor=new MeshBasicMaterial(),box=new Box3(),pos=new Vector3()
  for(let id=0;id<players.length;id++){
    const golfer=new Golfer({actor},id)
    for(const mood of ['ace','birdie','cup','close','water','nudge','walk','watch']){
      for(let variant=0;variant<4;variant++){
        for(let i=0;i<=15;i++){
          const time=i/10
          const state=movement(mood,time,variant,variant%2?7:PUTTER)
          golfer.update(11*variant+.3*id+time,{...state,breeze:variant*8})
          golfer.root.updateMatrixWorld(true)
          assert.ok(golfer.head.getWorldPosition(pos).y>.25)
          assert.ok(golfer.stick.shaft.matrixWorld.elements.every(Number.isFinite))
          if(mood==='ace'&&i>=11)assert.ok(box.setFromObject(golfer.head,true).min.y>-.005,id+' head')
        }
      }
    }
    golfer.dispose()
  }
  actor.dispose()
})
