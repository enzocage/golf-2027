import { chromium } from 'playwright'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:720,height:405},offline:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text())})
  await page.evaluate(()=>{
    location.hash='quick'
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
    window.played=[]
    window.tracks=[]
    window.Audio=class extends Audio{constructor(){super();window.tracks.push(this)}}
    window.decoded=[]
    window.AudioContext=class extends AudioContext {
      constructor(...args){super(...args);window.ctx=this}
      async decodeAudioData(bytes){
        const buf=await super.decodeAudioData(bytes)
        window.decoded.push(Math.round(buf.duration))
        return buf
      }
      createDynamicsCompressor(){
        const limiter=super.createDynamicsCompressor()
        const sink=this.createMediaStreamDestination()
        const meter=this.createAnalyser()
        meter.fftSize=4096
        limiter.connect(meter)
        limiter.connect(sink)
        window.level=()=>{
          const a=new Float32Array(4096)
          meter.getFloatTimeDomainData(a)
          return Math.max(...a.map(Math.abs))
        }
        const recorder=new MediaRecorder(sink.stream)
        const chunks=[]
        recorder.ondataavailable=ev=>chunks.push(ev.data)
        window.finish=()=>new Promise(resolve=>{
          recorder.onstop=()=>{
            const reader=new FileReader()
            reader.onload=()=>resolve(reader.result)
            reader.readAsDataURL(new Blob(chunks))
          }
          recorder.stop()
        })
        recorder.start()
        return limiter
      }
    }
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      window.played.push([Math.round(this.buffer.duration),args[1]])
      start.apply(this,args)
    }
  })
  await page.setContent(readFileSync('index.html','utf8'))
  await page.waitForSelector('body[data-ready]',{state:'attached',timeout:30000})
  // Use the fixture clock for deterministic clicks. The real keyboard uses device timestamps.
  const press=()=>page.locator('#swing').evaluate(button=>button.click())
  const step=dt=>page.evaluate(d=>window.step(d),dt)
  if(await page.locator('#play').count())await page.locator('#play').click({timeout:10000})
  await page.keyboard.press('r')
  await page.waitForFunction(()=>window.decoded.length===6&&window.ctx.state==='running',null,{polling:100,timeout:14000})
  const files=await page.evaluate(()=>window.decoded.sort((a,b)=>a-b))
  assert.deepEqual(files,[29,30,32,32,32,54])
  const update=async dt=>{await page.waitForTimeout(dt);await step(dt)}
  await update(1450)
  const before=await page.evaluate(()=>window.level())
  assert.ok(before>.0005 && before<.35,'audible breeze, measured peak '+before)
  await page.locator('#audio').evaluate(el=>el.click())
  assert.equal(await page.locator('#music-box input[type=range]').count(),4)
  assert.equal(await page.locator('#music-level').inputValue(),'20')
  await page.locator('#mute').evaluate(el=>el.click())
  await update(440)
  assert.ok(await page.evaluate(()=>window.level())<.00001)
  await page.locator('#mute').evaluate(el=>el.click())
  await page.locator('#mix-close').evaluate(el=>el.click())
  await update(380)
  assert.ok(await page.evaluate(()=>window.level())>.0005)
  await update(2450)
  await press()
  const power=.90765625
  await update(power*1000/1.19)
  await press()
  await update(390+320*power)
  await press()
  await update(260)
  const record=process.env.AUDIO_RECORD
  if(record){
    for(let i=0;i<26;i++)await update(250)
  }else await step(6710)
  await update(980)
  await update(610)
  const played=await page.evaluate(()=>window.played)
  const heard=(duration,offset)=>played.some(([d,t])=>d===duration && Math.abs(t-offset)<.001)
  assert.ok(heard(54,22),'distant gull')
  assert.ok(heard(32,5.09),'iron attack')
  assert.ok(heard(32,27.15),'ball in cup')
  assert.ok(heard(29,2.03),'landing after jumping for joy')
  assert.ok(!played.some(([d])=>d===112),'no background cue over the MP3 playlist')
  await page.waitForFunction(()=>window.tracks.some(a=>a.currentTime>.2),null,{polling:100,timeout:10000})
  const songCount=await page.evaluate(()=>window.mareaMusic.length)
  assert.ok(songCount>=9)
  const titles=new Set()
  await page.locator('#audio').evaluate(el=>el.click())
  for(let i=0;i<songCount;i++){
    const title=await page.locator('#track-name').textContent()
    if(!i)assert.equal(title,'Mediterranean Solitude')
    assert.ok(!titles.has(title),'no duplicates in a cycle')
    titles.add(title)
    if(i===songCount-1)break
    if(i)await page.locator('#skip').evaluate(el=>el.click())
    else await page.evaluate(()=>{const a=window.tracks.at(-1);a.currentTime=a.duration-.18})
    await page.waitForFunction(count=>window.tracks.length===count&&window.tracks.at(-1)?.currentTime>.17,
      i+2,{polling:100,timeout:10000})
  }
  await page.waitForTimeout(810)
  assert.equal(await page.evaluate(()=>window.tracks.filter(t=>!t.paused).length),1)
  const clip=await page.evaluate(()=>window.finish())
  if(record)writeFileSync(record,Buffer.from(clip.split(',')[1],'base64'))
  assert.deepEqual(errors,[])
  console.log('Offline audio • six effects reels decoded, fallback dormant, wind peak',before.toFixed(3),'• gull, swing, iron, cup, '+songCount+' different tracks verified')
}finally{await browser.close()}
