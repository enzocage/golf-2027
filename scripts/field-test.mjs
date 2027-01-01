import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { hosted } from './hosted-fixture.mjs'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  await hosted(page)
  await page.addInitScript(()=>{
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
    // Count GPU submissions so a working camera and a genuinely idle pause
    // are both observable without reaching into the game's private state.
    window.draws=0
    const proto=WebGL2RenderingContext.prototype
    const draw=proto.drawElements
    proto.drawElements=function(...args){
      window.draws++
      return draw.apply(this,args)
    }
  })
  const click=id=>page.locator(id).evaluate(el=>el.click())
  const wait=id=>page.waitForSelector(id,{state:'attached'})
  const tick=()=>page.evaluate(()=>{
    const before=window.draws
    window.step(110)
    return window.draws-before
  })
  const input=await page.context().newCDPSession(page)
  const touch=async (type,...points)=>input.send('Input.dispatchTouchEvent',{
    type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id:id+1,radiusX:2,radiusY:2,force:.5}))
  })
  const visit=async id=>{
    await page.waitForSelector('#field-loading',{state:'hidden'})
    assert.equal(await page.locator('#habitat').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('[data-read="'+id+'"][aria-pressed=true]').count(),1)
    assert.ok(await tick()>0)
  }
  await page.goto('http://localhost/?loch=3#natur-215-ort')
  await wait('body[data-ready]')
  await visit(215)
  assert.equal(await page.locator('[data-read]').count(),27)
  await click('#pause-field')
  assert.equal(await tick(),0)
  await touch('Start',[144,230],[228,230])
  await touch('Move',[112,230],[260,230])
  await touch('End')
  assert.ok(await tick()>0,'pinch should update the view')
  assert.equal(await tick(),0)
  await touch('Start',[134,219])
  await touch('Move',[205,230])
  await touch('End')
  assert.ok(await tick()>0,'one finger can orbit again after pinching')
  assert.equal(await tick(),0)
  await page.evaluate(()=>{
    window.resizeSeen=false
    window.addEventListener('resize',()=>{window.resizeSeen=true},{once:true})
  })
  await page.setViewportSize({width:568,height:320})
  await page.waitForFunction(()=>window.resizeSeen,null,{polling:100})
  assert.ok(await tick()>0,'resizing a paused view should paint it again')
  assert.equal(await tick(),0)
  await click('#pause-field')
  assert.ok(await tick()>0)
  await click('#leave')
  await wait('#menu')
  await tick()
  const snapshot=()=>page.evaluate(()=>localStorage['marea.solo'])
  assert.equal(await page.locator('#num').textContent(),'03')
  const before=await snapshot()
  await click('#menu')
  await click('#studio')
  await wait('#leave')
  await click('[data-read="219"]')
  await click('#habitat')
  await visit(219)
  await click('#leave')
  await wait('#menu')
  await tick()
  assert.equal(await page.locator('#num').textContent(),'03')
  assert.equal(await snapshot(),before)
  // A device can have a pre-existing, very different personal list.
  await page.evaluate(()=>{
    localStorage['marea.natur']='["003","105"]'
    location.hash='natur-standard'
  })
  await wait('#bookmarks')
  assert.equal(await page.locator('#bookmarks').textContent(),'2')
  assert.equal(await page.locator('[data-read]').count(),132)
  assert.equal(await page.locator('#group').inputValue(),'standard')
  await click('#selection')
  assert.match(await page.locator('#info h2').textContent(),/Spielauswahl/)
  await click('#next')
  assert.match(await page.locator('#info').textContent(),/Seite 2 von 4/)
  await click('#bookmarks')
  assert.deepEqual(await page.locator('[data-read]').evaluateAll(items=>items.map(b=>b.dataset.read)),['003','105'])
  assert.equal(await page.evaluate(()=>localStorage['marea.natur']),'["003","105"]')
  await click('#leave')
  await wait('#menu')
  assert.equal(await snapshot(),before)
  assert.deepEqual(errors,[])
  console.log('Field • direct link, resting GPU, pinch, orbit, rotation, resume and return to the same round and private bookmarks verified')
}finally{await browser.close()}
