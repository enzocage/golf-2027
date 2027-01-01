/** Gamepad access can be disabled by an embedding page's permissions policy. */
export function readPad(){
  try{return navigator.getGamepads?.().find(g=>g?.connected)??undefined}
  catch{return undefined}
}

export type Edge=(i:number)=>boolean
export const axis=(v:number,threshold=.16)=>Math.abs(v)>threshold?
  Math.sign(v)*(Math.abs(v)-threshold)/(1-threshold):0

function adjust(target:HTMLElement,dir:number){
  if(target instanceof HTMLSelectElement){
    target.selectedIndex=(target.selectedIndex+dir+target.length)%target.length
  }else if(target instanceof HTMLInputElement&&target.type==='range'){
    if(dir>0)target.stepUp()
    else target.stepDown()
  }else if(target instanceof HTMLInputElement&&target.type==='checkbox'){
    if(target.checked!==(dir>0))target.click()
    return true
  }else return false
  target.dispatchEvent(new Event('input',{bubbles:true}))
  target.dispatchEvent(new Event('change',{bubbles:true}))
  return true
}

/** Use the actual, visible HTML controls, including dynamically rebuilt menus. */
export class PadMenu {
  private repeating?:HTMLElement
  private next=0
  private direction=0
  update(panel:HTMLElement,edge:Edge,pressed:boolean[],now:number,primary?:HTMLElement){
    const dir=pressed[15]?1:pressed[14]?-1:0
    const focused=document.activeElement
    const step=edge(15)||edge(14)
    if(!dir||this.repeating!==focused)this.repeating=undefined
    const held=!!this.repeating&&this.direction===dir&&now>=this.next
    if(!edge(0)&&!edge(12)&&!edge(13)&&!step&&!held)return
    const items=[...panel.querySelectorAll<HTMLElement>('button:enabled,input:enabled:not([type="file"]),select:enabled,summary')]
      .filter(el=>el.getClientRects().length)
    if(!items.length)return
    const i=items.findIndex(el=>el===focused)
    const current=items[i]
    if(edge(0)){
      const target=current??primary??items[0]
      if(target instanceof HTMLSelectElement)adjust(target,1)
      else target.click()
      return
    }
    if(dir&&current&&adjust(current,dir)){
      if(current instanceof HTMLInputElement&&current.type==='range'){
        this.direction=dir
        this.next=now+(step?.35:.052)
        this.repeating=current
      }
      return
    }
    const change=edge(12)||edge(14)?-1:1
    const target=i<0?(primary??items[change<0?items.length-1:0]):items[(i+change+items.length)%items.length]
    target.classList.add('pad-focus')
    target.addEventListener('blur',()=>target.classList.remove('pad-focus'),{once:true})
    target.focus()
  }
}
