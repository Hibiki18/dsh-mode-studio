import { runtimeRequire } from './runtime.js'
import { skillNames } from './skills.js'

export const name = 'mode-studio-skill-provider'
export const inject = ['agents', 'tools', 'skills', 'workingDirectory']

// Native excludedSkills is a static denylist: a newly installed or project-only
// skill would bypass it. Restrict all three live reads, including /name's direct
// get, without altering the shared registry or caching any skill definitions.
export function selectedSkills(registry, names) {
  const allow = skillNames(names)
  const selected = skill => allow.has(skill.name)
  return {
    async snapshot(options) {
      const result = await registry.snapshot(options)
      return { ...result, skills: result.skills.filter(selected) }
    },
    async list(options) {
      return (await registry.list(options)).filter(selected)
    },
    async get(name, options) {
      if (!allow.has(name)) return undefined
      return registry.get(name, options)
    },
  }
}

export function apply(ctx, config) {
  const skills = selectedSkills(ctx.skills, config.allow)
  const native = runtimeRequire('@deepseek-ai/dsh-tool-skill')
  // Let DSH own the tool, invocation policies, lookup scope and durable messages.
  // All effects stay registered on the real preset context, never the Host.
  native.apply({
    skills,
    tools: ctx.tools,
    workingDirectory: ctx.workingDirectory,
    on: (...args) => ctx.on(...args),
    get: key => key === 'skills' ? skills : ctx.get(key),
  })
}
