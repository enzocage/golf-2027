import type { Vector3 } from 'three'
import { Batch, tint, v } from '../world/geometry.ts'
import { golden, leaf, offset, grain, flower } from './sculpt.ts'
import { rosette } from './south.ts'

export function scrub(name:string,b:Batch) {
  const bloom=name==='bougainvillea', herb=name==='rosemary', bay=name==='laurel'
  const color=bloom?0x669641:herb?0x578968:bay?0x3e844d:0x619c4a
  const rng=grain(name)
  for(let i=0;i<(herb?23:12);i++){
    const a=golden*i, k=rng(.01,.38)
    const start=offset(v(),a,k*.29)
    const top=offset(start,a,k,rng(.64,.92)-k*(bay?.88:1))
    const elbow=start.clone().lerp(top,.52)
    elbow.y+=.057
    b.rod(start,elbow,herb?.012:.029,.009,0x95623c,5)
    b.rod(elbow,top,.013,.005,0x7f7139,5)
    if(!herb){
      const clump=elbow.clone().lerp(top,.27)
      b.blob(clump.x,clump.y,clump.z,.163,bay?.265:.153,.166,tint(color,rng(.7,.93)),0,.55,-Math.cos(a)*k,.34)
    }
    const rows=herb?12:8
    for(let j=0;j<rows;j++){
      const u=j/rows
      const root=elbow.clone().lerp(top,u*1.41-.42)
      for(const sign of [-1,1]){
        const theta=golden*j*1.78+a+sign*1.47
        const reach=(herb?.1:.2)*rng(.57,1.14)*(1-u*.31)
        const tip=offset(root,theta,reach,rng(.013,herb?.093:.143))
        leaf(b,root,tip,herb?.013:bay?.053:.035,tint(color,rng(.8,1.31)+u*.18))
      }
      if(herb && j%3===0 && j>=3) {
        const p=offset(root,j,.036,.023)
        flower(b,p,.032,rng()>.5?0x8c8ddd:0xc2b1f2,0xf5ebcc,4)
      }
    }
    if(!herb && !bay) {
      for(let j=0;j<(bloom?8:4);j++){
        const point=offset(top,a+j*golden,rng(.02,.115),rng(-.042,.045))
        const pink=bloom?(j%3===0?0xc92884:0xef438f):(j%2===0?0xfe8ea1:0xef577d)
        if(bloom)b.blob(point.x,point.y-.024,point.z,.085,.084,.085,tint(pink,.94),0)
        flower(b,point,rng(.064,.094),pink,0xffefb5,bloom?3:5,.72)
      }
    }
    if (bay) for (let j=0;j<4;j++) {
      const berry=offset(top,a+j*golden,.052,-.07+j*.016)
      b.blob(berry.x,berry.y,berry.z,.024,.027,.024,0x51436a,0)
    }
  }
}

function basal(b:Batch,p:Vector3,s:number,n:number,c:number,h:number) {
  const rng=grain('blade'+s)
  for(let j=0;j<n;j++){
    const angle=j*golden
    const radius=rng(.016,.14)*s
    const from=offset(p,angle,radius)
    const to=offset(from,angle,rng(.053,.42)*s,rng(.23,1)*s*h)
    leaf(b,from,to,s*rng(.014,.034),tint(c,rng(.74,1.28)),rng(.6,2.4))
  }
}

