import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { generate } from '../src/nature/models.ts'
import { weathered } from '../src/nature/weathering.ts'
import { Batch, v } from '../src/world/geometry.ts'
import { escarpment } from '../src/world/cliffs.ts'

test('All fourteen CC0 rocks preserve their coloured material boundaries after subdivision', async()=>{
  const root=new URL('../public/nature/',import.meta.url)
  const data=JSON.parse(await readFile(new URL('catalog.json',root),'utf8'))
  const rocks=data.filter(s=>s.group==='fels'&&s.source!=='marea')
  assert.equal(rocks.length,14)
  for(const key of new Set(rocks.map(s=>s.source))){
    const bytes=await readFile(new URL(key+'.glb',root))
    const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')
    for(const {model} of rocks.filter(s=>s.source===key)){
      const original=scene.getObjectByName(model).geometry.toNonIndexed()
      const a=weathered(original,model),b=weathered(original,model)
      assert.ok(a.attributes.position.count>original.attributes.position.count*4)
      assert.deepEqual(a.attributes.position.array,b.attributes.position.array)
      for(const field of ['position','color','normal']){
        const attr=a.getAttribute(field)
        assert.ok(attr.array.every(Number.isFinite),model)
        assert.equal(attr.count,a.attributes.position.count)
      }
      const c=a.attributes.color.array
      assert.ok(Math.max(...c)-Math.min(...c)>.075,model)
    }
  }
})

test('There is a clear passage under the vault and solid rock on either side',()=>{
  const g=generate({group:'fels',model:'rock-arch'})
  const arch=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}))
  const ray=new Raycaster()
  function count(x,y){
    ray.set(new Vector3(x,y,1),new Vector3(0,0,-1))
    return ray.intersectObject(arch).length
  }
  for(const x of [-.084,0,.084])assert.equal(count(x,.108),0)
  for(const x of [-.296,.296])assert.ok(count(x,.108)>=2)
  ray.set(new Vector3(0,.1,0),new Vector3(0,1,0))
  assert.ok(ray.intersectObject(arch).length>=2)
})

test('Adjacent triangles share their shelf vertices even when cut in reverse order',()=>{
  const canvas=new Batch(),draw=escarpment(canvas,8)
  const point=(x,y,z)=>({pos:v(x,y,z),normal:v(1,.1,0).normalize(),inland:1.55})
  const a=point(0,0,0),b=point(0,39.4,1)
  draw(a,b,point(1,11,0),1)
  const end=canvas.pos.length
  draw(b,a,point(-1,37,1),1)
  const key=i=>canvas.pos.slice(i,i+3).map(x=>x.toFixed(5)).join(',')
  const joint=new Set()
  for(let i=0;i<end;i+=3)joint.add(key(i))
  const common=new Set()
  for(let i=end;i<canvas.pos.length;i+=3)if(joint.has(key(i)))common.add(key(i))
  assert.ok(common.size>19,'continuous beds with a common tilted seam')
  assert.ok(canvas.norm.every(Number.isFinite))
})
