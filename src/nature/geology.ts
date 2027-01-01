import { Color, type Vector3 } from 'three'
import { Batch, TAU, tint, v, smooth, lerp } from '../world/geometry.ts'
import { basalt, block, chalk, cobble, soften, travertine, type Rng } from './stone.ts'
import { flower, golden, grain, leaf, offset } from './sculpt.ts'

// Sparse sea thrift rooting in pockets of soil on the highest ledges.
function thrift(b:Batch,rng:Rng,p:Vector3,s:number) {
  b.blob(p.x,p.y-.019*s,p.z,.093*s,.03*s,.075*s,0x89904c,1,.75)
  const base=p.clone()
  for(let i=0;i<32;i++){
    const a=golden*i
    const root=offset(base,a,rng(.008,.066)*s,-.009*s)
    leaf(b,root,offset(root,a,rng(.01,.048)*s,rng(.014,.064)*s),.007*s,tint(0x779041,rng(.71,1.3)))
    if(i%6===0){
      const tip=offset(root,a,rng(.012,.036)*s,rng(.034,.091)*s)
      b.rod(root,tip,.0027*s,.0019*s,0x657944,4)
      flower(b,tip,.013*s,i%4?0xfe8f99:0xffe6c6,0xffd362,6,.86)
    }
  }
}

function stack(b:Batch,rng:Rng) {
  const high=block(b,rng,-.247,-.011,-.086,.373,.84,.334,.11,2)
  block(b,rng,-.404,-.009,.122,.227,.645,.23,.55,2)
  const p=block(b,rng,.174,-.005,-.054,.369,.539,.306,.11,2)
  block(b,rng,.444,0,-.091,.147,.352,.27,-.67,1,travertine)
  block(b,rng,-.039,0,.243,.188,.35,.21,.45,2)
  block(b,rng,-.513,0,.219,.126,.284,.154,1.61,1)
  block(b,rng,.263,0,.252,.214,.197,.16,.42,1)
  thrift(b,rng,high,.95)
  thrift(b,rng,p,.74)
}

/** A sea arch is cut through a single, scalloped vault. The intrados has
 * its own eroded profile and remains open under the whole span. */
function arch(b:Batch,rng:Rng) {
  const from=b.pos.length
  const n=48,m=26
  const section=(u:number,a:number)=>{
    const t=Math.PI*u
    const c=Math.cos(t),s=Math.sin(t), q=Math.sin(a),w=Math.cos(a)
    const wavy=Math.sin(11*t+.62*Math.sin(a))*.019+.012*Math.sin(23*t+.6*a)
    const joint=Math.pow(.5+.5*Math.cos(t*7+a*.24),9)
    const ragged=.015*Math.sin(t*7+Math.sin(a))+.027*Math.sin(t*5)+.058*Math.cos(t*3)-joint*.04
    const width=.221+.061*Math.cos(t*2)+.041*Math.sin(t*5)+.04*Math.sin(t*11)-.04*joint
    const shear=.04*Math.sin(3*t)+.014*Math.sin(a*4+u)
    const h=.5+.5*Math.sign(q)*Math.pow(Math.abs(q),.79)
    const depth=width*Math.sign(w)*Math.pow(Math.abs(w),.65)+.066*Math.cos(t*2-.5)+.013*Math.cos(t*8+a*5)
    const x=lerp(-.322*c+shear,-.665*c+ragged,h)
    const y=lerp(.413,.708+ragged,h)*s-.006+(.037*Math.sin(t*5+a*.48)+wavy)*s
    return v(x,y,depth)
  }
  let prev:Vector3[]=[]
  for(let i=0;i<=n;i++){
    const row=Array.from({length:m},(_,j)=>section(i/n,j*TAU/m))
    const grain=rng(.91,1.065)
    for(let j=0;j<m;j++){
      const k=(j+1)%m,p=row[j]
      const a=TAU*(j+.5)/m
      const patina=.5+.5*Math.sin(27*p.y+p.x*4+1.6*p.z)
      const tone=new Color(0xad7865).lerp(new Color(0xf1c79b),smooth(Math.sin(a),-.91,.31))
        .lerp(new Color(0xffedc4),smooth(Math.sin(a),.21,1))
        .lerp(new Color(0xb08878),1-smooth(p.y,0,.29))
      if(i)b.quad(prev[j],p,row[k],prev[k],tint(tone,grain*(1-.18*patina**4)*rng(.964,1.032)))
      if(i===n||i===0){
        const center=section(i/n,0).lerp(section(i/n,Math.PI),.5)
        if(i===0)b.tri(row[j],row[k],center,tone)
        else b.tri(row[k],row[j],center,tone)
      }
    }
    prev=row
  }
  soften(b,from,.71)
  block(b,rng,-.572,-.007,.129,.232,.478,.212,.08,2)
  const ledge=block(b,rng,.552,-.004,.074,.214,.312,.276,-.72,2)
  block(b,rng,-.626,-.008,-.15,.202,.392,.24,-.21,2)
  block(b,rng,.65,0,-.145,.214,.226,.183,.32,1,travertine)
  block(b,rng,-.564,0,.35,.17,.184,.126,.93,1)
  thrift(b,rng,section(.331,Math.PI/2),1.04)
  thrift(b,rng,section(.629,Math.PI/2),.84)
  thrift(b,rng,ledge,.56)
}

