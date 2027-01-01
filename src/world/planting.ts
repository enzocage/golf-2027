import { type Engine, type Fixture, FixtureKind as Kind, type Hole, Lie } from '../engine.ts'
import { random, TAU } from './geometry.ts'
import { wildlifeSites } from './habitats.ts'
import { antiquities } from './antiquity.ts'
import { weighted } from '../nature/priorities.ts'

export type Plant = {
  id:number, x:number, y:number, z:number, yaw:number, scale:number, tone:number,
  slope?:{x:number,z:number}, shape:number, type:'fixture'|'grove'|'rough'|'shore'|'bed'|'find'|'meadow'|'ruin'|'animal'
}

// Catalog numbers are also used in the field guide. A small set of dominant
// shapes ties a hole together, with different undergrowth on its two banks.
type Palette = [trees:number[], scrub:number[], blooms:number[], ground:number[], stones:number[], finds:number[]]
const habitats:Palette[]=[
  [[3,1,20,37,4,43,16],[55,56,39,58],[75,74,89],[91,98,105],[109,118,125],[127,128]],
  [[20,21,3,11,8],[39,40,58,60],[75,83,85],[91,94,97],[109,113,117,118],[131,133,142]],
  [[2,19,21,37,48],[55,57,38,39],[73,75,76],[94,91,93],[109,110,112,118],[127,128,130]],
  [[20,21,20,10,23,29,30],[57,58,63,64],[75,81,86],[93,96,99],[117,120,125],[132,135,137,142]],
  [[1,1,2,1,4,3,12],[57,58,55,67],[74,75,90],[91,100,105],[109,118,121],[131,133,140]],
  [[19,1,16,17,5,6],[57,59,61,55],[74,75,78,79],[91,95,101,107],[115,116,122],[131,132,142]],
  [[14,15,37,49,1,144],[38,55,69,71],[76,80,82],[92,93,106],[112,123,126],[129,136,139]],
  [[3,4,17,42,37,44],[39,40,50,51,54],[74,75,83],[91,94,102],[109,111,114],[127,128]],
  [[20,21,19,4,1,9],[56,57,39,65],[74,75,84],[91,93,103],[109,111,118,121],[127,131,133]],
  [[21,20,7,9,16,3],[56,57,58,62],[73,84,86],[91,94,104],[109,114,117],[127,128,142]],
  [[2,19,22,32,34],[57,38,58,66],[73,75,85],[91,96,107],[109,119,124],[127,128,138]],
  [[37,42,44,47,18,143],[39,38,55,70],[75,80,82],[94,97,108],[109,110,112],[127,128,130]],
  [[3,1,19,20,13,35],[57,55,58,68],[73,73,73,76,77,87],[91,99,105],[109,118,126],[131,134,141]],
  [[19,22,2,20,16],[39,40,45,46,52,53],[74,81,90],[91,94,102],[109,110,115,119],[127,128,142]],
  [[19,19,19,21,24,25,26,27,28,31,32,33,36],[57,58,64,65],[75,81,84],[93,101,106],[120,122,123,124],[132,133,134,135,137,138,140,141,142]],
  [[19,2,22,20,48,37],[57,39,40,55],[73,75,88],[91,93,94],[109,111,112,125],[127,128,130]],
  [[37,41,43,48,49,15,18,144],[38,55,69,70,72],[76,80,82],[92,93,108],[109,112,124],[129,136,139]],
  [[37,1,3,20,21,19,11,4],[55,56,57,39],[73,74,75,89],[91,93,94],[109,118,125],[127,128,131]],
]

// The old tree beside each tee also has a physical trunk and crown in Blood.
// Give each grove an identity and repeat its characteristic silhouette downrange.
const elders=[187,184,182,185,181,186,184,183,181,186,185,182,187,184,183,183,182,187]
const littoral=new Set([127,128,129,130,136,139])
const floating=new Set([129,130,136,139])
const seaOnLeft=new Set([2,4,6,7,9,13,15,16,17])

// Warm harbour, white walls, blues along the strait, amber in the orchards.
// The first two species share most drifts. Others form smaller accents.
const verges=[
  [145,146,153,149,164,169],[160,147,152,157,162,165],[147,172,153,146,162,173],
  [158,159,165,155,168,174],[148,145,164,153,170,146],[149,164,172,147,150,163],
  [151,152,161,154,166,159],[170,145,156,163,148,174],[172,146,160,169,157,167],
  [163,171,154,159,164,150],[157,159,160,166,167,168],[166,153,151,154,168,174],
  [158,150,157,165,152,162],[169,173,148,146,171,172],[155,154,151,157,162,167],
  [153,173,152,169,168,148],[161,166,158,156,167,171],[170,145,172,168,146,174],
]

