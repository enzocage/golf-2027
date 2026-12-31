import WorkerModule from './caddie.worker?worker&inline'
import { assetURL } from '../assets'
import type { Engine } from '../engine'
import { playRival, type RivalHole, type Plan } from './duel'

export class Partner{
  private worker?:Worker
  private timer=0
  cancel(){
    this.worker?.terminate()
    this.worker=undefined
    clearTimeout(this.timer)
  }
  play(e:Engine,p:Plan,finish:(hole:RivalHole)=>void){
    this.cancel()
    const fallback=()=>{
      this.cancel()
      const game=playRival(e,p)
      const next=()=>{
        const step=game.next()
        if(step.done)finish(step.value)
        else this.timer=window.setTimeout(next,20)
      }
      this.timer=window.setTimeout(next,25)
    }
    try{
      const worker=this.worker=new WorkerModule()
      worker.onmessage=event=>{
        if(this.worker!==worker)return
        this.cancel()
        if(event.data)finish(event.data)
        else fallback()
      }
      worker.onerror=ev=>{
        ev.preventDefault()
        if(this.worker===worker)fallback()
      }
      worker.postMessage({url:new URL(assetURL('marea.wasm'),document.baseURI).href,plan:p})
    }catch{fallback()}
  }
}
