import { runtimeResolve } from './runtime.js'

// Only these trusted providers can become Loader rows. Third-party names are
// *only* entries in the caller's native root allowlist, never module paths.
const shell = process.platform === 'win32' ? 'pwsh' : 'bash'
const otherShell = shell === 'pwsh' ? 'bash' : 'pwsh'

// DSH 0.4 移除了工作流引擎和工具。旧版必须同时提供两者才能挂载隔离组。
function supportsWorkflow() {
  try {
    runtimeResolve('@deepseek-ai/dsh-workflow-ptc')
    runtimeResolve('@deepseek-ai/dsh-tool-workflow')
    return true
  } catch { return false }
}
const hasWorkflow = supportsWorkflow()

function row(id, config, module = id) {
  const result = { id, name: `@deepseek-ai/dsh-${module}` }
  if (config !== undefined) result.config = config
  return result
}

function isolated(id, service, config) {
  return { id, name: 'cordis:group', group: true, isolate: { [service]: true }, config }
}

// One definition per provider. Provider switches narrow registration and its
// guidance where supported; the root allowlist is still required for dispatch.
const providers = [
  {
    group: 'web', requires: ['web'], tools: [
      ['web_search', '联网搜索', 'Web search'], ['web_fetch', '读取网页', 'Fetch a web page'],
    ],
    build: has => row('tool-web', { search: has('web_search'), fetch: has('web_fetch'), searchTimeoutMs: 60000 }),
  },
  {
    group: 'files', requires: ['fs', 'workingDirectory'], tools: [
      ['read', '读取文本', 'Read files'], ['read_image', '查看图片', 'View images'],
      ['write', '写入文件', 'Write files', true], ['edit', '编辑文本', 'Edit text', true],
      ['apply_patch', '应用多文件补丁', 'Apply patches', true],
    ],
    build: has => row('tool-fs', { read: has('read'), readImage: has('read_image'),
      write: has('write'), edit: has('edit'), applyPatch: has('apply_patch') }),
  },
  {
    group: 'files', requires: ['subprocess', 'workingDirectory'], tools: [
      ['glob', '查找文件', 'Find files'], ['grep', '搜索文件内容', 'Search file contents'],
    ],
    build: () => row('tool-fs-search', { sampleOverCapGlobResults: false }),
  },
  {
    group: 'shell', requires: ['shell', 'shellEnv', 'workingDirectory'], tools: [
      shell === 'pwsh' ? ['pwsh', '执行 PowerShell 命令', 'Run PowerShell commands', true]
        : ['bash', '执行 Bash 命令', 'Run Bash commands', true],
    ],
    build: has => row(`tool-${shell}`, { enableRunInBackground: has('job_output') }),
  },
  {
    group: 'jobs', requires: ['jobs'], tools: [
      ['job_list', '列出后台作业', 'List background jobs'], ['job_output', '读取作业输出', 'Read job output'],
      ['job_kill', '终止作业', 'Cancel a job', true],
    ],
    build: () => row('tool-jobs'),
  },
  {
    group: 'schedule', requires: ['schedule'], tools: [
      ['schedule_list', '列出定时任务', 'List schedules'], ['schedule_view', '查看定时任务', 'View a schedule'],
      ['schedule_create', '创建定时任务', 'Create a schedule', true], ['schedule_edit', '更改或删除定时任务', 'Edit or delete a schedule', true],
    ],
    build: () => row('tool-schedule'),
  },
  {
    group: 'goals', requires: ['goals'], tools: [
      ['get_goal', '查看持续目标', 'Read the goal'], ['create_goal', '创建持续目标', 'Create a goal', true],
      ['update_goal', '更新持续目标', 'Update a goal', true],
    ],
    build: () => row('tool-goal'),
  },
  {
    group: 'agents', requires: ['subagents'], tools: [
      ['list_agents', '列出协作代理', 'List agents'], ['send_message', '向代理发送消息', 'Message an agent', true],
      ['wait_agent', '等待代理消息', 'Wait for agents'], ['interrupt_agent', '中断子代理', 'Interrupt an agent', true],
    ],
    build: has => row('tool-subagent-control', { interrupt: has('interrupt_agent') }),
  },
  {
    group: 'agents', requires: ['subagents'], tools: [
      ['subagent', '委派独立子代理', 'Delegate to a new agent', true],
      ['list_subagent_models', '列出子代理模型', 'List subagent models'],
    ],
    build: has => row('tool-subagent', { provider: 'spawn', toolName: 'subagent', modelSelection: true,
      modelDiscovery: has('list_subagent_models') }),
  },
  {
    group: 'agents', requires: ['subagents'], tools: [['subagent_fork', '派生对话子代理', 'Fork a subagent', true]],
    build: () => row('tool-subagent-fork', { provider: 'fork', toolName: 'subagent_fork' }, 'tool-subagent'),
  },
  ...(hasWorkflow ? [{
    group: 'agents', requires: ['subagents', 'ptcRuntime', 'sandboxPolicy', 'workingDirectory'],
    tools: [['workflow', '多代理工作流', 'Multi-agent workflow', true]],
    build: has => isolated('delegation', 'workflowEngine', [
      row('workflow-ptc', { provider: 'spawn' }),
      row('tool-workflow', { enableRunInBackground: has('job_output') }),
    ]),
  }] : []),
  {
    group: 'planning', tools: [['todo_write', '管理待办事项', 'Track to-do items']],
    build: () => row('tool-todo', { allowParallelInProgress: true }),
  },
  {
    group: 'planning', requires: ['userQuestions'], tools: [['exit_plan_mode', '提交计划（计划模式）', 'Submit plan (plan mode)']],
    build: () => isolated('planning', 'planMode', [row('plan-mode', {
      section: 'Plan only. Use non-mutating reads and searches. Do not implement the plan or change files or configuration. Submit the plan for review with exit_plan_mode and wait for approval or a user mode change before implementation.',
    })]),
  },
  {
    group: 'utility', requires: ['userQuestions'], tools: [['ask_user_question', '向用户提问', 'Ask the user']],
    build: () => row('tool-ask-user'),
  },
  {
    group: 'utility', requires: ['fs', 'workingDirectory'], tools: [['present', '交付文件', 'Present files']],
    build: () => row('present', undefined, 'tool-present'),
  },
  {
    group: 'office', requires: ['fs', 'workingDirectory', 'officeKit'], tools: [
      ['document_render', '渲染文档（需 office 技能）', 'Render documents (office skill)'],
      ['document_convert', '转换文档（需 office 技能）', 'Convert documents (office skill)', true],
      ['document_recalculate', '重算工作簿（需 office 技能）', 'Recalculate spreadsheets (office skill)', true],
    ],
    build: () => row('tool-document'),
  },
  {
    group: 'system', requires: ['cordisInspect'], tools: [['cordis_inspect', '检查运行时接口', 'Inspect runtime contracts']],
    build: () => row('tool-cordis'),
  },
  {
    group: 'system', requires: ['profileContext', 'pluginManager', 'sandboxPolicy'],
    tools: [['plugin_manager', '管理已安装插件', 'Manage installed plugins', true]],
    build: () => row('tool-plugin-manager', undefined, 'plugin-manager/tools'),
  },
  {
    group: 'system', requires: ['profileContext', 'pluginMarket'], tools: [['plugin_market', '查询插件市场', 'Browse plugin market']],
    build: () => row('tool-plugin-market', undefined, 'plugin-market/tools'),
  },
]

