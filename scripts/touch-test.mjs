import { chromium } from 'playwright'
import { existsSync,readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:390,height:796},offline:true,hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  await page.evaluate(()=>{
    location.hash='quick'
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
  })
  await page.setContent(readFileSync('index.html','utf8'))
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  const click=id=>page.locator(id).evaluate(el=>el.click())
  const step=dt=>page.evaluate(dt=>window.step(dt),dt)
  if(await page.locator('#play').count())await click('#play')
  const visible=id=>page.locator(id).isVisible()
  const capture=async name=>{
    if(process.env.TOUCH_DIR)await page.screenshot({path:process.env.TOUCH_DIR+'/touch-'+name+'.png'})
  }
  const input=await page.context().newCDPSession(page)
  const start=(...points)=>touch('touchStart',...points)
  const move=(...points)=>touch('touchMove',...points)
  const end=()=>touch('touchEnd')
  const touch=async (type,...points)=>input.send('Input.dispatchTouchEvent',{
    type,touchPoints:points.map(([x,y],id)=>({x,y,id:id+1,radiusX:2,radiusY:2,force:.5}))
  })
  const safe=async ({top=0,right=0,bottom=0,left=0},selectors)=>{
    const insets={top,right,bottom,left}
    await input.send('Emulation.setSafeAreaInsetsOverride',{insets})
    await step(120)
    const result=await page.evaluate(selectors=>{
      return selectors.map(id=>{
        const el=document.querySelector(id)
        const {x,y,right,bottom,width,height}=el.getBoundingClientRect()
        return {id,x,y,right,bottom,width,height}
      })
    },selectors)
    const viewport=page.viewportSize()
    for(const box of result){
      assert.ok(box.width>0&&box.height>0,box.id+' missing')
      assert.ok(box.x>=left-1&&box.y>=top-1&&box.right<=viewport.width-right+1&&box.bottom<=viewport.height-bottom+1,
        box.id+' obscured by camera or gesture bar '+JSON.stringify(box))
    }
  }
  const portrait={top:47,bottom:34},landscape={left:54,right:54,bottom:21}
  await safe(portrait,['#fullscreen','#menu','#hole','#touch-club','#swipe-note'])
  await capture('address')
  assert.equal(await visible('#swing'),false)
  assert.ok(await visible('#touch-club'))
  await start([159,310]);await move([182,309]);await move([228,313]);await end()
  await step(125)
  assert.ok((await page.locator('#gesture').textContent()).includes('°'))
  assert.match(await page.locator('#state').textContent(),/1\. Schlag/)
  await capture('aim')
  await start([187,304]);await move([188,390])
  await step(52)
  assert.ok(await visible('#lift'))
  await capture('swing')
  await start([187,390],[265,328])
  await move([137,402],[291,302])
  await move([136,400],[309,301]);await end()
  await step(340)
  assert.equal(await visible('#lift'),false)
  assert.ok(await visible('#view-reset'))
  await capture('zoom')
  await click('#view-reset')
  await step(740)
  assert.match(await page.locator('#state').textContent(),/1\. Schlag/)
  await click('#touch-club')
  await capture('clubs')
  await click('[data-stick="5"]')
  assert.match(await page.locator('#touch-club').textContent(),/Eisen 7/)
  await click('#touch-club')
  await click('#touch-reset')
  await start([180,320]);await move([180,398]);await move([180,456])
  await page.waitForTimeout(96)
  await move([180,388]);await move([180,309]);await end()
  await step(910)
  assert.ok(await page.locator('#ui[data-shot]').count())
  await start([175,327]);await move([247,297]);await end()
  await step(2630)
  await capture('flight')
  await step(24000)
  await step(2020)
  await step(100)
  assert.ok(await visible('#replay'))
  await click('#replay')
  await step(2450)
  await start([141,310],[266,338]);await move([101,273],[290,348]);await end()
  await step(330)
  const transport=['#film-screen','#film-exit','.timeline','#seek','#rate','#film-play','#film-reset']
  await safe(portrait,transport)
  await capture('replay')
  await page.setViewportSize({width:796,height:390})
  await safe(landscape,transport)
  await capture('replay-landscape')
  await click('#film-exit')
  await page.waitForTimeout(120)
  await step(200)
  await step(66)
  await safe(landscape,['#hole','#fullscreen','#touch-club','#menu'])
  await capture('landscape')
  await click('#audio')
  await safe(landscape,['#music-box','#mute','#mix-close'])
  await click('#mix-close')
  await click('#menu')
  await safe(landscape,['#panel'])
  await click('#resume')
  assert.equal(await visible('#swing'),false)
  assert.deepEqual(errors,[])
  console.log('Touch • aim, backswing, cancellation by pinch, zoom, club change, stroke, orbit, replay and rotation verified')
}finally{await browser.close()}
