import { loadEngine } from '../engine'
import { playRival, type Plan } from './duel'

// A dedicated Blood instance keeps the 1,200 simulated outcomes per stroke
// off the rendering thread. The portable build supplies a data URL.
self.onmessage=async({data}:{data:{plan:Plan,url:string}})=>{
  try{
    const engine=await loadEngine(data.url)
    const game=playRival(engine,data.plan)
    for(;;){
      const step=game.next()
      if(step.done){self.postMessage(step.value);break}
    }
  }catch{self.postMessage(null)}
}
