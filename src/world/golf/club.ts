import * as T from 'three'
import { TAU, v } from '../geometry.ts'
import type { Sun } from '../sun.ts'
import type { Design } from './design.ts'
import { Sculpt, mix, shade } from './sculpt.ts'

const steel=0xcddbe3,navy=0x203654,gold=0xf5bd50

function head(kind:number,p:Design){
  const b=new Sculpt()
  if(kind===0){
    // Hollow pear-shaped driver. The plane of the face is at local z=0.
    b.ring([[-.046,.003,.003,0,.057],[-.04,.052,.045,.002,.048],
      [-.021,.075,.061,.001,.056],[.012,.077,.064,0,.056],
      [.03,.069,.056,-.004,.056],[.039,.026,.016,.005,.051]],
      (u,t)=>shade(t>.69?0x385779:navy,.92+.16*Math.cos(u*TAU)),26,3)
    b.apply(0,q=>{q.z=Math.max(q.z,.004)})
    b.oval(0,0,.008,.072,.036,.008,steel,28,12)
    b.tube([[-.064,-.021,.004],[-.026,-.036,.01],[.035,-.036,.015],[.064,-.015,.009]],.0033,p.accent,7,19)
    for(let i=0;i<5;i++){
      const y=(i-2)*.008,d=.059-.0015*Math.abs(i-2)
      b.tube([[-d,y,.001],[0,y,.001],[d,y,.001]],.00074,0x697980,5,8)
    }
    b.oval(0,-.045,.044,.008,.002,.017,gold)
  }else{
    const iron=kind===1,r=iron?.072:.083,d=iron?.021:.045,h=iron?.034:.024
    b.ring([[-h-.002,r*.876,d*.34,0,d*.5],[-h,r,d*.48,0,d*.5],
      [h,r,d*.48,0,d*.5],[h+.003,.061,d*.37,0,d*.5]],iron?steel:navy,32,2,
      (q,a)=>{
        q.x=r*Math.sign(q.x)*Math.abs(Math.cos(a))**.45
        q.z=d*.5*(1+Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.32)
        if(iron)q.y+=.008*Math.max(0,-q.x/r)
      })
    b.oval(.006,.001,d,.057,.018,.006,iron?navy:steel,18,8)
    b.oval(.01,-.001,d+.005,.021,.01,.0025,p.accent,12,8)
    for(let i=-2;i<=2;i++)b.tube([[-r*.87,i*.007,0],[r*.9,i*.007,0]],.0012,iron?0x85a4b9:steel,5,6)
    if(!iron){
      b.oval(0,.001,.049,.048,.022,.035,0x243546)
      b.tube([[0,-.027,0],[0,-.025,.039],[0,-.023,.073]],.0022,gold,6,6)
    }
  }
  return b
}

export function clubs(sun:Sun,p:Design){
  const shaft=new T.Group()
  const b=new Sculpt()
  b.ring([[-.158,.006,.006],[-.155,.017,.017],[-.148,.018,.018],
    [.118,.0145,.0145],[.124,.012,.012]],navy,14,2)
  for(const y of [-.149,-.139,.102,.107,.116]){
    b.ring([[y,.019,.019],[y+.003,.0186,.0186]],y<0?gold:p.accent,14,1)
  }
  b.tube(t=>v(.017*Math.cos(88*t),-.129+.227*t,.017*Math.sin(88*t)),.0009,mix(steel,navy,.59),5,143)
  const rod=new Sculpt()
  rod.ring([[.113,.009,.009],[.318,.0083,.0083],[.81,.0061,.0061],[1,.0055,.0055]],
    u=>mix(steel,navy,.293+.218*Math.sin(u*TAU*2)),13,2)
  rod.ring([[.211,.009,.009],[.326,.009,.009]],navy,12,1)
  rod.ring([[.275,.0094,.0094],[.291,.0094,.0094]],p.accent,12,1)
  rod.ring([[.906,.007,.007],[.958,.013,.013],[1.018,.013,.013]],navy,14,2)
  rod.ring([[.932,.012,.012],[.938,.012,.012]],gold,12,1)
  const bar=rod.mesh(sun.actor)
  shaft.add(b.mesh(sun.actor),bar)
  const heads=[0,1,2].map(n=>head(n,p).mesh(sun.actor))
  shaft.add(...heads)
  return {shaft,bar,heads}
}
