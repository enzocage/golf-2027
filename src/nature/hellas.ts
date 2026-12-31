import { Batch, TAU, tint, v, type Paint } from '../world/geometry.ts'
import { grain, leaf, offset, strata } from './sculpt.ts'

type Die=ReturnType<typeof grain>
type Order='doric'|'ionic'|'acanthus'
const marble=0xffedcd, ochre=0xc98951, oxide=0xac523d, bronze=0x5e9890, mist=0x6ba8b1
const honey=0xdbab7a, deep=0x61556a, shadow=0x8e7263, moss=0x738647
const stones=[0xffe6bf,0xeccba3,0xf7d7a7,0xf7dfbf,0xffedce,0xe6be97,0xe7d2bd]

// Split blocks are chamfered on all twelve edges. Give the exposed upper
// arrises different chips, so even repeated courses have an irregular line.
export function ashlar(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,
                       color:Paint,wear=.12,yaw=0) {
  const cw=Math.cos(yaw),sw=Math.sin(yaw),a=w*.5,c=d*.5
  const p=Math.min(wear,Math.min(w,h,d)*.33)
  const cut=(s:number)=>p*(.73+.26*Math.sin(x*11+y*35+z*13+s*3.47))
  const k=[cut(1),cut(2),cut(3),cut(4)]
  const ring=(inset:number,rise:number,rough:number)=>{
    const l=a-inset,t=c-inset
    const points=[[-l+k[0],-t],[l-k[1],-t],[l,-t+k[1]],[l,t-k[2]],[l-k[2],t],[-l+k[3],t],[-l,t-k[3]],[-l,-t+k[0]]]
    return points.map(([u,f],j)=>v(x+u*cw+f*sw,y+rise-cut(j+2)*rough,z+f*cw-u*sw))
  }
  const bottom=ring(.24*p,0,0),lower=ring(0,p*.34,0),upper=ring(0,h-p*.47,.49),top=ring(.59*p,h,.09)
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    b.quad(bottom[i],lower[i],lower[j],bottom[j],tint(color,.73))
    b.quad(lower[i],upper[i],upper[j],lower[j],i%2?tint(color,.88):color)
    b.quad(upper[i],top[i],top[j],upper[j],tint(color,1.08))
    b.tri(top[i],v(x,y+h,z),top[j],tint(color,1.04))
    b.tri(bottom[j],v(x,y,z),bottom[i],tint(color,.71))
  }
}
function scatter(b:Batch,rng:Die,x:number,y:number,z:number,r:number,count:number){
  for(let i=0;i<count;i++){
    const a=TAU*rng(),d=r*Math.sqrt(rng()),s=r*rng(.037,.21)
    const p=offset(v(x,y,z),a,d)
    b.blob(p.x,y+s*.27,p.z,s,s*rng(.45,.86),s*.61,tint(i%6?marble:honey,rng(.67,1)),0,.038,rng(-.45,.45))
    if(i%4===0){
      const size=rng(.11,.33)
      for(let j=0;j<6;j++){
        const end=offset(p,a+j*1.04,size*rng(.53,1.19),size*rng(.7,1.73))
        leaf(b,p,end,size*.18,j%2?moss:0xa8b74e)
      }
    }
  }
}

function tendrils(b:Batch,rng:Die,x:number,y:number,z:number,w:number,h:number){
  const tone=rng()>.3?0x4e8247:0x688d42
  for(let i=0;i<6;i++){
    const p=v(x+w*(rng()-.5),y,z+rng(-.016,.028))
    const n=3+Math.floor(rng(1,8))
    const len=h*rng(.28,1)
    for(let k=0;k<n;k++){
      const end=v(p.x+rng(-.18,.18),p.y-len/n,p.z+rng(-.016,.026))
      const size=.064+.013*(n-k)
      b.rod(p,end,.023,.02,0x89663f,4)
      b.blob(p.x,p.y,p.z,size*1.27,size*1.32,size,tint(tone,rng(.74,1.27)),0,.16,rng(-1,1))
      if((i+k)%5===0)b.blob(p.x+.088,p.y+.043,p.z+size,.083,.086,.084,i%2?0xc63c72:0xf28685,0)
      p.copy(end)
    }
  }
}

function drum(b:Batch,rng:Die,x:number,y:number,z:number,h:number,r:number,top:number,
              tone:Paint,damage=0,flute=true){
  const sides=flute?24:12
  const cut=rng(0,TAU)
  const base=[],tip=[]
  for(let j=0;j<sides;j++){
    const a=j*TAU/sides,k=flute&&j%2?.907:1
    base.push(offset(v(x,y,z),a,k*r))
    const notch=Math.max(0,Math.sin(a+cut))
    const dy=damage*(.14+.66*notch+rng(-.12,.21))
    tip.push(offset(v(x,y+h-dy,z),a,k*top))
  }
  for(let j=0;j<sides;j++){
    const k=(j+1)%sides
    b.quad(base[j],tip[j],tip[k],base[k],tint(tone,flute&&j%2?.84:1))
    b.tri(tip[j],v(x,y+h-damage*.51,z),tip[k],tint(tone,damage?.8:1))
    b.tri(base[k],v(x,y,z),base[j],tint(tone,.81))
  }
}

