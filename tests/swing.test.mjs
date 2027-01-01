import test from 'node:test'
import assert from 'node:assert/strict'
import { Line3 } from 'three'
import { PUTTER, straight } from '../src/engine.ts'
import { firstGuest, guests } from '../src/game/collections.ts'
import { previewBack, previewTimes, strikeDelay } from '../src/game/swing-time.ts'
import { followThrough, movement } from '../src/game/moment.ts'
import { v } from '../src/world/geometry.ts'
import { ankle, forearm, place, upperArm } from '../src/world/golf/anatomy.ts'
import { swingPose, wristOffset, setup } from '../src/world/golf/swing.ts'
import { design } from '../src/world/golf/design.ts'
import { routine } from '../src/world/golf/gestures.ts'
import { contactRadius, teeHeight, visibleBall } from '../src/world/golf/contact.ts'

const people=guests.map((_,i)=>design(i+firstGuest))
const near=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<tol,x+' != '+y)
const toToe=leg=>place(leg.ankle,leg.foot,.18,-ankle)
function shot(p,club,power=1,timing=0,grade=0,walk=false){
  const swing={...straight(club),power,timing}
  const {side,forward}=setup(p,club)
  const tee=club<2,radius=club===PUTTER?.04:.059
  const ball=v(side+.025*grade,(radius+(tee?.059:0))/p.size+.044*grade,forward-.033*grade)
  const at=t=>{
    const {state}=followThrough(swing,t,previewBack(swing,t,p.tempo),walk,p.tempo)
    return swingPose(p,t+3,{...state,tee,radius,ball})
  }
  return {at,ball,radius:radius/p.size,delay:strikeDelay(swing)}
}

test('Both hands stay on the same grip and the strike meets the ball across heights, lies and clubs',()=>{
  for(const p of people)for(let club=0;club<=PUTTER;club++)for(const grade of [-1,0,1]){
    const {at,radius,ball,delay}=shot(p,club,.97,0,grade)
    const target=ball.clone()
    const hit=at(0)
    near(hit.club.sweet.distanceTo(ball),radius)
    near(hit.club.sweet.z,ball.z-radius)
    for(const t of [-1.34,-delay,-delay*.4,0,.099,.445,.64]){
      const {club:{arms,pivot,q,length}}=at(t)
      near(length,hit.club.length)
      for(const arm of arms){
        const grip=wristOffset(arm.s).applyQuaternion(q).add(pivot)
        near(arm.wrist.distanceTo(grip),0)
      }
    }
    assert.ok(ball.equals(target))
  }
})

test('The hips start down ahead of the chest and the lead heel stays planted',()=>{
  const arcs=new Set()
  for(const p of people){
    const {at,delay}=shot(p,0)
    const start=at(-1.34),top=at(-delay),early=at(-delay*.76),hit=at(0),finish=at(.659)
    arcs.add(top.k.shoulders)
    assert.ok(top.k.waist<-.57&&top.k.shoulders<top.k.waist-.59,p.name)
    assert.ok(early.k.waist/top.k.waist<early.k.shoulders/top.k.shoulders)
    assert.ok(early.k.lag>0&&hit.k.lag<1e-7)
    assert.ok(top.f.base.z<0&&hit.f.base.z>0&&finish.f.base.z>hit.f.base.z)
    assert.ok(hit.k.waist>hit.k.shoulders&&hit.k.shoulders>0)
    assert.ok(finish.legs[0].ankle.y>ankle+.079)
    for(const pose of [top,early,hit,finish]){
      near(pose.legs[1].ankle.distanceTo(start.legs[1].ankle),0)
      near(toToe(pose.legs[0]).distanceTo(toToe(start.legs[0])),0)
    }
  }
  assert.equal(arcs.size,people.length)
})

test('A tap and an overpowered drive both stay continuous through impact, including early releases',()=>{
  const dt=.000125
  for(const p of people)for(const club of [0,5,9,10])for(const power of [.025,.12,.43,.82,1,1.08])for(const timing of [0,.16]){
    const {at}=shot(p,club,power,timing)
    const hit=at(0).club.sweet
    const before=hit.clone().sub(at(-dt).club.sweet)
    const after=at(dt).club.sweet.sub(hit)
    assert.ok(before.z>0&&after.z>0)
    assert.ok(before.distanceTo(after)<.015*before.length())
    near(before.length()/after.length(),1,.005)
    if(club===0&&power===1&&timing===0){
      for(let j=-155;j<=75;j+=5){
        const t=j/1000
        const speed=at(t+dt).club.sweet.distanceTo(at(t).club.sweet)
        assert.ok(speed<before.length()*1.01,p.name+' peak before or after impact')
      }
    }
  }
})

test('Putting rocks the shoulders in a straight plane with quiet hips, feet and head',()=>{
  for(const p of people){
    const long=shot(p,PUTTER),short=shot(p,PUTTER,.16)
    const {at}=long,hit=at(0)
    for(const t of [-1,-.38,-.24,-.05,0,.027,.1,.31,.52]){
      const pose=at(t)
      near(pose.club.sweet.x,hit.club.sweet.x)
      near(pose.k.waist,0)
      near(pose.k.shift,0)
      near(pose.f.hips.angleTo(hit.f.hips),0)
      for(const leg of pose.legs)near(leg.ankle.y,ankle)
      if(t<.04)near(pose.f.gaze.angleTo(hit.f.gaze),0)
    }
    for(const t of [-.24,.52]){
      const travel=swing=>swing.at(t).club.sweet.distanceTo(hit.club.sweet)
      assert.ok(travel(short)<travel(long)*.17)
    }
  }
})
function checkLimbs(p,pose){
  const reach=upperArm(p)+forearm(p)
  for(const a of pose.club.arms)assert.ok(a.shoulder.distanceTo(a.wrist)<reach*1.033,p.name+' arm')
  for(const leg of pose.legs)assert.ok(leg.hip.distanceTo(leg.ankle)<(p.leg-ankle)*1.033,p.name+' leg')
}

