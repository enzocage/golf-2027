import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const folder = new URL('../public/nature/', import.meta.url)
const catalog = JSON.parse(await readFile(new URL('catalog.json', folder), 'utf8'))
const of = (source) => catalog.filter(r => r.source===source)
test('Eight families with 18 identifiable models each',()=>{
  assert.equal(new Set(catalog.map(r=>r.group)).size,8)
  for(const g of new Set(catalog.map(r=>r.group))) {
    assert.equal(catalog.filter(r=>r.group===g).length,18)
    assert.equal(of('marea').filter(r=>r.group===g).length,4)
  }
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
