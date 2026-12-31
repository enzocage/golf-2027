import type { Vector3 } from 'three'
import { Batch, TAU, tint, v } from '../world/geometry.ts'
import { flower, golden, grain, offset, strata } from './sculpt.ts'

function limestone(b:Batch,x:number,z:number,r:number,h:number,seed=1) {
  const s=Math.sin(seed*3.1)
  const overhang=r*s*.21
  const p=(u:number)=>v(x+overhang*u,h*u,z+.07*r*Math.sin(u*11+seed))
  strata(b,[
    [p(0),r,r*.83,0xb79381],[p(.26),r*.94,r*.88,0xc79471],
    [p(.55),r*.91,r*.81,0xd7b08e],[p(.59),r,r*.8,0xffddb5],
    [p(.63),r*.88,r*.77,0xe7bc95],[p(.92),r*.83,r*.71,0xf5d7aa],
    [p(1),r*.65,r*.6,0xffedc4]
  ],7,.03,.24,seed*921)
}

export function rocks(name:string,b:Batch) {
  const rng=grain(name)
  if(name==='limestone') {
    limestone(b,-.28,-.056,.42,.89)
    limestone(b,.24,.1,.326,.54,13)
    limestone(b,-.31,.27,.273,.41,5)
    limestone(b,.45,-.08,.207,.37,4)
  } else if(name==='cairn') {
    let y=0
    const colors=[0x86828e,0xb6b8bf,0xe09b74,0x918394,0xd8cfba,0xb88872,0xf9dfaa]
    colors.forEach((tone,i)=>{
      const r=.39-i*.049
      const h=r*rng(.34,.55)
      b.blob(.037*Math.sin(i*2),y+h*.9,0,r,h,r*.91,tone,1,.04,rng(-.12,.12))
      y+=h*1.74
    })
    return
  } else if (name==='rock-arch') {
    // Uneven extrados and eroded underside run through the whole depth.
    const steps=13
    let prev:Vector3[]=[]
    for(let i=0;i<=steps;i++){
      const a=i/steps*Math.PI
      const point=(r:number,z:number)=>v(Math.cos(a)*r,Math.sin(a)*r*1.1,z)
      const inner=rng(.31,.38), outer=rng(.56,.72)
      const row=[point(inner,.14),point(outer*.89,.21),point(outer,.138),
        point(outer,-.119),point(outer*.9,-.173),point(inner,-.123)]
      const tones=[0xf2c593,0xfbe0bb,0xffebc3,0xfad3a0,0xeec296,0xb17f68]
      if(i) row.forEach((p,j)=>{
        const k=(j+1)%row.length
        b.quad(prev[j],p,row[k],prev[k],tint(tones[j],rng(.87,1.08)))
      })
      prev=row
    }
    limestone(b,-.59,.08,.23,.414,45)
    limestone(b,.554,.061,.215,.281,1)
  } else {
    for(let j=0;j<5;j++) {
      const r=rng(.23,.36)
      const p=offset(v(),j*golden,.29)
      strata(b,[
        [p,r,r,0x5c7887],[v(p.x,.094,p.z),r*.96,r*.89,0x48677a],
        [v(p.x,.113,p.z),r*.99,r*.9,0xb6e5d1],
        [v(p.x,.129,p.z),r*.86,r*.79,0x85ae94],
        [v(p.x,rng(.152,.43),p.z),r*.55,r*.57,0xa1a3ae]
      ],7,.099,.19,11*j)
    }
  }
  for(let i=0;i<11;i++) {
    const p=offset(v(),i*golden,rng(.59,.77)),r=rng(.029,.119)
    b.blob(p.x,.04,p.z,r,.84*r,1.21*r,name==='tide'?0x999fad:0xe8c39b,0,.13)
  }
}

