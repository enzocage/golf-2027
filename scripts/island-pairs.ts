import * as T from 'three'
import { firstGuest, collections } from '../src/game/collections'
import { players } from '../src/game/players'
import { Golfer } from '../src/world/player'
import { Sun } from '../src/world/sun'
import { rad, v, destroy } from '../src/world/geometry'
import { contact } from '../src/world/terrain'
import type { Hole } from '../src/engine'
import '../src/ui/base.css'

// A deliberately uncluttered view for comparing the ten real costumes.
// These are the playable rigs and their ordinary greeting animations.
const pastels=['#a3dedc','#ffda98','#c5dc96','#add7f1','#f6bcc3']
const ink='#263654'
const width=342,body=468,caption=64,header=76,gap=10,margin=21
const panel=body+caption
const ph=header+2*panel
export async function shoot(){
  await Promise.all(['600 36px Fraunces','600 28px DM'].map(font=>document.fonts.load(font)))
  const page=document.createElement('canvas'),ctx=page.getContext('2d')!
  page.width=2*margin+5*width+gap*4
  page.height=2*margin+ph
  ctx.fillStyle='#fffaee'
  ctx.fillRect(0,0,page.width,page.height)
  ctx.imageSmoothingQuality='high'
  const gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  gl.setSize(width*2,body*2)
  gl.shadowMap.enabled=true
  gl.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene()
  const sun=new Sun(scene,{n:5,wx:1.55,wz:.2,tee:0} as Hole)
  scene.background=null
  sun.key.position.set(6,14,-9)
  sun.key.target.position.set(0,.84,0)
  sun.key.intensity*=.773
  sun.key.shadow.normalBias=.0022
  sun.key.shadow.bias=-.000099
  const edge=new T.DirectionalLight(0xffe6a1,2.1)
  edge.position.set(-4,3.8,1)
  const fill=new T.DirectionalLight(0xfff4e5,.587)
  fill.position.set(3.42,3.45,1.69)
  const floor=new T.Mesh(new T.PlaneGeometry(17,17),new T.ShadowMaterial({opacity:.174,color:0x344c6c}))
  floor.rotation.x=-Math.PI/2
  floor.position.y=-.005
  floor.receiveShadow=true
  const shade=contact(.402,.48,.28)
  shade.position.y=.003
  scene.add(floor,edge,fill,shade)
  const label=(title:string,x:number,y:number,face:string,size:number,c=ink)=>{
    ctx.fillStyle=c
    ctx.font='600 '+size+'px '+face
    ctx.textAlign='center'
    ctx.fillText(title,x,y)
  }
  for(const [j,name] of collections.entries()){
    const x=margin+j*(width+gap)
    ctx.save()
    ctx.translate(x,margin)
    ctx.beginPath()
    ctx.roundRect(0,0,width,ph,24)
    ctx.clip()
    ctx.fillStyle=pastels[j]
    ctx.fillRect(0,0,width,ph)
    label(name,width/2,50,'Fraunces',36)
    ctx.fillStyle=ink+'44'
    ctx.fillRect(width/2-39,67,78,2)
    for(const row of [0,1]){
      const i=j*2+row,id=i+firstGuest
      const top=header+row*panel
      const p=players[id]
      const gradient=ctx.createLinearGradient(0,top,0,top+panel)
      gradient.addColorStop(0,'#ffffff00')
      gradient.addColorStop(.71,'#ffffff69')
      gradient.addColorStop(1,'#ffffffaa')
      ctx.fillStyle=gradient
      ctx.fillRect(0,top,width,panel)
      const model=new Golfer(sun,id)
      model.root.scale.z*=-1
      scene.add(model.root)
      const at=[1.42,2.59,1.05,2.1,1.21,1.03,1.64,1.26,1.36,1.54][i]
      const wave=[1,0,1,0,0,1,1,0,1,1][i]
      model.update(at,{club:0,back:0,through:0,look:0,portrait:true,rest:1,tee:true,putt:false,wave,breeze:1.733})
      model.gaze.scale.y=1
      const angle=[14,7,17,23,11,15,12,22,17,3][i]*rad
      const tall=(i===2?2.176:2.119)*p.size
      const hw=tall*.5*width/body
      const camera=new T.OrthographicCamera(-hw,hw,tall*.5,-tall*.5,.02,16)
      const center=v(.078,i===2?.987:.946,[.002,-.059,.024,-.1,-.027,-.03,-.013,-.092,.043,-.043][i]).multiplyScalar(p.size)
      center.z*=-1
      camera.position.set(5*Math.cos(angle),.389,-5*Math.sin(angle)).add(center)
      camera.lookAt(center)
      sun.focus(0,.89,0,2.22)
      sun.key.position.set(6,14,-9)
      gl.render(scene,camera)
      ctx.drawImage(gl.domElement,0,top,width,body)
      label(p.name,width/2,top+body+16,'Fraunces',32)
      label(p.role,width/2,top+body+43,'DM',19,'#384a61')
      model.dispose()
    }
    ctx.restore()
  }
  destroy(scene)
  gl.dispose()
  return page.toDataURL('image/webp',.963)
}
