import { allowed, check, makeMode, normalize, estimate } from './model.js'
import { runtimeRequire } from './runtime.js'
import { toolRows, nativeNames } from './tools.js'
import { skillRows } from './skills.js'

const native = (id, config) => ({ id, name: `@deepseek-ai/dsh-${id}`, ...(config && { config }) })
export function definition({ id, mode }) {
  // 只调整运行时副本，保留原配置与历史。避免旧的 workflow 选择授权给同名第三方工具。
  if (mode.tools.includes('workflow') && !nativeNames.includes('workflow')) {
    mode = { ...mode, tools: mode.tools.filter(name => name !== 'workflow') }
  }
  const c = mode.context
  const plugins = [
    { id: 'studio-prompt', name: 'dsh-mode-studio/prompt', config: { mode } },
    native('tool-registry-native', { allow: allowed(mode) }),
  ]
  if (!c.cwd) plugins.push(native('working-directory-context', { required: false }))
  if (c.time) plugins.push(native('time-context'))
  if (c.project) plugins.push(native('agent-instructions', { maxBytes: 65536 }))
  plugins.push(...toolRows(mode.tools), ...skillRows(mode.skills))
  if (c.compact) plugins.push({ id: 'compaction', group: true, name: 'cordis:group', isolate: { compaction: true },
    config: [native('compaction-basic'), ...(c.manual ? [native('command-compact')] : [])] })
  return { id, name: mode.name, description: mode.description, order: 50, plugins }
}
export const shipped = ['chat','standard','cordis','ptc','minimal']

// The input is a live, read-only host declaration, never uploaded YAML. Do not execute Loader expressions
// or copy arbitrary third-party modules, configs, or service credentials into an editable template.
export async function copyBuiltin(ctx, id) {
  check(shipped.includes(id), '请选择内置模式 / Select a built-in mode')
  const doc = await ctx.agentPresets.readDocument(id)
  const yaml = runtimeRequire('yaml')
  const rows = yaml.parse(doc.content, { logLevel: 'silent', maxAliasCount: 0 })
  const row = key => rows.find(r => r.id === key)
  const persona = row('persona')?.config || {}
  const allow = row('tool-registry-native')?.config?.allow
  const registry = ctx.agentPresets
  const lease = await registry.acquireScope(id)
  let visible
  try { visible = ctx.tools.getAll(lease.key).map(t => t.name) }
  finally { await lease[Symbol.asyncDispose]() }
  const flattened = rows.filter(r => r.disabled !== true).flatMap(r => r.group ? r.config : [r]).filter(r => r.disabled !== true)
  const modules = new Set(flattened.map(r => r.name))
  // PTC exposes run_code rather than the underlying native tool set. Convert supported providers only.
  const convertible = nativeNames.filter(n => n !== 'interrupt_agent' && toolRows([n]).some(r =>
    r.group ? r.config.some(p => modules.has(p.name)) : modules.has(r.name)))
  const dynamic = convertible.filter(n => n.startsWith('web_') || n.startsWith('document_'))
  const tools = (allow ?? (id === 'ptc' ? convertible : [...visible, ...dynamic]))
    .filter(n => !['skill','run_code','mode_studio'].includes(n))
  const runtime = persona.includeRuntimeContext !== false
  const mode = makeMode({ name: `${doc.name || id} · copy`, description: doc.description || '', enabled: false,
    strategy: persona.complete ? 'replace' : 'append', prefix: persona.prefix || '', prompt: persona.suffix || '', tools,
    skills: row('tool-skill') ? '*' : [], context: { time: !!row('time-context'), runtime, cwd: runtime,
      project: runtime && !!row('agent-instructions'), compact: !!row('compaction'),
      manual: !!row('compaction')?.config?.some(r => r.id === 'command-compact') } })
  return normalize(mode)
}

export function defaults(ctx) {
  const selected = ctx.get('agentDefaultModel')?.currentSelection?.()
  return { model: selected?.model || 'model', provider: selected?.provider || 'provider', platform: process.platform,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }
}
export async function inspectPreset(ctx, record, renderer = runtimeRequire('@deepseek-ai/dsh-system-prompt')) {
  const lease = await ctx.agentPresets.acquireScope(record.id)
  try {
    const { model, provider } = defaults(ctx)
    const assembly = await ctx.systemPrompt.assemble({ scope: lease.key, modelSelection: { model, provider } })
    const text = renderer.renderPrompt(assembly)
    const tools = assembly.tools.map(t => t.name)
    const lookup = ctx.tools.getAll(lease.key).map(t => t.name)
    const expected = allowed(record.mode)
    const extra = [...new Set([...tools, ...lookup])].filter(n => !expected.includes(n))
    check(!extra.length, '发现白名单以外的工具 / Tools outside allowlist: ' + extra.join(', '))
    const missing = expected.filter(n => !tools.includes(n) || !lookup.includes(n))
    const schemas = JSON.stringify(assembly.tools)
    return { text, model, provider, tools, missing, tokens: estimate(text), toolTokens: tools.length ? estimate(schemas) : 0,
      sections: assembly.sections.filter(s => s.text?.trim()).map(s => s.name), contexts: assembly.contexts.map(c => c.name) }
  } finally { await lease[Symbol.asyncDispose]() }
}