function shell(b:Batch,p:Vector3,a:number,size:number,tone:number){
  const q=(j:number)=>offset(p,a+(j-7)*.161,size*(j%2?.96:1),size*(.15+.099*(j%2)))
  const ridge=(j:number)=>offset(p,a+(j-7)*.161,size*.59,size*(.31+.115*(j%2)))
  for(let j=0;j<14;j++){
    const c=tint(tone,j%2===0?.85:1.04)
    b.tri(p,ridge(j+1),ridge(j),c)
    b.quad(ridge(j),ridge(j+1),q(j+1),q(j),c)
    const l=q(j),r=q(j+1)
    l.y*=.31
    r.y*=.31
    b.quad(q(j),q(j+1),r,l,tint(tone,1.12))
    b.tri(p,l,r,c)
  }
}

function coral(b:Batch,p:Vector3,a:number,s:number,depth:number,phase:number) {
  const end=p.clone().add(v(Math.sin(a)*s,Math.cos(a)*s,Math.sin(phase*4)*s*.23))
  const color=tint(0xee635d,1.26-depth*.086)
  b.rod(p,end,s*.24,s*.17,color,6)
  b.blob(end.x,end.y,end.z,s*.186,s*.203,s*.196,depth===0?0xffbe83:color,0)
  if(depth>0) {
    coral(b,end,a*.63+.48+.156*Math.sin(phase),s*.81,depth-1,phase*1.43)
    coral(b,end,a*.62-.64+.22*Math.cos(phase),s*.79,depth-1,phase*2.39)
  }
}

export function shore(name:string,b:Batch){
  const rng=grain(name)
  if(name==='driftwood') {
    const route=[v(-.67,.031,0),v(-.49,.121,.06),v(-.03,.15,-.013),v(.39,.061,0),v(.69,.066,.054)]
    for(let i=1;i<route.length;i++) {
      b.rod(route[i-1],route[i],.091,.081,i%2===0?0xbd916c:0xc89974,8)
      for(let j=0;j<5;j++){
        const d=v(0,Math.sin(j*.77)*.079,Math.cos(j*.77)*.079)
        b.rod(route[i-1].clone().add(d),route[i].clone().add(d),.017,.009,0xe3bd8f,5)
      }
    }
    for (const sign of [-1,1]) {
      const joint=v(-.21*sign,.38,sign*.169)
      b.rod(route[2],joint,.069,.038,0xdcb789,6)
      b.rod(joint,offset(joint,sign,.19,.076),.042,.016,0xe9c99b,6)
      b.rod(joint,offset(joint,sign*2.59,.17,.157),.039,.009,0xcd9d70,6)
    }
  } else if (name==='shells') {
    shell(b,v(-.247,0,.04),.31,.501,0xfaa98b)
    shell(b,v(.318,.01,.291),-.91,.382,0xffe6c6)
    shell(b,v(-.31,.014,-.044),-1.81,.303,0xf7cb84)
    for(let j=0;j<28;j++){
      const p=offset(v(),j*golden,rng(.31,.64))
      const r=rng(.017,.068)
      b.blob(p.x,r*.66,p.z,r,r*.75,r*.91,j%3?0xeeccab:0xfff0cf,0)
    }
  } else if(name==='lily') {
    for (let j=0;j<7;j++){
      const p=offset(v(),j*golden,j===0?0:rng(.29,.48),rng(0,.026))
      const r=j===0?.26:rng(.12,.24)
      for(let i=0;i<15;i++){
        const a=i*TAU/16+j
        b.tri(p,offset(p,a+TAU/16,r,.019),offset(p,a,r,.019),tint(0x5ea15d,rng(.78,1.04)))
      }
      if(j%3===0) {
        const c=p.clone().add(v(0,.029,0))
        flower(b,c,r*.76,0xf788b3,0xffd854,9,.36,.15)
        flower(b,c,r*.52,0xffc7d2,0xffdc5d,7,1.1,.13)
      }
    }
  } else {
    coral(b,v(),-.22,.211,5,1.47)
    coral(b,v(),.68,.189,4,1.121)
    coral(b,v(),-.89,.142,4,2.1)
    coral(b,v(),.49,.143,4,3.8)
    b.blob(0,0,0,.24,.094,.16,0xd99372)
  }
}
