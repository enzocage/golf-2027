import { chromium } from 'playwright'
import { existsSync,readFileSync } from 'node:fs'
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
  const html=readFileSync('dist/online/index.html')
  await page.route('http://localhost/**',route=>{
    const url=new URL(route.request().url())
    const file=url.pathname.startsWith('/music/')?readFileSync('dist/online'+url.pathname):null
    return route.fulfill({body:file||html,contentType:file?'audio/mpeg':'text/html'})
  })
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
  assert.equal(await page.locator('[data-person]').count(),9)
  if(process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT})
  for(const [w,h] of [[320,568],[740,360],[395,847],[1280,720]]){
    await page.setViewportSize({width:w,height:h})
    const sizes=await page.locator('#dressing').evaluate(el=>[el.scrollHeight,el.scrollWidth])
    assert.ok(sizes[0]<=h+1&&sizes[1]<=w+1,w+' × '+h+' '+sizes)
    for(const sel of ['#practice','#pick-player','[data-person="8"]']){
      const box=await page.locator(sel).boundingBox()
      assert.ok(box&&box.y+box.height<=h+1&&box.x+box.width<=w+1)
    }
  }
  await press('[data-person="5"]')
  await press('#practice')
  await step(1020)
  assert.equal(await page.locator('#person').textContent(),'Tomeu')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.locator('#person').textContent(),'Elio')
  await page.keyboard.press('2')
  await press('#pick-player')
  const selected=()=>page.evaluate(()=>JSON.parse(localStorage['marea.player']))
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
  console.log('Selector • nine portraits, practice swing, touch sizes, save, reload, cancel verified')
}finally{await browser.close()}
