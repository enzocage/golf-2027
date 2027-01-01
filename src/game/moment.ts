import type { Engine, Hole, Shot, Swing, Point } from '../engine.ts'
import { Hit, Lie, PUTTER } from '../engine.ts'
import { rad, clamp, smooth, v } from '../world/geometry.ts'
import { distance } from '../ui/elements.ts'
import { finishTime, releaseAt, strikeDelay } from './swing-time.ts'
import type { Motion } from '../world/player.ts'

export type Mood='ace'|'birdie'|'cup'|'close'|'water'|'nudge'|'walk'|'watch'

export function outcome(h:Hole,r:Shot,s:Swing,hits:number,before:number){
  const gap=Math.hypot(r.end.x,r.end.z-h.length)
  const poor=!r.holed&&(r.relief||r.lie===Lie.sand||r.lie===Lie.lavender||r.contact===Hit.tree||
    (r.lie!==Lie.green&&r.contact===Hit.wall)||r.flaw>.48||Math.abs(s.path)>7.1)
  const run=poor?before+1:0
  const mood:Mood=r.holed?(hits===1?'ace':hits<h.par?'birdie':'cup'):run>=3?'nudge':
    r.water?'water':r.lip||gap<.47?'close':!poor&&(r.lie===Lie.green||r.lie===Lie.fairway)?'walk':'watch'
  return {mood,run:run>=3?0:run}
}

/** Lateral error is always measured from the selected direction. On a
 * straight water ball give the miss relative to the pin along that line. */
export function verdict(h:Hole,r:Shot,s:Swing):string{
  if(r.holed)return r.lip?'Vom Rand ins Loch':'Eingelocht'
  if(r.lip)return 'Am Rand vorbei'
  if(r.relief&&!r.water)return 'Zurück auf den Rasen'
  const drift=Math.abs(r.lateral)
  const dir=drift>.7?' · '+distance(drift)+(r.lateral<0?' links':' rechts'):''
  if(r.contact===Hit.tree)return 'Baum getroffen'+dir
  if(r.contact===Hit.wall)return 'Abpraller'+dir
  if(Math.abs(s.timing)>(s.power>1?.03:.06))return (s.timing<0?'Zu früh':'Zu spät')+dir
  if(Math.abs(s.path)>1)return 'Schräger Schwung'+dir
  if(r.water){
    const along=(h.length-r.end.z)*Math.cos(s.aim*rad)-r.end.x*Math.sin(s.aim*rad)
    if(drift<Math.abs(along)*.38&&Math.abs(along)>.7){
      return along>0?'Zu kurz · '+distance(along)+' vor dem Loch':
        'Zu weit · '+distance(-along)+' hinter dem Loch'
    }
    return 'Im Wasser gelandet'+dir
  }
  if(Math.hypot(r.end.x,r.end.z-h.length)<.47)return 'Knapp vorbei'
  if(s.club===PUTTER)return 'Gerollt '+distance(Math.hypot(r.end.x-r.frames[0],r.end.z-r.frames[2]))+dir
  if(r.lie===Lie.sand||r.lie===Lie.lavender||r.lie===Lie.rough)
    return 'Flugweite '+distance(r.carry)+dir
  return 'Sauber getroffen'+dir
}

/** Four timings and poses per outcome. Input and score alone choose a
 * variation. All motion is sampled in seconds, independent of frame rate. */
