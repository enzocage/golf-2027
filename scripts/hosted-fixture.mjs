import { readFileSync } from 'node:fs'

/** Serve only the assets included in the live edition. Keep genuine MIME
 * types, including streamed music and installed web app metadata. */
export async function hosted(page){
  const html=readFileSync('dist/online/index.html')
  await page.route('http://localhost/**',route=>{
    const {pathname}=new URL(route.request().url())
    if(['/', '/index.html'].includes(pathname))return route.fulfill({body:html,contentType:'text/html'})
    const contentType=pathname==='/marea.webmanifest'?'application/manifest+json':
      /^\/(?:apple-touch-icon|marea-(?:192|512|mask))\.png$/.test(pathname)?'image/png':
      /^\/music\/[\w-]+\.mp3$/.test(pathname)?'audio/mpeg':undefined
    if(!contentType)return route.fulfill({status:404,body:''})
    return route.fulfill({body:readFileSync('dist/online'+pathname),contentType})
  })
}
