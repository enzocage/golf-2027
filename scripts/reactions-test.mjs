import { chromium } from 'playwright'
import { existsSync,readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:720,height:405}})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const html=readFileSync('index.html')
  await page.route('http://localhost/**',route=>route.fulfill({body:html,contentType:'text/html'}))
  await page.addInitScript(()=>{
    localStorage['marea.options']=JSON.stringify({fullscreen:false})
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
  })
  const ready=()=>page.waitForSelector('body[data-ready]',{state:'attached',timeout:45000})
  const click=sel=>page.locator(sel).evaluate(el=>el.click())
  const step=ms=>page.evaluate(ms=>window.step(ms),ms)
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['marea.solo']))
  const state=()=>page.locator('#state').textContent()
  const shoot=async (power,mood)=>{
    await page.evaluate(p=>{
      const press=()=>document.getElementById('swing').click()
      press();step(1000*p/1.19);press();step(390+320*p);press();step(12000);step(260)
    },power)
    assert.equal(await page.locator('#ui').getAttribute('data-result'),mood)
  }
  await page.goto('http://localhost/?loch=3')
  await ready()
  await shoot(.58,'water')
  assert.match(await page.locator('#notice').textContent(),/33 m vor dem Loch/)
  await step(488)
  const before=await saved()
  assert.equal(before.hits,2)
  await click('#replay')
  await step(3210)
  await page.mouse.click(408,173)
  assert.ok(await page.locator('#film').isVisible())
  await click('#film-exit')
  await step(270)
  assert.deepEqual(await saved(),before)
  await page.keyboard.press('Space')
  await step(40)
  assert.match(await state(),/^3. Schlag/)
  assert.ok(await page.locator('#meter').isHidden())
  await shoot(.35,'water')
  assert.equal((await saved()).roughRun,2)
  await page.goto('http://localhost/')
  await ready()
  await click('#continue')
  await step(80)
  await shoot(.35,'nudge')
  assert.equal((await saved()).roughRun,0)
  await step(661)
  await page.mouse.click(360,226)
  await step(72)
  assert.match(await state(),/^7. Schlag/)
  await click('#menu')
  await click('#retry')
  await step(85)
  await shoot(.887,'close')
  await click('#notice')
  await step(50)
  assert.match(await state(),/^2. Schlag/)
  await click('#menu')
  await click('#retry')
  await step(60)
  await shoot(.879,'walk')
  await step(1350)
  await step(80)
  await shoot(.599,'birdie')
  await step(625)
  await page.keyboard.press('Space')
  assert.equal(await page.locator('#panel h2').textContent(),'Birdie')
  assert.equal((await saved()).hits,2)
  await click('#again')
  await step(80)
  await shoot(.90765625,'ace')
  await step(1040)
  await click('#notice')
  assert.equal(await page.locator('#panel h2').textContent(),'Hole-in-one')
  assert.deepEqual(errors,[])
  console.log('Reactions • penalties, persistence, replay, nudge, skipping, walk, near miss, birdie and ace verified')
}finally{await browser.close()}
