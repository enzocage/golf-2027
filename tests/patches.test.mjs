import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Patches } from '../src/world/patches.ts'

function visible(mesh){
  const {index,drawRange}=mesh.geometry
  const ids=new Set()
  for(let i=0;i<drawRange.count;i+=3)ids.add(index.array.slice(i,i+3).join(','))
  assert.equal(ids.size,drawRange.count/3,'no duplicated triangles')
  return ids
}

test('Moving and rotated cameras keep complete triangles across grid boundaries and Z reflection',()=>{
  const geometry=new T.PlaneGeometry(240,420,48,84)
  geometry.rotateX(-Math.PI/2)
  geometry.translate(0,0,180)
  const original=geometry.index.array.slice()
  const ground=new T.Mesh(geometry)
  const world=new T.Group()
  world.scale.z=-1
  world.add(ground)
  const patches=Patches.grid(ground,6,49)
  const camera=new T.PerspectiveCamera(42,1.8,.04,2250),point=new T.Vector3()
  for(const ratio of [.47,1.8,2.4])for(let i=0;i<7;i++){
    camera.aspect=ratio
    camera.updateProjectionMatrix()
    camera.position.set(17*Math.sin(i),8+i*3,-45*i)
    camera.lookAt(Math.sin(i)*68,0,75-71*i)
    camera.updateMatrixWorld()
    patches.update(camera)
    const active=visible(ground)
    const version=geometry.index.version
    patches.update(camera)
    assert.equal(version,geometry.index.version,'static framing keeps GPU buffer')
    assert.ok(active.size>0&&active.size<original.length/3)
    const frame=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(let j=0;j<original.length;j+=3){
      const ids=original.slice(j,j+3)
      if(ids.some(id=>frame.containsPoint(point.fromBufferAttribute(geometry.attributes.position,id).applyMatrix4(ground.matrixWorld)))){
        assert.ok(active.has(ids.join(',')),'missing visible face')
      }
    }
  }
})

test('Shadow-only casters stay in the depth pass, and whitecaps sleep and wake without moving the camera',()=>{
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -1,0,10, 0,1,10, 1,0,10,
    -1,0,-10, 0,1,-10, 1,0,-10,
  ],3))
  const mesh=new T.Mesh(geometry)
  const patches=Patches.grid(mesh,5)
  const cam=new T.PerspectiveCamera(50,1.7,.1,80)
  cam.updateMatrixWorld()
  patches.update(cam)
  assert.deepEqual([...visible(mesh)],['3,4,5'])
  const light=new T.DirectionalLight()
  light.position.set(0,5,20)
  light.target.position.set(0,0,10)
  light.updateMatrixWorld()
  light.target.updateMatrixWorld()
  light.shadow.updateMatrices(light)
  mesh.castShadow=true
  patches.update(cam,0,0,0,light)
  assert.equal(visible(mesh).size,2)
  const wave=new Patches(mesh,[{
    bounds:new T.Box3().setFromBufferAttribute(geometry.attributes.position),ids:[3,4,5],visible:false,
    awake:(t,wind,travel)=>t+wind+travel>1
  }])
  wave.update(cam,.5,0,0)
  assert.equal(visible(mesh).size,0)
  wave.update(cam,.6,.4,.1)
  assert.equal(visible(mesh).size,1)
  wave.update(cam,0,0,0)
  assert.equal(visible(mesh).size,0)
})
