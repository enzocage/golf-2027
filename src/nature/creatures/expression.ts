import { shade, mix, type Vec } from '../../world/golf/sculpt.ts'
import { v, lerp, TAU, type Paint } from '../../world/geometry.ts'
import { Anatomy, axisZ, sides } from './rig.ts'

export const black=0x211622, pearl=0xfff6e8, warm=0xaf6450
type Look={iris:number,lid:number,rim?:number,pupil?:'slot'|'bar'|'round',brow?:number,lash?:number,wide?:number,yaw?:number,deep?:number}

/** Inset iris, dark limbus, tear duct, raised eyelids and a catchlight at
 * the top of each pupil. Blink and iris controls can move independently. */
export function eyes(b:Anatomy,x:number,y:number,z:number,r:number,opt:Look,parent='head'){
  for(const s of sides){
    const from=b.count
    const width=opt.wide??1.07
    const depth=opt.deep??1
    const at=v(x,y,z*s),yaw=s*(opt.yaw??.11)
    const rotate=(p:Vec)=>{
      const dx=p.x-x,dz=p.z-at.z
      p.set(x+Math.cos(yaw)*dx+Math.sin(yaw)*dz,p.y,at.z+Math.cos(yaw)*dz-Math.sin(yaw)*dx)
      return p
    }
    const p=(u:number,h:number,d:number)=>v(x+r*u,y+r*h,at.z+r*d*s*depth)
    const oval=(u:number,h:number,d:number,a:number,k:number,w:number,c:Paint,n=20)=>{
      const q=p(u,h,d)
      b.oval(q.x,q.y,q.z,r*a,r*k,r*w*depth,c,n,Math.ceil(n*.625))
    }
    b.joint('lid'+s,parent,at)
    oval(0,0,-.06,width*1.25,1.19,.47,opt.rim??opt.lid)
    oval(0,0,.172,width*1.13,.97,.48,black,24)
    if(b.near){
      const eyelid=(sign:number,t:number)=>{
        const u=(t*2-1)
        return p(u*width*1.19,sign*.948*Math.sqrt(1-u*u)+u*.106,.227+.135*Math.sin(t*Math.PI))
      }
      for(const k of sides)b.tube(t=>eyelid(k,t),t=>r*(.042+(k===1?.139:.058)*Math.sin(Math.PI*t)),
        k===1?opt.lid:mix(opt.lid,pearl,.18),7,17,1,axisZ)
      if(opt.lash&&b.fine)for(let i=0;i<6;i++){
        const a=eyelid(1,.055+i*.061)
        b.tube(t=>a.clone().add(v(-r*t*.273,r*t*t*.28,s*r*t*.387)),t=>r*(.042-.039*t),opt.lash,5,4)
      }
    }
    b.joint('iris'+s,'lid'+s,rotate(p(0,0,.337)))
    const widthI=opt.pupil==='bar'?.916:.812
    oval(.016,-.02,.446,widthI,.772,.286,shade(opt.iris,.57),24)
    oval(.032,-.078,.509,.885*widthI,.651,.248,opt.iris,24)
    if(b.near)oval(.014,-.361,.611,.536,.283,.159,mix(opt.iris,0xffcb70,.54))
    oval(.041,.045,.628,opt.pupil==='slot'?.224:opt.pupil==='bar'?.707:.509,
      opt.pupil==='bar'?.234:.565,.18,0x15121f,24)
    oval(.21,.341,.796,.207,.183,.057,0xffffff,12)
    if(b.near)oval(-.248,-.254,.807,.084,.085,.035,0xffddaa,10)
    b.part(parent)
    if(opt.brow&&b.near)b.tube(t=>p((t-.5)*width*2.88,1.24+.32*Math.sin(Math.PI*t)+.07*t,-.09),
      t=>r*(.04+Math.sin(t*Math.PI)*.191),opt.brow,7,12)
    b.apply(from,rotate)
  }
  b.actions.push((j,m)=>{
    for(const s of sides){
      const lid=j.get('lid'+s)!,eye=j.get('iris'+s)!
      lid.scale.y=1-.945*m.blink
      const shift=m.focus+.075*Math.sin(16*m.t)*Math.sin(.57*m.t)
      eye.position.x+=s*r*.149*shift
      eye.position.y+=r*.077*Math.sin(m.t*1.5)
      eye.rotation.y=s*.141*shift
    }
  })
}

type Ear={root:Vec,tip:Vec,w:number,c:number,inside:number,rim:number,point?:number,fold?:number,turn?:number,down?:boolean}
export function pinna(b:Anatomy,s:number,ear:Ear,parent='head') {
  const {root,tip,w,c,inside,rim}=ear
  const side=tip.clone().sub(root).normalize()
  const front=v(Math.cos(ear.turn??.41),0,s*Math.sin(ear.turn??.41))
  const across=front.clone().cross(side).normalize()
  front.crossVectors(side,across).normalize()
  const hollow=ear.fold??.46
  b.joint('ear'+s,parent,root)
  const shape=(u:number,t:number)=>{
    const a=TAU*u,q=Math.cos(a),r=Math.sin(a)
    const k=w*(.014+Math.max(0,Math.sin(.136+(Math.PI-.136)*t))**(ear.point??.65))*(.923+.16*t)
    const back=.32*q-(q>0?hollow*q**3:0)
    return root.clone().lerp(tip,t).addScaledVector(across,k*r).addScaledVector(front,k*back+w*(t*t*.29-.15*t))
  }
  b.grid(28,18,shape,(u,t)=>{
    const a=TAU*u,q=Math.cos(a)
    if(q<.02)return shade(c,.82+.19*t+.063*Math.sin(3*a))
    const amount=Math.max(0,Math.min(1,(q-.16)*1.98))*Math.min(1,t*6,(1-t)*9)
    return mix(rim,shade(inside,.61+t*.38+.096*Math.sin(4*a)),amount)
  },true)
  if(b.near){
    for(const k of sides){
      b.tube(t=>shape(k*.225,t),t=>w*(.016+.069*Math.sin(Math.PI*t)),rim,6,17)
      b.tube(t=>shape(k*(.032+t*.059),.04+t*.484),t=>w*(.008+.097*(1-t)),mix(inside,rim,.41),6,9)
    }
    if(b.fine)for(let i=0;i<10;i++){
      const u=(i-4.5)*.021
      const start=shape(u,.097+.031*Math.cos(i))
      const end=shape(u*.69,.28+.066*Math.sin(11*i)).addScaledVector(front,w*.138)
      b.tube(t=>start.clone().lerp(end,t).addScaledVector(front,w*.091*Math.sin(t*Math.PI)),
        t=>w*lerp(.031,.002,t),mix(rim,c,.16),4,5)
    }
  }
  const motion=ear.down?.64:1
  b.actions.push((j,m)=>{
    const e=j.get('ear'+s)!
    const twitch=Math.max(0,Math.sin(m.t*(s===1?1.83:1.324)+s))**28
    e.rotation.set(s*motion*(.056*Math.sin(2.4*m.t+s)-.164*m.listen+.36*twitch+.21*m.jump),
      -.157*m.focus+s*motion*(.311*twitch-.17*m.listen),
      -.227*m.jump+.056*Math.cos(2.59*m.t+s)+.084*m.walk*Math.sin(m.phase+s)+.054*m.wind*Math.sin(m.t*4.29+s))
  })
}
