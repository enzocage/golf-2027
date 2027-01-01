import * as T from 'three'
import { TAU, lerp, v, type Paint } from '../geometry.ts'
import { Sculpt, profile, type Vec } from '../golf/sculpt.ts'

export const cream=0xfff3d9,white=0xfffaeb,flax=0xe6ca96,caramel=0xc1743e,
  russet=0x9b4726,umber=0x57332b,coffee=0x36232b,iris=0xc77b31,pink=0xe79279
export const bell=(a:number,b=0)=>Math.exp(-a*a-b*b)
export const fibre=(q:Vec)=>Math.sin(q.x*131+q.y*233+q.z*39)*Math.sin(q.z*139-q.x*63-q.y*156)
export type Dyer=(p:Vec,t:number,a:number)=>Paint
type Row=[number,number,number,number]
/** Oval sections along the spine. Every ordinate uses the same monotone
 * curve, so a bridle, nostril or eyelid can be fitted to the actual skin. */
export function surface(rows:Row[]){
  const at=profile(rows),end=rows.length-1
  const side=(x:number,y:number)=>{
    const row=at(x)
    return row.r*Math.sqrt(Math.max(0,1-((y-row.x)/row.d)**2))
  }
  const dress=(b:Sculpt,dye:Dyer,n=32,steps=4,warp?:(p:Vec,a:number)=>void)=>{
    b.grid(n,end*steps,(u,t)=>{
      const i=Math.min(end-1,Math.floor(t*end))
      const x=lerp(rows[i][0],rows[i+1][0],t*end-i)
      const row=at(x),a=u*TAU
      const p=v(x,row.x+row.d*Math.cos(a),row.r*Math.sin(a))
      warp?.(p,a)
      return p
    },(u,t,p)=>dye(p,t,u*TAU),true,true)
  }
  return {dress,at,side}
}

// Taper in both dimensions and blend several tones from root to tip.
export function lock(b:Sculpt,root:Vec,bow:Vec,tip:Vec,width:number,c:Paint,bright:Paint,axis=v(0,0,1),aspect=.44,n=7){
  const curve=new T.QuadraticBezierCurve3(root,bow,tip)
  const base=new T.Color(c),light=new T.Color(bright)
  b.tube(t=>curve.getPoint(t),t=>width*(.63+.37*Math.sin(Math.PI*t**.68))*(1-.985*t**2),
    (u,t)=>base.clone().lerp(light,.25+.56*t+.089*Math.cos(u*TAU)),n,7,aspect,axis)
}

/** A soft grazing sheen and fine hair streaks in bind space. No texture
 * download and no swimming of the colour as the goat bends to graze. */
export function coat(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=>'brisa-coat-v1'
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vCoat;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vCoat = position;')
    shader.fragmentShader='varying vec3 vCoat;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = 1. - abs(dot(normal,normalize(vViewPosition)));
      float pitch = vCoat.y + .28*vCoat.x + .21*vCoat.z + .009*sin(25.*vCoat.x+13.*vCoat.z);
      float strand = 856.*pitch + 5.*sin(221.*pitch+64.*vCoat.x);
      float fine = 1. - smoothstep(.3, 3.1, fwidth(strand));
      float floss = .051 * fine * sin(strand + 1.3*sin(160.*vCoat.z+81.*vCoat.x));
      outgoingLight *= 1. + floss;
      outgoingLight += diffuseColor.rgb * vec3(.24,.188,.146);
      outgoingLight += (vec3(.132,.082,.043)+diffuseColor.rgb*.14)*pow(max(0.,edge),2.6);
      outgoingLight += vec3(.011,.009,.017);
      #include <opaque_fragment>
    `)
  }
  return m
}
