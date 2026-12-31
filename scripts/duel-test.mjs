import { chromium } from 'playwright'
import { existsSync,readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { Engine } from '../src/engine.ts'

const raw=readFileSync('public/marea.wasm')
const e=new Engine((await WebAssembly.instantiate(raw)).instance)
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:1184,height:787}})
  const errors=[]
  let workers=0
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('worker',()=>workers++)
  const html=readFileSync('dist/online/index.html')
  await page.route('http://localhost/**',route=>{
    const url=new URL(route.request().url())
    const file=url.pathname.startsWith('/music/')?readFileSync('dist/online'+url.pathname):null
    return route.fulfill({body:file||html,contentType:file?'audio/mpeg':'text/html'})
  })
  const setup=()=>{
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
  }
  await page.addInitScript(setup)
  const wait=sel=>page.waitForSelector(sel,{state:'attached',timeout:30000})
  const ready=()=>wait('body[data-ready]')
  const click=sel=>page.locator(sel).evaluate(el=>el.click())
  const step=dt=>page.evaluate(dt=>window.step(dt),dt)
  const hit=power=>page.evaluate(p=>{
    const use=()=>document.getElementById('swing').click()
    use()
    window.step(p*1000/1.19)
    use()
    window.step(390+320*p)
    use()
    window.step(26100)
    window.step(1600)
  },power)
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['marea.solo']))
  const shot=async label=>{if(process.env.DUEL_DIR)await page.screenshot({path:process.env.DUEL_DIR+'/'+label+'.png'})}
  await page.goto('http://localhost/')
  await ready()
  await click('#choose')
  await click('[data-level="3"]')
  await click('[data-format="match"]')
  await page.locator('#allowance').evaluate(input=>{input.value=1;input.dispatchEvent(new Event('input'))})
  await page.waitForTimeout(300)
  await shot('duell')
  assert.match(await page.locator('#duel-note').textContent(),/Bahn 16/)
  await click('#begin')
  await step(100)
  assert.match(await page.locator('#rival').textContent(),/Alma/)
  await click('#wind')
  await click('[data-weather="4"]')
  await click('#native')
  await click('#weather-ok')
  await click('#rival')
  await wait('[data-rival-film="0"]')
  assert.ok(workers>0)
  await click('[data-rival-film="0"]')
  await step(145)
  assert.match(await page.locator('.reel').textContent(),/Alma/)
  await shot('alma')
  await click('#film-exit')
  await click('#back-to-round')
  const theirs=[]
  for(const n of [3,8,16]){
    assert.equal(Number(await page.locator('#num').textContent()),n)
    let strokes=0,point={x:0,z:0}
    while(strokes<e.original(n).par+6){
      const swing=e.suggest(n,point)
      const r=e.shoot(n,point,swing,false)
      await hit(swing.power)
      const state=await saved()
      strokes=e.strokes(n,strokes,r.water)
      assert.equal(state.hits,strokes)
      assert.equal(state.n,n)
      point=r.relief?r.drop:r.end
      assert.ok(Math.hypot(point.x-state.point.x,point.z-state.point.z)<.00001)
      if(r.holed)break
      if(n===8&&strokes===1){
        await click('#wind')
        assert.match(await page.locator('#panel h2').textContent(),/Gemeinsamer Wind/)
        await click('#weather-ok')
        await page.reload()
        await ready()
        await click('#continue')
        await step(240)
        assert.deepEqual((await saved()).duel.scores,theirs)
        assert.match(await page.locator('#rival').textContent(),/Alma/)
      }
    }
    await wait('#opponent-shot')
    assert.equal((await saved()).duel.allowance,1)
    theirs.push((await saved()).duel.live.hits-e.original(n).par)
    await click('#opponent-shot')
    await wait('[data-rival-film="0"]')
    await click('[data-rival-film="0"]')
    await step(830)
    await click('#film-exit')
    await click('#back-to-round')
    await click('#next')
    await step(80)
  }
  await shot('ergebnis')
  assert.equal(await page.locator('.score-rows tbody tr').count(),3)
  assert.match(await page.locator('.scores').textContent(),/Lochspiel/)
  assert.match(await page.locator('.scores').textContent(),/Alma/)
  const outcomes=theirs.map((x,i)=>Math.sign(x-[-2,-1,-1][i]))
  const won=outcomes.filter(x=>x>0).length,lost=outcomes.filter(x=>x<0).length
  assert.match(await page.locator('.comparison').textContent(),new RegExp(won+' zu '+lost))
  await click('#home')
  await step(50)
  await click('#last')
  assert.match(await page.locator('.comparison').textContent(),new RegExp(won+' zu '+lost))
  assert.equal(await page.locator('#continue').count(),0)
  await page.close()
  // An opaque document may have neither storage nor access to script URLs.
  const offline=await browser.newPage({viewport:{width:390,height:797},offline:true})
  offline.on('pageerror',err=>errors.push(String(err)))
  offline.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
  let inline=false
  offline.on('worker',()=>{inline=true})
  await offline.evaluate(setup)
  await offline.setContent(readFileSync('index.html','utf8'))
  await offline.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  const pick=sel=>offline.locator(sel).evaluate(el=>el.click())
  await pick('#choose')
  await pick('[data-level="1"]')
  await pick('#begin')
  await pick('#rival')
  await offline.waitForSelector('[data-rival-film="0"]',{state:'attached',timeout:30000})
  assert.equal(inline,true)
  assert.match(await offline.locator('#panel h2').textContent(),/Tomeu/)
  assert.deepEqual(errors,[])
  console.log('Duels • full three-hole match, reload, allowance, identical weather, rival film, final card, offline worker',workers,'workers')
}finally{await browser.close()}
