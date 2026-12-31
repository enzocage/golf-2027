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
  await page.locator('#next').evaluate(el=>el.click())
  assert.equal(await page.locator('#num').textContent(),'04')
  assert.deepEqual(errors,[])
  console.log('Offline swing • hit, hole in one, score, next tee verified')
}finally{await browser.close()}