// Local providers available for this platform. Optional Host contributions
// below are never silently added to a static allowlist.
export const nativeNames = Object.freeze(providers.flatMap(p => p.tools.map(([name]) => name)))

export function toolRows(names) {
  const selected = new Set(names)
  const has = name => selected.has(name)
  return providers.filter(p => p.tools.some(([name]) => has(name))).map(p => p.build(has))
}

// The Web Host owns these registrations. Their presence is checked afresh,
// including Team tools which are gated again on the actual session.
const hostTools = new Map([
  ['load_workspace_dependencies', ['system', '查询工作区依赖', 'Locate workspace dependencies']],
  ['cua_run_code', ['system', '控制电脑', 'Computer use', true]],
  ['team_task_create', ['agents', '创建团队任务（需 Team）', 'Create a Team task', true]],
  ['team_task_list', ['agents', '列出团队任务（需 Team）', 'List Team tasks']],
  ['team_task_get', ['agents', '查看团队任务（需 Team）', 'Read a Team task']],
  ['team_task_update', ['agents', '更新团队任务（需 Team）', 'Update a Team task', true]],
  ['list_mcp_resources', ['mcp', '列出 MCP 资源', 'List MCP resources', true]],
  ['list_mcp_resource_templates', ['mcp', '列出 MCP 资源模板', 'List MCP resource templates', true]],
  ['read_mcp_resource', ['mcp', '读取 MCP 资源', 'Read an MCP resource', true]],
])

