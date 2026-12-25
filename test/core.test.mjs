import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { allowed, exportMode, importMode, makeMode, normalize, render, estimate, warnings } from '../model.js'
import { Library, change, decode, emptyState } from '../store.js'
import { definition, inspectPreset } from '../presets.js'
import { apply } from '../prompt.js'
import { handler, studioTool } from '../transport.js'
import { runtimeRequire } from '../runtime.js'

const mode = makeMode({ name:'写作', prompt:'{{mode_name}} · {{model}} · {{style}} · {{time}}', variables:[{name:'style',value:'{{model}}'}] })
test('single-pass expansion preserves escapes and literal replacement values, uses the selected model', () => {
  const c = normalize({...mode, prefix:'\\{{untouched}}', context:{identity:true,model:true,mode:true,platform:true}})
  const text = render(c,{model:'example',now:new Date('2025-12-31T16:02:03Z'),timezone:'Asia/Hong_Kong',platform:'win32'})
  assert.equal(text.after,'写作 · example · {{model}} · 00:02:03')
  assert.match(text.before,/DeepSeek Harness.*example.*写作.*win32.*\{\{untouched\}\}/s)
  assert.ok(estimate(text.before)>10)
  assert.throws(()=>normalize({...mode,prompt:'{{x}}'}),/Unknown variable/)
  assert.throws(()=>normalize({...mode,variables:[{name:'model',value:'test'}]}),/variable/)
})
test('untrusted imports cannot provide an ID, plugins, scripts, context coercion or malformed skills', () => {
  const raw = exportMode(mode)
  assert.deepEqual(importMode(JSON.stringify(raw)),{ ...mode, enabled:false })
  for(const bad of [{plugins:[]},{id:'standard'},{skills:['../x']},{tools:['skill']},{context:{project:1}},{strategy:'eval'}, {name:' '}]) {
    assert.throws(()=>importMode(JSON.stringify({...raw,mode:{...mode,...bad}})))
  }
  assert.throws(()=>importMode('{"__proto__":{}}'))
  assert.throws(()=>importMode('!!js process.exit()'))
  assert.throws(()=>importMode(JSON.stringify({...raw,version:2})))
})
test('empty, scoped and skill-enabled presets always have explicit native allowlists', () => {
  for (const m of [mode, {...mode,tools:['read','plugin_a','mcp__my__task'],skills:['office']}, {...mode,skills:'*'}]) {
    const { plugins }=definition({id:'test',mode:m})
    assert.deepEqual(plugins.find(x=>x.id==='tool-registry-native').config.allow,allowed(m))
    assert.equal(plugins.some(x=>x.name==='plugin_a'),false)
    assert.equal(plugins.some(x=>x.id==='tool-skill'),!!m.skills.length)
  }
  const m = {...mode,tools:['document_render','pwsh','custom'],skills:['unknown']}
  assert.ok(warnings(m,[],[]).length>=5)
})
test('replacement emits a complete section without runtime context, append retains inherited sections', () => {
  const sections=[];let suppressed=0
  const ctx={systemPrompt:{section:s=>sections.push(s),suppressRuntimeContext(){suppressed++}}}
  apply(ctx,{mode});assert.equal(sections.length,1);assert.equal(sections[0].complete,true)
  assert.match(sections[0].text({modelSelection:{model:'TheModel'}}),/TheModel/)
  apply(ctx,{mode:{ ...mode,strategy:'append',context:{runtime:true} }})
  assert.equal(suppressed,1);assert.equal(sections.filter(s=>!s.complete).length,2)
  assert.ok(sections.every(s=>!s.interpolate))
})
test('stable id, bounded history, rollback as new revision, stale and default protections', () => {
  let s=change(emptyState(),'save',{mode,revision:0}).next
  const id=s.records[0].id
  for(let i=0;i<19;i++) s=change(s,'save',{id,mode:{...mode,name:`Rev ${i}`},revision:s.revision}).next
  assert.equal(s.records[0].history.length,15)
  s=change(s,'restore',{id,revision:20,rev:12}).next
  assert.equal(s.records[0].mode.name,'Rev 10');assert.equal(s.records[0].rev,21)
  assert.equal(s.records[0].history[0].rev,20)
  assert.deepEqual(decode(JSON.stringify(s)),s)
  assert.throws(()=>change(s,'delete',{id,revision:20}),/Stale/)
  assert.throws(()=>change(s,'delete',{id,revision:21},new Set([id])),/default/)
  assert.throws(()=>change(s,'toggle',{id,revision:21,enabled:false},new Set([id])),/default/)
  assert.throws(()=>change(s,'save',{mode:s.records[0].mode,revision:21}),/in use/)
  assert.equal(change(s,'delete',{id,revision:21}).next.records.length,0)
})
test('two modes survive reload; rejected activation and persistence restore the previous registration', async () => {
  let raw='',fail='';const active=new Map()
  const adapter={register:async r=>{assert.ok(!active.has(r.id));active.set(r.id,r.mode.name);return async()=>active.delete(r.id)},
    verify:async()=>{if(fail==='verify') throw Error(fail)},persist:async(expected,value)=>{assert.equal(raw,expected);if(fail==='persist') throw Error(fail);raw=value}}
  const lib=new Library(adapter,raw)
  const {id}=await lib.commit('save',{revision:0,mode})
  await lib.commit('save',{revision:1,mode:{...mode,name:'第二个'}})
  const previous=raw
  for(fail of ['verify','persist']) {
    await assert.rejects(lib.commit('save',{id,revision:2,mode:{...mode,name:'bad'}}))
    assert.equal(raw,previous);assert.equal(active.get(id),mode.name);assert.equal(active.size,2)
  }
  await lib.close();assert.equal(active.size,0);fail=''
  const restored=new Library(adapter,raw);await restored.start();assert.equal(active.size,2)
  await restored.commit('toggle',{id,revision:2,enabled:false});assert.equal(active.size,1)
  await restored.commit('restore',{id,revision:3,rev:1});assert.equal(active.size,2)
  await restored.commit('delete',{id,revision:4});assert.equal(active.size,1)
  await restored.close();assert.equal(active.size,0)
})
test('preset inspection rejects extra tools and always releases its lease',async()=>{
  let disposed=0
  const key={}, tools=[{name:'read'}]
  const ctx={agentPresets:{acquireScope:async()=>({key,[Symbol.asyncDispose]:()=>disposed++})},
    get:()=>undefined,systemPrompt:{assemble:async({scope})=>{assert.equal(scope,key);return {sections:[],contexts:[],tools}}},tools:{getAll:()=>tools}}
  const renderer={renderPrompt:()=> 'ready'}
  await assert.rejects(inspectPreset(ctx,{id:'a',mode},renderer),/outside allowlist/)
  const result=await inspectPreset(ctx,{id:'a',mode:{...mode,tools:['read','web_fetch']}},renderer)
  assert.deepEqual(result.missing,['web_fetch']);assert.equal(disposed,2)
})
test('browser transport requires authenticated same-origin owner; tool writes require a one-time approval',async()=>{
  let writes=0
  const svc={run:async action=>action==='snapshot'?{records:[]}:({count:++writes})}
  const headers={'x-dsh-mode-studio':'1','content-type':'application/json',host:'127.0.0.1:5119',origin:'http://127.0.0.1:5119'}
  async function post(h,kind='owner'){
    const req=Object.assign(Readable.from([Buffer.from(JSON.stringify({action:'save'}))]),{method:'POST',headers:h})
    const res={writeHead(status){this.status=status},end(){}}
    await handler(svc)(req,res,{principal:{kind}});return res.status
  }
  assert.equal(await post(headers,'guest'),403);assert.equal(await post({...headers,origin:'https://other.test'}),403)
  assert.equal(await post(headers),200);assert.equal(writes,1)
  const tool=studioTool(svc);const args={action:'save',body:JSON.stringify({mode,revision:0})}
  const exec=response=>({agent:{ctx:{get:()=>({request:async()=>response})}},signal:new AbortController().signal})
  await assert.rejects(tool.execute({action:'setDefault'},exec('allowed-once')),/不支持/);assert.equal(writes,1)
  await assert.rejects(tool.execute(args,exec('rejected')));assert.equal(writes,1)
  assert.equal(await tool.execute(args,exec('allowed-once')),'{"count":2}')
})
test('installed DSH: native registry blocks unselected names and installed prompt renderer preserves literals', {skip:!process.versions.electron},()=>{
  const root=runtimeRequire('@deepseek-ai/dsh-tool-registry-native')
  const renderer=runtimeRequire('@deepseek-ai/dsh-system-prompt')
  let registry
  root.apply({tools:{setRoot:r=>registry=r}},{allow:['read']})
  const source={getAll:()=>[{name:'read'},{name:'write'}],get:name=>({name})}
  registry.include(source)
  assert.equal(registry.get('write'),undefined);assert.equal(registry.get('read').name,'read')
  assert.deepEqual(registry.getAll().map(x=>x.name),['read'])
  const sections=[]
  apply({systemPrompt:{section:s=>sections.push({...s,text:s.text({modelSelection:{model:'DSH'}})}),suppressRuntimeContext(){}}},{mode})
  assert.match(renderer.renderPrompt({sections,variables:{}}),/写作 · DSH · \{\{model\}\}/)
})
