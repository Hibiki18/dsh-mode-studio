import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Use the platform binary directly. No pipe-based esbuild service in the Windows sandbox.
const load = createRequire(import.meta.url)
const bin = process.env.ESBUILD_BINARY_PATH || load.resolve(process.platform === 'win32'
  ? `@esbuild/win32-${process.arch}/esbuild.exe` : `@esbuild/${process.platform}-${process.arch}/bin/esbuild`)
const result = spawnSync(bin, [
  'ui/plugin.jsx', '--bundle', '--charset=utf8', '--target=chrome120', '--format=cjs', '--external:react',
  '--loader:.css=text', '--legal-comments=none', '--outfile=client.js',
  '--banner:js=window.__ModuleLoader__.load({id:"dsh-mode-studio",factory(require){const module = {exports:{}};',
  '--footer:js=return module.exports.default;}});',
], { cwd: fileURLToPath(new URL('../', import.meta.url)), stdio: 'inherit', timeout: 30000 })
if (result.error) throw result.error
process.exitCode = result.status ?? 1
