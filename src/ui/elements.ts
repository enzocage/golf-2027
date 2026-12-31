import type { IconNode } from 'lucide'

export function icon(shape:IconNode,size=20) {
  const paths=shape.map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>')
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+paths.join('')+'</svg>'
}

export function pad(n:number){return String(n).padStart(2,'0')}
export const fmt=(n:number,digits=0)=>n.toFixed(digits).replace('.',',')
export const distance=(n:number)=>fmt(n,n>=10?0:n>=1?1:2)+' m'
export const score=(n:number)=>n===0?'±0':n>0?'+'+n:String(n).replace('-','−')
export const clock=()=>performance.now()/1000
export const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T

export function read<T>(key:string,fallback:T):T{
  try {
    const data=localStorage.getItem('marea.'+key)
    return data?JSON.parse(data) as T:fallback
  } catch{return fallback}
}
export function save(key:string,value:unknown) {
  try{localStorage.setItem('marea.'+key,JSON.stringify(value));return true}
  catch{return false}
}
