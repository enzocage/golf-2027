import * as T from 'three'
import { random, TAU } from './geometry'
import type { Sun } from './sun'

/** One local volume around the player. Positions advance in world space,
 * fade at either boundary and leave a clear circle around the aiming line. */
export function airborne(sun:Sun){
  const pos:number[]=[],traits:number[]=[],centers:number[]=[],colors:number[]=[]
  const rng=random(6681)
  for(let i=0;i<136;i++){
    const seed=rng(0,TAU)
    const petal=i%3===0,leaf=i%7===0
    const radius=leaf?rng(.043,.082):petal?rng(.021,.055):rng(.009,.022)
    const paint=new T.Color(leaf?0xa9d365:petal?(i%2?0xffbead:0xfffaeb):0xffe994)
    const x=rng(-19,19),y=rng(-5,9),z=rng(-19,19)
    const drift=[seed,radius,rng(.64,1.27),leaf||petal?1:0]
    for(const [a,b] of [[-1,0],[.17,.54],[1,0],[-1,0],[1,0],[.17,-.55]]){
      pos.push(a,b,0)
      centers.push(x,y,z)
      traits.push(...drift)
      colors.push(paint.r,paint.g,paint.b)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('aCenter',new T.Float32BufferAttribute(centers,3))
  geo.setAttribute('aTint',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('aSeed',new T.Float32BufferAttribute(traits,4))
  const mat=new T.ShaderMaterial({
    uniforms:{t:sun.clock,wind:{value:sun.wind},offset:{value:sun.drift},activity:{value:1}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 aCenter,aTint;
      attribute vec4 aSeed;
      uniform float t,activity;
      uniform vec2 wind,offset;
      varying vec4 pigment;
      void main(){
        float phase=aSeed.x+t*aSeed.z;
        vec3 p=aCenter;
        vec2 drift=wind/max(.01,length(wind));
        p.xz+=offset*.39*aSeed.z+phase*vec2(.053,.025)+
          drift*.43*sin(.76*phase)+vec2(sin(phase*.79),cos(phase*.68))*.41;
        p.y-=phase*(.043+.175*aSeed.w);
        p.y+=.34*sin(phase*1.41)+.37*cos(phase*.78+aSeed.x);
        vec3 span=vec3(38.,14.,38.);
        vec3 eye=cameraPosition*vec3(1.,1.,-1.);
        vec3 delta=mod(p-eye+span*.5,span)-span*.5;
        float fade=(1.-smoothstep(.64,1.,length(delta/(span*.5))))*smoothstep(.83,2.38,length(delta));
        vec4 mv=modelViewMatrix*vec4(delta+eye,1.);
        float turn=phase*1.58+cos(phase*1.28);
        vec2 local=position.xy*vec2(1.,.72+sin(phase*3.1)*.52);
        mv.xy+=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*local*aSeed.y;
        gl_Position=projectionMatrix*mv;
        vec2 screen=gl_Position.xy/max(.01,gl_Position.w);
        float alpha=fade*activity*smoothstep(.18,.48,length(screen));
        pigment=vec4(aTint,alpha*(.73+.24*sin(phase*2.9)));
      }`,
    fragmentShader:`
      varying vec4 pigment;
      void main(){
        gl_FragColor=pigment;
        #include <colorspace_fragment>
      }`
  })
  const motes=new T.Mesh(geo,mat)
  motes.frustumCulled=false
  motes.renderOrder=1
  return motes
}
