import * as T from 'three'
import { Engine, FixtureKind as Kind, type Hole, type Fixture } from '../engine'
import { Batch, TAU, random, tint, v } from './geometry'
import { cream, gold, ink, type Sun } from './sun'

const terracotta = 0xe48b58, clay = 0xcb684d, wood = 0x835546, blue = 0x3a7289, jade = 0x27958c

// True barrel vaults. Spring, span and depth are the same dimensions the
// collision routine uses, so a low shot can thread any opening.
function vault(batch:Batch,o:Fixture,sun:Sun) {
  const {x,y,z,rx,rz,height} = o, stone=sun.pal.stone
  const natural=o.kind===Kind.arch
  const r=rx*.79, spring=y+height-3.4-r
  const count=natural?9:15
  const color=natural ? stone.clone().lerp(new T.Color(0xe4ba89),.55) : stone
  for (const sign of [-1,1]) {
    const px=x+sign*(r+rx)*.5
    // Footings extend down through the cliff edge and to the sea bed.
    batch.box(px,(spring-3)*.5,z,rx-r,spring+3,rz*2,color)
    batch.box(px,spring+r*.5,z,rx-r,r,rz*2,color)
    if(!natural){
      batch.box(px,spring,z,rx-r+.46,.43,rz*2+.49,tint(stone,.83))
      batch.box(px,y+7,z,rx-r+.59,1.3,rz*2+.58,tint(stone,.8))
    }
    else batch.blob(px,spring-.61,z,(rx-r)*1.23,r*.93,rz*1.17,color,1,.08)
  }
  for(let i=0;i<count;i++){
    const a= Math.PI*i/count, b=Math.PI*(i+1)/count
    const l=x+r*Math.cos(a), right=x+r*Math.cos(b)
    const low=spring+r*Math.sin(a), high=spring+r*Math.sin(b)
    const top=spring+r+.03
    for(const side of [-1,1]){
      const f=z+side*rz
      batch.quad(v(l,low,f),v(right,high,f),v(right,top,f),v(l,top,f),tint(color,1-.045*(i%3)))
      if(!natural){
        const edge=(t:number,d:number)=>v(x+(r+d)*Math.cos(t),spring+(r+d)*Math.sin(t),f+.055*side)
        batch.quad(edge(a,0),edge(b,0),edge(b,.67),edge(a,.67),tint(color,(i%2===0?.81:.91)))
      }
    }
    batch.quad(v(l,low,z-rz),v(right,high,z-rz),v(right,high,z+rz),v(l,low,z+rz),tint(color,.73))
  }
  batch.box(x,y+height-1.7,z,2*rx,3.4,rz*2,color)
  if(natural) {
    for(let i=-3;i<=3;i++)
      batch.blob(x+i*rx*.29,y+height-1.1,z,rx*.26,3.2-.17*i,rz*1.32,tint(color,1+i*.047),1,.09)
  } else {
    batch.box(x,y+height-.41,z,2*rx,.84,rz*2+.84,tint(stone,1.05))
    batch.box(x,y+height-1.13,z,2*rx,.33,rz*2+.32,tint(stone,.75))
  }
}

function sailboat(hull:number, stripe:number) {
  const boat=new Batch()
  const outline=[[-2.9,-.85],[-2.9,.85],[.82,1.04],[3.6,0],[.82,-1.04]]
  const deck=v(0,1.08,0)
  for(let i=0;i<5;i++){
    const [x,z]=outline[i], [nx,nz]=outline[(i+1)%5]
    const point=(x:number,z:number,y:number)=>v(x*(.74+.25*y),y,z*(.52+.45*y))
    boat.quad(point(x,z,.12),point(nx,nz,.12),point(nx,nz,.78),point(x,z,.78),hull)
    boat.quad(point(x,z,.78),point(nx,nz,.78),point(nx,nz,1.12),point(x,z,1.12),cream)
    boat.tri(point(x,z,1.12),point(nx,nz,1.12),deck,0xeab785)
  }
  boat.box(-.5,1.33,0,2.1,.64,1.15,cream)
  boat.box(-.5,1.38,0,1.7,.28,1.2,blue)
  boat.post(.38,.95,0,8.35,.065,.037,wood,6)
  boat.tri(v(.23,9.12,0),v(-2.39,2.49,.21),v(.23,2.49,0),0xfff9e8)
  boat.quad(v(.23,3.52,-.018),v(-1.95,3.52,.157),v(-2.08,3.17,.169),v(.23,3.17,-.018),stripe)
  boat.tri(v(.55,8.6,0),v(.55,1.79,-.08),v(3.19,1.79,-.14),0xfff3d9)
  boat.tri(v(.39,9.31,0),v(.39,8.76,0),v(-.67,9.12,.12),stripe)
  return boat
}

