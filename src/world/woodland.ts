import { distanceModel } from '../nature/distance'
import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import type { Specimen } from '../nature/models'
import type { Plant } from './planting'
import type { Sun } from './sun'
import { clamp, v, up } from './geometry'

export async function prepareWoodland() { await MeshoptSimplifier.ready }

// Leave workshop colours intact. Pigments from all four CC0 palettes are
// rebalanced into the greens, golds and violet shadows of the course here.
function painted(s:Specimen){
  const geometry=s.mesh.clone()
  const rgb=geometry.getAttribute('color'),p=geometry.getAttribute('position')
  const color=new T.Color(), hues={h:0,s:0,l:0}
  const colors=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    color.fromBufferAttribute(rgb,i).getHSL(hues)
    const {h,s:sat,l}=hues
    if(s.source!=='marea'){
      if(h>.175 && h<.565 && sat>.14) {
        const pine=s.group==='nadel', light=s.group==='gras'
        const hue=(pine?.335:light?.221:.255)+clamp((h-.245)*.33,-.03,.057)
        const value=(s.source==='kenney'?.175:s.source==='fabinho'?.19:clamp(l*1.52,.118,.26))
        color.setHSL(hue,clamp(sat*.7,.28,.59),value*(pine?.75:light?1.32:1))
      } else if(h<.112&&sat>.28&&s.group!=='blume'){
        color.lerp(new T.Color(s.group==='fels'?0xd7b890:0x9c6c51),.6)
      } else if(s.group==='fels')color.lerp(new T.Color(0xf1d3b0),.32)
    }
    const shade=(s.group==='baum'||s.group==='nadel')?.24:.12
    color.multiplyScalar((1-shade)+Math.min(1,p.getY(i)/s.size.y)*shade*1.84)
    color.toArray(colors,3*i)
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  return geometry
}

export function simplify(full:T.BufferGeometry,goal:number,protect=false) {
  const pos=full.getAttribute('position')
  if(pos.count<=goal*3.4)return full
  const p=pos.array as Float32Array
  const ids=MeshoptSimplifier.generatePositionRemap(p,3)
  // Voxel reduction across the vault or the gap between two boulders
  // would turn unrelated pieces into triangles stretching across air.
  let [ix]=protect ? MeshoptSimplifier.simplify(ids,p,3,goal*3,goal>300?.064:.185,['Prune','Regularize','Permissive'])
    : MeshoptSimplifier.simplifySloppy(ids,p,3,null,goal*3,goal>100?.146:.27)
  if(!protect&&ix.length<45) [ix]=MeshoptSimplifier.simplifySloppy(ids,p,3,null,goal*6,.135)
  if(!protect&&ix.length>goal*6) {
    const [reduced]=MeshoptSimplifier.simplifySloppy(ids,p,3,null,goal*3,.36)
    if(reduced.length>32)ix=reduced
  }
  if(ix.length<12 || ix.length>=p.length/3)return full
  const geo=new T.BufferGeometry()
  const c=full.getAttribute('color')
  const pts=new Float32Array(ix.length*3),cols=new Float32Array(ix.length*3)
  for(let i=0;i<ix.length;i++){
    const j=ix[i]
    pts[3*i]=p[j*3]
    pts[3*i+1]=p[j*3+1]
    pts[3*i+2]=p[j*3+2]
    cols[3*i]=c.getX(j)
    cols[3*i+1]=c.getY(j)
    cols[3*i+2]=c.getZ(j)
  }
  geo.setAttribute('position',new T.BufferAttribute(pts,3))
  geo.setAttribute('color',new T.BufferAttribute(cols,3))
  geo.computeVertexNormals()
  return geo
}

const cache = new Map<number,T.BufferGeometry[]>()
function lods(s:Specimen) {
  const id=s.index
  const known=cache.get(id)
  if(known)return known
  const full=painted(s)
  const tree=s.group==='baum'||s.group==='nadel'||s.group==='palme'||s.group==='urbaum'
  const targets=s.group==='ruine'?[2400,560]:s.group==='urbaum'?[2060,398]:tree?[450,95]:
    s.model==='rock-arch'?[1140,214]:s.group==='fels'?[496,96]:[196,38]
  const levels=[full,...targets.map((goal,i)=>distanceModel(s,i===0)??simplify(full,goal,s.group==='fels'))]
  cache.set(id,levels)
  return levels
}

