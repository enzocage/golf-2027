import { chromium } from 'playwright'
import { hosted } from './hosted-fixture.mjs'
import { existsSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const errors=[]
  const startPage=async storageState=>{
    const tab=await browser.newPage({viewport:{width:968,height:545},storageState})
    tab.on('pageerror',err=>errors.push(String(err)))
    tab.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await hosted(tab)
    await tab.addInitScript(()=>{
      let tick, time=1000
      performance.now=()=>time
      window.requestAnimationFrame=fn=>{tick=fn;return 0}
      window.step=dt=>{time+=dt;tick(time)}
    })
    return tab
  }
  let page=await startPage()
  const ready=()=>page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  const press=async sel=>{
    await page.locator(sel).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    const r=await page.locator(sel).boundingBox()
    assert.ok(r,sel)
    await page.mouse.click(r.x+r.width*.5,r.y+r.height*.5)
  }
  const screen=async (on,selector='#fullscreen')=>{
    await page.waitForFunction(({on,selector})=>Boolean(document.fullscreenElement)===on&&
      document.querySelector(selector)?.getAttribute('aria-pressed')===String(on),{on,selector},{polling:67,timeout:6000})
    assert.equal(await page.locator(selector).getAttribute('aria-pressed'),String(on))
  }
  await page.goto('http://localhost/?loch=3')
  await ready()
  await screen(false)
  const manifest=await page.evaluate(async()=>{
    const apple=document.querySelector('link[rel=apple-touch-icon]')
    const meta=document.querySelector('link[rel=manifest]')
    const data=await fetch(meta.href).then(response=>response.json())
    const icons=[...data.icons.map(icon=>new URL(icon.src,meta.href).href),apple.href]
    const dimensions=await Promise.all(icons.map(async url=>{
      const img=new Image()
      img.src=url
      await img.decode()
      return [img.width,img.height]
    }))
    return {start:new URL(data.start_url,meta.href).href,display:data.display,dimensions,
      studio:new URL(data.shortcuts[0].url,meta.href).href}
  })
  assert.deepEqual(manifest,{start:'http://localhost/',display:'standalone',
    dimensions:[[192,192],[512,512],[512,512],[180,180]],studio:'http://localhost/#natur'})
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
  // A focused fullscreen button owns Space. It must not also start a shot.
  await page.locator('#fullscreen').focus()
  await page.keyboard.press('Space')
  assert.equal(await page.locator('#meter').isVisible(),false)
  await screen(true)
  await page.keyboard.press('Enter')
  await screen(false)
  // Three-click timing stays coherent when toggling in the power stage.
  await press('#swing')
  await screen(false)
  assert.ok(await page.locator('#meter').isVisible())
  await page.keyboard.press('f')
  await screen(true)
  await page.keyboard.press('f')
  await screen(false)
  assert.equal(await page.locator('#mark').evaluate(mark=>mark.getAnimations().length),1)
  await page.keyboard.press('Escape')
  assert.ok(!await page.locator('#meter').isVisible())
  assert.equal(await page.locator('#ui[data-shot]').count(),0)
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
  // Starting from the route dialog, resuming after a reload and using the
  // replay's own control all keep the same document root fullscreen.
  await page.goto('http://localhost/')
  await ready()
  await press('#choose')
  await screen(false)
  await press('#begin')
  await screen(true)
  await page.waitForSelector('#swing',{state:'attached'})
  await page.evaluate(()=>{
    const hit=()=>document.querySelector('#swing').click()
    hit();step(879/1.19);hit();step(390+320*.879);hit();step(12500);step(2000);step(88)
  })
  await press('#replay')
  const pausedBefore=await page.locator('#film-play').getAttribute('aria-label')
  await page.locator('#film-screen').focus()
  await page.keyboard.press('Space')
  await screen(false,'#film-screen')
  assert.equal(await page.locator('#film-play').getAttribute('aria-label'),pausedBefore)
  await press('#film-screen')
  await screen(true)
  await page.keyboard.press('f')
  await screen(false)
  await press('#film-exit')
  await page.reload()
  await ready()
  await screen(false)
  await press('#continue')
  await screen(true)
  assert.match(await page.locator('#state').textContent(),/^2. Schlag/)
  await press('#fullscreen')
  await screen(false)
  // A fresh studio entry returns to the home screen when leaving the catalog.
  await page.goto('http://localhost/index.html#natur-001')
  await ready()
  await page.waitForSelector('#studio-screen',{state:'attached'})
  await screen(false,'#studio-screen')
  const bookmarks=()=>page.locator('#bookmarks').textContent()
  const count=await bookmarks()
  await page.keyboard.down('Shift')
  await page.keyboard.down('f')
  await page.keyboard.down('f')
  await page.keyboard.up('f')
  await page.keyboard.up('Shift')
  await screen(true,'#studio-screen')
  assert.equal(await bookmarks(),count)
  await page.keyboard.press('f')
  assert.notEqual(await bookmarks(),count)
  await page.keyboard.press('f')
  assert.equal(await bookmarks(),count)
  await page.locator('#search').focus()
  await page.keyboard.press('Shift+f')
  await screen(true,'#studio-screen')
  assert.equal(await bookmarks(),count)
  await press('#studio-screen')
  await screen(false,'#studio-screen')
  await press('#leave')
  await page.waitForSelector('#dress',{state:'attached'})
  await press('#dress')
  await press('#ward-screen')
  await screen(true,'#ward-screen')
  await press('#ward-back')
  await screen(true)
  await press('#fullscreen')
  await screen(false)
  // A permitted API may still reject a request at runtime. One failed
  // automatic entry must not make every interaction ask the browser again.
  await page.goto('http://localhost/')
  await ready()
  await page.evaluate(()=>{
    window.attempts=0
    document.documentElement.requestFullscreen=()=>{
      window.attempts++
      return Promise.reject(new DOMException('Restricted by browser','NotAllowedError'))
    }
  })
  await page.keyboard.press('Enter')
  await page.waitForSelector('#swing',{state:'attached'})
  await page.keyboard.press('a')
  await screen(false)
  assert.equal(await page.evaluate(()=>window.attempts),1)
  await press('#fullscreen')
  await screen(false)
  assert.equal(await page.evaluate(()=>window.attempts),2)
  assert.match(await page.locator('#screen-info').textContent(),/blockiert/)
  // Simulate a fresh pre-authorized visit with the existing save. Chromium
  // temporarily suppresses automatic re-entry after a manual exit in a tab.
  const saved=await page.context().storageState()
  await page.close()
  page=await startPage(saved)
  const input=await page.context().newCDPSession(page)
  const {targetInfo}=await input.send('Target.getTargetInfo')
  const browserContextId=targetInfo.browserContextId
  assert.ok(browserContextId)
  await input.send('Browser.setPermission',{
    permission:{name:'fullscreen',allowWithoutGesture:true},
    setting:'granted',origin:'http://localhost',browserContextId
  })
  await page.goto('http://localhost/')
  await ready()
  await screen(true)
  await press('#fullscreen')
  await screen(false)
  await press('#continue')
  await screen(false)
  await page.evaluate(()=>localStorage['marea.options']=JSON.stringify({fullscreen:false}))
  await page.reload()
  await ready()
  await screen(false)
  await input.send('Browser.resetPermissions',{browserContextId})
  // If the host's permissions policy denies gamepads or fullscreen, the
  // same build continues running and gives guidance on request.
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'getGamepads',{value:()=>{throw new DOMException('Denied','SecurityError')}})
    Object.defineProperty(navigator,'standalone',{value:true})
    Object.defineProperty(document,'fullscreenEnabled',{value:false})
  })
  await page.reload()
  await ready()
  await press('#fullscreen')
  await screen(false)
  assert.match(await page.locator('#screen-info').textContent(),/als App/)
  await press('#continue')
  await page.waitForSelector('#swing',{state:'attached'})
  assert.deepEqual(errors,[])
  console.log('Fullscreen • app metadata and icons, automatic start when pre-authorized, real browser entry, button, keyboard focus, F and Shift+F, nature favorites, player picker, route dialog, resume, replay, title screen, native exit, menu, opt-out and refusal verified')
}finally{await browser.close()}
