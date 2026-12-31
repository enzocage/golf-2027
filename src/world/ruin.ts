import * as T from 'three'
import { type Engine, type Fixture } from '../engine'
import { Batch, type Paint, random, tint, v } from './geometry'
import type { Sun } from './sun'

type Place = T.Vector3

// A course of battered limestone, chamfered on plan. The four vertical
// arrises break differently, so even the long surviving piers catch light.
function block(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,c:Paint,wear:number) {
  if(w<.02 || h<.02) return
  const p=w*.5, q=d*.5, f=Math.min(p*.45,q*.4,wear)
  const edge=[[-p+f,-q],[p-f*.82,-q],[p,-q+f*.79],[p,q-f],
    [p-f*.93,q],[-p+f*.73,q],[-p,q-f],[-p,-q+f]]
  const low=edge.map(([a,t])=>v(x+a,y,z+t))
  const high=edge.map(([a,t],i)=>v(x+a,y+h-(i===1 || i===5?.18*f:0),z+t))
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    b.quad(low[i],high[i],high[j],low[j],i%2?tint(c,.87):c)
    b.tri(v(x,y+h,z),high[j],high[i],tint(c,1.08))
    b.tri(v(x,y,z),low[i],low[j],tint(c,.83))
  }
}

function prism(b:Batch,front:Place[],back:Place[],color:Paint) {
  b.quad(front[0],front[1],front[2],front[3],color)
  b.quad(back[3],back[2],back[1],back[0],color)
  for(let j=0;j<4;j++) b.quad(front[(j+1)%4],front[j],back[j],back[(j+1)%4],tint(color,j===0?.73:.97))
}

/** The ruined aqueduct is drawn in two tiers. Build interlocking piers
 * only once at boundaries shared between arches, then fit wedge-shaped
 * voussoirs to the circular soffit, with the largest one at the crown. */