export function planting(e:Engine,h:Hole,fixtures:Fixture[]=e.objects(h.n)) {
  const {n,length}=h, rng=random(n*178377+37951)
  const [trees,bushes,blooms,herbs,rock,finds]=habitats[n-1].map(weighted)
  const pick=(ids:number[])=>ids[Math.floor(rng(0,ids.length))]
  const sea=seaOnLeft.has(n)?-1:1
  const plants:Plant[]=[]
  const land=(x:number,z:number)=>e.land(n,x,z)
  const groves=new Map<string,Plant[]>()
  function sow(id:number,x:number,y:number,z:number,scale:number,type:Plant['type'],yaw=rng(0,TAU),shape=rng(.91,1.13)) {
    if(id===2)yaw=sea>0?Math.PI+.24:.26
    const p={id,x,y,z,yaw,scale,tone:rng(.84,1.14),type,shape}
    plants.push(p)
    if(type==='grove'||type==='fixture'){
      const key=Math.floor(x/9)+','+Math.floor(z/9)
      if(!groves.has(key))groves.set(key,[])
      groves.get(key)!.push(p)
    }
  }
  function free(x:number,z:number,r:number) {
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const bin=groves.get((Math.floor(x/9)+i)+','+(Math.floor(z/9)+j))
      if(bin?.some(p=>(p.x-x)**2+(p.z-z)**2<(r+p.scale*.24)**2))return false
    }
    return true
  }
  function protectedArea(x:number,z:number) {
    if(Math.hypot(x,z-length)<h.radius+4 || Math.hypot(x,z)<13.7)return true
    if((n===18||n===1)&&x>22&&z>length-98)return true
    if(n===10 && z>length-5 && Math.hypot(x,z-length)<43)return true
    if(n===9 && Math.abs(z-193)<6)return true
    if(n===14 && Math.abs(z-139)<7 && Math.abs(x+19)<17)return true
    if(n===16 && Math.hypot(x-19,z-length-14)<9)return true
    if(n===6 && Math.hypot(x-53,z-205)<9)return true
    return false
  }
  // Precise silhouettes in the playing corridor match the Blood obstacles.
  for(const o of fixtures) {
    if(o.kind>Kind.pine)continue
    const elder=o.kind===Kind.olive && o.z<29
    const id=o.kind===Kind.cypress?20:o.kind===Kind.pine?19:n===5?pick([1,1,1,4,3]):n===11?2:1
    const yaw=rng(0,TAU)
    sow(elder?elders[n-1]:id,o.x,o.y-(elder?.23:.093),o.z,o.height,'fixture',
      elder?(o.x<0?.21:Math.PI-.16)+.27*Math.cos(n*4.32):yaw,1)
  }

  // Patches follow the undulating fairway rather than a rectangular noise map.
  // Sparse, low plants on the seaward side leave windows to the horizon.
  for(let i=0;i<length*.458+14;i++) {
    const z=rng(-29,length+37)
    const onCoast=rng()<.15
    const sign=onCoast?sea:-sea
    const x=e.route(n,z)+sign*(e.width(n,z)+rng(7,onCoast?19:62))
    const id=pick(trees)
    const count=Math.floor(rng(2,8))
    for(let j=0;j<count;j++){
      const a=j*2.3999, d=j===0?0:Math.sqrt(j)*rng(3.2,7.4)
      const px=x+d*Math.cos(a),pz=z+d*Math.sin(a)
      const g=land(px,pz)
      if(g.inland<6.9 || g.lie<4 || g.lie===Lie.sand || g.lie===Lie.stone || protectedArea(px,pz))continue
      const edge=Math.abs(g.lateral)-e.width(n,pz)
      if(edge<6.1 && pz>0 && pz<length)continue
      const tall=j===0?rng(8.9,14.4):rng(4.5,11.8)
      const s=tall*(onCoast?.67:n===15?1.24:1)
      if(!free(px,pz,s*.234))continue
      const variant=rng()>.78?pick(trees):id
      sow(variant,px,g.y-s*.046,pz,s,'grove')
      for(let k=0;k<2;k++){
        const angle=rng(0,TAU)
        const xx=px+Math.cos(angle)*s*.23,zz=pz+Math.sin(angle)*s*.23
        const base=land(xx,zz)
        if(base.inland<4||base.lie<4 || protectedArea(xx,zz))continue
        const find=pick(finds)
        const object=k===0 && !littoral.has(find) && rng()<.58
        sow(object?find:pick(bushes),xx,base.y-.097,zz,object?(find===142?.3:find===134||find===135||find===140||find===141?.58:1.55):rng(.98,2.44),object?'find':'rough')
      }
    }
  }

  // Colour in drifts, each with a dominant species and loose satellite clumps.
  for(let i=0;i<length*.93+20;i++) {
    const sign=rng()<.53?-sea:sea
    const z=rng(-20,length+32)
    const x=e.route(n,z)+sign*(e.width(n,z)+rng(.68,sign===sea?13.8:28.1))
    const dominant=pick(bushes), seed=pick(blooms), leaf=pick(herbs)
    const flowers=rng()>.32
    for(let j=0;j<13;j++){
      const a=j*2.4+rng(-.52,.52), d=Math.sqrt(j)*rng(.39,1.48)
      const px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d*1.52
      const g=land(px,pz)
      if(g.inland<3.96 || (g.lie!==Lie.rough && g.lie!==Lie.lavender) || protectedArea(px,pz))continue
      const big=j<3 && Math.abs(g.lateral)>e.width(n,pz)+2.5
      const blossom=!big && flowers && j%3!==0
      const id=big?dominant:blossom?(g.lie===Lie.lavender?73:seed):leaf
      const s=big?rng(.93,2.44):blossom?rng(.34,.81):rng(.22,.91)
      sow(id,px,g.y-s*.082,pz,s,'rough')
    }
    if(i%3!==0)continue
    const id=pick(rock.filter(r=>r!==110&&r!==112))
    for(let k=0;k<4;k++){
      const px=x+rng(-3,3),pz=z+rng(-3,3)
      const g=land(px,pz)
      if(g.inland<4.2||g.lie<4||g.lie===5||protectedArea(px,pz))continue
      const s=k===0?rng(1.43,4.32):rng(.45,1.84)
      sow(id,px,g.y-s*.18,pz,s,'rough')
    }
  }

  // Low borders behind the sand, framing the pin without blocking a putt.
  for(let i=0;i<67;i++){
    const a=rng(-.65,Math.PI+.65)
    const radius=h.radius+rng(4.2,12.1)
    const x=Math.cos(a)*radius,z=length+Math.sin(a)*radius
    const g=land(x,z)
    if(g.inland<4 || g.lie<4 || g.lie===Lie.sand || g.lie===Lie.stone || protectedArea(x,z))continue
    sow(i%4?pick(blooms):pick(bushes),x,g.y-.086,z,i%4?rng(.39,.66):rng(.98,1.84),'rough')
  }

  for(const sign of [-1,1]){
    // Tear-shaped flower beds at the edges of the tee and specimen trees
    // set just beyond. Pull the planting back from the central field of view.
    const main=blooms[0]
    for(let i=0;i<17;i++){
      const z=rng(-3.3,12.2)
      const x=sign*(rng(3.08,6.12)+Math.max(z,0)*.39)
      const id=i%4===0?pick(blooms):main
      const count=Math.floor(rng(4,9))
      for(let j=0;j<count;j++){
        const d=.24*Math.sqrt(j),a=j*2.399+i
        const px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d
        if(Math.abs(px)<2.78)continue
        const g=land(px,pz)
        const kind=j%4===1?pick(herbs):j===0 && Math.abs(px)>4.47?pick(bushes):id
        const s=kind<73?rng(.72,1.3):rng(.23,.63)
        sow(kind,px,g.y-s*.043,pz,s,'bed')
      }
    }
    for(let k=0;k<13;k++){
      const x=sign*rng(6.7,13.2),z=rng(-4.4,14)
      const g=land(x,z)
      if(g.inland<4.7)continue
      const id=k%4===0?pick([109,109,109,109,118,125]):pick(bushes)
      const s=rng(1.29,2.63)
      sow(id,x,g.y-.16,z,s,'bed')
    }
  }

  // Follow the true water line by finding the first coast crossing.
  const shores=finds.filter(id=>littoral.has(id))
  for(let i=0;i<length*.62+12;i++){
    const z=rng(-28,length+29)
    let x=e.route(n,z)
    if(land(x,z).inland<0)continue
    for(let step=0;step<18;step++){
      const d=land(x,z).inland
      if(Math.abs(d)<.12)break
      x+=sea*d*.72
    }
    if(Math.abs(land(x,z).inland)>1.3 || ((n===1||n===18)&&z>length-98))continue
    const id=i%13===0&&rock.includes(110)?110:pick([109,109,112,rock[0]])
    const s=id===110?rng(7.7,14.8):rng(1.8,6.2)
    const dx=x+sea*rng(1.9,11)
    if (land(dx,z).inland>-1.2)continue
    // The sea arch opens out to the water. Eroded stacks can be broad
    // shelves, tilted spurs or taller fingers, even along the same reef.
    const facing=rng(-.44,.44)
    const yaw=id===110?Math.PI*.5+facing:facing+i*2.39996323
    const vertical=rng(.83,1.37)*(id===109?.78+.31*Math.sin(z*.39+dx*.61):1)
    sow(id,dx,-s*(id===112?.038:.09),z,s,'shore',yaw,vertical)
    if(shores.length>0){
      const gift=pick(shores)
      const floatingItem=floating.has(gift)
      const bx=floatingItem?dx+sea*rng(2.7,6.7):x-sea*.19
      const by=floatingItem?(gift===130?-.39:.226):Math.max(.216,land(bx,z).y)
      sow(gift,bx,by,z,gift===127?rng(1.25,2.84):rng(.64,1.41),'find')
    }
  }
  const flora=verges[n-1]
  const grass=[175+(n-1)%6,175+(n+2)%6]
  // Sinuous ribbons hug the contour of the rough. A spiral distribution,
  // variable density and secondary patches avoid rows of identical plants.
  for(let i=0;i<length*.21+16;i++){
    const z=rng(11,length+19)
    const sign=rng()<.57?-sea:sea
    const x=e.route(n,z)+sign*(e.width(n,z)+rng(.6,9.3))
    const flower=flora[Math.floor(rng()**1.7*flora.length)]
    const fleck=pick(flora), blade=pick(grass)
    const size=rng(.64,1.48)
    const count=Math.floor(17*size+4)
    const height=rng(.42,.93)
    for(let j=0;j<count;j++){
      const a=2.39996*j+rng(-.43,.43)
      const d=Math.sqrt(j)*size
      const pz=z+Math.sin(a)*d*1.45
      const px=x+Math.cos(a)*d*.59+.41*Math.sin(pz*.97)
      const g=land(px,pz)
      if((g.lie!==Lie.rough&&g.lie!==Lie.lavender)||g.inland<3.6||protectedArea(px,pz))continue
      const id=j%4===0?blade:j%7===0?fleck:flower
      const s=height*rng(.57,1.26)*(1-j*.009)
      sow(id,px,g.y-s*.061,pz,s,'meadow')
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<39;i++){
      const z=rng(-1.7,13.4)
      const x=sign*(rng(3.21,4.81)+Math.max(z,0)*.39)
      const g=land(x,z)
      if(g.inland<4||g.lie===Lie.water||g.lie===Lie.green)continue
      const id=i%5===0?pick(grass):i%3===0?pick(flora):flora[sign===1?0:1]
      const scale=rng(.37,.84)
      sow(id,x,g.y-.035,z,scale,'meadow')
    }
  }
  const older=random(13046+n*7043)
  // Reuse suitable sites to keep old trees rooted on grass with room around
  // their crowns, safely outside the fairway. Space them irregularly.
  for(let i=0;i<Math.floor(length/83)+2;i++){
    const z=(i+.42)*length/(Math.floor(length/83)+2)+older(-10,16)
    const x=e.route(n,z)-sea*(e.width(n,z)+10.6)
    let best=Infinity,site:Plant|undefined
    for(const p of plants){
      if(p.type!=='grove'||p.id>=181||p.scale<7.9||p.z<26)continue
      const d=(p.x-x)**2+(p.z-z)**2
      if(d<best&&d<44**2){best=d;site=p}
    }
    if(!site)continue
    site.id=i%3===0?elders[n-1]:i%3===1?elders[(n+6)%18]:181+(n+i)%7
    site.scale=Math.min(16,site.scale*1.25)
    site.shape=older(.94,1.19)
    site.y=land(site.x,site.z).y-site.scale*.038
  }
  for(const p of plants){
    if(p.id<181||p.id>187)continue
    const grade=e.slope(n,p.x,p.z)
    const k=Math.max(1,Math.hypot(grade.x,grade.z)/.37)
    p.slope={x:grade.x/k,z:grade.z/k}
  }
  return wildlifeSites(e,h,fixtures,sea,antiquities(e,h,fixtures,sea,plants))
}