test('Joint reach, shaft clearance and recovery stay bounded throughout the whole swing',()=>{
  for(const p of people)for(const club of [0,7,10])for(const power of [.13,.64,1.08]){
    const {at}=shot(p,club,power,0,0,power>.5)
    let prev
    for(let i=-268;i<=320;i++){
      const t=i*.005
      const pose=at(t)
      const {sweet,pivot}=pose.club
      const {neck}=pose.f
      checkLimbs(p,pose)
      const shaft=new Line3(pivot,sweet)
      assert.ok(shaft.closestPointToPoint(neck,true,v()).distanceTo(neck)>.211,p.name+' head')
      assert.ok(sweet.y>.029,p.name+' floor')
      if(prev){
        const speed=sweet.distanceTo(prev.sweet)/.005
        assert.ok(speed<(t>.725?11:49),p.name+' club velocity '+speed+' at '+t)
        assert.ok(pivot.distanceTo(prev.pivot)<.076,p.name+' hands')
      }
      prev=pose.club
    }
  }
})

test('Idle gestures are distinct, and celebrations and walks respect each person’s reach',()=>{
  const greetings=new Set()
  for(const p of people){
    const pose=swingPose(p,1,{club:0,back:0,through:0,portrait:true,rest:1,putt:false,look:0,wave:1})
    checkLimbs(p,pose)
    greetings.add(pose.club.hello.target.toArray().map(x=>x.toFixed(2)).join(','))
    for(const action of ['walk','ace','cup','birdie','water','close','nudge']){
      let last
      for(let j=0;j<=150;j++){
        const frame=swingPose(p,3+j/100,movement(action,j/100,3,5))
        checkLimbs(p,frame)
        if(last)assert.ok(last.angleTo(frame.club.hello.q)<.4,p.name+' wrist flip')
        last=frame.club.hello.q
      }
    }
  }
  assert.equal(greetings.size,people.length)
})
test('The visible ball meets the face at every zoom and leaves the tee without dropping',()=>{
  for(const p of people)for(const club of [0,5,10])for(const tee of [true,false]){
    const putt=club===10
    const radius=contactRadius(putt)
    const {side,forward}=setup(p,club)
    const center=v(side,(radius+(tee?teeHeight:0))/p.size,forward)
    const contact=swingPose(p,4,{club,putt,back:0,look:0,through:0,release:1,effort:1,tee,ball:center})
    const face=contact.club.sweet.clone().multiplyScalar(p.size)
    for(const d of [1.32,4,6.1,10.2,32,89]){
      const {size,center}=visibleBall(d,putt,tee,0)
      const ball=v(side*p.size,center,forward*p.size)
      near(size,radius)
      near(face.distanceTo(ball),size)
      near(face.y,center)
      near(center,visibleBall(d,putt,tee,-.022).center)
      near(center,visibleBall(d,putt,tee,.00001).center)
      near(visibleBall(d,putt,tee,.196).size,visibleBall(d,putt,tee,.196).center)
      near(center-size,tee?teeHeight:0)
    }
  }
})

test('Reading the line and settling keep the feet still, the hands on the grip and the ball clear',()=>{
  for(const p of people)for(const club of [0,7,10]){
    const putt=club===10,tee=club===0
    const {side,forward}=setup(p,club)
    const ball=v(side,(contactRadius(putt)+(tee?teeHeight:0))/p.size,forward)
    const at=(t,attention)=>swingPose(p,t,{club,putt,tee,ball,back:0,look:0,through:0,addressTime:t,attention})
    const still=at(0,0)
    let glance=0,waggle=0
    for(let i=1;i<200;i++){
      const t=i*.035,pose=at(t,1)
      checkLimbs(p,pose)
      glance=Math.max(glance,pose.f.glance)
      waggle=Math.max(waggle,pose.f.waggle)
      const {q,pivot,arms,sweet}=pose.club
      for(const arm of arms)near(arm.wrist.distanceTo(wristOffset(arm.s).applyQuaternion(q).add(pivot)),0)
      for(let j=0;j<2;j++)near(pose.legs[j].ankle.distanceTo(still.legs[j].ankle),0)
      assert.ok(sweet.z<=still.club.sweet.z+1e-6&&sweet.y>=still.club.sweet.y-1e-6,p.name)
      assert.deepEqual(routine(p,t,0,putt),{glance:0,waggle:0})
    }
    assert.ok(glance>.5&&waggle>.14)
    assert.ok(!putt||waggle<=.161)
  }
})

test('Preview labels follow the actual takeaway, transition and finish for every tempo',()=>{
  for(const p of people)for(const club of [0,5,10]){
    const swing=straight(club)
    const {start,top,down,finish}=previewTimes(swing,p.tempo)
    const back=t=>previewBack(swing,t,p.tempo)
    const follow=t=>followThrough(swing,t,back(t),false,p.tempo).state.follow
    near(back(start),0)
    assert.ok(back(start+.05)>0)
    near(back(top),1)
    near(back(down),1)
    assert.ok(back(down+.05)<1)
    near(follow(finish),1)
    assert.ok(follow(finish-.05)<1)
  }
})
