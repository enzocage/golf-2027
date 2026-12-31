import { CatmullRomCurve3, Vector3 } from 'three'
import { Batch, TAU, tint, v, type Paint } from '../world/geometry.ts'
import { golden, grain, offset, leaf } from './sculpt.ts'

// A tree is drawn like a three-dimensional ink stroke. Each knot gives the
// centre of the heartwood and the radius to the bark. The ribs turn with
// the stroke, so they also wrap around a horizontal limb or a hanging root.
type Knot = [x:number, y:number, z:number, radius:number]
const point=([x,y,z]:Knot)=>v(x,y,z)
type Palette=[bark:number, oldWood:number, shade:number, green:number, light:number, fullness:number]

const colors:Record<string,Palette>={
  matriarch:[0x825c43,0xcba275,0x405e4e,0x719454,0xafbd6b,.54],
  falls:[0x975337,0xeace9b,0x254d45,0x35795c,0x81b862,.35],
  maestral:[0x8f4935,0xd58455,0x31543d,0x549041,0xa0bc4e,.35],
  embrace:[0x947056,0xe9bb84,0x40582d,0x7eaa39,0xc6ce50,.65],
  ribbon:[0x705048,0xecdcb2,0x254855,0x437e78,0x8ac290,.33],
  cork:[0x94452f,0xcb7941,0x314d32,0x668434,0xd4b548,.63],
  siliquastrum:[0x714842,0xc8885a,0x704357,0xd84370,0xff9794,.49],
}

