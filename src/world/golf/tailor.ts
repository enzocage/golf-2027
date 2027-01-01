import { TAU, lerp, smooth, type Paint } from '../geometry.ts'
import { chest, hip, neck, ribs, sleeve, upperArm, forearm } from './anatomy.ts'
import type { Design } from './design.ts'
import { mix, polar, profile, Sculpt, shade, type Vec } from './sculpt.ts'

const cream=0xfff7e6,brass=0xe6a652
const square=(n:number)=>n*n
const bell=(n:number)=>Math.exp(-square(n))

function knit(p:Design,y:number,a:number){
  const u=p.high-y
  switch(p.pattern){
    case 'riviera':
      return p.female?mix(p.shirt,0xb51b2c,.17*bell((u-.35)/.09)):p.shirt
    case 'breeze':
      return mix(p.shirt,p.i===2?0x005354:0x0d3552,.68*smooth(u,.07,.45))
    case 'grove':
      return mix(p.shirt,p.pants,.16*smooth(u,.26,.4))
    case 'tile':
      return p.shirt
    case 'dusk':
      return p.female?mix(p.shirt,0x62163f,.44*smooth(u+.23*Math.sin(a),.12,.43)):
        mix(p.shirt,p.pants,.33*smooth(u,.21,.4))
  }
}

type Cloth=(a:number,y:number,d?:number)=>Vec
/** A panel follows the same curved pattern and skin weights as the
 * underlying shirt. Keep fine embroidery independent of the knit grid. */
function embroider(b:Sculpt,p:Design,surface:Cloth){
  const {high:h,female:f,accent,trim,shirt}=p
  const panel=(start:(a:number)=>number,end:(a:number)=>number,c:Paint,rows=3,d=.0018)=>{
    b.grid(84,rows,(u,t)=>{
      const a=TAU*(u-.5)
      const depth=lerp(end(a),start(a),t)
      return surface(a,h-depth,d)
    },(u,t)=>shade(c,.917+.043*Math.cos(TAU*37*u)+.059*t),true)
  }
  const band=(y:number,w:number,c:Paint,d=.0019)=>panel(()=>y,()=>y+w,c,Math.ceil(w/.009),d)
  const yoke=(edge:(a:number)=>number,w:number,c:Paint)=>{
    panel(()=>-.079,edge,c,26)
    panel(edge,a=>edge(a)+w,accent)
    panel(a=>edge(a)+w,a=>edge(a)+w+.009,c)
  }
  switch(p.pattern){
    case 'riviera':
      if(!f){
        band(.16,.027,trim)
        band(.213,.008,trim)
        band(.293,.006,accent)
        band(.348,h-p.leg-.448,trim)
      }
      break
    case 'breeze':{
      const curve=(a:number)=>.048+.073*Math.sin(a)+.028*Math.cos(3*a)
      yoke(curve,.011,trim)
      panel(a=>curve(a)+.033,a=>curve(a)+.037,trim)
      break
    }
    case 'grove':{
      const inset=(a:number)=>-.023+.189*Math.max(0,1-Math.abs(a)/1.277)+.02*bell((Math.abs(a)-Math.PI)/1.2)
      const distance=f?.184:.232
      if(!f){
        // Woven argyle diamonds, crossed with ecru tracer lines.
        const cell=TAU/13
        for(let i=0;i<13;i++){
          const a=cell*i
          b.grid(9,12,(u,t)=>surface(a+cell*.94*(u-.5)*(1-Math.abs(2*t-1)),
            h-distance+.139*(t-.5),.00189),(_,t)=>shade(accent,.747+.135*Math.sin(t*8)))
          for(const s of [-1,1]){
            b.grid(2,12,(u,t)=>surface(a+cell*((t-.5)*s+(u-.5)*.043),h-distance+.141*(t-.5),.00343),trim)
          }
        }
        band(.315,.006,accent)
      }
      panel(()=>-.08,inset,trim,24,.004)
      panel(inset,a=>inset(a)+.014,shade(shirt,.73),3,.0036)
      panel(a=>inset(a)+.009,a=>inset(a)+.013,accent,2,.0042)
      break
    }
    case 'tile':{
      const y=f?.215:.181
      band(y-.079,.011,trim)
      band(y+.068,.011,trim)
      band(y-.059,.118,mix(trim,accent,.168))
      // Four brushstrokes around a central lozenge make up each tile.
      const cell=TAU/14
      for(let i=0;i<14;i++){
        const a=i*cell
        const tile=(x:number,z:number,r=.0035)=>surface(a+cell*x,h-y+.109*z,r)
        for(const s of [-1,1])for(const l of [-1,1]){
          b.grid(5,6,(u,t)=>{
            const k=.061+.282*t
            const w=(u-.5)*.292*Math.sin(Math.PI*t)**.724
            return tile(s*(k+w),l*(k-w))
          },shirt,false,s!==l)
        }
        b.grid(4,6,(u,t)=>tile((u-.5)*.314*(1-Math.abs(t*2-1)),(t-.5)*.264,.00384),accent)
        b.grid(4,8,(u,t)=>tile(.5+(u-.5)*.222*(1-Math.abs(t*2-1)),(t-.5)*.52),shirt)
      }
      break
    }
    case 'dusk':
      if(f){
        const edge=(a:number)=>-.066+.259*Math.max(0,-Math.sin(a))
        yoke(edge,.014,trim)
        panel(a=>edge(a)+.032,a=>edge(a)+.036,accent)
      }else{
        const cell=TAU/12
        for(let i=0;i<12;i++)for(const s of [-1,1]){
          b.grid(2,42,(u,t)=>{
            const a=(i+.5)*cell+s*.037+(u-.5)*(s>0?.048:.019)
            return surface(a,lerp(p.leg+.103,h+.054,t),.0022)
          },s>0?accent:trim)
        }
      }
  }
}

