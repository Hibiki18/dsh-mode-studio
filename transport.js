import { ModeError, check } from './model.js'
import { writes } from './service.js'

export const route = '/api/dsh-mode-studio'
const limit = 1024 * 1024
function admitted(req, peer) {
  const h = req.headers
  if (peer?.principal?.kind !== 'owner' || peer.signal?.aborted || req.method !== 'POST' ||
    h['x-dsh-mode-studio'] !== '1' || !/^application\/json(?:;|$)/i.test(h['content-type'] ?? '') ||
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(h.host ?? '') || h.authorization !== undefined) return false
  if (h['sec-fetch-site'] && !['same-origin','none'].includes(h['sec-fetch-site'])) return false
  const own = `${req.socket?.encrypted ? 'https' : 'http'}://${h.host}`
  return !h.origin || h.origin === own || h.origin === 'dsh-app://app'
}
export function handler(service) {
  return async (req, res, peer) => {
    function send(status, result) {
      if (res.destroyed || res.writableEnded) return
      const data = JSON.stringify(result)
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
        'Content-Length': Buffer.byteLength(data), 'X-Content-Type-Options': 'nosniff' })
      res.end(data)
    }
    try {
      if (!admitted(req, peer)) return send(403, { error: '请在已登录的本机 DSH 中操作 / Local owner required' })
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > limit) return send(413, { error: '请求超过 1 MiB / Request too large' })
        chunks.push(chunk)
      }
      let request
      try { request = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new ModeError('无效 JSON / Invalid JSON') }
      check(request && typeof request.action === 'string', '无效操作 / Invalid action')
      send(200, await service.run(request.action, request.body))
    } catch (e) {
      if (e instanceof ModeError) send(400, { error: e.message })
      else send(500, { error: `宿主操作失败 / Host error: ${String(e.message ?? e).slice(0,600)}` })
    }
  }
}

export function studioTool(service) {
  const actions = ['list','catalog','builtin','version','export','import','config','preview',...writes]
  return {
    name: 'mode_studio',
    description: '管理模式工坊。list 查看 ID 和修订号；catalog 查工具与技能；version / export 读模式；builtin 转换内置预设；preview 核对已启用模式的提示词与工具。save 传 mode，省略 id 新建；toggle 传 enabled；restore 传 rev。写操作影响整个配置，要求当前 revision 和用户逐次批准。',
    parameters: { type: 'object', additionalProperties: false, required: ['action'], properties: {
      action: { type: 'string', enum: actions },
      body: { type: 'string', description: 'JSON 对象字符串，如 {"id":"studio-…"}；import 传 {"json":"导出的 JSON 字符串"}，仅解析成停用草稿。' },
    } },
    output: { schema: { type: 'string' }, render: (_, text) => [{ type: 'text', text }] },
    async execute({ action, body = '{}' }, exec) {
      check(actions.includes(action), '不支持该操作')
      check(body.length <= limit, '输入过长')
      const input = JSON.parse(body)
      if (action === 'list' || action === 'catalog') {
        const s = await service.run('snapshot')
        return JSON.stringify(action === 'list' ? { revision: s.revision, modes: s.records.map(r => ({ id: r.id, name: r.mode.name,
          enabled: r.mode.enabled, rev: r.rev, broken: r.broken, history: r.history.map(v => v.rev) })) } :
          { tools: s.tools.map(t => t.name), skills: s.skills.map(x => x.name), servers: s.servers,
            builtins: s.builtins.map(b => b.id), notices: s.notices, unavailable: s.tools.filter(t=>t.unavailable).map(t=>t.name) })
      }
      if (writes.has(action)) {
        const approval = exec?.agent?.ctx.get('approval')
        check(approval?.request, '需要用户逐次批准，当前无法申请')
        const s = await service.run('snapshot')
        const row = s.records.find(r => r.id === input.id)
        const restore = action === 'restore' ? await service.run('version', input) : null
        const mode = action === 'save' ? input.mode : restore?.mode ?? row?.mode
        const reason = `模式工坊：${action} ${row?.mode.name ?? ''}。影响本配置下的所有会话，停用或删除可能导致历史无法恢复。\n` +
          JSON.stringify({ ...input, mode })
        const result = await approval.request({ agent: exec.agent, callId: exec.callId, toolName: 'mode_studio', reason, signal: exec.signal })
        check(result === 'allowed-once' && !exec.signal.aborted, '未获得本次批准，未修改。')
      }
      return JSON.stringify(await service.run(action, input))
    },
  }
}
