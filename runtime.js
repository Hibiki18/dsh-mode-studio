import { createRequire } from 'node:module'
import { join, isAbsolute } from 'node:path'

// Linked packages live outside the installation tree. Resolve the host copy, not a second Cordis.
const anchors = [
  process.env.DSH_INSTALL_DIR && join(process.env.DSH_INSTALL_DIR, 'package.json'),
  process.resourcesPath && join(process.resourcesPath, 'app.asar', 'dsh', 'package.json'),
  process.argv[1], import.meta.url,
].filter(p => p && (isAbsolute(p) || p.startsWith('file:'))).map(p => createRequire(p))

export function runtimeResolve(id) {
  for (const load of anchors) {
    try { return load.resolve(id) } catch (error) {
      if (!['MODULE_NOT_FOUND', 'ERR_PACKAGE_PATH_NOT_EXPORTED'].includes(error.code)) throw error
    }
  }
  throw new Error(`DSH runtime dependency unavailable: ${id}`)
}
export const runtimeRequire = id => anchors[0](runtimeResolve(id))
