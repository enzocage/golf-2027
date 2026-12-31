import * as T from 'three'
import { type Engine, type Hole } from '../engine'
import { opponentId } from '../game/players'
import { Batch, TAU, random, tint, v, type Paint } from './geometry'
import { arch, cypress, farmhouse, oliveTree, outcrop, vine } from './islet'
import { Golfer } from './player'
import type { Sun } from './sun'
import { simplify } from './woodland'

type Dice=ReturnType<typeof random>
const salt=0xf5dfbd, sand=0xc89b7b, tile=0xc86743, oak=0x87513d, night=0x363449
const deep=0x236e75, reef=0x239c9b, rose=0xd94e63, flame=0xffdb79, cream=0xfff0cc
const plaster=[0xf9deb7,0xf5ab85,0xf7eccf,0xf3cb84,0xaccfc9,0xf9d2b8]
const trim=[deep,0x3c6176,0x556b82,0x5c885c,0x9a574c]
const quay=2.14, wall=59.6, end=19, start=-79

/** Soft lanterns share one small, depth-tested pass. No point lights or
 * per-pixel lighting cost along the fairway. */
function halos(positions:number[],sun:Sun){
  const points=new T.BufferGeometry()
  points.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const material=new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,uniforms:{time:sun.clock},
    vertexShader:`
    varying float energy;
    uniform float time;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      energy=(.93+.065*sin(time*2.7+position.z))*(1.-smoothstep(70.,180.,-mv.z));
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(1240.*projectionMatrix[1][1]/max(.5,-mv.z),3.,196.);
    }`,
    fragmentShader:`
    varying float energy;
    void main(){
      float r=2.*length(gl_PointCoord-.5);
      float a=pow(max(0.,1.-r),3.)*.52;
      gl_FragColor=vec4(1.,.51,.115,a*energy);
    }`
  })
  return new T.Points(points,material)
}

// Each opening has the same spacing as the shutters on San Teo.
function windows(b:Batch,glow:Batch,rng:Dice,w:number,h:number,d:number){
  for(const s of [-1,1]){
    for(const x of [-w*.318,0,w*.318]){
      for(const y of x?[2.36,h-1.8]:[h-1.8]){
        if(rng()<.24)continue
        const z=s*(d*.5+.186)
        glow.box(x,y,z,1.04,1.43,.017,rng()<.49?0xffbe51:0xffe491)
        b.box(x,y,z+s*.014,.067,1.46,.059,oak)
        b.box(x,y+.22,z+s*.014,1.08,.067,.067,oak)
      }
    }
    for(const z of [-d*.25,d*.25])if(rng()>.25){
      const x=s*(w*.5+.178)
      glow.box(x,h-1.91,z,.012,1.38,.99,flame)
      b.box(x,h-1.91,z,.069,1.44,.084,oak)
    }
  }
}

function striped(b:Batch,x:number,z:number,w:number,color:number){
  const n=15
  const p=(j:number,top:boolean)=>v(x+(top?0:3),quay+(top?3.69:2.55),z+(j/n-.5)*w)
  for(let j=0;j<n;j++){
    const c=j%2?color:cream
    b.quad(p(j,true),p(j+1,true),p(j+1,false),p(j,false),c)
    const a=p(j,false),e=p(j+1,false)
    b.quad(a,e,e.clone().add(v(0,-.18,0)),a.clone().add(v(0,-.18,0)),c)
    b.tri(e.clone().add(v(0,-.18,0)),a.clone().lerp(e,.5).add(v(0,-.28,0)),a.clone().add(v(0,-.18,0)),c)
  }
  for(const j of [0,n]){
    b.rod(p(j,true),p(j,false),.047,.047,night,5)
    b.rod(p(j,false),v(x,quay+2.01,p(j,true).z),.048,.048,night,5)
  }
}

