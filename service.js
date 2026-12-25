import { Library } from './store.js'
import { check, ModeError, normalize, warnings, exportMode, importMode } from './model.js'
import { definition, inspectPreset, copyBuiltin, defaults, shipped } from './presets.js'
import { listSkills } from './skills.js'
import { listTools } from './tools.js'

// rc.3 listens for this namespace, not for arbitrary setting changes. Invalidate the roster without
// touching selectedDefault or incrementing its revision. Older clients can always refresh manually.
function invalidate(ctx) {
  try {
    const entry = ctx.get('settings')?.describe({ redactSecrets: true }).find(x => x.ns === 'agent-preset-registry')
    if (!entry) return false
    ctx.emit('settings/document-updated', entry.ns, entry.revision)
    return true
  } catch { return false }
}
export const writes = new Set(['save', 'delete', 'restore', 'toggle'])
const readRaw = config => config.state?.get?.() ?? ''
const visibleMessage = e => String(e?.message || e).slice(0,1500)

export function createStudio(ctx, config) {
  const registry = ctx.agentPresets
  const library = new Library({
    register: r => registry.register(definition(r)),
    async verify(record) {
      const status = await registry.resolve(record.id)
      check(!status.broken, status.broken)
      await inspectPreset(ctx, record)
    },
    async persist(expected, raw) {
      const entry = ctx.fiber.entry
      check(entry && readRaw(config) === expected, '配置已变更，请刷新 / Configuration changed')
      await ctx.configEditor.edit(entry, current => {
        check((current.state ?? '') === expected, '配置冲突，未覆盖 / Configuration conflict')
        return { ...current, state: raw }
      })
    },
  }, readRaw(config))
  const record = id => {
    const r = library.state.records.find(item => item.id === id)
    check(r, '找不到模式 / Mode not found')
    return r
  }
  const roster = async () => (await registry.remoteExportList()).presets
  async function snapshot() {
    const rows = await roster()
    const index = new Map(rows.map(x => [x.id,x]))
    const notices = []
    const selected = [...new Set(library.state.records.flatMap(x => x.mode.tools))]
    const tools = await listTools(ctx, selected, notices)
    let servers = []
    try {
      servers = (ctx.get('mcpManager')?.list() ?? []).map(({ name, status }) => ({ name, state: status.state }))
    } catch { /* listTools has already reported the failed optional provider. */ }
    let skills = []
    try { skills = await listSkills(ctx, notices) } catch (e) { notices.push(visibleMessage(e)) }
    return { revision: library.state.revision, defaults: defaults(ctx), tools, skills, servers, notices,
      builtins: rows.filter(r => shipped.includes(r.id)),
      records: library.state.records.map(({ history, ...r }) => {
        const info = index.get(r.id)
        const broken = r.mode.enabled && (library.failures.get(r.id) || info?.broken || (!info && '未注册 / Not registered'))
        return { ...r, history: history.map(({ at, rev, mode }) => ({ at, rev, name: mode.name })),
          isDefault: !!info?.isDefault, broken: broken || '', warnings: warnings(r.mode,tools,skills) }
      }) }
  }
  async function run(action, body = {}) {
    return library.run(async () => {
      check(body && typeof body === 'object' && !Array.isArray(body), '请求无效 / Invalid request')
      if (action === 'snapshot') return snapshot()
      if (action === 'builtin') return copyBuiltin(ctx, body.id)
      if (action === 'import') return importMode(body.json)
      if (action === 'export') return exportMode(body.mode ?? record(body.id).mode)
      if (action === 'config') {
        const r = record(body.id)
        if (r.mode.enabled && library.active.has(r.id)) return { text: (await registry.readDocument(r.id)).content }
        return { text: JSON.stringify(definition(r).plugins, null, 2) }
      }
      if (action === 'version') {
        const r = record(body.id)
        const version = r.rev === body.rev ? r : r.history.find(v => v.rev === body.rev)
        check(version, '此版本已过期 / Revision unavailable')
        return { mode: version.mode, rev: version.rev, at: version.at }
      }
      if (action === 'preview') {
        const r = record(body.id)
        check(r.mode.enabled && library.active.has(r.id), '请先启用模式 / Enable this mode first')
        check(!body.rev || r.rev === body.rev, '版本已过期，请刷新 / Refresh to see changes')
        return inspectPreset(ctx, r)
      }
      check(writes.has(action), '未知操作 / Unknown action')
      if (action === 'save') normalize(body.mode)
      const defaultId = (await roster()).find(x => x.isDefault)?.id
      try {
        const result = await library.commit(action, body, defaultId)
        return { ...result, notified: invalidate(ctx) }
      } catch (error) {
        if (error instanceof ModeError) throw error
        throw new ModeError(`保存失败 / Could not save: ${visibleMessage(error)}`)
      }
    })
  }
  return { run, start: () => library.start(), close: () => library.close() }
}
