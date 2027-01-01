import * as T from 'three'

/** One indexed draw per material. Buckets own triangles, never positions.
 * Faces that cross two cells stay intact, and contribute all their vertices
 * to the owner's bounds. World matrices include the island's Z reflection. */
export type Cell={
  bounds:T.Box3
  ids:number[]
  visible:boolean
  // Optional gate for the whitecaps, which also disappear in the shader.
  awake?:(t:number,wind:number,travel:number,eye:T.Vector3)=>boolean
}

export class Patches {
  private surface:T.Mesh
  private index:T.BufferAttribute
  private cells:Cell[]
  private planes=new T.Frustum()
  private matrix=new T.Matrix4()
  private eye=new T.Vector3()
  private initial=true
  private light=new T.Frustum()
  private shadowMatrix=new T.Matrix4()

  constructor(mesh:T.Mesh,cells:Cell[]){
    this.surface=mesh
    this.cells=cells
    const geo=mesh.geometry
    const length=cells.reduce((sum,c)=>sum+c.ids.length,0)
    const type=geo.getAttribute('position').count>65534?Uint32Array:Uint16Array
    const index=this.index=new T.BufferAttribute(new type(length),1)
    index.setUsage(T.DynamicDrawUsage)
    geo.setIndex(index)
    mesh.frustumCulled=false
  }

  update(camera:T.PerspectiveCamera,time=0,wind=0,travel=0,sun?:T.DirectionalLight){
    this.surface.updateWorldMatrix(true,false)
    this.matrix.copy(this.surface.matrixWorld)
    this.eye.copy(camera.position).applyMatrix4(this.matrix.invert())
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      .multiply(this.surface.matrixWorld)
    this.planes.setFromProjectionMatrix(this.matrix)
    const light=sun&&this.surface.castShadow?sun.shadow.camera:undefined
    if(light){
      this.shadowMatrix.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
        .multiply(this.surface.matrixWorld)
      this.light.setFromProjectionMatrix(this.shadowMatrix)
    }
    let changed=this.initial
    for(const c of this.cells){
      const inFrame=this.planes.intersectsBox(c.bounds)||!!light&&this.light.intersectsBox(c.bounds)
      const on=inFrame&&(!c.awake||c.awake(time,wind,travel,this.eye))
      if(on!==c.visible){
        changed=true
        c.visible=on
      }
    }
    if(!changed)return
    this.initial=false
    let at=0
    for(const c of this.cells)if(c.visible){
      this.index.array.set(c.ids,at)
      at+=c.ids.length
    }
    this.surface.geometry.setDrawRange(0,at)
    if(at){
      this.index.clearUpdateRanges()
      this.index.addUpdateRange(0,at)
      this.index.needsUpdate=true
    }
  }

  /** For the ocean a grid in vertex space follows the increasing size of
   * the faces towards the horizon. For land, use cells in course metres. */
  static grid(mesh:T.Mesh,step=22,columns=0,margin=columns?1.24:.09){
    const geometry=mesh.geometry
    const pos=geometry.getAttribute('position'),ix=geometry.index?.array
    const groups=new Map<number,Cell>(),p=new T.Vector3()
    for(let i=0,n=ix?.length??pos.count;i<n;i+=3){
      const a=ix?ix[i]:i,b=ix?ix[i+1]:i+1,c=ix?ix[i+2]:i+2
      const x=columns?a%columns:pos.getX(a),z=columns?Math.floor(a/columns):pos.getZ(a)
      const key=Math.floor(z/step)*8192+Math.floor(x/step)
      let cell=groups.get(key)
      if(!cell){
        cell={bounds:new T.Box3(),ids:[],visible:false}
        groups.set(key,cell)
      }
      cell.ids.push(a,b,c)
      cell.bounds.expandByPoint(p.fromBufferAttribute(pos,a))
      cell.bounds.expandByPoint(p.fromBufferAttribute(pos,b))
      cell.bounds.expandByPoint(p.fromBufferAttribute(pos,c))
    }
    for(const c of groups.values())c.bounds.expandByScalar(margin)
    return new Patches(mesh,Array.from(groups.values()))
  }
}