function capital(b:Batch,x:number,y:number,z:number,r:number,order:Order){
  const disc=(rise:number,thick:number,size:number,end:number,color:Paint)=>
    b.post(x,y+rise*r,z,thick*r,r*size,r*end,color,16)
  disc(0,.1,1,1.05,honey)
  disc(.1,.09,1,1,marble)
  disc(.19,.084,1.06,1.02,marble)
  disc(.27,.29,1,order==='doric'?1.34:1.16,marble)
  if(order==='doric')disc(.54,.18,1.33,1.39,0xedd7b0)
  else if(order==='ionic'){
    for(const sign of [-1,1]){
      const dx=x+sign*1.06*r,dy=y+.433*r
      b.rod(v(dx,dy,z-1.11*r),v(dx,dy,z+1.11*r),.464*r,.464*r,0xfce6be,14)
      for(const front of [-1,1]){
        const face=z+front*1.12*r
        b.rod(v(dx,dy,face),v(dx,dy,face+front*.025*r),.363*r,.34*r,honey,14)
        const scroll=(i:number)=>{
          const a=TAU*i/12,reach=(.42-.017*i)*r
          return v(dx+sign*reach*Math.sin(a),dy+reach*Math.cos(a),face+front*.059*r)
        }
        for(let k=0;k<19;k++)b.rod(scroll(k),scroll(k+1),.064*r,.059*r,marble,4)
      }
    }
    ashlar(b,x,y+.55*r,z,2.2*r,.18*r,2.16*r,marble,.041)
  }else{
    disc(.52,.3,1.12,1.35,0xfbdeb0)
    for(let k=0;k<16;k++){
      const a=k*TAU/16,p=v(x,y-.4*r,z)
      const foot=offset(p,a,r*.89)
      const elbow=offset(p,a,r*1.26,r*.52)
      const end=offset(p,a,r*(k%2?1.46:1.29),r*(k%2?.94:.67))
      const tip=offset(end,a,r*.14,-.11*r)
      b.rod(foot,elbow,.083*r,.16*r,0xebc99e,5)
      b.rod(elbow,end,.159*r,.09*r,marble,5)
      b.rod(end,tip,.11*r,.077*r,marble,5)
      for(const side of [-1,1])leaf(b,foot,offset(end,a+side*1.57,.14*r,-.07*r),r*.146,marble)
    }
  }
  ashlar(b,x,y+.7*r,z,r*3.23,r*.32,r*2.85,marble,.065)
}

function col(b:Batch,rng:Die,x:number,y:number,z:number,h:number,r:number,
             order:Order='doric',fracture=0){
  const foot=r*.54
  ashlar(b,x,y,z,2.77*r,.24*r,2.7*r,0xecd0af,.076)
  b.post(x,y+.22*r,z,r*.166,1.28*r,1.3*r,marble,14)
  b.post(x,y+.37*r,z,r*.19,1.24*r,r,0xfce0b7,14)
  const segments=Math.max(1,Math.round(h/(2.35*r))),top=r*.855
  const segment=(h-foot-(fracture?0:top))/segments
  const radius=(i:number)=>r*(1-.18*i/segments+.033*Math.sin(i/segments*Math.PI))
  for(let i=0;i<segments;i++){
    const tone=tint(i%3===0?0xffe9c2:marble,rng(.85,1.07))
    drum(b,rng,x,y+foot+i*segment,z,segment*.991,radius(i),radius(i+1),tone,
      i===segments-1?Math.min(segment*.9,fracture):0)
  }
  if(!fracture)capital(b,x,y+h-top,z,top,order)
}
function frieze(b:Batch,x:number,y:number,z:number,w:number,d:number){
  ashlar(b,x,y,z,w,.36,d,0xfbe0b6)
  ashlar(b,x,y+.34,z,w+.14,.12,d+.12,marble,.025)
  ashlar(b,x,y+.46,z,w,.42,d,0xeccba3)
  const n=Math.max(2,Math.floor(w/.92))
  for(let i=0;i<n;i++){
    const dx=x+(i-(n-1)*.5)*w/n
    for(const f of [-1,1]){
      const dz=z+f*(d*.5+.036)
      for(let j=-1;j<=1;j++){
        b.box(dx+j*.097,y+.664,dz,.085,.393,.068,i%3===0?0x9aa9a2:0xb1a48e)
        b.post(dx+j*.097,y+.292,dz,.085,.032,.029,marble,5)
      }
    }
  }
  ashlar(b,x,y+.85,z,w+.39,.21,d+.27,marble,.044)
}

// Stepped angular gable, with sections knocked out of the pediment.
function pediment(b:Batch,x:number,y:number,z:number,w:number,partial=false){
  const front=(dx:number,dy:number,f:number)=>v(x+dx,y+dy,z+.51*f)
  for(const sign of [-1,1]){
    const len=w/2,peak=len*.354
    const n=6
    for(let i=0;i<n;i++){
      if(partial&&sign>0&&i>=2)continue
      const a=i/n,c=(i+1)/n
      const u=sign*a*len,q=sign*c*len
      for(const f of [-1,1]){
        const face=(dx:number,dy:number)=>front(dx,dy,f)
        const low=peak*(1-c), high=peak*(1-a)
        if(i<n-1)b.quad(face(u,0),face(q,0),face(q,low),face(u,high),tint(0xe4c292,.89+.073*(i%3)))
        else b.tri(face(u,0),face(q,0),face(u,high),honey)
        if(partial&&sign>0&&i===1&&f===1){
          // A fractured cross-section seals the exposed end of the gable.
          const a=v(q,y,z-.51),c=v(q,y+low,z-.51),e=v(q-.14,y+low*.5,z-.27)
          const b0=v(q-.16,y,z+.51),d=v(q-.26,y+low,z+.51)
          b.tri(a,c,e,honey);b.tri(e,c,d,0xc0a480);b.tri(b0,e,d,0xe1b789);b.tri(a,e,b0,honey)
        }
        if(i===2)b.blob(x+u,y+.43,z+.51*f,.276,.269,.121,0xd3a65c,1,.118)
      }
      b.box(x+.5*(u+q),y+peak*(1-(a+c)*.5)+.07,z,len*1.065/n,.143,1.31,marble,0,-sign*.34)
      b.box(x+.5*(u+q),y+peak*(1-(a+c)*.5)+.183,z,len*1.068/n,.096,1.13,oxide,0,-sign*.34)
    }
  }
  b.blob(x,y+w*.177+.32,z,.29,.41,.26,marble,0,.081)
}