function cottage(batch:Batch,x:number,y:number,z:number,w:number,h:number,d:number,roof:number,trim:number,lit:boolean) {
  const color = x%2>1 ? 0xffe6bc : 0xfff5df
  const top=y+h
  batch.box(x,y+h/2-1,z,w,h+2,d,color)
  batch.box(x,top-.24,z,w+.38,.37,d+.36,0xeecf9e)
  const angle=.34
  for (const side of [-1,1]) {
    batch.box(x,top+d*.087,z+d*.25*side,w+.68,.34,d*.575,roof,0,0,angle*side)
    const dx=x+side*w*.5
    batch.tri(v(dx,top,z-d*.5),v(dx,top,z+d*.5),v(dx,top+d*.175,z),color)
    const front=z+side*(d/2+.033)
    for (let j=0;j<3;j++){
      const wx=x+(j-1)*w*.3
      batch.box(wx,top-1.48,front,w*.12,1.64,.17,lit ? 0xffca63 : trim)
      batch.box(wx,top-2.37,front,w*.16,.18,.46,cream)
      batch.box(wx,y+1.23,front,w*.13,2.55,.14,trim)
    }
    for (const dz of [-.21,.21]) batch.box(dx,top-1.47,z+dz*d,.2,1.47,d*.18,lit?0xffde96:trim)
  }
  batch.box(x+w*.29,top+d*.15,z+.37,.73,1.9,.72,color)
  batch.box(x+w*.29,top+d*.15+.96,z+.37,1.06,.22,1.04,roof)
  if(trim===jade){
    batch.blob(x-w*.4,y+h*.54,z-d*.5,1.04,1.94,.72,0xaa5487,1,.16)
    batch.blob(x-w*.23,y+h*.81,z-d*.5,1.63,.66,.82,0xdb73a4,1,.23)
  }
}

function tower(base:Batch,o:Fixture,sun:Sun) {
  const rotor=new Batch()
  const {x,y,z,rx,height}=o, tall=o.kind===Kind.light
  // Striped terra-cotta lighthouse or a mill with eight sailcloth vanes.
  if(tall) {
    const colors=[clay,0xffddb4,clay,0xffddb4,clay]
    for(let i=0;i<5;i++)
      base.post(x,y+i*4,z,4.03,rx-.45*i,rx-.45*(i+1),colors[i],14)
    base.post(x,y+19.7,z,1,3.3,4.45,ink)
    base.post(x,y+20.7,z,.37,4.46,4.46,cream)
    base.post(x,y+21,z,3.25,2.57,2.57,0xffdd72,12)
    for(let i=0;i<10;i++){
      const a=i/10*TAU
      base.post(x+Math.cos(a)*2.58,y+21,z+Math.sin(a)*2.58,3.27,.14,.12,ink,5)
    }
    base.post(x,y+24.14,z,2.8,3.53,.1,blue,12)
    base.post(x,y+26.58,z,1.8,.12,.1,ink,6)
  } else {
    base.post(x,y-.8,z,height+.9,rx,rx*.72,cream,14)
    base.post(x,y+height,z,4.4,4.58,.21,clay,14)
    base.rod(v(x,y+height-2,z),v(x,y+height-2,z-6.1),.26,.46,wood)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      const end=(r:number,t:number)=>v(Math.cos(t)*r,Math.sin(t)*r,0)
      rotor.rod(v(),end(12,a),.15,.095,wood,5)
      rotor.tri(end(2.2,a),end(11.6,a),end(10.2,a+.35),0xfff7df)
      rotor.rod(end(12,a),end(12,a+TAU/8),.044,.044,wood,4)
    }
    rotor.post(0,-.52,0,1.04,.52,.52,terracotta)
  }
  base.box(x,y+1.79,z-rx+.15,2.14,3.56,.54,blue)
  for(const height of [7.6,12.4,16.3]) base.box(x,y+height,z-rx+height*.09,1.05,1.65,.55,ink)
  const sails=rotor.mesh(sun.solid)
  sails.position.set(x,y+height-2,z-5.8)
  return sails
}

export type Animate = (t:number) => void

