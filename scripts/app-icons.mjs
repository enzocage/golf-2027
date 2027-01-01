import { chromium } from 'playwright'
import { existsSync,readFileSync,writeFileSync } from 'node:fs'

// Reuse the game's own vector mark. Opaque artwork fills the entire square
// under Apple and Android masks. Leave the wave ends inside the safe circle.
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
})
try{
  const page=await browser.newPage({offline:true})
  const svg=readFileSync('public/icon.svg','utf8')
  for(const [file,size,maskable] of [
    ['apple-touch-icon.png',180,true],['marea-192.png',192,false],['marea-512.png',512,false],['marea-mask.png',512,true]
  ]){
    const png=await page.evaluate(async ({svg,size,maskable})=>{
      const c=document.createElement('canvas')
      c.width=c.height=size
      const img=new Image()
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="'+size+'" height="'+size+'" '))
      await img.decode()
      const ctx=c.getContext('2d')
      const inset=maskable?.066*size:0
      if(maskable){
        ctx.fillStyle='#2e3a5c'
        ctx.fillRect(0,0,size,size)
      }
      ctx.drawImage(img,inset,inset,size-2*inset,size-2*inset)
      return c.toDataURL('image/png').split(',')[1]
    },{svg,size,maskable})
    writeFileSync('public/'+file,Buffer.from(png,'base64'))
  }
}finally{await browser.close()}