function lion(b:Batch,x:number,y:number,z:number,r:number){
  const part=(a:number,h:number,d:number,w:number,k:number,l:number,c:Paint,tilt=0)=>
    b.blob(x+a*r,y+h*r,z+d*r,w*r,k*r,l*r,c,0,.16,tilt)
  part(0,.69,0,.54,.73,.68,honey)
  part(0,1.32,.11,.52,.56,.48,0xc39c73)
  part(0,1.55,.29,.43,.464,.42,marble)
  part(0,1.42,.65,.27,.198,.214,0xf2d5ac)
  part(0,1.5,.83,.116,.084,.093,shadow)
  for(const sign of [-1,1]){
    part(.34*sign,1.83,.14,.132,.193,.11,honey,-.49*sign)
    part(.18*sign,1.63,.66,.051,.056,.055,shadow)
    part(.3*sign,.56,.4,.18,.61,.164,0xf6d8a6,.108*sign)
    part(.282*sign,.113,.52,.21,.115,.26,marble)
    part(.38*sign,.37,-.29,.31,.41,.376,0xf0cd9d)
    for(let j=0;j<4;j++)part(sign*(.4+j*.041),1.6-.197*j,.22,.11,.235,.19,0xe2b687,-sign*.29)
  }
}

function kore(b:Batch,x:number,y:number,z:number,r:number){
  const a=new Batch()
  const veil=0xd6ac7d,dress=0xf5dfb9
  ashlar(a,0,0,0,1.26,.19,1.13,dress)
  strata(a,[[v(0,.18),.48,.46,honey],[v(.03,.41),.51,.39,dress],[v(-.08,1.64),.33,.26,dress],
    [v(.07,2.1),.382,.28,dress],[v(.11,2.48),.269,.23,marble],[v(0,2.92),.417,.28,marble],
    [v(0,3.04),.47,.177,dress],[v(0,3.16),.172,.163,dress]],12,.03,.067)
  for(let i=-3;i<=3;i++){
    const x=i*.124
    const centre=v(.08+x*.75,2,.271-Math.abs(x)*.25)
    a.rod(v(x,.27,.391-Math.abs(x)*.41),centre,.066,.049,i%2===0?0xf9ebcc:0xe9c9a6,5)
    a.rod(centre,v(.12,.2*i+2.32,.215),.041,.033,dress,4)
  }
  a.blob(0,3.42,-.146,.352,.47,.33,veil,1,.23)
  a.blob(0,3.45,.05,.281,.37,.277,marble,1,.12)
  a.blob(0,3.421,.298,.05,.099,.063,honey,0)
  a.blob(0,3.14,-.27,.33,.79,.232,veil,0,.08)
  for(const s of [-1,1]){
    a.blob(.141*s,3.507,.29,.076,.027,.039,honey,0)
    a.blob(.29*s,3.37,.11,.082,.39,.14,veil,1,.1,.132*s)
    a.rod(v(s*.391,3.02,0),v(s*.503,2.39,.075),.14,.093,dress,8)
    a.rod(v(s*.503,2.39,.075),v(s*.361,1.97,.18),.11,.082,dress,7)
    a.blob(s*.36,1.95,.18,.092,.146,.1,dress,0,.2)
  }
  a.post(0,3.73,0,.274,.318,.476,marble,12)
  ashlar(a,0,3.98,0,1.15,.164,1.16,dress,.065)
  b.add(a,v(x,y,z),0,r)
}

function urn(b:Batch,x:number,y:number,z:number,s:number,smashed=false){
  const rows=[[0,.29,deep],[.09,.34,oxide],[.18,.19,deep],[.27,.24,ochre],[.42,.33,deep],
    [.76,.48,oxide],[.88,.5,deep],[.92,.516,ochre],[1.14,.51,deep],[1.19,.47,ochre],
    [1.32,.34,oxide],[1.37,.21,deep],[1.62,.21,oxide],[1.66,.251,deep],[1.72,.27,deep],
    [1.72,.187,ochre],[1.41,.173,shadow],[1.11,.4,deep]]
  const a=new Batch()
  for(let i=0;i<16;i++){
    const point=(k:number,j:number,inset=0)=>offset(v(0,rows[k][0],0),j*TAU/16,rows[k][1]-inset)
    const n=smashed?4+(i*3)%5:rows.length
    for(let k=1;k<n;k++){
      a.quad(point(k-1,i),point(k,i),point(k,i+1),point(k-1,i+1),rows[k][2])
      if(smashed&&k===n-1)a.quad(point(k,i),point(k,i,.051),point(k,i+1,.051),point(k,i+1),ochre)
    }
    if(!smashed){
      a.tri(point(17,i),v(0,1.03,0),point(17,i+1),deep)
      const t=TAU*(i+.5)/16
      const base=offset(v(0,1.03,0),t,.508)
      a.blob(base.x,base.y,base.z,.042,.083,.045,ochre,0,.13,.43)
    }
  }
  if(!smashed)for(const d of [-1,1]){
    const path=[v(.17*d,1.58),v(.39*d,1.55),v(.51*d,1.43),v(.5*d,1.31),v(.4*d,1.18)]
    for(let k=1;k<path.length;k++)a.rod(path[k-1],path[k],.064,.074,deep,6)
  }
  b.add(a,v(x,y,z),.14,s)
}
function tileWork(b:Batch,rng:Die,y:number){
  // Pebble mosaic of two dolphins. Leave the broken corner unfilled.
  const bits=[
    '      11   ',
    '    1112   ',
    '  1111111  ',
    ' 111111111 ',
    '11112110111',
    '11  12  222',
    '1   2      ',
    '1          ',
    '11         ',
    '111        ',
    '1 1        ',
  ]
  const at=(i:number,j:number)=>bits[j]?.[i]
  for(let i=0;i<27;i++)for(let j=0;j<21;j++){
    if(i>22+j||i*i+(20-j)**2<rng(2,22)||(i>24&&j>16))continue
    const a=at(i-3,j-4)??' ',c=at(23-i,16-j)??' '
    const bit=a===' '?c:a
    const edge=Math.min(i,j,26-i,20-j)
    const pigment=edge===0?oxide:edge===1?((i+j)%3===0?ochre:deep):
      bit==='0'?marble:bit==='1'?0x365a75:bit==='2'?mist:Math.hypot(i-13,j-10)>9?0x84b9b1:marble
    b.box((i-13)*.171,y,(j-10)*.171,.168,rng(.046,.065),.168,tint(pigment,rng(.86,1.08)),rng(-.035,.035))
  }
}

