import test from 'node:test'
import { strict as assert } from 'node:assert'
import { MeshLambertMaterial,Vector3 } from 'three'
import { Animal } from '../src/nature/fauna.ts'
import { pond } from '../src/nature/creatures/pond.ts'
import { tide } from '../src/nature/creatures/tide.ts'
import { neighbours } from '../src/nature/creatures/neighbours.ts'
import { grazing } from '../src/nature/creatures/pasture.ts'

const fur=new MeshLambertMaterial()
const characters=[...tide,...pond,...grazing,...neighbours]
test('Each creature keeps the same joints, normalised bone influences and finite geometry at all three distances',()=>{
  for(const name of characters){
    const a=new Animal(name,fur)
    const skeleton=a.mesh.skeleton
    let count=Infinity
    for(const tier of [2,1,0]){
      a.detail(tier)
      const g=a.mesh.geometry
      const {skinIndex:ids,skinWeight:weights,position}=g.attributes
      assert.equal(a.mesh.skeleton,skeleton)
      assert.ok(g.index.count<count,name+' '+tier)
      count=g.index.count
      assert.equal(ids.count,position.count)
      assert.equal(weights.count,position.count)
      for(const field of Object.values(g.attributes))assert.ok(field.array.every(Number.isFinite),name)
      assert.ok(ids.array.every(id=>id<skeleton.bones.length),name)
      for(let i=0;i<weights.count;i++){
        const w=i*4,t=weights.array
        assert.ok(Math.abs(t[w]+t[w+1]+t[w+2]+t[w+3]-1)<.00001,name)
      }
      a.animate(1.7,.74,2.1,.54,.8)
      a.root.updateMatrixWorld(true)
      assert.ok(skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),name)
    }
    a.dispose()
  }
})
test('Stepping and ear flicks rewind without a jump when the replay revisits an animal',()=>{
  for(const name of characters){
    const a=new Animal(name,fur,1)
    const sample=t=>{
      a.animate(t,.83,t*5.42,.37,.45,.32)
      a.root.updateMatrixWorld(true)
      return a.mesh.skeleton.bones.flatMap(j=>j.matrixWorld.toArray())
    }
    const first=sample(4.14)
    assert.notDeepEqual(first,sample(18.86))
    assert.deepEqual(first,sample(4.14))
    a.dispose()
  }
})
test('Planted hooves remain on the turf throughout a grazing cycle',()=>{
  for(const name of grazing){
    const a=new Animal(name,fur,1)
    const toes=[...a.joints].filter(([key])=>/^(front|rear)-?13$/.test(key))
    assert.equal(toes.length,4)
    const g=a.mesh.geometry,ids=g.attributes.skinIndex,p=g.attributes.position
    const feet=new Set(toes.map(([,j])=>a.mesh.skeleton.bones.indexOf(j)))
    const ground=[]
    for(let i=0;i<p.count;i++)if(feet.has(ids.getX(i))&&p.getY(i)<.00001)ground.push(i)
    assert.ok(ground.length>=20)
    const q=new Vector3()
    for(let t=0;t<6;t+=.19){
      a.animate(t)
      a.root.updateMatrixWorld(true)
      for(const i of ground)assert.ok(Math.abs(a.mesh.getVertexPosition(i,q).y)<.0001,name)
    }
    a.dispose()
  }
})
test('Noses, jaws and the dog’s tongue stay above the turf during a sniff',()=>{
  const point=new Vector3()
  for(const name of neighbours){
    if(name==='squirrel')continue
    const a=new Animal(name,fur,1)
    const {mesh}=a,ids=mesh.geometry.attributes.skinIndex
    const samples=[]
    for(let i=0;i<ids.count;i+=3)if(['head','nose','jaw','tongue'].includes(mesh.skeleton.bones[ids.getX(i)].name))samples.push(i)
    let low=Infinity
    for(let t=0;t<27.1;t+=.166){
      a.animate(t)
      a.root.updateMatrixWorld(true)
      for(const i of samples)low=Math.min(low,mesh.getVertexPosition(i,point).y)
    }
    assert.ok(low>=-.002&&low<.051,name+' '+low)
    a.dispose()
  }
})
test('The tortoise retreats, the frog calls, a claw closes and the swallowtail relaxes after landing',()=>{
  const shell=new Animal('tortoise',fur,1)
  const frog=new Animal('tree-frog',fur,1)
  const crab=new Animal('shore-crab',fur,1)
  const wing=new Animal('swallowtail',fur,1)
  function read(a,t,bone,f,rest=0){
    a.animate(t,0,0,0,0,rest)
    a.root.updateMatrixWorld(true)
    return f(a.joints.get(bone))
  }
  const face=j=>j.getWorldPosition(new Vector3()).x
  assert.ok(read(shell,6,'head',face)<read(shell,0,'head',face)-.11)
  const samples=(a,key,f,rest=0)=>Array.from({length:97},(_,i)=>read(a,2.4+i/32,key,f,rest))
  const span=s=>Math.max(...s)-Math.min(...s)
  assert.ok(span(samples(frog,'pouch',j=>j.scale.y))>.27)
  assert.ok(span(samples(crab,'thumb1',j=>j.rotation.x))>.45)
  const active=span(samples(wing,'fore1',j=>j.rotation.x))
  const landed=span(samples(wing,'fore1',j=>j.rotation.x,1))
  assert.ok(landed>0&&active>landed)
  for(const a of [shell,crab,frog,wing])a.dispose()
})
