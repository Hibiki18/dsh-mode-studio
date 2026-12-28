import test from 'node:test'
import assert from 'node:assert/strict'
import { listTools, nativeNames, toolRows } from '../tools.js'
import { definition } from '../presets.js'
import { makeMode } from '../model.js'
import { runtimeRequire } from '../runtime.js'
import manifest from '../package.json' with { type: 'json' }

const shell = process.platform === 'win32' ? 'pwsh' : 'bash'
const otherShell = shell === 'pwsh' ? 'bash' : 'pwsh'
const index = tools => new Map(tools.map(tool => [tool.name, tool]))
const host = (tools = [], servers = []) => ({
  get(key) {
    if (key === 'mcpManager') return { list: () => servers, probe: () => assert.fail('discovery must not probe a server') }
    return {}
  },
  tools: { getAll(...args) { assert.equal(args.length, 0); return tools } },
})

test('catalog and provider rows are deterministic, detached, JSON-safe, and platform-specific', async () => {
  const entries = await listTools(host())
  assert.deepEqual(entries.map(t => t.name), nativeNames)
  assert.equal(new Set(nativeNames).size, nativeNames.length)
  assert.ok(nativeNames.includes(shell))
  for (const invalid of [otherShell, 'skill', 'run_code']) assert.ok(!nativeNames.includes(invalid))
  for (const e of entries) {
    assert.ok(e.group && e.zh && e.en && e.source === 'native' && !e.unavailable)
    assert.ok(toolRows([e.name]).length)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(entries)), entries)
  const rows = toolRows(nativeNames)
  assert.deepEqual(rows, toolRows([...nativeNames].reverse().concat(nativeNames)))
  assert.deepEqual(JSON.parse(JSON.stringify(rows)), rows)
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length)
  rows.find(r => r.id === 'tool-fs').config.read = false
  assert.equal(toolRows(['read'])[0].config.read, true)
})

test('allowlist-only names, an empty selection and the other platform cannot load a module', () => {
  assert.deepEqual(toolRows([]), [])
  assert.deepEqual(toolRows([otherShell, 'skill', 'run_code', 'third_party', 'mcp__a__foo',
    'cua_run_code', 'load_workspace_dependencies', 'team_task_create', 'constructor', '__proto__',
    'cordis:group', '../script.js', '@deepseek-ai/dsh-tool-fs', { name: 'read' }]), [])
  assert.equal(toolRows([shell])[0].name, `@deepseek-ai/dsh-tool-${shell}`)
  assert.equal(toolRows([shell])[0].config.enableRunInBackground, false)
  assert.equal(toolRows([shell, 'job_output'])[0].config.enableRunInBackground, true)
})

test('registers only requested file and web switches and coalesces shared providers', () => {
  const rows = toolRows(['read_image', 'read_image', 'apply_patch', 'glob', 'grep', 'web_fetch', 'todo_write'])
  const get = id => rows.find(r => r.id === id)?.config
  assert.equal(rows.length, 4)
  assert.deepEqual(get('tool-fs'), { read: false, readImage: true, write: false, edit: false, applyPatch: true })
  assert.deepEqual(get('tool-fs-search'), { sampleOverCapGlobResults: false })
  assert.deepEqual(get('tool-web'), { search: false, fetch: true, searchTimeoutMs: 60000 })
  assert.deepEqual(get('tool-todo'), { allowParallelInProgress: true })
  assert.equal(toolRows(['edit'])[0].config.applyPatch, false)
  assert.equal(toolRows(['web_search'])[0].config.fetch, false)
})

test('delegation and planning mount only requested capabilities and isolate their services', () => {
  const rows = toolRows(['subagent', 'list_subagent_models', 'subagent_fork', 'workflow', 'send_message', 'exit_plan_mode'])
  const get = id => rows.find(r => r.id === id)
  assert.equal(get('tool-subagent').config.modelDiscovery, true)
  assert.equal(get('tool-subagent-fork').name, get('tool-subagent').name)
  assert.equal(get('tool-subagent-fork').config.provider, 'fork')
  assert.equal(get('tool-subagent-control').config.interrupt, false)
  assert.equal(toolRows(['interrupt_agent'])[0].config.interrupt, true)
  assert.equal(toolRows(['subagent'])[0].config.modelDiscovery, false)
  assert.deepEqual(get('planning').isolate, { planMode: true })
  assert.ok(get('planning').config[0].config.section.includes('exit_plan_mode'))
  assert.equal(toolRows(['plugin_manager'])[0].name, '@deepseek-ai/dsh-plugin-manager/tools')
  assert.equal(toolRows(['plugin_market'])[0].name, '@deepseek-ai/dsh-plugin-market/tools')
})

test('legacy workflow keeps its saved selection but requires both native providers', async () => {
  const mode = makeMode({ name: '旧模式', tools: ['workflow', 'read'], skills: ['office'] })
  const { plugins } = definition({ id: 'test', mode })
  const group = plugins.find(p => p.id === 'delegation')
  const allow = plugins.find(p => p.id === 'tool-registry-native').config.allow
  const catalog = index(await listTools(host([{ name: 'workflow' }]), mode.tools))
  assert.deepEqual(mode.tools, ['workflow', 'read'])
  if (nativeNames.includes('workflow')) {
    assert.deepEqual(group.isolate, { workflowEngine: true })
    assert.deepEqual(group.config.map(r => r.id), ['workflow-ptc', 'tool-workflow'])
    assert.deepEqual(allow, ['workflow', 'read', 'skill'])
    assert.equal(catalog.get('workflow').unavailable, undefined)
  } else {
    assert.equal(group, undefined)
    assert.deepEqual(toolRows(['workflow']), [])
    assert.deepEqual(allow, ['read', 'skill'])
    assert.deepEqual(plugins.find(p => p.id === 'studio-prompt').config.mode.tools, ['read'])
    assert.match(catalog.get('workflow').unavailable, /workflow unavailable/)
  }
})

