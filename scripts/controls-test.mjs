import { chromium } from 'playwright'
import { existsSync,readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:830,height:468}})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const html=readFileSync('index.html')
  await page.route('http://localhost/**',route=>route.fulfill({body:html,contentType:'text/html'}))
  await page.addInitScript(()=>{
    localStorage['marea.options']=JSON.stringify({fullscreen:false,quality:'light'})
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    let pad
    Object.defineProperty(navigator,'getGamepads',{value:()=>{
      if(pad==='denied')throw new DOMException('Denied','SecurityError')
      return [pad]
    }})
    Object.defineProperty(document,'hidden',{get:()=>window.inBackground===true})
    window.visibility=hidden=>{
      window.inBackground=hidden
      document.dispatchEvent(new Event('visibilitychange'))
    }
    window.step=(dt,buttons=[],y=0,x=0,aim=0)=>{
      pad=typeof buttons==='string'?buttons:buttons===null?null:{
        connected:true,id:'Standard',index:0,axes:[aim,0,x,y],
        buttons:Array.from({length:17},(_,i)=>({pressed:buttons.includes(i),value:+buttons.includes(i)}))
      }
      time+=dt
      tick(time)
    }
  })
  const ready=()=>page.waitForSelector('body[data-ready]',{state:'attached',timeout:45000})
  const click=sel=>page.locator(sel).evaluate(el=>el.click())
  const step=(ms=40,buttons=[],y=0,x=0,aim=0)=>page.evaluate(args=>window.step(...args),[ms,buttons,y,x,aim])
  const tap=async id=>{await step(32,[id]);await step(35)}
  const shown=sel=>page.locator(sel).isVisible()
  const swing=()=>page.evaluate(()=>JSON.parse(localStorage['marea.solo']).last.swing)
  const idle=async()=>{
    assert.ok(!await shown('#meter'))
    assert.ok(!await shown('#lift'))
    assert.equal(await page.locator('#ui[data-shot]').count(),0)
    assert.equal(await page.locator('#swing').textContent(),'Schwung')
  }
  await page.goto('http://localhost/')
  await ready()
  await step(60,'denied')
  await step()
  await tap(0)
  await page.waitForSelector('#swing',{state:'attached'})
  await idle()
  await tap(5)
  const club=await page.locator('#club').textContent()
  await step(80,[],.84)
  assert.ok(await shown('#meter'))
  await step(78,null)
  await idle()
  // The held stick on reconnect, a pause request and opening settings
  // with the mouse all invalidate the incomplete shot.
  await step(48,[],.91)
  await step()
  await idle()
  await step(90,[],.88)
  await step(56,[9],0)
  assert.ok(await shown('#panel'))
  await step()
  await click('#options')
  const pace=page.locator('[data-set="pace"]')
  await pace.focus()
  await tap(15)
  assert.equal(await pace.inputValue(),'0.78')
  await tap(14)
  assert.equal(await pace.inputValue(),'1')
  await tap(13)
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.set),'stick')
  await tap(13)
  await tap(0)
  assert.equal(await page.locator('[data-set="fullscreen"]').isChecked(),true)
  await tap(0)
  await click('[data-tab="klang"]')
  const music=page.locator('[data-set="music"]')
  await music.focus()
  await tap(15)
  assert.equal(await music.inputValue(),'0.21')
  await tap(1)
  await idle()
  await step(65,[],.84)
  await tap(1)
  await idle()
  assert.equal(await page.locator('#club').textContent(),club)
  await step(64,[],.84)
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await step()
  await idle()
  // Switching display or opening a menu while holding a mouse gesture
  // must not let the subsequent mouse-up hit the ball.
  await page.mouse.move(350,180)
  await page.mouse.down()
  await page.mouse.move(350,248)
  assert.ok(await shown('#lift'))
  await page.setViewportSize({width:840,height:471})
  await page.waitForFunction(()=>document.getElementById('lift').hidden,null,{polling:70})
  await page.mouse.move(350,140)
  await page.mouse.up()
  await idle()
  assert.equal(await page.locator('#club').textContent(),club)
  await click('#swing')
  assert.ok(await shown('#meter'))
  const animation=()=>page.locator('#mark').evaluate(mark=>mark.getAnimations().map(anim=>anim.effect.getTiming().duration))
  assert.ok(Math.abs((await animation())[0]-1080/1.19)<.002)
  await step(460)
  await click('#swing')
  assert.equal(await page.locator('#label').textContent(),'Mittig treffen')
  assert.ok(Math.abs((await animation())[0]-2*(390+320*.46*1.19))<.002)
  await click('#menu')
  await click('#resume')
  await idle()
  assert.deepEqual(await animation(),[])
  assert.equal(await page.locator('#club').textContent(),club)
  assert.equal(await page.evaluate(()=>localStorage['marea.solo']),undefined)
  await step()
  await tap(1)
  // Hold a backswing, then cross the neutral axis midway between samples.
  const power=.879
  const target=.23*(.32+.68*Math.sqrt(power))
  await step(60,[],power/1.08)
  await step(900,[],power/1.08)
  await step(1000*target-30,[],.14)
  await step(60,[],-.14)
  assert.ok(await page.locator('#ui[data-shot]').count())
  const struck=await swing()
  assert.ok(Math.abs(struck.power-power)<1e-8)
  assert.ok(Math.abs(struck.timing)<1e-8)
  assert.equal(struck.path,0)
  await step(890)
  const distance=await page.locator('#state').textContent()
  await page.evaluate(()=>window.visibility(true))
  await step(60000)
  await page.evaluate(()=>window.visibility(false))
  await step(0)
  assert.equal(await page.locator('#state').textContent(),distance)
  await step(12000)
  await step(2000)
  await step()
  assert.ok(await shown('#replay'))
  await tap(2)
  assert.ok(await shown('#film'))
  await tap(0)
  assert.equal(await page.locator('#film-play').getAttribute('aria-label'),'Abspielen')
  await tap(5)
  assert.equal(await page.locator('#lens').inputValue(),'1')
  await tap(4)
  assert.equal(await page.locator('#lens').inputValue(),'0')
  await tap(13)
  assert.equal(await page.locator('#rate').inputValue(),'0.5')
  const seek=()=>page.locator('#seek').inputValue()
  const before=Number(await seek())
  await tap(15)
  assert.ok(Number(await seek())>before)
  await step(70,[7],0,0,.8)
  await step(90,[6],0,0,-.8)
  await tap(3)
  await tap(1)
  assert.ok(!await shown('#film'))
  await idle()
  assert.deepEqual(await swing(),struck)
  assert.deepEqual(errors,[])
  console.log('Controls • disconnect, reconnect, pause, focus, resize, stick timing, settings, meter, background tab and replay verified')
}finally{await browser.close()}
