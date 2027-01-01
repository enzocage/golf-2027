import { Color, type Vector3 } from 'three'
import { Batch, random, smooth, v } from './geometry.ts'
import { block, chalk, travertine } from '../nature/stone.ts'
import type { Engine, Hole } from '../engine.ts'

type Corner={pos:Vector3,normal:Vector3,inland:number}
type Sample={p:Vector3,base:Vector3,n:Vector3,level:number,depth:number}
const clay=new Color(0xbb8264), honey=new Color(0xdcb189), ivory=new Color(0xffe6c6)
const iron=new Color(0xaa8176), kelp=new Color(0x677675)

/** The render-only bedding field is evaluated at shared Delaunay corners.
 * Cutting each face at the same levels avoids cracks in the cliffs, even
 * across an irregular triangulation with extreme drops on holes 8 and 11. */
export function escarpment(b:Batch,n:number) {
  const rand=random(62793+n)
  const beds=[-.15,.68,1.38,1.61,3.54,4.087]
  while(beds[beds.length-1]<72){
    const y=beds[beds.length-1]+rand(1.31,4.67)
    beds.push(y,y+rand(.22,.62))
  }
  const tone=beds.map((_,i)=>i===0?kelp:i===1?iron:i===2?clay:
    (i%2===0?honey:ivory).clone().lerp(clay,rand(.02,.66)))
  const data=new WeakMap<Corner,Sample>()
  function point(c:Corner):Sample {
    const known=data.get(c)
    if(known)return known
    const {x,y,z}=c.pos
    const warp=.96*Math.sin(.11*x+.14*z+n)+.56*Math.sin(.21*x-.086*z)+.221*Math.cos(.92*x-.45*z)
    const p={p:c.pos,base:c.pos,n:c.normal,level:y+warp*smooth(y,0,3.8),depth:c.inland}
    data.set(c,p)
    return p
  }
  function cut(a:Sample,c:Sample,level:number,k:number):Sample{
    const t=(level-a.level)/(c.level-a.level)
    const base=a.base.clone().lerp(c.base,t)
    const p=base.clone()
    const depth=a.depth+(c.depth-a.depth)*t
    const n=a.n.clone().lerp(c.n,t).normalize()
    // Shelves are shallow and fade to zero towards the playable lip.
    const give=smooth(depth,.06,.65)*(1-smooth(depth,1.74,2.88))*(1-smooth(n.y,.31,.89))
    const shift=give*((k%2?.242:-.106)+.132*Math.sin(1.21*p.x-.83*p.z+k*.21))
    p.x+=shift*n.x
    p.z+=shift*n.z
    return {p,base,n,level,depth}
  }
  const a=v(),q=v(),axis=v(),soft=v()
  const color=new Color()
  function fill(row:Sample[],k:number,stain:number) {
    for(let i=2;i<row.length;i++){
      const origin=row[0].p
      axis.crossVectors(a.subVectors(row[i-1].p,origin),q.subVectors(row[i].p,origin))
      if(axis.lengthSq()<1e-14)continue
      axis.normalize()
      const light=stain*(.86+.17*axis.y)
      for(const p of [row[0],row[i-1],row[i]]){
        soft.copy(axis).lerp(p.n,.28).normalize()
        const {x,y,z}=p.p
        const fissure=(.5+.5*Math.cos(.93*x-.79*z+.36*Math.sin(y*.67)+.29*Math.sin(x*2+z)))**12
        const wet=1-smooth(y,.04,1.34)
        const top=smooth(p.depth,2.3,3.38)
        color.copy(tone[k]).lerp(ivory,top*.36).lerp(kelp,wet*.61)
        b.vertex(x,y,z,soft,color,light*(1-.226*fissure+.065*Math.sin(.36*z+.45*x+.13*y)))
      }
    }
  }
  return (a:Corner,b:Corner,c:Corner,light:number)=>{
    let row=[point(a),point(b),point(c)]
    const bottom=Math.min(...row.map(p=>p.level)),top=Math.max(...row.map(p=>p.level))
    let k=0
    while(k<beds.length-1&&beds[k]<=bottom)k++
    while(k<beds.length-1&&beds[k]<top){
      const edge=beds[k],lower:Sample[]=[],upper:Sample[]=[]
      let last=row[row.length-1]
      for(const p of row){
        if((last.level<edge)!==(p.level<edge)){
          const joint=cut(last,p,edge,k)
          lower.push(joint)
          upper.push(joint)
        }
        if(p.level<edge)lower.push(p)
        else upper.push(p)
        last=p
      }
      fill(lower,k,light)
      k++
      row=upper
    }
    fill(row,k,light)
  }
}

/** Sample the real shoreline, including islands and the inside of the
 * lagoon. Form irregular buttresses, detached teeth and scree, with bands
 * of open water. Their tops stay below the landward edge of the cliff. */
export type Reef={x:number,z:number,r:number,d:number,angle:number}

export function buttresses(b:Batch,e:Engine,h:Hole,reefs:Reef[]) {
  const rng=random(h.n*72041)
  const land=(x:number,z:number)=>e.land(h.n,x,z)
  for(let z=-43;z<h.length+50;z+=4.4){
    for(let x=-147;x<147;x+=4.4){
      const g=land(x,z)
      if(Math.abs(g.inland)>2.43)continue
      const dx=land(x+.29,z).inland-land(x-.29,z).inland
      const dz=land(x,z+.29).inland-land(x,z-.29).inland
      const len=Math.hypot(dx,dz)
      if(len<.145)continue
      const u=dx/len,w=dz/len
      const px=x-u*g.inland*.58/len,pz=z-w*g.inland*.58/len
      if(Math.abs(land(px,pz).inland)>.75)continue
      if(h.n===7&&Math.hypot((px+23)*1.25,pz-h.length+11)<18.4)continue
      if(h.n===18&&px>18&&pz>h.length-127)continue
      const rise=land(px+u*3.89,pz+w*3.89).y
      if(rise<3.19)continue
      const out=.55+.23*Math.sin(pz*.18+px*.21)+.21*Math.cos(px*.17-pz*.33)
      if(rng()>out+.146)continue
      const high=Math.min(19.2,rise*rng(.28,.778))
      const width=rng(2.24,5.34)+high*.07
      const a=Math.atan2(w,u)
      const depth=rng(1.55,3.56)+high*.046
      const main=rng()>.27?chalk:travertine
      block(b,rng,px+.58*u,-1.23,pz+.58*w,depth,high+1,width,a,1,main)
      reefs.push({x:px+.58*u,z:pz+.58*w,r:depth*.85,d:width*.86,angle:a})
      if(rise>11&&high<rise*.71){
        const upper=high+(rise-high)*.54
        block(b,rng,px+u*1.6,high*.54,pz+w*1.6,depth*.77,upper-high*.54,width*.93,a+.12,1,main)
      }
      for(let j=0;j<2;j++){
        const s=(j?1:-1)*width*rng(.42,1.14),d=rng(.8,2.43)
        const size=rng(.62,2.32)
        reefs.push({x:px-w*s-u*d,z:pz+u*s-w*d,r:size*.82,d:size*1.14,angle:a-.18})
        block(b,rng,px-w*s-u*d,-.73,pz+u*s-w*d,size,high*rng(.21,.76)+.64,size*1.3,a-.18,0,main)
      }
    }
  }
}
