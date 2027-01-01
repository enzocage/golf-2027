import test from 'node:test'
import { strict as assert } from 'node:assert'
import { collections, collectionOf, firstGuest } from '../src/game/collections.ts'
import { Golfer } from '../src/world/player.ts'
import { players, playerId, opponentId } from '../src/game/players.ts'
import * as T from 'three'

test('Five new pairs alongside the nine original golfers and three island opponents',()=>{
  assert.equal(players.length,19)
  assert.equal(new Set(players.map(p=>p.name)).size,19)
  assert.equal(players.filter(p=>p.gender==='w').length,10)
  for(const name of collections){
    const pair=players.filter((_,id)=>collectionOf(id)===name)
    assert.deepEqual(pair.map(p=>p.gender),['w','m'])
  }
  assert.equal(players[firstGuest].name,'Livia')
  assert.deepEqual([1,2,3].map(l=>players[opponentId(l)].name),['Tomeu','Inés','Alma'])
  for(const sample of [-1,19,.2,null,'2','__proto__',{}])assert.equal(playerId(sample),0)
})

test('All nineteen rigs meet the ball with driver, iron and putter at the same address',()=>{
  const p=new T.Vector3(),ball=new T.Vector3(),tri=new T.Triangle()
  const actor=new T.MeshBasicMaterial()
  const faces=new Set()
  for(let id=0;id<players.length;id++){
    const g=new Golfer({actor},id)
    const head=g.head.geometry.getAttribute('position')
    faces.add(head.count+' '+Array.from(head.array.slice(0,20)))
    for(const [club,h,radius] of [[0,.118,.059],[6,.118,.059],[5,.058,.058],[10,.04,.04]]){
      const swing={club,putt:club===10,tee:h>.1,look:0}
      for(let j=0;j<=32;j++){
        g.update(j/15,{...swing,through:Math.max(0,j/16-1),back:Math.max(0,1-j/16)})
        g.root.updateMatrixWorld(true)
        assert.ok(g.stick.shaft.matrixWorld.elements.every(Number.isFinite))
      }
      g.update(1,{...swing,back:0,through:0})
      g.root.updateMatrixWorld(true)
      const m=g.stick.heads.find(o=>o.visible)
      ball.set(1,h,0)
      let min=10
      const pos=m.geometry.getAttribute('position')
      const index=m.geometry.index
      for(let k=0;k<(index?.count??pos.count);k+=3){
        const points=[tri.a,tri.b,tri.c]
        points.forEach((v,j)=>v.fromBufferAttribute(pos,index?index.getX(k+j):k+j).applyMatrix4(m.matrixWorld))
        min=Math.min(min,tri.closestPointToPoint(ball,p).distanceTo(ball))
      }
      assert.ok(Math.abs(min-radius)<.01,players[id].name+' club '+club+' offset '+min)
    }
    g.dispose()
  }
  assert.equal(faces.size,players.length)
  actor.dispose()
})
