import { chromium } from 'playwright'
import { existsSync,readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:1344,height:756}})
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
  const click=sel=>page.locator(sel).evaluate(el=>el.click())
  const step=dt=>page.evaluate(dt=>window.step(dt),dt)
  const hit=power=>page.evaluate(p=>{
    const use=()=>document.getElementById('swing').click()
    use()
    window.step(p*1000/1.19)
    use()
    window.step(390+320*p)
    use()
  },power)
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['marea.solo']))
  const shot=async label=>{if(process.env.MENU_DIR)await page.screenshot({path:process.env.MENU_DIR+'/'+label+'.png'})}
  await page.goto('http://localhost/')
  await ready()
  await page.evaluate(()=>document.fonts.ready)
  await shot('marea')
  for(const [width,height] of [[320,568],[740,360],[395,847],[1024,768],[855,908],[1100,620]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(([w,h])=>window.innerWidth===w&&window.innerHeight===h,[width,height],{polling:50})
    await page.waitForTimeout(100)
    await step(30)
    for(const id of ['#play','#choose','#dress','#studio','#fullscreen','#audio','#options']){
      const box=await page.locator(id).boundingBox()
      assert.ok(box&&box.x>=0&&box.y>=0&&box.y+box.height<=height+1&&box.x+box.width<=width+1,id+' '+width+'×'+height)
      assert.ok(await page.locator(id).evaluate(el=>{
        const {x,y,width,height}=el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(x+width/2,y+height/2))
      }))
    }
    await shot('menu'+width)
  }
  await click('#choose')
  for(const [id,title] of [['short','Kleine Bucht'],['out','Hafen'],['back','Amphitheater'],['full','Heimkehr'],['practice','Üben']]){
    await click('[data-route="'+id+'"]')
    assert.ok((await page.locator('#route-description').textContent()).includes(title))
  }
  assert.equal(await page.locator('[data-hole]').count(),18)
  await click('[data-route="short"]')
  await click('#begin')
  await step(100)
  assert.equal(await page.locator('#num').textContent(),'03')
  await hit(.879)
  const tee=await saved()
  assert.equal(tee.hits,1)
  assert.equal(tee.done,false)
  await page.reload()
  await ready()
  assert.ok(await page.locator('#continue').isVisible())
  await click('#continue')
  await step(100)
  assert.match(await page.locator('#state').textContent(),/2. Schlag/)
  assert.match(await page.locator('#club').textContent(),/Putter/)
  assert.deepEqual(await saved(),tee)
  await click('#replay')
  await step(1600)
  assert.ok(await page.locator('#lens').isVisible())
  await click('#film-exit')
  await hit(.599)
  assert.equal((await saved()).done,true)
  await page.reload()
  await ready()
  await click('#continue')
  await step(100)
  assert.equal(await page.locator('#panel h2').textContent(),'Birdie')
  await click('#scores')
  assert.equal(await page.locator('.score-rows tbody tr').count(),3)
  await shot('score')
  await click('#return')
  await click('#next')
  await step(100)
  assert.equal(await page.locator('#num').textContent(),'08')
  assert.deepEqual((await saved()).scores,[-1])
  await click('#menu')
  await click('#studio')
  await page.waitForSelector('#leave',{state:'attached'})
  await click('#leave')
  await page.waitForSelector('#menu',{state:'attached'})
  assert.equal(await page.locator('#num').textContent(),'08')
  await click('#menu')
  await click('#leave-round')
  await step(100)
  assert.match(await page.locator('#continue').textContent(),/Treppen/)
  await click('#choose')
  await click('[data-route="practice"]')
  await click('[data-hole="3"]')
  await click('#begin')
  await step(100)
  await hit(.90765625)
  await step(24000)
  await step(2000)
  await click('#next')
  assert.equal(await page.locator('#panel h2').textContent(),'Training beendet')
  await click('#home')
  await step(10)
  await click('#last')
  assert.match(await page.locator('#panel').textContent(),/Kleine Bucht/)
  assert.deepEqual(errors,[])
  console.log('Home • 6 sizes, routes, in-flight reload, replay, birdie, scorecard, studio, practice and history verified')
}finally{await browser.close()}
