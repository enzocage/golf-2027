import * as T from 'three'
import { clamp, lerp, v } from '../geometry.ts'
import type { Design } from './design.ts'
import type { Vec } from './sculpt.ts'

export const joints=[
  'hip','ribs','chest','neck','hem','trailHip','trailKnee','leadHip','leadKnee',
  'trailShoulder','trailElbow','leadShoulder','leadElbow',
] as const
export const hip=0,ribs=1,chest=2,neck=3,hem=4
export const thigh=(side:number)=>side<0?5:7
export const sleeve=(side:number)=>side<0?9:11
export const ankle=.086
export const hipSpacing=(p:Design)=>p.hip*.522
export const kneeAt=(p:Design)=>lerp(ankle,p.leg,.493)
export const upperArm=(p:Design)=>p.arm*.488
export const forearm=(p:Design)=>p.arm*.453
export const shoulderAt=(p:Design,s:number)=>v(.008,p.high,s*p.shoulder)
export const ori=(pitch=0,yaw=0,roll=0,order:T.EulerOrder='XZY')=>
  new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,order))
export const place=(center:Vec,q:T.Quaternion,x=0,y=0,z=0)=>v(x,y,z).applyQuaternion(q).add(center)

/** End points in the neutral pattern-making pose. Bones are posed in
 * character space so the grips and planted feet can both act as targets. */
export function bindPose(p:Design){
  const anchors=[v(0,p.leg,0),v(0,lerp(p.leg,p.high,.49),0),v(0,p.high,0),
    v(0,p.neck,0),v(0,p.leg,0)]
  for(const s of [-1,1]){
    const center=hipSpacing(p)*s
    anchors.push(v(0,p.leg,center),v(0,kneeAt(p),center))
  }
  for(const s of [-1,1])anchors.push(shoulderAt(p,s),shoulderAt(p,s).sub(v(0,upperArm(p),0)))
  return anchors
}

export function skin(geometry:T.BufferGeometry,material:T.Material,p:Design){
  const mesh=new T.SkinnedMesh(geometry,material)
  const bones=bindPose(p).map((pivot,i)=>{
    const bone=new T.Bone()
    bone.name=joints[i]
    bone.position.copy(pivot)
    mesh.add(bone)
    return bone
  })
  mesh.bind(new T.Skeleton(bones))
  mesh.castShadow=mesh.receiveShadow=true
  // The bind-pose AABB excludes an extended arm and overhead finishes.
  mesh.boundingSphere=new T.Sphere(v(0,1,0),1.81)
  return mesh
}

/** Analytic, pole-controlled two-bone solution. Project the preferred
 * bend into the plane perpendicular to the actual reach. The small
 * residual flex prevents the elbow from snapping past straight. */
export function hinge(start:Vec,end:Vec,pole:Vec,proximal:number,distal:number){
  const dir=end.clone().sub(start),d=Math.max(.0001,dir.length())
  dir.multiplyScalar(1/d)
  const flex=pole.clone().addScaledVector(dir,-pole.dot(dir))
  if(flex.lengthSq()<1e-8)flex.crossVectors(dir,Math.abs(dir.y)>.9?v(0,0,1):v(0,1,0))
  const span=clamp(d,Math.abs(proximal-distal)+.0001,proximal+distal-.00045)
  const reach=(proximal**2-distal**2+span**2)/(2*span)
  const bend=Math.sqrt(Math.max(0,proximal**2-reach**2))
  return start.clone().addScaledVector(dir,reach*d/span).addScaledVector(flex.normalize(),bend)
}

/** Parallel-transport the upper limb frame over the elbow/knee.
 * Even as a forearm passes vertical, the sleeve keeps its orientation. */
export function poseLimb(bones:T.Bone[],index:number,start:Vec,mid:Vec,end:Vec,
    first:number,second:number,frame:T.Quaternion){
  const upper=bones[index],lower=bones[index+1]
  const u=mid.clone().sub(start),d=end.clone().sub(mid)
  upper.position.copy(start)
  lower.position.copy(mid)
  upper.scale.y=u.length()/first
  lower.scale.y=d.length()/second
  u.normalize();d.normalize()
  upper.quaternion.setFromUnitVectors(v(0,-1).applyQuaternion(frame),u).multiply(frame)
  lower.quaternion.setFromUnitVectors(u,d).multiply(upper.quaternion)
}
