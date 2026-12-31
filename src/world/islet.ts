import type { Vector3 } from 'three'
import { Batch, TAU, random, tint, v, type Paint } from './geometry.ts'
import { strata, type Ring } from '../nature/sculpt.ts'

type Random=ReturnType<typeof random>
const mortar=0xd4b696, ivory=0xf5dfbe, limestone=0xe6ccac, brick=0xb65f42, tile=0xd97850
const slate=0x5c5360, indigo=0x394b60, oak=0x78503d, olive=0x719557, jade=0x388982

export function villageSite(n:number,length:number){
  const side=[2,4,6,7,9,13,15,16,17].includes(n)?-1:1
  const x=(n===3?83:103)*side,z=length+46
  const angle=n===3?.17:random(n*887)(-.32,.42)
  return {x,z,side,angle,present:![1,6,9,12,16,18].includes(n)}
}

export function shoals(n:number,length:number){
  const site=villageSite(n,length)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  return (x:number,z:number)=>{
    if(n===1||n===18)return Math.min(59.6-x,x-27,19+length-z,z-length+79)
    if(!site.present||Math.abs(site.x-x)>73||Math.abs(site.z-z)>64)return -80
    const px=(x-site.x)*c-(z-site.z)*s
    const pz=(x-site.x)*s+(z-site.z)*c
    const a=Math.atan2(pz/23.5,px/37)
    const r=1+.088*Math.sin(a*4+n*.7)+.053*Math.cos(a*7-.33)
    const d=Math.hypot(px/37,pz/23.5)
    return (r*1.155-d)*28
  }
}

/** Broken coastal limestone. A common vertical fracture pattern runs through
 * successive strata, with separate sunlit caps and water-darkened feet. */
export function outcrop(b:Batch,rng:Random,x:number,y:number,z:number,r:number,h:number,depth:number,angle:number){
  const count=5+Math.floor(rng(0,4))
  const tilt=rng(-.27,.23)
  const wall=Array.from({length:count},(_,i)=>{
    const a=angle+i*TAU/count+rng(-.068,.068)
    return {x:r*Math.cos(a)*rng(.87,1.14),z:depth*Math.sin(a)*rng(.88,1.15),split:rng(-.053,.053)}
  })
  let last:Vector3[]=[]
  const palette=[0xac8579,0xc39980,0xe5bd99,0xf2d6af,0xffe6c1]
  const lift=rng(-.39,.34)
  for(const [j,[level,w]] of [[0,1.18],[.43,1.02],[.47,.96],[.91,.86],[1,.68]].entries()){
    const color=tint(palette[j],rng(.85,1.05))
    const row=wall.map(p=>v(x+p.x*w+lift*r*level,y+h*(level+p.split+tilt*p.x/r),z+p.z*w+level*depth*.11))
    for(let i=0;i<count;i++){
      const n=(i+1)%count
      if(j)b.quad(last[i],row[i],row[n],last[n],tint(color,rng(.91,1.07)))
      if(j===4)b.tri(row[i],v(x+r*lift,y+h*1.03,z),row[n],color)
    }
    last=row
  }
}

