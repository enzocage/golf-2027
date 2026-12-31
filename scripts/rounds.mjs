// Run exactly the same planner as the game, including dispersion and
// stroke-and-distance penalties. No rendering, animation or timer shortcuts.
import { readFile } from 'node:fs/promises'
import { Engine } from '../src/engine.ts'

const bytes = await readFile(new URL('../public/marea.wasm', import.meta.url))
const e = new Engine((await WebAssembly.instantiate(bytes)).instance)
const rounds = Number(process.argv[2] ?? 1)
const level = Number(process.argv[3] ?? 0)
const seedBase = Number(process.argv[4] ?? 42)
for (const skill of level ? [level] : [1,2,3]) {
  const relative = []
  for (let r=0;r<rounds;r++) {
    const score=[], drives=[]
    const start=performance.now()
    for (let n=1;n<=18;n++) {
      let p={x:0,z:0}, strokes=0
      const h=e.hole(n)
      while(strokes<h.par+6) {
        const seed=(r+seedBase)*170063+n*1337+strokes
        const plan=e.rival(n,p,skill,seed)
        const result=e.shoot(n,p,plan,false)
        if(strokes===0 && h.par>3)drives.push(Math.round(result.end.z))
        strokes=e.strokes(n,strokes,result.water)
        if(process.env.TRACE)console.log(JSON.stringify({n,strokes,p,plan,result}))
        if(result.holed)break
        p=result.relief ? result.drop : result.end
      }
      score.push(strokes)
    }
    const total=score.reduce((a,b)=>a+b,0)-72
    relative.push(total)
    console.log(JSON.stringify({skill,seed:seedBase+r,score,total,drives,seconds:+((performance.now()-start)/1000).toFixed(2)}))
  }
  console.log('Mean vs par',skill,relative.reduce((a,b)=>a+b,0)/rounds)
}
