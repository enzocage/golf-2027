import type { Vector3 } from 'three'
import { Batch, TAU, tint, up, v, type Paint } from '../world/geometry.ts'
import { flower, golden, grain, leaf, offset } from './sculpt.ts'

type Blossom={name:string,petal:number,heart:number,stems:number,wings:number,radius:number,height:number,green:number}
const types:[string,number,number,number,number,number,number,number][]=[
  // Petal, centre, stem count, petal count, radius, height, foliage.
  ['sunflower',0xffc340,0x79382d,3,17,.228,1.4,0x569148],
  ['cosmos',0xf96d99,0xffcb43,6,8,.164,.99,0x79a839],
  ['cornflower',0x397dfa,0x333986,9,10,.108,.83,0x649969],
  ['marigold',0xff9727,0xb84d21,5,14,.15,.86,0x67a83f],
  ['rudbeckia',0xf66b87,0x8e4524,5,13,.179,1.08,0x6a9c49],
  ['aster',0xbb8bfa,0xfdc228,7,18,.125,.79,0x65a24b],
  ['campanula',0x8462df,0xffd385,6,5,.112,.95,0x529461],
  ['bindweed',0x4caafa,0xfffce6,7,5,.147,.74,0x519854],
  ['daffodil',0xfff8d1,0xffbd20,5,6,.172,.85,0x6bb054],
  ['foxglove',0xf55b92,0xffdfd4,3,5,.061,1.22,0x599a48],
  ['fritillary',0x933965,0xffd551,4,6,.123,.85,0x6e9044],
  ['fuchsia',0xfb4164,0x9141b3,5,4,.107,.95,0x458548],
  ['sage',0x8963e9,0xcac1ff,8,4,.063,.87,0x749e61],
  ['lupine',0xef78c9,0xffeddb,5,5,.077,1.39,0x588f69],
  ['delphinium',0x4c62e7,0xc6f4ff,4,5,.103,1.41,0x4b9768],
  ['asphodel',0xfffcf4,0xe68c32,4,6,.081,1.18,0x64896b],
  ['loosestrife',0xd52b9b,0xffb5c5,6,5,.082,1.31,0x57914d],
  ['muscari',0x455cd9,0xa0e6ff,8,4,.046,.74,0x558d4a],
  ['rockrose',0xff99bb,0xffb828,6,5,.157,.88,0x668548],
  ['buttercup',0xffdc27,0xeb8d18,9,5,.096,.76,0x65ac4c],
  ['mallow',0xd559b2,0xf5eb82,5,5,.168,1.04,0x4b9049],
  ['pinks',0xf466a9,0xffdad6,9,6,.084,.65,0x539559],
  ['pincushion',0xa88bfe,0x6851b4,6,7,.139,.98,0x54834e],
  ['yarrow',0xfff9d1,0xfbc44a,5,5,.133,.97,0x73a744],
  ['dahlia',0xf13262,0xff9f38,3,12,.217,.99,0x669542],
  ['ranunculus',0xff9a5c,0xffcb51,5,9,.163,.78,0x629049],
  ['peony',0xffafca,0xd6468d,3,8,.242,.91,0x3f8153],
  ['anemone',0xf33853,0x362944,6,7,.169,.84,0x537e50],
  ['fire-lily',0xff7038,0xffdc4f,4,6,.197,1.14,0x589850],
  ['bird',0xff832a,0x3d67dd,4,3,.204,1.32,0x358873],
]
const plants=types.map(([name,petal,heart,stems,wings,radius,height,green])=>
  ({name,petal,heart,stems,wings,radius,height,green}))

// Turn a flower towards the morning sky, a leaning stem, or the ground.
// The basis stays orthonormal for nearly upright and inverted heads.
function corolla(p:Vector3,normal:Vector3){
  const y=normal.normalize()
  const x=v(0,0,1).cross(y).normalize()
  const z=x.clone().cross(y).normalize()
  return (a:number,r:number,h:number)=>p.clone().addScaledVector(y,h)
    .addScaledVector(x,Math.cos(a)*r).addScaledVector(z,Math.sin(a)*r)
}
type Head=ReturnType<typeof corolla>

function petals(b:Batch,at:Head,r:number,n:number,tone:Paint,lift:number,width:number,theta:number,fold=.18){
  for(let i=0;i<n;i++){
    const a=theta+i*TAU/n,k=Math.PI/n*width,size=r*(.96+.054*Math.sin(i*12.41))
    const root=at(a,r*.05,0)
    const tip=at(a,size,r*lift)
    const ridge=at(a,r*.61,r*(lift*.38-fold*.38))
    const p=at(a-k,r*.69,r*(lift*.47+fold))
    const q=at(a+k,r*.69,r*(lift*.47+fold))
    const u=at(a-k*.61,r*.94,r*(lift+fold*.42))
    const w=at(a+k*.61,r*.94,r*(lift+fold*.42))
    const c=tint(tone,.92+.09*Math.sin(i*4.77))
    b.tri(root,p,ridge,tint(c,.87));b.tri(root,ridge,q,c)
    b.quad(p,u,tip,ridge,tint(c,1.09))
    b.quad(ridge,tip,w,q,tint(c,1.24))
  }
}

