import { Maximize, Minimize } from 'lucide'
import { icon } from './elements'
import { preferences } from '../game/options'

const page=document as Document & {
  webkitFullscreenElement?: Element
  webkitFullscreenEnabled?: boolean
  webkitExitFullscreen?:()=>Promise<void>|void
}
const root=page.documentElement as HTMLElement & {webkitRequestFullscreen?:()=>Promise<void>|void}
export const isFull=()=>Boolean(page.fullscreenElement||page.webkitFullscreenElement)
const capable=()=>Boolean((page.fullscreenEnabled??page.webkitFullscreenEnabled)&&
  (root.requestFullscreen||root.webkitRequestFullscreen))
const standalone=()=>matchMedia('(display-mode: standalone)').matches||
  Boolean((navigator as Navigator&{standalone?:boolean}).standalone)
let attempted=false, transitioning=false, notice=0

function label(){return isFull()?'Vollbild verlassen':'Vollbild'}
function content(text:boolean){
  return icon(isFull()?Minimize:Maximize,19)+(text?' '+label():'')
}
export function fullButton(id='fullscreen',text=false){
  return '<button id="'+id+'" class="'+(text?'':'round')+'" data-fullscreen="'+(text?'text':'icon')+
    '" aria-keyshortcuts="'+(id==='studio-screen'?'Shift+F':'F')+'" aria-label="'+label()+'" title="'+label()+' ('+(id==='studio-screen'?'⇧ F':'F')+')" aria-pressed="'+isFull()+'">'+content(text)+'</button>'
}
function refresh(){
  for(const button of page.querySelectorAll<HTMLButtonElement>('[data-fullscreen]')){
    button.innerHTML=content(button.dataset.fullscreen==='text')
    button.title=label()+(button.id==='studio-screen'?' (⇧ F)':' (F)')
    button.setAttribute('aria-label',label())
    button.setAttribute('aria-pressed',String(isFull()))
  }
}
function hint(){
  const target=page.querySelector('dialog[open]')??page.body
  const badge=page.getElementById('screen-info')??page.createElement('span')
  badge.id='screen-info'
  badge.role='status'
  badge.textContent=capable()?'Vollbild wurde vom Browser blockiert.':standalone()?
    'Marea läuft bereits als App. Öffne den Link im Browser für die Fensteransicht.':
    /iPhone|iPad|iPod/.test(navigator.userAgent)&&/^https?:$/.test(location.protocol)?
    'Für mehr Platz in Safari über „Teilen“ zum Home-Bildschirm hinzufügen.':
    'Dieser Browser unterstützt hier nur die Fensteransicht.'
  target.append(badge)
  clearTimeout(notice)
  notice=window.setTimeout(()=>badge.remove(),3400)
}

async function change(auto=false,preflight=false){
  if(transitioning)return
  attempted=true
  if(!capable()){
    if(!auto)hint()
    return
  }
  transitioning=true
  try{
    if(isFull()){
      if(!auto){
        if(page.exitFullscreen)await page.exitFullscreen()
        else await page.webkitExitFullscreen?.()
      }
    }else if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'})
    else await root.webkitRequestFullscreen?.()
  }catch{
    // An embedded document can still deny a pre-authorized entry. Keep the
    // first actual play gesture available for the normal browser path.
    if(preflight)attempted=false
    if(!auto)hint()
  }
  finally{transitioning=false;refresh()}
}

/** Keep the canvas and overlay UI in the same fullscreen element. Try once
 * within a trusted play action. Never seize the screen again after Escape. */
export function fullscreen(){
  const begin=(preflight=false)=>{
    if(attempted||!preferences.fullscreen||isFull()||document.hidden||
       matchMedia('(display-mode: fullscreen)').matches)return
    void change(true,preflight)
  }
  // Some installed apps and managed browsers already grant automatic
  // fullscreen. A permission query never raises a prompt. Unsupported and
  // denied queries leave the activation-based path untouched.
  if(preferences.fullscreen&&capable()&&navigator.permissions&&
    !location.hash.startsWith('#natur')&&!new URLSearchParams(location.search).has('natur')){
    const access={name:'fullscreen',allowWithoutGesture:true} as unknown as PermissionDescriptor
    void navigator.permissions.query(access).then(result=>{
      if(result.state==='granted'&&!document.querySelector('.atelier'))begin(true)
    }).catch(()=>{})
  }
  const changed=()=>{
    attempted=true
    refresh()
    // WebKit can deliver the native event before the viewport has settled.
    window.dispatchEvent(new Event('resize'))
  }
  document.addEventListener('fullscreenchange',changed)
  document.addEventListener('webkitfullscreenchange',changed)
  window.addEventListener('click',ev=>{
    if(!(ev.target instanceof Element))return
    const button=ev.target.closest<HTMLButtonElement>('[data-fullscreen]')
    if(button){
      if(ev.detail>0)button.blur()
      void change()
    }else if(ev.isTrusted&&ev.target.closest('#play,#continue,#swing,[data-start-round]'))begin()
  },true)
  // Enter after a swing gesture has finished, keeping its coordinates stable.
  window.addEventListener('pointerup',ev=>{
    if(ev.isTrusted&&ev.button===0&&ev.isPrimary&&ev.target===document.getElementById('island')&&document.querySelector('.hud'))begin()
  })
  window.addEventListener('keydown',ev=>{
    // The native button turns Space or Enter into a click. Keep this key
    // out of the round and replay handlers, including the first auto-entry.
    if((ev.code==='Space'||ev.code==='Enter'||ev.code==='NumpadEnter')&&
       ev.target instanceof Element&&ev.target.closest('[data-fullscreen]')){
      ev.stopImmediatePropagation()
      if(ev.repeat)ev.preventDefault()
      return
    }
    if(ev.metaKey||ev.altKey||ev.ctrlKey||ev.isComposing||ev.repeat)return
    if(ev.target instanceof Element&&ev.target.closest('input,textarea,select,[contenteditable=true]'))return
    if(ev.code==='KeyF'&&(!document.querySelector('.atelier')||ev.shiftKey)){
      ev.preventDefault()
      ev.stopImmediatePropagation()
      void change()
    }else if(ev.isTrusted&&document.querySelector('#home-screen')&&ev.target===document.body&&
      (ev.code==='Enter'||ev.code==='Space')&&!document.querySelector('dialog[open]'))begin()
    else if(ev.isTrusted&&document.querySelector('.hud')&&!document.querySelector('dialog[open]')&&
      ['Space','KeyA','KeyD','KeyR','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.code))begin()
  },true)
}
