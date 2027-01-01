import * as T from 'three'
import { firstGuest } from '../src/game/collections'
import { players } from '../src/game/players'
import { Golfer } from '../src/world/player'
import { Sun } from '../src/world/sun'
import type { Hole } from '../src/engine'

export function shoot(){
  const gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  const side=256,cols=5,rows=Math.ceil(players.length/cols)
  gl.setSize(side*cols,side*rows)
  gl.autoClear=false
  gl.setClearColor(0,0)
  gl.clear()
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.52,.52,.52,-.52,.01,9)
  const sun=new Sun(scene,{n:5,wx:1.55,wz:.2} as Hole)
  scene.background=null
  sun.key.position.set(1.61,4.13,-3.6)
  sun.key.target.position.set(0,1.44,0)
  sun.key.intensity*=.84
  const key=new T.DirectionalLight(0xffefd7,.55)
  key.position.set(3.42,3.45,1.69)
  scene.add(key)
  const edge=new T.DirectionalLight(0xffefb7,2.38)
  edge.position.set(-4,2,1)
  scene.add(edge)
  const proof=document.createElement('canvas'),ctx=proof.getContext('2d')!
  proof.width=cols*side
  proof.height=rows*side
  for(let id=0;id<players.length;id++){
    const c=id%cols,r=Math.floor(id/cols)
    const player=new Golfer(sun,id)
    player.root.scale.set(1,1,-1)
    scene.add(player.root)
    const t=[1.6,2.2,1.5,2.2,1.31,1,1.6,1.3,1.4][id]??1.47+.099*(id%4)
    player.update(t,{club:0,back:0,look:0,through:0,portrait:true,rest:1,putt:false})
    player.head.rotation.set(0,-.214,.037*(id%3)-.021,'YXZ')
    player.gaze.scale.y=1
    player.stick.shaft.visible=false
    camera.position.set(3.38,1.74,-2.47)
    if(id<firstGuest)camera.lookAt(.044,id===1||id===2?1.525:1.454,0)
    else camera.lookAt(.035,player.head.position.y-(id===11?.019:id===13||id===15?.044:.069),-player.head.position.z)
    camera.zoom=id<firstGuest?1:id===11?1.435:id===13||id===15?1.52:1.615
    camera.updateProjectionMatrix()
    gl.setViewport(c*side,(rows-r-1)*side,side,side)
    gl.render(scene,camera)
    player.dispose()
    ctx.fillStyle=players[id].backdrop
    ctx.fillRect(c*side,r*side,side,side)
  }
  ctx.drawImage(gl.domElement,0,0)
  return [gl.domElement.toDataURL('image/webp',.963),proof.toDataURL('image/png')]
}
