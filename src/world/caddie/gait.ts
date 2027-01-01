import * as T from 'three'
import { clamp, smooth, v } from '../geometry.ts'
import { hinge, ori, place } from '../golf/anatomy.ts'
import type { Vec } from '../golf/sculpt.ts'
import { hoofRings, type leg } from './body.ts'
import type { Mood } from './behaviour.ts'

export type Ground=(x:number,z:number)=>number
export const level=()=>0
export type Limb=ReturnType<typeof leg>

// Four overlapping swings. Offsetting a planted hoof by the distance
// already travelled keeps it fixed in world space even as she backs up.
export function footfall(steps:number,order:number){
  const u=steps-Math.floor(steps)
  const start=order*.192,span=.424
  const p=clamp((u-start)/span,0,1)
  return {stride:smooth(p,0,1)-u,lift:Math.sin(p*Math.PI)**2}
}
// Support of the two elliptic claws against the local ground plane. This
// matters when the toes rotate backwards as she tucks her legs under her.
function support(q:T.Quaternion,dx:number,dz:number){
  const n=v(-dx,1,-dz).applyQuaternion(q.clone().invert())
  let base=0
  for(const [y,d,r,x,z] of hoofRings){
    base=Math.max(base,-x*n.x-y*n.y+Math.abs(z*n.z)+Math.hypot(n.x*d,n.z*r))
  }
  return Math.max(.041,base-.001)
}
export function stance(leg:Limb,m:Mood,ground:Ground){
  const {s,front,centers}=leg
  const {down,graze,stamp}=m
  const order=(front?1:0)+(s<0?2:0)
  const {stride,lift}=footfall(m.steps,order)
  const ready=front&&s<0?stamp:0
  const travel=m.stride*stride
  const reach=front?smooth(graze,s<0?.42:.02,s<0?.82:.492):0
  const spread=Math.sin(Math.PI*reach)
  const free=lift*clamp(m.stride*3.1,0,1)
  const x=centers[3].x+(front?1:-1)*s*.019+travel+.088*s*reach+
    .027*ready+down*(front?.022:.242)
  const z=s*((front?.111:.114)+.013*reach+down*(front?.029:.041))
  const groundY=ground(x,z)
  const dx=ground(x+.036,z)-groundY,dz=ground(x,z+.036)-groundY
  const pitch=clamp(Math.atan2(dx,.036),-.46,.46)
  const roll=clamp(-Math.atan2(dz,.036),-.33,.33)
  const q=ori(roll-s*.044*down,-s*(.092+.127*down),
    pitch-.37*free-.27*ready-.16*spread+(front?-2.01:.88)*down,'YXZ')
  const height=support(q,dx/.036,dz/.036)+.069*free+.085*ready+.044*spread
  const heel=v(x,height+groundY,z)
  return {heel,q,lift:free,groundY}
}

const vertical=v(0,-1,0)
function segment(bone:T.Bone,from:Vec,to:Vec,bindA:Vec,bindB:Vec){
  const bind=bindB.clone().sub(bindA),dir=to.clone().sub(from)
  // Work in the segment's own basis. Only length scales, even on a
  // diagonal hock, so both ends coincide with the adjoining segments.
  const length=dir.length()/bind.length()
  const into=new T.Quaternion().setFromUnitVectors(bind.normalize(),vertical)
  const out=new T.Quaternion().setFromUnitVectors(vertical,dir.normalize())
  bone.matrixAutoUpdate=false
  bone.matrix.compose(from,out,v(1,length,1)).multiply(new T.Matrix4().makeRotationFromQuaternion(into))
  bone.matrixWorldNeedsUpdate=true
}
export function poseLeg(leg:Limb,m:Mood,ground:Ground,frame:T.Quaternion,center:Vec){
  const {front,s,bones,centers,hoof}=leg
  const {heel,q,lift}=stance(leg,m,ground)
  const start=place(center,frame,centers[0].x,centers[0].y-.54,s*(front?.092:.105))
  const {down}=m
  const free=lift
  const bend=front?1:-1
  const upper=start.clone().lerp(heel,front?.331:.306)
  upper.x-=bend*(front?.033:.062)
  upper.z+=s*.019
  // Folding legs gather beneath the belly, not inside the ground.
  upper.lerp(v(start.x+(front?-.037:.15),heel.y+.061,s*(front?.145:.139)),down)
  const dir=v(bend,.054,s*.109)
  const a=front?.17:.209,b=front?.155:.164
  const joint=hinge(upper,heel,dir,a,b)
  joint.lerp(v(heel.x+(front?.147:-.188),heel.y+.017,s*.163),down)
  joint.x+=bend*.017*free
  for(const [i,p] of [start,upper,joint].entries()){
    segment(bones[i],p,i===0?upper:i===1?joint:heel,centers[i],centers[i+1])
  }
  hoof.position.copy(heel)
  hoof.quaternion.copy(q)
  return {heel,start,upper,joint}
}

export function backbone(m:Mood,ground:Ground){
  const height=(x:number,z:number)=>clamp(ground(x,z),-.19,.19)
  const front=height(.26,0),rear=height(-.26,0)
  const side=(height(0,.116)-height(0,-.116))/.232
  const grade=clamp(Math.atan2(front-rear,.52),-.25,.25)
  const tilt=clamp(-Math.atan(side),-.207,.207)
  const center=v(0,.54+(front+rear)*.5,0).add(m.shift)
  const frame=ori(m.rollBody+tilt,.022*m.sway,m.pitch+grade)
  return {center,frame,grade,tilt}
}

// The muzzle must stop at the actual grass even on a sloping tee.
export function grazePoint(face:T.Quaternion,anchor:Vec,length:number,ground:Ground,sniff:number){
  const muzzle=v(.268,-.129,0).applyQuaternion(face)
  const forward=v(1,0,0).applyQuaternion(face).setY(0).normalize()
  const result=anchor.clone().addScaledVector(forward,length*.79)
  for(let i=0;i<3;i++){
    const floor=ground(result.x+muzzle.x,result.z+muzzle.z)
    const depth=clamp(anchor.y+muzzle.y-floor-.014-.013*sniff,-.8*length,length*.914)
    result.copy(anchor).addScaledVector(forward,Math.sqrt(length*length-depth*depth))
    result.y-=depth
  }
  return result
}
