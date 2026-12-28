import { Library } from './store.js'
import { check, ModeError, normalize, warnings, exportMode, importMode } from './model.js'
import { definition, inspectPreset, copyBuiltin, defaults, shipped } from './presets.js'
import { listSkills } from './skills.js'
import { listTools } from './tools.js'
import { installWorkspaceDefaults } from './session-defaults.js'

const presetSettings = 'agent-preset-registry'
// rc.3 listens for this namespace, not for arbitrary setting changes. Invalidate the roster without
// touching selectedDefault or incrementing its revision. Older clients can always refresh manually.
function invalidate(ctx) {
  try {
    const entry = ctx.get('settings')?.describe({ redactSecrets: true }).find(x => x.ns === presetSettings)
    if (!entry) return false
    ctx.emit('settings/document-updated', entry.ns, entry.revision)
    return true
  } catch { return false }
}
export const writes = new Set(['save', 'delete', 'restore', 'toggle'])
const setDefaultAction = 'setDefault'
const readRaw = config => config.state?.get?.() ?? ''
const visibleMessage = e => String(e?.message || e).slice(0,1500)
const codingPreset = id => id === 'ptc' || id === 'minimal'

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
  const globalId = rows => registry.defaultId ?? rows.find(row => row.isDefault)?.id
  const readSettings = () => ctx.get('settings')?.describe({ redactSecrets: true }) ?? []
  const listWorkspaces = () => ctx.get('workspaceRegistry')?.list() ?? []
  const defaultOptions = (rows, settings) => {
    const codingDisabled = settings.find(row => row.ns === 'ui-settings')?.value?.enabled === false
    return rows.filter(row => !row.broken && !library.failures.has(row.id) &&
      !(codingDisabled && row.name === undefined && codingPreset(row.id)))
  }
  const defaultChoices = (rows, settings) => defaultOptions(rows, settings).map(({ id, name }) => ({ id, name }))
  let workspaceDefaultsReady = false

  async function workspaceDefault(workspaceId) {
    if (library.closed) return
    const presetId = library.state.workspaceDefaults.find(entry => entry.workspaceId === workspaceId)?.presetId
    if (!presetId || library.failures.has(presetId)) return
    try {
      if (codingPreset(presetId)) return defaultOptions(await roster(), readSettings()).find(row => row.id === presetId)?.id
      if (!(await registry.resolve(presetId)).broken) return presetId
    } catch {
      // 外部插件停用或模式加载失败时，交给宿主解析全局默认。
    }
  }

  function bindSessionController(controller) {
    const dispose = installWorkspaceDefaults(controller, workspaceDefault)
    if (!dispose) return
    workspaceDefaultsReady = true
    return () => { workspaceDefaultsReady = false; dispose() }
  }

  async function workspaceDefaultSettings(workspaceId) {
    check(workspaceDefaultsReady, '宿主暂不支持工作区默认模式 / Workspace defaults unavailable')
    check(listWorkspaces().some(workspace => workspace.id === workspaceId), '找不到工作区，请刷新 / Workspace not found. Refresh and try again.')
    return {
      revision: library.state.revision,
      presetId: library.state.workspaceDefaults.find(entry => entry.workspaceId === workspaceId)?.presetId ?? null,
      options: defaultChoices(await roster(), readSettings()),
    }
  }

  async function setDefault(body) {
    const { scope, presetId, workspaceId, revision } = body
    check(scope === 'global' || scope === 'workspace', '默认模式范围无效 / Invalid default scope')
    check(presetId === null || typeof presetId === 'string' && presetId.length > 0, '模式标识无效 / Invalid preset ID')
    const settings = readSettings()
    if (presetId !== null) {
      check(defaultOptions(await roster(), settings).some(row => row.id === presetId), '所选模式不可用，请刷新 / Preset unavailable. Refresh and try again.')
    }
    if (scope === 'workspace') {
      check(workspaceDefaultsReady, '宿主暂不支持工作区默认模式 / Workspace defaults unavailable')
      const workspaces = new Set(listWorkspaces().map(workspace => workspace.id))
      check(workspaces.has(workspaceId), '找不到工作区，请刷新 / Workspace not found. Refresh and try again.')
      return library.saveWorkspaceDefault(body, workspaces)
    }
    const settingsService = ctx.get('settings')
    const global = settings.find(row => row.ns === presetSettings)
    check(global && settingsService?.update, '宿主全局默认设置不可用 / Global settings unavailable')
    check(global.revision === revision, '全局默认模式已在别处修改，请刷新 / Global default changed. Refresh and try again.')
    if (presetId === null) {
      check(settingsService.mutate, '宿主暂不支持恢复 DSH 默认 / Resetting the DSH default is unavailable')
      await settingsService.mutate(presetSettings, [{ op: 'unset', path: ['selectedDefault'] }], revision)
    } else {
      await settingsService.update(presetSettings, { selectedDefault: presetId }, revision)
    }
    return { revision: library.state.revision }
  }

  async function snapshot() {
    const rows = await roster()
    const index = new Map(rows.map(x => [x.id,x]))
    const settings = readSettings()
    const global = settings.find(row => row.ns === presetSettings)
    const assignments = new Map(library.state.workspaceDefaults.map(({ workspaceId, presetId }) => [workspaceId, presetId]))
    // 0.4 将主目录移入默认环境，多个工作区可共用目录。默认模式始终按工作区 ID 匹配。
    const environments = ctx.get('workspaceRegistry')?.environments
    const workspaces = listWorkspaces().map(({ id, title, path, defaultEnvironmentId }) => ({
      id, title, path: defaultEnvironmentId ? environments?.mainDirectory(defaultEnvironmentId) ?? path : path,
      presetId: assignments.get(id) ?? null,
    }))
    const defaultId = globalId(rows)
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
      newSessionDefaults: {
        options: defaultChoices(rows, settings),
        global: { presetId: defaultId ?? null, revision: global?.revision ?? null,
          canReset: typeof ctx.get('settings')?.mutate === 'function' && typeof global?.user?.selectedDefault === 'string' },
        workspaceDefaultsReady, workspaces,
      },
      builtins: rows.filter(r => shipped.includes(r.id)),
      records: library.state.records.map(({ history, ...r }) => {
        const info = index.get(r.id)
        const broken = r.mode.enabled && (library.failures.get(r.id) || info?.broken || (!info && '未注册 / Not registered'))
        return { ...r, history: history.map(({ at, rev, mode }) => ({ at, rev, name: mode.name })),
          isDefault: r.id === defaultId, isWorkspaceDefault: workspaces.some(workspace => workspace.presetId === r.id),
          broken: broken || '', warnings: warnings(r.mode,tools,skills) }
      }) }
  }
  async function run(action, body = {}) {
    return library.run(async () => {
      check(body && typeof body === 'object' && !Array.isArray(body), '请求无效 / Invalid request')
      if (action === 'snapshot') return snapshot()
      if (action === 'workspaceDefault') return workspaceDefaultSettings(body.workspaceId)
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
      check(action === setDefaultAction || writes.has(action), '未知操作 / Unknown action')
      try {
        if (action === setDefaultAction) return await setDefault(body)
        if (action === 'save') normalize(body.mode)
        const defaultId = globalId(await roster())
        const workspaces = new Set(listWorkspaces().map(workspace => workspace.id))
        const defaultIds = new Set(library.state.workspaceDefaults.filter(entry => workspaces.has(entry.workspaceId)).map(entry => entry.presetId))
        defaultIds.add(defaultId)
        const result = await library.commit(action, body, defaultIds)
        return { ...result, notified: invalidate(ctx) }
      } catch (error) {
        if (error instanceof ModeError) throw error
        throw new ModeError(`保存失败 / Could not save: ${visibleMessage(error)}`)
      }
    })
  }
  return { run, bindSessionController, start: () => library.start(), close: () => library.close() }
}