function tholos(b:Batch,rng:Die,y:number){
  const count=10
  for(let j=0;j<count;j++){
    const a=j*TAU/count,p=offset(v(0,y),a,3.54)
    col(b,rng,p.x,y,p.z,j===0?3.16:j===1?2.36:j===2?1.31:j===5?4.7:6.1,.48,'doric',
      j<3||j===5?.63:0)
    if((j<6 && j!==3) || j===9)continue
    const next=offset(v(0,y),a+TAU/count,3.54)
    const mid=p.clone().lerp(next,.5)
    const turn=Math.PI*.5-(a+Math.PI/count)
    ashlar(b,mid.x,y+6.07,mid.z,2.4,.51,1.24,marble,.11,turn)
    ashlar(b,mid.x,y+6.57,mid.z,2.39,.12,1.34,honey,.06,turn)
    ashlar(b,mid.x,y+6.68,mid.z,2.32,.37,1.26,0xf6debb,.081,turn)
    ashlar(b,mid.x,y+7.03,mid.z,2.51,.19,1.41,marble,.077,turn)
    if(j===8)tendrils(b,rng,p.x,y+7.19,p.z+.59,.94,1.91)
  }
  b.post(0,y,0,.26,1.15,1.28,marble,12)
  b.post(0,y+.24,0,.97,1.09,.98,honey,12)
  b.post(0,y+1.19,0,.237,1.21,1.25,marble,12)
}

function auditorium(b:Batch,rng:Die){
  // Cut each wedge separately, leaving aisles and a crumbling edge.
  b.post(0,.01,1.91,.158,3.47,3.44,0xf0cd98,24)
  for(let i=0;i<8;i++){
    const radius=3.12+i*.68
    const count=Math.floor(10+2*i)
    const step=Math.PI/count
    for(let j=0;j<count;j++){
      if(i>4&&(j<i-4||j>count-i+2||rng()>.94))continue
      const angle=Math.PI+(j+.5)*step
      const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius+2.01
      const stair=j===Math.floor(count*.5)||j===3||j===count-4
      const y=.43*i
      const w=2*radius*Math.tan(step*.5)
      const yaw=-angle-Math.PI*.5
      b.box(x,(y+.28)*.5,z,w,y+.28,.702,0xe0bb94,yaw)
      ashlar(b,x,y+.256,z,w+.035,stair?.078:.24,.73,tint(marble,rng(.76,1.04)),.063,yaw)
      if(i===7&&j%3===0)col(b,rng,x,y+.46,z,rng(1.48,3.86),.32,'doric',j%2?.44:0)
    }
  }
  for(const s of [-1,1]){
    col(b,rng,s*3.93,.01,2.86,s===1?2.49:4.38,.38,'doric',s===1?.7:0)
    scatter(b,rng,s*5.09,.03,2.82,1.18,13)
  }
}

function ringWall(b:Batch,rng:Die,x:number,z:number,radius:number,height:number,count:number){
  const angle=TAU/count
  for(let i=0;i<height;i++){
    for(let j=0;j<count;j++){
      const a=(j+.5*(i%2))*angle
      const gap=(.5+.5*Math.sin(a-.69))*height*.56
      if(i+gap+rng(-1.06,1.13)>height)continue
      const p=offset(v(x,0,z),a,radius-i*.054)
      const w=(radius-i*.054)*2*Math.tan(angle/2)
      ashlar(b,p.x,i*.548,p.z,w,.562,.69,tint(stones[j%7],rng(.8,1)),.158,-a-Math.PI*.5)
      if(i>=height*.48&&i+gap>height-.9&&j%3===0)tendrils(b,rng,p.x,i*.548+.55,p.z+.36,.71,2)
    }
  }
}

