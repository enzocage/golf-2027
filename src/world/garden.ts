import { buttresses, type Reef } from './cliffs.ts'
import { block, travertine, chalk } from '../nature/stone.ts'
import * as T from 'three'
import { Engine, Lie, type Hole } from '../engine'
import { Batch, TAU, random, tint, v } from './geometry'
import type { Sun } from './sun'

type Rng = ReturnType<typeof random>
type PointOfInterest={x:number,z:number,scale:number}

function grassTuft(art: Batch,rng:Rng,x:number,y:number,z:number,size:number,color:T.Color) {
  for(let k=0;k<4;k++){
    const a=TAU*(k+rng())/4
    const w=size*rng(.07,.17)
    const dx=Math.cos(a), dz=Math.sin(a)
    const reach=rng(.18,.7)*size
    const bottom=y-.036
    art.tri(v(x+dz*w,bottom,z-dx*w),v(x+dx*reach,y+rng(.52,1.18)*size,z+dz*reach),
      v(x-dz*w,bottom,z+dx*w),tint(color,rng(.69,1.22)))
  }
}

function lavender(art:Batch,rng:Rng,x:number,y:number,z:number,s:number,close=false){
  const tone=[0xb68bdf,0x9284cd,0xcb9be9,0x957bc0][Math.floor(rng(0,4))]
  art.blob(x,y+s*.23,z,s*.92,s*.56,s*.81,0x779647,0,.4)
  for(let j=0;j<(close?13:5);j++){
    const a=rng(0,TAU)
    const dx=Math.sin(a)*s,dz=Math.cos(a)*s
    const height=rng(.63,1.28)*s
    const extent=rng(.24,1)
    if(close) art.rod(v(x,y,z),v(x+dx*extent,y+height,z+dz*extent),.023*s,.019*s,0x6f934d,4)
    const r=(close?.153:.32)*s
    art.blob(x+dx*extent,y+height,z+dz*extent,r,r*(close?2.45:1.4),r*.94,
      tint(tone,rng(.8,1.23)),0,.49,-dx/s*.58)
  }
}

function blossom(art:Batch,rng:Rng,x:number,y:number,z:number,s:number){
  const color=rng()>.35 ? 0xfff8d8 : 0xffdb70
  for(let i=0;i<5;i++){
    const a=rng(0,TAU), k=rng(.17,.8)
    const px=x+s*k*Math.cos(a),pz=z+s*k*Math.sin(a),py=y+rng(.5,1.1)*s
    art.rod(v(x,y-.04,z),v(px,py,pz),s*.022,s*.013,0x78914d,4)
    art.blob(px,py,pz,.15*s,.093*s,.14*s,color,0)
    art.blob(px,py+.063*s,pz,.073*s,.058*s,.072*s,0xffbb4a,0)
  }
}

export function garden(e:Engine,h:Hole,sun:Sun,reefs:Reef[],subject?:PointOfInterest) {
  const wood = new Batch(), leaves = new Batch(), grass = new Batch(), blooms = new Batch()
  // Consume the same seeded samples even where a close-up needs a clear sight line.
  const hidden=new Batch()
  const at=(b:Batch,x:number,z:number)=>subject&&Math.hypot(subject.x-x,subject.z-z)<1.244+subject.scale*.554?hidden:b
  const rng=random(h.n*883)
  const ground=(x:number,z:number)=>e.land(h.n,x,z)
  for(let i=0;i<h.length*6;i++){
    const z=rng(-14,h.length+25)
    const x=e.route(h.n,z)+(rng()>.5?1:-1)*rng(h.width*.78,h.width+31)
    const g=ground(x,z)
    if(g.lie!==Lie.rough && g.lie!==Lie.lavender)continue
    const size=rng(.14,.46)
    grassTuft(at(grass,x,z),rng,x,g.y,z,size,sun.pal.rough)
    if(i%11===0) {
      const r=rng(.41,1.55)
      at(leaves,x,z).blob(x,g.y+r*.26,z,r,r*.75,r*.83,tint(0x75a654,rng(.61,1.03)),0,.56)
    }
    if(i%5===0 && g.lie===Lie.lavender) lavender(at(blooms,x,z),rng,x,g.y,z,rng(.28,.65))
  }
  if(h.n===13){
    for(let i=0;i<350;i++){
      const x=rng(-6,75),z=223-x*.4+rng(-14,14),g=ground(x,z)
      if(g.lie===Lie.lavender)lavender(at(blooms,x,z),rng,x,g.y,z,rng(.34,.72))
    }
  }
  // Flowering margins, including a few clusters in the near field at address.
  for (const sign of [-1,1]) {
    for(let j=0;j<7;j++){
      const x=sign*rng(3.1,8.5),z=rng(-3,6.1)
      for(let k=0;k<11;k++) {
        const px=x+rng(-.74,.74),pz=z+rng(-.53,.53)
        const g=ground(px,pz)
        if(g.inland<3.6 || Math.abs(px)<2.86)continue
        const s=rng(.125,.33)
        grassTuft(at(grass,px,pz),rng,px,g.y,pz,s,tint(0x86be55,rng(.8,1.15)))
        if(k%6===0)lavender(at(blooms,px,pz),rng,px,g.y,pz,s*1.11,true)
        if(k===1)blossom(at(blooms,px,pz),rng,px,g.y,pz,s)
      }
    }
    for (let j=0;j<220;j++) {
      const x=sign*rng(2.4,8.3), z=rng(-3.2,7)
      const g=ground(x,z)
      if(g.inland>4)grassTuft(at(grass,x,z),rng,x,g.y,z,rng(.043,.195),sun.pal.fairway)
    }
  }
  buttresses(wood,e,h,reefs)
  // Stacked, eroded limestone breaks up the waterline.
  for(let j=0;j<h.length*3.1;j++){
    const x=rng(-105,105),z=rng(-48,h.length+41)
    const g=ground(x,z)
    if(h.n===7&&Math.hypot((x+23)*1.25,z-h.length+11)<18.4)continue
    if(g.inland>1.3 || g.inland< -8)continue
    const size=rng(.65,3.8)
    const rock=random(rng(0,0x100000000))
    const rise=Math.max(size*rock(.5,1.3),g.y*.81)
    const a=rock(0,TAU)
    const d=size*rock(.71,1.22)
    reefs.push({x,z,r:size*1.09,d:d*.84,angle:a})
    block(wood,rock,x,-.87,z,size*1.31,rise+.86,d,a,size>2.42?1:0)
    for(let i=0;i<3;i++){
      const t=a+rock(-1.68,1.68)
      const r=size*rock(.29,.69)
      const px=x+Math.sin(t)*size*1.29,pz=z+Math.cos(t)*size*1.21
      if(ground(px,pz).inland<.24)block(wood,rock,px,-.57,pz,r,r*rock(.54,1.6)+.52,r*.72,a+.2,0,i===0?travertine:chalk)
    }
  }
  return [wood.mesh(sun.solid),leaves.mesh(sun.canopy),grass.mesh(sun.grass,false),blooms.mesh(sun.solid)]
}
