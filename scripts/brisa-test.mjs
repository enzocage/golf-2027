import { chromium } from 'playwright'
import { hosted } from './hosted-fixture.mjs'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:1360,height:852},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await hosted(page)
  await page.addInitScript(()=>{
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
  })
  const advance=dt=>page.evaluate(dt=>window.step(dt),dt)
  const center=sel=>page.locator(sel).evaluate(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    return {x:x+width/2,y:y+height/2,visible:x>=-1&&y>=-1&&x+width<=innerWidth+1&&y+height<=innerHeight+1&&el.contains(document.elementFromPoint(x+width/2,y+height/2))}
  })
  const tap=async sel=>{
    const {x,y,visible}=await center(sel)
    assert.ok(visible,sel+' at '+JSON.stringify(page.viewportSize()))
    await page.touchscreen.tap(x,y)
  }
  await page.goto('http://localhost/')
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  await advance(2810)
  await tap('#brisa')
  await advance(1510)
  await page.keyboard.press('z')
  await page.keyboard.press('4')
  await advance(4100)
  assert.equal(await page.locator('#brisa-zoom').getAttribute('aria-pressed'),'true')
  assert.equal(await page.locator('[aria-pressed=true][data-visit]').getAttribute('data-visit'),'butterfly')
  if(process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT})
  for(const [width,height] of [[320,568],[740,360],[395,847],[1280,720]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(100)
    await advance(120)
    for(const id of ['#brisa-back','#brisa-left','#brisa-right','#brisa-zoom','#brisa-full']){
      assert.ok((await center(id)).visible,id+' at '+width+'x'+height)
    }
    for(const k of ['rub','browse','call','rest','butterfly']){
      const sel='[data-visit="'+k+'"]'
      await tap(sel)
      assert.equal(await page.locator(sel).getAttribute('aria-pressed'),'true')
      await advance(410)
    }
  }
  await page.mouse.move(640,357)
  await page.mouse.down()
  await page.mouse.move(819,452)
  await page.mouse.up()
  await advance(100)
  await tap('#brisa-left')
  await tap('#brisa-right')
  await advance(650)
  await page.touchscreen.tap(640,350)
  assert.equal(await page.locator('[data-visit="rub"]').getAttribute('aria-pressed'),'true')
  await page.keyboard.press('Escape')
  await advance(240)
  assert.equal(await page.locator('#brisa-visit').count(),0)
  await page.keyboard.press('b')
  await advance(80)
  await tap('#brisa-back')
  await advance(240)
  await tap('#play')
  await advance(50)
  assert.equal(await page.locator('#swing').count(),1)
  assert.deepEqual(errors,[])
  console.log('Brisa • five encounters, head tap, orbit, close-up, touch and keyboard at four sizes, return to tee')
}finally{
  await browser.close()
}
