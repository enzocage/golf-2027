import { chromium } from 'playwright'
import { existsSync,readFileSync,statSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { hosted } from './hosted-fixture.mjs'

const songs=JSON.parse(readFileSync('src/game/music.json','utf8'))
const width=840,height=480
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width,height}})
  const errors=[],sources=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('response',resp=>{
    if(!resp.url().startsWith('http:'))return
    if(!resp.ok())errors.push(resp.url())
    sources.push(new URL(resp.url()).pathname)
  })
  await hosted(page)
  await page.addInitScript(()=>{
    localStorage['marea.options']=JSON.stringify({fullscreen:false,quality:'light'})
    window.requestAnimationFrame=()=>0
    window.tracks=[]
    window.Audio=class extends Audio{constructor(){super();window.tracks.push(this)}}
    window.decoded=[]
    window.AudioContext=class extends AudioContext {
      async decodeAudioData(bytes){
        const buf=await super.decodeAudioData(bytes)
        window.decoded.push(Math.round(buf.duration))
        return buf
      }
    }
  })
  const click=sel=>page.locator(sel).evaluate(el=>el.click())
  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{polling:100,timeout:18000})
  const playing=async n=>{
    try{await wait(n=>window.tracks.length===n&&window.tracks.at(-1)?.currentTime>.18,n)}
    catch(err){
      console.error('Expected track',n,await page.evaluate(()=>window.tracks.map(a=>[a.src,a.currentTime,a.paused,a.duration])))
      throw err
    }
  }
  await page.goto('http://localhost/')
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:45000})
  assert.equal(sources.some(p=>/^\/(audio|music|nature)\//.test(p)),false)
  const files=await page.evaluate(()=>Object.keys(window.mareaFiles))
  assert.ok(files.includes('marea.wasm'))
  assert.ok(files.includes('nature/catalog.json'))
  assert.ok(!files.includes('nature/previews.webp'))
  assert.ok(!files.some(s=>s.startsWith('audio/')))
  const rect=await page.locator('#play').boundingBox()
  await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2)
  await page.waitForSelector('#menu',{state:'attached',timeout:18000})
  await playing(1)
  await wait(()=>window.decoded.length===6)
  assert.ok(!sources.includes('/audio/score.mp3'))
  assert.ok(!sources.includes('/nature/previews.webp'))
  assert.deepEqual([...new Set(sources.filter(s=>s.startsWith('/music/')))],['/music/marea-07.mp3'])
  assert.deepEqual(await page.evaluate(()=>window.decoded.sort((a,b)=>a-b)),[29,30,32,32,32,54])
  await click('#audio')
  assert.equal(await page.locator('#music-level').inputValue(),'20')
  const seen=new Set()
  for(let i=0;i<songs.length;i++){
    await playing(i+1)
    const title=await page.locator('#track-name').textContent()
    if(!i)assert.equal(title,'Mediterranean Solitude')
    assert.ok(!seen.has(title))
    seen.add(title)
    if(i===songs.length-1)break
    if(i===0)await page.evaluate(()=>{const a=window.tracks.at(-1);a.currentTime=a.duration-.12})
    else await click('#skip')
  }
  assert.deepEqual(seen,new Set(songs.map(song=>song.title)))
  await page.locator('#music-level').evaluate(b=>{b.value=38;b.dispatchEvent(new Event('input'))})
  await click('#mix-close')
  await click('#menu')
  await click('#select')
  await click('[data-hole="3"]')
  await playing(songs.length+1)
  assert.equal(await page.locator('#music-level').inputValue(),'38')
  await wait(()=>window.tracks.filter(t=>!t.paused).length===1)
  await click('#menu')
  const thumbnails=page.waitForResponse(resp=>resp.url().endsWith('/nature/previews.webp'),{timeout:14000})
  await click('#studio')
  assert.ok((await thumbnails).ok())
  await page.waitForSelector('#leave',{state:'attached'})
  assert.equal(await page.locator('[data-read]').count(),234)
  await click('#leave')
  await page.waitForSelector('#menu',{state:'attached'})
  await wait(()=>window.tracks.at(-1).paused===false)
  assert.deepEqual(errors,[])
  console.log('Hosted • '+statSync('dist/online/index.html').size+' B entry, just-in-time effects and gallery, '+songs.length+' streamed songs, persistent gain and restart')
}finally{await browser.close()}