function cafe(b:Batch,rng:Dice,light:Batch,x:number,z:number){
  for(const sign of [-1,1]){
    const center=z+sign*2.39
    b.post(x,quay,center,.68,.069,.061,deep,6)
    b.post(x,quay,center,.073,.27,.15,deep)
    b.post(x,quay+.68,center,.094,.48,.48,salt,9)
    b.post(x,quay+.77,center,.13,.076,.094,reef,7)
    for(let i=0;i<4;i++){
      const dx=x+rng(-.11,.11),dz=center+rng(-.11,.11)
      b.rod(v(x,quay+.88,center),v(dx,quay+1.04,dz),.012,.013,deep,4)
      b.blob(dx,quay+1.04,dz,.085,.068,.071,i%2?rose:0xff8e47,0)
    }
    light.post(x+.24,quay+.79,center+.14,.12,.064,.061,flame,6)
    for(const side of [-1,1]){
      const zz=center+side*.735
      for(const dx of [-.16,.16])for(const dz of [-1,1]){
        const seat=dz===side
        b.post(x+dx,quay,zz+dz*.17,seat?.898:.46,.026,.026,deep,5)
      }
      b.box(x,quay+.447,zz,.435,.048,.432,0xc68049)
      for(let j=0;j<2;j++)b.box(x,quay+.71+.124*j,zz+side*.17,.338,.075,.045,deep)
    }
  }
}

function jar(b:Batch,rng:Dice,x:number,z:number){
  const r=rng(.18,.36),h=1.48*r
  b.post(x,quay,z,h,r*.7,r,tile,8)
  b.post(x,quay+h*.85,z,h*.22,r*1.09,r*1.14,0xe29d6b,8)
  for(let j=0;j<9;j++){
    const a=TAU*j/9
    const px=x+Math.sin(a)*r*.83,pz=z+Math.cos(a)*r*.83
    const py=quay+h+rng(.27,.46)
    b.rod(v(x,quay+h*.95,z),v(px,py,pz),.116,.016,j%2?0x68843c:0x688d66,5)
    if(j%2)b.blob(px,py,pz,r*.41,r*.38,r*.46,j%3?rose:0xff9d46,0)
  }
}

function hillside(b:Batch,e:Engine,h:Hole){
  const rng=random(2496)
  // Creepers and smaller stones spill down the cliffs towards the green.
  const beds=new Batch()
  for(let i=0;i<75;i++){
    const z=rng(-76,18),x=rng(30.47,32.96)
    const land=e.land(h.n,x,z+h.length)
    const base=land.y<2?-1:land.y-.67
    const width=rng(.76,1.87)
    const height=base<=0?rng(6.7,10.94):width*rng(.44,1.34)
    outcrop(b,rng,x,base,z,width,height,width*rng(.59,1.26),rng(-.44,.83))
    for(let j=0;j<3;j++){
      const radius=width*rng(.31,.81)
      b.blob(x+rng(-.66,.47),base+height*.94,z+rng(-.97,.97),radius,radius*rng(.42,.93),radius*.94,
        [0x9ca747,0x4a8561,0x6a994a,0x5d7453][(i+j)%4],0,.22)
    }
    if(i%2===0)vine(beds,rng,-z,base+height-.12,x-1.10,.83,true)
  }
  // Map the local -Z face of the vine to the landward -X direction.
  b.add(beds,v(),Math.PI/2)
}