function bed(b:Batch,rng:Random,seed:number){
  const n=57,theta=seed*.7
  const rim=Array.from({length:n},(_,i)=>{
    const a=TAU*i/n
    const radius=1+.088*Math.sin(a*4+theta)+.053*Math.cos(a*7-.33)+rng(-.042,.045)
    const x=Math.cos(a)*radius*37
    // Recess the rock exactly where the landing meets the stairway.
    const inset=Math.max(0,1-Math.abs(x-8.3)/8)
    return {a,x,z:Math.sin(a)*radius*23.5,delta:rng(-1,1),inset}
  })
  let below:Vector3[]=[]
  const layers=[
    [-2.4,1.16,0x966d68],[.45,1.12,0xb38a73],[1.22,1.07,0xd3a481],[2.65,1.07,0xe8c39b],
    [3.21,1.035,0xf4d9b2],[6.68,1.021,0xd9b492],[7.24,1.009,0xf8dfb6],[8.52,.98,0xf6d8ad],
    [9.44,.934,0xb5b469],[10.23,.879,0x93aa5e],[10.42,.77,0x9eb367],
    [10.5,.57,0xa0b461],[10.5,.28,0x96a657]
  ]
  layers.forEach(([y,s,c],j)=>{
    const row=rim.map(p=>v(p.x*s+rng(-.31,.31),y+p.delta*(j<9?.77:.19)+.49*Math.sin(p.a*3)*s,p.z*s*(1-(p.z<0?p.inset*(.10+.246*Math.max(0,1-y/11)):0))+rng(-.39,.39)))
    row.forEach((p,i)=>{
      const k=(i+1)%n
      if(j)b.quad(below[i],p,row[k],below[k],tint(c,rng(.89,1.09)))
      if(j===layers.length-1)b.tri(p,v(0,10.48,0),row[k],c)
    })
    below=row
  })
  for(const p of rim){
    const landing=p.x>0&&p.x<13&&p.z<-14
    if(landing)continue
    const large=rng()>.57
    const r=large?rng(2.9,5.7):rng(1.7,4.2)
    const h=large?rng(6.7,11.44):rng(2.1,9.37)
    const x=p.x*1.065,z=p.z*1.065
    outcrop(b,rng,x,-1.34,z,r,h,r*rng(.61,1.15),p.a)
    for(let j=0;j<(large?3:2);j++){
      const f=rng(1.13,1.31)
      const w=rng(.61,2.4)
      outcrop(b,rng,x*f+rng(-1,1),-.88,z*f+rng(-1.3,1.3),w,w*rng(.75,1.96),w*.82,p.a)
    }
    if(h>7.5&&rng()>.44){
      b.blob(x,h-1.42,z,r*.73,.54,r*.52,0x9fa65b,0,.12)
      b.blob(x-.72,h-1.06,z+.29,r*.31,.73,r*.34,olive,0,.1)
    }
  }
}

export function vine(b:Batch,rng:Random,x:number,y:number,z:number,r:number,flowers=true){
  const deep=rng()<.5?0x456b51:0x527949
  const bloom=rng()<.5?0xc33877:0xdf5c82
  const length=rng(1.5,3.4)
  for(let i=0;i<16;i++){
    const s=i/15
    const dx=x+(i%3-1)*r*.4+Math.sin(i*.62)*r*.61
    const height=y-s*r*length
    const w=r*(1-s*.81)*rng(.44,.91)
    b.blob(dx,height,z+rng(-.25,.25)*r,w,w*1.03,w*.78,tint(deep,rng(.86,1.3)),0,.14)
    if(flowers&&i%3!==0)b.blob(dx,height+w*.083,z-w*.58,w*.81,w*.81,w*.62,tint(bloom,rng(.91,1.32)),0,.14)
  }
}

export function cypress(b:Batch,rng:Random,x:number,y:number,z:number,h:number){
  const col=rng()<.47?0x3c725f:0x326055
  b.post(x,y-.51,z,h*.57,h*.045,h*.022,oak,6)
  const lean=rng(-.13,.13)
  const rings:Ring[]=[[v(x,y+h*.127,z),.4,.4,col]]
  for(const [a,f] of [[.27,.1],[.48,.126],[.72,.092],[.92,.037],[1,.005]]){
    rings.push([v(x+lean*a*a*h,y+a*h,z+.24*a),f*h*.92,f*h,tint(col,.83+a*.53)])
  }
  strata(b,rings,8,.123,.16,Math.floor(rng(3,3548)))
}

