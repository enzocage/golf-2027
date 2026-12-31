import type { Vector3 } from 'three'
import { Batch, TAU, tint, v } from '../world/geometry.ts'
import { golden, leaf, offset, grain, strata } from './sculpt.ts'

function cypress(b: Batch, x: number, y: number, z: number, scale: number) {
  const sway = .028 * Math.cos(x * 13 + 1)
  const center = (h: number) => v(x + sway * scale * h ** 2, y + h * scale, z)
  b.rod(center(0), center(.8), .031*scale, .011*scale, 0x915c3e)
  const color = x === 0 ? 0x31705c : x < 0 ? 0x447f57 : 0x4d8752
  const w = .093 * scale
  strata(b, [
    [center(.12), w*.46, w*.5, color],
    [center(.22), w*.94, w, tint(color,.78)],
    [center(.39), w*1.10, w*1.1, color],
    [center(.64), w*.88, w*.83, tint(color,1.08)],
    [center(.82), w*.57, w*.56, tint(color,1.12)],
    [center(.94), w*.21, w*.26, tint(color,1.21)],
    [center(1), w*.04, w*.04, tint(color,1.42)]
  ], 9, -.23, .14)
  for (let i=0; i<17; i++) {
    const k = i / 17
    const radius = w * (1-k*.63)
    const p = offset(center(.22+.64*k), golden*i, radius*.77)
    b.blob(p.x,p.y,p.z,radius*.45,radius*1.63,radius*.5,
      tint(color,.92+.43*k+.19*Math.sin(i)),0,.16,Math.cos(golden*i)*.12,.3)
  }
}

export function grove(name: string, b: Batch) {
  if (name==='cypress' || name==='cypresses') {
    cypress(b,0,0,0,1)
    if (name==='cypresses') {
      cypress(b,-.166,0,.103,.75)
      cypress(b,.182,0,-.074,.89)
    }
    return
  }
  const rng=grain(name)
  const lemon=name==='lemon', fig=name==='fig', pine=name==='umbrella'
  const juniper=name==='juniper', windswept=name==='olive-wind'
  const lean=windswept?.41:juniper?-.37:.05
  const wood = pine?0xab6549:juniper?0xad785f:lemon?0x996145:fig?0xa38a65:0x917159
  const green = lemon?0x63a447:fig?0x88af45:pine?0x447e58:juniper?0x528168:windswept?0x7fa471:0x84a86a
  const barkRadius = pine?.049:lemon?.052:fig?.086:.107
  const knee = pine?.635:lemon?.39:juniper?.24:windswept?.33:.31
  const joint = v(lean*.53,knee,0)
  const base = v(0,0,0)
  const m1=v(-.026,knee*.36,.018)
  const m2=v(lean*.17+.033,knee*.66,-.018)
  const r=barkRadius
  strata(b, [
    [base,1.4*r,1.45*r,wood],[m1,r,r,tint(wood,.79)],[m2,.77*r,.86*r,wood],
    [joint,.67*r,.64*r,tint(wood,1.05)]
  ],9,.19,.15)
  for (let i=0;i<7;i++) {
    const a=TAU*i/7
    const root=offset(base,a,r*rng(1.7,2.4),.004)
    b.rod(root,offset(m1,a,.61*r),.015,.046,tint(wood,rng(.83,1.14)),5)
    if (!pine && !lemon) b.rod(offset(m1,a,r*.87),offset(m2,a+.22,r*.76),.023,.01,tint(wood,.83),4)
  }
  // Limbs have a distinct crooked elbow and a second fork below the mass of leaves.
  const spokes = fig?6:pine?7:lemon?5:6
  for (let i=0;i<=spokes;i++) {
    const top = i===spokes
    const a=i*TAU/spokes+.32
    const length=top?.038:rng(.22,.37)*(lemon?.72:1)
    const h=top?(pine?.931:lemon?.776:fig?.702:juniper?.51:windswept?.643:.77):
      pine?rng(.76,.886):lemon?rng(.47,.661):juniper?rng(.29,.48):rng(.425,.629)
    const target=offset(v(lean,h,0),a,length)
    if (windswept || juniper) {
      target.x += .13*Math.cos(a)
      target.y -= .06*Math.cos(a)
    }
    const root=joint.clone().lerp(m2,rng(0,.37))
    const elbow = root.clone().lerp(target,.55)
    elbow.y-=rng(.025,.073)
    elbow.x+=rng(-.042,.042)
    const fore=target.clone().lerp(elbow,.45)
    fore.z+=rng(-.073,.073)
    b.rod(root,elbow,r*.59,r*.42,wood,7)
    b.rod(elbow,fore,r*.46,r*.28,tint(wood,.92),6)
    b.rod(fore,target,r*.29,r*.13,wood,6)
    const rr=(top?.242:rng(.176,.254))*(lemon?1.09:1)
    function tuft(p:Vector3, scale:number, shade:number, main=false) {
      const col=tint(green,shade)
      const width=rr*scale
      const height=width*(pine?.41:juniper?.36:windswept?.49:fig?.71:lemon?.97:.66)
      b.blob(p.x,p.y,p.z,width,height,width*.91,col,main?1:0,.35,rng(-.19,.17),.36)
      const amount=lemon?7:fig?9:5
      if (!main)return
      for (let j=0;j<amount;j++) {
        const angle=j*golden
        const rise=rng(-.57,.79)
        const surface=offset(p,angle,width*Math.sqrt(1-rise**2)*.92,rise*height)
        if (lemon && j%2===0) {
          const s=rng(.022,.031)
          b.blob(surface.x,surface.y-.008,surface.z,s,s*1.29,s*.92,0xffcf30,0,.47,rng(-.74,.56))
          leaf(b,surface,offset(surface,angle,.081,.017),.019,0x71a846)
        } else if (fig || !pine) {
          const tip=offset(surface,angle,rng(.044,.109),rng(-.013,.064))
          leaf(b,surface,tip,fig?.044:.017,tint(col,rng(1.18,1.48)))
          if (fig && j%4===0) b.blob(surface.x,surface.y-.021,surface.z,.019,.027,.019,0x745178,0)
        }
      }
    }
    tuft(target,1,top?1.25:rng(.88,1.16),true)
    const fork=offset(target,a+1.4,rr*.84,-rr*.29)
    b.rod(elbow,fork,r*.29,.011,wood,5)
    tuft(fork,.73,rng(.77,.98))
    tuft(offset(target,a-.81,rr*.64,rr*.23),.68,rng(1,1.38))
    if (juniper || windswept) tuft(offset(target,0,lean*.54,.043),.77,rng(.92,1.13))
  }
}