export function hellas(name:string,b:Batch){
  const rng=grain(name)
  const stone=()=>stones[Math.floor(rng(0,stones.length))]
  function steps(w:number,d:number,n=3,h=.272,x=0,z=0){
    for(let i=0;i<n;i++){
      const l=w-i*.61,depth=d-i*.56,rows=Math.max(1,Math.floor(l/2.1))
      for(let j=0;j<rows;j++){
        const dx=(j-(rows-1)*.5)*l/rows
        ashlar(b,x+dx,h*i,z,l/rows-.012,h,depth,tint(stone(),rng(.9,1.1)),.087)
      }
    }
    return n*h
  }
  function loose(x:number,z:number,r:number,h:number,y=0,yaw=.22){
    const t=new Batch()
    drum(t,rng,0,0,0,h,r,r*.936,stone(),.31)
    for(let k=1;k<t.pos.length;k+=3){
      const dy=t.pos[k],ny=t.norm[k]
      t.pos[k]=-t.pos[k-1]
      t.pos[k-1]=dy-h*.5
      t.norm[k]=-t.norm[k-1]
      t.norm[k-1]=ny
    }
    b.add(t,v(x,y+r*.93,z),yaw)
  }

  switch(name){
    case 'doric-portico':{
      const y=steps(10,4.14)
      for(const x of [-3.34,0,3.34])col(b,rng,x,y,0,x<2?6.6:2.91,.625,'doric',x<2?0:.91)
      frieze(b,-1.69,y+6.58,0,5.61,1.51)
      tendrils(b,rng,-3.04,y+7.62,.91,1.7,2.78)
      loose(2.12,1.08,.54,1.68,y,-.24)
      scatter(b,rng,3.79,y,.42,1.03,17)
      break
    }
    case 'ionic-pair':{
      const y=steps(6.7,3.36,2)
      for(const s of [-1,1])col(b,rng,s*1.78,y,0,7.23,.503,'ionic')
      ashlar(b,0,y+7.2,0,5.32,.45,1.03,marble)
      ashlar(b,.09,y+7.64,0,5.74,.19,1.37,honey)
      ashlar(b,.72,y+7.83,0,3.78,.24,1.2,marble)
      tendrils(b,rng,1.78,y+8.08,.76,1.34,2.46)
      urn(b,-1.22,y,.63,.94)
      scatter(b,rng,1.36,y,.39,.79,15)
      break
    }
    case 'olympion':{
      const y=steps(15.7,10.06,4)
      for(let j=0;j<3;j++){
        const z=2.96-j*2.96
        for(let i=0;i<6;i++){
          if(j===1&&i>0&&i!==5)continue
          const ok=j===0?i<4||i===5:j===1?i===0:i<3
          col(b,rng,(i-2.5)*2.34,y,z,ok?7.46:rng(1.18,4.59),.59,'doric',ok?0:.7)
        }
      }
      frieze(b,-2.26,y+7.44,2.96,9.66,1.29)
      frieze(b,-3.56,y+7.44,-2.96,7.03,1.23)
      for(let i=0;i<3;i++)ashlar(b,-5.85,y+7.48+i*.34,-.03,1.42,.337,4.73,stone())
      pediment(b,0,y+8.49,2.96,14.31,true)
      ashlar(b,5.83,y+7.44,2.96,2.01,.36,1.26,honey)
      ashlar(b,5.98,y+7.8,2.96,1.64,.24,1.05,marble)
      for(let j=0;j<13;j++){
        const a=j*TAU/13
        b.blob(-1.64+.579*Math.cos(a),y+9.21+.53*Math.sin(a),3.49,.163,.114,.095,
          j%2===0?marble:honey,0,.16,a+.72)
      }
      for(let i=0;i<5;i++){
        const u=.42+i*.47
        ashlar(b,u,y+8.45,3.54,.56,.27*(5-i),.296,stone(),.13,i*.1)
      }
      tendrils(b,rng,-5.61,y+8.48,3.76,1.96,3.54)
      tendrils(b,rng,.34,y+8.49,3.76,1.33,1.91)
      for(let i=0;i<3;i++)loose(i*1.2+.67,rng(-.83,1.42),.59,rng(1.42,2.35),y,i*.74)
      for(let i=0;i<2;i++)scatter(b,rng,i*6-2,y,0,2.57,21)
      break
    }
    case 'tholos':{
      for(let i=0;i<4;i++)b.post(0,i*.21,0,.218,5.12-.29*i,5.07-.29*i,stone(),24)
      tholos(b,rng,.837)
      scatter(b,rng,-1.69,.84,2,1.43,19)
      loose(1.42,2.16,.41,1.66,.84)
      break
    }
    case 'asklepieion':{
      const y=steps(8.76,5.27,2)
      for(let i=0;i<3;i++){
        const z=-1.24
        for(let j=0;j<5;j++)ashlar(b,(j-2)*1.21,y+i*.63,z,1.21,.627,1.01,stone())
      }
      for(const s of [-1,1]){
        col(b,rng,s*2.46,y+1.89,-1.24,3.47,.384)
        ashlar(b,s*2.34,y,.5,.53,.76,2.85,marble)
        b.post(s*1.76,y+.73,-.65,.42,.12,.17,bronze,8)
      }
      ashlar(b,0,y,1.88,5.21,.76,.411,marble)
      ashlar(b,0,y+.43,.53,4.31,.05,2.62,0x55bdb0,.015)
      frieze(b,0,y+5.33,-1.24,6.53,1.17)
      pediment(b,0,y+6.39,-1.24,6.51)
      lion(b,0,y+1.33,-.79,1.01)
      b.rod(v(0,y+2.65,.02),v(0,y+.455,.74),.05,.132,0x9be6d6,6)
      tendrils(b,rng,-2.57,y+6.39,-.54,1.68,2.4)
      urn(b,-3.36,y,.36,.78)
      break
    }
    case 'odeon':auditorium(b,rng);break
    case 'athena':{
      const y=steps(8.94,5.41,4,.29)
      for(let i=0;i<4;i++){
        const x=(i-1.5)*1.83
        if(i===3)col(b,rng,x,y,1,1.41,.4,'doric',.48)
        else kore(b,x,y,1,1.18)
        col(b,rng,x,y,-1,i===3?2.77:4.89,.38,'ionic',i===3?.6:0)
      }
      frieze(b,-.94,y+4.86,1,5.34,1.23)
      ashlar(b,-.94,y+4.91,-.44,5.49,.63,2.66,marble)
      ashlar(b,-1.29,y+5.56,-.44,4.36,.33,2.61,marble)
      tendrils(b,rng,-2.9,y+5.94,1.75,1,2.38)
      loose(2.23,-.27,.39,1.72,y,.13)
      break
    }
    case 'stoa':{
      const y=steps(18.21,5.49,3)
      for(let i=0;i<7;i++){
        const x=(i-3)*2.44
        const height=i===1?2.47:i===6?3.4:5.63
        col(b,rng,x,y,1.09,height,.43,'doric',height<5?.67:0)
        const rows=Math.floor(rng(2,8))
        for(let j=0;j<rows;j++)ashlar(b,x,y+j*.51,-1.39,2.42,.51,.83,stone())
      }
      frieze(b,1.2,y+5.6,1.09,9.16,1.17)
      ashlar(b,2.91,y+6.66,1.09,5.68,.22,1.13,marble)
      tendrils(b,rng,4.01,y+6.75,1.81,2.21,3.12)
      scatter(b,rng,-4.58,y,.13,1.57,25)
      break
    }
case 'temenos':{
      const y=steps(9.7,7.88,2)
      for(let j=0;j<7;j++){
        for(let i=0;i<6;i++)if(i+j<8||i>4&&j<5)
          ashlar(b,(2.5-i)*1.48,y+.49*j,-2.62,1.49,.491,.88,stone())
        for(let i=0;i<4;i++)if(i+j<5){
          ashlar(b,-3.69,y+j*.49,-1.34+i*1.35,.86,.491,1.34,stone())
          if(i+j<2)ashlar(b,3.69,y+j*.49,-1.34+i*1.35,.88,.491,1.34,stone())
        }
      }
      ashlar(b,.5,y,.02,3.14,.296,2.1,marble)
      ashlar(b,.5,y+.29,.02,2.68,.78,1.67,honey)
      ashlar(b,.5,y+1.06,.02,3.07,.24,1.98,marble)
      col(b,rng,-2.04,y,2.36,5.63,.43)
      col(b,rng,2.45,y,2.36,2.21,.43,'doric',.57)
      tendrils(b,rng,2.63,3.94,-2.1,1.86,2.29)
      scatter(b,rng,-1.98,y,-1.08,1.7,23)
      break
    }
    case 'lion-gate':{
      const y=steps(10,4.76)
      for(const s of [-1,1]){
        for(let i=0;i<7;i++){
          const dx=s*(2.61-.036*i)
          ashlar(b,dx,y+.641*i,0,1.91,.639,2.57,stone(),.17)
          if(i<(s===1?2:4))ashlar(b,dx+1.33*s,y+.641*i,-.063,.85,.64,2.27,stone())
        }
        ashlar(b,s*1.61,y,0,.49,4.49,2.13,honey,.123)
      }
      ashlar(b,0,y+4.46,0,7.43,.93,2.73,marble,.21)
      ashlar(b,0,y+5.38,0,6.85,.29,2.41,honey)
      lion(b,-1.52,y+5.66,0,1.13)
      lion(b,1.52,y+5.66,0,1.13)
      col(b,rng,0,y+5.66,0,2.46,.39)
      tendrils(b,rng,-2.14,y+5.45,1.41,2.45,3.14)
      scatter(b,rng,3.21,y,.43,1,16)
      break
    }
    case 'obelisk':{
      const y=steps(2.72,2.26,3,.18)
      ashlar(b,0,y,0,1.28,3.36,.51,marble,.073)
      ashlar(b,0,y+3.33,0,1.56,.19,.68,0xdec19c,.047)
      for(const d of [-1,1]){
        ashlar(b,d*.52,y+.24,.284,.11,3.03,.115,honey,.021)
        b.blob(d*.35,4.24,0,.386,.29,.26,marble,1,.1)
      }
      for(let j=0;j<9;j++){
        const a=Math.PI*j/8
        const base=v(0,4.1,.12)
        const tip=v(1.05*Math.cos(a),4.13+1.41*Math.sin(a),.11)
        b.rod(base,tip,.11,.09,honey,5)
        b.blob(tip.x,tip.y,tip.z,.091,.171,.089,marble,0,.12,a-Math.PI/2)
        leaf(b,base,tip,.093,marble)
      }
      for(let j=0;j<6;j++){
        const center=v(0,y+2.35,.322)
        const a=TAU*j/6
        b.blob(.226*Math.cos(a),center.y+.226*Math.sin(a),.295,.17,.082,.071,ochre,1,.16,a)
      }
      for(let j=0;j<8;j++){
        for(let k=0;k<6;k++)if(rng()>.13)
          b.box(-.281+k*.11,y+.52+j*.132,.261,rng(.036,.103),rng(.016,.052),.016,shadow,0,rng(-.4,.4))
      }
      scatter(b,rng,.61,.03,.87,.69,15)
      break
    }
    case 'heroon':{
      const y=steps(6.32,5.87,4)
      for(const dx of [-1,1])for(const dz of [-1,1]){
        col(b,rng,dx*1.73,y,dz*1.54,4.63,.424,'ionic')
      }
      ashlar(b,0,y+4.61,0,4.94,.39,4.52,marble)
      ashlar(b,.036,y+5,0,5.13,.21,4.61,honey)
      for(const s of [-1,1]){
        pediment(b,0,y+5.21,s*1.67,5.21,s===-1)
        for(let i=0;i<9;i++){
          if(i===2&&s>0)continue
          b.box(1.31*s,y+5.83,(i-4)*.514,2.85,.25,.5,tint(oxide,rng(.92,1.37)),0,-s*.34)
        }
      }
      ashlar(b,0,y,0,2.63,.28,1.29,honey)
      ashlar(b,0,y+.275,0,2.42,.84,1.07,marble)
      ashlar(b,.066,y+1.12,-.07,2.67,.24,1.26,honey)
      urn(b,.51,y+1.36,0,.64)
      urn(b,-.43,y+1.36,.19,.46,true)
      tendrils(b,rng,1.92,y+5.26,2.44,1.13,2.74)
      break
    }
    case 'altar':{
      const y=steps(4.93,3.88,2)
      ashlar(b,0,y,0,3.33,.27,2.32,marble)
      ashlar(b,0,y+.26,0,2.96,1.54,1.91,0xe5bc91)
      ashlar(b,0,y+1.77,0,3.17,.16,2.12,honey)
      ashlar(b,0,y+1.93,0,3.48,.26,2.41,marble)
      b.post(0,y+2.18,0,.18,.89,1.08,ochre,14)
      b.post(0,y+2.34,0,.16,1.1,1.08,marble,14)
      b.post(0,y+2.47,0,.046,.91,.92,shadow,14)
      for(let j=-1;j<2;j++)for(const d of [-1,1]){
        const mid=v(j*.87,y+1.08,d*.97)
        for(let k=0;k<8;k++){
          const a=k*TAU/8
          b.blob(mid.x+.29*Math.cos(a),mid.y+.29*Math.sin(a),mid.z,.141,.081,.079,marble,0,.17,a)
        }
        b.blob(mid.x,mid.y,mid.z,.16,.17,.099,honey,1,.17)
      }
      for(let j=0;j<9;j++)b.blob(rng(-.61,.62),y+2.53,rng(-.56,.53),.172,.108,.174,tint(shadow,rng(.66,1.2)),0)
      tendrils(b,rng,-1.26,y+2.21,1.22,.84,1.38)
      break
    }
    case 'kiln':{
      const y=steps(4.91,3.55,2,.19)
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)
        if(j+i<4)ashlar(b,-1.28+i*1.3,y+j*.48,-1.1,1.28,.481,.7,stone())
      urn(b,-1.21,y,-.09,1.07);urn(b,.04,y,-.016,1.26)
      urn(b,1.36,y,-.17,.93,true);urn(b,.91,y,.84,.53)
      urn(b,-.96,y,.91,.61,true)
      scatter(b,rng,-.05,y,.83,.63,16)
      break
    }
    case 'mosaic':{
      const y=steps(5.41,4.41,2,.12)
      tileWork(b,rng,y)
      col(b,rng,-2.12,y,-1.33,1.72,.321,'doric',.46)
      scatter(b,rng,-2.01,y,-.75,.68,13)
      scatter(b,rng,1.93,y,1.52,.62,8)
      break
    }
    case 'quarry':{
      col(b,rng,-2.84,.01,-.21,2.81,.81,'doric',.83)
      loose(.26,.64,.78,3.73,0,-.12)
      loose(1.23,-1.04,.73,3.13,0,.23)
      loose(2.91,1.02,.66,1.36,0,-.2)
      loose(-.15,-.03,.58,2.03,1.23,-.33)
      scatter(b,rng,-1.57,.013,.88,1.74,32)
      break
    }
    case 'capital':{
      const y=steps(3.21,3.08,2,.26)
      drum(b,rng,0,y,0,1.74,.866,.78,marble)
      capital(b,0,y+1.63,0,.84,'acanthus')
      tendrils(b,rng,-.67,y+2.52,1.22,.88,1.51)
      scatter(b,rng,.83,.11,1.19,.7,12)
      break
    }
case 'agora':{
      for(let i=0;i<3;i++)b.post(0,i*.22,0,.24,2.95-i*.29,2.91-i*.29,stone(),16)
      const y=.66
      for(let i=0;i<14;i++){
        const a=i*TAU/14
        const x=1.93*Math.cos(a),z=1.93*Math.sin(a)
        ashlar(b,x,y,z,.92,.72,.44,stone(),.07,-a-Math.PI*.5)
        ashlar(b,x,y+.71,z,.943,.217,.59,marble,.047,-a-Math.PI*.5)
      }
      b.post(0,y+.34,0,.06,1.81,1.81,0x68bcb4,20)
      b.post(0,y,0,1.44,.52,.33,honey,12)
      b.post(0,y+1.4,0,.34,.51,1.29,marble,16)
      b.post(0,y+1.71,0,.21,1.3,1.318,0xefd4a8,16)
      b.post(0,y+1.924,0,.045,1.15,1.15,0x6bb4b6,16)
      b.post(0,y+1.89,0,.58,.35,.3,bronze)
      b.blob(0,y+2.65,0,.37,.45,.37,bronze,1,.28)
      urn(b,.83,y,2.22,.55)
      urn(b,-1.03,y,2,.61,true)
      break
    }
    case 'watch':{
      ringWall(b,rng,0,0,3.54,16,15)
      for(let i=0;i<5;i++){
        const p=offset(v(),i*1.04+1,3.48)
        scatter(b,rng,p.x,.03,p.z,1.55,20)
      }
      for(let i=0;i<10;i++){
        const a=i*.417+.21
        const p=offset(v(),a,2.24)
        ashlar(b,p.x,i*.34,p.z,1.61,.39,1.13,stone(),.13,-a)
        if(i%3===0)b.post(p.x,0,p.z,i*.34+.13,.45,.387,honey,6)
      }
      break
    }
    case 'harbor-steps':{
      for(let j=0;j<10;j++){
        const z=4.5-j
        for(let i=-2;i<=2;i++){
          if(i===2&&j>=5&&j<9||i===-2&&j===3)continue
          const x=i*1.63
          const rise=.46*j
          if(j)b.box(x,rise*.5,z,1.62,rise,.98,tint(honey,.96))
          ashlar(b,x,rise,z,1.62,.45,1.04,stone(),.134)
        }
      }
      col(b,rng,-3.16,4.59,-4.52,4.56,.444,'ionic')
      col(b,rng,2.91,4.59,-4.52,1.76,.444,'ionic',.74)
      for(const s of [-1,1]){
        col(b,rng,s*3.23,.45,4.52,1.56,.421,'doric',.46)
        scatter(b,rng,s*3.23,.45,4.52,.62,13)
      }
      tendrils(b,rng,-3.14,4.61,-3.97,1.41,1.81)
      break
    }
    default:throw Error('Unbekannte Ruine '+name)
  }
}
/** A separate set dressing pass for the two playable antiquities. The
 * stepped seats are laid along the contours used for bank shots by Blood. */
