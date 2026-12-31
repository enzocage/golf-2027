import { type Engine, type Point, type Swing, type Wind } from '../engine.ts'
import { opponentId,players } from './players.ts'
import type { ReplayData } from './director.ts'
import { forecast, type Weather } from './weather.ts'

export type Rules={skill:number,format:'strokes'|'match',allowance:number}
export type Duel=Rules&{seed:number,scores:number[],live?:RivalHole}
export type RivalHole={swings:Swing[],hits:number}
export type Plan={n:number,skill:number,seed:number,trailing:boolean,wind:Wind}
export const rival=(rules:Rules)=>players[opponentId(rules.skill)]
export const levels=['Solo','Leicht','Mittel','Schwer']
export const style=[
  'Du spielst in deinem eigenen Tempo.',
  'Tomeu nimmt den Driver und riskiert auch mal einen Ball im Wasser.',
  'Inés spielt um Bunker herum und legt vor schwierigen Grüns lieber vor.',
  'Alma liest das Gefälle genau und sucht bei Rückstand die riskantere Linie.'
]

export const createDuel=(r:Rules,seed=Math.floor(Math.random()*4294967296)):Duel=>({
  seed,skill:r.skill,format:r.format,allowance:r.allowance,scores:[]
})

// Hardest first. Based on gross score relative to par across 72 simulated
// island days. Filter by itinerary so a short round gets a whole allowance.
export const difficulty=[15,11,4,10,5,6,14,7,2,18,16,3,9,12,17,1,8,13]
export const allowed=(r:Rules,list:number[],n:number)=>
  Number(difficulty.filter(h=>list.includes(h)).slice(0,r.allowance).includes(n))

export function standings(r:Duel,list:number[],scores:number[]){
  const played=Math.min(r.scores.length,scores.length)
  let own=0,other=0,credit=0,won=0,lost=0
  for(let i=0;i<played;i++){
    const shots=allowed(r,list,list[i])
    own+=scores[i]
    other+=r.scores[i]
    credit+=shots
    if(scores[i]-shots<r.scores[i])won++
    if(scores[i]-shots>r.scores[i])lost++
  }
  const diff=r.format==='match'?won-lost:other-own+credit
  return {played,own,other,credit,won,lost,diff}
}

export function plan(e:Engine,n:number,r:Duel,weather:Weather,list:number[],scores:number[]):Plan{
  return {n,skill:r.skill,seed:(r.seed+n*1337)>>>0,
    trailing:r.skill===3&&standings(r,list,scores).diff>0,
    wind:forecast(e.original(n),weather)}
}

export function* playRival(e:Engine,p:Plan):Generator<void,RivalHole>{
  const {n,skill,trailing}=p
  const limit=e.original(n).par+6
  const swings:Swing[]=[]
  let point:Point={x:0,z:0},hits=0
  while(hits<limit){
    const original=e.hole(n)
    try{
      e.climate(n,p.wind)
      const swing=e.rival(n,point,skill,p.seed+hits,trailing)
      const outcome=e.shoot(n,point,swing,false)
      swings.push(swing)
      hits=e.strokes(n,hits,outcome.water)
      if(outcome.holed)break
      point=outcome.relief?outcome.drop:outcome.end
    }finally{
      e.climate(n,original)
    }
    yield
  }
  return {hits,swings}
}

/** Rebuild footage only when requested. A recovered score is checked
 * against the actual landings, including any penalty after a splash. */
export function rivalClips(e:Engine,p:Plan,live:RivalHole){
  const clips:ReplayData[]=[]
  const {n,wind}=p
  const original=e.hole(n)
  let point:Point={x:0,z:0},hits=0,at=3
  const cap=original.par+6
  try{
    e.climate(n,wind)
    for(const swing of live.swings){
      const shot=e.shoot(n,point,swing)
      clips.push({player:opponentId(p.skill),shot,swing,wind,n,at,number:hits+1})
      hits=e.strokes(n,hits,shot.water)
      if(shot.holed||hits>=cap)break
      point=shot.relief?shot.drop:shot.end
      at+=shot.time+2.35
    }
  }finally{e.climate(n,original)}
  return clips
}

function plausibleSwing(s:Swing){
  if(!s||typeof s!=='object')return false
  const {club,power,aim,timing,path,curve,loft,range}=s
  return [club,power,aim,timing,path,curve,loft,range].every(Number.isFinite)&&
    Number.isInteger(club)&&club>=0&&club<=10&&power>0&&power<=1.081&&Math.abs(curve)<=1&&
    Math.abs(loft)<=1&&Math.abs(path)<180&&range>=0&&range<=100
}

export function validateDuel(e:Engine,r:Duel,weather:Weather,list:number[],scores:number[]){
  const n=list[scores.length]
  if(!r||![1,2,3].includes(r.skill)||!['strokes','match'].includes(r.format)||
    !Number.isInteger(r.seed)||r.seed<0||r.seed>=4294967296||!Number.isInteger(r.allowance)||
    r.allowance<0||r.allowance>list.length||!Array.isArray(r.scores)||r.scores.length!==scores.length||
    !r.scores.every((s,i)=>Number.isInteger(s)&&s>=1-e.original(list[i]).par&&s<=6))return
  const clean=createDuel(r,r.seed)
  clean.scores=[...r.scores]
  const live=r.live
  if(live&&Array.isArray(live.swings)&&live.swings.length&&live.swings.length<=e.original(n).par+6&&live.swings.every(plausibleSwing)){
    const clips=rivalClips(e,plan(e,n,clean,weather,list,scores),live)
    const last=clips.at(-1)!
    const hits=e.strokes(n,last.number-1,last.shot.water)
    if(clips.length===live.swings.length&&live.hits===hits&&(last.shot.holed||hits===e.original(n).par+6))
      clean.live={swings:live.swings,hits}
  }
  return clean
}
