import { assetURL } from '../assets'
import { FRAME, HZ, Hit, Lie, PUTTER, type Hole, type Shot, type Swing } from '../engine'
import { clamp, random } from '../world/geometry'
import { preferences } from './options'
import { CourseMusic } from './playlist'
import { accent, insects, spatial } from './ambience'
import type { Island } from '../world/island'

type Reel='fields'|'motions'|'foley'|'cala'|'score'|'wind'|'clubs'
type Channel='ambient'|'wind'|'effects'|'music'
type Sample={reel:Reel,at:number,length:number,level:number}
const slice=(reel:Reel,at:number,length:number,level=1):Sample=>({reel,at,length,level})
const clips={
  creak:slice('fields',16.022,1.79),wooden:slice('fields',18.028,1.73,1.1),
  drip1:slice('fields',20.15,1.27),drip2:slice('fields',21.711,1.34,1.12),
  drip3:slice('fields',23.28,1.1,1.55),
  step:slice('motions',.82,.31,4.2), foot:slice('motions',2.03,.39,6.1),
  sprint:slice('motions',4.13,1.44,4.3), plop:slice('motions',10.08,.32,1.38),
  sigh:slice('motions',14.025,.58,11.9), breath:slice('motions',16.68,.56,7.37),
  rig:slice('motions',22.26,5.04,3.8),
  driver:slice('clubs',.096,.93,1.08), wood:slice('clubs',2.4,.91,1.08),
  iron:slice('clubs',5.09,.43,1.35), wedge:slice('clubs',10.096,.52,1.21),
  turf:slice('clubs',15.148,.35), grass:slice('clubs',16.34,.42),
  drops:slice('clubs',23.08,.41), cup:slice('clubs',27.15,1.46,1.75),
  steel:slice('foley',.991,.58,1.3), putter:slice('foley',4.99,.36,3.8),
  putter2:slice('foley',6.99,.36,3.1), rim:slice('foley',8.988,.45,.77),
  sand:slice('foley',13.106,.36,.77), bell:slice('foley',21.46,2.14,13),
  bleat:slice('foley',25.08,.62,9), fabric:slice('foley',29.1,.69,12),
  mew:slice('wind',22,2.2,.75), gull:slice('wind',29.2,2.45,.42),
  flock:slice('wind',31.7,2.73,.46), robin:slice('wind',36,2.89,.96),
  pine:slice('wind',42,3.62,.55), wing:slice('wind',48.53,1.56,.74)
}
type Cue=keyof typeof clips
const ease=(node:AudioParam,to:number,at:number,duration=.06)=>{
  node.cancelScheduledValues(at)
  node.setTargetAtTime(to,at,duration)
}

/** The two stereo ambiences use a cross-fade in the actual samples at the
 * loop seam. This keeps them seamless even when a background tab throttles JS. */
function loopBuffer(ctx:AudioContext,src:AudioBuffer,lo:number,hi:number,cross:number){
  const hz=src.sampleRate
  const pad=Math.floor(cross*hz),length=Math.floor((hi-lo)*hz)-pad
  const out=ctx.createBuffer(src.numberOfChannels,length,hz)
  for(let n=0;n<src.numberOfChannels;n++){
    const channel=src.getChannelData(n)
    const result=out.getChannelData(n)
    const start=Math.floor(lo*hz)
    result.set(channel.subarray(start+pad,start+pad+length))
    for(let i=0;i<pad;i++){
      const t=(i+.5)/pad*Math.PI*.5
      const k=length-pad+i
      result[k]=result[k]*Math.cos(t)+channel[start+i]*Math.sin(t)
    }
  }
  return out
}

