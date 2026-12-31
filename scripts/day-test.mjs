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
  const quick=process.argv.includes('--quay')
  const page=await browser.newPage({viewport:{width:832,height:468}})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const html=readFileSync('dist/online/index.html')
  await page.route('http://localhost/**',route=>{
    const url=new URL(route.request().url())
    const file=url.pathname.startsWith('/music/')?readFileSync('dist/online'+url.pathname):null
    return route.fulfill({body:file||html,contentType:file?'audio/mpeg':'text/html'})
  })
  await page.addInitScript(quick=>{
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
    if(quick)localStorage.setItem('marea.solo',JSON.stringify({n:18,point:{x:0,z:509.3},hits:3,scores:Array(17).fill(0)}))
  },quick)
  const click=sel=>page.locator(sel).evaluate(el=>el.click())
  const step=dt=>page.evaluate(dt=>window.step(dt),dt)
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['marea.solo']))
  const shot=async label=>{if(process.env.DAY_DIR)await page.screenshot({path:process.env.DAY_DIR+'/'+label+'.png'})}
  await page.goto('http://localhost/')
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  if(quick)await click('#continue')
  else {
    await click('#choose')
    await click('[data-route="full"]')
    await click('#begin')
  }
  const scores=quick?Array(17).fill(0):[]
  for(let n=quick?18:1;n<=18;n++){
    let point=quick?{x:0,z:509.3}:{x:0,z:0},hits=quick?3:0
    const h=e.original(n)
    assert.equal(Number(await page.locator('#num').textContent()),n)
    for(let i=0;i<h.par+6;i++){
      const s=e.suggest(n,point),r=e.shoot(n,point,s,false)
      await page.evaluate(power=>{
        const press=()=>document.getElementById('swing').click()
        press()
        window.step(1000*power/1.19)
        press()
        window.step(390+320*power)
        press()
        window.step(26000)
        window.step(1650)
      },s.power)
      const state=await saved()
      point=r.relief?r.drop:r.end
      hits=e.strokes(n,hits,r.water)
      assert.equal(state.hits,hits)
      assert.equal(state.done,r.holed)
      assert.equal(state.n,n)
      assert.deepEqual(state.scores,scores)
      assert.ok(Math.hypot(point.x-state.point.x,point.z-state.point.z)<.00001)
      if(r.holed)break
    }
    assert.ok((await saved()).done)
    scores.push(hits-h.par)
    console.log('Hole',n,'in',hits,'shots')
    if(n===18)assert.match(await page.locator('#next').textContent(),/Hafen/)
    await click('#next')
    assert.deepEqual(errors,[])
  }
  assert.ok(await page.locator('#keepsake').isVisible())
  for(const [w,h,dt,label] of [[1376,774,10,'hafen'],[1376,774,2100,'ankunft'],[1376,774,4200,'heimkehr'],[390,844,780,'herz'],[320,812,779,'hafen-klein'],[740,350,410,'kai']]){
    await page.setViewportSize({width:w,height:h})
    await page.waitForTimeout(80)
    await step(dt)
    await shot(label)
    const b=await page.locator('#quay-next').boundingBox()
    assert.ok(b&&b.x>0&&b.x+b.width<=w&&b.y>0&&b.y+b.height<=h)
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.score-rows tbody tr').count(),18)
  assert.equal(await page.locator('.scores .tally strong').nth(1).textContent(),String(72+scores.reduce((a,b)=>a+b)))
  assert.deepEqual(await saved(),await page.evaluate(()=>JSON.parse(localStorage['marea.recent'])))
  await click('#home')
  await step(20)
  await click('#last')
  assert.equal(await page.locator('.score-rows tbody tr').count(),18)
  assert.deepEqual(errors,[])
  console.log(quick?'Quay test • migrated save and final putt':'18 holes • full island day',scores,'final score, album and responsive camera verified')
}finally{await browser.close()}
