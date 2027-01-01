import { chromium } from 'playwright'
import { existsSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { hosted } from './hosted-fixture.mjs'

const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try{
  const page=await browser.newPage({viewport:{width:720,height:405}})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await hosted(page)
  await page.addInitScript(()=>{
    const n=Number(new URLSearchParams(location.search).get('scene'))
    const point=n===6?{x:21,z:193}:n===7?{x:0,z:160}:{x:0,z:176}
    localStorage['marea.solo']=JSON.stringify({n,point,hits:1,scores:[]})
    localStorage['marea.options']=JSON.stringify({fullscreen:false,wind:0,music:0,effects:0,ambient:.7,captions:true,quality:'light'})
    let tick, time=1000
    performance.now=()=>time
    window.requestAnimationFrame=fn=>{tick=fn;return 0}
    window.step=dt=>{time+=dt;tick(time)}
    window.played=[]
    window.messages=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      window.played.push([this.buffer.duration,args[1]])
      start.apply(this,args)
    }
    window.AudioContext=class extends AudioContext{
      constructor(...args){super(...args);window.ctx=this}
      createDynamicsCompressor(){
        const limiter=super.createDynamicsCompressor()
        const sink=this.createMediaStreamDestination(),meter=this.createAnalyser()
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
  })
  for(const [n,cue,title] of [[6,16.022,'Windmühle'],[7,20.15,'Zisterne'],[16,null,'Leuchtturm']]){
    await page.goto('http://localhost/?scene='+n)
    await page.waitForSelector('body[data-ready]',{state:'attached',timeout:45000})
    const rect=await page.locator('#continue').boundingBox()
    await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2)
    assert.equal(Number(await page.locator('#num').textContent()),n)
    await page.evaluate(()=>{
      const status=document.getElementById('acoustic')
      new MutationObserver(()=>window.messages.push(status.textContent)).observe(status,{childList:true})
    })
    await page.waitForFunction(()=>window.played.some(([seconds])=>Math.abs(seconds-4.18)<.01),null,{polling:100,timeout:18000})
    const step=async ms=>{await page.waitForTimeout(ms);await page.evaluate(ms=>window.step(ms),ms)}
    await step(150)
    await step(710)
    await step(240)
    const snapshot=await page.evaluate(()=>({messages:window.messages,played:window.played,peak:window.level()}))
    if(cue)assert.ok(snapshot.played.some(([len,at])=>Math.round(len)===30&&Math.abs(at-cue)<.001),title+JSON.stringify(snapshot))
    assert.ok(snapshot.messages.some(text=>text.includes(title)),title+JSON.stringify(snapshot))
    assert.ok(snapshot.peak>.001)
    await step(330)
    await page.locator('#audio').evaluate(el=>el.click())
    await page.locator('#ambient-level').evaluate(input=>{input.value='0';input.dispatchEvent(new Event('input'))})
    await step(990)
    const quiet=await page.evaluate(()=>window.level())
    assert.ok(quiet<.00001,'ambient gain did not reach zero '+quiet)
    const clip=await page.evaluate(()=>window.finish())
    if(process.env.FIELD_DIR)writeFileSync(process.env.FIELD_DIR+'/place-'+n+'.webm',Buffer.from(clip.split(',')[1],'base64'))
    console.log(title,'• cue, caption and background slider verified • peak',snapshot.peak.toFixed(3),'→',quiet.toFixed(6))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
