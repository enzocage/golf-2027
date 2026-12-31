import type { Vector3 } from 'three'
import { Batch, tint, v } from '../world/geometry.ts'
import { golden, leaf, offset, grain, flower } from './sculpt.ts'

function cactus(b:Batch) {
  function pad(x:number,y:number,z:number,r:number,lean:number,fruit=false) {
    const center=v(x,y,z), angle=Math.sin(lean), rise=Math.cos(lean)
    b.blob(x,y,z,r*.73,r,r*.325,tint(0x739c54,1+y*.4),2,.46,-lean,.29)
    for (let j=-2;j<3;j++) {
      const len = Math.abs(j)===2?1:2
      for (let i=-len;i<=len;i++) {
        const a=i/4, t=j/3
        const local=center.clone().add(v(r*(a*rise+t*angle),r*(t*rise-a*angle),0))
        const size=.032*r
        for (const w of [-1,1]) {
          b.blob(local.x,local.y,z+w*.326*r*Math.sqrt(1-a*a/.53-t*t),size,size,size,0xffdb8a,0)
        }
      }
    }
    if(fruit) {
      for (const k of [-.57,0,.57]) {
        const p=offset(center,0,Math.sin(lean+k)*r*.77,Math.cos(lean+k)*r*.96)
        b.blob(p.x,p.y,p.z,r*.2,r*.256,r*.2,k===0?0xd8366a:0xdf625a,1,.33,-lean-k)
        flower(b,v(p.x,p.y+r*.2,p.z),r*.199,0xffb944,0xffedb5,5)
      }
    }
  }
  pad(0,.15,0,.244,.09)
  pad(-.181,.419,.018,.207,-.886)
  pad(.16,.453,.008,.23,.55)
  pad(-.32,.654,.007,.16,-.26,true)
  pad(.172,.776,.016,.173,-.26,true)
  pad(.389,.558,-.018,.14,1.04,true)
  pad(-.039,.306,.098,.139,-.62)
}

export function rosette(b:Batch, p:Vector3, scale:number, aloe:boolean) {
  const count=aloe?31:26
  for (let j=0;j<count;j++){
    const k=j/count, angle=j*golden
    const base=offset(p,angle,.012*scale,k*.076*scale)
    const len=(aloe?.59:.5)*scale*(1-k*.85)
    const height=scale*(aloe?(.16+.48*k):(.054+k*.24))
    const elbow=offset(base,angle,len*.62,height*.47)
    const tip=offset(base,angle,len,height)
    const width=scale*(aloe?.076:.132)*(1-k*.68)
    const tinting=tint(aloe?0x5ba79b:0x82b68a,.64+.68*k)
    const mid=elbow.clone()
    mid.y-=width*.5
    for(const dir of [-1,1]){
      const l=offset(elbow,angle+Math.PI*.5*dir,width)
      const outer=offset(base,angle+Math.PI*.5*dir,width*.33)
      const edge=offset(l,angle+Math.PI*.5*dir,width*.084)
      b.quad(base,outer,l,mid,tinting)
      b.tri(mid,l,tip,tint(tinting,1.14))
      b.quad(outer,l,edge,outer.clone().lerp(edge,.03),aloe?0xdce89f:0xea9567)
      b.tri(l,tip,edge,aloe?0xffebae:0xf18f72)
      if(!aloe) {
        const extra=offset(l,angle,len*.24,.039*scale)
        b.tri(l,tip,extra,tint(tinting,1.28))
      }
    }
  }
}

function palm(b:Batch, base:Vector3, scale:number, fan:boolean) {
  const rng=grain('coast'+scale)
  const n=fan?7:15
  const p=(j:number)=>base.clone().add(v((fan?.031:.18)*scale*Math.sin(j/n*Math.PI*.71),j/n*scale*(fan?.32:.83),0))
  const r=scale*(fan?.052:.036)
  for(let i=0;i<n;i++) {
    const a=p(i),z=p(i+1)
    const w=1.44-i/n*.45
    b.rod(a,z,r*w,r*w*.86,tint(0xb47646,rng(.91,1.08)),8)
    b.rod(z.clone().lerp(a,.15),z,r*w,r*w*.98,0xd79c62,8)
  }
  const head=p(n)
  b.blob(head.x,head.y,head.z,r*1.77,r*2,r*1.68,0x965836)
  for(let j=0;j<(fan?13:14);j++){
    const k=j/14, a=j*golden
    const hue=tint(fan?0x70a747:0x5fa352,.62+.71*k)
    const len=scale*rng(.34,.48)*(1-k*.46)
    if (fan) {
      const tip=offset(head,a,len*.62,scale*(.48*k-.12))
      b.rod(head,tip,.01*scale,.006*scale,tint(hue,.78),5)
      for (let i=-5;i<=5;i++) {
        const end=offset(tip,a+i*.185,scale*.241,scale*(.26*k-.002-i*i*.004))
        leaf(b,tip,end,.028*scale,tint(hue,1+i*.025),.72,.6)
      }
    } else {
      const pos=(u:number)=>offset(head,a,len*u,scale*(u*(.24+k*.38)-u*u*(.5-k*.25)))
      let prev=head
      for(let i=1;i<=12;i++) {
        const u=i/12
        const mid=pos(u)
        b.rod(prev,mid,.0076*scale*(1-u*.77),.0066*scale*(1-u*.81),0xa7bb51,4)
        const span=scale*(.044+Math.sin(Math.PI*u)*.077)
        if(i>1)for(const dir of [-1,1]){
          const tip=offset(mid,a+dir*.87,span,scale*(-.094-.041*u+.036*k))
          leaf(b,prev,tip,scale*.022,tint(hue,rng(.86,1.12)),.61)
        }
        prev=mid
      }
    }
    if (j<5) {
      const dates=offset(head,a,r*1.67,-r*.91)
      b.blob(dates.x,dates.y,dates.z,r*.81,r*1.44,r*.78,0xe68c3a,0)
    }
  }
}

export function south(name:string,b:Batch) {
  if(name==='prickly')cactus(b)
  else if(name==='agave')rosette(b,v(),1,true)
  else if(name==='fan'){
    palm(b,v(-.19,0,-.041),1,true)
    palm(b,v(.19,0,.091),.64,true)
  } else palm(b,v(),1,false)
}
