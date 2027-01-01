import * as T from 'three'
import { models } from '../src/nature/models'

export async function paint(skip=0) {
  const specimens=(await models()).slice(skip)
  const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  const side=168, cols=12
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,8)
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const sun=new T.DirectionalLight(0xfff7df,2.38)
  sun.position.set(-2.2,2.7,1.9)
  const rim=new T.DirectionalLight(0xfff3b4,.91)
  rim.position.set(1,2,-1)
  scene.add(sun,rim,new T.HemisphereLight(0xe4f7ff,0xd3cfea,1.85))
  const rows=Math.ceil(specimens.length/cols)
  r.setSize(side*cols,side*rows)
  r.autoClear=false
  r.setClearColor(0x000000,0)
  r.clear()
  const proof=document.createElement('canvas'), ctx=proof.getContext('2d')!
  const cell=151, row=157, n=9, header=64
  proof.width=n*cell
  const families=[...new Set(specimens.map(s=>s.group))]
  const count=families.map(group=>specimens.filter(s=>s.group===group).length)
  const heights=count.map(total=>Math.ceil(total/n)*row+header)
  proof.height=heights.reduce((a,b)=>a+b,0)
  ctx.fillStyle='#F9F4E6'
  ctx.fillRect(0,0,proof.width,proof.height)
  ctx.fillStyle='#2e3a5c'
  ctx.font='13px sans-serif'
  ctx.textAlign='center'
  for(const s of specimens) {
    const mesh=new T.Mesh(s.mesh,mat)
    scene.add(mesh)
    const a=s.model==='swallowtail'?1.36:s.size.y<.52?.54:.27
    camera.position.set(1.11,3.8*a,3.45)
    camera.lookAt(0,0,0)
    camera.updateMatrixWorld()
    const bbox=new T.Box3()
    const p=new T.Vector3(), points=mesh.geometry.getAttribute('position')
    for(let i=0;i<points.count;i++) {
      bbox.expandByPoint(p.fromBufferAttribute(points,i).applyMatrix4(camera.matrixWorldInverse))
    }
    const size=bbox.getSize(p)
    const w=Math.max(size.x,size.y)*.563
    bbox.getCenter(p)
    camera.left=p.x-w
    camera.right=p.x+w
    camera.bottom=p.y-w
    camera.top=p.y+w
    camera.updateProjectionMatrix()
    const x=(s.index-skip)%cols,y=Math.floor((s.index-skip)/cols)
    r.setViewport(x*side,(rows-1-y)*side,side,side)
    r.render(scene,camera)
    scene.remove(mesh)
    if(s.group==='tier')mesh.geometry.dispose()
  }
  const {groups}=await import('../src/nature/models')
  for(const s of specimens) {
    const x=(s.index-skip)%cols,y=Math.floor((s.index-skip)/cols)
    const section=families.indexOf(s.group)
    const local=s.index-skip-count.slice(0,section).reduce((a,b)=>a+b,0)
    const left=local%n*cell, top=Math.floor(local/n)*row+header+heights.slice(0,section).reduce((a,b)=>a+b,0)
    if(local===0){
      ctx.fillStyle=section%2===0?'#dae7d6':'#f9dfae'
      ctx.fillRect(0,top-header,proof.width,header)
      ctx.fillStyle='#2e3a5c'
      ctx.font='bold 24px serif'
      ctx.fillText('Marea   ·   '+groups[s.group],proof.width*.5,top-23)
    }
    ctx.drawImage(r.domElement,x*side,y*side,side,side,left+18,top+3,cell-36,cell-36)
    ctx.font='bold 12px sans-serif'
    ctx.fillStyle='#2e3a5c'
    ctx.fillText(s.id+'   '+s.title,left+cell/2,top+130,cell-12)
    ctx.font='11px sans-serif'
    ctx.fillStyle='#44705e'
    ctx.fillText(s.source==='marea'?'MAREA':s.source,left+cell/2,top+145,cell-12)
  }
  return {
    webp:r.domElement.toDataURL('image/webp',.94),
    proof:proof.toDataURL('image/png'),
    counts:specimens.filter(s=>s.source==='marea').map(s=>[s.model,s.triangles])
  }
}