// The studio centres the whole silhouette, including overhanging boughs.
// On the course the root collar belongs at the physical collision origin.
function footOf(s:Specimen){
  const pos=s.mesh.getAttribute('position'),base=v()
  let count=0
  for(let i=0;i<pos.count;i++)if(pos.getY(i)<.067){
    base.x+=pos.getX(i)
    base.z+=pos.getZ(i)
    count++
  }
  return base.multiplyScalar(1/Math.max(1,count))
}

type Instance={
  obj:T.Matrix4, pigment:T.Color, scale:number, center:T.Vector3, fine:boolean, slot:number,
  bounds:T.Sphere, shadow:number
}

export class Woodland {
  root=new T.Group()
  sets:{layers:T.InstancedMesh[],depth:T.InstancedMesh[],instances:Instance[]}[]=[]
  private key:T.DirectionalLight
  private direction=v()
  private point=v(0,-100,0)
  private fov=0
  private needsRefresh=true
  private saved=v(0,-1000,0)
  private cameraMatrix=new T.Matrix4()
  private frustum=new T.Frustum()
  private sphere=new T.Sphere()
  quality=1
  /** A separate studio visit can look straight through a foreground leaf. */
  subject?:{point:T.Vector3,span:number}

  constructor(sun:Sun,catalog:Specimen[],plants:Plant[]){
    this.key=sun.key
    // Only the light sees layer 1. Off-screen trees can still cast a shadow
    // across a visible green without drawing every leaf in the colour pass.
    this.key.shadow.camera.layers.enable(1)
    const groups=new Map<number,Plant[]>()
    for(const p of plants){
      if(p.type==='animal')continue
      if(!groups.has(p.id))groups.set(p.id,[])
      groups.get(p.id)!.push(p)
    }
    for(const [id,list] of groups){
      const s=catalog[id-1], levels=lods(s)
      const material=s.group==='fels'||s.group==='ufer'||s.group==='ruine'?sun.solid:sun.foliage
      const layers=levels.map((geo,index)=>{
        const mesh=new T.InstancedMesh(geo,material,list.length)
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.setColorAt(0,new T.Color())
        mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
        mesh.receiveShadow=index<2
        mesh.castShadow=false
        mesh.frustumCulled=false
        mesh.name='Flora '+s.id+' · '+index
        this.root.add(mesh)
        return mesh
      })
      const depth=levels.slice(0,2).map((geo,i)=>{
        const shadow=new T.InstancedMesh(geo,material,list.length)
        shadow.name='Schatten '+s.id+' · '+i
        shadow.instanceMatrix.setUsage(T.DynamicDrawUsage)
        shadow.frustumCulled=false
        shadow.castShadow=true
        shadow.layers.set(1)
        this.root.add(shadow)
        return shadow
      })
      for(const level of levels)if(!level.boundingSphere)level.computeBoundingSphere()
      const collar=s.group==='urbaum'?footOf(s):v()
      const instances=list.map(p=>{
        const physical=p.type==='fixture'
        const sc=physical?p.scale/s.size.y:p.scale
        const base=v(p.x,p.y,p.z)
        const wide=physical?(p.id===20?1.17:p.id===19?.69:1.04):
          p.type==='shore'&&p.id===109?1+.24*Math.cos(p.z+p.x):1
        const scale=v(sc*wide,sc*p.shape,sc*wide)
        const obj=new T.Matrix4().compose(base,new T.Quaternion().setFromAxisAngle(up,p.yaw),scale)
        if(p.slope){
          // Shear the foot along the local grade, leaving the trunk upright.
          const m=obj.elements
          m[1]=p.slope.x*m[0]+p.slope.z*m[2]
          m[9]=p.slope.x*m[8]+p.slope.z*m[10]
          base.sub(collar.clone().applyMatrix4(obj).sub(base))
          obj.setPosition(base)
        }
        const pigment=new T.Color(p.tone,p.tone*.94+.06,p.tone*.91+.08)
        const bounds=levels[0].boundingSphere!.clone().applyMatrix4(obj)
        bounds.center.z*=-1
        bounds.radius+=.42+p.scale*.24
        return {obj,pigment,scale:p.scale,center:base.clone().addScaledVector(up,.5*s.size.y*scale.y),
          fine:p.type==='bed'||p.type==='ruin'||physical,slot:-2,bounds,shadow:-2}
      })
      this.sets.push({layers,depth,instances})
    }
  }

