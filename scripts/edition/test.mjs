import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { unzipSync } from 'three/addons/libs/fflate.module.js'
import { priorityIds } from '../../src/nature/priorities.ts'
import { homeOf } from '../../src/nature/residents.ts'

const archive = unzipSync(readFileSync('dist/Marea-Golf-Offline.zip'))
const files = ['Inselbuch.html','Marea-Offline.html','Inseltiere.mp4','Inselpaare.mp4',
  'Die Natur von Marea.pdf','Naturauswahl.txt','LIESMICH.txt','HINWEISE.txt']
assert.deepEqual(Object.keys(archive).sort(),files.map(name=>'Marea/'+name).sort())
for(const name of files){
  assert(readFileSync('dist/edition/Marea/'+name).equals(archive['Marea/'+name]),name)
}
assert(readFileSync('docs/naturauswahl.txt').equals(archive['Marea/Naturauswahl.txt']))
assert(readFileSync('index.html').equals(archive['Marea/Marea-Offline.html']))
const html = Buffer.from(archive['Marea/Inselbuch.html']).toString()
const catalog = JSON.parse(readFileSync('public/nature/catalog.json','utf8'))
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const shots = process.env.EDITION_SHOTS
try{
  const page = await browser.newPage({offline:true})
  const errors = []
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  const requests = []
  page.on('request',req=>{if(/^https?:/.test(req.url())) requests.push(req.url())})
  await page.setContent(html)
  assert.equal(await page.evaluate(()=>location.origin),'null')
  await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(image=>image.decode()))
  })
  for(const [width,height] of [[1440,930],[1024,801],[940,800],[768,924],[600,815],[390,844],[320,760]]){
    await page.setViewportSize({width,height})
    const overflow = await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('header,.model,.hero,.films a')]
      .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.dataset.id||el.tagName))
    assert.deepEqual(overflow,[],String(width))
    if(shots) await page.screenshot({path:join(shots,'ed'+width+'.jpg'),quality:92})
  }
  const links = await page.locator('a').evaluateAll(as=>as.map(a=>a.getAttribute('href')))
  for(const href of links){
    if(!href.startsWith('#'))assert(files.includes(decodeURIComponent(href.split('#')[0])),href)
  }
  for(const name of files.slice(1))assert(links.includes(encodeURI(name)),name)
  assert(links.includes('Marea-Offline.html#natur-standard'))
  const cards = await page.locator('.model').evaluateAll(as=>as.map(el=>({
    id:el.dataset.id, name:el.querySelector('strong').textContent, detail:el.querySelector('.detail').textContent,
    href:el.getAttribute('href'), image:el.querySelector('i').style.backgroundPosition,
  })))
  assert.deepEqual(cards.map(c=>c.id).sort(),priorityIds)
  assert.equal(new Set(cards.map(c=>c.image)).size,priorityIds.length)
  for(const {id,name,detail,href} of cards){
    const model = catalog[Number(id)-1]
    const animal = model.group==='tier'
    assert.equal(name,model.title)
    assert.equal(href,'Marea-Offline.html#natur-'+id+(animal?'-ort':''))
    if(animal)assert.equal(detail,homeOf(Number(id)))
  }
  const search = page.locator('#query')
  const visible = page.locator('.model:not([hidden])')
  for(const [label,size] of Object.entries({
    Tiere:27, Bäume:16, Blumen:35, Gräser:17, Gärten:17, 'Küste & Ruinen':20, Alle:132
  })){
    await page.getByRole('button',{name:label,exact:true}).click()
    assert.equal(await page.locator('#count').textContent(),String(size))
    assert.equal(await visible.count(),size)
  }
  for(const [term,expected] of [
    ['11',['011']],['#011',['011']],['Bahn 16',['215']],['  LEUCHTTURM ',['215']],
    ['Bahn 01',['216']],['Bahn4',['212','213','214']],['Laemmchen',['209']],
    ['Eichhornchen',['219']],['Küken',['227','229']],['WeiSSe   Mauer',['218']]
  ]){
    await search.fill(term)
    assert.deepEqual(await visible.evaluateAll(items=>items.map(a=>a.dataset.id)),expected,term)
  }
  await search.fill('---')
  await page.locator('.reset').click()
  assert.equal(await visible.count(),132)
  await search.fill('Pfau')
  await search.press('Escape')
  assert.equal(await search.inputValue(),'')
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('Offline guide, images, relative links, 7 viewports, categories and German search passed')

  // Route only the two unpacked documents. This also covers nested folders
  // with spaces and real game startup in Chromium where file: is disabled.
  const path = 'http://localhost/Meine%20Spiele/Marea/'
  const book = path+'Inselbuch.html', game = path+'Marea-Offline.html'
  await page.route('**/*',route=>{
    const url = route.request().url().split('#')[0]
    if(url===book||url===game){
      return route.fulfill({body:Buffer.from(archive['Marea/'+url.slice(path.length)]),contentType:'text/html; charset=utf-8'})
    }
    errors.push('Unexpected request '+url.slice(0,140))
    return route.abort()
  })
  await page.setViewportSize({width:980,height:635})
  for(const [term,id] of [['Bahn 16','215'],['Wiesenbaum','011']]){
    await page.goto(book)
    await search.fill(term)
    if(id==='215') await search.press('Enter')
    else await visible.click()
    await page.waitForSelector('body[data-ready]',{state:'attached'})
    await page.waitForSelector('#field-loading',{state:'hidden'})
    assert.equal(page.url(),game+'#natur-'+id+(id==='215'?'-ort':''))
    assert.equal(await page.locator('#info h2').textContent(),catalog[Number(id)-1].title)
    if(id==='215'){
      assert.equal(await page.locator('#habitat').getAttribute('aria-pressed'),'true')
      assert.equal(await page.locator('#spot-name').textContent(),homeOf(215))
    }
    assert((await page.screenshot()).length>15000)
  }
  assert.deepEqual(errors,[])
  console.log('Both local game entry points opened the expected model in 3D')
}finally{
  await browser.close()
}