export function oliveTree(b:Batch,rng:Random,x:number,y:number,z:number,r:number){
  const split=v(x+.46*r,y+1.89*r,z-.28*r)
  b.rod(v(x,y-.38,z),split,.49*r,.32*r,0x695048,7)
  for(let i=0;i<6;i++){
    const a=i/6*TAU
    const q=v(x+Math.cos(a)*1.69*r,y+rng(2.17,4.52)*r,z+Math.sin(a)*1.59*r)
    b.rod(split,q,.21*r,.13*r,oak,6)
    b.blob(q.x,q.y,q.z,r*1.9,rng(1.17,1.7)*r,r*1.65,i%2?0x638851:0x668d65,1,.21)
    b.blob(q.x,q.y+.7*r,q.z+.48*r,1.54*r,r,r*1.33,i%2?0x869e50:0x91a45b,0,.18)
  }
}
// Sloped edges and varied joints leave a readable opening through the wall.
export function arch(b:Batch,rng:Random,x:number,y:number,z:number,r:number,rise:number,depth:number,block:number,broken=0){
  const count=13
  for(const s of [-1,1]){
    const center=x+s*(r+block*.5)
    b.box(center,y+.16,z,block*1.41,.4,depth+.46,limestone)
    const levels=Math.max(2,Math.round(rise/.68))
    for(let i=0;i<levels;i++){
      const height=rise/levels
      b.box(center+rng(-.027,.027),y+(i+.5)*height,z,block,height-.017,depth+rng(-.03,.12),
        tint(ironstone(i),rng(.94,1.02)),rng(-.014,.014))
    }
    b.box(center,y+rise-.1,z,block*1.35,.27,depth+.29,ivory)
  }
  for(let i=0;i<count;i++){
    if(broken&&i>=broken&&i<11)continue
    const paint=tint(i%4===3?ivory:limestone,rng(.91,1.09))
    const point=(k:number,top:boolean,side:number)=>{
      const a=(i+(k?.99:.01))*Math.PI/count
      const d=r+(top?block*(i===6?1.19:1):0)
      return v(x+d*Math.cos(a),y+rise+d*Math.sin(a),z+side*(depth/2+(i===6?.07:0)))
    }
    for(const s of [-1,1]){
      b.quad(point(0,false,s),point(1,false,s),point(1,true,s),point(0,true,s),paint)
    }
    for(const k of [0,1]){
      b.quad(point(k,false,-1),point(k,true,-1),point(k,true,1),point(k,false,1),tint(paint,.82))
    }
    for(const top of [false,true]){
      b.quad(point(0,top,-1),point(1,top,-1),point(1,top,1),point(0,top,1),tint(paint,top?1.09:.69))
    }
  }
}

function ironstone(i:number){return [0xe3c7a6,0xcdb199,0xeed4b3,0xd4b99e,0xe7cba7][i%5]}

function ruinWall(b:Batch,rng:Random,x:number,y:number,z:number,width:number,peak:number,d:number,angle=0){
  const count=Math.ceil(width/1.03)
  const block=width/count
  const local=new Batch()
  const phase=rng(0,TAU)
  for(let i=0;i<count;i++){
    const dx=(i-count*.5+.5)*block
    const stack=Math.max(1,Math.floor(peak/.49*(.68+.21*Math.sin(i*.65+phase)+rng(-.15,.12))))
    for(let j=0;j<stack;j++){
      local.box(dx+(j%2)*.24,j*.49+.235,rng(-.063,.059),block-.018,.489,d*rng(.88,1.05),tint(ironstone(i+j),rng(.9,1.07)),rng(-.09,.09),rng(-.025,.025))
    }
    if(i%3===0)local.blob(dx,stack*.49-.02,0,.61,.27,.54,0x899958,0,.31)
    if(i%4===0)local.box(dx,.24,-d*.61-.39,1.16,.52,d*.9,mortar,.33,.13)
  }
  b.add(local,v(x,y,z),angle)
}

