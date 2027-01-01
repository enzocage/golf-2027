import * as T from 'three'
import { TAU, clamp, smooth, v } from '../geometry.ts'
import { mix, profile, Sculpt, shade } from './sculpt.ts'
import type { Design } from './design.ts'

const bell=(x:number,y:number)=>Math.exp(-x*x-y*y)
const pearl=0xfff6df,metal=0xe6a13d

/** Sculpt from the chin up, varying the jaw angle, temples, cheeks, brow
 * ridge, eye sockets and nose bridge. The same surface is sampled by the
 * eyelids, smile, freckles and glasses. The local view direction is +X. */
export function features(p:Design){
  const w=p.faceWidth,a=p.jaw,m=p.female?1:0
  const base=profile([
    [-.135,.002,.003,.055+p.chin],[-.131,.031,.034*a,.054+p.chin],
    [-.117,.063,.058*a,.035+.77*p.chin],[-.092,.088,.083*a,.016+.31*p.chin],
    [-.066,.105,.099*(.54+.46*a),.004],[-.029,.119,.114,.0],
    [.006,.124,.116,-.005],[.048,.13,.117,-.008],[.088,.123,.114,-.01],
    [.118,.11,.103,-.012],[.147,.075,.074,-.016],[.164,.036,.035,-.017],[.168,.002,.002,-.018],
  ])
  const deform=(z:number,y:number)=>{
    const l=Math.abs(z)/(w*.96)
    const nose=.012*bell(z/.016,(y+.008)/.041)+(.0205*p.nose)*bell(z/p.tip,(y+.034)/.017)
      +.009*bell((l-p.tip*.755)/.01,(y+.042)/.009)
    const orbit=-.009*bell((l-.046)/.027,(y-.002)/.022)
    const brow=.008*bell((l-.046)/.043,(y-.031)/.016)
    const cheek=(.010+.005*m+.006*(p.faceWidth-1)*8)*bell((l-.06)/.034,(y+.036)/.03)
    const lips=.01*bell(l/.046,(y+.071)/.027)-.0018*bell(l/.034,(y+.094)/.01)
    return nose+orbit+brow+cheek+lips
  }
  const front=(z:number,y:number)=>{
    const row=base(y),k=Math.abs(z)/(row.r*w)
    return row.x+row.d*Math.pow(Math.max(0,1-k*k),.42)+deform(z,y)
  }
  const b=new Sculpt()
  const rouge=mix(p.skin,0xe3493e,p.i===2||p.i===9?.215:.385)
  const shadow=shade(p.skin,.65)
  const freckle=shade(mix(p.hair,p.skin,.29),.72)
  const brow=mix(p.hair,0x231122,p.mature?.49:p.i===3?.38:.23)
  const lip=mix(p.skin,0xb62338,p.female?.64:.3)
  const black=0x1e121e
  const inner=mix(shadow,0x931c1b,.38)
  const coords=(u:number,t:number)=>{
    const angle=(u-.5)*TAU
    const y=-.135+.303*t
    const row=base(y)
    const z=Math.sin(angle)*row.r*w
    if(Math.cos(angle)>0)return v(front(z,y),y,z)
    return v(row.x+row.d*Math.cos(angle),y,z)
  }
  b.grid(84,58,coords,(_,t,q)=>{
    const y=q.y,l=Math.abs(q.z)
    const color=new T.Color(p.skin)
    const shading=.82+.17*smooth(t,.032,.29)+.033*Math.cos(l*22)
    if(q.x>.032){
      color.lerp(rouge,.83*bell((l-.071)/.031,(y+.035)/.02)+.52*bell(l/.018,(y+.034)/.017))
      color.lerp(inner,.18*bell((l-.045)/.034,(y-.016)/.014))
      color.lerp(shadow,.38*bell(l/.023,(y+.049)/.01))
    }
    return color.multiplyScalar(shading)
  },true)
  const eyes=new Sculpt(),brows=new Sculpt(),mouth=new Sculpt()
  for(const s of [-1,1]){
    const ear=.115*w*s,stud=.12*w*s
    b.oval(-.008,-.024,ear,.019,.034,.021,p.skin,14,12,.04,s*.23)
    b.oval(.008,-.021,.119*w*s,.009,.021,.014,rouge,12,8,.014,s*.33)
    b.oval(.014,-.029,.117*w*s,.006,.012,.007,p.skin,10,7)
    if(p.female||p.i===7||p.i===9){
      const size=p.i===6?.006:.005
      b.oval(.006,-.049,stud,size,size,size,metal)
      if([0,2,7,8].includes(p.i)){
        const r=p.i===8?.019:p.i===7?.009:.013
        b.tube(t=>v(.006+r*.76*Math.sin(t*TAU),-.047+r*(Math.cos(t*TAU)-1),stud+s*r*.69*Math.sin(t*TAU)),.0023,metal,6,24)
        if(p.i!==7)b.oval(.008,-.048-2*r,stud,.005,.0064,.004,p.i===0?pearl:p.accent)
      }else if(p.female)b.oval(.01,-.055,stud,.007,.008,.007,p.i===6?p.trim:pearl)
    }
    const x=.627*p.tip*s
    b.oval(front(x,-.0435)+.0001,-.0435,x,.001,.0017,.0034,inner,9,6,.47,s*.33,s*.3)
    const z0=(.0452+(p.i%3)*.0009)*w
    const width=(p.i===6?.031:p.i===5?.0293:.028)*p.eye,depth=p.lid*p.eye
    const angle=p.rise
    const border=(u:number,upper:boolean)=>{
      const h=Math.pow(Math.max(0,1-u*u),.66)
      return angle*u+(upper?depth*1.135*(1-.074*u):-depth*.868)*h
    }
    const eyeAt=(u:number,y:number)=>{
      const z=s*(z0+u*width)
      const x=front(z,y)+.0023+.006*Math.max(0,1-u*u-(y/(depth*1.3))**2)
      return v(x,y,z)
    }
    eyes.grid(22,9,(u,t)=>{
      const k=u*2-1
      return eyeAt(k,border(k,false)*(1-t)+border(k,true)*t)
    },(_,t)=>mix(0xfffaf3,0xdcbdc4,.44*smooth(t,.68,1)),false,s<0)
    const irisCenter=-.091+.028*s
    // Nested iris, limbal ring and pupil clipped to the open eyelid.
    for(const [k,r,dy,c] of [[0,.0144,.0015,black],[1,.013,.0016,p.iris],[2,.0081,.0026,0x1d1521]]){
      eyes.grid(28,5,(u,t)=>{
        const a=u*TAU
        const l=irisCenter+Math.cos(a)*t*r*p.eye/width
        const y=clamp(dy+Math.sin(a)*t*r*p.eye,border(l,false)+.0003,border(l,true)-.0001)
        const point=eyeAt(l,y)
        point.x+=.00055*(1+k)
        return point
      },(u,t)=>shade(c,k===1?1.14-.68*Math.sin(u*TAU)*t+.123*Math.cos(17*TAU*u)*t:1),true,s<0)
    }
    const glint=(offset:number,y:number,r:number)=>{
      const q=eyeAt(irisCenter+s*offset,y)
      eyes.oval(q.x+.0018,q.y,q.z,r*.76,r,r,0xfffcf4,9,6)
    }
    glint(.19,.0073,.0036)
    glint(-.26,-.0048,.00142)
    const rim=(upper:boolean,u:number)=>{
      const k=-1+2*u,r=eyeAt(k,border(k,upper))
      r.x+=upper?.0029:.0013
      return r
    }
    eyes.tube(u=>rim(true,u),t=>(.00049+.0029*Math.sin(Math.PI*t)**.54*(.59+.8*t))*p.eye,mix(black,brow,.32),7,21)
    eyes.tube(u=>rim(false,u),t=>(.0003+.00095*Math.sin(Math.PI*t))*p.eye,shade(inner,.82),6,17)
    if(p.female)for(let k=0;k<2;k++){
      const end=rim(true,.86+.075*k)
      const end2=end.clone().add(v(-.002,.003+k*.003,.009*s))
      eyes.tube(u=>end.clone().lerp(end2,u),t=>.002*(1-t)+.00015,black,6,4)
    }
    const slope=p.mature?-.0053:p.i%3===1?-.004:p.i===3?.003:.0006
    brows.tube(u=>{
      const z=(z0-.028+u*.061)*s
      const y=.0284+p.arch*Math.sin(u*2.85)+slope*u+.0026*s*u
      return v(front(z,y)+.002,y,z)
    },t=>(.0029+.00185*Math.sin(t*Math.PI)-.00255*t**3)*(p.female?1:1.55),brow,8,18,.66)
    if(p.i===0||p.i===2||p.i===3||p.i===6)for(let i=0;i<6;i++){
      const z=s*(.038+i*.0094),y=-.026-.008*(1+Math.cos(i*2.47+s))
      b.oval(front(z,y)+.0003,y,z,.00072,.0016,.0015,mix(freckle,p.skin,.54+(i%3)*.06),7,5)
    }
    if(p.mature){
      for(let j=0;j<2;j++)b.tube(t=>{
        const z=s*(.073+t*.011),y=-.004-j*.004-t*.005
        return v(front(z,y)+.0003,y,z)
      },u=>.00082*(1-.83*u),mix(rouge,shadow,.5),5,6)
    }
  }
  if(p.i===8||p.i===1)b.oval(front(.053,-.059),-.059,.053,.0014,.0021,.002,freckle,8,6)
  // Smile with a tapered cupid's bow, lower lip and a crescent of teeth.
  const half=.034*p.mouth
  const arch=[.009,.006,.0105,.012,.008,.007,.008,.011,.0081,.006][p.i]
  const smile=(t:number)=>-.0718+arch*(2*t-1)**2+(p.i===3?.005:p.i===9?-.003:.0016)*(t-.5)
  const lipBand=(height:number,offset:number,color:T.ColorRepresentation,layer:number)=>{
    mouth.grid(26,4,(u,t)=>{
      const z=(2*u-1)*half,blend=Math.sin(Math.PI*u)**.73
      const y=smile(u)+(offset+height*t)*blend*(p.i===2||p.i===9||p.i===8?1.26:1)
      return v(front(z,y)+.0008+layer+blend*Math.sin(Math.PI*t)*.0012,y+.072,z)
    },color)
  }
  lipBand(.0084,-.0095,lip,0)
  lipBand(.006,-.001,shade(lip,.76),0)
  lipBand(.0078,-.0055,0x5c2126,.0017)
  if([0,1,2,3,7,8].includes(p.i))lipBand(.0046,-.00285,0xfff5e7,.00272)
  for(const s of [-1,1]){
    const z=half*s,y=smile((s+1)*.5)
    b.oval(front(z,y)+.00025,y,z,.0015,.00175,.0018,inner,8,5)
  }
  return {skin:b,eyes,brows,mouth,front,coords}
}