export function ancient(name:string,b:Batch){
  const [bark,oldWood,dark,green,light,fullness]=colors[name]
  const rng=grain(name)
  function limb(path:Knot[],sides=7,color:Paint=bark,twist=.65){
    const curve=new CatmullRomCurve3(path.map(point))
    const length=(path.length-1)*(sides>=8?3:sides>=6?2:1)
    const ribs=Array.from({length:sides},(_,i)=>rng(.88,1.08)*(i%3===1?.79:1))
    const shades=ribs.map((r,j)=>tint(color,rng(.91,1.12)*r**1.3*(j%3===1?.76:1)))
    let along=v(1,0,0),last:Vector3[]=[]
    for(let i=0;i<=length;i++){
      const t=i/length, at=t*(path.length-1),k=Math.min(path.length-2,Math.floor(at))
      const r=path[k][3]+(at-k)*(path[k+1][3]-path[k][3])
      const p=curve.getPoint(t),axis=curve.getTangent(t)
      if(!i && Math.abs(along.dot(axis))>.88)along.set(0,0,1)
      along.addScaledVector(axis,-along.dot(axis)).normalize()
      const side=v().crossVectors(axis,along).normalize(),angle=twist*(t+.137*Math.sin(t*5))
      const row=ribs.map((f,j)=>{
        const a=angle+j*TAU/sides
        const reach=f*r*(1+.072*Math.sin(i*.89+j*2.35))
        return p.clone().addScaledVector(along,Math.cos(a)*reach).addScaledVector(side,Math.sin(a)*reach)
      })
      for(let j=0;j<sides;j++){
        const next=(j+1)%sides
        if(i)b.quad(last[j],last[next],row[next],row[j],shades[j])
        else b.tri(row[next],row[j],p,color)
        if(i===length)b.tri(row[j],row[next],p,oldWood)
      }
      last=row
    }
  }

  // A forked skirt of spreading buttress roots, some arching above the soil.
  function roots(x:number,z:number,r:number,h=0,count=10){
    for(let i=0;i<count;i++){
      const a=i*golden, reach=r*rng(2.1,3.8)
      const foot=v(x,0,z)
      const p=(s:number,dy:number,w:number,bend:number):Knot=>{
        const m=offset(foot,a+bend,reach*s,dy+h*Math.pow(1-s,.6))
        return [m.x,m.y,m.z,w*r]
      }
      const j=p(.36,r*rng(.42,.88),.34,-.16)
      const k=p(.67,r*rng(.14,.28),.19,.036)
      limb([p(.12,r*rng(.67,1.53),.46,.21),j,k,p(.84,.114,.1,.13),p(1,0,.027,.02)],7,tint(bark,rng(.81,1.22)))
      const sign=i%2?1:-1
      limb([i%3?k:j,p(.78,.14,.088,.32*sign),p(.91,0,.014,.56*sign)],5)
      if(i%3===1)limb([j,p(.68,.27,.11,-.33),p(.71,.03,.021,-.51)],5)
    }
  }

  // Shallow crowns have a shaded, angular underside and a sunlit rim.
  // Uneven satellites break up the outline of each pad.
  function pad(p:Vector3,w:number,tone=1,angle=0){
    const depth=rng(.68,.94)
    const h=w*fullness, tilt=rng(-.12,.15)
    const unit=(u:number,y:number,d:number)=>{
      const x=u*w,z=d*w*depth
      return v(p.x+x*Math.cos(angle)+z*Math.sin(angle),p.y+y*h+tilt*x,p.z+z*Math.cos(angle)-x*Math.sin(angle))
    }
    const crown=tint(green,tone), shadow=tint(dark,tone)
    const lower=unit(0,-.52,0), top=unit(-.17,.92,-.06)
    const rim=[],mid=[]
    for(let j=0;j<10;j++){
      const t=j*TAU/10
      const x=Math.cos(t)*rng(.86,1.12),z=Math.sin(t)*rng(.84,1)
      rim.push(unit(x,rng(-.13,.14),z))
      mid.push(unit(x*.68,rng(.48,.89),z*.7))
    }
    for(let j=0;j<10;j++){
      const k=(j+1)%10
      b.tri(lower,rim[j],rim[k],tint(shadow,rng(.82,1.14)))
      b.quad(rim[k],rim[j],mid[j],mid[k],tint(crown,rng(.71,1.08)))
      b.tri(mid[j],top,mid[k],tint(crown,rng(.91,1.33)))
    }
    for(let j=0;j<12;j++){
      const a=j*golden,r=j<8?rng(.66,.93):rng(.15,.55)
      const t=rng(.18,.48),y=j<8?rng(-.2,.53):rng(.54,.84)
      const m=unit(Math.cos(a)*r,y,Math.sin(a)*r)
      const pigment=y<=-.081?shadow:j%4===0?tint(light,tone):crown
      b.blob(m.x,m.y,m.z,t*w,t*h*rng(.95,1.41),t*w*rng(.72,1.09),
        tint(pigment,rng(.79,1.2)),0,.23,rng(-.23,.23),.33)
      if(j<5){
        const spur=unit(.34*Math.cos(a),-.28,.34*Math.sin(a))
        b.rod(spur,m,t*w*.13,.021,bark,4)
        b.rod(offset(p,a,.1,-.38*h),spur,.053,t*w*.12,bark,4)
      }
      if(name==='siliquastrum'||j%3===1){
        const tip=unit(Math.cos(a)*r*1.21,y+.21,Math.sin(a)*r*1.21)
        const bright=name==='siliquastrum'&&j%3===0?0x83a44c:light
        for(let l=0;l<3;l++)leaf(b,m,offset(tip,a+l*.92,w*rng(.085,.18),rng(0,.14)*w),.055*w,bright)
      }
    }
  }
  function fan(path:Knot[],wide:number,shade=1,turn=0,sides=7){
    limb(path,sides)
    const head=point(path.at(-1)!)
    pad(head,wide,shade,turn)
    const branch=point(path.at(-2)!)
    const start=branch.clone().lerp(head,.36)
    const a=turn+rng(1.09,2.1)*(rng()>.5?1:-1)
    const bud=offset(head,a,wide*rng(.71,1.16),wide*rng(-.32,.36))
    const mid=start.clone().lerp(bud,.64)
    mid.y-=wide*.19
    limb([[start.x,start.y,start.z,wide*.086],[mid.x,mid.y,mid.z,wide*.054],[bud.x,bud.y,bud.z,.028]],5)
    pad(bud,wide*rng(.4,.69),shade*rng(.73,1.17),a)
  }
  // Old cuts at branch sockets and broken, bleached spurs.
  function scar(x:number,y:number,z:number,r:number,lean:number){
    b.blob(x,y,z,r*.79,r*1.39,r*.42,oldWood,1,.07,lean)
    b.blob(x+.011,y+.025,z+r*.16,r*.56,r*1.08,r*.38,0x442f30,1,.16,lean)
    b.blob(x-.021,y-.012,z+r*.26,r*.44,r*.87,r*.32,0x362b2d,0,.08,lean)
  }
  function spur(from:Knot,to:Knot){
    const p=point(from).lerp(point(to),.61)
    p.y-=.14;p.z+=.14
    limb([from,[p.x,p.y,p.z,from[3]*.54],to],6,oldWood,1)
    limb([[p.x,p.y,p.z,from[3]*.51],[p.x-.12,p.y+.26,p.z+.22,.053],[p.x+.12,p.y+.59,p.z+.28,.008]],5,oldWood)
  }
if(name==='matriarch'){
    // A hollow olive. Two strands fuse above a real opening in the trunk.
    roots(0,0,.92,0,13)
    limb([[0,0,0,1.31],[-.16,.54,0,1.03],[-.58,1.21,.11,.68],[-.74,2.1,-.28,.55],[-.35,2.76,-.38,.67],[.42,3.22,0,.53],[.82,4.27,.1,.4]],12,bark,2.3)
    limb([[.18,.22,.11,.8],[.72,.87,.32,.54],[.98,1.45,.27,.39],[.87,2.1,.08,.42],[.53,2.83,.07,.45],[.26,3.45,-.08,.43]],10,0x936549,-2)
    limb([[.39,.38,0,.45],[-.39,1.1,.5,.31],[-.91,1.55,.29,.17],[-1.05,2.27,-.32,.1]],7,oldWood)
    fan([[-.61,2.1,-.23,.51],[-1.27,2.78,-.31,.47],[-2.13,2.86,-.22,.33],[-2.57,3.66,.35,.23],[-3.4,4,.21,.076]],1.54,.9,-.36,9)
    fan([[-2.16,2.91,-.21,.26],[-2.66,3.18,-.97,.185],[-2.31,4.16,-1.84,.113],[-2.81,4.59,-2.16,.06]],1.22,.87,.72)
    fan([[-.49,2.7,-.32,.37],[-1.37,3.33,-.57,.31],[-1.16,4.28,-.43,.21],[-1.57,5.25,.04,.055]],1.86,1.08,-.13)
    fan([[.41,3.11,-.18,.45],[.69,3.65,-.94,.39],[1.68,4.14,-1.32,.16],[2.12,4.75,-1.89,.062]],1.68,.78,.9)
    fan([[.76,3.99,.1,.36],[.24,4.89,.25,.28],[.61,5.48,.21,.17],[.31,6.12,.36,.078]],1.8,1.14,.2,8)
    fan([[.76,2.39,.01,.46],[1.63,2.71,-.24,.36],[2.13,3.39,.13,.243],[3.22,3.5,.51,.19],[3.57,4.08,.42,.073]],1.5,.91,.23,9)
    fan([[1.38,2.61,-.17,.23],[1.91,2.91,.56,.18],[1.84,3.75,1.26,.136],[2.23,4.08,1.88,.059]],1.1,1.06,1.21)
    fan([[.28,3.3,0,.24],[-.31,3.64,.72,.21],[0,4.35,1.66,.134],[-.32,4.65,2.45,.081]],1.36,.98,.12)
    spur([.25,4.47,.04,.18],[1.4,5.73,-.1,.01])
    scar(-.8,1.34,.51,.21,-.51)
    scar(1,1.86,.52,.139,.29)
    scar(.34,3.19,.39,.16,-.44)
  }else if(name==='falls'){
    // The branch fed from the high elbow dives beneath its own root crown.
    b.blob(-1.3,.77,.13,1.82,1.2,1.27,0xaf9079,0,.09,.16)
    b.blob(-1.37,1.16,.19,1.63,.88,1.19,0xd1b795,0,.03,.13)
    b.blob(-2.51,.45,-.1,1.08,.75,1,0x9d8e82,0,.12)
    roots(-1.42,.12,.87,1.36,11)
    limb([[-1.42,1.32,0,.94],[-1.82,2.43,.06,.65],[-1.43,3.47,.29,.54],[-.51,3.8,.22,.47],[.35,3.55,.21,.46],[.77,2.71,-.04,.42],[1.33,2.09,-.31,.33],[2.31,2.04,-.23,.24],[3.11,1.26,.21,.2],[3.84,.99,.17,.1]],11,bark,4.1)
    limb([[-1.98,2.14,.26,.23],[-1.54,3.29,.62,.16],[-.73,3.62,.63,.156],[.28,3.73,.46,.12],[.78,2.99,.28,.13],[1.24,2.41,.03,.032]],7,oldWood,-1.5)
    fan([[3.02,1.35,.17,.21],[3.54,1.05,.11,.18],[4.24,1.16,.16,.045]],1.13,.97)
    fan([[2,1.94,-.25,.25],[2.43,2.31,-.34,.19],[3.21,2.38,-.15,.049]],1.19,1.11)
    fan([[1.22,2.24,-.24,.21],[1.75,2.53,.21,.14],[1.94,2.68,.95,.086]],.94,.83,.31)
    fan([[.36,3.47,.16,.23],[.81,3.5,-.35,.18],[1.27,3.83,-.47,.11],[1.73,3.85,-.54,.061]],1.32,1.13)
    fan([[-1.46,3.32,.13,.44],[-1.78,4.12,-.18,.36],[-1.25,4.66,-.13,.29],[-1.37,5.19,.16,.19],[-.8,5.6,.24,.062]],1.54,1.18,.06,9)
    fan([[-1.75,4.12,-.18,.21],[-2.24,4.48,-.17,.14],[-2.93,4.5,-.27,.057]],1.27,1.03)
    fan([[-1.73,2.39,.02,.28],[-2.38,2.86,.36,.19],[-2.99,2.9,.27,.14],[-3.36,3.24,.28,.056]],1.43,.81)
    fan([[-.01,3.66,.24,.201],[-.38,4.02,1,.142],[-.63,4.34,1.6,.071]],1.16,.94,.13)
    spur([-.7,3.66,-.13,.25],[.43,5.29,-.31,.013])
    spur([1.98,1.89,-.27,.17],[2.96,2.9,-1.21,.014])
    scar(-1.48,2.97,.75,.19,-.37)
  }else if(name==='maestral'){
    roots(-2.33,-.17,.78)
    limb([[-2.38,.09,-.18,.84],[-2.85,1.05,-.13,.58],[-2.52,2.27,.12,.51],[-1.12,3.43,.16,.43],[-.85,4.17,-.1,.44],[.08,4.79,-.56,.36],[.85,5.88,-.44,.27],[2.54,6.12,-.07,.2],[3.18,6.71,.23,.09]],11,bark,1.86)
    fan([[1.52,6.09,-.38,.25],[2.7,6.31,0,.17],[3.63,6.78,.27,.067]],2.42,1.03)
    fan([[-.89,4.27,-.11,.41],[-.91,5.34,-.81,.32],[-.1,6.11,-1.04,.24],[-.54,6.9,-1.49,.18],[.59,7.53,-1.33,.091]],2.41,.99,.1,8)
    fan([[-.91,5.39,-.81,.27],[-1.58,5.81,-.98,.2],[-1.73,6.31,-1.58,.11],[-2.51,6.49,-1.97,.056]],1.41,.82)
    fan([[-.94,3.98,-.08,.36],[.11,3.86,.27,.31],[1.23,4.41,1.14,.23],[2.54,4.29,1.86,.128],[3.63,4.85,1.53,.097]],2.17,.83,.21,8)
    fan([[1.17,4.35,1.13,.22],[1.55,5.28,1.41,.11],[1.28,5.74,1.72,.06]],1.47,.98)
    fan([[-2.23,2.64,.12,.33],[-2.42,3.71,.49,.25],[-1.92,4.63,.9,.16],[-2.21,5.17,1.41,.13],[-1.21,5.43,1.62,.051]],1.61,.91,.23)
    fan([[-1.71,2.98,.25,.22],[-.73,2.84,.71,.18],[.14,3.28,1.39,.14],[1.14,3.24,2.74,.073]],1.25,.71,.11)
    spur([-2.36,2.37,0,.236],[-4.23,3.51,-.14,.015])
    spur([-1.93,3.28,.18,.16],[-3.31,4.75,.28,.018])
    scar(-2.67,1.84,.51,.147,-.37)
  }else if(name==='embrace'){
    // Exposed roots straddle a split slab of limestone. Thin adventitious
    // roots grow down from the right bough and thicken again at the ground.
    b.blob(0,1.35,0,2.05,2.14,1.6,0xb3876a,0,.06,.34)
    b.blob(.08,1.02,.04,2.42,1.49,1.91,0xd7b88c,0,.04,-.16)
    b.blob(-.38,2.15,0,1.86,.96,1.56,0xe6ca96,0,.01,.35)
    roots(-.28,0,1.06,2.58,14)
    limb([[-.3,2.18,0,1.29],[-.65,3,.17,1.02],[0,3.93,.11,.81],[-.14,4.58,-.03,.69],[-.58,5.46,.01,.41],[-.32,6.43,.44,.28]],12,bark,3)
    for(let i=0;i<8;i++){
      const a=i*TAU/8+.15
      const x=Math.cos(a),z=Math.sin(a)
      limb([[x*.15-.18,4.7,z*.34,.32],[x*.74,3.52,z*.79,.28],[x*1.78-.24,2.68,z*1.56,.228],[x*2.35,1.66,z*1.98,.16],[x*2.42+.1,.94,z*2.09,.163],[x*2.86,.12,z*2.73,.094],[x*3.14,.01,z*2.97,.021]],7,tint(bark,rng(.91,1.39)))
    }
    for(let i=0;i<7;i++){
      const a=i*golden, x=Math.cos(a),z=Math.sin(a)
      const reach=i===0?4.12:rng(2.81,3.6), y=i===0?5.01:rng(4.24,5.77)
      fan([[0,3.96,0,.46],[1.54*x,y-.15,1.42*z,.38],[x*reach*.66,y-.21,z*reach*.76,.23],[x*reach*.85,y+.44,z*reach*.91,.15],[x*reach,y+.63,z*reach,.062]],rng(1.37,1.81),rng(.74,1.04),a,8)
    }
    fan([[-.1,4.46,0,.51],[.72,5.39,-.37,.41],[.9,6.66,-.69,.24],[1.27,7.31,-.81,.091]],2.36,1.06)
    fan([[-.6,5.46,.26,.33],[-.41,6.46,.53,.26],[-1.52,7.19,.7,.14],[-1.66,7.72,.61,.09]],1.96,1.17)
    for(let i=0;i<6;i++){
      const x=2.2+i*.213,z=i%2?.1:-.09
      const y=4.75+.48*(x-2.2)
      const deep=i<3?.05:rng(1.99,3.76)
      limb([[x,y,z,.129],[x+.1,4.05,z+.13,.091],[x-.03,deep+.81,z,.049],[x+.16,deep,z+.1,i<3?.14:.015]],5,oldWood)
    }
    scar(-.42,3.79,.81,.21,.22)
}else if(name==='ribbon'){
    // Weathered deadwood winds around a slender living vein.
    roots(.12,-.1,.71)
    const spine:Knot[]=[[0,0,0,.78],[.76,1.37,.28,.59],[.52,2.4,.51,.51],[-.51,3.54,.12,.43],[-.69,4.27,-.32,.42],[.46,5.66,-.28,.32],[.56,6.35,.04,.3],[-.32,7.36,.18,.23],[.16,8.48,.41,.13],[.01,8.76,.42,.061]]
    limb(spine,10,oldWood,3.81)
    for(let i=0;i<3;i++){
      const path=spine.map(([x,y,z,r],j):Knot=>{
        const a=i*TAU/3+.95*j
        return [x+Math.cos(a)*r*.85,y,z+Math.sin(a)*r*.73,r*(i===0?.37:.25)]
      })
      limb(path,7,i===0?0x9d6657:i===1?0xb0875a:bark,1.86)
    }
    const branches:[number,number,number,number,number][]=[
      [2,3.24,2.97,.45,1.36],[3,-2.61,4.31,1.46,1.45],[4,-2.87,5.05,-1.34,1.07],
      [5,2.74,5.66,-.39,1.34],[6,.91,6.75,1.56,1.29],[7,-2.41,7.31,.1,1.25],
      [7,-.9,7.98,-1.51,1.13],[8,1.51,8.63,.32,1],
    ]
    for(const [k,x,y,z,w] of branches){
      const [a,c,d,r]=spine[k]
      fan([[a,c,d,r*.68],[x*.45,c+.31,z*.46,.18],[x*.72,y-.38,z*.93,.118],[x,y,z,.045]],w,.59+y*.054,.14)
    }
    pad(v(-.31,9,.29),1.49,1.2)
    spur([-.38,3.31,.27,.25],[-2.81,2.52,.47,.014])
    spur([.55,5.54,-.22,.19],[2.46,7.33,-.74,.01])
    spur([.16,8.4,.22,.14],[.5,10.19,.47,.009])
    spur([-.64,4.23,-.27,.14],[-1.85,6.41,-.39,.011])
  }else if(name==='cork'){
    roots(.1,.2,1.16,0,14)
    limb([[0,0,0,1.5],[.55,.97,.15,1.11],[.54,1.84,.04,1.08],[-.14,2.49,.01,.98],[-.45,3.08,.24,.89],[-.41,4.11,.21,.77],[.37,5.17,-.41,.63],[.11,5.96,-.24,.42],[.45,7.08,.25,.19]],13,bark,2.15)
    for(let i=0;i<10;i++){
      const a=i*TAU*.1+.17,x=Math.cos(a),z=Math.sin(a)
      const pigment=tint(0x604339,rng(.72,1.17))
      const h=rng(2.26,3.32)
      limb([[x*.96,0,z*1.04,.38],[.53+x*.85,.81,.1+z*.87,.32],[.58+x*.8,1.69,.06+z*.79,.28],[.56-(h-1.6)*.79+x*.78,h,z*.75,.19]],6,pigment)
    }
    for(let i=0;i<9;i++){
      const a=i*golden,x=Math.cos(a),z=Math.sin(a)
      const reach=i===0?5.67:rng(3.21,5.27)
      const y=i===0?4.04:i%3===0?4.81:rng(5.2,6.76)
      const fork:Knot=[x*reach*.66,y-.73,z*reach*.67,.33]
      fan([[-.41,3.46,.01,.58],[-.48+x*1.57,4.2,z*1.63,.45],[x*2.15-.14,y-.26,z*2.31,.4],fork,[x*reach*.91,y-.29,z*reach*.89,.21],[x*reach,y+.18,z*reach,.089]],rng(1.47,2),rng(.65,.94),a,8)
      if(i%2===0)fan([fork,[fork[0]-z*.91,y,fork[2]+x,.19],[fork[0]-z*1.26,y+.69,fork[2]+x*1.2,.067]],1.37,.92,a)
    }
    fan([[.27,5.13,-.34,.42],[-.91,6.01,-.66,.35],[-1.22,7.31,-.36,.26],[-2.41,7.61,-.08,.109]],2.16,.94)
    fan([[.26,5.79,0,.34],[1.16,6.85,-.6,.27],[2.43,7.23,-.58,.16],[2.61,7.81,-.9,.091]],2.19,1.06)
    fan([[.34,6.62,.17,.28],[.72,7.6,.19,.19],[.11,8.28,.34,.09]],2.48,1.21)
    scar(-.41,3.31,.95,.32,.13)
    scar(.34,2.07,.91,.258,.36)
    spur([.17,5.16,-.49,.23],[1.41,6.92,-.76,.017])
  }else{
    roots(0,0,.66)
    limb([[0,.01,0,.93],[.47,.76,.17,.61],[.36,1.61,.3,.43],[-.48,2.5,-.05,.34],[-1.27,2.77,-.36,.3],[-1.45,3.97,-.38,.22],[-2.14,4.52,-.65,.12]],10,bark,-2.4)
    limb([[-.14,.11,.08,.56],[-.65,1.01,.31,.44],[-.42,1.67,.43,.33],[.64,2.47,.19,.29],[1.71,2.92,-.01,.26],[2.41,4.39,.08,.11]],9,0x86503d,1.51)
    const blossom=(x:number,y:number,z:number,r:number)=>{
      for(let j=0;j<5;j++){
        const c=offset(v(x,y,z),j*golden,r*.82,rng(-r,r))
        b.blob(c.x,c.y,c.z,r*.66,r*.74,r*.73,j%3===0?light:green,0,.26,.2)
      }
    }
    for(let i=0;i<10;i++){
      const a=i*golden+.05,x=Math.cos(a),z=Math.sin(a)
      const right=x>0
      const start:Knot=right?[1.59,2.91,.03,.24]:[-1.26,2.95,-.37,.23]
      const reach=rng(3.26,4.67)
      const y=i%3===0?3.14:rng(3.57,4.55)
      const joint:Knot=[x*reach*.69,y+.53,z*reach*.66,.134]
      fan([start,[start[0]+x*.85,y-.07,z*.88,.19],joint,[x*reach*.94,y+.37,z*reach*.93,.083],[x*reach,y,z*reach,.041]],rng(.85,1.42),rng(.79,1.1),a)
      pad(point(joint),1.08,.91,a)
      for(let j=0;j<4;j++){
        const end=offset(point([x*reach,y,z*reach,.1]),a+j*.84,rng(.2,1.02),-rng(.49,1.03))
        const mid=end.clone().lerp(point(joint),.27)
        mid.y+=.32
        b.rod(point(joint),mid,.042,.024,bark,5)
        b.rod(mid,end,.023,.009,bark,4)
        blossom(end.x,end.y,end.z,.104)
        blossom(mid.x,mid.y-.06,mid.z,.143)
      }
    }
    fan([[-2.14,4.52,-.65,.13],[-2.38,4.94,-.53,.1],[-2.47,5.1,-.38,.06]],1.54)
    fan([[-1.42,3.67,-.28,.19],[-.91,4.61,.02,.17],[-1.03,5.33,.68,.14],[-.61,5.81,.93,.068]],1.44,.95)
    fan([[2.31,4.17,.08,.15],[1.72,5.11,.09,.13],[1.3,5.6,-.11,.068]],1.59,.94)
    fan([[1,2.63,0,.24],[.39,3.27,-.21,.17],[.8,4.06,-.6,.13],[-.21,5.39,-1.24,.08],[.3,6.09,-1.34,.044]],1.47,1.16)
    for(let j=0;j<21;j++){
      const t=rng(0,1)
      blossom((1-t)*.33+t*(j%2?1.57:-1.42),1.72+1.46*t,rng(.17,.55),rng(.038,.121))
    }
    scar(-.49,1.28,.61,.143,-.19)
  }
}
