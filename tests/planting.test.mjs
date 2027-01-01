import test from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { Engine, Lie } from '../src/engine.ts'
import { priorities, weighted } from '../src/nature/priorities.ts'
import { planting } from '../src/world/planting.ts'
import { homeOf, viewpoint } from '../src/nature/residents.ts'
import { names } from '../src/game/course.ts'

const raw=await readFile(new URL('../public/marea.wasm',import.meta.url))
const e=new Engine((await WebAssembly.instantiate(raw)).instance)
const catalog=JSON.parse(await readFile(new URL('../public/nature/catalog.json',import.meta.url)))
const size=catalog.length
test('The 132 standard favourites match the uploaded catalog entries and weight the course palettes',async()=>{
  const text=await readFile(new URL('../docs/naturauswahl.txt',import.meta.url),'utf8')
  const rows=text.trim().split(/\r?\n/).slice(2)
  assert.equal(new Set(priorities).size,132)
  assert.deepEqual(rows.map(row=>Number(row.slice(0,3))),priorities)
  for(const row of rows){
    const record=catalog[Number(row.slice(0,3))-1]
    assert.ok(row.includes(' · '+record.title+' · '))
    assert.ok(row.endsWith(' ('+record.model+')'))
  }
  assert.deepEqual(weighted([19,20,104,108]),[19,20,20,20,20,104,108,108,108,108])
})
test('All 27 field views lead to a real member of the chosen species at the named hole',()=>{
  const sites=new Map()
  const species=catalog.flatMap((s,i)=>s.group==='tier'?[i+1]:[])
  assert.equal(species.length,27)
  for(const id of species){
    const [n,k,angle,tilt,time,zoom=1]=viewpoint(id)
    assert.ok(n>=1&&n<=18&&Number.isInteger(n))
    if(!sites.has(n))sites.set(n,planting(e,e.hole(n)).filter(p=>p.type==='animal'))
    const subject=sites.get(n).filter(p=>p.id===id)[k]
    assert.ok(subject,'missing '+id+' on '+n)
    assert.equal(homeOf(id),'Bahn '+n+' · '+names[n-1])
    assert.ok(Number.isFinite(angle)&&tilt>0&&tilt<1.31&&time>=0&&zoom>=.61&&zoom<=2.7)
  }
})
test('Every catalog entry grows somewhere on the island, away from the cups',()=>{
  const all=new Set()
  for(let n=1;n<=18;n++){
    const h=e.hole(n), garden=planting(e,h)
    assert.ok(new Set(garden.map(p=>p.id)).size>18)
    const favourites=new Set(priorities)
    assert.ok(garden.filter(p=>favourites.has(p.id)).length>garden.length*.75)
    for (const p of garden) {
      const g=e.land(n,p.x,p.z)
      assert.ok(p.id>=1 && p.id<=size && Number.isFinite(p.scale*p.x*p.y*p.z))
      all.add(p.id)
      assert.notEqual(g.lie,Lie.green)
      if(p.type==='grove' && p.z>0 && p.z<h.length)
        assert.ok(Math.abs(g.lateral)>e.width(n,p.z))
      if(p.type!=='shore'&&p.type!=='find')assert.notEqual(g.lie,Lie.water)
      assert.ok(Math.hypot(p.x,p.z)>2.7)
    }
  }
  assert.equal(all.size,size)
})

test('Position, size and species persist on return',()=>{
  const h=e.hole(3)
  assert.deepEqual(planting(e,h),planting(e,h))
})
test('Seven ancient trees frame the tees at the coordinates of the Blood obstacles',()=>{
  const models=new Set()
  for(let n=1;n<=18;n++){
    const h=e.hole(n),obstacles=e.objects(n)
    const tree=planting(e,h,obstacles).find(p=>p.type==='fixture'&&p.id>=181&&p.id<=187)
    assert.ok(tree)
    assert.ok(obstacles.some(o=>o.x===tree.x&&o.z===tree.z&&o.height===tree.scale))
    assert.ok(Math.abs(tree.x)>9 && tree.z>11 && tree.z<27)
    assert.ok(Math.hypot(tree.slope.x,tree.slope.z)<.371)
    models.add(tree.id)
  }
  assert.equal(models.size,7)
})
test('The twenty Greek ruins have upland sites and clear the whole fairway',()=>{
  const models=new Set()
  for(let n=1;n<=18;n++){
    const h=e.hole(n), garden=planting(e,h)
    const monuments=garden.filter(p=>p.type==='ruin')
    assert.ok(monuments.length>0)
    for(const p of monuments){
      const g=e.land(n,p.x,p.z)
      assert.ok(g.lie===Lie.rough||g.lie===Lie.lavender)
      assert.ok(g.inland>p.scale*.54+4)
      assert.ok(Math.abs(g.lateral)>e.width(n,p.z)+p.scale*.54+2)
      assert.ok(Math.hypot(p.x,p.z-h.length)>h.radius+p.scale*.54+7)
      assert.ok(p.id>=188&&p.id<=207)
      models.add(p.id)
    }
  }
  assert.equal(models.size,20)
})
test('Animal families stay by the verge, not in play, including the complete hopping cycle',async()=>{
  const {wander}=await import('../src/world/habitats.ts')
  const known=new Set()
  let onFairway=0
  for(let n=1;n<=18;n++){
    const h=e.hole(n)
    const sites=planting(e,h).filter(p=>p.type==='animal')
    assert.ok(sites.filter(p=>p.id!==225).length>=5)
    assert.ok(sites.some(a=>a.z<11&&a.id!==225))
    for(const a of sites){
      known.add(a.id)
      if(a.z>12&&e.land(n,a.x,a.z).lie===Lie.fairway)onFairway++
      for(let t=0;t<34;t+=.25){
        const {x,y,z,jump,yaw}=wander(a,t)
        assert.ok(Number.isFinite(x+y+z+jump+yaw))
        assert.ok(Math.hypot(x-a.x,z-a.z)<.55)
        assert.ok(Math.hypot(x,z-h.length)>h.radius+1.6)
        const g=e.land(n,x,z)
        assert.notEqual(g.lie,Lie.water)
        assert.notEqual(g.lie,Lie.green)
        if(z<12)assert.ok(Math.abs(x)>2.7)
      }
    }
  }
  assert.ok(onFairway<=3)
  assert.equal(known.size,27)
})