export function movement(mood:Mood,time:number,variant:number,club:number):Motion{
  const k=variant%4
  const t=clamp(time-k*.026,0,1.5)
  const pulse=(a:number,b:number,length:number)=>smooth(t,a,a+length)*(1-smooth(t,b-length,b))
  const state:Motion={back:0,through:0,rest:1,look:0,putt:club===PUTTER,club}
  if(mood==='ace'||mood==='birdie'||mood==='cup'){
    const ace=mood==='ace',run=mood==='birdie'
    const offset=run?.68:.17
    const u=clamp((t-offset)/.435,0,1)
    const leap=4*u*(1-u)
    state.curl=pulse(offset-.152,offset+.09,.099)+.56*pulse(offset+.378,offset+.61,.105)
    state.joy=leap*(1.025+.132*k)
    state.leap=leap
    state.look=-.075-.11*Math.sin(t*5+k)
    state.wave=(k===2?.52:1)*pulse(offset-.03,1.51,.18)
    if(run){
      state.walk=pulse(-.08,.757,.156)
      state.stride=Math.sin(t*(17.24+k*.74))
    }
    if(ace){
      state.fall=smooth(t,.685,1.13)
      state.wave*=1-state.fall
      state.look*=1-state.fall
    }
  }else if(mood==='close'){
    state.lean=(k%2?1:-1)*pulse(.02,1.36,.42)
    state.miss=pulse(.111,1.21,.34)
    state.look=.18*Math.sin(t*3+k)-.257
    state.sad=smooth(t,.865,1.5)*.8
  }else if(mood==='water'){
    state.sad=.24+.76*pulse(0,1.47,.38)
    state.look=-.194+.41*smooth(t,.366,.627)
    state.toss=smooth(t,.18,.64)*(1-smooth(t,.71,1.14))
    state.curl=(.42+.08*k)*pulse(.073,.52,.217)
  }else if(mood==='nudge'){
    state.look=pulse(.23,1.61,.39)*.58
    state.sad=1-smooth(t,.52,1.105)
    state.lean=-pulse(.54,1.55,.29)*.56
    state.curl=.41*pulse(.62,1.46,.304)
  }else if(mood==='walk'){
    state.walk=pulse(-.18,1.31,.27)
    state.stride=Math.sin(t*(9.26+.54*k)+k)
    state.look=.24+.14*Math.sin(t*2.15+k)
  }
  return state
}

// Along a miss, walk from the dry drop to the cliff lip. This is purely
// staging for a cutaway. The actual legal drop comes only from Blood.
export function overlook(e:Engine,h:Hole,drop:Point,splash:Point){
  const wet=v(splash.x,0,splash.z)
  const dry=v(drop.x,0,drop.z)
  const vec=wet.clone().sub(dry).normalize()
  if(vec.lengthSq()<.8||e.land(h.n,dry.x,dry.z).inland<4)return
  let last=0
  for(let i=1;i<=128;i++){
    const p=dry.clone().lerp(wet,i/128)
    const inland=e.land(h.n,p.x,p.z).inland
    if(inland>4.7)last=i/128
    if(inland<=0){
      const base=dry.clone().lerp(wet,last)
      const reach=base.distanceTo(p)
      if(reach>17.6)return
      const target=p.addScaledVector(vec,1.43)
      const ground=e.land(h.n,base.x,base.z)
      if(ground.inland<3.96||e.clearance(h.n,base.x,base.z)>ground.y+.1)return
      return {base,target,aim:Math.atan2(vec.x,vec.z)/rad}
    }
  }
}

export function followThrough(swing:Swing,time:number,back:number,moving:boolean,tempo=1){
  const putt=swing.club===PUTTER
  const steps=moving&&!putt?smooth(time,.71,1.41):0
  const walk=steps*(1-smooth(time,2.38,2.975))
  const relax=smooth(time,putt?.66:.815,putt?1.27:1.55)
  const duration=finishTime(swing,tempo)
  const timeRatio=duration/strikeDelay(swing)
  const follow=clamp(time/duration,0,1)
  // Pendulum speed is continuous through contact even with a long finish.
  const roll=follow+(timeRatio-1)*follow*(1-follow)**3
  const through=putt?swing.power*Math.sin(roll*Math.PI/2):1-(1-follow)**2
  const state:Motion={club:swing.club,putt,...releaseAt(swing,time),back,through:through*(1-relax),follow,timeRatio,
    rest:relax,look:smooth(time,0,.48)*(1-relax*.824),walk,stride:Math.sin(time*9.79)}
  return {state,turn:steps*1.35,distance:steps*smooth(time,.74,2.93)*1.98}
}
