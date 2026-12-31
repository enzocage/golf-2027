// Render the catalog with the same WebGL meshes as the live viewer.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
const server=await createServer({server:{host:'127.0.0.1',port:5374},logLevel:'error'})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
try {
  await server.listen()
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e))
  await page.route('**/__studio__',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Studio</title>'}))
  await page.goto(server.resolvedUrls.local[0]+'__studio__')
  const {webp,proof,counts}=await page.evaluate(async skip=>(await import('/scripts/thumbnails.ts')).paint(skip),Number(process.env.SKIP||0))
  if(!process.env.SKIP)await writeFile('public/nature/previews.webp',Buffer.from(webp.split(',')[1],'base64'))
  if(process.env.PROOF)await writeFile(process.env.PROOF,Buffer.from(proof.split(',')[1],'base64'))
  console.log(counts)
} finally {
  await browser.close()
  await server.close()
}