function trumpet(b:Batch,at:Head,r:number,n:number,col:Paint,inside:Paint,flare:number,check=false){
  const steps=[.12,.54,.73,1]
  const widths=[.14,.55,.63,flare]
  const point=(i:number,j:number)=>at(j*TAU/(n*2),widths[i]*r,(steps[i]+(i===3&&j%2?.17:0))*r*1.41)
  for(let i=0;i<3;i++)for(let j=0;j<n*2;j++){
    const c=check&&(i+j)%2?tint(col,1.73):i===0?inside:tint(col,j%2?1.13:.88)
    b.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),c)
  }
  for(let j=0;j<n;j++){
    const node=at(j*TAU/n,r*.26,1.21*r)
    b.rod(at(0,0,r*.31),node,r*.024,r*.045,inside,3)
  }
}
function head(b:Batch,s:Blossom,p:Vector3,r:number,j:number){
  const {name,petal,heart,wings}=s
  const forward=v(Math.cos(j*golden)*.45,.65+.21*Math.sin(j),.63)
  if(name==='sunflower')forward.set(.21*Math.cos(j*2.7),.33,.91)
  if(name==='fritillary'||name==='fuchsia')forward.set(.36,-.93,.35)
  if(name==='campanula')forward.set(.46*Math.sin(j*golden),.26,.78)
  if(name==='bird'){
    const a=golden*j,sheath=offset(p,a,r*1.52,r*.21)
    leaf(b,offset(p,a,-r*.69),sheath,r*.396,0x71466d,.43)
    for(let i=0;i<4;i++){
      const pt=offset(p,a,r*.24)
      const tip=offset(p,a+i*.34,r*(1.31-i*.47),r*(i===0?.37:1.04+i*.11))
      leaf(b,pt,tip,r*(i===0?.26:.21),i===0?heart:tint(petal,.84+i*.15))
    }
    return
  }
  const at=corolla(p,forward)
  if(name==='campanula'||name==='fritillary'||name==='bindweed'){
    trumpet(b,at,r,wings,petal,heart,name==='bindweed'?1.43:.91,name==='fritillary')
    return
  }
  if(name==='daffodil'){
    petals(b,at,r,6,petal,.12,.87,j)
    trumpet(b,at,r*.52,6,heart,0xff950a,1.05)
    return
  }
  if(name==='fuchsia'){
    petals(b,at,r,4,petal,.47,.74,j,-.15)
    trumpet(b,at,r*.77,5,heart,petal,.79)
    for(let l=0;l<4;l++){
      const q=at(l*1.57,.22*r,1.93*r)
      b.rod(p,q,r*.029,r*.013,0xff8eab,4)
      b.blob(q.x,q.y,q.z,r*.082,r*.089,r*.093,0xffce73,0)
    }
    return
  }
  if(['pinks','pincushion','yarrow'].includes(name)){
    const count=name==='yarrow'?9:name==='pinks'?10:15
    for(let k=0;k<count;k++){
      const a=k*golden,d=Math.sqrt(k/count)*r
      const end=offset(p,a,d,(name==='yarrow'?.49:.78)*r-(name==='yarrow'?0:d*.52))
      b.rod(p,end,r*.058,r*.018,s.green,3)
      flower(b,end,r*(name==='pincushion'?.36:.55),tint(petal,.86+k/count*.47),heart,wings,.26,.23)
    }
    return
  }
  const rings=name==='dahlia'?4:name==='peony'||name==='ranunculus'?3:
    ['marigold','aster','cornflower','sunflower'].includes(name)?2:1
  const style=name==='cornflower'?.59:name==='fire-lily'?.67:
    name==='anemone'||name==='peony'||wings===5?1.38:.97
  const lift=name==='rudbeckia'?-.52:name==='peony'?.71:name==='fire-lily'?.58:
    name==='sunflower'?.07:name==='ranunculus'?.63:.26
  for(let k=0;k<rings;k++){
    petals(b,at,r*(1-k*.179),wings-k,tint(petal,1.03-k*.114),lift+k*.28,style,
      .31*j+k*Math.PI/wings,name==='fire-lily'?-.41:.16)
  }
  const large=name==='sunflower', spike=name==='rudbeckia'
  const size=r*(large?.54:spike?.36:.239)
  const tip=at(0,0,r*(spike?.66:.23))
  b.rod(at(0,0,-.078*r),tip,size,spike?size*.41:size,heart,large?12:8)
  for(let i=0;i<(large?27:7);i++){
    const atSeed=at(i*golden,size*Math.sqrt(i/(large?27:7)),r*(spike?.64:.23))
    if(name==='fire-lily'||name==='mallow') {
      atSeed.addScaledVector(forward,r*.41)
      b.rod(p,atSeed,r*.021,r*.017,0xffeeaf,3)
    }
    const bead=size*(large?.139:.24)
    b.blob(atSeed.x,atSeed.y,atSeed.z,bead,bead,bead,tint(heart,large?1.53:.82),0)
  }
}

