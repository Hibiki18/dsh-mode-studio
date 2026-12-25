import { render } from './model.js'

export const name = 'mode-studio-prompt'
export const inject = ['systemPrompt']

// Scoped to the retained preset revision. Interpolate once, so literal {{...}} in a user value stays literal.
export function apply(ctx, { mode }) {
  const text = context => render(mode, { ...context?.modelSelection, platform: process.platform })
  const section = (key, order, resolve, complete = false) => ctx.systemPrompt.section({
    name: `mode-studio:${key}`, order, interpolate: false, complete, text: context => resolve(text(context)),
  })
  if (mode.strategy === 'replace') {
    section('instruction', 0, ({ before, after }) => [before, after].filter(Boolean).join('\n\n'), true)
  } else {
    section('before', -1, x => x.before)
    section('after', 10300, x => x.after)
  }
  if (!mode.context.runtime) ctx.systemPrompt.suppressRuntimeContext()
}
