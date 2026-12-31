import * as T from 'three'
import { Batch, clamp, v } from './geometry'
import { ink, coral, gold, cream, type Sun } from './sun'

export function flagstick(sun:Sun) {
  const b=new Batch()
  b.post(0,0,0,2.54,.031,.023,cream,10)
  for(const height of [.21,.66,1.11,1.56,2.01])b.post(0,height,0,.225,.032,.029,ink,9)
  b.blob(0,2.585,0,.073,.073,.073,gold,1)
  const root=b.mesh(sun.actor)
  const verts:number[]=[], indices:number[]=[]
  for(let i=0;i<13;i++) {
    for(let j=0;j<2;j++)verts.push(i/12*1.03,2.21+(1-i/12)*(j-.5)*.568,0)
    if(i>0)indices.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const cloth=new T.Mesh(geo,new T.MeshBasicMaterial({color:coral,side:T.DoubleSide}))
  cloth.castShadow=true
  root.add(cloth)
  const line=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:ink}))
  const perimeter=[0,2,4,6,8,10,12,14,16,18,20,22,24,23,21,19,17,15,13,11,9,7,5,3,1]
  line.geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(perimeter.length*3),3))
  line.frustumCulled=false
  cloth.add(line)
  const update=(t:number)=>{
    const breeze=sun.wind.length()
    const turn=breeze>0 ? Math.atan2(-sun.wind.y,sun.wind.x) : -.25
    const lift=1-Math.exp(-breeze*.42)
    cloth.rotation.y=turn+Math.sin(t*1.4)*.17*lift
    const points=geo.getAttribute('position')
    const edge=line.geometry.getAttribute('position')
    for(let i=0;i<points.count;i++){
      const u=Math.floor(i/2)/12
      const w=t*3.25+sun.travel.value*.56-u*7.7
      points.setX(i,verts[3*i]*(.42+.58*lift))
      points.setY(i,verts[3*i+1]+(.083*lift*Math.sin(w)-.594/(1+breeze))*u)
      points.setZ(i,u*(.08+.13*lift)*Math.cos(w+u*1.9)*lift+.046*u*(1-lift))
    }
    perimeter.forEach((id,i)=>edge.setXYZ(i,points.getX(id),points.getY(id),points.getZ(id)))
    points.needsUpdate=edge.needsUpdate=true
  }
  return {root,update}
}

export function cup() {
  const inner = new T.Mesh(new T.CircleGeometry(.114,24),new T.MeshBasicMaterial({ color: ink, side:T.DoubleSide }))
  inner.rotation.x=-Math.PI/2
  const edge=new T.Mesh(new T.RingGeometry(.114,.129,24),new T.MeshBasicMaterial({ color:0xfff9df,side:T.DoubleSide }))
  inner.add(edge)
  return inner
}

export function ball(sun:Sun){
  const sphere = new T.IcosahedronGeometry(1,2)
  const core = new T.Mesh(sphere, new T.MeshLambertMaterial({color:0xffffff,emissive:0x878792}))
  const outline=new T.Mesh(sphere,new T.MeshBasicMaterial({color:ink,side:T.BackSide}))
  outline.scale.setScalar(1.09)
  core.add(outline)
  for(const k of [-.21,.21]) {
    const stripe=new T.Mesh(new T.TorusGeometry(.969,.025,4,36),new T.MeshBasicMaterial({color:k>0 ? 0x96bfd2 : 0x6daaa3}))
    stripe.position.z=k
    stripe.rotation.z=.55
    core.add(stripe)
  }
  const tee = new Batch()
  tee.post(0,.01,0,.066,.01,.024,cream)
  const peg=tee.mesh(sun.actor)
  return {core,peg}
}

export function ballRadius(cameraDistance:number,putting=false) {
  return clamp(cameraDistance*.0099,putting?.035:.055,1.14)
}

export function teeMarkers(sun:Sun) {
  const marks=new Batch()
  for(const side of [-1,1]) {
    const x=side*2.39
    marks.post(x,0,0,.115,.145,.116,0x34637b)
    marks.post(x,.105,0,.04,.12,.125,gold)
    marks.post(x,.144,0,.023,.127,.106,cream)
    marks.rod(v(x-.045,.168,0),v(x+.045,.168,0),.011,.011,ink,5)
  }
  return marks.mesh(sun.actor)
}
