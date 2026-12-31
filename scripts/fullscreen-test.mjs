import { chromium } from 'playwright'
import { existsSync,readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:968,height:545}})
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
  const screen=async on=>{
    await page.waitForFunction(on=>Boolean(document.fullscreenElement)===on&&
      document.querySelector('#fullscreen')?.getAttribute('aria-pressed')===String(on),on,{polling:67,timeout:6000})
    assert.equal(await page.locator('#fullscreen').getAttribute('aria-pressed'),String(on))
  }
  await page.goto('http://localhost/?loch=3')
  await ready()
  await screen(false)
  await page.mouse.click(353,271)
  await screen(true)
  assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true)
  await press('#fullscreen')
  await screen(false)
  await page.keyboard.press('r')
  await page.mouse.click(360,285)
  await screen(false)
  await page.keyboard.press('f')
  await screen(true)
  await page.evaluate(()=>document.exitFullscreen())
  await page.waitForFunction(()=>document.querySelector('#fullscreen')?.getAttribute('aria-pressed')==='false',null,{polling:50})
  await screen(false)
  await press('#menu')
  await press('#menu-screen')
  await screen(true)
  await press('#menu-screen')
  await screen(false)
  await press('#options')
  await press('[data-set="fullscreen"]')
  await page.reload()
  await ready()
  await page.keyboard.press('r')
  await screen(false)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['marea.options']).fullscreen),false)
  await press('#fullscreen')
  await screen(true)
  await press('#fullscreen')
  await screen(false)
  await page.evaluate(()=>{Object.defineProperty(document,'fullscreenEnabled',{value:false})})
  await press('#fullscreen')
  await screen(false)
  assert.match(await page.locator('#screen-info').textContent(),/Fensteransicht/)
  await page.evaluate(()=>localStorage.removeItem('marea.options'))
  await page.goto('http://localhost/')
  await ready()
  await screen(false)
  await press('#play')
  await screen(true)
  await page.waitForSelector('#swing',{state:'attached'})
  await press('#fullscreen')
  await screen(false)
  await page.keyboard.press('r')
  await screen(false)
  assert.deepEqual(errors,[])
  console.log('Fullscreen • real browser entry, button, F, title screen, native exit, menu, opt-out and refusal verified')
}finally{await browser.close()}