test('installed DSH accepts the manifest and resolves all native tool providers', { skip: !process.versions.electron }, () => {
  const boot = runtimeRequire('@deepseek-ai/dsh-app-boot')
  if (boot.evaluatePluginCompatibility) {
    for (const version of ['0.3.0-rc.3', '0.4.0-rc.1', '0.4.0', boot.getDshRuntimeVersion()]) {
      assert.equal(boot.evaluatePluginCompatibility(manifest, {}, version), undefined, version)
    }
    assert.ok(boot.evaluatePluginCompatibility(manifest, {}, '0.5.0'))
  }
  for (const row of toolRows(nativeNames).flatMap(r => r.group ? r.config : [r])) {
    assert.ok(runtimeRequire(row.name), row.name)
  }
})

test('discovers only live unscoped registrations, updates on refresh, and projects only catalog data', async () => {
  const registrations = [
    { name: 'global_tool', execute() { assert.fail() }, parameters: { private: true } },
    { name: 'global_tool' }, { name: 'read' }, { name: 'skill' }, { name: 'team_task_get' },
    { name: 'cua_run_code' }, { name: 'load_workspace_dependencies' }, { name: 'bad name' },
  ]
  const ctx = host(registrations)
  ctx.agentPresets = { acquireScope() { assert.fail('do not inspect a different preset') } }
  const catalog = index(await listTools(ctx, ['sibling_only']))
  assert.equal(catalog.size, nativeNames.length + 5)
  assert.equal(catalog.get('global_tool').source, 'plugin')
  assert.equal(catalog.get('global_tool').risk, true)
  assert.equal(catalog.get('global_tool').parameters, undefined)
  assert.equal(catalog.get('global_tool').execute, undefined)
  assert.ok(catalog.get('sibling_only').unavailable)
  assert.equal(catalog.get('read').source, 'native')
  assert.equal(catalog.get('team_task_get').group, 'agents')
  assert.equal(catalog.get('cua_run_code').risk, true)
  assert.equal(catalog.get('load_workspace_dependencies').source, 'native')
  registrations.splice(0, registrations.length, { name: 'just_added' })
  const refreshed = index(await listTools(ctx, ['global_tool']))
  assert.ok(refreshed.get('global_tool').unavailable)
  assert.equal(refreshed.get('just_added').unavailable, undefined)
  assert.ok(!refreshed.has('team_task_get'))
})

test('MCP discovery diagnoses stale tools and servers without exposing errors or making requests', async () => {
  const registrations = ['mcp__dev__build', 'mcp__dev__repo__search', 'mcp__solo__ping', 'mcp__lazy__load_tools',
    'list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'].map(name => ({ name }))
  const servers = [
    { name: 'dev', status: { state: 'reconnecting', lastError: 'sensitive transport error' } },
    { name: 'dev__repo', status: { state: 'connected' } },
    { name: 'old', status: { state: 'disabled' } },
  ]
  const ctx = host(registrations, servers)
  const tools = await listTools(ctx, ['mcp__old__status', 'mcp__lazy__query'])
  const catalog = index(tools)
  for (const { name } of registrations) assert.equal(catalog.get(name).source, 'mcp')
  assert.match(catalog.get('mcp__dev__build').unavailable, /reconnecting/)
  assert.equal(catalog.get('mcp__dev__repo__search').unavailable, undefined)
  assert.equal(catalog.get('mcp__solo__ping').unavailable, undefined)
  assert.match(catalog.get('mcp__old__status').unavailable, /disabled/)
  assert.match(catalog.get('mcp__lazy__query').unavailable, /load_tools/)
  assert.doesNotMatch(JSON.stringify(tools), /sensitive transport error/)
  servers[0].status.state = 'connected'
  assert.equal(index(await listTools(ctx)).get('mcp__dev__build').unavailable, undefined)
})

test('missing services, PTC and registry errors retain useful native rows and diagnose saved selections', async () => {
  const ctx = { get: () => undefined, tools: { getAll() { throw Error('internal details') } } }
  const notices = []
  const catalog = index(await listTools(ctx, ['custom_tool', otherShell], notices))
  assert.deepEqual(notices, [catalog.get('custom_tool').unavailable])
  assert.match(catalog.get('custom_tool').unavailable, /registry/)
  assert.doesNotMatch(catalog.get('custom_tool').unavailable, /internal details/)
  assert.match(catalog.get('plugin_manager').unavailable, /profileContext/)
  assert.match(catalog.get('schedule_view').unavailable, /schedule/)
  assert.match(catalog.get(otherShell).unavailable, new RegExp(shell))
  const ptc = index(await listTools(host([{ name: 'run_code' }]), ['custom_tool']))
  assert.equal(ptc.has('run_code'), false)
  assert.match(ptc.get('custom_tool').unavailable, /PTC/)
})

test('a failing optional manager does not erase regular plugin and standalone MCP registrations', async () => {
  const ctx = host([{ name: 'report' }, { name: 'mcp__standalone__report' }])
  ctx.get = key => key === 'mcpManager' ? { list() { throw Error('private details') } } : {}
  const notices = []
  const catalog = index(await listTools(ctx, [], notices))
  assert.equal(catalog.get('report').source, 'plugin')
  assert.equal(catalog.get('mcp__standalone__report').source, 'mcp')
  assert.equal(catalog.get('mcp__standalone__report').unavailable, undefined)
  assert.equal(notices.length, 1)
  assert.match(notices[0], /MCP/)
  assert.doesNotMatch(notices[0], /private details/)
})
