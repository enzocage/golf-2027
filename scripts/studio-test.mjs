import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage({viewport:{width:1270,height:785},offline:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.evaluate(()=>{
    let tick
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=()=>tick(performance.now())
    location.hash='natur-001'
  })
  await page.setContent(readFileSync('index.html','utf8'))
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  const click=(sel)=>page.locator(sel).evaluate(el=>el.click())
  const visible=(sel)=>page.waitForSelector(sel,{state:'attached',timeout:6000})
  const catalog=JSON.parse(readFileSync('public/nature/catalog.json','utf8'))
  assert.equal(await page.locator('[data-read]').count(),catalog.length)
  const ids=readFileSync('docs/naturauswahl.txt','utf8').trim().split(/\r?\n/).slice(2).map(s=>s.slice(0,3))
  assert.equal(ids.length,132)
  assert.equal(await page.locator('#bookmarks').textContent(),String(ids.length))
  assert.deepEqual(await page.locator('#items [data-star][aria-pressed=true]').evaluateAll(stars=>stars.map(b=>b.dataset.star)),ids)
  await click('#like')
  await click('#compare')
  await click('[data-read="003"]')
  await click('#like')
  await click('[data-light="0"]')
  await page.evaluate(()=>window.step())
  assert.equal(await page.locator('#captions [data-star]').count(),2)
  if(process.env.SCREENSHOT){
    await page.locator('#toast').waitFor({state:'hidden',timeout:6500})
    await page.screenshot({path:process.env.SCREENSHOT})
  }
  for(const id of ['003','005','212']) {
    await click('[data-read="'+id+'"]')
    await page.evaluate(()=>window.step())
    const [download]=await Promise.all([page.waitForEvent('download',{timeout:12000}),click('#model-download')])
    const raw=readFileSync(await download.path())
    const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(raw).buffer,'')
    assert.ok(scene.children[0].isMesh)
    assert.equal(scene.children[0].userData.id,id)
    console.log('Reopened',download.suggestedFilename(),scene.children[0].geometry.getAttribute('position').count,'vertices')
  }
  await click('#compare')
  await click('#bookmarks')
  assert.equal(await page.locator('[data-read]').count(),ids.length+2)
  await click('#selection')
  await page.evaluate(()=>window.step())
  for(const [id,pageNo] of [['prev',4],['next',1],['next',2],['next',3]]){
    await click('#'+id)
    assert.ok((await page.locator('#info').textContent()).includes('Seite '+pageNo+' von 4'))
  }
  await click('#compare')
  await click('#bookmarks')
  // Device bookmarks and the exact list used by all 18 holes can be inspected
  // independently. Clicking a heart must never change the exported course list.
  const category=value=>page.locator('#group').evaluate((el,val)=>{el.value=val;el.dispatchEvent(new Event('change'))},value)
  await category('standard')
  assert.deepEqual(await page.locator('[data-read]').evaluateAll(items=>items.map(b=>b.dataset.read)),ids)
  assert.equal(await page.locator('#selection').textContent(),'Spielauswahl')
  await click('[data-star="011"]')
  const [exported]=await Promise.all([page.waitForEvent('download'),click('#download')])
  assert.equal(exported.suggestedFilename(),'marea-spielauswahl.txt')
  assert.deepEqual(readFileSync(await exported.path()),readFileSync('docs/naturauswahl.txt'))
  await click('#selection')
  await click('#prev')
  assert.match(await page.locator('#info').textContent(),/SpielauswahlSeite 4 von 4/)
  await click('#compare')
  await click('#bookmarks')
  assert.equal(await page.locator('[data-read]').count(),ids.length+1)
  assert.equal(await page.locator('[data-read="011"]').count(),0)
  assert.equal(await page.locator('[data-read="003"]').count(),1)
  await click('#bookmarks')
  await page.locator('#search').evaluate(el=>{el.value='kaktus';el.dispatchEvent(new Event('input'))})
  assert.ok(await page.locator('[data-read]').count()>=5)
  await page.locator('#search').evaluate(el=>{el.value='';el.dispatchEvent(new Event('input'))})
  await click('[data-read="215"]')
  const visit=async (id,location)=>{
    await page.waitForSelector('#field-loading',{state:'hidden',timeout:30000})
    assert.equal(await page.locator('#habitat').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('#spot-name').textContent(),location)
    assert.equal(await page.locator('#info h2').textContent(),catalog[id-1].title)
    await page.evaluate(()=>window.step())
  }
  await click('#habitat')
  await visit(215,'Bahn 16 · Leuchtturm')
  await click('#pause-field')
  assert.equal(await page.locator('#pause-field').getAttribute('aria-pressed'),'true')
  await click('#larger')
  await click('#turn')
  await page.evaluate(()=>window.step())
  await click('#reset-view')
  assert.equal(await page.locator('#turn').getAttribute('aria-pressed'),'false')
  await click('#next')
  await visit(216,'Bahn 1 · Hafen')
  assert.equal(await page.locator('#pause-field').getAttribute('aria-pressed'),'false')
  await page.setViewportSize({width:390,height:844})
  await click('[data-read="234"]')
  await visit(234,'Bahn 10 · Amphitheater')
  await click('#next')
  await visit(208,'Bahn 9 · Aquädukt')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#habitat').getAttribute('aria-pressed'),'false')
  await page.evaluate(()=>{
    document.getElementById('habitat').click()
    document.querySelector('[data-read="001"]').click()
  })
  assert.ok(await page.locator('#habitat').isHidden())
  assert.ok(await page.locator('#field-loading').isHidden())
  await click('#leave')
  await visible('#play')
  await page.evaluate(()=>window.step())
  assert.deepEqual(errors,[])
  console.log('Offline collection, comparison, filters, GLB, field visits and golf verified')
}finally{await browser.close()}
