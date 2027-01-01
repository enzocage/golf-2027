import type { Material } from 'three'
import { random, TAU, v } from '../geometry.ts'
import { Sculpt, mix } from '../golf/sculpt.ts'

// A small rooted tuft and a matching sprig for the mouth. Drawn with the
// existing actor material so even a close-up needs no new texture or shader.
function spike(b:Sculpt,x:number,y:number,z:number,r:number,side:number,id:number){
  const stalk=(u:number)=>v(x+r*u*.13,y+r*u*(1-.38*u),z+r*side*u)
  b.tube(stalk,t=>.0045-.002*t,0x6a9153,5,8,1,v(1,0,0))
  const violet=id%2?0x765ae1:0x7355c4
  b.tube(t=>stalk(.61+.39*t),t=>.002+.014*Math.sin(Math.PI*t)**.5,
    (u,t)=>mix(violet,0xddb9ff,.16+.43*t+.11*Math.cos(4*TAU*(u+t))),8,9)
  for(let i=0;i<5;i++){
    const p=stalk(.67+.062*i)
    b.oval(p.x+(i%2?.007:-.007),p.y+.006,p.z,.01,.011,.013,i<2?violet:0xc0a1ff,6,4)
  }
  for(const s of [-1,1]){
    const p=stalk(s<0?.29:.41)
    b.tube(t=>v(p.x+s*.023*t,p.y+.043*t,p.z+.05*side*t),
      t=>.0004+.011*Math.sin(Math.PI*t),0x92be5e,5,6,.47)
  }
}
export function lavender(actor:Material){
  const leaves=new Sculpt(),flowers=new Sculpt(),pick=new Sculpt()
  const rng=random(3287)
  for(let i=0;i<15;i++){
    const d=rng(.048,.123),a=i*2.39
    leaves.tube(t=>v(Math.cos(a)*d*t,d*t*(1.34-.82*t),Math.sin(a)*d*t),
      t=>.001+.014*Math.sin(Math.PI*t),(_,t)=>mix(0x457e53,0xa5cc65,t),5,6,.4)
  }
  for(let i=0;i<4;i++)spike(flowers,rng(-.03,.024),0,rng(-.033,.017),rng(.136,.205),rng(.24,.83),i)
  spike(pick,-.012,0,0,.212,.98,0)
  spike(pick,.002,0,.005,.143,1.08,1)
  const tuft=leaves.mesh(actor),buds=flowers.mesh(actor),sprig=pick.mesh(actor)
  tuft.add(buds)
  tuft.name='Lavendel'
  sprig.name='Brisa · Lavendelzweig'
  sprig.position.set(.18,-.066,.018)
  return {tuft,buds,sprig}
}
