import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
})
try {
  const context=await browser.newContext({ viewport:{width:960,height:540},offline:true })
  let page=await context.newPage()
  const errors=[]
  context.on('weberror', e=>errors.push(String(e.error())))
  context.on('console', m=>{ if(m.type()==='error')errors.push(m.text()) })
  context.on('request', r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const url=pathToFileURL(resolve(process.argv[2]||'index.html'))
  let mode = url.protocol
  try {
    await page.goto(url.href)
  } catch (error) {
    // Some managed browsers disallow the entire file: scheme.
    if (!String(error).includes('ERR_BLOCKED_BY_ADMINISTRATOR')) throw error
    mode = 'in-memory document, origin null (managed browser blocks file:)'
    const initial=page
    page=await initial.context().newPage()
    await initial.close()
    errors.length=0
    await page.setContent(readFileSync(url, 'utf8'))
    assert.equal(await page.evaluate(()=>location.origin),'null')
  }
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000}).catch(()=>errors.push('no first frame'))
  const rect=await page.locator('#island').boundingBox()
  assert.ok(rect && rect.width>0 && rect.height>0)
  const shot=await page.screenshot({path:process.env.SCREENSHOT||undefined})
  assert.ok(shot.byteLength>15000,'A detailed 3D frame is expected')
  assert.equal(await page.locator('link[rel="manifest"],link[rel="apple-touch-icon"]').count(),0)
  await page.locator('#help').evaluate(el=>el.click())
  await page.locator('.credits summary').evaluate(el=>el.click())
  assert.ok(await page.locator('.credits pre').isVisible())
  const credits=await page.locator('.credits pre').textContent()
  assert.equal(credits.trim(),readFileSync('docs/HINWEISE.txt','utf8').trim())
  assert.deepEqual(errors,[])
  console.log('Offline test passed • '+mode)
} finally { await browser.close() }
