import test from 'node:test'
import { strict as assert } from 'node:assert'
import { voiceTest, lines, requestFor } from '../scripts/voice.mjs'

test('Secret presence check makes no request and leaks no credentials',async()=>{
  let called=false
  const send=async()=>{called=true}
  await assert.rejects(voiceTest('', 'check','Aoede',send),/GEMINI_API_KEY fehlt/)
  assert.equal(await voiceTest('test-only','check','Aoede',send),undefined)
  await assert.rejects(voiceTest('test-only','unknown','Aoede',send))
  await assert.rejects(voiceTest('test-only','wind','bad voice',send))
  assert.equal(called,false)
})
test('German speech request is fixed to documented Gemini REST endpoint and WAV output',async()=>{
  const send=async(url,params)=>{
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions')
    assert.equal(params.headers['x-goog-api-key'],'test-only')
    assert.equal(params.redirect,'error')
    assert.ok(!params.body.includes('test-only'))
    const body=JSON.parse(params.body)
    assert.equal(body.store,false)
    assert.equal(body.model,'gemini-3.8-flash-tts')
    assert.equal(body.input[0].content[0].text,lines.wind)
    assert.equal(body.response_format.mime_type,'audio/wav')
    const sample=Buffer.alloc(64)
    sample.write('RIFF',0)
    sample.write('WAVE',8)
    return Response.json({steps:[{type:'model_output',content:[{type:'audio',data:sample.toString('base64')}]}]})
  }
  assert.ok(Buffer.isBuffer(await voiceTest('test-only','wind','Aoede',send)))
  assert.throws(()=>requestFor('../','Aoede'))
  await assert.rejects(voiceTest('test-only','wind','Puck',async()=>new Response('test-only',{status:403})),
    e=>e.message.includes('HTTP 403')&&!e.message.includes('test-only'))
})
