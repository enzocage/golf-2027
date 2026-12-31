import * as T from 'three'
import { Batch, TAU, random, tint, v } from './geometry'
import type { Sun } from './sun'

export function sky(sun: Sun) {
  const globe = new T.SphereGeometry(1600,48,32)
  const pal=sun.pal
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite:false,
    uniforms: {
      zenith: {value:pal.sky.clone().lerp(new T.Color(0x298ed2),.78)}, horizon: {value:pal.horizon},
      sunDir: {value:pal.sunDir}, sky: {value:pal.sky}, sunset:{value:pal.part===3 ? 1 : 0},
    },
    vertexShader:`
    varying vec3 dir;
    void main() {
      dir=position;
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
    }`,
    fragmentShader:`
    varying vec3 dir;
    uniform vec3 zenith, horizon, sky, sunDir;
    uniform float sunset;
    void main(){
      vec3 ray=normalize(dir);
      float y=max(0.,ray.y);
      vec3 color=mix(horizon,sky,smoothstep(-.035,.13,y));
      color=mix(color,zenith,smoothstep(.04,.44,y));
      float dist=length(sunDir-ray);
      vec3 halo=mix(vec3(1.,.89,.59),vec3(1.,.57,.22),sunset);
      color=mix(color,halo,.33*exp(-dist*5.7));
      color+=halo*(.32*exp(-dist*16.)+.09*(1.-smoothstep(.085,.091,dist)));
      color=mix(color,vec3(1.,.98,.83),1.-smoothstep(.032,.034,dist));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
  })
  const dome=new T.Mesh(globe,mat)
  dome.frustumCulled=false
  dome.renderOrder=-5
  return dome
}

// Grouped, squashed icosahedra. Upper lobes stay sunlit, lower ones take
// lilac from the sky. All vertices breathe with the island clock.
export function clouds(sun: Sun) {
  const rng = random(3517)
  const batch = new Batch()
  const pal = sun.pal
  for (let i=0; i<29; i++) {
    const t = i*TAU/29 + rng(-.08,.08)
    const span=rng(460,740), x=Math.sin(t)*span, z=Math.cos(t)*span
    const y=rng(42,121), size=rng(11,33)
    if (Math.abs(t-Math.PI*2+.48)<.15 && y>60 && pal.part===0) continue
    for (let k=0;k<11;k++) {
      const along=rng(-1,1)
      const r=size*rng(.45,1.14)*(1.1-.48*Math.abs(along))
      const dx=along*size*2.35
      batch.blob(x+dx*Math.cos(t),y+r*.6-3,z-dx*Math.sin(t)+rng(-.55,.55)*size,
        r*1.52,r*rng(.7,1.24),r*1.21,0xffffff,k%3===0?2:1,0,0,0)
    }
  }
  const material = new T.ShaderMaterial({
    uniforms:{ time:sun.clock, tint:{value:pal.shadow.clone().lerp(pal.horizon,.53)},
      bright:{value:new T.Color(pal.part===3 ? 0xffe6ca : 0xfffdf6)}, key:{value:pal.lightDir} },
    vertexShader:`
      uniform float time;
      varying vec3 p;
      varying vec3 normalV;
      void main(){
        p=position;
        p.y+=sin(position.x*.033+time*.15)*1.5;
        normalV=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform vec3 tint,bright,key;
      varying vec3 p;
      varying vec3 normalV;
      void main() {
        vec3 flatN=normalize(cross(dFdx(p),dFdy(p)));
        if(dot(normalV,flatN)<0.)flatN=-flatN;
        vec3 n=normalize(mix(normalV,flatN,.65));
        float f=smoothstep(-.62,.68,dot(n,normalize(vec3(key.x*.64,.91,.27))));
        vec3 rgb=mix(tint,bright,f);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  })
  return batch.mesh(material,false,false)
}

