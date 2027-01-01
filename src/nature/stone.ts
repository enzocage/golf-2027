import { Color, type Vector3 } from 'three'
import { Batch, TAU, random, smooth, tint, v, type Paint } from '../world/geometry.ts'

export type Rng = ReturnType<typeof random>
type Course = [level:number, radius:number, light:number]
type Mineral = { foot:Paint, body:Paint, crown:Paint }
export const chalk:Mineral={foot:0xad8375,body:0xe9c19a,crown:0xffe6c4}
export const basalt:Mineral={foot:0x344557,body:0x778697,crown:0xb1b5b4}
export const travertine:Mineral={foot:0xa87863,body:0xd9a176,crown:0xf9d7a2}

/** Keep split planes sharp. Within a weathered patch join the lighting across
 * shared corners, while leaving a little of the original facets visible. */
export function soften(b:Batch,from:number,amount:number,crease=.4) {
  const sums=new Map<string,Vector3>()
  const normals:Vector3[]=[]
  const n=v()
  for(let i=from;i<b.pos.length;i+=3){
    const key=b.pos[i]+' '+b.pos[i+1]+' '+b.pos[i+2]
    let axis=sums.get(key)
    if(!axis){ axis=v(); sums.set(key,axis) }
    axis.add(n.fromArray(b.norm,i))
    normals.push(axis)
  }
  for(const axis of sums.values())axis.normalize()
  let j=0
  for(let i=from;i<b.pos.length;i+=3){
    const axis=normals[j++]
    n.fromArray(b.norm,i)
    n.lerp(axis,amount*smooth(n.dot(axis),crease,.94)).normalize().toArray(b.norm,i)
  }
}

// Bedding is drawn as a continuous rock mass. Strata share an inclined
// fracture, higher relief on the dry side and an undercut by the waves.
export function block(b:Batch,rng:Rng,x:number,y:number,z:number,r:number,h:number,d:number,angle:number,
  detail:0|1|2=1,mineral:Mineral=chalk) {
  const start=b.pos.length
  const n=[8,13,26][detail]+Math.floor(rng(0,3))
  const drift=rng(-.36,.42), twist=rng(-.17,.23)
  const lip=rng(.3,.55), rise=rng(-.24,.22)
  const crack=rng(.21,.41), crown=rng(.39,.73)
  const phase=rng(0,TAU),phase2=rng(0,TAU),phase3=rng(0,TAU)
  const ledge=rng(.75,1.08)
  const cut=rng(.035,.128)
  const tone=rng(.86,1.04)
  const courses:Course[]=detail===0?
    [[0,1.03,1],[lip,1,.97],[.79,ledge,1.03],[1,crown,1.03]] :
    [[0,1.13,1],[lip-.13,.97,.9],[lip-.06,.9,.72],[lip,1,.9],
    [lip+.075,.986,1.04],[.78,ledge,1],[.92,ledge*.93,1.06],[1,crown,1]]
  if(detail===2) {
    courses.splice(1,0,[.085,1.01,1.04],[.149,1,.84],[.166,1.015,1.1])
    courses.splice(-3,0,[.66,ledge+.026,.96],[.684,ledge-.027,.77],[.712,ledge+.041,1.09])
    courses.push([1.019,crown*.6,1.04])
  }
  const strata=Array.from({length:n},(_,i)=>{
    const a=TAU*(i+rng(-.19,.19))/n
    const u=Math.cos(a),q=Math.sin(a)
    const split=Math.pow(Math.max(0,Math.cos(3*a+phase2)),8)
    const width=1+Math.sin(3*a+phase)*.118+Math.cos(5*a+phase3)*.07+rng(-.043,.044)
    return {a,width,split,rise:u*rise+.072*q+.047*Math.sin(3*a+phase3)+rng(-.035,.035),
      l:rng(.89,1.08), notch:Math.cos(a*2+phase2)*cut}
  })
  const foot=new Color(mineral.foot), body=new Color(mineral.body), top=new Color(mineral.crown)
  const c=Math.cos(angle),s=Math.sin(angle)
  const at=(u:number,t:number,w:number)=>v(x+r*u*c-d*w*s,y+h*t,z+d*w*c+r*u*s)
  let last:Vector3[]=[]
  for(const [j,[level,radius,strength]] of courses.entries()){
    const row=strata.map(k=>{
      const a=k.a+twist*level+.025*Math.sin(k.a*3-level*5+phase3)
      const fracture=k.split*crack*(.36+.63*Math.cos(level*4.6+phase2))
      const q=radius*(k.width-Math.max(.045,fracture)+k.notch*Math.sin(level*8+phase)+rng(-.025,.025))
      const height=level+Math.min(level*3,1)*k.rise*radius+Math.sin(a*4+level*5)*.021
      return at(Math.cos(a)*q+drift*level,height,Math.sin(a)*q+level*.118)
    })
    const col=foot.clone().lerp(body,smooth(level,.04,.68)).lerp(top,smooth(level,.6,1))
    for(let i=0;i<n;i++){
      const m=(i+1)%n
      const k=strata[i]
      const pigment=tint(col,strength*k.l*tone*(1-.22*k.split)*rng(.964,1.042))
      if(j){
        b.quad(last[i],row[i],row[m],last[m],pigment)
      } else b.tri(row[i],row[m],at(0,0,0),foot)
      if(j===courses.length-1)b.tri(row[i],at(drift,1.063,.118),row[m],tint(top,tone*rng(.95,1.06)))
    }
    last=row
  }
  if(detail===2)soften(b,start,.68)
  return at(drift,1.063,.118)
}

/** A water-rolled pebble, with its own local axis and a pale mineral vein. */
export function cobble(b:Batch,rng:Rng,x:number,y:number,z:number,rx:number,ry:number,rz:number,tone:Paint,
  tilt=0,detail=false,quartz=false) {
  const begin=b.pos.length
  const n=detail?28:9
  const phase=rng(0,TAU), lean=rng(-.25,.25)
  const slope=Math.sin(tilt),c=Math.cos(tilt)
  const bands=detail?[-.985,-.89,-.7,-.39,-.17,-.056,.009,.11,.44,.74,.92,.986]:[-.86,-.25,.33,.85]
  const at=(a:number,t:number)=>{
    const r=Math.pow(1-t*t,.39)*(1+.088*Math.sin(a*3+phase)+.053*Math.cos(a*5+2*t)+.019*Math.sin(a*9+phase-4*t))
    const dx=rx*(Math.cos(a)*r+lean*t),dz=rz*r*Math.sin(a)
    const dy=(t+r*(Math.sin(a+phase)*.096+Math.cos(3*a+phase+t)*.044))*ry
    return v(x+c*dx-slope*dy,y+slope*dx+c*dy,z+dz)
  }
  let last:Vector3[]=[]
  bands.forEach((t,j)=>{
    const row=Array.from({length:n},(_,i)=>at(TAU*i/n,t))
    const shade=(.6+.42*smooth(t,-.85,.75))
    const stone=new Color(tone)
    if(quartz&&j===6)stone.lerp(new Color(0xffefd7),.68)
    for(let i=0;i<n;i++){
      const k=(i+1)%n
      if(j)b.quad(last[i],row[i],row[k],last[k],tint(stone,shade*rng(.958,1.042)))
      else b.tri(row[i],row[k],at(0,-1),tint(tone,.53))
      if(j===bands.length-1)b.tri(row[i],at(0,1),row[k],tone)
    }
    last=row
  })
  if(detail)soften(b,begin,.94,.13)
}
