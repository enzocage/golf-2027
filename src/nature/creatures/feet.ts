import { v, smooth, TAU, lerp } from '../../world/geometry.ts'
import { mix, shade } from '../../world/golf/sculpt.ts'
import { hinge } from '../../world/golf/anatomy.ts'
import { Anatomy, axisZ, interval, sides } from './rig.ts'
import { link, stepAt } from './limbs.ts'
import { type Bird, cream, ochre, umber } from './plumage.ts'

export function avianLeg(b:Anatomy,a:Bird,s:number) {
  const {h,w,y,young,flamingo,egret,perch,feet,duck,wader}=a
  const root=v(-.035,y-.397*h,s*w*(wader?.316:.387))
  const knee=v(wader?.048:.057,y-h*.886,s*w*.476)
  const foot=v(s*.033-(duck?.062:.021),wader?.016:.014,s*w*(wader?.538:.611))
  const ankle=hinge(knee,foot,v(-1,0,0),knee.y*(wader?.542:.559),knee.y*(wader?.489:.55))
  const chain=[root,knee,ankle,foot]
  const color=egret?ochre:feet
  const name='leg'+s
  const r=wader?.014:young?.021:duck?.026:.019
  for(let i=0;i<3;i++){
    const p=chain[i],q=chain[i+1],d=shade(feet,.836+.07*i)
    b.joint(name+i,undefined,p)
    b.oval(p.x,p.y,p.z,r*1.229,r*1.783,r*1.184,d,15,12)
    const n=wader?25:13
    b.tube(t=>p.clone().lerp(q,t),t=>{
      if(!i)return h*.321*(1-t*.592)
      return r*(.783+.206*Math.cos(TAU*t)+.079*Math.sin(TAU*n*t))
    },(u,t)=>!i?mix(a.breast,d,smooth(t,.69,.981)):shade(d,1-.112*Math.sin(n*t*TAU)+.123*Math.cos(TAU*u)),
      14,i?n*2:12,1.121,axisZ)
    if(i&&b.fine)for(let k=1;k<n;k++){
      const c=p.clone().lerp(q,k/n)
      b.oval(c.x,c.y,c.z,r*.966,r*.377,r*.822,k%2?d:mix(feet,cream,.141),7,5)
    }
  }
  b.joint(name+'Foot',undefined,foot)
  const len=young?.114:wader?.171:duck?.194:.146
  const radius=duck?.011:.009
  b.oval(foot.x+.014,foot.y,foot.z,.034,.014,.026,color,15,10)
  const toe=(i:number,t:number)=>{
    const a=lerp(-.632,.632,i*.5)+.113*s
    const l=len*(1-.226*Math.abs(1-i))
    return foot.clone().add(v(t*l*Math.cos(a),.007*Math.sin(5.374*t)-.003*t,t*l*Math.sin(a)))
  }
  if(duck||flamingo){
    for(let i=0;i<2;i++)b.grid(12,13,(u,t)=>{
      const p=toe(i+u,t*(1-.117*Math.sin(Math.PI*u)))
      p.y=.008+.005*Math.cos(Math.PI*u*2)
      return p
    },(u,t)=>mix(feet,0xffcb61,.087+.381*t*Math.sin(Math.PI*u)))
  }
  for(const i of [0,1,2,3]){
    const path=(t:number)=>i===3?foot.clone().add(v(-len*t*(perch?.573:.366),-.006*t,-s*.013*t)):toe(i,t)
    b.tube(path,t=>radius*(1.281-.691*t+.146*Math.cos(21.3*t)),
      (u,t)=>shade(color,.973+.073*Math.cos(u*TAU)+.054*Math.sin(t*35)),11,17,1.24,axisZ)
    const p=path(1)
    b.tube(t=>p.clone().add(v(t*(i===3?-.021:.027),t*(.014-.017*t),.006*(i%3-1)*t)),
      t=>radius*.79*(1-t*.95),perch?umber:mix(feet,cream,.31),7,7)
  }
  const hi=knee.distanceTo(ankle),lo=ankle.distanceTo(foot)
  b.actions.push((j,m)=>{
    const {t,walk,jump,phase,turn}=m
    const step=stepAt(phase,s>0?0:3),pivot=stepAt(5.44*t,s>0?0:3)
    const lift=Math.max(walk*step.up,turn*pivot.up)
    const balance=flamingo&&s===1?crane(t)*(1-walk):0
    const body=j.get('body')!
    const orient=(p:typeof foot)=>p.clone().sub(v(0,y,0)).applyQuaternion(body.quaternion).add(body.position)
    const start=orient(root)
    const stride=wader?.319:perch?.146:duck?.19:.209
    const end=foot.clone().add(v(stride*(step.x*walk+.26*pivot.x*turn*s)-.161*balance-.055*jump,
      .608*balance+stride*.361*lift+.082*jump,-s*.066*balance))
    const thigh=orient(knee)
    thigh.x+=.347*(end.x-foot.x)+.084*balance
    thigh.y+=.057*(lift+jump)
    const hingePoint=hinge(thigh,end,v(-1,.11,s*.091),hi,lo)
    const points=[start,thigh,hingePoint,end]
    for(let i=0;i<3;i++)link(j.get(name+i)!,points[i],points[i+1],chain[i],chain[i+1])
    const toes=j.get(name+'Foot')!
    toes.position.copy(end)
    toes.rotation.y=s*.148*lift
    toes.rotation.z=.242*lift+balance*1.841-.411*jump
  })
}
export function crane(t:number){return interval(t,18.127,3.8,14.01,1.32)}
export function walkCycle(b:Anatomy,a:Bird) {
  b.actions.unshift((j,m)=>{
    const {t,phase,walk,jump,breath}=m
    const lean=a.flamingo?crane(t)*(1-walk):0
    const sway=.013*breath+.031*walk*Math.cos(phase)
    const step=Math.sin(phase*2+.346)*walk
    const tilt=(a.duck?.224:.073)*walk*Math.sin(phase)
    const body=j.get('body')!
    body.position.x+=.021*lean+.011*step
    body.position.y+=a.h*(.029*breath-.04*step-.071*walk)+.006*lean
    body.position.z+=a.w*(tilt-.373*lean)
    body.rotation.set(tilt+.046*lean,.083*walk*Math.sin(phase),sway+.133*jump*Math.sin(phase))
  })
  for(const s of sides)avianLeg(b,a,s)
}
