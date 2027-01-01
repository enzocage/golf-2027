import * as T from 'three'
import { v, clamp, smooth, TAU, type Paint } from '../../world/geometry.ts'
import { hinge } from '../../world/golf/anatomy.ts'
import { mix, shade, type Vec } from '../../world/golf/sculpt.ts'
import { Anatomy, interval, sides } from './rig.ts'

type Sole='cloven'|'hoof'|'paw'|'pad'|'toe'
export type Limb={
  front:boolean, side:number, start:Vec, foot:Vec, mass:number, ankle:number,
  sole:Sole, fur:Paint, sock:Paint, nail:Paint, sockHeight:number, toe:number,
  step:number, tuck?:number, feather?:number
}

/** Two hinged links follow the ground independently of the trunk. Build
 * segments in bind coordinates, correct only their longitudinal extent when
 * an endpoint is just out of reach, and never shear the hoof or toes. */
export function link(bone:T.Bone,from:Vec,to:Vec,source:Vec,target:Vec){
  const u=target.clone().sub(source),w=to.clone().sub(from)
  const ratio=w.length()/Math.max(.0001,u.length())
  const rest=new T.Quaternion().setFromUnitVectors(u.normalize(),v(0,-1,0))
  const live=new T.Quaternion().setFromUnitVectors(v(0,-1,0),w.normalize())
  bone.matrixAutoUpdate=false
  bone.matrix.compose(from,live,v(1,ratio,1)).multiply(new T.Matrix4().makeRotationFromQuaternion(rest))
  bone.matrixWorldNeedsUpdate=true
}

function sole(b:Anatomy,p:Limb){
  const {foot,sole,nail,sock,side,front}=p
  const {x,y,z}=foot
  const w=p.toe
  const deep=sole==='hoof'
  if(deep||sole==='cloven'){
    for(const s of deep?[0]:sides){
      const shape=deep?1:.49
      const begin=b.count
      b.ring([
        [0,.82*w,w*.61*shape,x+.268*w,z+s*w*.349],
        [.086*y,w,w*.69*shape,x+.222*w,z+s*w*.341],
        [.35*y,w*.986,w*.704*shape,x+.136*w,z+s*w*.333],
        [.909*y,w*.79,w*.63*shape,x+.044*w,z+s*w*.284],
        [y*1.173,w*.48,w*.42*shape,x-.076*w,z+s*w*.196]
      ],(u,t)=>shade(nail,.59+.38*t+.054*Math.sin(74*u+Math.sin(7*t))),18,3)
      b.apply(begin,q=>{q.z+=s*.104*(q.x-x)})
      if(!deep&&b.near)b.oval(x-.436*w,y*1.45,z+s*w*.31,w*.187,w*.239,w*.146,nail,12,8,-.4)
    }
  }else{
    const long=sole==='toe'?1.66:sole==='pad'&&!front?1.52:1
    const px=x+long*w*.354
    const count=sole==='toe'?5:4
    b.oval(px,y*.761,z,w*long,.758*y,w*.769,sock,18,12,-.031)
    if(b.near)b.oval(px,y*.13,z,w*.74*long,.135*y,w*.47,nail)
    for(let i=0;i<count;i++){
      const u=i-(count-1)*.5
      const q=px+(1-u*u*.073)*long*w
      b.oval(q,y*.596,z+u*w*.336,w*.473*long,.587*y,w*.243,
        mix(sock,nail,.094),14,9,0,0,-u*.046)
      if(b.near&&sole!=='pad'&&b.key!=='tabby')b.tube(t=>v(q+w*long*(.41+.22*t),
        y*(.581-.354*t),z+u*w*.36+side*.012*w*t),t=>w*(.118-.111*t),nail,6,5)
    }
  }
}

// Return to precisely the same contact at the end of each cycle.
export function stepAt(phase:number,order:number){
  const t=(phase/TAU+10)%1
  const shift=order*.168
  const swing=clamp((t-shift)/.496,0,1)
  return {x:smooth(swing,0,1)-t,up:Math.sin(Math.PI*swing)**2}
}

