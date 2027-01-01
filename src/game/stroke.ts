import { clamp, lerp } from '../world/geometry.ts'

type Sample={x:number,y:number,at:number}
type Device='mouse'|'touch'|'pad'

/** x and y are in the device's own units. Each sample has an acquisition
 * timestamp, independent of how fast the 3D scene is drawing. */
export class Stroke {
  readonly x:number
  readonly y:number
  readonly id:number
  readonly len:number
  private device:Device
  private previous:Sample
  private turned:number
  private done=false
  peak=0
  power=0
  constructor(x:number,y:number,at:number,id:number,len:number,device:Device){
    this.x=x
    this.y=y
    this.id=id
    this.len=len
    this.device=device
    this.turned=at
    this.previous={x,y,at}
  }
  get active(){
    const threshold=this.device==='touch'?.095:this.device==='pad'?.14:.046
    return this.peak>threshold&&!this.done
  }
  sample(x:number,y:number,at:number){
    const prev=this.previous
    if(this.done||at<prev.at)return
    this.previous={x,y,at}
    const k=(y-this.y)/this.len
    this.power=clamp(k,0,1.08)
    if(k>this.peak){
      this.peak=k
      this.turned=at
    }else if(k>.12&&k>=this.peak-.016&&Math.abs(prev.y-y)<=.23*this.len*(at-prev.at)){
      // A hold near the top does not count towards the forward swing.
      this.turned=at
    }
    const zero=this.device==='pad'?.035:0
    if(!this.active||k>zero||prev.y<=this.y)return
    this.done=true
    // Resolve contact between samples, even if a fast forward motion
    // overshot the origin before another pointer event could be delivered.
    const u=clamp((prev.y-this.y)/(prev.y-y),0,1)
    const offset=lerp(prev.x,x,u)-this.x
    const noise=this.device==='touch'?3.4:0
    const side=Math.sign(offset)*Math.max(0,Math.abs(offset)-noise)/this.len
    return {length:this.peak,side,seconds:Math.max(0,lerp(prev.at,at,u)-this.turned)}
  }
}