export function tailored(p:Design,b:Sculpt){
  const {leg,waist,chest:w,high:h,hip:seat,female:f,accent,trim,shirt,skin}=p
  const vintage=p.pattern==='grove',sport=p.pattern==='breeze',evening=p.pattern==='dusk'
  const belt=leg+.1
  const rw=.065+(f?0:.012)+(vintage?.006:0)
  const belly=waist*(f?.763:.74)
  const d=w*(f?.563:.587)
  const shape=profile([
    [leg+.019,.104,seat*.944,-.013],
    [belt-.004,belly+.008,waist+.011,-.01],
    [belt+.025,belly+.013,waist+.016,-.009],
    [belt+.066,belly,waist+.008,-.007],
    [h-.213,d*.996,w*.805,-.004],
    [h-.137,d*1.12,w*.94],
    [h-.079,d*1.12,w*.979,.001],
    [h-.035,d*1.055,w*1.063,.004],
    [h+.008,d*.95,w*1.076,.002],
    [h+.044,d*.777,w*.899,-.003],
    [h+.073,rw*.979,rw*1.16,-.008],
    [h+.081,rw*.421,rw*.7,-.008],
  ])
  const surface=(a:number,y:number,offset=0)=>{
    const row=shape(y)
    const u=h-y
    const wrinkle=(.0028*Math.sin(13*a-4*y)+.0021*Math.sin(23*a+8*y))*bell((y-belt-.044)/.092)
    const q=polar(a,y,row.d+wrinkle+offset,row.r+wrinkle+offset,row.x)
    const upper=bell((u-.128)/.085)*smooth(Math.cos(a),.12,.93)
    q.x+=upper*(f?.041:.013)*(.73+.32*bell((Math.abs(q.z)-.079)/.045))
    q.x+=.004*bell((u-.297)/.1)*Math.max(0,Math.cos(a))
    return q
  }
  b.weight(q=>q.y<h-.207?[hip,ribs,smooth(q.y,belt-.02,h-.207)]:[ribs,chest,smooth(q.y,h-.207,h-.047)])
  b.grid(72,59,(u,t)=>surface((u-.5)*TAU,lerp(leg+.046,h+.08,t)),(u,_,q)=>{
    const a=TAU*(u-.5)
    const c=knit(p,q.y,a)
    const vertical=.95+.043*Math.cos(a*35)+.14*smooth(q.y,h-.29,h-.095)
    const ao=1-.29*bell((Math.abs(a)-1.51)/.34)*bell((q.y-h+.111)/.079)-.14*bell((q.y-belt)/.019)
    return shade(c,vertical*ao)
  },true)
  embroider(b,p,surface)
  for(const s of [-1,1]){
    const seam=(t:number)=>surface(s*(1.585-.16*t),lerp(belt+.009,h-.083,t),.0014)
    if(sport)for(const a of [-.035,.035]){
      b.tube(t=>surface(s*(1.585-.16*t+a),lerp(belt+.009,h-.082,t),.0019),.0035,a<0?trim:accent,6,16)
    }
    else b.tube(seam,.00153,shade(shirt,.73),5,17)
  }

  // Set-in neck with a narrow placket. The shoulders and the collar are
  // attached to the chest, the upper neck follows the jaw.
  b.weight(q=>[chest,neck,smooth(q.y,h+.038,p.neck-.081)])
  b.ring([[h-.008,rw*.85,rw*.86],[h+.032,rw*1.24,rw*1.135],[h+.074,rw*.842,rw*.811],
    [p.neck-.062,rw*.92,rw*.95,.001],[p.neck-.024,rw*1.03,rw*1.04,.006]],
    (_,t)=>shade(skin,.92-.26*t),24,2)
  b.weight(chest)
  const c0=vintage?p.trim:evening&&!f?p.pants:trim
  const c1=p.accent
  const placket=(u:number,t:number)=>surface((u-.5)*(sport?.107:.214),h+.062-t*(sport?.143:.183),vintage?.0054:.003)
  b.grid(7,18,placket,(u,t)=>shade(sport?shirt:vintage?p.trim:f?shirt:mix(shirt,c0,.16),.805+u*.181+.07*t))
  b.tube(t=>placket(0,t),.00172,sport?trim:shade(shirt,.57),6,17)
  if(sport){
    b.tube(t=>placket(.5,t),.00194,accent,6,18)
    const u=placket(.5,.53)
    b.oval(u.x+.003,u.y,u.z,.004,.014,.005,brass)
  }else for(let i=0;i<3;i++){
    const u=placket(.54,.51+.207*i)
    b.oval(u.x+.002,u.y,u.z,.0025,.0058,.0058,i?cream:brass,9,6)
    b.oval(u.x+.004,u.y,u.z,.001,.002,.0016,brass,7,5)
  }
  const stand=(u:number,t:number)=>{
    const a=(u-.5)*TAU
    const open=bell(a/.64)
    const gap=sport?.019:.038
    return polar(a,h+.043+.042*t-gap*open,rw*(1.383-.271*t),rw*(1.44-.251*t),.001)
  }
  b.grid(39,6,stand,c0,true)
  b.tube(t=>stand(t,.897),.0027,c1,6,41)
  if(!sport)for(const s of [-1,1]){
    const flap=(u:number,t:number)=>{
      const a=s*lerp(.044,1.694,u)
      const point=stand(.5+a/TAU,.851)
      const tip=s*(evening?.619:vintage?.53:.651)
      const drape=surface(lerp(tip,a,.175),h-(vintage?.031:evening?.021:.045)+.099*u**2,.008)
      const blend=point.lerp(drape,t)
      blend.x+=.019*Math.sin(Math.PI*t)*Math.cos(a)
      blend.z+=.02*Math.sin(Math.PI*t)*Math.sin(a)
      return blend
    }
    b.grid(16,12,flap,(u,t)=>shade(c0,.879+.149*t+.043*Math.cos(u*11)),false,s===1)
    b.tube(t=>flap(.043,t),.00173,c1,5,14)
    b.tube(t=>flap(t,.92),.00197,c1,5,15)
  }
  if(vintage&&f){
    for(const s of [-1,1]){
      b.tube([[.118,h+.052,0],[.138,h+.03,.045*s],[.166,h-.049,.037*s],[.151,h-.114,s*.067]],
        t=>.021+.009*t,accent,9,11,.33)
      b.oval(.132,h+.033,0,.022,.021,.026,accent,15,9)
    }
  }
  // Embroidered sail on the lead side of the chest.
  const badge=sport?.151:p.pattern==='tile'&&!f?.063:vintage?.081:.093
  const stitch=(x:number,y:number)=>surface((vintage?.819:.63)+x*.18,h-badge+y*.024,.0056)
  const emblem=vintage?accent:p.pattern==='tile'?p.accent:trim
  b.grid(6,7,(u,t)=>stitch(lerp(.02,.871,u*(1-t)),-.563+1.57*t),emblem)
  b.grid(6,6,(u,t)=>stitch(lerp(-.171,-.683,u*(1-t)),-.563+1.069*t),vintage?trim:accent)
  b.tube(t=>stitch(-.761+1.67*t,-.653-.12*Math.sin(Math.PI*t)),.0023,emblem,6,9)
}
export function arm(p:Design,b:Sculpt,s:number){
  const upper=sleeve(s),lower=upper+1,h=p.high
  const e=h-upperArm(p),wrist=e-forearm(p)
  const {female:f,shirt,skin,accent,trim}=p
  const width=f?.047:.054
  const r=width*(p.mature?1.115:p.pattern==='breeze'?1.044:1)
  const z=s*p.shoulder
  const slim=p.i===2||p.i===8,long=p.i===4||p.i===5||p.i===9
  const cuff=h-(slim?.075:long?.268:f?.166:.216)
  const shadeSkin=mix(skin,0x821b1d,.164)
  b.weight(q=>[upper,lower,1-smooth(q.y,e-.061,e+.072)])
  const start=b.count
  b.ring([
    [wrist-.019,.025,.025,.008,z],[wrist,.03,.027,.008,z],
    [wrist+.045,.031,.028,.008,z],[e-.163,r*.782,r*.713,.004,z],[e-.098,r*.929,r*.83,.003,z],
    [e-.061,r*.982,r*.887,.003,z],[e-.024,r*.888,r*.842,.002,z],
    [e+.004,r*.858,r*.815,-.003,z],[e+.047,r*.93,r*.878,.001,z],
    [e+.116,r*1.126,r*1.083,.01,z],[h-.052,r*1.21,r*1.092,.007,z],
    [h,r*1.076,r,.008,z],[h+.032,r*.66,r*.63,.008,z],[h+.051,.01,.01,.008,z]
  ],(_,__,q)=>mix(skin,shadeSkin,
    .72*bell((q.y-e)/.037)+.99*smooth(q.y,cuff-.048,cuff)+.73*bell((q.y-wrist)/.022)),22,3)

  // Everything under the sleeve tapers in, so raised upper arms cannot
  // break through the cap when rotating over the head.
  b.apply(start,q=>{
    const k=1-.74*smooth(q.y,cuff+.003,h-.018)
    q.z=z+(q.z-z)*k;q.x=.008+(q.x-.008)*k
  })
  b.weight(q=>[upper,chest,.67*smooth(q.y,h-.042,h+.02)*(1-smooth(q.z*s,p.shoulder-.065,p.shoulder+.001))])
  const factor=slim?1.074:1
  const radius=(f?.064:.074)*(p.mature?1.124:1)*factor
  const color=p.pattern==='grove'?trim:slim||p.i===3?trim:shirt
  b.ring([
    [cuff-.004,radius*.861,radius*.831,.01,z],
    [cuff+.004,radius*.987,radius*.93,.011,z],
    [cuff+.036,radius*.949,radius*.919,.012,z],
    [h-.022,radius*1.068,radius,.007,z-s*.004],[h+.015,radius*.943,radius*.935,.004,z-s*.009],
    [h+.043,radius*.66,radius*.742,.001,z-s*.023],[h+.057,.031,.049,0,z-s*.038],
    [h+.064,.003,.008,0,z-s*.064]
  ],(u,t)=>shade(color,.873+.148*t+.044*Math.cos(u*TAU*13)),24,3,(q,a,t)=>{
    q.x+=Math.cos(a*8+t*4)*.0019*t
    q.y+=.003*Math.sin(a*7-t*1.3)*t
  })
  for(const [dy,width,scale,c] of [[-.004,.018,1,slim?shirt:trim],[.015,.007,.991,accent],[.024,.003,.991,trim]] as const){
    const l=radius*scale*1.029
    b.ring([[cuff+dy,l,l*.951,.011,z],[cuff+dy+width,l*1.017,l*.981,.011,z]],c,26,1)
  }
  b.weight(lower)
  // A soft rounded wrist meets the glove at every angle of the cock.
  b.oval(.004,wrist-.001,z,.0297,.0288,.027,s>0?cream:shade(skin,.92),16,10)
  if(s<0){
    // Woven band, small brass bezel and two hands.
    b.ring([[wrist+.026,.034,.032,.008,z],[wrist+.047,.035,.033,.008,z]],p.pattern==='grove'?0x743c26:accent,18,1)
    if(!slim){
      b.oval(.008,wrist+.036,z-.032,.017,.017,.005,brass,13,7)
      b.oval(.008,wrist+.036,z-.036,.014,.014,.003,0x243b50,13,7)
      b.tube([[.017,wrist+.044,z-.039],[.008,wrist+.036,z-.039],[.008,wrist+.027,z-.039]],.00136,cream,6,6)
    }
  }else{
    b.ring([[wrist-.022,.009,.009,.003,z],[wrist-.014,.03,.028,.005,z],[wrist+.01,.034,.031,.008,z],[wrist+.03,.034,.032,.008,z]],cream,18,2)
    b.ring([[wrist+.019,.035,.032,.008,z],[wrist+.025,.035,.033,.008,z]],accent,18,1)
  }
}