export function flowers(name:string,b:Batch) {
  const lavender=name==='lavender', poppy=name==='poppy', iris=name==='iris'
  const stem=lavender?0x739856:iris?0x508b61:0x74a13c
  const rng=grain(name)
  basal(b,v(),1,lavender?91:48,stem,iris?.92:.4)
  for(let j=0;j<(lavender?29:iris?5:poppy?7:10);j++) {
    const a=j*golden
    const spread=rng(.031,.423)
    const from=offset(v(),a,spread*.46)
    const top=offset(v(),a,spread,rng(.71,1)-spread*.56)
    const mid=from.clone().lerp(top,.5)
    mid.x+=rng(-.062,.062)
    b.rod(from,mid,.012,.008,stem,4)
    b.rod(mid,top,.009,.006,stem,4)
    for(let i=0;i<5;i++){
      const p=from.clone().lerp(mid,.32+i*.211)
      const tip=offset(p,a+i*golden,.146,rng(.031,.166))
      leaf(b,p,tip,iris?.055:lavender?.013:.032,tint(stem,rng(.9,1.34)))
    }
    if(lavender) {
      const tone=j%3===0?0x9c60bd:j%3===1?0x7664c4:0x967ceb
      for(let i=0;i<6;i++) {
        const point=offset(top.clone().lerp(mid,i*.088),i*golden,.009)
        const rr=.021+.012*Math.sin(i*.72)
        b.blob(point.x,point.y,point.z,rr,.051,rr,tint(tone,1.33-i*.077),0,.41)
      }
    } else if(iris) {
      flower(b,top,.166,0x6453b8,0xffcd3c,3,-.25)
      flower(b,top,.127,0x9582e8,0xffdc62,4,1.31)
      for(let i=0;i<3;i++) {
        const p=offset(top,i*2.094,.055,.091)
        b.blob(p.x,p.y,p.z,.042,.113,.048,0xc0adf8,0,.4,-p.x*.73)
      }
    } else if(poppy) {
      const shade=(j%3===0?0xff7350:0xf04746)
      flower(b,top,.137,shade,0x422f50,5,.59,rng(.3,.93))
      for(let i=0;i<7;i++){
        const p=offset(top,i*.8976,.045,.009)
        b.blob(p.x,p.y,p.z,.011,.016,.011,0x45394d,0)
      }
    } else flower(b,top,rng(.087,.15),0xfff9e3,0xffb521,11,.17,rng(.37,.95))
  }
}

export function field(name:string,b:Batch) {
  const rng=grain(name)
  if(name==='succulent'){
    rosette(b,v(-.17,0,-.013),1,false)
    rosette(b,v(.43,0,.18),.62,false)
    rosette(b,v(.329,0,-.36),.48,false)
  } else if(name==='fern') {
    for(let i=0;i<11;i++){
      const a=i*golden,k=i/11, s=rng(.63,1)
      const point=(u:number)=>offset(v(),a,s*(.63-k*.47)*u,s*((.84+k*.24)*u-u*u*(.68-k*.49)))
      let last=point(0)
      for(let j=1;j<=13;j++){
        const mid=point(j/13)
        b.rod(last,mid,.01-j*.00058,.01-j*.00063,0x8ab545,4)
        const len=.015+.151*Math.sin(j/13*Math.PI)
        if(j>2) for(const dir of [-1,1]){
          const tip=offset(mid,a+dir*.96,len,.012)
          leaf(b,last,tip,.023,tint(0x54a34c,.63+j*.042+k*.47),.54)
        }
        last=mid
      }
    }
  } else {
    const reed=name==='reeds'
    const tone=reed?0x8ca747:0xd9b75e
    basal(b,v(),1,reed?54:124,tone,.83)
    for(let i=0;i<(reed?7:17);i++){
      const a=i*golden
      const from=offset(v(),a,rng(.03,.25))
      const tip=offset(from,a,rng(.03,.229),rng(.65,1.23))
      const joint=tip.clone().lerp(from,.25)
      b.rod(from,tip,.009,.005,tone,4)
      if(reed) {
        b.rod(joint,tip.clone().lerp(joint,.248),.042,.034,0x9c582e,7)
      } else {
        for(let j=0;j<10;j++) {
          const start=joint.clone().lerp(tip,j*.09)
          const end=offset(start,j*golden,.047,.094)
          leaf(b,start,end,.019,tint(0xffdf9c,rng(.77,1.08)))
        }
      }
    }
  }
}