function town(b:Batch,glow:Batch,rng:Dice,evening:boolean){
  const lamps=random(490)
  const house=(x:number,y:number,z:number,w:number,h:number,d:number,i:number)=>{
    const cabin=farmhouse(rng,true,w,h,d,plaster[i%6],trim[i%5])
    const pivot=v(x,y,z)
    if(evening){
      const glass=new Batch()
      windows(cabin,glass,lamps,w,h,d)
      glow.add(glass,pivot,-Math.PI/2)
    }
    b.add(cabin,pivot,-Math.PI/2)
  }
  // Facing the sea, eight houses at two levels, separated by a stairway.
  for(const [i,z] of [-72,-61,-50,-29,-19,-9.6,.6,12.2].entries()){
    const width=[9,10,9,8.35,8.81,8.21,9.88,10.43][i]
    const depth=rng(5.77,6.53),h=rng(6.56,8.23)
    const front=51+rng(-.43,.33)
    house(front-depth*.5,quay,z,width,h,depth,i+2)
    if([1,4,6].includes(i)){
      striped(b,front+.16,z,width*.863,[deep,0x31708a,0xd35849][i%3])
      cafe(b,rng,evening?glow:b,front+2.12,z)
    }
    for(const s of [-1,1])jar(b,rng,front+.83,z+width*s*.332)
  }
  // Mossy retaining walls and steps between the alleys.
  for(const [i,z] of [-70,-55,-28,-14,2,13].entries()){
    const y=[7.75,9.65,8.9,11.86,9.48,10.5][i]
    const lo=[-79,-63,-44,-21,-6,8][i],hi=[-63,-44,-21,-6,8,19][i]
    b.box(38,(y-2)*.5,(hi+lo)/2,11.36,y+2,hi-lo-.016,sand)
    b.box(38,y-.11,(hi+lo)/2,11.67,.24,hi-lo-.023,salt)
    b.box(38,y-.01,(hi+lo)/2,11.05,.14,hi-lo-.24,0xb6b26d)
    house(38.56,y,z,rng(8.33,9.20),rng(6.65,9.24),rng(6.39,7.44),i)
    // Tuck the far corners into the headland.
    for(let j=0;j<7;j++){
      const r=rng(1.31,2.79)
      outcrop(b,rng,32.78,-1.7,rng(lo,hi),r,y+rng(-.83,1.24),r*1.23,rng(-.36,.44))
    }
    for(const x of [33.24,39.16,42]){
      cypress(b,rng,x,y-.3,z-5.8,rng(5,11))
    }
    if(i%2===0)oliveTree(b,rng,34.28,y-.35,z+5.33,.81)
    vine(b,rng,32.11,y,z+1.1,1.04,i%2===0)
  }
  for(let i=0;i<33;i++){
    const x=43.77+(32-i)*.358,y=quay+(i+1)*(8.9-quay)/33
    b.box(x,(y+quay)/2,-39,.36,y-quay,4.7,salt)
    b.box(x,y-.04,-39,.405,.103,4.74,cream)
    for(const side of [-1,1]){
      b.box(x,(y+quay+.53)/2,-39+side*2.54,.36,y+.53-quay,.44,sand)
      b.box(x,y+.55,-39+side*2.54,.367,.11,.5,cream)
    }
  }
  const gate=new Batch()
  arch(gate,rng,0,0,0,2.08,2.1,.69,.45)
  vine(gate,rng,-2.14,4.31,-.34,.9)
  b.add(gate,v(47.65,quay+4.49,-39),-Math.PI/2)
}
// Pronounced stem, overlapping planks, oarlocks, benches and a stowed lateen.
function barca(color:Paint,sail:boolean){
  const b=new Batch()
  const profile=[
    [-2.7,.26,.78],[-2.4,.69,.66],[-1.53,.967,.59],[.17,1.04,.55],
    [1.32,.81,.62],[2.46,.38,.84],[2.96,0,1.09]
  ]
  const at=(i:number,j:number,side:number)=>{
    const [x,width,y]=profile[i]
    return v(x*[.75,.9,.95,1,1.012,1.014][j],[-.64,-.12,.16,y-.19,y,y+.06][j],side*width*[.23,.67,.91,1,1.066,1.066][j])
  }
  for(const s of [-1,1]){
    for(let i=0;i<profile.length-1;i++){
      for(let j=0;j<5;j++){
        const c=j<2?deep:j===2?color:j===3?salt:oak
        b.quad(at(i,j,s),at(i+1,j,s),at(i+1,j+1,s),at(i,j+1,s),c)
      }
      b.quad(at(i,5,s),at(i+1,5,s),at(i+1,3,s),at(i,3,s),0xb5734b)
      if(s>0)b.quad(at(i,2,-1),at(i+1,2,-1),at(i+1,2,1),at(i,2,1),0xbc845c)
    }
    b.rod(v(-1.68,.74,s*.56),v(1.59,.77,s*.67),.038,.052,0xe29f6a,5)
    b.box(1.58,.773,s*.66,.93,.068,.157,0xdd9662,.04*s)
  }
  for(let j=0;j<5;j++)b.quad(at(0,j,-1),at(0,j,1),at(0,j+1,1),at(0,j+1,-1),j<3?color:salt)
  for(const [x,w] of [[-1.6,1.77],[-.33,1.99],[1.27,1.47]])b.box(x,.49,0,.4,.077,w,0xdfa470)
  b.post(2.94,.97,0,.42,.074,.071,color,6)
  b.post(-2.66,.47,0,.7,.07,.07,oak,6)
  if(sail){
    b.post(.63,.09,0,5.51,.059,.038,oak,6)
    b.rod(v(-1.81,1.07,0),v(2.34,3.83,0),.059,.039,oak,6)
    b.rod(v(-1.49,1.28,0),v(2.11,3.69,0),.13,.089,cream,6)
    for(let i=0;i<7;i++){
      const a=v(-1.36+i*.51,1.369+i*.342,0)
      b.rod(a,a.clone().add(v(.049,.031,0)),.134,.144,oak,6)
    }
    b.rod(v(.63,5.29,0),v(2.94,1.31,0),.013,.013,oak,4)
    b.rod(v(.63,5.29,0),v(-2.66,1.07,0),.014,.014,oak,4)
    b.tri(v(.63,5.47,0),v(.63,5.05,0),v(-.35,5.3,-.15),color)
  }
  return b
}

