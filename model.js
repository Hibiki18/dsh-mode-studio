// Shared by the editor, the import boundary and the Host. No Cordis expressions cross this boundary.
export class ModeError extends Error {}
export function check(ok, message) { if (!ok) throw new ModeError(message) }
export const builtins = ['model', 'provider', 'mode_name', 'mode_description', 'date', 'time', 'timezone', 'tools', 'platform']
export const baseContext = Object.freeze({ identity: false, model: false, mode: false, platform: false,
  time: false, runtime: false, cwd: false, project: false, compact: true, manual: true })
export const makeMode = (values = {}) => ({
  name: '', description: '', enabled: true, strategy: 'replace', prefix: '', prompt: '', tools: [], skills: [],
  variables: [], ...values, context: { ...baseContext, ...values.context },
})
const fields = Object.keys(makeMode())
const blocked = new Set(['constructor', 'prototype', '__proto__'])
const object = (obj, allowed) => {
  check(obj && typeof obj === 'object' && !Array.isArray(obj), '需要 JSON 对象 / Expected a JSON object')
  for (const k of Object.keys(obj)) check(allowed.includes(k), `不支持的字段 / Unsupported field: ${k.slice(0, 80)}`)
}
function str(value, n, field) {
  check(typeof value === 'string' && value.length <= n && !value.includes('\0'), `${field}: 需要文本，最长 ${n} 字符 / Invalid text`)
  return value
}
function names(values, field) {
  check(Array.isArray(values) && values.length <= 512, `无效列表 / Invalid list: ${field}`)
  for (const v of values) check(typeof v === 'string' && /^[\p{L}\p{N}_@.:-][\p{L}\p{N}_@.:/-]{0,191}$/u.test(v) && !blocked.has(v),
    `${field} 名称无效 / Invalid name: ${String(v).slice(0, 72)}`)
  return [...new Set(values)]
}
export function normalize(input) {
  object(input, fields)
  if (input.context !== undefined) object(input.context, Object.keys(baseContext))
  const m = makeMode(input)
  m.name = str(m.name, 64, 'name').trim()
  check(m.name && !/[\r\n]/.test(m.name), '请填写单行模式名称 / Enter a mode name')
  m.description = str(m.description, 500, 'description').trim()
  check(typeof m.enabled === 'boolean' && ['append', 'replace'].includes(m.strategy), '模式策略无效 / Invalid strategy')
  for (const [k, v] of Object.entries(m.context)) check(typeof v === 'boolean', `无效开关 / Invalid option: ${k}`)
  check(!m.context.project || m.context.runtime, '项目指令需要开启运行上下文 / Project instructions require runtime context')
  check(!m.context.runtime || m.context.cwd, '完整运行上下文包含工作目录 / Runtime context includes the working directory')
  check(!m.context.manual || m.context.compact, '手动压缩依赖压缩服务 / Manual compression requires compaction')
  str(m.prefix, 16384, 'prefix'); str(m.prompt, 65536, 'prompt')
  m.tools = names(m.tools, 'tools')
  check(!m.tools.includes('skill'), '请在技能页选择技能 / Select skills in the Skills tab')
  m.skills = m.skills === '*' ? '*' : names(m.skills, 'skills')
  check(m.skills === '*' || m.skills.every(s => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)), '技能名应为小写字母、数字及连字符 / Invalid skill name')
  const known = new Set(builtins)
  check(Array.isArray(m.variables) && m.variables.length <= 64, '变量最多 64 个 / Maximum 64 variables')
  m.variables = m.variables.map(v => {
    object(v, ['name', 'value'])
    const name = str(v.name, 48, 'variable').trim()
    check(/^[A-Za-z_][A-Za-z\d_]*$/.test(name) && !blocked.has(name) && !known.has(name), `变量名无效或重复 / Invalid or duplicate variable: ${name}`)
    known.add(name)
    return { name, value: str(v.value, 8192, name) }
  })
  for (const text of [m.prefix, m.prompt]) substitute(text, key => {
    check(known.has(key), `未定义变量 / Unknown variable: ${key}`)
    return ''
  })
  check(JSON.stringify(m).length <= 120000, '单个模式过大 / Mode too large')
  return m
}
export function allowed(m) { return m.skills.length ? [...m.tools, 'skill'] : [...m.tools] }
function substitute(text, read) {
  // A backslash before the opening pair is a literal escape. Values are never re-evaluated.
  return text.replace(/(\\?)\{\{\s*([^{}]*?)\s*\}\}/g, (whole, esc, key) => esc ? whole.slice(1) : read(key))
}
export function render(m, { model, provider, platform, now = new Date(), timezone } = {}) {
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: timezone, dateStyle: 'short', timeStyle: 'medium', hourCycle: 'h23' })
  const [date, time] = parts.format(now).split(' ')
  const values = new Map([['model', model || '{{model}}'], ['provider', provider || '{{provider}}'],
    ['mode_name', m.name], ['mode_description', m.description], ['tools', allowed(m).join(', ')],
    ['platform', platform || '{{platform}}'], ['date', date], ['time', time], ['timezone', parts.resolvedOptions().timeZone],
    ...m.variables.map(x => [x.name, x.value])])
  const c = m.context
  const resolve = s => substitute(s, key => values.get(key) ?? `{{${key}}}`).trim()
  return { before: [c.identity && 'You are an AI assistant running in DeepSeek Harness (DSH).',
    c.model && `Current model: ${values.get('model')}.`, c.mode && `Current mode: ${m.name}.`,
    c.platform && `Platform: ${values.get('platform')}.`, resolve(m.prefix)].filter(Boolean).join('\n'), after: resolve(m.prompt) }
}
export function estimate(text) {
  // Heuristic for display only. Includes punctuation and Unicode code points, not UTF-16 surrogate pairs.
  let score = 0
  for (const ch of text) score += /[\x00-\x7f]/.test(ch) ? 0.28 : /[\p{L}\p{N}]/u.test(ch) ? 0.85 : 1.3
  return Math.ceil(score)
}
export function exportMode(mode) {
  return { format: 'dsh-mode-studio', version: 1, mode: normalize(mode) }
}
export function importMode(raw) {
  str(raw, 500000, 'JSON')
  let data
  try { data = JSON.parse(raw) } catch { throw new ModeError('无法解析 JSON / Invalid JSON') }
  object(data, ['format', 'version', 'mode'])
  check(data.format === 'dsh-mode-studio' && data.version === 1, '不是支持的模式工坊文件 / Unsupported mode file')
  return { ...normalize(data.mode), enabled: false }
}
export function warnings(m, tools, skills) {
  const messages = []
  const index = new Map(tools.map(t => [t.name, t]))
  for (const name of m.tools) {
    const tool = index.get(name)
    if (!tool || tool.unavailable) messages.push(`${name} · ${tool?.unavailable || '未发现，可能需要先连接或加载 / Not discovered yet'}`)
    const match = /^(mcp__.+__)\w+$/.exec(name)
    if (match && index.has(match[1] + 'load_tools') && !m.tools.includes(match[1] + 'load_tools')) messages.push(`${name} → ${match[1]}load_tools`)
  }
  if (m.tools.some(n => n.startsWith('document_')) && m.skills !== '*' && !m.skills.includes('office')) messages.push('文档工具需要 office 技能 / Document tools require the office skill')
  if (m.skills !== '*') for (const name of m.skills) if (!skills.some(s => s.name === name)) messages.push(`${name} · 未发现技能，请检查来源或工作区 / Skill not found in host catalog`)
  if (m.tools.some(n => ['bash','pwsh','run_code','cua_run_code'].includes(n))) messages.push('执行工具仍可访问文件，白名单不是独立沙箱 / Execution tools can access files; the allowlist is not a sandbox')
  if (m.strategy === 'replace' && !m.prompt.trim() && !m.prefix.trim()) messages.push('完整替换将移除常规系统指导 / Replacing the prompt removes normal host guidance')
  if (m.strategy === 'replace' && m.skills.length && !m.context.runtime) messages.push('可用技能仍能调用，部分自动提醒可能被隐藏 / Skills remain callable; some reminders may be hidden')
  return [...new Set(messages)]
}