function entry(name, group, zh, en, risk, unavailable) {
  const source = group === 'plugin' || group === 'mcp' ? group : 'native'
  return { name, group, zh, en, source, ...(risk && { risk: true }), ...(unavailable && { unavailable }) }
}

function mcpStates(ctx, notices) {
  try {
    const servers = ctx.get?.('mcpManager')?.list() ?? []
    // Names themselves can contain '__'. Prefer the longest known namespace.
    return servers.map(s => ({ prefix: `mcp__${s.name}__`, state: s.status.state }))
      .sort((a, b) => b.prefix.length - a.prefix.length)
  } catch {
    // A manager is optional; its failure must not hide standalone clients.
    notices.push('无法读取 MCP 连接状态 / MCP connection status unavailable')
    return []
  }
}

/** Read the *unscoped* Host root only. Never borrow an Agent or a sibling
 * preset's tool list. A registration is not a guarantee of per-Agent access.
 * Pass saved names to retain and diagnose missing/offline selections. The
 * optional notices array carries discovery errors even for an empty mode. */
export async function listTools(ctx, selected = [], notices = []) {
  const catalog = new Map()
  for (const { group, tools, requires = [] } of providers) {
    const missing = ctx.get && requires.find(key => !ctx.get(key))
    for (const [name, zh, en, risk] of tools) {
      const required = missing || (name === 'read_image' && ctx.get && !ctx.get('attachments') && 'attachments')
      catalog.set(name, entry(name, group, zh, en, risk, required && `缺少宿主服务 / Missing Host service: ${required}`))
    }
  }

  let names = new Set()
  let registryError
  try {
    // Copy only names, never tool callbacks, descriptions or trigger metadata.
    names = new Set(ctx.tools.getAll().map(tool => tool.name))
    if (names.has('run_code')) registryError = '宿主仅公开 PTC 根 / PTC-only Host root'
  } catch {
    registryError = '无法读取宿主工具目录 / Host tool registry unavailable'
  }
  if (registryError) notices.push(registryError)
  const servers = mcpStates(ctx, notices)
  const loaders = [...names].filter(n => typeof n === 'string' && n.startsWith('mcp__') && n.endsWith('__load_tools'))
    .map(n => n.slice(0, -'load_tools'.length))
  const external = new Set([...names, ...selected])
  for (const name of [...external].filter(n => typeof n === 'string').sort()) {
    if (catalog.has(name) || ['skill', 'run_code', '__proto__', 'constructor', 'prototype'].includes(name)) continue
    if (!/^[\p{L}\p{N}_@.:-][\p{L}\p{N}_@.:/-]{0,191}$/u.test(name)) continue
    let unavailable = names.has(name) ? undefined : registryError || '尚未在宿主注册 / Not registered on Host'
    if (name === 'workflow' && !hasWorkflow) {
      catalog.set(name, entry(name, 'agents', '多代理工作流', 'Multi-agent workflow', true,
        '当前 DSH 不提供原生工作流，已跳过 / Native workflow unavailable, skipped'))
      continue
    }
    if (name === otherShell) {
      catalog.set(name, entry(name, 'shell', name, name, true, `当前平台使用 / Current platform uses ${shell}`))
      continue
    }
    const mcp = /^mcp__[A-Za-z0-9_-]{1,32}__.+/.test(name)
    if (mcp) {
      const server = servers.find(s => name.startsWith(s.prefix))
      if (server && server.state !== 'connected') unavailable = `MCP: ${server.state}`
      else if (!names.has(name) && loaders.some(prefix => name.startsWith(prefix))) {
        unavailable = '可能需按需加载 / May require MCP load_tools'
      }
    }
    const [group, zh, en, risk] = hostTools.get(name) ?? [mcp ? 'mcp' : 'plugin', name, name, true]
    catalog.set(name, entry(name, group, zh, en, risk, unavailable))
  }
  return [...catalog.values()]
}