export function theater(b:Batch,z:number,y:number,dry:(x:number,z:number)=>boolean){
  const rng=grain('theatron')
  const point=(a:number,r:number,h:number)=>{
    const dz=Math.cos(a)*r/Math.sqrt(1.15)
    return v((Math.sin(a)*r-.19*dz)/.97,y+h,z+dz)
  }
  for(let row=0;row<7;row++){
    const r=21+row*3
    const n=48+row*4
    for(let i=0;i<n;i++){
      const left=-Math.PI*.504+(i+.007)*Math.PI*1.008/n
      const right=left+Math.PI*.99/n
      const h=(row+1)*.95-.049+rng(0,.098)
      const inner=(r:number,h:number)=>point(left,r,h)
      const outer=(r:number,h:number)=>point(right,r,h)
      const c=inner(r,h),d=outer(r+3,h)
      if(!dry(c.x,c.z)||!dry(d.x,d.z))continue
      const a=i/4+row
      if(row>3&&Math.sin(a*1.51)+Math.sin(a*.84)>1.65)continue
      const tone=tint(i%4===0?0xffe6be:0xf6d8ad,rng(.69,.94))
      const face=()=>tint(tone,rng(.73,.92))
      const u=r+.11
      b.quad(inner(u,h-1.09),inner(u,h+.026),outer(u,h+.026),outer(u,h-1.09),face())
      b.quad(inner(u,h),inner(r+.42,h+.152),outer(r+.42,h+.152),outer(u,h),tone)
      b.quad(inner(r+.42,h+.152),inner(r+3.03,h+.137),outer(r+3.03,h+.137),outer(r+.42,h+.152),tone)
      for(const edge of [inner,outer])
        b.quad(edge(u,h-1.06),edge(r+.41,h+.15),edge(r+3,h+.128),edge(r+3,h-.94),face())
      if(row===6)b.quad(inner(r+3,h+.13),outer(r+3,h+.13),outer(r+3,-2.61),inner(r+3,-2.61),face())
    }
  }
  for(let i=0;i<15;i++){
    const a=(i/14-.5)*Math.PI
    const p=point(a,40,6.8)
    if(!dry(p.x,p.z)||i===3||i===8)continue
    const intact=[1,4,5,6,9,10,13].includes(i)
    col(b,rng,p.x,p.y-.16,p.z,intact?9.34:rng(2.46,7.36),1.04,'doric',intact?0:1.41)
    if(i===4||i===5||i===9){
      const other=point(a+Math.PI/14,40,6.8)
      if(!dry(other.x,other.z))continue
      const mid=p.clone().lerp(other,.5)
      const line=other.clone().sub(p)
      ashlar(b,mid.x,p.y+9.16,mid.z,line.length()+1.09,1.21,2.38,marble,.21,-Math.atan2(line.z,line.x))
      ashlar(b,mid.x,p.y+10.33,mid.z,line.length()+1.36,.41,2.7,honey,.13,-Math.atan2(line.z,line.x))
      tendrils(b,rng,p.x,p.y+10.66,p.z-1.12,2.12,4.71)
    }
  }
}

