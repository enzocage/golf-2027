import { preferences } from './options.ts'
import tracks from './music.json' with { type:'json' }

type Track={file:string,title:string}
declare global { interface Window { mareaMusic?:Track[] } }

/** A shuffled bag: all tracks get a turn before the next cycle. The first
 * pick of a fresh cycle cannot repeat the last pick of the old one. */
export class TrackBag{
  private bag:number[]=[]
  private prior=-1
  private opener:number
  constructor(opener=-1){this.opener=opener}
  next(size:number){
    if(!size)return -1
    if(!this.bag.length){
      const ids=Array.from({length:size},(_,i)=>i)
      for(let i=ids.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        ;[ids[i],ids[j]]=[ids[j],ids[i]]
      }
      if(this.prior<0&&this.opener>=0&&this.opener<size){
        const index=ids.indexOf(this.opener)
        ;[ids[index],ids[size-1]]=[ids[size-1],ids[index]]
      }else if(ids.length>1&&ids.at(-1)===this.prior){
        const index=Math.floor(Math.random()*(ids.length-1))
        ;[ids[index],ids[ids.length-1]]=[ids[ids.length-1],ids[index]]
      }
      this.bag=ids
    }
    return this.prior=this.bag.pop()!
  }
}

export class CourseMusic {
  private list:Track[]=[]
  // Entry zero opens the first round. Later rounds draw from the same shuffle.
  private bag=new TrackBag(0)
  private current?:{audio:HTMLAudioElement,level:GainNode}
  private ctx?:AudioContext
  private master?:AudioNode
  private chosen=-1
  private requested=false
  private bad=new Set<number>()
  private local:string[]=[]
  private hidden=false
  get exists(){return this.list.length>this.bad.size}
  get title(){return this.list[this.chosen]?.title??'Inselmusik'}
  get items(){return this.list.length}
  get playing(){return this.current?.audio.paused===false}
  setup(ctx:AudioContext,master:AudioNode){
    this.ctx=ctx
    this.master=master
    this.resume()
  }
  load(){
    const items=window.mareaMusic??tracks
    this.list=items.filter(t=>typeof t.title==='string' && typeof t.file==='string' &&
      (/^\.\/music\/[\w-]+\.mp3$/.test(t.file)||t.file.startsWith('data:audio/mpeg;base64,')))
  }
  add(files:FileList){
    const songs=Array.from(files).filter(f=>/\.mp3$/i.test(f.name))
    if(!songs.length)return
    for(const f of songs){
      const file=URL.createObjectURL(f)
      this.local.push(file)
      this.list.push({title:f.name.replace(/\.mp3$/i,''),file})
    }
    this.bag=new TrackBag()
    this.begin()
  }
  private update(){
    window.dispatchEvent(new Event('marea-music'))
  }
  volume(){
    if(!this.current||!this.ctx)return
    const t=this.ctx.currentTime
    const gain=this.current.level.gain
    gain.cancelScheduledValues(t)
    gain.setTargetAtTime(preferences.music,t,.052)
  }
  begin(){
    this.requested=true
    if(!this.exists)return
    do this.chosen=this.bag.next(this.list.length)
    while(this.bad.has(this.chosen))
    this.fade()
    this.resume()
    this.update()
  }
  private fade(){
    const old=this.current,c=this.ctx
    if(!old||!c)return
    old.audio.onended=old.audio.onerror=null
    old.level.gain.setTargetAtTime(0,c.currentTime,.135)
    this.current=undefined
    window.setTimeout(()=>{
      old.audio.pause()
      old.audio.removeAttribute('src')
      old.audio.load()
      old.level.disconnect()
    },780)
  }
  view(hidden:boolean){
    this.hidden=hidden
    if(hidden)this.current?.audio.pause()
    else this.resume()
  }
  resume(){
    const ctx=this.ctx
    if(!ctx||!this.master||this.hidden||document.hidden||!this.requested||!this.exists)return
    if(!this.current){
      const track=this.list[this.chosen]
      if(!track)return
      const audio=new Audio()
      const level=ctx.createGain()
      level.gain.setValueAtTime(0,ctx.currentTime)
      level.gain.setTargetAtTime(preferences.music,ctx.currentTime,.258)
      ctx.createMediaElementSource(audio).connect(level).connect(this.master)
      this.current={audio,level}
      audio.preload='auto'
      audio.onended=()=>this.begin()
      audio.onerror=()=>{
        if(this.current?.audio!==audio)return
        this.bad.add(this.chosen)
        this.fade()
        if(this.exists)this.begin()
        else{this.chosen=-1;this.update()}
      }
      audio.src=track.file
    }
    if(this.current.audio.paused)void this.current.audio.play().catch(()=>{})
  }
  dispose(){
    this.fade()
    this.local.forEach(s=>URL.revokeObjectURL(s))
    this.local=[]
  }
}
