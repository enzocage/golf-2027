import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Caddie } from '../src/world/goat.ts'
import { behaviour, gaze, goatScale } from '../src/world/caddie/behaviour.ts'
import { footfall } from '../src/world/caddie/gait.ts'
import { idleGoat } from '../src/world/pasture.ts'

const brisa=new Caddie({actor:new T.MeshLambertMaterial()})
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const wind=new T.Vector2(2.4,-1.7)
const meadow={x:0,z:0,yaw:0,offset:0,canGraze:true,tuck:false}
const near=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,`${x} differs from ${y}`)

function place(t,action,ground=()=>0){
  brisa.root.position.set(action.x??0,0,action.z??0)
  const m=brisa.update(t,wind,action,ground)
  brisa.root.updateMatrixWorld()
  return m
}

test('Brisa has a continuous weighted neck, four separately skinned legs and five clubs',()=>{
  place(0,{})
  const joints=[],point=v()
  brisa.root.traverse(node=>{
    if(!node.isSkinnedMesh)return
    joints.push(...node.skeleton.bones)
    const w=node.geometry.attributes.skinWeight
    for(let i=0;i<w.count;i++){
      near(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i),1)
      if(i%13===0)assert.ok(Number.isFinite(node.getVertexPosition(i,point).length()))
    }
  })
  assert.equal(new Set(joints).size,15)
  assert.equal(brisa.harness.clubs.length,5)
  assert.equal(brisa.legs.length,4)
  assert.equal(brisa.face.ears.length,2)
})

test('All four hoof strikes are staggered and planted feet hold still through a forward or backward step',()=>{
  const peaks=new Set()
  for(let foot=0;foot<4;foot++){
    let lifted=0
    for(let i=0;i<1000;i++){
      const u=i/1000
      const {stride,lift}=footfall(u,foot)
      if(lift<1e-10)near(stride+u,Math.round(stride+u))
      if(lift>.9999999)peaks.add(i)
      if(lift>.001)lifted++
    }
    assert.ok(lifted>345&&lifted<500)
  }
  assert.equal(peaks.size,4)
  const plants=new Map()
  for(let i=0;i<=320;i++){
    const t=3+i*.045
    const action=idleGoat(meadow,t)
    place(t,action)
    for(const {hoof} of brisa.legs){
      const p=hoof.getWorldPosition(v())
      if(p.y>(.069+.0002)*goatScale){plants.delete(hoof);continue}
      const last=plants.get(hoof)
      if(last)near(last.x,p.x,.0005)
      plants.set(hoof,p)
    }
  }
})

test('Cleft hooves meet slopes while standing and folding, and the muzzle grazes at ground level',()=>{
  const p=v()
  function clearance(node,ground){
    let low=Infinity
    for(let i=0;i<node.geometry.attributes.position.count;i++){
      node.getVertexPosition(i,p).applyMatrix4(node.matrixWorld).divideScalar(goatScale)
      low=Math.min(low,p.y-ground(p.x,p.z))
    }
    return low
  }
  for(const a of [-.137,0,.137])for(const b of [-.097,0,.097]){
    const grade=(x,z)=>a*x+b*z
    for(let i=0;i<=10;i++){
      place(2.43+i*.06,{down:i/10},grade)
      for(const {hoof} of brisa.legs)near(clearance(hoof,grade),0,.005)
    }
    for(const t of [6.8,7.3,9.86]){
      place(t,{graze:1},grade)
      const nose=clearance(brisa.face.head,grade)
      assert.ok(nose>-.007&&nose<.035,`muzzle height ${nose}`)
      assert.ok(clearance(brisa.face.tuft,grade)>0)
    }
  }
})

test('Wind, lowered head, feeding, a startle and a quiet putt affect different joints',()=>{
  const flight={elapsed:.13,duration:6,ball:v(3,1.3,4)}
  const sample=(a,breeze=wind)=>behaviour(2.537,breeze,0,a)
  const hit=sample({flight}),putt=sample({flight,putting:true})
  assert.ok(hit.startle>putt.startle*3)
  assert.ok(hit.ear(1).distanceTo(putt.ear(1))>.1)
  assert.ok(sample({},new T.Vector2(0,19)).ear(1).distanceTo(sample({},new T.Vector2(0,-19)).ear(1))>.4)
  assert.ok(gaze(v(),0,v(3,2,-4),0).yaw>0&&gaze(v(),0,v(3,2,4),0).yaw<0)
  assert.ok(gaze(v(),0,v(3,2,-4),0).pitch>gaze(v(),0,v(3,0,-4),0).pitch)
  const chew=place(12,idleGoat(meadow,12))
  assert.ok(chew.chew>.9&&brisa.flowers.sprig.visible)
  place(17,idleGoat(meadow,17))
  assert.equal(brisa.flowers.sprig.visible,false)
  const nudge=place(.81,{event:'nudge',nuzzle:1})
  assert.ok(nudge.bleat>.9&&nudge.jaw<-.14)
  assert.ok(place(12,{down:1}).down===1)
  const calm=idleGoat(meadow,7,true)
  assert.equal(calm.graze+calm.walk+calm.step+calm.snack,0)
})

test('Replay scrubbing restores every animated matrix, the eyelids and the selected tuft',()=>{
  function pose(t){
    const flight={elapsed:t-10.91,ball:v(-.1,.33,1.4),duration:4}
    place(t,{...idleGoat(meadow,t),flight})
    const frames=[]
    brisa.root.traverse(o=>frames.push([o.visible,...o.matrixWorld.elements,...(o.morphTargetInfluences??[])]))
    for(const row of frames)assert.ok(row.slice(1).every(Number.isFinite))
    return frames
  }
  const live=pose(10.855)
  pose(14.2)
  pose(2)
  place(.93,{down:1})
  assert.deepEqual(pose(10.855),live)
})
