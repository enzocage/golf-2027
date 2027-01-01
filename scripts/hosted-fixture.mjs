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
      pathname==='/nature/previews.webp'?'image/webp':
      /^\/(?:music|audio)\/[\w-]+\.mp3$/.test(pathname)?'audio/mpeg':undefined
    if(!contentType)return route.fulfill({status:404,body:''})
    const body=readFileSync('dist/online'+pathname)
    const range=route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/)
    if(range&&pathname.startsWith('/music/')){
      const start=+range[1],end=range[2]?Math.min(+range[2],body.length-1):body.length-1
      if(start>end)return route.fulfill({status:416,headers:{'Content-Range':'bytes */'+body.length}})
      return route.fulfill({status:206,body:body.subarray(start,end+1),contentType,
        headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+body.length}})
    }
    return route.fulfill({body,contentType})
  })
}
