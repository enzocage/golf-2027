import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { zipSync } from 'three/addons/libs/fflate.module.js'
import { priorityIds } from '../../src/nature/priorities.ts'
import { homeOf } from '../../src/nature/residents.ts'

// Build from the same favourite IDs, thumbnails and camera locations as the game.
const out = 'dist/edition/Marea'
const { values } = parseArgs({options:{'film-dir':{type:'string'}}})
const film = name => readFileSync(values['film-dir']
  ? join(values['film-dir'], 'Marea-'+name+'.mp4') : 'docs/'+name.toLowerCase()+'.mp4')
const read = file => readFileSync(file, 'utf8')
const dataURI = (type,path) => 'data:'+type+';base64,'+readFileSync(path).toString('base64')
const font = (name,style='normal') => dataURI('font/woff2',
  'node_modules/@fontsource-variable/'+name+'/files/'+name+'-latin-wght-'+style+'.woff2')
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const list = readFileSync('docs/naturauswahl.txt')
const source = list.toString().trim().split(/\r?\n/).slice(2)
assert.deepEqual(source.map(line=>line.slice(0,3)), priorityIds)
const catalog = JSON.parse(read('public/nature/catalog.json'))
const groups = {
  'Tiere':['tier'], 'Bäume':['baum','nadel','urbaum'], 'Blumen':['blume','wiese'],
  'Gräser':['gras','halme'], 'Gärten':['palme','busch'], 'Küste & Ruinen':['fels','ufer','ruine']
}
const entries = priorityIds.map((id,i)=>{
  const {group,title} = catalog[Number(id)-1]
  assert(source[i].startsWith(id+' · '+title+' · '), 'Abweichender Name für '+id)
  const category = Object.keys(groups).find(name=>groups[name].includes(group))
  assert(category, 'Fehlende Kategorie für '+group)
  const place = group==='tier' ? homeOf(Number(id)) : ''
  return {id,title,category,place}
})
const cols = 12, rows = Math.ceil(catalog.length/cols)
function card({id,title,category,place}) {
  const pos = Number(id)-1
  const x = pos%cols/(cols-1)*100, y = Math.floor(pos/cols)/(rows-1)*100
  return '<a class="model" data-id="'+id+'" data-group="'+escape(category)+'" href="Marea-Offline.html#natur-'+id+(place?'-ort':'')+'">'+
    '<span class="num">'+id+'</span><i style="background-position:'+x+'% '+y+'%" aria-hidden="true"></i>'+
    '<strong>'+escape(title)+'</strong><span class="detail">'+escape(place||category)+'</span></a>'
}
const names = Object.keys(groups)
const filter = ['Alle',...names].map(name=>
  '<button type="button" aria-pressed="'+(name==='Alle')+'">'+escape(name)+'</button>').join('\n')
const tokens = {
  DM:font('dm-sans'), DISPLAY:font('fraunces'), ITALIC:font('fraunces','italic'),
  HERO:dataURI('image/png','docs/screenshots/hirtenhund.png'),
  BIRDS:dataURI('image/png','docs/screenshots/flamingos.png'),
  PLAYERS:dataURI('image/webp','docs/screenshots/inselpaare.webp'),
  ATLAS:dataURI('image/webp','public/nature/previews.webp'),
  SIZE:cols*100+'% '+rows*100+'%', COUNT:entries.length, FILTER:filter,
  CARDS:names.flatMap(name=>entries.filter(e=>e.category===name)).map(card).join('\n'),
}
const book = read('scripts/edition/inselbuch.html').replace(/\{\{([A-Z]+)\}\}/g,(_,key)=>{
  assert(Object.hasOwn(tokens,key), 'Unbekannter Platzhalter '+key)
  return tokens[key]
})

// Explicit whitelist keeps unrelated build output out of the download.
const files = {
  'Marea-Offline.html':readFileSync('index.html'),
  'Inselbuch.html':Buffer.from(book),
  'Inseltiere.mp4':film('Inseltiere'),
  'Inselpaare.mp4':film('Inselpaare'),
  'Die Natur von Marea.pdf':readFileSync('docs/spielauswahl.pdf'),
  'Naturauswahl.txt':list,
  'HINWEISE.txt':readFileSync('docs/HINWEISE.txt'),
  'LIESMICH.txt':Buffer.from('\ufeff'+read('scripts/edition/start.txt').replace(/\r?\n/g,'\r\n')),
}
mkdirSync(out,{recursive:true})
const zip = {}
for(const [name,bytes] of Object.entries(files)) {
  writeFileSync(join(out,name),bytes)
  zip['Marea/'+name] = [bytes,{level:/\.(mp4|pdf)$/.test(name)?0:6}]
}
const archive = zipSync(zip)
writeFileSync('dist/Marea-Golf-Offline.zip',archive)
console.log('dist/Marea-Golf-Offline.zip · '+(archive.length/1048576).toFixed(1)+' MiB · '+entries.length+' Favoriten')