function tide(b:Batch,rng:Rng) {
  // A wedge of wave-worn, blue-grey rock with an uneven intertidal rim.
  const positions=[
    [-.338,-.021,.239,.366,.248],[-.13,-.246,.239,.428,.216],
    [.192,-.203,.251,.317,.232],[.353,.072,.193,.249,.19],
    [.129,.292,.205,.152,.153],[-.211,.263,.22,.186,.14],
  ]
  for(const [x,z,r,h,d] of positions){
    const p=block(b,rng,x,-.036,z,r,h,d,-.68,2,basalt)
    // Limpets, acorn barnacles, a few sulphur-yellow lichen flecks.
    for(let i=0;i<12;i++){
      const root=offset(p,i*golden,rng(.011,.064),-.009)
      const w=rng(.008,.019)
      if(i%3===0){
        b.blob(root.x,root.y,root.z,w*1.32,.009,w,0xe8a843,0,.64)
      }else{
        b.rod(root,root.clone().add(v(.002,w,0)),w,w*.52,0xe4dbc0,7)
        b.post(root.x,root.y+w,root.z,.0007,w*.336,w*.336,0x624f54,7)
      }
    }
  }
  const center=v(0,.088,.015)
  for(let i=0;i<27;i++) {
    const a=i/27*TAU,k=(i+1)/27*TAU
    const u=offset(center,a,.31),w=offset(center,k,.31)
    b.tri(center,w,u,tint(0x389da0,rng(.92,1.056)))
    b.quad(u,w,v(w.x,0,w.z),v(u.x,0,u.z),0x466976)
    b.tri(v(0,0,0),v(u.x,0,u.z),v(w.x,0,w.z),0x31414c)
  }
  for(const [x,z,len] of [[-.08,.051,.081],[.06,-.019,.044],[.033,.099,.067]]){
    b.tri(v(x,.09,z),v(x+len*.6,.09,z+.009),v(x+len,.09,z),0xbffff1)
  }
}

export function rocks(name:string,b:Batch) {
  const rng=grain(name)
  if(name==='limestone')stack(b,rng)
  else if(name==='rock-arch')arch(b,rng)
  else if(name==='cairn'){
    let y=0
    const colors=[0x86828e,0xb6b8bf,0xe09b74,0x918394,0xd8cfba,0xb88872,0xf9dfaa]
    colors.forEach((tone,i)=>{
      const r=.39-i*.049,h=r*rng(.34,.55)
      cobble(b,rng,.037*Math.sin(i*2),y+h*.94,0,r,h,r*.91,tone,rng(-.063,.06),true,i===1||i===4)
      y+=h*1.904
    })
    return
  }else tide(b,rng)
  const surf=name==='tide'
  for(let j=0;j<21;j++){
    const a=j*golden,r=rng(.029,.121)
    const x=name==='rock-arch'?(j%2?1:-1)*rng(.36,.79):Math.sin(a)*(surf?.53:.61)
    const z=Math.cos(a)*(surf?.45:.428)
    if(j%4===0)block(b,rng,x,-.015,z,r*1.26,r*1.218,r,a,0,surf?basalt:chalk)
    else cobble(b,rng,x,r*.34,z,r,r*.584,1.31*r,surf?0x9ca1aa:0xe8c39b,.132)
  }
}
