import React from 'react'
import { Button, Mark, api, useUI } from './shared.jsx'

function presetLabel({ id, name }, t) {
  const names = { standard: t('标准', 'Standard'), chat: t('聊天', 'Chat'), cordis: t('创造', 'Creator'),
    ptc: 'PTC', minimal: t('极简', 'Minimal') }
  return name ?? (Object.hasOwn(names, id) ? names[id] : id)
}

export function GlobalDefault({ save }) {
  const { t, data } = useUI()
  const { global, options } = data.newSessionDefaults
  const presetId = global.presetId
  const missing = presetId && !options.some(option => option.id === presetId)

  return <section className="ms-card">
    <h3>{t('新会话默认模式', 'New session defaults')}</h3>
    <p>{t('从工作区名称右侧的「…」菜单可为该工作区单独设置默认模式。',
      'Use the … menu next to a workspace name to set its own default.')}</p>
    <label className="ms-field">{t('全局默认模式', 'Global default mode')}
      <select className="ms-select" value={presetId ?? ''} disabled={global.revision === null}
        onChange={event => save(event.target.value)}>
        <option value="" disabled>{t('未设置', 'None set')}</option>
        {missing && <option value={presetId} disabled>{t('不可用', 'Unavailable')} · {presetId}</option>}
        {options.map(row => <option key={row.id} value={row.id}>{presetLabel(row, t)}</option>)}
      </select>
    </label>
    {global.canReset && <div className="ms-actions">
      <Button kind="link" onClick={() => save(null)}>{t('恢复 DSH 默认', 'Reset to DSH default')}</Button>
    </div>}
    {global.revision === null && <small>{t('全局默认设置暂不可用。', 'Global default settings are unavailable.')}</small>}
  </section>
}

export function registerWorkspaceDefaultMenu(ctx) {
  const menuId = 'dsh-mode-studio.workspace-default'
  ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key: menuId }, () => <Mark size={16}/>))
  ctx.effect(() => {
    const lifetime = new AbortController()
    const dispose = ctx.contextMenus.register({
      id: menuId, target: 'workspace', order: 200,
      async resolve({ workspaceId }, signal) {
        const zh = ctx.locale.getLocale().active.startsWith('zh')
        const t = (zhText, enText) => zh ? zhText : enText
        const label = t('工作区默认模式', 'Workspace default mode')
        let data
        try {
          data = await api('workspaceDefault', { workspaceId }, signal)
        } catch {
          if (signal.aborted) return []
          return [{ id: 'mode', label: t('工作区默认模式暂不可用', 'Workspace default unavailable'), disabled: true }]
        }

        // 菜单关闭会取消读取。保存沿用打开菜单时捕获的工作区与修订号，并随插件卸载取消。
        const choice = (id, text, presetId) => ({
          id, label: presetId === data.presetId ? text + ' ✓' : text,
          failureLabel: t('保存工作区默认模式失败，请重新打开菜单后重试。', 'Could not save the workspace default. Reopen the menu and try again.'),
          async run() {
            if (presetId === data.presetId) return
            await api('setDefault', { scope: 'workspace', workspaceId, presetId, revision: data.revision }, lifetime.signal)
            ctx.contextMenus.notify(t('工作区默认模式已保存。', 'Workspace default saved.'), true)
          },
        })
        const children = [choice('inherit', t('继承全局默认模式', 'Use the global default'), null)]
        if (data.presetId && !data.options.some(row => row.id === data.presetId)) {
          children.push({ id: 'unavailable', label: `${t('当前模式不可用', 'Current mode unavailable')} · ${data.presetId}`, disabled: true })
        }
        for (const row of data.options) children.push(choice(`preset:${row.id}`, presetLabel(row, t), row.id))
        return [{ id: 'mode', label, icon: { key: menuId }, children }]
      },
    })
    return () => { lifetime.abort(); dispose() }
  })
}
