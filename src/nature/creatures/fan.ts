import { v, smooth, TAU, random } from '../../world/geometry.ts'
import { mix, shade } from '../../world/golf/sculpt.ts'
import { Anatomy, interval } from './rig.ts'
import { feather } from './plumage.ts'

/** Layered train viewed from the front. Each small bundle fans around X,
 * then the whole train drops backwards around Z to trail behind the bird. */
export function peacock(b:Anatomy) {
  const seat=v(-.229,.486,0)
  b.joint('train','body',seat)
  const n=19
  const bundles=Array.from({length:n},(_,i)=>b.joint('fan'+i,'train',seat))
  const rng=random(8421)
  const fans=b.fine?[24,22,18,14,9]:b.near?[21,18,14,11,8]:[15,13,9,7,5]
  for(let row=0;row<fans.length;row++){
    const count=fans[row]
    for(let i=0;i<count;i++){
      const u=(i+.5*(row%2))/(count-1+(row%2))
      const a=(u-.5)*(3.563-row*.105)
      const normal=v(0,Math.cos(a),Math.sin(a))
      const edge=v(0,-Math.sin(a),Math.cos(a))
      const l=(1.288-row*.151)*(.886+.114*Math.cos(a*1.52))+rng(-.016,.016)
      const depth=-.181+.053*row
      const t=seat.clone().add(v(0,.036,.113*Math.sin(a)))
      const path=(p:number)=>t.clone().addScaledVector(normal,l*p)
        .add(v(depth*p-.061*p*p+.058*Math.sin(Math.PI*p),0,0))
      const w=l*Math.sin(1.81/count)*(1+.218*(2-b.tier))
      const k=u*(n-1),index=Math.min(n-2,Math.floor(k))
      b.weight(()=>[bundles[index],bundles[index+1],k-index])
      const green=mix(0x08695d,0x45833e,rng(.07,.96))
      const bronze=mix(0xb38234,0x6ab040,rng(.041,.734))
      const vane=(p:number,z:number)=>{
        const pitch=Math.max(0,Math.sin(Math.PI*p**1.73))
        const size=w*pitch**.386
        const tip=smooth(p,.72,.818)*(1-smooth(p,.924,1))
        const lobe=1-.138*Math.sin(69*p)**6
        return path(p).addScaledVector(edge,z*size*(.746+.314*tip)*lobe).add(v((1-z*z)*.011,0,0))
      }
      b.grid(7,25,(u,t)=>vane(t,u*2-1),(u,t)=>{
        const x=Math.abs(2*u-1),f=.5+.5*Math.sin(101*t-8*x)
        return shade(mix(green,bronze,.354*f+.281*x),.81+.241*f+.127*t)
      })
      if(b.near)b.tube(p=>path(.91*p).add(v(.012,0,0)),p=>.007*(1-.882*p),0xb9a746,5,14)
      if(b.fine&&row<3)for(const z of [-1,1])for(let q=0;q<15;q++){
        const d=.39+.034*q
        const p=vane(d,.577*z),end=vane(d+.052,z*1.074)
        b.grid(1,3,(u,k)=>p.clone().lerp(end,k).addScaledVector(edge,(u-.5)*.005*(1-k))
          .add(v(.004*Math.sin(k*3.14),0,0)),q%3===0?0x5cbd83:0x9ea144)
      }
      // A single raised ocellus carries every concentric colour band.
      const spot=path(.85)
      const layers=b.fine?22:b.near?14:7
      b.grid(22,layers,(u,t)=>{
        const theta=u*TAU
        const z=Math.cos(theta),r=Math.sin(theta)
        return spot.clone().addScaledVector(edge,w*.77*t*z*(1-.141*r))
          .addScaledVector(normal,w*(1.134*r*t+.153*t*t))
          .add(v(.016+.014*(1-t*t),0,0))
      },(u,t)=>{
        const blot=Math.sin(u*TAU)
        const r=t+.153*Math.max(0,-blot)**9*(1-smooth(t,.23,.523))
        if(r<.284)return 0x141d3f
        if(t<.435)return 0x144fb5
        if(t<.544)return 0x049bcc
        if(t<.639)return 0x61d8bc
        if(t<.761)return 0xf1c653
        if(t<.872)return 0xaa742d
        return t<.949?0x077364:0x4ab589
      },true)
    }
  }
  b.part('body')
  for(let i=0;i<17;i++){
    const u=i/16-.5
    feather(b,{start:seat.clone().add(v(.164,.08,.173*u)),end:seat.clone().add(v(-.136,.23-.519*u*u,.711*u)),
      bow:v(.11,.072,.054*u),across:v(0,-.728*u,1),width:.056,color:0x045051,tip:0x209971,detail:true})
  }
  b.actions.push((j,m)=>{
    const fold=interval(m.t,21.85,10.02,19.162,2.14)
    const display=interval(m.t,13.97,2.381,6.936,.728)
    const train=j.get('train')!
    train.rotation.z=1.496*smooth(fold,.14,1)+.038*m.breath
    train.rotation.y=.118*m.glance
    train.rotation.x=.021*m.breath+.038*display*Math.sin(11*m.t)
    for(let i=0;i<n;i++){
      const u=i/(n-1)-.5
      const q=j.get('fan'+i)!
      const ruffle=.011*Math.sin(m.t*21.35-7.94*u)
      const wave=Math.sin(m.t*2.554-6.713*u)*(.012+.031*m.wind)
      q.rotation.x=-3.046*u*smooth(fold,0,.95)+.446*wave+display*ruffle
      q.rotation.z=wave+display*ruffle*1.963
    }
  })
}