function spire(b:Batch,top:Vector3,mid:Vector3,s:Blossom,j:number){
  const {name,petal,heart,wings,radius}=s
  const fox=name==='foxglove',blue=name==='muscari'
  const n=blue?19:fox?10:name==='asphodel'?9:14
  const start=top.clone().lerp(mid,blue?.42:.84)
  for(let i=0;i<n;i++){
    const a=i*golden+j, u=i/n
    const base=start.clone().lerp(top,u)
    const r=radius*(1-u*.48)
    const q=offset(base,a,r*.86,r*.25)
    const color=tint(petal,.83+u*.71)
    if(fox) {
      trumpet(b,corolla(base,v(.6*Math.sin(a),-.4,.61)),r*1.34,wings,color,heart,.82)
    }else if(blue){
      b.blob(q.x,q.y,q.z,r*.87,r,r*.87,color,0)
      b.blob(q.x,q.y-r*.6,q.z,r*.56,r*.38,r*.56,heart,0)
    }else if(name==='lupine'||name==='sage'){
      b.blob(q.x,q.y,q.z,r*.71,r*.88,r*.74,color,0,.2)
      const end=offset(q,a,r*.51,r*.42)
      leaf(b,base,end,r*.61,tint(i%4===0?heart:petal,1.24))
    }else{
      b.rod(base,q,.009,.006,s.green,3)
      flower(b,q,r,petal,heart,wings,name==='delphinium'?.62:.173,.71)
    }
  }
}

export function meadow(name:string,b:Batch){
  const s=plants.find(k=>k.name===name)!
  const {stems,green,height}=s
  const rng=grain(name)
  const tall=['foxglove','sage','lupine','delphinium','asphodel','loosestrife','muscari'].includes(name)
  const blade=['fire-lily','campanula','fritillary','muscari','daffodil','asphodel'].includes(name)
  const spread=stems>=5?.41:.29
  for(let j=0;j<stems;j++){
    const a=golden*j+.24
    const k=j===0?.038:Math.sqrt(j/stems)*spread
    const base=offset(v(),a,k*.51)
    const tip=offset(v(),a,k*1.31,height*(j===0?1:rng(.63,1.04)-k*.29))
    const elbow=base.clone().lerp(tip,rng(.39,.55))
    elbow.x+=rng(-.057,.042)
    const size=name==='sunflower'||name==='bird'?.022:.012
    b.rod(base,elbow,size,size*.71,green,5)
    b.rod(elbow,tip,size*.79,size*.57,green,5)
    for(let i=0;i<(blade?3:7);i++){
      const o=a+i*golden
      const q=blade?base:base.clone().lerp(elbow,.23+i*.15)
      const r=blade?rng(.08,.27):rng(.115,.227)
      const end=offset(q,o,r,blade?rng(.25,.55)*height:rng(.015,.125))
      const width=name==='bird'?.106:blade?.031:name==='cosmos'?.016:.068
      if(name==='lupine'||name==='cosmos'){
        for(let l=-2;l<=2;l++)leaf(b,q,offset(q,o+l*.53,r,.055),.019,green)
      }else if(name==='yarrow'){
        for(let l=0;l<4;l++)for(const d of [-1,1]){
          const small=q.clone().lerp(end,l*.22)
          leaf(b,small,offset(small,o+d,.061,.042),.012,green)
        }
      }else leaf(b,q,end,width*rng(.74,1.15),tint(green,rng(.78,1.42)),blade?2.45:.67)
    }
    if(tall)spire(b,tip,elbow,s,j)
    else head(b,s,tip,s.radius*rng(.88,1.09),j)
  }
}
const grasses:[string,number,number,number,number,number][]=[
  ['oats',0x92ad61,0xe9d694,27,.79,.51],
  ['bunnytail',0x99b663,0xfff1d2,37,.63,.36],
  ['fescue',0x629e9e,0xb6dfd0,57,.48,.46],
  ['sea-grass',0x8eac41,0xe3c765,35,1.08,.41],
  ['fountain',0xa79c4f,0xe0a490,43,.93,.62],
  ['quaking',0x78a64f,0xf8d5a5,26,.76,.32],
]

