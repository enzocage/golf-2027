import test from 'node:test'
import { strict as assert } from 'node:assert'
import { MeshLambertMaterial,Vector3 as V } from 'three'
import { Animal } from '../src/nature/fauna.ts'
import { notice } from '../src/nature/creatures/attention.ts'
import { stepAt, travel } from '../src/nature/creatures/stride.ts'
import { wander,sizeOf } from '../src/world/habitats.ts'

const fur=new MeshLambertMaterial()
const up=new V(0,1,0)
const site=id=>({id,x:4,y:2,z:5,yaw:.843,shape:1,tone:.221,slope:{x:0,z:0},scale:sizeOf(id),type:'animal'})
function place(a,p,t) {
  const q=wander(p,t)
  const {x,y,z,walk,time,yaw,jump,phase,turning,stride,crab,spin,crouch,hop}=q
  a.root.position.set(x,y,z)
  a.root.scale.setScalar(p.scale/a.span)
  a.root.quaternion.setFromAxisAngle(up,yaw)
  a.animate(time,walk,phase,jump,.2,turning,travel(a.span,stride,crab,spin,crouch,hop))
  a.root.updateMatrixWorld(true)
  return q
}
test('Travel, landings and pivot steps are continuous across both halves of every cycle',()=>{
  for(let id=208;id<=234;id++){
    const p=site(id)
    let prev=wander(p,-.023),airborne=0,steps=0
    for(let i=0;i<1801;i++){
      const q=wander(p,i*.023)
      assert.ok(Math.hypot(q.x-prev.x,q.y-prev.y,q.z-prev.z)<.087,id+' travel')
      assert.ok(Math.cos(q.yaw-prev.yaw)>.982,id+' turn')
      assert.ok(q.jump>=0&&q.jump<=1.00001&&q.crouch>=0&&q.crouch<=1)
      if(q.jump>0)airborne++
      if(q.walk>.1)steps++
      prev=q
    }
    assert.equal(airborne>0,[217,218,223,232,233].includes(id),String(id))
    if(![219,230,234].includes(id))assert.ok(steps>0)
  }
})
test('During stance hooves, paws, toes and webbed feet hold their ground through a turn',()=>{
  for(const [id,key,joint,order] of [
    [208,'sheep','front13',1],[211,'cow','rear-13',2],[215,'dog','rear13',0],
    [216,'tabby','front-13',3],[221,'tortoise','fore1Toes',1],[226,'hen','leg1Foot',0],
    [228,'mallard','leg-1Foot',3],[231,'egret','leg1Foot',0]
  ]){
    const p=site(id),a=new Animal(key,fur,0),toe=a.joints.get(joint)
    let planted,walking=0,turning=0
    for(let i=0;i<901;i++){
      const q=place(a,p,i*.04)
      if(q.walk>.01)walking++
      if(q.turning>.01)turning++
      if(stepAt(q.phase,order).up>1e-10){planted=undefined;continue}
      const at=toe.getWorldPosition(new V())
      if(planted)assert.ok(at.distanceTo(planted)<.00001,key+' '+i+' '+at.distanceTo(planted))
      planted=at
    }
    assert.ok(walking>30&&turning>30)
    a.dispose()
  }
})
test('A nearby shot can catch the eye without rotating a companion or carrying it with the player',()=>{
  const flight={elapsed:1,duration:4,ball:new V(5,2,-1)}
  const base=new V(2,0,0)
  const look=notice(base,0,1,flight)
  assert.ok(look.interest>.8&&look.look>0&&look.rise>0)
  assert.equal(notice(base,Math.PI,1,flight),undefined)
  assert.equal(notice(base,0,1,{...flight,elapsed:0}),undefined)
  assert.equal(notice(base,0,1,{...flight,elapsed:5}),undefined)
  assert.equal(notice(base,0,1,{...flight,ball:new V(49,4,0)}),undefined)
  const dog=new Animal('dog',fur,0)
  const pose=focus=>{
    dog.animate(2.44,0,0,0,0,0,undefined,focus)
    dog.root.updateMatrixWorld(true)
    return dog.joints.get('nose').getWorldPosition(new V()).y
  }
  const low=pose()
  assert.ok(pose(look)>low+.267)
  assert.equal(pose(),low)
  assert.ok(dog.root.position.equals(new V()))
  assert.equal(dog.root.rotation.y,0)
  dog.dispose()
})
