import { TAU, clamp, smooth, v } from '../geometry.ts'
import type { Sun } from '../sun.ts'
import { Sculpt } from './sculpt.ts'
import type { Design } from './design.ts'
import { features } from './face.ts'
import { facialHair, hairstyle, headwear } from './hair.ts'

export function visage(sun:Sun,p:Design){
  const face=features(p)
  const {hair,tail,pivot}=hairstyle(p)
  const {actor}=sun
  facialHair(face.skin,p,face.front,face.coords)
  const head=face.skin.mesh(actor)
  head.name=p.name+' · Gesicht'
  const hat=headwear(p).mesh(actor)
  hat.name='Kopfbedeckung'
  const locks=hair.mesh(actor)
  const gaze=face.eyes.mesh(actor,false)
  const brow=face.brows.mesh(actor,false)
  const mouth=face.mouth.mesh(actor,false)
  const braid=tail.mesh(actor)
  mouth.position.y=-.072
  braid.position.copy(pivot)
  head.add(locks,hat,gaze,brow,mouth,braid)
  if(p.i===4||p.i===7){
    const wire=new Sculpt(),r=p.i===7?.034:.036,c=p.i===7?0x34304a:0x9a5d27
    for(const s of [-1,1]){
      const oval=(t:number)=>{
        const a=t*TAU
        return v(.134-.014*Math.cos(a),.001+r*.89*Math.sin(a),s*(.049+r*Math.cos(a)))
      }
      wire.tube(oval,p.i===7?.0038:.0025,c,7,32)
      wire.tube([oval(0).toArray(),[.1,.009,.1*s],[.009,.008,.134*s],[-.021,-.011,.133*s]],.0026,c,6,14)
    }
    wire.tube([[.148,.005,-.015],[.151,.011,0],[.148,.005,.015]],.0027,c,7,11)
    head.add(wire.mesh(actor,false,false))
  }
  head.scale.setScalar(p.head)
  const expression=(t:number,focus:number,smile:number,concern:number,motion:number,wind:number,wave:number)=>{
    const phase=t*p.stride+p.i*3.79
    const blink=Math.max(0,Math.sin(phase*1.491))**379
    gaze.scale.y=(1-.947*blink)*(1-.088*focus-.136*smile-.16*concern)
    brow.position.y=.0034*smile-.003*focus+.0027*wave-.0038*concern
    brow.rotation.x=.021*wave-.016*concern
    mouth.scale.set(1,1-.49*focus+.33*smile-.29*concern,1-.054*focus+.091*smile)
    mouth.position.y=-.072-.002*concern
    const air=clamp(wind/14,0,1.3)
    const drag=Math.sin(t*5.57+p.i)*air
    const bend=(p.i===2?.33:1)
    braid.rotation.x=bend*(.08*Math.sin(phase*2)+.18*air+.082*drag+.34*motion)
    braid.rotation.z=bend*(-.074+.06*Math.sin(phase*1.87)-.14*air-.068*Math.abs(motion)+.584*smooth(focus,0,1))
    hat.rotation.z=-.014+.008*Math.sin(phase*1.71)+.012*drag+.023*wave
  }
  return {head,hat,gaze,braid,expression}
}
