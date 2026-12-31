import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const endpoint='https://generativelanguage.googleapis.com/v1beta/interactions'
const model='gemini-3.8-flash-tts'

// Fixed, public lines only. No credentials in the client or in the audio files.
export const lines={
  bucht:'Willkommen an der kleinen Bucht. Die Fahne steht gleich hinter dem Wasser.',
  wind:'Der Wind kommt von links. Halte ein wenig dagegen.',
  birdie:'Ein Birdie! Schön gespielt.',
  abend:'Der Hafen leuchtet schon. Noch ein letzter Putt.',
}
const voices=new Set(['Aoede','Puck','Kore','Zephyr','Algieba','Umbriel'])
export function requestFor(line,voice){
  if(!Object.hasOwn(lines,line)||!voices.has(voice))throw Error('Unbekannter Text oder Stimme.')
  return {
    model,store:false,
    input:[{type:'user_input',content:[{
      type:'text',text:lines[line],
      annotations:[{type:'speech_metadata',style:'Warm und ruhig auf Deutsch, natürlich mit einem leichten Lächeln. Als würde man am Meer einem Freund beim Golf zuschauen.'}]
    }]}],
    response_format:{type:'audio',mime_type:'audio/wav',sample_rate:24000},
    generation_config:{speech_config:[{voice}]},
  }
}
export function audioFile(payload){
  const audio=payload.steps?.filter(s=>s.type==='model_output').flatMap(s=>s.content||[])
    .filter(c=>c.type==='audio').at(-1)
  if(typeof audio?.data!=='string')throw Error('Gemini hat keine Audiodatei geliefert.')
  const bytes=Buffer.from(audio.data,'base64')
  if(bytes.length<44||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WAVE'){
    throw Error('Die Antwort ist keine WAV-Datei.')
  }
  return bytes
}

export async function voiceTest(key,line='check',voice='Aoede',send=fetch){
  if(!key?.trim())throw Error('GEMINI_API_KEY fehlt. Lege das Repository-Secret unter Settings → Secrets and variables → Actions an.')
  if(line==='check')return
  const body=requestFor(line,voice)
  const res=await send(endpoint,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(60000),
    headers:{'x-goog-api-key':key.trim(),'Content-Type':'application/json'},
    body:JSON.stringify(body)
  }).catch(()=>{throw Error('Google konnte nicht erreicht werden.')})
  if(!res.ok){
    const help=res.status===429?'Kontingent und Abrechnung prüfen.':res.status===404?
      'Verfügbarkeit von Gemini 3.8 Flash TTS im Projekt prüfen.':'Schlüssel und Berechtigung für die Gemini API prüfen.'
    throw Error('Google meldet HTTP '+res.status+'. '+help)
  }
  return audioFile(await res.json())
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [line='check',voice='Aoede']=process.argv.slice(2)
  try {
    const bytes=await voiceTest(process.env.GEMINI_API_KEY,line,voice)
    if(!bytes)console.log('GEMINI_API_KEY ist gesetzt. Ohne API-Aufruf geprüft.')
    else{
      await mkdir('voice-takes',{recursive:true})
      const name='voice-takes/marea-'+line+'-'+voice+'.wav'
      await writeFile(name,bytes,{mode:0o600})
      console.log('Gespeichert als '+name)
    }
  } catch(err){
    // Do not emit request headers, provider payloads or stack traces to a public job log.
    console.error(err instanceof Error&&err.constructor===Error?err.message:'Sprachausgabe fehlgeschlagen.')
    process.exitCode=1
  }
}
