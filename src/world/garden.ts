import * as T from 'three'
import { Engine, FixtureKind as Kind, Lie, type Hole, type Fixture } from '../engine'
import { Batch, TAU, random, tint, v } from './geometry'
import type { Sun } from './sun'

type Rng = ReturnType<typeof random>
const bark = 0x996c54

function tree(wood:Batch, crown:Batch, o:Fixture, rng:Rng, simple=false) {
  const {kind,x,y,z,height:h,rx:r} = o
  const dx = rng(-.04,.04)*h
  const root=v(x,y-.23,z)
  if(kind===Kind.cypress) {
    wood.rod(root,v(x+dx,y+h*.63,z),.035*h,.021*h,bark,7)
    const green=rng()>.55 ? 0x317565 : 0x437a55
    crown.blob(x,y+h*.43,z,r,h*.32,r,green,1,.26,dx*.14,.25)
    crown.blob(x+dx*.42,y+h*.69,z,r*.78,h*.32,r*.77,tint(green,1.17),1,.25,-dx*.13,.21)
    crown.blob(x+dx*.66,y+h*.9,z,r*.42,h*.13,r*.45,tint(green,1.32),0,.53,dx*.06)
    return
  }
  const pine=kind===Kind.pine
  const knee=v(x+dx,y+h*(pine?.60:.30),z+rng(-.04,.04)*h)
  const trunk=pine?.034:.064
  wood.rod(root,knee,h*trunk,h*trunk*.65,bark,7)
  const num=simple?3:5
  const hue=pine ? 0x488358 : rng()>.48 ? 0x75a857 : 0x86b45c
  const offset=rng(0,TAU)
  for(let i=0;i<num;i++) {
    const t=i*TAU/(num-1)+offset
    const radius=i===0?0:r*rng(.42,.64)
    const pos=v(x+Math.cos(t)*radius,y+h*((pine?.74:.63)+(i===0?.135:rng(-.08,.055))),z+Math.sin(t)*radius)
    const elbow=knee.clone().lerp(pos,.59)
    elbow.y-=h*.049
    wood.rod(knee,elbow,h*trunk*.6,h*trunk*.36,bark,6)
    wood.rod(elbow,pos,h*trunk*.4,h*trunk*.20,0xa37b62,5)
    const size=r*rng(.46,.69)
    const color=tint(hue,i===0 ? 1.17 : rng(.79,1.08))
    crown.blob(pos.x,pos.y,pos.z,size,h*(pine?.135:.237),size*.88,color,simple?0:1,.45,rng(-.2,.2),.34)
    if(!simple && i%2===0) {
      crown.blob(pos.x-size*.5,pos.y-size*.17,pos.z+size*.22,size*.64,size*.48,size*.68,
        tint(color,.92),1,.48,rng(-.31,.31),.33)
    }
  }
}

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

export function garden(root:T.Group,e:Engine,h:Hole,sun:Sun,items:Fixture[]) {
  const wood = new Batch(), leaves = new Batch(), grass = new Batch(), blooms = new Batch()
  const rng=random(h.n*883)
  const ground=(x:number,z:number)=>e.land(h.n,x,z)
  for(const item of items) if(item.kind<=Kind.pine) tree(wood,leaves,item,rng)
  // Larger groves outside the shot corridor subdivide the broad hills.
  for(let i=0;i<h.length*.21;i++) {
    const z=rng(-29,h.length+32), x=e.route(h.n,z)+(rng()>.5?1:-1)*rng(h.width+23,83)
    const g=ground(x,z)
    if(g.inland<6 || g.lie===Lie.sand || g.lie===Lie.green || g.lie===Lie.tee)continue
    const kind = rng()>.46 ? Kind.cypress : h.n===15?Kind.pine:Kind.olive
    const height=rng(4.5,12)
    tree(wood,leaves,{x,z,y:g.y,kind,height,rx:height*(kind===Kind.cypress?.13:.54),rz:0},rng,true)
  }
  for(let i=0;i<h.length*6;i++){
    const z=rng(-14,h.length+25)
    const x=e.route(h.n,z)+(rng()>.5?1:-1)*rng(h.width*.78,h.width+31)
    const g=ground(x,z)
    if(g.lie!==Lie.rough && g.lie!==Lie.lavender)continue
    const size=rng(.14,.46)
    grassTuft(grass,rng,x,g.y,z,size,sun.pal.rough)
    if(i%11===0) {
      const r=rng(.41,1.55)
      leaves.blob(x,g.y+r*.26,z,r,r*.75,r*.83,tint(0x75a654,rng(.61,1.03)),0,.56)
    }
    if(i%5===0 && g.lie===Lie.lavender) lavender(blooms,rng,x,g.y,z,rng(.28,.65))
  }
  if(h.n===13){
    for(let i=0;i<350;i++){
      const x=rng(-6,75),z=223-x*.4+rng(-14,14),g=ground(x,z)
      if(g.lie===Lie.lavender)lavender(blooms,rng,x,g.y,z,rng(.34,.72))
    }
  }
  // Flowering margins, including a few clusters in the near field at address.
  for (const sign of [-1,1]) {
    for(let j=0;j<13;j++){
      const x=sign*rng(3.1,8.5),z=rng(-3,6.1)
      for(let k=0;k<11;k++) {
        const px=x+rng(-.74,.74),pz=z+rng(-.53,.53)
        const g=ground(px,pz)
        if(g.inland<3.6 || Math.abs(px)<2.86)continue
        const s=rng(.125,.33)
        grassTuft(grass,rng,px,g.y,pz,s,tint(0x86be55,rng(.8,1.15)))
        if(k%6===0)lavender(blooms,rng,px,g.y,pz,s*1.11,true)
        if(k===1)blossom(blooms,rng,px,g.y,pz,s)
      }
    }
    for (let j=0;j<220;j++) {
      const x=sign*rng(2.4,8.3), z=rng(-3.2,7)
      const g=ground(x,z)
      if(g.inland>4)grassTuft(grass,rng,x,g.y,z,rng(.043,.195),sun.pal.fairway)
    }
  }
  // Stacked, eroded limestone breaks up the waterline.
  for(let j=0;j<h.length*3.1;j++){
    const x=rng(-105,105),z=rng(-48,h.length+41)
    const g=ground(x,z)
    if(g.inland>4.5 || g.inland< -8)continue
    const size=rng(.65,3.8)
    wood.blob(x,g.inland>1 ? g.y*.43 : .15,z,size*1.41,Math.max(size,g.y*.6),size*1.31,tint(sun.pal.stone,rng(.71,1)),0,.06)
  }
  root.add(wood.mesh(sun.solid), leaves.mesh(sun.canopy), grass.mesh(sun.grass,false),blooms.mesh(sun.solid))
}