export function farmhouse(rng:Random,roofed:boolean,w:number,h:number,d:number,col:Paint,shutter:number){
  const b=new Batch()
  const edge=-d*.5
  const roofY=h+1.54
  b.box(0,-.17,0,w+.74,.65,d+.51,mortar)
  b.box(0,.27,0,w+.45,.41,d+.33,limestone)
  if(roofed){
    b.box(0,h*.5,0,w,h,d,col)
    for(const s of [-1,1]){
      b.tri(v(s*w/2,h,-d/2),v(s*w/2,h,d/2),v(s*w/2,roofY,0),col)
      b.box(0,h-.23,s*d*.5,w+.52,.35,.42,ivory)
      const angle=Math.atan(3.08/d)
      b.box(0,h+.66,s*(d*.25+.16),w+.74,.33,(d*.5+.49)/Math.cos(angle),brick,0,0,s*angle)
      const spans=Math.ceil(w/.58)
      for(let i=0;i<=spans;i++){
        const dx=(w+.47)*(i/spans-.5)
        b.rod(v(dx,roofY+.167,0),v(dx,h-.064,s*(d*.5+.48)),.182,.199,tint(tile,rng(.82,1.15)),5)
      }
      b.rod(v(-w/2-.48,h-.21,s*(d/2+.42)),v(w/2+.48,h-.21,s*(d/2+.42)),.114,.114,oak,5)
    }
    b.rod(v(-w/2-.53,roofY+.23,0),v(w/2+.53,roofY+.23,0),.24,.24,tile,7)
    b.box(w*.23,roofY+.05,.9,.82,2.4,.89,col)
    b.box(w*.23,roofY+1.17,.9,1.03,.28,1.12,brick)
    for(const side of [-1,1]){
      const zz=(d*.5+.079)*side
      for(const dx of [-w*.318,0,w*.318]){
        const levels=h>5.99?2:1
        for(let l=0;l<levels;l++){
          const door=dx===0&&l===0
          const wy=door?1.66:l===0?2.36:h-1.8
          const height=door?2.76:1.55
          b.box(dx,wy,zz,door?1.49:1.14,height,.19,door?oak:indigo)
          b.box(dx,wy+height*.5+.094,zz,1.72,.24,.41,ivory)
          b.box(dx,wy-height*.5-.087,zz,1.55,.18,.61,limestone)
          if(!door){
            for(const sign of [-1,1]){
              const px=dx+.784*sign
              b.box(px,wy,zz+side*.11,.43,height,.16,shutter,-sign*.31)
              b.box(px,wy-.39,zz+side*.208,.46,.076,.129,oak,-sign*.31)
            }
          }else{
            for(let i=0;i<4;i++)b.box(dx+(i-1.5)*.331,wy,zz+side*.14,.298,2.69,.13,tint(shutter,rng(.65,1.01)))
            b.box(dx,wy+.48,zz+side*.23,1.33,.16,.17,oak)
          }
        }
      }
      for(const z of [-1,1])for(let i=0;i<h/.77;i+=2){
        b.box(side*w*.495,i*.77+.46,z*d*.48,.52,.71,.76,ironstone(Math.floor(i)),.035)
      }
      for(const sz of [-1,1])b.box(side*(w*.5+.04),h-1.91,sz*d*.25,.24,1.59,1.14,indigo)
    }
    if(rng()<.8)vine(b,rng,-w*.407,h-.17,edge-.28,1.04)
  }else{
    // An open gable, exposed rafters and the remains of a lintel.
    ruinWall(b,rng,0,.16,d*.45,w,h,1)
    for(const s of [-1,1]){
      ruinWall(b,rng,s*(w*.5-.33),.15,0,d,h+.71,.94,s*1.57)
      ruinWall(b,rng,s*w*.345,.03,edge,w*.32,h*.89,.81)
    }
    arch(b,rng,0,.18,edge,1.19,2.38,.83,.68)
    for(let i=0;i<4;i++){
      const dx=(i-1.5)*w*.22
      b.rod(v(dx,h*.71,edge*i*.21),v(dx+.14,h*.67+rng(.16,.76),-edge-.3),.166,.176,oak,5)
    }
    b.rod(v(-w*.54,h*.46,0),v(w*.5,h*.85,.4),.25,.25,oak,6)
    for(let i=0;i<20;i++)b.box(rng(-w*.42,w*.42),.63,rng(-d*.49,d*.46),.79,.61,.58,ironstone(i),rng(-1,1),rng(-.7,.7))
    vine(b,rng,w*.37,h*.67,edge-.28,1.37)
  }
  return b
}

