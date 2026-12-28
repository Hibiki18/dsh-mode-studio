import test from 'node:test'
import assert from 'node:assert/strict'
import { createStudio } from '../service.js'
import { makeMode } from '../model.js'
import { change, decode, emptyState } from '../store.js'

function fixture() {
  const { id, next } = change(emptyState(), 'save', { revision: 0, mode: makeMode({ name: '自定义' }) })
  let raw = JSON.stringify({ version: next.version, revision: next.revision, records: next.records })
  let fail = false
  let selectedDefault
  let settingsRevision = 0
  const workspaces = new Map(['alpha', 'beta', 'gamma'].map(key => [key, { id: key, title: key, path: '/'+key }]))
  const workspaceRegistry = { list: () => [...workspaces.values()] }
  const presets = new Map(['standard', 'chat', 'ptc'].map(id => [id, { id }]))
  const registry = {
    get defaultId() { return selectedDefault ?? 'standard' },
    async remoteExportList() {
      return { presets: [...presets.values()].map(row => ({ ...row, isDefault: row.id === this.defaultId })) }
    },
    async resolve(id) {
      if (!presets.has(id)) throw new Error('Missing preset')
      return presets.get(id)
    },
    async register({ id, name }) {
      presets.set(id, { id, name })
      return async () => presets.delete(id)
    },
  }
  const settings = {
    describe: () => [
      { ns: 'agent-preset-registry', revision: settingsRevision, user: { selectedDefault } },
      { ns: 'ui-settings', value: { enabled: false } },
    ],
    async update(ns, { selectedDefault: id }, revision) {
      assert.equal(ns, 'agent-preset-registry')
      assert.equal(revision, settingsRevision++)
      selectedDefault = id
    },
    async mutate(ns, operations, revision) {
      assert.equal(ns, 'agent-preset-registry')
      assert.equal(revision, settingsRevision++)
      assert.deepEqual(operations, [{ op: 'unset', path: ['selectedDefault'] }])
      selectedDefault = undefined
    },
  }
  const ctx = {
    get: key => ({ settings, workspaceRegistry })[key],
    agentPresets: registry,
    fiber: { entry: {} },
    tools: { getAll: () => [] },
    configEditor: { async edit(_entry, update) {
      if (fail) throw new Error('Configuration not written')
      raw = update({ state: raw }).state
    } },
  }
  const original = function (request) { return { receiver: this, request, presetId: request.agentPreset ?? registry.defaultId } }
  const controller = Object.create({ create: original })
  controller.typertRemote = { service: controller }
  return { id, original, controller, workspaces, workspaceRegistry, presets, state: () => decode(raw), failSave: value => { fail = value },
    launch: () => createStudio(ctx, { state: { get: () => raw } }) }
}

test('0.4 workspace environments can share a directory and title without sharing defaults', async () => {
  const host = fixture()
  const directories = new Map([['env-a', '/shared'], ['env-b', '/shared']])
  host.workspaceRegistry.environments = { mainDirectory: id => directories.get(id) }
  host.workspaces.set('alpha', { id: 'alpha', title: 'Project', defaultEnvironmentId: 'env-a' })
  host.workspaces.set('beta', { id: 'beta', title: 'Project', defaultEnvironmentId: 'env-b' })
  const studio = host.launch()
  await studio.start()
  const unbind = studio.bindSessionController(host.controller)
  await studio.run('setDefault', { scope: 'workspace', workspaceId: 'alpha', presetId: host.id, revision: 1 })
  const snapshot = async () => (await studio.run('snapshot')).newSessionDefaults.workspaces
  assert.deepEqual((await snapshot()).map(w => [w.path, w.presetId]), [
    ['/shared', host.id], ['/shared', null], ['/gamma', null],
  ])
  directories.set('env-a', '/moved')
  assert.equal((await snapshot())[0].path, '/moved')
  assert.equal((await host.controller.create({ workspaceId: 'alpha' })).presetId, host.id)
  assert.equal((await host.controller.create({ workspaceId: 'beta' })).presetId, 'standard')
  unbind()
  await studio.close()
})

