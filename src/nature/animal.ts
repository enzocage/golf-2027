import * as T from 'three'
import { Batch, type Paint, v, tint } from '../world/geometry.ts'

export const milk=0xfff1d6, chalk=0xfffcf0, nose=0x422f41, night=0x302a3d, rose=0xe9917c
export const sides=[-1,1]
export type Joint='body'|'neck'|'head'|'tail'|'earL'|'earR'|'wingL'|'wingR'|'footL'|'footR'|'rearL'|'rearR'
export type Gait='graze'|'walk'|'hop'|'peck'|'stalk'|'creep'|'flutter'|'rest'|'scuttle'
export type Part={key:Joint, parent?:Joint, at:T.Vector3, batch:Batch}
export const lr=(s:number)=>s<0?'L':'R'

/** In the sculpt the animal looks along +X. Each bone has a pivot in that
 * same space. This lets the field guide and the living rig share one pose. */
export class Bones {
  parts:Part[]=[]
  gait:Gait='walk'
  body=this.part('body',0,0,0)
  part(key:Joint,x:number,y:number,z=0,parent:Joint='body'){
    const batch=new Batch()
    this.parts.push({key,at:v(x,y,z),batch,parent:key==='body'?undefined:parent})
    return batch
  }
  leg(s:number,front:boolean,x:number,y:number,z:number){
    return this.part(front?'foot'+lr(s) as Joint:'rear'+lr(s) as Joint,x,y,z*s)
  }
  ear(s:number,x:number,y:number,z:number){
    return this.part('ear'+lr(s) as Joint,x,y,s*z,'head')
  }
  wing(s:number,x:number,y:number,z:number){
    return this.part('wing'+lr(s) as Joint,x,y,s*z)
  }
}

/** A catchlight on each eye, with a warmer rim above the cheek. */
export function eyes(b:Batch,x:number,y:number,z:number,r:number,rim?:Paint){
  for(const s of sides){
    if(rim)b.blob(x-.16*r,y+.13*r,(z-.24*r)*s,r*1.39,r*1.33,.79*r,rim,1,.28)
    b.blob(x+.1*r,y,(z+.17*r)*s,r,r*1.18,1.05*r,night,1,.53)
    b.blob(x+r*.62,y+.42*r,(z+1.01*r)*s,r*.32,r*.34,r*.31,chalk,0,.4)
  }
}

export type Knot=[number,number,number,number]
/** Tapered polygonal strokes for horns, plumes, tails and bent legs. */
export function curve(b:Batch,k:Knot[],c:Paint,facets=7){
  for(let i=1;i<k.length;i++){
    const [x,y,z,r]=k[i-1],[a,d,e,f]=k[i]
    b.rod(v(x,y,z),v(a,d,e),r,f,c,facets)
    if(i<k.length-1)b.blob(a,d,e,f*1.09,f*1.09,f*1.09,c,0)
  }
}

/** Flattened, pointed ear with a different lining on the inside. */
export function petal(b:Batch,p:T.Vector3,q:T.Vector3,w:number,d:number,c:Paint,lining?:Paint){
  const axis=q.clone().sub(p).normalize()
  const z=v(-axis.y,axis.x,0)
  if(z.lengthSq()<.004)z.set(0,1,0)
  z.normalize()
  const x=z.clone().cross(axis).normalize()
  const waist=p.clone().lerp(q,.48)
  const l=waist.clone().addScaledVector(z,w),r=waist.clone().addScaledVector(z,-w)
  const face=waist.clone().addScaledVector(x,d),back=waist.clone().addScaledVector(x,-d)
  const a=[l,face,r,back]
  for(let j=0;j<4;j++){
    const h=a[j],n=a[(j+1)%4]
    b.tri(p,h,n,tint(c,.87+.11*(j%3)))
    b.tri(h,q,n,tint(c,1+.07*(j%2)))
  }
  if(lining){
    const base=face.clone().lerp(p,.72).addScaledVector(x,.006)
    const end=face.clone().lerp(q,.84).addScaledVector(x,.006)
    const side=face.clone().addScaledVector(x,.004)
    b.quad(base,side.clone().lerp(r,.59),end,side.clone().lerp(l,.63),lining)
  }
}