export function coastline(n: number, length: number, sun: Sun) {
  const group = new Batch(), rocks = new Batch()
  const rng = random(121*n)
  const pal=sun.pal
  const stone=pal.stone.clone().lerp(pal.shadow,.18)
  const center=length/2
  // Leave stretches of open horizon. The far ridges have wide bases and
  // compressed blue values, so individual landforms stay behind the course.
  for(let i=0;i<18;i++) {
    const angle=i*TAU/18+rng(-.11,.11)
    const range=rng(565,800)
    const x=Math.sin(angle)*range,z=center+Math.cos(angle)*range
    if(Math.abs(x)<215 || (i+n)%5===0) continue
    const w=rng(118,263), height=w*rng(.09,.27)
    const hills=new T.Color(pal.part===3 ? 0x806b99 : 0x557fb0).lerp(pal.shadow,.11)
    const coast=new T.Color(pal.part===3 ? 0xb28995 : 0x679ea9)
    const step=18
    let a=v(),b=v(),c=v()
    for (let j=0;j<=step;j++) {
      const dx=-1+2*j/step
      const top=(1-Math.abs(dx))**.61*height*(.84+.16*Math.cos(j*.8)+rng(-.16,.21))
      const at=(d:number, y:number, offset:number) => v(
        x+Math.cos(angle)*d*w-Math.sin(angle)*offset, y,
        z-Math.sin(angle)*d*w-Math.cos(angle)*offset)
      const m=at(dx,-4,w*.35),p=at(dx+rng(-.04,.04),top*.38,w*.22),t=at(dx,top,0)
      if(j>0){
        group.quad(m,a,b,p,tint(coast,rng(.91,1.08)))
        group.quad(p,b,c,t,tint(hills,rng(.93,1.09)))
      }
      a=m;b=p;c=t
    }
  }
  // Low rocky skerries just offshore.
  for(let i=0;i<22;i++) {
    const side=i%2===0 ? -1 : 1
    const x=side*rng(126,248), z=rng(-80,length+130)
    const s=rng(3.0,12.0)
    if (Math.abs(x)<Math.abs(60)+92) continue
    rocks.blob(x,0,z,s*1.63,s,s,stone,0,.08)
    rocks.blob(x+s,0,z+s,s*.9,s*.63,s*.71,pal.stone,0,.07)
  }
  const art=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  const m=group.mesh(art,false,false)
  const position=m.geometry.getAttribute('position'),color=m.geometry.getAttribute('color')
  const base=new T.Color()
  for(let i=0;i<position.count;i++){
    const d=Math.hypot(position.getX(i),position.getZ(i)-center)
    base.fromBufferAttribute(color,i).lerp(pal.fog,Math.min(.71,d*.00076))
    color.setXYZ(i,base.r,base.g,base.b)
  }
  m.add(rocks.mesh(sun.solid,false,false))
  return m
}

export function gull(sun:Sun) {
  const bird = new T.Group()
  const b = new Batch()
  b.blob(0,0,0,.12,.115,.39,0xfffcf4)
  b.blob(0,.075,.29,.12,.105,.15,0xfffcf4)
  b.rod(v(0,.065,.37),v(0,.045,.54),.046,.01,0xffb84f)
  b.tri(v(-.14,.04,-.55),v(.14,.04,-.55),v(0,0,-.17),0xe2ebfa)
  bird.add(b.mesh(sun.solid,false))
  for (const sign of [-1,1]) {
    const wing=new Batch()
    wing.quad(v(0,0,.19),v(.56*sign,.14,.16),v(.54*sign,.14,-.095),v(0,0,-.15),0xfff9f1)
    wing.quad(v(.56*sign,.14,.16),v(.93*sign,.06,-.035),v(.96*sign,.06,-.16),v(.54*sign,.14,-.095),0xf6f7fa)
    wing.tri(v(.93*sign,.06,-.035),v(1.13*sign,0,-.25),v(.96*sign,.06,-.16),0x445576)
    bird.add(wing.mesh(sun.solid,false))
  }
  return bird
}
