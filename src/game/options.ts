import { read, save } from '../ui/elements'

export const defaults={
  guide:true, grid:true, pin:true, recommendation:true, captions:false, forecast:true,
  tutorials:true, pace:1, quality:'auto', reducedMotion:false, turn:'both',
  effects:.86, music:.5, voices:.7, ambient:.7, muted:false, stick:'right'
}
export type Options=typeof defaults
export function options():Options {
  const values=read('options',defaults)
  const out={...defaults}
  for(const key of Object.keys(defaults) as (keyof Options)[]){
    const value=values?.[key]
    if(typeof value!==typeof defaults[key])continue
    if(typeof value==='number'&&(!Number.isFinite(value)||value<0||value>1))continue
    Object.assign(out,{[key]:value})
  }
  if(out.pace<.4)out.pace=1
  return out
}
export const preferences=options()
export function keep(){save('options',preferences)}