test('native global default is shared and cannot be overwritten with a stale settings revision', async () => {
  const host = fixture()
  const studio = host.launch()
  await studio.start()
  assert.deepEqual(host.state().workspaceDefaults, [])

  const initial = await studio.run('snapshot')
  assert.equal(initial.newSessionDefaults.global.presetId, 'standard')
  assert.ok(initial.newSessionDefaults.options.some(row => row.id === host.id))
  assert.ok(!initial.newSessionDefaults.options.some(row => row.id === 'ptc'))
  const set = (presetId, revision) => studio.run('setDefault', { scope: 'global', presetId, revision })
  await assert.rejects(set('ptc', 0), /Preset unavailable/)
  await set(host.id, 0)
  assert.equal(host.controller.create({ cwd: '/standalone' }).presetId, host.id)
  const updated = await studio.run('snapshot')
  assert.deepEqual(updated.newSessionDefaults.global, { presetId: host.id, revision: 1, canReset: true })
  assert.ok(updated.records[0].isDefault)
  await assert.rejects(set('chat', 0), /Global default changed/)
  await assert.rejects(studio.run('delete', { id: host.id, revision: 1 }), /default/)
  await set(null, 1)
  assert.equal(host.controller.create({}).presetId, 'standard')
  await studio.close()
})

test('workspace defaults survive restart, preserve explicit choices, and fall back when unavailable', async () => {
  const host = fixture()
  const studio = host.launch()
  await studio.start()
  const unbind = studio.bindSessionController(host.controller)
  const set = (workspaceId, presetId, revision) => studio.run('setDefault', { scope: 'workspace', workspaceId, presetId, revision })
  const menu = workspaceId => studio.run('workspaceDefault', { workspaceId })
  await assert.rejects(menu('missing'), /Workspace not found/)
  assert.equal((await menu('gamma')).presetId, null)
  await assert.rejects(set('missing', 'chat', 1), /Workspace not found/)
  await assert.rejects(set('alpha', 'missing', 1), /Preset unavailable/)
  await set('alpha', host.id, 1)
  await assert.rejects(set('beta', 'chat', 1), /Stale revision/)
  await set('beta', 'chat', 2)
  const alphaMenu = await menu('alpha')
  assert.equal(alphaMenu.presetId, host.id)
  assert.equal(alphaMenu.revision, 3)
  assert.ok(alphaMenu.options.some(row => row.id === host.id))
  assert.equal((await menu('beta')).presetId, 'chat')
  assert.ok((await studio.run('snapshot')).records[0].isWorkspaceDefault)
  await assert.rejects(studio.run('toggle', { id: host.id, enabled: false, revision: 3 }), /workspace default/)

  const request = Object.freeze({ workspaceId: 'alpha', sessionId: 'named-draft' })
  const result = await host.controller.create(request)
  assert.equal(result.receiver, host.controller)
  assert.deepEqual(result.request, { ...request, agentPreset: host.id })
  assert.ok(!Object.hasOwn(request, 'agentPreset'))
  assert.equal((await host.controller.create({ workspaceId: 'alpha', agentPreset: 'standard' })).presetId, 'standard')
  assert.equal((await host.controller.create({ workspaceId: 'beta' })).presetId, 'chat')
  assert.equal((await host.controller.create({ workspaceId: 'gamma' })).presetId, 'standard')
  host.presets.get('chat').broken = 'test failure'
  assert.equal((await host.controller.create({ workspaceId: 'beta' })).presetId, 'standard')
  assert.ok(!(await menu('beta')).options.some(row => row.id === 'chat'))
  delete host.presets.get('chat').broken

  host.failSave(true)
  await assert.rejects(set('alpha', null, 3), /not written/)
  assert.equal((await host.controller.create(request)).presetId, host.id)
  host.failSave(false)
  const inFlight = host.controller.create(request)
  unbind()
  assert.equal(host.controller.create, host.original)
  assert.equal((await inFlight).presetId, 'standard')
  await studio.close()

  const reopened = host.launch()
  await reopened.start()
  const stop = reopened.bindSessionController(host.controller)
  host.workspaces.get('alpha').title = 'renamed'
  assert.equal((await host.controller.create(request)).presetId, host.id)
  await reopened.run('setDefault', { scope: 'workspace', workspaceId: 'alpha', presetId: null, revision: 3 })
  assert.equal((await host.controller.create(request)).presetId, 'standard')
  assert.equal((await host.controller.create({ workspaceId: 'beta' })).presetId, 'chat')
  await reopened.run('delete', { id: host.id, revision: 4 })
  stop()
  await reopened.close()
})
