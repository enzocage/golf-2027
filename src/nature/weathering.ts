import { Color, type BufferGeometry, type Vector3 } from 'three'
import { Batch, smooth, v } from '../world/geometry.ts'
import { grain } from './sculpt.ts'
import { soften } from './stone.ts'

type Face=[a:number,b:number,c:number,pigment:Color]

/** Subdivide the original CC0 silhouettes in welded position space. Edges
 * along a pigment boundary (moss, grass) need the same displaced samples on
 * both sides, even though glTF has separate colour vertices there. */
export function weathered(g:BufferGeometry,name:string) {
  const pos=g.getAttribute('position'),rgb=g.getAttribute('color')
  let points:Vector3[]=[],faces:Face[]=[]
  const lookup=new Map<string,number>()
  function id(i:number) {
    const p=v().fromBufferAttribute(pos,i)
    const key=p.toArray().map(x=>Math.round(x*1e5)).join('/')
    const ix=lookup.get(key)
    if(ix!==undefined)return ix
    lookup.set(key,points.length)
    return points.push(p)-1
  }
  g.computeBoundingBox()
  const height=g.boundingBox!.max.y
  for(let i=0;i<pos.count;i+=3) {
    const a=id(i),b=id(i+1),c=id(i+2)
    if(a===b||b===c||a===c)continue
    const base=new Color().fromBufferAttribute(rgb,i)
    if(base.g>base.r*1.26&&base.g>base.b*1.04)base.lerp(new Color(0x859447),.83)
    else if(base.r>base.b*1.5)base.lerp(new Color(0xddab7b),.73)
    else base.lerp(new Color(0xafa099),.42)
    faces.push([a,b,c,base])
  }
  // Soften the outer edges more than planar interiors. Opposite vertices
  // are shared only across closed edges, leaving open bottom rims in place.
  for(let level=0;level<4&&faces.length<1010;level++) {
    const next=points.map(p=>p.clone())
    const edges=new Map<number,{id:number,opposite:number}>()
    const near=points.map(()=>new Set<number>())
    const refined:Face[]=[]
    function mid(a:number,b:number,c:number) {
      const key=Math.max(a,b)+Math.min(a,b)*points.length
      const old=edges.get(key)
      if(old) {
        const f=level===0?.077:.042
        next[old.id].multiplyScalar(1-2*f).addScaledVector(points[old.opposite],f).addScaledVector(points[c],f)
        return old.id
      }
      near[a].add(b);near[b].add(a)
      const id=next.push(points[a].clone().lerp(points[b],.5))-1
      edges.set(key,{id,opposite:c})
      return id
    }
    for(const [a,b,c,col] of faces){
      const u=mid(a,b,c),w=mid(b,c,a),q=mid(c,a,b)
      refined.push([a,u,q,col],[u,b,w,col],[q,w,c,col],[u,w,q,col])
    }
    for(let i=0;i<points.length;i++){
      const factor=level===0?.188:.115
      next[i].multiplyScalar(1-factor)
      for(const j of near[i])next[i].addScaledVector(points[j],factor/near[i].size)
    }
    points=next
    faces=refined
  }
  const rng=grain(name)
  const a=rng(0,7),b=rng(-3,6),scale=Math.min(.99,Math.pow(height,.45))
  const n=points.map(()=>v()),p=v(),q=v()
  for(const [i,j,k] of faces) {
    const dir=p.subVectors(points[j],points[i]).cross(q.subVectors(points[k],points[i])).normalize()
    n[i].add(dir);n[j].add(dir);n[k].add(dir)
  }
  const mineral=points.map(({x,y,z},i)=>{
    const bed=y+.047*Math.sin(6*x+a)+.082*z+.011*Math.sin(16*z-6*x+b)
    const seam=(.5+.5*Math.cos(bed*36+b))**7
    const split=(.5+.5*Math.cos(23*x+13*z+bed*4+a))**18
    const bump=.031*Math.sin(8*x+7*y+11*z+a)*Math.cos(14*z-9*y+b)
      +.015*Math.sin(21*x-18*y+7*z)*Math.sin(17*x+12*z+9*y)+.005*Math.sin(36*x+29*y-37*z)
    points[i].addScaledVector(n[i].normalize(),scale*(bump-.018*seam-.024*split))
    return (.76+.3*smooth(y/height,0,.7))*(1-.18*seam-.21*split+.082*Math.cos(bed*17)+bump)
  })
  const batch=new Batch(),color=new Color()
  for(const [i,j,k,base] of faces) {
    const axis=p.subVectors(points[j],points[i]).cross(q.subVectors(points[k],points[i])).normalize()
    if(axis.lengthSq()<.5)continue
    color.copy(base).multiplyScalar(rng(.966,1.034))
    for(const w of [i,j,k]){
      const {x,y,z}=points[w]
      batch.vertex(x,y,z,axis,color,mineral[w])
    }
  }
  soften(batch,0,.67,.2)
  return batch.geometry()
}
