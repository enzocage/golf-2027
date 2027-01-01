import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Batch, v } from '../world/geometry.ts'
import { weathered } from './weathering.ts'
import { specimen, dimensions } from './fauna.ts'
import { hellas } from './hellas.ts'
import { ancient } from './ancients.ts'
import { grove } from './grove.ts'
import { south } from './south.ts'
import { field, flowers, scrub } from './meadow.ts'
import { shore, rocks } from './shore.ts'
import { meadow, grassesInWind } from './wildflowers.ts'
import { assetURL } from '../assets.ts'

export const groups = {
  baum:'Laubbäume', nadel:'Nadelbäume', palme:'Palmen & Kakteen', busch:'Büsche',
  blume:'Blumen', gras:'Gräser & Farne', fels:'Felsen', ufer:'Ufer & Fundstücke',
  wiese:'Wiesenblumen',halme:'Windgräser',urbaum:'Baumriesen',ruine:'Griechische Ruinen',tier:'Tiere',
}
export const sources = {
  marea:{title:'Marea',url:'https://github.com/enzocage/marea-golf/tree/main/src/nature'},
  kenney:{title:'Kenney',url:'https://opengameart.org/content/nature-kit'},
  quaternius:{title:'Quaternius',url:'https://opengameart.org/content/low-poly-nature-pack-1'},
  sjolle:{title:'sjolle',url:'https://opengameart.org/content/low-poly-nature-pack-0'},
  fabinho:{title:'FabinhoSC',url:'https://opengameart.org/content/low-poly-nature-group'},
}
export type Group = keyof typeof groups
export type Origin = keyof typeof sources
export type Entry = { title:string, group:Group, model:string, source:Origin }
export type Specimen = Entry & {
  id:string, index:number, mesh:T.BufferGeometry, size:T.Vector3, triangles:number
}
export function generate({group,model}:Entry) {
  if(group==='tier')return onPlinth(specimen(model))
  const b=new Batch()
  const draw={baum:grove,nadel:grove,palme:south,busch:scrub,blume:flowers,gras:field,fels:rocks,ufer:shore,
    wiese:meadow,halme:grassesInWind,urbaum:ancient,ruine:hellas}
  draw[group](model,b)
  return onPlinth(b.geometry())
}

function onPlinth(geo:T.BufferGeometry) {
  geo.computeBoundingBox()
  const box=geo.boundingBox!, center=box.getCenter(v()), s=box.getSize(v())
  const scale=1/Math.max(s.x,s.y,s.z)
  geo.translate(-center.x,-box.min.y,-center.z)
  geo.scale(scale,scale,scale)
  return geo
}

async function unpack(key:Origin) {
  const raw=await fetch(assetURL('nature/'+key+'.glb'))
  const {scene}=await new GLTFLoader().parseAsync(await raw.arrayBuffer(),'')
  return scene
}

let library:Promise<Specimen[]> | undefined
export function models() {
  library??=load()
  return library
}

async function load():Promise<Specimen[]> {
  const data:Entry[]=await (await fetch(assetURL('nature/catalog.json'))).json()
  const bundles=new Map<Origin,T.Group>()
  await Promise.all((Object.keys(sources) as Origin[]).filter(s=>s!=='marea').map(async key=>{
    bundles.set(key,await unpack(key))
  }))
  return data.map((record,index)=>{
    const {source,model}=record
    const metadata={...record,id:String(index+1).padStart(3,'0'),index}
    if(record.group==='tier'){
      let cached:ReturnType<typeof dimensions>|undefined
      const metrics=()=>cached??=dimensions(model)
      return {...metadata,
        get mesh(){return generate(record)},
        get size(){return metrics().size},
        get triangles(){return metrics().triangles}
      }
    }
    let mesh:T.BufferGeometry
    if(source==='marea') mesh=generate(record)
    else {
      const o=bundles.get(source)?.getObjectByName(model) as T.Mesh | undefined
      if(!o?.isMesh)throw Error('Modell fehlt • '+model)
      mesh=o.geometry.toNonIndexed()
      if(record.group==='fels')mesh=onPlinth(weathered(mesh,model))
      else mesh.computeVertexNormals()
    }
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
    const size=mesh.boundingBox!.getSize(v())
    const triangles=mesh.getAttribute('position').count/3
    return {...metadata,mesh,size,triangles}
  })
}