export class Soundscape {
  playlist=new CourseMusic()
  ctx?:AudioContext
  private master!:GainNode
  private channels!:Record<Channel,GainNode>
  private stereo!:StereoPannerNode
  private breeze!:GainNode
  private tide!:GainNode
  private flight!:GainNode
  private air!:BiquadFilterNode
  private roll!:GainNode
  private turf!:BiquadFilterNode
  private samples=new Map<Reel,AudioBuffer>()
  private requested=new Set<Reel>()
  private noise!:AudioBuffer
  private pattern=random(43011)
  private details?:Hole
  private sequence=0
  private taps=0
  private fields?:{cicadas:GainNode,crickets:GainNode,beacon:GainNode,place:GainNode,pan:StereoPannerNode}
  private heardAt=0
  private when=0
  private drop=0
  private vane=-1
  private announced=false
  private lastWind?:number
  private nextWind=0
  private wakeAt=0
  private lastCry=0
  private lastBell=-30
  private lastMusic=-50
  private music?:AudioBufferSourceNode
  private call=0
  private lastUpdate=0
  private wasReady=false
  private mode:'aim'|'swing'|'air'|'land'|'win'|'home'='aim'
  private gustFilter!:BiquadFilterNode
  private captionTimer=0
  private priority=-1
  private mutedByView=false
  get active(){return this.ctx?.state==='running'&&!preferences.muted}
  install(){
    this.playlist.load()
    window.addEventListener('marea-music',()=>{
      if(this.playlist.exists&&this.music){this.music.stop();this.music=undefined}
      if(!this.playlist.exists&&this.ctx)this.request('score')
    })
    // New tabs start silently until a trusted input permits the AudioContext.
    const begin=(e:Event)=>{
      if(!(e.target instanceof Element && e.target.closest('#audio')))this.unlock()
    }
    window.addEventListener('pointerdown',begin,true)
    window.addEventListener('keydown',begin,true)
    window.addEventListener('touchend',begin,true)
    document.addEventListener('visibilitychange',()=>{
      if(!this.ctx)return
      this.playlist.view(document.hidden||this.mutedByView)
      if(document.hidden){this.wasReady=this.ctx.state==='running';void this.ctx.suspend().catch(()=>{})}
      else if(this.wasReady)this.unlock()
    })
  }
  unlock(){
    if(!('AudioContext' in window)||document.hidden)return
    if(!this.ctx){
      try {this.init()} catch {return}
    }
    if(this.ctx&&this.ctx.state!=='running')void this.ctx.resume().catch(()=>{})
    this.playlist.resume()
  }
  private init(){
    const ctx=this.ctx=new AudioContext({latencyHint:'interactive'})
    ctx.onstatechange=()=>window.dispatchEvent(new Event('marea-sound'))
    const limit=ctx.createDynamicsCompressor()
    limit.threshold.value=-7
    limit.ratio.value=8
    limit.knee.value=7
    limit.attack.value=.003
    limit.release.value=.17
    limit.connect(ctx.destination)
    this.master=ctx.createGain()
    this.master.gain.value=0
    this.master.connect(limit)
    this.playlist.setup(ctx,this.master)
    const scene=ctx.createGain()
    scene.gain.value=1.32
    scene.connect(this.master)
    const bus=()=>{
      const mix=ctx.createGain()
      mix.connect(scene)
      return mix
    }
    this.channels={music:bus(),wind:bus(),ambient:bus(),effects:bus()}
    this.stereo=ctx.createStereoPanner()
    this.stereo.connect(this.channels.wind)
    this.breeze=ctx.createGain()
    this.breeze.connect(this.stereo)
    this.tide=ctx.createGain()
    this.tide.connect(this.channels.ambient)
    this.noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*3.47),ctx.sampleRate)
    const data=this.noise.getChannelData(0)
    const rng=random(273)
    for(let i=0;i<data.length;i++)data[i]=rng(-1,1)
    const filter=(freq:number,q:number,dest:AudioNode)=>{
      const source=ctx.createBufferSource(), tone=ctx.createBiquadFilter(), level=ctx.createGain()
      source.buffer=this.noise
      source.loop=true
      tone.type='bandpass'
      tone.frequency.value=freq
      tone.Q.value=q
      level.gain.value=0
      source.connect(tone).connect(level).connect(dest)
      source.start(0,rng(0,2.9))
      return {tone,level}
    }
    const whistle=filter(1300,7,this.channels.effects)
    this.flight=whistle.level
    this.air=whistle.tone
    const roll=filter(250,1.8,this.channels.effects)
    this.roll=roll.level
    this.turf=roll.tone
    filter(211,.83,this.breeze).level.gain.value=.066
    const rustle=filter(840,2.14,this.breeze)
    rustle.level.gain.value=.019
    this.gustFilter=rustle.tone
    this.wakeAt=ctx.currentTime+3.46
    this.volume()
    const files:Reel[]=['clubs','foley','cala','wind','motions','fields']
    for(const file of files)this.request(file)
    if(!this.playlist.exists)this.request('score')
  }
  private request(file:Reel){
    const c=this.ctx
    if(!c||this.requested.has(file))return
    this.requested.add(file)
    void this.load(c,file).catch(()=>{
      this.requested.delete(file)
      console.warn('Klang fehlt',file)
    })
  }
  private async load(ctx:AudioContext,file:Reel){
    const res=await fetch(assetURL('audio/'+file+'.mp3'))
    if(!res.ok)throw Error('Klangdatei nicht verfügbar')
    const buffer=await ctx.decodeAudioData(await res.arrayBuffer())
    this.samples.set(file,buffer)
    if(file==='cala'||file==='wind'){
      const sea=file==='cala'
      const loop=ctx.createBufferSource(),fade=ctx.createGain()
      loop.buffer=sea?loopBuffer(ctx,buffer,1.1,29.8,2.6):loopBuffer(ctx,buffer,1.75,20.44,2.74)
      loop.loop=true
      fade.gain.value=0
      loop.connect(fade).connect(sea?this.tide:this.breeze)
      ease(fade.gain,1,ctx.currentTime,.58)
      loop.start()
    }
    if(file==='fields'){
      const pan=ctx.createStereoPanner()
      const place=ctx.createGain()
      place.gain.value=0
      place.connect(pan).connect(this.channels.ambient)
      const strand=(lo:number,hi:number,cross:number,dest:AudioNode=this.channels.ambient)=>{
        const source=ctx.createBufferSource(),gain=ctx.createGain()
        source.buffer=loopBuffer(ctx,buffer,lo,hi,cross)
        source.loop=true
        gain.gain.value=0
        source.connect(gain).connect(dest)
        source.start()
        return gain
      }
      this.fields={pan,place,cicadas:strand(.25,7.28,1.34),crickets:strand(7.84,15.77,1.13),beacon:strand(24.77,29.8,.85,place)}
    }
    if(file==='score')this.theme()
  }

  volume(){
    this.playlist.volume()
    const c=this.ctx
    if(!c||!this.channels)return
    const t=c.currentTime
    ease(this.master.gain,preferences.muted||this.mutedByView?0:1,t,.029)
    for(const key of ['effects','ambient','wind'] as const)ease(this.channels[key].gain,preferences[key],t)
    this.mix()
  }
  private mix(){
    if(!this.ctx||!this.channels)return
    const t=this.ctx.currentTime
    const dip=this.mode==='swing'
    ease(this.channels.ambient.gain,preferences.ambient*(dip?.47:1),t,preferences.ambient===0?.025:dip?.042:.18)
    ease(this.channels.wind.gain,preferences.wind*(dip?.27:1),t,.08)
    const musicgain={home:.89,aim:.13,swing:.018,air:.34,land:.38,win:1.04}
    ease(this.channels.music.gain,preferences.music*musicgain[this.mode],t,dip?.07:.45)
  }
  view(muted:boolean){
    this.mutedByView=muted
    this.playlist.view(muted)
    this.volume()
  }
  hole(h:Hole,home=false,course=true){
    this.details=h
    this.priority=-1
    this.call=0
    this.mode=home?'home':'aim'
    this.pattern=random(h.n*1951+907)
    this.wakeAt=(this.ctx?.currentTime||0)+this.pattern(2.2,4.7)
    this.lastUpdate=0
    this.silenceFlight()
    this.mix()
    if(course&&!home)this.playlist.begin()
    if(this.ctx&&!this.playlist.exists)this.request('score')
    if(home)this.theme()
  }
  private set(mode:typeof this.mode){
    if(mode===this.mode)return
    this.mode=mode
    this.mix()
  }
  aim(){
    this.set('aim')
    this.silenceFlight()
  }
  swing(){
    this.set('swing')
    this.play('fabric','effects',.74,.94,-.13)
  }
  private sample(clip:Sample,channel:Channel,amp=1,speed=1,pan=0,delay=0,output?:AudioNode){
    const ctx=this.ctx,buffer=this.samples.get(clip.reel)
    if(!ctx||!buffer)return
    const s=ctx.createBufferSource(),level=ctx.createGain(),position=ctx.createStereoPanner()
    s.buffer=buffer
    s.playbackRate.value=speed
    position.pan.value=clamp(pan,-1,1)
    s.connect(level).connect(position).connect(output??this.channels[channel])
    const t=ctx.currentTime+delay,d=clip.length/speed
    const edge=channel==='music'||clip.reel==='wind'||clip.reel==='fields'?Math.min(.13,d*.19):.004
    level.gain.setValueAtTime(0,t).linearRampToValueAtTime(amp*clip.level,t+edge)
      .setValueAtTime(amp*clip.level,t+d-edge).linearRampToValueAtTime(0,t+d)
    s.start(t,clip.at,clip.length)
    return s
  }
  private play(name:Cue,channel:Channel,amp=1,speed=1,pan=0,delay=0){
    return this.sample(clips[name],channel,amp,speed,pan,delay)
  }
  private noiseBurst(start:number,finish:number,vol:number,length:number,peak:number,q=1.6){
    const ctx=this.ctx
    if(!ctx)return
    const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
    source.buffer=this.noise
    filter.type='bandpass'
    filter.Q.value=q
    const t=ctx.currentTime
    filter.frequency.setValueAtTime(start,t).exponentialRampToValueAtTime(finish,t+length)
    gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(vol,t+peak).exponentialRampToValueAtTime(.0001,t+length)
    source.connect(filter).connect(gain).connect(this.channels.effects)
    source.start(t,this.pattern(0,1),length)
  }
  private caption(text:string,delay=1.23,priority=2){
    if(!preferences.captions)return
    const label=document.getElementById('acoustic')
    if(!label||label.parentElement?.closest('[hidden]'))return
    // A passing gull may coincide with impact or a nearby building.
    // Keep the most informative message visible until it has been read.
    if(!label.hidden&&priority<this.priority)return
    this.priority=priority
    label.hidden=false
    label.textContent=text
    clearTimeout(this.captionTimer)
    this.captionTimer=window.setTimeout(()=>{label.hidden=true},delay*1000)
  }
  downswing(s:Swing,delay:number){
    this.set('swing')
    if(s.club!==PUTTER)this.noiseBurst(275,2300,.26*s.power+.027,delay+.078,delay*.78,1.82)
    else this.noiseBurst(775,355,.046,delay+.08,delay*.68)
  }
  strike(s:Swing,lie:number){
    this.set('air')
    const putt=s.club===PUTTER
    const clean=Math.abs(s.timing)<(s.power>1?.03:.06)&&Math.abs(s.path)<.88
    const power=clamp(s.power,.06,1.05)
    const colour=accent(this.taps++)
    const sound:Cue=putt?(colour.soft?'putter':'putter2'):
      s.club===0?'driver':s.club===1?'wood':s.club<=7?'iron':'wedge'
    const rate=(.91+power*.102+s.club*.012)*(clean?1:.86)*colour.rate
    this.play(sound,'effects',(.52+power*.58)*(clean?1:.76)*colour.body,rate)
    if(!this.samples.has('clubs'))this.noiseBurst(3200,362,.76,.119,.003,.7)
    if(!putt&&s.club>1)this.play('steel','effects',clean?.86:.22,rate*.92)
    if(lie===Lie.sand){
      this.play('sand','effects',.56*colour.turf,1.05*colour.rate)
      this.noiseBurst(710,6190,.54,.67,.062,.64)
    }else if(!putt)this.play('turf','effects',(clean?.37:.89)*colour.turf,.82*colour.rate)
    if(clean&&!this.playlist.exists){
      const offset=[.91,1.36,1.77,3.95,4.36,7.83,8.35,9.52][this.sequence++%8]
      this.sample(slice('score',offset,.68,.34),'music',.73,1,0,.053)
    }else this.sequence=0
    this.caption(putt?'Putter':lie===Lie.sand?'Sand spritzt':clean?'Klarer Treffer':'Dumpfer Treffer',.85)
  }

  flightFrame(r:Shot,t:number,putting:boolean){
    const c=this.ctx
    if(!c)return
    const i=clamp(Math.floor(t*HZ),0,r.frames.length/FRAME-1)*FRAME
    const speed=r.frames[i+3]
    const air=!putting&&t<r.air
    const power=clamp(speed/55,0,1)
    const rolling=t<r.time&&!air
    const sandy=r.frames[i+5]===Lie.sand
    const time=c.currentTime
    ease(this.air.frequency,754+power*1110,time,.063)
    ease(this.flight.gain,air?power*.162:0,time,.085)
    ease(this.turf.frequency,(sandy?866:261)+52*speed,time,.067)
    ease(this.roll.gain,rolling?clamp(speed*.021,0,.094):0,time,.07)
  }
  private silenceFlight(){
    if(!this.ctx)return
    ease(this.flight.gain,0,this.ctx.currentTime,.043)
    ease(this.roll.gain,0,this.ctx.currentTime,.045)
  }
  event(hit:number,lie:number,speed:number){
    const strength=clamp(.24+speed*.097,.16,1.02)
    if(hit===Hit.cup){
      this.play('cup','effects',1,1.02)
      this.play('putter','effects',.44,1.16,.13,.09)
      this.play('putter2','effects',.32,.81,-.07,.197)
      this.caption('Ball im Becher')
    }else if(hit===Hit.water){
      this.play('drops','effects',.81,.68)
      this.play('sand','effects',.47,.65)
      this.noiseBurst(151,2810,.47,.81,.068,.63)
      this.sample(slice('cala',2.82,1.87,1.58),'effects')
      this.caption('Platsch')
    }else if(hit===Hit.lip){
      this.play('rim','effects',.65,1.22)
      this.caption('Lochrand')
    }else if(hit===Hit.wall||lie===Lie.stone){
      this.play('steel','effects',strength,1.37)
      this.play('wedge','effects',.53*strength,.84)
      this.caption('Stein')
    }else if(hit===Hit.tree){
      this.play('iron','effects',1.17,.76)
      this.play('wing','effects',1.18,1.33)
      this.caption('Äste rascheln')
    }else if(hit===Hit.bounce){
      if(lie===Lie.sand){
        this.noiseBurst(1390,466,.22*strength,.4,.03,.7)
        this.play('sand','effects',.51*strength,.84)
      }else this.play(speed>3.1?'turf':'grass','effects',strength,.84+strength*.23)
    }
  }
  survey(){this.play('wing','ambient',1.04,1.08,.22)}
  goat(bleat=false){
    this.play(bleat?'bleat':'bell','ambient',.81,bleat?.92:1,.45)
    if(bleat)this.caption('Die Ziege meckert')
  }
  move(kind:'step'|'foot'|'sprint'|'plop'|'sigh'|'breath'|'rig',level:number,pitch=1,pan=0){
    this.play(kind,kind==='rig'?'ambient':'effects',level,pitch,pan)
  }
  landed(done:boolean){
    this.silenceFlight()
    this.set(done?'win':'land')
    if(done)this.theme()
  }
  private theme(){
    const h=this.details
    if(!h||!this.ctx||!this.samples.has('score')||this.playlist.exists)return
    const t=this.ctx.currentTime
    if(this.music&&t-this.lastMusic<3.8)return
    const part=h.n<=5?0:h.n<=10?1:h.n<=15?2:3
    if(this.music)this.music.stop()
    const start=this.mode==='home'?0:[0,7.36,14.01][h.n%3]
    this.music=this.sample(slice('score',part*28+start,27.92-start,[1.12,.93,1.24,.74][part]),'music')
    this.lastMusic=t
  }
  private landscape(scene:Island,t:number,speed:number,sea:number,side:number){
    const layers=this.fields
    if(!layers)return
    const n=scene.h.n
    const changed=n!==this.heardAt
    if(changed){
      this.heardAt=n
      this.when=t+.52
      this.vane=-1
      this.announced=false
      this.lastWind=undefined
      this.nextWind=t+1.6
    }
    const m=scene.camera.matrixWorld.elements
    const right={x:m[0],z:-m[2]}
    const p=scene.camera.position
    const eye={x:p.x,y:p.y,z:-p.z}
    const height=eye.y-scene.e.land(n,eye.x,eye.z).y
    const field=insects(n,sea,speed,height,t)
    ease(layers.cicadas.gain,field.cicadas,t,changed?.12:.49)
    ease(layers.crickets.gain,field.crickets,t,changed?.12:.5)
    const site=scene.landmark
    const {volume,pan}=spatial(site,eye,right,speed)
    ease(layers.beacon.gain,site?.kind==='lamp'?1:0,t,.09)
    ease(layers.place.gain,volume,t,changed?.043:.16)
    ease(layers.pan.pan,pan,t,.19)
    if(this.mode==='aim'&&t>=this.nextWind&&
      (this.lastWind===undefined||Math.abs(this.lastWind-speed)>=2.5)){
      if(speed>3.1){
        this.caption((this.lastWind!==undefined&&speed>this.lastWind+2?'Wind frischt auf':'Wind')+
          (Math.abs(side)<speed*.39?'':side>0?' von links':' von rechts'),1.64,0)
        this.nextWind=t+9
      }
      this.lastWind=speed
    }
    if(!site||volume<.025||this.mode==='swing')return
    const local=(cue:Cue,rate:number)=>this.sample(clips[cue],'ambient',1,rate,0,0,layers.place)
    let ringing=false
    if(site.kind==='mill'){
      // Four timber strains per full turn, in phase with the visible sail.
      const vane=Math.floor(scene.sun.travel.value*.034*2/Math.PI)
      if(this.vane!==vane&&t>=this.when){
        local(vane%2?'wooden':'creak',.78+Math.min(.48,speed*.031))
        ringing=true
        this.when=t+1.6
        this.vane=vane
      }
    }else if(site.kind==='cistern'&&t>=this.when){
      const i=this.drop++%3
      local(i===0?'drip1':i===1?'drip2':'drip3',this.pattern(.82,1.08))
      this.when=t+this.pattern(2.4,6.6)
      ringing=true
    }else if(site.kind==='lamp')ringing=true
    if(ringing&&!this.announced&&this.mode==='aim'){
      this.announced=true
      this.caption(site.kind==='mill'?'Die Windmühle knarrt':site.kind==='cistern'?'Tropfen in der Zisterne':'Der Leuchtturm summt',1.72,1)
    }
  }
  update(scene:Island,shore?:number){
    const h=scene.h,c=this.ctx
    if(!c||document.hidden||this.mutedByView)return
    const t=c.currentTime
    if(t<this.lastUpdate+.083)return
    this.lastUpdate=t
    const {x,z}=scene.shelter
    const sea=shore??scene.e.land(h.n,x,z).inland
    const gust=.86+.13*Math.sin(.63*t+h.n)+.067*Math.sin(1.7*t)
    const {x:wx,y:wz}=scene.sun.wind
    const m=scene.camera.matrixWorld.elements
    const side=wx*m[0]-wz*m[2]
    const speed=Math.hypot(wx,wz),strength=clamp(speed/24,0,1)
    this.landscape(scene,t,speed,sea,side)
    ease(this.stereo.pan,clamp(-side*.067,-.72,.72),t,.33)
    ease(this.gustFilter.frequency,490+strength*1200,t,.23)
    ease(this.breeze.gain,(2.43*Math.sqrt(strength)+strength*.39)*gust,t,.22)
    ease(this.tide.gain,clamp(1.86-sea*.029,.4,1.67)*(.87+strength*.56),t,.87)
    if(scene.goat.ringing&&scene.goat.root.visible&&this.mode==='aim'&&t-this.lastBell>12){
      const p=scene.goat.root.position,eye=scene.camera.position
      const x=p.x-eye.x,z=-p.z-eye.z
      const distance=Math.hypot(x,p.y-eye.y,z)
      if(distance<12){
        this.lastBell=t
        this.play('bell','ambient',.53*clamp(1.56-.104*distance,.12,1),
          1.016+.039*Math.sin(t),clamp((x*m[0]+z*m[2])*.222,-.73,.73))
      }
    }
    if(t<this.wakeAt||this.mode==='swing'||!this.samples.has('wind'))return
    const i=this.call++%7
    const inland=sea>28
    const cue:Cue=i===0?'mew':i===1?'gull':i===2?'robin':i===3&&inland?'pine':
      i===4?'flock':i===5?'wing':i===6?'robin':'mew'
    const gull=cue==='gull'||cue==='mew'||cue==='flock'
    if(gull&&t-this.lastCry<6&&i>0)return
    if(gull)this.lastCry=t
    this.play(cue,'ambient',this.pattern(.66,1.12)*(inland&&gull?.73:1),
      this.pattern(.86,1.065),this.pattern(-.78,.78))
    if(gull&&this.mode!=='air')this.caption('Möwen in der Ferne',1.52,0)
    this.wakeAt=t+this.pattern(7.46,14.72)
  }
}

export const sound=new Soundscape()
