import * as T from 'three'
import { TAU, clamp, lerp, v, type Paint } from '../geometry.ts'

export type Vec=T.Vector3
export type Point=[number,number,number]
type Dye=Paint|((u:number,t:number,p:Vec)=>Paint)
type Grid=(u:number,t:number)=>Vec
type Profile=[y:number,depth:number,width:number,x?:number,z?:number]
export type Weight=[number,number?,number?,number?,number?,number?,number?]
type Skin=(p:Vec,u:number,t:number)=>Weight
export const mix=(c:Paint,d:Paint,k:number)=>new T.Color(c).lerp(new T.Color(d),clamp(k,0,1))
export const shade=(c:Paint,k:number)=>new T.Color(c).multiplyScalar(k)
export const polar=(a:number,y:number,d:number,r:number,x=0,z=0)=>v(x+d*Math.cos(a),y,z+r*Math.sin(a))

// Cubic interpolation with monotone endpoint slopes. A narrow collar or
// the edge of a cheek stays inside its control points even at close range.
export function profile(rows:Profile[]){
  const n=rows.length-1
  const get=(i:number,j:number)=>rows[i][j]??0
  const slope=(i:number,j:number)=>(get(i+1,j)-get(i,j))/(rows[i+1][0]-rows[i][0])
  const m=rows.map((_,i)=>[1,...[1,2,3,4].map(j=>{
    if(!i)return slope(0,j)
    if(i===n)return slope(n-1,j)
    const a=slope(i-1,j),b=slope(i,j)
    return a*b<=0?0:2*a*b/(a+b)
  })])
  return (y:number)=>{
    let i=0
    while(i<n-1&&y>rows[i+1][0])i++
    const h=rows[i+1][0]-rows[i][0],t=clamp((y-rows[i][0])/h,0,1),k=1-t
    const f=(j:number)=>get(i,j)*k*k*(1+2*t)+get(i+1,j)*t*t*(1+2*k)+h*t*k*(m[i][j]*k-m[i+1][j]*t)
    return {d:f(1),r:f(2),x:f(3),z:f(4)}
  }
}
export function line(nodes:Point[]){
  const curve=new T.CatmullRomCurve3(nodes.map(p=>v(...p)),false,'centripetal')
  return (t:number)=>curve.getPoint(t)
}
const norm=v(),pigment=new T.Color()
/** A single indexed mesh per mobile part. Periodic rings share normals
 * across their seam. Swatches are linear-light colours at the vertices. */
export class Sculpt {
  pos:number[]=[]
  col:number[]=[]
  ix:number[]=[]
  bones:number[]=[]
  weights:number[]=[]
  bind?:Skin
  paint?:((p:Vec,c:T.Color)=>void)
  get count(){return this.pos.length/3}
  weight(w:number|Skin){
    this.bind=typeof w==='function'?w:()=>[w]
    return this
  }
  grid(n:number,m:number,shape:Grid,dye:Dye,closed=false,reverse=false){
    const base=this.count,stride=closed?n:n+1
    for(let i=0;i<=m;i++){
      const t=i/m
      for(let j=0;j<stride;j++){
        const u=j/n,p=shape(u,t)
        pigment.set(typeof dye==='function'?dye(u,t,p):dye)
        this.paint?.(p,pigment)
        this.pos.push(p.x,p.y,p.z)
        this.col.push(pigment.r,pigment.g,pigment.b)
        if(this.bind){
          const [a,b=a,f=0,c=a,g=0,d=a,h=0]=this.bind(p,u,t)
          this.bones.push(a,b,c,d)
          this.weights.push(Math.max(0,1-f-g-h),f,g,h)
        }
        if(i===m||j===n)continue
        const a=base+i*stride+j,b=base+i*stride+(j+1)%stride
        const c=b+stride,d=a+stride
        if(reverse)this.ix.push(a,b,d,b,c,d)
        else this.ix.push(a,d,b,b,d,c)
      }
    }
    return this
  }
  // Body rings are normal to Y. All widths and depths are radii.
  ring(rows:Profile[],dye:Dye,n=24,steps=2,deform?:(p:Vec,a:number,t:number)=>void){
    const f=profile(rows),end=rows.length-1
    return this.grid(n,end*steps,(u,t)=>{
      const i=Math.min(end-1,Math.floor(t*end))
      const y=lerp(rows[i][0],rows[i+1][0],t*end-i)
      const {x,d,r,z}=f(y)
      const p=polar(u*TAU,y,d,r,x,z)
      deform?.(p,u*TAU,t)
      return p
    },dye,true)
  }
  oval(x:number,y:number,z:number,rx:number,ry:number,rz:number,dye:Dye,n=12,m=8,roll=0,pitch=0,yaw=0){
    const rot=roll||pitch||yaw?new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')):null
    return this.grid(n,m,(u,t)=>{
      const a=(t-.5)*Math.PI,c=Math.max(.001,Math.cos(a))
      const p=polar(u*TAU,ry*Math.sin(a),rx*c,rz*c)
      if(rot)p.applyQuaternion(rot)
      p.x+=x;p.y+=y;p.z+=z
      return p
    },dye,true)
  }
  // Parallel transport keeps a flat ribbon from turning inside out on curls.
  tube(path:Point[]|((t:number)=>Vec),r:number|((t:number)=>number),dye:Dye,
      sides=7,steps=10,aspect=1,axis=v(1,0,0)){
    const curve=typeof path==='function'?path:line(path)
    const tangent=v(),x=axis.clone(),z=v(),centers:Vec[]=[],axes:Vec[]=[],cross:Vec[]=[]
    for(let i=0;i<=steps;i++){
      const t=i/steps,p=curve(t)
      tangent.subVectors(curve(Math.min(1,t+.0005)),curve(Math.max(0,t-.0005))).normalize()
      if(Math.abs(x.dot(tangent))>.998)x.copy(Math.abs(tangent.y)>.9?v(0,0,1):v(0,1,0))
      z.crossVectors(x,tangent).normalize()
      x.crossVectors(tangent,z).normalize()
      centers.push(p);axes.push(x.clone());cross.push(z.clone())
    }
    return this.grid(sides,steps,(u,t)=>{
      const i=Math.round(t*steps),a=u*TAU,k=typeof r==='function'?r(t):r
      return centers[i].clone().addScaledVector(axes[i],Math.cos(a)*k*aspect).addScaledVector(cross[i],Math.sin(a)*k)
    },dye,true)
  }
  apply(from:number,fn:(p:Vec)=>void){
    for(let i=3*from;i<this.pos.length;i+=3){
      norm.fromArray(this.pos,i);fn(norm);norm.toArray(this.pos,i)
    }
  }
  geometry(){
    const geo=new T.BufferGeometry()
    geo.setIndex(this.ix)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    if(this.bones.length){
      if(this.bones.length!==this.count*4)throw Error('Missing golfer weights')
      geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.bones,4))
      geo.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    }
    geo.computeVertexNormals()
    return geo
  }
  mesh(material:T.Material,cast=true,receive=true){
    const mesh=new T.Mesh(this.geometry(),material)
    mesh.castShadow=cast
    mesh.receiveShadow=receive
    return mesh
  }
}
