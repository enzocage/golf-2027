import type { Specimen } from './models'
import { Batch, tint, v } from '../world/geometry'
import { golden, leaf, offset, grain } from './sculpt'
import { distantFlowers } from './wildflowers'

// Small silhouettes are purposely redrawn. In particular a voxel reduction
// merges the stem, petals and leaves of poppies into a single spiky triangle.
export function distanceModel(s:Specimen,medium:boolean) {
  const b=new Batch()
  const k=s.index+1, rng=grain(s.title)
  const h=s.size.y,w=s.size.x*.47,d=s.size.z*.47
  const spread=(i:number,n:number)=>{
    const a=golden*i, r=i===0?0:Math.sqrt(i/n)
    return v(Math.cos(a)*w*r,0,Math.sin(a)*d*r)
  }
  if(s.group==='wiese'||s.group==='halme'){
    distantFlowers(s.model,b,medium)
  }else if(k>=73 && k<=76){
    const tones=[0x9b75d1,0xf25550,0xfffae9,0x8065cc]
    const count=medium?(k===73?14:7):4
    for(let i=0;i<count;i++){
      const end=spread(i,count)
      const tall=h*(i===0?1:rng(.61,.95))
      end.y=tall*.86
      const root=end.clone().multiplyScalar(.44)
      root.y=0
      const p=v(.021,0,.011)
      b.tri(root.clone().add(p),root.clone().sub(p),end,0x749242)
      b.tri(offset(end,0,.009),offset(end,Math.PI,.009),root,0x80a352)
      const tone=tint(tones[k-73],rng(.77,1.22))
      if(k===73){
        const e=end.clone()
        e.y-=.162
        const tip=end.clone()
        tip.y+=.109
        for(let l=0;l<4;l++){
          const a=offset(end,l*1.571,.046),z=offset(end,(l+1)*1.571,.046)
          b.tri(a,z,tip,tone)
          b.tri(e,z,a,tint(tone,.84))
        }
      } else {
        const head=end.clone()
        head.y+=.021
        const r=k===74?.134:.109
        for(let j=0;j<(medium?8:5);j++){
          const step=medium?Math.PI/4:Math.PI*.4
          const at=(a:number)=>offset(end,a,r,-Math.sin(a)*.074+r*.34)
          b.tri(end,at(j*step),at((j+1)*step),tint(tone,j%2===0?.85:1.04))
        }
        if(medium)b.blob(head.x,head.y,head.z,.034,.036,.034,k===74?0x552447:0xffbc2c,0)
      }
    }
    for(let i=0;i<(medium?23:9);i++){
      const p=spread(i+1,23)
      p.y=h*rng(.16,.53)
      leaf(b,v(),p,.036,0x749340)
    }
  } else if(k>=55&&k<=58){
    const tone=[0x689845,0x7ea24e,0x679076,0x468858][k-55]
    const n=medium?8:4
    for(let i=0;i<n;i++){
      const mid=spread(i,n)
      mid.x*=.74
      mid.z*=.74
      mid.y=h*(i===0?.71:rng(.33,.56))
      const size=rng(.146,.241)
      b.blob(mid.x,mid.y-.043,mid.z,size,h*.28,size,tint(tone,rng(.69,1.22)),0,.4)
      if(medium)b.rod(v(),mid,.026,.016,0x965c44,4)
      if(k===55||k===56) {
        b.blob(mid.x,mid.y+h*.208,mid.z,.143,h*.139,.112,k===55?0xf37995:0xe54687,0,.24)
        if(medium)b.blob(mid.x+.087,mid.y+h*.19,mid.z+.071,.096,h*.086,.094,k===55?0xffabac:0xf778bd,0,.21)
      }
    }
    b.blob(0,h*.27,0,w*.66,h*.267,d*.63,tint(tone,.69),0,.41)
  } else if(k>=91&&k<=93){
    const n=medium?38:14
    for(let i=0;i<n;i++){
      const end=spread(i,n)
      end.y=h*rng(.39,1)
      const base=offset(v(),i*golden,.071)
      leaf(b,base,end,k===93?.071:.034,tint([0xdcbf72,0x829e4f,0x62a349][k-91],rng(.65,1.17)))
      if(i%4===0&&k!==93)b.blob(end.x,end.y-.05,end.z,.049,.12,.045,k===91?0xffedb5:0xb4723c,0)
    }
  } else if(k===37||k===38){
    const crown=v(k===37?.082:0,h*.72,0)
    const mid=v(.037,h*.42,0)
    b.rod(v(-.067,0,0),mid,.042,.034,0xb97e56,6)
    b.rod(mid,crown,.034,.026,0xcc9262,6)
    const n=medium?15:11
    for(let i=0;i<n;i++) {
      const t=i/n
      const tip=offset(crown,i*golden,w*(1-.38*t),h*(-.26+t*.51))
      const color=tint(0x64a44c,.76+t*.44)
      leaf(b,crown,tip,.097,color,1.23)
      if(medium) {
        const p=crown.clone().lerp(tip,.5)
        p.y+=.12
        for(const sign of [-1,1])leaf(b,p,offset(tip,i*golden+sign*1.76,.12,-.031),.055,color)
      }
    }
  } else if(k<=4 || k===19 || k===22){
    const pine=k===19, lean=k===2?.18:k===22?-.156:.02
    const base=v(-lean,0,0)
    const knee=v(-lean*.4,h*(pine?.56:.35),.016)
    const green=k===19?0x438456:k===3?0x72a847:k===4?0x96b851:k===22?0x4f8966:0x84a86a
    const n=medium?8:5
    b.rod(base,knee,h*(pine?.058:.105),.032,0x986951,5)
    for(let i=0;i<n;i++){
      const limb=spread(i,n)
      limb.x=limb.x*.67+lean*.49
      limb.z*=.67
      limb.y=h*(i===0?(pine?.91:.8):rng(pine?.74:.55,pine?.84:.68))
      if(medium||i%2===0)b.rod(knee,limb,.035,.014,0x936249,4)
      b.blob(limb.x,limb.y,limb.z,w*.51,h*(pine?.128:.209),d*.58,
        tint(green,i===0?1.19:rng(.76,1.14)),0,.36,rng(-.16,.16))
      if(medium && k===3)b.blob(limb.x,limb.y-h*.13,limb.z+d*.35,.026,.036,.026,0xffce33,0)
    }
  } else return
  return b.geometry()
}