export function cistern(b:Batch,x:number,z:number,y:number){
  const rng=grain('nymphaion')
  const point=(a:number)=>v(x+Math.sin(a)*12.81,0,z+Math.cos(a)*16)
  for(let i=0;i<32;i++){
    const a=i*TAU/32
    const p=point(a),next=point(a+TAU/32)
    const mid=p.clone().lerp(next,.5),line=next.clone().sub(p)
    const turn=-Math.atan2(line.z,line.x)
    const n=i>=20&&i<24?6:i>=2&&i<=10?7:8
    for(let j=0;j<n;j++){
      const d=j===n-1?2.16:1.84
      ashlar(b,mid.x,j*.84-.72,mid.z,line.length()+.07,.846,d,tint(stones[(i+j)%7],rng(.85,1.03)),.119,turn)
    }
    const top=n*.84-.72
    if(i%3===0&&i>14&&n===8)col(b,rng,mid.x,top,mid.z,6.11,.61,'ionic',i===27?1.06:0)
    if(i%7===0)tendrils(b,rng,mid.x,top,mid.z-.48,1.21,2.81)
  }
  for(let j=0;j<32;j++){
    const a=TAU*j/32,c=TAU*(j+1)/32
    b.tri(v(x,y+.117,z),v(x+12.63*Math.sin(a),y+.116,z+15.91*Math.cos(a)),
      v(x+12.63*Math.sin(c),y+.116,z+15.91*Math.cos(c)),tint(0x56b5bc,rng(.96,1.08)))
  }
  for(let j=0;j<20;j++){
    const a=j*TAU/20,r=rng(5,11)
    b.blob(x+Math.cos(a)*r,y+.116,z+Math.sin(a)*r,rng(.41,1.24),.036,.14,
      j%2===0?0x9fe0c6:0x84cdcc,0,.2)
  }
}
