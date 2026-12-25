import { randomUUID } from 'node:crypto'
import { check, normalize, ModeError } from './model.js'

const historyLimit = 15
const sizeLimit = 6 * 1024 * 1024
export const emptyState = () => ({ version: 1, revision: 0, records: [], workspaceDefaults: [] })
function checkRevision(state, revision) {
  check(state.revision === revision, '配置已在别处修改。请先导出草稿，再刷新 / Stale revision. Export the draft before refreshing.')
}
export function encode(state) {
  const raw = JSON.stringify(state)
  check(Buffer.byteLength(raw) <= sizeLimit, '配置超过 6 MiB，请减少提示词长度或导出后清理旧模式 / Configuration exceeds 6 MiB')
  return raw
}
export function decode(raw) {
  if (!raw) return emptyState()
  let state
  try { state = JSON.parse(raw) } catch { throw new ModeError('模式数据无法解析，原数据未覆盖 / Invalid stored JSON') }
  check(state?.version === 1 && Number.isSafeInteger(state.revision) && state.revision >= 0 && Array.isArray(state.records), '模式库格式不支持 / Unsupported library')
  const ids = new Set()
  const version = v => {
    check(Number.isSafeInteger(v?.at) && Number.isSafeInteger(v?.rev) && v.rev > 0, '版本记录无效 / Invalid revision')
    return { at: v.at, rev: v.rev, mode: normalize(v.mode) }
  }
  const records = state.records.map(r => {
    check(/^studio-[a-f\d]{24}$/.test(r?.id) && !ids.has(r.id) && Array.isArray(r.history), '模式标识无效 / Invalid ID')
    ids.add(r.id)
    return { id: r.id, ...version(r), history: r.history.slice(0, historyLimit).map(version) }
  })
  const defaults = state.workspaceDefaults ?? []
  check(Array.isArray(defaults), '工作区默认模式格式无效 / Invalid workspace defaults')
  const workspaceIds = new Set()
  const workspaceDefaults = defaults.map(entry => {
    const { workspaceId, presetId } = entry ?? {}
    check(typeof workspaceId === 'string' && workspaceId && !workspaceIds.has(workspaceId) &&
      typeof presetId === 'string' && presetId, '工作区默认模式格式无效 / Invalid workspace default')
    workspaceIds.add(workspaceId)
    return { workspaceId, presetId }
  })
  return { version: 1, revision: state.revision, records, workspaceDefaults }
}

// Stable IDs and monotone revisions: a rollback is itself a new, reversible version.
export function change(state, action, body, defaultIds, now = Date.now()) {
  checkRevision(state, body.revision)
  const before = state.records.find(r => r.id === body.id)
  const revision = state.revision + 1
  const id = body.id ?? `studio-${randomUUID().replaceAll('-', '').slice(0,24)}`
  check(before || (body.id == null && action === 'save'), '模式不存在 / Mode not found')
  let record
  if (action !== 'delete') {
    let raw
    if (action === 'restore') raw = before.history.find(v => v.rev === body.rev)?.mode
    else if (action === 'toggle') raw = { ...before.mode, enabled: body.enabled }
    else if (action === 'save') raw = body.mode
    check(raw, '找不到指定版本或配置 / Missing version or configuration')
    const mode = normalize(raw)
    check(!state.records.some(r => r.id !== id && r.mode.name.toLowerCase() === mode.name.toLowerCase()), '模式名称已被使用 / Name already in use')
    const history = before ? [{ at: before.at, rev: before.rev, mode: before.mode }, ...before.history].slice(0,historyLimit) : []
    record = { id, rev: revision, at: now, mode, history }
  }
  check(!defaultIds?.has(id) || record?.mode.enabled, '请先更换全局或工作区默认模式 / Change the global or workspace default first')
  const records = before ? state.records.flatMap(r => r.id !== id ? [r] : record ? [record] : []) : [...state.records, record]
  const workspaceDefaults = action === 'delete' ? state.workspaceDefaults.filter(entry => entry.presetId !== id) : state.workspaceDefaults
  const next = { ...state, revision, records, workspaceDefaults }
  return { next, record, before, id, raw: encode(next) }
}

export class Library {
  active = new Map()
  failures = new Map()
  tail = Promise.resolve()
  closed = false
  constructor(adapter, raw) {
    this.adapter = adapter
    this.raw = raw
    this.state = decode(raw)
  }
  async start() {
    // Host activation must not await registry.list()/resolve(): they can depend on loader settlement.
    for (const r of this.state.records) {
      try { await this.install(r) } catch (error) { this.failures.set(r.id, error.message) }
    }
  }
  async install(record) {
    if (!record?.mode.enabled) return
    const release = await this.adapter.register(record)
    if (this.closed) { await release(); throw new ModeError('模式工坊已关闭 / Closed') }
    this.active.set(record.id, release)
  }
  async remove(id) {
    const release = this.active.get(id)
    this.active.delete(id)
    this.failures.delete(id)
    await release?.()
  }
  run(fn) {
    const result = this.tail.then(() => {
      check(!this.closed, '插件已卸载 / Unloaded')
      return fn()
    })
    this.tail = result.catch(() => {})
    return result
  }
  async saveWorkspaceDefault({ workspaceId, presetId, revision }, workspaces) {
    checkRevision(this.state, revision)
    // 用宿主 ID 绑定，工作区改名后仍有同一默认项。保存时清理已删除的工作区。
    const workspaceDefaults = this.state.workspaceDefaults.filter(entry =>
      entry.workspaceId !== workspaceId && workspaces.has(entry.workspaceId))
    if (presetId !== null) workspaceDefaults.push({ workspaceId, presetId })
    const next = { ...this.state, revision: revision + 1, workspaceDefaults }
    await this.persist(next, encode(next))
    return { revision: next.revision }
  }
  async persist(next, raw) {
    check(!this.closed, '插件已卸载 / Unloaded')
    await this.adapter.persist(this.raw, raw)
    this.state = next
    this.raw = raw
  }
  async commit(action, body, defaultIds) {
    const { next, record, before, id, raw } = change(this.state, action, body, defaultIds)
    const previousFailure = this.failures.get(id)
    await this.remove(id)
    try {
      await this.install(record)
      if (record?.mode.enabled) await this.adapter.verify(record)
      await this.persist(next, raw)
    } catch (error) {
      await this.remove(id)
      if (!this.closed) {
        try { await this.install(before); if (previousFailure) this.failures.set(id, previousFailure) }
        catch (restore) { this.failures.set(id, restore.message); throw new ModeError(`恢复失败 / Restore failed: ${restore.message}`) }
      }
      throw error
    }
    return { id, revision: next.revision }
  }
  async close() {
    this.closed = true
    // Never wait on a profile write while the Loader is disposing our fiber.
    await Promise.allSettled([...this.active.keys()].map(id => this.remove(id)))
  }
}
