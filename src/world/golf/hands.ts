import { smooth } from '../geometry.ts'
import type { Design } from './design.ts'
import { Sculpt, mix, shade } from './sculpt.ts'
import { wristOffset } from './swing.ts'

const white=0xfffaeb

/** Curl from the knuckles instead of scaling a rigid hand. Both sets
 * of positions and normals share one vertex order and one draw call. */
export function relaxedGlove(hand:Sculpt){
  const spread=hand.geometry()
  hand.apply(0,p=>{
    const thumb=p.z<-.045&&p.y<.103
    if(thumb){
      p.z+=smooth(p.y,.018,.079)*.022
      p.x+=smooth(p.y,.018,.079)*.018
      return
    }
    const u=smooth(p.y,.061,.17)
    const curl=(.88+.27*smooth(p.z,-.033,.032))*u
    const y=Math.max(0,p.y-.067)
    const x=p.x
    p.x=x*Math.cos(curl)+y*Math.sin(curl)*.64
    p.y-=y*(1-Math.cos(curl*.917))+x*Math.sin(curl)
    p.z*=1-.349*smooth(p.y,.07,.111)
  })
  const relaxed=hand.geometry()
  spread.morphAttributes.position=[relaxed.getAttribute('position')]
  spread.morphAttributes.normal=[relaxed.getAttribute('normal')]
  return spread
}
/** Hands are modelled around the actual grip. The trailing index and
 * the lead little finger lock together, thumbs extend along the shaft. */
export function hand(p:Design,s:number){
  const closed=new Sculpt(),open=new Sculpt()
  const lead=s>0,dy=-s*.036
  const skin=lead?white:p.skin
  const shadow=lead?0xd4d8d1:shade(p.skin,.84)
  const tip=lead?white:mix(p.skin,0xffd0c3,.42)
  closed.oval(-.008,dy,-s*.026,.036,.051,.021,skin,17,11,-.16)
  closed.oval(-.018,dy-.023,-s*.026,.026,.032,.024,skin,16,10,.21)
  closed.oval(.008,dy+.003,-s*.024,.022,.04,.019,skin,15,11,-.25)
  for(let i=0;i<4;i++){
    const y=dy+(.024-.016*i)*s
    const radius=.0097-.00048*i
    const z=i===3?.013:.023
    closed.tube([[.004,y,-s*.03],[.023,y,-s*.017],[.026,y+.002,s*.006],
      [.014,y+.001,s*z],[-.003,y-.004,s*(z+.001)]],t=>radius*(1-.18*t**3),
      (_,t)=>mix(skin,shadow,.13+.38*Math.sin(t*9)),9,16)
    closed.oval(-.004,y-.004,s*z,.0081,.0073,.0075,skin,9,7)
  }
  closed.tube([[-.028,dy-.013,-s*.024],[-.024,dy+.009,-s*.01],
    [-.021,dy+.029,-s*.005],[-.018,dy+.056,s*.005]],t=>.0156-.005*t,skin,10,14)
  closed.oval(-.018,dy+.055,s*.005,.011,.0135,.012,skin)
  closed.oval(-.027,dy+.055,s*.005,.003,.008,.006,tip,8,6)
  if(lead){
    closed.oval(-.003,dy-.008,-.046,.026,.013,.0024,shadow)
    closed.oval(-.003,dy-.009,-.049,.011,.011,.0023,p.accent)
    closed.oval(.001,dy-.008,-.051,.004,.006,.0014,white)
    for(let i=0;i<3;i++)closed.tube([[.003,dy+.004-.015*i,-.044],[.016,dy+.003-.015*i,-.043],
      [.026,dy-.003-.015*i,-.026]],.00116,shadow,5,7)
  }
  const pivot=wristOffset(s)
  closed.apply(0,q=>{q.sub(pivot)})
  if(!lead)return {closed,open}
  // The left glove releases, relaxes and opens for the greeting.
  open.ring([[-.014,.028,.026],[.006,.032,.029],[.03,.024,.037],
    [.07,.019,.042],[.083,.014,.032],[.085,.003,.009]],skin,18,3)
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.02
    const y=.141+[.009,.017,.007,-.009][i]
    open.tube([[0,.067,z],[.003,.094,z*1.13],[.009,.119,z*1.28],[.017,y,z*1.48]],t=>(.0117-.0006*i)*(1-.256*t),skin,9,13)
    open.oval(.017,y,z*1.48,.008,.008,.008,skin,9,6)
    open.tube([[-.018,.066,z],[-.023,.051,z*.84],[-.025,.04,z*.66]],.00146,shadow,6,6)
  }
  open.tube([[.003,.017,-.022],[.019,.037,-.047],[.025,.068,-.063],[.025,.086,-.071]],
    t=>.018-.008*t,skin,9,12)
  open.oval(.025,.086,-.071,.0099,.011,.0098,skin)
  open.oval(-.024,.028,.002,.003,.018,.028,shadow,13,9)
  open.oval(-.028,.028,.003,.002,.01,.01,p.accent)
  return {closed,open}
}