export function leg(b:Anatomy,p:Limb) {
  const {front,side:s,start,foot,ankle,mass,fur,sock,sole:kind}=p
  const toe=kind==='toe',soft=kind==='paw'||kind==='pad'||toe
  const stride=front?1:-1
  const name=(front?'front':'rear')+s
  const high=start.clone().lerp(foot,.355)
  high.x-=stride*mass*(front?.43:.708)
  high.z+=s*mass*.132
  const knee=high.clone().lerp(foot,.486)
  knee.x+=stride*mass*(front?.341:.807)
  const ix=[start,high,knee,foot].map((point,i)=>b.joint(name+i,undefined,point))
  const body=b.index('body')
  const points=[start,high,knee,foot]
  const at=(u:number)=>points[Math.min(2,Math.floor(u))].clone().lerp(points[Math.min(3,Math.floor(u)+1)],u-Math.min(2,Math.floor(u)))
  const radius=[mass*.367,mass*.955,mass,mass*.852,mass*.66,
    mass*.525,mass*.43,ankle*1.17,ankle*1.27,ankle*.93,ankle*.91,ankle*1.19,ankle*.893]
  b.weight((_q,_u,t)=>{
    if(t<.27)return [ix[0],body,1-smooth(t,0,.26)]
    for(let i=1;i<4;i++){
      const pivot=i/3
      if(t<=pivot+.092)return [ix[i-1],ix[i],smooth(t,pivot-.107,pivot+.092)]
    }
    return [ix[3]]
  })
  const begin=b.count
  b.grid(20,36,(u,t)=>{
    const y=clamp((t-.138)*3.49,0,3)
    const q=at(y)
    q.y+=mass*Math.max(0,1-t/.138)*.88-ankle*smooth(t,.94,1)*.524
    const i=Math.min(11,Math.floor(t*12)),w=t*12-i
    const r=radius[i]*(1-w)+radius[i+1]*w
    return q.add(v(Math.cos(TAU*u)*r*(1.09+.18*(1-t)),0,Math.sin(TAU*u)*r*.876))
  },(u,t,q)=>{
    const band=smooth(q.y/start.y+.029*Math.cos(u*TAU*3+s*3.1),p.sockHeight-.044,p.sockHeight+.011)
    return shade(mix(sock,fur,band),.89+.107*t+.052*Math.sin(TAU*u)*s)
  },true,true)
  if(soft&&p.feather)b.apply(begin,q=>{
    const f=smooth(q.y,foot.y*2,start.y)
    q.x-=p.feather!*f*Math.sin(f*3.15)*mass
  })
  b.weight(ix[3])
  sole(b,p)
  const upper=high.distanceTo(knee),lower=knee.distanceTo(foot)
  const order=(front?1:0)+(s<0?2:0)
  const trunk=b.parts[body].at
  b.actions.push((j,m)=>{
    const body=j.get('body')!
    const a=stepAt(m.phase,order)
    const beat=stepAt(m.t*6.28,order)
    const f=front?1:-1
    const jump=m.jump
    const flex=Math.sin(jump*Math.PI)
    const tap=front&&s<0?interval(m.t,29.3,12.11,12.92,.337)*(1-m.walk):0
    const lift=Math.max(a.up*m.walk,beat.up*m.turn,tap)
    const open=jump*(p.tuck??.75)
    const pos=foot.clone().add(v(
      p.step*(a.x*m.walk+.143*tap+beat.x*m.turn*s*.48)-f*open*mass*.296,
      lift*p.step*.314+open*mass*(front?.513:.729)+flex*mass*.112,
      s*mass*.086*open))
    const local=(q:Vec)=>q.clone().sub(trunk).applyQuaternion(body.quaternion).add(body.position)
    const hip=local(start)
    const shoulder=local(high)
    shoulder.x+=.376*(pos.x-foot.x)-f*(lift+open)*mass*.211
    shoulder.y+=(pos.y-foot.y)*.327
    const joint=hinge(shoulder,pos,v(stride,0,.074*s),upper,lower)
    const pose=[hip,shoulder,joint,pos]
    for(let i=0;i<3;i++)link(j.get(name+i)!,pose[i],pose[i+1],points[i],points[i+1])
    const paw=j.get(name+3)!
    paw.position.copy(pos)
    paw.rotation.set(0,-s*.058,-.274*lift-(front?.49:.081)*open)
  })
}
