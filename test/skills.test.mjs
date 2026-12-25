import test from 'node:test'
import assert from 'node:assert/strict'
import { listSkills, skillRows } from '../skills.js'
import { apply, selectedSkills } from '../skill-provider.js'
import { runtimeResolve } from '../runtime.js'

const skill = (name, modelInvocable = true, userInvocable = true) => ({
  name, description: `Use ${name}`, provider: 'runtime', source: 'runtime',
  invocation: { modelInvocable, userInvocable }, content: `Instructions: ${name}`,
})

test('discovery borrows Standard without a project and exposes only JSON summaries', async () => {
  const diagnostics = []
  const key = {}
  let disposed = false
  const ctx = {
    agentPresets: { async acquireScope(id) {
      assert.equal(id, 'standard')
      return { key, async [Symbol.asyncDispose]() { disposed = true } }
    } },
    get(name) {
      assert.equal(name, 'skills')
      return { async snapshot(options) {
        assert.deepEqual(options, { scope: key })
        assert.equal(disposed, false)
        const entry = { ...skill('user-only', false), path: 'private', resourceBase: { path: 'private' } }
        return { skills: [entry], complete: false }
      } }
    },
  }
  const catalog = await listSkills(ctx, diagnostics)
  assert.equal(disposed, true)
  assert.equal(diagnostics.length, 1)
  assert.deepEqual(JSON.parse(JSON.stringify(catalog)), [{
    name: 'user-only', description: 'Use user-only', provider: 'runtime', source: 'runtime',
    modelInvocable: false, userInvocable: true,
  }])
})

test('discovery handles an unavailable registry, scope fallback and failed providers', async () => {
  const warnings = []
  assert.deepEqual(await listSkills({ get: () => undefined }, warnings), [])
  const ctx = {
    agentPresets: { async acquireScope() { throw new Error('unavailable') } },
    get: () => ({ async snapshot(opts) {
      assert.deepEqual(opts, {})
      return { skills: [skill('global')], complete: true }
    } }),
  }
  assert.equal((await listSkills(ctx, warnings))[0].name, 'global')
  let released = false
  ctx.agentPresets.acquireScope = async () => ({ key: {}, async [Symbol.asyncDispose]() { released = true } })
  ctx.get = () => ({ async snapshot() { throw new Error('private path') } })
  assert.deepEqual(await listSkills(ctx, warnings), [])
  assert.equal(released, true)
  assert.equal(warnings.length, 3)
  assert.doesNotMatch(warnings.join(''), /private path/)
})

test('disabled, unrestricted and selected skill modes generate distinct native rows', () => {
  assert.deepEqual(skillRows([]), [])
  const [filesystem, all] = skillRows('*')
  assert.equal(filesystem.name, '@deepseek-ai/dsh-skill-filesystem')
  assert.equal(all.name, '@deepseek-ai/dsh-tool-skill')
  const [scoped, tool] = skillRows(['a-1', 'a-1', 'b'])
  assert.deepEqual(scoped, filesystem)
  assert.equal(tool.name, 'dsh-mode-studio/skill-provider')
  assert.deepEqual(tool.config.allow, ['a-1', 'b'])
  for (const invalid of [null, 'any', {}, ['*'], [''], ['x--y'], ['UPPER'], ['../foo'], [1]]) {
    assert.throws(() => skillRows(invalid), TypeError)
  }
})

test('allowlists constrain live listing, snapshots and direct loads without changing other modes', async () => {
  const entries = [skill('first'), skill('second')]
  const lookup = { scope: {}, host: 'remote', cwd: '/work', signal: new AbortController().signal }
  const loads = []
  const registry = {
    async list(options) { assert.equal(options, lookup); return entries },
    async snapshot(options) { return { complete: false, skills: await this.list(options) } },
    async get(name, options) { assert.equal(options, lookup); loads.push(name); return entries.find(s => s.name === name) },
  }
  const names = ['first']
  const a = selectedSkills(registry, names)
  const b = selectedSkills(registry, ['second'])
  names.push('second')
  entries.push(skill('new-project-skill'))
  assert.deepEqual(await a.snapshot(lookup), { complete: false, skills: [entries[0]] })
  assert.deepEqual(await b.list(lookup), [entries[1]])
  assert.equal(await a.get('second', lookup), undefined)
  assert.equal(await a.get('new-project-skill', lookup), undefined)
  assert.equal(await a.get('first', lookup), entries[0])
  assert.deepEqual(loads, ['first'])
  assert.equal((await registry.list(lookup)).length, 3)
})

// Electron's Node mode resolves packages inside app.asar; plain Node does not.
let nativeAvailable = true
try { runtimeResolve('@deepseek-ai/dsh-tool-skill') } catch { nativeAvailable = false }
test('installed DSH: native catalog, tool execution and slash invocations all enforce the selection', {
  skip: !nativeAvailable && 'Run with the DSH Electron Node runtime to load its native tool',
}, async () => {
  const hooks = []
  const loads = []
  const entries = [skill('public'), skill('manual', false), skill('model', true, false)]
  let tool
  const agent = { session: { seq: 0, surface: { nodes: [] } } }
  const signal = new AbortController().signal
  const ctx = {
    skills: {
      async list({ scope }) { assert.equal(scope, agent); return entries },
      async snapshot() { return { skills: entries, complete: true } },
      async get(name) { loads.push(name); return entries.find(s => s.name === name) },
    },
    tools: { register(t) { tool = t } },
    workingDirectory: { host: () => undefined, ensure: async () => '/project' },
    on(event, fn) { assert.equal(event, 'agent/pre-step'); hooks.push(fn) },
    get: () => undefined,
  }
  const [filesystem, row] = skillRows(entries.map(s => s.name))
  assert.match(filesystem.config.customSkillDirs[0], /dsh-agent-preset[\\/]skills$/)
  apply(ctx, row.config)
  entries.push(skill('later'))
  assert.equal(tool.name, 'skill')
  const execute = name => tool.execute({ name }, { agent, signal })
  assert.equal((await execute('public')).content, 'Instructions: public')
  await assert.rejects(execute('later'), { code: 'SKILL_NOT_FOUND' })
  await assert.rejects(execute('manual'), { code: 'SKILL_NOT_MODEL_INVOCABLE' })
  const messages = [{ source: { kind: 'user' }, content: [{ type: 'text', text: '/manual /later /model' }] }]
  const step = { messages, agent, signal }
  const run = hooks.reduceRight((next, hook) => () => hook(step, next), async () => ({ kind: 'accept', messages }))
  const result = await run()
  const sources = result.messages.map(m => m.source)
  assert.deepEqual(sources.find(s => s.kind === 'skill-catalog').entries.map(e => e.name), ['public', 'model'])
  assert.deepEqual(sources.filter(s => s.kind === 'skill-invocation').map(s => s.name), ['manual'])
  assert.equal(loads.includes('later'), false)
})