function jetty(b:Batch,rng:Dice,z:number,len:number){
  const x=wall+len*.5
  for(const side of [-1,1]){
    b.box(x,1.23,z+side*.77,len+.12,.29,.27,oak)
    for(let i=0;i<=len;i+=3){
      const h=3.12+rng(-.11,.22)
      b.post(wall+.33+i,-1,z+side*1.094,h,.143,.138,oak,7)
      for(let j=0;j<3;j++)b.post(wall+.33+i,h-1.22+.054*j,z+side*1.094,.045,.147,.147,salt,7)
    }
  }
  for(let i=0;i<len*3;i++)b.box(wall+.19+i/3,1.427,z,.311,.142,rng(1.93,2.1),tint(0xd58e58,rng(.64,1.16)))
  for(let i=0;i<3;i++)b.box(wall+.17+i*.33,1.911-i*.161,z,.342,.193,1.78,salt)
}

function waterfront(b:Batch,rng:Dice){
  const center=(start+end)/2,len=end-start
  b.box((wall+34)/2,.023,center,wall-34,quay*2-.061,len,0xb8896e)
  b.box((wall+34)/2,quay-.09,center,wall-34,.179,len,0xe7be96)
  for(let side of [-1,1]){
    const z=side===-1?start-.38:end+.38
    for(let j=0;j<17;j++){
      const r=rng(.75,2.18)
      outcrop(b,rng,35.63+j*1.15,-1.56,z+rng(-.71,.73),r,1.89+rng(.43,3.51),r,rng(-.56,.31))
    }
    oliveTree(b,rng,55.3,quay-.1,z-side*3,1.2)
  }
  for(let i=0;i<6;i++)for(let j=0;j<60;j++){
    const step=len/60,z=start+(j+.5-i%2*.5)*step
    b.box(wall-.19+rng(-.021,.02),quay-.191-i*.393,z,.55,.381,step-.015,
      tint(i===0?0xf9dfb9:i>4?0x9b766d:0xc6997a,rng(.84,1.12)))
  }
  for(let j=0;j<58;j++){
    const step=len/58,z=start+(j+.5)*step
    b.box(wall-.35,quay+.109,z,.973,.23,step-.015,tint(salt,rng(.87,1.07)))
    if(j%4===0){
      b.post(wall-.62,quay+.21,z,.107,.166,.146,night,7)
      b.post(wall-.62,quay+.28,z,.32,.086,.091,night,7)
      b.post(wall-.62,quay+.54,z,.069,.147,.137,night,7)
    }
    if(j%7===1){
      for(let side of [-1,1])b.post(wall+.19,.31,z+side*.304,2.22,.033,.031,deep,6)
      for(let i=0;i<7;i++)b.box(wall+.19,.41+i*.316,z,.057,.043,.66,deep)
    }
  }
  // Moorings and a protected opening for looking back at the three friends.
  for(const [z,len] of [[-70,16],[-47,12],[-22,19],[11.3,14]])jetty(b,rng,z,len)
}

