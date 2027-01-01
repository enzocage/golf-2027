import { chromium } from 'playwright'
import { hosted } from './hosted-fixture.mjs'
import { existsSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:1344,height:810}})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await hosted(page)
  await page.addInitScript(()=>{
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
  })
  const ready=()=>page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  const press=async sel=>{
    const r=await page.locator(sel).boundingBox()
    assert.ok(r,sel)
    await page.mouse.click(r.x+r.width*.5,r.y+r.height*.5)
  }
  const step=dt=>page.evaluate(dt=>window.step(dt),dt)
  await page.goto('http://localhost/?loch=3')
  await ready()
  await page.keyboard.press('g')
  await step(2950)
  assert.equal(await page.locator('[data-person]').count(),19)
  assert.equal(await page.locator('[data-person]:visible').count(),10)
  assert.equal(await page.locator('#person').textContent(),'Livia')
  if(process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT})
  for(const [w,h] of [[320,568],[740,360],[395,847],[1280,720]]){
    await page.setViewportSize({width:w,height:h})
    const sizes=await page.locator('#dressing').evaluate(el=>[el.scrollHeight,el.scrollWidth])
    assert.ok(sizes[0]<=h+1&&sizes[1]<=w+1,w+' × '+h+' '+sizes)
    for(const sel of ['#practice','#pick-player','[data-person="18"]']){
      const box=await page.locator(sel).boundingBox()
      assert.ok(box&&box.y+box.height<=h+1&&box.x+box.width<=w+1)
    }
    await press('#practice')
    await step(727)
    const picker=await page.locator('#demo-angle').boundingBox()
    assert.ok(picker&&picker.x>=0&&picker.x+picker.width<w&&picker.y>0)
    assert.equal(await page.locator('#demo-angle option:enabled').count(),7)
    await page.selectOption('#demo-angle','6')
    await step(47)
    assert.equal(await page.locator('#demo-phase').textContent(),'Treffmoment')
    assert.equal(await page.locator('#demo-play').getAttribute('aria-label'),'Abspielen')
    const bounds=await page.locator('#swing-inspector').boundingBox()
    assert.ok(bounds.x>=0&&bounds.x+bounds.width<=w&&bounds.y+bounds.height<=h,w+'x'+h+' inspector '+JSON.stringify(bounds))
    await press('#demo-exit')
  }
  await press('[data-person="13"]')
  await press('#ward-zoom')
  await step(1000)
  assert.equal(await page.locator('#ward-zoom').getAttribute('aria-pressed'),'true')
  await press('#practice')
  await press('#demo-slow')
  await step(1000)
  assert.equal(await page.locator('#demo-seek').inputValue(),'0.3')
  await press('#demo-hit')
  await step(222)
  assert.equal(await page.locator('#demo-phase').textContent(),'Treffmoment')
  for(const angle of [1,2,3,4,0,6,5]){
    await page.selectOption('#demo-angle',String(angle))
    await step(111)
    assert.equal(await page.locator('#demo-seek').inputValue(),'1.34')
  }
  await page.selectOption('#demo-club','10')
  await press('[data-person="14"]')
  await step(444)
  assert.equal(await page.locator('#demo-seek').inputValue(),'1.34')
  assert.equal(await page.locator('#person').textContent(),'Dario')
  assert.equal(await page.locator('#demo-angle').inputValue(),'5')
  await page.selectOption('#demo-angle','2')
  await page.mouse.move(308,259)
  await page.mouse.down()
  await page.mouse.move(389,257,{steps:2})
  await page.mouse.up()
  await step(40)
  assert.equal(await page.locator('#demo-angle').inputValue(),'-1')
  await press('#demo-play')
  await step(5500)
  assert.equal(await page.locator('#demo-phase').textContent(),'Finish')
  await press('#demo-exit')
  await press('#pick-player')
  const selected=()=>page.evaluate(()=>JSON.parse(localStorage['marea.player']))
  assert.equal(await selected(),14)
  await page.reload()
  await ready()
  await page.keyboard.press('g')
  await step(800)
  assert.equal(await page.locator('#person').textContent(),'Dario')
  await press('#ward-classic')
  await press('[data-person="5"]')
  await press('#practice')
  await step(1020)
  assert.equal(await page.locator('#person').textContent(),'Tomeu')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.locator('#person').textContent(),'Elio')
  await page.keyboard.press('2')
  await press('#pick-player')
  assert.equal(await selected(),1)
  await page.reload()
  await ready()
  await press('#menu')
  await press('#dress')
  assert.equal(await page.locator('#person').textContent(),'Nura')
  await press('[data-person="4"]')
  await press('#ward-back')
  assert.equal(await selected(),1)
  assert.equal(await page.locator('#dressing').count(),0)
  assert.deepEqual(errors,[])
  console.log('Selector • nineteen portraits, seven camera angles, rotation, seekable slow motion, zoom, clubs, touch sizes, save, reload, cancel verified')
}finally{await browser.close()}
