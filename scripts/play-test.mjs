import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage({viewport:{width:720,height:405},offline:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.evaluate(()=>{
    location.hash='quick'
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
  })
  await page.setContent(readFileSync('index.html','utf8'))
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  const hit=async (power)=>{
    await page.evaluate(p=>{
      const use=()=>document.getElementById('swing').click()
      use()
      window.step(p*1000/1.19)
      use()
      window.step(390+320*p)
      use()
      window.step(201)
      window.step(3100)
      window.step(24000)
      window.step(2000)
    },power)
  }
  await hit(.90765625)
  const title=await page.locator('#panel h2').textContent()
  assert.equal(title,'Hole-in-one')
  const click=id=>page.locator(id).evaluate(el=>el.click())
  const step=dt=>page.evaluate(dt=>window.step(dt),dt)
  await click('#score-film')
  await step(1900)
  await page.mouse.move(350,140)
  await page.mouse.down()
  await page.mouse.move(233,214,{steps:5})
  await page.mouse.up()
  await page.mouse.wheel(0,-95)
  await step(800)
  await click('#film-play')
  const stamp=await page.locator('#seek').inputValue()
  await page.keyboard.press('2')
  await step(940)
  assert.equal(await page.locator('#lens').inputValue(),'1')
  assert.equal(await page.locator('#seek').inputValue(),stamp)
  await page.locator('#seek').evaluate(s=>{s.value=1.5;s.dispatchEvent(new Event('input'))})
  await step(60)
  await click('#film-play')
  await step(12000)
  assert.equal(await page.locator('#film-play').getAttribute('title'),'Noch einmal')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#panel h2').textContent(),title)
  await click('#next')
  assert.equal(await page.locator('#num').textContent(),'04')
  const score=await page.locator('#state').textContent()
  await click('#replay')
  await step(3000)
  assert.ok((await page.locator('.reel').textContent()).includes('Kleine Bucht'))
  await click('#film-exit')
  await step(100)
  assert.equal(await page.locator('#state').textContent(),score)
  assert.equal(await page.locator('#num').textContent(),'04')
  assert.deepEqual(errors,[])
  console.log('Offline swing • hit, hole in one, manual replay, score, previous hole replay verified')
}finally{await browser.close()}