function lanterns(b:Batch,lights:Batch,glints:number[],evening:boolean){
  const glass=evening?lights:b
  for(let j=0;j<10;j++){
    const z=-75.3+10*j,x=57.88
    b.post(x,quay,z,.397,.176,.141,deep,8)
    b.post(x,quay+.33,z,2.83,.078,.054,night,7)
    b.post(x,quay+3.01,z,.14,.132,.231,deep,6)
    glass.post(x,quay+3.15,z,.48,.156,.236,evening?0xffef99:0xf2e5b3,6)
    for(let k=0;k<6;k++){
      const a=TAU*k/6
      b.rod(v(x+.164*Math.cos(a),quay+3.15,z+.164*Math.sin(a)),
        v(x+.241*Math.cos(a),quay+3.63,z+.241*Math.sin(a)),.015,.017,night,4)
    }
    b.post(x,quay+3.63,z,.185,.318,.046,deep,6)
    b.post(x,quay+3.8,z,.133,.049,.016,oak,6)
    if(evening)glints.push(x+.033,quay+3.38,z)
    if(j===9)break
    for(let i=0;i<11;i++){
      const at=(s:number)=>v(x,quay+3.0-.76*Math.sin(s*Math.PI),z+10*s)
      const p=at(i/11)
      b.rod(p,at((i+1)/11),.014,.014,night,4)
      if(i){
        b.post(p.x,p.y-.093,p.z,.103,.042,.018,night,5)
        glass.blob(p.x,p.y-.148,p.z,.068,.091,.068,i%2?0xffbf6a:0xffe6a3,0)
        if(evening&&i%2===0)glints.push(p.x+.04,p.y-.147,p.z)
      }
    }
  }
}
// The same little town appears at dawn on 1 and at sunset on 18.
export function homePort(world:T.Group,e:Engine,h:Hole,sun:Sun,camera:T.Camera){
  const root=new T.Group(),b=new Batch(),lamps=new Batch(),glints:number[]=[]
  root.name='Port de la Mar'
  root.position.z=h.length
  world.add(root)
  const evening=h.n===18,rng=random(251)
  waterfront(b,rng)
  town(b,lamps,rng,evening)
  hillside(b,e,h)
  lanterns(b,lamps,glints,evening)
  const details=b.geometry()
  const main=new T.Mesh(details,sun.solid)
  main.receiveShadow=main.castShadow=true
  root.add(main)
  const mid=new T.Mesh(simplify(details,23600),sun.solid)
  const far=new T.Mesh(simplify(details,6700),sun.solid)
  root.add(mid,far)

  const boats=new T.Group()
  root.add(boats)
  const berths=[[-73.2,64],[-66.9,71],[-43.6,66],[-24.7,74],[-19.1,69],[14.5,66],[8,70]]
  const fleet=berths.map(([z,x],i)=>{
    const ship=barca([reef,tile,0xf2ab4d,deep,0x2977a2][i%5],i%3!==0).mesh(sun.solid)
    const phase=rng(0,TAU),heading=rng(-.23,.23)
    ship.position.set(x,0,z)
    ship.scale.setScalar(rng(.86,1.14))
    boats.add(ship)
    return (t:number)=>{
      const breeze=Math.min(1,sun.wind.length()/20),u=t*1.14+phase+sun.travel.value*.012
      ship.position.y=.095+Math.sin(u)*(.096+breeze*.138)
      ship.rotation.set(Math.sin(u*.87)*(.06+breeze*.14),heading+.07*Math.sin(u*.52),Math.cos(u)*.039)
    }
  })
  const friends:Golfer[]=[]
  if(evening){
    root.add(lamps.mesh(sun.unlit,false,false),halos(glints,sun))
    for(const level of [1,2,3]){
      const friend=new Golfer(sun,opponentId(level))
      friend.root.position.set(wall-.123,quay+.22,(level-2)*1.272-.28)
      root.add(friend.root)
      friends.push(friend)
    }
  }
  return (t:number)=>{
    const {x,y,z}=camera.position
    const dist=Math.hypot(x-50,y-4,z+h.length-20)
    main.visible=dist<126
    mid.visible=!main.visible&&dist<280
    far.visible=!main.visible&&!mid.visible
    boats.visible=dist<174
    if(boats.visible)for(const rock of fleet)rock(t)
    for(const [i,f] of friends.entries()){
      f.root.visible=dist<65
      if(!f.root.visible)continue
      const welcome=Math.sin(t*1.11+i*2.08)
      f.root.rotation.y=(i-1)*.148+.061+.063*Math.sin(t*.83+i)
      f.update(t,{club:0,back:0,putt:false,through:0,look:.16*Math.sin(t*.67+i)-.19,
        rest:1,perch:true,sit:1,wave:Math.max(0,welcome)**3,breeze:sun.wind.length()})
    }
  }
}
