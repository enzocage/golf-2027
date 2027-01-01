import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises'
import { extname, join, dirname } from 'node:path'

const mime = {
  '.wasm':'application/wasm', '.svg':'image/svg+xml', '.mp3':'audio/mpeg',
  '.glb':'model/gltf-binary', '.json':'application/json', '.webp':'image/webp',
}
const files = {}
async function pack(key) {
  const data = await readFile(join('public',key))
  if (!mime[extname(key)]) throw Error('Unsupported asset: '+key)
  files[key] = 'data:'+mime[extname(key)]+';base64,'+data.toString('base64')
}
for (const name of ['icon.svg','marea.wasm','players.webp']) await pack(name)
for (const folder of ['nature','audio']) {
  for (const name of (await readdir(join('public',folder))).sort()) await pack(folder+'/'+name)
}

const output = await readdir('dist/assets')
const modules = output.filter(file => file.endsWith('.js'))
if (modules.length !== 1) throw Error('Expected exactly one JS bundle')
let html = await readFile('dist/app.html','utf8')
html = html.replace(/<script [^>]+src="[^"]+"[^>]*><\/script>/g,'')
  .replace(/<link[^>]+rel="stylesheet"[^>]*>/g,'')
  .replace(/href="(?:\.\/|\/)?icon\.svg"/g, () => 'href="'+files['icon.svg']+'"')
const styles = []
for (const file of output.filter(x=>x.endsWith('.css'))) styles.push(await readFile('dist/assets/'+file,'utf8'))
const code = await readFile('dist/assets/'+modules[0],'utf8')
const embed = '<script type="module">'+code.replace(/<\/script/gi,'<\\/script')+'</script>'
html = html.replace('</head>',()=>'<style>'+styles.join('\n')+'</style>\n</head>')
  .replace('</body>',()=>embed+'\n</body>')
if (/<(?:script|link) [^>]*(?:src|href)="(?!data:)/i.test(html)) throw Error('Non-inline dependency')
// The site streams just the chosen track. A separate single-file edition
// carries the same playlist without network requests or file: origin access.
const songs = JSON.parse(await readFile('src/game/music.json','utf8'))
const playlist=[]
await mkdir('dist/online/music',{ recursive:true })
for(const {file,title} of songs) {
  if(!/^\.\/music\/[\w-]+\.mp3$/.test(file))throw Error('Invalid playlist entry '+file)
  const data=await readFile(join('public',file))
  await writeFile(join('dist/online',file),data)
  playlist.push({file:'data:audio/mpeg;base64,'+data.toString('base64'),title})
}
const serialized = entries => JSON.stringify(entries).replaceAll('<','\\u003c')
const edition = (entries,assets) => html.replace('<script type="module">',()=>
  '<script>window.mareaMusic='+serialized(entries)+';window.mareaFiles='+serialized(assets)+'</script>\n<script type="module">')
const firstFrame={...files}
for(const key of Object.keys(firstFrame)){
  if(!key.startsWith('audio/')&&key!=='nature/previews.webp')continue
  const path=join('dist/online',key)
  await mkdir(dirname(path),{recursive:true})
  await writeFile(path,await readFile(join('public',key)))
  delete firstFrame[key]
}
// Install metadata belongs to the hosted edition only. The portable page
// must make no separate file requests, even for home-screen icons.
const manifest=JSON.parse(await readFile('public/marea.webmanifest','utf8'))
for(const file of ['marea.webmanifest','apple-touch-icon.png',...manifest.icons.map(icon=>icon.src)]){
  await writeFile(join('dist/online',file),await readFile(join('public',file)))
}
const appLinks='<link rel="manifest" href="./marea.webmanifest" crossorigin="use-credentials">\n'+
  '<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">'
const online=edition(songs,firstFrame).replace('</head>',()=>appLinks+'\n</head>')
await writeFile('dist/online/index.html',online)
console.log('Hosted index.html • '+(Buffer.byteLength(online)/1048576).toFixed(2)+' MiB')
html=edition(playlist,files)
await writeFile('dist/index.html',html)
await writeFile('index.html',html)
console.log('Portable index.html • '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB')
