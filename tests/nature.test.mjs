import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const folder = new URL('../public/nature/', import.meta.url)
const catalog = JSON.parse(await readFile(new URL('catalog.json', folder), 'utf8'))
const of = (source) => catalog.filter(r => r.source===source)
test('Original collection keeps its numbering, additions use their own families',()=>{
  assert.equal(new Set(catalog.slice(0,144).map(r=>r.group)).size,8)
  for(const g of new Set(catalog.slice(0,144).map(r=>r.group))) {
    assert.equal(catalog.filter(r=>r.group===g).length,18)
    assert.equal(of('marea').filter(r=>r.group===g).length,4)
  }
  assert.equal(of('marea').filter(r=>r.group==='wiese').length,30)
  assert.equal(of('marea').filter(r=>r.group==='halme').length,6)
  assert.equal(of('marea').filter(r=>r.group==='urbaum').length,7)
  assert.equal(of('marea').filter(r=>r.group==='ruine').length,20)
  assert.equal(of('marea').filter(r=>r.group==='tier').length,27)
  assert.equal(catalog[128].model,'lily')
  assert.equal(catalog[172].model,'fire-lily')
  assert.equal(new Set(catalog.map(r=>r.source+'/'+r.model)).size,catalog.length)
  assert.equal(new Set(catalog.map(r=>r.title)).size,catalog.length)
})

for (const [source, count] of Object.entries({kenney:46,quaternius:36,sjolle:22,fabinho:8})) {
  test(source+' • every mesh in the catalog is grounded, scaled and coloured',async()=>{
    const bytes=await readFile(new URL(source+'.glb',folder))
    const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')
    assert.equal(scene.children.length,count)
    for(const {model} of of(source)){
      const node=scene.getObjectByName(model)
      assert.ok(node?.isMesh,model)
      const g=node.geometry, p=g.getAttribute('position'), c=g.getAttribute('color')
      assert.equal(c.count,p.count)
      assert.ok(g.index.count>2 && g.index.count%3===0)
      assert.ok(g.index.array.every(i=>i<p.count))
      assert.ok(p.array.every(Number.isFinite))
      g.computeBoundingBox()
      const {min,max}=g.boundingBox
      assert.equal(min.y,0)
      assert.ok(Math.abs(Math.max(...max.clone().sub(min).toArray())-1)<.00001)
    }
  })
}

test('All hand-built forms have individual geometry and fit their plinth', async()=>{
  const { generate }=await import('../src/nature/models.ts')
  const variants=new Set()
  for (const row of of('marea')){
    const mesh=generate(row)
    const p=mesh.getAttribute('position')
    assert.ok(p.count>3 && p.count%3===0)
    for (const name of ['position','normal','color']) {
      const a=mesh.getAttribute(name)
      assert.equal(a.count,p.count)
      assert.ok(a.array.every(Number.isFinite),row.title)
    }
    const {min,max}=mesh.boundingBox
    assert.ok(Math.abs(min.y)<.00001)
    assert.ok(Math.abs(Math.max(...max.clone().sub(min).toArray())-1)<.00001)
    variants.add(p.count+' '+Array.from(p.array.slice(0,30)).join(','))
  }
  assert.equal(variants.size,of('marea').length)
})
test('Grazing brings the muzzle to turf without dipping the head below it',async()=>{
  const {Animal}=await import('../src/nature/fauna.ts')
  const {MeshBasicMaterial,Vector3}=await import('three')
  const v=new Vector3()
  for (const {model} of catalog.slice(207,214)){
    const a=new Animal(model,new MeshBasicMaterial())
    const m=a.mesh,index=m.geometry.getAttribute('skinIndex')
    const head=m.skeleton.bones.indexOf(a.joints.get('head'))
    const vertices=[]
    for(let i=0;i<index.count;i+=3)if(index.getX(i)===head)vertices.push(i)
    let low=Infinity
    for(let t=0;t<27;t+=.14){
      a.animate(t)
      a.root.updateMatrixWorld(true)
      for(const i of vertices)low=Math.min(low,m.getVertexPosition(i,v).y)
    }
    assert.ok(low>-.006&&low<.033,model+' '+low)
    a.dispose()
  }
})
