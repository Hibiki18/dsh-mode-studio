import { runtimeRequire } from './runtime.js'
import { createStudio } from './service.js'
import { route, handler, studioTool } from './transport.js'

const z = runtimeRequire('@deepseek-ai/schemastery')
export const name = 'dsh-mode-studio'
export const inject = ['agentPresets','configEditor','webServer','tools','systemPrompt']
// The serialized, versioned document is kept on our own row. A volatile field stays live across writes.
export const Config = z.object({ state: z.string().default('').volatile() })

export async function apply(ctx, config) {
  const service = createStudio(ctx, config)
  ctx.effect(() => () => service.close())
  ctx.inject(['settings'], child => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })
  await service.start()
  ctx.inject(['sessionController', 'workspaceRegistry'], child => {
    child.effect(() => service.bindSessionController(child.sessionController))
  })
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: route, auth: 'required', handler: handler(service) }))
  ctx.tools.register(studioTool(service))
}
