import test from 'node:test'
import assert from 'node:assert/strict'
import { Stroke } from '../src/game/stroke.ts'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)

test('crossing is recovered at contact even when pointer samples arrive late in a batch',()=>{
  for(const detail of [1,3,7,30,125]){
    const s=new Stroke(321,254,1.3,1,125,'mouse')
    assert.equal(s.sample(321,379,2),undefined)
    assert.equal(s.active,true)
    let hit
    for(let i=1;i<=detail;i++){
      const u=i/detail
      const next=s.sample(321+7.5*u,379-187.5*u,2+.345*u)
      if(next){assert.equal(hit,undefined);hit=next}
    }
    near(hit.seconds,.23)
    near(hit.length,1)
    near(hit.side,.04)
    assert.equal(s.active,false)
    assert.equal(s.sample(321,100,3),undefined)
  }
})
test('holding a backswing is free, stale samples are ignored and touch filters only fine jitter',()=>{
  for(const [device,offset,expected] of [['mouse',2,.02],['touch',-2,0],['touch',8.4,.05]]){
    const s=new Stroke(0,0,1.6,4,100,device)
    s.sample(0,80,2.1)
    s.sample(0,79.7,4.2)
    assert.equal(s.sample(0,-8,3.8),undefined)
    const result=s.sample(offset,0,4.4)
    near(result.seconds,.2)
    near(result.length,.8)
    near(result.side,expected)
  }
})
test('a tap or slight controller drift cannot initiate a swing',()=>{
  for(const [device,length] of [['pad',.13],['touch',.09],['mouse',.04]]){
    const s=new Stroke(0,0,1,2,1,device)
    assert.equal(s.sample(0,length,1.2),undefined)
    assert.equal(s.active,false)
    assert.equal(s.sample(0,-.8,1.4),undefined)
  }
})
test('analog stick can cross centre or stop just inside its dead zone',()=>{
  for(const end of [-.8,.026]){
    const s=new Stroke(0,0,1.5,0,1,'pad')
    s.sample(0,.8,2.4)
    s.sample(0,.8,2.5)
    const hit=s.sample(0,end,2.5+(end<0?.42:.21))
    near(hit.seconds,.21)
    near(hit.length,.8)
    near(hit.side,0)
  }
})
