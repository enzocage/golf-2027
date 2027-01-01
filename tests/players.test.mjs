import test from 'node:test'
import { strict as assert } from 'node:assert'
import { collections, collectionOf, firstGuest } from '../src/game/collections.ts'
import { Golfer } from '../src/world/player.ts'
import { players, playerId, opponentId } from '../src/game/players.ts'
import * as T from 'three'
import { readFile } from 'node:fs/promises'
import { Engine, Lie, PUTTER, straight } from '../src/engine.ts'
import { followThrough } from '../src/game/moment.ts'
import { contactRadius, teeHeight } from '../src/world/golf/contact.ts'
import { joints } from '../src/world/golf/anatomy.ts'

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

// Test the triangles used for rendering, including their parent transforms.
function distanceToFace(mesh,center){
  const pos=mesh.geometry.getAttribute('position'),index=mesh.geometry.index
  const p=new T.Vector3(),tri=new T.Triangle()
  const corners=[tri.a,tri.b,tri.c]
  let min=Infinity
  for(let k=0;k<(index?.count??pos.count);k+=3){
    for(let i=0;i<3;i++)corners[i].fromBufferAttribute(pos,index?index.getX(k+i):k+i).applyMatrix4(mesh.matrixWorld)
    min=Math.min(min,tri.closestPointToPoint(center,p).distanceTo(center))
  }
  return min
}

test('All nineteen rigs meet the ball with driver, iron and putter at the same address',()=>{
  const ball=new T.Vector3()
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
      const min=distanceToFace(m,ball)
      assert.ok(Math.abs(min-radius)<.01,players[id].name+' club '+club+' offset '+min)
    }
    g.dispose()
  }
  assert.equal(faces.size,players.length)
  actor.dispose()
})
test('The ten skinned bodies keep valid joint weights and make contact on actual island slopes',async()=>{
  const bytes=await readFile(new URL('../public/marea.wasm',import.meta.url))
  const e=new Engine((await WebAssembly.instantiate(bytes)).instance)
  const actor=new T.MeshBasicMaterial(),island=new T.Group()
  island.scale.z=-1
  const up=new T.Vector3(0,1,0)
  const lies=[]
  for(let n=1;n<=18;n++){
    const {length}=e.hole(n)
    const along=[0,length*.35,length*.74,length-2]
    for(const z of along){
      const x=e.route(n,z)
      const {y,lie}=e.land(n,x,z)
      if(lie===Lie.water)continue
      const club=lie===Lie.tee?0:lie===Lie.green?PUTTER:z<length*.5?5:9
      lies.push({n,x,y,z,club,lie})
    }
  }
  assert.equal(new Set(lies.map(l=>l.club)).size,4)
  assert.equal(new Set(lies.map(l=>l.n)).size,18)
  for(let id=firstGuest;id<players.length;id++){
    const g=new Golfer({actor},id)
    const name=players[id].name
    island.add(g.root)
    const body=g.root.children.find(node=>node.isSkinnedMesh)
    assert.deepEqual(body.skeleton.bones.map(b=>b.name),joints)
    const {skinWeight:w,skinIndex:b,position}=body.geometry.attributes
    assert.equal(w.count,position.count)
    assert.equal(b.count,position.count)
    for(let i=0;i<w.count;i++){
      let total=0
      for(let j=0;j<4;j++){
        const portion=w.getComponent(i,j),joint=b.getComponent(i,j)
        assert.ok(portion>=0&&portion<=1&&joint<joints.length,name)
        total+=portion
      }
      assert.ok(Math.abs(total-1)<1e-6,name+' unnormalised vertex '+i)
    }
    for(const {n,x,y,z,club,lie} of lies){
      const yaw=n*.49,idle=g.stance(club)
      const foot=g.root.position.set(-idle.side,0,-idle.forward).applyAxisAngle(up,yaw)
      foot.x+=x;foot.z+=z
      foot.y=e.land(n,foot.x,foot.z).y
      const grade=e.slope(n,foot.x,foot.z)
      g.root.quaternion.setFromUnitVectors(up,new T.Vector3(-grade.x,1,-grade.z).normalize())
        .multiply(new T.Quaternion().setFromAxisAngle(up,yaw))
      const tee=lie===Lie.tee,radius=contactRadius(club===PUTTER)
      const center=new T.Vector3(x,y+radius+(tee?teeHeight:0),z)
      const ball=g.root.worldToLocal(island.localToWorld(center.clone()))
      const {state}=followThrough(straight(club),0,0,false,g.tempo)
      g.update(1.34,{...state,ball,radius,tee})
      island.updateMatrixWorld(true)
      const mesh=g.stick.heads.find(h=>h.visible)
      const gap=distanceToFace(mesh,island.localToWorld(center))-radius
      assert.ok(Math.abs(gap)<.002,name+' hole '+n+' club '+club+' gap '+gap)
    }
    g.dispose()
  }
  actor.dispose()
})