  refresh(){this.needsRefresh=true}

  // No allocations per visible plant. Rebuild only buckets whose membership
  // changed, and keep a margin outside the frustum for shadow casters.
  update(camera:T.PerspectiveCamera,avoid?:T.Vector3){
    const dir=camera.getWorldDirection(v())
    const focus=this.subject
    const pos=camera.position
    const axis=focus?focus.point.clone().sub(pos):undefined
    const reach=axis?.length()??0
    axis?.normalize()
    if(!this.needsRefresh && this.point.distanceToSquared(pos)<(focus?.003:.13) && this.direction.dot(dir)>.9997 &&
      Math.abs(camera.fov-this.fov)<.5 && (!avoid||this.saved.distanceToSquared(avoid)<.01))return
    const force=this.needsRefresh
    this.needsRefresh=false
    this.direction.copy(dir)
    this.point.copy(pos)
    this.fov=camera.fov
    if(avoid)this.saved.copy(avoid)
    this.frustum.setFromProjectionMatrix(this.cameraMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const quality=this.quality
    const projection=.4/Math.tan(camera.fov*Math.PI/360)
    const ball=this.sphere
    const light=this.key.shadow.getFrustum()
    for(const {layers,depth,instances} of this.sets) {
      let dirty=force,depthDirty=force
      for(const p of instances){
        const {center,scale:s}=p
        ball.center.set(center.x,center.y,-center.z)
        const dist=ball.center.distanceTo(pos)
        ball.radius=s*.96+Math.max(3,14-dist*.38)
        const size=s*projection/Math.max(.5,dist)*quality
        let slot= -1
        if(this.frustum.intersectsSphere(ball) && size>.010){
          slot=size>(p.fine?.086:.18)?0:size>.061?1:2
          if(s<1 && size<.013)slot=-1
          // Clear foliage from the ball and camera after a shot into the rough.
          if(dist<s*.52+.48 || (avoid && Math.abs(avoid.y-center.y)<s+.45 &&
             (center.x-avoid.x)**2+(center.z-avoid.z)**2<(s*.38+.58)**2))slot=-1
        }
        if(slot>=0&&axis&&focus){
          const q=p.bounds.center
          const x=q.x-pos.x,y=q.y-pos.y,z=q.z-pos.z
          const ahead=x*axis.x+y*axis.y+z*axis.z
          if(ahead<reach+.087*s&&ahead>-.61*s){
            const da=x*x+y*y+z*z-ahead*ahead
            const width=.421*focus.span+.592*s
            if(da<width*width)slot=-1
          }
        }
        const shadow=slot>=0&&slot<2&&light.intersectsSphere(p.bounds)?slot:-1
        if(slot>=0&&!this.frustum.intersectsSphere(p.bounds))slot=-1
        if(p.slot!==slot){p.slot=slot;dirty=true}
        if(p.shadow!==shadow){p.shadow=shadow;depthDirty=true}
      }
      if(depthDirty){
        for(const layer of depth)layer.count=0
        for(const p of instances)if(p.shadow>=0){
          const layer=depth[p.shadow]
          layer.setMatrixAt(layer.count++,p.obj)
        }
        for(const layer of depth){
          layer.visible=layer.count>0
          if(layer.visible)layer.instanceMatrix.needsUpdate=true
        }
      }
      if(!dirty)continue
      for(const layer of layers)layer.count=0
      for(const p of instances)if(p.slot>=0){
        const layer=layers[p.slot]
        layer.setMatrixAt(layer.count,p.obj)
        layer.setColorAt(layer.count++,p.pigment)
      }
      for(const layer of layers){
        layer.visible=layer.count>0
        if(!layer.visible)continue
        layer.instanceMatrix.needsUpdate=true
        layer.instanceColor!.needsUpdate=true
      }
    }
  }
}