export function landmarks(world:T.Group,e:Engine,h:Hole,sun:Sun,items:Fixture[]) {
  const masonry = new Batch(), harbor = new Batch(), lamps = new Batch()
  const rng = random(h.n*447)
  const updates:Animate[]=[]
  const n=h.n, pal=sun.pal
  for(const o of items) {
    if(o.kind===Kind.arcade || o.kind===Kind.arch) vault(masonry,o,sun)
    if(o.kind===Kind.wall) {
      for(let i=0;i<22;i++){
        const z=o.z-o.rz+4*i+2
        masonry.box(o.x,o.y+o.height*.5,z,o.rx*2,o.height,3.96,tint(pal.stone,rng(.91,1)))
        masonry.box(o.x,o.y+o.height,z,o.rx*2+.32,.37,3.99,pal.stone)
      }
    }
    if(o.kind===Kind.mill || o.kind===Kind.light) {
      const sails=tower(masonry,o,sun)
      if(o.kind===Kind.mill) {
        world.add(sails)
        updates.push(t=>{ sails.rotation.z=t*.19 })
      } else {
        sails.geometry.dispose()
        lamps.post(o.x,o.y+21.18,o.z,2.86,2.57,2.57,0xffeda9,10)
      }
    }
  }

  // A waterfront of warm plaster, blue shutters and pantile roofs. On the
  // return trip the same facades light up and the mooring lamps are lit.
  if(n===1 || n===18) {
    for(let i=0;i<17;i++) {
      const row=i%2, x=31+row*11, z=h.length-83+i*9.4
      const y=2.8+row*5.2
      const w=rng(7.5,10.4), height=rng(6,11.9)
      harbor.box(x,(y-2)/2,z,12,y+2,21.5,0xe4c89e)
      cottage(harbor,x,y,z,w,height,rng(8.1,13.7),i%3?terracotta:clay,i%2?jade:blue,n===18)
      if(n===18) {
        for(const k of [-1,0,1])lamps.box(x+w*.5+.15,y+height-1.54,z+3.1*k,.1,1.4,1.34,0xffde86)
      }
    }
    harbor.box(56,.59,h.length-10,7,3.3,176,0xd1ae88)
    for(let i=0;i<22;i++){
      const z=h.length-94+i*8
      harbor.post(58,1.7,z,3.63,.125,.11,blue,6)
      lamps.blob(58,5.52,z,.38,.48,.38,n===18?0xffec9c:cream,1)
      if(i%5===0)harbor.box(72,.98,z,27,1.25,2.6,wood)
    }
  }
  if(n===7){
    const x=-23,z=h.length-11
    for(let i=0;i<26;i++){
      const a=i/26*TAU
      const px=x+Math.sin(a)*13.4,pz=z+Math.cos(a)*16.4
      masonry.box(px,2.4,pz,4.1,6.6,1.6,pal.stone,a)
    }
  }
  if(n===8 || n===10) {
    if(n===8) for(let j=0;j<5;j++){
      const z=41+j*42, x=e.route(n,z)
      for(const side of [-1,1])for(let i=0;i<9;i++){
        const px=x+side*(20+i*3)
        const y=e.land(n,px,z-2).y
        masonry.box(px,y-4,z,3,8.4,3.4,pal.stone)
      }
    }
    if(n===10)for(let i=0;i<=12;i++){
      const a=(i/12-.5)*Math.PI*.98
      const x=Math.sin(a)*39,z=h.length+Math.cos(a)*39
      const y=e.land(n,x,z).y
      const size=rng(5,11)
      masonry.post(x,y-.5,z,size,1,.81,pal.stone,9)
      masonry.box(x,y+size-.18,z,2.24,.55,2.24,pal.stone,a)
    }
  }

  // A small headland beyond the green. Keep the seaward side of each
  // fairway open, with occasional sailboats to give the water a scale.
  const side=[2,4,6,7,9,13,15,16,17].includes(n) ? -1 : 1
  const head=n===3 ? 83 : 103
  if(![1,6,9,12,16,18].includes(n)){
    const x=head*side,z=h.length+46
    harbor.blob(x,-2,z,46,16.5,28,pal.stone,1,.1)
    harbor.blob(x,9.1,z,34,8.2,23,0x88af61,1,.07)
    for(let i=0;i<6;i++) {
      const px=x+side*(i*7.9-20), pz=z+9*Math.sin(i*1.7),y=13-i*.49
      harbor.blob(px,y-5.3,pz,10,6.1,8.3,pal.stone,1,.05)
      cottage(harbor,px,y,pz,rng(6,9),rng(6.7,10.1),6.9,terracotta,i%2?blue:jade,false)
      harbor.blob(px-3.7,y+6,pz+1,1.47,rng(5,10),1.46,0x437b62,1,.25)
    }
    harbor.box(x,21,z,4.32,14,4.32,pal.stone)
    harbor.box(x,26.24,z,1.44,2.34,4.5,blue)
    harbor.post(x,28,z,3.52,3.44,0,clay,4)
  }
  for(let i=0;i<11;i++) {
    const z=rng(22,h.length+116)
    const x=side*rng(67,196)
    if(e.land(n,x,z).inland>-13)continue
    harbor.add(sailboat(i%2?blue:jade,i%3?terracotta:gold),v(x,.04,z),rng(-.63,.63),rng(.6,1.36))
  }
  if(masonry.pos.length)world.add(masonry.mesh(sun.solid))
  if(harbor.pos.length)world.add(harbor.mesh(sun.solid,false,false))
  if(lamps.pos.length)world.add(lamps.mesh(sun.unlit,false,false))
  return updates
}
