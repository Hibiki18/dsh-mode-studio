export function installWorkspaceDefaults(controller, resolveDefault) {
  const service = controller?.typertRemote?.service
  const original = service?.create
  if (typeof original !== 'function') return

  const descriptor = Object.getOwnPropertyDescriptor(service, 'create')
  if (descriptor ? !descriptor.configurable : !Object.isExtensible(service)) return
  let active = true
  function create(request) {
    if (!active || !request?.workspaceId || request.cwd !== undefined || request.agentPreset !== undefined) {
      return original.call(this, request)
    }
    return resolveDefault(request.workspaceId).then(presetId => {
      // 在宿主合成 Agent 前补入默认项，保留原生入口的工作区校验、草稿复用和调用上下文。
      const options = active && presetId !== undefined ? { ...request, agentPreset: presetId } : request
      return original.call(this, options)
    })
  }

  Object.defineProperty(service, 'create', { configurable: true, writable: true, value: create })
  return () => {
    active = false
    if (service.create !== create) return
    if (descriptor) Object.defineProperty(service, 'create', descriptor)
    else Reflect.deleteProperty(service, 'create')
  }
}
