import React, { useState } from 'react'
import { Button, useUI } from './shared.jsx'

function ModeSelect({ label, presetId, emptyLabel, disabled, change }) {
  const { t, data } = useUI()
  const { options } = data.newSessionDefaults
  const names = { standard: t('标准', 'Standard'), chat: t('聊天', 'Chat'), cordis: t('创造', 'Creator'),
    ptc: 'PTC', minimal: t('极简', 'Minimal') }
  const missing = presetId && !options.some(option => option.id === presetId)

  return <label className="ms-field">{label}
    <select className="ms-select" value={presetId ?? ''} disabled={disabled}
      onChange={event => change(event.target.value || null)}>
      <option value="" disabled={!emptyLabel}>{emptyLabel || t('未设置', 'None set')}</option>
      {missing && <option value={presetId} disabled>{t('不可用', 'Unavailable')} · {presetId}</option>}
      {options.map(({ id, name }) => <option key={id} value={id}>{name ?? (Object.hasOwn(names, id) ? names[id] : id)}</option>)}
    </select>
  </label>
}

export function NewSessionDefaults({ save }) {
  const { t, data } = useUI()
  const { global, workspaces, workspaceDefaultsReady } = data.newSessionDefaults
  const [workspaceId, setWorkspaceId] = useState('')
  const workspace = workspaces.find(row => row.id === workspaceId)

  return <section className="ms-card">
    <h3>{t('新会话默认模式', 'New session defaults')}</h3>
    <p>{t('新会话优先使用可用的工作区默认模式，其余新会话使用全局默认模式。',
      'New sessions use an available workspace default or fall back to the global default.')}</p>
    <ModeSelect label={t('全局默认模式', 'Global default mode')} presetId={global.presetId}
      disabled={global.revision === null} change={presetId => save('global', presetId)}/>
    {global.canReset && <div className="ms-actions">
      <Button kind="link" onClick={() => save('global', null)}>{t('恢复 DSH 默认', 'Reset to DSH default')}</Button>
    </div>}
    {global.revision === null && <small>{t('全局默认设置暂不可用。', 'Global default settings are unavailable.')}</small>}
    <div className="ms-grid">
      <label className="ms-field">{t('工作区', 'Workspace')}
        <select className="ms-select" value={workspace?.id ?? ''} onChange={event => setWorkspaceId(event.target.value)}
          disabled={!workspaceDefaultsReady || !workspaces.length}>
          <option value="">{t('选择工作区', 'Select a workspace')}</option>
          {workspaces.map(row => <option key={row.id} value={row.id}>{row.title || row.path}</option>)}
        </select>
      </label>
      <ModeSelect label={t('工作区默认模式', 'Workspace default mode')} presetId={workspace?.presetId}
        emptyLabel={t('继承全局默认模式', 'Use the global default')} disabled={!workspaceDefaultsReady || !workspace}
        change={presetId => save('workspace', presetId, workspace.id)}/>
    </div>
    {workspace && <small>{workspace.path}</small>}
    {!workspaceDefaultsReady ? <small>{t('当前宿主未提供工作区会话入口。', 'Workspace session creation is unavailable on this host.')}</small>
      : !workspaces.length && <small>{t('在 DSH 添加工作区后即可单独设置。', 'Add a workspace in DSH to set its default.')}</small>}
  </section>
}
