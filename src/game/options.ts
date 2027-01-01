import { read, save } from '../ui/elements.ts'

export const defaults={
  guide:true, grid:true, pin:true, recommendation:true, captions:false, forecast:true,
  tutorials:true, reactions:true, fullscreen:true, pace:1, quality:'auto', reducedMotion:false, turn:'both', touch:'auto',
  effects:.86, music:.2, wind:.7, ambient:.7, muted:false, stick:'right'
}
export type Options=typeof defaults
export function options():Options {
  const values=read<Partial<Options>&{voices?:number}>('options',defaults)
  const out={...defaults}
  for(const key of Object.keys(defaults) as (keyof Options)[]){
    const value=values?.[key]
    if(typeof value!==typeof defaults[key])continue
    if(typeof value==='number'&&(!Number.isFinite(value)||value<0||value>1))continue
    Object.assign(out,{[key]:value})
  }
  if(values && typeof values==='object' && !('wind' in values)&&'voices' in values){
    out.wind=out.ambient
    const voices=Number(values.voices)
    if(voices>=0&&voices<=1)out.ambient=voices
  }
  if(out.pace<.4)out.pace=1
  if(out.music===.5&&!read('music-control',false))out.music=.2
  return out
}
export const preferences=options()
export function keep(){save('music-control',true);save('options',preferences)}