export function grassesInWind(name:string,b:Batch){
  const [,green,seed,count,h,w]=grasses.find(k=>k[0]===name)!
  const rng=grain(name)
  for(let i=0;i<count;i++){
    const a=golden*i, k=rng(.18,1)
    const p=offset(v(),a,rng(.015,.16))
    const grainHead=i%3===0&&name!=='fescue'
    const tall=h*(.96-k*.49)*rng(.66,1.21)+(grainHead?.32:0)
    const bend=(name==='fountain'?.54:.22)*k
    const end=offset(p,a,w*k,tall)
    const node=offset(p,a,w*k*.28,tall*.65+bend*.42)
    if(grainHead){
      b.rod(p,node,.009,.005,green,3)
      b.rod(node,end,.006,.003,green,3)
      if(name==='oats'||name==='quaking'){
        for(let l=0;l<6;l++){
          const base=node.clone().lerp(end,l/6)
          const dir=a+l*golden
          const c=offset(base,dir,.062,.025)
          b.rod(base,c,.004,.002,green,3)
          if(name==='quaking'){
            b.blob(c.x,c.y-.027,c.z,.028,.032,.022,tint(seed,rng(.79,1.27)),0)
          }else leaf(b,c,offset(c,dir,.029,-.094),.023,seed)
        }
      }else if(name==='bunnytail'){
        b.blob(end.x,end.y+.047,end.z,.043,.082,.043,tint(seed,rng(.88,1.24)),0,.49,-Math.cos(a)*.37)
      }else{
        const len=name==='fountain'?.254:.178
        for(let l=0;l<7;l++){
          const q=offset(end,a,len*k*l/7,len*l/7)
          b.blob(q.x,q.y,q.z,.032,.058,.031,tint(seed,.83+l*.084),0,.19,-Math.cos(a)*k)
        }
      }
    }else{
      const width=name==='fescue'?.023:name==='sea-grass'?.031:.019
      const color=tint(green,rng(.74,1.36))
      const q=offset(node,a+Math.PI*.5,width)
      const r=offset(node,a-Math.PI*.5,width)
      b.tri(p,q,node,tint(color,.73));b.tri(p,node,r,color)
      b.tri(q,end,node,color);b.tri(node,end,r,tint(color,1.24))
    }
  }
}

export function distantFlowers(name:string,b:Batch,medium:boolean){
  const rng=grain(name)
  const grass=grasses.find(r=>r[0]===name)
  if(grass){
    for(let i=0;i<(medium?20:7);i++){
      const end=offset(v(),i*golden,rng(.07,.43),rng(.27,.93))
      leaf(b,v(),end,.033,grass[1],1.55)
      if(i%5===0)b.tri(offset(end,i,.057),offset(end,i+Math.PI,.057),end.clone().addScaledVector(up,.145),grass[2])
    }
    return
  }
  const s=plants.find(k=>k.name===name)!
  const count=medium?Math.min(s.stems,6):3
  const spread=s.stems>=5?.31:.24
  for(let i=0;i<count;i++){
    const a=i*golden
    const end=offset(v(),a,spread*Math.sqrt(i/count),i?rng(.34,.71):.79)
    const left=offset(v(),a,.064)
    const right=offset(v(),a+Math.PI,.055)
    b.tri(left,right,end,s.green)
    b.tri(offset(v(),a+1.57,.062),offset(v(),a-1.57,.062),end,s.green)
    const c=tint(s.petal,rng(.86,1.34))
    if(s.height>1.17&&name!=='sunflower' || name==='muscari'){
      const lo=end.clone().addScaledVector(up,-.24)
      const hi=end.clone().addScaledVector(up,.175)
      for(let j=0;j<4;j++){
        const p=offset(end,j*1.571,.08),q=offset(end,(j+1)*1.571,.08)
        b.tri(lo,p,q,c);b.tri(hi,q,p,tint(c,1.14))
      }
    }else if(medium){
      flower(b,end,s.radius*.93,c,s.heart,6,.22,.61)
    }else{
      for(let j=0;j<5;j++)b.tri(end,offset(end,j*TAU/5,.139,-.086*Math.sin(j*TAU/5)),
        offset(end,(j+1)*TAU/5,.139,-.086*Math.sin((j+1)*TAU/5)),c)
    }
    leaf(b,v(),offset(v(),a+.37,.24,.31),.064,s.green)
  }
}
