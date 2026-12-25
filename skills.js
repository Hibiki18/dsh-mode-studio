import { dirname, join } from 'node:path'
import { runtimeResolve } from './runtime.js'

// Settings has no session. Borrow the same providers as Standard but never choose a
// project, load a body or send filesystem locations to the client.
export async function listSkills(ctx, diagnostics = []) {
  const skills = ctx.get('skills')
  if (!skills) {
    diagnostics.push('技能服务未启用 / Skill service unavailable')
    return []
  }
  let lease
  try {
    lease = await ctx.agentPresets.acquireScope('standard')
  } catch {
    diagnostics.push('标准模式不可用，仅列出宿主技能 / Standard unavailable; showing host skills only')
  }
  try {
    const snapshot = await skills.snapshot(lease ? { scope: lease.key } : {})
    if (!snapshot.complete) diagnostics.push('部分技能来源未能加载，目录不完整 / Some skill providers could not be checked')
    return snapshot.skills.map(({ name, description, provider, source, invocation }) => ({
      name, description, provider, source,
      modelInvocable: invocation.modelInvocable,
      userInvocable: invocation.userInvocable,
    }))
  } catch {
    diagnostics.push('读取技能目录失败，请检查技能提供方 / Could not load the skill catalog; check skill providers')
    return []
  } finally {
    if (lease) await lease[Symbol.asyncDispose]()
  }
}

// Match dsh-skill's kebab-case grammar. In particular, ['*'] is not the wildcard.
export function skillNames(input) {
  if (!Array.isArray(input)) throw new TypeError('技能选择必须为 * 或技能名称列表 / Expected * or an array of skill names')
  const names = new Set()
  for (const name of input) {
    if (typeof name !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
      throw new TypeError('技能名称只能包含小写字母、数字和分隔用的连字符 / Expected a kebab-case skill name')
    }
    names.add(name)
  }
  return names
}

function filesystemRow() {
  const row = { id: 'skill-filesystem', name: '@deepseek-ai/dsh-skill-filesystem' }
  // Match Standard's optional dsh-doc root in addition to user and project roots.
  // A standalone Node process outside the DSH installation has no such package.
  let manifest
  try {
    manifest = runtimeResolve('@deepseek-ai/dsh-agent-preset/package.json')
  } catch {
    return row
  }
  return { ...row, config: { customSkillDirs: [join(dirname(manifest), 'skills')] } }
}

export function skillRows(selection) {
  if (selection === '*') {
    return [filesystemRow(), { id: 'tool-skill', name: '@deepseek-ai/dsh-tool-skill' }]
  }
  const allow = [...skillNames(selection)]
  // Not mounting the tool also disables its pre-step catalog and slash listeners.
  if (!allow.length) return []
  return [filesystemRow(), { id: 'tool-skill', name: 'dsh-mode-studio/skill-provider', config: { allow } }]
}