export function aqueduct(b:Batch,e:Engine,spans:Fixture[],sun:Sun){
  const rng=random(84275)
  const stones=[0xffe6bb,0xffdbac,0xeccba3,0xe2ba90,0xf3dbb3,0xffedc9,0xf3cfa9].map(n=>
    new T.Color(n).lerp(sun.pal.stone,.24))
  const stone=()=>stones[Math.floor(rng(0,stones.length))]
  const weather=(t:number)=>tint(stone(),rng(.88,1.04)*t)
  const vines=(x:number,y:number,z:number,width:number,drop:number)=>{
    const g=rng()>.57?0x77973d:0x527844
    for(let i=0;i<8;i++){
      const left=x+width*rng(-.54,.54), span=drop*rng(.19,1)
      const r=width*rng(.097,.219)
      b.blob(left,y-.04,z,r,r*.79,r*.89,tint(g,rng(.91,1.22)),0,.36)
      const sections=Math.ceil(span/.48)
      for(let j=0;j<sections;j++){
        const s=(1-j/sections)*r
        const y1=y-j*.48
        const xx=left+.13*Math.sin(j+i*1.6)
        b.blob(xx,y1-.19,z,s*.81,.48,s*.61,tint(g,rng(.65,1.39)),0,.22,.13*Math.sin(j))
        if (j%3===0 && i%4===0) {
          b.blob(xx-.12,y1,z-r*.44,.205,.28,.21,0xc35287,0)
        }
      }
    }
  }
  for(const [index,o] of spans.entries()){
    const {x,y,z,rx,rz,height}=o, upper=rx<5
    const radius=rx*.79, spring=y+height-3.4-radius
    const high=(px:number)=>y+e.ruin(px,upper)
    const inset=upper?.53:.91
    const trim=upper?.46:.79
    const foot=upper?y:-1.3
    for(const dir of [-1,1]){
      const px=x+dir*rx
      if(dir===1 && spans.some(o=>o.x-o.rx===px && o.rx===rx))continue
      const top=high(px)
      if(top<y)continue
      const width=(rx-radius)*2
      const base=e.land(9,px,z)
      const floor=upper?y:base.inland<6?foot:Math.max(foot,base.y-2.2)
      const end=Math.min(spring,top)
      const rows=Math.max(1,Math.ceil((end-floor)/(upper?.78:1.04)))
      const step=(end-floor)/rows
      for(let j=0;j<rows;j++){
        const level=floor+j*step
        const w=width*(1+.11*(1-j/rows))
        const shift=rng(-.069,.069)
        block(b,px+shift,level,z,w+rng(-.04,.053),step+.012,2*rz+rng(-.084,.051),weather(.76+j/rows*.2),rng(.12,.45))
        if(!upper && j%3!==0){
          const cut=rng(-.29,.35)
          block(b,px+(cut-w*.49)*.48,level+.031,z-rz,w*.45+cut,step-.07,.181,weather(.95),.12)
        }
      }
      if(top>spring){
        block(b,px,spring-.61*trim,z,width+.52*trim,.66*trim,rz*2+.72*trim,weather(.94),.19)
        block(b,px,spring-.78*trim,z,width+.18*trim,.17*trim,rz*2+.34*trim,weather(.69),.087)
        // The narrow strip of masonry above the capital between two arch rings.
        let level=spring
        const w=width-2*inset
        while(level<top){
          const span=Math.min(top-level,rng(.68,1.03))
          block(b,px,level,z,w+.14,span+.016,rz*2-.08,weather(.87),.108)
          level+=span
        }
      }
      if(!upper) {
        if(base.inland<6) {
          block(b,px,-.92,z,width+1.72,3.8,2*rz+1.82,weather(.67),.57)
          block(b,px,2.85,z,width+1.41,.4,2*rz+1.59,weather(.79),.39)
        }
        if(base.inland<.6 || base.lie>=4)for(let k=0;k<14;k++){
          const a=rng(0,6.284)
          const bx=px+Math.cos(a)*rng(1.7,4.7), bz=z+Math.sin(a)*rng(1.9,5.1)
          const g=e.land(9,bx,bz)
          const s=rng(.26,1.53)
          if(g.inland<.6 || g.inland>3.9)
            b.blob(bx,Math.max(0,g.y),bz,s,s*.8,s*.72,weather(.81),0,.08,a)
        }
      }
      if((index+dir)%2===0 || top<spring+1 || rng()<.24)
        vines(px+rng(-.45,.42),Math.min(top,spring+.3),z-rz-.18,trim*rng(1.7,3.86),upper?1.39:rng(2.41,6.12))
      if(!upper && base.inland>4) {
        const tuft=0x78914b
        for(let i=0;i<13;i++){
          const a=i*2.4
          const bx=px+Math.cos(a)*1.78,bz=z+Math.sin(a)*2.22
          const g=e.land(9,bx,bz), scale=rng(.31,.77)
          b.blob(bx,g.y+.13,bz,scale,.813*scale,.97*scale,tint(tuft,rng(.69,1.08)),0,.39)
        }
      }
    }
    const parts=upper?13:19
    const outer=radius+inset
    const point=(a:number,r:number,d:number)=>v(x+r*Math.cos(a),spring+r*Math.sin(a),z+d)
    for(let j=0;j<parts;j++){
      const a=j*Math.PI/parts, c=(j+1)*Math.PI/parts
      const middle=x+Math.cos((a+c)*.5)*(radius+.4*inset)
      const cap=high(middle)
      if (cap<spring+radius*Math.sin((a+c)*.5)+.07)continue
      const key=j===(parts-1)/2
      const depth=rz+(key?.31:rng(.073,.205))
      const outside=outer+inset*(key?.31:rng(-.048,.092))
      const slice=(d:number)=>[point(a,radius,d),point(c,radius,d),
        point(c,outside,d),point(a,outside,d)]
      prism(b,slice(-depth),slice(depth),key?0xffedc7:weather(.95))
      // Recessed spandrels between the arch ring and broken crown.
      const fill=(d:number)=>{
        const p=point(a,outer,d), q=point(c,outer,d)
        return [p,q,v(q.x,Math.max(q.y,cap),q.z),v(p.x,Math.max(p.y,cap),p.z)]
      }
      prism(b,fill(-rz+.047),fill(rz-.047),weather(.87))
    }
    // Uneven parapet, with brick-red bits of the original water channel.
    for(let left=x-rx;left<x+rx;){
      const w=Math.min(rng(1.1,2.38),x+rx-left), bx=left+w*.5
      const level=high(bx)
      if(level>spring+radius+.33){
        const h=trim*rng(.61,1.12)
        const extra=rng(0,.29)
        block(b,bx,level-h+.021,z,w-.016,h+extra,2*rz+rng(.26,.64),weather(1.04),.19)
        if(upper || level>y+26.2) {
          block(b,bx,level-h-.28,z,w-.019,.29,2*rz+.199,0xc58a6a,.106)
          if(rng()<.54)block(b,bx,level+extra,z+.81,w*.81,.27+rng(0,.29),.72,weather(.92),.137)
        }
        if(rng()<.22)vines(bx,level+extra,z-rz-.21,rng(1.06,3.01),rng(1.12,4.55))
        else if(rng()<.44)b.blob(bx,level+.1,z+1,.78,rng(.25,.57),.67,0x93aa4e,0)
        if(rng()<.45)b.blob(bx+.28,level+.12,z+1.12,rng(.49,1.04),rng(.32,.68),.61,weather(1.06),0,.16,rng(-.6,.6))
      }
      left+=w
    }
  }
}
