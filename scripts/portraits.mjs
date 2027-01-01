// Render either the playable roster or the README with the real meshes.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
const server=await createServer({server:{host:'127.0.0.1',port:5375},logLevel:'error'})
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
  const pairs=process.argv.includes('--pairs')
  const [webp,proof]=await page.evaluate(async pairs=>pairs?
    [(await (await import('/scripts/island-pairs.ts')).shoot())]:
    (await import('/scripts/portraits.ts')).shoot(),pairs)
  const dest=pairs?'docs/screenshots/inselpaare.webp':'public/players.webp'
  await writeFile(dest,Buffer.from(webp.split(',')[1],'base64'))
  if(proof&&process.env.PROOF)await writeFile(process.env.PROOF,Buffer.from(proof.split(',')[1],'base64'))
} finally {
  await browser.close()
  await server.close()
}
