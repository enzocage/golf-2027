import * as T from 'three'
import { type Engine, type Hole } from '../engine'
import { Patches, type Cell } from './patches'
import type { Reef } from './cliffs'
import { shoals } from './islet'
import { TAU, random } from './geometry'
import type { Sun } from './sun'

// A small field of signed coastline distances, sampled once from Blood and
// used solely for shoals and animated foam. It also covers the isolated green.
export function shoreline(e: Engine,h: Hole,reefs:Reef[]) {
  const width=360, height=Math.ceil(h.length+190)
  const coast=shoals(h.n,h.length)
  const values = new Uint8Array(width*height)
  for (let z=0; z<height; z++) for (let x=0; x<width; x++) {
    const d=Math.max(e.land(h.n,x-179.5,z-69.5).inland,coast(x-179.5,z-69.5))
    values[z*width+x] = Math.round(T.MathUtils.clamp((4-d)*6,0,255))
  }
  // A second channel carries an independent distance to the submerged
  // footprint. Leave the passage through each arch clear. Restrict each
  // stamp to its immediate vicinity, even on the longest holes.
  const data=new Uint8Array(width*height*2)
  for(let i=0;i<values.length;i++){
    data[2*i]=values[i]
    data[2*i+1]=255
  }
  for(const {x,z,r,d,angle} of reefs){
    const c=Math.cos(angle),s=Math.sin(angle)
    const px=x+179.5,pz=z+69.5,span=Math.max(r,d)+6
    for(let j=Math.max(0,Math.floor(pz-span));j<height&&j<pz+span;j++)
      for(let i=Math.max(0,Math.floor(px-span));i<width&&i<px+span;i++){
        const u=(i-px)*c+(j-pz)*s,w=(j-pz)*c-(i-px)*s
        const dist=(Math.sqrt(u*u/(r*r)+w*w/(d*d))-1)*Math.min(r,d)
        const id=(j*width+i)*2+1
        data[id]=Math.min(data[id],Math.max(0,Math.round((dist+1)*40)))
      }
  }
  const map=new T.DataTexture(data,width,height,T.RGFormat)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// The same phase function drives the water surface and the whitecaps.
// Directions are in course coordinates (Three.js mirrors the z axis later).
const swell=`
  uniform float t;
  uniform vec2 breeze,offset;
  uniform float travel;
  float turbulence(){return min(1.0,length(breeze)/22.);}
  float waves(vec2 uv) {
    vec2 p=uv-vec2(.17,.18)*t-offset*.061;
    float a=sin(dot(p,vec2(.34,.26))-.69*t+.36*sin(p.y*.24));
    float b=cos(dot(p,vec2(-.21,.53))-.87*t);
    float c=sin(dot(uv,vec2(.143,-.107))+.46*t);
    float storm=turbulence();
    float d=cos(dot(p,vec2(.84,-.43))-t*1.77-.032*travel);
    return .09+(.61+2.36*storm)*(.091*a+.068*b+.108*c+.045*a*a)+.106*storm*d;
  }`
type Tide={ t:{value:number}, breeze:{value:T.Vector2},offset:{value:T.Vector2}, travel:{value:number} }

// Thin faceted ridges, split into a leading lip and a trail of broken foam.
// Each piece rolls up, fans out and flattens back into the water. Their tips
// taper at different times and lengths so the crests never form a grid.
function whitecaps(e:Engine,h:Hole,clock:Tide,patches:Patches[]){
  const cells:Cell[]=[]
  const pos:number[]=[],attr:number[]=[],shape:number[]=[]
  const rng=random(12995+h.n)
  for(let i=0;i<h.length*2.7+550;i++){
    const x=rng(-185,185), z=rng(-88,h.length+116)
    const land=e.land(h.n,x,z)
    if(land.inland>-4)continue
    const near=land.inland>-23
    const angle=near?Math.atan2(e.land(h.n,x,z+2).inland-land.inland,e.land(h.n,x+2,z).inland-land.inland):
      -.87
    const yaw=angle+rng(-.46,.46)
    const scale=rng(.49,1.19)*(near?.81:1)
    const phase=rng(0,TAU),speed=rng(.58,1.06)
    const stretch=rng(2.4,6.6)*scale,crest=rng(.15,.43)*scale
    const vtx=(i:number,j:number)=>{
      const s=i/5-1
      const taper=Math.max(0,1-s*s)
      const u=stretch*s
      const v=stretch*(.21*taper+.022*Math.sin(phase*4+i*3.1))+(j-1)*scale*(j===2?.36:.71)*taper
      const y=j===1?taper*crest*(.83+.28*Math.sin(i*1.78+phase)):-.11
      pos.push(x,y,z)
      attr.push(u,v,yaw,phase)
      shape.push(speed,s,j,near?-scale:scale)
    }
    // Share 33 vertices between all 40 faces of a crest.
    const start=pos.length/3,ids:number[]=[]
    for(let i=0;i<=10;i++)for(let j=0;j<=2;j++)vtx(i,j)
    for(let i=0;i<10;i++)for(let j=0;j<2;j++){
      const a=start+i*3+j
      ids.push(a,a+3,a+1,a+4,a+1,a+3)
    }
    const half=stretch*1.63+scale*5.7
    cells.push({
      bounds:new T.Box3(new T.Vector3(x-half,-2,z-half),new T.Vector3(x+half,3,z+half)),
      ids,visible:false,
      // Conservative bounds of the shader discard. Storm is normalized.
      awake(t,storm,travel,eye){
        if((x-eye.x)**2+(z-eye.z)**2>(284+half)**2)return false
        const base=.25-.73*storm
        return Math.sin(t*speed+phase+travel*.031)>base+(.97-base)*.271
      }
    })
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('arc',new T.Float32BufferAttribute(attr,4))
  geo.setAttribute('profile',new T.Float32BufferAttribute(shape,4))
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{...clock},
    vertexShader:swell+`
      attribute vec4 arc,profile;
      varying vec3 crest;
      varying float mist;
      void main(){
        float storm=turbulence();
        float phase=t*profile.x+arc.w+travel*.031;
        float power=smoothstep(.25-.73*storm,.97,sin(phase));
        vec2 dir=vec2(cos(arc.z),sin(arc.z));
        if(profile.w>0.&&storm>.01){
          float r=arc.z+.87;
          vec2 gust=breeze/max(.01,length(breeze));
          dir=mix(dir,mat2(cos(r),-sin(r),sin(r),cos(r))*gust,smoothstep(.01,.21,storm));
        }
        vec2 uv=position.xz+dir*(arc.y-cos(phase)*abs(profile.w)*(1.37+storm*2.36))+
          vec2(dir.y,-dir.x)*arc.x*(.48+.56*power+.52*storm);
        float height=waves(uv)+position.y*power*(.66+storm*1.57)-.47*(1.-power);
        vec3 p=vec3(uv.x,height,uv.y);
        mist=smoothstep(152.,290.,length(cameraPosition-vec3(p.x,p.y,-p.z)));
        crest=vec3(profile.y,profile.z,power);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 crest;
      varying float mist;
      void main(){
        if(crest.z<.27||mist>.88)discard;
        float tip=smoothstep(.14,1.12,crest.y);
        float facets=floor((crest.x+1.)*5.1);
        float spar=sin(facets*3.1)*.067;
        vec3 c=mix(vec3(.124,.69,.72),vec3(.93,1.,.945),clamp(tip+spar,0.,1.));
        c=mix(c,vec3(.21,.62,.75),mist);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  patches.push(new Patches(mesh,cells))
  return mesh
}

export function sea(e: Engine, h: Hole, sun: Sun,patches:Patches[],reefs:Reef[]) {
  const pal=sun.pal
  const side=168
  const rows=h.length>360?196:154
  const surface=new T.PlaneGeometry(2600,2600,side,rows)
  surface.rotateX(-Math.PI/2)
  const pos=surface.getAttribute('position')
  const rng=random(2638)
  for(let i=0;i<pos.count;i++) {
    // Around two metres per facet near the player. Long, low hills to the horizon.
    const u=pos.getX(i)/1300,v=pos.getZ(i)/1300
    const x=u*(137+1163*u*u*u*u),z=v*(h.length*.55+58+(1242-h.length*.55)*v**6)
    pos.setXYZ(i,x+rng(-.48,.48),.06,z+rng(-.66,.66)+h.length*.5)
  }
  const foam=shoreline(e,h,reefs)
  const clock={t:sun.clock,breeze:{value:sun.flow},offset:{value:sun.drift},travel:sun.travel}
  const mat = new T.ShaderMaterial({
    uniforms:{
      ...clock,shore:{value:foam},size:{value:h.length+190},
      water:{value:pal.sea}, sunDir:{value:pal.sunDir}, sky:{value:pal.horizon},
      gold:{value:pal.part===3 ? 1 : 0},
    },
    vertexShader:swell+`
      varying vec3 point;
      void main() {
        point=position;
        point.y=waves(position.xz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      uniform float t,size,gold;
      uniform vec2 breeze;
      uniform vec3 water, sky, sunDir;
      uniform sampler2D shore;
      varying vec3 point;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float cell(vec2 p){
        vec2 grid=floor(p);
        return hash(grid+step(1.,fract(p.x)+fract(p.y))*.27);
      }
      void main() {
        vec3 p=vec3(point.x,point.y,-point.z);
        vec3 v=normalize(cameraPosition-p);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        if(n.y<0.) n=-n;
        vec2 uv=point.xz;
        vec2 st=(uv+vec2(180.,70.))/vec2(360.,size);
        vec2 coast=texture2D(shore,st).rg;
        float d=coast.r*42.5-4.;
        float reef=coast.g*6.375-1.;
        if(any(lessThan(st,vec2(.001)))||any(greaterThan(st,vec2(.999)))) {d=42.;reef=42.;}
        float dist=distance(cameraPosition,p);
        float shallow=1.-smoothstep(1.1,28.,d+1.6*sin(.071*uv.y-.18*t));
        float facet=dot(n,normalize(vec3(.64,.5,.5)));
        vec3 deep=water*vec3(.31,.60,.90);
        vec3 light=mix(vec3(.061,.925,.705),vec3(.51,.73,.695),gold);
        vec3 color=mix(deep,water,.135+.48*clamp(v.y*2.,0.,1.));
        color=mix(color,light,.77*shallow);
        color*=1.+(facet-.52)*1.24+.19*(point.y-.08);
        float rise=sin(t*1.06+.19*uv.x+.29*uv.y+.54*sin(uv.y*.76));
        float fizz=cell(uv*vec2(1.68,1.14)+vec2(.16*t,.23*sin(t)));
        float surge=min(1.,length(breeze)/22.);
        float runup=d-(.44+.85*surge)*rise+sin(uv.y*1.9+t+sin(uv.x))*.17;
        float lip=1.-smoothstep(.77,1.29,runup+fizz*.49);
        float lace=1.-smoothstep(.13,.41,abs(runup-1.6+fizz*.43));
        float pulse=sin(d*1.42+t*1.19+sin(.22*uv.x+.44*uv.y)*.61);
        float foam=(1.-smoothstep(.5,5.6+6.2*surge,d))*smoothstep(.87,1.43,pulse+fizz*.74);
        float breaker=clamp(lip+lace*step(.23,fizz)+foam*.92+.76*smoothstep(.42,.88,point.y)*surge*step(.36,fizz),0.,1.);
        float curl=reef-(.31+.46*surge)*rise+.31*fizz+.13*sin(uv.y*3.4+uv.x-t);
        float wash=1.-smoothstep(.26,.86,curl);
        float spray=(1.-smoothstep(.09,.39,abs(curl-1.09-.21*rise)))*step(.51,fizz);
        color*=1.-.19*(1.-smoothstep(.51,2.65,reef));
        breaker=max(breaker,max(wash,spray)*(.69+.26*fizz));
        color=mix(color,vec3(.87,1.,.975),breaker*.94);

        // Tapered kites of light ride the sun path. An opacity envelope
        // controls each flash, avoiding random jumps on successive frames.
        vec3 halfV=normalize(sunDir+v);
        float gleam=pow(max(0.,dot(n,halfV)),158.);
        vec2 tile=uv*vec2(.42,1.46)+vec2(.083*t+.4*sin(uv.y*.73),.16*t+.34*sin(uv.x*.67+uv.y));
        float seed=hash(floor(tile));
        vec2 del=abs(fract(tile)-.5);
        float star=smoothstep(.926,.985,seed)*(1.-smoothstep(.32,.54,del.x+del.y*2.6));
        star*=smoothstep(-.38,.84,sin(seed*458.+t*(1.3+seed*1.8)))*(1.-smoothstep(126.,273.,dist));
        color+=vec3(1.,.927,.67)*(gleam*.87+star*(.84+.89*gleam));
        color=mix(color,sky,.66*smoothstep(340.,1420.,dist));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
  const ocean=new T.Mesh(surface,mat)
  patches.push(Patches.grid(ocean,9,side+1))
  ocean.add(whitecaps(e,h,clock,patches))
  return ocean
}