function church(rng:Random){
  const b=new Batch()
  b.box(.14,3.54,.79,7.63,7.14,12.3,0xffedce)
  b.box(.14,.28,.79,8.13,.91,12.84,limestone)
  b.post(.14,.41,6.71,5.51,3.42,3.51,ivory,12)
  b.post(.14,5.92,6.71,2.08,3.84,.77,tile,12)
  for(const side of [-1,1]){
    b.box(1.97*side+.14,7.99,.84,4.59,.48,12.89,tile,0,-.435*side)
    b.tri(v(-3.48,7.05,.79+6.145*side),v(3.94,7.05,.79+6.145*side),v(.14,8.84,.79+6.145*side),ivory)
    b.box(3.92*side+.14,6.92,.81,.56,.47,13.13,ivory)
    for(let i=0;i<3;i++){
      const z=-2.71+i*3.47
      b.box(.14+3.89*side,2.7,z,.98,5.42,.94,limestone)
      b.box(.14+3.79*side,4.65,z+1.51,.21,1.83,.77,indigo)
    }
  }
  b.box(.14,1.72,-5.41,2.57,3.4,.28,oak)
  b.blob(.14,3.33,-5.5,1.33,1.37,.19,oak,1)
  arch(b,rng,.14,.12,-5.56,1.31,3.13,.71,.44)
  b.rod(v(.14,6.01,-5.38),v(.14,6.01,-5.67),.86,.86,limestone,10)
  b.rod(v(.14,6.01,-5.68),v(.14,6.01,-5.73),.59,.59,indigo,10)
  // Freestanding belfry with a clear view through both arches.
  b.box(4.69,5.03,-3.39,3.94,10.36,3.91,ivory)
  for(let i=0;i<3;i++){
    b.box(4.69,1.51+3.9*i,-3.39,4.24,.27,4.22,mortar)
    b.box(4.69,3.06+3.13*i,-5.37,.58,1.35,.23,indigo)
  }
  for(const side of [-1,1]){
    arch(b,rng,4.69,10.16,-3.39+side*1.47,1.096,2.27,.95,.79)
    b.box(4.69+side*1.49,13.63,-3.39,.82,.77,3.56,limestone)
  }
  b.rod(v(4.69,14.01,-3.39),v(4.69,12.63,-3.39),.057,.07,oak,6)
  b.post(4.69,11.31,-3.39,1.35,.69,.32,0xc78e45,9)
  b.post(4.69,11.15,-3.39,.23,.8,.69,0xb37237,9)
  b.box(4.69,14.19,-3.39,4.23,.53,4.3,ivory)
  const roof=new Batch()
  roof.post(0,0,0,.59,3.34,2.93,brick,4)
  roof.post(0,.57,0,2.21,2.97,.47,tile,4)
  b.add(roof,v(4.69,14.42,-3.39),Math.PI*.25)
  b.post(4.69,17.1,-3.39,1.43,.094,.088,slate,6)
  b.box(4.69,18.05,-3.39,.82,.094,.129,slate)
  vine(b,rng,-3.05,6.83,-5.74,1.28)
  return b
}
// A little fishing settlement. A landing, sunken stairs and remnant walls
// connect the waterline to the olive terraces and chapel on the crest.
export function islet(seed:number){
  const b=new Batch(),rng=random(1331+seed*523)
  bed(b,rng,seed)
  const style=seed%4
  b.box(3,10.36,5,21.8,3.54,16.9,mortar)
  b.box(3,12.11,5,21.9,.54,16.92,0xb7b875)
  for(let i=0;i<5;i++){
    b.box(1.7+i*.024,10.62+.38*i,-7.2+i*.82,4.27,.54,.88,ivory)
  }
  if(style!==1)b.add(church(rng),v(1.62,12.19,4.18),.17+style*.115,.98)
  else {
    b.add(farmhouse(rng,false,13.7,11,9,ivory,jade),v(2.9,12.37,5.08),.4)
    for(let i=0;i<4;i++)cypress(b,rng,-4+i*2.7,12.3,9,12+rng(1,5))
  }
  b.add(farmhouse(rng,style!==2,8.17,6.46,7.44,0xf5dfb6,0x45746a),v(-16.46,10.28,5.02),.39)
  b.add(farmhouse(rng,false,9.28,5.94,6.57,0xffdcaa,jade),v(-16.7,10.43,-6.84),.55)
  b.add(farmhouse(rng,true,7.31,4.75,6.16,0xe9bc89,0x548297),v(-7.3,10.4,-3.04),-.013)
  b.add(farmhouse(rng,style===0,8.18,7.38,7.46,0xffefcd,0x42897a),v(18.36,10.37,5.27),-.35)
  if(style===3)b.add(farmhouse(rng,true,7.25,4.33,6.7,0xf8dead,jade),v(18.3,10.29,-5.22),-.34)
  // Ruined arcade overlooking the little jetty.
  for(let i=0;i<4;i++){
    const c=new Batch()
    arch(c,rng,0,0,0,1.58,2.77,1.28,.72,i===1?4:0)
    if(i===2||i===3)c.box(0,4.98,0,4.62,.63,1.62,limestone)
    if(i>=2)vine(c,rng,-1.69,5.43,-.62,.77,i===2)
    b.add(c,v(-13.7+4.49*i,10.13,-13.1-1.09*i),.24)
  }
  ruinWall(b,rng,13,10.18,-10.65,7,2.83,.87,-.47)
  ruinWall(b,rng,24.2,10.36,-.59,8.38,4.78,1.37,1.16)
  ruinWall(b,rng,-10,10.22,11,10.66,3.28,.76,-.28)
  ruinWall(b,rng,-22.67,10,1.27,8.64,2.24,.77,1.27)
  for(let i=0;i<21;i++){
    const rise=.445*i
    const px=9.4-.14*i,pz=-29+.676*i
    const deep=.05+i*.48
    b.box(px,.67+rise-deep*.5,pz,3.47,deep+.472,1.05,ironstone(i),-.17)
    if(i%2===0)b.box(px+1.84,1.08+rise,pz,.47,1.32,1.42,limestone,-.17)
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=8.45+s*(3.46+i*1.71)
      const h=7.4-i*.64
      outcrop(b,rng,x,-.3,-23.8+i*.71,1.55,h,3.2+rng(-.27,.83),-.38)
    }
    for(let i=0;i<4;i++)b.post(9.71+s*1.93,-1.1,-28.54-i*2.38,2.97,.167,.134,oak,7)
  }
  for(let i=0;i<16;i++)b.box(9.74,.81,-28.2-i*.54,4.14,.28,.53,tint(0xa67249,rng(.83,1.24)),rng(-.023,.022))
  b.box(8.81,1.48,-30.31,1.34,.93,1.24,oak,.22)
  for(let i=0;i<7;i++){
    const x=-29+1.56*i,z=1.94+i*1.04
    if(i%2===0)cypress(b,rng,x,9.14,z,rng(6.6,14.2))
  }
  for(const [x,y,z,h] of [[-13.25,10,0,12.72],[-9.5,10,5.53,14.94],[-6.51,12,6.26,14.73],[-4.7,12,3,11.67],[9,12.12,3.15,10.64],[12.33,12.08,9.5,8.06],[21.5,10.11,-4.03,9.65],[25.7,9.71,-1.3,9.7],[15,10,11,12.15]]){
    cypress(b,rng,x,y,z,h*rng(.83,1.07))
  }
  for(const [x,y,z,r] of [[-22.8,10.36,-5,.81],[-9.3,10.1,-9.41,.84],[13,10.3,-6,1],[9.3,10.27,-12,.74],[22.6,10.33,5,.9],[-2,10.5,14,.91],[-5,12,9,1.07]])oliveTree(b,rng,x,y,z,r)
  // Spur of wildflowers, agaves, stone blocks fallen from the monastery.
  for(let i=0;i<87;i++){
    const a=TAU*i/87
    const radius=rng(.78,.89)
    const x=35.1*radius*Math.cos(a),z=21.5*radius*Math.sin(a)
    if(z<0&&x>3&&x<10)continue
    for(let j=0;j<5;j++){
      const dx=x+rng(-1.32,1.32),dz=z+rng(-.84,.84)
      const tone=i%4===0?0xffbe44:i%3===0?0xf67467:i%5===0?0x9470cc:0xfff6d2
      b.blob(dx,10.48,dz,.37,.45,.36,i%2?0x739650:0x9ca74f,0,.2)
      b.blob(dx,10.94+rng(-.12,.15),dz,.236,.192,.213,tone,0,.13)
    }
    if(i%3===0)b.box(x*.98,10.42,z*.99,1.24,.74,.88,ironstone(i),a,.18,.23)
  }
  for(let i=0;i<95;i++){
    const a=TAU*i/95
    const r=rng(.65,.92)
    const x=32.4*r*Math.cos(a),z=19.57*r*Math.sin(a)
    if(z<0&&x>3&&x<10)continue
    for(let j=0;j<3;j++){
      const size=rng(.42,1.47)
      b.blob(x+rng(-1,1),10.18+rng(-.12,.34),z+rng(-1,1),size*1.43,rng(.53,1.1),size,i%11===0?0xc55376:i%4===0?0x95ac56:olive,0,.24)
    }
  }
  return b
}
